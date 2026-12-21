import { describe, expect, it } from 'vitest';
import { parseCsvCandles } from './providers/csv';
import { generateDemoCandles } from './providers/demo';
import { getTimeframeSeconds } from './providers/coinbase';
import { formatPrice, transformToHeikinAshi } from './marketService';

describe('Market Utilities & Providers', () => {
  it('parses valid comma-separated CSV candles with unix timestamps', () => {
    const csv = `time,open,high,low,close,volume
1700003600,2610,2625,2605,2620,150
1700000000,2600,2615,2595,2610,120`;
    const candles = parseCsvCandles(csv);
    expect(candles).toHaveLength(2);
    // Should be sorted ascending by time
    expect(candles[0].time).toBe(1700000000);
    expect(candles[1].close).toBe(2620);
  });

  it('parses semicolon CSV with ISO date strings and millisecond timestamps', () => {
    const csv = `date;o;h;l;c;v
2025-01-02T00:00:00Z;100;110;95;105;50
2025-01-01T00:00:00Z;90;102;88;100;40`;
    const candles = parseCsvCandles(csv);
    expect(candles).toHaveLength(2);
    expect(candles[0].open).toBe(90);

    const msCsv = `timestamp,open,high,low,close\n1700000000000,10,12,9,11`;
    const msCandles = parseCsvCandles(msCsv);
    expect(msCandles[0].time).toBe(1700000000);
  });

  it('throws on missing columns or empty CSV', () => {
    expect(() => parseCsvCandles('onlyheader')).toThrow();
    expect(() => parseCsvCandles('foo,bar\n1,2')).toThrow(/Missing required columns/);
  });

  it('generates deterministic realistic demo candles', () => {
    const a = generateDemoCandles('XAUUSD', '1h', 50);
    const b = generateDemoCandles('XAUUSD', '1h', 50);
    expect(a).toHaveLength(50);
    expect(a[0].open).toBe(b[0].open);
    for (const c of a) {
      expect(c.high).toBeGreaterThanOrEqual(Math.max(c.open, c.close));
      expect(c.low).toBeLessThanOrEqual(Math.min(c.open, c.close));
    }
  });

  it('transforms candles to Heikin Ashi accurately', () => {
    const ha = transformToHeikinAshi([
      { time: 1, open: 100, high: 110, low: 90, close: 104, volume: 10 },
      { time: 2, open: 104, high: 120, low: 100, close: 116, volume: 20 },
    ]);
    expect(ha).toHaveLength(2);
    expect(ha[0].close).toBeCloseTo((100 + 110 + 90 + 104) / 4);
    expect(ha[0].open).toBeCloseTo((100 + 104) / 2);
    expect(ha[1].open).toBeCloseTo((ha[0].open + ha[0].close) / 2);
  });

  it('formats prices according to magnitude and maps timeframe seconds', () => {
    expect(formatPrice(undefined)).toBe('—');
    expect(formatPrice(2650.5)).toBe('2,650.50');
    expect(formatPrice(-9.34)).toBe('-9.34');
    expect(formatPrice(2.12345)).toBe('2.12');
    expect(formatPrice(0.0123456)).toBe('0.0123');
    expect(getTimeframeSeconds('1m')).toBe(60);
    expect(getTimeframeSeconds('1h')).toBe(3600);
    expect(getTimeframeSeconds('4h')).toBe(14400);
    expect(getTimeframeSeconds('1D')).toBe(86400);
  });
});
