import type { Candle, DrawingAnchor, DrawingObject, LineStyle } from '../../types';
import { formatPrice } from '../market/marketService';
import {
  computeLinearRegression,
  computeRiskReward,
  formatDuration,
  hexToRgba,
  type Point,
} from './geometry';
import { FIB_EXTENSION_LEVELS, FIB_RETRACEMENT_LEVELS } from './toolMeta';

function applyLineDash(ctx: CanvasRenderingContext2D, style: LineStyle) {
  if (style === 'dashed') ctx.setLineDash([7, 5]);
  else if (style === 'dotted') ctx.setLineDash([2, 4]);
  else ctx.setLineDash([]);
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  textColor = '#ffffff'
) {
  ctx.save();
  ctx.font = '500 11px "JetBrains Mono", monospace';
  const padX = 6;
  const h = 18;
  const w = ctx.measureText(text).width + padX * 2;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 3);
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawHandles(ctx: CanvasRenderingContext2D, points: Point[], color: string) {
  for (const pt of points) {
    ctx.save();
    ctx.fillStyle = '#131722';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  toPoint: (anchor: DrawingAnchor) => Point | null;
  isDark: boolean;
  candles?: Candle[];
}

export function renderDrawing(
  rc: RenderContext,
  drawing: DrawingObject,
  isSelected: boolean,
  isPreview = false
) {
  const { ctx, width, height, toPoint } = rc;
  const points = drawing.anchors.map((a) => toPoint(a)).filter((p): p is Point => p !== null);
  if (points.length === 0) return;

  const { style, anchors } = drawing;
  const strokeColor = hexToRgba(style.color, style.opacity);
  const fillColor = hexToRgba(style.fillColor ?? style.color, style.fillOpacity);

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = style.lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  applyLineDash(ctx, style.lineStyle);

  const [p0, p1, p2] = points;
  const a0 = anchors[0];
  const a1 = anchors[1];

  switch (drawing.tool) {
    case 'trend_line': {
      if (!p1) break;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      break;
    }

    case 'ray': {
      if (!p1) break;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      const scale = Math.max(width, height) * 2 / len;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p0.x + dx * scale, p0.y + dy * scale);
      ctx.stroke();
      break;
    }

    case 'extended_line': {
      if (!p1) break;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      const scale = Math.max(width, height) * 2 / len;
      ctx.beginPath();
      ctx.moveTo(p0.x - dx * scale, p0.y - dy * scale);
      ctx.lineTo(p0.x + dx * scale, p0.y + dy * scale);
      ctx.stroke();
      break;
    }

    case 'info_line': {
      if (!p1 || !a1) break;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      const diff = a1.price - a0.price;
      const pct = a0.price !== 0 ? (diff / a0.price) * 100 : 0;
      const dt = formatDuration(a1.time - a0.time);
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2 - 14;
      drawBadge(
        ctx,
        `${diff >= 0 ? '+' : ''}${formatPrice(diff)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%) · ${dt}`,
        midX,
        midY,
        style.color
      );
      break;
    }

    case 'trend_angle': {
      if (!p1) break;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Horizontal reference guide + angle arc
      const dx = p1.x - p0.x;
      const dy = p0.y - p1.y; // inverted screen Y
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = hexToRgba(style.color, 0.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p0.x + Math.max(40, Math.min(80, Math.abs(dx))), p0.y);
      ctx.stroke();
      ctx.beginPath();
      const r = 28;
      ctx.arc(p0.x, p0.y, r, 0, -Math.atan2(dy, dx), dy > 0);
      ctx.stroke();
      ctx.restore();

      drawBadge(ctx, `${angleDeg >= 0 ? '+' : ''}${angleDeg.toFixed(1)}°`, p0.x + 42, p0.y + (dy >= 0 ? -16 : 16), style.color);
      break;
    }

    case 'regression_trend': {
      if (!p1 || !a1) break;
      const reg = rc.candles
        ? computeLinearRegression(rc.candles, a0.time, a1.time)
        : null;

      if (!reg) {
        // Fallback line if fewer than 2 candles in range
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        break;
      }

      const sd2 = reg.stdDev * 2;
      const mid0 = toPoint({ time: reg.startTime, price: reg.startValue });
      const mid1 = toPoint({ time: reg.endTime, price: reg.endValue });
      const up0 = toPoint({ time: reg.startTime, price: reg.startValue + sd2 });
      const up1 = toPoint({ time: reg.endTime, price: reg.endValue + sd2 });
      const lo0 = toPoint({ time: reg.startTime, price: reg.startValue - sd2 });
      const lo1 = toPoint({ time: reg.endTime, price: reg.endValue - sd2 });
      if (!mid0 || !mid1 || !up0 || !up1 || !lo0 || !lo1) break;

      // Upper zone (red tint)
      ctx.fillStyle = 'rgba(239, 83, 80, 0.12)';
      ctx.beginPath();
      ctx.moveTo(up0.x, up0.y);
      ctx.lineTo(up1.x, up1.y);
      ctx.lineTo(mid1.x, mid1.y);
      ctx.lineTo(mid0.x, mid0.y);
      ctx.closePath();
      ctx.fill();

      // Lower zone (blue/teal tint)
      ctx.fillStyle = 'rgba(41, 98, 255, 0.12)';
      ctx.beginPath();
      ctx.moveTo(mid0.x, mid0.y);
      ctx.lineTo(mid1.x, mid1.y);
      ctx.lineTo(lo1.x, lo1.y);
      ctx.lineTo(lo0.x, lo0.y);
      ctx.closePath();
      ctx.fill();

      // Upper +2σ & lower -2σ boundary lines
      ctx.setLineDash([]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ef5350';
      ctx.beginPath();
      ctx.moveTo(up0.x, up0.y);
      ctx.lineTo(up1.x, up1.y);
      ctx.stroke();

      ctx.strokeStyle = '#2962ff';
      ctx.beginPath();
      ctx.moveTo(lo0.x, lo0.y);
      ctx.lineTo(lo1.x, lo1.y);
      ctx.stroke();

      // Center regression line
      ctx.strokeStyle = style.color || '#ef5350';
      ctx.lineWidth = style.lineWidth;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mid0.x, mid0.y);
      ctx.lineTo(mid1.x, mid1.y);
      ctx.stroke();

      drawBadge(
        ctx,
        `OLS (${reg.count} bars) · ±2σ ${formatPrice(sd2)}`,
        (mid0.x + mid1.x) / 2,
        Math.min(up0.y, up1.y) - 14,
        reg.slope >= 0 ? '#26a69a' : '#ef5350'
      );
      break;
    }

    case 'horizontal_line': {
      ctx.beginPath();
      ctx.moveTo(0, p0.y);
      ctx.lineTo(width, p0.y);
      ctx.stroke();
      drawBadge(ctx, formatPrice(a0.price), width - 48, p0.y, style.color);
      break;
    }

    case 'horizontal_ray': {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(width, p0.y);
      ctx.stroke();
      drawBadge(ctx, formatPrice(a0.price), width - 48, p0.y, style.color);
      break;
    }

    case 'vertical_line': {
      ctx.beginPath();
      ctx.moveTo(p0.x, 0);
      ctx.lineTo(p0.x, height);
      ctx.stroke();
      break;
    }

    case 'cross_line': {
      ctx.beginPath();
      ctx.moveTo(0, p0.y);
      ctx.lineTo(width, p0.y);
      ctx.moveTo(p0.x, 0);
      ctx.lineTo(p0.x, height);
      ctx.stroke();
      drawBadge(ctx, formatPrice(a0.price), width - 48, p0.y, style.color);
      break;
    }

    case 'parallel_channel': {
      if (!p1) break;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      if (p2) {
        const dx = p2.x - p0.x;
        const dy = p2.y - p0.y;
        const q0 = { x: p0.x + dx, y: p0.y + dy };
        const q1 = { x: p1.x + dx, y: p1.y + dy };
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(q1.x, q1.y);
        ctx.lineTo(q0.x, q0.y);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(q0.x, q0.y);
        ctx.lineTo(q1.x, q1.y);
        ctx.stroke();
        // Midline
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = hexToRgba(style.color, 0.55);
        ctx.beginPath();
        ctx.moveTo((p0.x + q0.x) / 2, (p0.y + q0.y) / 2);
        ctx.lineTo((p1.x + q1.x) / 2, (p1.y + q1.y) / 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'fib_retracement':
    case 'fib_extension': {
      if (!p1 || !a1) break;
      const levels =
        drawing.tool === 'fib_retracement' ? FIB_RETRACEMENT_LEVELS : FIB_EXTENSION_LEVELS;
      const leftX = Math.min(p0.x, p1.x);
      const rightX = Math.max(p0.x, p1.x, leftX + 220);

      // Base trend diagonal
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = hexToRgba('#787b86', 0.7);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.restore();

      let prevY: number | null = null;
      for (const lv of levels) {
        const y = p0.y + (p1.y - p0.y) * lv.level;
        const priceVal = a0.price + (a1.price - a0.price) * lv.level;
        if (prevY !== null) {
          ctx.fillStyle = hexToRgba(lv.color, style.fillOpacity);
          ctx.fillRect(leftX, Math.min(prevY, y), rightX - leftX, Math.abs(y - prevY));
        }
        ctx.strokeStyle = lv.color;
        ctx.lineWidth = lv.level === 0.618 || lv.level === 0.5 ? 1.5 : 1;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(leftX, y);
        ctx.lineTo(rightX, y);
        ctx.stroke();

        ctx.fillStyle = lv.color;
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${lv.level} (${formatPrice(priceVal)})`, leftX + 4, y - 2);
        prevY = y;
      }
      break;
    }

    case 'fib_channel': {
      if (!p1) break;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      if (!p2) break;
      const dx = p2.x - p0.x;
      const dy = p2.y - p0.y;
      const channelLevels = [
        ...FIB_RETRACEMENT_LEVELS,
        { level: 1.618, color: '#a855f7' },
      ];

      let prevQ0: Point | null = null;
      let prevQ1: Point | null = null;

      for (const lv of channelLevels) {
        const q0 = { x: p0.x + dx * lv.level, y: p0.y + dy * lv.level };
        const q1 = { x: p1.x + dx * lv.level, y: p1.y + dy * lv.level };

        if (prevQ0 && prevQ1) {
          ctx.fillStyle = hexToRgba(lv.color, style.fillOpacity);
          ctx.beginPath();
          ctx.moveTo(prevQ0.x, prevQ0.y);
          ctx.lineTo(prevQ1.x, prevQ1.y);
          ctx.lineTo(q1.x, q1.y);
          ctx.lineTo(q0.x, q0.y);
          ctx.closePath();
          ctx.fill();
        }

        ctx.strokeStyle = lv.color;
        ctx.lineWidth = lv.level === 0 || lv.level === 1 || lv.level === 0.618 ? 1.5 : 1;
        ctx.setLineDash(lv.level === 0.5 ? [4, 3] : []);
        ctx.beginPath();
        ctx.moveTo(q0.x, q0.y);
        ctx.lineTo(q1.x, q1.y);
        ctx.stroke();

        ctx.fillStyle = lv.color;
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${lv.level}`, q0.x + 4, q0.y - 2);

        prevQ0 = q0;
        prevQ1 = q1;
      }
      break;
    }

    case 'rectangle': {
      if (!p1) break;
      const x = Math.min(p0.x, p1.x);
      const y = Math.min(p0.y, p1.y);
      const w = Math.abs(p1.x - p0.x);
      const h = Math.abs(p1.y - p0.y);
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      break;
    }

    case 'ellipse': {
      if (!p1) break;
      const cx = (p0.x + p1.x) / 2;
      const cy = (p0.y + p1.y) / 2;
      const rx = Math.max(2, Math.abs(p1.x - p0.x) / 2);
      const ry = Math.max(2, Math.abs(p1.y - p0.y) / 2);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'triangle': {
      if (!p1) break;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      if (p2) {
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();
        ctx.fillStyle = fillColor;
        ctx.fill();
      }
      ctx.stroke();
      break;
    }

    case 'arc': {
      if (!p1) break;
      if (!p2) {
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        break;
      }
      // Quadratic Bezier control point so the smooth cup/arch passes EXACTLY through p2 at t = 0.5
      const cpX = 2 * p2.x - 0.5 * (p0.x + p1.x);
      const cpY = 2 * p2.y - 0.5 * (p0.y + p1.y);

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(cpX, cpY, p1.x, p1.y);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.stroke();

      // Subtle dashed neckline connecting start & end (great for Cup & Handle!)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = hexToRgba(style.color, 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'brush':
    case 'highlighter': {
      if (points.length < 2) break;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
      break;
    }

    case 'text': {
      const content = drawing.text || 'Text';
      const fontSize = style.fontSize ?? 13;
      ctx.font = `600 ${fontSize}px "Inter", sans-serif`;
      ctx.fillStyle = strokeColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        ctx.fillText(line, p0.x, p0.y + idx * (fontSize + 4));
      });
      break;
    }

    case 'price_label': {
      drawBadge(ctx, `${drawing.text ? `${drawing.text} ` : ''}${formatPrice(a0.price)}`, p0.x, p0.y, style.color);
      break;
    }

    case 'callout': {
      const boxPt = p1 ?? { x: p0.x + 50, y: p0.y - 36 };
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(boxPt.x, boxPt.y);
      ctx.stroke();
      const label = drawing.text || 'Not / Note';
      ctx.font = `500 ${style.fontSize ?? 12}px "Inter", sans-serif`;
      const tw = ctx.measureText(label).width;
      const bw = tw + 16;
      const bh = 26;
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = strokeColor;
      ctx.beginPath();
      ctx.roundRect(boxPt.x, boxPt.y - bh / 2, bw, bh, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rc.isDark ? '#f0f3fa' : '#131722';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, boxPt.x + 8, boxPt.y + 0.5);
      break;
    }

    case 'long_position':
    case 'short_position': {
      if (!p1 || !a1) break;
      const isLong = drawing.tool === 'long_position';
      const entryY = p0.y;
      const boxX = Math.min(p0.x, p1.x, p2 ? p2.x : p0.x);
      const boxMaxX = Math.max(p1.x, p2 ? p2.x : p1.x, p0.x + 140);
      const boxW = Math.max(boxMaxX - boxX, 120);

      // Backward compatible: if 3rd anchor exists use independent SL price, else default 0.5x target
      const hasIndependentSL = Boolean(p2 && anchors[2]);
      const tpPrice = a1.price;
      const slPrice = hasIndependentSL
        ? anchors[2].price
        : isLong
          ? a0.price - Math.abs(a1.price - a0.price) * 0.5
          : a0.price + Math.abs(a1.price - a0.price) * 0.5;

      const targetY = p1.y;
      const stopY = hasIndependentSL && p2
        ? p2.y
        : isLong
          ? entryY + Math.max(18, Math.abs(p1.y - p0.y)) * 0.5
          : entryY - Math.max(18, Math.abs(p1.y - p0.y)) * 0.5;

      // Profit zone (teal)
      ctx.fillStyle = 'rgba(38, 166, 154, 0.22)';
      ctx.fillRect(boxX, Math.min(entryY, targetY), boxW, Math.abs(targetY - entryY));
      ctx.strokeStyle = '#26a69a';
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.strokeRect(boxX, Math.min(entryY, targetY), boxW, Math.abs(targetY - entryY));

      // Loss zone (red)
      ctx.fillStyle = 'rgba(239, 83, 80, 0.22)';
      ctx.fillRect(boxX, Math.min(entryY, stopY), boxW, Math.abs(stopY - entryY));
      ctx.strokeStyle = '#ef5350';
      ctx.strokeRect(boxX, Math.min(entryY, stopY), boxW, Math.abs(stopY - entryY));

      // Entry line
      ctx.strokeStyle = '#d1d4dc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(boxX, entryY);
      ctx.lineTo(boxX + boxW, entryY);
      ctx.stroke();

      const { rr, tpPct, slPct } = computeRiskReward(a0.price, tpPrice, slPrice);
      drawBadge(
        ctx,
        `${isLong ? 'LONG' : 'SHORT'} · R:R ${rr.toFixed(2)}`,
        boxX + boxW / 2,
        entryY,
        isLong ? '#26a69a' : '#ef5350'
      );
      drawBadge(
        ctx,
        `TP ${formatPrice(tpPrice)} (+${tpPct.toFixed(2)}%)`,
        boxX + boxW / 2,
        targetY + (isLong ? -11 : 11),
        '#26a69a'
      );
      drawBadge(
        ctx,
        `SL ${formatPrice(slPrice)} (-${slPct.toFixed(2)}%)`,
        boxX + boxW / 2,
        stopY + (isLong ? 11 : -11),
        '#ef5350'
      );
      break;
    }

    case 'price_range': {
      if (!p1 || !a1) break;
      const x = Math.min(p0.x, p1.x);
      const y = Math.min(p0.y, p1.y);
      const w = Math.max(40, Math.abs(p1.x - p0.x));
      const h = Math.abs(p1.y - p0.y);
      const diff = a1.price - a0.price;
      const pct = a0.price !== 0 ? (diff / a0.price) * 100 : 0;
      const baseColor = diff >= 0 ? '#26a69a' : '#ef5350';
      const midX = x + w / 2;

      ctx.fillStyle = hexToRgba(baseColor, 0.14);
      ctx.fillRect(x, y, w, h);

      // Top & bottom solid lines
      ctx.setLineDash([]);
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, p0.y);
      ctx.lineTo(x + w, p0.y);
      ctx.moveTo(x, p1.y);
      ctx.lineTo(x + w, p1.y);
      ctx.stroke();

      // Center vertical arrow
      ctx.beginPath();
      ctx.moveTo(midX, p0.y);
      ctx.lineTo(midX, p1.y);
      const dir = p1.y >= p0.y ? 1 : -1;
      ctx.moveTo(midX - 5, p1.y - 6 * dir);
      ctx.lineTo(midX, p1.y);
      ctx.lineTo(midX + 5, p1.y - 6 * dir);
      ctx.stroke();

      drawBadge(
        ctx,
        `${diff >= 0 ? '+' : ''}${formatPrice(diff)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`,
        midX,
        y + h / 2,
        baseColor
      );
      break;
    }

    case 'date_range': {
      if (!p1 || !a1) break;
      const x = Math.min(p0.x, p1.x);
      const y = Math.min(p0.y, p1.y);
      const w = Math.abs(p1.x - p0.x);
      const h = Math.max(40, Math.abs(p1.y - p0.y));
      const dt = formatDuration(a1.time - a0.time);
      const baseColor = '#2962ff';
      const midY = y + h / 2;

      ctx.fillStyle = hexToRgba(baseColor, 0.14);
      ctx.fillRect(x, y, w, h);

      // Left & right solid lines
      ctx.setLineDash([]);
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p0.x, y);
      ctx.lineTo(p0.x, y + h);
      ctx.moveTo(p1.x, y);
      ctx.lineTo(p1.x, y + h);
      ctx.stroke();

      // Center horizontal arrow
      ctx.beginPath();
      ctx.moveTo(p0.x, midY);
      ctx.lineTo(p1.x, midY);
      const dir = p1.x >= p0.x ? 1 : -1;
      ctx.moveTo(p1.x - 6 * dir, midY - 5);
      ctx.lineTo(p1.x, midY);
      ctx.lineTo(p1.x - 6 * dir, midY + 5);
      ctx.stroke();

      drawBadge(ctx, dt, x + w / 2, midY, baseColor);
      break;
    }

    case 'date_price_range': {
      if (!p1 || !a1) break;
      const x = Math.min(p0.x, p1.x);
      const y = Math.min(p0.y, p1.y);
      const w = Math.abs(p1.x - p0.x);
      const h = Math.abs(p1.y - p0.y);
      const diff = a1.price - a0.price;
      const pct = a0.price !== 0 ? (diff / a0.price) * 100 : 0;
      const dt = formatDuration(a1.time - a0.time);
      const baseColor = diff >= 0 ? '#26a69a' : '#ef5350';
      const midX = x + w / 2;
      const midY = y + h / 2;

      ctx.fillStyle = hexToRgba(baseColor, 0.14);
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x, y, w, h);

      // Cross measurement arrows
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(midX, p0.y);
      ctx.lineTo(midX, p1.y);
      ctx.moveTo(p0.x, midY);
      ctx.lineTo(p1.x, midY);
      ctx.stroke();

      drawBadge(
        ctx,
        `${diff >= 0 ? '+' : ''}${formatPrice(diff)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%) · ${dt}`,
        midX,
        midY,
        baseColor
      );
      break;
    }
  }

  ctx.restore();

  if (isSelected && !isPreview && drawing.tool !== 'brush' && drawing.tool !== 'highlighter') {
    drawHandles(ctx, points, style.color);
  }
}

export function renderRulerOverlay(
  rc: RenderContext,
  startAnchor: DrawingAnchor,
  endAnchor: DrawingAnchor
) {
  const { ctx, toPoint } = rc;
  const p0 = toPoint(startAnchor);
  const p1 = toPoint(endAnchor);
  if (!p0 || !p1) return;

  const diff = endAnchor.price - startAnchor.price;
  const pct = startAnchor.price !== 0 ? (diff / startAnchor.price) * 100 : 0;
  const isUp = diff >= 0;
  const color = isUp ? '#26a69a' : '#ef5350';
  const x = Math.min(p0.x, p1.x);
  const y = Math.min(p0.y, p1.y);
  const w = Math.abs(p1.x - p0.x);
  const h = Math.abs(p1.y - p0.y);

  ctx.save();
  ctx.fillStyle = hexToRgba(color, 0.16);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(x, y, w, h);
  drawBadge(
    ctx,
    `${isUp ? '+' : ''}${formatPrice(diff)} (${isUp ? '+' : ''}${pct.toFixed(2)}%) · ${formatDuration(endAnchor.time - startAnchor.time)}`,
    x + w / 2,
    y + h / 2,
    color
  );
  ctx.restore();
}
