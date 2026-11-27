import {
  loadGuestCatalog,
  clearLocalCatalog,
  formatPrice,
  resolveImageUrl
} from './store.js';

// Convenience redirect: index.html#admin -> admin.html
if (window.location.hash === '#admin') {
  window.location.replace('admin.html');
}

const state = {
  catalog: null,
  source: 'static',
  activeCategory: '全部',
  searchQuery: '',
  sortBy: 'default',
  selectedBouquet: null
};

const els = {
  topNav: document.getElementById('topNav'),
  ambientLayer: document.getElementById('ambientLayer'),
  navBrandName: document.getElementById('navBrandName'),
  navIgLink: document.getElementById('navIgLink'),
  navThreadsLink: document.getElementById('navThreadsLink'),
  heroTitle: document.getElementById('heroTitle'),
  heroSubtitle: document.getElementById('heroSubtitle'),
  heroIgLink: document.getElementById('heroIgLink'),
  heroLocationNote: document.getElementById('heroLocationNote'),
  announcementBar: document.getElementById('announcementBar'),
  announcementText: document.getElementById('announcementText'),
  localPreviewBanner: document.getElementById('localPreviewBanner'),
  resetLocalPreviewBtn: document.getElementById('resetLocalPreviewBtn'),
  categoryTabs: document.getElementById('categoryTabs'),
  searchInput: document.getElementById('searchInput'),
  sortSelect: document.getElementById('sortSelect'),
  resultCount: document.getElementById('resultCount'),
  bouquetGrid: document.getElementById('bouquetGrid'),
  footerBrand: document.getElementById('footerBrand'),
  footerCopyName: document.getElementById('footerCopyName'),
  footerIgLink: document.getElementById('footerIgLink'),
  footerThreadsLink: document.getElementById('footerThreadsLink'),
  footerWaLink: document.getElementById('footerWaLink'),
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
  modalFlowers: document.getElementById('modalFlowers'),
  modalDescWrap: document.getElementById('modalDescWrap'),
  modalDesc: document.getElementById('modalDesc'),
  modalOrderIgBtn: document.getElementById('modalOrderIgBtn'),
  modalOrderWaBtn: document.getElementById('modalOrderWaBtn'),
  modalOrderThreadsBtn: document.getElementById('modalOrderThreadsBtn'),
  toast: document.getElementById('toast')
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2800);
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

/* ---------------- Render Shop Info ---------------- */

function renderShopInfo(shop) {
  const name = shop.name || 'nflorist_';
  document.title = `${name} · 手工花束展示`;
  els.navBrandName.textContent = name;
  els.heroTitle.textContent = name;
  els.footerBrand.textContent = name;
  els.footerCopyName.textContent = name;
  els.yearSpan.textContent = String(new Date().getFullYear());

  els.heroSubtitle.textContent = shop.subtitle || '把晴朗与花香，包进每一束温柔的日常里';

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
  return ['全部', ...unique];
}

