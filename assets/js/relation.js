// Quan hệ hai người: tên → hai quẻ song song, kèm dữ liệu hôn nhân (3 đời, Cao Ly, Đại Kỵ).
// Công thức theo workbook 2025 (tab Tính Quẻ + Mối QH); dữ liệu bảng nằm trong data/relation.json.

export const NAME_MODES = [
  { key: 'khong-dau', label: 'Không Dấu', note: 'Đếm số chữ, bỏ dấu và khoảng trắng — mỗi chữ 1.' },
  { key: 'co-dau', label: 'Có Dấu', note: 'Mỗi chữ 1, cộng thêm 1 cho mỗi dấu thanh (sắc, huyền, hỏi, ngã, nặng).' },
  { key: 'dau-net', label: 'Dấu và Nét', note: 'Mỗi chữ 1, cộng dấu thanh, dấu mũ/trăng/óc và nét của chữ đ.' },
  { key: 'than-so', label: 'Thần Số Ai Cập', note: 'Quy đổi từng chữ cái theo bảng thần số của workbook (bỏ dấu).' },
];

// Bảng thần số theo chữ gốc (workbook: cột "thần số a cập")
const EGYPT = {
  a: 1, b: 2, c: 3, d: 4, đ: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 1,
  k: 2, l: 3, m: 4, n: 5, o: 6, p: 7, q: 8, r: 9, s: 1, t: 2, u: 3,
  v: 4, w: 5, x: 6, y: 7, z: 8,
};

const TONES = new Set(['\u0300', '\u0301', '\u0303', '\u0309', '\u0323']);
const MARKS = new Set(['\u0302', '\u0306', '\u031B']); // mũ, trăng, óc

// Tách tên thành chữ gốc + dấu để đếm theo đúng 4 cách của workbook.
export function nameProfile(name) {
  const s = String(name || '').normalize('NFD').toLowerCase();
  let letters = 0, tones = 0, marks = 0, strokes = 0, egypt = 0;
  for (const ch of s) {
    if (TONES.has(ch)) { tones += 1; continue; }
    if (MARKS.has(ch)) { marks += 1; continue; }
    if (!/\p{L}/u.test(ch)) continue;
    letters += 1;
    if (ch === 'đ') { strokes += 1; egypt += EGYPT.đ; continue; }
    egypt += EGYPT[ch] || 0;
  }
  return { letters, tones, marks, strokes, egypt };
}

export function modeSum(mode, profile) {
  if (!profile) return 0;
  if (mode === 'co-dau') return profile.letters + profile.tones;
  if (mode === 'dau-net') return profile.letters + profile.tones + profile.marks + profile.strokes;
  if (mode === 'than-so') return profile.egypt;
  return profile.letters;
}

// Tổng → mã quái 1..8 (0 thành 8), đúng bảng H21:I29 của workbook.
export function trigramFromSum(sum) {
  const r = ((sum % 8) + 8) % 8;
  return r === 0 ? 8 : r;
}

// Ma trận 8×8 suy từ 64 quẻ: matrix[Nội][Ngoại] → quẻ.
export function hexMatrix(store) {
  const m = {};
  for (const h of store.list) {
    if (!m[h.noi]) m[h.noi] = {};
    m[h.noi][h.ngoai] = h;
  }
  return m;
}

function flip(store, hex, line) {
  if (!hex) return null;
  const bits = hex.bits.slice();
  bits[line - 1] = bits[line - 1] ? 0 : 1;
  return store.byBinary[bits.join('')] || null;
}

export function pairReading(nameA, nameB, mode, store) {
  const profileA = nameProfile(nameA);
  const profileB = nameProfile(nameB);
  const sumA = modeSum(mode, profileA);
  const sumB = modeSum(mode, profileB);
  const triA = trigramFromSum(sumA);
  const triB = trigramFromSum(sumB);
  const matrix = hexMatrix(store);
  const hexA = (matrix[triA] && matrix[triA][triB]) || null;
  const hexB = (matrix[triB] && matrix[triB][triA]) || null;
  const moving = ((sumA + sumB) % 6) || 6;
  return {
    mode, sumA, sumB, triA, triB, hexA, hexB, moving,
    bianA: flip(store, hexA, moving),
    bianB: flip(store, hexB, moving),
    profileA, profileB,
  };
}

/* ---------- Tra bảng hôn nhân ---------- */

// lthg.json lưu ngũ hành không dấu (Tho, Moc…) và 'Ð' kiểu Latinh — chuẩn hoá để hiển thị và tra bảng.
const ELEMENT_FIX = { Kim: 'Kim', Moc: 'Mộc', Thuy: 'Thủy', Hoa: 'Hỏa', Tho: 'Thổ' };

