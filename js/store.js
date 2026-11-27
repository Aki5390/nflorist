/**
 * nflorist_ Data Store & GitHub Pages Zero-Backend Sync Engine
 *
 * Supports:
 * 1. Guest static fetch from ./data/bouquets.json (fast, CDN-cached, zero API limit)
 * 2. Local IndexedDB persistence for immediate testing / preview before GitHub setup
 * 3. Direct GitHub Contents API sync so the florist can upload photos & edit prices
 *    straight from her phone and publish live to GitHub Pages for free.
 */

const IDB_NAME = 'nflorist_studio_db';
const IDB_STORE = 'kv';
const IDB_CATALOG_KEY = 'local_catalog_v1';
const GH_CONFIG_KEY = 'nflorist_gh_config_v1';
const DATA_PATH = 'data/bouquets.json';

/* ---------------- UTF-8 Safe Base64 Helpers ---------------- */

export function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToUtf8(b64) {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/* ---------------- IndexedDB Local Storage ---------------- */

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getLocalCatalog() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_CATALOG_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveLocalCatalog(catalog) {
  const db = await openDb();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const req = tx.objectStore(IDB_STORE).put(catalog, IDB_CATALOG_KEY);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

export async function clearLocalCatalog() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).delete(IDB_CATALOG_KEY);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return false;
  }
}

/* ---------------- GitHub Config Management ---------------- */

