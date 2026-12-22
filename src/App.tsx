import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Candle, MarketProviderId, WatchlistItem } from './types';
import { useT, useWorkspaceStore } from './store/workspaceStore';
import {
  loadCandlesForItem,
  subscribeLiveCandles,
} from './features/market/marketService';
import { parseCsvCandles, setCsvCandlesForSymbol } from './features/market/providers/csv';
import { TopBar } from './components/layout/TopBar';
import { LeftToolbar } from './components/layout/LeftToolbar';
import { BottomBar, type RangePreset } from './components/layout/BottomBar';
import {
  TradingChart,
  type TradingChartHandle,
} from './components/chart/TradingChart';
import { BarReplayBar } from './components/chart/BarReplayBar';
import { MiniChartPane } from './components/chart/MiniChartPane';
import { RightPanel } from './components/watchlist/RightPanel';
import { SymbolSearchModal } from './components/modals/SymbolSearchModal';
import { BackupModal } from './components/modals/BackupModal';
import { IndicatorsModal } from './components/modals/IndicatorsModal';

export function App() {
  const t = useT();
  const {
    preferences,
    watchlist,
    rightPanelOpen,
    storageWarning,
    toastMessage,
    addWatchlistItem,
    setActiveSymbol,
    showToast,
  } = useWorkspaceStore();

  const chartRef = useRef<TradingChartHandle>(null);

  const [candles, setCandles] = useState<Candle[]>([]);
  const [usedProvider, setUsedProvider] = useState<MarketProviderId>('binance');
  const [isLive, setIsLive] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'live' | 'connecting' | 'demo'>(
    'connecting'
  );

  const [symbolModalOpen, setSymbolModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [indicatorsModalOpen, setIndicatorsModalOpen] = useState(false);

  // Multi-chart layout state (1x1 / 2x1 / 2x2)
  const [layoutMode, setLayoutMode] = useState<'1x1' | '2x1' | '2x2'>('1x1');

  // Bar Replay (Backtest) state
  const [replayActive, setReplayActive] = useState(false);
  const [replayIndex, setReplayIndex] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(1);

  const activeItem: WatchlistItem = useMemo(() => {
    const found = watchlist.find((w) => w.symbol === preferences.activeSymbol);
    if (found) return found;
    return (
      watchlist[0] ?? {
        symbol: 'XAUUSD',
        provider: 'binance',
        providerSymbol: 'PAXGUSDT',
        displayName: 'Gold / USD (PAXG)',
        category: 'gold',
        flag: 'gold',
        order: 0,
      }
    );
  }, [watchlist, preferences.activeSymbol]);

  // Load historical candles + subscribe to live free WebSocket feed
  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};

    const start = async () => {
      setConnectionStatus('connecting');
      const result = await loadCandlesForItem(activeItem, preferences.activeTimeframe);
      if (cancelled) return;

      setCandles(result.candles);
      setUsedProvider(result.usedProvider);
      setIsLive(result.isLive);
      setConnectionStatus(result.isLive ? 'live' : 'demo');

      if (result.isLive) {
        const last = result.candles[result.candles.length - 1] ?? null;
        unsubscribe = subscribeLiveCandles(
          activeItem,
          result.usedProvider,
          preferences.activeTimeframe,
          last,
          (incoming) => {
            if (cancelled) return;
            // Check local price alerts on live ticks
            const fired = useWorkspaceStore
              .getState()
              .triggerAlertsForPrice(activeItem.symbol, incoming.close);
            if (fired.length > 0) {
              const a = fired[0];
              showToast(`${t.alertTriggered}: ${activeItem.symbol} @ ${a.price.toFixed(2)}`);
            }

            setCandles((prev) => {
              if (prev.length === 0) return [incoming];
              const tail = prev[prev.length - 1];
              if (incoming.time === tail.time) {
                const next = prev.slice();
                next[next.length - 1] = incoming;
                return next;
              }
              if (incoming.time > tail.time) {
                return [...prev, incoming];
              }
              return prev;
            });
          },
          () => {
            if (!cancelled) setConnectionStatus('demo');
          }
        );
      }
    };

    start();

    const companionItems = useMemo(() => {
    const others = watchlist
      .slice()
      .sort((a, b) => a.order - b.order)
      .filter((w) => w.symbol !== activeItem.symbol);
    if (layoutMode === '2x1') return others.slice(0, 1);
    if (layoutMode === '2x2') return others.slice(0, 3);
    return [];
  }, [watchlist, activeItem.symbol, layoutMode]);

  const handleCycleLayout = () => {
    setLayoutMode((m) => (m === '1x1' ? '2x1' : m === '2x1' ? '2x2' : '1x1'));
  };

  return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeItem.symbol, activeItem.provider, activeItem.providerSymbol, preferences.activeTimeframe]);

  const handleUploadCsv = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseCsvCandles(text);
      const baseName = file.name.replace(/\.[^.]+$/, '').toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'CUSTOM_CSV';
      setCsvCandlesForSymbol(baseName, parsed);
      addWatchlistItem({
        symbol: baseName,
        provider: 'csv',
        providerSymbol: baseName,
        displayName: `${file.name} (CSV)`,
        category: 'custom',
        flag: 'none',
      });
      setActiveSymbol(baseName);
      showToast(`${t.csvLoaded}: ${parsed.length} ${t.barsLoaded}`);
    } catch {
      showToast(t.csvError);
    }
  };

  // Bar Replay playback timer
  useEffect(() => {
    if (!replayActive || !replayPlaying) return;
    const ms = Math.max(120, Math.round(700 / replaySpeed));
    const timer = window.setInterval(() => {
      setReplayIndex((idx) => {
        if (idx >= candles.length) {
          setReplayPlaying(false);
          return idx;
        }
        return idx + 1;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [replayActive, replayPlaying, replaySpeed, candles.length]);

  const displayedCandles =
    replayActive && replayIndex > 0 ? candles.slice(0, replayIndex) : candles;

  const handleToggleReplay = () => {
    if (replayActive) {
      setReplayActive(false);
      setReplayPlaying(false);
    } else if (candles.length > 20) {
      setReplayIndex(Math.max(20, Math.floor(candles.length * 0.65)));
      setReplayPlaying(false);
      setReplayActive(true);
    }
  };

  const companionItems = useMemo(() => {
    const others = watchlist
      .slice()
      .sort((a, b) => a.order - b.order)
      .filter((w) => w.symbol !== activeItem.symbol);
    if (layoutMode === '2x1') return others.slice(0, 1);
    if (layoutMode === '2x2') return others.slice(0, 3);
    return [];
  }, [watchlist, activeItem.symbol, layoutMode]);

  const handleCycleLayout = () => {
    setLayoutMode((m) => (m === '1x1' ? '2x1' : m === '2x1' ? '2x2' : '1x1'));
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-[var(--tv-bg)] text-[var(--tv-text)] overflow-hidden">
      {/* Storage quota warning banner */}
      {storageWarning && (
        <div className="px-3 py-1.5 bg-[#f59e0b]/20 border-b border-[#f59e0b]/40 text-[#f59e0b] text-[12px] flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{t.storageWarning}</span>
        </div>
      )}

      {/* Top Toolbar */}
      <TopBar
        onOpenSymbolSearch={() => setSymbolModalOpen(true)}
        onOpenIndicators={() => setIndicatorsModalOpen(true)}
        onOpenBackup={() => setBackupModalOpen(true)}
        onScreenshot={() => chartRef.current?.takeScreenshot()}
        onToggleReplay={handleToggleReplay}
        replayActive={replayActive}
        layoutMode={layoutMode}
        onCycleLayout={handleCycleLayout}
        connectionStatus={connectionStatus}
        activeProvider={usedProvider}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Drawing Toolbar */}
        <LeftToolbar onZoomIn={() => chartRef.current?.zoomIn()} />

        {/* Center Chart Grid + Bottom Bar */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div
            className={`flex-1 min-h-0 min-w-0 ${
              layoutMode === '1x1'
                ? 'flex flex-col'
                : layoutMode === '2x1'
                  ? 'grid grid-cols-1 md:grid-cols-2'
                  : 'grid grid-cols-1 md:grid-cols-2 grid-rows-2'
            }`}
          >
            <TradingChart
              ref={chartRef}
              item={activeItem}
              candles={displayedCandles}
              usedProvider={usedProvider}
              isLive={isLive && !replayActive}
            />
            {companionItems.map((ci) => (
              <MiniChartPane
                key={ci.symbol}
                item={ci}
                defaultTimeframe={preferences.activeTimeframe}
                onFocus={(sym) => {
                  setActiveSymbol(sym);
                  setLayoutMode('1x1');
                }}
              />
            ))}
          </div>
          <BottomBar
            onSelectRange={(range: RangePreset) => chartRef.current?.setRangePreset(range)}
            onUploadCsv={handleUploadCsv}
            barsCount={displayedCandles.length}
          />
        </div>

        {/* Right Panel (inline on desktop, overlay drawer on mobile) */}
        {rightPanelOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/45 z-30 lg:hidden"
              onClick={() => useWorkspaceStore.getState().setRightPanelOpen(false)}
            />
            <div className="fixed right-0 top-[42px] bottom-0 z-40 flex lg:static lg:z-auto">
              <RightPanel onOpenSymbolSearch={() => setSymbolModalOpen(true)} />
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {symbolModalOpen && (
        <SymbolSearchModal onClose={() => setSymbolModalOpen(false)} />
      )}
      {backupModalOpen && <BackupModal onClose={() => setBackupModalOpen(false)} />}
      {indicatorsModalOpen && (
        <IndicatorsModal onClose={() => setIndicatorsModalOpen(false)} />
      )}

      {/* Bar Replay Control Bar */}
      {replayActive && (
        <BarReplayBar
          index={replayIndex}
          total={candles.length}
          playing={replayPlaying}
          speed={replaySpeed}
          onTogglePlay={() => setReplayPlaying((v) => !v)}
          onPrev={() => setReplayIndex((i) => Math.max(1, i - 1))}
          onNext={() => setReplayIndex((i) => Math.min(candles.length, i + 1))}
          onCycleSpeed={() => setReplaySpeed((s) => (s === 1 ? 2 : s === 2 ? 5 : 1))}
          onExit={() => {
            setReplayActive(false);
            setReplayPlaying(false);
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-md bg-[var(--tv-panel)] border border-[var(--tv-border)] text-[12px] text-[var(--tv-text-strong)] shadow-2xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
