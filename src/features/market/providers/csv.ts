import type { Candle } from '../../../types';

const csvCache = new Map<string, Candle[]>();

export function parseCsvCandles(text: string): Candle[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) {
    throw new Error('CSV must contain a header and at least one row');
  }

  const sep = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0]
    .split(sep)
    .map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));

  const timeIdx = headers.findIndex((h) => h === 'time' || h === 'date' || h === 'timestamp');
  const openIdx = headers.findIndex((h) => h === 'open' || h === 'o');
  const highIdx = headers.findIndex((h) => h === 'high' || h === 'h');
  const lowIdx = headers.findIndex((h) => h === 'low' || h === 'l');
  const closeIdx = headers.findIndex((h) => h === 'close' || h === 'c');
  const volIdx = headers.findIndex((h) => h === 'volume' || h === 'vol' || h === 'v');

  if (timeIdx < 0 || openIdx < 0 || highIdx < 0 || lowIdx < 0 || closeIdx < 0) {
    throw new Error('Missing required columns: time, open, high, low, close');
  }

  const candles: Candle[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    const rawTime = cols[timeIdx];
    let time = Number(rawTime);
    if (Number.isNaN(time)) {
      const parsedMs = Date.parse(rawTime);
      if (Number.isNaN(parsedMs)) continue;
      time = Math.floor(parsedMs / 1000);
    } else if (time > 1e12) {
      time = Math.floor(time / 1000);
    }
    const open = parseFloat(cols[openIdx]);
    const high = parseFloat(cols[highIdx]);
    const low = parseFloat(cols[lowIdx]);
    const close = parseFloat(cols[closeIdx]);
    const volume = volIdx >= 0 ? parseFloat(cols[volIdx]) || 0 : 0;
    if ([open, high, low, close].some((v) => Number.isNaN(v))) continue;
    candles.push({ time, open, high, low, close, volume });
  }

  candles.sort((a, b) => a.time - b.time);
  if (candles.length === 0) {
    throw new Error('No valid OHLC rows found in CSV');
  }
  return candles;
}

export function setCsvCandlesForSymbol(symbol: string, candles: Candle[]) {
  csvCache.set(symbol.toUpperCase(), candles);
}

export function getCsvCandlesForSymbol(symbol: string): Candle[] | null {
  return csvCache.get(symbol.toUpperCase()) ?? null;
}
