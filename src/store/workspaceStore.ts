import { create } from 'zustand';
import type {
  ChartType,
  DrawingObject,
  DrawingStyle,
  DrawingTool,
  IndicatorConfig,
  Language,
  MagnetMode,
  PriceAlert,
  RightPanelTab,
  Theme,
  Timeframe,
  UserPreferences,
  WatchlistItem,
  WorkspaceData,
} from '../types';
import {
  createDefaultWorkspace,
  WORKSPACE_SCHEMA_VERSION,
} from '../features/storage/schema';
import {
  loadWorkspaceFromStorage,
  saveWorkspaceToStorage,
} from '../features/storage/localStorage';
import { translations } from '../features/i18n/translations';

interface WorkspaceState {
  preferences: UserPreferences;
  watchlist: WatchlistItem[];
  indicatorsBySymbol: Record<string, IndicatorConfig[]>;
  drawingsBySymbol: Record<string, DrawingObject[]>;
  notesBySymbol: Record<string, string>;
  alertsBySymbol: Record<string, PriceAlert[]>;

  // Ephemeral UI state
  activeTool: DrawingTool;
  selectedDrawingId: string | null;
  rightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  storageWarning: boolean;
  toastMessage: string | null;

  // Per-symbol undo/redo stacks
  undoStack: Record<string, DrawingObject[][]>;
  redoStack: Record<string, DrawingObject[][]>;

  // Actions
  setLanguage: (lang: Language) => void;
  setTheme: (theme: Theme) => void;
  setActiveSymbol: (symbol: string) => void;
  setActiveTimeframe: (tf: Timeframe) => void;
  setChartType: (type: ChartType) => void;
  setMagnetMode: (mode: MagnetMode) => void;
  cycleMagnetMode: () => void;
  toggleStayInDrawingMode: () => void;
  toggleHideAllDrawings: () => void;
  toggleLockAllDrawings: () => void;
  toggleLogScale: () => void;
  toggleAutoScale: () => void;
  toggleShowVolume: () => void;
  setActiveTool: (tool: DrawingTool) => void;
  setSelectedDrawingId: (id: string | null) => void;
  setRightPanelOpen: (open: boolean) => void;
  setRightPanelTab: (tab: RightPanelTab) => void;
  showToast: (msg: string) => void;

  // Watchlist actions
  addWatchlistItem: (item: Omit<WatchlistItem, 'order'>) => void;
  removeWatchlistItem: (symbol: string) => void;
  moveWatchlistItem: (symbol: string, direction: 'up' | 'down') => void;
  reorderWatchlist: (fromSymbol: string, toSymbol: string) => void;
  setWatchlistFlag: (symbol: string, flag: WatchlistItem['flag']) => void;

  // Drawing actions
  addDrawing: (symbol: string, drawing: DrawingObject) => void;
  updateDrawing: (
    symbol: string,
    id: string,
    patch: Partial<DrawingObject>,
    recordHistory?: boolean
  ) => void;
  updateDrawingStyle: (symbol: string, id: string, stylePatch: Partial<DrawingStyle>) => void;
  deleteDrawing: (symbol: string, id: string) => void;
  clearDrawingsForSymbol: (symbol: string) => void;
  undo: (symbol: string) => void;
  redo: (symbol: string) => void;

  // Indicator actions
  addIndicator: (symbol: string, indicator: IndicatorConfig) => void;
  updateIndicator: (symbol: string, id: string, patch: Partial<IndicatorConfig>) => void;
  removeIndicator: (symbol: string, id: string) => void;

  // Notes actions
  setNoteForSymbol: (symbol: string, note: string) => void;

  // Alerts actions
  addAlert: (symbol: string, alert: PriceAlert) => void;
  removeAlert: (symbol: string, id: string) => void;
  triggerAlertsForPrice: (symbol: string, price: number) => PriceAlert[];

  // Workspace export/import/reset
  getSnapshot: () => WorkspaceData;
  importWorkspace: (incoming: WorkspaceData, mode: 'merge' | 'replace') => void;
  resetWorkspace: () => void;
}

const initial = loadWorkspaceFromStorage();

