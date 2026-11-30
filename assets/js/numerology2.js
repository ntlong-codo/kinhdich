// Bản chuẩn v2: lập quẻ chỉ từ dãy số, thời điểm tùy chọn. Không gieo quẻ, không ngẫu nhiên.

import { TRIGRAMS, BRANCHES, flipBits } from './core.js';
import { hexByBinary, hexByBits } from './data.js';

export const V2_METHODS = [
  {
    key: 'mai-hoa-hai-so',
    label: 'Mai Hoa · hai nửa',
    needsTime: false,
    note: 'Chặt đôi dãy: nửa đầu → Ngoại, nửa sau → Nội, lấy nguyên số mỗi nửa ÷ 8. Hào động = (hai nửa + giờ chi) ÷ 6 khi bật thời điểm; tắt thì bỏ giờ.',
  },
  {
    key: 'mai-hoa-mot-so',
    label: 'Mai Hoa · một số',
    needsTime: true,
    note: 'Nguyên số cả dãy: Ngoại = N ÷ 8; Nội = (N + giờ chi) ÷ 8; hào động = (N + giờ chi) ÷ 6. Phép này bắt buộc có thời điểm.',
  },
  {
    key: 'phuc-hy-nhi-phan',
    label: 'Nhị phân Phục Hy',
    needsTime: false,
    note: 'N ÷ 64 lấy 0–63, đọc 6 bit theo thứ tự Phục Hy (Khôn 0 … Càn 63), hào 1 là bit thấp; hào động = N ÷ 6.',
  },
];

const mod = (n, m) => { const r = Number(n % BigInt(m)); return r === 0 ? m : r; };

export function digitsOf(seq) { return String(seq || '').replace(/\D/g, ''); }

function hourIndex(cal) { return cal ? BRANCHES.indexOf(cal.hour.branch) + 1 : 0; }

function hexFromTrigrams(noi, ngoai) {
  return hexByBinary(TRIGRAMS[noi].bits + TRIGRAMS[ngoai].bits);
}

function movingOf(hex, line) {
  return { line, bian: hexByBits(flipBits(hex.bits, [line])) };
}

function makeResult(method, seq, hex, line, f, note, cal) {
  const moving = movingOf(hex, line);
  const formula = { upper: f.upper, lower: f.lower, line, total: String(f.total ?? '') };
  if (f.hour) formula.hour = f.hour;
  return {
    method,
    input: { a: seq, b: '' },
    main: { hex, moving, formula },
    sides: [{ label: method.label, input: seq, valueLabel: f.valueLabel, hex, moving, total: String(f.total ?? '') }],
    notes: note ? [note] : [],
    cal: cal || null,
    v2: true,
  };
}

function twoNumber(seq, cal, useTime) {
  const d = digitsOf(seq);
  if (d.length < 2) throw new Error('Cần ít nhất hai chữ số để chia hai nửa.');
  const half = Math.max(1, Math.floor(d.length / 2));
  const a = d.slice(0, half);
  const b = d.slice(half);
  const n1 = BigInt(a);
  const n2 = BigInt(b);
  const upper = mod(n1, 8);
  const lower = mod(n2, 8);
  const h = useTime ? hourIndex(cal) : 0;
  const line = mod(n1 + n2 + BigInt(h), 6);
  const hex = hexFromTrigrams(lower, upper);
  const valueLabel = `${a} ÷ 8 → Ngoại ${upper} · ${b} ÷ 8 → Nội ${lower} · động ${line}${h ? ` (giờ ${h})` : ''}`;
  return makeResult(V2_METHODS[0], seq, hex, line,
    { upper, lower, total: n1 + n2 + BigInt(h), hour: h || undefined, valueLabel },
    useTime ? 'Bật thời điểm: hào động có cộng giờ chi.' : 'Không dùng thời điểm: hào động chỉ lấy hai nửa dãy.', cal);
}

function oneNumber(seq, cal, useTime) {
  if (!useTime || !cal) throw new Error('Phép một số cần bật thời điểm.');
  const n = BigInt(digitsOf(seq));
  const h = BigInt(hourIndex(cal));
  const upper = mod(n, 8);
  const lower = mod(n + h, 8);
  const line = mod(n + h, 6);
  const hex = hexFromTrigrams(lower, upper);
  const valueLabel = `N ÷ 8 → Ngoại ${upper} · (N + ${h}) ÷ 8 → Nội ${lower} · động ${line}`;
  return makeResult(V2_METHODS[1], seq, hex, line,
    { upper, lower, total: n + h, hour: Number(h), valueLabel },
    `Cộng giờ chi ${h} vào Nội và hào động.`, cal);
}

function binaryFuxi(seq, cal) {
  const n = BigInt(digitsOf(seq));
  const v = Number(n % 64n);
  const bits = Array.from({ length: 6 }, (_, i) => String((v >> i) & 1));
  const hex = hexByBinary(bits.join(''));
  const line = mod(n, 6);
  const valueLabel = `N mod 64 = ${v} · bit ${bits.join('')} · động ${line}`;
  return makeResult(V2_METHODS[2], seq, hex, line,
    { upper: hex.ngoai, lower: hex.noi, total: n, valueLabel },
    'Hào 1 là bit thấp; Khôn 000000 = 0, Càn 111111 = 63.', cal);
}

export function v2Availability(key, seq, useTime) {
  const d = digitsOf(seq);
  if (!d) return { ok: false, reason: 'Chưa có dãy số.' };
  if (key === 'mai-hoa-hai-so' && d.length < 2) return { ok: false, reason: 'Cần ít nhất hai chữ số.' };
  if (key === 'mai-hoa-mot-so' && !useTime) return { ok: false, reason: 'Cần bật thời điểm.' };
  return { ok: true, reason: '' };
}

export function analyzeV2(methodKey, seq, opts = {}) {
  const useTime = !!opts.useTime;
  const cal = opts.cal || null;
  if (!digitsOf(seq)) throw new Error('Bản chuẩn v2 chỉ nhận dãy số.');
  switch (methodKey) {
    case 'mai-hoa-hai-so': return twoNumber(seq, cal, useTime);
    case 'mai-hoa-mot-so': return oneNumber(seq, cal, useTime);
    case 'phuc-hy-nhi-phan': return binaryFuxi(seq, cal);
    default: throw new Error('Phép chuẩn không hỗ trợ.');
  }
}
