// Tìm kiếm toàn văn 64 quẻ, luận theo chủ đề và 384 hào: bỏ dấu tiếng Việt, không phân biệt hoa thường.

export const SEARCH_SCOPES = [
  { key: 'name', label: 'Theo tên', note: 'Lọc nhanh 64 quẻ theo tên, số quẻ, hành, nhị phân.' },
  { key: 'hex', label: 'Quẻ', note: 'Tìm trong văn bản 64 quẻ: thoán từ, hình tượng, chiêm đoán, lời khuyên, các mục luận giải.' },
  { key: 'line', label: 'Hào 384', note: 'Tìm trong 384 hào: đại ý, dự báo, lời khuyên, linh số, tổng luận, thơ…' },
  { key: 'topic', label: 'Chủ đề', note: 'Tìm trong 43 chủ đề luận giải (hôn nhân, tài lộc, sự nghiệp…).' },
];

// Bỏ dấu, đ → d, chữ thường.
export function fold(str) {
  return String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

// Như fold() nhưng kèm bảng ánh xạ ký tự đã bỏ dấu → vị trí trong chuỗi gốc (để cắt và tô sáng).
export function foldWithMap(str) {
  const s = String(str || '');
  let text = '';
  const map = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === 'đ' || ch === 'Đ') { text += 'd'; map.push(i); continue; }
    const nfd = ch.normalize('NFD');
    const base = nfd[0];
    if (/\p{M}/u.test(base)) continue;
    const low = base.toLowerCase();
    for (const c of low) { text += c; map.push(i); }
  }
  return { text, map };
}

