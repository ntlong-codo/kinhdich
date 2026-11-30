// Phương pháp số học: 2 chuỗi → quẻ, hào động; Mai Hoa, Hà Lạc, Leibniz, linh số.

import { TRIGRAMS, BRANCHES, flipBits } from './core.js';
import { hexByBinary, getStore } from './data.js';

const PYTH = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9, J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9, S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8 };
const STROKES = { A: 3, B: 2, C: 1, D: 2, E: 4, F: 3, G: 2, H: 3, I: 1, J: 2, K: 3, L: 2, M: 4, N: 3, O: 1, P: 2, Q: 2, R: 3, S: 1, T: 2, U: 1, V: 2, W: 4, X: 2, Y: 3, Z: 3 };
const DIACRITIC = /[\u0300-\u036f]/g;

export const METHOD_GROUPS = [
  { id: 'hai-chuoi', label: 'Hai chuỗi → một quẻ' },
  { id: 'rieng', label: 'Mỗi chuỗi một quẻ' },
  { id: 'khac', label: 'Chu kỳ & linh số' },
];

export const METHODS = [
  { key: 'cong-day-8', label: 'Cộng dãy ÷ 8', group: 'hai-chuoi', kind: 'pair',
    note: 'Chuỗi 1 → Ngoại, chuỗi 2 → Nội. Lấy tổng chữ số (hoặc tổng giá trị chữ cái) chia 8; tổng hai chuỗi chia 6 lấy hào động.' },
  { key: 'chia-thang-8', label: 'Chia trực tiếp ÷ 8', group: 'hai-chuoi', kind: 'pair',
    note: 'Lấy nguyên số của từng chuỗi (chuỗi chữ dùng tổng giá trị chữ cái) chia 8 lấy dư; tổng chia 6.' },
  { key: 'pythagore', label: 'Pythagore chữ cái', group: 'hai-chuoi', kind: 'pair',
    note: 'Mỗi chữ cái quy về 1–9 theo bảng Pythagore, cộng dồn rồi chia 8 / 6.' },
  { key: 'do-dai', label: 'Độ dài chuỗi', group: 'hai-chuoi', kind: 'pair',
    note: 'Độ dài (không tính khoảng trắng) của chuỗi 1 và 2 chia 8; tổng độ dài chia 6.' },
  { key: 'net-latin', label: 'Nét chữ Latin', group: 'hai-chuoi', kind: 'pair',
    note: 'Số nét chữ cái Latin (bỏ dấu) của mỗi chuỗi chia 8; tổng nét chia 6.' },
  { key: 'net-dau', label: 'Nét + dấu', group: 'hai-chuoi', kind: 'pair',
    note: 'Số nét chữ cái cộng thêm 1 cho mỗi dấu thanh chia 8; tổng chia 6.' },
  { key: 'mai-hoa', label: 'Mai Hoa (số + giờ)', group: 'hai-chuoi', kind: 'pair',
    note: 'Ngoại = (số 1 + giờ chi) ÷ 8; Nội = (số 1 + số 2 + giờ chi) ÷ 8; động = tổng ÷ 6.' },
  { key: 'tach-doi', label: 'Tách đôi dãy ÷ 8', group: 'rieng', kind: 'single',
    note: 'Chia dãy làm đôi: nửa đầu → Ngoại, nửa sau → Nội (cộng chữ số từng nửa ÷ 8); hào động = tổng cả dãy ÷ 6. Cách luận sim phổ biến.' },
  { key: 'so-rieng', label: 'Số riêng ÷ 64', group: 'rieng', kind: 'single',
    note: 'Mỗi chuỗi lấy giá trị chia 64 (0 → 64) thành một quẻ; chia 6 lấy hào động.' },
  { key: 'don-64', label: 'Cộng dồn ÷ 64', group: 'rieng', kind: 'single',
    note: 'Tổng giá trị chuỗi chia 64 (0 → 64) thành quẻ; chia 6 lấy hào động.' },
  { key: 'don-128', label: 'Cộng dồn ÷ 128', group: 'rieng', kind: 'single',
    note: 'Tổng chia 128: phần dư ÷ 64 cho quẻ, tầng 1/2 cho chu kỳ âm–dương.' },
  { key: 'don-384', label: 'Cộng dồn ÷ 384', group: 'rieng', kind: 'single',
    note: 'Tổng chia 384: mỗi quẻ 6 hào, suy ra cả quẻ và hào động.' },
  { key: 'leibniz', label: 'Leibniz 6 bit', group: 'khac', kind: 'single',
    note: 'Giá trị đổi sang nhị phân, lấy 6 bit thấp: 1 = hào dương, 0 = hào âm (hào 1 = bit thấp nhất).' },
  { key: 'ha-lac', label: 'Hà Lạc ÷ 64', group: 'khac', kind: 'single',
    note: 'Tổng giá trị chia 64 (0 → 64) theo Hà Đồ – Lạc Thư.' },
  { key: 'linh-so-80', label: 'Linh số (vòng 80)', group: 'khac', kind: 'single',
    note: 'Lấy 4 số cuối của chuỗi, chia vòng 80 (dư 0 → 80). Số từ 81 trở lên mà rơi vào 1 thì dùng lời linh số 81; linh số 1 chỉ dành cho số 1.' },
];

