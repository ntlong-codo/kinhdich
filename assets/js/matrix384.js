// Ma Trận 384: ánh xạ ô/lá Khổng Minh và cạnh hào động theo đồ thị nhị phân 64 quẻ.

import { hexById } from './data.js';

export const DM384_ORDER = [
  1, 10, 13, 25, 44, 6, 33, 12, 58, 49, 17, 45, 43, 28, 47, 31,
  30, 21, 35, 56, 38, 14, 50, 64, 51, 16, 62, 40, 55, 54, 34, 32,
  57, 9, 61, 37, 59, 53, 20, 42, 29, 48, 5, 60, 39, 8, 3, 63,
  52, 4, 18, 26, 23, 27, 22, 41, 2, 15, 7, 46, 24, 36, 19, 11,
];

export const DM384_LO_SHU_AXES = [
  [1, 6, 8], [1, 5, 9], [3, 4, 8], [2, 6, 7],
  [3, 5, 7], [2, 5, 8], [2, 4, 9], [4, 5, 6],
];

export const DM384_DIGITS = {
  0: { key: 'tin-am', direction: 'hidden', domain: 'faith-hidden', polarity: 'hidden' },
  1: { key: 'kham', direction: 'north', domain: 'career', polarity: 'odd' },
  2: { key: 'khon', direction: 'south-west', domain: 'marriage', polarity: 'even' },
  3: { key: 'chan', direction: 'east', domain: 'family', polarity: 'odd' },
  4: { key: 'ton', direction: 'south-east', domain: 'wealth', polarity: 'even' },
  5: { key: 'trung-cung', direction: 'center', domain: 'faith-active', polarity: 'odd' },
  6: { key: 'can', direction: 'north-west', domain: 'benefactor', polarity: 'even' },
  7: { key: 'doai', direction: 'west', domain: 'future', polarity: 'odd' },
  8: { key: 'can-ca', direction: 'north-east', domain: 'wisdom', polarity: 'even' },
  9: { key: 'ly', direction: 'south', domain: 'fame', polarity: 'odd' },
};

const AXIS_KEYS = new Set(DM384_LO_SHU_AXES.map(([a, b, c]) => tripleKey(a, b, c)));
const HEX_TO_BLOCK = new Map();
const LOT_TO_POS = new Map();

for (let block = 0; block < DM384_ORDER.length; block += 1) {
  const hexId = DM384_ORDER[block];
  HEX_TO_BLOCK.set(hexId, block);
  const start = block * 6 + 1;
  for (let line = 1; line <= 6; line += 1) LOT_TO_POS.set(start + line - 1, { hexId, line });
}

function idOf(input) {
  return Number(typeof input === 'object' && input ? input.id ?? input.hexId : input);
}

function lineOf(input) {
  const line = Number(typeof input === 'object' && input ? input.line : input);
  if (!Number.isInteger(line) || line < 1 || line > 6) throw new Error('Hào phải từ 1 đến 6');
  return line;
}

function requireHex(input) {
  const id = idOf(input);
  const hex = hexById(id);
  if (!hex) throw new Error(`Chưa nạp dữ liệu quẻ ${id}`);
  return hex;
}

function tripleKey(a, b, c) {
  return [Number(a), Number(b), Number(c)].sort((x, y) => x - y).join('-');
}

function digitCounts(digits) {
  const out = new Map();
  for (const digit of digits) out.set(digit, (out.get(digit) || 0) + 1);
  return out;
}

function diffCounts(from, to) {
  const added = [];
  const removed = [];
  const common = [];
  for (const key of new Set([...from.keys(), ...to.keys()])) {
    const a = from.get(key) || 0;
    const b = to.get(key) || 0;
    if (b > a) added.push({ digit: key, count: b - a });
    if (a > b) removed.push({ digit: key, count: a - b });
    if (a && b) common.push({ digit: key, count: Math.min(a, b) });
  }
  const byDigit = (x, y) => x.digit - y.digit;
  return { added: added.sort(byDigit), removed: removed.sort(byDigit), common: common.sort(byDigit) };
}

export function dm384BlockIndex(input) {
  const block = HEX_TO_BLOCK.get(idOf(input));
  if (block === undefined) throw new Error(`Quẻ ${idOf(input)} không có trong Ma Trận 384`);
  return block;
}

