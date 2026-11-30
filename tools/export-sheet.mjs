#!/usr/bin/env node
/**
 * Đóng gói workbook dữ liệu cho Sheet 2027 (Google Sheets + Apps Script).
 *
 * Nguồn:
 *   - 2026.xlsx: DM64, YNghia, DM384, DM81
 *   - 2025.xlsx: 60-LTHG (60 dòng chuẩn), KMQUE (384 hào)
 * Không xuất Note, Ghi_Chu, Dãy Số (chứa dữ liệu cá nhân) hay ENGINE.
 *
 * Cách dùng: node tools/export-sheet.mjs [2026.xlsx] [2025.xlsx] [out.xlsx]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src2026 = process.argv[2] || path.resolve(here, '..', '..', '2026.xlsx');
const src2025 = process.argv[3] || path.resolve(here, '..', '..', '2025.xlsx');
const outFile = process.argv[4] || path.resolve(here, '..', '..', 'KinhDich-2027-Data.xlsx');

/* ---------- đọc xlsx (không cần thư viện ngoài) ---------- */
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
  return (name) => {
    const e = entries[name];
    if (!e) return null;
    const lh = e.off;
    const nlen = buf.readUInt16LE(lh + 26);
    const elen = buf.readUInt16LE(lh + 28);
    const start = lh + 30 + nlen + elen;
    const data = buf.subarray(start, start + e.csize);
    return (e.method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
  };
}

const decode = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&amp;/g, '&');

