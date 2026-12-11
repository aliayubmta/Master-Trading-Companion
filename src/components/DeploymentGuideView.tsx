import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Printer,
  ShieldCheck,
  Server,
  Smartphone,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

interface GuideStep {
  stepNumber: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  points: string[];
  callout: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    stepNumber: 'Overview',
    title: 'One-APK & 24/5 Isolated Windows VPS Architecture',
    subtitle: 'Why automated MT5 trading continues even when your phone or browser is turned off.',
    imageSrc: '/src/assets/images/deploy_step1_architecture_1796317406566.jpg',
    imageAlt: 'AI Forex Scalper One-APK and Managed Windows VPS architecture diagram',
    points: [
      'MetaTrader 5 Android cannot run MQL5 Expert Advisors natively. All automated execution runs inside an isolated Managed or Customer-Owned Windows VPS.',
      'Your Android APK, Desktop App, and Web Dashboard connect over encrypted TLS WebSockets solely to control, configure, and monitor the remote node.',
      'Your VPS stays online 24/5 monitoring spreads, candlestick structure, SMC zones, and stop-losses even if your phone loses connectivity.',
    ],
    callout: 'Required before starting: Your Exness MT5 Standard server name, numeric MT5 login ID, and MT5 trading-only password.',
  },
  {
    stepNumber: 'Step 01–02',
    title: 'Connect Your Exness MT5 Standard Account (Demo or Live)',
    subtitle: 'Supports all Exness-MT5Trial1..20 servers (including Exness-MT5Trial10), Exness-MT5Real1..40, and custom servers.',
    imageSrc: '/src/assets/images/deploy_step2_exness_mt5_1796317408203.jpg',
    imageAlt: 'Exness MT5 Standard server and credential connection wizard',
    points: [
      'Open Guided Setup -> Step 2 (Exness MT5 Connection) and select your exact Exness server (for example, Exness-MT5Trial10 for Demo or Exness-MT5Real12 for Live).',
      'If Exness assigns a newer server not listed, choose "Other / Enter Custom Exness MT5 Server..." and enter it directly.',
      'Enter your numeric MT5 login and MT5 trading password only (never your Exness Personal Area or withdrawal credentials). Passwords are encrypted with AES-256-GCM.',
      'Click "Verify Compatibility & Connect" to run automatic symbol suffix detection (e.g. XAUUSDm) and hedging/margin validation.',
    ],
    callout: 'Demo accounts default to checked when you pick a Trial server; Live Real servers automatically uncheck Demo.',
  },
  {
    stepNumber: 'Step 03–04',
    title: 'Select Markets & Enforce RiskGuard Capital Protection',
    subtitle: 'Protect account equity independently of AI signal confidence.',
    imageSrc: '/src/assets/images/deploy_step3_risk_instruments_1796317408498.jpg',
    imageAlt: 'Forex and Gold instrument selection with RiskGuard capital protection controls',
    points: [
      'Choose XAUUSD (Gold) and any combination of the 7 major Forex pairs (EURUSD, GBPUSD, USDJPY, USDCHF, USDCAD, AUDUSD, NZDUSD).',
      'Keep default RiskGuard limits active: 0.25% risk per trade (0.50% hard cap), 2.0% daily loss stop, 6.0% maximum drawdown cap, and max 3 simultaneous open positions.',
      'Leave Live-Validation Mode enabled (0.10% risk per trade & 1.0% daily loss limit) for your first 1–2 weeks on a real account.',
      'Ensure Correlation Guard and High-Impact News Blackout filters remain enabled to skip high-spread news spikes and stacked USD risk.',
    ],
    callout: 'RiskGuard strictly prohibits martingale, grid lot doubling, and widening stop losses.',
  },
  {
    stepNumber: 'Step 05',
    title: 'Provision Managed VPS (Option A) or Customer-Owned VPS (Option B)',
    subtitle: 'Zero manual config files or command-line editing required in either option.',
    imageSrc: '/src/assets/images/deploy_step4_vps_hosting_1796317409289.jpg',
    imageAlt: 'Comparison of Managed Cloud Windows VPS and Customer-Owned Windows VPS installer',
    points: [
      'Option A (Managed Cloud Windows VPS — Recommended for Beginners): Pick the region closest to your Exness server and click Provision. MT5, MQL5 EA, Python AI, and Health Monitor deploy automatically.',
      'Option B (Customer-Owned Windows VPS): Click Generate Signed Setup Assistant, download the .ps1 installer onto your Windows Server (64-bit), right-click -> Run with PowerShell.',
      'The self-hosted assistant auto-detects or installs Exness MT5, deploys the Expert Advisor, writes your sealed runtime configuration, and marks your VPS Online.',
    ],
    callout: 'Option A requires zero Windows administration and includes automated updates, restarts, and backups.',
  },
  {
    stepNumber: 'Step 06–08',
    title: 'Run Out-of-Sample Backtests, Resilience Tests & Demo Forward Testing',
    subtitle: 'Verify stability and calibrated 0–100 scoring before enabling live execution.',
    imageSrc: '/src/assets/images/deploy_step5_demo_backtest_1796317410719.jpg',
    imageAlt: 'Out-of-sample multi-regime backtest equity curve and platform resilience checks',
    points: [
      'Open Step 6 (System & Resilience) and run the Resilience & Failover Check to verify Broker Reconnect, VPS Restart Recovery, and Emergency Stop handling.',
      'Open Backtesting Lab and run a 30-to-90-day test across Training, Validation, and Out-of-Sample splits with variable Exness spreads and slippage.',
      'Start the bot in DEMO mode on your Exness-MT5Trial account. Review closed trades and loss/win diagnostics inside the Self-Learning AI Knowledge Base.',
      'Recommended practice: Monitor Demo forward testing for 14–28 days across different market sessions before going live.',
    ],
    callout: 'Only setups scoring 85+/100 across all 9 confluence factors qualify for execution (<75 Reject, 75–84 Wait Confirmation).',
  },
  {
    stepNumber: 'Step 09',
    title: 'Pass All 6 Safety Gates & Authorize Live Trading',
    subtitle: 'Explicit owner authorization with instant Emergency Stop protection.',
    imageSrc: '/src/assets/images/deploy_step6_live_activation_1796317410134.jpg',
    imageAlt: 'Six-gate pre-live validation checklist and Emergency Stop circuit breaker',
    points: [
      'Update Step 2 with your Live Exness MT5 Standard server (Exness-MT5Real*), Live MT5 login, and Live MT5 trading password.',
      'Confirm all 6 readiness gates show Passed: Broker Verified, Risk Configured, VPS Healthy, OOS Backtest Passed, Demo Forward Validated, and Resilience Tested.',
      'Acknowledge the risk disclosure (automated trading never guarantees profits or 100% accuracy) and click Authorize Live Trading.',
      'Switch to Trading Dashboard, optionally connect Telegram Alerts, and start your automated scalper in LIVE mode (0.10% Live-Validation sizing).',
    ],
    callout: 'Use the red Emergency Stop button anytime from Web, Desktop, or Mobile to close all open positions and halt trading immediately.',
  },
];

