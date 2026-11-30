#!/usr/bin/env node
/**
 * Sinh dữ liệu chuẩn cho web Kinh Dịch 2027 từ workbook 2025/2026.
 * Chỉ đọc các tab kinh dịch được whitelist — KHÔNG đọc Note/Ghi_Chu (chứa dữ liệu cá nhân).
 *
 * Cách dùng:
 *   node tools/build-data.mjs "../2026.xlsx" "../2025.xlsx"   (đường dẫn tới 2 workbook)
 * hoặc node tools/build-data.mjs            (mặc định ../2026.xlsx ../2025.xlsx)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '..', 'data');

/* ---------- ZIP (xlsx) reader, không cần thư viện ngoài ---------- */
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
    }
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
      // bỏ phần ghi chú phiên âm <rPh>
      const clean = m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '');
      shared.push([...clean.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => decode(x[1])).join(''));
    }
  }
  const wb = zip.read('xl/workbook.xml');
  const rels = zip.read('xl/_rels/workbook.xml.rels');
  const relMap = {};
  for (const m of rels.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/>/g)) relMap[m[1]] = m[2];
  const sheets = [...wb.matchAll(/<sheet[^>]*name="([^"]*)"[^>]*r:id="([^"]+)"[^>]*\/>/g)]
    .map(m => ({ name: decode(m[1]), target: relMap[m[2]] }));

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
          if (im) val = [...im[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => decode(x[1])).join('');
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
    out[s.name] = rows.map(r => r || []);
  }
  return out;
}

/* ---------- Hằng số Kinh Dịch ---------- */
const TRIGRAMS = {
  1: { name: 'Càn', symbol: '☰', bits: '111', element: 'Kim', image: 'Thiên', dir: 'Tây Bắc', inner: ['Tý', 'Dần', 'Thìn'], outer: ['Ngọ', 'Thân', 'Tuất'], stemIn: 'Giáp', stemOut: 'Nhâm' },
  2: { name: 'Đoài', symbol: '☱', bits: '110', element: 'Kim', image: 'Trạch', dir: 'Tây', inner: ['Tỵ', 'Mão', 'Sửu'], outer: ['Hợi', 'Dậu', 'Mùi'], stemIn: 'Đinh', stemOut: 'Đinh' },
  3: { name: 'Ly', symbol: '☲', bits: '101', element: 'Hỏa', image: 'Hỏa', dir: 'Nam', inner: ['Mão', 'Sửu', 'Hợi'], outer: ['Dậu', 'Mùi', 'Tỵ'], stemIn: 'Kỷ', stemOut: 'Kỷ' },
  4: { name: 'Chấn', symbol: '☳', bits: '100', element: 'Mộc', image: 'Lôi', dir: 'Đông', inner: ['Tý', 'Dần', 'Thìn'], outer: ['Ngọ', 'Thân', 'Tuất'], stemIn: 'Canh', stemOut: 'Canh' },
  5: { name: 'Tốn', symbol: '☴', bits: '011', element: 'Mộc', image: 'Phong', dir: 'Đông Nam', inner: ['Sửu', 'Hợi', 'Dậu'], outer: ['Mùi', 'Tỵ', 'Mão'], stemIn: 'Tân', stemOut: 'Tân' },
  6: { name: 'Khảm', symbol: '☵', bits: '010', element: 'Thủy', image: 'Thủy', dir: 'Bắc', inner: ['Dần', 'Thìn', 'Ngọ'], outer: ['Thân', 'Tuất', 'Tý'], stemIn: 'Mậu', stemOut: 'Mậu' },
  7: { name: 'Cấn', symbol: '☶', bits: '001', element: 'Thổ', image: 'Sơn', dir: 'Đông Bắc', inner: ['Thìn', 'Ngọ', 'Thân'], outer: ['Tuất', 'Tý', 'Dần'], stemIn: 'Bính', stemOut: 'Bính' },
  8: { name: 'Khôn', symbol: '☷', bits: '000', element: 'Thổ', image: 'Địa', dir: 'Tây Nam', inner: ['Mùi', 'Tỵ', 'Mão'], outer: ['Sửu', 'Hợi', 'Dậu'], stemIn: 'Ất', stemOut: 'Quý' }
};
const bitsForCode = (c) => TRIGRAMS[c].bits;
const codeForBits = Object.fromEntries(Object.entries(TRIGRAMS).map(([c, t]) => [t.bits, +c]));
const flip = (bits, line) => { const a = bits.split(''); a[line - 1] = a[line - 1] === '1' ? '0' : '1'; return a.join(''); };
const notBits = (bits) => bits.split('').map(b => b === '1' ? '0' : '1').join('');
const revBits = (bits) => bits.split('').reverse().join('');
const swapHalves = (bits) => bits.slice(3) + bits.slice(0, 3);
const mirrorHalves = (bits) => revBits(bits.slice(0, 3)) + revBits(bits.slice(3));
const nuclearBits = (bits) => bits.slice(1, 4) + bits.slice(2, 5);

