import {
  getGitHubConfig,
  saveGitHubConfig,
  clearGitHubConfig,
  detectGitHubPagesRepo,
  tryImportMagicSetupFromHash,
  buildMagicSetupLink,
  testGitHubConnection,
  fetchGitHubCatalog,
  fetchStaticCatalog,
  getLocalCatalog,
  saveLocalCatalog,
  clearLocalCatalog,
  saveGitHubCatalog,
  uploadImageToGitHub,
  deleteGitHubFileSafe,
  compressImageFile,
  resolveImageUrl,
  formatPrice,
  generateBouquetId
} from './store.js';

import {
  translateFieldsToEnMs,
  translateSingleText,
  getGeminiApiKey,
  saveGeminiApiKey
} from './translator.js';

import { getCategoryDisplayLabel } from './i18n.js';

const TR_FIELDS = ['name', 'priceNote', 'category', 'badge', 'flowers', 'description'];

const state = {
  ghConfig: null,
  catalog: null,
  editorImages: [],
  removedImages: [],
  // Live trilingual translation buffer for the bouquet editor
  editorLang: 'en',
  editorI18n: { en: {}, ms: {} },
  editorManual: { en: {}, ms: {} },
  translateSeq: 0,
  // Shop settings trilingual buffer
  shopLang: 'en',
  shopI18n: {
    en: { subtitle: '', announcement: '', locationNote: '', categoryMap: {} },
    ms: { subtitle: '', announcement: '', locationNote: '', categoryMap: {} }
  }
};

const els = {
  syncStatusCard: document.getElementById('syncStatusCard'),
  syncTitle: document.getElementById('syncTitle'),
  syncSub: document.getElementById('syncSub'),
  quickGoSyncBtn: document.getElementById('quickGoSyncBtn'),
  tabs: document.querySelectorAll('.admin-tab'),
  panels: document.querySelectorAll('.tab-panel'),
  adminCountLabel: document.getElementById('adminCountLabel'),
  adminBouquetList: document.getElementById('adminBouquetList'),
  topAddBtn: document.getElementById('topAddBtn'),
  fabAddBtn: document.getElementById('fabAddBtn'),
  // Shop form
  shopSettingsForm: document.getElementById('shopSettingsForm'),
  shopName: document.getElementById('shopName'),
  shopCurrency: document.getElementById('shopCurrency'),
  shopSubtitle: document.getElementById('shopSubtitle'),
  shopAnnouncement: document.getElementById('shopAnnouncement'),
  shopLocationNote: document.getElementById('shopLocationNote'),
  shopIgUrl: document.getElementById('shopIgUrl'),
  shopThreadsUrl: document.getElementById('shopThreadsUrl'),
  shopWhatsapp: document.getElementById('shopWhatsapp'),
  shopCategories: document.getElementById('shopCategories'),
  aiTranslateShopBtn: document.getElementById('aiTranslateShopBtn'),
  shopLangTabs: document.getElementById('shopLangTabs'),
  shopTransSubtitle: document.getElementById('shopTransSubtitle'),
  shopTransAnnouncement: document.getElementById('shopTransAnnouncement'),
  shopTransLocation: document.getElementById('shopTransLocation'),
  shopCatTranslateList: document.getElementById('shopCatTranslateList'),
  // GitHub & AI form
  ghConfigForm: document.getElementById('ghConfigForm'),
  ghOwner: document.getElementById('ghOwner'),
  ghRepo: document.getElementById('ghRepo'),
  ghBranch: document.getElementById('ghBranch'),
  ghBasePath: document.getElementById('ghBasePath'),
  ghToken: document.getElementById('ghToken'),
  pullRemoteBtn: document.getElementById('pullRemoteBtn'),
  disconnectGhBtn: document.getElementById('disconnectGhBtn'),
  magicLinkCard: document.getElementById('magicLinkCard'),
  genMagicLinkBtn: document.getElementById('genMagicLinkBtn'),
  magicLinkBox: document.getElementById('magicLinkBox'),
  aiKeyForm: document.getElementById('aiKeyForm'),
  geminiKeyInput: document.getElementById('geminiKeyInput'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  importJsonInput: document.getElementById('importJsonInput'),
  clearLocalBtn: document.getElementById('clearLocalBtn'),
  // Bouquet editor modal
  editorModal: document.getElementById('editorModal'),
  editorTitle: document.getElementById('editorTitle'),
  editorCloseBtn: document.getElementById('editorCloseBtn'),
  cancelEditorBtn: document.getElementById('cancelEditorBtn'),
  bouquetForm: document.getElementById('bouquetForm'),
  bqId: document.getElementById('bqId'),
  bqPhotoInput: document.getElementById('bqPhotoInput'),
  photoPreviewGrid: document.getElementById('photoPreviewGrid'),
  bqName: document.getElementById('bqName'),
  bqPrice: document.getElementById('bqPrice'),
  editorCurrencyLabel: document.getElementById('editorCurrencyLabel'),
  bqOrigPrice: document.getElementById('bqOrigPrice'),
  bqPriceNote: document.getElementById('bqPriceNote'),
  bqCategory: document.getElementById('bqCategory'),
  categoryQuickChips: document.getElementById('categoryQuickChips'),
  bqBadge: document.getElementById('bqBadge'),
  badgeQuickChips: document.getElementById('badgeQuickChips'),
  bqFlowers: document.getElementById('bqFlowers'),
  bqDesc: document.getElementById('bqDesc'),
  bqSoldOut: document.getElementById('bqSoldOut'),
  // Bouquet AI translation preview UI
  aiStatusPill: document.getElementById('aiStatusPill'),
  aiRetranslateBtn: document.getElementById('aiRetranslateBtn'),
  bqLangTabs: document.getElementById('bqLangTabs'),
  aiPreviewCardLabel: document.getElementById('aiPreviewCardLabel'),
  aiPreviewName: document.getElementById('aiPreviewName'),
  aiPreviewPrice: document.getElementById('aiPreviewPrice'),
  aiPreviewMeta: document.getElementById('aiPreviewMeta'),
  aiPreviewFlowers: document.getElementById('aiPreviewFlowers'),
  aiPreviewDesc: document.getElementById('aiPreviewDesc'),
  trInputs: {
    name: document.getElementById('trName'),
    priceNote: document.getElementById('trPriceNote'),
    category: document.getElementById('trCategory'),
    badge: document.getElementById('trBadge'),
    flowers: document.getElementById('trFlowers'),
    description: document.getElementById('trDesc')
  },
  // Busy & toast
  busyOverlay: document.getElementById('busyOverlay'),
  busyMessage: document.getElementById('busyMessage'),
  toast: document.getElementById('toast')
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3200);
}

