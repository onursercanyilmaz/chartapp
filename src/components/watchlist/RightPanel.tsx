import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FileText,
  Layers,
  List,
  Lock,
  Plus,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { LiveQuote, WatchlistItem } from '../../types';
import { fetchQuoteForItem, formatPrice } from '../../features/market/marketService';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

const FLAG_COLORS: Record<WatchlistItem['flag'], string> = {
  none: 'transparent',
  gold: '#f59e0b',
  red: '#ef5350',
  blue: '#2962ff',
  green: '#26a69a',
  orange: '#f97316',
};

const FLAG_ORDER: WatchlistItem['flag'][] = ['none', 'gold', 'red', 'blue', 'green', 'orange'];

interface RightPanelProps {
  onOpenSymbolSearch: () => void;
}

export function RightPanel({ onOpenSymbolSearch }: RightPanelProps) {
  const t = useT();
  const {
    preferences,
    watchlist,
    drawingsBySymbol,
    notesBySymbol,
    rightPanelTab,
    setRightPanelTab,
    setActiveSymbol,
    removeWatchlistItem,
    moveWatchlistItem,
    reorderWatchlist,
    setWatchlistFlag,
    selectedDrawingId,
    setSelectedDrawingId,
    updateDrawing,
    deleteDrawing,
    setNoteForSymbol,
    showToast,
  } = useWorkspaceStore();

  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});
  const [dragSymbol, setDragSymbol] = useState<string | null>(null);
  const [dragOverSymbol, setDragOverSymbol] = useState<string | null>(null);

  // Fetch free public quotes for watchlist symbols periodically
  useEffect(() => {
    let active = true;
    const loadQuotes = async () => {
      const results = await Promise.all(
        watchlist.map(async (item) => {
          const q = await fetchQuoteForItem(item);
          return [item.symbol, q] as const;
        })
      );
      if (!active) return;
      setQuotes((prev) => {
        const next = { ...prev };
        for (const [sym, q] of results) {
          if (q) next[sym] = q;
        }
        return next;
      });
    };
    loadQuotes();
    const timer = window.setInterval(loadQuotes, 25000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [watchlist.map((w) => w.symbol).join(',')]);

  const sortedWatchlist = [...watchlist].sort((a, b) => a.order - b.order);
  const activeSym = preferences.activeSymbol;
  const activeDrawings = drawingsBySymbol[activeSym] ?? [];
  const activeNote = notesBySymbol[activeSym] ?? '';

  return (
    <aside className="w-[270px] shrink-0 flex flex-col bg-[var(--tv-panel)] border-l border-[var(--tv-border)] select-none z-20">
      {/* Tab bar */}
      <div className="flex items-center border-b border-[var(--tv-border)] h-[36px] px-1 gap-0.5">
        <button
          type="button"
          onClick={() => setRightPanelTab('watchlist')}
          className={`flex-1 h-7 rounded flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer ${
            rightPanelTab === 'watchlist'
              ? 'bg-[#2962ff]/15 text-[#2962ff]'
              : 'text-[var(--tv-text-muted)] hover:text-[var(--tv-text)]'
          }`}
        >
          <List className="w-3.5 h-3.5" />
          <span>{t.watchlist}</span>
        </button>
        <button
          type="button"
          onClick={() => setRightPanelTab('objects')}
          className={`flex-1 h-7 rounded flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer ${
            rightPanelTab === 'objects'
              ? 'bg-[#2962ff]/15 text-[#2962ff]'
              : 'text-[var(--tv-text-muted)] hover:text-[var(--tv-text)]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>
            {t.objectTree}
            {activeDrawings.length > 0 ? ` (${activeDrawings.length})` : ''}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setRightPanelTab('notes')}
          className={`flex-1 h-7 rounded flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer ${
            rightPanelTab === 'notes'
              ? 'bg-[#2962ff]/15 text-[#2962ff]'
              : 'text-[var(--tv-text-muted)] hover:text-[var(--tv-text)]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{t.notes}</span>
        </button>
      </div>

      {/* WATCHLIST TAB */}
      {rightPanelTab === 'watchlist' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--tv-border)]">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--tv-text-muted)]">
              {t.watchlist} ({sortedWatchlist.length})
            </span>
            <button
              type="button"
              onClick={onOpenSymbolSearch}
              className="tv-btn h-6 w-6 text-[var(--tv-text)]"
              title={t.addSymbol}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-[1fr_72px_54px] px-3 py-1 text-[10px] font-medium uppercase text-[var(--tv-text-muted)] border-b border-[var(--tv-border)]/60">
            <span>{t.symbolCol}</span>
            <span className="text-right">{t.lastCol}</span>
            <span className="text-right">{t.chgCol}</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {sortedWatchlist.map((item, idx) => {
              const isSelected = item.symbol === activeSym;
              const q = quotes[item.symbol];
              const isUp = (q?.changePercent24h ?? 0) >= 0;
              const drwCount = (drawingsBySymbol[item.symbol] ?? []).length;

              return (
                <div
                  key={item.symbol}
                  draggable
                  onDragStart={() => setDragSymbol(item.symbol)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragSymbol && dragSymbol !== item.symbol) {
                      setDragOverSymbol(item.symbol);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverSymbol === item.symbol) setDragOverSymbol(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragSymbol && dragSymbol !== item.symbol) {
                      reorderWatchlist(dragSymbol, item.symbol);
                    }
                    setDragSymbol(null);
                    setDragOverSymbol(null);
                  }}
                  onDragEnd={() => {
                    setDragSymbol(null);
                    setDragOverSymbol(null);
                  }}
                  onClick={() => setActiveSymbol(item.symbol)}
                  className={`group grid grid-cols-[1fr_72px_54px] items-center px-3 py-2 border-b cursor-pointer relative transition-colors ${
                    dragOverSymbol === item.symbol
                      ? 'border-t-2 border-t-[#2962ff] border-b-[var(--tv-border)]/40'
                      : 'border-b-[var(--tv-border)]/40'
                  } ${
                    dragSymbol === item.symbol ? 'opacity-45' : ''
                  } ${
                    isSelected
                      ? 'bg-[#2962ff]/12'
                      : 'hover:bg-[var(--tv-panel-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {/* Flag dot (click to cycle color) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const nextIdx = (FLAG_ORDER.indexOf(item.flag) + 1) % FLAG_ORDER.length;
                        setWatchlistFlag(item.symbol, FLAG_ORDER[nextIdx]);
                      }}
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-[var(--tv-border)] cursor-pointer"
                      style={{ backgroundColor: FLAG_COLORS[item.flag] }}
                      title={t.flag}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12px] font-semibold text-[var(--tv-text-strong)] truncate">
                          {item.symbol}
                        </span>
                        {drwCount > 0 && (
                          <span className="text-[9px] px-1 rounded bg-[#2962ff]/20 text-[#2962ff] font-mono">
                            {drwCount}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[var(--tv-text-muted)] truncate">
                        {item.displayName}
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono text-[11px] text-[var(--tv-text)] tabular-nums">
                    {q ? formatPrice(q.price) : '—'}
                  </div>

                  <div
                    className={`text-right font-mono text-[11px] font-medium tabular-nums ${
                      q
                        ? isUp
                          ? 'text-[#26a69a]'
                          : 'text-[#ef5350]'
                        : 'text-[var(--tv-text-muted)]'
                    }`}
                  >
                    {q ? `${isUp ? '+' : ''}${q.changePercent24h.toFixed(2)}%` : '—'}
                  </div>

                  {/* Hover actions */}
                  <div className="hidden group-hover:flex items-center gap-0.5 absolute right-1.5 top-1/2 -translate-y-1/2 bg-[var(--tv-panel)] border border-[var(--tv-border)] rounded px-0.5 py-0.5 shadow-md">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveWatchlistItem(item.symbol, 'up');
                      }}
                      className="p-0.5 hover:text-[#2962ff] disabled:opacity-30 cursor-pointer"
                      title={t.moveUp}
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedWatchlist.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveWatchlistItem(item.symbol, 'down');
                      }}
                      className="p-0.5 hover:text-[#2962ff] disabled:opacity-30 cursor-pointer"
                      title={t.moveDown}
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    {sortedWatchlist.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeWatchlistItem(item.symbol);
                          showToast(`${item.symbol} ${t.symbolRemoved}`);
                        }}
                        className="p-0.5 hover:text-[#ef5350] cursor-pointer"
                        title={t.remove}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-3 py-2 border-t border-[var(--tv-border)] text-[10px] text-[var(--tv-text-muted)]">
            {t.proxyNote}
          </div>
        </div>
      )}

      {/* OBJECT TREE TAB */}
      {rightPanelTab === 'objects' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 border-b border-[var(--tv-border)] text-[11px] font-semibold text-[var(--tv-text-muted)] flex items-center justify-between">
            <span>{activeSym}</span>
            <span>{activeDrawings.length}</span>
          </div>

          {activeDrawings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-5 text-center text-[var(--tv-text-muted)]">
              <Layers className="w-8 h-8 opacity-30 mb-2" />
              <p className="text-[12px] font-medium text-[var(--tv-text)]">{t.noDrawings}</p>
              <p className="text-[11px] mt-1">{t.noDrawingsHint}</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto py-1">
              {[...activeDrawings].reverse().map((drw) => {
                const isSelected = drw.id === selectedDrawingId;
                return (
                  <div
                    key={drw.id}
                    onClick={() => setSelectedDrawingId(drw.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-1.5 text-[12px] cursor-pointer border-b border-[var(--tv-border)]/30 ${
                      isSelected
                        ? 'bg-[#2962ff]/18 text-[#2962ff]'
                        : 'hover:bg-[var(--tv-panel-hover)] text-[var(--tv-text)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: drw.style.color }}
                      />
                      <span className="truncate font-medium">
                        {drw.label || drw.text || t.tools[drw.tool]}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateDrawing(activeSym, drw.id, { locked: !drw.locked }, true);
                        }}
                        className={`p-1 rounded hover:bg-[var(--tv-panel-hover)] cursor-pointer ${
                          drw.locked ? 'text-[#f59e0b]' : 'text-[var(--tv-text-muted)]'
                        }`}
                        title={drw.locked ? t.unlock : t.lock}
                      >
                        {drw.locked ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Unlock className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateDrawing(activeSym, drw.id, { visible: !drw.visible }, true);
                        }}
                        className="p-1 rounded hover:bg-[var(--tv-panel-hover)] text-[var(--tv-text-muted)] cursor-pointer"
                        title={drw.visible ? t.hide : t.show}
                      >
                        {drw.visible ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteDrawing(activeSym, drw.id);
                        }}
                        className="p-1 rounded hover:bg-[var(--tv-panel-hover)] text-[var(--tv-text-muted)] hover:text-[#ef5350] cursor-pointer"
                        title={t.delete}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* NOTES TAB */}
      {rightPanelTab === 'notes' && (
        <div className="flex-1 flex flex-col p-3 gap-2 min-h-0">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--tv-text-strong)]">{activeSym}</span>
            <span className="text-[#26a69a] text-[10px]">{t.notesSaved}</span>
          </div>
          <textarea
            value={activeNote}
            onChange={(e) => setNoteForSymbol(activeSym, e.target.value)}
            placeholder={t.notesPlaceholder}
            className="flex-1 w-full resize-none rounded-md bg-[var(--tv-input)] border border-[var(--tv-border)] p-2.5 text-[12px] leading-relaxed text-[var(--tv-text)] focus:outline-none focus:border-[#2962ff] select-text"
          />
        </div>
      )}
    </aside>
  );
}
