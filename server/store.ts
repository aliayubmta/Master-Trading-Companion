import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AiAnalysisReport,
  AuditEvent,
  BacktestResult,
  BotRuntimeState,
  BrokerConnection,
  InstrumentSymbol,
  LiveAuthorizationState,
  OperatingMode,
  PublicUser,
  RiskConfig,
  SecurityEvent,
  SoftwareRelease,
  StrategyVersion,
  SubscriptionPlan,
  SupportTicket,
  TelegramSettings,
  TradeKnowledgeEntry,
  TradePosition,
  VpsInstance,
} from '../shared/types.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface StoredBrokerConnection extends BrokerConnection {
  encryptedPassword: string;
}

export interface StoredTelegramSettings extends TelegramSettings {
  encryptedBotToken: string;
  rawChatId: string;
}

export interface PlatformData {
  adminCredentialHash: string | null;
  adminEmail: string | null;
  users: StoredUser[];
  riskConfigs: Record<string, RiskConfig>;
  brokers: Record<string, StoredBrokerConnection>;
  vpsInstances: Record<string, VpsInstance>;
  vpsInstallTokens: Record<string, { userId: string; createdAt: string }>;
  bots: Record<string, BotRuntimeState>;
  positions: TradePosition[];
  backtests: BacktestResult[];
  aiReports: Record<string, AiAnalysisReport[]>;
  knowledgeBase: Record<string, TradeKnowledgeEntry[]>;
  strategyVersions: Record<string, StrategyVersion[]>;
  liveAuthorizations: Record<string, LiveAuthorizationState>;
  telegram: Record<string, StoredTelegramSettings>;
  auditEvents: AuditEvent[];
  securityEvents: SecurityEvent[];
  supportTickets: SupportTicket[];
  releases: SoftwareRelease[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'platform.json');

export const DEFAULT_RISK_CONFIG: RiskConfig = {
  riskPerTradePct: 0.25,
  maxRiskPerTradePct: 0.5,
  liveValidationMode: true,
  liveValidationRiskPct: 0.1,
  liveValidationDailyLossPct: 1.0,
  dailyLossLimitPct: 2.0,
  maxDrawdownPct: 6.0,
  maxSimultaneousPositions: 3,
  minRiskRewardRatio: 1.5,
  maxSpreadPips: 2.5,
  correlationGuardEnabled: true,
  newsFilterEnabled: true,
  sessionFilter: 'london_ny',
};

export const DEFAULT_INSTRUMENTS: InstrumentSymbol[] = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY'];

function createInitialData(): PlatformData {
  return {
    adminCredentialHash: null,
    adminEmail: null,
    users: [],
    riskConfigs: {},
    brokers: {},
    vpsInstances: {},
    vpsInstallTokens: {},
    bots: {},
    positions: [],
    backtests: [],
    aiReports: {},
    knowledgeBase: {},
    strategyVersions: {},
    liveAuthorizations: {},
    telegram: {},
    auditEvents: [],
    securityEvents: [
      {
        id: 'sec-init-1',
        severity: 'info',
        actor: 'system',
        action: 'vault_initialized',
        detail: 'AES-256-GCM broker credential vault and strict tenant isolation active.',
        timestamp: new Date().toISOString(),
      },
    ],
    supportTickets: [
      {
        id: 'tkt-101',
        userId: 'system-sample',
        userEmail: 'onboarding@example.com',
        subject: 'Exness MT5 Standard symbol suffix & hedging mode check',
        status: 'resolved',
        priority: 'normal',
        createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
    ],
    releases: [
      {
        version: '2.5.0',
        component: 'Android APK',
        status: 'stable',
        notes: 'One-APK customer experience with Managed VPS pairing and live RiskGuard controls.',
        releasedAt: new Date().toISOString(),
      },
      {
        version: '2.4.1',
        component: 'MQL5 Expert Advisor',
        status: 'stable',
        notes: 'Auto-suffix detection (XAUUSDm/EURUSDm), correlation guard, and zero-martingale SL enforcement.',
        releasedAt: new Date(Date.now() - 86400 * 1000 * 3).toISOString(),
      },
      {
        version: '2.4.1',
        component: 'Python AI Engine',
        status: 'stable',
        notes: 'Multi-layer technical/SMC/macro engine with 0-100 calibrated scoring & self-learning diagnostics.',
        releasedAt: new Date(Date.now() - 86400 * 1000 * 2).toISOString(),
      },
      {
        version: '1.9.0',
        component: 'Windows VPS Agent',
        status: 'stable',
        notes: 'Zero-config signed setup assistant with automated MT5 terminal detection.',
        releasedAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      },
    ],
  };
}

let cachedData: PlatformData | null = null;

export function getStore(): PlatformData {
  if (cachedData) return cachedData;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PlatformData>;
      cachedData = {
        ...createInitialData(),
        ...parsed,
        knowledgeBase: parsed.knowledgeBase || {},
        strategyVersions: parsed.strategyVersions || {},
      };
      return cachedData;
    } catch {
      cachedData = createInitialData();
      saveStore();
      return cachedData;
    }
  }
  cachedData = createInitialData();
  saveStore();
  return cachedData;
}

