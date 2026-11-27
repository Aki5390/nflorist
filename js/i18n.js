/**
 * nflorist_ Trilingual i18n Module (中文 zh / English en / Bahasa Melayu ms)
 * - Auto-detects customer's phone/browser system language
 * - Supports manual language switching persisted in localStorage
 * - Provides graceful translation lookups for bouquets, categories, badges & shop info
 */

const GUEST_LANG_KEY = 'nflorist_guest_lang_v1';
export const SUPPORTED_LANGS = ['zh', 'en', 'ms'];

export const LANG_LABELS = {
  zh: '中文',
  en: 'EN',
  ms: 'BM'
};

/* ---------------- System Language Auto-Detection ---------------- */

export function detectSystemLang() {
  const candidates = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language || navigator.userLanguage || 'en'];

  for (const raw of candidates) {
    const code = String(raw || '').toLowerCase();
    if (code.startsWith('ms') || code.startsWith('id')) return 'ms';
    if (code.startsWith('zh')) return 'zh';
    if (code.startsWith('en')) return 'en';
  }
  return 'en';
}

export function getInitialGuestLang() {
  try {
    const saved = localStorage.getItem(GUEST_LANG_KEY);
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
  } catch {
    // Ignore storage error
  }
  return detectSystemLang();
}

export function saveGuestLang(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) return;
  try {
    localStorage.setItem(GUEST_LANG_KEY, lang);
  } catch {
    // Ignore storage error
  }
}

/* ---------------- UI Copy Dictionary ---------------- */

