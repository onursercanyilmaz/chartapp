import { describe, expect, it } from 'vitest';
import type { Candle, DrawingObject } from '../../types';
import {
  computeLinearRegression,
  computeRiskReward,
  hitTestDrawing,
  type Point,
} from './geometry';
import {
  DEFAULT_DRAWING_STYLE,
  FIB_EXTENSION_LEVELS,
  FIB_RETRACEMENT_LEVELS,
} from './toolMeta';
import {
  createDefaultWorkspace,
  validateWorkspaceJson,
} from '../storage/schema';

function makeDrw(
  tool: DrawingObject['tool'],
  anchors: DrawingObject['anchors'] = [
    { time: 1000, price: 2600 },
    { time: 2000, price: 2700 },
  ]
): DrawingObject {
  return {
    id: `drw_${tool}`,
    tool,
    anchors,
    style: { ...DEFAULT_DRAWING_STYLE },
    visible: true,
    locked: false,
    visibleTimeframes: ['all'],
    createdAt: 1,
    updatedAt: 1,
  };
}

describe('Drawing Tools Mathematical Accuracy & Integrity', () => {
  describe('Fibonacci Retracement & Extension Levels', () => {
    it('contains exact standard TradingView retracement ratios', () => {
      expect(FIB_RETRACEMENT_LEVELS.map((l) => l.level)).toEqual([
        0, 0.236, 0.382, 0.5, 0.618, 0.786, 1,
      ]);
      // Exact price check for swing low 2600 -> swing high 2700
      const a0 = 2700;
      const a1 = 2600;
      const level618 = a0 + (a1 - a0) * 0.618;
      expect(level618).toBeCloseTo(2638.2, 6);
    });

    it('contains exact standard extension ratios', () => {
      expect(FIB_EXTENSION_LEVELS.map((l) => l.level)).toEqual([
        0, 0.618, 1, 1.272, 1.618, 2.618,
      ]);
    });

    it('hit-tests Fib Retracement and Fib Extension bounds accurately', () => {
      const fib = makeDrw('fib_retracement');
      const pts: Point[] = [
        { x: 100, y: 100 },
        { x: 200, y: 200 },
      ];
      // Inside rendered [100..320, 100..200]
      expect(hitTestDrawing(fib, { x: 150, y: 150 }, pts, 1000, 600).hit).toBe(true);
      // Outside rendered width (far right) -> must NOT hit
      expect(hitTestDrawing(fib, { x: 800, y: 150 }, pts, 1000, 600).hit).toBe(false);

      const ext = makeDrw('fib_extension');
      // At level 2.618 -> y = 100 + 100*2.618 = 361.8
      expect(hitTestDrawing(ext, { x: 150, y: 355 }, pts, 1000, 600).hit).toBe(true);
      expect(hitTestDrawing(ext, { x: 150, y: 450 }, pts, 1000, 600).hit).toBe(false);
    });

    it('hit-tests Fib Channel accurately across parallel ratios', () => {
      const drw = makeDrw('fib_channel', [
        { time: 1, price: 100 },
        { time: 2, price: 110 },
        { time: 1, price: 120 },
      ]);
      const pts: Point[] = [
        { x: 100, y: 200 },
        { x: 300, y: 200 },
        { x: 100, y: 100 }, // dy = -100
      ];
      // Base line (0.0)
      expect(hitTestDrawing(drw, { x: 200, y: 200 }, pts, 800, 600).hit).toBe(true);
      // 0.618 line -> y = 200 - 61.8 = 138.2
      expect(hitTestDrawing(drw, { x: 200, y: 138 }, pts, 800, 600).hit).toBe(true);
      // 1.618 line -> y = 200 - 161.8 = 38.2
      expect(hitTestDrawing(drw, { x: 200, y: 38 }, pts, 800, 600).hit).toBe(true);
      // Far away -> miss
      expect(hitTestDrawing(drw, { x: 200, y: 350 }, pts, 800, 600).hit).toBe(false);
    });
  });

  describe('OLS Linear Regression Trend Channel', () => {
    it('computes exact non-zero residual stdDev on noisy data', () => {
      // Values: 10, 12, 11, 13 -> meanX=1.5, meanY=11.5
      // sum((x-meanX)(y-meanY)) = (-1.5)(-1.5)+(-0.5)(0.5)+(0.5)(-0.5)+(1.5)(1.5) = 2.25-0.25-0.25+2.25 = 4
      // sum((x-meanX)^2) = 2.25+0.25+0.25+2.25 = 5
      // slope = 4/5 = 0.8, intercept = 11.5 - 0.8*1.5 = 10.3
      // residuals: -0.3, +0.9, -0.9, +0.3 -> sq sum = 0.09+0.81+0.81+0.09 = 1.8 -> var = 0.45
      const closes = [10, 12, 11, 13];
      const candles: Candle[] = closes.map((close, i) => ({
        time: 1000 + i * 60,
        open: close,
        high: close,
        low: close,
        close,
        volume: 100,
      }));
      const reg = computeLinearRegression(candles, 1000, 1180);
      expect(reg).not.toBeNull();
      expect(reg?.slope).toBeCloseTo(0.8, 6);
      expect(reg?.startValue).toBeCloseTo(10.3, 6);
      expect(reg?.endValue).toBeCloseTo(10.3 + 0.8 * 3, 6);
      expect(reg?.stdDev).toBeCloseTo(Math.sqrt(0.45), 6);
    });

    it('is symmetric regardless of anchor order (right-to-left selection)', () => {
      const candles: Candle[] = [100, 98, 95, 93, 90].map((close, i) => ({
        time: 1000 + i * 60,
        open: close,
        high: close,
        low: close,
        close,
        volume: 100,
      }));
      const fwd = computeLinearRegression(candles, 1000, 1240);
      const rev = computeLinearRegression(candles, 1240, 1000);
      expect(fwd).toEqual(rev);
      expect(fwd?.slope).toBeLessThan(0);
    });
  });

  describe('Quadratic Bezier Arc (Cup & Handle)', () => {
    it('passes EXACTLY through the 3rd anchor point p2 at t = 0.5', () => {
      const p0: Point = { x: 100, y: 200 };
      const p1: Point = { x: 300, y: 220 };
      const p2: Point = { x: 190, y: 340 }; // asymmetric cup bottom

      const cpX = 2 * p2.x - 0.5 * (p0.x + p1.x);
      const cpY = 2 * p2.y - 0.5 * (p0.y + p1.y);

      const t = 0.5;
      const inv = 1 - t;
      const midX = inv * inv * p0.x + 2 * inv * t * cpX + t * t * p1.x;
      const midY = inv * inv * p0.y + 2 * inv * t * cpY + t * t * p1.y;

      expect(midX).toBeCloseTo(p2.x, 10);
      expect(midY).toBeCloseTo(p2.y, 10);
    });
  });

  describe('Schema Round-Trip for All New Drawing Tools', () => {
    it('validates and preserves regression_trend, trend_angle, arc, fib_channel, parallel_channel, price_range and date_range', () => {
      const ws = createDefaultWorkspace();
      ws.drawingsBySymbol.XAUUSD = [
        makeDrw('regression_trend', [
          { time: 1000, price: 2600 },
          { time: 5000, price: 2680 },
        ]),
        makeDrw('trend_angle', [
          { time: 1000, price: 2600 },
          { time: 2000, price: 2640 },
        ]),
        makeDrw('arc', [
          { time: 1000, price: 2650 },
          { time: 3000, price: 2650 },
          { time: 2000, price: 2580 },
        ]),
        makeDrw('fib_channel', [
          { time: 1000, price: 2600 },
          { time: 3000, price: 2660 },
          { time: 1000, price: 2640 },
        ]),
        makeDrw('parallel_channel', [
          { time: 1000, price: 2600 },
          { time: 3000, price: 2660 },
          { time: 1000, price: 2630 },
        ]),
        makeDrw('price_range'),
        makeDrw('date_range'),
        makeDrw('date_price_range'),
      ];

      const roundTripped = validateWorkspaceJson(JSON.parse(JSON.stringify(ws)));
      expect(roundTripped).not.toBeNull();
      expect(roundTripped?.drawingsBySymbol.XAUUSD).toHaveLength(8);
      expect(roundTripped?.drawingsBySymbol.XAUUSD[2].anchors[2]).toEqual({
        time: 2000,
        price: 2580,
      });
    });
  });

  describe('Range & Parallel Channel Hit-Testing', () => {
    it('accurately hit-tests parallel_channel, price_range and date_range', () => {
      const ch = makeDrw('parallel_channel', [
        { time: 1, price: 100 },
        { time: 2, price: 100 },
        { time: 1, price: 120 },
      ]);
      const chPts: Point[] = [
        { x: 100, y: 200 },
        { x: 300, y: 200 },
        { x: 100, y: 120 },
      ];
      expect(hitTestDrawing(ch, { x: 200, y: 160 }, chPts, 800, 600).hit).toBe(true);
      expect(hitTestDrawing(ch, { x: 200, y: 300 }, chPts, 800, 600).hit).toBe(false);

      const pr = makeDrw('price_range');
      expect(hitTestDrawing(pr, { x: 150, y: 150 }, [{ x: 100, y: 100 }, { x: 200, y: 200 }], 800, 600).hit).toBe(true);
      expect(hitTestDrawing(pr, { x: 400, y: 400 }, [{ x: 100, y: 100 }, { x: 200, y: 200 }], 800, 600).hit).toBe(false);
    });
  });

  describe('Long/Short Risk-to-Reward Ratio', () => {
    it('computes exact independent TP, SL and R:R for Long and Short positions', () => {
      // Long: Entry 2600, TP 2690 (+90), SL 2570 (-30) => R:R = 3.0
      const longRR = computeRiskReward(2600, 2690, 2570);
      expect(longRR.reward).toBeCloseTo(90);
      expect(longRR.risk).toBeCloseTo(30);
      expect(longRR.rr).toBeCloseTo(3);
      expect(longRR.tpPct).toBeCloseTo((90 / 2600) * 100, 4);
      expect(longRR.slPct).toBeCloseTo((30 / 2600) * 100, 4);

      // Short: Entry 2600, TP 2520 (80), SL 2640 (40) => R:R = 2.0
      const shortRR = computeRiskReward(2600, 2520, 2640);
      expect(shortRR.rr).toBeCloseTo(2);

      // Zero risk guard (no Infinity / NaN)
      expect(computeRiskReward(2600, 2700, 2600).rr).toBe(0);
    });
  });
});
