import type { Candle, LiveQuote, Timeframe } from '../../../types';

const BINANCE_REST = 'https://api.binance.com/api/v3';
const BINANCE_WS = 'wss://stream.binance.com:9443/ws';

const TIMEFRAME_MAP: Record<Timeframe, string> = {
  '1m': '1m',
  '5m': '5m',
  '15m': '15m',
  '30m': '30m',
  '1h': '1h',
  '4h': '4h',
  '1D': '1d',
  '1W': '1w',
  '1M': '1M',
};

export async function fetchBinanceCandles(
  symbol: string,
  timeframe: Timeframe,
  limit = 500
): Promise<Candle[]> {
  const interval = TIMEFRAME_MAP[timeframe];
  const url = `${BINANCE_REST}/klines?symbol=${encodeURIComponent(symbol.toUpperCase())}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Binance HTTP ${res.status}`);
  }
  const rows: unknown[] = await res.json();
  return rows.map((row) => {
    const r = row as [number, string, string, string, string, string];
    return {
      time: Math.floor(r[0] / 1000),
      open: parseFloat(r[1]),
      high: parseFloat(r[2]),
      low: parseFloat(r[3]),
      close: parseFloat(r[4]),
      volume: parseFloat(r[5]),
    };
  });
}

export async function fetchBinance24hQuote(symbol: string): Promise<LiveQuote> {
  const url = `${BINANCE_REST}/ticker/24hr?symbol=${encodeURIComponent(symbol.toUpperCase())}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Binance ticker HTTP ${res.status}`);
  const data = (await res.json()) as {
    lastPrice: string;
    priceChangePercent: string;
    highPrice: string;
    lowPrice: string;
    volume: string;
  };
  return {
    price: parseFloat(data.lastPrice),
    changePercent24h: parseFloat(data.priceChangePercent),
    high24h: parseFloat(data.highPrice),
    low24h: parseFloat(data.lowPrice),
    volume24h: parseFloat(data.volume),
  };
}

export function subscribeBinanceKline(
  symbol: string,
  timeframe: Timeframe,
  onCandle: (candle: Candle) => void,
  onError?: () => void
): () => void {
  const interval = TIMEFRAME_MAP[timeframe];
  const ws = new WebSocket(`${BINANCE_WS}/${symbol.toLowerCase()}@kline_${interval}`);

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data) as {
        k?: {
          t: number;
          o: string;
          h: string;
          l: string;
          c: string;
          v: string;
        };
      };
      if (!msg.k) return;
      onCandle({
        time: Math.floor(msg.k.t / 1000),
        open: parseFloat(msg.k.o),
        high: parseFloat(msg.k.h),
        low: parseFloat(msg.k.l),
        close: parseFloat(msg.k.c),
        volume: parseFloat(msg.k.v),
      });
    } catch {
      // ignore malformed packet
    }
  };

  ws.onerror = () => {
    onError?.();
  };

  return () => {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close();
    }
  };
}
