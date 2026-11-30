#!/usr/bin/env node
/**
 * Sinh data/relation.json cho tab Quan hệ từ workbook 2025.
 * Chỉ đọc 2 tab được whitelist: "60-LTHG" và "Cao-Ly" — KHÔNG đọc tab Ghi Chú/Note.
 *
 * Cách dùng: node tools/build-relation.mjs "../2025.xlsx"
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.resolve(here, '..', 'data', 'relation.json');
const src = process.argv[2] || path.resolve(here, '..', '2025.xlsx');

const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const ELEMENT_KEY = { Kim: 'Kim', Moc: 'Mộc', Thuy: 'Thủy', Hoa: 'Hỏa', Tho: 'Thổ' };
const MONTH_NAMES = ['Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười một', 'Chạp'];

/* ---------- ZIP (xlsx) reader ---------- */
function readZip(file) {
  const buf = fs.readFileSync(file);
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error('Không phải file zip/xlsx: ' + file);
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = {};
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const off = buf.readUInt32LE(p + 42);
    const nlen = buf.readUInt16LE(p + 28);
    const elen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    entries[name] = { method, csize, off };
    p += 46 + nlen + elen + clen;
  }
  return {
    read(name) {
      const e = entries[name];
      if (!e) return null;
      const lh = e.off;
      const nlen = buf.readUInt16LE(lh + 26);
      const elen = buf.readUInt16LE(lh + 28);
      const start = lh + 30 + nlen + elen;
      const data = buf.subarray(start, start + e.csize);
      return (e.method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
    },
  };
}

const decode = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&amp;/g, '&');

