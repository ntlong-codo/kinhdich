// Lõi Kinh Dịch: hằng số, quan hệ ngũ hành, nạp giáp, 64 quẻ.

export const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

export const BRANCH_ELEMENT = {
  Tý: 'Thủy', Sửu: 'Thổ', Dần: 'Mộc', Mão: 'Mộc', Thìn: 'Thổ', Tỵ: 'Hỏa',
  Ngọ: 'Hỏa', Mùi: 'Thổ', Thân: 'Kim', Dậu: 'Kim', Tuất: 'Thổ', Hợi: 'Thủy',
};

// Mã quái 1..8 dùng trong dữ liệu (DM64 cột Nội/Ngoại)
export const TRIGRAMS = {
  1: { name: 'Càn', symbol: '☰', bits: '111', element: 'Kim', image: 'Thiên', dir: 'Tây Bắc',
       inner: ['Tý', 'Dần', 'Thìn'], outer: ['Ngọ', 'Thân', 'Tuất'], stemIn: 'Giáp', stemOut: 'Nhâm' },
  2: { name: 'Đoài', symbol: '☱', bits: '110', element: 'Kim', image: 'Trạch', dir: 'Tây',
       inner: ['Tỵ', 'Mão', 'Sửu'], outer: ['Hợi', 'Dậu', 'Mùi'], stemIn: 'Đinh', stemOut: 'Đinh' },
  3: { name: 'Ly', symbol: '☲', bits: '101', element: 'Hỏa', image: 'Hỏa', dir: 'Nam',
       inner: ['Mão', 'Sửu', 'Hợi'], outer: ['Dậu', 'Mùi', 'Tỵ'], stemIn: 'Kỷ', stemOut: 'Kỷ' },
  4: { name: 'Chấn', symbol: '☳', bits: '100', element: 'Mộc', image: 'Lôi', dir: 'Đông',
       inner: ['Tý', 'Dần', 'Thìn'], outer: ['Ngọ', 'Thân', 'Tuất'], stemIn: 'Canh', stemOut: 'Canh' },
  5: { name: 'Tốn', symbol: '☴', bits: '011', element: 'Mộc', image: 'Phong', dir: 'Đông Nam',
       inner: ['Sửu', 'Hợi', 'Dậu'], outer: ['Mùi', 'Tỵ', 'Mão'], stemIn: 'Tân', stemOut: 'Tân' },
  6: { name: 'Khảm', symbol: '☵', bits: '010', element: 'Thủy', image: 'Thủy', dir: 'Bắc',
       inner: ['Dần', 'Thìn', 'Ngọ'], outer: ['Thân', 'Tuất', 'Tý'], stemIn: 'Mậu', stemOut: 'Mậu' },
  7: { name: 'Cấn', symbol: '☶', bits: '001', element: 'Thổ', image: 'Sơn', dir: 'Đông Bắc',
       inner: ['Thìn', 'Ngọ', 'Thân'], outer: ['Tuất', 'Tý', 'Dần'], stemIn: 'Bính', stemOut: 'Bính' },
  8: { name: 'Khôn', symbol: '☷', bits: '000', element: 'Thổ', image: 'Địa', dir: 'Tây Nam',
       inner: ['Mùi', 'Tỵ', 'Mão'], outer: ['Sửu', 'Hợi', 'Dậu'], stemIn: 'Ất', stemOut: 'Quý' },
};

export const TRIGRAM_BY_BITS = Object.fromEntries(Object.entries(TRIGRAMS).map(([k, v]) => [v.bits, Number(k)]));

