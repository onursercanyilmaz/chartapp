import { useState, useRef, useEffect } from 'react';
import {
  BarChart2,
  Camera,
  ChevronDown,
  Database,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Rewind,
  Search,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  Undo2,
  Activity,
  CandlestickChart,
  AreaChart,
} from 'lucide-react';
import type { ChartType, Timeframe } from '../../types';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W', '1M'];

const CHART_TYPES: Array<{ id: ChartType; icon: typeof CandlestickChart }> = [
  { id: 'candlestick', icon: CandlestickChart },
  { id: 'hollow_candle', icon: CandlestickChart },
  { id: 'heikin_ashi', icon: BarChart2 },
  { id: 'bar', icon: BarChart2 },
  { id: 'line', icon: TrendingUp },
  { id: 'area', icon: AreaChart },
  { id: 'baseline', icon: Activity },
];

interface TopBarProps {
  onOpenSymbolSearch: () => void;
  onOpenIndicators: () => void;
  onOpenBackup: () => void;
  onScreenshot: () => void;
  onToggleReplay: () => void;
  replayActive: boolean;
  layoutMode: '1x1' | '2x1' | '2x2';
  onCycleLayout: () => void;
  connectionStatus: 'live' | 'connecting' | 'demo';
  activeProvider: string;
}

