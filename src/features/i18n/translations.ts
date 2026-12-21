import type { Language } from '../../types';

export interface Translations {
  appName: string;
  searchSymbol: string;
  searchPlaceholder: string;
  indicators: string;
  undo: string;
  redo: string;
  screenshot: string;
  exportJson: string;
  importJson: string;
  backup: string;
  themeDark: string;
  themeLight: string;
  fullscreen: string;
  language: string;
  noResults: string;
  live: string;
  connecting: string;
  offlineDemo: string;
  providerBinance: string;
  providerCoinbase: string;
  providerDemo: string;
  providerCsv: string;
  all: string;
  gold: string;
  crypto: string;
  forex: string;
  custom: string;

  // Chart types
  chartTypes: {
    candlestick: string;
    hollow_candle: string;
    heikin_ashi: string;
    bar: string;
    line: string;
    area: string;
    baseline: string;
  };

  // Drawing groups & tools
  toolGroups: {
    cursors: string;
    trend: string;
    fib: string;
    shapes: string;
    annotation: string;
    prediction: string;
    measure: string;
  };
  tools: {
    cursor: string;
    dot: string;
    arrow_cursor: string;
    eraser: string;
    trend_line: string;
    ray: string;
    info_line: string;
    extended_line: string;
    trend_angle: string;
    horizontal_line: string;
    horizontal_ray: string;
    vertical_line: string;
    cross_line: string;
    parallel_channel: string;
    regression_trend: string;
    fib_retracement: string;
    fib_extension: string;
    fib_channel: string;
    brush: string;
    highlighter: string;
    rectangle: string;
    ellipse: string;
    triangle: string;
    arc: string;
    text: string;
    callout: string;
    price_label: string;
    long_position: string;
    short_position: string;
    price_range: string;
    date_range: string;
    date_price_range: string;
    ruler: string;
  };

  // Toolbar controls
  magnetOff: string;
  magnetWeak: string;
  magnetStrong: string;
  stayInDrawingMode: string;
  lockAllDrawings: string;
  hideAllDrawings: string;
  clearSymbolDrawings: string;
  clearConfirm: string;
  deleteSelected: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;

  // Right panel
  watchlist: string;
  objectTree: string;
  notes: string;
  addSymbol: string;
  remove: string;
  symbolCol: string;
  lastCol: string;
  chgCol: string;
  noDrawings: string;
  noDrawingsHint: string;
  notesPlaceholder: string;
  notesSaved: string;
  moveUp: string;
  moveDown: string;
  show: string;
  hide: string;
  lock: string;
  unlock: string;
  rename: string;
  delete: string;
  flag: string;

  // Floating toolbar / drawing props
  color: string;
  fill: string;
  opacity: string;
  lineWidth: string;
  lineStyle: string;
  solid: string;
  dashed: string;
  dotted: string;
  editText: string;
  enterText: string;
  showAllTimeframes: string;
  currentTimeframeOnly: string;

  // Bottom bar
  autoScale: string;
  logScale: string;
  uploadCsv: string;
  dateRangePresets: {
    '1D': string;
    '5D': string;
    '1M': string;
    '3M': string;
    '6M': string;
    '1Y': string;
    ALL: string;
  };

  // Export/Import modal
  backupModalTitle: string;
  backupModalDesc: string;
  exportButton: string;
  exportDesc: string;
  importTitle: string;
  importChooseFile: string;
  importMerge: string;
  importReplace: string;
  importSuccess: string;
  importError: string;
  importPreviewTitle: string;
  symbolsCount: string;
  drawingsCount: string;
  watchlistCount: string;
  notesCount: string;
  cancel: string;
  apply: string;
  close: string;
  save: string;
  resetWorkspace: string;
  resetWorkspaceConfirm: string;
  storageWarning: string;

  // Indicators modal
  indicatorsTitle: string;
  activeIndicators: string;
  addIndicator: string;
  period: string;
  stdDev: string;
  fast: string;
  slow: string;
  signal: string;
  indicatorNames: {
    SMA: string;
    EMA: string;
    BB: string;
    VWAP: string;
    ICHIMOKU: string;
    VOLUME: string;
    RSI: string;
    STOCH_RSI: string;
    MACD: string;
    ATR: string;
  };
  multiEmaPreset: string;
  multiEmaDesc: string;
  customPeriod: string;
  overlayIndicators: string;
  oscillatorIndicators: string;

