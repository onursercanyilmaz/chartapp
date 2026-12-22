import { z } from 'zod';
import type { WatchlistItem, WorkspaceData } from '../../types';

export const WORKSPACE_SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'chartapp_workspace_v1';

export const DEFAULT_WATCHLIST: WatchlistItem[] = [
  {
    symbol: 'XAUUSD',
    provider: 'binance',
    providerSymbol: 'PAXGUSDT',
    displayName: 'Gold / USD (PAXG)',
    category: 'gold',
    flag: 'gold',
    order: 0,
  },
  {
    symbol: 'USDTRY',
    provider: 'binance',
    providerSymbol: 'USDTTRY',
    displayName: 'USD / TRY (USDTTRY)',
    category: 'forex',
    flag: 'red',
    order: 1,
  },
  {
    symbol: 'XAUTRYG',
    provider: 'binance',
    providerSymbol: 'PAXGTRY',
    displayName: 'Gram Altın / TRY (PAXGTRY÷31.1)',
    category: 'gold',
    flag: 'gold',
    order: 2,
  },
  {
    symbol: 'BTCUSD',
    provider: 'coinbase',
    providerSymbol: 'BTC-USD',
    displayName: 'Bitcoin / USD',
    category: 'crypto',
    flag: 'orange',
    order: 2,
  },
  {
    symbol: 'ETHUSD',
    provider: 'coinbase',
    providerSymbol: 'ETH-USD',
    displayName: 'Ethereum / USD',
    category: 'crypto',
    flag: 'blue',
    order: 3,
  },
  {
    symbol: 'SOLUSDT',
    provider: 'binance',
    providerSymbol: 'SOLUSDT',
    displayName: 'Solana / USDT',
    category: 'crypto',
    flag: 'none',
    order: 4,
  },
  {
    symbol: 'BTCUSDT',
    provider: 'binance',
    providerSymbol: 'BTCUSDT',
    displayName: 'Bitcoin / USDT',
    category: 'crypto',
    flag: 'none',
    order: 5,
  },
  {
    symbol: 'BNBUSDT',
    provider: 'binance',
    providerSymbol: 'BNBUSDT',
    displayName: 'BNB / USDT',
    category: 'crypto',
    flag: 'none',
    order: 6,
  },
  {
    symbol: 'XRPUSDT',
    provider: 'binance',
    providerSymbol: 'XRPUSDT',
    displayName: 'Ripple / USDT',
    category: 'crypto',
    flag: 'none',
    order: 7,
  },
  {
    symbol: 'AVAX-USD',
    provider: 'coinbase',
    providerSymbol: 'AVAX-USD',
    displayName: 'Avalanche / USD',
    category: 'crypto',
    flag: 'none',
    order: 8,
  },
];

export const SYMBOL_CATALOG: WatchlistItem[] = [
  ...DEFAULT_WATCHLIST,
  {
    symbol: 'ETHUSDT',
    provider: 'binance',
    providerSymbol: 'ETHUSDT',
    displayName: 'Ethereum / USDT',
    category: 'crypto',
    flag: 'none',
    order: 10,
  },
  {
    symbol: 'SOL-USD',
    provider: 'coinbase',
    providerSymbol: 'SOL-USD',
    displayName: 'Solana / USD',
    category: 'crypto',
    flag: 'none',
    order: 11,
  },
  {
    symbol: 'ADAUSDT',
    provider: 'binance',
    providerSymbol: 'ADAUSDT',
    displayName: 'Cardano / USDT',
    category: 'crypto',
    flag: 'none',
    order: 12,
  },
  {
    symbol: 'DOGEUSDT',
    provider: 'binance',
    providerSymbol: 'DOGEUSDT',
    displayName: 'Dogecoin / USDT',
    category: 'crypto',
    flag: 'none',
    order: 13,
  },
  {
    symbol: 'LINK-USD',
    provider: 'coinbase',
    providerSymbol: 'LINK-USD',
    displayName: 'Chainlink / USD',
    category: 'crypto',
    flag: 'none',
    order: 14,
  },
  {
    symbol: 'EURUSD',
    provider: 'binance',
    providerSymbol: 'EURUSDT',
    displayName: 'EUR / USD (EURUSDT)',
    category: 'forex',
    flag: 'none',
    order: 15,
  },
  {
    symbol: 'GBPUSD',
    provider: 'binance',
    providerSymbol: 'GBPUSDT',
    displayName: 'GBP / USD (GBPUSDT)',
    category: 'forex',
    flag: 'none',
    order: 16,
  },
  {
    symbol: 'XAUTRY',
    provider: 'binance',
    providerSymbol: 'PAXGTRY',
    displayName: 'Gold / TRY (PAXGTRY)',
    category: 'gold',
    flag: 'gold',
    order: 17,
  },
  {
    symbol: 'BTCTRY',
    provider: 'binance',
    providerSymbol: 'BTCTRY',
    displayName: 'Bitcoin / TRY',
    category: 'crypto',
    flag: 'none',
    order: 18,
  },
  {
    symbol: 'ETHTRY',
    provider: 'binance',
    providerSymbol: 'ETHTRY',
    displayName: 'Ethereum / TRY',
    category: 'crypto',
    flag: 'none',
    order: 19,
  },
];

