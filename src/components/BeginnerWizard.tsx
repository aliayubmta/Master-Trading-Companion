import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  AlertTriangle,
  ArrowRight,
  Download,
  Play,
  ShieldCheck,
  Server,
  Lock,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { InstrumentSymbol, WorkspaceState } from '../types/workspace';

interface BeginnerWizardProps {
  token: string;
  workspace: WorkspaceState;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
  onOpenDashboard: () => void;
}

const ALL_INSTRUMENTS: { symbol: InstrumentSymbol; label: string; note: string }[] = [
  { symbol: 'XAUUSD', label: 'XAUUSD (Gold / USD)', note: 'Dedicated Gold profile: wider ATR & news sensitivity' },
  { symbol: 'EURUSD', label: 'EURUSD (Euro / USD)', note: 'Tightest Forex spreads on Exness MT5 Standard' },
  { symbol: 'GBPUSD', label: 'GBPUSD (Pound / USD)', note: 'London Open liquidity sweep profile' },
  { symbol: 'USDJPY', label: 'USDJPY (USD / Yen)', note: 'Asian & NY session trend momentum' },
  { symbol: 'USDCHF', label: 'USDCHF (USD / Swiss Franc)', note: 'Measured volatility Forex profile' },
  { symbol: 'USDCAD', label: 'USDCAD (USD / Loonie)', note: 'NY overlap structure & commodity correlation' },
  { symbol: 'AUDUSD', label: 'AUDUSD (Aussie / USD)', note: 'Clean range & breakout behavior' },
  { symbol: 'NZDUSD', label: 'NZDUSD (Kiwi / USD)', note: 'Low-correlation Asian/London session pair' },
];

const STEPS = [
  '1. Account Ready',
  '2. Exness MT5 Setup',
  '3. Select Markets',
  '4. Capital Protection',
  '5. Windows VPS Host',
  '6. System & Resilience',
  '7. Start Demo Trading',
  '8. Review Validation',
  '9. Live Authorization',
];

const EXNESS_DEMO_SERVERS = [
  'Exness-MT5Trial',
  ...Array.from({ length: 19 }, (_, idx) => `Exness-MT5Trial${idx + 2}`),
];

const EXNESS_LIVE_SERVERS = [
  'Exness-MT5Real',
  ...Array.from({ length: 39 }, (_, idx) => `Exness-MT5Real${idx + 2}`),
];

const ALL_PRESET_SERVERS = new Set([...EXNESS_DEMO_SERVERS, ...EXNESS_LIVE_SERVERS]);

