import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import type { DrawingObject, LineStyle } from '../../types';
import { QUICK_COLORS } from '../../features/drawings/toolMeta';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

interface FloatingToolbarProps {
  drawing: DrawingObject;
  symbol: string;
}

export function FloatingToolbar({ drawing, symbol }: FloatingToolbarProps) {
  const t = useT();
  const { updateDrawing, updateDrawingStyle, deleteDrawing, preferences } =
    useWorkspaceStore();
  const [showColors, setShowColors] = useState(false);
  const [colorPos, setColorPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [editingText, setEditingText] = useState(false);
  const [textPos, setTextPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [textDraft, setTextDraft] = useState(drawing.text ?? '');

  const isTextTool = ['text', 'callout', 'price_label'].includes(drawing.tool);
  const isAllTf = drawing.visibleTimeframes.includes('all');

  const lineStyles: Array<{ id: LineStyle; label: string }> = [
    { id: 'solid', label: '—' },
    { id: 'dashed', label: '- -' },
    { id: 'dotted', label: '···' },
  ];

  const handleSaveText = () => {
    updateDrawing(symbol, drawing.id, { text: textDraft }, true);
    setEditingText(false);
  };

  return (
    <div
      data-ui-overlay="true"
      className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2 py-1 max-w-[calc(100vw-60px)] flex-wrap justify-center rounded-md bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-xl select-none"
    >
      {/* Tool name badge */}
      <span className="shrink-0 text-[11px] font-medium text-[var(--tv-text-muted)] pr-1.5 mr-0.5 border-r border-[var(--tv-border)] hidden sm:inline">
        {t.tools[drawing.tool]}
      </span>

      {/* Color picker */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={(e) => {
            if (!showColors) {
              const r = e.currentTarget.getBoundingClientRect();
              setColorPos({
                top: r.bottom + 6,
                left: Math.max(8, Math.min(r.left, window.innerWidth - 160)),
              });
            }
            setShowColors((v) => !v);
            setEditingText(false);
          }}
          className="tv-btn h-7 px-1.5"
          title={t.color}
        >
          <span
            className="w-4 h-4 rounded-sm border border-white/20"
            style={{ backgroundColor: drawing.style.color }}
          />
        </button>
        {showColors && (
          <div
            data-ui-overlay="true"
            style={{ top: colorPos.top, left: colorPos.left }}
            className="fixed p-2 rounded-md bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl grid grid-cols-5 gap-1.5 z-50"
          >
            {QUICK_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  updateDrawingStyle(symbol, drawing.id, { color: c, fillColor: c });
                  setShowColors(false);
                }}
                className={`w-5 h-5 rounded-sm border cursor-pointer ${
                  drawing.style.color === c ? 'border-white scale-110' : 'border-white/15'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Line width */}
      <select
        value={drawing.style.lineWidth}
        onChange={(e) =>
          updateDrawingStyle(symbol, drawing.id, { lineWidth: Number(e.target.value) })
        }
        className="shrink-0 h-7 px-1.5 rounded bg-[var(--tv-input)] border border-[var(--tv-border)] text-[11px] text-[var(--tv-text)] cursor-pointer"
        title={t.lineWidth}
      >
        {[1, 2, 3, 4, 6].map((w) => (
          <option key={w} value={w}>
            {w}px
          </option>
        ))}
      </select>

      {/* Line style */}
      <div className="flex items-center border border-[var(--tv-border)] rounded overflow-hidden">
        {lineStyles.map((ls) => (
          <button
            key={ls.id}
            type="button"
            onClick={() => updateDrawingStyle(symbol, drawing.id, { lineStyle: ls.id })}
            className={`h-7 px-1.5 text-[11px] font-mono cursor-pointer ${
              drawing.style.lineStyle === ls.id
                ? 'bg-[#2962ff]/25 text-[#2962ff]'
                : 'text-[var(--tv-text-muted)] hover:bg-[var(--tv-panel-hover)]'
            }`}
            title={t[ls.id]}
          >
            {ls.label}
          </button>
        ))}
      </div>

      {/* Text edit */}
      {isTextTool && (
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={(e) => {
              if (!editingText) {
                const r = e.currentTarget.getBoundingClientRect();
                setTextPos({
                  top: r.bottom + 6,
                  left: Math.max(8, Math.min(r.left, window.innerWidth - 232)),
                });
              }
              setTextDraft(drawing.text ?? '');
              setEditingText((v) => !v);
              setShowColors(false);
            }}
            className="tv-btn h-7 w-7"
            title={t.editText}
          >
            <Type className="w-3.5 h-3.5" />
          </button>
          {editingText && (
            <div
              data-ui-overlay="true"
              style={{ top: textPos.top, left: textPos.left }}
              className="fixed p-2 w-56 rounded-md bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl flex flex-col gap-1.5 z-50"
            >
              <input
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveText();
                  if (e.key === 'Escape') setEditingText(false);
                }}
                placeholder={t.enterText}
                autoFocus
                className="px-2 py-1 text-[12px] rounded bg-[var(--tv-input)] border border-[var(--tv-border)] text-[var(--tv-text)] focus:outline-none focus:border-[#2962ff]"
              />
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setEditingText(false)}
                  className="px-2 py-0.5 text-[11px] rounded hover:bg-[var(--tv-panel-hover)] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleSaveText}
                  className="px-2 py-0.5 text-[11px] rounded bg-[#2962ff] text-white cursor-pointer"
                >
                  {t.save}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Timeframe visibility toggle */}
      <button
        type="button"
        onClick={() =>
          updateDrawing(
            symbol,
            drawing.id,
            {
              visibleTimeframes: isAllTf ? [preferences.activeTimeframe] : ['all'],
            },
            true
          )
        }
        className="tv-btn h-7 px-1.5 text-[11px]"
        title={isAllTf ? t.showAllTimeframes : t.currentTimeframeOnly}
      >
        {isAllTf ? 'ALL TF' : preferences.activeTimeframe}
      </button>

      <div className="w-px h-4 bg-[var(--tv-border)] mx-0.5" />

      {/* Lock */}
      <button
        type="button"
        onClick={() => updateDrawing(symbol, drawing.id, { locked: !drawing.locked }, true)}
        className={`tv-btn h-7 w-7 ${drawing.locked ? 'text-[#f59e0b]' : ''}`}
        title={drawing.locked ? t.unlock : t.lock}
      >
        {drawing.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
      </button>

      {/* Visibility */}
      <button
        type="button"
        onClick={() => updateDrawing(symbol, drawing.id, { visible: !drawing.visible }, true)}
        className="tv-btn h-7 w-7"
        title={drawing.visible ? t.hide : t.show}
      >
        {drawing.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
      </button>

      {/* Delete */}
      <button
        type="button"
        onClick={() => deleteDrawing(symbol, drawing.id)}
        className="tv-btn h-7 w-7 hover:!text-[#ef5350]"
        title={t.delete}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
