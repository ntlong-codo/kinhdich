#!/usr/bin/env node
// Dựng chỉ mục tìm kiếm toàn văn (quẻ, chủ đề, 384 hào) từ JSON đã có trong data/.
// Dùng: node tools/build-search.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'data');
const read = (rel) => JSON.parse(fs.readFileSync(path.join(dataDir, rel), 'utf8'));

const HEX_LABELS = {
  poem: 'Thơ', meaning: 'Nghĩa', meaning2: 'Nghĩa mở rộng', picture: 'Hình ảnh', image: 'Hình tượng',
  thoán: 'Thoán từ', thoan: 'Thoán từ', explain: 'Giảng giải', chiem: 'Chiêm đoán',
  cohoc: 'Cổ học', cohoc7: 'Cổ học', bagua: 'Bát quái', yNghia: 'Ý nghĩa', giaiDoan: 'Giai đoạn',
  advice: 'Lời khuyên', note: 'Ghi chú', ungHop: 'Ứng hợp', doan: 'Đoán', yQua: 'Ý quẻ',
  yNghiaFull: 'Ý nghĩa đầy đủ', nhanDinh: 'Nhận định', chiemNghiem: 'Chiêm nghiệm',
  hinhAnh: 'Hình ảnh', kinhDoanh: 'Kinh doanh', taiChinh: 'Tài chính', sucKhoe: 'Sức khỏe',
  tinhCam: 'Tình cảm', sinhDe: 'Sinh đẻ', duLich: 'Du lịch', chuY: 'Chú ý', diemQuanTrong: 'Điểm quan trọng',
};

const LINE_LABELS = {
  brief: 'Đại ý hào', forecast: 'Dự báo', advice: 'Lời khuyên', source: 'Nguyên văn · Tượng viết',
  full: 'Hán-Việt · Dịch · Giảng', intro: 'Giới thiệu', original: 'Thơ linh số', meaning: 'Nghĩa linh số',
  comment: 'Bàn linh số', synthesis: 'Tổng luận', poem: 'Thơ', matrix: 'Ma trận', km: 'Khổng Minh',
  other: 'Khác', conclusion: 'Kết luận',
};

const clean = (v) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim();

const hexagrams = read('hexagrams.json').list;
const texts = read('texts.json');
const topics = Array.isArray(read('topics.json')) ? read('topics.json') : Object.values(read('topics.json'));

const hex = [];
for (const h of hexagrams) {
  const t = texts[String(h.id)] || {};
  const fields = [];
  const seen = new Set();
  for (const [k, label] of Object.entries(HEX_LABELS)) {
    const v = clean(t[k]);
    if (!v || seen.has(v)) continue;
    seen.add(v);
    fields.push([label, v]);
  }
  const b = h.brief || {};
  for (const [k, label] of [['poem', 'Thơ'], ['meaning', 'Nghĩa'], ['image', 'Hình tượng'], ['thoan', 'Thoán từ'], ['chiem', 'Chiêm đoán'], ['advice', 'Lời khuyên'], ['ungHop', 'Ứng hợp']]) {
    const v = clean(b[k]);
    if (!v || seen.has(v)) continue;
    seen.add(v);
    fields.push([label, v]);
  }
  hex.push({ id: h.id, name: clean(h.brief?.short), full: clean(h.name), fields });
}

const lines = [];
for (const h of hexagrams) {
  const per = read(`lines/${h.id}.json`);
  for (let n = 1; n <= 6; n++) {
    const obj = per[String(n)] || {};
    const fields = [];
    const seen = new Set();
    for (const [k, label] of Object.entries(LINE_LABELS)) {
      const v = clean(obj[k]);
      if (!v || seen.has(v)) continue;
      seen.add(v);
      fields.push([label, v]);
    }
    lines.push({ hex: h.id, line: n, grade: clean(obj.grade), fields });
  }
}

const topicDocs = [];
for (const tp of topics) {
  for (const [hexId, raw] of Object.entries(tp.texts || {})) {
    const id = Number(hexId);
    const text = clean(raw);
    if (!Number.isInteger(id) || id < 1 || id > 64) continue;
    if (!text || /^#(VALUE!|REF!|N\/A)/i.test(text)) continue;
    topicDocs.push({ hex: id, key: tp.key, label: tp.label, text });
  }
}

const writeJSON = (name, obj) => {
  const file = path.join(dataDir, name);
  fs.writeFileSync(file, JSON.stringify(obj));
  const size = fs.statSync(file).size;
  console.log(`Đã ghi data/${name} (${(size / 1024 / 1024).toFixed(2)} MB)`);
};
writeJSON('search.json', { version: 1, hex, topics: topicDocs });
writeJSON('search-lines-1.json', { version: 1, lines: lines.filter((l) => l.hex <= 32) });
writeJSON('search-lines-2.json', { version: 1, lines: lines.filter((l) => l.hex > 32) });
console.log(`Chỉ mục tìm kiếm: ${hex.length} quẻ, ${lines.length} hào, ${topicDocs.length} luận theo chủ đề.`);