export function saveStore(): void {
  if (!cachedData) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cachedData, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    operatingMode: user.operatingMode,
    plan: user.plan,
    wizardStep: user.wizardStep,
    selectedInstruments: user.selectedInstruments,
    createdAt: user.createdAt,
  };
}

export function ensureUserDefaults(
  userId: string,
  options?: { operatingMode?: OperatingMode; plan?: SubscriptionPlan }
): void {
  const store = getStore();
  if (!store.riskConfigs[userId]) {
    store.riskConfigs[userId] = { ...DEFAULT_RISK_CONFIG };
  } else {
    store.riskConfigs[userId] = { ...DEFAULT_RISK_CONFIG, ...store.riskConfigs[userId] };
  }
  if (!store.bots[userId]) {
    store.bots[userId] = {
      userId,
      status: 'stopped',
      mode: 'demo',
      dailyPnlUsd: 0,
      dailyLossPct: 0,
      peakEquity: 10000,
      currentDrawdownPct: 0,
      startedAt: null,
      lastSignalAt: null,
    };
  }
  if (!store.liveAuthorizations[userId]) {
    store.liveAuthorizations[userId] = {
      eligible: false,
      authorized: false,
      authorizedAt: null,
      gates: {
        brokerVerified: false,
        riskConfigured: true,
        vpsHealthy: false,
        backtestPassed: false,
        demoForwardValidated: false,
        resilienceTested: false,
      },
      demoTradesCompleted: 0,
      requiredDemoTrades: 3,
      demoTestingDaysElapsed: 1,
      recommendedDemoDays: 14,
    };
  } else {
    const auth = store.liveAuthorizations[userId];
    if (typeof auth.demoTestingDaysElapsed !== 'number') auth.demoTestingDaysElapsed = 1;
    if (typeof auth.recommendedDemoDays !== 'number') auth.recommendedDemoDays = 14;
    if (typeof auth.gates.resilienceTested !== 'boolean') auth.gates.resilienceTested = false;
  }
  const vps = store.vpsInstances[userId];
  if (vps) {
    if (typeof vps.continuesWhenPhoneOffline !== 'boolean') vps.continuesWhenPhoneOffline = true;
    if (!vps.resilienceChecks) {
      vps.resilienceChecks = {
        reconnectVerified: false,
        vpsRestartVerified: false,
        emergencyStopVerified: false,
      };
    }
  }
  const broker = store.brokers[userId];
  if (broker) {
    if (typeof broker.symbolSuffix !== 'string') broker.symbolSuffix = 'm';
  }
  if (!store.telegram[userId]) {
    store.telegram[userId] = {
      enabled: false,
      hasBotToken: false,
      chatIdMasked: '',
      encryptedBotToken: '',
      rawChatId: '',
      notifyTradeOpen: true,
      notifyTradeClose: true,
      notifyRiskAlert: true,
      notifyVpsHealth: true,
      recentLogs: [],
    };
  }
  if (!store.aiReports[userId]) {
    store.aiReports[userId] = [];
  }
  if (!store.knowledgeBase[userId]) {
    store.knowledgeBase[userId] = [];
  }
  if (!store.strategyVersions[userId] || store.strategyVersions[userId].length === 0) {
    store.strategyVersions[userId] = [
      {
        version: '2.4.1',
        label: 'Validated Baseline Multi-Timeframe SMC Profile',
        status: 'active',
        minConfidenceThreshold: 85,
        goldAtrFilterMultiplier: 1.0,
        newsBlackoutMinutes: 15,
        inSampleReturnPct: 6.9,
        outOfSampleReturnPct: 5.4,
        outOfSampleMaxDdPct: 2.3,
        outOfSampleProfitFactor: 1.68,
        notes: 'Production baseline enforcing 85+ execution gate and 1:1.5 minimum R:R.',
        createdAt: new Date().toISOString(),
      },
    ];
  }
  if (options?.operatingMode) {
    const u = store.users.find((x) => x.id === userId);
    if (u) u.operatingMode = options.operatingMode;
  }
  if (options?.plan) {
    const u = store.users.find((x) => x.id === userId);
    if (u) u.plan = options.plan;
  }
  saveStore();
}

export function appendAudit(
  userId: string,
  category: AuditEvent['category'],
  message: string
): void {
  const store = getStore();
  store.auditEvents.unshift({
    id: `aud-${crypto.randomBytes(5).toString('hex')}`,
    userId,
    category,
    message,
    timestamp: new Date().toISOString(),
  });
  if (store.auditEvents.length > 300) {
    store.auditEvents = store.auditEvents.slice(0, 300);
  }
  saveStore();
}

export function appendSecurityEvent(
  severity: SecurityEvent['severity'],
  actor: string,
  action: string,
  detail: string
): void {
  const store = getStore();
  store.securityEvents.unshift({
    id: `sec-${crypto.randomBytes(5).toString('hex')}`,
    severity,
    actor,
    action,
    detail,
    timestamp: new Date().toISOString(),
  });
  if (store.securityEvents.length > 200) {
    store.securityEvents = store.securityEvents.slice(0, 200);
  }
  saveStore();
}
