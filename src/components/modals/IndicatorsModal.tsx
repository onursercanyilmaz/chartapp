import { Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import type { IndicatorType } from '../../types';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

const AVAILABLE_INDICATORS: Array<{
  type: IndicatorType;
  params: Record<string, number>;
  color: string;
  secondaryColor?: string;
}> = [
  { type: 'SMA', params: { period: 20 }, color: '#f59e0b' },
  { type: 'EMA', params: { period: 50 }, color: '#2962ff' },
  { type: 'EMA', params: { period: 200 }, color: '#ef5350' },
  { type: 'BB', params: { period: 20, stdDev: 2 }, color: '#06b6d4', secondaryColor: '#787b86' },
  { type: 'RSI', params: { period: 14 }, color: '#a855f7' },
  { type: 'MACD', params: { fast: 12, slow: 26, signal: 9 }, color: '#2962ff' },
];

interface IndicatorsModalProps {
  onClose: () => void;
}

export function IndicatorsModal({ onClose }: IndicatorsModalProps) {
  const t = useT();
  const {
    preferences,
    indicatorsBySymbol,
    addIndicator,
    updateIndicator,
    removeIndicator,
    toggleShowVolume,
  } = useWorkspaceStore();

  const sym = preferences.activeSymbol;
  const activeList = indicatorsBySymbol[sym] ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] mx-4 rounded-lg bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--tv-border)]">
          <h2 className="text-[14px] font-semibold text-[var(--tv-text-strong)]">
            {t.indicatorsTitle} · {sym}
          </h2>
          <button type="button" onClick={onClose} className="tv-btn h-7 w-7">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Volume toggle */}
          <div className="flex items-center justify-between rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] px-3 py-2">
            <span className="text-[12px] font-medium">{t.indicatorNames.VOLUME}</span>
            <button
              type="button"
              onClick={toggleShowVolume}
              className={`h-6 px-2.5 rounded text-[11px] font-medium cursor-pointer ${
                preferences.showVolume
                  ? 'bg-[#26a69a]/20 text-[#26a69a]'
                  : 'bg-[var(--tv-panel-hover)] text-[var(--tv-text-muted)]'
              }`}
            >
              {preferences.showVolume ? t.show : t.hide}
            </button>
          </div>

          {/* Active indicators */}
          {activeList.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--tv-text-muted)]">
                {t.activeIndicators}
              </div>
              {activeList.map((ind) => (
                <div
                  key={ind.id}
                  className="flex items-center justify-between rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] px-3 py-2 text-[12px]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: ind.color }}
                    />
                    <span className="font-medium">
                      {ind.type} ({Object.values(ind.params).join(', ')})
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateIndicator(sym, ind.id, { visible: !ind.visible })}
                      className="tv-btn h-6 w-6"
                      title={ind.visible ? t.hide : t.show}
                    >
                      {ind.visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeIndicator(sym, ind.id)}
                      className="tv-btn h-6 w-6 hover:!text-[#ef5350]"
                      title={t.delete}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Available indicators */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--tv-text-muted)]">
              {t.addIndicator}
            </div>
            {AVAILABLE_INDICATORS.map((preset, idx) => (
              <button
                key={`${preset.type}-${idx}`}
                type="button"
                onClick={() =>
                  addIndicator(sym, {
                    id: `ind_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                    type: preset.type,
                    params: { ...preset.params },
                    color: preset.color,
                    secondaryColor: preset.secondaryColor,
                    visible: true,
                  })
                }
                className="w-full flex items-center justify-between px-3 py-2 rounded border border-[var(--tv-border)] hover:bg-[var(--tv-panel-hover)] text-[12px] cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: preset.color }}
                  />
                  <span>
                    {t.indicatorNames[preset.type]} — {Object.values(preset.params).join(', ')}
                  </span>
                </div>
                <Plus className="w-3.5 h-3.5 text-[#2962ff]" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
