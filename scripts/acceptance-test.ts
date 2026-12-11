import assert from 'node:assert/strict';
import {
  buildQuantitativeSnapshot,
  calculateSafeLotSize,
  evaluateRiskGuard,
  runDeterministicBacktest,
} from '../server/marketEngine.ts';
import {
  activateStrategyVersion,
  proposeAndTestStrategyCandidate,
  recordCompletedTradeInKnowledgeBase,
} from '../server/learningEngine.ts';
import { DEFAULT_RISK_CONFIG, ensureUserDefaults } from '../server/store.ts';
import {
  encryptSecret,
  hashPassword,
  maskAccountLogin,
  signToken,
  verifyPassword,
  verifyToken,
} from '../server/security.ts';

// 1. Auth & Vault Encryption
const hash = hashPassword('TraderPass123!');
assert.equal(verifyPassword('TraderPass123!', hash), true);
assert.equal(verifyPassword('WrongPass', hash), false);

const tok = signToken({ sub: 'usr-1', email: 'test@example.com', role: 'trader' });
const decoded = verifyToken(tok);
assert.equal(decoded?.sub, 'usr-1');

const enc = encryptSecret('ExnessSecret99');
assert.ok(!enc.includes('ExnessSecret99'));
assert.equal(maskAccountLogin('21094821'), '****4821');

// 2. Multi-Layer Intelligence across Gold and all 7 Forex Majors
for (const sym of ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'USDCAD', 'AUDUSD', 'NZDUSD'] as const) {
  const snap = buildQuantitativeSnapshot(sym, 'M5');
  assert.ok(snap.ema9 > 0 && snap.ema200 > 0);
  assert.ok(snap.adx14 >= 11);
}

// 3. RiskGuard Enforcement (Daily Loss, Max Positions, Correlation Guard)
const maxPosBlocked = evaluateRiskGuard({
  symbol: 'EURUSD',
  equityUsd: 10000,
  dailyPnlUsd: 0,
  currentDrawdownPct: 0.5,
  openPositions: [
    { symbol: 'EURUSD' } as never,
    { symbol: 'GBPUSD' } as never,
    { symbol: 'XAUUSD' } as never,
  ],
  spreadPips: 1.2,
  riskConfig: DEFAULT_RISK_CONFIG,
  emergencyStopped: false,
});
assert.equal(maxPosBlocked.allowed, false);

const dailyLossBlocked = evaluateRiskGuard({
  symbol: 'EURUSD',
  equityUsd: 10000,
  dailyPnlUsd: -110,
  currentDrawdownPct: 1.1,
  openPositions: [],
  spreadPips: 1.2,
  riskConfig: DEFAULT_RISK_CONFIG,
  emergencyStopped: false,
});
assert.equal(dailyLossBlocked.allowed, false);

const safeLots = calculateSafeLotSize(10000, DEFAULT_RISK_CONFIG, 'EURUSD', 12);
assert.ok(safeLots >= 0.01 && safeLots <= 0.3);

// 4. Out-of-Sample Multi-Regime Backtest
const bt = runDeterministicBacktest({
  userId: 'usr-1',
  symbol: 'XAUUSD',
  timeframe: 'M5',
  days: 30,
  initialBalance: 10000,
  riskConfig: DEFAULT_RISK_CONFIG,
});
assert.ok(bt.totalTrades >= 12);
assert.ok(bt.maxDrawdownPct <= DEFAULT_RISK_CONFIG.maxDrawdownPct);
assert.ok(bt.splits.outOfSampleProfitFactor >= 1.15);
assert.equal(bt.passedAcceptanceGate, true);

// 5. Self-Learning Knowledge Base & Versioned Rollback Checks
ensureUserDefaults('usr-test-learn');
const entry = recordCompletedTradeInKnowledgeBase({
  id: 'pos-learn-1',
  userId: 'usr-test-learn',
  symbol: 'EURUSD',
  mode: 'demo',
  side: 'BUY',
  lotSize: 0.05,
  entryPrice: 1.084,
  currentPrice: 1.086,
  stopLoss: 1.0825,
  takeProfit: 1.0865,
  pnlUsd: 10,
  pips: 20,
  commissionUsd: 0,
  slippagePips: 0.2,
  confidenceScore: 88,
  marketRegime: 'Trending',
  session: 'London',
  strategy: 'London Open Liquidity Sweep',
  status: 'CLOSED',
  openedAt: new Date(Date.now() - 120000).toISOString(),
  closedAt: new Date().toISOString(),
  closeReason: 'Take Profit hit',
});
assert.equal(entry.outcome, 'WIN');
const candidate = proposeAndTestStrategyCandidate('usr-test-learn');
assert.ok(candidate.outOfSampleMaxDdPct <= 6.0);
assert.equal(candidate.status, 'shadow');
const versions = activateStrategyVersion('usr-test-learn', candidate.version);
const activated = versions.find((v) => v.version === candidate.version);
assert.equal(activated?.status, 'active');

console.log('All expanded acceptance tests passed:', {
  backtestTrades: bt.totalTrades,
  oosReturnPct: bt.splits.outOfSampleReturnPct,
  oosProfitFactor: bt.splits.outOfSampleProfitFactor,
  maxDrawdownPct: bt.maxDrawdownPct,
  passedGate: bt.passedAcceptanceGate,
  candidateVersion: activated?.version,
});