function renderCategories() {
  const cats = getAllCategories();
  if (!cats.includes(state.activeCategory)) {
    state.activeCategory = '全部';
  }
  els.categoryTabs.innerHTML = cats
    .map(
      (cat) => `
      <button type="button" class="cat-chip ${cat === state.activeCategory ? 'active' : ''}" data-cat="${escapeAttr(cat)}" role="tab" aria-selected="${cat === state.activeCategory}">
        ${escapeHtml(cat)}
      </button>
    `
    )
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
  let list = [...(state.catalog?.bouquets || [])];

  if (state.activeCategory !== '全部') {
    list = list.filter((b) => b.category === state.activeCategory);
  }

  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter((b) => {
      const hay = `${b.name || ''} ${b.category || ''} ${b.flowers || ''} ${b.description || ''} ${b.badge || ''}`.toLowerCase();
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
      // Keep owner's curated order, pushing sold-out items softly to the end
      list.sort((a, b) => Number(Boolean(a.soldOut)) - Number(Boolean(b.soldOut)));
      break;
  }

  return list;
}

/* ---------------- Render Bouquet Grid ---------------- */

function renderGrid() {
  const list = getFilteredBouquets();
  const currency = state.catalog?.shop?.currency || 'RM';
  els.resultCount.textContent = `共 ${list.length} 款花束`;

  if (list.length === 0) {
    els.bouquetGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="emoji">🌷</div>
        <p style="margin:0 0 6px;font-weight:600;color:var(--ink-primary);">暂时没有找到符合条件的花束</p>
        <p style="margin:0;font-size:0.88rem;">可以切换分类看看，或直接前往 Instagram 联系我们定制专属花束 ✿</p>
      </div>
    `;
    return;
  }

  els.bouquetGrid.innerHTML = list
    .map((b) => {
      const images = Array.isArray(b.images) && b.images.length ? b.images : [];
      const cover = images[0] ? resolveImageUrl(images[0]) : 'assets/icon.svg';
      const priceText = formatPrice(b.price, currency);
      const origHtml = b.originalPrice
        ? `<span class="price-original">${escapeHtml(formatPrice(b.originalPrice, currency))}</span>`
        : '';
      const badgeHtml = b.soldOut
        ? `<span class="badge-pill sold">已售罄</span>`
        : b.badge
          ? `<span class="badge-pill">${escapeHtml(b.badge)}</span>`
          : '<span></span>';
      const multiHtml = images.length > 1 ? `<span class="photo-count-pill">📷 ${images.length}</span>` : '';

      return `
        <article class="bouquet-card ${b.soldOut ? 'sold-out' : ''}" data-id="${escapeAttr(b.id)}" tabindex="0" role="button" aria-label="查看 ${escapeAttr(b.name)} 详情">
          <div class="card-photo">
            <img src="${escapeAttr(cover)}" alt="${escapeAttr(b.name)}" loading="lazy" />
            <div class="card-badges">
              ${badgeHtml}
              ${multiHtml}
            </div>
          </div>
          <div class="card-body">
            ${b.category ? `<div class="card-cat">${escapeHtml(b.category)}</div>` : ''}
            <h3 class="card-title">${escapeHtml(b.name)}</h3>
            ${b.priceNote || b.flowers ? `<div class="card-note">${escapeHtml(b.priceNote || b.flowers)}</div>` : ''}
            <div class="card-price-row">
              <div>
                <span class="price-current">${escapeHtml(priceText)}</span>
                ${origHtml}
              </div>
              <span class="card-cta-hint">详情 →</span>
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

function openDetailModal(b) {
  state.selectedBouquet = b;
  const shop = state.catalog?.shop || {};
  const currency = shop.currency || 'RM';
  const images = Array.isArray(b.images) && b.images.length ? b.images.map((s) => resolveImageUrl(s)) : ['assets/icon.svg'];

  els.modalMainImg.src = images[0];
  els.modalMainImg.alt = b.name || '';

  if (images.length > 1) {
    els.modalThumbs.style.display = 'flex';
    els.modalThumbs.innerHTML = images
      .map(
        (src, idx) => `
        <button type="button" class="modal-thumb ${idx === 0 ? 'active' : ''}" data-idx="${idx}" aria-label="查看第 ${idx + 1} 张照片">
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
  if (b.category) tags.push(`<span class="modal-tag">${escapeHtml(b.category)}</span>`);
  if (b.soldOut) tags.push(`<span class="modal-tag accent">暂已售罄 · 可咨询同色系定制</span>`);
  else if (b.badge) tags.push(`<span class="modal-tag accent">${escapeHtml(b.badge)}</span>`);
  els.modalTags.innerHTML = tags.join('');

  els.modalTitle.textContent = b.name || '未命名花束';
  els.modalPrice.textContent = formatPrice(b.price, currency);

  if (b.originalPrice) {
    els.modalOrigPrice.textContent = formatPrice(b.originalPrice, currency);
    els.modalOrigPrice.style.display = 'inline';
  } else {
    els.modalOrigPrice.style.display = 'none';
  }
  els.modalPriceNote.textContent = b.priceNote || '';

  if (b.flowers) {
    els.modalFlowers.textContent = b.flowers;
    els.modalFlowersWrap.style.display = 'block';
  } else {
    els.modalFlowersWrap.style.display = 'none';
  }

  if (b.description) {
    els.modalDesc.textContent = b.description;
    els.modalDescWrap.style.display = 'block';
  } else {
    els.modalDescWrap.style.display = 'none';
  }

  const waClean = (shop.whatsappNumber || '').replace(/[^\d]/g, '');
  if (waClean) {
    const text = `你好 ${shop.name || 'nflorist_'}！我想咨询这款花束：「${b.name}」（${formatPrice(b.price, currency)}）`;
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
  const b = state.selectedBouquet;
  const shop = state.catalog?.shop || {};
  const currency = shop.currency || 'RM';
  const igUrl = shop.instagramUrl || 'https://www.instagram.com/nflorist_/';
  const msg = b ? `你好！我想咨询这款花束：【${b.name}】(${formatPrice(b.price, currency)})` : '';

  if (msg && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(msg);
      showToast('已复制花束名称与价格，正在前往 Instagram ✿');
    } catch {
      showToast('正在前往 Instagram ✿');
    }
  } else {
    showToast('正在前往 Instagram ✿');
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
  showToast('已恢复线上默认数据');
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
    els.bouquetGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="emoji">🌾</div>
        <p style="margin:0 0 6px;font-weight:600;">花束列表加载中遇到小问题</p>
        <p style="margin:0;font-size:0.86rem;">请稍后刷新页面重试（如果直接在本地双击打开 HTML，请使用本地服务器或 GitHub Pages 访问）。</p>
      </div>
    `;
  }
}

spawnPetals();
init();