export function getGitHubConfig() {
  try {
    const raw = localStorage.getItem(GH_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.owner && parsed.repo && parsed.token) {
      return {
        owner: parsed.owner.trim(),
        repo: parsed.repo.trim(),
        branch: (parsed.branch || 'main').trim(),
        token: parsed.token.trim(),
        basePath: (parsed.basePath || '').replace(/^\/+|\/+$/g, '')
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveGitHubConfig(cfg) {
  const clean = {
    owner: (cfg.owner || '').trim(),
    repo: (cfg.repo || '').trim(),
    branch: (cfg.branch || 'main').trim(),
    token: (cfg.token || '').trim(),
    basePath: (cfg.basePath || '').replace(/^\/+|\/+$/g, '')
  };
  localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(clean));
  return clean;
}

export function clearGitHubConfig() {
  localStorage.removeItem(GH_CONFIG_KEY);
}

/**
 * Generates a private one-tap setup link so the owner can configure her phone
 * in 1 second without typing repo details or tokens manually.
 */
export function buildMagicSetupLink(cfg, geminiKey = '') {
  const payloadObj = {
    owner: cfg.owner.trim(),
    repo: cfg.repo.trim(),
    branch: (cfg.branch || 'main').trim(),
    token: cfg.token.trim(),
    basePath: (cfg.basePath || '').replace(/^\/+|\/+$/g, '')
  };
  if (geminiKey && geminiKey.trim()) {
    payloadObj.geminiKey = geminiKey.trim();
  }
  const payload = utf8ToBase64(JSON.stringify(payloadObj));
  const url = new URL(window.location.href);
  url.hash = `setup=${encodeURIComponent(payload)}`;
  return url.toString();
}

export function tryImportMagicSetupFromHash() {
  const hash = window.location.hash || '';
  const match = hash.match(/setup=([^&]+)/);
  if (!match) return null;
  try {
    const json = base64ToUtf8(decodeURIComponent(match[1]));
    const cfg = JSON.parse(json);
    if (cfg && cfg.owner && cfg.repo && cfg.token) {
      const saved = saveGitHubConfig(cfg);
      if (cfg.geminiKey && typeof cfg.geminiKey === 'string') {
        localStorage.setItem('nflorist_gemini_key_v1', cfg.geminiKey.trim());
      }
      // Immediately clear sensitive token from address bar & history
      history.replaceState(null, '', window.location.pathname + window.location.search);
      return saved;
    }
  } catch (err) {
    console.warn('Invalid magic setup hash:', err);
  }
  return null;
}

/**
 * Automatically detect owner/repo when hosted on *.github.io/<repo>/
 */
export function detectGitHubPagesRepo() {
  const host = window.location.hostname;
  if (!host.endsWith('.github.io')) return null;
  const owner = host.replace('.github.io', '');
  const parts = window.location.pathname.split('/').filter(Boolean);
  const repo = parts.length > 0 && !parts[0].includes('.') ? parts[0] : `${owner}.github.io`;
  return { owner, repo, branch: 'main' };
}

/* ---------------- Static & Remote Catalog Loading ---------------- */

export async function fetchStaticCatalog() {
  const res = await fetch(`./${DATA_PATH}?v=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`无法读取花束数据 (${res.status})`);
  return await res.json();
}

function repoPath(cfg, relPath) {
  return cfg.basePath ? `${cfg.basePath}/${relPath}` : relPath;
}

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  };
}

export async function testGitHubConnection(cfg) {
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
  const res = await fetch(url, { headers: ghHeaders(cfg.token) });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error('Token 无效或已过期，请检查 Fine-Grained Token');
    if (res.status === 404) throw new Error('找不到该仓库，或 Token 没有此仓库的权限');
    throw new Error(err.message || `连接失败 (${res.status})`);
  }
  const repoData = await res.json();
  const canPush = repoData.permissions ? repoData.permissions.push : true;
  return {
    fullName: repoData.full_name,
    defaultBranch: repoData.default_branch,
    private: repoData.private,
    canPush
  };
}

export async function fetchGitHubCatalog(cfg) {
  const path = repoPath(cfg, DATA_PATH);
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}?ref=${encodeURIComponent(cfg.branch)}&t=${Date.now()}`;
  const res = await fetch(url, { headers: ghHeaders(cfg.token), cache: 'no-store' });
  if (res.status === 404) {
    return { catalog: null, sha: null };
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `读取云端数据失败 (${res.status})`);
  }
  const data = await res.json();
  const text = base64ToUtf8(data.content);
  return { catalog: JSON.parse(text), sha: data.sha };
}

/**
 * Resolve image URL:
 * - data: / http(s): URLs return as-is
 * - In admin mode with GitHub configured, newly uploaded images (images/uploads/...)
 *   can load from raw.githubusercontent.com immediately without waiting for Pages CDN.
 */
export function resolveImageUrl(src, cfg = null, preferRaw = false) {
  if (!src) return '';
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://') || src.startsWith('blob:')) {
    return src;
  }
  if (preferRaw && cfg && src.startsWith('images/uploads/')) {
    const fullPath = repoPath(cfg, src);
    return `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch)}/${fullPath}`;
  }
  return src;
}

/**
 * Load catalog for Guest view:
 * - Prefers local preview edits ONLY if user previously edited in Local Preview Mode on this browser
 * - Otherwise fetches ./data/bouquets.json directly from GitHub Pages
 */
export async function loadGuestCatalog() {
  const local = await getLocalCatalog();
  if (local && local.__isLocalDraft) {
    return { catalog: local, source: 'local' };
  }
  try {
    const catalog = await fetchStaticCatalog();
    return { catalog, source: 'static' };
  } catch (err) {
    if (local) return { catalog: local, source: 'local' };
    throw err;
  }
}

/* ---------------- GitHub Upload & Commit Operations ---------------- */

export async function uploadImageToGitHub(cfg, base64Content, ext = 'jpg', bouquetId = 'bq') {
  const stamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 6);
  const relPath = `images/uploads/${bouquetId}-${stamp}-${rand}.${ext}`;
  const fullPath = repoPath(cfg, relPath);
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${fullPath}`;

  const res = await fetch(url, {
    method: 'PUT',
    headers: ghHeaders(cfg.token),
    body: JSON.stringify({
      message: `🌸 Upload bouquet photo (${relPath})`,
      content: base64Content,
      branch: cfg.branch
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `上传图片失败 (${res.status})`);
  }
  return relPath;
}

export async function deleteGitHubFileSafe(cfg, relPath) {
  if (!relPath || !relPath.startsWith('images/uploads/')) return;
  try {
    const fullPath = repoPath(cfg, relPath);
    const getUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${fullPath}?ref=${encodeURIComponent(cfg.branch)}`;
    const getRes = await fetch(getUrl, { headers: ghHeaders(cfg.token) });
    if (!getRes.ok) return;
    const fileMeta = await getRes.json();
    const delUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${fullPath}`;
    await fetch(delUrl, {
      method: 'DELETE',
      headers: ghHeaders(cfg.token),
      body: JSON.stringify({
        message: `🧹 Remove unused bouquet photo (${relPath})`,
        sha: fileMeta.sha,
        branch: cfg.branch
      })
    });
  } catch {
    // Non-fatal cleanup
  }
}

export async function saveGitHubCatalog(cfg, catalog, commitMessage = '🌷 Update bouquets catalog') {
  const cleanCatalog = { ...catalog };
  delete cleanCatalog.__isLocalDraft;
  cleanCatalog.updatedAt = new Date().toISOString();

  const path = repoPath(cfg, DATA_PATH);
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;

  // Fetch latest SHA first to avoid 409 conflicts
  let sha = null;
  const checkRes = await fetch(`${url}?ref=${encodeURIComponent(cfg.branch)}&t=${Date.now()}`, {
    headers: ghHeaders(cfg.token),
    cache: 'no-store'
  });
  if (checkRes.ok) {
    const existing = await checkRes.json();
    sha = existing.sha;
  }

  const body = {
    message: commitMessage,
    content: utf8ToBase64(JSON.stringify(cleanCatalog, null, 2)),
    branch: cfg.branch
  };
  if (sha) body.sha = sha;

  const putRes = await fetch(url, {
    method: 'PUT',
    headers: ghHeaders(cfg.token),
    body: JSON.stringify(body)
  });

  if (!putRes.ok) {
    const err = await putRes.json().catch(() => ({}));
    throw new Error(err.message || `保存到云端失败 (${putRes.status})`);
  }
  return cleanCatalog;
}

/* ---------------- Smart Mobile Image Compression ---------------- */

/**
 * Compresses mobile camera / gallery photos directly in browser using Canvas.
 * Keeps photos crisp (max 1200px) while shrinking 5-8MB phone photos to ~90-160KB.
 * Returns { dataUrl, base64, width, height, sizeKB }.
 */
export function compressImageFile(file, maxDim = 1200, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('无法读取所选图片'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片格式暂不支持，请选择 JPG / PNG / WebP'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        // Fill warm cream behind transparent PNGs
        ctx.fillStyle = '#FBF6EE';
        ctx.fillRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
        resolve({ dataUrl, base64, width, height, sizeKB });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------------- Formatting Helpers ---------------- */

export function formatPrice(price, currency = 'RM') {
  const num = Number(price);
  if (Number.isNaN(num)) return `${currency} ${price}`;
  const formatted = Number.isInteger(num) ? String(num) : num.toFixed(2);
  return `${currency} ${formatted}`;
}

export function generateBouquetId() {
  return `bq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