const v = (c) => (c && typeof c === 'object' ? c.v : c);
const s = (c) => { const x = v(c); return x == null ? '' : String(x).replace(/\r/g, '').trim(); };
const n = (c) => { const x = v(c); if (x == null || x === '') return null; const k = Number(x); return Number.isFinite(k) ? k : null; };

/* ---------- Đọc workbook ---------- */
const arg2026 = process.argv[2] || path.resolve(here, '..', '2026.xlsx');
const arg2025 = process.argv[3] || path.resolve(here, '..', '2025.xlsx');
console.log('Đọc', arg2026);
const w26 = parseXlsx(arg2026);
console.log('Đọc', arg2025);
const w25 = parseXlsx(arg2025);

/* ---------- YNghia: văn bản 64 quẻ ---------- */
const yn = w26['YNghia'] || [];
const ynHeader = (yn[0] || []).map(s);
const LABELS = {
  poem: 'Thơ & Nghĩa', meaning: 'Ý Nghĩa 10', meaning2: 'Ý Nghĩa 2', picture: 'Ý nghĩa bức tranh',
  image: 'Hình Và Tượng', thoan: 'Thoán Từ', explain: 'Diễn Giải', portrait: 'Ảnh', chiem: 'Chiêm',
  cohoc: 'Giản Cohoc', cohoc7: 'cohoc7', bagua: 'Ảnh Bát Quái', yNghia: 'Ý nghĩa',
  giaiDoan: 'Giải đoán', advice: 'Lời khuyên', note: 'Phụ chú', ungHop: 'Ứng hợp',
  short: 'Tên Ngắn', yNghia2: 'Ý Nghĩa', doan: 'Đoán'
};
const idx = (label, start = 0) => { for (let i = start; i < ynHeader.length; i++) if (ynHeader[i] === label) return i; return -1; };
const MAIN_COLS = {
  poem: idx('Thơ & Nghĩa  9') >= 0 ? idx('Thơ & Nghĩa  9') : idx('Thơ & Nghĩa'),
  meaning: 3, meaning2: 4, picture: 5, image: 6, thoan: 7, explain: 8, portrait: 9, chiem: 10,
  cohoc: 11, cohoc7: 12, bagua: 13, yNghia: 14, giaiDoan: 15, advice: 16, note: 17, ungHop: 18,
  short: 19, yNghia2: 20, doan: 21,
  yQua: 57, yNghiaFull: 58, nhanDinh: 59, chiemNghiem: 60, hinhAnh: 61, kinhDoanh: 62,
  taiChinh: 63, sucKhoe: 64, tinhCam: 65, sinhDe: 66, duLich: 67, chuY: 68, diemQuanTrong: 69
};

const TOPIC_COLS = [];
for (let i = 22; i <= 56; i++) if (ynHeader[i]) TOPIC_COLS.push({ col: i, label: ynHeader[i].replace(/\s+\d+$/, '') });
for (let i = 70; i <= 77; i++) if (ynHeader[i]) TOPIC_COLS.push({ col: i, label: ynHeader[i] });

