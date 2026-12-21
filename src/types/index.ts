export type Language = 'tr' | 'en';
export type Theme = 'dark' | 'light';

export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1D' | '1W' | '1M';

export type ChartType =
  | 'candlestick'
  | 'hollow_candle'
  | 'heikin_ashi'
  | 'bar'
  | 'line'
  | 'area'
  | 'baseline';

export type MagnetMode = 'off' | 'weak' | 'strong';

export type MarketProviderId = 'binance' | 'coinbase' | 'demo' | 'csv';

export interface Candle {
  time: number; // unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface WatchlistItem {
  symbol: string;
  provider: MarketProviderId;
  providerSymbol: string;
  displayName: string;
  category: 'gold' | 'crypto' | 'forex' | 'custom';
  flag: 'none' | 'gold' | 'red' | 'blue' | 'green' | 'orange';
  order: number;
}

export interface LiveQuote {
  price: number;
  changePercent24h: number;
  high24h?: number;
  low24h?: number;
  volume24h?: number;
}

export type LineStyle = 'solid' | 'dashed' | 'dotted';

export type DrawingTool =
  | 'cursor'
  | 'dot'
  | 'arrow_cursor'
  | 'eraser'
  | 'trend_line'
  | 'ray'
  | 'info_line'
  | 'extended_line'
  | 'trend_angle'
  | 'horizontal_line'
  | 'horizontal_ray'
  | 'vertical_line'
  | 'cross_line'
  | 'parallel_channel'
  | 'regression_trend'
  | 'fib_retracement'
  | 'fib_extension'
  | 'fib_channel'
  | 'brush'
  | 'highlighter'
  | 'rectangle'
  | 'ellipse'
  | 'triangle'
  | 'arc'
  | 'text'
  | 'callout'
  | 'price_label'
  | 'long_position'
  | 'short_position'
  | 'price_range'
  | 'date_range'
  | 'date_price_range'
  | 'ruler';

export interface DrawingAnchor {
  time: number; // unix timestamp in seconds
  price: number;
}

export interface DrawingStyle {
  color: string;
  fillColor?: string;
  fillOpacity: number;
  lineWidth: number;
  lineStyle: LineStyle;
  opacity: number;
  fontSize?: number;
  showLevels?: boolean;
  extendLeft?: boolean;
  extendRight?: boolean;
}

export interface DrawingObject {
  id: string;
  tool: Exclude<DrawingTool, 'cursor' | 'dot' | 'arrow_cursor' | 'eraser' | 'ruler'>;
  label?: string;
  text?: string;
  anchors: DrawingAnchor[];
  style: DrawingStyle;
  visible: boolean;
  locked: boolean;
  visibleTimeframes: Array<Timeframe | 'all'>;
  createdAt: number;
  updatedAt: number;
}

export type IndicatorType =
  | 'SMA'
  | 'EMA'
  | 'BB'
  | 'VWAP'
  | 'ICHIMOKU'
  | 'VOLUME'
  | 'RSI'
  | 'STOCH_RSI'
  | 'MACD'
  | 'ATR';

export interface IndicatorConfig {
  id: string;
  type: IndicatorType;
  params: Record<string, number>;
  color: string;
  secondaryColor?: string;
  visible: boolean;
}

export interface UserPreferences {
  language: Language;
  theme: Theme;
  activeSymbol: string;
  activeTimeframe: Timeframe;
  chartType: ChartType;
  magnetMode: MagnetMode;
  stayInDrawingMode: boolean;
  hideAllDrawings: boolean;
  lockAllDrawings: boolean;
  logScale: boolean;
  autoScale: boolean;
  favoriteTimeframes: Timeframe[];
  showVolume: boolean;
  timezone: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  price: number;
  direction: 'above' | 'below';
  note?: string;
  triggered: boolean;
  createdAt: number;
}

export interface WorkspaceData {
  schemaVersion: number;
  exportedAt: string;
  preferences: UserPreferences;
  watchlist: WatchlistItem[];
  indicatorsBySymbol: Record<string, IndicatorConfig[]>;
  drawingsBySymbol: Record<string, DrawingObject[]>;
  notesBySymbol: Record<string, string>;
  alertsBySymbol?: Record<string, PriceAlert[]>;
}

export type RightPanelTab = 'watchlist' | 'objects' | 'notes';
