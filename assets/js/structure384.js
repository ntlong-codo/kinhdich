// Cấu trúc ẩn của Ma Trận 384: chuỗi cạnh 京房 bát cung, tự đẳng cấu 错, tọa độ nhóm Z8 của lưới 8×8 khối.
// Logic thuần — không sinh HTML. Mọi con số ở đây đều suy ra từ data, không hằng số cứng.

import { hexById } from './data.js';
import { DM384_ORDER, dm384Edge } from './matrix384.js';

const LINES = [1, 2, 3, 4, 5, 6];
const PALACE_STAGES = ['Thuần', 'Nhất thế', 'Nhị thế', 'Tam thế', 'Tứ thế', 'Ngũ thế', 'Du hồn', 'Quy hồn'];
const STAGE_TO_LINE_CLASS = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 };
const AUTOMORPHISM_TRANSFORMS = ['complement', 'reverse', 'mirror', 'opposite', 'nuclear', 'anti'];

function hex(id) {
  const h = hexById(Number(id));
  if (!h) throw new Error(`Chưa nạp dữ liệu quẻ ${id}`);
  return h;
}

export function hammingDistance(a, b) {
  let d = 0;
  for (let i = 0; i < 6; i += 1) if (a.bits[i] !== b.bits[i]) d += 1;
  return d;
}

function bitsToCode(bits) {
  return bits.reduce((acc, b, i) => acc + (b ? (1 << i) : 0), 0);
}

/** 64 ô lưới 8×8: T[hàng ngoại quái][cột] = mã nội quái, dựng từ DM384_ORDER. */
export function dm384BlockGrid() {
  const grid = [];
  let outerOrdered = true;
  for (let r = 0; r < 8; r += 1) {
    const row = [];
    for (let c = 0; c < 8; c += 1) {
      const h = hex(DM384_ORDER[r * 8 + c]);
      row.push(h.noi);
      if (h.ngoai !== r + 1) outerOrdered = false;
    }
    grid.push(row);
  }
  return { grid, outerOrdered };
}

let groupCache = null;

/** Nhóm của lưới khối: phần tử đơn vị, phần tử sinh, cấp, và log rời rạc exp[mã]. */
export function dm384TrigramGroup() {
  if (groupCache) return groupCache;
  const { grid, outerOrdered } = dm384BlockGrid();
  const op = (a, b) => grid[a - 1][b - 1];
  let identity = 0;
  for (let a = 1; a <= 8; a += 1) {
    if (grid[a - 1].every((v, c) => v === c + 1) && grid.every((row, r) => row[a - 1] === r + 1)) identity = a;
  }
  const orders = {};
  let generator = 0;
  for (let a = 1; a <= 8; a += 1) {
    let x = identity;
    let n = 0;
    do { x = op(x, a); n += 1; } while (x !== identity && n < 16);
    orders[a] = n;
    if (n === 8 && !generator) generator = a;
  }
  const exp = { [identity]: 0 };
  const pow = [identity];
  let x = identity;
  for (let k = 1; k < 8; k += 1) { x = op(x, generator); exp[x] = k; pow[k] = x; }
  const cyclic = Object.keys(exp).length === 8;
  let symmetric = true;
  let assocFail = 0;
  for (let a = 1; a <= 8; a += 1) {
    for (let b = 1; b <= 8; b += 1) {
      if (op(a, b) !== op(b, a)) symmetric = false;
      for (let c = 1; c <= 8; c += 1) if (op(op(a, b), c) !== op(a, op(b, c))) assocFail += 1;
    }
  }
  const codeAt = (e) => pow[((e % 8) + 8) % 8];
  groupCache = {
    grid, outerOrdered, identity, generator, orders, exp, pow, codeAt,
    isCyclic: cyclic && !assocFail && symmetric,
    symmetric, assocFail, op,
  };
  return groupCache;
}

/** Toạ độ nhóm của một khối Ma Trận 384 + kiểm luật đóng E(nội) = E(ngoại) + E(cột). */
export function dm384BlockCoordinate(id) {
  const h = hex(id);
  const block = DM384_ORDER.indexOf(h.id);
  const g = dm384TrigramGroup();
  const row = Math.floor(block / 8);
  const col = block % 8;
  const eNgoai = g.exp[row + 1];
  const shift = g.exp[col + 1];
  const predicted = g.codeAt(eNgoai + shift);
  return {
    hexId: h.id, block, blockIndex: block + 1, row, col,
    ngoaiCode: h.ngoai, noiCode: h.noi,
    eNgoai: g.exp[h.ngoai], eNoi: g.exp[h.noi], shift,
    predictedNoi: predicted, lawHolds: predicted === h.noi,
    lotStart: block * 6 + 1, lotEnd: block * 6 + 6,
  };
}