/* ---------- DM64 canonical ---------- */
const dm = (w26['DM64'] || []).slice(1).filter(r => n(r[0]) != null);
const raw = dm.map(r => ({
  id: n(r[0]), name: s(r[2]), noi: n(r[6]), ngoai: n(r[7]),
  bianSheet: [9, 10, 11, 12, 13, 14].map(i => n(r[i])),
  transformsSheet: {
    complement: n(r[16]), reverse: n(r[17]), mirror: n(r[18]), opposite: n(r[19]), nuclear: n(r[20]), anti: n(r[21]),
    evolution: n(r[23]), regression: n(r[24]), resonance: n(r[25]), conflict: n(r[26]), balance: n(r[27]), cycleNext: n(r[28])
  },
  bSheet: n(r[1]), dSheet: s(r[3]), AF: n(r[31])
}));
const byBinary = {};
const hexes = raw.map(r => {
  const noiBits = bitsForCode(r.noi), ngoaiBits = bitsForCode(r.ngoai);
  const binary = noiBits + ngoaiBits;
  if (byBinary[binary]) console.log(`⚠ Trùng nhị phân ${binary}: quẻ ${byBinary[binary].id} và ${r.id}`);
  const h = { id: r.id, name: r.name, binary, noi: r.noi, ngoai: r.ngoai };
  byBinary[binary] = h;
  return h;
});
const binOfId = {};
hexes.forEach(h => binOfId[h.id] = h.binary);
const idOfBinary = (b) => (byBinary[b] || {}).id;

/* Bát cung (Kinh Phòng) */
const palaceOf = {};
for (const pureCode of [1, 8, 4, 5, 6, 3, 7, 2]) {
  const pureBits = bitsForCode(pureCode) + bitsForCode(pureCode);
  let cur = pureBits;
  const seq = [[pureBits, 6]];
  for (let line = 1; line <= 5; line++) { cur = flip(cur, line); seq.push([cur, line]); }
  const du = flip(seq[5][0], 4); seq.push([du, 4]);
  const quy = bitsForCode(pureCode) + seq[6][0].slice(3); seq.push([quy, 3]);
  for (const [bits, shi] of seq) palaceOf[bits] = { palaceCode: pureCode, shi, ying: ((shi + 2) % 6) + 1 };
}
const palaceType = { 6: 'Thuần', 1: 'Nhất thế', 2: 'Nhị thế', 3: 'Tam thế', 4: 'Tứ thế', 5: 'Ngũ thế' };
const typeOf = (shi, palaceBits, bits) => {
  if (bits === palaceBits) return 'Thuần';
  return palaceType[shi] || 'Du hồn';
};