export function napAmOf(store, canChi) {
  const e = (store.lthg || []).find((x) => x.canChi === canChi);
  if (!e) return null;
  return {
    ...e,
    napAm: String(e.napAm || '').replace(/Ð/g, 'Đ'),
    element: ELEMENT_FIX[e.element] || e.element,
  };
}

// Người cầm tinh: can chi của năm âm lịch.
export function personInfo(store, { name, gender, canChi, lunar }) {
  const entry = canChi ? napAmOf(store, canChi) : null;
  const [stem = '', branch = ''] = String(canChi || '').split(' ');
  return {
    name,
    gender: gender === 'female' ? 'female' : 'male',
    canChi, stem, branch, lunar,
    napAm: entry ? entry.napAm : '',
    element: entry ? entry.element : '',
  };
}

// Chồng = người nam (nếu có), vợ = người còn lại.
export function coupleRoles(A, B) {
  if (A.gender === 'female' && B.gender === 'male') return { chong: B, vo: A };
  return { chong: A, vo: B };
}

export function marriageCell(relation, person) {
  if (!relation || !person || !person.element || !person.lunar) return '';
  const group = relation.marriages[person.element];
  if (!group) return '';
  const row = person.gender === 'female' ? group.female : group.male;
  return row[person.lunar.month - 1] || '';
}

export function phaseCell(relation, person) {
  if (!relation || !person || !person.lunar) return '';
  const table = relation.phases[person.gender === 'female' ? 'female' : 'male'];
  const months = table && table[person.branch];
  return (months && months[person.lunar.month - 1]) || '';
}

export function caoLyEntry(relation, chong, vo) {
  if (!relation || !chong || !vo || !chong.stem || !vo.branch) return null;
  return relation.caoLy.find((x) => x.can === chong.stem && x.chi === vo.branch) || null;
}

export function relationFacts({ A, B, relation }) {
  const { chong, vo } = coupleRoles(A, B);
  const people = [A, B].map((p) => ({
    person: p,
    marriage: marriageCell(relation, p),
    phase: phaseCell(relation, p),
    daiKy: relation && relation.daiKy ? relation.daiKy[p.canChi] || '' : '',
  }));
  return {
    chong, vo,
    people,
    caoLy: caoLyEntry(relation, chong, vo),
    tamThe: (relation && relation.tamThe) || [],
    months: (relation && relation.months) || [],
  };
}

/* ---------- Lưu cặp đôi (localStorage) ---------- */

export const SAVED_PAIR_LIMIT = 30;

function cleanPerson(p) {
  return {
    name: String((p && p.name) || '').trim(),
    gender: p && p.gender === 'female' ? 'female' : 'male',
    date: String((p && p.date) || ''),
  };
}

export function savedPairEntry({ a, b, mode, topicIndex = -1 }, now = Date.now()) {
  return {
    a: cleanPerson(a),
    b: cleanPerson(b),
    mode: NAME_MODES.some((m) => m.key === mode) ? mode : NAME_MODES[0].key,
    topicIndex: Number.isInteger(topicIndex) ? topicIndex : -1,
    at: now,
  };
}

export function sameSavedPair(x, y) {
  if (!x || !y || !x.a || !x.b || !y.a || !y.b) return false;
  return x.a.name === y.a.name && x.b.name === y.b.name
    && x.a.gender === y.a.gender && x.b.gender === y.b.gender
    && (x.a.date || '') === (y.a.date || '') && (x.b.date || '') === (y.b.date || '');
}

export function upsertSavedPair(list, entry, limit = SAVED_PAIR_LIMIT) {
  const arr = Array.isArray(list) ? list.filter((x) => x && x.a && x.b) : [];
  const i = arr.findIndex((x) => sameSavedPair(x, entry));
  if (i >= 0) {
    arr[i] = { ...entry };
    return { list: arr, updated: true };
  }
  arr.unshift({ ...entry });
  return { list: arr.slice(0, limit), updated: false };
}

export function removeSavedPair(list, idx) {
  const arr = Array.isArray(list) ? list.slice() : [];
  if (!Number.isInteger(idx) || idx < 0 || idx >= arr.length) return arr;
  arr.splice(idx, 1);
  return arr;
}

export function sanitizeSavedPairs(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && x.a && x.b && cleanPerson(x.a).name && cleanPerson(x.b).name)
    .map((x) => savedPairEntry(x, Number.isFinite(x.at) ? x.at : Date.now()))
    .slice(0, SAVED_PAIR_LIMIT);
}