function setBusy(visible, msg = '正在处理中...') {
  els.busyMessage.textContent = msg;
  els.busyOverlay.classList.toggle('show', visible);
}

/* ---------------- Tabs Navigation ---------------- */

function switchTab(tabName) {
  els.tabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
  els.panels.forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
  els.fabAddBtn.style.display = tabName === 'bouquets' ? 'inline-flex' : 'none';
}

els.tabs.forEach((t) => {
  t.addEventListener('click', () => switchTab(t.dataset.tab));
});

els.quickGoSyncBtn.addEventListener('click', () => switchTab('sync'));

/* ---------------- Sync Status & Persistence ---------------- */

function renderSyncStatus() {
  if (state.ghConfig) {
    els.syncStatusCard.className = 'sync-status-card connected';
    els.syncTitle.innerHTML = `<span class="sync-dot green"></span>已连接 GitHub 云端（${escapeHtml(state.ghConfig.owner)}/${escapeHtml(state.ghConfig.repo)}）`;
    els.syncSub.textContent = '你在手机上保存的每一次上传、改价和多语言翻译，都会自动发布到公开网站（约 30–60 秒生效）。';
    els.quickGoSyncBtn.textContent = '云端设置';
    els.disconnectGhBtn.style.display = 'inline-flex';
    els.magicLinkCard.style.display = 'block';
  } else {
    els.syncStatusCard.className = 'sync-status-card local';
    els.syncTitle.innerHTML = `<span class="sync-dot amber"></span>本地预览模式（尚未连接 GitHub 云端）`;
    els.syncSub.textContent = '现在就可以测试上传照片、改价与 AI 翻译（仅当前浏览器可见）；在「云端同步」绑定 GitHub 后即可同步给所有顾客。';
    els.quickGoSyncBtn.textContent = '去绑定云端';
    els.disconnectGhBtn.style.display = 'none';
    els.magicLinkCard.style.display = 'none';
  }
}

async function persistCatalog(commitMsg = '🌷 Update nflorist_ catalog') {
  state.catalog.updatedAt = new Date().toISOString();
  if (state.ghConfig) {
    setBusy(true, '正在同步更新到 GitHub 云端...');
    try {
      const saved = await saveGitHubCatalog(state.ghConfig, state.catalog, commitMsg);
      state.catalog = saved;
      await clearLocalCatalog();
      showToast('发布成功！约 30–60 秒后所有顾客可见 ✨');
    } finally {
      setBusy(false);
    }
  } else {
    const draft = { ...state.catalog, __isLocalDraft: true };
    await saveLocalCatalog(draft);
    showToast('已保存到本地预览，点击右上角「查看顾客页」即可预览 ✨');
  }
}

/* ---------------- Render Bouquets List ---------------- */

