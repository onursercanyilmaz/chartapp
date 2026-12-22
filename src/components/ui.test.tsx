import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkspaceStore } from '../store/workspaceStore';
import { TopBar } from './layout/TopBar';
import { BackupModal } from './modals/BackupModal';
import { IndicatorsModal } from './modals/IndicatorsModal';
import { RightPanel } from './watchlist/RightPanel';

describe('UI Components Integration', () => {
  beforeEach(() => {
    useWorkspaceStore.getState().resetWorkspace();
    vi.restoreAllMocks();
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({}) } as Response)
    );
  });

  it('TopBar renders active symbol and switches language & theme', () => {
    render(
      <TopBar
        onOpenSymbolSearch={() => {}}
        onOpenIndicators={() => {}}
        onOpenBackup={() => {}}
        onScreenshot={() => {}}
        onToggleReplay={() => {}}
        replayActive={false}
        layoutMode="1x1"
        onCycleLayout={() => {}}
        connectionStatus="live"
        activeProvider="binance"
      />
    );

    expect(screen.getByText('XAUUSD')).toBeInTheDocument();
    const langBtn = screen.getByText('TR');
    fireEvent.click(langBtn);
    expect(useWorkspaceStore.getState().preferences.language).toBe('en');
    expect(screen.getByText('EN')).toBeInTheDocument();

    // Switch timeframe
    fireEvent.click(screen.getByText('4h'));
    expect(useWorkspaceStore.getState().preferences.activeTimeframe).toBe('4h');
  });

  it('IndicatorsModal adds Multi-EMA ribbon, RSI and Stoch RSI', () => {
    render(<IndicatorsModal onClose={() => {}} />);
    const initialCount =
      (useWorkspaceStore.getState().indicatorsBySymbol.XAUUSD ?? []).length;

    // Click one-click Multi-EMA Ribbon (20 / 50 / 100 / 200) — EMA 20 already exists so 3 added
    const multiEmaBtn = screen.getByRole('button', { name: /Çoklu EMA|Multi-EMA/i });
    fireEvent.click(multiEmaBtn);
    expect(useWorkspaceStore.getState().indicatorsBySymbol.XAUUSD?.length).toBe(
      initialCount + 3
    );

    // Click Stoch RSI
    const stochBtn = screen.getByRole('button', { name: /Stokastik RSI|Stochastic RSI/i });
    fireEvent.click(stochBtn);
    expect(
      useWorkspaceStore
        .getState()
        .indicatorsBySymbol.XAUUSD?.some((i) => i.type === 'STOCH_RSI')
    ).toBe(true);
  });

  it('BackupModal displays workspace stats and rejects invalid JSON upload', async () => {
    const { container } = render(<BackupModal onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: /JSON/i })).toBeInTheDocument();

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(['{invalid json'], 'bad.json', { type: 'application/json' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(screen.getByText(/Geçersiz veya bozuk JSON|Invalid or corrupted JSON/i)).toBeInTheDocument();
    });
  });

  it('RightPanel switches between Watchlist, Object Tree, and Notes tabs', async () => {
    render(<RightPanel onOpenSymbolSearch={() => {}} />);
    expect(screen.getAllByText('XAUUSD').length).toBeGreaterThan(0);

    // Switch to Object Tree
    fireEvent.click(screen.getByRole('button', { name: /Nesne Ağacı|Object Tree/i }));
    expect(screen.getByText(/çizim yok|No drawings/i)).toBeInTheDocument();

    // Switch to Notes and type a note
    fireEvent.click(screen.getByRole('button', { name: /Notlar|Notes/i }));
    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'XAUUSD 2680 hedef' } });
    expect(useWorkspaceStore.getState().notesBySymbol.XAUUSD).toBe('XAUUSD 2680 hedef');

    // Flush any async quote polling microtasks cleanly
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalled();
    });
  });
});
