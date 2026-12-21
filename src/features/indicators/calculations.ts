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
