import React, { useState } from 'react';
import { Server, Download, RefreshCw, HardDrive, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { WorkspaceState } from '../types/workspace';

interface VpsHostingViewProps {
  token: string;
  workspace: WorkspaceState;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
}

export const VpsHostingView: React.FC<VpsHostingViewProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
}) => {
  const [region, setRegion] = useState('Frankfurt (LD4 / Exness Proximity)');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function provision(mode: 'managed' | 'customer_owned') {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/vps/provision', {
        method: 'POST',
        token,
        body: { mode, region },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice(
        mode === 'managed'
          ? 'Managed Windows VPS provisioned. Trading continues 24/5 even when you close your mobile APK.'
          : 'Customer-Owned VPS registration prepared. Download and execute the signed setup script.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Provisioning failed.');
    } finally {
      setBusy(false);
    }
  }

  async function runVpsAction(
    action: 'restart' | 'backup' | 'update' | 'simulate_agent_checkin' | 'resilience_test'
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/vps/action', {
        method: 'POST',
        token,
        body: { action },
      });
      onWorkspaceUpdate(res.workspace);
      setNotice(`VPS action "${action.replace('_', ' ')}" completed.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function downloadInstaller() {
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
      setError('Could not download installer script.');
    }
  }

  const vps = workspace.vps;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Remote Windows VPS Execution Environment
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          MT5 Android cannot run MQL5 Expert Advisors. Your EA runs inside an isolated Windows VPS
          and stays active 24/5 even when you close the APK or turn off your phone.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Option A: Managed Windows VPS
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Automatically installs Official MT5 Terminal, MQL5 Expert Advisor, Python AI Engine,
              WebSocket Bridge, and Health Monitoring with automated updates and backups.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Proximity Region
            </label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option>Frankfurt (LD4 / Exness Proximity)</option>
              <option>London (LD5 Institutional)</option>
              <option>New York (NY4 Low Latency)</option>
            </select>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => provision('managed')}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
          >
            <Server className="h-4 w-4" />
            <span>Provision Managed Windows VPS</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Option B: Customer-Owned Windows VPS
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              One-click signed setup assistant. Automatically detects MT5, deploys the EA, writes
              sealed configuration, and pairs with your Android APK &amp; Web Dashboard.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => provision('customer_owned')}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              Initialize Customer VPS Slot
            </button>
            <button
              type="button"
              onClick={downloadInstaller}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
            >
              <Download className="h-4 w-4" />
              <span>Download Setup Installer (.ps1)</span>
            </button>
          </div>
        </div>
      </div>

      {vps && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <div className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Active Node: {vps.hostname}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {vps.mode === 'managed' ? 'Managed Windows VPS' : 'Customer-Owned VPS'} · {vps.os} ·{' '}
                {vps.region} · Latency {vps.latencyMs}ms · Continues 24/5 when phone is offline
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {vps.status === 'awaiting_installer' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runVpsAction('simulate_agent_checkin')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Verify Installer Check-In</span>
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => runVpsAction('resilience_test')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Verify Failover &amp; Restart</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runVpsAction('restart')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Restart Services</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runVpsAction('backup')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-300"
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>Backup</span>
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.values(vps.services).map((svc) => (
              <div
                key={svc.name}
                className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {svc.name}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span
                    className={
                      svc.status === 'running' ? 'font-semibold text-emerald-600' : 'text-amber-600'
                    }
                  >
                    {svc.status.toUpperCase()}
                  </span>
                  <span className="font-mono text-slate-500">v{svc.version}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-mono">CPU: {vps.cpuPct}%</span>
            <span className="font-mono">RAM: {vps.ramPct}%</span>
            <span>
              Resilience: Reconnect {vps.resilienceChecks.reconnectVerified ? 'OK' : 'Pending'} ·
              Restart {vps.resilienceChecks.vpsRestartVerified ? 'OK' : 'Pending'} · Emergency Stop{' '}
              {vps.resilienceChecks.emergencyStopVerified ? 'OK' : 'Pending'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
