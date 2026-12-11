import React, { useEffect, useState } from 'react';
import { ShieldCheck, ArrowRight, Lock, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { OperatingMode, WorkspaceState } from '../types/workspace';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  onTraderAuthenticated: (token: string, workspace: WorkspaceState) => void;
  onAdminAuthenticated: (token: string, adminEmail: string) => void;
  onOpenDeploymentGuide: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onTraderAuthenticated,
  onAdminAuthenticated,
  onOpenDeploymentGuide,
}) => {
  const [tab, setTab] = useState<'register' | 'login' | 'admin'>('register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [operatingMode, setOperatingMode] = useState<OperatingMode>('beginner');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [adminStatus, setAdminStatus] = useState<{
    claimed: boolean;
    envPasscodeConfigured: boolean;
  } | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  useEffect(() => {
    apiRequest<{ claimed: boolean; envPasscodeConfigured: boolean }>('/api/admin/status')
      .then(setAdminStatus)
      .catch(() => setAdminStatus({ claimed: false, envPasscodeConfigured: false }));
  }, []);

  async function handleTraderSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === 'register') {
        const res = await apiRequest<{ token: string; workspace: WorkspaceState }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: { email, password, fullName, operatingMode },
          }
        );
        onTraderAuthenticated(res.token, res.workspace);
      } else {
        const res = await apiRequest<{ token: string; workspace: WorkspaceState }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: { email, password },
          }
        );
        onTraderAuthenticated(res.token, res.workspace);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGuidedSandbox() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; workspace: WorkspaceState }>(
        '/api/auth/guided-sandbox',
        { method: 'POST' }
      );
      onTraderAuthenticated(res.token, res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start guided workspace.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const needsClaim =
        adminStatus && !adminStatus.claimed && !adminStatus.envPasscodeConfigured;
      const endpoint = needsClaim ? '/api/admin/claim' : '/api/admin/login';
      const res = await apiRequest<{ token: string; adminEmail: string }>(endpoint, {
        method: 'POST',
        body: { email: adminEmail, password: adminPassword },
      });
      onAdminAuthenticated(res.token, res.adminEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            AI Forex Scalper
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={onOpenDeploymentGuide}
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Deployment Guide
            </button>
            <a
              href="#how-it-works"
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Guided Setup
            </a>
            <a
              href="#risk-controls"
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Risk Controls
            </a>
            <a
              href="#hosting-options"
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              VPS Hosting
            </a>
            <button
              type="button"
              onClick={() => {
                setTab('admin');
                setError(null);
              }}
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin Portal
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={handleGuidedSandbox}
              disabled={loading}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Launch Guided Demo
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Editorial Overview */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Exness MT5 Standard · Major Forex &amp; XAUUSD · Easy Mode Default
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance] dark:text-white sm:text-5xl">
                Automated Forex and Gold scalping built for clarity and strict risk control.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Connect your Exness MT5 Standard account through a step-by-step guided setup, run
                historical backtests and live demo forward tests, and keep hard equity protection
                active on every trade. No terminal commands or manual config files required.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenDeploymentGuide}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  <span>Read Step-by-Step Illustrated Deployment Guide (Demo &amp; Live)</span>
                </button>
              </div>
            </div>

            <div
              id="how-it-works"
              className="grid gap-6 border-t border-slate-200 pt-8 sm:grid-cols-2 dark:border-slate-800"
            >
              <div className="space-y-2">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  01. Beginner-First Guided Setup
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Easy Mode walks you through Exness verification, instrument selection, 0.25%
                  default risk per trade, VPS setup, and demo testing before live authorization.
                </p>
              </div>
              <div id="risk-controls" className="space-y-2">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  02. Independent Risk Enforcement
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  The execution layer enforces a 0.50% max trade risk cap, 2.0% daily loss limit,
                  6.0% max drawdown, and maximum 3 open positions regardless of AI signals.
                </p>
              </div>
              <div id="hosting-options" className="space-y-2">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  03. Managed or Own Windows VPS
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Provision an isolated Managed Windows VPS in one click or download our signed
                  setup assistant for your own Windows VPS.
                </p>
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  04. Multi-Timeframe AI &amp; SMC
                </h2>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Combines Break of Structure, Smart Money Order Blocks, ATR volatility, and
                  economic news filtering with plain-English explanations.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Risk Disclosure: Trading leveraged Forex and Gold (XAUUSD) carries substantial risk of
              capital loss. Automated systems and AI analysis do not guarantee profits or 100%
              accuracy. Always validate on an Exness MT5 Demo account first.
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-6 flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError(null);
                  }}
                  className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === 'register'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError(null);
                  }}
                  className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === 'login'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Trader Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('admin');
                    setError(null);
                  }}
                  className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === 'admin'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Admin
                </button>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {tab !== 'admin' ? (
                <form onSubmit={handleTraderSubmit} className="space-y-4">
                  {tab === 'register' && (
                    <>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Jordan Taylor"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                          Experience Mode
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setOperatingMode('beginner')}
                            className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                              operatingMode === 'beginner'
                                ? 'border-blue-600 bg-blue-50/70 text-slate-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-white'
                                : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                            }`}
                          >
                            <div className="font-semibold">Easy Mode</div>
                            <div className="text-[11px] opacity-80">Guided defaults</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setOperatingMode('advanced')}
                            className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                              operatingMode === 'advanced'
                                ? 'border-blue-600 bg-blue-50/70 text-slate-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-white'
                                : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                            }`}
                          >
                            <div className="font-semibold">Advanced Mode</div>
                            <div className="text-[11px] opacity-80">Full controls</div>
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Password (minimum 8 characters)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <span>{tab === 'register' ? 'Create Trader Account' : 'Sign In'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={handleGuidedSandbox}
                      disabled={loading}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Continue with Guided Beginner Sandbox</span>
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleAdminSubmit} className="space-y-4">
                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-700 dark:text-slate-300" />
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {adminStatus && !adminStatus.claimed && !adminStatus.envPasscodeConfigured
                          ? 'First-Run Administrator Setup'
                          : 'Restricted Administrator Sign In'}
                      </div>
                      <p className="mt-1">
                        {adminStatus && !adminStatus.claimed && !adminStatus.envPasscodeConfigured
                          ? 'Claim your initial administrator credentials below. Once claimed, this setup locks automatically.'
                          : 'Administrators monitor platform health and subscriptions without access to customer broker passwords or trade execution.'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Administrator Email
                    </label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@company.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {adminStatus?.envPasscodeConfigured
                        ? 'Environment Admin Passcode'
                        : 'Administrator Password (min 8 chars)'}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>
                      {adminStatus && !adminStatus.claimed && !adminStatus.envPasscodeConfigured
                        ? 'Claim & Open Admin Centre'
                        : 'Open Admin Control Centre'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
