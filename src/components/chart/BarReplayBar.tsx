import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { useT } from '../../store/workspaceStore';

interface BarReplayBarProps {
  index: number;
  total: number;
  playing: boolean;
  speed: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onCycleSpeed: () => void;
  onExit: () => void;
}

export function BarReplayBar({
  index,
  total,
  playing,
  speed,
  onTogglePlay,
  onPrev,
  onNext,
  onCycleSpeed,
  onExit,
}: BarReplayBarProps) {
  const t = useT();

  return (
    <div
      data-ui-overlay="true"
      className="fixed bottom-12 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--tv-panel)] border border-[#2962ff]/50 shadow-2xl select-none"
    >
      <span className="text-[11px] font-semibold text-[#2962ff] pr-1.5 border-r border-[var(--tv-border)]">
        {t.barReplay}
      </span>

      <button
        type="button"
        onClick={onPrev}
        disabled={index <= 1}
        className="tv-btn h-7 w-7 disabled:opacity-35"
        title={t.replayPrev}
      >
        <SkipBack className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={onTogglePlay}
        className="h-7 w-7 rounded-full bg-[#2962ff] hover:bg-[#1e53e5] text-white flex items-center justify-center cursor-pointer"
        title={playing ? t.replayPause : t.replayPlay}
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>

      <button
        type="button"
        onClick={onNext}
        disabled={index >= total}
        className="tv-btn h-7 w-7 disabled:opacity-35"
        title={t.replayNext}
      >
        <SkipForward className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={onCycleSpeed}
        className="tv-btn h-6 px-2 text-[11px] font-mono font-semibold"
      >
        {speed}x
      </button>

      <span className="text-[11px] font-mono tabular-nums text-[var(--tv-text-muted)] px-1">
        {index} / {total}
      </span>

      <div className="w-px h-4 bg-[var(--tv-border)]" />

      <button
        type="button"
        onClick={onExit}
        className="tv-btn h-6 px-2 text-[11px] hover:!text-[#ef5350]"
        title={t.replayExit}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
