import type {
  AiAnalysisReport,
  AuditEvent,
  BacktestResult,
  BotRuntimeState,
  BrokerConnection,
  EconomicEvent,
  LearningInsight,
  LiveAuthorizationState,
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
} from '../../shared/types';

export * from '../../shared/types';

export interface WorkspaceState {
  user: PublicUser;
  riskConfig: RiskConfig;
  broker: BrokerConnection | null;
  vps: VpsInstance | null;
  bot: BotRuntimeState;
  positions: TradePosition[];
  backtests: BacktestResult[];
  aiReports: AiAnalysisReport[];
  knowledgeBase: TradeKnowledgeEntry[];
  learningInsights: LearningInsight[];
  strategyVersions: StrategyVersion[];
  liveAuthorization: LiveAuthorizationState;
  telegram: TelegramSettings;
  auditEvents: AuditEvent[];
  upcomingNews: EconomicEvent[];
}

export interface AdminOverviewData {
  privacyPolicy: {
    brokerCredentialsAccessible: boolean;
    adminTradeInitiationBlocked: boolean;
  };
  users: {
    id: string;
    email: string;
    fullName: string;
    plan: SubscriptionPlan;
    operatingMode: 'beginner' | 'advanced';
    brokerVerified: boolean;
    accountMasked: string;
    botStatus: string;
    botMode: string;
    vpsStatus: string;
    createdAt: string;
  }[];
  vpsFleet: {
    id: string;
    userId: string;
    mode: string;
    region: string;
    hostname: string;
    status: string;
    cpuPct: number;
    ramPct: number;
    latencyMs: number;
    appVersion: string;
  }[];
  activeInstances: {
    userId: string;
    status: string;
    mode: string;
    dailyLossPct: number;
    currentDrawdownPct: number;
    openPositions: number;
  }[];
  securityEvents: SecurityEvent[];
  supportTickets: SupportTicket[];
  releases: SoftwareRelease[];
  analytics: {
    totalTraders: number;
    runningBots: number;
    totalBacktestsRun: number;
    totalTradesLogged: number;
    planBreakdown: {
      starter: number;
      pro: number;
      institutional: number;
    };
  };
}
