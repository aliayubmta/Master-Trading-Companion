import React, { useMemo, useState } from 'react';
import { Brain, Search, RotateCcw, FlaskConical, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { WorkspaceState } from '../types/workspace';

interface LearningLabProps {
  token: string;
  workspace: WorkspaceState;
  onWorkspaceUpdate: (ws: WorkspaceState) => void;
}

export const LearningLab: React.FC<LearningLabProps> = ({
  token,
  workspace,
  onWorkspaceUpdate,
}) => {
  const [query, setQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | 'WIN' | 'LOSS'>('ALL');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspace.knowledgeBase.filter((e) => {
      if (outcomeFilter !== 'ALL' && e.outcome !== outcomeFilter) return false;
      if (!q) return true;
      return (
        e.symbol.toLowerCase().includes(q) ||
        e.strategy.toLowerCase().includes(q) ||
        e.marketRegime.toLowerCase().includes(q) ||
        e.rootCauseCategory.toLowerCase().includes(q)
      );
    });
  }, [workspace.knowledgeBase, query, outcomeFilter]);

  async function handleProposeCandidate() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/learning/propose', {
        method: 'POST',
        token,
      });
      onWorkspaceUpdate(res.workspace);
      setMessage(
        'Candidate strategy evaluated on out-of-sample data and placed in shadow mode for verification.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Proposal failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleActivateVersion(version: string) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest<{ workspace: WorkspaceState }>('/api/learning/activate', {
        method: 'POST',
        token,
        body: { version },
      });
      onWorkspaceUpdate(res.workspace);
      setMessage(`Strategy profile switched to validated version v${version}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Self-Learning Engine &amp; Trading Knowledge Base
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Records every closed trade, diagnoses losing vs. winning drivers, distinguishes
            statistical variance from genuine weaknesses, and validates updates out-of-sample.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleProposeCandidate}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
        >
          <FlaskConical className="h-4 w-4" />
          <span>Evaluate Candidate Update (Shadow Mode)</span>
        </button>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <span>
          Learning Guardrail Active: No self-learning adjustment can widen stop losses, enable
          martingale, exceed 0.50% risk per trade, or modify live execution rules without passing
          out-of-sample validation and user authorization.
        </span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </div>
      )}

      {/* Pattern Insights & Strategy Versions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 font-display text-base font-semibold">
            <Brain className="h-4 w-4" />
            <span>Pattern &amp; Expectancy Diagnostics</span>
          </div>
          <div className="space-y-3">
            {workspace.learningInsights.map((ins) => (
              <div
                key={ins.id}
                className="border-b border-slate-100 pb-3 text-xs last:border-0 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{ins.pattern}</span>
                  <span
                    className={`font-semibold ${
                      ins.classification.includes('Weakness')
                        ? 'text-amber-600'
                        : ins.classification.includes('Edge')
                          ? 'text-emerald-600'
                          : 'text-slate-500'
                    }`}
                  >
                    {ins.classification}
                  </span>
                </div>
                <div className="mt-1 font-mono text-slate-500">
                  Samples: {ins.sampleSize} · Win Rate: {ins.winRatePct}% · Expectancy:{' '}
                  {ins.expectancyR >= 0 ? '+' : ''}
                  {ins.expectancyR}R
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400">{ins.recommendation}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="font-display text-base font-semibold">
            Strategy Versions &amp; Instant Rollback
          </div>
          <div className="space-y-3">
            {workspace.strategyVersions.map((ver) => (
              <div
                key={ver.version}
                className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 text-xs last:border-0 dark:border-slate-800"
              >
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    v{ver.version} · {ver.label}
                  </div>
                  <div className="mt-1 font-mono text-slate-500">
                    OOS Return: {ver.outOfSampleReturnPct}% · OOS PF: {ver.outOfSampleProfitFactor}{' '}
                    · OOS Max DD: {ver.outOfSampleMaxDdPct}% · Min Score: {ver.minConfidenceThreshold}
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">{ver.notes}</p>
                </div>
                {ver.status === 'active' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Active</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleActivateVersion(ver.version)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer dark:border-slate-700 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{ver.status === 'shadow' ? 'Promote' : 'Rollback'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Searchable Historical Trading Knowledge Base */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold">
            Searchable Historical Trading Knowledge Base ({workspace.knowledgeBase.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search symbol, regime, root cause..."
                className="rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['ALL', 'WIN', 'LOSS'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOutcomeFilter(st)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    outcomeFilter === st
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            No closed trades in the Knowledge Base yet. Run Demo Forward Testing and close trades to
            populate post-trade diagnostics.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredEntries.map((entry) => (
              <div key={entry.id} className="py-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {entry.symbol} · {entry.strategy} · {entry.session} Session · {entry.marketRegime}
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className={entry.outcome === 'WIN' ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                      {entry.outcome} ({entry.pnlUsd >= 0 ? '+' : ''}${entry.pnlUsd.toFixed(2)} / {entry.rMultiple}R)
                    </span>
                    <span className="text-slate-500">{entry.statisticalValidity}</span>
                  </div>
                </div>
                <div className="text-slate-700 dark:text-slate-300">
                  <strong>Diagnosis:</strong> {entry.rootCauseCategory}
                </div>
                <div className="text-slate-500">{entry.diagnosticNotes.join(' ')}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
