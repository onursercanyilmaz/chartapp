# Desktop App Packaging (Tauri)

ChartApp is built with **Vite + React + TypeScript**, so it can be wrapped as a lightweight (~10 MB) native desktop app for **Windows, macOS, and Linux** using [Tauri](https://v2.tauri.app/).

## Prerequisites

- [Rust](https://rustup.rs/) (`stable`)
- Node.js `>= 20`
- Platform build tools (WebView2 / Visual Studio C++ Build Tools on Windows, Xcode CLI tools on macOS, `libwebkit2gtk` on Linux)

## Setup & Build

```bash
# Install Tauri CLI in the project
npm install -D @tauri-apps/cli

# Initialize Tauri scaffold (answer defaults: dist, http://localhost:5173, npm run dev, npm run build)
npx tauri init

# Run desktop app in development
npx tauri dev

# Build native installer (.exe / .msi / .dmg / .AppImage)
npx tauri build
```

All `localStorage` drawings, watchlists, indicators, alerts, and notes work offline inside the native WebView, and JSON Export/Import remains fully compatible with the web version.