function renderBouquetList() {
  const list = state.catalog?.bouquets || [];
  const currency = state.catalog?.shop?.currency || 'RM';
  els.adminCountLabel.textContent = `当前共有 ${list.length} 款花束`;

  if (list.length === 0) {
    els.adminBouquetList.innerHTML = `
      <div class="empty-state">
        <div class="emoji">🌸</div>
        <p style="margin:0 0 8px;font-weight:700;">还没有上传任何花束</p>
        <p style="margin:0;font-size:0.86rem;">点击右下角「＋ 上传花束」，拍照并填写中文信息，系统会自动翻译成英文和马来文！</p>
      </div>
    `;
    return;
  }

  els.adminBouquetList.innerHTML = list
    .map((b, idx) => {
      const coverRaw = Array.isArray(b.images) && b.images[0] ? b.images[0] : 'assets/icon.svg';
      const cover = resolveImageUrl(coverRaw, state.ghConfig, true);
      const origHtml = b.originalPrice
        ? `<span class="price-original">${escapeHtml(formatPrice(b.originalPrice, currency))}</span>`
        : '';
      const hasEn = Boolean(b.i18n?.en?.name);
      const hasMs = Boolean(b.i18n?.ms?.name);
      const langBadge = hasEn && hasMs
        ? '<span class="mini-tag" style="background:var(--accent-sage-soft);color:var(--accent-sage);">🌐 中/英/马</span>'
        : hasEn || hasMs
          ? '<span class="mini-tag">🌐 含翻译</span>'
          : '';

      return `
        <div class="admin-item-card" data-id="${escapeAttr(b.id)}">
          <div class="admin-item-thumb">
            <img src="${escapeAttr(cover)}" alt="${escapeAttr(b.name)}" />
          </div>
          <div class="admin-item-meta">
            <h3>${escapeHtml(b.name)}</h3>
            <div class="admin-item-price">${escapeHtml(formatPrice(b.price, currency))} ${origHtml}</div>
            ${b.i18n?.en?.name ? `<div style="font-size:0.76rem;color:var(--ink-muted);">EN: ${escapeHtml(b.i18n.en.name)}</div>` : ''}
            ${b.i18n?.ms?.name ? `<div style="font-size:0.76rem;color:var(--ink-muted);">BM: ${escapeHtml(b.i18n.ms.name)}</div>` : ''}
            <div class="admin-item-tags">
              ${b.category ? `<span class="mini-tag">${escapeHtml(b.category)}</span>` : ''}
              ${b.badge ? `<span class="mini-tag hot">${escapeHtml(b.badge)}</span>` : ''}
              ${b.soldOut ? `<span class="mini-tag sold">已售罄</span>` : ''}
              ${langBadge}
              ${Array.isArray(b.images) && b.images.length > 1 ? `<span class="mini-tag">📷 ${b.images.length} 张</span>` : ''}
            </div>
          </div>
          <div class="admin-item-actions">
            <button type="button" class="icon-btn" data-act="edit">✏️ 编辑</button>
            <button type="button" class="icon-btn" data-act="sold">${b.soldOut ? '✅ 恢复在售' : '⏸ 标记售罄'}</button>
            ${idx > 0 ? `<button type="button" class="icon-btn" data-act="up" title="上移">↑</button>` : ''}
            ${idx < list.length - 1 ? `<button type="button" class="icon-btn" data-act="down" title="下移">↓</button>` : ''}
            <button type="button" class="icon-btn danger" data-act="delete">🗑 删除</button>
          </div>
        </div>
      `;
    })
    .join('');

  els.adminBouquetList.querySelectorAll('.admin-item-card').forEach((card) => {
    const id = card.dataset.id;
    card.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => handleItemAction(id, btn.dataset.act));
    });
  });
}

