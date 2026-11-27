/**
 * nflorist_ Browser AI Auto-Translation Engine (zh -> en & ms)
 *
 * Works zero-config & 100% free right in the florist's mobile browser:
 * 1. Optional Gemini API mode (if owner adds a free Gemini API key for extra poetic floral copy)
 * 2. Free zero-key neural translation (Google Translate web endpoint + MyMemory fallback)
 * 3. Built-in florist glossary fallback (guarantees graceful output even offline)
 */

import { translateCommonTerm } from './i18n.js';

const AI_KEY_STORAGE = 'nflorist_gemini_key_v1';

export function getGeminiApiKey() {
  try {
    return (localStorage.getItem(AI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key) {
  const clean = (key || '').trim();
  if (clean) localStorage.setItem(AI_KEY_STORAGE, clean);
  else localStorage.removeItem(AI_KEY_STORAGE);
  return clean;
}

/* ---------------- Built-in Florist Offline Glossary ---------------- */

const FLORAL_GLOSSARY = [
  ['奥斯汀玫瑰', 'Austin garden roses', 'ros taman Austin'],
  ['花园玫瑰', 'garden roses', 'ros taman'],
  ['蜜桃玫瑰', 'peach roses', 'ros pic'],
  ['粉玫瑰', 'pink roses', 'ros merah jambu'],
  ['白玫瑰', 'white roses', 'ros putih'],
  ['香槟玫瑰', 'champagne roses', 'ros champagne'],
  ['红玫瑰', 'red roses', 'ros merah'],
  ['玫瑰', 'roses', 'bunga ros'],
  ['洋牡丹', 'ranunculus', 'ranunculus'],
  ['洋桔梗', 'lisianthus', 'lisianthus'],
  ['向日葵', 'sunflowers', 'bunga matahari'],
  ['洋甘菊', 'chamomile daisies', 'chamomile'],
  ['雏菊', 'daisies', 'bunga daisi'],
  ['满天星', "baby's breath", "baby's breath"],
  ['尤加利叶', 'eucalyptus leaves', 'daun eucalyptus'],
  ['尤加利', 'eucalyptus', 'eucalyptus'],
  ['绣球花', 'hydrangea', 'hydrangea'],
  ['绣球', 'hydrangea', 'hydrangea'],
  ['郁金香', 'tulips', 'tulip'],
  ['薰衣草', 'lavender', 'lavender'],
  ['康乃馨', 'carnations', 'bunga teluki'],
  ['落新妇', 'astilbe', 'astilbe'],
  ['黄金球', 'craspedia', 'craspedia'],
  ['韩系花束', 'Korean-style bouquet', 'jambangan gaya Korea'],
  ['花束', 'bouquet', 'jambangan bunga'],
  ['丝带', 'silk ribbon', 'reben sutera'],
  ['牛皮纸', 'kraft paper', 'kertas kraft'],
  ['雾面包装', 'matte wrapping', 'balutan matte'],
  ['精致款', 'Signature size', 'Saiz Istimewa'],
  ['定制款', 'Custom edition', 'Edisi Tempahan'],
  ['元气田园款', 'Sunny meadow style', 'Gaya taman ceria'],
  ['毕业', 'graduation', 'konvokesyen'],
  ['纪念日', 'anniversary', 'ulang tahun'],
  ['生日', 'birthday', 'hari jadi']
];

function glossaryFallback(text, targetLang) {
  if (!text) return '';
  const direct = translateCommonTerm(text, targetLang);
  if (direct !== text) return direct;

  let out = text;
  const idx = targetLang === 'ms' ? 2 : 1;
  for (const row of FLORAL_GLOSSARY) {
    if (out.includes(row[0])) {
      out = out.split(row[0]).join(row[idx]);
    }
  }
  return out;
}

/* ---------------- Free Neural Translation APIs ---------------- */

async function translateViaGoogleGtx(text, targetLang) {
  const tl = targetLang === 'ms' ? 'ms' : 'en';
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) throw new Error('Unexpected response');
  return data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('').trim();
}

async function translateViaMyMemory(text, targetLang) {
  const tl = targetLang === 'ms' ? 'ms' : 'en';
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=zh-CN|${tl}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const translated = data?.responseData?.translatedText;
  if (!translated || translated.includes('MYMEMORY WARNING')) {
    throw new Error('MyMemory quota limit');
  }
  return translated.trim();
}

export async function translateSingleText(text, targetLang) {
  const clean = String(text || '').trim();
  if (!clean) return '';

  // Fast exact match for common florist tags & categories
  const common = translateCommonTerm(clean, targetLang);
  if (common !== clean) return common;

  try {
    return await translateViaGoogleGtx(clean, targetLang);
  } catch {
    try {
      return await translateViaMyMemory(clean, targetLang);
    } catch {
      return glossaryFallback(clean, targetLang);
    }
  }
}

/* ---------------- Optional Gemini LLM Florist Translator ---------------- */

async function translateBatchViaGemini(fieldsObj, apiKey) {
  const prompt = [
    'You are a warm, boutique Malaysian florist copywriter translating Chinese flower shop product fields into natural, appealing English ("en") and Bahasa Melayu ("ms").',
    'Keep bouquet names poetic and concise, flower names botanically accurate (e.g. 洋牡丹 -> ranunculus, 洋桔梗 -> lisianthus, 满天星 -> baby\'s breath), and descriptions warm and inviting.',
    'Return ONLY valid JSON with exact shape: {"en": {...same keys...}, "ms": {...same keys...}}. For any empty input field, return empty string "".',
    'Input JSON:',
    JSON.stringify(fieldsObj)
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.35 }
    })
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = JSON.parse(raw);
  if (!parsed || !parsed.en || !parsed.ms) throw new Error('Invalid Gemini JSON');
  return parsed;
}