/* ---------- Ghép dữ liệu ---------- */
const problems = [];
const list = hexes.map(h => {
  const row = raw.find(r => r.id === h.id);
  const py = palaceOf[h.binary];
  if (!py) problems.push(`Quẻ ${h.id} không thuộc bát cung`);
  const pureBits = bitsForCode(py.palaceCode) + bitsForCode(py.palaceCode);
  const seqShi = py.shi;
  const isDu = seqShi === 4 && h.binary !== pureBits && (() => {
    // phân biệt Tứ thế (4) và Du hồn (4) bằng vị trí trong chuỗi sinh
    return true;
  })();
  // Xác định lại loại bằng thứ tự sinh
  const order = [];
  { let cur = pureBits; order.push([cur, 6]);
    for (let l = 1; l <= 5; l++) { cur = flip(cur, l); order.push([cur, l]); }
    const du = flip(cur, 4); order.push([du, 4]);
    const quy = bitsForCode(py.palaceCode) + du.slice(3); order.push([quy, 3]);
  }
  const pos = order.findIndex(o => o[0] === h.binary);
  const TYPE = ['Thuần', 'Nhất thế', 'Nhị thế', 'Tam thế', 'Tứ thế', 'Ngũ thế', 'Du hồn', 'Quy hồn'][pos];

  const ynRow = yn.slice(1).find(r => n(r[0]) === h.id) || [];
  const texts = {};
  for (const [k, ci] of Object.entries(MAIN_COLS)) {
    const val = s(ynRow[ci]);
    if (val) texts[k] = val;
  }
  if (!texts.short) texts.short = h.name.replace(/^\d+\.\s*Quẻ\s*/, '');
  const elMatch = (texts.ungHop || '').match(/Hành:\s*([^\n\r.]+)/i);
  const element = elMatch ? elMatch[1].trim() : TRIGRAMS[py.palaceCode].element;

  const cycle = (offset) => ((h.id - 1 + offset) % 64) + 1;
  const transforms = {
    complement: idOfBinary(notBits(h.binary)),
    reverse: idOfBinary(revBits(h.binary)),
    mirror: idOfBinary(mirrorHalves(h.binary)),
    opposite: idOfBinary(swapHalves(h.binary)),
    nuclear: idOfBinary(nuclearBits(h.binary)),
    anti: idOfBinary(notBits(revBits(h.binary))),
    evolution: cycle(32),
    regression: cycle(16),
    resonance: cycle(8),
    conflict: cycle(4),
    balance: cycle(2),
    cycleNext: cycle(1)
  };
  const diff = Object.entries(transforms).filter(([k, val]) => row.transformsSheet[k] != null && row.transformsSheet[k] !== val);
  if (diff.length) problems.push(`Quẻ ${h.id} lệch transform: ${diff.map(([k, val]) => `${k} sheet=${row.transformsSheet[k]} tính=${val}`).join('; ')}`);

  const bian = [];
  for (let l = 1; l <= 6; l++) bian.push(idOfBinary(flip(h.binary, l)));
  const bianDiff = bian.filter((x, i) => row.bianSheet[i] != null && row.bianSheet[i] !== x);
  if (bianDiff.length) problems.push(`Quẻ ${h.id} lệch biến: sheet=${row.bianSheet.join(',')} tính=${bian.join(',')}`);

  if (row.dSheet && row.dSheet !== h.binary) problems.push(`Quẻ ${h.id} cột D sheet=${row.dSheet} đúng=${h.binary}`);
  if (row.bSheet != null && row.bSheet !== parseInt(h.binary, 2)) problems.push(`Quẻ ${h.id} cột B sheet=${row.bSheet} đúng=${parseInt(h.binary, 2)}`);

  return {
    id: h.id, name: h.name, binary: h.binary,
    bits: h.binary.split('').map(Number),
    noi: h.noi, ngoai: h.ngoai,
    element,
    palace: { code: py.palaceCode, name: TRIGRAMS[py.palaceCode].name, element: TRIGRAMS[py.palaceCode].element, type: TYPE, shi: py.shi, ying: py.ying },
    bian, transforms,
    texts,
    brief: {
      short: texts.short,
      poem: texts.poem || '',
      meaning: texts.meaning || '',
      image: texts.image || '',
      thoan: texts.thoan || '',
      chiem: texts.chiem || '',
      advice: texts.advice || '',
      ungHop: texts.ungHop || '',
      portrait: texts.portrait || ''
    }
  };
}).sort((a, b) => a.id - b.id);

/* ---------- Topics ---------- */
const topics = TOPIC_COLS.map(({ col, label }) => {
  const texts = {};
  for (const row of yn.slice(1)) {
    const id = n(row[0]); if (!id) continue;
    const t = s(row[col]);
    if (t) texts[id] = t;
  }
  const key = slug(label);
  return { key, label, col: col + 1, texts };
});

