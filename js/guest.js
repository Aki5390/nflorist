import {
  loadGuestCatalog,
  clearLocalCatalog,
  formatPrice,
  resolveImageUrl
} from './store.js';

import {
  getInitialGuestLang,
  saveGuestLang,
  UI_STRINGS,
  getLocalizedShop,
  getLocalizedBouquet,
  getCategoryDisplayLabel
} from './i18n.js';

// Convenience redirect: index.html#admin -> admin.html
if (window.location.hash === '#admin') {
  window.location.replace('admin.html');
}

const ALL_CAT_KEY = '__ALL__';

const state = {
  lang: getInitialGuestLang(),
  catalog: null,
  source: 'static',
  activeCategory: ALL_CAT_KEY,
  searchQuery: '',
  sortBy: 'default',
  selectedBouquet: null
};

const els = {
  topNav: document.getElementById('topNav'),
  ambientLayer: document.getElementById('ambientLayer'),
  langSwitcher: document.getElementById('langSwitcher'),
  navBrandName: document.getElementById('navBrandName'),
  navIgLink: document.getElementById('navIgLink'),
  navThreadsLink: document.getElementById('navThreadsLink'),
  heroEyebrow: document.getElementById('heroEyebrow'),
  heroTitle: document.getElementById('heroTitle'),
  heroSubtitle: document.getElementById('heroSubtitle'),
  heroBrowseBtn: document.getElementById('heroBrowseBtn'),
  heroIgLink: document.getElementById('heroIgLink'),
  heroLocationNote: document.getElementById('heroLocationNote'),
  announcementBar: document.getElementById('announcementBar'),
  announcementText: document.getElementById('announcementText'),
  localPreviewBanner: document.getElementById('localPreviewBanner'),
  localBannerText: document.getElementById('localBannerText'),
  localBannerBackLink: document.getElementById('localBannerBackLink'),
  resetLocalPreviewBtn: document.getElementById('resetLocalPreviewBtn'),
  sectionKicker: document.getElementById('sectionKicker'),
  sectionTitle: document.getElementById('sectionTitle'),
  categoryTabs: document.getElementById('categoryTabs'),
  searchInput: document.getElementById('searchInput'),
  sortSelect: document.getElementById('sortSelect'),
  optSortDefault: document.getElementById('optSortDefault'),
  optSortAsc: document.getElementById('optSortAsc'),
  optSortDesc: document.getElementById('optSortDesc'),
  optSortNewest: document.getElementById('optSortNewest'),
  resultCount: document.getElementById('resultCount'),
  bouquetGrid: document.getElementById('bouquetGrid'),
  footerBrand: document.getElementById('footerBrand'),
  footerNote: document.getElementById('footerNote'),
  footerCopyName: document.getElementById('footerCopyName'),
  footerIgLink: document.getElementById('footerIgLink'),
  footerThreadsLink: document.getElementById('footerThreadsLink'),
  footerWaLink: document.getElementById('footerWaLink'),
  adminEntryLink: document.getElementById('adminEntryLink'),
  yearSpan: document.getElementById('yearSpan'),
  detailModal: document.getElementById('detailModal'),
  modalCloseBtn: document.getElementById('modalCloseBtn'),
  modalMainImg: document.getElementById('modalMainImg'),
  modalThumbs: document.getElementById('modalThumbs'),
  modalTags: document.getElementById('modalTags'),
  modalTitle: document.getElementById('modalTitle'),
  modalPrice: document.getElementById('modalPrice'),
  modalOrigPrice: document.getElementById('modalOrigPrice'),
  modalPriceNote: document.getElementById('modalPriceNote'),
  modalFlowersWrap: document.getElementById('modalFlowersWrap'),
  modalFlowersLabel: document.getElementById('modalFlowersLabel'),
  modalFlowers: document.getElementById('modalFlowers'),
  modalDescWrap: document.getElementById('modalDescWrap'),
  modalDescLabel: document.getElementById('modalDescLabel'),
  modalDesc: document.getElementById('modalDesc'),
  modalOrderIgBtn: document.getElementById('modalOrderIgBtn'),
  modalOrderWaBtn: document.getElementById('modalOrderWaBtn'),
  modalOrderThreadsBtn: document.getElementById('modalOrderThreadsBtn'),
  modalOrderHint: document.getElementById('modalOrderHint'),
  toast: document.getElementById('toast')
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2800);
}