export function methodByKey(key) { return METHODS.find((m) => m.key === key) || METHODS[0]; }
export function groups() { return METHOD_GROUPS; }

export function foldVietnamese(s) {
  return String(s).replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(DIACRITIC, '');
}

export function letterValues(s) {
  const out = [];
  for (const ch of String(s)) {
    const up = foldVietnamese(ch).toUpperCase();
    if (/[A-Z]/.test(up)) out.push({ ch, value: PYTH[up] || 0 });
    else if (/\d/.test(ch)) out.push({ ch, value: Number(ch) });
  }
  return out;
}

export function letterSum(s) {
  return letterValues(s).reduce((a, x) => a + BigInt(x.value), 0n);
}

export function digitSum(s) {
  const digits = String(s).replace(/\D/g, '');
  if (!digits) return 0n;
  return digits.split('').reduce((a, d) => a + BigInt(d), 0n);
}

// Số nguyên của chuỗi thuần số (cho phép khoảng trắng, dấu chấm, gạch nối)
export function numericValue(s) {
  const compact = String(s).replace(/[\s.,+_-]/g, '').replace(/^0+/, '');
  if (!compact || !/^\d+$/.test(compact)) return 0n;
  return BigInt(compact);
}

// Số dùng cho phương pháp "chia trực tiếp": chuỗi thuần số lấy nguyên số, còn lại lấy tổng chữ
export function valueOf(s) {
  const n = numericValue(s);
  return n > 0n ? n : letterSum(s);
}

// Tổng dùng cho phương pháp "cộng dãy"
export function sumOf(s) {
  const digits = String(s).replace(/\D/g, '');
  return digits.length ? digitSum(s) : letterSum(s);
}

export function strokes(s, withTone) {
  let total = 0;
  for (const ch of String(s)) {
    if (/\s/.test(ch)) continue;
    const folded = foldVietnamese(ch).toUpperCase();
    if (/[A-Z]/.test(folded)) total += STROKES[folded] || 0;
    else if (/\d/.test(folded)) total += Number(folded);
    if (withTone) {
      const marks = ch.normalize('NFD').match(DIACRITIC);
      if (marks) total += marks.length;
    }
  }
  return total;
}

const mod8 = (n) => { const r = Number(n % 8n); return r === 0 ? 8 : r; };
const mod6 = (n) => { const r = Number(n % 6n); return r === 0 ? 6 : r; };
const mod64 = (n) => { const r = Number(n % 64n); return r === 0 ? 64 : r; };

export function hexFromTrigrams(noi, ngoai) {
  return hexByBinary(TRIGRAMS[noi].bits + TRIGRAMS[ngoai].bits);
}

function movingOf(hex, line) {
  if (!hex) return null;
  return { line, bian: hexByBinary(flipBits(hex.bits, [line]).join('')) };
}

function makeMain(upper, lower, line, total, extra = {}) {
  const hex = hexFromTrigrams(lower, upper);
  return { hex, moving: movingOf(hex, line), formula: { upper, lower, line, total: total.toString(), ...extra } };
}

// Quẻ riêng của một chuỗi: chặt đôi chuỗi (nửa đầu → Ngoại, nửa sau → Nội)
function splitSelf(str) {
  const s = String(str);
  const digits = s.replace(/\D/g, '');
  let a, b;
  if (digits.length >= 2) {
    const half = Math.ceil(digits.length / 2);
    a = digits.slice(0, half);
    b = digits.slice(half);
  } else {
    const words = s.trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      const half = Math.ceil(words.length / 2);
      a = words.slice(0, half).join(' ');
      b = words.slice(half).join(' ');
    } else {
      const chars = [...s.trim()];
      const half = Math.ceil(chars.length / 2);
      a = chars.slice(0, half).join('');
      b = chars.slice(half).join('');
    }
  }
  const nA = sumOf(a || '0');
  const nB = sumOf(b || '0');
  const upper = mod8(nA);
  const lower = mod8(nB);
  const hex = hexFromTrigrams(lower, upper);
  return { hex, moving: movingOf(hex, mod6(nA + nB)), upper, lower, valueA: nA.toString(), valueB: nB.toString(), a, b };
}

