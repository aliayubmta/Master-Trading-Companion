export type UserRole = 'trader' | 'admin';

export type OperatingMode = 'beginner' | 'advanced';

export type InstrumentSymbol =
  | 'XAUUSD'
  | 'EURUSD'
  | 'GBPUSD'
  | 'USDJPY'
  | 'USDCHF'
  | 'USDCAD'
  | 'AUDUSD'
  | 'NZDUSD';

export type Timeframe = 'M1' | 'M5' | 'M15' | 'H1' | 'H4' | 'D1';

export type SubscriptionPlan = 'starter' | 'pro' | 'institutional';

export type MarketRegime =
  | 'Trending'
  | 'Ranging'
  | 'High Volatility'
  | 'Low Volatility'
  | 'Breakout'
  | 'Reversal'
  | 'Unstable';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  operatingMode: OperatingMode;
  plan: SubscriptionPlan;
  wizardStep: number;
  selectedInstruments: InstrumentSymbol[];
  createdAt: string;
}

export interface RiskConfig {
  riskPerTradePct: number;
  maxRiskPerTradePct: number;
  liveValidationMode: boolean;
  liveValidationRiskPct: number;
  liveValidationDailyLossPct: number;
  dailyLossLimitPct: number;
  maxDrawdownPct: number;
  maxSimultaneousPositions: number;
  minRiskRewardRatio: number;
  maxSpreadPips: number;
  correlationGuardEnabled: boolean;
  newsFilterEnabled: boolean;
  sessionFilter: 'all' | 'london_ny' | 'ny_overlap';
}

export interface BrokerCompatibilityCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface BrokerConnection {
  id: string;
  userId: string;
  brokerName: 'Exness';
  accountType: 'MT5 Standard';
  server: string;
  loginMasked: string;
  symbolSuffix: string;
  isDemo: boolean;
  leverage: string;
  currency: string;
  balance: number;
  equity: number;
  freeMargin: number;
  compatibilityStatus: 'verified' | 'failed' | 'pending';
  checks: BrokerCompatibilityCheck[];
  connectedAt: string;
}

export interface VpsServiceState {
  name: string;
  status: 'running' | 'installing' | 'stopped';
  version: string;
}

export interface VpsInstance {
  id: string;
  userId: string;
  mode: 'managed' | 'customer_owned';
  region: string;
  os: string;
  hostname: string;
  ipMasked: string;
  status: 'online' | 'provisioning' | 'stopped' | 'awaiting_installer';
  continuesWhenPhoneOffline: boolean;
  services: {
    mt5Terminal: VpsServiceState;
    mql5Ea: VpsServiceState;
    pythonAiEngine: VpsServiceState;
    tradingComms: VpsServiceState;
    healthMonitor: VpsServiceState;
  };
  cpuPct: number;
  ramPct: number;
  latencyMs: number;
  appVersion: string;
  lastBackupAt: string | null;
  resilienceChecks: {
    reconnectVerified: boolean;
    vpsRestartVerified: boolean;
    emergencyStopVerified: boolean;
  };
  createdAt: string;
}

