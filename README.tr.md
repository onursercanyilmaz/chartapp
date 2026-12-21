<div align="center">

# ChartApp

**Açık kaynak, yerel öncelikli (local-first) TradingView benzeri grafik ve teknik analiz uygulaması.**

Sunucu yok. Hesap yok. API anahtarı yok. Tüm çizimleriniz, favorileriniz, indikatörleriniz ve notlarınız tarayıcınızda (`localStorage`) saklanır ve tek tıkla **JSON olarak dışa/içe aktarılabilir**.

[**English**](README.md) · [**Türkçe**](README.tr.md) · [**Katkı & Test Rehberi**](CONTRIBUTING.md)

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)
![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)
![Tests](https://img.shields.io/badge/Tests-49%20passed-26a69a.svg)
![Zero API Keys](https://img.shields.io/badge/API%20Keys-Gerekmez-26a69a.svg)

</div>

---

## Neden ChartApp?

Çoğu grafik platformu teknik analiz çizimlerinizi abonelik duvarlarının veya bulut hesaplarının arkasına kilitler. **ChartApp** şu ilkelerle tasarlandı:

- **Ücretsiz ve Token Gerektirmez:** **Binance** ve **Coinbase** açık/public API'lerinden doğrudan canlı veri akışı (ek olarak **CSV yükleme** ve çevrimdışı **Demo** modu).
- **Tam Veri Sahipliği (`localStorage`):** Tüm çizimler, favoriler, göstergeler ve notlar otomatik olarak tarayıcıda saklanır; doğrulanmış JSON dosyasıyla yedeklenebilir veya başka cihaza taşınabilir.
- **TradingView Deneyimi:** Koyu/açık tema, sol gruplu çizim araç çubuğu, yüzen stil çubuğu, sağ panel, klavye kısayolları ve anlık **Türkçe / İngilizce (`TR / EN`)** çift dil desteği.
- **Mantıksal Koordinatlı Çizimler:** Tüm çizimler piksel olarak değil **`{ time, price }`** çiftleriyle kaydedilir. Ekran boyutu değişse, yakınlaştırma/kaydırma yapılsa veya zaman dilimi değiştirilse bile çizimleriniz gerçek fiyat/zaman noktasına yapışık kalır.

---

## Özellikler

### Grafik Motoru
- TradingView'ın açık kaynak **[`lightweight-charts`](https://github.com/tradingview/lightweight-charts) v5** (Apache 2.0) motoru
- **7 Grafik Tipi:** Mum *(varsayılan)*, İçi Boş Mum, Heikin Ashi, Çubuk (Bar), Çizgi, Alan, Baseline
- **9 Zaman Dilimi:** `1m`, `5m`, `15m`, `30m`, `1h`, `4h`, `1D`, `1W`, `1M`
- Canlı OHLC bilgi satırı, hacim (volume), `log` / `auto` ölçek, tarih aralığı kısayolları (`1G`, `5G`, `1A`, `3A`, `6A`, `1Y`, `Tümü`) ve PNG ekran görüntüsü indirme

### Teknik Analiz Çizim Araçları
Her çizim **sembole özel** kaydedilir (ör. `XAUUSD` çizimleri `BTCUSD`'den tamamen ayrıdır):
- **Trend & Çizgiler:** Trend Çizgisi, Işın (Ray), Bilgi Çizgisi, Uzatılmış Çizgi, Yatay Çizgi, Yatay Işın, Dikey Çizgi, Çapraz Çizgi, Paralel Kanal
- **Fibonacci:** Fib Düzeltme, Fib Uzatma
- **Şekiller & Serbest:** Dikdörtgen, Elips/Daire, Üçgen, Serbest Fırça, Fosforlu Kalem
- **Metin & Etiketler:** Metin, Konuşma Balonu, Fiyat Etiketi
- **Pozisyon & Ölçüm:** Long Pozisyon (R:R kutusu), Short Pozisyon (R:R kutusu), Fiyat Aralığı, Tarih Aralığı, Tarih & Fiyat Aralığı, Cetvel
- **Yardımcılar:** Zayıf/Güçlü **Mıknatıs Modu** (OHLC'ye otomatik yapışma), Çizim Modunda Kal, Tümünü Kilitle/Gizle, Silgi, Geri Al/İleri Al (`Ctrl+Z` / `Ctrl+Y`) ve Yüzen Stil Çubuğu

### Sağ Panel
- **Favoriler (Watchlist):** Anlık fiyat ve 24s değişim %, sembol ekle/sil/sırala, renkli etiket bayrakları ve çizim sayısı rozeti
- **Nesne Ağacı (Object Tree):** Aktif sembole ait tüm çizimleri listele, kilitle, gizle/göster veya sil
- **Notlar:** Sembol bazlı otomatik kaydedilen analiz notları (JSON yedeğine dahildir)

### Teknik Göstergeler
- **Ana Grafik Üzerinde:** SMA, EMA, Bollinger Bantları, Hacim (Volume)
- **Alt Panellerde:** RSI (Wilder), MACD (çizgi, sinyal, histogram)

### JSON Yedekleme & Geri Yükleme
- **Zod** şema doğrulaması (`schemaVersion: 1`)
- Tek tıkla **JSON İndir** (`chartapp-backup-YYYY-AA-GG.json`)
- **JSON İçe Aktar:** Önizleme özetiyle **Birleştir (Merge)** veya **Üzerine Yaz (Replace)** seçenekleri

---

## Ücretsiz Veri Kaynağı API'leri (Token Gerekmez)

| Sağlayıcı | Protokol | Örnek Semboller | Açıklama |
|---|---|---|---|
| **Binance Public API** | REST + WebSocket | `PAXGUSDT` (`XAUUSD` proxy), `SOLUSDT`, `BNBUSDT`, `XRPUSDT`, `BTCUSDT` | Ücretsiz, 7/24 canlı mum, API key yok |
| **Coinbase Exchange Public API** | REST + WebSocket | `BTC-USD`, `ETH-USD`, `AVAX-USD`, `SOL-USD` | Ücretsiz, doğrudan USD pariteleri, API key yok |
| **CSV İçe Aktar** | Yerel Dosya | İstediğiniz sembol | `time, open, high, low, close, volume` sütunlu CSV yükleme |
| **Demo Üreteci** | Yerleşik | İstediğiniz sembol | İnternet yokken deterministik çevrimdışı mod |

> **`XAUUSD` Notu:** Altın (`XAUUSD`), ücretsiz ve token gerektirmeyen 7/24 canlı fiyat için Binance üzerindeki 1:1 fiziksel altın destekli **`PAXGUSDT`** paritesini kullanır. İsterseniz kendi aracı kurum CSV verinizi de yükleyebilirsiniz.

---

## Kurulum ve Çalıştırma

```bash
git clone https://github.com/KULLANICI_ADINIZ/chartapp.git
cd chartapp
npm install
npm run dev
```

### Komutlar

```bash
npm run dev         # Geliştirme sunucusunu başlatır
npm run build       # TypeScript kontrolü ve üretim derlemesi
npm test            # Tüm Vitest testlerini çalıştırır (40 test)
npm run test:watch  # Testleri izleme modunda çalıştırır
```

---

## Test ve Katkı

7 test dosyasında toplam **40 otomatik test** bulunur (indikatörler, çizim geometrisi, `localStorage` & Zod şeması, CSV/piyasa yardımcıları, store/undo/redo/import, TR/EN çeviri eşleşmesi ve UI bileşen testleri).

Yeni test case ekleme kuralları ve gereksinimler için **[CONTRIBUTING.md](CONTRIBUTING.md)** dosyasına göz atın.

---

## Lisans

**[MIT Lisansı](LICENSE)** ile açık kaynak olarak yayınlanmıştır.
