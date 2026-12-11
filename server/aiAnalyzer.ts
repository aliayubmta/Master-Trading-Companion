import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AiAnalysisReport,
  QualityScoreBreakdown,
  QuantitativeSnapshot,
} from '../shared/types.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function analyzeMarketWithGemini(
  snapshot: QuantitativeSnapshot
): Promise<AiAnalysisReport> {
  const ai = getAiClient();

  const prompt = `Evaluate this multi-layer Exness MT5 Standard market snapshot for ${snapshot.symbol} (${snapshot.instrumentProfile}) on ${snapshot.timeframe}.

A. Technical & SMC Indicators:
- Price: ${snapshot.price} (Zone: ${snapshot.premiumDiscountZone}, Session H/L: ${snapshot.sessionHigh}/${snapshot.sessionLow})
- Moving Averages: EMA9=${snapshot.ema9}, EMA20=${snapshot.ema20}, EMA50=${snapshot.ema50}, EMA200=${snapshot.ema200}, SMA50=${snapshot.sma50}
- Oscillators & Volatility: RSI(14)=${snapshot.rsi14}, MACD=${snapshot.macdLine}/${snapshot.macdSignal}, ADX(14)=${snapshot.adx14}, ATR(14)=${snapshot.atr14}, Stoch=${snapshot.stochasticK}/${snapshot.stochasticD}
- Bollinger Bands: Upper=${snapshot.bollingerUpper}, Lower=${snapshot.bollingerLower}
- Candlestick Pattern: ${snapshot.candlestickPattern}
- Market Structure: ${snapshot.marketStructure}
- SMC Zones: ${JSON.stringify(snapshot.smcZones)}

B. Multi-Timeframe Context:
- Daily/H4 Directional Bias: ${snapshot.multiTimeframeAlignment.dailyAndH4Bias}
- H1/M15 Setup: ${snapshot.multiTimeframeAlignment.h1AndM15Setup}
- M5/M1 Confirmation: ${snapshot.multiTimeframeAlignment.m5AndM1Confirmation}

C. Macroeconomic & Fundamental Context:
- DXY Trend: ${snapshot.macroContext.dxyTrend}, US10Y Yield: ${snapshot.macroContext.us10yYieldPct}%, Sentiment: ${snapshot.macroContext.riskSentiment}
- Currency Strength: ${snapshot.macroContext.currencyStrengthSummary}
- Economic Calendar: ${JSON.stringify(snapshot.upcomingNews)}

D. Market Regime & Execution Quality:
- Detected Regime: ${snapshot.marketRegime} (Volatility: ${snapshot.volatilityRegime})
- Spread: ${snapshot.spreadPips} pips, Est. Slippage: ${snapshot.estimatedSlippagePips} pips, Latency: ${snapshot.executionLatencyMs}ms

Calibrate a 0-100 trade quality score across the 9 dimensions below.
Remember the policy:
- Score < 75 -> REJECT (do not trade)
- Score 75-84 -> WAIT_CONFIRMATION
- Score >= 85 -> ELIGIBLE (only if high confluence; be comfortable recommending WAIT/REJECT when edge is weak)
Never promise 100% accuracy or guaranteed profits.`;

  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
  let activeModel: (typeof modelsToTry)[number] = modelsToTry[0];
  let lastError: unknown = null;

  for (const candidateModel of modelsToTry) {
    try {
      activeModel = candidateModel;
      response = await ai.models.generateContent({
        model: candidateModel,
        contents: prompt,
        config: {
          systemInstruction:
            'You are the chief quantitative analyst for AI Forex Scalper. Prioritize capital preservation and expectancy over trade frequency. Score strictly 0-100 and never present quality scores as guaranteed win probabilities.',
          ...(candidateModel === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bias: { type: Type.STRING, description: 'BUY, SELL, or WAIT' },
              scoreBreakdown: {
                type: Type.OBJECT,
                properties: {
                  trendAlignment: { type: Type.INTEGER },
                  marketStructure: { type: Type.INTEGER },
                  entryConfirmation: { type: Type.INTEGER },
                  liquidityConditions: { type: Type.INTEGER },
                  momentum: { type: Type.INTEGER },
                  volatility: { type: Type.INTEGER },
                  newsRisk: { type: Type.INTEGER },
                  executionQuality: { type: Type.INTEGER },
                  historicalPerformance: { type: Type.INTEGER },
                },
                required: [
                  'trendAlignment',
                  'marketStructure',
                  'entryConfirmation',
                  'liquidityConditions',
                  'momentum',
                  'volatility',
                  'newsRisk',
                  'executionQuality',
                  'historicalPerformance',
                ],
              },
              strategyMatched: { type: Type.STRING },
              marketStructureSummary: { type: Type.STRING },
              technicalSummary: { type: Type.STRING },
              fundamentalAndNewsNote: { type: Type.STRING },
              volatilityAssessment: { type: Type.STRING },
              executionQualityNote: { type: Type.STRING },
              beginnerExplanation: { type: Type.STRING },
              suggestedStopPips: { type: Type.NUMBER },
              suggestedTakeProfitPips: { type: Type.NUMBER },
            },
            required: [
              'bias',
              'scoreBreakdown',
              'strategyMatched',
              'marketStructureSummary',
              'technicalSummary',
              'fundamentalAndNewsNote',
              'volatilityAssessment',
              'executionQualityNote',
              'beginnerExplanation',
              'suggestedStopPips',
              'suggestedTakeProfitPips',
            ],
          },
        },
      });
      break;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('503') && !msg.includes('UNAVAILABLE') && !msg.includes('429')) {
        throw err;
      }
    }
  }

  if (!response) {
    return buildDeterministicQuantitativeReport(snapshot, 'quant-smc-engine (Gemini 503 fallback)');
  }

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Empty response received from Gemini AI analysis model.');
  }

  const parsed = JSON.parse(rawText) as {
    bias: string;
    scoreBreakdown: QualityScoreBreakdown;
    strategyMatched: string;
    marketStructureSummary: string;
    technicalSummary: string;
    fundamentalAndNewsNote: string;
    volatilityAssessment: string;
    executionQualityNote: string;
    beginnerExplanation: string;
    suggestedStopPips: number;
    suggestedTakeProfitPips: number;
  };

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const bd: QualityScoreBreakdown = {
    trendAlignment: clamp(parsed.scoreBreakdown.trendAlignment),
    marketStructure: clamp(parsed.scoreBreakdown.marketStructure),
    entryConfirmation: clamp(parsed.scoreBreakdown.entryConfirmation),
    liquidityConditions: clamp(parsed.scoreBreakdown.liquidityConditions),
    momentum: clamp(parsed.scoreBreakdown.momentum),
    volatility: clamp(parsed.scoreBreakdown.volatility),
    newsRisk: clamp(parsed.scoreBreakdown.newsRisk),
    executionQuality: clamp(parsed.scoreBreakdown.executionQuality),
    historicalPerformance: clamp(parsed.scoreBreakdown.historicalPerformance),
  };

  const confidenceScore = Math.round(
    (bd.trendAlignment +
      bd.marketStructure +
      bd.entryConfirmation +
      bd.liquidityConditions +
      bd.momentum +
      bd.volatility +
      bd.newsRisk +
      bd.executionQuality +
      bd.historicalPerformance) /
      9
  );

  // Enforce deterministic execution decision thresholds
  let executionDecision: AiAnalysisReport['executionDecision'] = 'REJECT';
  if (confidenceScore >= 85) executionDecision = 'ELIGIBLE';
  else if (confidenceScore >= 75) executionDecision = 'WAIT_CONFIRMATION';

  const normalizedBias: 'BUY' | 'SELL' | 'WAIT' =
    executionDecision === 'ELIGIBLE' && (parsed.bias === 'BUY' || parsed.bias === 'SELL')
      ? parsed.bias
      : 'WAIT';

  const stopPips = Math.max(6, Math.min(60, Math.round(parsed.suggestedStopPips)));
  const tpPips = Math.max(Math.round(stopPips * 1.5), Math.round(parsed.suggestedTakeProfitPips));

  return {
    id: `ai-${crypto.randomBytes(4).toString('hex')}`,
    symbol: snapshot.symbol,
    timeframe: snapshot.timeframe,
    bias: normalizedBias,
    executionDecision,
    confidenceScore,
    scoreBreakdown: bd,
    marketRegime: snapshot.marketRegime,
    strategyMatched: parsed.strategyMatched,
    marketStructureSummary: parsed.marketStructureSummary,
    technicalSummary: parsed.technicalSummary,
    fundamentalAndNewsNote: parsed.fundamentalAndNewsNote,
    volatilityAssessment: parsed.volatilityAssessment,
    executionQualityNote: parsed.executionQualityNote,
    beginnerExplanation: parsed.beginnerExplanation,
    suggestedStopPips: stopPips,
    suggestedTakeProfitPips: tpPips,
    calibrationNote:
      'Confidence score (0-100) reflects multi-layer confluence (<75 Reject, 75-84 Wait, 85+ Eligible). It is a quality index, not a calibrated win probability.',
    riskDisclaimer:
      'Trading Forex and Gold involves substantial risk. No automated strategy guarantees profits, zero losses, or 100% accuracy.',
    modelUsed: activeModel,
    timestamp: new Date().toISOString(),
  };
}