  // Status / hints
  drawingHintClickFirst: string;
  drawingHintClickNext: string;
  drawingHintDrag: string;
  symbolAdded: string;
  symbolRemoved: string;
  csvLoaded: string;
  csvError: string;
  proxyNote: string;
  barsLoaded: string;
  copiedPng: string;

  // Context menu, alerts & replay
  ctxAddHLine: string;
  ctxAddPriceLabel: string;
  ctxAddAlert: string;
  ctxResetView: string;
  ctxLock: string;
  ctxUnlock: string;
  ctxHide: string;
  ctxDelete: string;
  alertCreated: string;
  alertTriggered: string;
  barReplay: string;
  replayExit: string;
  replayPlay: string;
  replayPause: string;
  replayPrev: string;
  replayNext: string;
}

export const translations: Record<Language, Translations> = {
  tr: {
    appName: 'ChartApp',
    searchSymbol: 'Sembol Ara',
    searchPlaceholder: 'Sembol ara... (ör. XAUUSD, BTC, ETH)',
    indicators: 'Göstergeler',
    undo: 'Geri Al (Ctrl+Z)',
    redo: 'İleri Al (Ctrl+Y)',
    screenshot: 'Ekran Görüntüsü (PNG)',
    exportJson: 'JSON Dışa Aktar',
    importJson: 'JSON İçe Aktar',
    backup: 'Yedekle / JSON',
    themeDark: 'Koyu Tema',
    themeLight: 'Açık Tema',
    fullscreen: 'Tam Ekran',
    language: 'Dil',
    noResults: 'Sonuç bulunamadı',
    live: 'Canlı',
    connecting: 'Bağlanıyor...',
    offlineDemo: 'Demo / Çevrimdışı',
    providerBinance: 'Binance',
    providerCoinbase: 'Coinbase',
    providerDemo: 'Demo',
    providerCsv: 'CSV',
    all: 'Tümü',
    gold: 'Altın',
    crypto: 'Kripto',
    forex: 'Forex',
    custom: 'Özel',

    chartTypes: {
      candlestick: 'Mum',
      hollow_candle: 'İçi Boş Mum',
      heikin_ashi: 'Heikin Ashi',
      bar: 'Çubuk (Bar)',
      line: 'Çizgi',
      area: 'Alan',
      baseline: 'Baseline',
    },

    toolGroups: {
      cursors: 'İmleçler',
      trend: 'Trend Çizgileri',
      fib: 'Fibonacci',
      shapes: 'Fırça ve Şekiller',
      annotation: 'Metin ve Etiket',
      prediction: 'Pozisyon ve Ölçüm',
      measure: 'Cetvel',
    },
    tools: {
      cursor: 'Artı (Crosshair)',
      dot: 'Nokta',
      arrow_cursor: 'Ok İmleç',
      eraser: 'Silgi',
      trend_line: 'Trend Çizgisi',
      ray: 'Işın (Ray)',
      info_line: 'Bilgi Çizgisi',
      extended_line: 'Uzatılmış Çizgi',
      trend_angle: 'Trend Açısı (°)',
      horizontal_line: 'Yatay Çizgi',
      horizontal_ray: 'Yatay Işın',
      vertical_line: 'Dikey Çizgi',
      cross_line: 'Çapraz Çizgi',
      parallel_channel: 'Paralel Kanal',
      regression_trend: 'Regresyon Trend Kanalı',
      fib_retracement: 'Fib Düzeltme',
      fib_extension: 'Fib Uzatma',
      fib_channel: 'Fib Kanalı (Fib Channel)',
      brush: 'Serbest Fırça',
      highlighter: 'Fosforlu Kalem',
      rectangle: 'Dikdörtgen (Bölge)',
      ellipse: 'Elips / Daire',
      triangle: 'Üçgen',
      arc: 'Yay (Arc / Fincan)',
      text: 'Metin',
      callout: 'Konuşma Balonu',
      price_label: 'Fiyat Etiketi',
      long_position: 'Long Pozisyon (R:R)',
      short_position: 'Short Pozisyon (R:R)',
      price_range: 'Fiyat Aralığı',
      date_range: 'Tarih Aralığı',
      date_price_range: 'Tarih & Fiyat Aralığı',
      ruler: 'Cetvel (Ölçüm)',
    },

    magnetOff: 'Mıknatıs Kapalı',
    magnetWeak: 'Zayıf Mıknatıs (OHLC)',
    magnetStrong: 'Güçlü Mıknatıs (OHLC)',
    stayInDrawingMode: 'Çizim Modunda Kal',
    lockAllDrawings: 'Tüm Çizimleri Kilitle',
    hideAllDrawings: 'Tüm Çizimleri Gizle',
    clearSymbolDrawings: 'Bu Sembolün Çizimlerini Temizle',
    clearConfirm: 'Bu sembole ait tüm çizimler silinecek. Emin misiniz?',
    deleteSelected: 'Seçili Çizimi Sil',
    zoomIn: 'Yakınlaştır',
    zoomOut: 'Uzaklaştır',
    resetZoom: 'Görünümü Sıfırla',

    watchlist: 'Favoriler',
    objectTree: 'Nesne Ağacı',
    notes: 'Notlar',
    addSymbol: 'Sembol Ekle',
    remove: 'Kaldır',
    symbolCol: 'Sembol',
    lastCol: 'Son',
    chgCol: 'Değ%',
    noDrawings: 'Bu sembolde çizim yok',
    noDrawingsHint: 'Sol araç çubuğundan bir çizim aracı seçip grafiğe çizin.',
    notesPlaceholder: 'Bu sembol için analiz notlarınız, destek/direnç seviyeleri ve işlem planınız...\n(Otomatik kaydedilir ve JSON yedeğine eklenir)',
    notesSaved: 'Otomatik kaydedildi',
    moveUp: 'Yukarı Taşı',
    moveDown: 'Aşağı Taşı',
    show: 'Göster',
    hide: 'Gizle',
    lock: 'Kilitle',
    unlock: 'Kilidi Aç',
    rename: 'Yeniden Adlandır',
    delete: 'Sil',
    flag: 'Etiket',

    color: 'Renk',
    fill: 'Dolgu',
    opacity: 'Opaklık',
    lineWidth: 'Kalınlık',
    lineStyle: 'Çizgi Stili',
    solid: 'Düz',
    dashed: 'Kesikli',
    dotted: 'Noktalı',
    editText: 'Metni Düzenle',
    enterText: 'Metin girin...',
    showAllTimeframes: 'Tüm Zaman Dilimleri',
    currentTimeframeOnly: 'Sadece Bu TF',

    autoScale: 'auto',
    logScale: 'log',
    uploadCsv: 'CSV Yükle',
    dateRangePresets: {
      '1D': '1G',
      '5D': '5G',
      '1M': '1A',
      '3M': '3A',
      '6M': '6A',
      '1Y': '1Y',
      ALL: 'Tümü',
    },

    backupModalTitle: 'JSON Yedekleme & Geri Yükleme',
    backupModalDesc:
      'Tüm favorileriniz, sembol bazlı teknik analiz çizimleriniz, notlarınız, indikatörleriniz ve ayarlarınız tarayıcınızın localStorage alanında saklanır. İstediğiniz zaman JSON olarak dışa veya içe aktarabilirsiniz.',
    exportButton: 'JSON İndir',
    exportDesc: 'Tüm çalışma alanını tarih damgalı tek bir JSON dosyası olarak indirir.',
    importTitle: 'JSON Dosyasından İçe Aktar',
    importChooseFile: 'JSON Dosyası Seç',
    importMerge: 'Birleştir (Merge)',
    importReplace: 'Üzerine Yaz (Replace)',
    importSuccess: 'Veriler başarıyla içe aktarıldı.',
    importError: 'Geçersiz veya bozuk JSON dosyası.',
    importPreviewTitle: 'Yedek İçeriği Önizleme',
    symbolsCount: 'Çizimli Sembol',
    drawingsCount: 'Toplam Çizim',
    watchlistCount: 'Favori Sembol',
    notesCount: 'Notlu Sembol',
    cancel: 'İptal',
    apply: 'Uygula',
    close: 'Kapat',
    save: 'Kaydet',
    resetWorkspace: 'Çalışma Alanını Sıfırla',
    resetWorkspaceConfirm: 'Tüm çizimler, favoriler ve notlar varsayılana sıfırlanacak. Devam edilsin mi?',
    storageWarning: 'Tarayıcı depolama alanı dolmak üzere. Lütfen JSON yedeğinizi alın.',

    indicatorsTitle: 'Teknik Göstergeler',
    activeIndicators: 'Aktif Göstergeler',
    addIndicator: 'Ekle',
    period: 'Periyot',
    stdDev: 'Std Sapma',
    fast: 'Hızlı',
    slow: 'Yavaş',
    signal: 'Sinyal',
    indicatorNames: {
      SMA: 'Basit Hareketli Ortalama (SMA)',
      EMA: 'Üssel Hareketli Ortalama (EMA)',
      BB: 'Bollinger Bantları (BB)',
      VWAP: 'Hacim Ağırlıklı Ort. Fiyat (VWAP)',
      ICHIMOKU: 'Ichimoku Bulutu (Ichimoku Cloud)',
      VOLUME: 'Hacim (Volume)',
      RSI: 'Göreceli Güç Endeksi (RSI)',
      STOCH_RSI: 'Stokastik RSI (Stoch RSI)',
      MACD: 'MACD (12, 26, 9)',
      ATR: 'Ortalama Gerçek Aralık (ATR)',
    },
    multiEmaPreset: 'Çoklu EMA Seti (20 / 50 / 100 / 200)',
    multiEmaDesc: 'Tek tıkla 4 farklı renkli EMA çizgisi ekler',
    customPeriod: 'Özel Periyot',
    overlayIndicators: 'Grafik Üzeri Göstergeler (Overlay)',
    oscillatorIndicators: 'Alt Panel Osilatörleri',

    drawingHintClickFirst: 'Başlangıç noktası için grafiğe tıklayın',
    drawingHintClickNext: 'Sonraki nokta için tıklayın (İptal: Esc)',
    drawingHintDrag: 'Çizmek için sürükleyin',
    symbolAdded: 'favorilere eklendi',
    symbolRemoved: 'favorilerden kaldırıldı',
    csvLoaded: 'CSV verisi yüklendi',
    csvError: 'CSV dosyası okunamadı. Gerekli sütunlar: time, open, high, low, close',
    proxyNote: 'PAXGUSDT üzerinden ücretsiz canlı altın fiyatı',
    barsLoaded: 'mum',
    copiedPng: 'Grafik PNG olarak indirildi',

    ctxAddHLine: 'Bu fiyatta Yatay Çizgi ekle',
    ctxAddPriceLabel: 'Bu fiyatta Fiyat Etiketi ekle',
    ctxAddAlert: 'Bu fiyatta Alarm kur',
    ctxResetView: 'Görünümü Sıfırla',
    ctxLock: 'Çizimi Kilitle',
    ctxUnlock: 'Kilidi Aç',
    ctxHide: 'Çizimi Gizle',
    ctxDelete: 'Çizimi Sil',
    alertCreated: 'Fiyat alarmı kuruldu',
    alertTriggered: 'ALARM TETİKLENDİ',
    barReplay: 'Bar Replay',
    replayExit: 'Çık',
    replayPlay: 'Oynat',
    replayPause: 'Duraklat',
    replayPrev: 'Önceki mum',
    replayNext: 'Sonraki mum',
  },

  en: {
    appName: 'ChartApp',
    searchSymbol: 'Search Symbol',
    searchPlaceholder: 'Search symbol... (e.g. XAUUSD, BTC, ETH)',
    indicators: 'Indicators',
    undo: 'Undo (Ctrl+Z)',
    redo: 'Redo (Ctrl+Y)',
    screenshot: 'Screenshot (PNG)',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    backup: 'Backup / JSON',
    themeDark: 'Dark Theme',
    themeLight: 'Light Theme',
    fullscreen: 'Fullscreen',
    language: 'Language',
    noResults: 'No results found',
    live: 'Live',
    connecting: 'Connecting...',
    offlineDemo: 'Demo / Offline',
    providerBinance: 'Binance',
    providerCoinbase: 'Coinbase',
    providerDemo: 'Demo',
    providerCsv: 'CSV',
    all: 'All',
    gold: 'Gold',
    crypto: 'Crypto',
    forex: 'Forex',
    custom: 'Custom',

    chartTypes: {
      candlestick: 'Candles',
      hollow_candle: 'Hollow Candles',
      heikin_ashi: 'Heikin Ashi',
      bar: 'Bars',
      line: 'Line',
      area: 'Area',
      baseline: 'Baseline',
    },

    toolGroups: {
      cursors: 'Cursors',
      trend: 'Trend Line Tools',
      fib: 'Fibonacci',
      shapes: 'Brush & Shapes',
      annotation: 'Text & Annotation',
      prediction: 'Position & Measure',
      measure: 'Ruler',
    },
    tools: {
      cursor: 'Crosshair',
      dot: 'Dot',
      arrow_cursor: 'Arrow',
      eraser: 'Eraser',
      trend_line: 'Trend Line',
      ray: 'Ray',
      info_line: 'Info Line',
      extended_line: 'Extended Line',
      trend_angle: 'Trend Angle (°)',
      horizontal_line: 'Horizontal Line',
      horizontal_ray: 'Horizontal Ray',
      vertical_line: 'Vertical Line',
      cross_line: 'Cross Line',
      parallel_channel: 'Parallel Channel',
      regression_trend: 'Regression Trend',
      fib_retracement: 'Fib Retracement',
      fib_extension: 'Fib Extension',
      fib_channel: 'Fib Channel',
      brush: 'Brush',
      highlighter: 'Highlighter',
      rectangle: 'Rectangle',
      ellipse: 'Ellipse / Circle',
      triangle: 'Triangle',
      arc: 'Arc (Cup Curve)',
      text: 'Text',
      callout: 'Callout',
      price_label: 'Price Label',
      long_position: 'Long Position (R:R)',
      short_position: 'Short Position (R:R)',
      price_range: 'Price Range',
      date_range: 'Date Range',
      date_price_range: 'Date & Price Range',
      ruler: 'Measure (Ruler)',
    },

    magnetOff: 'Magnet Off',
    magnetWeak: 'Weak Magnet (OHLC)',
    magnetStrong: 'Strong Magnet (OHLC)',
    stayInDrawingMode: 'Stay in Drawing Mode',
    lockAllDrawings: 'Lock All Drawings',
    hideAllDrawings: 'Hide All Drawings',
    clearSymbolDrawings: 'Clear Drawings for Symbol',
    clearConfirm: 'All drawings for this symbol will be deleted. Are you sure?',
    deleteSelected: 'Delete Selected Drawing',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    resetZoom: 'Reset View',

    watchlist: 'Watchlist',
    objectTree: 'Object Tree',
    notes: 'Notes',
    addSymbol: 'Add Symbol',
    remove: 'Remove',
    symbolCol: 'Symbol',
    lastCol: 'Last',
    chgCol: 'Chg%',
    noDrawings: 'No drawings for this symbol',
    noDrawingsHint: 'Select a drawing tool from the left toolbar to draw on the chart.',
    notesPlaceholder: 'Your analysis notes, support/resistance levels and trade plan for this symbol...\n(Auto-saved and included in JSON backups)',
    notesSaved: 'Auto-saved',
    moveUp: 'Move Up',
    moveDown: 'Move Down',
    show: 'Show',
    hide: 'Hide',
    lock: 'Lock',
    unlock: 'Unlock',
    rename: 'Rename',
    delete: 'Delete',
    flag: 'Flag',

    color: 'Color',
    fill: 'Fill',
    opacity: 'Opacity',
    lineWidth: 'Width',
    lineStyle: 'Style',
    solid: 'Solid',
    dashed: 'Dashed',
    dotted: 'Dotted',
    editText: 'Edit Text',
    enterText: 'Enter text...',
    showAllTimeframes: 'All Timeframes',
    currentTimeframeOnly: 'This TF Only',

    autoScale: 'auto',
    logScale: 'log',
    uploadCsv: 'Upload CSV',
    dateRangePresets: {
      '1D': '1D',
      '5D': '5D',
      '1M': '1M',
      '3M': '3M',
      '6M': '6M',
      '1Y': '1Y',
      ALL: 'All',
    },

    backupModalTitle: 'JSON Backup & Restore',
    backupModalDesc:
      'All your watchlist items, per-symbol drawings, notes, indicators, and preferences are stored in localStorage. You can export or import them as JSON anytime.',
    exportButton: 'Download JSON',
    exportDesc: 'Downloads the entire workspace as a timestamped JSON file.',
    importTitle: 'Import from JSON File',
    importChooseFile: 'Choose JSON File',
    importMerge: 'Merge',
    importReplace: 'Replace',
    importSuccess: 'Workspace imported successfully.',
    importError: 'Invalid or corrupted JSON file.',
    importPreviewTitle: 'Backup Preview',
    symbolsCount: 'Symbols with Drawings',
    drawingsCount: 'Total Drawings',
    watchlistCount: 'Watchlist Items',
    notesCount: 'Notes',
    cancel: 'Cancel',
    apply: 'Apply',
    close: 'Close',
    save: 'Save',
    resetWorkspace: 'Reset Workspace',
    resetWorkspaceConfirm: 'All drawings, watchlist items, and notes will be reset to defaults. Continue?',
    storageWarning: 'Browser storage is nearly full. Please export a JSON backup.',

    indicatorsTitle: 'Technical Indicators',
    activeIndicators: 'Active Indicators',
    addIndicator: 'Add',
    period: 'Period',
    stdDev: 'Std Dev',
    fast: 'Fast',
    slow: 'Slow',
    signal: 'Signal',
    indicatorNames: {
      SMA: 'Simple Moving Average (SMA)',
      EMA: 'Exponential Moving Average (EMA)',
      BB: 'Bollinger Bands (BB)',
      VWAP: 'Volume Weighted Avg Price (VWAP)',
      ICHIMOKU: 'Ichimoku Cloud',
      VOLUME: 'Volume',
      RSI: 'Relative Strength Index (RSI)',
      STOCH_RSI: 'Stochastic RSI (Stoch RSI)',
      MACD: 'MACD (12, 26, 9)',
      ATR: 'Average True Range (ATR)',
    },
    multiEmaPreset: 'Multi-EMA Ribbon (20 / 50 / 100 / 200)',
    multiEmaDesc: 'Adds 4 color-coded EMA lines in one click',
    customPeriod: 'Custom Period',
    overlayIndicators: 'Chart Overlays',
    oscillatorIndicators: 'Sub-pane Oscillators',

    drawingHintClickFirst: 'Click on the chart to place the first point',
    drawingHintClickNext: 'Click to place the next point (Cancel: Esc)',
    drawingHintDrag: 'Drag on the chart to draw',
    symbolAdded: 'added to watchlist',
    symbolRemoved: 'removed from watchlist',
    csvLoaded: 'CSV data loaded',
    csvError: 'Failed to parse CSV. Required columns: time, open, high, low, close',
    proxyNote: 'Free live gold feed via PAXGUSDT',
    barsLoaded: 'bars',
    copiedPng: 'Chart saved as PNG',

    ctxAddHLine: 'Add Horizontal Line here',
    ctxAddPriceLabel: 'Add Price Label here',
    ctxAddAlert: 'Set Price Alert here',
    ctxResetView: 'Reset View',
    ctxLock: 'Lock Drawing',
    ctxUnlock: 'Unlock Drawing',
    ctxHide: 'Hide Drawing',
    ctxDelete: 'Delete Drawing',
    alertCreated: 'Price alert created',
    alertTriggered: 'ALERT TRIGGERED',
    barReplay: 'Bar Replay',
    replayExit: 'Exit',
    replayPlay: 'Play',
    replayPause: 'Pause',
    replayPrev: 'Previous bar',
    replayNext: 'Next bar',
  },
};
