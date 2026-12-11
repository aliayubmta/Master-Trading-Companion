import React, { useEffect, useState } from 'react';
import {
  Monitor,
  Smartphone,
  Bell,
  CreditCard,
  Code2,
  Download,
  Play,
  Pause,
  OctagonAlert,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { SubscriptionPlan, WorkspaceState } from '../types/workspace';
import { PWAInstallButton } from './PWAInstallButton';

interface BlueprintFile {
  id: string;
  filename: string;
  category: string;
  language: string;
  summary: string;
  content: string;
}

interface CompanionAppsViewProps {
  token: string;
  workspace: WorkspaceState;
  activeTab: 'desktop' | 'mobile' | 'notifications' | 'architecture';
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
}

export const CompanionAppsView: React.FC<CompanionAppsViewProps> = ({
  token,
  workspace,
  activeTab,
  onWorkspaceUpdate,
}) => {
  const [blueprints, setBlueprints] = useState<BlueprintFile[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string>('android-apk-build');
  const [tgEnabled, setTgEnabled] = useState(workspace.telegram.enabled);
  const [tgBotToken, setTgBotToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (activeTab === 'architecture' && blueprints.length === 0) {
      apiRequest<{ files: BlueprintFile[] }>('/api/blueprints')
        .then((res) => setBlueprints(res.files))
        .catch(() => {});
    }
  }, [activeTab, blueprints.length]);

  async function handleBotCommand(action: 'start' | 'pause' | 'stop' | 'emergency_stop') {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/bot/control', {
        method: 'POST',
        token,
        body: { action, mode: workspace.bot.mode },
      });
      onWorkspaceUpdate(res.workspace);
      setStatusMsg(`Command "${action}" executed against remote Windows VPS.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTelegram(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/telegram', {
        method: 'PUT',
        token,
        body: {
          enabled: tgEnabled,
          botToken: tgBotToken || undefined,
          chatId: tgChatId || undefined,
        },
      });
      onWorkspaceUpdate(res.workspace);
      setStatusMsg('Telegram notification preferences saved.');
      setTgBotToken('');
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePlan(plan: SubscriptionPlan) {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/billing/plan', {
        method: 'PUT',
        token,
        body: { plan },
      });
      onWorkspaceUpdate(res.workspace);
      setStatusMsg(`Subscription switched to ${plan.toUpperCase()}.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!supportSubject.trim()) return;
    setBusy(true);
    try {
      await apiRequest('/api/support/tickets', {
        method: 'POST',
        token,
        body: { subject: supportSubject, priority: 'normal' },
      });
      setSupportSubject('');
      setStatusMsg('Support ticket submitted to platform engineering team.');
    } finally {
      setBusy(false);
    }
  }

  function downloadBlueprint(file: BlueprintFile) {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeFile = blueprints.find((b) => b.id === selectedFileId) || blueprints[0];
  const latestReport = workspace.aiReports[0];

  if (activeTab === 'desktop') {
    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Desktop Application (Tauri Control Centre)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Desktop management shell for Exness broker setup, remote VPS diagnostics, and live
            bot control.
          </p>
        </div>

        {statusMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            {statusMsg}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Monitor className="h-4 w-4" />
              <span>AI Forex Scalper Desktop · Tauri v1.5.2</span>
            </div>
            <span className="font-mono text-xs text-slate-500">
              {workspace.broker?.server || 'Exness MT5 Not Linked'}
            </span>
          </div>

          <div className="grid gap-6 p-6 lg:grid-cols-3">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-500">Installation &amp; Diagnostics</div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span>Exness MT5 Terminal</span>
                  <span className="font-semibold text-emerald-600">
                    {workspace.broker ? 'Verified' : 'Pending'}
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span>Remote Windows VPS EA</span>
                  <span className="font-semibold text-emerald-600">
                    {workspace.vps ? workspace.vps.status : 'Ready'}
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span>Capital Protection</span>
                  <span className="font-semibold text-emerald-600">
                    {workspace.riskConfig.liveValidationMode ? '0.10% Validation' : `${workspace.riskConfig.riskPerTradePct}%`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>WebSocket Telemetry</span>
                  <span className="font-semibold text-emerald-600">Connected</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-500">Live Bot Control</div>
              <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
                ${(workspace.broker?.equity ?? 10000).toFixed(2)}
              </div>
              <div className="text-xs text-slate-500">
                Status: {workspace.bot.status.toUpperCase()} · {workspace.bot.mode.toUpperCase()}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBotCommand('start')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Start</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBotCommand('pause')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold cursor-pointer dark:border-slate-700"
                >
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBotCommand('emergency_stop')}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <OctagonAlert className="h-3.5 w-3.5" />
                  <span>Emergency Stop</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-500">Recent System Audit</div>
              <div className="max-h-40 space-y-2 overflow-y-auto text-xs text-slate-600 dark:text-slate-400">
                {workspace.auditEvents.slice(0, 6).map((ev) => (
                  <div key={ev.id} className="border-b border-slate-100 pb-1.5 dark:border-slate-800">
                    <div>{ev.message}</div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'mobile') {
    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            One-APK Android Customer Experience
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Customers install a single Android APK with zero computer, command prompt, or manual EA
            setup. Actual MT5 EA execution runs inside the remote Managed Windows VPS—continuing
            even when the APK is closed or the phone is switched off.
          </p>
        </div>

        {statusMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            {statusMsg}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-sm rounded-3xl border-4 border-slate-800 bg-slate-50 p-5 shadow-lg dark:border-slate-700 dark:bg-slate-950">
              <div className="mb-4 flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-900 dark:text-white">
                  AI Forex Scalper APK · v2.5.0
                </span>
                <Smartphone className="h-4 w-4" />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs text-slate-500">
                  Exness MT5 {workspace.bot.mode.toUpperCase()} · {workspace.user.operatingMode === 'beginner' ? 'Easy Mode' : 'Advanced'}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                  ${(workspace.broker?.equity ?? 10000).toFixed(2)}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  VPS: {workspace.vps?.hostname || 'Managed VPS Ready'} ({workspace.vps?.status || 'online'})
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBotCommand('start')}
                  className="rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Start
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBotCommand('pause')}
                  className="rounded-lg border border-slate-300 bg-white py-2.5 text-xs font-semibold text-slate-800 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Pause
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBotCommand('emergency_stop')}
                  className="rounded-lg bg-red-600 py-2.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Emergency
                </button>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="font-semibold text-slate-900 dark:text-white">
                  RiskGuard &amp; AI Explanation
                </div>
                <div className="mt-2 space-y-1 font-mono text-slate-600 dark:text-slate-400">
                  <div>Daily Loss: {workspace.bot.dailyLossPct}% / {workspace.riskConfig.liveValidationMode ? workspace.riskConfig.liveValidationDailyLossPct : workspace.riskConfig.dailyLossLimitPct}%</div>
                  <div>Max DD: {workspace.bot.currentDrawdownPct}% / {workspace.riskConfig.maxDrawdownPct}%</div>
                  <div>Open Trades: {workspace.positions.filter((p) => p.status === 'OPEN').length} / {workspace.riskConfig.maxSimultaneousPositions}</div>
                </div>
                {latestReport && (
                  <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {latestReport.symbol} ({latestReport.confidenceScore}/100): {latestReport.beginnerExplanation}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 space-y-3 dark:border-blue-900/50 dark:bg-blue-950/30">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Install on Your Android Phone
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Because this cloud sandbox runs Node.js without Android SDK/Gradle, use{' '}
                    <strong>Install on Phone</strong> for an instant home-screen app today, or
                    download the GitHub Actions workflow below to compile a standalone{' '}
                    <code className="font-mono">.apk</code> file in the cloud with zero local SDK
                    setup.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => {
                    const yml = `name: Build Android APK
on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21
      - name: Install & Build Web Bundle
        run: |
          npm ci
          npm run build
      - name: Wrap with Capacitor Android & Compile APK
        run: |
          npm install @capacitor/core @capacitor/cli @capacitor/android
          npx cap init "AI Forex Scalper" "com.aiforexscalper.app" --web-dir dist
          node -e 'const fs=require("fs");const c=JSON.parse(fs.readFileSync("capacitor.config.json","utf8"));c.server={url:${JSON.stringify(window.location.origin)}};fs.writeFileSync("capacitor.config.json",JSON.stringify(c,null,2));'
          npx cap add android
          npx cap sync android
          cd android && ./gradlew assembleDebug
      - uses: actions/upload-artifact@v4
        with:
          name: ai-forex-scalper-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
`;
                    const blob = new Blob([yml], { type: 'text/yaml;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'build-android-apk.yml';
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Cloud APK Builder (.yml)</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                How the One-APK Remote Execution Architecture Works
              </h2>
              <ul className="list-disc space-y-1.5 pl-5 text-xs text-slate-600 dark:text-slate-300">
                <li>MT5 Android cannot run MQL5 Expert Advisors; the APK never attempts local EA execution.</li>
                <li>The platform provisions an isolated Managed Windows VPS with Official MT5 Terminal + MQL5 EA automatically.</li>
                <li>Customers can view the exact same account and live positions inside the official Exness/MT5 Android app.</li>
                <li>Closing the APK or turning off the phone never interrupts open trade protection on the VPS.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Live Mobile Push &amp; Trade Feed
              </h2>
              <div className="mt-3 space-y-2 text-xs">
                {workspace.auditEvents.slice(0, 8).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800"
                  >
                    <span className="text-slate-700 dark:text-slate-300">{ev.message}</span>
                    <span className="font-mono text-slate-400">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'notifications') {
    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Telegram Alerts, Subscription &amp; Support
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Receive real-time Telegram notifications on trade fills, RiskGuard alerts, and VPS
            health, or manage your commercial plan.
          </p>
        </div>

        {statusMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            {statusMsg}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveTelegram}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2 font-display text-base font-semibold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4" />
              <span>Telegram Bot Notifications</span>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={tgEnabled}
                onChange={(e) => setTgEnabled(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>Enable Telegram trade &amp; risk alerts</span>
            </label>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Telegram Bot Token (optional; encrypted server-side)
              </label>
              <input
                type="password"
                value={tgBotToken}
                onChange={(e) => setTgBotToken(e.target.value)}
                placeholder={workspace.telegram.hasBotToken ? 'Token saved (enter to rotate)' : '123456:ABC-DEF...'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Telegram Chat ID {workspace.telegram.chatIdMasked ? `(Saved: ${workspace.telegram.chatIdMasked})` : ''}
              </label>
              <input
                type="text"
                value={tgChatId}
                onChange={(e) => setTgChatId(e.target.value)}
                placeholder="e.g. 987654321"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
            >
              Save Telegram Settings
            </button>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="mb-2 text-xs font-semibold">Recent Alert Log</div>
              {workspace.telegram.recentLogs.length === 0 ? (
                <div className="text-xs text-slate-500">No Telegram alerts dispatched yet.</div>
              ) : (
                <div className="max-h-36 space-y-1.5 overflow-y-auto text-xs">
                  {workspace.telegram.recentLogs.map((l) => (
                    <div key={l.id} className="text-slate-600 dark:text-slate-400">
                      <span className="font-mono text-[11px] text-slate-400">
                        {new Date(l.timestamp).toLocaleTimeString()}{' '}
                      </span>
                      <span>{l.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>

          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 font-display text-base font-semibold text-slate-900 dark:text-white">
                <CreditCard className="h-4 w-4" />
                <span>Subscription &amp; VPS Plan</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { id: 'starter' as const, name: 'Starter', price: '$49/mo', limit: 'Customer VPS · 2 Pairs' },
                  { id: 'pro' as const, name: 'Pro Managed', price: '$119/mo', limit: 'Managed VPS · 8 Pairs' },
                  { id: 'institutional' as const, name: 'Institutional', price: '$299/mo', limit: 'Dedicated LD4 · Priority' },
                ].map((tier) => {
                  const active = workspace.user.plan === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => handleChangePlan(tier.id)}
                      className={`rounded-lg border p-3 text-left cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">{tier.name}</span>
                        {active && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                      </div>
                      <div className="mt-1 font-mono text-base font-bold">{tier.price}</div>
                      <div className="mt-1 text-[11px] text-slate-500">{tier.limit}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleSubmitTicket}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Contact Customer Support
              </div>
              <input
                type="text"
                required
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder="Describe your Exness MT5 or VPS question..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200"
              >
                Submit Support Request
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Commercial Source Blueprints, Security &amp; APK Specs
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Inspect and download the Android APK EAS config, MQL5 EA, Python AI Engine, PostgreSQL
          schema, NestJS/Tauri/React Native blueprints, Security &amp; Deployment docs, and test
          suite.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-slate-900 dark:text-white">
          <BookOpen className="h-4 w-4" />
          <span>Beginner One-APK Quick-Start Guide</span>
        </div>
        <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <li>Install the Android APK and create your account (Easy Mode is active by default).</li>
          <li>Connect your Exness MT5 Standard Demo account (MT5 login &amp; trading password only).</li>
          <li>Keep Live-Validation RiskGuard defaults enabled (0.10%–0.25% risk, no martingale).</li>
          <li>Select Managed Windows VPS so the EA executes 24/5 even if your phone is offline.</li>
          <li>Complete OOS backtests, 2–4 weeks of Demo forward testing, and resilience checks before authorizing live funds.</li>
        </ol>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {blueprints.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFileId(f.id)}
              className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                activeFile?.id === f.id
                  ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                  {f.filename}
                </span>
                <Code2 className="h-3.5 w-3.5 text-slate-400" />
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{f.category}</div>
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          {activeFile && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div>
                  <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {activeFile.filename}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{activeFile.summary}</div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlueprint(activeFile)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download File</span>
                </button>
              </div>
              <pre className="max-h-[460px] overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:border-slate-800">
                <code>{activeFile.content}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