interface DeploymentGuideViewProps {
  onNavigateToWizard: () => void;
  onBackToAuth?: () => void;
}

export const DeploymentGuideView: React.FC<DeploymentGuideViewProps> = ({
  onNavigateToWizard,
  onBackToAuth,
}) => {
  function handleDownloadMarkdown() {
    const lines: string[] = [
      '# AI Forex Scalper — Step-by-Step Deployment Guide (Demo & Live)',
      '',
      '> Trading Forex and Gold (XAUUSD) involves substantial risk. Never expect guaranteed profits or 100% accuracy. Always validate on Demo first and begin Live trading in 0.10% Live-Validation Mode.',
      '',
    ];
    for (const s of GUIDE_STEPS) {
      lines.push(`## ${s.stepNumber}: ${s.title}`);
      lines.push(`*${s.subtitle}*`);
      lines.push('');
      for (const p of s.points) {
        lines.push(`- ${p}`);
      }
      lines.push('');
      lines.push(`**Note:** ${s.callout}`);
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AI_Forex_Scalper_Deployment_Guide.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <BookOpen className="h-4 w-4" />
            <span>Illustrated Deployment Manual</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Step-by-Step Deployment Guide (Demo &amp; Live)
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
            Follow these visual steps to connect your Exness MT5 Standard account (including{' '}
            <code className="font-mono">Exness-MT5Trial10</code> and{' '}
            <code className="font-mono">Exness-MT5Real*</code>), deploy your 24/5 Windows VPS,
            complete Demo validation, and safely authorize Live trading.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onBackToAuth && (
            <button
              type="button"
              onClick={onBackToAuth}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Back to Sign In</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Guide (.md)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / Save PDF</span>
          </button>
          <button
            type="button"
            onClick={onNavigateToWizard}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
          >
            <span>Open Setup Wizard</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <Smartphone className="h-4 w-4 text-blue-600" />
            <span>Single Control Point</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Manage Demo and Live setups from one Android APK, Web Dashboard, or Desktop shell without
            touching terminal commands.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <Server className="h-4 w-4 text-emerald-600" />
            <span>24/5 VPS Execution</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Official MT5 Desktop and MQL5 EA run remotely on Windows VPS so trading never stops when
            your phone turns off.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-amber-600" />
            <span>Capital Protection First</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Hard 0.10%–0.50% per-trade sizing, 6% max drawdown cap, zero martingale, and 6-gate
            pre-live verification.
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {GUIDE_STEPS.map((item) => (
          <section
            key={item.stepNumber}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="grid lg:grid-cols-12">
              <div className="border-b border-slate-200 bg-slate-50 lg:col-span-6 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950">
                <img
                  src={item.imageSrc}
                  alt={item.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-between p-6 lg:col-span-6">
                <div>
                  <div className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {item.stepNumber}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</p>

                  <ul className="mt-4 space-y-2.5">
                    {item.points.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="leading-relaxed">{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">Key Checkpoint: </span>
                  {item.callout}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">Risk Disclaimer:</span> Forex and Gold scalping carries
            substantial financial risk. Past backtest or Demo forward-test results do not guarantee
            future Live performance, zero losses, or fixed daily returns. Keep{' '}
            <strong>Live-Validation Mode (0.10% risk)</strong> active when starting a real account.
          </div>
        </div>
      </div>
    </div>
  );
};