function parseXlsx(file) {
  const read = readZip(file);
  const shared = [];
  const ss = read('xl/sharedStrings.xml');
  if (ss) {
    for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
      const clean = m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '');
      shared.push([...clean.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => decode(x[1])).join(''));
    }
  }
  const wb = read('xl/workbook.xml');
  const rels = read('xl/_rels/workbook.xml.rels');
  const relMap = {};
  for (const m of rels.matchAll(/<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"[^>]*\/>/g)) relMap[m[1]] = m[2];
  const sheets = [...wb.matchAll(/<sheet[^>]*name="([^"]*)"[^>]*r:id="([^"]+)"[^>]*\/>/g)]
    .map((m) => ({ name: decode(m[1]), target: relMap[m[2]] }));
  const out = {};
  for (const s of sheets) {
    const xml = read('xl/' + s.target.replace(/^\//, '').replace(/^xl\//, ''));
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
          if (raw !== '') val = /^-?\d+(\.\d+)?$/.test(raw) ? +raw : raw;
        }
        let col = 0;
        for (const ch of cm[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
        row[col - 1] = val; // chỉ lấy giá trị, bỏ công thức
      }
      rows[+rm[1] - 1] = row;
    }
    out[s.name] = rows.map((r) => r || []);
  }
  return out;
}

/* ---------- tiện ích bảng ---------- */
const cellVal = (c) => (c && typeof c === 'object' && 'v' in c ? c.v : c);
const lastNonEmptyRow = (rows) => {
  for (let i = rows.length - 1; i >= 0; i--) {
    if ((rows[i] || []).some((c) => { const x = cellVal(c); return x !== null && x !== undefined && x !== ''; })) return i;
  }
  return -1;
};
const columnName = (n) => {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
};

/** Cắt bảng: bỏ dòng trống cuối, bỏ cột trống cuối; chỉ giữ giá trị (số/chuỗi). */
function pack(rows, { rows: rowLimit, cols: colLimit } = {}) {
  const lastRow = Math.min(rowLimit == null ? rows.length : rowLimit, lastNonEmptyRow(rows) + 1);
  const kept = rows.slice(0, lastRow);
  let maxCol = 0;
  for (const r of kept) for (let j = 0; j < r.length; j++) {
    const x = cellVal(r[j]);
    if (x !== null && x !== undefined && x !== '') maxCol = Math.max(maxCol, j + 1);
  }
  if (colLimit != null) maxCol = Math.min(maxCol, colLimit);
  return kept.map((r) => {
    const out = new Array(maxCol).fill(null);
    for (let j = 0; j < maxCol; j++) {
      const x = cellVal((r || [])[j]);
      if (x === null || x === undefined || x === '') continue;
      out[j] = typeof x === 'number' ? x : String(x);
    }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  });
}

/* ---------- ghi xlsx ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const xmlEscape = (s) => s
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');
const xmlText = (s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function sheetXml(rows, widths) {
  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>');
  lines.push('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">');
  const usedRows = Math.max(1, rows.length);
  const usedCols = Math.max(1, ...rows.map((r) => r.length));
  lines.push(`<dimension ref="A1:${columnName(usedCols)}${usedRows}"/>`);
  lines.push('<sheetViews><sheetView workbookViewId="0"/></sheetViews>');
  if (widths) {
    lines.push('<cols>');
    widths.forEach((w, i) => lines.push(`<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`));
    lines.push('</cols>');
  }
  lines.push('<sheetData>');
  rows.forEach((row, ri) => {
    if (!row.length) return;
    const cells = [];
    row.forEach((val, ci) => {
      if (val === null || val === undefined || val === '') return;
      const ref = `${columnName(ci + 1)}${ri + 1}`;
      if (typeof val === 'number') {
        cells.push(`<c r="${ref}"><v>${val}</v></c>`);
      } else if (typeof val === 'boolean') {
        cells.push(`<c r="${ref}" t="b"><v>${val ? 1 : 0}</v></c>`);
      } else {
        const text = String(val).slice(0, 32767);
        cells.push(`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlText(text)}</t></is></c>`);
      }
    });
    lines.push(`<row r="${ri + 1}">${cells.join('')}</row>`);
  });
  lines.push('</sheetData></worksheet>');
  return lines.join('');
}

function buildXlsx(sheets) {
  const files = [];
  const overrides = [];
  const sheetRels = [];
  sheets.forEach((s, i) => {
    const n = i + 1;
    files.push({ name: `xl/worksheets/sheet${n}.xml`, data: sheetXml(s.rows, s.widths) });
    overrides.push(`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    sheetRels.push(`<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`);
  });
  const sheetTags = sheets.map((s, i) =>
    `<sheet name="${xmlEscape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('');

  files.push({
    name: '[Content_Types].xml',
    data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      overrides.join('') +
      '</Types>'
  });
  files.push({
    name: '_rels/.rels',
    data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>'
  });
  files.push({
    name: 'xl/workbook.xml',
    data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      `<sheets>${sheetTags}</sheets></workbook>`
  });
  files.push({
    name: 'xl/_rels/workbook.xml.rels',
    data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheetRels.join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      '</Relationships>'
  });
  files.push({
    name: 'xl/styles.xml',
    data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="0"/><tableStyles count="0"/>' +
      '</styleSheet>'
  });

  const chunks = [];
  const central = [];
  let offset = 0;
  const DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const f of files) {
    const nameBuf = Buffer.from(f.name, 'utf8');
    const raw = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data, 'utf8');
    const comp = zlib.deflateRawSync(raw);
    const crc = crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, comp);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt16LE(DOS_TIME, 12);
    cen.writeUInt16LE(DOS_DATE, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(raw.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt16LE(0, 30);
    cen.writeUInt16LE(0, 32);
    cen.writeUInt16LE(0, 34);
    cen.writeUInt16LE(0, 36);
    cen.writeUInt32LE(0, 38);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, cd, eocd]);
}

/* ---------- dựng dữ liệu ---------- */
console.log('Đọc', src2026);
const w26 = parseXlsx(src2026);
console.log('Đọc', src2025);
const w25 = parseXlsx(src2025);

const need = (w, name) => {
  if (!w[name]) throw new Error('Thiếu tab “' + name + '” trong workbook nguồn.');
  return w[name];
};

const dm64 = pack(need(w26, 'DM64'), { cols: 32 });
const ynghia = pack(need(w26, 'YNghia'), { cols: 78 });
const dm384 = pack(need(w26, 'DM384'), { cols: 21 });
const dm81 = pack(need(w26, 'DM81'), { cols: 5 });
const lthg = pack(need(w25, '60-LTHG').slice(0, 63), { rows: 63, cols: 7 });
const kmque = pack(need(w25, 'KMQUE').slice(0, 385), { rows: 385, cols: 17 });

const dmRows = dm64.filter((r) => typeof r[0] === 'number').length;
const d384Rows = dm384.filter((r) => typeof r[0] === 'number').length;
const kmRows = kmque.filter((r) => typeof r[11] === 'number' && typeof r[12] === 'number').length;
const lthgRows = lthg.slice(3).filter((r) => typeof r[0] === 'number').length;
if (dmRows !== 64) throw new Error(`DM64 có ${dmRows} quẻ, phải 64`);
if (d384Rows !== 384) throw new Error(`DM384 có ${d384Rows} hào, phải 384`);
if (kmRows < 384) throw new Error(`KMQUE có ${kmRows} hào, phải đủ 384`);
if (lthgRows !== 60) throw new Error(`60-LTHG có ${lthgRows} dòng, phải 60`);

const maTran = [
  ['Ma trận Mermaid', 'STT quẻ (1–64)', '', '', '', '', 'Chạy', 'Trạng thái', 'Mã Mermaid'],
  ['Nhập B1, đặt G1 = TRUE để sinh ma trận.', 1, '', '', '', '', false, '', ''],
];
const huongDan = [
  ['KINH DỊCH 2027 — FILE DỮ LIỆU & CÁCH TẠO APPS SCRIPT'],
  [''],
  ['A. Đưa dữ liệu lên Google Sheets'],
  ['1. Tạo bảng tính mới trên Google Sheets (hoặc dùng Sheet 2027 đã có).'],
  ['2. File → Import → Upload → chọn file KinhDich-2027-Data.xlsx này.'],
  ['   • Bảng tính mới: chọn “Replace spreadsheet”.'],
  ['   • Sheet đã có dữ liệu: chọn “Insert new sheet(s)” rồi xoá tab trùng tên nếu cần.'],
  ['3. Giữ đúng tên tab: DM64, YNghia, DM384, DM81, 60-LTHG, KMQUE, Ma_Tran.'],
  [''],
  ['B. Tạo Apps Script (2 file)'],
  ['1. Mở bảng tính → Extensions (Tiện ích mở rộng) → Apps Script.'],
  ['2. Dán toàn bộ apps-script/Code.gs vào file Code.gs.'],
  ['3. Tạo file mới Mermaid.gs, dán toàn bộ apps-script/Mermaid.gs.'],
  ['4. Lưu, chạy hàm selfTest() để kiểm tra (64 quẻ, 81 linh số, 6 hào quẻ 37).'],
  [''],
  ['C. Xuất bản Web App'],
  ['1. Deploy → New deployment → chọn Web app.'],
  ['2. Execute as: Me. Who has access: Anyone (hoặc Anyone with Google account).'],
  ['3. Copy URL kết thúc bằng /exec, dán vào assets/js/config.js (API_URL).'],
  ['4. Mỗi lần sửa code: Deploy → Manage deployments → Edit → New version.'],
  [''],
  ['D. Tuỳ chọn'],
  ['• Bảo vệ API: Project Settings → Script Properties → thêm API_TOKEN; trang web nhập token tương ứng.'],
  ['• Mermaid: tab Ma_Tran, nhập B1 = STT quẻ, đặt G1 = TRUE. Kết quả ở I1.'],
  [''],
  ['Lưu ý riêng tư: file này chỉ chứa tab Kinh Dịch. Không đưa Note / Ghi_Chu / Dãy Số (dữ liệu khách hàng) lên GitHub hay bản công khai.'],
];

const sheets = [
  { name: 'DM64', rows: dm64 },
  { name: 'YNghia', rows: ynghia },
  { name: 'DM384', rows: dm384 },
  { name: 'DM81', rows: dm81 },
  { name: '60-LTHG', rows: lthg },
  { name: 'KMQUE', rows: kmque },
  { name: 'Ma_Tran', rows: maTran },
  { name: 'HUONG_DAN', rows: huongDan, widths: [130] }
];

fs.writeFileSync(outFile, buildXlsx(sheets));
console.log(`\n✔ Đã tạo ${outFile} (${(fs.statSync(outFile).size / 1024 / 1024).toFixed(2)} MB)`);
console.log(`  DM64 ${dm64.length - 1} quẻ · YNghia ${ynghia.length - 1} dòng · DM384 ${d384Rows} hào`);
console.log(`  DM81 ${dm81.length - 1} linh số · 60-LTHG ${lthgRows} · KMQUE ${kmRows} hào · Ma_Tran + HUONG_DAN`);