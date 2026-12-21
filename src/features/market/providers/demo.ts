import type { Candle, Timeframe } from '../../../types';
import { getTimeframeSeconds } from './coinbase';

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function getBasePrice(symbol: string): number {
  const s = symbol.toUpperCase();
  if (s.includes('XAU') || s.includes('PAXG')) return 2650;
  if (s.includes('BTC')) return 96500;
  if (s.includes('ETH')) return 3400;
  if (s.includes('SOL')) return 195;
  if (s.includes('BNB')) return 680;
  if (s.includes('XRP')) return 2.25;
  if (s.includes('EUR')) return 1.052;
  if (s.includes('GBP')) return 1.265;
  return 100;
}

export function generateDemoCandles(
  symbol: string,
  timeframe: Timeframe,
  count = 320
): Candle[] {
  const step = getTimeframeSeconds(timeframe);
  const nowBucket = Math.floor(Date.now() / 1000 / step) * step;
  const start = nowBucket - count * step;

  let seed = 0;
  for (let i = 0; i < symbol.length; i++) {
    seed += symbol.charCodeAt(i) * (i + 17);
  }
  const rand = seededRandom(seed + step);

  let price = getBasePrice(symbol);
  const volFactor = price > 10000 ? 0.011 : price > 100 ? 0.0065 : 0.008;
  const candles: Candle[] = [];

  for (let i = 0; i < count; i++) {
    const time = start + i * step;
    const drift = (rand() - 0.495) * price * volFactor;
    const open = price;
    const close = Math.max(price * 0.1, open + drift);
    const wickUp = Math.abs(rand() * price * volFactor * 0.7);
    const wickDown = Math.abs(rand() * price * volFactor * 0.7);
    const high = Math.max(open, close) + wickUp;
    const low = Math.min(open, close) - wickDown;
    const volume = Math.round(500 + rand() * 5000);

    candles.push({
      time,
      open: Number(open.toFixed(price < 10 ? 4 : 2)),
      high: Number(high.toFixed(price < 10 ? 4 : 2)),
      low: Number(low.toFixed(price < 10 ? 4 : 2)),
      close: Number(close.toFixed(price < 10 ? 4 : 2)),
      volume,
    });
    price = close;
  }

  return candles;
}
