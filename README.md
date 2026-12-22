<div align="center">

<img src="public/logo.svg" alt="ChartApp Logo" width="88" height="88" />

# ChartApp

**Open-source, local-first TradingView-style charting & technical analysis workstation.**

No backend. No accounts. No API keys. Your drawings, watchlists, indicators, price alerts, and notes stay in your browser (`localStorage`) with one-click **JSON Export / Import**.

[**Live Demo**](https://chartapp.weboneapps.com) · [**English**](README.md) · [**Türkçe**](README.tr.md) · [**Contributing & Testing**](CONTRIBUTING.md)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-chartapp.weboneapps.com-2962ff?style=flat)](https://chartapp.weboneapps.com)
[![GitHub Pages](https://img.shields.io/badge/Mirror-GitHub%20Pages-1e222d?style=flat&logo=github)](https://onursercanyilmaz.github.io/chartapp/)
[![Desktop Releases](https://img.shields.io/badge/Desktop-Windows%20%7C%20macOS%20%7C%20Linux-26a69a?style=flat)](https://github.com/onursercanyilmaz/chartapp/releases/latest)
[![CI](https://github.com/onursercanyilmaz/chartapp/actions/workflows/ci.yml/badge.svg)](https://github.com/onursercanyilmaz/chartapp/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)
![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)
![Tests](https://img.shields.io/badge/Tests-65%20passed-26a69a.svg)
![Zero API Keys](https://img.shields.io/badge/API%20Keys-None%20Required-26a69a.svg)

</div>

<p align="center">
  <img src="public/preview.png" alt="ChartApp Live Screenshot" width="100%" />
</p>

---

## Why ChartApp?

Most charting platforms lock your technical analysis drawings behind paywalls, subscriptions, or cloud accounts. **ChartApp** is built to be:

- **Free & Token-Free:** Streams live candles directly from **Binance** and **Coinbase** public APIs — dynamically searching **2,000+ live trading pairs** (including `XAUUSD`, `XAUTRYG` Gram Gold, `USDTRY`, crypto & forex), plus **CSV upload** & offline **Demo** fallback.
- **Local-First & Private:** Every drawing, watchlist item, indicator, alert, and note is saved automatically to `localStorage` and can be backed up or moved across devices as Zod-validated JSON.
- **TradingView-Inspired UX:** Familiar dark/light interface, grouped left drawing toolbar with quick-access buttons, floating style bar, right-click context menu, Bar Replay backtest mode, collapsible right panel, and full **English / Turkish (`EN / TR`)** bilingual support.
- **60 FPS Logical-Coordinate Drawings:** All technical analysis tools are stored as `{ time, price }` anchors—never pixels—with binary-search inter-candle interpolation and `requestAnimationFrame` sync so trendlines, Fibs, arcs, and channels stay locked to the exact candle and price across zooms, resizes, Y-axis drags, and timeframe switches.

---

## Features

### Charting Engine & Backtesting
- Built on TradingView's open-source **[`lightweight-charts`](https://github.com/tradingview/lightweight-charts) v5** (Apache 2.0)
- **7 Chart Types:** Candlestick *(default)*, Hollow Candles, Heikin Ashi, Bars, Line, Area, Baseline
- **9 Timeframes:** `1m`, `5m`, `15m`, `30m`, `1h`, `4h`, `1D`, `1W`, `1M`
- **Multi-Year History Pagination:** Automatically paginates **Binance** (up to **2,000 candles** / ~5.5 years on `1D`) and **Coinbase** (up to **~1,200 candles** / ~3.3 years on `1D`)
- **Bar Replay Mode:** Step forward/backward candle-by-candle with Play/Pause and `1x / 2x / 5x` speed control
- Live OHLC hover legend, **live candle close countdown timer**, volume histogram, `log` / `auto` price scales, date range presets (`1D`–`ALL`), **right-click context menu**, and PNG screenshot export

### Technical Analysis Drawing Suite
Every drawing is persisted **per symbol** (e.g., `XAUUSD` drawings remain isolated from `BTCUSD`):
- **Trend & Lines:** Trend Line, Ray, Info Line, Extended Line, **Trend Angle (`°`)**, Horizontal Line, Horizontal Ray, Vertical Line, Cross Line, Parallel Channel, **OLS Regression Trend Channel (`±2σ`)**
- **Fibonacci:** Fib Retracement, Fib Extension, **Fib Channel**
- **Shapes & Freehand:** Rectangle, Ellipse/Circle, Triangle, **3-Point Arc (Cup & Handle Bezier curve)**, Brush, Highlighter
- **Annotations:** Text, Callout, Price Label
- **Positions & Measurements:** **Long / Short Position** (independent `Entry / TP / SL` anchors & live `R:R` ratio), Price Range, Date Range, Date & Price Range, Ruler
- **Controls:** Quick-access toolbar buttons (`Regression Trend`, `Parallel Channel`, `Horizontal Line`, `Price Range`, `Date Range`, `Ruler`), Weak/Strong **Magnet Mode** (OHLC snap), Stay in Drawing Mode, Lock/Hide All, Eraser, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), Floating Style Toolbar, and drag-to-move/resize anchor handles in cursor mode

### Technical Indicators & Inline Legend
- **One-Click Multi-EMA Ribbon:** Adds `EMA 20`, `EMA 50`, `EMA 100`, and `EMA 200` as color-coded lines
- **Custom Period & Color Adder:** Add unlimited `EMA`, `SMA`, or `RSI` instances (`2–500` period)
- **Overlays:** `SMA`, `EMA`, **Bollinger Bands (`BB`)**, **VWAP** (UTC daily reset), **Ichimoku Cloud** (`9, 26, 52, 26`), Volume
- **Synced Sub-Panes:** `RSI` (Wilder), **Stochastic RSI (`14, 14, 3, 3`)**, `MACD (12, 26, 9)`, **ATR (`14`)** — all time-axis synced with the main chart
- **TradingView-Style Stacked Legend:** Active indicators (`Vol` included) appear semi-transparent at the top-left of the chart with inline **Hide/Show** and **Remove** buttons on hover

### Right Panel & Local Alerts
- **Watchlist (Favorites):** Live price & 24h change %, **drag-and-drop reordering**, add/remove symbols, color flags, and drawing count badges
- **Object Tree:** Manage every drawing on the active symbol (select, lock, hide/show, delete)
- **Symbol Notes:** Auto-saved per-symbol trade journal & analysis notes included in JSON backups
- **Local Price Alerts:** Right-click any price level to set an `above / below` alert triggered automatically on live ticks

### Backup & Portability (`localStorage` + JSON)
- Schema-validated with **Zod** (`schemaVersion: 1`)
- One-click **Export JSON** (`chartapp-backup-YYYY-MM-DD.json`)
- **Import JSON** with live preview stats and two modes: **Merge** or **Replace**
- Safe `QuotaExceededError` detection with user warning banner

---

## Free Market Data APIs (Zero Keys Required)

| Provider | Protocol | Live Coverage | Notes |
|---|---|---|---|
| **Binance Public API** | REST + WebSocket | **All active `TRADING` pairs** (`exchangeInfo`) | Free, 24/7 live candles (up to 2,000 bars), no API key |
| **Coinbase Exchange Public API** | REST + WebSocket | **All `online` pairs** (`products`) | Free, direct USD spot pairs (~1,200 bars via pagination), no API key |
| **Cross-Provider Fallback** | Automatic | `BTC`, `ETH`, `SOL`, `ADA`, `AVAX`, `LINK` | Automatically falls back between Binance ↔ Coinbase on error |
| **CSV Import** | Local File | Any custom ticker | Upload any OHLCV CSV (`time, open, high, low, close, volume`) |
| **Demo Generator** | Built-in | Any symbol | Deterministic offline fallback when APIs are unreachable |

### Built-In Commodity & TRY Aliases
| Symbol | Formula / Source | Description |
|---|---|---|
| `XAUUSD` | Binance `PAXGUSDT` | 1:1 physical gold-backed live proxy (24/7) |
| **`XAUTRYG`** | `PAXGTRY ÷ 31.1034768` | **Live Gram Gold in TRY** (exact troy ounce → gram conversion) |
| **`USDTRY`** | Binance `USDTTRY` | Live USD / TRY proxy (24/7) |
| `BTCTRY` / `ETHTRY` | Binance Public | Live BTC & ETH in TRY |

---

## Architecture

```mermaid
flowchart LR
    UI["TradingView UI (React 19)"] --> Store["Zustand Store + Undo/Redo + Alerts"]
    Store --> Storage["localStorage + Zod JSON Export/Import"]
    UI --> Chart["lightweight-charts v5 + Synced Sub-Panes"]
    UI --> Draw["60fps Canvas Drawing Engine (time/price anchors)"]
    UI --> Search["Live Symbol Directory (2,000+ Pairs)"]
    UI --> Market["MarketDataProvider + Cross-Fallback"]
    Market --> Binance["Binance Public REST/WS (2,000 bars)"]
    Market --> Coinbase["Coinbase Public REST/WS (1,200 bars)"]
    Market --> Local["CSV Upload / Demo Fallback"]
```

---

## Quick Start

```bash
git clone https://github.com/onursercanyilmaz/chartapp.git
cd chartapp
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Scripts

```bash
npm run dev         # Start development server
npm run build       # Type-check and build code-split production bundle
npm run preview     # Preview production build locally
npm test            # Run Vitest suite (65 tests across 9 files)
npm run test:watch  # Run tests in watch mode
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Z` | Undo last drawing change (per symbol) |
| `Ctrl + Y` / `Ctrl + Shift + Z` | Redo drawing change |
| `Delete` / `Backspace` | Delete selected drawing |
| `Escape` | Cancel active drawing / close menu / return to cursor |

---

## Roadmap

- [x] Drag-to-move & anchor handle resizing directly in cursor mode
- [x] Multi-EMA ribbon, Ichimoku Cloud, Stoch RSI, VWAP, ATR & synced sub-panes
- [x] TradingView-style stacked indicator legend with inline hide/remove
- [x] OLS Regression Trend (`±2σ`), Trend Angle, 3-point Arc (Cup), Fib Channel & independent SL/TP `R:R`
- [x] Bar Replay backtest mode, right-click context menu & local price alerts
- [x] Dynamic search across all live Binance & Coinbase pairs + `USDTRY` & `XAUTRYG` (Gram Gold)
- [x] Multi-year historical candle pagination & Vite `manualChunks` code splitting
- [x] GitHub Actions CI workflow (`npm test` + `npm run build`)
- [ ] Optional user-provided **Twelve Data API key** for direct spot FX `XAU/USD`
- [x] Multi-chart split layout (`1x1`, `2x1`, `2x2`)
- [x] Responsive mobile drawer & live README preview screenshot
- [x] Desktop packaging guide via **Tauri** (`docs/DESKTOP.md`)
- [ ] Playwright E2E tests for canvas drawing interactions

---

## Testing & Contributing

All **9 test suites (65 tests)** cover mathematical accuracy of indicators and drawing tools (OLS regression, Bezier arc midpoint, Fib ratios, `R:R`, troy-ounce → gram conversion), `localStorage` & Zod schema round-trips, live symbol directory merging, CSV parsing, candle countdown, store undo/redo/alerts/import-merge-replace, i18n key parity, and UI integration.

See **[CONTRIBUTING.md](CONTRIBUTING.md)** for full instructions on adding new test cases and submitting pull requests.

---

## License

Released under the **[MIT License](LICENSE)**.
