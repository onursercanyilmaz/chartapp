import type { Candle } from '../../types';

export interface LinePoint {
  time: number;
  value: number;
}

export function calculateSMA(candles: Candle[], period: number): LinePoint[] {
  const result: LinePoint[] = [];
  if (period <= 0 || candles.length < period) return result;
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i].close;
    if (i >= period) sum -= candles[i - period].close;
    if (i >= period - 1) {
      result.push({ time: candles[i].time, value: sum / period });
    }
  }
  return result;
}

export function calculateEMA(candles: Candle[], period: number): LinePoint[] {
  const result: LinePoint[] = [];
  if (period <= 0 || candles.length < period) return result;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += candles[i].close;
  let ema = sum / period;
  result.push({ time: candles[period - 1].time, value: ema });
  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    result.push({ time: candles[i].time, value: ema });
  }
  return result;
}

export function calculateBollingerBands(
  candles: Candle[],
  period = 20,
  stdDevMult = 2
): { upper: LinePoint[]; middle: LinePoint[]; lower: LinePoint[] } {
  const upper: LinePoint[] = [];
  const middle: LinePoint[] = [];
  const lower: LinePoint[] = [];
  if (period <= 0 || candles.length < period) return { upper, middle, lower };

  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += candles[j].close;
    const mean = sum / period;
    let sqDiff = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = candles[j].close - mean;
      sqDiff += diff * diff;
    }
    const sd = Math.sqrt(sqDiff / period);
    const time = candles[i].time;
    middle.push({ time, value: mean });
    upper.push({ time, value: mean + stdDevMult * sd });
    lower.push({ time, value: mean - stdDevMult * sd });
  }
  return { upper, middle, lower };
}

export function calculateRSI(candles: Candle[], period = 14): LinePoint[] {
  const result: LinePoint[] = [];
  if (candles.length <= period) return result;

  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;
  const firstRsi =
    avgLoss === 0 ? (avgGain === 0 ? 50 : 100) : 100 - 100 / (1 + avgGain / avgLoss);
  result.push({ time: candles[period].time, value: firstRsi });

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const rsi =
      avgLoss === 0 ? (avgGain === 0 ? 50 : 100) : 100 - 100 / (1 + avgGain / avgLoss);
    result.push({ time: candles[i].time, value: rsi });
  }
  return result;
}

export function calculateMACD(
  candles: Candle[],
  fast = 12,
  slow = 26,
  signal = 9
): { macd: LinePoint[]; signal: LinePoint[]; histogram: Array<{ time: number; value: number; color: string }> } {
  const emaFast = calculateEMA(candles, fast);
  const emaSlow = calculateEMA(candles, slow);
  const slowMap = new Map(emaSlow.map((p) => [p.time, p.value]));

  const macd: LinePoint[] = [];
  for (const p of emaFast) {
    const s = slowMap.get(p.time);
    if (s !== undefined) {
      macd.push({ time: p.time, value: p.value - s });
    }
  }

  if (macd.length < signal) {
    return { macd, signal: [], histogram: [] };
  }

  const k = 2 / (signal + 1);
  let sum = 0;
  for (let i = 0; i < signal; i++) sum += macd[i].value;
  let sigVal = sum / signal;
  const sigLine: LinePoint[] = [{ time: macd[signal - 1].time, value: sigVal }];
  for (let i = signal; i < macd.length; i++) {
    sigVal = macd[i].value * k + sigVal * (1 - k);
    sigLine.push({ time: macd[i].time, value: sigVal });
  }

  const sigMap = new Map(sigLine.map((p) => [p.time, p.value]));
  const histogram = macd
    .filter((p) => sigMap.has(p.time))
    .map((p) => {
      const val = p.value - (sigMap.get(p.time) ?? 0);
      return {
        time: p.time,
        value: val,
        color: val >= 0 ? 'rgba(38, 166, 154, 0.7)' : 'rgba(239, 83, 80, 0.7)',
      };
    });

  return { macd, signal: sigLine, histogram };
}

/**
 * Volume Weighted Average Price (VWAP) — resets daily at UTC midnight.
 */
export function calculateVWAP(candles: Candle[]): LinePoint[] {
  const result: LinePoint[] = [];
  if (candles.length === 0) return result;

  let currentDay = -1;
  let cumPV = 0;
  let cumVol = 0;

  for (const c of candles) {
    const day = Math.floor(c.time / 86400);
    if (day !== currentDay) {
      currentDay = day;
      cumPV = 0;
      cumVol = 0;
    }
    const typicalPrice = (c.high + c.low + c.close) / 3;
    const vol = Math.max(0, c.volume);
    cumPV += typicalPrice * vol;
    cumVol += vol;
    if (cumVol > 0) {
      result.push({ time: c.time, value: cumPV / cumVol });
    } else {
      result.push({ time: c.time, value: typicalPrice });
    }
  }
  return result;
}

/**
 * Average True Range (ATR) using Wilder's smoothing.
 */
