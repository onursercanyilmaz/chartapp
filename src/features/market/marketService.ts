import type { Candle, LiveQuote, MarketProviderId, Timeframe, WatchlistItem } from '../../types';
import {
  fetchBinance24hQuote,
  fetchBinanceCandles,
  subscribeBinanceKline,
} from './providers/binance';
import {
  fetchCoinbase24hQuote,
  fetchCoinbaseCandles,
  getTimeframeSeconds,
  subscribeCoinbaseTicker,
} from './providers/coinbase';
import { generateDemoCandles } from './providers/demo';
import { getCsvCandlesForSymbol } from './providers/csv';

export interface LoadCandlesResult {
  candles: Candle[];
  usedProvider: MarketProviderId;
  isLive: boolean;
}

const BINANCE_TO_COINBASE: Record<string, string> = {
  BTCUSDT: 'BTC-USD',
  ETHUSDT: 'ETH-USD',
  SOLUSDT: 'SOL-USD',
  ADAUSDT: 'ADA-USD',
  AVAXUSDT: 'AVAX-USD',
  LINKUSDT: 'LINK-USD',
};

const COINBASE_TO_BINANCE: Record<string, string> = {
  'BTC-USD': 'BTCUSDT',
  'ETH-USD': 'ETHUSDT',
  'SOL-USD': 'SOLUSDT',
  'AVAX-USD': 'AVAXUSDT',
  'LINK-USD': 'LINKUSDT',
};

export const TROY_OUNCE_TO_GRAMS = 31.1034768;

export function getSymbolPriceDivisor(symbol: string): number {
  const s = symbol.toUpperCase();
  if (s === 'XAUTRYG' || s === 'GRAMALTIN') return TROY_OUNCE_TO_GRAMS;
  return 1;
}

export function scaleCandle(candle: Candle, divisor: number): Candle {
  if (divisor === 1) return candle;
  return {
    time: candle.time,
    open: candle.open / divisor,
    high: candle.high / divisor,
    low: candle.low / divisor,
    close: candle.close / divisor,
    volume: candle.volume * divisor,
  };
}

export async function loadCandlesForItem(
  item: WatchlistItem,
  timeframe: Timeframe
): Promise<LoadCandlesResult> {
  const divisor = getSymbolPriceDivisor(item.symbol);
  if (item.provider === 'csv') {
    const csv = getCsvCandlesForSymbol(item.symbol);
    if (csv && csv.length > 0) {
      return { candles: csv.map((c) => scaleCandle(c, divisor)), usedProvider: 'csv', isLive: false };
    }
  }

  if (item.provider === 'binance') {
    try {
      const candles = await fetchBinanceCandles(item.providerSymbol, timeframe, 1000, 2);
      if (candles.length > 0) {
        return {
          candles: candles.map((c) => scaleCandle(c, divisor)),
          usedProvider: 'binance',
          isLive: true,
        };
      }
    } catch {
      const alt = BINANCE_TO_COINBASE[item.providerSymbol.toUpperCase()];
      if (alt) {
        try {
          const candles = await fetchCoinbaseCandles(alt, timeframe);
          if (candles.length > 0) {
            return { candles, usedProvider: 'coinbase', isLive: true };
          }
        } catch {
          // fall through to demo
        }
      }
    }
  }

  if (item.provider === 'coinbase') {
    try {
      const candles = await fetchCoinbaseCandles(item.providerSymbol, timeframe);
      if (candles.length > 0) {
        return { candles, usedProvider: 'coinbase', isLive: true };
      }
    } catch {
      const alt = COINBASE_TO_BINANCE[item.providerSymbol.toUpperCase()];
      if (alt) {
        try {
          const candles = await fetchBinanceCandles(alt, timeframe, 1000, 2);
          if (candles.length > 0) {
            return { candles, usedProvider: 'binance', isLive: true };
          }
        } catch {
          // fall through to demo
        }
      }
    }
  }

  // Fallback to deterministic demo candles so app always renders beautifully
  return {
    candles: generateDemoCandles(item.symbol, timeframe, 320),
    usedProvider: 'demo',
    isLive: false,
  };
}

export function subscribeLiveCandles(
  item: WatchlistItem,
  usedProvider: MarketProviderId,
  timeframe: Timeframe,
  lastCandle: Candle | null,
  onCandle: (candle: Candle) => void,
  onError?: () => void
): () => void {
  const divisor = getSymbolPriceDivisor(item.symbol);
  const wrapped = (c: Candle) => onCandle(scaleCandle(c, divisor));
  if (usedProvider === 'binance') {
    return subscribeBinanceKline(item.providerSymbol, timeframe, wrapped, onError);
  }
  if (usedProvider === 'coinbase') {
    return subscribeCoinbaseTicker(item.providerSymbol, timeframe, lastCandle, wrapped, onError);
  }
  return () => {};
}

export async function fetchQuoteForItem(item: WatchlistItem): Promise<LiveQuote | null> {
  const divisor = getSymbolPriceDivisor(item.symbol);
  try {
    const q =
      item.provider === 'binance'
        ? await fetchBinance24hQuote(item.providerSymbol)
        : item.provider === 'coinbase'
          ? await fetchCoinbase24hQuote(item.providerSymbol)
          : null;
    if (!q || divisor === 1) return q;
    return {
      ...q,
      price: q.price / divisor,
      high24h: q.high24h !== undefined ? q.high24h / divisor : undefined,
      low24h: q.low24h !== undefined ? q.low24h / divisor : undefined,
    };
  } catch {
    return null;
  }
}

export function getPricePrecision(price: number | undefined | null): {
  precision: number;
  minMove: number;
} {
  if (price === undefined || price === null || Number.isNaN(price) || price === 0) {
    return { precision: 2, minMove: 0.01 };
  }
  const abs = Math.abs(price);
  if (abs >= 10) return { precision: 2, minMove: 0.01 };
  if (abs >= 1) return { precision: 3, minMove: 0.001 };
  if (abs >= 0.1) return { precision: 4, minMove: 0.0001 };
  if (abs >= 0.001) return { precision: 6, minMove: 0.000001 };
  return { precision: 8, minMove: 0.00000001 };
}

export function formatPrice(price: number | undefined | null): string {
  if (price === undefined || price === null || Number.isNaN(price)) return '—';
  const abs = Math.abs(price);
  if (abs >= 1000) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (abs >= 10) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (abs >= 1) return price.toFixed(2);
  if (abs >= 0.01) return price.toFixed(4);
  if (abs >= 0.0001) return price.toFixed(6);
  return price.toFixed(8);
}

export function transformToHeikinAshi(candles: Candle[]): Candle[] {
  if (candles.length === 0) return [];
  const result: Candle[] = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const close = (c.open + c.high + c.low + c.close) / 4;
    const prev = result[i - 1];
    const open = prev ? (prev.open + prev.close) / 2 : (c.open + c.close) / 2;
    const high = Math.max(c.high, open, close);
    const low = Math.min(c.low, open, close);
    result.push({ time: c.time, open, high, low, close, volume: c.volume });
  }
  return result;
}

/**
 * Formats remaining time until the current candle closes (e.g. "14:23" or "01:12:05").
 */
export function formatCandleCountdown(timeframe: Timeframe, nowSeconds = Math.floor(Date.now() / 1000)): string {
  const step = getTimeframeSeconds(timeframe);
  const remaining = step - (nowSeconds % step);
  const total = remaining === step ? 0 : remaining;
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}