export const ELEMENTS = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];
export const SHENG = { Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim', Kim: 'Thủy', Thủy: 'Mộc' };
export const KE = { Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim', Kim: 'Mộc' };

export const BEASTS = ['Thanh Long', 'Chu Tước', 'Câu Trần', 'Đằng Xà', 'Bạch Hổ', 'Huyền Vũ'];
export const BEAST_START = { Giáp: 0, Ất: 0, Bính: 1, Đinh: 1, Mậu: 2, Kỷ: 3, Canh: 4, Tân: 4, Nhâm: 5, Quý: 5 };

export const REL_LABEL = {
  'ty': 'Tỷ hòa', 'sinh': 'Sinh', 'duoc-sinh': 'Được sinh', 'khac': 'Khắc', 'bi-khac': 'Bị khắc',
};

export const LIUHE = [['Tý', 'Sửu'], ['Dần', 'Hợi'], ['Mão', 'Tuất'], ['Thìn', 'Dậu'], ['Tỵ', 'Thân'], ['Ngọ', 'Mùi']];
export const LIUCHONG = [['Tý', 'Ngọ'], ['Sửu', 'Mùi'], ['Dần', 'Thân'], ['Mão', 'Dậu'], ['Thìn', 'Tuất'], ['Tỵ', 'Hợi']];
export const LIUHAI = [['Tý', 'Mùi'], ['Sửu', 'Ngọ'], ['Dần', 'Tỵ'], ['Mão', 'Thìn'], ['Thân', 'Hợi'], ['Dậu', 'Tuất']];
export const SANHE = [
  { branches: ['Thân', 'Tý', 'Thìn'], element: 'Thủy' },
  { branches: ['Hợi', 'Mão', 'Mùi'], element: 'Mộc' },
  { branches: ['Dần', 'Ngọ', 'Tuất'], element: 'Hỏa' },
  { branches: ['Tỵ', 'Dậu', 'Sửu'], element: 'Kim' },
];

// 12 giai đoạn trường sinh (dương thuận)
export const CHANG_SHENG = ['Trường sinh', 'Mộc dục', 'Quan đới', 'Lâm quan', 'Đế vượng',
  'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'];
export const CS_BASE = { Kim: 'Tỵ', Mộc: 'Hợi', Thủy: 'Thân', Hỏa: 'Dần', Thổ: 'Thân' };

export const PHASES = ['Vượng', 'Tướng', 'Hưu', 'Tù', 'Tử'];
export const PHASE_CLASS = { 'Vượng': 'p-wang', 'Tướng': 'p-xiang', 'Hưu': 'p-xiu', 'Tù': 'p-qiu', 'Tử': 'p-si' };

/* ---------- Quan hệ ---------- */

export function elementRelation(a, b) {
  if (a === b) return { key: 'ty', label: 'Tỷ hòa', score: 0 };
  if (SHENG[a] === b) return { key: 'sinh', label: `${a} sinh ${b}`, score: 1 };
  if (SHENG[b] === a) return { key: 'duoc-sinh', label: `${b} sinh ${a}`, score: 1 };
  if (KE[a] === b) return { key: 'khac', label: `${a} khắc ${b}` , score: -1 };
  return { key: 'bi-khac', label: `${b} khắc ${a}`, score: -1 };
}

// Lục thân của hào so với ngũ hành cung
export function sixRelative(palaceElement, lineElement) {
  if (palaceElement === lineElement) return 'Huynh Đệ';
  if (SHENG[palaceElement] === lineElement) return 'Tử Tôn';
  if (SHENG[lineElement] === palaceElement) return 'Phụ Mẫu';
  if (KE[lineElement] === palaceElement) return 'Quan Quỷ';
  return 'Thê Tài';
}

// Vượng Tướng Hưu Tù Tử theo tháng lệnh
export function phaseOf(monthElement, element) {
  if (element === monthElement) return 'Vượng';
  if (SHENG[monthElement] === element) return 'Tướng';
  if (SHENG[element] === monthElement) return 'Hưu';
  if (KE[element] === monthElement) return 'Tù';
  return 'Tử';
}

function pairIn(list, a, b) {
  return list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

// Quan hệ chi: hợp, xung, hại, bán hợp
export function branchRelations(a, b) {
  const out = [];
  if (a === b) out.push({ key: 'ty', label: 'Đồng chi' });
  if (pairIn(LIUHE, a, b)) out.push({ key: 'he', label: 'Lục hợp' });
  if (pairIn(LIUCHONG, a, b)) out.push({ key: 'chong', label: 'Lục xung' });
  if (pairIn(LIUHAI, a, b)) out.push({ key: 'hai', label: 'Lục hại' });
  for (const g of SANHE) {
    if (g.branches.includes(a) && g.branches.includes(b) && a !== b) {
      out.push({ key: 'ban-hop', label: `Bán hợp ${g.element}` });
    }
  }
  return out;
}

export function changShengStage(element, branch) {
  const base = CS_BASE[element];
  if (!base) return '';
  const start = BRANCHES.indexOf(base);
  const idx = BRANCHES.indexOf(branch);
  return CHANG_SHENG[(idx - start + 12) % 12];
}

/* ---------- Quẻ ---------- */

export function flipBits(bits, lines) {
  const out = bits.slice();
  for (const ln of lines) out[ln - 1] = out[ln - 1] ? 0 : 1;
  return out;
}

export function bitsToBinary(bits) { return bits.join(''); }

export function trigramOfBits(bits) { return TRIGRAM_BY_BITS[bits]; }

// Nạp giáp cho 6 hào (1..6) của một quẻ
export function naJia(hex) {
  const nei = TRIGRAMS[hex.noi];
  const ngoai = TRIGRAMS[hex.ngoai];
  const rows = [];
  for (let i = 0; i < 3; i++) rows.push({ stem: nei.stemIn, branch: nei.inner[i] });
  for (let i = 0; i < 3; i++) rows.push({ stem: ngoai.stemOut, branch: ngoai.outer[i] });
  return rows;
}

export function findHexByBits(store, bits) {
  return store.byBinary[bits.join('')] || null;
}

export function fullName(hex) {
  return hex.name.replace(/^\s*\d+\.\s*Quẻ\s*/, '');
}

export function shortName(hex) {
  return (hex.brief && hex.brief.short) || fullName(hex);
}

// Mô tả hình quẻ bằng chữ: hào 6 trên cùng
export function bitsToVision(bits) {
  const rows = [];
  for (let i = 5; i >= 0; i--) rows.push(bits[i] ? '———' : '—   —');
  return rows.join('\n');
}