export function calculateATR(candles: Candle[], period = 14): LinePoint[] {
  const result: LinePoint[] = [];
  if (period <= 0 || candles.length <= period) return result;

  const trs: number[] = [candles[0].high - candles[0].low];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    const tr = Math.max(
      c.high - c.low,
      Math.abs(c.high - prevClose),
      Math.abs(c.low - prevClose)
    );
    trs.push(tr);
  }

  let sum = 0;
  for (let i = 1; i <= period; i++) sum += trs[i];
  let atr = sum / period;
  result.push({ time: candles[period].time, value: atr });

  for (let i = period + 1; i < candles.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
    result.push({ time: candles[i].time, value: atr });
  }
  return result;
}

function smaValues(values: LinePoint[], period: number): LinePoint[] {
  const result: LinePoint[] = [];
  if (period <= 0 || values.length < period) return result;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i].value;
    if (i >= period) sum -= values[i - period].value;
    if (i >= period - 1) {
      result.push({ time: values[i].time, value: sum / period });
    }
  }
  return result;
}

/**
 * Stochastic RSI (Stoch RSI) — standard TradingView parameters (14, 14, 3, 3).
 */
export function calculateStochRSI(
  candles: Candle[],
  rsiPeriod = 14,
  stochPeriod = 14,
  smoothK = 3,
  smoothD = 3
): { k: LinePoint[]; d: LinePoint[] } {
  const rsi = calculateRSI(candles, rsiPeriod);
  if (rsi.length < stochPeriod) return { k: [], d: [] };

  const rawStoch: LinePoint[] = [];
  for (let i = stochPeriod - 1; i < rsi.length; i++) {
    let minR = Infinity;
    let maxR = -Infinity;
    for (let j = i - stochPeriod + 1; j <= i; j++) {
      if (rsi[j].value < minR) minR = rsi[j].value;
      if (rsi[j].value > maxR) maxR = rsi[j].value;
    }
    const range = maxR - minR;
    const val = range === 0 ? 0 : ((rsi[i].value - minR) / range) * 100;
    rawStoch.push({ time: rsi[i].time, value: val });
  }

  const k = smaValues(rawStoch, smoothK);
  const d = smaValues(k, smoothD);
  return { k, d };
}

export interface IchimokuResult {
  tenkan: LinePoint[];
  kijun: LinePoint[];
  spanA: LinePoint[];
  spanB: LinePoint[];
  chikou: LinePoint[];
}

function donchianMid(candles: Candle[], endIdx: number, period: number): number {
  let highest = -Infinity;
  let lowest = Infinity;
  for (let j = endIdx - period + 1; j <= endIdx; j++) {
    if (candles[j].high > highest) highest = candles[j].high;
    if (candles[j].low < lowest) lowest = candles[j].low;
  }
  return (highest + lowest) / 2;
}

/**
 * Ichimoku Kinko Hyo (Ichimoku Cloud) — standard (9, 26, 52, 26) settings.
 */
export function calculateIchimoku(
  candles: Candle[],
  conversionPeriod = 9,
  basePeriod = 26,
  spanBPeriod = 52,
  displacement = 26
): IchimokuResult {
  const tenkan: LinePoint[] = [];
  const kijun: LinePoint[] = [];
  const spanA: LinePoint[] = [];
  const spanB: LinePoint[] = [];
  const chikou: LinePoint[] = [];

  if (candles.length === 0) return { tenkan, kijun, spanA, spanB, chikou };

  const shift = Math.max(1, displacement - 1);
  const step =
    candles.length >= 2 ? Math.max(1, candles[candles.length - 1].time - candles[candles.length - 2].time) : 3600;

  const projectTime = (idx: number): number => {
    if (idx < 0) return candles[0].time + idx * step;
    if (idx >= candles.length) {
      return candles[candles.length - 1].time + (idx - (candles.length - 1)) * step;
    }
    return candles[idx].time;
  };

  const tenkanMap = new Map<number, number>();
  const kijunMap = new Map<number, number>();

  for (let i = 0; i < candles.length; i++) {
    const t = candles[i].time;

    if (i >= conversionPeriod - 1) {
      const val = donchianMid(candles, i, conversionPeriod);
      tenkan.push({ time: t, value: val });
      tenkanMap.set(i, val);
    }

    if (i >= basePeriod - 1) {
      const val = donchianMid(candles, i, basePeriod);
      kijun.push({ time: t, value: val });
      kijunMap.set(i, val);
    }

    if (tenkanMap.has(i) && kijunMap.has(i)) {
      const a = ((tenkanMap.get(i) as number) + (kijunMap.get(i) as number)) / 2;
      spanA.push({ time: projectTime(i + shift), value: a });
    }

    if (i >= spanBPeriod - 1) {
      const b = donchianMid(candles, i, spanBPeriod);
      spanB.push({ time: projectTime(i + shift), value: b });
    }

    if (i >= shift) {
      chikou.push({ time: candles[i - shift].time, value: candles[i].close });
    }
  }

  return { tenkan, kijun, spanA, spanB, chikou };
}
