import type { Candle, LiveQuote, MarketProviderId, Timeframe, WatchlistItem } from '../../types';
import {
  fetchBinance24hQuote,
  fetchBinanceCandles,
  subscribeBinanceKline,
} from './providers/binance';
import {
  fetchCoinbase24hQuote,
  fetchCoinbaseCandles,
  subscribeCoinbaseTicker,
} from './providers/coinbase';
import { generateDemoCandles } from './providers/demo';
import { getCsvCandlesForSymbol } from './providers/csv';

export interface LoadCandlesResult {
  candles: Candle[];
  usedProvider: MarketProviderId;
  isLive: boolean;
}

export async function loadCandlesForItem(
  item: WatchlistItem,
  timeframe: Timeframe
): Promise<LoadCandlesResult> {
  if (item.provider === 'csv') {
    const csv = getCsvCandlesForSymbol(item.symbol);
    if (csv && csv.length > 0) {
      return { candles: csv, usedProvider: 'csv', isLive: false };
    }
  }

  if (item.provider === 'binance') {
    try {
      const candles = await fetchBinanceCandles(item.providerSymbol, timeframe, 500);
      if (candles.length > 0) {
        return { candles, usedProvider: 'binance', isLive: true };
      }
    } catch {
      // Fallback to Coinbase for BTC/ETH/SOL or Demo
    }
  }

  if (item.provider === 'coinbase') {
    try {
      const candles = await fetchCoinbaseCandles(item.providerSymbol, timeframe);
      if (candles.length > 0) {
        return { candles, usedProvider: 'coinbase', isLive: true };
      }
    } catch {
      // Fallback to Binance or Demo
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
  if (usedProvider === 'binance') {
    return subscribeBinanceKline(item.providerSymbol, timeframe, onCandle, onError);
  }
  if (usedProvider === 'coinbase') {
    return subscribeCoinbaseTicker(item.providerSymbol, timeframe, lastCandle, onCandle, onError);
  }
  return () => {};
}

export async function fetchQuoteForItem(item: WatchlistItem): Promise<LiveQuote | null> {
  try {
    if (item.provider === 'binance') {
      return await fetchBinance24hQuote(item.providerSymbol);
    }
    if (item.provider === 'coinbase') {
      return await fetchCoinbase24hQuote(item.providerSymbol);
    }
  } catch {
    return null;
  }
  return null;
}

export function formatPrice(price: number | undefined | null): string {
  if (price === undefined || price === null || Number.isNaN(price)) return '—';
  const abs = Math.abs(price);
  if (abs >= 1000) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (abs >= 10) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (abs >= 1) return price.toFixed(2);
  if (abs >= 0.01) return price.toFixed(4);
  return price.toFixed(5);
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
