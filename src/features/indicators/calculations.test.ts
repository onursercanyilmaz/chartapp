import { describe, expect, it } from 'vitest';
import type { Candle } from '../../types';
import {
  calculateATR,
  calculateBollingerBands,
  calculateEMA,
  calculateIchimoku,
  calculateMACD,
  calculateRSI,
  calculateSMA,
  calculateStochRSI,
  calculateVWAP,
} from './calculations';

function makeCandles(closes: number[]): Candle[] {
  return closes.map((close, idx) => ({
    time: 1700000000 + idx * 3600,
    open: close - 0.5,
    high: close + 1,
    low: close - 1,
    close,
    volume: 1000 + idx * 10,
  }));
}

describe('Technical Indicators', () => {
  describe('calculateSMA', () => {
    it('computes exact simple moving average values', () => {
      const candles = makeCandles([10, 20, 30, 40, 50]);
      const sma = calculateSMA(candles, 3);
      expect(sma).toHaveLength(3);
      expect(sma[0].value).toBeCloseTo(20);
      expect(sma[1].value).toBeCloseTo(30);
      expect(sma[2].value).toBeCloseTo(40);
    });

    it('returns empty array when candles are fewer than period or period <= 0', () => {
      const candles = makeCandles([10, 20]);
      expect(calculateSMA(candles, 5)).toEqual([]);
      expect(calculateSMA(candles, 0)).toEqual([]);
      expect(calculateSMA(candles, -3)).toEqual([]);
    });
  });

  describe('calculateEMA', () => {
    it('computes exact exponential moving average values', () => {
      const candles = makeCandles([10, 20, 30, 40, 50]);
      const ema = calculateEMA(candles, 3);
      expect(ema).toHaveLength(3);
      // First value is SMA(3) = 20
      expect(ema[0].value).toBeCloseTo(20);
      // k = 2/(3+1) = 0.5 -> next = 40*0.5 + 20*0.5 = 30
      expect(ema[1].value).toBeCloseTo(30);
      // next = 50*0.5 + 30*0.5 = 40
      expect(ema[2].value).toBeCloseTo(40);
    });

    it('returns empty array when insufficient data', () => {
      expect(calculateEMA(makeCandles([1, 2]), 5)).toEqual([]);
    });
  });

  describe('calculateBollingerBands', () => {
    it('returns upper >= middle >= lower with zero deviation on flat prices', () => {
      const candles = makeCandles([100, 100, 100, 100, 100]);
      const bb = calculateBollingerBands(candles, 3, 2);
      expect(bb.middle).toHaveLength(3);
      expect(bb.upper[0].value).toBeCloseTo(100);
      expect(bb.middle[0].value).toBeCloseTo(100);
      expect(bb.lower[0].value).toBeCloseTo(100);
    });

    it('spreads bands symmetrically around mean for volatile series', () => {
      const candles = makeCandles([10, 20, 30, 40, 50]);
      const bb = calculateBollingerBands(candles, 3, 2);
      const mid = bb.middle[0].value;
      expect(bb.upper[0].value - mid).toBeCloseTo(mid - bb.lower[0].value);
      expect(bb.upper[0].value).toBeGreaterThan(mid);
    });
  });

  describe('calculateRSI', () => {
    it('returns 100 when there are only gains (zero average loss)', () => {
      const candles = makeCandles([10, 11, 12, 13, 14, 15, 16, 17]);
      const rsi = calculateRSI(candles, 5);
      expect(rsi.length).toBeGreaterThan(0);
      expect(rsi[0].value).toBe(100);
    });

    it('returns 0 when there are only losses (zero average gain)', () => {
      const candles = makeCandles([20, 19, 18, 17, 16, 15, 14, 13]);
      const rsi = calculateRSI(candles, 5);
      expect(rsi.length).toBeGreaterThan(0);
      expect(rsi[0].value).toBeCloseTo(0);
    });

    it('returns 50 when prices are completely flat', () => {
      const candles = makeCandles([100, 100, 100, 100, 100, 100, 100]);
      const rsi = calculateRSI(candles, 5);
      expect(rsi[0].value).toBe(50);
    });

    it('returns values strictly between 0 and 100 on oscillating prices', () => {
      const closes = Array.from({ length: 30 }, (_, i) => 100 + Math.sin(i) * 5);
      const rsi = calculateRSI(makeCandles(closes), 14);
      expect(rsi.length).toBeGreaterThan(10);
      for (const p of rsi) {
        expect(p.value).toBeGreaterThanOrEqual(0);
        expect(p.value).toBeLessThanOrEqual(100);
      }
    });

    it('returns empty array when candles <= period', () => {
      expect(calculateRSI(makeCandles([1, 2, 3]), 14)).toEqual([]);
    });
  });

  describe('calculateMACD', () => {
    it('computes macd, signal, and histogram for sufficient series', () => {
      const closes = Array.from({ length: 60 }, (_, i) => 100 + i * 0.8 + Math.sin(i / 2) * 3);
      const res = calculateMACD(makeCandles(closes), 12, 26, 9);
      expect(res.macd.length).toBeGreaterThan(20);
      expect(res.signal.length).toBeGreaterThan(10);
      expect(res.histogram.length).toBe(res.signal.length);
      for (const h of res.histogram) {
        expect(['rgba(38, 166, 154, 0.7)', 'rgba(239, 83, 80, 0.7)']).toContain(h.color);
      }
    });

    it('returns empty signal/histogram when series is too short', () => {
      const res = calculateMACD(makeCandles([1, 2, 3, 4, 5]), 12, 26, 9);
      expect(res.macd).toEqual([]);
      expect(res.signal).toEqual([]);
      expect(res.histogram).toEqual([]);
    });
  });

  describe('calculateVWAP', () => {
    it('computes exact cumulative VWAP and resets at UTC midnight', () => {
      const day1 = 1700006400; // exact UTC midnight
      const candles: Candle[] = [
        { time: day1, open: 100, high: 110, low: 90, close: 100, volume: 10 }, // tp=100, pv=1000
        { time: day1 + 3600, open: 100, high: 120, low: 100, close: 110, volume: 30 }, // tp=110, pv=3300 -> vwap=4300/40=107.5
        { time: day1 + 86400, open: 200, high: 210, low: 190, close: 200, volume: 5 }, // resets -> tp=200
      ];
      const vwap = calculateVWAP(candles);
      expect(vwap).toHaveLength(3);
      expect(vwap[0].value).toBeCloseTo(100);
      expect(vwap[1].value).toBeCloseTo(107.5);
      expect(vwap[2].value).toBeCloseTo(200);
    });

    it('returns empty array for empty candles', () => {
      expect(calculateVWAP([])).toEqual([]);
    });
  });

  describe('calculateATR', () => {
    it('computes exact Wilder ATR for uniform candles', () => {
      const candles: Candle[] = Array.from({ length: 20 }, (_, i) => ({
        time: 1700000000 + i * 3600,
        open: 100,
        high: 105,
        low: 95,
        close: 100,
        volume: 1000,
      }));
      const atr = calculateATR(candles, 14);
      expect(atr.length).toBe(6);
      expect(atr[0].value).toBeCloseTo(10);
      expect(atr[5].value).toBeCloseTo(10);
    });

    it('returns empty array when candles <= period', () => {
      expect(calculateATR(makeCandles([10, 12, 11]), 14)).toEqual([]);
    });
  });

  describe('calculateStochRSI', () => {
    it('returns %K and %D bounded in [0, 100] for oscillating prices', () => {
      const closes = Array.from({ length: 80 }, (_, i) => 100 + Math.sin(i / 2) * 8 + i * 0.05);
      const { k, d } = calculateStochRSI(makeCandles(closes), 14, 14, 3, 3);
      expect(k.length).toBeGreaterThan(20);
      expect(d.length).toBe(k.length - 2);
      for (const p of k) {
        expect(p.value).toBeGreaterThanOrEqual(0);
        expect(p.value).toBeLessThanOrEqual(100);
      }
      for (const p of d) {
        expect(p.value).toBeGreaterThanOrEqual(0);
        expect(p.value).toBeLessThanOrEqual(100);
      }
    });

    it('returns empty arrays when insufficient data', () => {
      const res = calculateStochRSI(makeCandles([1, 2, 3, 4, 5]), 14, 14, 3, 3);
      expect(res.k).toEqual([]);
      expect(res.d).toEqual([]);
    });
  });

  describe('calculateIchimoku', () => {
    it('computes exact Tenkan, Kijun, Span A, Span B and Chikou with proper displacements', () => {
      const step = 3600;
      const start = 1700000000;
      const candles: Candle[] = Array.from({ length: 80 }, (_, i) => ({
        time: start + i * step,
        open: 100 + i,
        high: 105 + i,
        low: 95 + i,
        close: 102 + i,
        volume: 500,
      }));
      const ich = calculateIchimoku(candles, 9, 26, 52, 26);

      // Tenkan(9) at index 8 (candles 0..8): HH = 105+8 = 113, LL = 95 -> mid = 104
      expect(ich.tenkan[0].value).toBeCloseTo(104);
      expect(ich.tenkan[0].time).toBe(start + 8 * step);

      // Kijun(26) at index 25 (candles 0..25): HH = 105+25 = 130, LL = 95 -> mid = 112.5
      expect(ich.kijun[0].value).toBeCloseTo(112.5);
      expect(ich.kijun[0].time).toBe(start + 25 * step);

      // Span A displaced forward by 25 bars (displacement - 1)
      expect(ich.spanA[0].time).toBe(start + (25 + 25) * step);
      const tenkanAt25 = (105 + 25 + (95 + 17)) / 2; // 121
      expect(ich.spanA[0].value).toBeCloseTo((tenkanAt25 + 112.5) / 2);

      // Span B(52) at index 51 (candles 0..51): HH = 105+51 = 156, LL = 95 -> mid = 125.5
      expect(ich.spanB[0].value).toBeCloseTo(125.5);
      expect(ich.spanB[0].time).toBe(start + (51 + 25) * step);

      // Chikou shifted backward by 25 bars
      expect(ich.chikou[0].time).toBe(start);
      expect(ich.chikou[0].value).toBe(candles[25].close);
    });

    it('returns empty arrays for empty candles', () => {
      const res = calculateIchimoku([]);
      expect(res.tenkan).toEqual([]);
      expect(res.kijun).toEqual([]);
      expect(res.spanA).toEqual([]);
      expect(res.spanB).toEqual([]);
      expect(res.chikou).toEqual([]);
    });
  });
});