export function dm384Lot(input, line = input?.line) {
  const l = lineOf(line);
  return dm384BlockIndex(input) * 6 + l;
}

export function dm384Cell(input, line = input?.line) {
  const hex = requireHex(input);
  const l = lineOf(line);
  const block = dm384BlockIndex(hex.id);
  const start = block * 6 + 1;
  const trigramCode = l <= 3 ? hex.noi : hex.ngoai;
  return {
    hexId: hex.id,
    hex,
    line: l,
    position: l <= 3 ? 'lower' : 'upper',
    trigramCode,
    block,
    blockIndex: block + 1,
    row: Math.floor(block / 8),
    col: block % 8,
    start,
    end: start + 5,
    lot: start + l - 1,
    binary: hex.binary,
    bits: hex.bits.slice(),
  };
}

export function dm384CellFromLot(lot) {
  const pos = LOT_TO_POS.get(Number(lot));
  if (!pos) throw new Error(`Lá 384 ${lot} không hợp lệ`);
  return dm384Cell(pos.hexId, pos.line);
}

const AXIS_ANCHOR_RE = /\btrục/gi;
const AXIS_TRIPLE_RE = /([1-9])\s*[-–—]\s*([1-9])\s*[-–—]\s*([1-9])(?![\d-])/g;
const AXIS_ANCHOR_WINDOW = 45;

