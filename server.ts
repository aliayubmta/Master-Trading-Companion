import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import type { InstrumentSymbol } from './shared/types.ts';
import { recordCompletedTradeInKnowledgeBase } from './server/learningEngine.ts';
import {
  createDemoPosition,
  evaluateRiskGuard,
  getLatestTick,
  stepMarketTicks,
  updateOpenPositionsWithTicks,
} from './server/marketEngine.ts';
import { verifyToken } from './server/security.ts';
import { appendAudit, getStore, saveStore } from './server/store.ts';
import { dispatchTelegramNotification } from './server/telegram.ts';
import { buildUserWorkspace, registerApiRoutes, syncLiveGates } from './server/routes.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const userSockets = new Map<string, Set<WebSocket>>();

  function broadcastToAll(event: string, payload: unknown): void {
    const frame = JSON.stringify({ event, payload });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(frame);
      }
    });
  }

  function broadcastToUser(userId: string, event: string, payload: unknown): void {
    const set = userSockets.get(userId);
    if (!set) return;
    const frame = JSON.stringify({ event, payload });
    set.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(frame);
      }
    });
  }

  wss.on('connection', (ws, req) => {
    let authedUserId: string | null = null;
    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = url.searchParams.get('token');
      if (token) {
        const parsed = verifyToken(token);
        if (parsed && parsed.role === 'trader') {
          authedUserId = parsed.sub;
          if (!userSockets.has(authedUserId)) {
            userSockets.set(authedUserId, new Set());
          }
          userSockets.get(authedUserId)!.add(ws);
        }
      }
    } catch {
      // Public ticks still allowed
    }

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string; token?: string };
        if (msg.type === 'auth' && msg.token) {
          const parsed = verifyToken(msg.token);
          if (parsed && parsed.role === 'trader') {
            authedUserId = parsed.sub;
            if (!userSockets.has(authedUserId)) {
              userSockets.set(authedUserId, new Set());
            }
            userSockets.get(authedUserId)!.add(ws);
          }
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      if (authedUserId && userSockets.has(authedUserId)) {
        userSockets.get(authedUserId)!.delete(ws);
      }
    });
  });

  registerApiRoutes(app, broadcastToUser);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  let tickCounter = 0;
  setInterval(async () => {
    tickCounter++;
    const ticks = stepMarketTicks();
    broadcastToAll('market:ticks', ticks);

    const store = getStore();
    const { closedTrades } = updateOpenPositionsWithTicks(store.positions);
    const affectedUsers = new Set<string>();

    for (const closed of closedTrades) {
      affectedUsers.add(closed.userId);
      recordCompletedTradeInKnowledgeBase(closed);
      const broker = store.brokers[closed.userId];
      const bot = store.bots[closed.userId];
      if (broker) {
        broker.balance = Math.round((broker.balance + closed.pnlUsd) * 100) / 100;
        broker.equity = broker.balance;
      }
      if (bot) {
        bot.dailyPnlUsd = Math.round((bot.dailyPnlUsd + closed.pnlUsd) * 100) / 100;
      }
      appendAudit(
        closed.userId,
        'trade',
        `${closed.closeReason}: ${closed.symbol} ${closed.side} (${closed.pnlUsd >= 0 ? '+' : ''}$${closed.pnlUsd}).`
      );
      await dispatchTelegramNotification(
        closed.userId,
        'trade_close',
        `${closed.closeReason}: ${closed.symbol} ${closed.side} ${closed.pnlUsd >= 0 ? '+' : ''}$${closed.pnlUsd}`
      );
      syncLiveGates(closed.userId);
    }

    for (const user of store.users) {
      const bot = store.bots[user.id];
      const broker = store.brokers[user.id];
      const riskConfig = store.riskConfigs[user.id];
      if (!bot || !broker || !riskConfig) continue;

      const userOpen = store.positions.filter((p) => p.userId === user.id && p.status === 'OPEN');
      const floating = userOpen.reduce((sum, p) => sum + p.pnlUsd, 0);
      const nextEquity = Math.round((broker.balance + floating) * 100) / 100;
      if (nextEquity !== broker.equity || userOpen.length > 0) {
        broker.equity = nextEquity;
        if (nextEquity > bot.peakEquity) bot.peakEquity = nextEquity;
        bot.currentDrawdownPct =
          bot.peakEquity > 0
            ? Math.max(0, Math.round(((bot.peakEquity - nextEquity) / bot.peakEquity) * 10000) / 100)
            : 0;
        bot.dailyLossPct =
          bot.dailyPnlUsd < 0
            ? Math.round((Math.abs(bot.dailyPnlUsd) / Math.max(1, broker.balance)) * 10000) / 100
            : 0;
        affectedUsers.add(user.id);
      }

      if (bot.status === 'running' && tickCounter % 5 === 0) {
        const sym: InstrumentSymbol =
          user.selectedInstruments[tickCounter % user.selectedInstruments.length] || 'XAUUSD';
        const tick = getLatestTick(sym);
        const guard = evaluateRiskGuard({
          symbol: sym,
          equityUsd: broker.equity,
          dailyPnlUsd: bot.dailyPnlUsd,
          currentDrawdownPct: bot.currentDrawdownPct,
          openPositions: userOpen,
          spreadPips: tick.spreadPips,
          riskConfig,
          emergencyStopped: false,
        });

        if (guard.allowed && userOpen.length < Math.min(2, riskConfig.maxSimultaneousPositions)) {
          const pos = createDemoPosition({
            userId: user.id,
            symbol: sym,
            side: Math.random() > 0.46 ? 'BUY' : 'SELL',
            equityUsd: broker.equity,
            riskConfig,
            strategy: tickCounter % 2 === 0 ? 'M5 FVG Mean Reversion' : 'London Open Liquidity Sweep',
            confidenceScore: 86 + (tickCounter % 8),
            mode: bot.mode,
          });
          store.positions.unshift(pos);
          bot.lastSignalAt = new Date().toISOString();
          affectedUsers.add(user.id);
          await dispatchTelegramNotification(
            user.id,
            'trade_open',
            `Opened ${pos.mode.toUpperCase()} ${pos.side} ${pos.symbol} (${pos.lotSize} lots) @ ${pos.entryPrice}`
          );
        }
      }
    }

    if (closedTrades.length > 0 || affectedUsers.size > 0) {
      saveStore();
      affectedUsers.forEach((uid) => {
        const ws = buildUserWorkspace(uid);
        if (ws) broadcastToUser(uid, 'workspace:update', ws);
      });
    }
  }, 1500);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Forex Scalper platform listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AI Forex Scalper server:', err);
  process.exit(1);
});