function slug(str) {
  const map = {
    'Ước muốn': 'uoc-muon', 'Hôn nhân': 'hon-nhan', 'Tình yêu': 'tinh-yeu', 'Gia đạo': 'gia-dao',
    'Con cái': 'con-cai', 'Thai Nghén': 'thai-nghen', 'Vay vốn': 'vay-von', 'Kinh doanh': 'kinh-doanh',
    'chứng khoán': 'chung-khoan', 'Tuổi thọ': 'tuoi-tho', 'Bệnh tật': 'benh-tat', 'Chờ người': 'cho-nguoi',
    'Tìm người': 'tim-nguoi', 'Vật bị mất': 'vat-bi-mat', 'Du lịch': 'du-lich', 'Kiện tụng và tranh chấp': 'kien-tung',
    'Việc làm': 'viec-lam', 'Thi cử': 'thi-cu', 'Thời tiết': 'thoi-tiet', 'Thê Vận': 'the-van',
    'Hy Vọng': 'hy-vong', 'Tài Lộc': 'tai-loc', 'Pháp lý': 'phap-ly', 'Xem sự việc': 'xem-su-viec',
    'Bệnh Tật': 'benh-tat-2', 'Mất Của': 'mat-cua', 'Người ra đi': 'nguoi-ra-di'
  };
  for (const [k, val] of Object.entries(map)) if (str.startsWith(k)) return val;
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

/* ---------- 384 hào ---------- */
const d384 = (w26['DM384'] || []).slice(1).filter(r => n(r[0]) != null);
const kmSheet = (w25['KMQUE'] || []).slice(1).filter(r => n(r[0]) != null);
const kmByKey = {};
for (const r of kmSheet) {
  const key = `${n(r[11])}-${n(r[12])}`;
  if (n(r[11]) && n(r[12])) kmByKey[key] = r;
}
const lines = {};
const linesByHex = {};
for (const r of d384) {
  const hid = n(r[1]), line = n(r[2]);
  if (!hid || !line) continue;
  const key = `${hid}-${line}`;
  const km = kmByKey[key] || [];
  const item = {
    hex: hid, line,
    vision: s(r[4]),
    brief: s(r[5]),
    full: s(r[6]),
    forecast: s(r[7]),
    source: s(r[8]),
    advice: s(r[9]),
    grade: s(r[11]),
    intro: s(r[12]),
    original: s(r[13]),
    meaning: s(r[14]),
    comment: s(r[15]),
    matrix: s(r[16]),
    km: s(r[17]),
    other: s(r[18]),
    poem: s(r[19]),
    synthesis: s(r[20]),
    kmSentiment: s(km[14]),
    cdSentiment: s(km[15]),
    conclusion: s(km[16])
  };
  for (const k of Object.keys(item)) if (item[k] === '') delete item[k];
  lines[key] = item;
  (linesByHex[hid] = linesByHex[hid] || {})[line] = item;
}

/* ---------- 81 linh số ---------- */
const linhso = (w26['DM81'] || []).slice(1).filter(r => n(r[0]) != null).map(r => ({
  id: n(r[0]), grade: s(r[1]), name: s(r[2]), poem: s(r[3]), meaning: s(r[4])
}));

/* ---------- 60 Lục Thập Hoa Giáp ---------- */
const lthg = (w25['60-LTHG'] || []).slice(3, 63).filter(r => n(r[0]) != null && s(r[1])).map(r => ({
  id: n(r[0]), canChi: s(r[1]), napAm: s(r[2]), xungKhac: s(r[3]),
  can: s(r[4]), chi: s(r[5]), element: s(r[6])
}));

/* ---------- Kiểm tra ---------- */
const uniq = new Set(list.map(h => h.binary));
if (list.length !== 64) problems.push(`Số quẻ = ${list.length}, phải 64`);
if (uniq.size !== 64) problems.push(`Nhị phân duy nhất = ${uniq.size}, phải 64`);
if (Object.keys(lines).length !== 384) problems.push(`Số hào = ${Object.keys(lines).length}, phải 384`);
if (linhso.length !== 81) problems.push(`Linh số = ${linhso.length}, phải 81`);
if (lthg.length !== 60) problems.push(`LTHG = ${lthg.length}, phải 60`);

/* ---------- Ghi ---------- */
fs.mkdirSync(outDir, { recursive: true });
const write = (name, data) => {
  const file = path.join(outDir, name);
  fs.writeFileSync(file, JSON.stringify(data));
  console.log(`  → data/${name}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
};
const textsAll = {};
for (const h of list) if (h.texts && Object.keys(h.texts).length) textsAll[h.id] = h.texts;
const core = { version: '2027.1', source: ['2026.xlsx', '2025.xlsx'], list: list.map(({ texts, ...rest }) => rest) };
write('hexagrams.json', core);
write('texts.json', textsAll);
write('topics.json', topics);
write('linhso.json', linhso);
write('lthg.json', lthg);

fs.mkdirSync(path.join(outDir, 'lines'), { recursive: true });
for (let hid = 1; hid <= 64; hid++) {
  fs.writeFileSync(path.join(outDir, 'lines', `${hid}.json`), JSON.stringify(linesByHex[hid] || {}));
}

if (problems.length) {
  console.log('\n⚠ Cảnh báo dữ liệu:');
  problems.forEach(p => console.log(' - ' + p));
  fs.writeFileSync(path.join(outDir, 'BUILD_WARNINGS.txt'), problems.join('\n'));
  process.exitCode = 0;
} else {
  console.log('\n✔ Dữ liệu hợp lệ: 64 quẻ, 384 hào, 81 linh số, 60 LTHG.');
}