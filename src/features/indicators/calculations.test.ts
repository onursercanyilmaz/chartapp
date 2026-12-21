import { describe, expect, it } from 'vitest';
import type { Candle } from '../../types';
import {
  calculateBollingerBands,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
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
});