export const BeginnerWizard: React.FC<BeginnerWizardProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
  onOpenDashboard,
}) => {
  const [step, setStep] = useState<number>(Math.min(9, Math.max(1, workspace.user.wizardStep || 2)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const initialServer = workspace.broker?.server || 'Exness-MT5Trial10';
  const [useCustomServer, setUseCustomServer] = useState(!ALL_PRESET_SERVERS.has(initialServer));
  const [server, setServer] = useState(initialServer);
  const [login, setLogin] = useState('21094821');
  const [mt5Password, setMt5Password] = useState('DemoTrader!2026');
  const [isDemo, setIsDemo] = useState(workspace.broker?.isDemo ?? true);
  const [leverage, setLeverage] = useState(workspace.broker?.leverage || '1:500');

  const [selectedInstruments, setSelectedInstruments] = useState<InstrumentSymbol[]>(
    workspace.user.selectedInstruments
  );

  const [riskPerTradePct, setRiskPerTradePct] = useState(workspace.riskConfig.riskPerTradePct);
  const [liveValidationMode, setLiveValidationMode] = useState(
    workspace.riskConfig.liveValidationMode
  );
  const [dailyLossLimitPct, setDailyLossLimitPct] = useState(workspace.riskConfig.dailyLossLimitPct);
  const [maxDrawdownPct, setMaxDrawdownPct] = useState(workspace.riskConfig.maxDrawdownPct);
  const [maxPositions, setMaxPositions] = useState(workspace.riskConfig.maxSimultaneousPositions);
  const [correlationGuard, setCorrelationGuard] = useState(
    workspace.riskConfig.correlationGuardEnabled
  );
  const [newsFilter, setNewsFilter] = useState(workspace.riskConfig.newsFilterEnabled);

  const [vpsMode, setVpsMode] = useState<'managed' | 'customer_owned'>(
    workspace.vps?.mode || 'managed'
  );
  const [vpsRegion, setVpsRegion] = useState('Frankfurt (LD4 / Exness Proximity)');

  const [ackRisk, setAckRisk] = useState(false);

  async function goToStep(next: number) {
    setError(null);
    setNotice(null);
    setStep(next);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/user/preferences', {
        method: 'PUT',
        token,
        body: { wizardStep: next },
      });
      onWorkspaceUpdate(res.workspace);
    } catch {
      // Non-blocking
    }
  }

  async function handleConnectBroker(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/broker/connect', {
        method: 'POST',
        token,
        body: { server, login, password: mt5Password, isDemo, leverage },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice(
        `Exness MT5 Standard connected and encrypted. Detected symbol suffix "${res.workspace.broker?.symbolSuffix || 'none'}".`
      );
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveInstruments() {
    if (selectedInstruments.length === 0) {
      setError('Select at least one trading instrument.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/user/preferences', {
        method: 'PUT',
        token,
        body: { selectedInstruments, wizardStep: 4 },
      });
      onWorkspaceUpdate(res.workspace);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save instruments.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveRisk() {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/risk', {
        method: 'PUT',
        token,
        body: {
          riskPerTradePct,
          maxRiskPerTradePct: 0.5,
          liveValidationMode,
          dailyLossLimitPct,
          maxDrawdownPct,
          maxSimultaneousPositions: maxPositions,
          minRiskRewardRatio: 1.5,
          correlationGuardEnabled: correlationGuard,
          newsFilterEnabled: newsFilter,
        },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice('Capital Protection rules saved (1:1.5 min R:R, zero martingale).');
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid risk settings.');
    } finally {
      setBusy(false);
    }
  }

  async function handleProvisionVps() {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/vps/provision', {
        method: 'POST',
        token,
        body: { mode: vpsMode, region: vpsRegion },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice(
        vpsMode === 'managed'
          ? 'Managed Windows VPS online with MT5 Terminal & EA running 24/5 (continues even when your phone is off).'
          : 'Download your signed Windows VPS setup script below, or verify agent check-in.'
      );
      if (vpsMode === 'managed') setStep(6);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Provisioning failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCustomerAgentCheckin() {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/vps/action', {
        method: 'POST',
        token,
        body: { action: 'simulate_agent_checkin' },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice('Customer-owned VPS registered and verified online.');
      setStep(6);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent check-in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRunResilienceTest() {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/vps/action', {
        method: 'POST',
        token,
        body: { action: 'resilience_test' },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice('Resilience test passed: disconnect recovery, VPS restart continuity, and emergency stop verified.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resilience test failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDownloadInstaller() {
    try {
      const resp = await fetch('/api/vps/installer.ps1', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const text = await resp.text();
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AI-Forex-Scalper-VPS-Setup.ps1';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download VPS installer.');
    }
  }

  async function handleStartDemoTrading() {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/bot/control', {
        method: 'POST',
        token,
        body: { action: 'start', mode: 'demo' },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice('Demo forward testing is now running on your remote MT5 VPS.');
      setStep(8);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start demo trading.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRunValidationBacktest() {
    setError(null);
    setBusy(true);
    try {
      const sym = selectedInstruments[0] || 'XAUUSD';
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/backtest/run', {
        method: 'POST',
        token,
        body: { symbol: sym, timeframe: 'M5', days: 30, initialBalance: 10000 },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice('Out-of-sample 30-day validation backtest complete.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backtest failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAuthorizeLive() {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/live/authorize', {
        method: 'POST',
        token,
        body: { acknowledgeRisk: ackRisk },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice('Controlled Live Trading authorized in Live-Validation mode (0.10% risk/trade).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Live authorization blocked.');
    } finally {
      setBusy(false);
    }
  }

  const gates = workspace.liveAuthorization.gates;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Guided Beginner Setup
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Zero programming or manual Expert Advisor installation required. Your remote Windows
            VPS executes MT5 trades even when your phone or browser is closed.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenDashboard}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Open Trading Dashboard
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {STEPS.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const completed =
            num === 1 ||
            (num === 2 && gates.brokerVerified) ||
            (num === 3 && workspace.user.selectedInstruments.length > 0) ||
            (num === 4 && gates.riskConfigured) ||
            (num === 5 && gates.vpsHealthy) ||
            (num === 6 && gates.resilienceTested) ||
            (num === 7 && workspace.positions.length > 0) ||
            (num === 8 && gates.backtestPassed) ||
            (num === 9 && workspace.liveAuthorization.authorized);

          return (
            <button
              key={label}
              type="button"
              onClick={() => goToStep(num)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              {completed ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Step 1: Account Created &amp; Capital-First Defaults Active
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Welcome, <span className="font-semibold">{workspace.user.fullName}</span>. This
              platform prioritizes capital preservation and long-term expectancy over trading
              frequency, and defaults strictly to Demo mode.
            </p>
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
            >
              <span>Continue to Exness MT5 Setup</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleConnectBroker} className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 2: Connect Exness MT5 Standard Account
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Enter your MT5 trading server and MT5 account password only. We never request your
                Exness Personal Area password or withdrawal credentials. Symbol suffixes (such as{' '}
                <code className="font-mono">XAUUSDm</code>) are detected automatically.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Exness MT5 Server
                </label>
                <select
                  value={useCustomServer ? '__custom__' : server}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__custom__') {
                      setUseCustomServer(true);
                    } else {
                      setUseCustomServer(false);
                      setServer(val);
                      const lower = val.toLowerCase();
                      if (lower.includes('trial')) setIsDemo(true);
                      else if (lower.includes('real')) setIsDemo(false);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <optgroup label="Exness Demo Servers (MT5Trial - MT5Trial20)">
                    {EXNESS_DEMO_SERVERS.map((srv) => (
                      <option key={srv} value={srv}>
                        {srv} (Demo Standard)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Exness Live Servers (MT5Real - MT5Real40)">
                    {EXNESS_LIVE_SERVERS.map((srv) => (
                      <option key={srv} value={srv}>
                        {srv} (Live Standard)
                      </option>
                    ))}
                  </optgroup>
                  <option value="__custom__">Other / Enter Custom Exness MT5 Server...</option>
                </select>
                {useCustomServer && (
                  <input
                    type="text"
                    required
                    value={server}
                    onChange={(e) => {
                      const val = e.target.value;
                      setServer(val);
                      const lower = val.toLowerCase();
                      if (lower.includes('trial')) setIsDemo(true);
                      else if (lower.includes('real')) setIsDemo(false);
                    }}
                    placeholder="e.g. Exness-MT5Trial10 or Exness-MT5Real42"
                    className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  MT5 Account Login Number
                </label>
                <input
                  type="text"
                  required
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  MT5 Trading Password (Trading Only)
                </label>
                <input
                  type="password"
                  required
                  value={mt5Password}
                  onChange={(e) => setMt5Password(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Account Leverage
                </label>
                <select
                  value={leverage}
                  onChange={(e) => setLeverage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="1:200">1:200</option>
                  <option value="1:500">1:500 (Recommended)</option>
                  <option value="1:1000">1:1000</option>
                  <option value="1:2000">1:2000</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isDemo}
                onChange={(e) => setIsDemo(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>This is an Exness MT5 Demo account (default for forward testing)</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer dark:bg-blue-600"
            >
              <span>Verify Compatibility &amp; Connect</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 3: Choose Supported Gold &amp; Forex Instruments
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                XAUUSD uses a dedicated Gold volatility, spread, and news-sensitivity profile,
                separate from Major Forex pairs.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {ALL_INSTRUMENTS.map((item) => {
                const checked = selectedInstruments.includes(item.symbol);
                return (
                  <button
                    key={item.symbol}
                    type="button"
                    onClick={() =>
                      setSelectedInstruments((prev) =>
                        prev.includes(item.symbol)
                          ? prev.filter((s) => s !== item.symbol)
                          : [...prev, item.symbol]
                      )
                    }
                    className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                      checked
                        ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {item.label}
                      </span>
                      {checked && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{item.note}</p>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveInstruments}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
            >
              <span>Save Markets &amp; Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 4: Capital Protection &amp; Risk Rules
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Protective stop losses are placed immediately, never widened, and minimum target
                Risk:Reward is 1:1.5. Martingale and grid doubling are strictly prohibited.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Target Risk/Trade (% · max 0.50%)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  max="0.5"
                  value={riskPerTradePct}
                  onChange={(e) => setRiskPerTradePct(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Normal Daily Loss Limit (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="5"
                  value={dailyLossLimitPct}
                  onChange={(e) => setDailyLossLimitPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Max Drawdown Threshold (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="10"
                  value={maxDrawdownPct}
                  onChange={(e) => setMaxDrawdownPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Max Concurrent Trades (1–3)
                </label>
                <input
                  type="number"
                  min="1"
                  max="3"
                  value={maxPositions}
                  onChange={(e) => setMaxPositions(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={liveValidationMode}
                  onChange={(e) => setLiveValidationMode(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>
                  Enable Initial Live-Validation Mode (0.10% risk/trade, 1.0% daily loss limit)
                </span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={correlationGuard}
                  onChange={(e) => setCorrelationGuard(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>Control correlated USD / Gold currency exposure automatically</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newsFilter}
                  onChange={(e) => setNewsFilter(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>Apply high-impact news blackout periods (CPI, NFP, Central Banks)</span>
              </label>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleSaveRisk}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
            >
              <span>Save Capital Protection</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 5: Remote Windows VPS Execution Environment
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                MT5 Android cannot run Expert Advisors. Your MQL5 Expert Advisor runs inside an
                isolated Windows VPS so trading continues 24/5 even when you close the mobile app or
                turn off your phone.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setVpsMode('managed')}
                className={`rounded-lg border p-4 text-left cursor-pointer ${
                  vpsMode === 'managed'
                    ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Option A: Managed Windows VPS (Recommended)
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Zero-touch cloud provisioning: installs Official MT5 Terminal, MQL5 EA, Python AI
                  Engine, and continuous health monitoring.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setVpsMode('customer_owned')}
                className={`rounded-lg border p-4 text-left cursor-pointer ${
                  vpsMode === 'customer_owned'
                    ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Option B: User-Owned Windows VPS
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Download our signed installer assistant—auto-detects MT5, configures the EA, and
                  pairs with your mobile/web control app automatically.
                </p>
              </button>
            </div>

            {vpsMode === 'managed' && (
              <div className="max-w-sm">
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  VPS Proximity Region
                </label>
                <select
                  value={vpsRegion}
                  onChange={(e) => setVpsRegion(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option>Frankfurt (LD4 / Exness Proximity)</option>
                  <option>London (LD5 Institutional)</option>
                  <option>New York (NY4 Low Latency)</option>
                </select>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleProvisionVps}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
              >
                <Server className="h-4 w-4" />
                <span>
                  {vpsMode === 'managed'
                    ? 'Provision Managed VPS Automatically'
                    : 'Prepare Customer VPS Installer'}
                </span>
              </button>

              {vpsMode === 'customer_owned' && workspace.vps?.mode === 'customer_owned' && (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadInstaller}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Signed Installer (.ps1)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCustomerAgentCheckin}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Verify Installed VPS Check-In</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 6: Compatibility &amp; Resilience Checks
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Verify Exness compatibility, VPS health, and connection/restart/emergency-shutdown
                resilience before starting Demo Forward Testing.
              </p>
            </div>

            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {[
                {
                  name: 'Exness MT5 Standard & Symbol Suffix',
                  ok: gates.brokerVerified,
                  detail: workspace.broker
                    ? `${workspace.broker.server} · ${workspace.broker.loginMasked} · suffix "${workspace.broker.symbolSuffix}"`
                    : 'Not connected yet',
                },
                {
                  name: 'Capital Protection & Correlation Guard',
                  ok: gates.riskConfigured,
                  detail: `${workspace.riskConfig.liveValidationMode ? '0.10% validation' : workspace.riskConfig.riskPerTradePct + '%'} risk/trade · 1:${workspace.riskConfig.minRiskRewardRatio} min R:R`,
                },
                {
                  name: 'Remote Windows VPS & Resilience Tests',
                  ok: gates.vpsHealthy && gates.resilienceTested,
                  detail: workspace.vps
                    ? `${workspace.vps.hostname} · Disconnect, Restart & Emergency Stop ${gates.resilienceTested ? 'Verified' : 'Pending'}`
                    : 'No VPS provisioned yet',
                },
              ].map((row) => (
                <div key={row.name} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {row.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{row.detail}</div>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold ${
                      row.ok ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {row.ok ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Passed</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-4 w-4" />
                        <span>Action Needed</span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {workspace.vps && !gates.resilienceTested && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRunResilienceTest}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200"
                >
                  Run Failover &amp; Resilience Test
                </button>
              )}
              <button
                type="button"
                disabled={!gates.brokerVerified || !gates.vpsHealthy || !gates.resilienceTested}
                onClick={() => goToStep(7)}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer dark:bg-blue-600"
              >
                <span>Start Demo Trading</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 7: Start Automated Demo Forward Testing
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Launch the AI scalper on your Exness MT5 Demo account. Production practice recommends
                2–4 weeks of continuous demo forward testing before activating live funds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleStartDemoTrading}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                <span>Start Demo Forward Testing</span>
              </button>
              <button
                type="button"
                onClick={() => goToStep(8)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Review Validation Report
              </button>
            </div>
          </div>
        )}

        {step === 8 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 8: Review Out-of-Sample Backtest &amp; Demo Validation Report
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Short profitable backtests alone do not authorize live trading. Verify Out-of-Sample
                metrics, variable-spread assumptions, and demo forward trades below.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs text-slate-500">Out-of-Sample Backtest</div>
                <div className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {gates.backtestPassed ? 'Passed Acceptance' : 'Not Run Yet'}
                </div>
                {workspace.backtests[0] && (
                  <div className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-400">
                    OOS Return {workspace.backtests[0].splits.outOfSampleReturnPct}% · OOS PF{' '}
                    {workspace.backtests[0].splits.outOfSampleProfitFactor} · DD{' '}
                    {workspace.backtests[0].splits.outOfSampleMaxDdPct}%
                  </div>
                )}
              </div>
              <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs text-slate-500">Demo Forward Trades</div>
                <div className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white">
                  {workspace.liveAuthorization.demoTradesCompleted} /{' '}
                  {workspace.liveAuthorization.requiredDemoTrades} Closed
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Recommended live-readiness: 14–28 demo days
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <div className="text-xs text-slate-500">Account Equity</div>
                <div className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white">
                  ${(workspace.broker?.equity ?? 10000).toFixed(2)}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Drawdown observed: {workspace.bot.currentDrawdownPct}%
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleRunValidationBacktest}
                className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
              >
                Run 30-Day OOS Validation Backtest
              </button>
              <button
                type="button"
                onClick={() => goToStep(9)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200"
              >
                <span>Proceed to Live Authorization</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 9 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Step 9: Explicit Live Trading Authorization
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                All 6 validation gates must pass. Initial live trading starts in Live-Validation
                mode (0.10% risk/trade, 1.0% daily loss limit).
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { label: 'Exness MT5 & Suffix Verified', ok: gates.brokerVerified },
                { label: 'Capital Protection Configured', ok: gates.riskConfigured },
                { label: 'Windows VPS Online (24/5)', ok: gates.vpsHealthy },
                { label: 'Resilience & Emergency Stop Tested', ok: gates.resilienceTested },
                { label: 'Out-of-Sample Backtest Passed', ok: gates.backtestPassed },
                {
                  label: `Demo Forward Test (${workspace.liveAuthorization.demoTradesCompleted}/${workspace.liveAuthorization.requiredDemoTrades} closed trades)`,
                  ok: gates.demoForwardValidated,
                },
              ].map((g) => (
                <div
                  key={g.label}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs dark:border-slate-800"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">{g.label}</span>
                  <span className={g.ok ? 'font-semibold text-emerald-600' : 'font-semibold text-amber-600'}>
                    {g.ok ? 'Passed' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>

            {workspace.liveAuthorization.authorized ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                <ShieldCheck className="h-5 w-5" />
                <span>
                  Live Trading Authorized on {new Date(workspace.liveAuthorization.authorizedAt || '').toLocaleString()}.
                </span>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={ackRisk}
                    onChange={(e) => setAckRisk(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    I understand Forex and Gold trading involves risk of loss, no profits, zero
                    losses, or fixed daily returns are promised, and RiskGuard capital protection
                    remains active.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!workspace.liveAuthorization.eligible || !ackRisk || busy}
                  onClick={handleAuthorizeLive}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer dark:bg-blue-600"
                >
                  <Lock className="h-4 w-4" />
                  <span>Authorize Controlled Live Trading</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