export interface MarketTick {
  symbol: InstrumentSymbol;
  bid: number;
  ask: number;
  spreadPips: number;
  changePct: number;
  timestamp: string;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SmcZone {
  type:
    | 'Bullish Order Block'
    | 'Bearish Order Block'
    | 'Fair Value Gap'
    | 'Liquidity Sweep'
    | 'Supply/Demand Zone';
  priceLow: number;
  priceHigh: number;
  timeframe: Timeframe;
  strength: 'high' | 'medium';
}

export interface EconomicEvent {
  id: string;
  currency: string;
  category: 'CPI' | 'NFP' | 'PPI' | 'GDP' | 'Central Bank' | 'Employment';
  title: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  minutesUntil: number;
  forecast: string;
  previous: string;
}

export interface QuantitativeSnapshot {
  symbol: InstrumentSymbol;
  instrumentProfile: 'Gold (XAUUSD)' | 'Major Forex';
  timeframe: Timeframe;
  price: number;
  spreadPips: number;
  estimatedSlippagePips: number;
  executionLatencyMs: number;
  ema9: number;
  ema20: number;
  ema50: number;
  ema200: number;
  sma50: number;
  rsi14: number;
  macdLine: number;
  macdSignal: number;
  adx14: number;
  atr14: number;
  bollingerUpper: number;
  bollingerLower: number;
  stochasticK: number;
  stochasticD: number;
  candlestickPattern: string;
  premiumDiscountZone: 'Premium' | 'Equilibrium' | 'Discount';
  sessionHigh: number;
  sessionLow: number;
  multiTimeframeAlignment: {
    dailyAndH4Bias: 'Bullish' | 'Bearish' | 'Neutral';
    h1AndM15Setup: string;
    m5AndM1Confirmation: string;
  };
  macroContext: {
    dxyTrend: 'Bullish' | 'Bearish' | 'Range';
    us10yYieldPct: number;
    riskSentiment: 'Risk-On' | 'Risk-Off' | 'Neutral';
    currencyStrengthSummary: string;
  };
  marketRegime: MarketRegime;
  volatilityRegime: 'low' | 'optimal' | 'elevated';
  marketStructure:
    | 'Bullish BOS'
    | 'Bearish BOS'
    | 'Bullish CHoCH'
    | 'Bearish CHoCH'
    | 'Consolidation';
  smcZones: SmcZone[];
  upcomingNews: EconomicEvent[];
  candles: Candle[];
}

export interface QualityScoreBreakdown {
  trendAlignment: number;
  marketStructure: number;
  entryConfirmation: number;
  liquidityConditions: number;
  momentum: number;
  volatility: number;
  newsRisk: number;
  executionQuality: number;
  historicalPerformance: number;
}

export interface AiAnalysisReport {
  id: string;
  symbol: InstrumentSymbol;
  timeframe: Timeframe;
  bias: 'BUY' | 'SELL' | 'WAIT';
  executionDecision: 'REJECT' | 'WAIT_CONFIRMATION' | 'ELIGIBLE';
  confidenceScore: number;
  scoreBreakdown: QualityScoreBreakdown;
  marketRegime: MarketRegime;
  strategyMatched: string;
  marketStructureSummary: string;
  technicalSummary: string;
  fundamentalAndNewsNote: string;
  volatilityAssessment: string;
  executionQualityNote: string;
  beginnerExplanation: string;
  suggestedStopPips: number;
  suggestedTakeProfitPips: number;
  calibrationNote: string;
  riskDisclaimer: string;
  modelUsed: string;
  timestamp: string;
}

export interface TradePosition {
  id: string;
  userId: string;
  symbol: InstrumentSymbol;
  side: 'BUY' | 'SELL';
  lotSize: number;
  entryPrice: number;
  currentPrice: number;
  stopLoss: number;
  takeProfit: number;
  pnlUsd: number;
  pips: number;
  commissionUsd: number;
  slippagePips: number;
  strategy: string;
  confidenceScore: number;
  marketRegime: MarketRegime;
  session: 'Asian' | 'London' | 'New York';
  mode: 'demo' | 'live';
  status: 'OPEN' | 'CLOSED';
  openedAt: string;
  closedAt: string | null;
  closeReason?: string;
}

export interface TradeKnowledgeEntry {
  id: string;
  userId: string;
  tradeId: string;
  symbol: InstrumentSymbol;
  timeframe: Timeframe;
  strategy: string;
  session: 'Asian' | 'London' | 'New York';
  marketRegime: MarketRegime;
  outcome: 'WIN' | 'LOSS';
  pnlUsd: number;
  rMultiple: number;
  confidenceScore: number;
  spreadPips: number;
  slippagePips: number;
  entryReasoning: string;
  exitReasoning: string;
  rootCauseCategory: string;
  statisticalValidity: 'Statistically Valid Trade' | 'Process / Execution Weakness' | 'Regime Mismatch';
  diagnosticNotes: string[];
  createdAt: string;
}

export interface StrategyVersion {
  version: string;
  label: string;
  status: 'active' | 'shadow' | 'candidate' | 'archived';
  minConfidenceThreshold: number;
  goldAtrFilterMultiplier: number;
  newsBlackoutMinutes: number;
  inSampleReturnPct: number;
  outOfSampleReturnPct: number;
  outOfSampleMaxDdPct: number;
  outOfSampleProfitFactor: number;
  notes: string;
  createdAt: string;
}

export interface LearningInsight {
  id: string;
  pattern: string;
  sampleSize: number;
  winRatePct: number;
  expectancyR: number;
  classification: 'Statistically Meaningful Weakness' | 'Normal Variance' | 'High-Expectancy Edge';
  recommendation: string;
}

export interface BacktestTrade {
  id: string;
  symbol: InstrumentSymbol;
  side: 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice: number;
  lotSize: number;
  pnlUsd: number;
  pips: number;
  spreadPips: number;
  slippagePips: number;
  strategy: string;
  datasetSplit: 'Training' | 'Validation' | 'Out-of-Sample';
  openedAt: string;
  closedAt: string;
}

export interface BacktestResult {
  id: string;
  userId: string;
  symbol: InstrumentSymbol;
  timeframe: Timeframe;
  days: number;
  initialBalance: number;
  finalBalance: number;
  netProfitUsd: number;
  returnPct: number;
  winRatePct: number;
  profitFactor: number;
  maxDrawdownPct: number;
  totalTrades: number;
  splits: {
    trainingReturnPct: number;
    validationReturnPct: number;
    outOfSampleReturnPct: number;
    outOfSampleProfitFactor: number;
    outOfSampleMaxDdPct: number;
  };
  regimesTested: MarketRegime[];
  passedAcceptanceGate: boolean;
  gateNotes: string[];
  equityCurve: { index: number; equity: number; drawdownPct: number }[];
  trades: BacktestTrade[];
  createdAt: string;
}

export interface BotRuntimeState {
  userId: string;
  status: 'running' | 'paused' | 'stopped' | 'emergency_stopped';
  mode: 'demo' | 'live';
  dailyPnlUsd: number;
  dailyLossPct: number;
  peakEquity: number;
  currentDrawdownPct: number;
  startedAt: string | null;
  lastSignalAt: string | null;
}

export interface LiveAuthorizationState {
  eligible: boolean;
  authorized: boolean;
  authorizedAt: string | null;
  gates: {
    brokerVerified: boolean;
    riskConfigured: boolean;
    vpsHealthy: boolean;
    backtestPassed: boolean;
    demoForwardValidated: boolean;
    resilienceTested: boolean;
  };
  demoTradesCompleted: number;
  requiredDemoTrades: number;
  demoTestingDaysElapsed: number;
  recommendedDemoDays: number;
}

export interface TelegramLog {
  id: string;
  eventType: 'trade_open' | 'trade_close' | 'risk_alert' | 'vps_health';
  message: string;
  delivered: boolean;
  timestamp: string;
}

export interface TelegramSettings {
  enabled: boolean;
  hasBotToken: boolean;
  chatIdMasked: string;
  notifyTradeOpen: boolean;
  notifyTradeClose: boolean;
  notifyRiskAlert: boolean;
  notifyVpsHealth: boolean;
  recentLogs: TelegramLog[];
}

export interface AuditEvent {
  id: string;
  userId: string;
  category: 'auth' | 'broker' | 'risk' | 'trade' | 'vps' | 'live_gate' | 'billing' | 'learning';
  message: string;
  timestamp: string;
}

export interface SecurityEvent {
  id: string;
  severity: 'info' | 'warning' | 'blocked';
  actor: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  status: 'open' | 'resolved';
  priority: 'normal' | 'high';
  createdAt: string;
}

export interface SoftwareRelease {
  version: string;
  component:
    | 'MQL5 Expert Advisor'
    | 'Python AI Engine'
    | 'Windows VPS Agent'
    | 'Desktop App'
    | 'Android APK';
  status: 'stable' | 'rollout';
  notes: string;
  releasedAt: string;
}