function t() {
  return UI_STRINGS[state.lang] || UI_STRINGS.en;
}

/* ---------------- Ambient Ghibli Petals ---------------- */

function spawnPetals() {
  const colors = [
    'rgba(245, 203, 189, 0.72)',
    'rgba(255, 232, 189, 0.75)',
    'rgba(249, 241, 224, 0.8)',
    'rgba(218, 231, 206, 0.7)'
  ];
  const count = window.innerWidth < 600 ? 10 : 16;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'petal';
    const size = 8 + Math.random() * 10;
    p.style.width = `${size}px`;
    p.style.height = `${size * 0.7}px`;
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = `${12 + Math.random() * 12}s`;
    p.style.animationDelay = `${-Math.random() * 18}s`;
    p.style.setProperty('--drift', `${(Math.random() - 0.35) * 160}px`);
    frag.appendChild(p);
  }
  els.ambientLayer.appendChild(frag);
}

/* ---------------- Language Switcher & Static Copy ---------------- */

function applyStaticUiLanguage() {
  const copy = t();
  document.documentElement.lang = state.lang === 'zh' ? 'zh-Hans' : state.lang;

  els.langSwitcher.querySelectorAll('.lang-btn').forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  els.heroEyebrow.textContent = copy.eyebrow;
  els.heroBrowseBtn.textContent = copy.browseBtn;
  els.heroIgLink.textContent = copy.igCustomBtn;

  els.localBannerText.textContent = copy.localBannerText;
  els.localBannerBackLink.textContent = copy.backAdmin;
  els.resetLocalPreviewBtn.textContent = copy.resetDefault;

  els.sectionKicker.textContent = copy.sectionKicker;
  els.sectionTitle.textContent = copy.sectionTitle;
  els.searchInput.placeholder = copy.searchPlaceholder;
  els.optSortDefault.textContent = copy.sortDefault;
  els.optSortAsc.textContent = copy.sortPriceAsc;
  els.optSortDesc.textContent = copy.sortPriceDesc;
  els.optSortNewest.textContent = copy.sortNewest;

  els.footerNote.textContent = copy.footerNote;
  els.footerWaLink.textContent = copy.footerWaBtn;
  els.adminEntryLink.textContent = copy.adminEntry;

  els.modalFlowersLabel.textContent = copy.modalFlowersLabel;
  els.modalDescLabel.textContent = copy.modalDescLabel;
  els.modalOrderIgBtn.textContent = copy.modalOrderIgBtn;
  els.modalOrderWaBtn.textContent = copy.modalOrderWaBtn;
  els.modalOrderThreadsBtn.textContent = copy.modalOrderThreadsBtn;
  els.modalOrderHint.textContent = copy.modalOrderHint;
}

function setLanguage(lang) {
  state.lang = lang;
  saveGuestLang(lang);
  applyStaticUiLanguage();
  if (state.catalog) {
    renderShopInfo(state.catalog.shop || {});
    renderCategories();
    renderGrid();
    if (state.selectedBouquet && els.detailModal.classList.contains('open')) {
      openDetailModal(state.selectedBouquet);
    }
  }
}

els.langSwitcher.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
});

/* ---------------- Render Shop Info ---------------- */

