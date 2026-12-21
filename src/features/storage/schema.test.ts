import { describe, expect, it } from 'vitest';
import {
  createDefaultWorkspace,
  getWorkspaceStats,
  STORAGE_KEY,
  validateWorkspaceJson,
} from './schema';
import { loadWorkspaceFromStorage } from './localStorage';
import { DEFAULT_DRAWING_STYLE } from '../drawings/toolMeta';

describe('Storage Schema & Validation', () => {
  it('validates default workspace cleanly', () => {
    const ws = createDefaultWorkspace();
    const validated = validateWorkspaceJson(ws);
    expect(validated).not.toBeNull();
    expect(validated?.preferences.activeSymbol).toBe('XAUUSD');
    expect(validated?.preferences.language).toBe('tr');
    expect(validated?.watchlist.length).toBeGreaterThan(0);
  });

  it('rejects malformed or missing-field JSON payloads', () => {
    expect(validateWorkspaceJson(null)).toBeNull();
    expect(validateWorkspaceJson({})).toBeNull();
    expect(validateWorkspaceJson({ schemaVersion: 1 })).toBeNull();
    const bad = createDefaultWorkspace();
    (bad.preferences as any).language = 'fr';
    expect(validateWorkspaceJson(bad)).toBeNull();
  });

  it('computes workspace stats accurately', () => {
    const ws = createDefaultWorkspace();
    ws.drawingsBySymbol.XAUUSD = [
      {
        id: 'd1',
        tool: 'trend_line',
        anchors: [
          { time: 1, price: 2600 },
          { time: 2, price: 2620 },
        ],
        style: { ...DEFAULT_DRAWING_STYLE },
        visible: true,
        locked: false,
        visibleTimeframes: ['all'],
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    ws.notesBySymbol.XAUUSD = '2650 direnç';
    const stats = getWorkspaceStats(ws);
    expect(stats.symbolsCount).toBe(1);
    expect(stats.totalDrawings).toBe(1);
    expect(stats.notesCount).toBe(1);
    expect(stats.watchlistCount).toBe(ws.watchlist.length);
  });

  it('falls back to default workspace when localStorage contains corrupted JSON', () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupted_json');
    const loaded = loadWorkspaceFromStorage();
    expect(loaded.preferences.activeSymbol).toBe('XAUUSD');
    expect(loaded.watchlist.length).toBeGreaterThan(0);
  });

  it('loads valid workspace from localStorage', () => {
    const ws = createDefaultWorkspace();
    ws.preferences.activeSymbol = 'BTCUSD';
    ws.preferences.language = 'en';
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ws));
    const loaded = loadWorkspaceFromStorage();
    expect(loaded.preferences.activeSymbol).toBe('BTCUSD');
    expect(loaded.preferences.language).toBe('en');
  });
});