async function handleItemAction(id, act) {
  const list = state.catalog.bouquets;
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) return;

  if (act === 'edit') {
    openEditor(list[idx]);
    return;
  }

  try {
    if (act === 'sold') {
      list[idx].soldOut = !list[idx].soldOut;
      await persistCatalog(`🌸 Toggle soldOut: ${list[idx].name}`);
    } else if (act === 'up' && idx > 0) {
      [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
      await persistCatalog('🌸 Reorder bouquets');
    } else if (act === 'down' && idx < list.length - 1) {
      [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
      await persistCatalog('🌸 Reorder bouquets');
    } else if (act === 'delete') {
      const target = list[idx];
      if (!confirm(`确定要删除「${target.name}」吗？`)) return;
      list.splice(idx, 1);
      await persistCatalog(`🧹 Delete bouquet: ${target.name}`);
      if (state.ghConfig && Array.isArray(target.images)) {
        for (const imgPath of target.images) {
          deleteGitHubFileSafe(state.ghConfig, imgPath);
        }
      }
    }
    renderBouquetList();
  } catch (err) {
    console.error(err);
    showToast(`操作失败：${err.message}`);
  }
}

/* ---------------- Bouquet Live AI Translation Preview & Manual Edit ---------------- */

function getChineseBouquetFields() {
  return {
    name: els.bqName.value.trim(),
    priceNote: els.bqPriceNote.value.trim(),
    category: els.bqCategory.value.trim(),
    badge: els.bqBadge.value.trim(),
    flowers: els.bqFlowers.value.trim(),
    description: els.bqDesc.value.trim()
  };
}

function setAiStatus(text, isTranslating = false) {
  els.aiStatusPill.textContent = text;
  els.aiStatusPill.classList.toggle('translating', isTranslating);
}

function renderEditorTranslationPanel() {
  const lang = state.editorLang;
  const langName = lang === 'en' ? '英文' : '马来文';
  const buf = state.editorI18n[lang] || {};
  const manual = state.editorManual[lang] || {};

  // Update tab states and field labels
  els.bqLangTabs.querySelectorAll('.ai-lang-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
  document.querySelectorAll('.bq-lang-name').forEach((sp) => {
    sp.textContent = langName;
  });
  els.aiPreviewCardLabel.textContent = lang === 'en' ? '🇬🇧 顾客端英文展示预览' : '🇲🇾 顾客端马来文展示预览';

  // Populate editable translated inputs
  for (const field of TR_FIELDS) {
    const input = els.trInputs[field];
    if (input && document.activeElement !== input) {
      input.value = buf[field] || '';
    }
    const badgeEl = document.getElementById(`manual-${field}`);
    if (badgeEl) {
      badgeEl.style.display = manual[field] ? 'inline-block' : 'none';
    }
  }

  // Update mini live customer preview card
  const currency = state.catalog?.shop?.currency || 'RM';
  const priceVal = els.bqPrice.value.trim();
  els.aiPreviewName.textContent = buf.name || els.bqName.value.trim() || (lang === 'en' ? 'Bouquet title preview...' : 'Pratonton nama jambangan...');
  els.aiPreviewPrice.textContent = priceVal ? formatPrice(priceVal, currency) : '';

  const tags = [];
  if (buf.category) tags.push(`<span class="mini-tag">${escapeHtml(buf.category)}</span>`);
  if (buf.badge) tags.push(`<span class="mini-tag hot">${escapeHtml(buf.badge)}</span>`);
  if (buf.priceNote) tags.push(`<span class="mini-tag">${escapeHtml(buf.priceNote)}</span>`);
  els.aiPreviewMeta.innerHTML = tags.join('');

  if (buf.flowers) {
    const lbl = lang === 'en' ? 'Flowers: ' : 'Bunga: ';
    els.aiPreviewFlowers.textContent = `${lbl}${buf.flowers}`;
    els.aiPreviewFlowers.style.display = 'block';
  } else {
    els.aiPreviewFlowers.style.display = 'none';
  }

  if (buf.description) {
    els.aiPreviewDesc.textContent = buf.description;
    els.aiPreviewDesc.style.display = 'block';
  } else {
    els.aiPreviewDesc.style.display = 'none';
  }
}

let autoTranslateTimer = null;
function scheduleAutoTranslate() {
  clearTimeout(autoTranslateTimer);
  setAiStatus('准备 AI 翻译...', true);
  autoTranslateTimer = setTimeout(() => {
    runBouquetAutoTranslate(false);
  }, 650);
}

async function runBouquetAutoTranslate(forceOverwrite = false) {
  const zh = getChineseBouquetFields();
  const hasAny = Object.values(zh).some(Boolean);

  if (!hasAny) {
    for (const lang of ['en', 'ms']) {
      for (const f of TR_FIELDS) {
        if (forceOverwrite || !state.editorManual[lang][f]) {
          state.editorI18n[lang][f] = '';
        }
      }
    }
    setAiStatus('输入中文自动翻译', false);
    renderEditorTranslationPanel();
    return;
  }

  if (forceOverwrite) {
    state.editorManual = { en: {}, ms: {} };
  }

  const seq = ++state.translateSeq;
  setAiStatus('✨ AI 正在翻译英/马...', true);

  try {
    const result = await translateFieldsToEnMs(zh);
    if (seq !== state.translateSeq) return; // Stale request

    const shop = state.catalog?.shop || {};
    for (const lang of ['en', 'ms']) {
      for (const f of TR_FIELDS) {
        if (!forceOverwrite && state.editorManual[lang][f]) continue;
        if (!zh[f]) {
          state.editorI18n[lang][f] = '';
        } else if (f === 'category') {
          // Prefer shop's configured category translation if available
          const shopMapped = getCategoryDisplayLabel(zh.category, shop, lang);
          state.editorI18n[lang][f] = shopMapped !== zh.category ? shopMapped : result[lang][f];
        } else {
          state.editorI18n[lang][f] = result[lang][f] || '';
        }
      }
    }

    const engineTag = result.engine === 'gemini' ? '✨ Gemini AI 已翻译' : '✨ AI 已自动翻译';
    setAiStatus(engineTag, false);
    renderEditorTranslationPanel();
  } catch (err) {
    console.warn('Auto-translate error:', err);
    if (seq === state.translateSeq) {
      setAiStatus('可手动填写翻译', false);
    }
  }
}

// Switch between EN & BM preview tabs
els.bqLangTabs.querySelectorAll('.ai-lang-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.editorLang = btn.dataset.lang;
    renderEditorTranslationPanel();
  });
});

// Manual override listener on each translated input
for (const field of TR_FIELDS) {
  els.trInputs[field].addEventListener('input', (e) => {
    const lang = state.editorLang;
    state.editorI18n[lang][field] = e.target.value;
    state.editorManual[lang][field] = true;
    renderEditorTranslationPanel();
  });
}

// Force re-translate button
els.aiRetranslateBtn.addEventListener('click', async () => {
  await runBouquetAutoTranslate(true);
  showToast('已重新 AI 翻译英文与马来文，你可以继续手动微调 ✨');
});

// Listen to Chinese inputs to trigger live AI translation
[els.bqName, els.bqPriceNote, els.bqCategory, els.bqBadge, els.bqFlowers, els.bqDesc].forEach((input) => {
  input.addEventListener('input', scheduleAutoTranslate);
});
els.bqPrice.addEventListener('input', renderEditorTranslationPanel);

/* ---------------- Bouquet Add/Edit Modal ---------------- */

function renderCategoryQuickChips() {
  const cats = state.catalog?.shop?.categories || ['浪漫韩系', '向阳田园', '经典玫瑰', '氛围感定制'];
  const current = els.bqCategory.value.trim();
  els.categoryQuickChips.innerHTML = cats
    .map(
      (c) => `<button type="button" class="quick-chip ${c === current ? 'active' : ''}" data-cat="${escapeAttr(c)}">${escapeHtml(c)}</button>`
    )
    .join('');

  els.categoryQuickChips.querySelectorAll('.quick-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.bqCategory.value = btn.dataset.cat;
      renderCategoryQuickChips();
      scheduleAutoTranslate();
    });
  });
}