export function tokensOf(query) {
  const seen = new Set();
  const out = [];
  for (const t of fold(query).split(/\s+/)) {
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

// Chuẩn bị chỉ mục đã bỏ dấu sẵn để tìm nhiều lần không phải fold lại.
export function prepareSearch({ hexIndex, lineIndex } = {}) {
  const prepared = { hex: [], topics: [], lines: [], hasLines: false };
  if (hexIndex) {
    for (const d of hexIndex.hex || []) {
      prepared.hex.push({
        kind: 'hex', id: d.id, name: d.name || '', full: d.full || '',
        nameFold: fold(`${d.name || ''} ${d.full || ''} ${d.id}`),
        fields: (d.fields || []).map(([label, text]) => ({ label, text, fold: fold(text) })),
      });
    }
    for (const d of hexIndex.topics || []) {
      prepared.topics.push({
        kind: 'topic', id: d.hex, key: d.key, label: d.label, text: d.text,
        labelFold: fold(d.label), fold: fold(d.text),
      });
    }
  }
  if (lineIndex) {
    prepared.hasLines = true;
    for (const d of lineIndex.lines || []) {
      prepared.lines.push({
        kind: 'line', hex: d.hex, line: d.line, grade: d.grade || '',
        fields: (d.fields || []).map(([label, text]) => ({ label, text, fold: fold(text) })),
      });
    }
  }
  return prepared;
}

function hasAll(extra, fields, tokens) {
  for (const t of tokens) {
    if (extra && extra.includes(t)) continue;
    let ok = false;
    for (const f of fields) {
      if ((typeof f === 'string' ? f : f.fold).includes(t)) { ok = true; break; }
    }
    if (!ok) return false;
  }
  return true;
}

export function makeSnippet(text, tokens, radius = 55) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  const { text: folded, map } = foldWithMap(s);
  let pos = -1;
  let hitLen = 0;
  for (const t of tokens) {
    const i = folded.indexOf(t);
    if (i >= 0 && (pos < 0 || i < pos)) { pos = i; hitLen = t.length; }
  }
  if (pos < 0) return s.length > radius * 2 ? `${s.slice(0, radius * 2)}…` : s;
  const origStart = map[pos];
  const origEnd = map[Math.min(pos + hitLen - 1, map.length - 1)] + 1;
  const start = Math.max(0, origStart - radius);
  const end = Math.min(s.length, origEnd + radius);
  return `${start > 0 ? '…' : ''}${s.slice(start, end)}${end < s.length ? '…' : ''}`;
}

// Tô sáng các từ khóa trong đoạn trích (đã bỏ dấu để so, trả về HTML đã escape).
export function highlightHTML(text, tokens, escFn) {
  const esc = escFn || ((v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  const s = String(text || '');
  const { text: folded, map } = foldWithMap(s);
  const ranges = [];
  for (const t of tokens || []) {
    if (!t) continue;
    let from = 0;
    for (;;) {
      const i = folded.indexOf(t, from);
      if (i < 0) break;
      const a = map[i];
      const b = map[Math.min(i + t.length - 1, map.length - 1)] + 1;
      if (b > a) ranges.push([a, b]);
      from = i + t.length;
    }
  }
  if (!ranges.length) return esc(s);
  ranges.sort((x, y) => x[0] - y[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  let html = '';
  let cur = 0;
  for (const [a, b] of merged) {
    if (a > cur) html += esc(s.slice(cur, a));
    html += `<mark>${esc(s.slice(a, b))}</mark>`;
    cur = b;
  }
  if (cur < s.length) html += esc(s.slice(cur));
  return html;
}

function matchFields(fields, tokens, max) {
  const out = [];
  for (const f of fields) {
    if (!tokens.some((t) => f.fold.includes(t))) continue;
    out.push({ label: f.label, snippet: makeSnippet(f.text, tokens) });
    if (out.length >= max) break;
  }
  return out;
}

// Trả về kết quả từng nhóm. scope: 'hex' | 'topic' | 'line'.
export function runSearch(prepared, query, opts = {}) {
  const tokens = tokensOf(query);
  const scope = opts.scope || 'hex';
  const limits = { hex: 20, lines: 30, topics: 20, ...(opts.limit || {}) };
  const empty = { query, tokens, hex: [], lines: [], topics: [], counts: { hex: 0, lines: 0, topics: 0 } };
  if (!tokens.length || !prepared) return empty;

  const result = { ...empty };

  if (scope === 'hex') {
    const hits = [];
    for (const d of prepared.hex) {
      if (!hasAll(d.nameFold, d.fields, tokens)) continue;
      const nameHit = tokens.every((t) => d.nameFold.includes(t)) ? 2 : 0;
      hits.push({ score: nameHit, doc: d });
    }
    hits.sort((a, b) => b.score - a.score || a.doc.id - b.doc.id);
    result.counts.hex = hits.length;
    result.hex = hits.slice(0, limits.hex).map(({ doc: d }) => {
      const matches = [];
      if (tokens.some((t) => d.nameFold.includes(t))) {
        matches.push({ label: 'Tên quẻ', snippet: makeSnippet(`${d.full || d.name}`, tokens), nameOnly: true });
      }
      matches.push(...matchFields(d.fields, tokens, 2));
      return { kind: 'hex', id: d.id, name: d.name, matches: matches.slice(0, 3) };
    });
  }

  if (scope === 'line') {
    const hits = [];
    for (const d of prepared.lines) {
      if (hasAll('', d.fields, tokens)) hits.push(d);
    }
    result.counts.lines = hits.length;
    result.lines = hits.slice(0, limits.lines).map((d) => ({
      kind: 'line', hex: d.hex, line: d.line, grade: d.grade, matches: matchFields(d.fields, tokens, 2),
    }));
  }

  if (scope === 'topic') {
    const hits = [];
    for (const d of prepared.topics) {
      if (!hasAll(d.labelFold, [d.fold], tokens)) continue;
      const inLabel = tokens.some((t) => d.labelFold.includes(t));
      hits.push({ score: inLabel ? 1 : 0, doc: d });
    }
    hits.sort((a, b) => b.score - a.score || a.doc.id - b.doc.id);
    result.counts.topics = hits.length;
    result.topics = hits.slice(0, limits.topics).map(({ doc: d }) => ({
      kind: 'topic', id: d.id, key: d.key, label: d.label,
      matches: [{ label: `Chủ đề ${d.label}`, snippet: makeSnippet(d.text, tokens) }],
    }));
  }

  return result;
}
