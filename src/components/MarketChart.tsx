import React, { useMemo, useState } from 'react';
import type { Candle, InstrumentSymbol, SmcZone } from '../types/workspace';

interface CandlestickChartProps {
  symbol: InstrumentSymbol;
  candles: Candle[];
  ema20: number;
  ema50: number;
  smcZones: SmcZone[];
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  symbol,
  candles,
  ema20,
  ema50,
  smcZones,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const decimals = symbol === 'XAUUSD' ? 2 : symbol === 'USDJPY' ? 3 : 5;

  const { minPrice, maxPrice, ema20Path } = useMemo(() => {
    if (candles.length === 0) {
      return { minPrice: 0, maxPrice: 1, ema20Path: '' };
    }
    let min = Infinity;
    let max = -Infinity;
    for (const c of candles) {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    }
    const pad = (max - min) * 0.14 || 0.001;
    min -= pad;
    max += pad;

    const width = 760;
    const height = 270;
    const stepX = width / Math.max(1, candles.length);

    let runningEma = candles[0].close;
    const k = 2 / 21;
    const pts: string[] = [];
    candles.forEach((c, idx) => {
      runningEma = c.close * k + runningEma * (1 - k);
      const x = idx * stepX + stepX / 2;
      const y = height - ((runningEma - min) / (max - min)) * height;
      pts.push(`${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    });

    return { minPrice: min, maxPrice: max, ema20Path: pts.join(' ') };
  }, [candles]);

  if (candles.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Loading market candle stream...
      </div>
    );
  }

  const width = 760;
  const height = 270;
  const stepX = width / candles.length;
  const toY = (price: number) => height - ((price - minPrice) / (maxPrice - minPrice)) * height;
  const activeCandle = hoveredIdx !== null ? candles[hoveredIdx] : candles[candles.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          <span>O {activeCandle.open.toFixed(decimals)}</span>
          <span>H {activeCandle.high.toFixed(decimals)}</span>
          <span>L {activeCandle.low.toFixed(decimals)}</span>
          <span>C {activeCandle.close.toFixed(decimals)}</span>
        </div>
        <div className="flex items-center gap-4 font-mono tabular-nums">
          <span className="text-blue-600 dark:text-blue-400">EMA 20: {ema20.toFixed(decimals)}</span>
          <span className="text-amber-600 dark:text-amber-400">EMA 50: {ema50.toFixed(decimals)}</span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-68 w-full select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Horizontal grid lines */}
          {[0.2, 0.4, 0.6, 0.8].map((ratio) => {
            const y = height * ratio;
            const priceAtLine = maxPrice - (maxPrice - minPrice) * ratio;
            return (
              <g key={ratio}>
                <line
                  x1={0}
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800/80"
                  strokeWidth={1}
                />
                <text
                  x={width - 6}
                  y={y - 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {priceAtLine.toFixed(decimals)}
                </text>
              </g>
            );
          })}

          {/* SMC Order Block & Fair Value Gap zones */}
          {smcZones.map((zone, idx) => {
            const yTop = Math.max(0, Math.min(height, toY(zone.priceHigh)));
            const yBot = Math.max(0, Math.min(height, toY(zone.priceLow)));
            const rectH = Math.max(6, Math.abs(yBot - yTop));
            const yPos = Math.min(yTop, yBot);
            const isBull = zone.type.includes('Bullish');
            return (
              <g key={`${zone.type}-${idx}`}>
                <rect
                  x={width * 0.45}
                  y={yPos}
                  width={width * 0.55}
                  height={rectH}
                  fill={isBull ? 'rgba(22, 163, 74, 0.12)' : 'rgba(37, 99, 235, 0.10)'}
                  stroke={isBull ? 'rgba(22, 163, 74, 0.35)' : 'rgba(37, 99, 235, 0.35)'}
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
                <text
                  x={width * 0.46}
                  y={yPos + 11}
                  className="fill-slate-500 font-sans text-[10px] dark:fill-slate-400"
                >
                  {zone.type} ({zone.timeframe})
                </text>
              </g>
            );
          })}

          {/* EMA 20 curve */}
          <path d={ema20Path} fill="none" stroke="#2563EB" strokeWidth={1.6} opacity={0.85} />

          {/* Candles */}
          {candles.map((c, idx) => {
            const xCenter = idx * stepX + stepX / 2;
            const candleW = Math.max(4, stepX * 0.58);
            const isUp = c.close >= c.open;
            const yOpen = toY(c.open);
            const yClose = toY(c.close);
            const yHigh = toY(c.high);
            const yLow = toY(c.low);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
            const color = isUp ? '#16A34A' : '#DC2626';

            return (
              <g
                key={c.time}
                onMouseEnter={() => setHoveredIdx(idx)}
                className="cursor-crosshair"
              >
                <rect
                  x={idx * stepX}
                  y={0}
                  width={stepX}
                  height={height}
                  fill={hoveredIdx === idx ? 'rgba(148,163,184,0.08)' : 'transparent'}
                />
                <line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth={1.2} />
                <rect
                  x={xCenter - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyH}
                  fill={color}
                  rx={1}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

interface EquityCurveChartProps {
  points: { index: number; equity: number; drawdownPct: number }[];
  initialBalance: number;
}

export const EquityCurveChart: React.FC<EquityCurveChartProps> = ({ points, initialBalance }) => {
  if (points.length < 2) {
    return (
      <div className="flex h-52 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Run a backtest to view the equity curve.
      </div>
    );
  }

  const width = 760;
  const height = 200;
  const equities = points.map((p) => p.equity);
  const minEq = Math.min(...equities, initialBalance) * 0.995;
  const maxEq = Math.max(...equities, initialBalance) * 1.005;
  const range = Math.max(1, maxEq - minEq);

  const pathD = points
    .map((pt, i) => {
      const x = (i / Math.max(1, points.length - 1)) * width;
      const y = height - ((pt.equity - minEq) / range) * (height - 24) - 12;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const baselineY = height - ((initialBalance - minEq) / range) * (height - 24) - 12;
  const finalEq = points[points.length - 1].equity;
  const isPositive = finalEq >= initialBalance;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full">
        <line
          x1={0}
          y1={baselineY}
          x2={width}
          y2={baselineY}
          stroke="#94A3B8"
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <path
          d={pathD}
          fill="none"
          stroke={isPositive ? '#16A34A' : '#DC2626'}
          strokeWidth={2.2}
        />
      </svg>
    </div>
  );
};
