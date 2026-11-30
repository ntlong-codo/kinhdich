// Sơ đồ một quẻ: quẻ biến, đối ứng, gương, tổng và quy tắc luận hào động (Chu Hy).

import { flipBits } from './core.js';
import { hexByBits } from './data.js';

export const LINE_NAMES = ['', 'Sơ', 'Nhị', 'Tam', 'Tứ', 'Ngũ', 'Thượng'];

export const YONG = {
  1: {
    hexId: 1,
    title: 'Dụng cửu',
    original: '見群龍無首，吉。',
    meaning: 'Thấy bầy rồng không đầu, tốt.',
    note: 'Sáu hào dương đều động: dùng đức nhu thuận, không tranh giành vị đầu đàn.',
  },
  2: {
    hexId: 2,
    title: 'Dụng lục',
    original: '利永貞。',
    meaning: 'Lợi ở sự bền chính.',
    note: 'Sáu hào âm đều động: giữ chính bền lâu thì lợi.',
  },
};

export const REL_DEFS = [
  {
    key: 'bian',
    label: 'Biến',
    desc: 'Lật hào động',
    help: 'Quẻ biến (之卦): lật Âm/Dương tại các hào động.',
  },
  {
    key: 'opposite',
    label: 'Đối ứng',
    desc: 'Đổi Nội/Ngoại',
    help: 'Đổi chỗ Nội quái và Ngoại quái cho nhau.',
  },
  {
    key: 'mirror',
    label: 'Gương',
    desc: 'Đảo trong từng quái',
    help: 'Lật thứ tự ba hào bên trong mỗi quái, giữ nguyên vị trí Nội/Ngoại.',
  },
  {
    key: 'reverse',
    label: 'Tổng',
    desc: 'Lật ngược 6 hào',
    help: 'Tổng quái: đảo thứ tự toàn bộ sáu hào, hào 1 thành hào 6 và ngược lại.',
  },
];

function reverseBits(bits) { return bits.slice().reverse(); }

export function diffBits(a, b) {
  return a.reduce((n, bit, i) => n + (bit !== b[i] ? 1 : 0), 0);
}

export function normalizeMoving(lines) {
  return [...new Set((lines || []).map(Number).filter((n) => n >= 1 && n <= 6))].sort((a, b) => a - b);
}

export function relationTargets(hex, movingLines = []) {
  const moving = normalizeMoving(movingLines);
  const bits = hex.bits;
  const targets = {
    bian: moving.length ? flipBits(bits, moving) : null,
    opposite: bits.slice(3).concat(bits.slice(0, 3)),
    mirror: reverseBits(bits.slice(0, 3)).concat(reverseBits(bits.slice(3))),
    reverse: reverseBits(bits),
  };
  return REL_DEFS.map((def) => {
    const targetBits = targets[def.key];
    const target = targetBits ? hexByBits(targetBits) : null;
    return {
      ...def,
      target,
      diff: target ? diffBits(bits, target.bits) : null,
      self: !!target && target.id === hex.id,
    };
  });
}

const RULE_TITLE = {
  0: 'Quẻ tĩnh — đọc thoán từ quẻ chủ',
  1: 'Một hào động — đọc hào động quẻ chủ',
  2: 'Hai hào động — đọc hai hào, hào trên làm chủ',
  3: 'Ba hào động — đọc thoán từ quẻ chủ và quẻ biến',
  4: 'Bốn hào động — đọc hai hào tĩnh quẻ biến, hào dưới làm chủ',
  5: 'Năm hào động — đọc hào tĩnh quẻ biến',
  6: 'Sáu hào động — đọc quẻ biến',
};

const RULE_SUMMARY = {
  0: 'Không có hào động: lấy thoán từ quẻ chủ làm chính.',
  1: 'Một hào động: đọc lời hào đó của quẻ chủ.',
  2: 'Hai hào động: đọc lời cả hai hào của quẻ chủ; hào vị trí cao hơn làm chủ, hào dưới tham khảo.',
  3: 'Ba hào động: đọc thoán từ quẻ chủ làm chủ, thoán từ quẻ biến làm tham khảo.',
  4: 'Bốn hào động: đọc lời hai hào tĩnh của quẻ biến; hào dưới làm chủ, hào trên tham khảo.',
  5: 'Năm hào động: đọc lời hào tĩnh duy nhất của quẻ biến.',
  6: 'Sáu hào động: Càn dùng Dụng cửu, Khôn dùng Dụng lục; các quẻ khác đọc thoán từ quẻ biến.',
};

export function movingRule(hex, movingLines = []) {
  const moving = normalizeMoving(movingLines);
  const n = moving.length;
  const bian = n ? hexByBits(flipBits(hex.bits, moving)) : null;
  const staticLines = [1, 2, 3, 4, 5, 6].filter((x) => !moving.includes(x));
  const refs = [];
  let yong = null;
  let title = RULE_TITLE[n] || '';
  let summary = RULE_SUMMARY[n] || '';

  if (n === 0) {
    refs.push({ kind: 'tuan', side: 'main', role: 'chu' });
  } else if (n === 1) {
    refs.push({ kind: 'line', side: 'main', line: moving[0], role: 'chu' });
  } else if (n === 2) {
    const [lower, upper] = moving;
    refs.push({ kind: 'line', side: 'main', line: lower, role: 'tham-khao' });
    refs.push({ kind: 'line', side: 'main', line: upper, role: 'chu' });
  } else if (n === 3) {
    refs.push({ kind: 'tuan', side: 'main', role: 'chu' });
    refs.push({ kind: 'tuan', side: 'bian', role: 'tham-khao' });
  } else if (n === 4) {
    refs.push({ kind: 'line', side: 'bian', line: staticLines[0], role: 'chu' });
    refs.push({ kind: 'line', side: 'bian', line: staticLines[1], role: 'tham-khao' });
  } else if (n === 5) {
    refs.push({ kind: 'line', side: 'bian', line: staticLines[0], role: 'chu' });
  } else if (n === 6) {
    yong = YONG[hex.id] || null;
    if (yong) {
      title = `Sáu hào động — dùng ${yong.title}`;
      summary = `${hex.id === 1 ? 'Càn' : 'Khôn'} sáu hào đều động: không đọc thoán từ, dùng ${yong.title}.`;
      refs.push({ kind: 'yong', hexId: hex.id, role: 'chu' });
    } else {
      title = 'Sáu hào động — đọc thoán từ quẻ biến';
      refs.push({ kind: 'tuan', side: 'bian', role: 'chu' });
    }
  }

  return { n, title, summary, refs, yong, bian, staticLines, moving };
}