/** Xác minh luật toạ độ trên toàn 64 khối + chiều dịch exp của từng hào. */
export function dm384GridLaw() {
  const matched = [];
  const hexes = [];
  for (let i = 0; i < 64; i += 1) hexes.push(dm384BlockCoordinate(DM384_ORDER[i]));
  for (const c of hexes) if (c.lawHolds) matched.push(c.block);
  const byLine = {};
  const g = dm384TrigramGroup();
  for (const line of LINES) {
    const target = line <= 3 ? 'noi' : 'ngoai';
    const shifts = new Set();
    for (const h of listHexes()) {
      const t = hex(h.bian[line - 1]);
      shifts.add(((g.exp[t[target]] - g.exp[h[target]]) % 8 + 8) % 8);
    }
    byLine[line] = {
      trigram: target,
      shifts: [...shifts].sort((a, b) => a - b),
      isTranslation: shifts.size === 1,
    };
  }
  return {
    total: 64, matched: matched.length, ok: matched.length === 64,
    group: dm384TrigramGroup(), perLine: byLine, cells: hexes,
  };
}

function listHexes() {
  return DM384_ORDER.map((id) => hex(id));
}

/** Chuỗi 京房: 8 quẻ một cung, thứ tự Thuần → 5 thế → Du hồn → Quy hồn, kèm bước Hamming. */
export function dm384PalaceChain(palaceCode) {
  const code = Number(palaceCode);
  const members = listHexes().filter((h) => h.palace.code === code);
  const root = members.find((h) => h.palace.type === 'Thuần');
  const stages = PALACE_STAGES.map((type) => {
    const h = members.find((x) => x.palace.type === type);
    if (!h) return null;
    return {
      type,
      hexId: h.id,
      shi: h.palace.shi,
      ying: h.palace.ying,
      distanceFromRoot: root ? hammingDistance(root, h) : null,
      changingLine: STAGE_TO_LINE_CLASS[h.palace.shi] || null,
    };
  }).filter(Boolean);
  for (let i = 0; i < stages.length; i += 1) {
    stages[i].stepFromPrev = i === 0 ? 0 : hammingDistance(hex(stages[i - 1].hexId), hex(stages[i].hexId));
    stages[i].edgeIsReal384 = i === 0 ? null : stages[i].stepFromPrev === 1;
    stages[i].shiMatchesDistance = stages[i].shi === stages[i].distanceFromRoot;
  }
  const steps = stages.slice(1).map((s) => s.stepFromPrev);
  return {
    code,
    name: root ? root.palace.name : '',
    element: root ? root.palace.element : '',
    rootHexId: root ? root.id : null,
    stages,
    steps,
    realEdges: steps.filter((s) => s === 1).length,
    totalEdges: steps.length,
  };
}

export function dm384PalaceOf(id) {
  const h = hex(id);
  const chain = dm384PalaceChain(h.palace.code);
  const index = chain.stages.findIndex((s) => s.hexId === h.id);
  return { hexId: h.id, stage: index >= 0 ? chain.stages[index] : null, index, chain };
}

/**
 * Phép biến nào của đồ thị hào động là tự đẳng cấu (lật hào i trước khi biến = lật hào i sau khi biến).
 * complement (错) giữ nguyên vị trí hào nên so sánh được theo cùng line index.
 */
export function dm384Automorphisms() {
  const out = {};
  for (const key of AUTOMORPHISM_TRANSFORMS) {
    let holds = 0;
    let checked = 0;
    for (const h of listHexes()) {
      const t = h.transforms && hexById(h.transforms[key]);
      if (!t) continue;
      for (const line of LINES) {
        checked += 1;
        const viaEdge = hex(h.bian[line - 1]);
        const twin = hexById(t.bian[line - 1]);
        const viaTransform = twin && hexById(twin.transforms[key]);
        if (viaTransform && viaTransform.id === viaEdge.id) holds += 1;
      }
    }
    out[key] = { key, holds, checked, isAutomorphism: checked > 0 && holds === checked };
  }
  return out;
}

/** Cạnh song song qua 错: cạnh của quẻ đối, cùng hào — dùng để nhân bản một kết luận ra toàn cặp. */
export function dm384ParallelEdge(id, line) {
  const h = hex(id);
  const complement = h.transforms && hexById(h.transforms.complement);
  if (!complement) return null;
  const edge = dm384Edge(h.id, line);
  const twin = dm384Edge(complement.id, line);
  return {
    sourceHex: complement,
    edge: twin,
    mirrorOf: edge,
    complementOfSource: complement.id,
    complementOfTarget: twin.targetHexId,
    sameLine: twin.line === edge.line,
  };
}

/** Phép phân đôi parity của Q6: 32 đỉnh chẵn / 32 đỉnh lẻ, mọi cạnh đổi parity. */
export function dm384Parity(id) {
  const h = hex(id);
  const yang = h.bits.reduce((a, b) => a + b, 0);
  return { hexId: h.id, yangCount: yang, parity: yang % 2 === 0 ? 'even' : 'odd' };
}

/** Bức tranh tổng hợp cho panel: chạy một lần, có ghi chú số đo. */
export function dm384StructureSummary(id, line) {
  const palace = dm384PalaceOf(id);
  const law = dm384GridLaw();
  const auto = dm384Automorphisms();
  const parallel = dm384ParallelEdge(id, line);
  const transformKeys = Object.keys(auto);
  return {
    palace,
    grid: dm384BlockCoordinate(id),
    law: { ok: law.ok, matched: law.matched, total: law.total, perLine: law.perLine, group: law.group },
    automorphisms: transformKeys.map((k) => auto[k]),
    parallel,
    parity: dm384Parity(id),
  };
}

export { PALACE_STAGES, bitsToCode };