// Luận một dãy kiểu sim: tách đôi → Ngoại/Nội, tổng ÷ 6 lấy hào động.
export function sequenceReading(str, cal) {
  const s = String(str || '').trim();
  if (!s) throw new Error('Nhập một dãy số.');
  const sp = splitSelf(s);
  const total = Number(sp.valueA) + Number(sp.valueB);
  return {
    method: methodByKey('tach-doi'),
    input: { a: s, b: '' },
    main: {
      hex: sp.hex,
      moving: sp.moving,
      formula: { upper: sp.upper, lower: sp.lower, line: sp.moving ? sp.moving.line : null, total },
    },
    sides: [{
      label: 'Tách đôi dãy',
      input: s,
      valueLabel: `${sp.a} + ${sp.b} · Ngoại ${sp.upper} · Nội ${sp.lower}`,
      hex: sp.hex,
      moving: sp.moving,
      self: sp,
    }],
    notes: ['Nửa đầu → Ngoại, nửa sau → Nội; hào động lấy tổng cả dãy chia 6.'],
    cal,
  };
}

// Linh số 81: lấy 4 số cuối, vòng lặp 80 (dư 0 → 80). Số từ 81 trở lên mà rơi
// vào 1 thì dùng lời số 81, vì linh số 1 chỉ dành riêng cho số 1.
function linhsoIndex(input) {
  const digits = String(input).replace(/\D/g, '');
  const tail = digits ? digits.slice(-4) : '';
  const n = tail ? BigInt(tail) : letterSum(input);
  const r = Number(((n - 1n) % 80n + 80n) % 80n) + 1;
  return { id: r === 1 && n > 1n ? 81 : r, tail };
}

function linhsoOf(input) {
  const { id, tail } = linhsoIndex(input);
  const list = getStore().linhso;
  const base = { id, tail, name: `Số ${id}`, grade: '', meaning: '', poem: '' };
  if (!list || !list.length) return { ...base, meaning: 'Chưa nạp bảng linh số.' };
  return { ...base, ...(list.find((x) => Number(x.id) === id) || {}) };
}

function sideWithHex(label, input, valueLabel, hex, moving, extra = {}) {
  return { label, input, valueLabel, hex, moving, linhso: null, letters: null, ...extra };
}