function parseXlsx(file) {
  const zip = readZip(file);
  const shared = [];
  const ss = zip.read('xl/sharedStrings.xml');
  if (ss) {
    for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
      const clean = m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '');
      shared.push([...clean.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => decode(x[1])).join(''));
    }
  }
  const wb = zip.read('xl/workbook.xml');
  const rels = zip.read('xl/_rels/workbook.xml.rels');
  const relMap = {};
  for (const m of rels.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/>/g)) relMap[m[1]] = m[2];
  const sheets = [...wb.matchAll(/<sheet[^>]*name="([^"]*)"[^>]*r:id="([^"]+)"[^>]*\/>/g)]
    .map((m) => ({ name: decode(m[1]), target: relMap[m[2]] }));

  const out = {};
  for (const s of sheets) {
    const target = s.target.replace(/^\//, '').replace(/^xl\//, '');
    const xml = zip.read('xl/' + target);
    if (!xml) continue;
    const rows = [];
    for (const rm of xml.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const cm of rm[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cm[2];
        const inner = cm[3] || '';
        const t = (attrs.match(/t="([^"]+)"/) || [])[1];
        const vm = inner.match(/<v>([\s\S]*?)<\/v>/);
        let val = null;
        if (t === 's' && vm) val = shared[+vm[1]] ?? null;
        else if (t === 'inlineStr') {
          const im = inner.match(/<is>([\s\S]*?)<\/is>/);
          if (im) val = [...im[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => decode(x[1])).join('');
        } else if (vm) {
          const raw = decode(vm[1]);
          if (raw !== '') val = isNaN(+raw) ? raw : +raw;
        }
        let col = 0;
        for (const ch of cm[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
        row[col - 1] = val;
      }
      rows[+rm[1] - 1] = row;
    }
    out[s.name] = rows.map((r) => r || []);
  }
  return out;
}

const txt = (v) => (v == null ? '' : String(v)).replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim();
const cell = (rows, rowNo, colIdx) => txt((rows[rowNo - 1] || [])[colIdx]);

/* ---------- Đọc 2 tab ---------- */
console.log('Đọc', src);
const wb = parseXlsx(src);
const lthg = wb['60-LTHG'];
const cao = wb['Cao-Ly'];
if (!lthg || !cao) throw new Error('Thiếu tab 60-LTHG hoặc Cao-Ly trong workbook');

/* 3 đời vợ/chồng: mỗi nhóm 3 dòng (nhãn hào, Trai, Gai), cột E..P = tháng 1..12 */
const marriages = {};
for (const [rowStart, key] of [[277, 'Kim'], [280, 'Mộc'], [283, 'Thủy'], [286, 'Hỏa'], [289, 'Thổ']]) {
  const male = [], female = [];
  for (let m = 0; m < 12; m++) {
    female.push(cell(lthg, rowStart + 2, 4 + m));
    male.push(cell(lthg, rowStart + 1, 4 + m));
  }
  marriages[key] = { male, female };
}
if (Object.values(marriages).some((g) => g.male.filter(Boolean).length !== 12 || g.female.filter(Boolean).length !== 12)) {
  throw new Error('Bảng 3 đời vợ/chồng không đủ 5 nguyên hành × 12 tháng');
}

/* Tháng × chi: Nam F305:Q317, Nữ F319:Q331 (dòng tháng 1..12) */
function phaseTable(headerRow) {
  const out = {};
  BRANCHES.forEach((chi, b) => {
    const months = [];
    for (let m = 0; m < 12; m++) months.push(cell(lthg, headerRow + 1 + m, 5 + b) || null);
    out[chi] = months;
  });
  return out;
}
const phases = { male: phaseTable(305), female: phaseTable(319) };

/* Cao Ly Đầu Hình: 120 dòng A16:E135, thứ tự chi-major (10 can mỗi chi) */
const caoLy = [];
for (let i = 0; i < 120; i++) {
  const r = 16 + i;
  const chiIdx = Math.floor(i / 10);
  const canIdx = i % 10;
  const title = cell(cao, r, 1);
  if (!title) throw new Error(`Cao-Ly thiếu tiêu đề dòng ${r}`);
  caoLy.push({
    can: STEMS[canIdx],
    chi: BRANCHES[chiIdx],
    title,
    verdict: cell(cao, r, 4),
    prose: cell(cao, r, 2),
    poem: cell(cao, r, 3),
  });
}

/* Đại Kỵ Hiệp Hôn: 60 dòng B206:BM265, cột E là lời luận */
const daiKy = {};
for (let i = 0; i < 60; i++) {
  const key = `${STEMS[i % 10]} ${BRANCHES[i % 12]}`;
  const text = cell(lthg, 206 + i, 4);
  if (!text) throw new Error(`Đại Kỵ thiếu nội dung tuổi ${key}`);
  daiKy[key] = text;
}

/* Tam Thế: C269:D273 */
const tamThe = [];
for (let r = 269; r <= 273; r++) {
  const grade = cell(lthg, r, 2);
  const text = cell(lthg, r, 3);
  if (!grade) throw new Error(`Tam Thế thiếu tên hạng ở dòng ${r}`);
  tamThe.push({ grade, text });
}

const pkg = JSON.parse(fs.readFileSync(path.resolve(here, '..', 'package.json'), 'utf8'));
const out = {
  version: pkg.version,
  source: 'Workbook 2025 · tab 60-LTHG & Cao-Ly',
  months: MONTH_NAMES,
  marriages,
  phases,
  caoLy,
  daiKy,
  tamThe,
};
fs.writeFileSync(outFile, JSON.stringify(out));
const kb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`Đã ghi ${path.relative(process.cwd(), outFile)} (${kb} KB)`);
console.log(`· 3 đời: 5 hành × 2 giới × 12 tháng`);
console.log(`· Tháng × chi: Nam/Nữ × 12 chi × 12 tháng`);
console.log(`· Cao Ly: ${caoLy.length} tổ hợp can chồng × chi vợ`);
console.log(`· Đại Kỵ: ${Object.keys(daiKy).length} tuổi`);
console.log(`· Tam Thế: ${tamThe.length} hạng — ${tamThe.map((t) => t.grade).join(', ')}`);
