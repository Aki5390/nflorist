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

const state = {
  ghConfig: null,
  catalog: null,
  // Editor image queue: { type: 'existing' | 'new', src, base64?, sizeKB? }
  editorImages: [],
  removedImages: []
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
  // GitHub form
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
    els.syncSub.textContent = '你在手机上保存的每一次上传、改价和删除，都会自动发布到公开网站（约 30–60 秒生效）。';
    els.quickGoSyncBtn.textContent = '云端设置';
    els.disconnectGhBtn.style.display = 'inline-flex';
    els.magicLinkCard.style.display = 'block';
  } else {
    els.syncStatusCard.className = 'sync-status-card local';
    els.syncTitle.innerHTML = `<span class="sync-dot amber"></span>本地预览模式（尚未连接 GitHub 云端）`;
    els.syncSub.textContent = '现在就可以测试上传照片与改价（仅当前浏览器可见）；在「云端同步」绑定 GitHub 后即可同步给所有顾客。';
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
      // Clear local draft so guest page loads live static once deployed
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
        <p style="margin:0;font-size:0.86rem;">点击右下角「＋ 上传花束」，拍照或从手机相册挑一张试试吧！</p>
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

      return `
        <div class="admin-item-card" data-id="${escapeAttr(b.id)}">
          <div class="admin-item-thumb">
            <img src="${escapeAttr(cover)}" alt="${escapeAttr(b.name)}" />
          </div>
          <div class="admin-item-meta">
            <h3>${escapeHtml(b.name)}</h3>
            <div class="admin-item-price">${escapeHtml(formatPrice(b.price, currency))} ${origHtml}</div>
            ${b.priceNote ? `<div style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(b.priceNote)}</div>` : ''}
            <div class="admin-item-tags">
              ${b.category ? `<span class="mini-tag">${escapeHtml(b.category)}</span>` : ''}
              ${b.badge ? `<span class="mini-tag hot">${escapeHtml(b.badge)}</span>` : ''}
              ${b.soldOut ? `<span class="mini-tag sold">已售罄</span>` : ''}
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
      await persistCatalog(`🌸 Reorder bouquets`);
    } else if (act === 'down' && idx < list.length - 1) {
      [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
      await persistCatalog(`🌸 Reorder bouquets`);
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
  } else {
    els.editorTitle.textContent = '上传新花束';
    els.bouquetForm.reset();
    els.bqId.value = '';
    els.bqCategory.value = (state.catalog?.shop?.categories || [])[0] || '';
    state.editorImages = [];
  }

  renderCategoryQuickChips();
  renderPhotoPreviewGrid();
  els.editorModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeEditor() {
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
      createdAt: existingIdx >= 0 ? state.catalog.bouquets[existingIdx].createdAt : new Date().toISOString()
    };

    // Add newly typed category into shop categories if not present
    if (category && state.catalog.shop && Array.isArray(state.catalog.shop.categories)) {
      if (!state.catalog.shop.categories.includes(category)) {
        state.catalog.shop.categories.push(category);
      }
    }

    if (existingIdx >= 0) {
      state.catalog.bouquets[existingIdx] = payload;
    } else {
      state.catalog.bouquets.unshift(payload);
    }

    await persistCatalog(existingIdx >= 0 ? `🌷 Edit bouquet: ${name}` : `🌸 Add bouquet: ${name}`);

    // Clean up removed cloud photos in background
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

/* ---------------- Shop Settings Form ---------------- */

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
}

els.shopSettingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const cats = els.shopCategories.value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);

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
    categories: cats.length ? cats : ['浪漫韩系', '向阳田园', '经典玫瑰']
  };

  try {
    await persistCatalog('🏡 Update shop settings');
    renderBouquetList();
  } catch (err) {
    console.error(err);
    showToast(`保存失败：${err.message}`);
  }
});

/* ---------------- GitHub Cloud Config Form ---------------- */

function populateGitHubForm() {
  const detected = detectGitHubPagesRepo();
  const cfg = state.ghConfig || detected || {};
  els.ghOwner.value = cfg.owner || '';
  els.ghRepo.value = cfg.repo || '';
  els.ghBranch.value = cfg.branch || 'main';
  els.ghBasePath.value = cfg.basePath || '';
  els.ghToken.value = state.ghConfig?.token || '';
}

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
  const link = buildMagicSetupLink(state.ghConfig);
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