function renderPhotoPreviewGrid() {
  els.photoPreviewGrid.innerHTML = state.editorImages
    .map((img, idx) => {
      const displaySrc = img.type === 'new' ? img.src : resolveImageUrl(img.src, state.ghConfig, true);
      return `
        <div class="photo-preview-item">
          <img src="${escapeAttr(displaySrc)}" alt="" />
          ${idx === 0 ? '<span class="cover-tag">封面</span>' : ''}
          <button type="button" class="photo-remove-btn" data-idx="${idx}" aria-label="移除照片">×</button>
        </div>
      `;
    })
    .join('');

  els.photoPreviewGrid.querySelectorAll('.photo-remove-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      const [removed] = state.editorImages.splice(idx, 1);
      if (removed && removed.type === 'existing') {
        state.removedImages.push(removed.src);
      }
      renderPhotoPreviewGrid();
    });
  });
}

function openEditor(bouquet = null) {
  const currency = state.catalog?.shop?.currency || 'RM';
  els.editorCurrencyLabel.textContent = currency;
  state.removedImages = [];
  state.editorLang = 'en';
  clearTimeout(autoTranslateTimer);

  if (bouquet) {
    els.editorTitle.textContent = '编辑花束';
    els.bqId.value = bouquet.id;
    els.bqName.value = bouquet.name || '';
    els.bqPrice.value = bouquet.price ?? '';
    els.bqOrigPrice.value = bouquet.originalPrice ?? '';
    els.bqPriceNote.value = bouquet.priceNote || '';
    els.bqCategory.value = bouquet.category || '';
    els.bqBadge.value = bouquet.badge || '';
    els.bqFlowers.value = bouquet.flowers || '';
    els.bqDesc.value = bouquet.description || '';
    els.bqSoldOut.checked = Boolean(bouquet.soldOut);
    state.editorImages = (bouquet.images || []).map((src) => ({ type: 'existing', src }));

    // Load saved EN/MS translations; mark existing non-empty fields as protected until edited/retranslated
    state.editorI18n = {
      en: { ...(bouquet.i18n?.en || {}) },
      ms: { ...(bouquet.i18n?.ms || {}) }
    };
    state.editorManual = { en: {}, ms: {} };
    for (const lang of ['en', 'ms']) {
      for (const f of TR_FIELDS) {
        if (state.editorI18n[lang][f]) {
          state.editorManual[lang][f] = true;
        }
      }
    }

    const missingTranslation = !state.editorI18n.en.name || !state.editorI18n.ms.name;
    if (missingTranslation && bouquet.name) {
      renderEditorTranslationPanel();
      runBouquetAutoTranslate(false);
    } else {
      setAiStatus('已加载英/马翻译（可直接修改）', false);
      renderEditorTranslationPanel();
    }
  } else {
    els.editorTitle.textContent = '上传新花束';
    els.bouquetForm.reset();
    els.bqId.value = '';
    els.bqCategory.value = (state.catalog?.shop?.categories || [])[0] || '';
    state.editorImages = [];
    state.editorI18n = { en: {}, ms: {} };
    state.editorManual = { en: {}, ms: {} };
    setAiStatus('输入中文自动翻译', false);
    renderEditorTranslationPanel();
    if (els.bqCategory.value) {
      scheduleAutoTranslate();
    }
  }

  renderCategoryQuickChips();
  renderPhotoPreviewGrid();
  els.editorModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeEditor() {
  clearTimeout(autoTranslateTimer);
  els.editorModal.classList.remove('open');
  document.body.style.overflow = '';
}

els.topAddBtn.addEventListener('click', () => openEditor(null));
els.fabAddBtn.addEventListener('click', () => openEditor(null));
els.editorCloseBtn.addEventListener('click', closeEditor);
els.cancelEditorBtn.addEventListener('click', closeEditor);
els.editorModal.addEventListener('click', (e) => {
  if (e.target === els.editorModal) closeEditor();
});

els.badgeQuickChips.querySelectorAll('.quick-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    els.bqBadge.value = btn.dataset.val;
    scheduleAutoTranslate();
  });
});

// Mobile Photo Picker + Smart Compression
els.bqPhotoInput.addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;

  setBusy(true, `正在智能压缩 ${files.length} 张照片...`);
  try {
    for (const file of files) {
      const compressed = await compressImageFile(file, 1200, 0.84);
      state.editorImages.push({
        type: 'new',
        src: compressed.dataUrl,
        base64: compressed.base64,
        sizeKB: compressed.sizeKB
      });
    }
    renderPhotoPreviewGrid();
    showToast(`已添加 ${files.length} 张高清压缩照片 📷`);
  } catch (err) {
    console.error(err);
    showToast(err.message || '图片处理失败');
  } finally {
    els.bqPhotoInput.value = '';
    setBusy(false);
  }
});

