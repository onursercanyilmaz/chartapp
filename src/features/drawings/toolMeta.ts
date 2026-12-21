import type { DrawingStyle, DrawingTool } from '../../types';

export interface ToolSpec {
  id: DrawingTool;
  group: 'cursors' | 'trend' | 'fib' | 'shapes' | 'annotation' | 'prediction' | 'measure';
  requiredAnchors: number; // 0 for cursor/eraser, -1 for freehand
  defaultStyle?: Partial<DrawingStyle>;
}

export const TOOL_SPECS: Record<DrawingTool, ToolSpec> = {
  cursor: { id: 'cursor', group: 'cursors', requiredAnchors: 0 },
  dot: { id: 'dot', group: 'cursors', requiredAnchors: 0 },
  arrow_cursor: { id: 'arrow_cursor', group: 'cursors', requiredAnchors: 0 },
  eraser: { id: 'eraser', group: 'cursors', requiredAnchors: 0 },

  trend_line: { id: 'trend_line', group: 'trend', requiredAnchors: 2, defaultStyle: { color: '#2962ff', lineWidth: 2 } },
  ray: { id: 'ray', group: 'trend', requiredAnchors: 2, defaultStyle: { color: '#2962ff', lineWidth: 2 } },
  info_line: { id: 'info_line', group: 'trend', requiredAnchors: 2, defaultStyle: { color: '#2962ff', lineWidth: 2 } },
  extended_line: { id: 'extended_line', group: 'trend', requiredAnchors: 2, defaultStyle: { color: '#2962ff', lineWidth: 2 } },
  trend_angle: { id: 'trend_angle', group: 'trend', requiredAnchors: 2, defaultStyle: { color: '#26a69a', lineWidth: 2 } },
  horizontal_line: { id: 'horizontal_line', group: 'trend', requiredAnchors: 1, defaultStyle: { color: '#f59e0b', lineWidth: 1 } },
  horizontal_ray: { id: 'horizontal_ray', group: 'trend', requiredAnchors: 1, defaultStyle: { color: '#f59e0b', lineWidth: 1 } },
  vertical_line: { id: 'vertical_line', group: 'trend', requiredAnchors: 1, defaultStyle: { color: '#787b86', lineWidth: 1, lineStyle: 'dashed' } },
  cross_line: { id: 'cross_line', group: 'trend', requiredAnchors: 1, defaultStyle: { color: '#787b86', lineWidth: 1, lineStyle: 'dashed' } },
  parallel_channel: {
    id: 'parallel_channel',
    group: 'trend',
    requiredAnchors: 3,
    defaultStyle: { color: '#2962ff', fillColor: '#2962ff', fillOpacity: 0.12, lineWidth: 2 },
  },
  regression_trend: {
    id: 'regression_trend',
    group: 'trend',
    requiredAnchors: 2,
    defaultStyle: { color: '#ef5350', fillColor: '#2962ff', fillOpacity: 0.12, lineWidth: 2 },
  },

  fib_retracement: {
    id: 'fib_retracement',
    group: 'fib',
    requiredAnchors: 2,
    defaultStyle: { color: '#787b86', lineWidth: 1, showLevels: true, fillOpacity: 0.08 },
  },
  fib_extension: {
    id: 'fib_extension',
    group: 'fib',
    requiredAnchors: 2,
    defaultStyle: { color: '#a855f7', lineWidth: 1, showLevels: true, fillOpacity: 0.08 },
  },
  fib_channel: {
    id: 'fib_channel',
    group: 'fib',
    requiredAnchors: 3,
    defaultStyle: { color: '#2962ff', lineWidth: 1, showLevels: true, fillOpacity: 0.07 },
  },

  brush: { id: 'brush', group: 'shapes', requiredAnchors: -1, defaultStyle: { color: '#2962ff', lineWidth: 2, opacity: 1 } },
  highlighter: { id: 'highlighter', group: 'shapes', requiredAnchors: -1, defaultStyle: { color: '#facc15', lineWidth: 14, opacity: 0.35 } },
  rectangle: {
    id: 'rectangle',
    group: 'shapes',
    requiredAnchors: 2,
    defaultStyle: { color: '#2962ff', fillColor: '#2962ff', fillOpacity: 0.15, lineWidth: 1 },
  },
  ellipse: {
    id: 'ellipse',
    group: 'shapes',
    requiredAnchors: 2,
    defaultStyle: { color: '#26a69a', fillColor: '#26a69a', fillOpacity: 0.14, lineWidth: 2 },
  },
  triangle: {
    id: 'triangle',
    group: 'shapes',
    requiredAnchors: 3,
    defaultStyle: { color: '#ef5350', fillColor: '#ef5350', fillOpacity: 0.12, lineWidth: 2 },
  },
  arc: {
    id: 'arc',
    group: 'shapes',
    requiredAnchors: 3,
    defaultStyle: { color: '#26a69a', fillColor: '#26a69a', fillOpacity: 0.14, lineWidth: 2 },
  },

  text: { id: 'text', group: 'annotation', requiredAnchors: 1, defaultStyle: { color: '#d1d4dc', fontSize: 13 } },
  callout: { id: 'callout', group: 'annotation', requiredAnchors: 2, defaultStyle: { color: '#2962ff', fillColor: '#1e222d', fillOpacity: 0.92, fontSize: 12 } },
  price_label: { id: 'price_label', group: 'annotation', requiredAnchors: 1, defaultStyle: { color: '#2962ff', fontSize: 12 } },

  long_position: {
    id: 'long_position',
    group: 'prediction',
    requiredAnchors: 3,
    defaultStyle: { color: '#26a69a', fillColor: '#26a69a', fillOpacity: 0.22, lineWidth: 1 },
  },
  short_position: {
    id: 'short_position',
    group: 'prediction',
    requiredAnchors: 3,
    defaultStyle: { color: '#ef5350', fillColor: '#ef5350', fillOpacity: 0.22, lineWidth: 1 },
  },
  price_range: {
    id: 'price_range',
    group: 'prediction',
    requiredAnchors: 2,
    defaultStyle: { color: '#2962ff', fillColor: '#2962ff', fillOpacity: 0.12, lineWidth: 1 },
  },
  date_range: {
    id: 'date_range',
    group: 'prediction',
    requiredAnchors: 2,
    defaultStyle: { color: '#2962ff', fillColor: '#2962ff', fillOpacity: 0.12, lineWidth: 1 },
  },
  date_price_range: {
    id: 'date_price_range',
    group: 'prediction',
    requiredAnchors: 2,
    defaultStyle: { color: '#2962ff', fillColor: '#2962ff', fillOpacity: 0.12, lineWidth: 1 },
  },

  ruler: {
    id: 'ruler',
    group: 'measure',
    requiredAnchors: 2,
    defaultStyle: { color: '#2962ff', fillColor: '#2962ff', fillOpacity: 0.14, lineWidth: 1 },
  },
};