function renderShopInfo(rawShop) {
  const copy = t();
  const shop = getLocalizedShop(rawShop, state.lang);
  const name = shop.name || 'nflorist_';
  document.title = `${name} · ${copy.pageTitleSuffix}`;
  els.navBrandName.textContent = name;
  els.heroTitle.textContent = name;
  els.footerBrand.textContent = name;
  els.footerCopyName.textContent = name;
  els.yearSpan.textContent = String(new Date().getFullYear());

  els.heroSubtitle.textContent = shop.subtitle;

  if (shop.locationNote) {
    els.heroLocationNote.innerHTML = `<span>🌿</span><span>${escapeHtml(shop.locationNote)}</span>`;
    els.heroLocationNote.style.display = 'flex';
  } else {
    els.heroLocationNote.style.display = 'none';
  }

  if (shop.announcement) {
    els.announcementText.textContent = shop.announcement;
    els.announcementBar.style.display = 'flex';
  } else {
    els.announcementBar.style.display = 'none';
  }

  const igUrl = shop.instagramUrl || 'https://www.instagram.com/nflorist_/';
  const thUrl = shop.threadsUrl || 'https://www.threads.com/@nflorist_?hl=en';
  els.navIgLink.href = igUrl;
  els.heroIgLink.href = igUrl;
  els.footerIgLink.href = igUrl;
  els.footerIgLink.textContent = `Instagram @${name.replace(/^@/, '')}`;

  els.navThreadsLink.href = thUrl;
  els.footerThreadsLink.href = thUrl;
  els.footerThreadsLink.textContent = `Threads @${name.replace(/^@/, '')}`;
  els.modalOrderThreadsBtn.href = thUrl;

  const waClean = (shop.whatsappNumber || '').replace(/[^\d]/g, '');
  if (waClean) {
    els.footerWaLink.href = `https://wa.me/${waClean}`;
    els.footerWaLink.style.display = 'inline-flex';
  } else {
    els.footerWaLink.style.display = 'none';
  }
}

/* ---------------- Categories & Filtering ---------------- */

function getAllCategories() {
  const shopCats = state.catalog?.shop?.categories || [];
  const usedCats = (state.catalog?.bouquets || []).map((b) => b.category).filter(Boolean);
  const unique = Array.from(new Set([...shopCats, ...usedCats]));
  return [ALL_CAT_KEY, ...unique];
}

function renderCategories() {
  const copy = t();
  const shop = state.catalog?.shop || {};
  const cats = getAllCategories();
  if (!cats.includes(state.activeCategory)) {
    state.activeCategory = ALL_CAT_KEY;
  }

  els.categoryTabs.innerHTML = cats
    .map((catKey) => {
      const label = catKey === ALL_CAT_KEY
        ? copy.allCategory
        : getCategoryDisplayLabel(catKey, shop, state.lang);
      const isActive = catKey === state.activeCategory;
      return `
        <button type="button" class="cat-chip ${isActive ? 'active' : ''}" data-cat="${escapeAttr(catKey)}" role="tab" aria-selected="${isActive}">
          ${escapeHtml(label)}
        </button>
      `;
    })
    .join('');

  els.categoryTabs.querySelectorAll('.cat-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.cat;
      renderCategories();
      renderGrid();
    });
  });
}

