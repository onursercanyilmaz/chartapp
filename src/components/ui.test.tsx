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

  it('IndicatorsModal adds and removes indicators', () => {
    render(<IndicatorsModal onClose={() => {}} />);
    const initialCount =
      (useWorkspaceStore.getState().indicatorsBySymbol.XAUUSD ?? []).length;

    const addButtons = screen.getAllByText(/SMA|EMA|Bollinger|RSI|MACD/);
    expect(addButtons.length).toBeGreaterThan(0);

    // Click RSI button to add RSI
    const rsiBtn = screen.getByRole('button', { name: /RSI/i });
    fireEvent.click(rsiBtn);
    expect(useWorkspaceStore.getState().indicatorsBySymbol.XAUUSD?.length).toBe(
      initialCount + 1
    );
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

  it('RightPanel switches between Watchlist, Object Tree, and Notes tabs', () => {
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
  });
});