export function TopBar({
  onOpenSymbolSearch,
  onOpenIndicators,
  onOpenBackup,
  onScreenshot,
  onToggleReplay,
  replayActive,
  layoutMode,
  onCycleLayout,
  connectionStatus,
  activeProvider,
}: TopBarProps) {
  const t = useT();
  const {
    preferences,
    setActiveTimeframe,
    setChartType,
    setLanguage,
    setTheme,
    undo,
    redo,
    undoStack,
    redoStack,
    rightPanelOpen,
    setRightPanelOpen,
  } = useWorkspaceStore();

  const [chartTypeMenuOpen, setChartTypeMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeSym = preferences.activeSymbol;
  const canUndo = (undoStack[activeSym]?.length ?? 0) > 0;
  const canRedo = (redoStack[activeSym]?.length ?? 0) > 0;

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setChartTypeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const ActiveChartIcon =
    CHART_TYPES.find((c) => c.id === preferences.chartType)?.icon ?? CandlestickChart;

  return (
    <header className="h-[42px] shrink-0 flex items-center gap-1 px-2 bg-[var(--tv-panel)] border-b border-[var(--tv-border)] select-none z-30">
      {/* Brand logo */}
      <div className="flex items-center gap-1.5 pr-2 mr-1 border-r border-[var(--tv-border)]">
        <img
          src="./logo.svg"
          alt="ChartApp"
          className="w-6 h-6 rounded shrink-0"
        />
        <span className="hidden xl:inline text-[12px] font-semibold tracking-tight text-[var(--tv-text-strong)]">
          {t.appName}
        </span>
      </div>

      {/* Symbol search button */}
      <button
        type="button"
        onClick={onOpenSymbolSearch}
        className="tv-btn h-7 px-2.5 text-[13px] font-semibold text-[var(--tv-text-strong)]"
        title={t.searchSymbol}
      >
        <Search className="w-3.5 h-3.5 text-[var(--tv-text-muted)]" />
        <span>{activeSym}</span>
        <span
          className={`w-1.5 h-1.5 rounded-full ml-0.5 ${
            connectionStatus === 'live'
              ? 'bg-[#26a69a]'
              : connectionStatus === 'connecting'
                ? 'bg-[#f59e0b] animate-pulse'
                : 'bg-[#787b86]'
          }`}
          title={`${
            connectionStatus === 'live'
              ? t.live
              : connectionStatus === 'connecting'
                ? t.connecting
                : t.offlineDemo
          } · ${activeProvider.toUpperCase()}`}
        />
      </button>

      <div className="w-px h-5 bg-[var(--tv-border)] mx-1" />

      {/* Timeframes */}
      <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
        {TIMEFRAMES.map((tf) => {
          const active = preferences.activeTimeframe === tf;
          return (
            <button
              key={tf}
              type="button"
              onClick={() => setActiveTimeframe(tf)}
              className={`tv-btn h-7 px-2 text-[12px] font-medium tabular-nums ${
                active ? 'tv-btn-active font-semibold' : ''
              }`}
            >
              {tf}
            </button>
          );
        })}
      </div>

      <div className="w-px h-5 bg-[var(--tv-border)] mx-1" />

      {/* Chart type dropdown */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setChartTypeMenuOpen((v) => !v)}
          className="tv-btn h-7 px-2 text-[12px]"
          title={t.chartTypes[preferences.chartType]}
        >
          <ActiveChartIcon className="w-4 h-4" />
          <ChevronDown className="w-3 h-3 opacity-70" />
        </button>
        {chartTypeMenuOpen && (
          <div className="absolute left-0 top-[34px] w-44 rounded-md bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-xl py-1 z-50">
            {CHART_TYPES.map((ct) => {
              const Icon = ct.icon;
              const isSelected = preferences.chartType === ct.id;
              return (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => {
                    setChartType(ct.id);
                    setChartTypeMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-[12px] text-left cursor-pointer ${
                    isSelected
                      ? 'bg-[#2962ff]/20 text-[#2962ff] font-medium'
                      : 'text-[var(--tv-text)] hover:bg-[var(--tv-panel-hover)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t.chartTypes[ct.id]}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="w-px h-5 bg-[var(--tv-border)] mx-1" />

      {/* Indicators */}
      <button
        type="button"
        onClick={onOpenIndicators}
        className="tv-btn h-7 px-2 text-[12px] font-medium"
        title={t.indicators}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span className="hidden md:inline">{t.indicators}</span>
      </button>

      {/* Bar Replay (Backtest) */}
      <button
        type="button"
        onClick={onToggleReplay}
        className={`tv-btn h-7 px-2 text-[12px] font-medium ${replayActive ? 'tv-btn-active' : ''}`}
        title={t.barReplay}
      >
        <Rewind className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">{t.barReplay}</span>
      </button>

      <div className="w-px h-5 bg-[var(--tv-border)] mx-1" />

      {/* Undo / Redo */}
      <button
        type="button"
        onClick={() => undo(activeSym)}
        disabled={!canUndo}
        className={`tv-btn h-7 w-7 ${!canUndo ? 'opacity-35 pointer-events-none' : ''}`}
        title={t.undo}
      >
        <Undo2 className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() => redo(activeSym)}
        disabled={!canRedo}
        className={`tv-btn h-7 w-7 ${!canRedo ? 'opacity-35 pointer-events-none' : ''}`}
        title={t.redo}
      >
        <Redo2 className="w-3.5 h-3.5" />
      </button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Multi-chart layout toggle (1x1 / 2x1 / 2x2) */}
      <button
        type="button"
        onClick={onCycleLayout}
        className={`tv-btn h-7 px-2 text-[11px] font-mono font-semibold ${
          layoutMode !== '1x1' ? 'tv-btn-active' : ''
        }`}
        title={`Layout: ${layoutMode}`}
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span>{layoutMode}</span>
      </button>

      {/* JSON Backup / Import / Export */}
      <button
        type="button"
        onClick={onOpenBackup}
        className="tv-btn h-7 px-2.5 text-[12px] font-medium border border-[var(--tv-border)]"
        title={t.backup}
      >
        <Database className="w-3.5 h-3.5 text-[#2962ff]" />
        <span className="hidden sm:inline">{t.backup}</span>
      </button>

      {/* Language toggle TR / EN */}
      <button
        type="button"
        onClick={() => setLanguage(preferences.language === 'tr' ? 'en' : 'tr')}
        className="tv-btn h-7 px-2 text-[11px] font-bold tracking-wide"
        title={t.language}
      >
        {preferences.language === 'tr' ? 'TR' : 'EN'}
      </button>

      {/* Theme toggle */}
      <button
        type="button"
        onClick={() => setTheme(preferences.theme === 'dark' ? 'light' : 'dark')}
        className="tv-btn h-7 w-7"
        title={preferences.theme === 'dark' ? t.themeLight : t.themeDark}
      >
        {preferences.theme === 'dark' ? (
          <Sun className="w-3.5 h-3.5" />
        ) : (
          <Moon className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Screenshot */}
      <button
        type="button"
        onClick={onScreenshot}
        className="tv-btn h-7 w-7"
        title={t.screenshot}
      >
        <Camera className="w-3.5 h-3.5" />
      </button>

      {/* Fullscreen */}
      <button
        type="button"
        onClick={toggleFullscreen}
        className="tv-btn h-7 w-7 hidden sm:inline-flex"
        title={t.fullscreen}
      >
        {isFullscreen ? (
          <Minimize2 className="w-3.5 h-3.5" />
        ) : (
          <Maximize2 className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Toggle right panel */}
      <button
        type="button"
        onClick={() => setRightPanelOpen(!rightPanelOpen)}
        className={`tv-btn h-7 w-7 ${rightPanelOpen ? 'text-[#2962ff]' : ''}`}
        title={t.watchlist}
      >
        {rightPanelOpen ? (
          <PanelRightClose className="w-4 h-4" />
        ) : (
          <PanelRightOpen className="w-4 h-4" />
        )}
      </button>
    </header>
  );
}
