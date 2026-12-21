import { useState } from 'react';
import { Eye, EyeOff, Layers, Plus, Trash2, X } from 'lucide-react';
import type { IndicatorType } from '../../types';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

interface IndicatorPreset {
  type: IndicatorType;
  params: Record<string, number>;
  color: string;
  secondaryColor?: string;
}

const OVERLAY_PRESETS: IndicatorPreset[] = [
  { type: 'SMA', params: { period: 20 }, color: '#f59e0b' },
  { type: 'SMA', params: { period: 50 }, color: '#3b82f6' },
  { type: 'SMA', params: { period: 200 }, color: '#ef5350' },
  { type: 'EMA', params: { period: 20 }, color: '#26a69a' },
  { type: 'EMA', params: { period: 50 }, color: '#2962ff' },
  { type: 'EMA', params: { period: 100 }, color: '#f59e0b' },
  { type: 'EMA', params: { period: 200 }, color: '#ef5350' },
  { type: 'BB', params: { period: 20, stdDev: 2 }, color: '#06b6d4', secondaryColor: '#787b86' },
  { type: 'VWAP', params: {}, color: '#e879f9' },
  {
    type: 'ICHIMOKU',
    params: { conversion: 9, base: 26, spanB: 52, displacement: 26 },
    color: '#2962ff',
    secondaryColor: '#ef5350',
  },
];

const OSCILLATOR_PRESETS: IndicatorPreset[] = [
  { type: 'RSI', params: { period: 14 }, color: '#a855f7' },
  { type: 'STOCH_RSI', params: { rsiPeriod: 14, stochPeriod: 14, smoothK: 3, smoothD: 3 }, color: '#2962ff', secondaryColor: '#f97316' },
  { type: 'MACD', params: { fast: 12, slow: 26, signal: 9 }, color: '#2962ff', secondaryColor: '#f59e0b' },
  { type: 'ATR', params: { period: 14 }, color: '#06b6d4' },
];

const MULTI_EMA_RIBBON: Array<{ period: number; color: string }> = [
  { period: 20, color: '#26a69a' },
  { period: 50, color: '#2962ff' },
  { period: 100, color: '#f59e0b' },
  { period: 200, color: '#ef5350' },
];

