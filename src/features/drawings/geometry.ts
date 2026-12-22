import type { Candle, DrawingObject, MagnetMode } from '../../types';

export interface Point {
  x: number;
  y: number;
}

export function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function distToLine(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / len;
}

export function distToRay(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function snapPriceToCandle(
  rawPrice: number,
  candle: Candle | null,
  magnetMode: MagnetMode,
  priceToY: (p: number) => number | null
): number {
  if (!candle || magnetMode === 'off') return rawPrice;
  const candidates = [candle.open, candle.high, candle.low, candle.close];
  const rawY = priceToY(rawPrice);
  if (rawY === null) return rawPrice;

  let bestPrice = rawPrice;
  let bestDist = Infinity;
  for (const c of candidates) {
    const cy = priceToY(c);
    if (cy === null) continue;
    const d = Math.abs(cy - rawY);
    if (d < bestDist) {
      bestDist = d;
      bestPrice = c;
    }
  }

  if (magnetMode === 'strong' || bestDist <= 16) {
    return bestPrice;
  }
  return rawPrice;
}

export function hitTestDrawing(
  drawing: DrawingObject,
  mouse: Point,
  points: Point[],
  width: number,
  height: number,
  isTouch = false
): { hit: boolean; handleIndex: number } {
  const HANDLE_RADIUS = isTouch ? 22 : 8;
  const LINE_TOL = isTouch ? 18 : 7;

  // Check anchor handles first (for non-freehand tools)
  if (drawing.tool !== 'brush' && drawing.tool !== 'highlighter') {
    for (let i = 0; i < points.length; i++) {
      if (Math.hypot(mouse.x - points[i].x, mouse.y - points[i].y) <= HANDLE_RADIUS) {
        return { hit: true, handleIndex: i };
      }
    }
  }

  if (points.length === 0) return { hit: false, handleIndex: -1 };
  const [p0, p1, p2] = points;

  switch (drawing.tool) {
    case 'horizontal_line':
      return { hit: Math.abs(mouse.y - p0.y) <= LINE_TOL, handleIndex: -1 };
    case 'horizontal_ray':
      return {
        hit: Math.abs(mouse.y - p0.y) <= LINE_TOL && mouse.x >= p0.x - 4,
        handleIndex: -1,
      };
    case 'vertical_line':
      return { hit: Math.abs(mouse.x - p0.x) <= LINE_TOL, handleIndex: -1 };
    case 'cross_line':
      return {
        hit: Math.abs(mouse.x - p0.x) <= LINE_TOL || Math.abs(mouse.y - p0.y) <= LINE_TOL,
        handleIndex: -1,
      };
    case 'trend_line':
    case 'info_line':
    case 'trend_angle':
      return {
        hit: !!p1 && distToSegment(mouse, p0, p1) <= LINE_TOL,
        handleIndex: -1,
      };
    case 'regression_trend': {
      if (!p1) return { hit: false, handleIndex: -1 };
      const minX = Math.min(p0.x, p1.x) - 6;
      const maxX = Math.max(p0.x, p1.x) + 6;
      const minY = Math.min(p0.y, p1.y) - 60;
      const maxY = Math.max(p0.y, p1.y) + 60;
      return {
        hit: mouse.x >= minX && mouse.x <= maxX && mouse.y >= minY && mouse.y <= maxY,
        handleIndex: -1,
      };
    }
    case 'ray':
      return {
        hit: !!p1 && distToRay(mouse, p0, p1) <= LINE_TOL,
        handleIndex: -1,
      };
    case 'extended_line':
      return {
        hit: !!p1 && distToLine(mouse, p0, p1) <= LINE_TOL,
        handleIndex: -1,
      };
    case 'parallel_channel': {
      if (!p1) return { hit: false, handleIndex: -1 };
      if (distToSegment(mouse, p0, p1) <= LINE_TOL) return { hit: true, handleIndex: -1 };
      if (p2) {
        const dy = p2.y - p0.y;
        const dx = p2.x - p0.x;
        const q0 = { x: p0.x + dx, y: p0.y + dy };
        const q1 = { x: p1.x + dx, y: p1.y + dy };
        if (distToSegment(mouse, q0, q1) <= LINE_TOL) return { hit: true, handleIndex: -1 };
        // Inside bounding parallelogram approx
        const minX = Math.min(p0.x, p1.x, q0.x, q1.x);
        const maxX = Math.max(p0.x, p1.x, q0.x, q1.x);
        const minY = Math.min(p0.y, p1.y, q0.y, q1.y);
        const maxY = Math.max(p0.y, p1.y, q0.y, q1.y);
        if (mouse.x >= minX && mouse.x <= maxX && mouse.y >= minY && mouse.y <= maxY) {
          return { hit: true, handleIndex: -1 };
        }
      }
      return { hit: false, handleIndex: -1 };
    }
    case 'fib_channel': {
      if (!p1) return { hit: false, handleIndex: -1 };
      if (distToSegment(mouse, p0, p1) <= LINE_TOL) return { hit: true, handleIndex: -1 };
      if (p2) {
        const dx = p2.x - p0.x;
        const dy = p2.y - p0.y;
        const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618];
        for (const lv of levels) {
          const q0 = { x: p0.x + dx * lv, y: p0.y + dy * lv };
          const q1 = { x: p1.x + dx * lv, y: p1.y + dy * lv };
          if (distToSegment(mouse, q0, q1) <= LINE_TOL) {
            return { hit: true, handleIndex: -1 };
          }
        }
      }
      return { hit: false, handleIndex: -1 };
    }
    case 'rectangle':
    case 'fib_retracement':
    case 'fib_extension':
    case 'price_range':
    case 'date_range':
    case 'date_price_range':
    case 'long_position':
    case 'short_position': {
      if (!p1) return { hit: false, handleIndex: -1 };
      const minX = Math.min(p0.x, p1.x) - 4;
      const maxX = Math.max(p0.x, p1.x) + 4;
      const minY = Math.min(p0.y, p1.y) - 4;
      const maxY = Math.max(p0.y, p1.y) + 4;
      if (drawing.tool === 'long_position' || drawing.tool === 'short_position') {
        const entryY = p0.y;
        const diff = Math.abs(p1.y - p0.y);
        const extendedMinY = Math.min(entryY - diff * 2, entryY + diff * 2, minY);
        const extendedMaxY = Math.max(entryY - diff * 2, entryY + diff * 2, maxY);
        const boxMaxX = Math.max(p1.x, p0.x + 120);
        return {
          hit:
            mouse.x >= Math.min(p0.x, p1.x) &&
            mouse.x <= boxMaxX &&
            mouse.y >= extendedMinY &&
            mouse.y <= extendedMaxY,
          handleIndex: -1,
        };
      }
      if (drawing.tool === 'fib_retracement' || drawing.tool === 'fib_extension') {
        const x1 = Math.min(p0.x, p1.x);
        const x2 = Math.max(p0.x, p1.x, x1 + 220);
        const maxLv = drawing.tool === 'fib_extension' ? 2.618 : 1;
        const extY = p0.y + (p1.y - p0.y) * maxLv;
        const fibMinY = Math.min(p0.y, p1.y, extY) - 6;
        const fibMaxY = Math.max(p0.y, p1.y, extY) + 6;
        return {
          hit: mouse.x >= x1 && mouse.x <= x2 && mouse.y >= fibMinY && mouse.y <= fibMaxY,
          handleIndex: -1,
        };
      }
      return {
        hit: mouse.x >= minX && mouse.x <= maxX && mouse.y >= minY && mouse.y <= maxY,
        handleIndex: -1,
      };
    }
    case 'ellipse': {
      if (!p1) return { hit: false, handleIndex: -1 };
      const cx = (p0.x + p1.x) / 2;
      const cy = (p0.y + p1.y) / 2;
      const rx = Math.max(8, Math.abs(p1.x - p0.x) / 2);
      const ry = Math.max(8, Math.abs(p1.y - p0.y) / 2);
      const norm = ((mouse.x - cx) ** 2) / (rx ** 2) + ((mouse.y - cy) ** 2) / (ry ** 2);
      return { hit: norm <= 1.12, handleIndex: -1 };
    }
    case 'triangle': {
      if (!p1) return { hit: false, handleIndex: -1 };
      const d1 = distToSegment(mouse, p0, p1);
      if (d1 <= LINE_TOL) return { hit: true, handleIndex: -1 };
      if (p2) {
        if (distToSegment(mouse, p1, p2) <= LINE_TOL || distToSegment(mouse, p2, p0) <= LINE_TOL) {
          return { hit: true, handleIndex: -1 };
        }
      }
      return { hit: false, handleIndex: -1 };
    }
    case 'arc': {
      if (!p1) return { hit: false, handleIndex: -1 };
      if (!p2) return { hit: distToSegment(mouse, p0, p1) <= LINE_TOL, handleIndex: -1 };
      // Quadratic Bezier control point so curve passes through p2 at t = 0.5
      const cpX = 2 * p2.x - 0.5 * (p0.x + p1.x);
      const cpY = 2 * p2.y - 0.5 * (p0.y + p1.y);
      const STEPS = 20;
      let prev = p0;
      for (let i = 1; i <= STEPS; i++) {
        const t = i / STEPS;
        const inv = 1 - t;
        const pt = {
          x: inv * inv * p0.x + 2 * inv * t * cpX + t * t * p1.x,
          y: inv * inv * p0.y + 2 * inv * t * cpY + t * t * p1.y,
        };
        if (distToSegment(mouse, prev, pt) <= LINE_TOL + 2) {
          return { hit: true, handleIndex: -1 };
        }
        prev = pt;
      }
      return { hit: false, handleIndex: -1 };
    }
    case 'text':
    case 'price_label': {
      return {
        hit:
          mouse.x >= p0.x - 10 &&
          mouse.x <= p0.x + 140 &&
          mouse.y >= p0.y - 24 &&
          mouse.y <= p0.y + 18,
        handleIndex: -1,
      };
    }
    case 'callout': {
      if (p1 && distToSegment(mouse, p0, p1) <= LINE_TOL) return { hit: true, handleIndex: -1 };
      const boxPt = p1 ?? p0;
      return {
        hit:
          mouse.x >= boxPt.x - 10 &&
          mouse.x <= boxPt.x + 160 &&
          mouse.y >= boxPt.y - 30 &&
          mouse.y <= boxPt.y + 16,
        handleIndex: -1,
      };
    }
    case 'brush':
    case 'highlighter': {
      for (let i = 0; i < points.length - 1; i++) {
        if (distToSegment(mouse, points[i], points[i + 1]) <= Math.max(LINE_TOL, drawing.style.lineWidth / 2 + 4)) {
          return { hit: true, handleIndex: -1 };
        }
      }
      return { hit: false, handleIndex: -1 };
    }
    default:
      return { hit: false, handleIndex: -1 };
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return hex;
}

export function formatDuration(seconds: number): string {
  const abs = Math.abs(Math.round(seconds));
  if (abs < 60) return `${abs}s`;
  if (abs < 3600) return `${Math.floor(abs / 60)}m`;
  if (abs < 86400) return `${Math.floor(abs / 3600)}h`;
  return `${Math.floor(abs / 86400)}d`;
}

export interface LinearRegressionResult {
  startTime: number;
  endTime: number;
  startValue: number;
  endValue: number;
  slope: number;
  stdDev: number;
  count: number;
}

/**
 * Ordinary Least Squares (OLS) linear regression over candle closes between startTime and endTime.
 */
export function computeLinearRegression(
  candles: Candle[],
  startTime: number,
  endTime: number
): LinearRegressionResult | null {
  const tMin = Math.min(startTime, endTime);
  const tMax = Math.max(startTime, endTime);
  const slice = candles.filter((c) => c.time >= tMin && c.time <= tMax);
  if (slice.length < 2) return null;

  const n = slice.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    const y = slice[i].close;
    sumX += i;
    sumY += y;
    sumXY += i * y;
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  let sqRes = 0;
  for (let i = 0; i < n; i++) {
    const fitted = intercept + slope * i;
    const diff = slice[i].close - fitted;
    sqRes += diff * diff;
  }
  const stdDev = Math.sqrt(sqRes / n);

  return {
    startTime: slice[0].time,
    endTime: slice[n - 1].time,
    startValue: intercept,
    endValue: intercept + slope * (n - 1),
    slope,
    stdDev,
    count: n,
  };
}

export interface RiskRewardResult {
  reward: number;
  risk: number;
  rr: number;
  tpPct: number;
  slPct: number;
}

/**
 * Exact Risk-to-Reward ratio computation for Long / Short position tools.
 */
export function computeRiskReward(
  entryPrice: number,
  tpPrice: number,
  slPrice: number
): RiskRewardResult {
  const reward = Math.abs(tpPrice - entryPrice);
  const risk = Math.abs(entryPrice - slPrice);
  const rr = risk > 0 ? reward / risk : 0;
  const tpPct = entryPrice > 0 ? (reward / entryPrice) * 100 : 0;
  const slPct = entryPrice > 0 ? (risk / entryPrice) * 100 : 0;
  return { reward, risk, rr, tpPct, slPct };
}
