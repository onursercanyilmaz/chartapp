import { useEffect } from 'react';
import {
  Bell,
  Camera,
  EyeOff,
  Lock,
  Minus,
  RotateCcw,
  Tag,
  Trash2,
  Unlock,
} from 'lucide-react';
import { formatPrice } from '../../features/market/marketService';
import { useT } from '../../store/workspaceStore';

interface ChartContextMenuProps {
  x: number;
  y: number;
  price: number;
  drawingId: string | null;
  drawingLocked?: boolean;
  onClose: () => void;
  onAddHLine: () => void;
  onAddPriceLabel: () => void;
  onAddAlert: () => void;
  onResetView: () => void;
  onScreenshot: () => void;
  onToggleLock?: () => void;
  onHideDrawing?: () => void;
  onDeleteDrawing?: () => void;
}

export function ChartContextMenu({
  x,
  y,
  price,
  drawingId,
  drawingLocked,
  onClose,
  onAddHLine,
  onAddPriceLabel,
  onAddAlert,
  onResetView,
  onScreenshot,
  onToggleLock,
  onHideDrawing,
  onDeleteDrawing,
}: ChartContextMenuProps) {
  const t = useT();

  useEffect(() => {
    const handleClick = () => onClose();
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  const style = {
    left: Math.min(x, window.innerWidth - 230),
    top: Math.min(y, window.innerHeight - 260),
  };

  return (
    <div
      data-ui-overlay="true"
      style={style}
      onMouseDown={(e) => e.stopPropagation()}
      className="fixed z-50 w-56 rounded-md bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl py-1 text-[12px] select-none"
    >
      <div className="px-3 py-1 text-[10px] font-mono text-[var(--tv-text-muted)] border-b border-[var(--tv-border)]/60">
        {formatPrice(price)}
      </div>

      <button
        type="button"
        onClick={() => {
          onAddHLine();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left cursor-pointer"
      >
        <Minus className="w-3.5 h-3.5 text-[#f59e0b]" />
        <span>{t.ctxAddHLine}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onAddPriceLabel();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left cursor-pointer"
      >
        <Tag className="w-3.5 h-3.5 text-[#2962ff]" />
        <span>{t.ctxAddPriceLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onAddAlert();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left cursor-pointer"
      >
        <Bell className="w-3.5 h-3.5 text-[#26a69a]" />
        <span>{t.ctxAddAlert}</span>
      </button>

      {drawingId && (
        <>
          <div className="my-1 h-px bg-[var(--tv-border)]" />
          <button
            type="button"
            onClick={() => {
              onToggleLock?.();
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left cursor-pointer"
          >
            {drawingLocked ? (
              <Unlock className="w-3.5 h-3.5 text-[#f59e0b]" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-[var(--tv-text-muted)]" />
            )}
            <span>{drawingLocked ? t.ctxUnlock : t.ctxLock}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onHideDrawing?.();
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5 text-[var(--tv-text-muted)]" />
            <span>{t.ctxHide}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onDeleteDrawing?.();
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left text-[#ef5350] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.ctxDelete}</span>
          </button>
        </>
      )}

      <div className="my-1 h-px bg-[var(--tv-border)]" />

      <button
        type="button"
        onClick={() => {
          onResetView();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5 text-[var(--tv-text-muted)]" />
        <span>{t.ctxResetView}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onScreenshot();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[var(--tv-panel-hover)] text-left cursor-pointer"
      >
        <Camera className="w-3.5 h-3.5 text-[var(--tv-text-muted)]" />
        <span>{t.screenshot}</span>
      </button>
    </div>
  );
}
