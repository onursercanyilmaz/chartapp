import type { Candle, LiveQuote, Timeframe } from '../../../types';

const COINBASE_REST = 'https://api.exchange.coinbase.com';
const COINBASE_WS = 'wss://ws-feed.exchange.coinbase.com';

const GRANULARITY_MAP: Record<Timeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '30m': 900, // Coinbase doesn't have native 30m, we aggregate 15m
  '1h': 3600,
  '4h': 21600, // Aggregate 1h into 4h or use 6h
  '1D': 86400,
  '1W': 86400,
  '1M': 86400,
};

function aggregateCandles(candles: Candle[], bucketSeconds: number): Candle[] {
  const map = new Map<number, Candle>();
  for (const c of candles) {
    const bucket = Math.floor(c.time / bucketSeconds) * bucketSeconds;
    const existing = map.get(bucket);
    if (!existing) {
      map.set(bucket, { ...c, time: bucket });
    } else {
      existing.high = Math.max(existing.high, c.high);
      existing.low = Math.min(existing.low, c.low);
      existing.close = c.close;
      existing.volume += c.volume;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.time - b.time);
}

export async function fetchCoinbaseCandles(
  productId: string,
  timeframe: Timeframe,
  pages = 4
): Promise<Candle[]> {
  const gran =
    timeframe === '4h' ? 3600 : timeframe === '30m' ? 900 : GRANULARITY_MAP[timeframe];

  // Coinbase returns max 300 candles per request — paginate backwards via start/end
  const byTime = new Map<number, Candle>();
  let endMs = Date.now();
  const windowMs = gran * 300 * 1000;

  for (let p = 0; p < pages; p++) {
    const startMs = endMs - windowMs;
    const startIso = new Date(startMs).toISOString();
    const endIso = new Date(endMs).toISOString();
    const url = `${COINBASE_REST}/products/${encodeURIComponent(productId.toUpperCase())}/candles?granularity=${gran}&start=${encodeURIComponent(startIso)}&end=${encodeURIComponent(endIso)}`;
    const res = await fetch(url);
    if (!res.ok) {
      if (p === 0) throw new Error(`Coinbase HTTP ${res.status}`);
      break;
    }
    // Format: [time, low, high, open, close, volume] descending
    const rows: number[][] = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    for (const r of rows) {
      byTime.set(r[0], {
        time: r[0],
        low: r[1],
        high: r[2],
        open: r[3],
        close: r[4],
        volume: r[5],
      });
    }
    const oldestSec = Math.min(...rows.map((r) => r[0]));
    endMs = (oldestSec - gran) * 1000;
  }

  const parsed: Candle[] = Array.from(byTime.values()).sort((a, b) => a.time - b.time);

  if (timeframe === '30m') return aggregateCandles(parsed, 1800);
  if (timeframe === '4h') return aggregateCandles(parsed, 14400);
  if (timeframe === '1W') return aggregateCandles(parsed, 604800);
  if (timeframe === '1M') return aggregateCandles(parsed, 2592000);
  return parsed;
}

export async function fetchCoinbase24hQuote(productId: string): Promise<LiveQuote> {
  const url = `${COINBASE_REST}/products/${encodeURIComponent(productId.toUpperCase())}/stats`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Coinbase stats HTTP ${res.status}`);
  const data = (await res.json()) as {
    open: string;
    high: string;
    low: string;
    last: string;
    volume: string;
  };
  const open = parseFloat(data.open);
  const last = parseFloat(data.last);
  const changePercent24h = open > 0 ? ((last - open) / open) * 100 : 0;
  return {
    price: last,
    changePercent24h,
    high24h: parseFloat(data.high),
    low24h: parseFloat(data.low),
    volume24h: parseFloat(data.volume),
  };
}

export function subscribeCoinbaseTicker(
  productId: string,
  timeframe: Timeframe,
  lastCandle: Candle | null,
  onCandle: (candle: Candle) => void,
  onError?: () => void
): () => void {
  const ws = new WebSocket(COINBASE_WS);
  const bucketSeconds = getTimeframeSeconds(timeframe);
  let current: Candle | null = lastCandle ? { ...lastCandle } : null;

  ws.onopen = () => {
    ws.send(
      JSON.stringify({
        type: 'subscribe',
        product_ids: [productId.toUpperCase()],
        channels: ['ticker'],
      })
    );
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data) as {
        type?: string;
        price?: string;
        last_size?: string;
        time?: string;
      };
      if (msg.type !== 'ticker' || !msg.price) return;
      const price = parseFloat(msg.price);
      const size = msg.last_size ? parseFloat(msg.last_size) : 0;
      const ts = msg.time ? Math.floor(new Date(msg.time).getTime() / 1000) : Math.floor(Date.now() / 1000);
      const bucket = Math.floor(ts / bucketSeconds) * bucketSeconds;

      if (!current || bucket > current.time) {
        current = {
          time: bucket,
          open: price,
          high: price,
          low: price,
          close: price,
          volume: size,
        };
      } else {
        current = {
          ...current,
          high: Math.max(current.high, price),
          low: Math.min(current.low, price),
          close: price,
          volume: current.volume + size,
        };
      }
      onCandle(current);
    } catch {
      // ignore
    }
  };

  ws.onerror = () => onError?.();

  return () => {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close();
    }
  };
}

export function getTimeframeSeconds(timeframe: Timeframe): number {
  switch (timeframe) {
    case '1m':
      return 60;
    case '5m':
      return 300;
    case '15m':
      return 900;
    case '30m':
      return 1800;
    case '1h':
      return 3600;
    case '4h':
      return 14400;
    case '1D':
      return 86400;
    case '1W':
      return 604800;
    case '1M':
      return 2592000;
  }
}