export function createDefaultWorkspace(): WorkspaceData {
  return {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    preferences: {
      language: 'tr',
      theme: 'dark',
      activeSymbol: 'XAUUSD',
      activeTimeframe: '1h',
      chartType: 'candlestick',
      magnetMode: 'weak',
      stayInDrawingMode: false,
      hideAllDrawings: false,
      lockAllDrawings: false,
      logScale: false,
      autoScale: true,
      favoriteTimeframes: ['1m', '5m', '15m', '1h', '4h', '1D', '1W'],
      showVolume: true,
      timezone: 'Europe/Istanbul',
    },
    watchlist: DEFAULT_WATCHLIST.map((w) => ({ ...w })),
    indicatorsBySymbol: {
      XAUUSD: [
        {
          id: 'ind_ema_20_default',
          type: 'EMA',
          params: { period: 20 },
          color: '#2962ff',
          visible: true,
        },
      ],
    },
    drawingsBySymbol: {},
    notesBySymbol: {
      XAUUSD: '',
    },
    alertsBySymbol: {},
  };
}

const anchorSchema = z.object({
  time: z.number(),
  price: z.number(),
});

const drawingStyleSchema = z.object({
  color: z.string(),
  fillColor: z.string().optional(),
  fillOpacity: z.number().min(0).max(1),
  lineWidth: z.number().min(1).max(10),
  lineStyle: z.enum(['solid', 'dashed', 'dotted']),
  opacity: z.number().min(0).max(1),
  fontSize: z.number().optional(),
  showLevels: z.boolean().optional(),
  extendLeft: z.boolean().optional(),
  extendRight: z.boolean().optional(),
});

const drawingSchema = z.object({
  id: z.string(),
  tool: z.enum([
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
    'fib_retracement',
    'fib_extension',
    'fib_channel',
    'brush',
    'highlighter',
    'rectangle',
    'ellipse',
    'triangle',
    'arc',
    'text',
    'callout',
    'price_label',
    'long_position',
    'short_position',
    'price_range',
    'date_range',
    'date_price_range',
  ]),
  label: z.string().optional(),
  text: z.string().optional(),
  anchors: z.array(anchorSchema).min(1),
  style: drawingStyleSchema,
  visible: z.boolean(),
  locked: z.boolean(),
  visibleTimeframes: z.array(z.string()),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const watchlistItemSchema = z.object({
  symbol: z.string().min(1),
  provider: z.enum(['binance', 'coinbase', 'demo', 'csv']),
  providerSymbol: z.string().min(1),
  displayName: z.string().min(1),
  category: z.enum(['gold', 'crypto', 'forex', 'custom']),
  flag: z.enum(['none', 'gold', 'red', 'blue', 'green', 'orange']),
  order: z.number(),
});

const indicatorSchema = z.object({
  id: z.string(),
  type: z.enum([
    'SMA',
    'EMA',
    'BB',
    'VWAP',
    'ICHIMOKU',
    'VOLUME',
    'RSI',
    'STOCH_RSI',
    'MACD',
    'ATR',
  ]),
  params: z.record(z.number()),
  color: z.string(),
  secondaryColor: z.string().optional(),
  visible: z.boolean(),
});

const preferencesSchema = z.object({
  language: z.enum(['tr', 'en']),
  theme: z.enum(['dark', 'light']),
  activeSymbol: z.string().min(1),
  activeTimeframe: z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W', '1M']),
  chartType: z.enum([
    'candlestick',
    'hollow_candle',
    'heikin_ashi',
    'bar',
    'line',
    'area',
    'baseline',
  ]),
  magnetMode: z.enum(['off', 'weak', 'strong']),
  stayInDrawingMode: z.boolean(),
  hideAllDrawings: z.boolean(),
  lockAllDrawings: z.boolean(),
  logScale: z.boolean(),
  autoScale: z.boolean(),
  favoriteTimeframes: z.array(z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W', '1M'])),
  showVolume: z.boolean(),
  timezone: z.string(),
});

const priceAlertSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  price: z.number(),
  direction: z.enum(['above', 'below']),
  note: z.string().optional(),
  triggered: z.boolean(),
  createdAt: z.number(),
});

export const workspaceSchema = z.object({
  schemaVersion: z.number(),
  exportedAt: z.string(),
  preferences: preferencesSchema,
  watchlist: z.array(watchlistItemSchema),
  indicatorsBySymbol: z.record(z.array(indicatorSchema)),
  drawingsBySymbol: z.record(z.array(drawingSchema)),
  notesBySymbol: z.record(z.string()),
  alertsBySymbol: z.record(z.array(priceAlertSchema)).optional(),
});

export function validateWorkspaceJson(raw: unknown): WorkspaceData | null {
  const result = workspaceSchema.safeParse(raw);
  if (!result.success) {
    return null;
  }
  return result.data as WorkspaceData;
}

export function getWorkspaceStats(data: WorkspaceData) {
  const drawingSymbols = Object.keys(data.drawingsBySymbol).filter(
    (k) => (data.drawingsBySymbol[k]?.length ?? 0) > 0
  );
  const totalDrawings = Object.values(data.drawingsBySymbol).reduce(
    (acc, list) => acc + list.length,
    0
  );
  const notesCount = Object.values(data.notesBySymbol).filter((n) => n.trim().length > 0).length;

  return {
    symbolsCount: drawingSymbols.length,
    totalDrawings,
    watchlistCount: data.watchlist.length,
    notesCount,
  };
}
