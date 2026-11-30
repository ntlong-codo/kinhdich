// Kho dữ liệu: nạp JSON tĩnh, có thể đồng bộ đè từ Apps Script (Sheet 2027).

const store = {
  list: [],
  byId: {},
  byBinary: {},
  lthg: [],
  linhso: [],
  texts: null,
  topics: [],
  source: 'chưa nạp',
  version: '',
  api: null,
};

async function getJSON(path) {
  const res = await fetch(new URL(path, document.baseURI), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Không tải được ${path} (${res.status})`);
  return res.json();
}

const API_TIMEOUT_MS = 4000;

// Sheet chậm hoặc lỗi mạng thì quay về JSON đóng gói, không chặn giao diện.
function apiSignal() {
  return typeof AbortSignal !== 'undefined' && AbortSignal.timeout
    ? AbortSignal.timeout(API_TIMEOUT_MS)
    : undefined;
}

function normalizeHexagrams(raw) {
  const list = Array.isArray(raw) ? raw : raw.list;
  if (!Array.isArray(list) || list.length !== 64) throw new Error('Dữ liệu quẻ không đủ 64');
  const byId = {}, byBinary = {};
  for (const h of list) {
    byId[h.id] = h;
    byBinary[h.binary] = h;
  }
  return { list, byId, byBinary };
}

export function initStore({ hexagrams, texts, topics, lthg, linhso, source, version }) {
  if (hexagrams) {
    const n = normalizeHexagrams(hexagrams);
    store.list = n.list;
    store.byId = n.byId;
    store.byBinary = n.byBinary;
    store.version = (hexagrams && hexagrams.version) || version || '';
  }
  if (texts) store.texts = texts;
  if (topics) store.topics = normalizeTopics(topics);
  if (lthg) store.lthg = Array.isArray(lthg) ? lthg : lthg.list || [];
  if (linhso) store.linhso = Array.isArray(linhso) ? linhso : linhso.list || [];
  if (source) store.source = source;
}

function normalizeTopics(raw) {
  const arr = Array.isArray(raw) ? raw : Object.values(raw);
  return arr
    .filter((t) => t && t.key && t.texts)
    .sort((a, b) => (a.col || 0) - (b.col || 0));
}

export async function loadCore() {
  if (store.list.length) return store;
  const cfg = (typeof window !== 'undefined' && window.KD_CONFIG) || {};
  if (cfg.API_URL) {
    try {
      const url = `${cfg.API_URL}${cfg.API_URL.includes('?') ? '&' : '?'}action=all${cfg.API_TOKEN ? `&token=${encodeURIComponent(cfg.API_TOKEN)}` : ''}`;
      const res = await fetch(url, { cache: 'no-cache', signal: apiSignal() });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (!data.ok || !data.hexagrams) throw new Error(data.error || 'API trả dữ liệu rỗng');
      initStore({
        hexagrams: data.hexagrams,
        texts: data.texts || null,
        topics: data.topics || null,
        lthg: data.lthg || null,
        linhso: data.linhso || null,
        source: 'Sheet 2027 (API)',
        version: data.version,
      });
      store.api = { ok: true, at: new Date(), version: data.version };
      return store;
    } catch (err) {
      store.api = { ok: false, error: String(err.message || err) };
    }
  }
  const hexagrams = await getJSON('data/hexagrams.json');
  initStore({ hexagrams, source: 'JSON tĩnh (repo)' });
  return store;
}

export async function loadTexts() {
  if (store.texts) return store.texts;
  store.texts = await getJSON('data/texts.json');
  return store.texts;
}

export async function loadTopics() {
  if (store.topics.length) return store.topics;
  store.topics = normalizeTopics(await getJSON('data/topics.json'));
  return store.topics;
}

export async function loadLinhso() {
  if (store.linhso.length) return store.linhso;
  store.linhso = await getJSON('data/linhso.json');
  return store.linhso;
}

export async function loadLthg() {
  if (store.lthg.length) return store.lthg;
  store.lthg = await getJSON('data/lthg.json');
  return store.lthg;
}

const lineCache = new Map();

function apiUrl(action, params = '') {
  const cfg = (typeof window !== 'undefined' && window.KD_CONFIG) || {};
  if (!cfg.API_URL) return '';
  const sep = cfg.API_URL.includes('?') ? '&' : '?';
  const token = cfg.API_TOKEN ? `&token=${encodeURIComponent(cfg.API_TOKEN)}` : '';
  return `${cfg.API_URL}${sep}action=${action}${params}${token}`;
}

export async function loadLines(hexId) {
  if (lineCache.has(hexId)) return lineCache.get(hexId);
  const url = apiUrl('lines', `&hex=${hexId}`);
  if (url) {
    try {
      const res = await fetch(url, { cache: 'no-cache', signal: apiSignal() });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (data.ok && data.lines) {
        lineCache.set(hexId, data.lines);
        return data.lines;
      }
      throw new Error(data.error || 'API không có hào');
    } catch {
      // rơi về JSON tĩnh bên dưới
    }
  }
  const data = await getJSON(`data/lines/${hexId}.json`);
  lineCache.set(hexId, data);
  return data;
}

export function getStore() { return store; }
export function allHex() { return store.list; }
export function hexById(id) { return store.byId[id] || null; }
export function hexByBinary(binary) { return store.byBinary[binary] || null; }
export function hexByBits(bits) {
  return store.byBinary[Array.isArray(bits) ? bits.join('') : String(bits)] || null;
}
export function textOf(id) { return (store.texts && store.texts[String(id)]) || null; }
export function topicList() { return store.topics; }
export function linhsoById(id) { return store.linhso.find((x) => Number(x.id) === Number(id)) || null; }

export function topicText(topic, hexId) {
  if (!topic) return '';
  return (topic.texts && (topic.texts[String(hexId)] || topic.texts[hexId])) || '';
}

export function searchHex(keyword) {
  const q = String(keyword || '').trim().toLowerCase();
  const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  const qq = strip(q);
  return store.list.filter((h) => {
    if (!qq) return true;
    const hay = strip([h.name, h.brief?.short, h.brief?.meaning, h.binary, h.palace?.name, h.palace?.element].join(' '));
    return hay.includes(qq) || String(h.id) === qq;
  });
}