function persistState(state: WorkspaceState, setWarning: () => void) {
  saveWorkspaceToStorage(
    {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      preferences: state.preferences,
      watchlist: state.watchlist,
      indicatorsBySymbol: state.indicatorsBySymbol,
      drawingsBySymbol: state.drawingsBySymbol,
      notesBySymbol: state.notesBySymbol,
      alertsBySymbol: state.alertsBySymbol,
    },
    setWarning
  );
}

let toastTimer: number | null = null;

function applyThemeClass(theme: Theme) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  if (theme === 'light') {
    html.classList.add('light');
    html.classList.remove('dark');
  } else {
    html.classList.add('dark');
    html.classList.remove('light');
  }
}

applyThemeClass(initial.preferences.theme);

function cloneDrawings(list: DrawingObject[] | undefined): DrawingObject[] {
  return (list ?? []).map((d) => ({
    ...d,
    anchors: d.anchors.map((a) => ({ ...a })),
    style: { ...d.style },
    visibleTimeframes: [...d.visibleTimeframes],
  }));
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => {
  const schedulePersist = () => {
    persistState(get(), () => set({ storageWarning: true }));
  };

  const pushHistory = (symbol: string) => {
    const state = get();
    const current = cloneDrawings(state.drawingsBySymbol[symbol]);
    const prevStack = state.undoStack[symbol] ?? [];
    const nextStack = [...prevStack.slice(-29), current];
    set({
      undoStack: { ...state.undoStack, [symbol]: nextStack },
      redoStack: { ...state.redoStack, [symbol]: [] },
    });
  };

  return {
    preferences: initial.preferences,
    watchlist: initial.watchlist,
    indicatorsBySymbol: initial.indicatorsBySymbol,
    drawingsBySymbol: initial.drawingsBySymbol,
    notesBySymbol: initial.notesBySymbol,
    alertsBySymbol: initial.alertsBySymbol ?? {},

    activeTool: 'cursor',
    selectedDrawingId: null,
    rightPanelOpen: true,
    rightPanelTab: 'watchlist',
    storageWarning: false,
    toastMessage: null,

    undoStack: {},
    redoStack: {},

    setLanguage: (language) => {
      set((s) => ({ preferences: { ...s.preferences, language } }));
      if (typeof document !== 'undefined') {
        document.documentElement.lang = language;
      }
      schedulePersist();
    },

    setTheme: (theme) => {
      applyThemeClass(theme);
      set((s) => ({ preferences: { ...s.preferences, theme } }));
      schedulePersist();
    },

    setActiveSymbol: (activeSymbol) => {
      set((s) => ({
        preferences: { ...s.preferences, activeSymbol },
        selectedDrawingId: null,
      }));
      schedulePersist();
    },

    setActiveTimeframe: (activeTimeframe) => {
      set((s) => ({ preferences: { ...s.preferences, activeTimeframe } }));
      schedulePersist();
    },

    setChartType: (chartType) => {
      set((s) => ({ preferences: { ...s.preferences, chartType } }));
      schedulePersist();
    },

    setMagnetMode: (magnetMode) => {
      set((s) => ({ preferences: { ...s.preferences, magnetMode } }));
      schedulePersist();
    },

    cycleMagnetMode: () => {
      const order: MagnetMode[] = ['off', 'weak', 'strong'];
      const current = get().preferences.magnetMode;
      const next = order[(order.indexOf(current) + 1) % order.length];
      set((s) => ({ preferences: { ...s.preferences, magnetMode: next } }));
      schedulePersist();
    },

    toggleStayInDrawingMode: () => {
      set((s) => ({
        preferences: {
          ...s.preferences,
          stayInDrawingMode: !s.preferences.stayInDrawingMode,
        },
      }));
      schedulePersist();
    },

    toggleHideAllDrawings: () => {
      set((s) => ({
        preferences: {
          ...s.preferences,
          hideAllDrawings: !s.preferences.hideAllDrawings,
        },
        selectedDrawingId: null,
      }));
      schedulePersist();
    },

    toggleLockAllDrawings: () => {
      set((s) => ({
        preferences: {
          ...s.preferences,
          lockAllDrawings: !s.preferences.lockAllDrawings,
        },
      }));
      schedulePersist();
    },

    toggleLogScale: () => {
      set((s) => ({
        preferences: { ...s.preferences, logScale: !s.preferences.logScale },
      }));
      schedulePersist();
    },

    toggleAutoScale: () => {
      set((s) => ({
        preferences: { ...s.preferences, autoScale: !s.preferences.autoScale },
      }));
      schedulePersist();
    },

    toggleShowVolume: () => {
      set((s) => ({
        preferences: { ...s.preferences, showVolume: !s.preferences.showVolume },
      }));
      schedulePersist();
    },

    setActiveTool: (activeTool) => set({ activeTool }),
    setSelectedDrawingId: (selectedDrawingId) => set({ selectedDrawingId }),
    setRightPanelOpen: (rightPanelOpen) => set({ rightPanelOpen }),
    setRightPanelTab: (rightPanelTab) => set({ rightPanelTab, rightPanelOpen: true }),

    showToast: (msg) => {
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      set({ toastMessage: msg });
      toastTimer = window.setTimeout(() => set({ toastMessage: null }), 2600);
    },

    addWatchlistItem: (item) => {
      const existing = get().watchlist.find((w) => w.symbol === item.symbol);
      if (existing) return;
      const nextOrder = get().watchlist.length;
      set((s) => ({
        watchlist: [...s.watchlist, { ...item, order: nextOrder }],
      }));
      schedulePersist();
    },

    removeWatchlistItem: (symbol) => {
      set((s) => {
        const filtered = s.watchlist
          .filter((w) => w.symbol !== symbol)
          .map((w, idx) => ({ ...w, order: idx }));
        return { watchlist: filtered };
      });
      schedulePersist();
    },

    moveWatchlistItem: (symbol, direction) => {
      set((s) => {
        const list = [...s.watchlist].sort((a, b) => a.order - b.order);
        const idx = list.findIndex((w) => w.symbol === symbol);
        if (idx === -1) return s;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= list.length) return s;
        const tmp = list[idx];
        list[idx] = list[swapIdx];
        list[swapIdx] = tmp;
        return { watchlist: list.map((w, i) => ({ ...w, order: i })) };
      });
      schedulePersist();
    },

    reorderWatchlist: (fromSymbol, toSymbol) => {
      if (fromSymbol === toSymbol) return;
      set((s) => {
        const list = [...s.watchlist].sort((a, b) => a.order - b.order);
        const fromIdx = list.findIndex((w) => w.symbol === fromSymbol);
        const toIdx = list.findIndex((w) => w.symbol === toSymbol);
        if (fromIdx === -1 || toIdx === -1) return s;
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        return { watchlist: list.map((w, i) => ({ ...w, order: i })) };
      });
      schedulePersist();
    },

    setWatchlistFlag: (symbol, flag) => {
      set((s) => ({
        watchlist: s.watchlist.map((w) => (w.symbol === symbol ? { ...w, flag } : w)),
      }));
      schedulePersist();
    },

    addDrawing: (symbol, drawing) => {
      pushHistory(symbol);
      set((s) => ({
        drawingsBySymbol: {
          ...s.drawingsBySymbol,
          [symbol]: [...(s.drawingsBySymbol[symbol] ?? []), drawing],
        },
        selectedDrawingId: drawing.id,
      }));
      schedulePersist();
    },

    updateDrawing: (symbol, id, patch, recordHistory = false) => {
      if (recordHistory) pushHistory(symbol);
      set((s) => ({
        drawingsBySymbol: {
          ...s.drawingsBySymbol,
          [symbol]: (s.drawingsBySymbol[symbol] ?? []).map((d) =>
            d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d
          ),
        },
      }));
      schedulePersist();
    },

    updateDrawingStyle: (symbol, id, stylePatch) => {
      pushHistory(symbol);
      set((s) => ({
        drawingsBySymbol: {
          ...s.drawingsBySymbol,
          [symbol]: (s.drawingsBySymbol[symbol] ?? []).map((d) =>
            d.id === id
              ? { ...d, style: { ...d.style, ...stylePatch }, updatedAt: Date.now() }
              : d
          ),
        },
      }));
      schedulePersist();
    },

    deleteDrawing: (symbol, id) => {
      pushHistory(symbol);
      set((s) => ({
        drawingsBySymbol: {
          ...s.drawingsBySymbol,
          [symbol]: (s.drawingsBySymbol[symbol] ?? []).filter((d) => d.id !== id),
        },
        selectedDrawingId: s.selectedDrawingId === id ? null : s.selectedDrawingId,
      }));
      schedulePersist();
    },

    clearDrawingsForSymbol: (symbol) => {
      const list = get().drawingsBySymbol[symbol] ?? [];
      if (list.length === 0) return;
      pushHistory(symbol);
      set((s) => ({
        drawingsBySymbol: { ...s.drawingsBySymbol, [symbol]: [] },
        selectedDrawingId: null,
      }));
      schedulePersist();
    },

    undo: (symbol) => {
      const state = get();
      const stack = state.undoStack[symbol] ?? [];
      if (stack.length === 0) return;
      const previous = stack[stack.length - 1];
      const current = cloneDrawings(state.drawingsBySymbol[symbol]);
      set({
        drawingsBySymbol: { ...state.drawingsBySymbol, [symbol]: previous },
        undoStack: { ...state.undoStack, [symbol]: stack.slice(0, -1) },
        redoStack: {
          ...state.redoStack,
          [symbol]: [...(state.redoStack[symbol] ?? []).slice(-29), current],
        },
        selectedDrawingId: null,
      });
      schedulePersist();
    },

    redo: (symbol) => {
      const state = get();
      const stack = state.redoStack[symbol] ?? [];
      if (stack.length === 0) return;
      const next = stack[stack.length - 1];
      const current = cloneDrawings(state.drawingsBySymbol[symbol]);
      set({
        drawingsBySymbol: { ...state.drawingsBySymbol, [symbol]: next },
        redoStack: { ...state.redoStack, [symbol]: stack.slice(0, -1) },
        undoStack: {
          ...state.undoStack,
          [symbol]: [...(state.undoStack[symbol] ?? []).slice(-29), current],
        },
        selectedDrawingId: null,
      });
      schedulePersist();
    },

    addIndicator: (symbol, indicator) => {
      set((s) => ({
        indicatorsBySymbol: {
          ...s.indicatorsBySymbol,
          [symbol]: [...(s.indicatorsBySymbol[symbol] ?? []), indicator],
        },
      }));
      schedulePersist();
    },

    updateIndicator: (symbol, id, patch) => {
      set((s) => ({
        indicatorsBySymbol: {
          ...s.indicatorsBySymbol,
          [symbol]: (s.indicatorsBySymbol[symbol] ?? []).map((ind) =>
            ind.id === id ? { ...ind, ...patch } : ind
          ),
        },
      }));
      schedulePersist();
    },

    removeIndicator: (symbol, id) => {
      set((s) => ({
        indicatorsBySymbol: {
          ...s.indicatorsBySymbol,
          [symbol]: (s.indicatorsBySymbol[symbol] ?? []).filter((ind) => ind.id !== id),
        },
      }));
      schedulePersist();
    },

    setNoteForSymbol: (symbol, note) => {
      set((s) => ({
        notesBySymbol: { ...s.notesBySymbol, [symbol]: note },
      }));
      schedulePersist();
    },

    addAlert: (symbol, alert) => {
      set((s) => ({
        alertsBySymbol: {
          ...s.alertsBySymbol,
          [symbol]: [...(s.alertsBySymbol[symbol] ?? []), alert],
        },
      }));
      schedulePersist();
    },

    removeAlert: (symbol, id) => {
      set((s) => ({
        alertsBySymbol: {
          ...s.alertsBySymbol,
          [symbol]: (s.alertsBySymbol[symbol] ?? []).filter((a) => a.id !== id),
        },
      }));
      schedulePersist();
    },

    triggerAlertsForPrice: (symbol, price) => {
      const list = get().alertsBySymbol[symbol] ?? [];
      const fired: PriceAlert[] = [];
      const next = list.map((a) => {
        if (a.triggered) return a;
        const crossed =
          (a.direction === 'above' && price >= a.price) ||
          (a.direction === 'below' && price <= a.price);
        if (crossed) {
          const updated = { ...a, triggered: true };
          fired.push(updated);
          return updated;
        }
        return a;
      });
      if (fired.length > 0) {
        set((s) => ({
          alertsBySymbol: { ...s.alertsBySymbol, [symbol]: next },
        }));
        schedulePersist();
      }
      return fired;
    },

    getSnapshot: () => {
      const s = get();
      return {
        schemaVersion: WORKSPACE_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        preferences: s.preferences,
        watchlist: s.watchlist,
        indicatorsBySymbol: s.indicatorsBySymbol,
        drawingsBySymbol: s.drawingsBySymbol,
        notesBySymbol: s.notesBySymbol,
        alertsBySymbol: s.alertsBySymbol,
      };
    },

    importWorkspace: (incoming, mode) => {
      if (mode === 'replace') {
        applyThemeClass(incoming.preferences.theme);
        set({
          preferences: incoming.preferences,
          watchlist: incoming.watchlist,
          indicatorsBySymbol: incoming.indicatorsBySymbol,
          drawingsBySymbol: incoming.drawingsBySymbol,
          notesBySymbol: incoming.notesBySymbol,
          alertsBySymbol: incoming.alertsBySymbol ?? {},
          selectedDrawingId: null,
          undoStack: {},
          redoStack: {},
          storageWarning: false,
        });
      } else {
        const s = get();
        // Merge watchlist by symbol
        const watchlistMap = new Map(s.watchlist.map((w) => [w.symbol, w]));
        incoming.watchlist.forEach((w) => {
          if (!watchlistMap.has(w.symbol)) {
            watchlistMap.set(w.symbol, { ...w, order: watchlistMap.size });
          }
        });

        // Merge drawings by symbol & id
        const mergedDrawings: Record<string, DrawingObject[]> = { ...s.drawingsBySymbol };
        for (const [sym, list] of Object.entries(incoming.drawingsBySymbol)) {
          const existingMap = new Map((mergedDrawings[sym] ?? []).map((d) => [d.id, d]));
          for (const drw of list) {
            existingMap.set(drw.id, drw);
          }
          mergedDrawings[sym] = Array.from(existingMap.values());
        }

        // Merge indicators by symbol & id
        const mergedIndicators: Record<string, IndicatorConfig[]> = { ...s.indicatorsBySymbol };
        for (const [sym, list] of Object.entries(incoming.indicatorsBySymbol)) {
          const existingMap = new Map((mergedIndicators[sym] ?? []).map((i) => [i.id, i]));
          for (const ind of list) {
            existingMap.set(ind.id, ind);
          }
          mergedIndicators[sym] = Array.from(existingMap.values());
        }

        // Merge notes
        const mergedNotes: Record<string, string> = { ...s.notesBySymbol };
        for (const [sym, note] of Object.entries(incoming.notesBySymbol)) {
          if (!note.trim()) continue;
          if (!mergedNotes[sym]?.trim()) {
            mergedNotes[sym] = note;
          } else if (!mergedNotes[sym].includes(note)) {
            mergedNotes[sym] = `${mergedNotes[sym]}\n---\n${note}`;
          }
        }

        set({
          watchlist: Array.from(watchlistMap.values()).map((w, i) => ({ ...w, order: i })),
          drawingsBySymbol: mergedDrawings,
          indicatorsBySymbol: mergedIndicators,
          notesBySymbol: mergedNotes,
          storageWarning: false,
        });
      }
      schedulePersist();
    },

    resetWorkspace: () => {
      const fresh = createDefaultWorkspace();
      applyThemeClass(fresh.preferences.theme);
      set({
        preferences: fresh.preferences,
        watchlist: fresh.watchlist,
        indicatorsBySymbol: fresh.indicatorsBySymbol,
        drawingsBySymbol: fresh.drawingsBySymbol,
        notesBySymbol: fresh.notesBySymbol,
        alertsBySymbol: fresh.alertsBySymbol ?? {},
        selectedDrawingId: null,
        undoStack: {},
        redoStack: {},
        storageWarning: false,
      });
      schedulePersist();
    },
  };
});

export function useT() {
  const language = useWorkspaceStore((s) => s.preferences.language);
  return translations[language];
}
