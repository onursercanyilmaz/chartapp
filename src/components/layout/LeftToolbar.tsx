import { useState, useRef, useEffect } from 'react';
import {
  ArrowRight,
  Brush,
  ChevronRight,
  Circle,
  Crosshair,
  Eraser,
  Eye,
  EyeOff,
  Highlighter,
  Infinity as InfinityIcon,
  Lock,
  Magnet,
  MessageSquare,
  Minus,
  MousePointer2,
  MoveVertical,
  Pin,
  Plus,
  Ruler,
  Sliders,
  Square,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Triangle,
  Type,
  Unlock,
  AlignJustify,
  ArrowUpDown,
  CalendarRange,
  MoveDiagonal,
  ZoomIn,
} from 'lucide-react';
import type { DrawingTool } from '../../types';
import { TOOL_GROUPS } from '../../features/drawings/toolMeta';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

const TOOL_ICONS: Record<DrawingTool, typeof Crosshair> = {
  cursor: Crosshair,
  dot: Circle,
  arrow_cursor: MousePointer2,
  eraser: Eraser,
  trend_line: MoveDiagonal,
  ray: ArrowRight,
  info_line: Sliders,
  extended_line: InfinityIcon,
  trend_angle: MoveDiagonal,
  horizontal_line: Minus,
  horizontal_ray: ArrowRight,
  vertical_line: MoveVertical,
  cross_line: Plus,
  parallel_channel: AlignJustify,
  regression_trend: TrendingUp,
  fib_retracement: AlignJustify,
  fib_extension: AlignJustify,
  fib_channel: AlignJustify,
  brush: Brush,
  highlighter: Highlighter,
  rectangle: Square,
  ellipse: Circle,
  triangle: Triangle,
  arc: TrendingUp,
  text: Type,
  callout: MessageSquare,
  price_label: Tag,
  long_position: TrendingUp,
  short_position: TrendingDown,
  price_range: ArrowUpDown,
  date_range: CalendarRange,
  date_price_range: Square,
  ruler: Ruler,
};

interface LeftToolbarProps {
  onZoomIn: () => void;
}

