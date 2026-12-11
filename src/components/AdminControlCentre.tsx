import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Lock, CheckCircle2, RefreshCw, PackagePlus } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AdminOverviewData, SubscriptionPlan } from '../types/workspace';

interface AdminControlCentreProps {
  adminToken: string;
  adminEmail: string;
  onSignOut: () => void;
}

export const AdminControlCentre: React.FC<AdminControlCentreProps> = ({
  adminToken,
  adminEmail,
  onSignOut,
}) => {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [releaseVersion, setReleaseVersion] = useState('2.4.2');
  const [releaseComponent, setReleaseComponent] = useState<
    'MQL5 Expert Advisor' | 'Python AI Engine' | 'Windows VPS Agent' | 'Desktop App'
  >('MQL5 Expert Advisor');
  const [releaseNotes, setReleaseNotes] = useState('');

  const loadOverview = useCallback(async () => {
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewData>('/api/admin/overview', {
        token: adminToken,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
    }
  }, [adminToken]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function updateUserPlan(userId: string, plan: SubscriptionPlan) {
    await apiRequest(`/api/admin/users/${userId}/plan`, {
      method: 'PUT',
      token: adminToken,
      body: { plan },
    });
    await loadOverview();
  }

  async function resolveTicket(id: string) {
    await apiRequest(`/api/admin/tickets/${id}/resolve`, {
      method: 'POST',
      token: adminToken,
    });
    await loadOverview();
  }

  async function publishRelease(e: React.FormEvent) {
    e.preventDefault();
    if (!releaseNotes.trim()) return;
    await apiRequest('/api/admin/releases', {
      method: 'POST',
      token: adminToken,
      body: {
        version: releaseVersion,
        component: releaseComponent,
        notes: releaseNotes,
      },
    });
    setReleaseNotes('');
    await loadOverview();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <div className="font-display text-lg font-bold text-slate-900 whitespace-nowrap shrink-0 dark:text-white">
            AI Forex Scalper · Admin Centre
          </div>
          <div className="text-xs text-slate-500 truncate">Signed in as {adminEmail}</div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <div className="font-semibold text-slate-900 dark:text-white">
              Zero-Privilege Customer Credential &amp; Trade Isolation Enforced
            </div>
            <p className="mt-0.5">
              Administrators cannot decrypt customer Exness MT5 credentials and have no capability
              to open, modify, or close trades on customer accounts.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {data && (
          <>
            {/* Analytics KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs text-slate-500">Registered Traders</div>
                <div className="mt-1 font-mono text-2xl font-bold">{data.analytics.totalTraders}</div>
                <div className="mt-1 text-xs text-slate-500">
                  Starter {data.analytics.planBreakdown.starter} · Pro{' '}
                  {data.analytics.planBreakdown.pro} · Inst{' '}
                  {data.analytics.planBreakdown.institutional}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs text-slate-500">Running Bot Instances</div>
                <div className="mt-1 font-mono text-2xl font-bold">{data.analytics.runningBots}</div>
                <div className="mt-1 text-xs text-slate-500">Monitored via RiskGuard</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs text-slate-500">Provisioned VPS Nodes</div>
                <div className="mt-1 font-mono text-2xl font-bold">{data.vpsFleet.length}</div>
                <div className="mt-1 text-xs text-slate-500">Managed &amp; Customer-Owned</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs text-slate-500">Backtests / Trades Logged</div>
                <div className="mt-1 font-mono text-2xl font-bold">
                  {data.analytics.totalBacktestsRun} / {data.analytics.totalTradesLogged}
                </div>
                <div className="mt-1 text-xs text-slate-500">Platform utilization</div>
              </div>
            </div>

            {/* User & Subscription Management */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-3 font-display text-base font-semibold">
                User &amp; Subscription Management (Masked Account Metadata Only)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Trader</th>
                      <th className="py-2 pr-4 font-medium">Account Masked</th>
                      <th className="py-2 pr-4 font-medium">Bot State</th>
                      <th className="py-2 pr-4 font-medium">VPS</th>
                      <th className="py-2 font-medium text-right">Subscription Plan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.users.map((u) => (
                      <tr key={u.id} className="h-10">
                        <td className="py-2 pr-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {u.fullName}
                          </div>
                          <div className="text-slate-500">{u.email}</div>
                        </td>
                        <td className="py-2 pr-4 font-mono">{u.accountMasked}</td>
                        <td className="py-2 pr-4">
                          {u.botStatus} ({u.botMode})
                        </td>
                        <td className="py-2 pr-4">{u.vpsStatus}</td>
                        <td className="py-2 text-right">
                          <select
                            value={u.plan}
                            onChange={(e) => updateUserPlan(u.id, e.target.value as SubscriptionPlan)}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                          >
                            <option value="starter">Starter</option>
                            <option value="pro">Pro</option>
                            <option value="institutional">Institutional</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* VPS Fleet & Software Updates */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="mb-3 font-display text-base font-semibold">VPS Fleet Health</h2>
                {data.vpsFleet.length === 0 ? (
                  <div className="text-xs text-slate-500">No VPS nodes provisioned yet.</div>
                ) : (
                  <div className="space-y-2 text-xs">
                    {data.vpsFleet.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800"
                      >
                        <div>
                          <div className="font-semibold">{v.hostname}</div>
                          <div className="text-slate-500">
                            {v.mode} · {v.region}
                          </div>
                        </div>
                        <div className="text-right font-mono">
                          <div className="text-emerald-600">{v.status}</div>
                          <div className="text-slate-500">
                            CPU {v.cpuPct}% · {v.latencyMs}ms
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 font-display text-base font-semibold">
                  <PackagePlus className="h-4 w-4" />
                  <span>Software Updates Rollout</span>
                </div>
                <form onSubmit={publishRelease} className="grid gap-2 sm:grid-cols-3">
                  <select
                    value={releaseComponent}
                    onChange={(e) =>
                      setReleaseComponent(
                        e.target.value as
                          | 'MQL5 Expert Advisor'
                          | 'Python AI Engine'
                          | 'Windows VPS Agent'
                          | 'Desktop App'
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option>MQL5 Expert Advisor</option>
                    <option>Python AI Engine</option>
                    <option>Windows VPS Agent</option>
                    <option>Desktop App</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={releaseVersion}
                    onChange={(e) => setReleaseVersion(e.target.value)}
                    placeholder="2.4.2"
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white cursor-pointer dark:bg-blue-600"
                  >
                    Publish Update
                  </button>
                  <input
                    type="text"
                    required
                    value={releaseNotes}
                    onChange={(e) => setReleaseNotes(e.target.value)}
                    placeholder="Release summary..."
                    className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </form>
                <div className="space-y-1.5 text-xs">
                  {data.releases.slice(0, 4).map((r, i) => (
                    <div
                      key={`${r.component}-${r.version}-${i}`}
                      className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800"
                    >
                      <span>
                        <strong>{r.component}</strong> v{r.version} — {r.notes}
                      </span>
                      <span className="font-mono text-slate-400">{r.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Security Events & Support Tickets */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex items-center gap-2 font-display text-base font-semibold">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Security Events &amp; Audit Log</span>
                </div>
                <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
                  {data.securityEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="border-b border-slate-100 pb-2 dark:border-slate-800"
                    >
                      <div className="flex justify-between font-medium">
                        <span>
                          {ev.severity.toUpperCase()} · {ev.action}
                        </span>
                        <span className="font-mono text-slate-400">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-400">
                        {ev.actor}: {ev.detail}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="mb-3 font-display text-base font-semibold">Customer Support Queue</h2>
                <div className="space-y-2 text-xs">
                  {data.supportTickets.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 dark:border-slate-800"
                    >
                      <div>
                        <div className="font-semibold">{t.subject}</div>
                        <div className="text-slate-500">
                          {t.userEmail} · {t.status}
                        </div>
                      </div>
                      {t.status === 'open' ? (
                        <button
                          type="button"
                          onClick={() => resolveTicket(t.id)}
                          className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 cursor-pointer dark:border-slate-700"
                        >
                          Resolve
                        </button>
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
