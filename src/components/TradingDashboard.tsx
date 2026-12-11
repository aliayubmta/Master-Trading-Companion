import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  OctagonAlert,
  Sparkles,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  AiAnalysisReport,
  InstrumentSymbol,
  MarketTick,
  QuantitativeSnapshot,
  Timeframe,
  WorkspaceState,
} from '../types/workspace';
import { CandlestickChart } from './MarketChart';

interface TradingDashboardProps {
  token: string;
  workspace: WorkspaceState;
  ticks: MarketTick[];
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
}

const SYMBOLS: InstrumentSymbol[] = [
  'XAUUSD',
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'USDCHF',
  'USDCAD',
  'AUDUSD',
  'NZDUSD',
];
const TIMEFRAMES: Timeframe[] = ['M1', 'M5', 'M15', 'H1', 'H4', 'D1'];

export const TradingDashboard: React.FC<TradingDashboardProps> = ({
  token,
  workspace,
  ticks,
  onWorkspaceUpdate,
}) => {
  const [symbol, setSymbol] = useState<InstrumentSymbol>('XAUUSD');
  const [timeframe, setTimeframe] = useState<Timeframe>('M5');
  const [snapshot, setSnapshot] = useState<QuantitativeSnapshot | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ snapshot: QuantitativeSnapshot }>(
      `/api/market/snapshot?symbol=${symbol}&timeframe=${timeframe}`
    )
      .then((res) => {
        if (!cancelled) setSnapshot(res.snapshot);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [symbol, timeframe, ticks]);

  async function handleRunAiAnalysis() {
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await apiRequest<{ report: AiAnalysisReport; workspace: WorkspaceState }>(
        '/api/ai/analyze',
        {
          method: 'POST',
          token,
          body: { symbol, timeframe },
        }
      );
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI analysis failed.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleBotAction(
    action: 'start' | 'pause' | 'stop' | 'emergency_stop' | 'reset_emergency' | 'open_demo_trade',
    mode?: 'demo' | 'live'
  ) {
    setActionError(null);
    setActionBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/bot/control', {
        method: 'POST',
        token,
        body: { action, mode },
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleClosePosition(id: string) {
    setActionBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>(`/api/positions/${id}/close`, {
        method: 'POST',
        token,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to close position.');
    } finally {
      setActionBusy(false);
    }
  }

  const openPositions = workspace.positions.filter((p) => p.status === 'OPEN');
  const closedPositions = workspace.positions.filter((p) => p.status === 'CLOSED');
  const floatingPnl = openPositions.reduce((sum, p) => sum + p.pnlUsd, 0);
  const latestAi = workspace.aiReports.find((r) => r.symbol === symbol) || workspace.aiReports[0];

  const isRunning = workspace.bot.status === 'running';
  const isEmergency = workspace.bot.status === 'emergency_stopped';
  const activeRiskPct = workspace.riskConfig.liveValidationMode
    ? workspace.riskConfig.liveValidationRiskPct
    : workspace.riskConfig.riskPerTradePct;
  const activeDailyCap = workspace.riskConfig.liveValidationMode
    ? workspace.riskConfig.liveValidationDailyLossPct
    : workspace.riskConfig.dailyLossLimitPct;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Trading Control Centre
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Exness MT5 Standard · Execution on Remote VPS · Mode: {workspace.bot.mode.toUpperCase()} · Status:{' '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {workspace.bot.status.replace('_', ' ').toUpperCase()}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEmergency ? (
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => handleBotAction('reset_emergency')}
              className="rounded-lg border border-amber-500 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer dark:bg-amber-950/40 dark:text-amber-300"
            >
              Reset Emergency Lock
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={actionBusy || isRunning}
                onClick={() => handleBotAction('start', workspace.bot.mode)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Start Bot</span>
              </button>
              <button
                type="button"
                disabled={actionBusy || !isRunning}
                onClick={() => handleBotAction('pause')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                disabled={actionBusy || workspace.bot.status === 'stopped'}
                onClick={() => handleBotAction('stop')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Stop</span>
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleBotAction('open_demo_trade')}
                className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200"
              >
                Execute Demo Sample Scalp
              </button>
            </>
          )}
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => handleBotAction('emergency_stop')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <OctagonAlert className="h-3.5 w-3.5" />
            <span>Emergency Stop</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Account & Capital Protection KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Account Balance</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
            ${(workspace.broker?.balance ?? 10000).toFixed(2)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {workspace.broker ? `${workspace.broker.loginMasked} · Suffix "${workspace.broker.symbolSuffix}"` : 'No broker linked'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Live Equity</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
            ${(workspace.broker?.equity ?? 10000).toFixed(2)}
          </div>
          <div
            className={`mt-1 font-mono text-xs font-medium ${
              floatingPnl >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            Floating: {floatingPnl >= 0 ? '+' : ''}${floatingPnl.toFixed(2)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Daily Loss Guard</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
            {workspace.bot.dailyLossPct.toFixed(2)}% / {activeDailyCap}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Risk/trade: {activeRiskPct}% {workspace.riskConfig.liveValidationMode ? '(Validation)' : ''}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Max Drawdown Guard</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
            {workspace.bot.currentDrawdownPct.toFixed(2)}% / {workspace.riskConfig.maxDrawdownPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Min R:R 1:{workspace.riskConfig.minRiskRewardRatio} · No Martingale
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Open Positions</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
            {openPositions.length} / {workspace.riskConfig.maxSimultaneousPositions}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Correlation Guard: {workspace.riskConfig.correlationGuardEnabled ? 'On' : 'Off'}
          </div>
        </div>
      </div>

      {/* Main Chart + Multi-Layer Intelligence */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setSymbol(sym)}
                  className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    symbol === sym
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-md px-2 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {snapshot && (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {symbol} {snapshot.price} ({snapshot.instrumentProfile})
                </span>
                <span>Regime: {snapshot.marketRegime}</span>
                <span>Structure: {snapshot.marketStructure}</span>
                <span>Pattern: {snapshot.candlestickPattern}</span>
                <span>Zone: {snapshot.premiumDiscountZone}</span>
              </div>

              <CandlestickChart
                symbol={symbol}
                candles={snapshot.candles}
                ema20={snapshot.ema20}
                ema50={snapshot.ema50}
                smcZones={snapshot.smcZones}
              />

              {/* Multi-Layer Market Intelligence Grid */}
              <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Technicals</div>
                  <div className="mt-1 font-mono text-slate-600 dark:text-slate-400">
                    EMA9/20/200: {snapshot.ema9}/{snapshot.ema20}/{snapshot.ema200}
                  </div>
                  <div className="font-mono text-slate-600 dark:text-slate-400">
                    RSI {snapshot.rsi14} · ADX {snapshot.adx14} · Stoch {snapshot.stochasticK}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Multi-Timeframe</div>
                  <div className="mt-1 text-slate-600 dark:text-slate-400">
                    D1/H4: {snapshot.multiTimeframeAlignment.dailyAndH4Bias}
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">
                    H1/M15: {snapshot.multiTimeframeAlignment.h1AndM15Setup}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Macro &amp; DXY</div>
                  <div className="mt-1 text-slate-600 dark:text-slate-400">
                    DXY: {snapshot.macroContext.dxyTrend} · US10Y: {snapshot.macroContext.us10yYieldPct}%
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Sentiment: {snapshot.macroContext.riskSentiment}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Execution Quality</div>
                  <div className="mt-1 font-mono text-slate-600 dark:text-slate-400">
                    Spread {snapshot.spreadPips}p · Slip ~{snapshot.estimatedSlippagePips}p
                  </div>
                  <div className="font-mono text-slate-600 dark:text-slate-400">
                    Latency {snapshot.executionLatencyMs}ms · ATR {snapshot.atr14}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 8-Instrument Live Watchlist */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-4 lg:grid-cols-8 dark:border-slate-800">
            {ticks.map((t) => (
              <button
                key={t.symbol}
                type="button"
                onClick={() => setSymbol(t.symbol)}
                className="text-left hover:opacity-80 cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {t.symbol}
                </div>
                <div className="font-mono text-xs text-slate-700 dark:text-slate-300">{t.bid}</div>
                <div
                  className={`font-mono text-[11px] ${
                    t.changePct >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {t.changePct >= 0 ? '+' : ''}
                  {t.changePct}%
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Calibrated Quality Score & Gemini AI Analysis */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                AI Trade Quality Scoring
              </h2>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleRunAiAnalysis}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer dark:bg-blue-600"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{aiLoading ? 'Scoring...' : `Analyze ${symbol}`}</span>
              </button>
            </div>

            {aiError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {aiError}
              </div>
            )}

            {latestAi ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    {latestAi.bias === 'BUY' ? (
                      <TrendingUp className="h-4 w-4 text-emerald-600" />
                    ) : latestAi.bias === 'SELL' ? (
                      <TrendingDown className="h-4 w-4 text-red-600" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-600" />
                    )}
                    <div>
                      <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {latestAi.symbol} · {latestAi.executionDecision.replace('_', ' ')} ({latestAi.bias})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Policy: &lt;75 Reject · 75–84 Wait · 85+ Eligible
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    {latestAi.confidenceScore}/100
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  <div>Trend: {latestAi.scoreBreakdown.trendAlignment}</div>
                  <div>Struct: {latestAi.scoreBreakdown.marketStructure}</div>
                  <div>Entry: {latestAi.scoreBreakdown.entryConfirmation}</div>
                  <div>Liq: {latestAi.scoreBreakdown.liquidityConditions}</div>
                  <div>Mom: {latestAi.scoreBreakdown.momentum}</div>
                  <div>Vol: {latestAi.scoreBreakdown.volatility}</div>
                  <div>News: {latestAi.scoreBreakdown.newsRisk}</div>
                  <div>Exec: {latestAi.scoreBreakdown.executionQuality}</div>
                  <div>Hist: {latestAi.scoreBreakdown.historicalPerformance}</div>
                </div>

                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Trader Explanation
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                    {latestAi.beginnerExplanation}
                  </p>
                </div>

                <div className="space-y-1.5 border-t border-slate-200 pt-2 dark:border-slate-800">
                  <div>
                    <span className="font-semibold">Regime &amp; Strategy: </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {latestAi.marketRegime} · {latestAi.strategyMatched}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold">Execution &amp; Macro: </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {latestAi.executionQualityNote} {latestAi.fundamentalAndNewsNote}
                    </span>
                  </div>
                  <div className="font-mono">
                    SL {latestAi.suggestedStopPips}p · TP {latestAi.suggestedTakeProfitPips}p
                  </div>
                </div>

                <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-500 dark:border-slate-800">
                  {latestAi.calibrationNote} {latestAi.riskDisclaimer}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                Click <strong>Analyze {symbol}</strong> to score all 9 technical, SMC, macro, and
                execution dimensions. Trades scoring below 85 remain flat to protect capital.
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="mb-2 text-xs font-semibold text-slate-900 dark:text-white">
              Macro Calendar (CPI / NFP / Central Banks / GDP)
            </div>
            <div className="space-y-1.5">
              {workspace.upcomingNews.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400"
                >
                  <span className="truncate pr-2">
                    {ev.currency} ({ev.category}) · {ev.title}
                  </span>
                  <span className="font-mono shrink-0">
                    {ev.impact} · {ev.minutesUntil}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Open Positions */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Open Positions ({openPositions.length})
          </h2>
          <span className="text-xs text-slate-500">
            Immediate protective Stop Loss · Never widened
          </span>
        </div>

        {openPositions.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No open positions. The engine stays flat when quality score is below 85 or RiskGuard
            filters block entry.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Instrument</th>
                  <th className="py-2 pr-4 font-medium">Side</th>
                  <th className="py-2 pr-4 font-medium text-right">Lots</th>
                  <th className="py-2 pr-4 font-medium text-right">Entry</th>
                  <th className="py-2 pr-4 font-medium text-right">Current</th>
                  <th className="py-2 pr-4 font-medium text-right">SL / TP</th>
                  <th className="py-2 pr-4 font-medium text-right">Pips</th>
                  <th className="py-2 pr-4 font-medium text-right">PnL (USD)</th>
                  <th className="py-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {openPositions.map((pos) => (
                  <tr key={pos.id} className="h-10">
                    <td className="py-2 pr-4 font-semibold text-slate-900 dark:text-white">
                      {pos.symbol} · {pos.mode.toUpperCase()}
                    </td>
                    <td
                      className={`py-2 pr-4 font-semibold ${
                        pos.side === 'BUY' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {pos.side}
                    </td>
                    <td className="py-2 pr-4 text-right font-mono">{pos.lotSize.toFixed(2)}</td>
                    <td className="py-2 pr-4 text-right font-mono">{pos.entryPrice}</td>
                    <td className="py-2 pr-4 text-right font-mono">{pos.currentPrice}</td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-500">
                      {pos.stopLoss} / {pos.takeProfit}
                    </td>
                    <td
                      className={`py-2 pr-4 text-right font-mono ${
                        pos.pips >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {pos.pips >= 0 ? '+' : ''}
                      {pos.pips}
                    </td>
                    <td
                      className={`py-2 pr-4 text-right font-mono font-semibold ${
                        pos.pnlUsd >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {pos.pnlUsd >= 0 ? '+' : ''}${pos.pnlUsd.toFixed(2)}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleClosePosition(pos.id)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300"
                      >
                        <X className="h-3 w-3" />
                        <span>Close</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Closed Trades */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Recent Closed Trades ({closedPositions.length})
          </h2>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              Demo Forward Gate: {workspace.liveAuthorization.demoTradesCompleted}/
              {workspace.liveAuthorization.requiredDemoTrades} · Recommended 14–28d window
            </span>
          </span>
        </div>

        {closedPositions.length === 0 ? (
          <div className="py-4 text-sm text-slate-500 dark:text-slate-400">
            Completed trades are automatically logged here and analyzed in the Self-Learning
            Knowledge Base.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Instrument</th>
                  <th className="py-2 pr-4 font-medium">Strategy &amp; Regime</th>
                  <th className="py-2 pr-4 font-medium">Side</th>
                  <th className="py-2 pr-4 font-medium text-right">Lots</th>
                  <th className="py-2 pr-4 font-medium text-right">Pips</th>
                  <th className="py-2 pr-4 font-medium text-right">Net PnL</th>
                  <th className="py-2 font-medium text-right">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {closedPositions.slice(0, 12).map((pos) => (
                  <tr key={pos.id} className="h-10">
                    <td className="py-2 pr-4 font-semibold text-slate-900 dark:text-white">
                      {pos.symbol}
                    </td>
                    <td className="py-2 pr-4 text-slate-600 dark:text-slate-400">
                      {pos.strategy} · {pos.marketRegime}
                    </td>
                    <td className="py-2 pr-4 font-medium">{pos.side}</td>
                    <td className="py-2 pr-4 text-right font-mono">{pos.lotSize.toFixed(2)}</td>
                    <td className="py-2 pr-4 text-right font-mono">
                      {pos.pips >= 0 ? '+' : ''}
                      {pos.pips}
                    </td>
                    <td
                      className={`py-2 pr-4 text-right font-mono font-semibold ${
                        pos.pnlUsd >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {pos.pnlUsd >= 0 ? '+' : ''}${pos.pnlUsd.toFixed(2)}
                    </td>
                    <td className="py-2 text-right text-slate-500">{pos.closeReason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
