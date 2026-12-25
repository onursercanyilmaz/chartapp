import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  forwardRef,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from 'lightweight-charts';
import type {
  Candle,
  DrawingAnchor,
  DrawingObject,
  IndicatorConfig,
  WatchlistItem,
} from '../../types';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';
import {
  formatCandleCountdown,
  formatPrice,
  getPricePrecision,
  transformToHeikinAshi,
} from '../../features/market/marketService';
import {
  calculateATR,
  calculateBollingerBands,
  calculateEMA,
  calculateIchimoku,
  calculateMACD,
  calculateRSI,
  calculateSMA,
  calculateStochRSI,
  calculateVWAP,
} from '../../features/indicators/calculations';
import {
  DEFAULT_DRAWING_STYLE,
  isDrawingTool,
  TOOL_SPECS,
} from '../../features/drawings/toolMeta';
import {
  hitTestDrawing,
  snapPriceToCandle,
  type Point,
} from '../../features/drawings/geometry';
import { renderDrawing, renderRulerOverlay } from '../../features/drawings/renderer';
import { getTimeframeSeconds } from '../../features/market/providers/coinbase';
import { FloatingToolbar } from './FloatingToolbar';
import { Eye, EyeOff, Trash2, X } from 'lucide-react';
import { ChartContextMenu } from './ChartContextMenu';
import type { RangePreset } from '../layout/BottomBar';

export interface TradingChartHandle {
  zoomIn: () => void;
  resetView: () => void;
  setRangePreset: (preset: RangePreset) => void;
  takeScreenshot: () => void;
}

interface TradingChartProps {
  item: WatchlistItem;
  candles: Candle[];
  usedProvider: string;
  isLive: boolean;
}