export function dm384ExplicitAxes(text = '') {
  const src = String(text || '');
  const map = new Map();
  const push = (key, raw) => {
    const item = map.get(key) || { key, triple: key.split('-').map(Number), count: 0, canonical: AXIS_KEYS.has(key), raw };
    item.count += 1;
    map.set(key, item);
  };
  const strictRanges = [];
  for (const m of src.matchAll(/trục\s*(\d)\s*[-–—]?\s*(\d)\s*[-–—]?\s*(\d)(?!\d)/gi)) {
    push(tripleKey(m[1], m[2], m[3]), m[0]);
    strictRanges.push([m.index + m[0].indexOf(m[1]), m.index + m[0].length]);
  }
  const anchors = [...src.matchAll(AXIS_ANCHOR_RE)].map((m) => m.index);
  if (anchors.length) {
    for (const m of src.matchAll(AXIS_TRIPLE_RE)) {
      if (strictRanges.some(([a, b]) => m.index >= a && m.index < b)) continue;
      if (anchors.some((a) => m.index >= a && m.index - a <= AXIS_ANCHOR_WINDOW)) push(tripleKey(m[1], m[2], m[3]), m[0]);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

const MATRIX_BLOCK_SPLIT = /\n\s*\n/;
const MATRIX_LOT_REF_RE = /Qu[eèéêẻẽẹế]?\s*(\d{1,3})|Là số\s*(\d{1,3})/gi;
const MATRIX_EPIGRAPH_RE = /^Lời xưa[:\s]/i;
const MATRIX_TRANSLATION_RE = /^\/[\s\S]*\/$/;
const MATRIX_CREDIT_RE = /^\([\s\S]{10,}\)$/;
const MATRIX_EXTRA_RE = /^(Lợi tam tài|Đức quẻ|Tình\.quận|Lời bình|Bình giải)[:\s]/i;
const MATRIX_BODY_START_RE = /^(Qu[eèéêẻẽẹế]|Ma trận|Số \d)/;
const MATRIX_STATE_RE = /^Qu[eèéêẻẽẹế]\w*\s*\d{1,3}\s*[,:.]?\s*([^.\n]{2,120})\./i;
const MATRIX_LEAD_RE = /^Qu[eèéêẻẽẹế][^.]{0,40}\.\s*/i;
const MATRIX_VERDICT_WORDS = ['đại cát', 'tiểu cát', 'cát', 'hung', 'bình', 'hanh thông', 'tu thân', 'bất lợi', 'đại hung'];
const MATRIX_STATE_PHRASES = [
  'thuần dương', 'thuần âm', 'âm dương thuận lý', 'âm dương bất hòa', 'vận động toàn diện',
  'thuận lý', 'nghịch lý', 'bất hòa', 'hoàn hảo', 'chưa hoàn thành', 'chưa hoàn', 'đương cực',
];

/** Tìm cụm trạng thái ô ("thuần dương", "âm dương thuận lý chưa hoàn"…) khi nó không đứng đầu khối. */
function findMatrixState(src, ownLot) {
  const sentences = src.split(/(?<=[.;])\s+/);
  const stripLead = (s) => s.replace(/\s+/g, ' ')
    .replace(/^Qu[eèéêẻẽẹế]\s*\d{1,3}\s*[,:.]?\s*/i, '')
    .replace(/[.,;:\s]+$/, '').slice(0, 120);
  let best = null;
  for (const phrase of MATRIX_STATE_PHRASES) {
    for (let i = 0; i < sentences.length; i += 1) {
      if (!sentences[i].toLowerCase().includes(phrase)) continue;
      const cand = { text: stripLead(sentences[i]), own: Boolean(ownLot && new RegExp(`\\b${ownLot}\\b`).test(sentences[i])), index: i };
      if (!best || (cand.own && !best.own) || (cand.own === best.own && cand.index < best.index)) best = cand;
    }
    if (best && best.own) break;
  }
  return best ? best.text : '';
}

/** Tách một hàng tab 384: lời xưa, bản dịch, trạng thái ô, luận giải, đoán, phụ chú, lá khác được nêu. */
export function dm384MatrixParse(text = '', ownLot = 0) {
  const src = String(text || '').replace(/\r\n/g, '\n').trim();
  const out = {
    epigraph: '', translation: '', state: '', verdicts: [], extras: [], analysis: [], credit: '',
    lotsCited: [], foreignLots: [], unknownLots: [], selfLot: 0, lotSelfMatch: false,
    axes: dm384ExplicitAxes(src),
  };
  if (!src) return out;

  const refs = [...src.matchAll(MATRIX_LOT_REF_RE)].map((m) => Number(m[1] || m[2])).filter((n) => n > 0);
  out.lotsCited = [...new Set(refs.filter((n) => n <= 384))];
  out.unknownLots = [...new Set(refs.filter((n) => n > 384))];
  out.foreignLots = out.lotsCited.filter((n) => ownLot && n !== ownLot);
  out.lotSelfMatch = Boolean(ownLot && out.lotsCited.includes(ownLot));
  out.selfLot = out.lotSelfMatch ? ownLot : (out.lotsCited[0] || 0);

  const blocks = [];
  for (const b of src.split(MATRIX_BLOCK_SPLIT).map((x) => x.trim()).filter(Boolean)) {
    if (!out.credit && MATRIX_CREDIT_RE.test(b.replace(/\n/g, ' '))) {
      out.credit = b.replace(/^\(|\)$/g, '').trim();
      continue;
    }
    blocks.push(b);
  }
  const isTranslation = (b) => MATRIX_TRANSLATION_RE.test(b.replace(/\n/g, ' '));
  const opensAsVerse = !blocks.length || MATRIX_EPIGRAPH_RE.test(blocks[0]) || !MATRIX_BODY_START_RE.test(blocks[0]);
  let body = opensAsVerse ? blocks.length : 0;
  for (let i = 1; opensAsVerse && i < blocks.length; i += 1) {
    if (isTranslation(blocks[i])) continue;
    if (MATRIX_BODY_START_RE.test(blocks[i])) { body = i; break; }
  }
  for (const b of blocks.slice(0, body)) {
    if (isTranslation(b)) {
      out.translation = `${out.translation} ${b.replace(/^\/+|\/+$/g, '')}`.trim();
      continue;
    }
    const verse = b.replace(MATRIX_EPIGRAPH_RE, '').replace(/^["“”]+|["“”]+$/g, '').trim();
    out.epigraph = out.epigraph ? `${out.epigraph}\n${verse}` : verse;
  }

  let firstProse = '';
  for (let i = body; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (MATRIX_EXTRA_RE.test(block)) {
      out.extras.push({ title: block.split('\n')[0].slice(0, 40), text: block });
      continue;
    }
    const isQuẻBlock = /^Qu[eèéêẻẽẹế]/.test(block);
    const stateHit = isQuẻBlock && !out.state ? block.match(MATRIX_STATE_RE) : null;
    if (stateHit) out.state = stateHit[1].trim().replace(/[,.;]+$/, '');
    if (i === body) firstProse = block;
    if (isQuẻBlock && i > body && !stateHit
      && MATRIX_VERDICT_WORDS.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(block))) {
      out.verdicts.push(block.replace(/\s*\n\s*/g, ' ').trim());
      continue;
    }
    out.analysis.push(block);
  }
  if (!out.state && firstProse) {
    const m = firstProse.replace(MATRIX_LEAD_RE, '').match(/^([^.\n]{3,110})\./);
    out.state = m ? m[1].trim() : '';
  }
  if (!out.state) out.state = findMatrixState(src, ownLot);
  return out;
}

export function dm384LotInfo(lot, matrixText = '') {
  const cell = dm384CellFromLot(Number(lot));
  const digits = String(cell.lot).split('').map(Number);
  const oddCount = digits.filter((d) => d % 2 === 1).length;
  const evenCount = digits.filter((d) => d !== 0 && d % 2 === 0).length;
  const zeroCount = digits.filter((d) => d === 0).length;
  const parsed = dm384MatrixParse(matrixText, cell.lot);
  return {
    lot: cell.lot,
    hexId: cell.hexId,
    line: cell.line,
    digits,
    digitInfo: digits.map((d) => ({ digit: d, ...DM384_DIGITS[d] })),
    oddCount,
    evenCount,
    zeroCount,
    hasZero: zeroCount > 0,
    explicitAxes: parsed.axes,
    parse: parsed,
    matrixText: String(matrixText || ''),
  };
}

export function dm384DigitCompare(sourceLot, targetLot) {
  const a = String(Number(sourceLot)).split('').map(Number);
  const b = String(Number(targetLot)).split('').map(Number);
  return { sourceDigits: a, targetDigits: b, ...diffCounts(digitCounts(a), digitCounts(b)) };
}

export function dm384Edge(input, line = input?.line) {
  const source = dm384Cell(input, line);
  const l = source.line;
  const targetHexId = Number(source.hex.bian?.[l - 1]);
  if (!targetHexId) throw new Error(`Thiếu quẻ biến cho quẻ ${source.hexId} hào ${l}`);

  const target = dm384Cell(targetHexId, l);
  const changedLines = [];
  const unchangedLines = [];
  const lineCompare = [];

  for (let j = 1; j <= 6; j += 1) {
    const sourceBit = source.bits[j - 1];
    const targetBit = target.bits[j - 1];
    const sourceLot = source.start + j - 1;
    const targetLot = target.start + j - 1;
    const bitChanged = sourceBit !== targetBit;
    if (bitChanged) changedLines.push(j);
    else unchangedLines.push(j);
    lineCompare.push({
      line: j,
      sourceLot,
      targetLot,
      sourceBit,
      targetBit,
      bitChanged,
      lotChanged: sourceLot !== targetLot,
      kind: bitChanged ? 'edge' : 'context',
    });
  }

  const reciprocalTarget = Number(target.hex.bian?.[l - 1]);
  return {
    line: l,
    source,
    target,
    sourceLot: source.lot,
    targetLot: target.lot,
    sourceHexId: source.hexId,
    targetHexId: target.hexId,
    sourceHex: source.hex,
    targetHex: target.hex,
    changedLines,
    unchangedLines,
    lineCompare,
    lotDelta: target.lot - source.lot,
    blockDelta: target.block - source.block,
    rowDelta: target.row - source.row,
    colDelta: target.col - source.col,
    hammingDistance: changedLines.length,
    reciprocal: reciprocalTarget === source.hexId,
  };
}

export function dm384Neighbors(input) {
  const id = idOf(input);
  return [1, 2, 3, 4, 5, 6].map((line) => dm384Edge(id, line));
}

export function dm384Read(input, line = input?.line, { sourceMatrix = '', targetMatrix = '' } = {}) {
  const edge = dm384Edge(input, line);
  const sourceLotInfo = dm384LotInfo(edge.sourceLot, sourceMatrix);
  const targetLotInfo = dm384LotInfo(edge.targetLot, targetMatrix);
  const targetAxisKeys = new Set(targetLotInfo.explicitAxes.map((axis) => axis.key));
  return {
    edge,
    sourceLotInfo,
    targetLotInfo,
    digitCompare: dm384DigitCompare(edge.sourceLot, edge.targetLot),
    sharedExplicitAxes: sourceLotInfo.explicitAxes.filter((axis) => targetAxisKeys.has(axis.key)),
  };
}