/* ---------------- Batch Translator for Bouquet / Shop Forms ---------------- */

/**
 * Translates an object of Chinese fields (e.g. { name, priceNote, category, badge, flowers, description })
 * into { en: {...}, ms: {...}, engine: 'gemini' | 'neural' }.
 */
export async function translateFieldsToEnMs(fieldsObj) {
  const keys = Object.keys(fieldsObj);
  const nonEmpty = {};
  for (const k of keys) {
    const val = String(fieldsObj[k] || '').trim();
    if (val) nonEmpty[k] = val;
  }

  const emptyResult = { en: {}, ms: {}, engine: 'neural' };
  for (const k of keys) {
    emptyResult.en[k] = '';
    emptyResult.ms[k] = '';
  }
  if (Object.keys(nonEmpty).length === 0) return emptyResult;

  // 1. Try Gemini if owner optionally saved an API key
  const geminiKey = getGeminiApiKey();
  if (geminiKey) {
    try {
      const gem = await translateBatchViaGemini(nonEmpty, geminiKey);
      const out = { en: {}, ms: {}, engine: 'gemini' };
      for (const k of keys) {
        out.en[k] = nonEmpty[k] ? String(gem.en[k] || '').trim() : '';
        out.ms[k] = nonEmpty[k] ? String(gem.ms[k] || '').trim() : '';
      }
      return out;
    } catch (err) {
      console.warn('Gemini translation fallback to free neural engine:', err);
    }
  }

  // 2. Free zero-config parallel translation for all non-empty fields
  const out = { en: {}, ms: {}, engine: 'neural' };
  await Promise.all(
    keys.map(async (k) => {
      if (!nonEmpty[k]) {
        out.en[k] = '';
        out.ms[k] = '';
        return;
      }
      const [enText, msText] = await Promise.all([
        translateSingleText(nonEmpty[k], 'en'),
        translateSingleText(nonEmpty[k], 'ms')
      ]);
      out.en[k] = enText;
      out.ms[k] = msText;
    })
  );
  return out;
}