export const TOOL_GROUPS: Array<{
  key: 'cursors' | 'trend' | 'fib' | 'shapes' | 'annotation' | 'prediction';
  tools: DrawingTool[];
}> = [
  { key: 'cursors', tools: ['cursor', 'dot', 'arrow_cursor', 'eraser'] },
  {
    key: 'trend',
    tools: [
      'trend_line',
      'ray',
      'info_line',
      'extended_line',
      'trend_angle',
      'horizontal_line',
      'horizontal_ray',
      'vertical_line',
      'cross_line',
      'parallel_channel',
      'regression_trend',
    ],
  },
  { key: 'fib', tools: ['fib_retracement', 'fib_extension', 'fib_channel'] },
  { key: 'shapes', tools: ['brush', 'highlighter', 'rectangle', 'ellipse', 'triangle', 'arc'] },
  { key: 'annotation', tools: ['text', 'callout', 'price_label'] },
  {
    key: 'prediction',
    tools: [
      'long_position',
      'short_position',
      'price_range',
      'date_range',
      'date_price_range',
    ],
  },
];

export const DEFAULT_DRAWING_STYLE: DrawingStyle = {
  color: '#2962ff',
  fillColor: '#2962ff',
  fillOpacity: 0.15,
  lineWidth: 2,
  lineStyle: 'solid',
  opacity: 1,
  fontSize: 13,
  showLevels: true,
};

export const FIB_RETRACEMENT_LEVELS = [
  { level: 0, color: '#787b86' },
  { level: 0.236, color: '#ef5350' },
  { level: 0.382, color: '#f59e0b' },
  { level: 0.5, color: '#22c55e' },
  { level: 0.618, color: '#26a69a' },
  { level: 0.786, color: '#3b82f6' },
  { level: 1, color: '#787b86' },
];

export const FIB_EXTENSION_LEVELS = [
  { level: 0, color: '#787b86' },
  { level: 0.618, color: '#26a69a' },
  { level: 1, color: '#2962ff' },
  { level: 1.272, color: '#f59e0b' },
  { level: 1.618, color: '#a855f7' },
  { level: 2.618, color: '#ef5350' },
];

export function isDrawingTool(tool: DrawingTool): boolean {
  return !['cursor', 'dot', 'arrow_cursor', 'eraser'].includes(tool);
}

export const QUICK_COLORS = [
  '#2962ff',
  '#26a69a',
  '#ef5350',
  '#f59e0b',
  '#a855f7',
  '#ec4899',
  '#06b6d4',
  '#d1d4dc',
  '#787b86',
  '#facc15',
];