export function analyze(methodKey, strA, strB, cal) {
  const method = methodByKey(methodKey);
  const A = String(strA || '').trim();
  const B = String(strB || '').trim();
  if (!A && !B) throw new Error('Nhập ít nhất một chuỗi.');
  if (method.kind === 'pair' && (!A || !B)) throw new Error('Phương pháp này cần đủ hai chuỗi.');

  const sides = [];
  let main = null;
  const notes = [];

  const hourIdx = cal ? BRANCHES.indexOf(cal.hour.branch) + 1 : 1;

  switch (method.key) {
    case 'cong-day-8':
    case 'pythagore':
    case 'chia-thang-8': {
      const useDirect = method.key === 'chia-thang-8';
      const nA = useDirect ? valueOf(A) : sumOf(A);
      const nB = useDirect ? valueOf(B) : sumOf(B);
      main = makeMain(mod8(nA), mod8(nB), mod6(nA + nB), nA + nB);
      sides.push({ label: 'Chuỗi 1 → Ngoại', input: A, valueBig: nA.toString(),
        valueLabel: useDirect ? `số ${nA}` : `Σ = ${nA}`,
        self: A ? splitSelf(A) : null, letters: method.key === 'pythagore' ? letterValues(A) : null });
      sides.push({ label: 'Chuỗi 2 → Nội', input: B, valueBig: nB.toString(),
        valueLabel: useDirect ? `số ${nB}` : `Σ = ${nB}`,
        self: B ? splitSelf(B) : null, letters: method.key === 'pythagore' ? letterValues(B) : null });
      notes.push('Quẻ chung: chuỗi 1 là Ngoại, chuỗi 2 là Nội; hào động lấy từ tổng.');
      break;
    }
    case 'do-dai': {
      const lenA = A.replace(/\s/g, '').length;
      const lenB = B.replace(/\s/g, '').length;
      main = makeMain(lenA % 8 || 8, lenB % 8 || 8, (lenA + lenB) % 6 || 6, lenA + lenB);
      sides.push({ label: 'Chuỗi 1 → Ngoại', input: A, valueLabel: `${lenA} ký tự` });
      sides.push({ label: 'Chuỗi 2 → Nội', input: B, valueLabel: `${lenB} ký tự` });
      break;
    }
    case 'net-latin':
    case 'net-dau': {
      const withTone = method.key === 'net-dau';
      const sA = strokes(A, withTone);
      const sB = strokes(B, withTone);
      main = makeMain(sA % 8 || 8, sB % 8 || 8, (sA + sB) % 6 || 6, sA + sB);
      sides.push({ label: 'Chuỗi 1 → Ngoại', input: A, valueLabel: `${sA} nét` });
      sides.push({ label: 'Chuỗi 2 → Nội', input: B, valueLabel: `${sB} nét` });
      break;
    }
    case 'mai-hoa': {
      const nA = sumOf(A);
      const nB = sumOf(B);
      const h = BigInt(hourIdx);
      main = makeMain(mod8(nA + h), mod8(nA + nB + h), mod6(nA + nB + h), nA + nB + h, { hour: hourIdx });
      sides.push({ label: 'Chuỗi 1', input: A, valueLabel: `Σ = ${nA}` });
      sides.push({ label: 'Chuỗi 2', input: B, valueLabel: `Σ = ${nB}` });
      notes.push(`Giờ ${cal ? cal.hour.canChi : ''} tính là ${hourIdx}.`);
      break;
    }
    case 'tach-doi': {
      for (const [i, s] of [A, B].entries()) {
        if (!s) continue;
        const sp = splitSelf(s);
        sides.push({
          label: `Chuỗi ${i + 1} → quẻ riêng`,
          input: s,
          valueLabel: `${sp.a} + ${sp.b} · Ngoại ${sp.upper} · Nội ${sp.lower}`,
          hex: sp.hex,
          moving: sp.moving,
          self: sp,
        });
      }
      notes.push('Mỗi chuỗi tách đôi: nửa đầu → Ngoại, nửa sau → Nội; hào động lấy tổng cả dãy chia 6.');
      break;
    }
    case 'so-rieng':
    case 'don-64':
    case 'ha-lac':
    case 'linh-so-80':
    case 'don-128':
    case 'don-384': {
      for (const [i, s] of [A, B].entries()) {
        if (!s) continue;
        const n = method.key === 'don-64' || method.key === 'ha-lac' ? sumOf(s) : valueOf(s);
        const label = `Chuỗi ${i + 1}`;
        if (method.key === 'don-128') {
          const r = Number(n % 128n) || 128;
          const id = ((r - 1) % 64) + 1;
          const tier = Math.ceil(r / 64);
          const hex = getStore().byId[id];
          sides.push(sideWithHex(label, s, `dư ${r} · tầng ${tier}`, hex, movingOf(hex, mod6(n)),
            { note: `Tầng ${tier} (${tier === 1 ? 'đoạn đầu chu kỳ' : 'đoạn sau chu kỳ'})` }));
        } else if (method.key === 'don-384') {
          const r = Number(n % 384n) || 384;
          const id = Math.floor((r - 1) / 6) + 1;
          const line = ((r - 1) % 6) + 1;
          const hex = getStore().byId[id];
          sides.push(sideWithHex(label, s, `dư ${r} → quẻ ${id}, hào ${line}`, hex, movingOf(hex, line)));
        } else {
          const id = mod64(n);
          const hex = getStore().byId[id];
          const linhso = method.key === 'linh-so-80' ? linhsoOf(s) : null;
          const valueLabel = linhso
            ? `${linhso.tail ? `đuôi ${linhso.tail} · ` : ''}linh số ${linhso.id}`
            : `quẻ ${id}`;
          sides.push(sideWithHex(label, s, valueLabel, hex, movingOf(hex, mod6(n)), { linhso }));
        }
      }
      notes.push('Mỗi chuỗi cho một quẻ riêng; hào động lấy từ chính giá trị chuỗi.');
      break;
    }
    case 'leibniz': {
      for (const [i, s] of [A, B].entries()) {
        if (!s) continue;
        const n = valueOf(s);
        const bits = [];
        for (let k = 0; k < 6; k++) bits.push(Number((n >> BigInt(k)) & 1n));
        sides.push({ label: `Chuỗi ${i + 1}`, input: s, valueLabel: `bit ${bits.slice().reverse().join('')}`,
          hex: hexByBinary(bits.join('')), moving: null, bits: bits.join(''), note: 'Hào 1 = bit thấp nhất' });
      }
      notes.push('6 bit thấp của giá trị tạo thành 6 hào.');
      break;
    }
    default:
      throw new Error('Phương pháp không hỗ trợ.');
  }

  return { method, input: { a: A, b: B }, main, sides, notes, cal };
}