export const TradingChart = forwardRef<TradingChartHandle, TradingChartProps>(
  function TradingChart({ item, candles, usedProvider, isLive }, ref) {
    const t = useT();
    const {
      preferences,
      activeTool,
      setActiveTool,
      drawingsBySymbol,
      indicatorsBySymbol,
      selectedDrawingId,
      setSelectedDrawingId,
      addDrawing,
      updateDrawing,
      deleteDrawing,
      updateIndicator,
      removeIndicator,
      toggleShowVolume,
      addAlert,
      showToast,
    } = useWorkspaceStore();

    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const mainSeriesRef = useRef<ISeriesApi<any> | null>(null);
    const volumeSeriesRef = useRef<ISeriesApi<any> | null>(null);
    const overlaySeriesRefs = useRef<ISeriesApi<any>[]>([]);

    // Sub-pane refs for RSI / StochRSI / MACD / ATR
    const rsiContainerRef = useRef<HTMLDivElement>(null);
    const stochRsiContainerRef = useRef<HTMLDivElement>(null);
    const macdContainerRef = useRef<HTMLDivElement>(null);
    const atrContainerRef = useRef<HTMLDivElement>(null);

    const [hoveredCandle, setHoveredCandle] = useState<Candle | null>(null);
    const [countdown, setCountdown] = useState(() =>
      formatCandleCountdown(preferences.activeTimeframe)
    );
    const [pendingAnchors, setPendingAnchors] = useState<DrawingAnchor[]>([]);
    const [previewAnchor, setPreviewAnchor] = useState<DrawingAnchor | null>(null);
    const [rulerStart, setRulerStart] = useState<DrawingAnchor | null>(null);
    const [rulerEnd, setRulerEnd] = useState<DrawingAnchor | null>(null);
    const [ctxMenu, setCtxMenu] = useState<{
      x: number;
      y: number;
      time: number;
      price: number;
      drawingId: string | null;
      drawingLocked?: boolean;
    } | null>(null);

    // Drag state for moving/resizing drawings or freehand brush
    const dragRef = useRef<{
      mode: 'move' | 'handle' | 'brush';
      drawingId?: string;
      handleIndex?: number;
      startMouse?: Point;
      initialAnchors?: DrawingAnchor[];
      brushAnchors?: DrawingAnchor[];
    } | null>(null);

    const candlesRef = useRef<Candle[]>(candles);
    candlesRef.current = candles;
    const fittedKeyRef = useRef<string>('');

    const drawings = drawingsBySymbol[item.symbol] ?? [];
    const indicators = indicatorsBySymbol[item.symbol] ?? [];
    const isDark = preferences.theme === 'dark';

    const visibleDrawings = useMemo(() => {
      if (preferences.hideAllDrawings) return [];
      return drawings.filter(
        (d) =>
          d.visible &&
          (d.visibleTimeframes.includes('all') ||
            d.visibleTimeframes.includes(preferences.activeTimeframe))
      );
    }, [drawings, preferences.hideAllDrawings, preferences.activeTimeframe]);

    const selectedDrawing = useMemo(
      () => drawings.find((d) => d.id === selectedDrawingId) ?? null,
      [drawings, selectedDrawingId]
    );

    const hasRSI = indicators.some((i) => i.type === 'RSI' && i.visible);
    const hasStochRSI = indicators.some((i) => i.type === 'STOCH_RSI' && i.visible);
    const hasMACD = indicators.some((i) => i.type === 'MACD' && i.visible);
    const hasATR = indicators.some((i) => i.type === 'ATR' && i.visible);

    // Coordinate conversion helpers (handles inter-candle interpolation & future space!)
    const timeToX = (time: number): number | null => {
      const chart = chartRef.current;
      if (!chart) return null;
      const ts = chart.timeScale();
      const exact = ts.timeToCoordinate(time as Time);
      if (exact !== null) return exact;

      const list = candlesRef.current;
      if (list.length === 0) return null;
      if (list.length === 1) return ts.logicalToCoordinate(0 as any);

      const tf = useWorkspaceStore.getState().preferences.activeTimeframe;
      const step = getTimeframeSeconds(tf);
      const last = list[list.length - 1];
      const first = list[0];

      if (time > last.time) {
        const lastIdx = list.length - 1;
        const deltaBars = (time - last.time) / step;
        return ts.logicalToCoordinate((lastIdx + deltaBars) as any);
      }
      if (time < first.time) {
        const deltaBars = (time - first.time) / step;
        return ts.logicalToCoordinate(deltaBars as any);
      }

      // Binary search for enclosing candles [lo, lo + 1] and linearly interpolate logical index
      let lo = 0;
      let hi = list.length - 1;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (list[mid].time <= time) lo = mid;
        else hi = mid;
      }
      const t0 = list[lo].time;
      const t1 = list[hi].time;
      const frac = t1 > t0 ? (time - t0) / (t1 - t0) : 0;
      return ts.logicalToCoordinate((lo + frac) as any);
    };

    const xToTime = (x: number): number | null => {
      const chart = chartRef.current;
      if (!chart) return null;
      const ts = chart.timeScale();
      const exact = ts.coordinateToTime(x);
      if (typeof exact === 'number') return exact;

      const list = candlesRef.current;
      if (list.length === 0) return null;
      const logical = ts.coordinateToLogical(x);
      if (logical === null) return null;
      const tf = useWorkspaceStore.getState().preferences.activeTimeframe;
      const step = getTimeframeSeconds(tf);
      const roundedIdx = Math.round(logical);
      if (roundedIdx >= 0 && roundedIdx < list.length) {
        return list[roundedIdx].time;
      }
      if (logical < 0) {
        return Math.round(list[0].time + logical * step);
      }
      const last = list[list.length - 1];
      const diffBars = logical - (list.length - 1);
      return Math.round(last.time + diffBars * step);
    };

    const priceToY = (price: number): number | null => {
      const series = mainSeriesRef.current;
      if (!series) return null;
      return series.priceToCoordinate(price);
    };

    const yToPrice = (y: number): number | null => {
      const series = mainSeriesRef.current;
      if (!series) return null;
      return series.coordinateToPrice(y);
    };

    const getNearestCandle = (time: number): Candle | null => {
      const list = candlesRef.current;
      if (list.length === 0) return null;
      let best = list[0];
      let bestDiff = Math.abs(best.time - time);
      for (let i = 1; i < list.length; i++) {
        const diff = Math.abs(list[i].time - time);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = list[i];
        }
      }
      return best;
    };

    const getAnchorFromMouse = (e: ReactMouseEvent<HTMLCanvasElement>): DrawingAnchor | null => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const time = xToTime(x);
      const rawPrice = yToPrice(y);
      if (time === null || rawPrice === null) return null;
      const candle = getNearestCandle(time);
      const price =
        preferences.magnetMode !== 'off' && activeTool !== 'brush' && activeTool !== 'highlighter'
          ? snapPriceToCandle(rawPrice, candle, preferences.magnetMode, priceToY)
          : rawPrice;
      return { time, price };
    };

    const redrawOverlay = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const dpr = window.devicePixelRatio || 1;
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Clip drawings strictly to the inner candlestick plot area
      // so lines/rays/channels NEVER bleed over the right price scale or bottom time axis.
      const chart = chartRef.current;
      const rightScaleW = chart ? chart.priceScale('right').width() : 0;
      const bottomScaleH = chart ? chart.timeScale().height() : 0;
      const plotW = Math.max(0, width - rightScaleW);
      const plotH = Math.max(0, height - bottomScaleH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, plotW, plotH);
      ctx.clip();

      const rc = {
        ctx,
        width: plotW,
        height: plotH,
        isDark,
        candles: candlesRef.current,
        toPoint: (anchor: DrawingAnchor): Point | null => {
          const x = timeToX(anchor.time);
          const y = priceToY(anchor.price);
          if (x === null || y === null) return null;
          return { x, y };
        },
      };

      // Saved drawings for this symbol
      for (const drw of visibleDrawings) {
        renderDrawing(rc, drw, drw.id === selectedDrawingId, false);
      }

      // Live preview of drawing in progress
      if (pendingAnchors.length > 0 && isDrawingTool(activeTool) && activeTool !== 'ruler') {
        const spec = TOOL_SPECS[activeTool];
        const anchors =
          previewAnchor && activeTool !== 'brush' && activeTool !== 'highlighter'
            ? [...pendingAnchors, previewAnchor]
            : pendingAnchors;
        const previewObj: DrawingObject = {
          id: '__preview__',
          tool: activeTool as DrawingObject['tool'],
          anchors,
          style: { ...DEFAULT_DRAWING_STYLE, ...(spec.defaultStyle ?? {}) },
          visible: true,
          locked: false,
          visibleTimeframes: ['all'],
          createdAt: 0,
          updatedAt: 0,
        };
        renderDrawing(rc, previewObj, false, true);
      }

      // Ruler overlay
      if (rulerStart && rulerEnd) {
        renderRulerOverlay(rc, rulerStart, rulerEnd);
      }

      ctx.restore();
    };

    // Always keep latest redrawOverlay accessible to chart/resize subscriptions (no stale closures!)
    const redrawRef = useRef(redrawOverlay);
    redrawRef.current = redrawOverlay;
    const rafRef = useRef<number | null>(null);
    const scheduleRedraw = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        redrawRef.current();
      });
    };

    // Imperative handles for toolbar / bottom bar
    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const ts = chartRef.current?.timeScale();
        const range = ts?.getVisibleLogicalRange();
        if (!ts || !range) return;
        const span = range.to - range.from;
        const pad = span * 0.2;
        ts.setVisibleLogicalRange({ from: range.from + pad, to: range.to - pad });
      },
      resetView: () => {
        chartRef.current?.timeScale().fitContent();
      },
      setRangePreset: (preset) => {
        const ts = chartRef.current?.timeScale();
        const list = candlesRef.current;
        if (!ts || list.length === 0) return;
        if (preset === 'ALL') {
          ts.fitContent();
          return;
        }
        const secondsMap: Record<Exclude<RangePreset, 'ALL'>, number> = {
          '1D': 86400,
          '5D': 86400 * 5,
          '1M': 86400 * 30,
          '3M': 86400 * 90,
          '6M': 86400 * 180,
          '1Y': 86400 * 365,
        };
        const lastTime = list[list.length - 1].time;
        const fromTime = lastTime - secondsMap[preset];
        ts.setVisibleRange({ from: Math.max(list[0].time, fromTime) as Time, to: lastTime as Time });
      },
      takeScreenshot: () => {
        const chart = chartRef.current;
        if (!chart) return;
        const shotCanvas = chart.takeScreenshot();
        const overlay = canvasRef.current;
        const out = document.createElement('canvas');
        out.width = shotCanvas.width;
        out.height = shotCanvas.height;
        const ctx = out.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(shotCanvas, 0, 0);
        if (overlay) {
          ctx.drawImage(overlay, 0, 0, shotCanvas.width, shotCanvas.height);
        }
        const link = document.createElement('a');
        link.download = `${item.symbol}-${preferences.activeTimeframe}.png`;
        link.href = out.toDataURL('image/png');
        link.click();
        showToast(t.copiedPng);
      },
    }));

    // Create main chart once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const chart = createChart(container, {
        width: container.clientWidth,
        height: container.clientHeight,
        layout: {
          background: { type: ColorType.Solid, color: isDark ? '#131722' : '#ffffff' },
          textColor: isDark ? '#b2b5be' : '#131722',
          fontFamily: '"Inter", -apple-system, sans-serif',
        },
        grid: {
          vertLines: { color: isDark ? 'rgba(42, 46, 57, 0.55)' : '#f0f3fa' },
          horzLines: { color: isDark ? 'rgba(42, 46, 57, 0.55)' : '#f0f3fa' },
        },
        crosshair: {
          mode: CrosshairMode.Normal,
          vertLine: {
            color: isDark ? 'rgba(120, 123, 134, 0.55)' : 'rgba(120, 123, 134, 0.7)',
            width: 1,
            style: 3,
          },
          horzLine: {
            color: isDark ? 'rgba(120, 123, 134, 0.55)' : 'rgba(120, 123, 134, 0.7)',
            width: 1,
            style: 3,
          },
        },
        rightPriceScale: {
          borderColor: isDark ? '#2a2e39' : '#e0e3eb',
          minimumWidth: 86,
          autoScale: preferences.autoScale,
          mode: preferences.logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
        },
        timeScale: {
          borderColor: isDark ? '#2a2e39' : '#e0e3eb',
          timeVisible: true,
          secondsVisible: preferences.activeTimeframe === '1m',
          rightOffset: 8,
        },
      });

      chartRef.current = chart;

      const handleCrosshair = (param: any) => {
        if (!param.time || !mainSeriesRef.current) {
          setHoveredCandle(null);
          return;
        }
        const match = candlesRef.current.find((c) => c.time === param.time);
        setHoveredCandle(match ?? null);
      };

      chart.subscribeCrosshairMove(handleCrosshair);
      chart.timeScale().subscribeVisibleLogicalRangeChange(() => scheduleRedraw());
      chart.timeScale().subscribeVisibleTimeRangeChange(() => scheduleRedraw());
      chart.timeScale().subscribeSizeChange(() => scheduleRedraw());

      // Allow selecting drawings with a simple click even in cursor mode
      const handleChartClick = (param: any) => {
        const state = useWorkspaceStore.getState();
        if (isDrawingTool(state.activeTool) || state.activeTool === 'eraser' || state.activeTool === 'ruler') {
          return;
        }
        if (!param.point || state.preferences.hideAllDrawings) return;
        const mouse = { x: param.point.x, y: param.point.y };
        const rectW = container.clientWidth;
        const rectH = container.clientHeight;
        const activeList = (state.drawingsBySymbol[state.preferences.activeSymbol] ?? []).filter(
          (d) =>
            d.visible &&
            (d.visibleTimeframes.includes('all') ||
              d.visibleTimeframes.includes(state.preferences.activeTimeframe))
        );
        for (let i = activeList.length - 1; i >= 0; i--) {
          const drw = activeList[i];
          const pts = drw.anchors
            .map((a) => {
              const x = timeToX(a.time);
              const y = priceToY(a.price);
              return x !== null && y !== null ? { x, y } : null;
            })
            .filter((p): p is Point => p !== null);
          if (hitTestDrawing(drw, mouse, pts, rectW, rectH).hit) {
            state.setSelectedDrawingId(drw.id);
            return;
          }
        }
        state.setSelectedDrawingId(null);
      };
      chart.subscribeClick(handleChartClick);

      const ro = new ResizeObserver(() => {
        if (!container) return;
        chart.applyOptions({
          width: container.clientWidth,
          height: container.clientHeight,
        });
        scheduleRedraw();
      });
      ro.observe(container);

      // Keep drawings glued to exact price levels even when user drags the Y price axis
      const onScaleInteract = () => scheduleRedraw();
      container.addEventListener('pointermove', onScaleInteract);
      container.addEventListener('wheel', onScaleInteract, { passive: true });

      return () => {
        ro.disconnect();
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
        container.removeEventListener('pointermove', onScaleInteract);
        container.removeEventListener('wheel', onScaleInteract);
        chart.unsubscribeCrosshairMove(handleCrosshair);
        chart.unsubscribeClick(handleChartClick);
        chart.remove();
        chartRef.current = null;
        mainSeriesRef.current = null;
        volumeSeriesRef.current = null;
        overlaySeriesRefs.current = [];
      };
    }, []);

    // Update theme & scale options
    useEffect(() => {
      const chart = chartRef.current;
      if (!chart) return;
      chart.applyOptions({
        layout: {
          background: { type: ColorType.Solid, color: isDark ? '#131722' : '#ffffff' },
          textColor: isDark ? '#b2b5be' : '#131722',
        },
        grid: {
          vertLines: { color: isDark ? 'rgba(42, 46, 57, 0.55)' : '#f0f3fa' },
          horzLines: { color: isDark ? 'rgba(42, 46, 57, 0.55)' : '#f0f3fa' },
        },
        rightPriceScale: {
          borderColor: isDark ? '#2a2e39' : '#e0e3eb',
          minimumWidth: 86,
          autoScale: preferences.autoScale,
          mode: preferences.logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
        },
        timeScale: {
          borderColor: isDark ? '#2a2e39' : '#e0e3eb',
          secondsVisible: preferences.activeTimeframe === '1m',
        },
      });
    }, [isDark, preferences.autoScale, preferences.logScale, preferences.activeTimeframe]);

    // Recreate main series when chartType changes
    useEffect(() => {
      const chart = chartRef.current;
      if (!chart) return;

      if (mainSeriesRef.current) {
        chart.removeSeries(mainSeriesRef.current);
        mainSeriesRef.current = null;
      }
      if (volumeSeriesRef.current) {
        chart.removeSeries(volumeSeriesRef.current);
        volumeSeriesRef.current = null;
      }

      const ct = preferences.chartType;
      let series: ISeriesApi<any>;

      if (ct === 'candlestick' || ct === 'heikin_ashi') {
        series = chart.addSeries(CandlestickSeries, {
          upColor: '#26a69a',
          downColor: '#ef5350',
          borderUpColor: '#26a69a',
          borderDownColor: '#ef5350',
          wickUpColor: '#26a69a',
          wickDownColor: '#ef5350',
        });
      } else if (ct === 'hollow_candle') {
        series = chart.addSeries(CandlestickSeries, {
          upColor: 'transparent',
          downColor: '#ef5350',
          borderUpColor: '#26a69a',
          borderDownColor: '#ef5350',
          wickUpColor: '#26a69a',
          wickDownColor: '#ef5350',
        });
      } else if (ct === 'bar') {
        series = chart.addSeries(BarSeries, {
          upColor: '#26a69a',
          downColor: '#ef5350',
        });
      } else if (ct === 'line') {
        series = chart.addSeries(LineSeries, {
          color: '#2962ff',
          lineWidth: 2,
        });
      } else if (ct === 'area') {
        series = chart.addSeries(AreaSeries, {
          lineColor: '#2962ff',
          topColor: 'rgba(41, 98, 255, 0.3)',
          bottomColor: 'rgba(41, 98, 255, 0.0)',
          lineWidth: 2,
        });
      } else {
        const lastClose = candlesRef.current[candlesRef.current.length - 1]?.close ?? 0;
        series = chart.addSeries(BaselineSeries, {
          baseValue: { type: 'price', price: lastClose },
          topLineColor: '#26a69a',
          topFillColor1: 'rgba(38, 166, 154, 0.28)',
          topFillColor2: 'rgba(38, 166, 154, 0.02)',
          bottomLineColor: '#ef5350',
          bottomFillColor1: 'rgba(239, 83, 80, 0.02)',
          bottomFillColor2: 'rgba(239, 83, 80, 0.28)',
        });
      }

      mainSeriesRef.current = series;

      if (preferences.showVolume) {
        const volSeries = chart.addSeries(HistogramSeries, {
          priceFormat: { type: 'volume' },
          priceScaleId: '',
        });
        volSeries.priceScale().applyOptions({
          scaleMargins: { top: 0.82, bottom: 0 },
        });
        volumeSeriesRef.current = volSeries;
      }
    }, [preferences.chartType, preferences.showVolume]);

    // Sync candle data & overlay indicators
    useEffect(() => {
      const chart = chartRef.current;
      const main = mainSeriesRef.current;
      if (!chart || !main) return;

      if (candles.length === 0) {
        main.setData([]);
        volumeSeriesRef.current?.setData([]);
        for (const s of overlaySeriesRefs.current) {
          try {
            chart.removeSeries(s);
          } catch {
            // ignore
          }
        }
        overlaySeriesRefs.current = [];
        redrawRef.current();
        return;
      }

      // Dynamically match price axis precision for sub-dollar / meme / FX assets
      const lastClose = candles[candles.length - 1]?.close;
      const { precision, minMove } = getPricePrecision(lastClose);
      main.applyOptions({
        priceFormat: { type: 'price', precision, minMove },
      });

      const ct = preferences.chartType;
      const source = ct === 'heikin_ashi' ? transformToHeikinAshi(candles) : candles;

      if (ct === 'line' || ct === 'area' || ct === 'baseline') {
        main.setData(source.map((c) => ({ time: c.time as Time, value: c.close })));
      } else {
        main.setData(
          source.map((c) => ({
            time: c.time as Time,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          }))
        );
      }

      // Reset visible range & autoScale whenever the user switches symbol or timeframe
      // so the new asset never appears blank, shifted off-screen, or squished to the old price range.
      const viewKey = `${item.symbol}|${preferences.activeTimeframe}`;
      if (fittedKeyRef.current !== viewKey) {
        fittedKeyRef.current = viewKey;
        chart.priceScale('right').applyOptions({ autoScale: true });
        if (candles.length > 180) {
          chart.timeScale().setVisibleLogicalRange({
            from: candles.length - 180,
            to: candles.length + 8,
          });
        } else {
          chart.timeScale().fitContent();
        }
      }

      if (volumeSeriesRef.current) {
        volumeSeriesRef.current.setData(
          candles.map((c) => ({
            time: c.time as Time,
            value: c.volume,
            color:
              c.close >= c.open
                ? 'rgba(38, 166, 154, 0.35)'
                : 'rgba(239, 83, 80, 0.35)',
          }))
        );
      }

      // Remove old overlay indicator series
      for (const s of overlaySeriesRefs.current) {
        try {
          chart.removeSeries(s);
        } catch {
          // ignore
        }
      }
      overlaySeriesRefs.current = [];

      // Add active overlay indicators
      for (const ind of indicators) {
        if (!ind.visible) continue;
        if (ind.type === 'SMA') {
          const s = chart.addSeries(LineSeries, {
            color: ind.color,
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          s.setData(
            calculateSMA(candles, ind.params.period ?? 20).map((p) => ({
              time: p.time as Time,
              value: p.value,
            }))
          );
          overlaySeriesRefs.current.push(s);
        } else if (ind.type === 'EMA') {
          const s = chart.addSeries(LineSeries, {
            color: ind.color,
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          s.setData(
            calculateEMA(candles, ind.params.period ?? 20).map((p) => ({
              time: p.time as Time,
              value: p.value,
            }))
          );
          overlaySeriesRefs.current.push(s);
        } else if (ind.type === 'BB') {
          const bb = calculateBollingerBands(
            candles,
            ind.params.period ?? 20,
            ind.params.stdDev ?? 2
          );
          const upper = chart.addSeries(LineSeries, {
            color: ind.color,
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          const mid = chart.addSeries(LineSeries, {
            color: ind.secondaryColor ?? '#787b86',
            lineWidth: 1,
            lineStyle: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          const lower = chart.addSeries(LineSeries, {
            color: ind.color,
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          upper.setData(bb.upper.map((p) => ({ time: p.time as Time, value: p.value })));
          mid.setData(bb.middle.map((p) => ({ time: p.time as Time, value: p.value })));
          lower.setData(bb.lower.map((p) => ({ time: p.time as Time, value: p.value })));
          overlaySeriesRefs.current.push(upper, mid, lower);
        } else if (ind.type === 'VWAP') {
          const s = chart.addSeries(LineSeries, {
            color: ind.color,
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          s.setData(
            calculateVWAP(candles).map((p) => ({
              time: p.time as Time,
              value: p.value,
            }))
          );
          overlaySeriesRefs.current.push(s);
        } else if (ind.type === 'ICHIMOKU') {
          const ich = calculateIchimoku(
            candles,
            ind.params.conversion ?? 9,
            ind.params.base ?? 26,
            ind.params.spanB ?? 52,
            ind.params.displacement ?? 26
          );
          const tenkanLine = chart.addSeries(LineSeries, {
            color: '#2962ff',
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          const kijunLine = chart.addSeries(LineSeries, {
            color: '#ef5350',
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          const spanALine = chart.addSeries(LineSeries, {
            color: 'rgba(38, 166, 154, 0.85)',
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          const spanBLine = chart.addSeries(LineSeries, {
            color: 'rgba(239, 83, 80, 0.85)',
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          const chikouLine = chart.addSeries(LineSeries, {
            color: 'rgba(168, 85, 247, 0.75)',
            lineWidth: 1,
            lineStyle: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });
          tenkanLine.setData(ich.tenkan.map((p) => ({ time: p.time as Time, value: p.value })));
          kijunLine.setData(ich.kijun.map((p) => ({ time: p.time as Time, value: p.value })));
          spanALine.setData(ich.spanA.map((p) => ({ time: p.time as Time, value: p.value })));
          spanBLine.setData(ich.spanB.map((p) => ({ time: p.time as Time, value: p.value })));
          chikouLine.setData(ich.chikou.map((p) => ({ time: p.time as Time, value: p.value })));
          overlaySeriesRefs.current.push(tenkanLine, kijunLine, spanALine, spanBLine, chikouLine);
        }
      }

      redrawOverlay();
    }, [candles, item.symbol, preferences.activeTimeframe, preferences.chartType, preferences.showVolume, indicators]);

    // Redraw overlay whenever drawings / selection / preview changes
    useEffect(() => {
      redrawOverlay();
    }, [visibleDrawings, selectedDrawingId, pendingAnchors, previewAnchor, rulerStart, rulerEnd, isDark]);

    // Reset pending tool state when switching symbol or tool
    useEffect(() => {
      setPendingAnchors([]);
      setPreviewAnchor(null);
      setRulerStart(null);
      setRulerEnd(null);
    }, [activeTool, item.symbol]);

    // Pad indicator series with leading whitespace entries so logical indices match main chart 1:1
    const padSeriesToCandles = (points: Array<{ time: number; value: number }>) => {
      const map = new Map(points.map((p) => [p.time, p.value]));
      return candles.map((c) => {
        const v = map.get(c.time);
        return v !== undefined ? { time: c.time as Time, value: v } : { time: c.time as Time };
      });
    };

    const padHistogramToCandles = (
      points: Array<{ time: number; value: number; color: string }>
    ) => {
      const map = new Map(points.map((p) => [p.time, p]));
      return candles.map((c) => {
        const p = map.get(c.time);
        return p !== undefined
          ? { time: c.time as Time, value: p.value, color: p.color }
          : { time: c.time as Time };
      });
    };

    const syncSubPaneWithMain = (sub: IChartApi) => {
      const mainRange = chartRef.current?.timeScale().getVisibleLogicalRange();
      if (mainRange) {
        sub.timeScale().setVisibleLogicalRange(mainRange);
      } else {
        sub.timeScale().fitContent();
      }
      const syncHandler = (range: any) => {
        if (range) sub.timeScale().setVisibleLogicalRange(range);
      };
      chartRef.current?.timeScale().subscribeVisibleLogicalRangeChange(syncHandler);
      return () => {
        chartRef.current?.timeScale().unsubscribeVisibleLogicalRangeChange(syncHandler);
      };
    };

    // RSI sub-pane
    useEffect(() => {
      const el = rsiContainerRef.current;
      if (!hasRSI || !el || candles.length === 0) return;
      const rsiInd = indicators.find((i) => i.type === 'RSI' && i.visible) as IndicatorConfig;
      const sub = createChart(el, {
        width: el.clientWidth,
        height: 110,
        layout: {
          background: { type: ColorType.Solid, color: isDark ? '#131722' : '#ffffff' },
          textColor: isDark ? '#787b86' : '#6a6d78',
        },
        grid: {
          vertLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
          horzLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
        },
        rightPriceScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', minimumWidth: 86 },
        timeScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', timeVisible: true, rightOffset: 8 },
      });
      const line = sub.addSeries(LineSeries, {
        color: rsiInd?.color ?? '#a855f7',
        lineWidth: 2,
      });
      line.createPriceLine({ price: 70, color: '#ef5350', lineWidth: 1, lineStyle: 2 });
      line.createPriceLine({ price: 30, color: '#26a69a', lineWidth: 1, lineStyle: 2 });
      line.setData(padSeriesToCandles(calculateRSI(candles, rsiInd?.params.period ?? 14)));
      const unsync = syncSubPaneWithMain(sub);
      const ro = new ResizeObserver(() => sub.applyOptions({ width: el.clientWidth }));
      ro.observe(el);
      return () => {
        unsync();
        ro.disconnect();
        sub.remove();
      };
    }, [hasRSI, candles, indicators, isDark]);

    // Stochastic RSI sub-pane
    useEffect(() => {
      const el = stochRsiContainerRef.current;
      if (!hasStochRSI || !el || candles.length === 0) return;
      const ind = indicators.find((i) => i.type === 'STOCH_RSI' && i.visible) as IndicatorConfig;
      const sub = createChart(el, {
        width: el.clientWidth,
        height: 110,
        layout: {
          background: { type: ColorType.Solid, color: isDark ? '#131722' : '#ffffff' },
          textColor: isDark ? '#787b86' : '#6a6d78',
        },
        grid: {
          vertLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
          horzLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
        },
        rightPriceScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', minimumWidth: 86 },
        timeScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', timeVisible: true, rightOffset: 8 },
      });
      const stoch = calculateStochRSI(
        candles,
        ind?.params.rsiPeriod ?? 14,
        ind?.params.stochPeriod ?? 14,
        ind?.params.smoothK ?? 3,
        ind?.params.smoothD ?? 3
      );
      const kLine = sub.addSeries(LineSeries, {
        color: ind?.color ?? '#2962ff',
        lineWidth: 2,
      });
      const dLine = sub.addSeries(LineSeries, {
        color: ind?.secondaryColor ?? '#f97316',
        lineWidth: 1,
        priceLineVisible: false,
      });
      kLine.createPriceLine({ price: 80, color: '#ef5350', lineWidth: 1, lineStyle: 2 });
      kLine.createPriceLine({ price: 20, color: '#26a69a', lineWidth: 1, lineStyle: 2 });
      kLine.setData(padSeriesToCandles(stoch.k));
      dLine.setData(padSeriesToCandles(stoch.d));
      const unsync = syncSubPaneWithMain(sub);
      const ro = new ResizeObserver(() => sub.applyOptions({ width: el.clientWidth }));
      ro.observe(el);
      return () => {
        unsync();
        ro.disconnect();
        sub.remove();
      };
    }, [hasStochRSI, candles, indicators, isDark]);

    // ATR sub-pane
    useEffect(() => {
      const el = atrContainerRef.current;
      if (!hasATR || !el || candles.length === 0) return;
      const ind = indicators.find((i) => i.type === 'ATR' && i.visible) as IndicatorConfig;
      const sub = createChart(el, {
        width: el.clientWidth,
        height: 100,
        layout: {
          background: { type: ColorType.Solid, color: isDark ? '#131722' : '#ffffff' },
          textColor: isDark ? '#787b86' : '#6a6d78',
        },
        grid: {
          vertLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
          horzLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
        },
        rightPriceScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', minimumWidth: 86 },
        timeScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', timeVisible: true, rightOffset: 8 },
      });
      const atrLine = sub.addSeries(LineSeries, {
        color: ind?.color ?? '#06b6d4',
        lineWidth: 2,
      });
      atrLine.setData(padSeriesToCandles(calculateATR(candles, ind?.params.period ?? 14)));
      const unsync = syncSubPaneWithMain(sub);
      const ro = new ResizeObserver(() => sub.applyOptions({ width: el.clientWidth }));
      ro.observe(el);
      return () => {
        unsync();
        ro.disconnect();
        sub.remove();
      };
    }, [hasATR, candles, indicators, isDark]);

    // MACD sub-pane
    useEffect(() => {
      const el = macdContainerRef.current;
      if (!hasMACD || !el || candles.length === 0) return;
      const macdInd = indicators.find((i) => i.type === 'MACD' && i.visible) as IndicatorConfig;
      const sub = createChart(el, {
        width: el.clientWidth,
        height: 115,
        layout: {
          background: { type: ColorType.Solid, color: isDark ? '#131722' : '#ffffff' },
          textColor: isDark ? '#787b86' : '#6a6d78',
        },
        grid: {
          vertLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
          horzLines: { color: isDark ? 'rgba(42,46,57,0.4)' : '#f0f3fa' },
        },
        rightPriceScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', minimumWidth: 86 },
        timeScale: { borderColor: isDark ? '#2a2e39' : '#e0e3eb', timeVisible: true, rightOffset: 8 },
      });
      const macdData = calculateMACD(
        candles,
        macdInd?.params.fast ?? 12,
        macdInd?.params.slow ?? 26,
        macdInd?.params.signal ?? 9
      );
      const hist = sub.addSeries(HistogramSeries, { priceLineVisible: false });
      const mLine = sub.addSeries(LineSeries, { color: '#2962ff', lineWidth: 1, priceLineVisible: false });
      const sLine = sub.addSeries(LineSeries, { color: '#f59e0b', lineWidth: 1, priceLineVisible: false });
      hist.setData(padHistogramToCandles(macdData.histogram));
      mLine.setData(padSeriesToCandles(macdData.macd));
      sLine.setData(padSeriesToCandles(macdData.signal));
      const unsync = syncSubPaneWithMain(sub);
      const ro = new ResizeObserver(() => sub.applyOptions({ width: el.clientWidth }));
      ro.observe(el);
      return () => {
        unsync();
        ro.disconnect();
        sub.remove();
      };
    }, [hasMACD, candles, indicators, isDark]);

    // Canvas mouse interactions
    const finalizeDrawing = (tool: DrawingObject['tool'], anchors: DrawingAnchor[]) => {
      const spec = TOOL_SPECS[tool];
      const newDrawing: DrawingObject = {
        id: `drw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tool,
        anchors,
        text: tool === 'text' ? 'Not / Note' : tool === 'callout' ? 'Analiz / Note' : undefined,
        style: { ...DEFAULT_DRAWING_STYLE, ...(spec.defaultStyle ?? {}) },
        visible: true,
        locked: false,
        visibleTimeframes: ['all'],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      addDrawing(item.symbol, newDrawing);
      setPendingAnchors([]);
      setPreviewAnchor(null);
      if (!preferences.stayInDrawingMode) {
        setActiveTool('cursor');
      }
    };

    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      const isTouch = e.pointerType === 'touch';
      const anchor = getAnchorFromMouse(e as unknown as ReactMouseEvent<HTMLCanvasElement>);
      if (!anchor) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };

      // Ruler mode
      if (activeTool === 'ruler') {
        if (!rulerStart) {
          setRulerStart(anchor);
          setRulerEnd(anchor);
        } else {
          setRulerStart(null);
          setRulerEnd(null);
        }
        return;
      }

      // Eraser mode
      if (activeTool === 'eraser') {
        for (let i = visibleDrawings.length - 1; i >= 0; i--) {
          const drw = visibleDrawings[i];
          const pts = drw.anchors
            .map((a) => {
              const x = timeToX(a.time);
              const y = priceToY(a.price);
              return x !== null && y !== null ? { x, y } : null;
            })
            .filter((p): p is Point => p !== null);
          if (hitTestDrawing(drw, mouse, pts, rect.width, rect.height, isTouch).hit) {
            deleteDrawing(item.symbol, drw.id);
            return;
          }
        }
        return;
      }

      // Drawing tools placement
      if (isDrawingTool(activeTool)) {
        const spec = TOOL_SPECS[activeTool];
        if (spec.requiredAnchors === -1) {
          // Freehand brush / highlighter
          dragRef.current = { mode: 'brush', brushAnchors: [anchor] };
          setPendingAnchors([anchor]);
          return;
        }
        const nextAnchors = [...pendingAnchors, anchor];
        if (nextAnchors.length >= spec.requiredAnchors) {
          finalizeDrawing(activeTool as DrawingObject['tool'], nextAnchors);
        } else {
          setPendingAnchors(nextAnchors);
          setPreviewAnchor(anchor);
        }
        return;
      }

      // Selection & dragging in cursor mode
      if (!preferences.lockAllDrawings) {
        for (let i = visibleDrawings.length - 1; i >= 0; i--) {
          const drw = visibleDrawings[i];
          const pts = drw.anchors
            .map((a) => {
              const x = timeToX(a.time);
              const y = priceToY(a.price);
              return x !== null && y !== null ? { x, y } : null;
            })
            .filter((p): p is Point => p !== null);
          const hit = hitTestDrawing(drw, mouse, pts, rect.width, rect.height, isTouch);
          if (hit.hit) {
            setSelectedDrawingId(drw.id);
            if (!drw.locked) {
              dragRef.current = {
                mode: hit.handleIndex >= 0 ? 'handle' : 'move',
                drawingId: drw.id,
                handleIndex: hit.handleIndex,
                startMouse: mouse,
                initialAnchors: drw.anchors.map((a) => ({ ...a })),
              };
            }
            return;
          }
        }
      }
      setSelectedDrawingId(null);
    };

    const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const anchor = getAnchorFromMouse(e as unknown as ReactMouseEvent<HTMLCanvasElement>);
      if (!anchor) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };

      if (activeTool === 'ruler' && rulerStart) {
        setRulerEnd(anchor);
        return;
      }

      if (dragRef.current?.mode === 'brush') {
        const list = dragRef.current.brushAnchors ?? [];
        const prev = list[list.length - 1];
        if (!prev || prev.time !== anchor.time || Math.abs(prev.price - anchor.price) > 0) {
          list.push(anchor);
          dragRef.current.brushAnchors = list;
          setPendingAnchors([...list]);
        }
        return;
      }

      if (dragRef.current?.mode === 'handle' && dragRef.current.drawingId && dragRef.current.initialAnchors) {
        const idx = dragRef.current.handleIndex ?? 0;
        const nextAnchors = dragRef.current.initialAnchors.map((a, i) =>
          i === idx ? anchor : a
        );
        updateDrawing(item.symbol, dragRef.current.drawingId, { anchors: nextAnchors });
        return;
      }

      if (
        dragRef.current?.mode === 'move' &&
        dragRef.current.drawingId &&
        dragRef.current.initialAnchors &&
        dragRef.current.startMouse
      ) {
        const startAnchorTime = xToTime(dragRef.current.startMouse.x);
        const startAnchorPrice = yToPrice(dragRef.current.startMouse.y);
        if (startAnchorTime === null || startAnchorPrice === null) return;
        const dt = anchor.time - startAnchorTime;
        const dp = anchor.price - startAnchorPrice;
        const nextAnchors = dragRef.current.initialAnchors.map((a) => ({
          time: a.time + dt,
          price: a.price + dp,
        }));
        updateDrawing(item.symbol, dragRef.current.drawingId, { anchors: nextAnchors });
        return;
      }

      if (pendingAnchors.length > 0 && isDrawingTool(activeTool)) {
        setPreviewAnchor(anchor);
      }
    };

    const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      if (dragRef.current?.mode === 'brush' && dragRef.current.brushAnchors) {
        const pts = dragRef.current.brushAnchors;
        if (pts.length > 1) {
          finalizeDrawing(activeTool as DrawingObject['tool'], pts);
        }
      }
      dragRef.current = null;
    };

    // Keyboard shortcuts (Esc, Delete, Ctrl+Z, Ctrl+Y)
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
          return;
        }
        if (e.key === 'Escape') {
          setPendingAnchors([]);
          setPreviewAnchor(null);
          setRulerStart(null);
          setRulerEnd(null);
          setActiveTool('cursor');
          setSelectedDrawingId(null);
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDrawingId) {
          e.preventDefault();
          deleteDrawing(item.symbol, selectedDrawingId);
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          useWorkspaceStore.getState().undo(item.symbol);
        } else if (
          (e.ctrlKey || e.metaKey) &&
          (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
        ) {
          e.preventDefault();
          useWorkspaceStore.getState().redo(item.symbol);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedDrawingId, item.symbol]);

    // Capture-phase pointer drag so users can move & resize existing drawings in cursor mode
    // without blocking native chart pan/zoom on empty chart space.
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const onPointerDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        const target = e.target as HTMLElement;
        if (target.closest('button, input, select, textarea, a, [data-ui-overlay="true"]')) {
          return;
        }
        const state = useWorkspaceStore.getState();
        if (
          isDrawingTool(state.activeTool) ||
          state.activeTool === 'eraser' ||
          state.activeTool === 'ruler' ||
          state.preferences.hideAllDrawings ||
          state.preferences.lockAllDrawings
        ) {
          return;
        }
        const rect = container.getBoundingClientRect();
        const mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        const activeList = (state.drawingsBySymbol[state.preferences.activeSymbol] ?? []).filter(
          (d) =>
            d.visible &&
            (d.visibleTimeframes.includes('all') ||
              d.visibleTimeframes.includes(state.preferences.activeTimeframe))
        );

        for (let i = activeList.length - 1; i >= 0; i--) {
          const drw = activeList[i];
          const pts = drw.anchors
            .map((a) => {
              const x = timeToX(a.time);
              const y = priceToY(a.price);
              return x !== null && y !== null ? { x, y } : null;
            })
            .filter((p): p is Point => p !== null);
          const hit = hitTestDrawing(
            drw,
            mouse,
            pts,
            rect.width,
            rect.height,
            e.pointerType === 'touch'
          );
          if (hit.hit) {
            state.setSelectedDrawingId(drw.id);
            if (drw.locked) return;

            e.stopPropagation();
            e.preventDefault();

            const startAnchorTime = xToTime(mouse.x);
            const startAnchorPrice = yToPrice(mouse.y);
            if (startAnchorTime === null || startAnchorPrice === null) return;

            const initialAnchors = drw.anchors.map((a) => ({ ...a }));
            const sym = state.preferences.activeSymbol;
            const handleIndex = hit.handleIndex;
            let historyRecorded = false;

            const onPointerMove = (moveEvt: PointerEvent) => {
              const mx = moveEvt.clientX - rect.left;
              const my = moveEvt.clientY - rect.top;
              const mt = xToTime(mx);
              const rawMp = yToPrice(my);
              if (mt === null || rawMp === null) return;
              const mp =
                state.preferences.magnetMode !== 'off' && handleIndex >= 0
                  ? snapPriceToCandle(
                      rawMp,
                      getNearestCandle(mt),
                      state.preferences.magnetMode,
                      priceToY
                    )
                  : rawMp;

              const record = !historyRecorded;
              historyRecorded = true;

              if (handleIndex >= 0) {
                const nextAnchors = initialAnchors.map((a, idx) =>
                  idx === handleIndex ? { time: mt, price: mp } : a
                );
                state.updateDrawing(sym, drw.id, { anchors: nextAnchors }, record);
              } else {
                const dt = mt - startAnchorTime;
                const dp = mp - startAnchorPrice;
                const nextAnchors = initialAnchors.map((a) => ({
                  time: a.time + dt,
                  price: a.price + dp,
                }));
                state.updateDrawing(sym, drw.id, { anchors: nextAnchors }, record);
              }
            };

            const onPointerUp = () => {
              window.removeEventListener('pointermove', onPointerMove);
              window.removeEventListener('pointerup', onPointerUp);
            };

            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', onPointerUp);
            return;
          }
        }
      };

      container.addEventListener('pointerdown', onPointerDown, { capture: true });
      return () => {
        container.removeEventListener('pointerdown', onPointerDown, { capture: true });
      };
    }, [item.symbol]);

    // Live candle close countdown timer
    useEffect(() => {
      const update = () => setCountdown(formatCandleCountdown(preferences.activeTimeframe));
      update();
      const id = window.setInterval(update, 1000);
      return () => window.clearInterval(id);
    }, [preferences.activeTimeframe]);

    // Determine whether canvas captures pointer events
    const canvasInteractive =
      isDrawingTool(activeTool) || activeTool === 'eraser' || activeTool === 'ruler';

    const displayCandle = hoveredCandle ?? candles[candles.length - 1] ?? null;
    const change = displayCandle ? displayCandle.close - displayCandle.open : 0;
    const changePct =
      displayCandle && displayCandle.open > 0 ? (change / displayCandle.open) * 100 : 0;

    const handleContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const time = xToTime(mx) ?? candlesRef.current[candlesRef.current.length - 1]?.time ?? Math.floor(Date.now() / 1000);
      const price = yToPrice(my) ?? candlesRef.current[candlesRef.current.length - 1]?.close ?? 0;

      let hitDrawing: DrawingObject | null = null;
      for (let i = visibleDrawings.length - 1; i >= 0; i--) {
        const drw = visibleDrawings[i];
        const pts = drw.anchors
          .map((a) => {
            const x = timeToX(a.time);
            const y = priceToY(a.price);
            return x !== null && y !== null ? { x, y } : null;
          })
          .filter((p): p is Point => p !== null);
        if (hitTestDrawing(drw, { x: mx, y: my }, pts, rect.width, rect.height).hit) {
          hitDrawing = drw;
          break;
        }
      }

      if (hitDrawing) setSelectedDrawingId(hitDrawing.id);
      setCtxMenu({
        x: e.clientX,
        y: e.clientY,
        time,
        price,
        drawingId: hitDrawing?.id ?? null,
        drawingLocked: hitDrawing?.locked,
      });
    };

    return (
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative overflow-hidden">
        {/* Main price chart pane */}
        <div
          className="flex-1 relative min-h-0"
          ref={containerRef}
          onContextMenu={handleContextMenu}
        >
          {/* OHLC + TradingView-style stacked Indicator Legend overlay */}
          <div className="pointer-events-none absolute top-2 left-3 z-20 flex flex-col items-start gap-0.5 text-[12px]">
            {/* Symbol + Timeframe + OHLC Row */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--tv-text-strong)]">
                <span>{item.displayName}</span>
                <span className="text-[var(--tv-text-muted)] font-normal">·</span>
                <span className="text-[var(--tv-accent)]">{preferences.activeTimeframe}</span>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--tv-panel)] border border-[var(--tv-border)] text-[var(--tv-text-muted)] uppercase">
                  {usedProvider}
                  {isLive ? ' · LIVE' : ''}
                </span>
                <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-[#2962ff]/12 text-[#2962ff] border border-[#2962ff]/25">
                  {countdown}
                </span>
              </div>

              {displayCandle && (
                <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                  <span className="text-[var(--tv-text-muted)]">
                    O{' '}
                    <span className={change >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}>
                      {formatPrice(displayCandle.open)}
                    </span>
                  </span>
                  <span className="text-[var(--tv-text-muted)]">
                    H{' '}
                    <span className={change >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}>
                      {formatPrice(displayCandle.high)}
                    </span>
                  </span>
                  <span className="text-[var(--tv-text-muted)]">
                    L{' '}
                    <span className={change >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}>
                      {formatPrice(displayCandle.low)}
                    </span>
                  </span>
                  <span className="text-[var(--tv-text-muted)]">
                    C{' '}
                    <span className={change >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}>
                      {formatPrice(displayCandle.close)}
                    </span>
                  </span>
                  <span className={change >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'}>
                    {change >= 0 ? '+' : ''}
                    {formatPrice(change)} ({change >= 0 ? '+' : ''}
                    {changePct.toFixed(2)}%)
                  </span>
                </div>
              )}
            </div>

            {/* Volume inline row (TradingView style) */}
            {preferences.showVolume && (
              <div className="pointer-events-auto group/ind flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[11px] bg-[var(--tv-bg)]/50 hover:bg-[var(--tv-panel)]/90 border border-transparent hover:border-[var(--tv-border)] transition-colors backdrop-blur-[2px]">
                <span className="text-[var(--tv-text-muted)]">Vol</span>
                {displayCandle && (
                  <span className="font-mono tabular-nums text-[var(--tv-text)]/80">
                    {displayCandle.volume.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                  </span>
                )}
                <button
                  type="button"
                  onClick={toggleShowVolume}
                  className="opacity-0 group-hover/ind:opacity-100 p-0.5 rounded hover:bg-[var(--tv-panel-hover)] text-[var(--tv-text-muted)] hover:text-[var(--tv-text-strong)] cursor-pointer transition-opacity"
                  title={t.hide}
                >
                  <EyeOff className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Active Indicators stacked rows (semi-transparent, inline Hide/Show & Remove) */}
            {indicators.map((ind) => {
              const paramVals = Object.values(ind.params);
              const label =
                paramVals.length > 0 ? `${ind.type} ${paramVals.join(' ')}` : ind.type;
              return (
                <div
                  key={ind.id}
                  className={`pointer-events-auto group/ind flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[11px] bg-[var(--tv-bg)]/50 hover:bg-[var(--tv-panel)]/90 border border-transparent hover:border-[var(--tv-border)] transition-colors backdrop-blur-[2px] ${
                    ind.visible ? '' : 'opacity-45'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: ind.color }}
                  />
                  <span
                    className={`font-medium ${ind.visible ? '' : 'line-through'}`}
                    style={{ color: ind.visible ? ind.color : 'var(--tv-text-muted)' }}
                  >
                    {label}
                  </span>

                  <div className="flex items-center gap-0.5 ml-1 opacity-0 group-hover/ind:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => updateIndicator(item.symbol, ind.id, { visible: !ind.visible })}
                      className="p-0.5 rounded hover:bg-[var(--tv-panel-hover)] text-[var(--tv-text-muted)] hover:text-[var(--tv-text-strong)] cursor-pointer"
                      title={ind.visible ? t.hide : t.show}
                    >
                      {ind.visible ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeIndicator(item.symbol, ind.id)}
                      className="p-0.5 rounded hover:bg-[var(--tv-panel-hover)] text-[var(--tv-text-muted)] hover:text-[#ef5350] cursor-pointer"
                      title={t.delete}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Drawing tool hint banner (with mobile-friendly tap-to-cancel X) */}
          {(isDrawingTool(activeTool) || activeTool === 'ruler' || activeTool === 'eraser') && (
            <div
              data-ui-overlay="true"
              className="pointer-events-auto absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--tv-panel)]/95 border border-[#2962ff]/50 text-[11px] text-[var(--tv-text)] shadow-lg whitespace-nowrap max-w-[calc(100vw-68px)] overflow-hidden"
            >
              <span className="truncate">
                <strong>{t.tools[activeTool]}</strong> ·{' '}
                {activeTool === 'brush' || activeTool === 'highlighter'
                  ? t.drawingHintDrag
                  : pendingAnchors.length === 0
                    ? t.drawingHintClickFirst
                    : t.drawingHintClickNext}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPendingAnchors([]);
                  setPreviewAnchor(null);
                  setRulerStart(null);
                  setRulerEnd(null);
                  setActiveTool('cursor');
                }}
                className="shrink-0 w-5 h-5 rounded-full bg-[var(--tv-panel-hover)] hover:bg-[#ef5350]/20 hover:text-[#ef5350] flex items-center justify-center cursor-pointer"
                title={t.cancel}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Selected drawing floating properties toolbar */}
          {selectedDrawing && !preferences.hideAllDrawings && (
            <FloatingToolbar drawing={selectedDrawing} symbol={item.symbol} />
          )}

          {/* Synchronized Drawing Canvas Overlay (touch-none & PointerEvents for smooth mobile drawing) */}
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            style={canvasInteractive ? { touchAction: 'none' } : undefined}
            className={`absolute inset-0 z-10 w-full h-full ${
              canvasInteractive
                ? 'pointer-events-auto cursor-crosshair touch-none'
                : 'pointer-events-none'
            }`}
          />
        </div>

        {/* RSI Sub-pane */}
        {hasRSI && (
          <div className="h-[110px] shrink-0 border-t border-[var(--tv-border)] relative">
            <span className="pointer-events-none absolute top-1 left-2 z-10 text-[10px] font-mono text-[#a855f7]">
              RSI (14)
            </span>
            <div ref={rsiContainerRef} className="w-full h-full" />
          </div>
        )}

        {/* Stoch RSI Sub-pane */}
        {hasStochRSI && (
          <div className="h-[110px] shrink-0 border-t border-[var(--tv-border)] relative">
            <span className="pointer-events-none absolute top-1 left-2 z-10 text-[10px] font-mono text-[#2962ff]">
              Stoch RSI (14, 14, 3, 3)
            </span>
            <div ref={stochRsiContainerRef} className="w-full h-full" />
          </div>
        )}

        {/* MACD Sub-pane */}
        {hasMACD && (
          <div className="h-[115px] shrink-0 border-t border-[var(--tv-border)] relative">
            <span className="pointer-events-none absolute top-1 left-2 z-10 text-[10px] font-mono text-[#2962ff]">
              MACD (12, 26, 9)
            </span>
            <div ref={macdContainerRef} className="w-full h-full" />
          </div>
        )}

        {/* ATR Sub-pane */}
        {hasATR && (
          <div className="h-[100px] shrink-0 border-t border-[var(--tv-border)] relative">
            <span className="pointer-events-none absolute top-1 left-2 z-10 text-[10px] font-mono text-[#06b6d4]">
              ATR (14)
            </span>
            <div ref={atrContainerRef} className="w-full h-full" />
          </div>
        )}

        {/* Right-click Context Menu */}
        {ctxMenu && (
          <ChartContextMenu
            x={ctxMenu.x}
            y={ctxMenu.y}
            price={ctxMenu.price}
            drawingId={ctxMenu.drawingId}
            drawingLocked={ctxMenu.drawingLocked}
            onClose={() => setCtxMenu(null)}
            onAddHLine={() =>
              addDrawing(item.symbol, {
                id: `drw_${Date.now()}_hl`,
                tool: 'horizontal_line',
                anchors: [{ time: ctxMenu.time, price: ctxMenu.price }],
                style: { ...DEFAULT_DRAWING_STYLE, color: '#f59e0b', lineWidth: 1 },
                visible: true,
                locked: false,
                visibleTimeframes: ['all'],
                createdAt: Date.now(),
                updatedAt: Date.now(),
              })
            }
            onAddPriceLabel={() =>
              addDrawing(item.symbol, {
                id: `drw_${Date.now()}_pl`,
                tool: 'price_label',
                anchors: [{ time: ctxMenu.time, price: ctxMenu.price }],
                style: { ...DEFAULT_DRAWING_STYLE, color: '#2962ff', fontSize: 12 },
                visible: true,
                locked: false,
                visibleTimeframes: ['all'],
                createdAt: Date.now(),
                updatedAt: Date.now(),
              })
            }
            onAddAlert={() => {
              const lastPrice = candlesRef.current[candlesRef.current.length - 1]?.close ?? ctxMenu.price;
              const direction = ctxMenu.price >= lastPrice ? 'above' : 'below';
              addAlert(item.symbol, {
                id: `alrt_${Date.now()}`,
                symbol: item.symbol,
                price: ctxMenu.price,
                direction,
                triggered: false,
                createdAt: Date.now(),
              });
              showToast(`${t.alertCreated}: ${item.symbol} ${direction === 'above' ? '≥' : '≤'} ${formatPrice(ctxMenu.price)}`);
            }}
            onResetView={() => chartRef.current?.timeScale().fitContent()}
            onScreenshot={() => {
              const chart = chartRef.current;
              if (!chart) return;
              const shot = chart.takeScreenshot();
              const link = document.createElement('a');
              link.download = `${item.symbol}-${preferences.activeTimeframe}.png`;
              link.href = shot.toDataURL('image/png');
              link.click();
              showToast(t.copiedPng);
            }}
            onToggleLock={
              ctxMenu.drawingId
                ? () =>
                    updateDrawing(
                      item.symbol,
                      ctxMenu.drawingId as string,
                      { locked: !ctxMenu.drawingLocked },
                      true
                    )
                : undefined
            }
            onHideDrawing={
              ctxMenu.drawingId
                ? () =>
                    updateDrawing(
                      item.symbol,
                      ctxMenu.drawingId as string,
                      { visible: false },
                      true
                    )
                : undefined
            }
            onDeleteDrawing={
              ctxMenu.drawingId
                ? () => deleteDrawing(item.symbol, ctxMenu.drawingId as string)
                : undefined
            }
          />
        )}
      </div>
    );
  }
);