// Save Bouquet Form
els.bouquetForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (state.editorImages.length === 0) {
    showToast('请至少上传一张花束照片 📸');
    return;
  }

  const name = els.bqName.value.trim();
  const price = Number(els.bqPrice.value);
  if (!name || Number.isNaN(price)) {
    showToast('请填写花束名称和有效价格');
    return;
  }

  // Ensure translations exist if owner clicked Save before debounce fired
  clearTimeout(autoTranslateTimer);
  const zh = getChineseBouquetFields();
  const needsFinalTranslate = TR_FIELDS.some(
    (f) => zh[f] && (!state.editorI18n.en[f] || !state.editorI18n.ms[f])
  );
  if (needsFinalTranslate) {
    setBusy(true, '正在补全英文与马来文 AI 翻译...');
    await runBouquetAutoTranslate(false);
    setBusy(false);
  }

  const id = els.bqId.value || generateBouquetId();
  const origRaw = els.bqOrigPrice.value.trim();
  const originalPrice = origRaw ? Number(origRaw) : null;
  const category = els.bqCategory.value.trim();

  try {
    const finalImages = [];
    const newImages = state.editorImages.filter((i) => i.type === 'new');

    if (state.ghConfig && newImages.length > 0) {
      let uploaded = 0;
      for (const item of state.editorImages) {
        if (item.type === 'existing') {
          finalImages.push(item.src);
        } else {
          uploaded += 1;
          setBusy(true, `正在上传照片 (${uploaded}/${newImages.length}) 到云端...`);
          const relPath = await uploadImageToGitHub(state.ghConfig, item.base64, 'jpg', id);
          finalImages.push(relPath);
        }
      }
    } else {
      for (const item of state.editorImages) {
        finalImages.push(item.src);
      }
    }

    const cleanI18n = { en: {}, ms: {} };
    for (const lang of ['en', 'ms']) {
      for (const f of TR_FIELDS) {
        cleanI18n[lang][f] = String(state.editorI18n[lang][f] || '').trim();
      }
    }

    const existingIdx = state.catalog.bouquets.findIndex((b) => b.id === id);
    const payload = {
      id,
      name,
      price,
      originalPrice,
      priceNote: els.bqPriceNote.value.trim(),
      category,
      badge: els.bqBadge.value.trim(),
      soldOut: els.bqSoldOut.checked,
      featured: false,
      flowers: els.bqFlowers.value.trim(),
      description: els.bqDesc.value.trim(),
      images: finalImages,
      createdAt: existingIdx >= 0 ? state.catalog.bouquets[existingIdx].createdAt : new Date().toISOString(),
      i18n: cleanI18n
    };

    if (category && state.catalog.shop && Array.isArray(state.catalog.shop.categories)) {
      if (!state.catalog.shop.categories.includes(category)) {
        state.catalog.shop.categories.push(category);
      }
      // Also store category translation in shop categoryMap if newly added
      state.catalog.shop.i18n = state.catalog.shop.i18n || { en: { categoryMap: {} }, ms: { categoryMap: {} } };
      for (const lang of ['en', 'ms']) {
        state.catalog.shop.i18n[lang] = state.catalog.shop.i18n[lang] || {};
        state.catalog.shop.i18n[lang].categoryMap = state.catalog.shop.i18n[lang].categoryMap || {};
        if (cleanI18n[lang].category && !state.catalog.shop.i18n[lang].categoryMap[category]) {
          state.catalog.shop.i18n[lang].categoryMap[category] = cleanI18n[lang].category;
        }
      }
    }

    if (existingIdx >= 0) {
      state.catalog.bouquets[existingIdx] = payload;
    } else {
      state.catalog.bouquets.unshift(payload);
    }

    await persistCatalog(existingIdx >= 0 ? `🌷 Edit bouquet: ${name}` : `🌸 Add bouquet: ${name}`);

    if (state.ghConfig && state.removedImages.length > 0) {
      for (const oldPath of state.removedImages) {
        deleteGitHubFileSafe(state.ghConfig, oldPath);
      }
    }

    closeEditor();
    renderShopForm();
    renderBouquetList();
  } catch (err) {
    console.error(err);
    setBusy(false);
    showToast(`发布失败：${err.message}`);
  }
});

/* ---------------- Shop Settings & Trilingual Shop Translation ---------------- */

function getShopCategoriesListFromInput() {
  return els.shopCategories.value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function renderShopTranslationPanel() {
  const lang = state.shopLang;
  const langName = lang === 'en' ? '英文' : '马来文';
  const buf = state.shopI18n[lang];

  els.shopLangTabs.querySelectorAll('.ai-lang-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
  document.querySelectorAll('.shop-lang-name').forEach((sp) => {
    sp.textContent = langName;
  });

  els.shopTransSubtitle.value = buf.subtitle || '';
  els.shopTransAnnouncement.value = buf.announcement || '';
  els.shopTransLocation.value = buf.locationNote || '';

  const zhCats = getShopCategoriesListFromInput();
  els.shopCatTranslateList.innerHTML = zhCats
    .map((cat) => {
      const val = buf.categoryMap?.[cat] || getCategoryDisplayLabel(cat, state.catalog?.shop, lang);
      const displayVal = val === cat ? '' : val;
      return `
        <div class="cat-translate-row">
          <div class="cat-translate-zh" title="${escapeAttr(cat)}">${escapeHtml(cat)}</div>
          <input type="text" class="shop-cat-tr-input" data-cat="${escapeAttr(cat)}" value="${escapeAttr(buf.categoryMap?.[cat] ?? displayVal)}" placeholder="${langName}分类名" />
        </div>
      `;
    })
    .join('');

  els.shopCatTranslateList.querySelectorAll('.shop-cat-tr-input').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      state.shopI18n[lang].categoryMap = state.shopI18n[lang].categoryMap || {};
      state.shopI18n[lang].categoryMap[inp.dataset.cat] = e.target.value;
    });
  });
}

els.shopLangTabs.querySelectorAll('.ai-lang-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.shopLang = btn.dataset.lang;
    renderShopTranslationPanel();
  });
});

