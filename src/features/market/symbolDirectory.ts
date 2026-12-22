import type { WatchlistItem } from '../../types';
import { SYMBOL_CATALOG } from '../storage/schema';

let cachedDirectory: WatchlistItem[] | null = null;
let inflightPromise: Promise<WatchlistItem[]> | null = null;

function inferCategory(base: string, quote: string): WatchlistItem['category'] {
  const b = base.toUpperCase();
  if (b === 'PAXG' || b === 'XAUT' || b === 'XAU') return 'gold';
  const fiat = new Set(['EUR', 'GBP', 'TRY', 'AUD', 'JPY', 'CHF', 'CAD', 'BRL', 'PLN', 'RON', 'UAH', 'ARS', 'MXN', 'USDT', 'USDC', 'FDUSD', 'USD']);
  if (fiat.has(b) && fiat.has(quote.toUpperCase())) return 'forex';
  return 'crypto';
}

async function fetchBinancePairs(): Promise<WatchlistItem[]> {
  const res = await fetch('https://api.binance.com/api/v3/exchangeInfo');
  if (!res.ok) throw new Error(`Binance exchangeInfo HTTP ${res.status}`);
  const data = (await res.json()) as {
    symbols?: Array<{
      symbol: string;
      status: string;
      baseAsset: string;
      quoteAsset: string;
    }>;
  };
  const rows = (data.symbols ?? []).filter((s) => s.status === 'TRADING');
  return rows.map((s, idx) => ({
    symbol: s.symbol,
    provider: 'binance',
    providerSymbol: s.symbol,
    displayName: `${s.baseAsset} / ${s.quoteAsset}`,
    category: inferCategory(s.baseAsset, s.quoteAsset),
    flag: 'none',
    order: 100 + idx,
  }));
}

async function fetchCoinbasePairs(): Promise<WatchlistItem[]> {
  const res = await fetch('https://api.exchange.coinbase.com/products');
  if (!res.ok) throw new Error(`Coinbase products HTTP ${res.status}`);
  const data = (await res.json()) as Array<{
    id: string;
    base_currency: string;
    quote_currency: string;
    status: string;
    trading_disabled?: boolean;
  }>;
  const rows = data.filter((p) => p.status === 'online' && !p.trading_disabled);
  return rows.map((p, idx) => ({
    symbol: p.id,
    provider: 'coinbase',
    providerSymbol: p.id,
    displayName: `${p.base_currency} / ${p.quote_currency}`,
    category: inferCategory(p.base_currency, p.quote_currency),
    flag: 'none',
    order: 5000 + idx,
  }));
}

/**
 * Fetches and caches ALL live trading pairs from Binance & Coinbase public APIs.
 * Free, zero API key required. Falls back to built-in SYMBOL_CATALOG when offline.
 */
export async function loadAllMarketSymbols(): Promise<WatchlistItem[]> {
  if (cachedDirectory) return cachedDirectory;
  if (inflightPromise) return inflightPromise;

  inflightPromise = (async () => {
    const [binanceRes, coinbaseRes] = await Promise.allSettled([
      fetchBinancePairs(),
      fetchCoinbasePairs(),
    ]);

    const seen = new Set<string>();
    const merged: WatchlistItem[] = [];

    const pushUnique = (item: WatchlistItem) => {
      const key = `${item.provider}:${item.providerSymbol.toUpperCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(item);
    };

    // Prioritize curated friendly aliases first (XAUUSD, USDTRY, BTCUSD, etc.)
    for (const c of SYMBOL_CATALOG) {
      pushUnique(c);
    }

    if (binanceRes.status === 'fulfilled') {
      for (const b of binanceRes.value) pushUnique(b);
    }
    if (coinbaseRes.status === 'fulfilled') {
      for (const cb of coinbaseRes.value) pushUnique(cb);
    }

    if (binanceRes.status === 'fulfilled' || coinbaseRes.status === 'fulfilled') {
      cachedDirectory = merged;
    }
    inflightPromise = null;
    return merged;
  })();

  return inflightPromise;
}

export function clearSymbolDirectoryCache() {
  cachedDirectory = null;
  inflightPromise = null;
}
