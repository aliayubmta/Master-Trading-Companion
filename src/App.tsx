import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Activity,
  BarChart3,
  Brain,
  Server,
  Monitor,
  Smartphone,
  Bell,
  Code2,
  BookOpen,
  Sun,
  Moon,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { apiRequest } from './lib/api';
import type { MarketTick, OperatingMode, WorkspaceState } from './types/workspace';
import { AuthScreen } from './components/AuthScreen';
import { BeginnerWizard } from './components/BeginnerWizard';
import { TradingDashboard } from './components/TradingDashboard';
import { BacktestLab } from './components/BacktestLab';
import { LearningLab } from './components/LearningLab';
import { VpsHostingView } from './components/VpsHostingView';
import { CompanionAppsView } from './components/CompanionAppsView';
import { DeploymentGuideView } from './components/DeploymentGuideView';
import { AdminControlCentre } from './components/AdminControlCentre';
import { PWAInstallButton } from './components/PWAInstallButton';

type NavSection =
  | 'wizard'
  | 'guide'
  | 'dashboard'
  | 'backtest'
  | 'learning'
  | 'vps'
  | 'desktop'
  | 'mobile'
  | 'notifications'
  | 'architecture';

export default function App() {
  const [traderToken, setTraderToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');

  const [activeNav, setActiveNav] = useState<NavSection>('wizard');
  const [showPublicGuide, setShowPublicGuide] = useState(false);
  const [ticks, setTicks] = useState<MarketTick[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    apiRequest<{ ticks: MarketTick[] }>('/api/market/snapshot?symbol=XAUUSD&timeframe=M5')
      .then((res) => setTicks(res.ticks))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!traderToken) return;

    let closedByUnmount = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function connect() {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws?token=${encodeURIComponent(traderToken || '')}`);
      wsRef.current = ws;

      ws.onopen = () => setWsConnected(true);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data)) as { event?: string; payload?: unknown };
          if (msg.event === 'market:ticks' && Array.isArray(msg.payload)) {
            setTicks(msg.payload as MarketTick[]);
          } else if (msg.event === 'workspace:update' && msg.payload) {
            setWorkspace(msg.payload as WorkspaceState);
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUnmount) {
          reconnectTimer = setTimeout(connect, 2500);
        }
      };
    }

    connect();

    return () => {
      closedByUnmount = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, [traderToken]);

  function handleTraderAuthenticated(token: string, ws: WorkspaceState) {
    setTraderToken(token);
    setWorkspace(ws);
    setActiveNav(ws.user.operatingMode === 'beginner' ? 'wizard' : 'dashboard');
  }

  function handleSignOut() {
    setTraderToken(null);
    setWorkspace(null);
    setAdminToken(null);
    setAdminEmail('');
  }

  async function toggleOperatingMode(nextMode: OperatingMode) {
    if (!traderToken) return;
    const res = await apiRequest<{ workspace: WorkspaceState }>('/api/user/preferences', {
      method: 'PUT',
      token: traderToken,
      body: { operatingMode: nextMode },
    });
    setWorkspace(res.workspace);
    if (nextMode === 'beginner') setActiveNav('wizard');
  }

  if (adminToken) {
    return (
      <AdminControlCentre
        adminToken={adminToken}
        adminEmail={adminEmail}
        onSignOut={handleSignOut}
      />
    );
  }

  if (!traderToken || !workspace) {
    if (showPublicGuide) {
      return (
        <div className="min-h-screen bg-slate-50 px-6 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
          <div className="mx-auto max-w-6xl">
            <DeploymentGuideView
              onBackToAuth={() => setShowPublicGuide(false)}
              onNavigateToWizard={() => {
                setShowPublicGuide(false);
              }}
            />
          </div>
        </div>
      );
    }

    return (
      <AuthScreen
        onTraderAuthenticated={handleTraderAuthenticated}
        onAdminAuthenticated={(tok, email) => {
          setAdminToken(tok);
          setAdminEmail(email);
        }}
        onOpenDeploymentGuide={() => setShowPublicGuide(true)}
      />
    );
  }

  const navItems: { id: NavSection; label: string; icon: typeof Compass }[] = [
    { id: 'wizard', label: 'Guided Setup', icon: Compass },
    { id: 'guide', label: 'Deployment Guide', icon: BookOpen },
    { id: 'dashboard', label: 'Trading Dashboard', icon: Activity },
    { id: 'backtest', label: 'Backtesting Lab', icon: BarChart3 },
    { id: 'learning', label: 'Self-Learning AI', icon: Brain },
    { id: 'vps', label: 'Windows VPS Hosting', icon: Server },
    { id: 'mobile', label: 'Android APK Experience', icon: Smartphone },
    { id: 'desktop', label: 'Desktop App (Tauri)', icon: Monitor },
    { id: 'notifications', label: 'Alerts & Billing', icon: Bell },
    { id: 'architecture', label: 'Source & Docs', icon: Code2 },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeNav)?.label || 'Workspace';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4 lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <div className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              AI Forex Scalper
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Exness MT5 Standard
            </div>
          </div>

          <div className="rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => toggleOperatingMode('beginner')}
                className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  workspace.user.operatingMode === 'beginner'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Easy Mode
              </button>
              <button
                type="button"
                onClick={() => toggleOperatingMode('advanced')}
                className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  workspace.user.operatingMode === 'advanced'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Advanced
              </button>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center justify-between px-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              {wsConnected ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>{wsConnected ? 'Live Stream' : 'Reconnecting'}</span>
            </span>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="rounded p-1 hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <div className="px-2 text-xs">
            <div className="truncate font-semibold text-slate-900 dark:text-white">
              {workspace.user.fullName}
            </div>
            <div className="truncate text-slate-500">{workspace.user.email}</div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-display font-semibold text-slate-900 lg:hidden dark:text-white">
              AI Forex Scalper
            </span>
            <span className="hidden text-slate-400 lg:inline">Workspace /</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton compact />
            <div className="flex items-center gap-1 lg:hidden">
              <select
                value={activeNav}
                onChange={(e) => setActiveNav(e.target.value as NavSection)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {navItems.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav(activeNav === 'dashboard' ? 'wizard' : 'dashboard')}
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer dark:bg-blue-600"
            >
              {activeNav === 'dashboard' ? 'Guided Setup' : 'Open Dashboard'}
            </button>
          </div>
        </header>
        {!isOnline && (
          <div className="border-b border-amber-300 bg-amber-50 px-6 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/60 dark:text-amber-200">
            Offline Mode — Phone is disconnected. Your remote Windows VPS continues trading 24/5.
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 p-6">
          {activeNav === 'wizard' && (
            <BeginnerWizard
              token={traderToken}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onOpenDashboard={() => setActiveNav('dashboard')}
            />
          )}

          {activeNav === 'guide' && (
            <DeploymentGuideView onNavigateToWizard={() => setActiveNav('wizard')} />
          )}

          {activeNav === 'dashboard' && (
            <TradingDashboard
              token={traderToken}
              workspace={workspace}
              ticks={ticks}
              onWorkspaceUpdate={setWorkspace}
            />
          )}

          {activeNav === 'backtest' && (
            <BacktestLab
              token={traderToken}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
            />
          )}

          {activeNav === 'learning' && (
            <LearningLab
              token={traderToken}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
            />
          )}

          {activeNav === 'vps' && (
            <VpsHostingView
              token={traderToken}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
            />
          )}

          {(activeNav === 'desktop' ||
            activeNav === 'mobile' ||
            activeNav === 'notifications' ||
            activeNav === 'architecture') && (
            <CompanionAppsView
              token={traderToken}
              workspace={workspace}
              activeTab={activeNav}
              onWorkspaceUpdate={setWorkspace}
            />
          )}
        </main>
      </div>
    </div>
  );
}