export const UI_STRINGS = {
  zh: {
    pageTitleSuffix: '手工花束展示',
    eyebrow: '✿ Handmade Floral Studio',
    browseBtn: '浏览花束与价目 ↓',
    igCustomBtn: 'Instagram 私信定制',
    localBannerText: '🌿 当前正在展示你在本机【店主后台】保存的本地预览数据（仅本浏览器可见）。',
    backAdmin: '返回后台',
    resetDefault: '恢复默认展示',
    sectionKicker: 'Floral Gallery',
    sectionTitle: '花束价目与作品一览',
    allCategory: '全部',
    searchPlaceholder: '搜索花束名称或花材（如：玫瑰、向日葵）...',
    sortDefault: '推荐排序',
    sortPriceAsc: '价格：从低到高',
    sortPriceDesc: '价格：从高到低',
    sortNewest: '最新上架',
    resultCount: (n) => `共 ${n} 款花束`,
    soldOutBadge: '已售罄',
    soldOutModalTag: '暂已售罄 · 可咨询同色系定制',
    cardDetails: '详情 →',
    emptyTitle: '暂时没有找到符合条件的花束',
    emptySub: '可以切换分类看看，或直接前往 Instagram 联系我们定制专属花束 ✿',
    loadErrorTitle: '花束列表加载中遇到小问题',
    loadErrorSub: '请稍后刷新页面重试。',
    modalFlowersLabel: '主要花材',
    modalDescLabel: '花束介绍',
    modalOrderIgBtn: '复制款式并前往 Instagram 咨询',
    modalOrderWaBtn: 'WhatsApp 一键咨询这款',
    modalOrderThreadsBtn: '前往 Threads 看看',
    modalOrderHint: '点击上方按钮会自动复制花束名称与价格，私信直接粘贴即可 ✿',
    footerNote: '喜欢哪一束花，或想按预算与色系特别定制？欢迎随时在 Instagram 或 Threads 找我们聊天。',
    footerWaBtn: 'WhatsApp 咨询',
    adminEntry: '✿ 店主管理入口',
    toastCopiedIg: '已复制花束名称与价格，正在前往 Instagram ✿',
    toastGoingIg: '正在前往 Instagram ✿',
    toastResetLocal: '已恢复线上默认数据',
    inquiryTemplate: (shopName, name, price) => `你好 ${shopName}！我想咨询这款花束：【${name}】(${price})`,
    unnamedBouquet: '未命名花束',
    defaultSubtitle: '把晴朗与花香，包进每一束温柔的日常里'
  },
  en: {
    pageTitleSuffix: 'Handmade Floral Boutique',
    eyebrow: '✿ Handmade Floral Studio',
    browseBtn: 'Explore Bouquets ↓',
    igCustomBtn: 'Custom Order on IG',
    localBannerText: '🌿 Showing local preview changes from your Admin Studio on this browser.',
    backAdmin: 'Back to Admin',
    resetDefault: 'Reset to Live',
    sectionKicker: 'Floral Gallery',
    sectionTitle: 'Bouquet Menu & Showcase',
    allCategory: 'All',
    searchPlaceholder: 'Search bouquets or flowers (e.g. rose, sunflower)...',
    sortDefault: 'Featured',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    sortNewest: 'Newest First',
    resultCount: (n) => `${n} bouquet${n === 1 ? '' : 's'}`,
    soldOutBadge: 'Sold Out',
    soldOutModalTag: 'Sold Out · Similar Custom Available',
    cardDetails: 'View →',
    emptyTitle: 'No matching bouquets found',
    emptySub: 'Try another category, or DM us on Instagram for a custom bouquet ✿',
    loadErrorTitle: 'Could not load bouquets',
    loadErrorSub: 'Please refresh the page to try again.',
    modalFlowersLabel: 'Flowers Included',
    modalDescLabel: 'About This Bouquet',
    modalOrderIgBtn: 'Copy Style & Message on Instagram',
    modalOrderWaBtn: 'Order via WhatsApp',
    modalOrderThreadsBtn: 'Visit Us on Threads',
    modalOrderHint: 'Tapping above copies the bouquet name & price so you can paste directly in DM ✿',
    footerNote: 'Spotted a bouquet you love, or want a custom arrangement for your budget? Feel free to message us anytime on Instagram or Threads.',
    footerWaBtn: 'WhatsApp Us',
    adminEntry: '✿ Florist Admin',
    toastCopiedIg: 'Bouquet name & price copied! Opening Instagram ✿',
    toastGoingIg: 'Opening Instagram ✿',
    toastResetLocal: 'Restored live catalog',
    inquiryTemplate: (shopName, name, price) => `Hi ${shopName}! I'd like to enquire about this bouquet: "${name}" (${price})`,
    unnamedBouquet: 'Untitled Bouquet',
    defaultSubtitle: 'Wrapping warm sunlight and fresh blooms into every thoughtful moment'
  },
  ms: {
    pageTitleSuffix: 'Kedai Bunga Buatan Tangan',
    eyebrow: '✿ Studio Bunga Buatan Tangan',
    browseBtn: 'Lihat Koleksi Bunga ↓',
    igCustomBtn: 'Tempah Khas di IG',
    localBannerText: '🌿 Memaparkan pratonton tempatan daripada Panel Admin pada pelayar ini.',
    backAdmin: 'Kembali ke Admin',
    resetDefault: 'Pulih Data Asal',
    sectionKicker: 'Galeri Bunga',
    sectionTitle: 'Senarai Jambangan & Harga',
    allCategory: 'Semua',
    searchPlaceholder: 'Cari nama jambangan atau bunga (cth: ros, bunga matahari)...',
    sortDefault: 'Disyorkan',
    sortPriceAsc: 'Harga: Rendah ke Tinggi',
    sortPriceDesc: 'Harga: Tinggi ke Rendah',
    sortNewest: 'Terbaru',
    resultCount: (n) => `${n} jambangan bunga`,
    soldOutBadge: 'Habis Dijual',
    soldOutModalTag: 'Habis Dijual · Boleh Tempah Warna Serupa',
    cardDetails: 'Lihat →',
    emptyTitle: 'Tiada jambangan bunga ditemui',
    emptySub: 'Cuba tukar kategori lain, atau DM kami di Instagram untuk tempahan khas ✿',
    loadErrorTitle: 'Gagal memuatkan senarai bunga',
    loadErrorSub: 'Sila muat semula halaman ini.',
    modalFlowersLabel: 'Jenis Bunga Utama',
    modalDescLabel: 'Penerangan Jambangan',
    modalOrderIgBtn: 'Salin & Tempah di Instagram',
    modalOrderWaBtn: 'Tempah melalui WhatsApp',
    modalOrderThreadsBtn: 'Lihat di Threads',
    modalOrderHint: 'Klik butang di atas untuk salin nama & harga jambangan, kemudian tampal terus dalam DM ✿',
    footerNote: 'Suka mana-mana jambangan, atau mahu tempahan khas ikut bajet dan tema warna? Hubungi kami di Instagram atau Threads bila-bila masa.',
    footerWaBtn: 'WhatsApp Kami',
    adminEntry: '✿ Panel Pemilik',
    toastCopiedIg: 'Nama & harga jambangan disalin! Membuka Instagram ✿',
    toastGoingIg: 'Membuka Instagram ✿',
    toastResetLocal: 'Data paparan asal dipulihkan',
    inquiryTemplate: (shopName, name, price) => `Hai ${shopName}! Saya berminat dengan jambangan bunga ini: "${name}" (${price})`,
    unnamedBouquet: 'Jambangan Bunga',
    defaultSubtitle: 'Membungkus kehangatan dan haruman bunga segar dalam setiap detik istimewa'
  }
};

