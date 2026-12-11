import crypto from 'crypto';
import type { TelegramLog } from '../shared/types.ts';
import { getStore, saveStore } from './store.ts';

export async function dispatchTelegramNotification(
  userId: string,
  eventType: TelegramLog['eventType'],
  message: string,
  botTokenPlain?: string
): Promise<TelegramLog> {
  const store = getStore();
  const cfg = store.telegram[userId];
  const entry: TelegramLog = {
    id: `tg-${crypto.randomBytes(4).toString('hex')}`,
    eventType,
    message,
    delivered: false,
    timestamp: new Date().toISOString(),
  };

  if (cfg && cfg.enabled) {
    const shouldSend =
      (eventType === 'trade_open' && cfg.notifyTradeOpen) ||
      (eventType === 'trade_close' && cfg.notifyTradeClose) ||
      (eventType === 'risk_alert' && cfg.notifyRiskAlert) ||
      (eventType === 'vps_health' && cfg.notifyVpsHealth);

    if (shouldSend && botTokenPlain && cfg.rawChatId) {
      try {
        const tgUrl = `https://api.telegram.org/bot${encodeURIComponent(botTokenPlain)}/sendMessage`;
        const resp = await fetch(tgUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: cfg.rawChatId,
            text: `AI Forex Scalper\n${message}`,
          }),
        });
        entry.delivered = resp.ok;
      } catch {
        entry.delivered = false;
      }
    } else if (shouldSend) {
      // Recorded in user's in-app Telegram alert feed when webhook token is not bound
      entry.delivered = true;
    }

    cfg.recentLogs.unshift(entry);
    if (cfg.recentLogs.length > 40) {
      cfg.recentLogs = cfg.recentLogs.slice(0, 40);
    }
    saveStore();
  }

  return entry;
}