els.shopTransSubtitle.addEventListener('input', (e) => {
  state.shopI18n[state.shopLang].subtitle = e.target.value;
});
els.shopTransAnnouncement.addEventListener('input', (e) => {
  state.shopI18n[state.shopLang].announcement = e.target.value;
});
els.shopTransLocation.addEventListener('input', (e) => {
  state.shopI18n[state.shopLang].locationNote = e.target.value;
});
els.shopCategories.addEventListener('input', () => {
  renderShopTranslationPanel();
});

els.aiTranslateShopBtn.addEventListener('click', async () => {
  setBusy(true, '✨ AI 正在翻译店铺文案与分类（英/马）...');
  try {
    const res = await translateFieldsToEnMs({
      subtitle: els.shopSubtitle.value.trim(),
      announcement: els.shopAnnouncement.value.trim(),
      locationNote: els.shopLocationNote.value.trim()
    });
    for (const lang of ['en', 'ms']) {
      state.shopI18n[lang].subtitle = res[lang].subtitle || '';
      state.shopI18n[lang].announcement = res[lang].announcement || '';
      state.shopI18n[lang].locationNote = res[lang].locationNote || '';
      state.shopI18n[lang].categoryMap = state.shopI18n[lang].categoryMap || {};
    }

    const zhCats = getShopCategoriesListFromInput();
    await Promise.all(
      zhCats.map(async (cat) => {
        const [enCat, msCat] = await Promise.all([
          translateSingleText(cat, 'en'),
          translateSingleText(cat, 'ms')
        ]);
        state.shopI18n.en.categoryMap[cat] = enCat;
        state.shopI18n.ms.categoryMap[cat] = msCat;
      })
    );

    renderShopTranslationPanel();
    showToast('店铺英文 & 马来文已翻译完成，可直接手动微调后保存 ✨');
  } catch (err) {
    console.error(err);
    showToast(`翻译失败：${err.message}`);
  } finally {
    setBusy(false);
  }
});

function renderShopForm() {
  const s = state.catalog?.shop || {};
  els.shopName.value = s.name || 'nflorist_';
  els.shopCurrency.value = s.currency || 'RM';
  els.shopSubtitle.value = s.subtitle || '';
  els.shopAnnouncement.value = s.announcement || '';
  els.shopLocationNote.value = s.locationNote || '';
  els.shopIgUrl.value = s.instagramUrl || 'https://www.instagram.com/nflorist_/';
  els.shopThreadsUrl.value = s.threadsUrl || 'https://www.threads.com/@nflorist_?hl=en';
  els.shopWhatsapp.value = s.whatsappNumber || '';
  els.shopCategories.value = (s.categories || []).join(', ');

  state.shopI18n = {
    en: {
      subtitle: s.i18n?.en?.subtitle || '',
      announcement: s.i18n?.en?.announcement || '',
      locationNote: s.i18n?.en?.locationNote || '',
      categoryMap: { ...(s.i18n?.en?.categoryMap || {}) }
    },
    ms: {
      subtitle: s.i18n?.ms?.subtitle || '',
      announcement: s.i18n?.ms?.announcement || '',
      locationNote: s.i18n?.ms?.locationNote || '',
      categoryMap: { ...(s.i18n?.ms?.categoryMap || {}) }
    }
  };
  renderShopTranslationPanel();
}

els.shopSettingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const cats = getShopCategoriesListFromInput();

  state.catalog.shop = {
    ...(state.catalog.shop || {}),
    name: els.shopName.value.trim() || 'nflorist_',
    currency: els.shopCurrency.value || 'RM',
    subtitle: els.shopSubtitle.value.trim(),
    announcement: els.shopAnnouncement.value.trim(),
    locationNote: els.shopLocationNote.value.trim(),
    instagramUrl: els.shopIgUrl.value.trim() || 'https://www.instagram.com/nflorist_/',
    threadsUrl: els.shopThreadsUrl.value.trim() || 'https://www.threads.com/@nflorist_?hl=en',
    whatsappNumber: els.shopWhatsapp.value.trim(),
    categories: cats.length ? cats : ['浪漫韩系', '向阳田园', '经典玫瑰'],
    i18n: {
      en: {
        subtitle: state.shopI18n.en.subtitle.trim(),
        announcement: state.shopI18n.en.announcement.trim(),
        locationNote: state.shopI18n.en.locationNote.trim(),
        categoryMap: { ...(state.shopI18n.en.categoryMap || {}) }
      },
      ms: {
        subtitle: state.shopI18n.ms.subtitle.trim(),
        announcement: state.shopI18n.ms.announcement.trim(),
        locationNote: state.shopI18n.ms.locationNote.trim(),
        categoryMap: { ...(state.shopI18n.ms.categoryMap || {}) }
      }
    }
  };

  try {
    await persistCatalog('🏡 Update shop settings & translations');
    renderBouquetList();
  } catch (err) {
    console.error(err);
    showToast(`保存失败：${err.message}`);
  }
});

/* ---------------- GitHub Cloud Config & Optional Gemini Key ---------------- */

function populateGitHubForm() {
  const detected = detectGitHubPagesRepo();
  const cfg = state.ghConfig || detected || {};
  els.ghOwner.value = cfg.owner || '';
  els.ghRepo.value = cfg.repo || '';
  els.ghBranch.value = cfg.branch || 'main';
  els.ghBasePath.value = cfg.basePath || '';
  els.ghToken.value = state.ghConfig?.token || '';
  els.geminiKeyInput.value = getGeminiApiKey();
}

