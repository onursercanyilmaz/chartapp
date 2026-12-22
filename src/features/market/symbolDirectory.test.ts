import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSymbolDirectoryCache,
  loadAllMarketSymbols,
} from './symbolDirectory';

describe('Live Symbol Directory', () => {
  afterEach(() => {
    clearSymbolDirectoryCache();
    vi.restoreAllMocks();
  });

  it('merges live Binance and Coinbase pairs with friendly aliases first', async () => {
    globalThis.fetch = vi.fn((url: string | URL | Request) => {
      const u = String(url);
      if (u.includes('binance.com')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              symbols: [
                { symbol: 'PEPEUSDT', status: 'TRADING', baseAsset: 'PEPE', quoteAsset: 'USDT' },
                { symbol: 'OLDCOIN', status: 'BREAK', baseAsset: 'OLD', quoteAsset: 'USDT' },
              ],
            }),
        } as Response);
      }
      if (u.includes('coinbase.com')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve([
              { id: 'SUI-USD', base_currency: 'SUI', quote_currency: 'USD', status: 'online' },
              { id: 'DEAD-USD', base_currency: 'DEAD', quote_currency: 'USD', status: 'delisted' },
            ]),
        } as Response);
      }
      return Promise.resolve({ ok: false } as Response);
    }) as typeof fetch;

    const list = await loadAllMarketSymbols();
    expect(list.some((i) => i.symbol === 'XAUUSD')).toBe(true);
    expect(list.some((i) => i.symbol === 'USDTRY')).toBe(true);
    expect(list.some((i) => i.symbol === 'PEPEUSDT' && i.provider === 'binance')).toBe(true);
    expect(list.some((i) => i.symbol === 'OLDCOIN')).toBe(false);
    expect(list.some((i) => i.symbol === 'SUI-USD' && i.provider === 'coinbase')).toBe(true);
    expect(list.some((i) => i.symbol === 'DEAD-USD')).toBe(false);
  });

  it('falls back cleanly to built-in catalog when APIs fail', async () => {
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('offline'))) as typeof fetch;
    const list = await loadAllMarketSymbols();
    expect(list.length).toBeGreaterThan(5);
    expect(list.some((i) => i.symbol === 'XAUUSD')).toBe(true);
  });
});
