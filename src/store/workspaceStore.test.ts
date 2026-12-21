import { beforeEach, describe, expect, it } from 'vitest';
import type { DrawingObject } from '../types';
import { DEFAULT_DRAWING_STYLE } from '../features/drawings/toolMeta';
import { createDefaultWorkspace } from '../features/storage/schema';
import { useWorkspaceStore } from './workspaceStore';

function makeDrw(id: string, price = 2600): DrawingObject {
  return {
    id,
    tool: 'trend_line',
    anchors: [
      { time: 100, price },
      { time: 200, price: price + 20 },
    ],
    style: { ...DEFAULT_DRAWING_STYLE },
    visible: true,
    locked: false,
    visibleTimeframes: ['all'],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

describe('Workspace Store', () => {
  beforeEach(() => {
    useWorkspaceStore.getState().resetWorkspace();
  });

  it('switches language, theme, symbol, timeframe and chart type', () => {
    const s = useWorkspaceStore.getState();
    s.setLanguage('en');
    s.setTheme('light');
    s.setActiveSymbol('BTCUSD');
    s.setActiveTimeframe('4h');
    s.setChartType('heikin_ashi');

    const next = useWorkspaceStore.getState().preferences;
    expect(next.language).toBe('en');
    expect(next.theme).toBe('light');
    expect(next.activeSymbol).toBe('BTCUSD');
    expect(next.activeTimeframe).toBe('4h');
    expect(next.chartType).toBe('heikin_ashi');
    expect(document.documentElement.classList.contains('light')).toBe(true);
  });

  it('adds, reorders, flags and removes watchlist items', () => {
    const s = useWorkspaceStore.getState();
    const initialLen = s.watchlist.length;
    s.addWatchlistItem({
      symbol: 'TESTUSD',
      provider: 'demo',
      providerSymbol: 'TESTUSD',
      displayName: 'Test / USD',
      category: 'custom',
      flag: 'none',
    });
    expect(useWorkspaceStore.getState().watchlist).toHaveLength(initialLen + 1);

    // Prevent duplicates
    s.addWatchlistItem({
      symbol: 'TESTUSD',
      provider: 'demo',
      providerSymbol: 'TESTUSD',
      displayName: 'Test / USD',
      category: 'custom',
      flag: 'none',
    });
    expect(useWorkspaceStore.getState().watchlist).toHaveLength(initialLen + 1);

    s.setWatchlistFlag('TESTUSD', 'red');
    expect(
      useWorkspaceStore.getState().watchlist.find((w) => w.symbol === 'TESTUSD')?.flag
    ).toBe('red');

    s.moveWatchlistItem('TESTUSD', 'up');
    expect(
      useWorkspaceStore.getState().watchlist.find((w) => w.symbol === 'TESTUSD')?.order
    ).toBe(initialLen - 1);

    s.removeWatchlistItem('TESTUSD');
    expect(useWorkspaceStore.getState().watchlist).toHaveLength(initialLen);
  });

  it('keeps drawings isolated per symbol with independent undo/redo stacks', () => {
    const s = useWorkspaceStore.getState();
    s.addDrawing('XAUUSD', makeDrw('x1', 2600));
    s.addDrawing('XAUUSD', makeDrw('x2', 2650));
    s.addDrawing('BTCUSD', makeDrw('b1', 95000));

    expect(useWorkspaceStore.getState().drawingsBySymbol.XAUUSD).toHaveLength(2);
    expect(useWorkspaceStore.getState().drawingsBySymbol.BTCUSD).toHaveLength(1);

    // Undo on XAUUSD must NOT touch BTCUSD
    useWorkspaceStore.getState().undo('XAUUSD');
    expect(useWorkspaceStore.getState().drawingsBySymbol.XAUUSD).toHaveLength(1);
    expect(useWorkspaceStore.getState().drawingsBySymbol.BTCUSD).toHaveLength(1);

    // Redo restores XAUUSD drawing
    useWorkspaceStore.getState().redo('XAUUSD');
    expect(useWorkspaceStore.getState().drawingsBySymbol.XAUUSD).toHaveLength(2);

    // Delete single drawing
    useWorkspaceStore.getState().deleteDrawing('XAUUSD', 'x1');
    expect(useWorkspaceStore.getState().drawingsBySymbol.XAUUSD).toHaveLength(1);

    // Clear symbol drawings
    useWorkspaceStore.getState().clearDrawingsForSymbol('XAUUSD');
    expect(useWorkspaceStore.getState().drawingsBySymbol.XAUUSD).toHaveLength(0);
    expect(useWorkspaceStore.getState().drawingsBySymbol.BTCUSD).toHaveLength(1);
  });

  it('supports JSON import in both Merge and Replace modes', () => {
    const s = useWorkspaceStore.getState();
    s.addDrawing('XAUUSD', makeDrw('existing_1', 2600));
    s.setNoteForSymbol('XAUUSD', 'Original note');

    const incoming = createDefaultWorkspace();
    incoming.drawingsBySymbol.XAUUSD = [makeDrw('incoming_1', 2700)];
    incoming.notesBySymbol.XAUUSD = 'Imported note';
    incoming.watchlist.push({
      symbol: 'NEWCOIN',
      provider: 'binance',
      providerSymbol: 'NEWCOINUSDT',
      displayName: 'New Coin',
      category: 'custom',
      flag: 'green',
      order: 99,
    });

    // Merge mode keeps existing + adds new
    useWorkspaceStore.getState().importWorkspace(incoming, 'merge');
    let state = useWorkspaceStore.getState();
    expect(state.drawingsBySymbol.XAUUSD).toHaveLength(2);
    expect(state.notesBySymbol.XAUUSD).toContain('Original note');
    expect(state.notesBySymbol.XAUUSD).toContain('Imported note');
    expect(state.watchlist.some((w) => w.symbol === 'NEWCOIN')).toBe(true);

    // Replace mode overwrites completely
    useWorkspaceStore.getState().importWorkspace(incoming, 'replace');
    state = useWorkspaceStore.getState();
    expect(state.drawingsBySymbol.XAUUSD).toHaveLength(1);
    expect(state.drawingsBySymbol.XAUUSD[0].id).toBe('incoming_1');
    expect(state.notesBySymbol.XAUUSD).toBe('Imported note');
  });

  it('cycles magnet mode cleanly off -> weak -> strong -> off', () => {
    useWorkspaceStore.getState().setMagnetMode('off');
    useWorkspaceStore.getState().cycleMagnetMode();
    expect(useWorkspaceStore.getState().preferences.magnetMode).toBe('weak');
    useWorkspaceStore.getState().cycleMagnetMode();
    expect(useWorkspaceStore.getState().preferences.magnetMode).toBe('strong');
    useWorkspaceStore.getState().cycleMagnetMode();
    expect(useWorkspaceStore.getState().preferences.magnetMode).toBe('off');
  });

  it('reorders watchlist items cleanly via drag-and-drop reorderWatchlist', () => {
    const s = useWorkspaceStore.getState();
    const sortedBefore = [...s.watchlist].sort((a, b) => a.order - b.order);
    const first = sortedBefore[0].symbol;
    const third = sortedBefore[2].symbol;

    s.reorderWatchlist(third, first);
    const sortedAfter = [...useWorkspaceStore.getState().watchlist].sort(
      (a, b) => a.order - b.order
    );
    expect(sortedAfter[0].symbol).toBe(third);
    expect(sortedAfter[0].order).toBe(0);
    expect(sortedAfter[1].symbol).toBe(first);
    expect(sortedAfter[1].order).toBe(1);
  });

  it('creates, triggers once, and removes price alerts', () => {
    const s = useWorkspaceStore.getState();
    s.addAlert('XAUUSD', {
      id: 'a1',
      symbol: 'XAUUSD',
      price: 2700,
      direction: 'above',
      triggered: false,
      createdAt: 1,
    });
    s.addAlert('XAUUSD', {
      id: 'a2',
      symbol: 'XAUUSD',
      price: 2550,
      direction: 'below',
      triggered: false,
      createdAt: 2,
    });

    // Price in middle triggers neither
    expect(useWorkspaceStore.getState().triggerAlertsForPrice('XAUUSD', 2620)).toHaveLength(0);

    // Price crosses above 2700 -> fires a1 once
    const fired1 = useWorkspaceStore.getState().triggerAlertsForPrice('XAUUSD', 2705);
    expect(fired1).toHaveLength(1);
    expect(fired1[0].id).toBe('a1');

    // Second tick above 2700 does NOT double-fire
    expect(useWorkspaceStore.getState().triggerAlertsForPrice('XAUUSD', 2710)).toHaveLength(0);

    // Remove alert
    useWorkspaceStore.getState().removeAlert('XAUUSD', 'a2');
    expect(useWorkspaceStore.getState().alertsBySymbol.XAUUSD).toHaveLength(1);
  });
});
