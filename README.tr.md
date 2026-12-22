<div align="center">

<img src="public/logo.svg" alt="ChartApp Logo" width="88" height="88" />

# ChartApp

**Açık kaynak, yerel öncelikli (local-first) TradingView benzeri grafik ve teknik analiz uygulaması.**

Sunucu yok. Hesap yok. API anahtarı yok. Tüm çizimleriniz, favorileriniz, indikatörleriniz, fiyat alarmlarınız ve notlarınız tarayıcınızda (`localStorage`) saklanır ve tek tıkla **JSON olarak dışa/içe aktarılabilir**.

[**Canlı Demo**](https://chartapp.weboneapps.com) · [**English**](README.md) · [**Türkçe**](README.tr.md) · [**Katkı & Test Rehberi**](CONTRIBUTING.md)

[![Canlı Demo](https://img.shields.io/badge/Canl%C4%B1%20Demo-chartapp.weboneapps.com-2962ff?style=flat)](https://chartapp.weboneapps.com)
[![GitHub Pages](https://img.shields.io/badge/Mirror-GitHub%20Pages-1e222d?style=flat&logo=github)](https://onursercanyilmaz.github.io/chartapp/)
[![Masaüstü İndir](https://img.shields.io/badge/Masa%C3%BCst%C3%BC-Windows%20%7C%20macOS%20%7C%20Linux-26a69a?style=flat)](https://github.com/onursercanyilmaz/chartapp/releases/latest)
[![CI](https://github.com/onursercanyilmaz/chartapp/actions/workflows/ci.yml/badge.svg)](https://github.com/onursercanyilmaz/chartapp/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)
![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)
![Tests](https://img.shields.io/badge/Tests-65%20passed-26a69a.svg)
![Zero API Keys](https://img.shields.io/badge/API%20Keys-Gerekmez-26a69a.svg)

</div>

<p align="center">
  <img src="public/preview.png" alt="ChartApp Canlı Ekran Görüntüsü" width="100%" />
</p>

---

## Neden ChartApp?

- **Ücretsiz ve Token Gerektirmez:** **Binance** ve **Coinbase** public API'lerinden **2.000+ canlı çift** (`XAUUSD`, **`XAUTRYG` Gram Altın**, **`USDTRY`**, kripto ve forex) otomatik yüklenir ve aranabilir.
- **Tam Veri Sahipliği (`localStorage`):** Tüm çizimler, favoriler, göstergeler, alarmlar ve notlar tarayıcınızda saklanır; **Zod** doğrulamalı JSON ile yedeklenip taşınabilir.
- **TradingView Deneyimi:** Koyu/açık tema, sol araç çubuğu + hızlı erişim düğmeleri, yüzen stil çubuğu, **sağ tık bağlam menüsü**, **Bar Replay (Backtest)** modu ve anlık **Türkçe / İngilizce (`TR / EN`)** çift dil desteği.
- **60 FPS Mantıksal Koordinatlı Çizimler:** Tüm çizimler piksel değil **`{ time, price }`** çiftleriyle tutulur; binary-search interpolasyon ve `requestAnimationFrame` senkronu sayesinde zoom, pan, Y-ekseni sürükleme, pencere boyutu ve zaman dilimi değişimlerinde (`1m ↔ 1M`) çizimler mumlara milimetrik yapışık kalır.

---

## Özellikler

### Grafik Motoru & Backtest
- TradingView açık kaynak **[`lightweight-charts`](https://github.com/tradingview/lightweight-charts) v5** (Apache 2.0)
- **7 Grafik Tipi:** Mum *(varsayılan)*, İçi Boş Mum, Heikin Ashi, Çubuk (Bar), Çizgi, Alan, Baseline
- **9 Zaman Dilimi:** `1m`, `5m`, `15m`, `30m`, `1h`, `4h`, `1D`, `1W`, `1M`
- **Çok Yıllı Geçmiş (Sayfalama):** Binance (**2.000 mum** / `1D`'de ~5.5 yıl) ve Coinbase (**~1.200 mum** / `1D`'de ~3.3 yıl)
- **Bar Replay Modu:** `1x / 2x / 5x` hızında geçmiş mumları adım adım oynatma/durdurma
- Canlı OHLC bilgi satırı, **canlı mum kapanış geri sayım sayacı**, hacim, `log` / `auto` ölçek, **sağ tık menüsü** ve PNG ekran görüntüsü indirme

### Teknik Analiz Çizim Araçları
Her çizim **sembole özel** kaydedilir:
- **Trend & Çizgiler:** Trend Çizgisi, Işın (Ray), Bilgi Çizgisi, Uzatılmış Çizgi, **Trend Açısı (`°`)**, Yatay Çizgi, Yatay Işın, Dikey Çizgi, Çapraz Çizgi, Paralel Kanal, **OLS Regresyon Trend Kanalı (`±2σ`)**
- **Fibonacci:** Fib Düzeltme, Fib Uzatma, **Fib Kanalı (`Fib Channel`)**
- **Şekiller & Serbest:** Dikdörtgen, Elips/Daire, Üçgen, **3 Noktalı Yay (`Arc / Cup & Handle`)**, Serbest Fırça, Fosforlu Kalem
- **Metin & Etiketler:** Metin, Konuşma Balonu, Fiyat Etiketi
- **Pozisyon & Ölçüm:** Bağımsız **`Entry / TP / SL`** tutamaçlı **Long / Short Pozisyon (`R:R`)**, Fiyat Aralığı, Tarih Aralığı, Tarih & Fiyat Aralığı, Cetvel
- **Hızlı Erişim & Kontroller:** Sol çubukta `Regression Trend`, `Parallel Channel`, `Horizontal Line`, `Price Range`, `Date Range`, `Ruler` hızlı düğmeleri, Mıknatıs modu (OHLC), `cursor` modunda sürükle-taşı/boyutlandır, `Ctrl+Z` / `Ctrl+Y`, yüzen stil çubuğu

### Teknik Göstergeler & Sol Üst Liste
- **Tek Tıkla Çoklu EMA Seti (`20 / 50 / 100 / 200`):** 4 farklı renkli EMA çizgisini tek tıkla ekler
- **Özel Periyot & Renk Ekleyici:** `EMA`, `SMA` veya `RSI` için sınırsız sayıda özel periyot (`2–500`)
- **Overlay:** `SMA`, `EMA`, **Bollinger Bantları**, **VWAP** (UTC günlük sıfırlamalı), **Ichimoku Bulutu (`9, 26, 52, 26`)**, Hacim
- **Zaman Ekseni Senkronlu Alt Paneller:** `RSI`, **Stokastik RSI (`14, 14, 3, 3`)**, `MACD (12, 26, 9)`, **ATR (`14`)**
- **TradingView Tarzı Sol Üst Liste:** Ekli tüm göstergeler (`Vol` dahil) yarı saydam olarak listelenir; üzerine gelince **Gizle / Göster** ve **Kaldır** düğmeleri çıkar

### Sağ Panel & Yerel Fiyat Alarmları
- **Favoriler (Watchlist):** Anlık fiyat ve 24s değişim %, **sürükle-bırak sıralama**, renkli etiketler, çizim sayısı rozeti
- **Nesne Ağacı:** Aktif sembolün tüm çizimlerini seçme, kilitleme, gizleme/gösterme ve silme
- **Notlar:** Sembol bazlı otomatik kaydedilen analiz notları
- **Yerel Fiyat Alarmları:** Grafikte sağ tıkla `above / below` alarmı kurma; canlı fiyat hedefi geçtiğinde tek seferlik bildirim

---

## Ücretsiz Veri Kaynağı API'leri (Token Gerekmez)

| Sağlayıcı | Protokol | Kapsam | Açıklama |
|---|---|---|---|
| **Binance Public API** | REST + WebSocket | **Tüm aktif `TRADING` pariteleri** | Ücretsiz, 7/24 canlı (2.000 mum), API key yok |
| **Coinbase Exchange Public API** | REST + WebSocket | **Tüm `online` pariteler** | Ücretsiz, USD spot pariteler (~1.200 mum sayfalama), API key yok |
| **Çapraz Otomatik Fallback** | Otomatik | `BTC`, `ETH`, `SOL`, `ADA`, `AVAX`, `LINK` | Binance ↔ Coinbase arası otomatik yedekleme |
| **CSV İçe Aktar / Demo** | Yerel | İstediğiniz sembol | Offline CSV yükleme ve deterministik demo modu |

### Hazır Emtia & TL Pariteleri
| Sembol | Formül / Kaynak | Açıklama |
|---|---|---|
| `XAUUSD` | Binance `PAXGUSDT` | 1:1 fiziksel altın destekli canlı proxy (7/24) |
| **`XAUTRYG`** | `PAXGTRY ÷ 31.1034768` | **Canlı Gram Altın / TL** (ons → gram kesin dönüşüm) |
| **`USDTRY`** | Binance `USDTTRY` | Canlı Dolar / TL proxy (7/24) |
| `BTCTRY` / `ETHTRY` | Binance Public | Canlı BTC ve ETH TL pariteleri |

---

## Kurulum ve Komutlar

```bash
git clone https://github.com/onursercanyilmaz/chartapp.git
cd chartapp
npm install
npm run dev
```

```bash
npm run dev         # Geliştirme sunucusu (http://localhost:5173)
npm run build       # TypeScript kontrolü ve kod bölünmüş üretim derlemesi
npm test            # Tüm Vitest testleri (9 dosya, 65 test)
npm run test:watch  # Testleri izleme modunda çalıştırır
```

---

## Test ve Katkı

9 test dosyasında toplam **65 otomatik test** (indikatör matematiği, OLS regresyon, Bezier Arc, Fib oranları, R:R, ons→gram dönüşümü, `localStorage` & Zod `round-trip`, canlı sembol birleştirme, CSV ayrıştırma, mum geri sayım sayacı, store/alert/undo/redo, TR/EN çeviri eşleşmesi ve UI testleri) bulunur.

Detaylar için **[CONTRIBUTING.md](CONTRIBUTING.md)** dosyasına göz atın.

---

## Lisans

**[MIT Lisansı](LICENSE)** ile yayınlanmıştır.