export function LeftToolbar({ onZoomIn }: LeftToolbarProps) {
  const t = useT();
  const {
    activeTool,
    setActiveTool,
    preferences,
    cycleMagnetMode,
    toggleStayInDrawingMode,
    toggleLockAllDrawings,
    toggleHideAllDrawings,
    clearDrawingsForSymbol,
    drawingsBySymbol,
    showToast,
  } = useWorkspaceStore();

  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState<{ top: number; left: number }>({ top: 0, left: 48 });
  const [groupLastTool, setGroupLastTool] = useState<Record<string, DrawingTool>>({
    cursors: 'cursor',
    trend: 'trend_line',
    fib: 'fib_retracement',
    shapes: 'rectangle',
    annotation: 'text',
    prediction: 'long_position',
  });

  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleGroupMenu = (groupKey: string, el: Element) => {
    if (openGroup === groupKey) {
      setOpenGroup(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setFlyoutPos({
      left: rect.right + 4,
      top: Math.max(8, Math.min(rect.top, window.innerHeight - 360)),
    });
    setOpenGroup(groupKey);
  };

  const handleSelectTool = (groupKey: string, tool: DrawingTool) => {
    setGroupLastTool((prev) => ({ ...prev, [groupKey]: tool }));
    setActiveTool(tool);
    setOpenGroup(null);
  };

  const activeDrawingsCount = (drawingsBySymbol[preferences.activeSymbol] ?? []).length;

  const handleClearAll = () => {
    if (activeDrawingsCount === 0) return;
    if (window.confirm(t.clearConfirm)) {
      clearDrawingsForSymbol(preferences.activeSymbol);
      showToast(`${preferences.activeSymbol}: ${t.clearSymbolDrawings}`);
    }
  };

  return (
    <aside
      ref={barRef}
      className="w-[46px] shrink-0 flex flex-col items-center py-1.5 gap-0.5 bg-[var(--tv-panel)] border-r border-[var(--tv-border)] select-none z-30 overflow-y-auto"
    >
      {/* Drawing tool groups */}
      {TOOL_GROUPS.map((group) => {
        const currentTool = groupLastTool[group.key] ?? group.tools[0];
        const Icon = TOOL_ICONS[currentTool] ?? Crosshair;
        const isGroupActive = group.tools.includes(activeTool);

        return (
          <div key={group.key} className="relative group/item w-full flex justify-center">
            <button
              type="button"
              onClick={(e) => {
                if (isGroupActive || openGroup === group.key) {
                  toggleGroupMenu(group.key, e.currentTarget);
                } else {
                  setActiveTool(currentTool);
                }
              }}
              className={`tv-btn relative w-[34px] h-[34px] ${
                isGroupActive ? 'tv-btn-active' : ''
              }`}
              title={`${t.toolGroups[group.key]} — ${t.tools[currentTool]}`}
            >
              <Icon className="w-[17px] h-[17px]" />
              <ChevronRight
                className="w-2.5 h-2.5 absolute right-0.5 bottom-0.5 opacity-60"
                onClick={(e) => {
                  e.stopPropagation();
                  const btn = e.currentTarget.closest('button') ?? e.currentTarget;
                  toggleGroupMenu(group.key, btn);
                }}
              />
            </button>

            {/* Fixed-position flyout menu so overflow-y-auto NEVER clips it */}
            {openGroup === group.key && (
              <div
                style={{ left: flyoutPos.left, top: flyoutPos.top }}
                className="fixed w-56 max-h-[80vh] overflow-y-auto rounded-md bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl py-1 z-50"
              >
                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--tv-text-muted)]">
                  {t.toolGroups[group.key]}
                </div>
                {group.tools.map((tool) => {
                  const ToolIcon = TOOL_ICONS[tool] ?? Crosshair;
                  const isActive = activeTool === tool;
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => handleSelectTool(group.key, tool)}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-[12px] text-left cursor-pointer ${
                        isActive
                          ? 'bg-[#2962ff]/20 text-[#2962ff] font-medium'
                          : 'text-[var(--tv-text)] hover:bg-[var(--tv-panel-hover)]'
                      }`}
                    >
                      <ToolIcon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{t.tools[tool]}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <div className="w-6 h-px bg-[var(--tv-border)] my-1.5" />

      {/* Regression Trend quick button */}
      <button
        type="button"
        onClick={() =>
          setActiveTool(activeTool === 'regression_trend' ? 'cursor' : 'regression_trend')
        }
        className={`tv-btn w-[34px] h-[34px] ${activeTool === 'regression_trend' ? 'tv-btn-active' : ''}`}
        title={t.tools.regression_trend}
      >
        <TrendingUp className="w-[16px] h-[16px]" />
      </button>

      {/* Parallel Channel quick button */}
      <button
        type="button"
        onClick={() =>
          setActiveTool(activeTool === 'parallel_channel' ? 'cursor' : 'parallel_channel')
        }
        className={`tv-btn w-[34px] h-[34px] ${activeTool === 'parallel_channel' ? 'tv-btn-active' : ''}`}
        title={t.tools.parallel_channel}
      >
        <AlignJustify className="w-[16px] h-[16px]" />
      </button>

      {/* Horizontal Line quick button */}
      <button
        type="button"
        onClick={() =>
          setActiveTool(activeTool === 'horizontal_line' ? 'cursor' : 'horizontal_line')
        }
        className={`tv-btn w-[34px] h-[34px] ${activeTool === 'horizontal_line' ? 'tv-btn-active' : ''}`}
        title={t.tools.horizontal_line}
      >
        <Minus className="w-[16px] h-[16px]" />
      </button>

      {/* Price Range quick button */}
      <button
        type="button"
        onClick={() => setActiveTool(activeTool === 'price_range' ? 'cursor' : 'price_range')}
        className={`tv-btn w-[34px] h-[34px] ${activeTool === 'price_range' ? 'tv-btn-active' : ''}`}
        title={t.tools.price_range}
      >
        <ArrowUpDown className="w-[16px] h-[16px]" />
      </button>

      {/* Date Range quick button */}
      <button
        type="button"
        onClick={() => setActiveTool(activeTool === 'date_range' ? 'cursor' : 'date_range')}
        className={`tv-btn w-[34px] h-[34px] ${activeTool === 'date_range' ? 'tv-btn-active' : ''}`}
        title={t.tools.date_range}
      >
        <CalendarRange className="w-[16px] h-[16px]" />
      </button>

      {/* Ruler */}
      <button
        type="button"
        onClick={() => setActiveTool(activeTool === 'ruler' ? 'cursor' : 'ruler')}
        className={`tv-btn w-[34px] h-[34px] ${activeTool === 'ruler' ? 'tv-btn-active' : ''}`}
        title={t.tools.ruler}
      >
        <Ruler className="w-[17px] h-[17px]" />
      </button>

      {/* Zoom In */}
      <button
        type="button"
        onClick={onZoomIn}
        className="tv-btn w-[34px] h-[34px]"
        title={t.zoomIn}
      >
        <ZoomIn className="w-[17px] h-[17px]" />
      </button>

      <div className="w-6 h-px bg-[var(--tv-border)] my-1.5" />

      {/* Magnet Mode */}
      <button
        type="button"
        onClick={cycleMagnetMode}
        className={`tv-btn relative w-[34px] h-[34px] ${
          preferences.magnetMode !== 'off' ? 'tv-btn-active' : ''
        }`}
        title={
          preferences.magnetMode === 'off'
            ? t.magnetOff
            : preferences.magnetMode === 'weak'
              ? t.magnetWeak
              : t.magnetStrong
        }
      >
        <Magnet className="w-[17px] h-[17px]" />
        {preferences.magnetMode === 'strong' && (
          <span className="absolute right-1 top-1 w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
        )}
      </button>

      {/* Stay in Drawing Mode */}
      <button
        type="button"
        onClick={toggleStayInDrawingMode}
        className={`tv-btn w-[34px] h-[34px] ${
          preferences.stayInDrawingMode ? 'tv-btn-active' : ''
        }`}
        title={t.stayInDrawingMode}
      >
        <Pin className="w-[17px] h-[17px]" />
      </button>

      {/* Lock All */}
      <button
        type="button"
        onClick={toggleLockAllDrawings}
        className={`tv-btn w-[34px] h-[34px] ${
          preferences.lockAllDrawings ? 'tv-btn-active' : ''
        }`}
        title={t.lockAllDrawings}
      >
        {preferences.lockAllDrawings ? (
          <Lock className="w-[17px] h-[17px]" />
        ) : (
          <Unlock className="w-[17px] h-[17px]" />
        )}
      </button>

      {/* Hide All */}
      <button
        type="button"
        onClick={toggleHideAllDrawings}
        className={`tv-btn w-[34px] h-[34px] ${
          preferences.hideAllDrawings ? 'tv-btn-active' : ''
        }`}
        title={t.hideAllDrawings}
      >
        {preferences.hideAllDrawings ? (
          <EyeOff className="w-[17px] h-[17px]" />
        ) : (
          <Eye className="w-[17px] h-[17px]" />
        )}
      </button>

      <div className="flex-1" />

      {/* Clear all drawings for current symbol */}
      <button
        type="button"
        onClick={handleClearAll}
        disabled={activeDrawingsCount === 0}
        className={`tv-btn w-[34px] h-[34px] hover:!text-[#ef5350] ${
          activeDrawingsCount === 0 ? 'opacity-35 pointer-events-none' : ''
        }`}
        title={`${t.clearSymbolDrawings} (${activeDrawingsCount})`}
      >
        <Trash2 className="w-[16px] h-[16px]" />
      </button>
    </aside>
  );
}