function buildDeterministicQuantitativeReport(
  snapshot: QuantitativeSnapshot,
  modelLabel: string
): AiAnalysisReport {
  const bullishTrend = snapshot.ema9 > snapshot.ema20 && snapshot.ema20 > snapshot.ema50;
  const bearishTrend = snapshot.ema9 < snapshot.ema20 && snapshot.ema20 < snapshot.ema50;
  const trendAlignment = bullishTrend || bearishTrend ? 86 : 64;

  const hasCleanBos =
    snapshot.marketStructure === 'Bullish BOS' || snapshot.marketStructure === 'Bearish BOS';
  const marketStructure = hasCleanBos ? 85 : snapshot.marketStructure === 'Consolidation' ? 58 : 77;

  const entryConfirmation =
    snapshot.multiTimeframeAlignment.m5AndM1Confirmation.toLowerCase().includes('confirmed')
      ? 86
      : 72;
  const liquidityConditions = snapshot.smcZones.length >= 2 ? 84 : 68;
  const momentum =
    snapshot.adx14 >= 22 && snapshot.rsi14 > 35 && snapshot.rsi14 < 70 ? 85 : 67;
  const volatility =
    snapshot.volatilityRegime === 'optimal' ? 88 : snapshot.volatilityRegime === 'low' ? 72 : 63;

  const urgentHighImpact = snapshot.upcomingNews.some(
    (e) => e.impact === 'HIGH' && e.minutesUntil <= 20
  );
  const newsRisk = urgentHighImpact ? 35 : 88;
  const executionQuality =
    snapshot.spreadPips <= (snapshot.symbol === 'XAUUSD' ? 2.4 : 1.6) ? 89 : 66;
  const historicalPerformance =
    snapshot.marketRegime === 'Trending' || snapshot.marketRegime === 'Breakout' ? 84 : 70;

  const bd: QualityScoreBreakdown = {
    trendAlignment,
    marketStructure,
    entryConfirmation,
    liquidityConditions,
    momentum,
    volatility,
    newsRisk,
    executionQuality,
    historicalPerformance,
  };

  const confidenceScore = Math.round(
    (bd.trendAlignment +
      bd.marketStructure +
      bd.entryConfirmation +
      bd.liquidityConditions +
      bd.momentum +
      bd.volatility +
      bd.newsRisk +
      bd.executionQuality +
      bd.historicalPerformance) /
      9
  );

  let executionDecision: AiAnalysisReport['executionDecision'] = 'REJECT';
  if (confidenceScore >= 85) executionDecision = 'ELIGIBLE';
  else if (confidenceScore >= 75) executionDecision = 'WAIT_CONFIRMATION';

  let bias: 'BUY' | 'SELL' | 'WAIT' = 'WAIT';
  if (executionDecision === 'ELIGIBLE') {
    if (bullishTrend && snapshot.multiTimeframeAlignment.dailyAndH4Bias === 'Bullish') bias = 'BUY';
    else if (bearishTrend && snapshot.multiTimeframeAlignment.dailyAndH4Bias === 'Bearish') bias = 'SELL';
  }

  const stopPips = snapshot.symbol === 'XAUUSD' ? 22 : 12;
  const tpPips = Math.round(stopPips * 1.75);

  return {
    id: `ai-${crypto.randomBytes(4).toString('hex')}`,
    symbol: snapshot.symbol,
    timeframe: snapshot.timeframe,
    bias,
    executionDecision,
    confidenceScore,
    scoreBreakdown: bd,
    marketRegime: snapshot.marketRegime,
    strategyMatched: `${snapshot.marketStructure} · ${snapshot.marketRegime} Confluence`,
    marketStructureSummary: `${snapshot.marketStructure} detected in ${snapshot.premiumDiscountZone} pricing zone (${snapshot.smcZones.length} SMC zones active).`,
    technicalSummary: `EMA 9/20/50 (${snapshot.ema9}/${snapshot.ema20}/${snapshot.ema50}), RSI ${snapshot.rsi14}, ADX ${snapshot.adx14}, ${snapshot.candlestickPattern}.`,
    fundamentalAndNewsNote: `DXY ${snapshot.macroContext.dxyTrend}, US10Y ${snapshot.macroContext.us10yYieldPct}%, ${snapshot.macroContext.riskSentiment}. ${urgentHighImpact ? 'High-impact news blackout active.' : 'No immediate high-impact news clash.'}`,
    volatilityAssessment: `${snapshot.volatilityRegime.toUpperCase()} volatility regime (ATR ${snapshot.atr14}).`,
    executionQualityNote: `Spread ${snapshot.spreadPips} pips, est. slippage ${snapshot.estimatedSlippagePips} pips, ${snapshot.executionLatencyMs}ms VPS ping. Quantitative SMC engine scored snapshot directly during temporary LLM API load.`,
    beginnerExplanation:
      executionDecision === 'ELIGIBLE'
        ? `Trend, structure, and liquidity aligned (${confidenceScore}/100) with controlled Exness spread.`
        : executionDecision === 'WAIT_CONFIRMATION'
          ? `Setup quality is ${confidenceScore}/100 (Wait Confirmation). Bot preserves capital until stronger M5/M1 confirmation appears.`
          : `Setup quality is ${confidenceScore}/100 (Rejected <75). Capital preservation gate blocked low-probability entry.`,
    suggestedStopPips: stopPips,
    suggestedTakeProfitPips: tpPips,
    calibrationNote:
      'Confidence score (0-100) reflects multi-layer confluence (<75 Reject, 75-84 Wait, 85+ Eligible). It is a quality index, not a calibrated win probability.',
    riskDisclaimer:
      'Trading Forex and Gold involves substantial risk. No automated strategy guarantees profits, zero losses, or 100% accuracy.',
    modelUsed: modelLabel,
    timestamp: new Date().toISOString(),
  };
}
