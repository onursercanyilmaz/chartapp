import { useEffect, useState, useRef } from 'react';
import { Upload } from 'lucide-react';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

const RANGE_PRESETS = ['1D', '5D', '1M', '3M', '6M', '1Y', 'ALL'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

interface BottomBarProps {
  onSelectRange: (range: RangePreset) => void;
  onUploadCsv: (file: File) => void;
  barsCount: number;
}

export function BottomBar({ onSelectRange, onUploadCsv, barsCount }: BottomBarProps) {
  const t = useT();
  const { preferences, toggleLogScale, toggleAutoScale } = useWorkspaceStore();
  const [clock, setClock] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = now.toLocaleTimeString(
        preferences.language === 'tr' ? 'tr-TR' : 'en-US',
        {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }
      );
      setClock(formatted);
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [preferences.language]);

  return (
    <footer className="h-[30px] shrink-0 flex items-center justify-between px-3 bg-[var(--tv-panel)] border-t border-[var(--tv-border)] text-[11px] select-none z-20">
      {/* Range presets */}
      <div className="flex items-center gap-0.5">
        {RANGE_PRESETS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => onSelectRange(r)}
            className="tv-btn h-5 px-1.5 text-[11px] font-medium"
          >
            {t.dateRangePresets[r]}
          </button>
        ))}

        <div className="w-px h-3.5 bg-[var(--tv-border)] mx-2" />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="tv-btn h-5 px-1.5 text-[11px] text-[var(--tv-text-muted)]"
          title={t.uploadCsv}
        >
          <Upload className="w-3 h-3" />
          <span className="hidden sm:inline">{t.uploadCsv}</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.txt"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadCsv(file);
            e.target.value = '';
          }}
        />
      </div>

      {/* Right side: bar count, clock, scale toggles */}
      <div className="flex items-center gap-2 text-[var(--tv-text-muted)] tabular-nums">
        <span className="hidden md:inline">
          {barsCount} {t.barsLoaded}
        </span>
        <span>{clock} (UTC+3)</span>
        <div className="w-px h-3.5 bg-[var(--tv-border)]" />
        <button
          type="button"
          onClick={toggleLogScale}
          className={`tv-btn h-5 px-1.5 text-[11px] font-medium ${
            preferences.logScale ? 'tv-btn-active' : ''
          }`}
        >
          {t.logScale}
        </button>
        <button
          type="button"
          onClick={toggleAutoScale}
          className={`tv-btn h-5 px-1.5 text-[11px] font-medium ${
            preferences.autoScale ? 'tv-btn-active' : ''
          }`}
        >
          {t.autoScale}
        </button>
      </div>
    </footer>
  );
}