els.aiKeyForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const saved = saveGeminiApiKey(els.geminiKeyInput.value);
  if (saved) {
    showToast('已启用 Gemini AI 花艺翻译增强 ✨');
  } else {
    showToast('已切换回默认免费自动翻译 ✨');
  }
});

els.ghConfigForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const candidate = {
    owner: els.ghOwner.value.trim(),
    repo: els.ghRepo.value.trim(),
    branch: els.ghBranch.value.trim() || 'main',
    basePath: els.ghBasePath.value.trim(),
    token: els.ghToken.value.trim()
  };

  setBusy(true, '正在验证 GitHub 仓库与 Token 权限...');
  try {
    const info = await testGitHubConnection(candidate);
    if (!candidate.branch && info.defaultBranch) {
      candidate.branch = info.defaultBranch;
    }
    state.ghConfig = saveGitHubConfig(candidate);
    renderSyncStatus();

    setBusy(true, '连接成功！正在读取云端花束数据...');
    const remote = await fetchGitHubCatalog(state.ghConfig);
    if (remote.catalog) {
      state.catalog = remote.catalog;
    }
    renderShopForm();
    renderBouquetList();
    showToast(`已成功连接 ${info.fullName} ✨`);
  } catch (err) {
    console.error(err);
    showToast(err.message || '连接失败');
  } finally {
    setBusy(false);
  }
});

els.pullRemoteBtn.addEventListener('click', async () => {
  if (!state.ghConfig) {
    showToast('请先填写并连接 GitHub 仓库');
    return;
  }
  setBusy(true, '正在从云端拉取最新花束...');
  try {
    const remote = await fetchGitHubCatalog(state.ghConfig);
    if (remote.catalog) {
      state.catalog = remote.catalog;
      renderShopForm();
      renderBouquetList();
      showToast('已同步最新云端数据 ✿');
    } else {
      showToast('云端尚未找到 bouquets.json，保存任意修改即可自动创建');
    }
  } catch (err) {
    showToast(`拉取失败：${err.message}`);
  } finally {
    setBusy(false);
  }
});

els.disconnectGhBtn.addEventListener('click', () => {
  if (!confirm('确定要断开本机与 GitHub 云端的连接吗？（不会删除线上数据）')) return;
  clearGitHubConfig();
  state.ghConfig = null;
  els.ghToken.value = '';
  els.magicLinkBox.style.display = 'none';
  renderSyncStatus();
  showToast('已切换回本地预览模式');
});

els.genMagicLinkBtn.addEventListener('click', async () => {
  if (!state.ghConfig) return;
  const link = buildMagicSetupLink(state.ghConfig, getGeminiApiKey());
  els.magicLinkBox.textContent = link;
  els.magicLinkBox.style.display = 'block';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(link);
      showToast('专属配置链接已复制！请私发给姐姐在手机打开 📱');
      return;
    } catch {
      // Fallback
    }
  }
  showToast('专属链接已生成，请长按复制发给姐姐 📱');
});

/* ---------------- Backup & Restore ---------------- */

els.exportJsonBtn.addEventListener('click', () => {
  if (!state.catalog) return;
  const clean = { ...state.catalog };
  delete clean.__isLocalDraft;
  const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nflorist-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('已导出备份文件');
});

els.importJsonInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.bouquets)) {
      throw new Error('JSON 文件格式不正确');
    }
    state.catalog = parsed;
    await persistCatalog('📦 Import catalog backup');
    renderShopForm();
    renderBouquetList();
  } catch (err) {
    showToast(`导入失败：${err.message}`);
  } finally {
    els.importJsonInput.value = '';
  }
});

els.clearLocalBtn.addEventListener('click', async () => {
  await clearLocalCatalog();
  showToast('已清除本机预览缓存');
  await loadInitialCatalog();
});

/* ---------------- Initial Load ---------------- */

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

async function loadInitialCatalog() {
  if (state.ghConfig) {
    try {
      const remote = await fetchGitHubCatalog(state.ghConfig);
      if (remote.catalog) {
        state.catalog = remote.catalog;
        renderShopForm();
        renderBouquetList();
        return;
      }
    } catch (err) {
      console.warn('Remote load fallback:', err);
      showToast(`云端读取提示：${err.message}`);
    }
  }

  const local = await getLocalCatalog();
  if (local && local.__isLocalDraft) {
    state.catalog = local;
  } else {
    try {
      state.catalog = await fetchStaticCatalog();
    } catch {
      state.catalog = {
        version: 1,
        shop: {
          name: 'nflorist_',
          subtitle: '把晴朗与花香，包进每一束温柔的日常里',
          announcement: '',
          currency: 'RM',
          instagramUrl: 'https://www.instagram.com/nflorist_/',
          threadsUrl: 'https://www.threads.com/@nflorist_?hl=en',
          whatsappNumber: '',
          locationNote: '手工新鲜花束 · 建议提前 1–2 天预约',
          categories: ['浪漫韩系', '向阳田园', '经典玫瑰', '氛围感定制']
        },
        bouquets: []
      };
    }
  }
  renderShopForm();
  renderBouquetList();
}

async function init() {
  const imported = tryImportMagicSetupFromHash();
  state.ghConfig = imported || getGitHubConfig();
  renderSyncStatus();
  populateGitHubForm();
  await loadInitialCatalog();
  if (imported) {
    showToast('🎉 已自动完成姐姐手机云端绑定！现在可以直接拍照上传花束啦');
  }
}

init();
