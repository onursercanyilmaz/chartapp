import { useState } from 'react';
import { Plus, Search, Star, X } from 'lucide-react';
import type { MarketProviderId, WatchlistItem } from '../../types';
import { SYMBOL_CATALOG } from '../../features/storage/schema';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

interface SymbolSearchModalProps {
  onClose: () => void;
}

export function SymbolSearchModal({ onClose }: SymbolSearchModalProps) {
  const t = useT();
  const { watchlist, setActiveSymbol, addWatchlistItem, showToast } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'gold' | 'crypto' | 'forex'>('all');
  const [customProvider, setCustomProvider] = useState<MarketProviderId>('binance');

  const q = query.trim().toUpperCase();
  const filtered = SYMBOL_CATALOG.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.symbol.toUpperCase().includes(q) ||
      item.providerSymbol.toUpperCase().includes(q) ||
      item.displayName.toUpperCase().includes(q)
    );
  });

  const handleSelect = (item: Omit<WatchlistItem, 'order'>) => {
    if (!watchlist.some((w) => w.symbol === item.symbol)) {
      addWatchlistItem(item);
      showToast(`${item.symbol} ${t.symbolAdded}`);
    }
    setActiveSymbol(item.symbol);
    onClose();
  };

  const handleAddCustom = () => {
    if (!q) return;
    handleSelect({
      symbol: q,
      provider: customProvider,
      providerSymbol: q,
      displayName: `${q} (${customProvider.toUpperCase()})`,
      category: 'custom',
      flag: 'none',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] mx-4 rounded-lg bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--tv-border)]">
          <h2 className="text-[14px] font-semibold text-[var(--tv-text-strong)]">
            {t.searchSymbol}
          </h2>
          <button type="button" onClick={onClose} className="tv-btn h-7 w-7">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="px-4 py-2.5 border-b border-[var(--tv-border)] flex items-center gap-2">
          <Search className="w-4 h-4 text-[var(--tv-text-muted)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && filtered.length > 0) handleSelect(filtered[0]);
              else if (e.key === 'Enter' && q) handleAddCustom();
            }}
            placeholder={t.searchPlaceholder}
            className="flex-1 bg-transparent text-[13px] text-[var(--tv-text-strong)] focus:outline-none"
          />
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-[var(--tv-border)]">
          {(['all', 'gold', 'crypto', 'forex'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                category === cat
                  ? 'bg-[#2962ff] text-white'
                  : 'text-[var(--tv-text-muted)] hover:bg-[var(--tv-panel-hover)]'
              }`}
            >
              {t[cat]}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-[340px] overflow-y-auto">
          {filtered.map((item) => {
            const inWatchlist = watchlist.some((w) => w.symbol === item.symbol);
            return (
              <div
                key={`${item.provider}-${item.symbol}`}
                onClick={() => handleSelect(item)}
                className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--tv-border)]/40 hover:bg-[var(--tv-panel-hover)] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-[var(--tv-text-strong)]">
                      {item.symbol}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] text-[var(--tv-text-muted)] uppercase">
                      {item.provider}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--tv-text-muted)] truncate">
                    {item.displayName}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {inWatchlist && <Star className="w-3.5 h-3.5 fill-[#f59e0b] text-[#f59e0b]" />}
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-6 text-center text-[12px] text-[var(--tv-text-muted)]">
              <p className="mb-3">{t.noResults}</p>
              {q && (
                <div className="inline-flex items-center gap-2">
                  <select
                    value={customProvider}
                    onChange={(e) => setCustomProvider(e.target.value as MarketProviderId)}
                    className="h-8 px-2 rounded bg-[var(--tv-input)] border border-[var(--tv-border)] text-[12px]"
                  >
                    <option value="binance">Binance (e.g. NEARUSDT)</option>
                    <option value="coinbase">Coinbase (e.g. SUI-USD)</option>
                    <option value="demo">Demo</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustom}
                    className="h-8 px-3 rounded bg-[#2962ff] text-white text-[12px] font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t.addSymbol}: {q}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
