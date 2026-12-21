import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { WorkspaceData } from '../../types';
import { downloadWorkspaceJson } from '../../features/storage/localStorage';
import {
  getWorkspaceStats,
  validateWorkspaceJson,
} from '../../features/storage/schema';
import { useT, useWorkspaceStore } from '../../store/workspaceStore';

interface BackupModalProps {
  onClose: () => void;
}

export function BackupModal({ onClose }: BackupModalProps) {
  const t = useT();
  const { getSnapshot, importWorkspace, resetWorkspace, showToast } = useWorkspaceStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const [pendingImport, setPendingImport] = useState<WorkspaceData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const currentStats = getWorkspaceStats(getSnapshot());
  const previewStats = pendingImport ? getWorkspaceStats(pendingImport) : null;

  const handleExport = () => {
    downloadWorkspaceJson(getSnapshot());
    setSuccessMsg(t.exportJson);
    showToast(t.exportJson);
  };

  const handleFileChange = async (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateWorkspaceJson(parsed);
      if (!validated) {
        setErrorMsg(t.importError);
        setPendingImport(null);
        return;
      }
      setPendingImport(validated);
    } catch {
      setErrorMsg(t.importError);
      setPendingImport(null);
    }
  };

  const applyImport = (mode: 'merge' | 'replace') => {
    if (!pendingImport) return;
    importWorkspace(pendingImport, mode);
    setPendingImport(null);
    setSuccessMsg(t.importSuccess);
    showToast(t.importSuccess);
  };

  const handleReset = () => {
    if (window.confirm(t.resetWorkspaceConfirm)) {
      resetWorkspace();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] mx-4 rounded-lg bg-[var(--tv-panel)] border border-[var(--tv-border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--tv-border)]">
          <h2 className="text-[14px] font-semibold text-[var(--tv-text-strong)]">
            {t.backupModalTitle}
          </h2>
          <button type="button" onClick={onClose} className="tv-btn h-7 w-7">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-[12px] leading-relaxed text-[var(--tv-text-muted)]">
            {t.backupModalDesc}
          </p>

          {/* Current workspace stats */}
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] p-2.5 text-center">
              <div className="text-[16px] font-semibold font-mono text-[var(--tv-text-strong)]">
                {currentStats.watchlistCount}
              </div>
              <div className="text-[10px] text-[var(--tv-text-muted)] mt-0.5">
                {t.watchlistCount}
              </div>
            </div>
            <div className="rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] p-2.5 text-center">
              <div className="text-[16px] font-semibold font-mono text-[#2962ff]">
                {currentStats.totalDrawings}
              </div>
              <div className="text-[10px] text-[var(--tv-text-muted)] mt-0.5">
                {t.drawingsCount}
              </div>
            </div>
            <div className="rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] p-2.5 text-center">
              <div className="text-[16px] font-semibold font-mono text-[#26a69a]">
                {currentStats.symbolsCount}
              </div>
              <div className="text-[10px] text-[var(--tv-text-muted)] mt-0.5">
                {t.symbolsCount}
              </div>
            </div>
            <div className="rounded bg-[var(--tv-bg)] border border-[var(--tv-border)] p-2.5 text-center">
              <div className="text-[16px] font-semibold font-mono text-[#f59e0b]">
                {currentStats.notesCount}
              </div>
              <div className="text-[10px] text-[var(--tv-text-muted)] mt-0.5">
                {t.notesCount}
              </div>
            </div>
          </div>

          {/* Export Section */}
          <div className="rounded-md border border-[var(--tv-border)] bg-[var(--tv-bg)] p-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-semibold text-[var(--tv-text-strong)]">
                {t.exportJson}
              </div>
              <div className="text-[11px] text-[var(--tv-text-muted)]">{t.exportDesc}</div>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="shrink-0 h-8 px-3 rounded bg-[#2962ff] hover:bg-[#1e53e5] text-white text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportButton}
            </button>
          </div>

          {/* Import Section */}
          <div className="rounded-md border border-[var(--tv-border)] bg-[var(--tv-bg)] p-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-[12px] font-semibold text-[var(--tv-text-strong)]">
                {t.importTitle}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="h-8 px-3 rounded border border-[var(--tv-border)] hover:bg-[var(--tv-panel-hover)] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {t.importChooseFile}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChange(file);
                  e.target.value = '';
                }}
              />
            </div>

            {previewStats && (
              <div className="rounded border border-[#2962ff]/40 bg-[#2962ff]/10 p-3 space-y-2.5">
                <div className="text-[11px] font-semibold text-[#2962ff]">
                  {t.importPreviewTitle}
                </div>
                <div className="grid grid-cols-4 gap-2 text-[11px] font-mono">
                  <span>
                    {previewStats.watchlistCount} {t.watchlist}
                  </span>
                  <span>
                    {previewStats.totalDrawings} {t.drawingsCount}
                  </span>
                  <span>
                    {previewStats.symbolsCount} {t.symbolsCount}
                  </span>
                  <span>
                    {previewStats.notesCount} {t.notes}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="h-7 px-2.5 rounded text-[11px] hover:bg-[var(--tv-panel-hover)] cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyImport('merge')}
                    className="h-7 px-3 rounded bg-[#26a69a] hover:bg-[#1f8f84] text-white text-[11px] font-medium cursor-pointer"
                  >
                    {t.importMerge}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyImport('replace')}
                    className="h-7 px-3 rounded bg-[#ef5350] hover:bg-[#d8433f] text-white text-[11px] font-medium cursor-pointer"
                  >
                    {t.importReplace}
                  </button>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 text-[12px] text-[#ef5350] bg-[#ef5350]/10 border border-[#ef5350]/30 rounded px-3 py-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 text-[12px] text-[#26a69a] bg-[#26a69a]/10 border border-[#26a69a]/30 rounded px-3 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-[var(--tv-border)] bg-[var(--tv-bg)]/50">
          <button
            type="button"
            onClick={handleReset}
            className="text-[11px] text-[#ef5350] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            {t.resetWorkspace}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-7 px-3 rounded bg-[var(--tv-panel-hover)] text-[12px] font-medium cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
