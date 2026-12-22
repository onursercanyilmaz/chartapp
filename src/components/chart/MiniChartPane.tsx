import { useEffect, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  type IChartApi,
  type Time,
} from 'lightweight-charts';
import { Maximize2 } from 'lucide-react';
import type { Candle, Timeframe, WatchlistItem } from '../../types';
import { formatPrice, loadCandlesForItem } from '../../features/market/marketService';
import { useWorkspaceStore } from '../../store/workspaceStore';

interface MiniChartPaneProps {
  item: WatchlistItem;
  defaultTimeframe: Timeframe;
  onFocus: (symbol: string) => void;
}

const MINI_TFS: Timeframe[] = ['15m', '1h', '4h', '1D'];

export function MiniChartPane({ item, defaultTimeframe, onFocus }: MiniChartPaneProps) {
  const isDark = useWorkspaceStore((s) => s.preferences.theme === 'dark');
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [tf, setTf] = useState<Timeframe>(defaultTimeframe);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [usedProvider, setUsedProvider] = useState<string>(item.provider);

  useEffect(() => {
    let cancelled = false;
    loadCandlesForItem(item, tf).then((res) => {
      if (cancelled) return;
      setCandles(res.candles);
      setUsedProvider(res.usedProvider);
    });
    return () => {
      cancelled = true;
    };
  }, [item.symbol, item.provider, item.providerSymbol, tf]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = createChart(el, {
      width: el.clientWidth,
      height: el.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#131722' : '#ffffff' },
        textColor: isDark ? '#b2b5be' : '#131722',
      },
      grid: {
        vertLines: { color: isDark ? 'rgba(42,46,57,0.45)' : '#f0f3fa' },
        horzLines: { color: isDark ? 'rgba(42,46,57,0.45)' : '#f0f3fa' },
      },
      rightPriceScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb' },
      timeScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', timeVisible: true },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderUpColor: '#26a69a',
      borderDownColor: '#ef5350',
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    });
    if (candles.length > 0) {
      series.setData(
        candles.map((c) => ({
          time: c.time as Time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      );
      chart.timeScale().fitContent();
    }
    chartRef.current = chart;
    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, isDark]);

  const last = candles[candles.length - 1];
  const change = last ? last.close - last.open : 0;

  return (
    <div className="relative flex flex-col min-w-0 min-h-0 border-l border-t border-[var(--tv-border)] bg-[var(--tv-bg)] overflow-hidden">
      {/* Mini pane header */}
      <div className="h-7 shrink-0 flex items-center justify-between px-2 bg-[var(--tv-panel)] border-b border-[var(--tv-border)] text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-semibold text-[var(--tv-text-strong)] truncate">
            {item.symbol}
          </span>
          <span className="text-[9px] uppercase text-[var(--tv-text-muted)]">
            {usedProvider}
          </span>
          {last && (
            <span
              className={`font-mono tabular-nums ${
                change >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
              }`}
            >
              {formatPrice(last.close)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          {MINI_TFS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTf(t)}
              className={`px-1 py-0.5 rounded text-[10px] cursor-pointer ${
                tf === t
                  ? 'bg-[#2962ff]/20 text-[#2962ff] font-semibold'
                  : 'text-[var(--tv-text-muted)] hover:text-[var(--tv-text)]'
              }`}
            >
              {t}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onFocus(item.symbol)}
            className="ml-1 p-0.5 rounded hover:bg-[var(--tv-panel-hover)] text-[var(--tv-text-muted)] hover:text-[var(--tv-text-strong)] cursor-pointer"
            title="Maximize / Focus"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div ref={containerRef} className="flex-1 min-h-0 w-full" />
    </div>
  );
}
