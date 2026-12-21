<div align="center">

# ChartApp

**Open-source, local-first TradingView-style charting & technical analysis workstation.**

No backend. No accounts. No API keys. Your drawings, watchlists, indicators, and notes stay in your browser (`localStorage`) with one-click **JSON Export / Import**.

[**English**](README.md) · [**Türkçe**](README.tr.md) · [**Contributing & Testing**](CONTRIBUTING.md)

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)
![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)
![Tests](https://img.shields.io/badge/Tests-49%20passed-26a69a.svg)
![Zero API Keys](https://img.shields.io/badge/API%20Keys-None%20Required-26a69a.svg)

</div>

---

## Why ChartApp?

Most charting platforms lock your technical analysis drawings behind paywalls, subscriptions, or cloud accounts. **ChartApp** is built to be:

- **Free & Token-Free:** Streams live candles directly from **Binance** and **Coinbase** public APIs (plus **CSV upload** & offline **Demo** fallback).
- **Local-First & Private:** Every drawing, watchlist item, indicator, and note is saved automatically to `localStorage` and can be backed up or moved across devices as validated JSON.
- **TradingView-Inspired UX:** Familiar dark/light interface, grouped left drawing toolbar, floating style bar, collapsible right panel, keyboard shortcuts, and full **English / Turkish (`EN / TR`)** bilingual support.
- **Logical-Coordinate Drawings:** All technical analysis tools are stored as `{ time, price }` anchors—never pixels—so your trendlines, Fibs, and channels stay pinned to the exact candle and price across zooms, resizes, and timeframe switches.

---

## Features

### Charting Engine
- Built on TradingView's open-source **[`lightweight-charts`](https://github.com/tradingview/lightweight-charts) v5** (Apache 2.0)
- **7 Chart Types:** Candlestick *(default)*, Hollow Candles, Heikin Ashi, Bars, Line, Area, Baseline
- **9 Timeframes:** `1m`, `5m`, `15m`, `30m`, `1h`, `4h`, `1D`, `1W`, `1M`
- Live OHLC hover legend, volume histogram, `log` / `auto` price scales, date range presets (`1D`, `5D`, `1M`, `3M`, `6M`, `1Y`, `ALL`), and PNG screenshot export

### Technical Analysis Drawing Suite
Every drawing is persisted **per symbol** (e.g., `XAUUSD` drawings remain isolated from `BTCUSD`):
- **Trend & Lines:** Trend Line, Ray, Info Line, Extended Line, Horizontal Line, Horizontal Ray, Vertical Line, Cross Line, Parallel Channel
- **Fibonacci:** Fib Retracement, Fib Extension
- **Shapes & Freehand:** Rectangle, Ellipse/Circle, Triangle, Brush, Highlighter
- **Annotations:** Text, Callout, Price Label
- **Positions & Measurements:** Long Position (R:R box), Short Position (R:R box), Price Range, Date Range, Date & Price Range, Ruler
- **Controls:** Weak/Strong **Magnet Mode** (snaps to candle OHLC), Stay in Drawing Mode, Lock All, Hide All, Eraser, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), and Floating Style Toolbar (color, width, solid/dashed/dotted, timeframe visibility)

### Right Panel
- **Watchlist (Favorites):** Live price & 24h change %, add/remove symbols, reorder up/down, color flags, and drawing count badges
- **Object Tree:** Manage every drawing on the active symbol (select, lock, hide/show, delete)
- **Symbol Notes:** Auto-saved per-symbol trade journal & analysis notes included in JSON backups

### Technical Indicators
- **Overlays:** SMA, EMA, Bollinger Bands, Volume
- **Sub-panes:** RSI (Wilder's smoothing), MACD (line, signal, histogram)

### Backup & Portability (`localStorage` + JSON)
- Schema-validated with **Zod** (`schemaVersion: 1`)
- One-click **Export JSON** (`chartapp-backup-YYYY-MM-DD.json`)
- **Import JSON** with live preview stats and two modes: **Merge** or **Replace**
- Safe `QuotaExceededError` detection with user warning banner

---

## Free Market Data APIs (Zero Keys Required)

| Provider | Protocol | Example Symbols | Notes |
|---|---|---|---|
| **Binance Public API** | REST + WebSocket | `PAXGUSDT` (`XAUUSD` proxy), `SOLUSDT`, `BNBUSDT`, `XRPUSDT`, `BTCUSDT` | Free, 24/7 live candles, no API key |
| **Coinbase Exchange Public API** | REST + WebSocket | `BTC-USD`, `ETH-USD`, `AVAX-USD`, `SOL-USD` | Free, direct USD spot pairs, no API key |
| **CSV Import** | Local File | Any custom ticker | Upload any OHLCV CSV (`time, open, high, low, close, volume`) |
| **Demo Generator** | Built-in | Any symbol | Deterministic offline fallback when APIs are unreachable |

> **Note on `XAUUSD`:** Gold (`XAUUSD`) uses **`PAXGUSDT`** (Pax Gold — 1:1 physical gold-backed token on Binance) as a free, 24/7, no-token live proxy. You can also import your own broker CSV data for historical spot gold.

---

## Architecture

```mermaid
flowchart LR
    UI["TradingView UI (React 19)"] --> Store["Zustand Store + Undo/Redo"]
    Store --> Storage["localStorage + Zod JSON Export/Import"]
    UI --> Chart["lightweight-charts v5"]
    UI --> Draw["Canvas Drawing Engine (time/price anchors)"]
    UI --> Market["MarketDataProvider"]
    Market --> Binance["Binance Public REST/WS"]
    Market --> Coinbase["Coinbase Public REST/WS"]
    Market --> Local["CSV Upload / Demo Fallback"]
```

---

## Quick Start

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`

### Install & Run

```bash
git clone https://github.com/YOUR_USERNAME/chartapp.git
cd chartapp
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Scripts

```bash
npm run dev         # Start development server
npm run build       # Type-check and build production bundle
npm run preview     # Preview production build locally
npm test            # Run Vitest suite (40 tests)
npm run test:watch  # Run tests in watch mode
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Z` | Undo last drawing change (per symbol) |
| `Ctrl + Y` / `Ctrl + Shift + Z` | Redo drawing change |
| `Delete` / `Backspace` | Delete selected drawing |
| `Escape` | Cancel active drawing / return to cursor |

---

## Roadmap

- [ ] Drag-to-move & resize handles on already-selected drawings directly in cursor mode
- [ ] Additional indicators (VWAP, Stochastic RSI, ATR, Ichimoku Cloud)
- [ ] Multi-chart split layout (2x1, 2x2)
- [ ] Desktop packaging via **Tauri**
- [ ] GitHub Actions CI workflow (`npm test` + `npm run build`)

---

## Testing & Contributing

All 7 test suites (**40 tests**) cover indicators, drawing geometry, `localStorage` & Zod schema validation, CSV/market utilities, store persistence/undo/redo/import-merge-replace, i18n key parity, and UI integration.

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for full instructions on adding new test cases and submitting pull requests.

---

## License

Released under the **[MIT License](LICENSE)**.