function getFilteredBouquets() {
  const shop = state.catalog?.shop || {};
  let list = [...(state.catalog?.bouquets || [])];

  if (state.activeCategory !== ALL_CAT_KEY) {
    list = list.filter((b) => b.category === state.activeCategory);
  }

  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter((b) => {
      const en = b.i18n?.en || {};
      const ms = b.i18n?.ms || {};
      const loc = getLocalizedBouquet(b, shop, state.lang);
      const hay = [
        b.name, b.category, b.flowers, b.description, b.badge,
        en.name, en.category, en.flowers, en.description, en.badge,
        ms.name, ms.category, ms.flowers, ms.description, ms.badge,
        loc.displayCategory
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  switch (state.sortBy) {
    case 'price-asc':
      list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
      break;
    case 'price-desc':
      list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
      break;
    case 'newest':
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      break;
    default:
      list.sort((a, b) => Number(Boolean(a.soldOut)) - Number(Boolean(b.soldOut)));
      break;
  }

  return list;
}

/* ---------------- Render Bouquet Grid ---------------- */

function renderGrid() {
  const copy = t();
  const shop = state.catalog?.shop || {};
  const list = getFilteredBouquets();
  const currency = shop.currency || 'RM';
  els.resultCount.textContent = copy.resultCount(list.length);

  if (list.length === 0) {
    els.bouquetGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="emoji">🌷</div>
        <p style="margin:0 0 6px;font-weight:600;color:var(--ink-primary);">${escapeHtml(copy.emptyTitle)}</p>
        <p style="margin:0;font-size:0.88rem;">${escapeHtml(copy.emptySub)}</p>
      </div>
    `;
    return;
  }

  els.bouquetGrid.innerHTML = list
    .map((raw) => {
      const b = getLocalizedBouquet(raw, shop, state.lang);
      const images = Array.isArray(b.images) && b.images.length ? b.images : [];
      const cover = images[0] ? resolveImageUrl(images[0]) : 'assets/icon.svg';
      const priceText = formatPrice(b.price, currency);
      const origHtml = b.originalPrice
        ? `<span class="price-original">${escapeHtml(formatPrice(b.originalPrice, currency))}</span>`
        : '';
      const badgeHtml = b.soldOut
        ? `<span class="badge-pill sold">${escapeHtml(copy.soldOutBadge)}</span>`
        : b.displayBadge
          ? `<span class="badge-pill">${escapeHtml(b.displayBadge)}</span>`
          : '<span></span>';
      const multiHtml = images.length > 1 ? `<span class="photo-count-pill">📷 ${images.length}</span>` : '';

      return `
        <article class="bouquet-card ${b.soldOut ? 'sold-out' : ''}" data-id="${escapeAttr(b.id)}" tabindex="0" role="button" aria-label="${escapeAttr(b.displayName)}">
          <div class="card-photo">
            <img src="${escapeAttr(cover)}" alt="${escapeAttr(b.displayName)}" loading="lazy" />
            <div class="card-badges">
              ${badgeHtml}
              ${multiHtml}
            </div>
          </div>
          <div class="card-body">
            ${b.displayCategory ? `<div class="card-cat">${escapeHtml(b.displayCategory)}</div>` : ''}
            <h3 class="card-title">${escapeHtml(b.displayName)}</h3>
            ${b.displayPriceNote || b.displayFlowers ? `<div class="card-note">${escapeHtml(b.displayPriceNote || b.displayFlowers)}</div>` : ''}
            <div class="card-price-row">
              <div>
                <span class="price-current">${escapeHtml(priceText)}</span>
                ${origHtml}
              </div>
              <span class="card-cta-hint">${escapeHtml(copy.cardDetails)}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  els.bouquetGrid.querySelectorAll('.bouquet-card').forEach((card) => {
    const open = () => {
      const item = (state.catalog?.bouquets || []).find((b) => b.id === card.dataset.id);
      if (item) openDetailModal(item);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}

/* ---------------- Detail Modal ---------------- */

function openDetailModal(rawBouquet) {
  state.selectedBouquet = rawBouquet;
  const copy = t();
  const shop = state.catalog?.shop || {};
  const b = getLocalizedBouquet(rawBouquet, shop, state.lang);
  const currency = shop.currency || 'RM';
  const images = Array.isArray(b.images) && b.images.length ? b.images.map((s) => resolveImageUrl(s)) : ['assets/icon.svg'];

  els.modalMainImg.src = images[0];
  els.modalMainImg.alt = b.displayName;

  if (images.length > 1) {
    els.modalThumbs.style.display = 'flex';
    els.modalThumbs.innerHTML = images
      .map(
        (src, idx) => `
        <button type="button" class="modal-thumb ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
          <img src="${escapeAttr(src)}" alt="" />
        </button>
      `
      )
      .join('');
    els.modalThumbs.querySelectorAll('.modal-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.idx);
        els.modalMainImg.src = images[i];
        els.modalThumbs.querySelectorAll('.modal-thumb').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
      });
    });
  } else {
    els.modalThumbs.style.display = 'none';
    els.modalThumbs.innerHTML = '';
  }

  const tags = [];
  if (b.displayCategory) tags.push(`<span class="modal-tag">${escapeHtml(b.displayCategory)}</span>`);
  if (b.soldOut) tags.push(`<span class="modal-tag accent">${escapeHtml(copy.soldOutModalTag)}</span>`);
  else if (b.displayBadge) tags.push(`<span class="modal-tag accent">${escapeHtml(b.displayBadge)}</span>`);
  els.modalTags.innerHTML = tags.join('');

  els.modalTitle.textContent = b.displayName;
  els.modalPrice.textContent = formatPrice(b.price, currency);

  if (b.originalPrice) {
    els.modalOrigPrice.textContent = formatPrice(b.originalPrice, currency);
    els.modalOrigPrice.style.display = 'inline';
  } else {
    els.modalOrigPrice.style.display = 'none';
  }
  els.modalPriceNote.textContent = b.displayPriceNote;

  if (b.displayFlowers) {
    els.modalFlowers.textContent = b.displayFlowers;
    els.modalFlowersWrap.style.display = 'block';
  } else {
    els.modalFlowersWrap.style.display = 'none';
  }

  if (b.displayDescription) {
    els.modalDesc.textContent = b.displayDescription;
    els.modalDescWrap.style.display = 'block';
  } else {
    els.modalDescWrap.style.display = 'none';
  }

  const waClean = (shop.whatsappNumber || '').replace(/[^\d]/g, '');
  if (waClean) {
    const text = copy.inquiryTemplate(shop.name || 'nflorist_', b.displayName, formatPrice(b.price, currency));
    els.modalOrderWaBtn.href = `https://wa.me/${waClean}?text=${encodeURIComponent(text)}`;
    els.modalOrderWaBtn.style.display = 'inline-flex';
  } else {
    els.modalOrderWaBtn.style.display = 'none';
  }

  els.detailModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeDetailModal() {
  els.detailModal.classList.remove('open');
  document.body.style.overflow = '';
}

els.modalCloseBtn.addEventListener('click', closeDetailModal);
els.detailModal.addEventListener('click', (e) => {
  if (e.target === els.detailModal) closeDetailModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && els.detailModal.classList.contains('open')) {
    closeDetailModal();
  }
});

els.modalOrderIgBtn.addEventListener('click', async () => {
  const copy = t();
  const shop = state.catalog?.shop || {};
  const b = state.selectedBouquet ? getLocalizedBouquet(state.selectedBouquet, shop, state.lang) : null;
  const currency = shop.currency || 'RM';
  const igUrl = shop.instagramUrl || 'https://www.instagram.com/nflorist_/';
  const msg = b ? copy.inquiryTemplate(shop.name || 'nflorist_', b.displayName, formatPrice(b.price, currency)) : '';

  if (msg && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(msg);
      showToast(copy.toastCopiedIg);
    } catch {
      showToast(copy.toastGoingIg);
    }
  } else {
    showToast(copy.toastGoingIg);
  }

  setTimeout(() => {
    window.open(igUrl, '_blank', 'noopener,noreferrer');
  }, 420);
});

/* ---------------- Controls & Scroll ---------------- */

els.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderGrid();
});

els.sortSelect.addEventListener('change', (e) => {
  state.sortBy = e.target.value;
  renderGrid();
});

els.resetLocalPreviewBtn.addEventListener('click', async () => {
  await clearLocalCatalog();
  showToast(t().toastResetLocal);
  init();
});

window.addEventListener(
  'scroll',
  () => {
    els.topNav.classList.toggle('scrolled', window.scrollY > 36);
  },
  { passive: true }
);

/* ---------------- Helpers & Init ---------------- */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(str) {
  return escapeHtml(str);
}

async function init() {
  applyStaticUiLanguage();
  try {
    const { catalog, source } = await loadGuestCatalog();
    state.catalog = catalog;
    state.source = source;
    els.localPreviewBanner.style.display = source === 'local' ? 'flex' : 'none';
    renderShopInfo(catalog.shop || {});
    renderCategories();
    renderGrid();
  } catch (err) {
    console.error(err);
    const copy = t();
    els.bouquetGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="emoji">🌾</div>
        <p style="margin:0 0 6px;font-weight:600;">${escapeHtml(copy.loadErrorTitle)}</p>
        <p style="margin:0;font-size:0.86rem;">${escapeHtml(copy.loadErrorSub)}</p>
      </div>
    `;
  }
}

spawnPetals();
init();