const CUSTOM_COLORS = ['#26a69a', '#2962ff', '#f59e0b', '#ef5350', '#a855f7', '#06b6d4', '#e879f9'];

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

  const [customType, setCustomType] = useState<'EMA' | 'SMA' | 'RSI'>('EMA');
  const [customPeriod, setCustomPeriod] = useState(55);
  const [customColor, setCustomColor] = useState(CUSTOM_COLORS[2]);

  const sym = preferences.activeSymbol;
  const activeList = indicatorsBySymbol[sym] ?? [];

  const handleAddPreset = (preset: IndicatorPreset) => {
    addIndicator(sym, {
      id: `ind_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: preset.type,
      params: { ...preset.params },
      color: preset.color,
      secondaryColor: preset.secondaryColor,
      visible: true,
    });
  };

  const handleAddMultiEma = () => {
    MULTI_EMA_RIBBON.forEach((item, idx) => {
      const exists = activeList.some(
        (a) => a.type === 'EMA' && a.params.period === item.period
      );
      if (exists) return;
      addIndicator(sym, {
        id: `ind_ema_${item.period}_${Date.now()}_${idx}`,
        type: 'EMA',
        params: { period: item.period },
        color: item.color,
        visible: true,
      });
    });
  };

  const handleAddCustom = () => {
    const p = Math.max(2, Math.min(500, Math.round(customPeriod) || 20));
    addIndicator(sym, {
      id: `ind_${customType.toLowerCase()}_${p}_${Date.now()}`,
      type: customType,
      params: { period: p },
      color: customColor,
      visible: true,
    });
  };

  const formatParams = (params: Record<string, number>) => {
    const vals = Object.values(params);
    return vals.length > 0 ? `(${vals.join(', ')})` : '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] mx-4 rounded-lg bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl overflow-hidden"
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

        <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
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

          {/* One-click Multi-EMA Ribbon (20 / 50 / 100 / 200) */}
          <button
            type="button"
            onClick={handleAddMultiEma}
            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md border border-[#2962ff]/40 bg-[#2962ff]/10 hover:bg-[#2962ff]/18 text-left cursor-pointer"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-[#2962ff]">
                <Layers className="w-4 h-4 shrink-0" />
                <span>{t.multiEmaPreset}</span>
              </div>
              <div className="text-[11px] text-[var(--tv-text-muted)] mt-0.5 flex items-center gap-2">
                <span>{t.multiEmaDesc}</span>
                <span className="inline-flex items-center gap-1">
                  {MULTI_EMA_RIBBON.map((r) => (
                    <span
                      key={r.period}
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: r.color }}
                    />
                  ))}
                </span>
              </div>
            </div>
            <Plus className="w-4 h-4 text-[#2962ff] shrink-0" />
          </button>

          {/* Custom Period Adder */}
          <div className="rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] p-2.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[var(--tv-text-muted)] mr-1">
              {t.customPeriod}:
            </span>
            <select
              value={customType}
              onChange={(e) => setCustomType(e.target.value as 'EMA' | 'SMA' | 'RSI')}
              className="h-7 px-2 rounded bg-[var(--tv-panel)] border border-[var(--tv-border)] text-[12px]"
            >
              <option value="EMA">EMA</option>
              <option value="SMA">SMA</option>
              <option value="RSI">RSI</option>
            </select>
            <input
              type="number"
              min={2}
              max={500}
              value={customPeriod}
              onChange={(e) => setCustomPeriod(Number(e.target.value))}
              className="h-7 w-16 px-2 rounded bg-[var(--tv-panel)] border border-[var(--tv-border)] text-[12px] font-mono"
            />
            <div className="flex items-center gap-1">
              {CUSTOM_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCustomColor(c)}
                  className={`w-4 h-4 rounded-full cursor-pointer border ${
                    customColor === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddCustom}
              className="ml-auto h-7 px-2.5 rounded bg-[#2962ff] text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addIndicator}
            </button>
          </div>

          {/* Active indicators */}
          {activeList.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--tv-text-muted)]">
                {t.activeIndicators} ({activeList.length})
              </div>
              {activeList.map((ind) => (
                <div
                  key={ind.id}
                  className="flex items-center justify-between rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] px-3 py-1.5 text-[12px]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: ind.color }}
                    />
                    <span className="font-medium">
                      {ind.type} {formatParams(ind.params)}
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

          {/* Chart Overlays */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--tv-text-muted)]">
              {t.overlayIndicators}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {OVERLAY_PRESETS.map((preset, idx) => (
                <button
                  key={`${preset.type}-${idx}`}
                  type="button"
                  onClick={() => handleAddPreset(preset)}
                  className="flex items-center justify-between px-3 py-2 rounded border border-[var(--tv-border)] hover:bg-[var(--tv-panel-hover)] text-[12px] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.color }}
                    />
                    <span className="truncate">
                      {preset.type} {formatParams(preset.params)}
                    </span>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-[#2962ff] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Sub-pane Oscillators */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--tv-text-muted)]">
              {t.oscillatorIndicators}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {OSCILLATOR_PRESETS.map((preset, idx) => (
                <button
                  key={`${preset.type}-${idx}`}
                  type="button"
                  onClick={() => handleAddPreset(preset)}
                  className="flex items-center justify-between px-3 py-2 rounded border border-[var(--tv-border)] hover:bg-[var(--tv-panel-hover)] text-[12px] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.color }}
                    />
                    <span className="truncate">
                      {t.indicatorNames[preset.type]}
                    </span>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-[#2962ff] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
