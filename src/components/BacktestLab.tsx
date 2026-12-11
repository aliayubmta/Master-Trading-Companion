import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, BarChart3 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { BacktestResult, InstrumentSymbol, Timeframe, WorkspaceState } from '../types/workspace';
import { EquityCurveChart } from './MarketChart';

interface BacktestLabProps {
  token: string;
  workspace: WorkspaceState;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
}

export const BacktestLab: React.FC<BacktestLabProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
}) => {
  const [symbol, setSymbol] = useState<InstrumentSymbol>('XAUUSD');
  const [timeframe, setTimeframe] = useState<Timeframe>('M5');
  const [days, setDays] = useState(30);
  const [initialBalance, setInitialBalance] = useState(10000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ result: BacktestResult; workspace: WorkspaceState }>(
        '/api/backtest/run',
        {
          method: 'POST',
          token,
          body: { symbol, timeframe, days, initialBalance },
        }
      );
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backtest failed.');
    } finally {
      setBusy(false);
    }
  }

  const activeResult = workspace.backtests[0] || null;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Multi-Regime &amp; Out-of-Sample Backtesting
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Separates Training, Validation, and Out-of-Sample splits with realistic variable Exness
          spreads, slippage, and zero-martingale RiskGuard limits.
        </p>
      </div>

      <form
        onSubmit={handleRun}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Instrument (All 8 Supported)
          </label>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value as InstrumentSymbol)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="XAUUSD">XAUUSD (Gold)</option>
            <option value="EURUSD">EURUSD</option>
            <option value="GBPUSD">GBPUSD</option>
            <option value="USDJPY">USDJPY</option>
            <option value="USDCHF">USDCHF</option>
            <option value="USDCAD">USDCAD</option>
            <option value="AUDUSD">AUDUSD</option>
            <option value="NZDUSD">NZDUSD</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Timeframe
          </label>
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as Timeframe)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="M1">M1</option>
            <option value="M5">M5</option>
            <option value="M15">M15</option>
            <option value="H1">H1</option>
            <option value="H4">H4</option>
            <option value="D1">D1</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Window (7–365 Days)
          </label>
          <input
            type="number"
            min={7}
            max={365}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
            Starting Balance ($)
          </label>
          <input
            type="number"
            min={500}
            max={500000}
            step={500}
            value={initialBalance}
            onChange={(e) => setInitialBalance(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer dark:bg-blue-600"
          >
            <BarChart3 className="h-4 w-4" />
            <span>{busy ? 'Simulating...' : 'Run Backtest'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {activeResult ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Final Balance</div>
              <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
                ${activeResult.finalBalance.toFixed(2)}
              </div>
              <div className="mt-1 font-mono text-xs text-emerald-600">
                {activeResult.returnPct >= 0 ? '+' : ''}
                {activeResult.returnPct}%
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Win Rate &amp; Sample</div>
              <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
                {activeResult.winRatePct}%
              </div>
              <div className="mt-1 text-xs text-slate-500">{activeResult.totalTrades} trades</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Out-of-Sample PF</div>
              <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
                {activeResult.splits.outOfSampleProfitFactor}
              </div>
              <div className="mt-1 text-xs text-slate-500">In-Sample PF: {activeResult.profitFactor}</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Max Drawdown</div>
              <div className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white">
                {activeResult.maxDrawdownPct}%
              </div>
              <div className="mt-1 text-xs text-slate-500">
                OOS DD: {activeResult.splits.outOfSampleMaxDdPct}%
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500">Acceptance Gate</div>
              <div
                className={`mt-1 flex items-center gap-1.5 font-display text-base font-semibold ${
                  activeResult.passedAcceptanceGate ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {activeResult.passedAcceptanceGate ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Passed</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4" />
                    <span>Review</span>
                  </>
                )}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {activeResult.regimesTested.join(', ')}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Equity Curve ({activeResult.symbol} · {activeResult.days} days)
              </h2>
              <div className="font-mono text-xs text-slate-500">
                Train {activeResult.splits.trainingReturnPct}% · Val{' '}
                {activeResult.splits.validationReturnPct}% · OOS{' '}
                {activeResult.splits.outOfSampleReturnPct}%
              </div>
            </div>
            <EquityCurveChart
              points={activeResult.equityCurve}
              initialBalance={activeResult.initialBalance}
            />
            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
              {activeResult.gateNotes.map((n) => (
                <div key={n}>{n}</div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 font-display text-base font-semibold text-slate-900 dark:text-white">
              Simulated Trade Sample (Variable Spread &amp; Slippage Modeled)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Split</th>
                    <th className="py-2 pr-4 font-medium">Strategy</th>
                    <th className="py-2 pr-4 font-medium">Side</th>
                    <th className="py-2 pr-4 font-medium text-right">Lots</th>
                    <th className="py-2 pr-4 font-medium text-right">Spread / Slip</th>
                    <th className="py-2 pr-4 font-medium text-right">Pips</th>
                    <th className="py-2 font-medium text-right">PnL (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeResult.trades.map((tr) => (
                    <tr key={tr.id} className="h-9">
                      <td className="py-2 pr-4 font-mono text-slate-500">{tr.datasetSplit}</td>
                      <td className="py-2 pr-4 text-slate-800 dark:text-slate-200">{tr.strategy}</td>
                      <td className="py-2 pr-4 font-semibold">{tr.side}</td>
                      <td className="py-2 pr-4 text-right font-mono">{tr.lotSize.toFixed(2)}</td>
                      <td className="py-2 pr-4 text-right font-mono text-slate-500">
                        {tr.spreadPips}p / {tr.slippagePips}p
                      </td>
                      <td className="py-2 pr-4 text-right font-mono">
                        {tr.pips >= 0 ? '+' : ''}
                        {tr.pips}
                      </td>
                      <td
                        className={`py-2 text-right font-mono font-semibold ${
                          tr.pnlUsd >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {tr.pnlUsd >= 0 ? '+' : ''}${tr.pnlUsd.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No historical backtests run yet. Choose any of the 8 supported instruments and click Run
          Backtest above.
        </div>
      )}
    </div>
  );
};