/* ---------------- Built-in Common Category & Badge Fallbacks ---------------- */

const COMMON_TERMS = {
  '浪漫韩系': { en: 'Korean Romantic', ms: 'Gaya Korea Romantik' },
  '向阳田园': { en: 'Sunny Meadow', ms: 'Taman Matahari' },
  '经典玫瑰': { en: 'Classic Roses', ms: 'Ros Klasik' },
  '氛围感定制': { en: 'Bespoke Aesthetic', ms: 'Tempahan Khas' },
  '毕业 / 庆典': { en: 'Graduation & Events', ms: 'Konvokesyen & Majlis' },
  '毕业/庆典': { en: 'Graduation & Events', ms: 'Konvokesyen & Majlis' },
  '永生花 / 礼盒': { en: 'Preserved & Gift Box', ms: 'Bunga Abadi & Kotak Hadiah' },
  '热卖推荐': { en: 'Best Seller', ms: 'Terlaris' },
  '热卖': { en: 'Best Seller', ms: 'Terlaris' },
  '新品上架': { en: 'New Arrival', ms: 'Baru Tiba' },
  '新品': { en: 'New', ms: 'Baru' },
  '季节限定': { en: 'Seasonal Limited', ms: 'Edisi Bermusim' },
  '毕业人气': { en: 'Graduation Pick', ms: 'Pilihan Konvokesyen' },
  '今日现货': { en: 'Ready Stock', ms: 'Stok Sedia Ada' }
};

export function translateCommonTerm(zhText, lang) {
  if (!zhText || lang === 'zh') return zhText || '';
  const hit = COMMON_TERMS[zhText.trim()];
  return hit ? hit[lang] || zhText : zhText;
}

/* ---------------- Shop & Bouquet Localized Field Resolvers ---------------- */

export function getLocalizedShop(shop = {}, lang = 'zh') {
  if (lang === 'zh') {
    return {
      ...shop,
      subtitle: shop.subtitle || UI_STRINGS.zh.defaultSubtitle,
      announcement: shop.announcement || '',
      locationNote: shop.locationNote || ''
    };
  }
  const t = shop.i18n?.[lang] || {};
  return {
    ...shop,
    subtitle: t.subtitle || shop.subtitle || UI_STRINGS[lang].defaultSubtitle,
    announcement: t.announcement || shop.announcement || '',
    locationNote: t.locationNote || shop.locationNote || ''
  };
}

export function getCategoryDisplayLabel(zhCategory, shop = {}, lang = 'zh') {
  if (!zhCategory || lang === 'zh') return zhCategory;
  // 1. Check shop.i18n[lang].categoryMap[zhCategory]
  const mapVal = shop?.i18n?.[lang]?.categoryMap?.[zhCategory];
  if (mapVal) return mapVal;
  // 2. Check positional categories array if same length
  const zhCats = shop?.categories || [];
  const tCats = shop?.i18n?.[lang]?.categories || [];
  const idx = zhCats.indexOf(zhCategory);
  if (idx >= 0 && tCats[idx]) return tCats[idx];
  // 3. Built-in common florist categories
  return translateCommonTerm(zhCategory, lang);
}

export function getLocalizedBouquet(b = {}, shop = {}, lang = 'zh') {
  if (lang === 'zh') {
    return {
      ...b,
      displayName: b.name || UI_STRINGS.zh.unnamedBouquet,
      displayPriceNote: b.priceNote || '',
      displayCategory: b.category || '',
      displayBadge: b.badge || '',
      displayFlowers: b.flowers || '',
      displayDescription: b.description || ''
    };
  }

  const t = b.i18n?.[lang] || {};
  return {
    ...b,
    displayName: t.name || b.name || UI_STRINGS[lang].unnamedBouquet,
    displayPriceNote: t.priceNote || b.priceNote || '',
    displayCategory: t.category || getCategoryDisplayLabel(b.category, shop, lang),
    displayBadge: t.badge || translateCommonTerm(b.badge, lang),
    displayFlowers: t.flowers || b.flowers || '',
    displayDescription: t.description || b.description || ''
  };
}
