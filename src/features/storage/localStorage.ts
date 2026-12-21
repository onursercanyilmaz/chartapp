import type { WorkspaceData } from '../../types';
import { createDefaultWorkspace, STORAGE_KEY, validateWorkspaceJson } from './schema';

export function loadWorkspaceFromStorage(): WorkspaceData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultWorkspace();
    const parsed = JSON.parse(raw);
    const validated = validateWorkspaceJson(parsed);
    if (!validated) return createDefaultWorkspace();
    return validated;
  } catch {
    return createDefaultWorkspace();
  }
}

let saveTimer: number | null = null;

export function saveWorkspaceToStorage(
  data: WorkspaceData,
  onQuotaExceeded?: () => void
): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
  }
  saveTimer = window.setTimeout(() => {
    try {
      const payload: WorkspaceData = {
        ...data,
        exportedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      if (
        err instanceof DOMException &&
        (err.name === 'QuotaExceededError' || err.code === 22)
      ) {
        onQuotaExceeded?.();
      }
    }
  }, 250);
}

export function downloadWorkspaceJson(data: WorkspaceData): void {
  const payload: WorkspaceData = {
    ...data,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chartapp-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
