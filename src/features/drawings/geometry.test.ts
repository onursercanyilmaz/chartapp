import { describe, expect, it } from 'vitest';
import type { Candle, DrawingObject } from '../../types';
import {
  computeLinearRegression,
  distToLine,
  distToRay,
  distToSegment,
  formatDuration,
  hexToRgba,
  hitTestDrawing,
  snapPriceToCandle,
} from './geometry';
import { DEFAULT_DRAWING_STYLE } from './toolMeta';

function makeDrawing(
  tool: DrawingObject['tool'],
  anchors: DrawingObject['anchors'] = [
    { time: 100, price: 2600 },
    { time: 200, price: 2650 },
  ]
): DrawingObject {
  return {
    id: 'drw_test',
    tool,
    anchors,
    style: { ...DEFAULT_DRAWING_STYLE },
    visible: true,
    locked: false,
    visibleTimeframes: ['all'],
    createdAt: 0,
    updatedAt: 0,
  };
}

describe('Drawing Geometry', () => {
  it('calculates distances accurately', () => {
    expect(distToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(3);
    expect(distToSegment({ x: 15, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5);
    expect(distToRay({ x: 15, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(3);
    expect(distToRay({ x: -5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5);
    expect(distToLine({ x: -50, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(4);
  });

  it('snaps prices correctly according to magnet mode', () => {
    const candle: Candle = {
      time: 100,
      open: 2610,
      high: 2650,
      low: 2590,
      close: 2625,
      volume: 500,
    };
    const priceToY = (p: number) => 3000 - p; // 1px per $1

    expect(snapPriceToCandle(2645, candle, 'off', priceToY)).toBe(2645);
    expect(snapPriceToCandle(2645, candle, 'weak', priceToY)).toBe(2650); // within 16px
    expect(snapPriceToCandle(2700, candle, 'weak', priceToY)).toBe(2700); // > 16px away
    expect(snapPriceToCandle(2700, candle, 'strong', priceToY)).toBe(2650); // always snaps
    expect(snapPriceToCandle(2645, null, 'strong', priceToY)).toBe(2645);
  });

  it('hit-tests handles, lines, horizontal/vertical/cross lines, rectangles, ellipses and fibs', () => {
    const trend = makeDrawing('trend_line');
    expect(hitTestDrawing(trend, { x: 10, y: 10 }, [{ x: 10, y: 10 }, { x: 110, y: 110 }], 800, 600)).toEqual({
      hit: true,
      handleIndex: 0,
    });
    expect(hitTestDrawing(trend, { x: 60, y: 62 }, [{ x: 10, y: 10 }, { x: 110, y: 110 }], 800, 600)).toEqual({
      hit: true,
      handleIndex: -1,
    });
    expect(hitTestDrawing(trend, { x: 200, y: 10 }, [{ x: 10, y: 10 }, { x: 110, y: 110 }], 800, 600).hit).toBe(false);

    const hLine = makeDrawing('horizontal_line', [{ time: 100, price: 2600 }]);
    expect(hitTestDrawing(hLine, { x: 500, y: 122 }, [{ x: 10, y: 120 }], 800, 600).hit).toBe(true);
    expect(hitTestDrawing(hLine, { x: 500, y: 180 }, [{ x: 10, y: 120 }], 800, 600).hit).toBe(false);

    const vLine = makeDrawing('vertical_line', [{ time: 100, price: 2600 }]);
    expect(hitTestDrawing(vLine, { x: 102, y: 400 }, [{ x: 100, y: 120 }], 800, 600).hit).toBe(true);

    const rect = makeDrawing('rectangle');
    expect(hitTestDrawing(rect, { x: 50, y: 50 }, [{ x: 20, y: 20 }, { x: 100, y: 100 }], 800, 600).hit).toBe(true);
    expect(hitTestDrawing(rect, { x: 200, y: 200 }, [{ x: 20, y: 20 }, { x: 100, y: 100 }], 800, 600).hit).toBe(false);

    const ellipse = makeDrawing('ellipse');
    expect(hitTestDrawing(ellipse, { x: 60, y: 60 }, [{ x: 20, y: 20 }, { x: 100, y: 100 }], 800, 600).hit).toBe(true);
    expect(hitTestDrawing(ellipse, { x: 20, y: 100 }, [{ x: 20, y: 20 }, { x: 100, y: 100 }], 800, 600).hit).toBe(false);

    const brush = makeDrawing('brush', [
      { time: 1, price: 1 },
      { time: 2, price: 2 },
    ]);
    expect(hitTestDrawing(brush, { x: 50, y: 51 }, [{ x: 10, y: 50 }, { x: 90, y: 50 }], 800, 600).hit).toBe(true);

    // 3-point Cup/Arc curve passing through p2 at (50, 120)
    const arc = makeDrawing('arc', [
      { time: 1, price: 100 },
      { time: 3, price: 100 },
      { time: 2, price: 80 },
    ]);
    expect(
      hitTestDrawing(arc, { x: 50, y: 120 }, [{ x: 10, y: 50 }, { x: 90, y: 50 }, { x: 50, y: 120 }], 800, 600).hit
    ).toBe(true);
    expect(
      hitTestDrawing(arc, { x: 50, y: 10 }, [{ x: 10, y: 50 }, { x: 90, y: 50 }, { x: 50, y: 120 }], 800, 600).hit
    ).toBe(false);
  });

  it('converts hex colors to rgba safely', () => {
    expect(hexToRgba('#2962ff', 0.5)).toBe('rgba(41, 98, 255, 0.5)');
    expect(hexToRgba('#fff', 0.2)).toBe('rgba(255, 255, 255, 0.2)');
    expect(hexToRgba('rgb(1,2,3)', 0.5)).toBe('rgb(1,2,3)');
  });

  it('formats durations cleanly across seconds, minutes, hours, and days', () => {
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(180)).toBe('3m');
    expect(formatDuration(7200)).toBe('2h');
    expect(formatDuration(172800)).toBe('2d');
    expect(formatDuration(-3600)).toBe('1h');
  });

  it('computes exact OLS linear regression slope, endpoints and stdDev', () => {
    // Perfect linear line y = 100 + 2*i -> slope=2, stdDev=0
    const candles: Candle[] = Array.from({ length: 10 }, (_, i) => ({
      time: 1000 + i * 60,
      open: 100 + 2 * i,
      high: 101 + 2 * i,
      low: 99 + 2 * i,
      close: 100 + 2 * i,
      volume: 100,
    }));
    const reg = computeLinearRegression(candles, 1000, 1000 + 9 * 60);
    expect(reg).not.toBeNull();
    expect(reg?.count).toBe(10);
    expect(reg?.slope).toBeCloseTo(2);
    expect(reg?.startValue).toBeCloseTo(100);
    expect(reg?.endValue).toBeCloseTo(118);
    expect(reg?.stdDev).toBeCloseTo(0);

    // Fewer than 2 candles returns null
    expect(computeLinearRegression(candles, 1000, 1000)).toBeNull();
  });

  it('expands hit tolerance for touchscreens (isTouch = true)', () => {
    const line = makeDrawing('trend_line');
    const pts = [{ x: 100, y: 100 }, { x: 200, y: 100 }];
    // 14px away misses with mouse (7px tol), hits with touch (18px tol)
    expect(hitTestDrawing(line, { x: 150, y: 114 }, pts, 800, 600, false).hit).toBe(false);
    expect(hitTestDrawing(line, { x: 150, y: 114 }, pts, 800, 600, true).hit).toBe(true);
    // 16px from handle misses with mouse (8px tol), hits handle with touch (22px tol)
    expect(hitTestDrawing(line, { x: 116, y: 100 }, pts, 800, 600, true).handleIndex).toBe(0);
  });
});
