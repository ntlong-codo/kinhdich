// So sánh hai chuỗi / hai quẻ: quan hệ biến đổi, ngũ hành, hào động.

import { TRIGRAMS, elementRelation, shortName } from './core.js';

const TRANSFORM_LABEL = {
  same: 'Trùng quẻ',
  complement: 'Phản (bù) — mọi hào đối nghịch',
  reverse: 'Đảo — lật ngược trên dưới',
  mirror: 'Gương — đảo trong từng quái',
  opposite: 'Đối ứng — đổi nội/ngoại',
  nuclear: 'Hỗ quái — ẩn chứa bên trong',
  anti: 'Phản đảo — nghịch toàn phần',
};

export function transformBetween(a, b) {
  if (!a || !b) return null;
  if (a.id === b.id) return { key: 'same', label: TRANSFORM_LABEL.same };
  for (const key of ['complement', 'reverse', 'mirror', 'opposite', 'nuclear', 'anti']) {
    if (a.transforms && a.transforms[key] === b.id) return { key, label: TRANSFORM_LABEL[key] };
  }
  const diff = a.bits.reduce((acc, bit, i) => acc + (bit !== b.bits[i] ? 1 : 0), 0);
  return { key: 'none', label: `Khác ${diff} hào`, diff };
}

export function hexRelation(a, b) {
  if (!a || !b) return null;
  const el = elementRelation(a.palace.element, b.palace.element);
  const tf = transformBetween(a, b);
  return {
    element: { a: a.palace.element, b: b.palace.element, ...el },
    transform: tf,
    palace: `${a.palace.name} ↔ ${b.palace.name}`,
  };
}

function trigramNote(hex) {
  const up = TRIGRAMS[hex.ngoai];
  const down = TRIGRAMS[hex.noi];
  const rel = elementRelation(up.element, down.element);
  return `Ngoại ${up.name} ${up.symbol} (${up.element}) – Nội ${down.name} ${down.symbol} (${down.element}): ${rel.label}.`;
}

export function compareResult(result) {
  const lines = [];
  let verdict = 'Bình hòa';

  if (result.main) {
    const { hex, moving } = result.main;
    lines.push(`Quẻ chung: ${hex.name} — cung ${hex.palace.name} (${hex.palace.element}), ${hex.palace.type}, Thế hào ${hex.palace.shi} / Ứng hào ${hex.palace.ying}.`);
    if (moving && moving.bian) {
      const rel = elementRelation(hex.palace.element, moving.bian.palace.element);
      lines.push(`Hào ${moving.line} động → biến quẻ ${moving.bian.name}: ${rel.label}; ${moving.bian.palace.name} (${moving.bian.palace.element}), ${moving.bian.palace.type}.`);
    } else {
      lines.push('Không có hào động: quẻ tĩnh, lấy quẻ chung làm chủ.');
    }
    lines.push(trigramNote(hex));
  }

  const withSelf = result.sides.filter((s) => s.self);
  if (withSelf.length === 2) {
    const [a, b] = withSelf;
    const ra = a.self.hex, rb = b.self.hex;
    if (ra && rb) {
      const rel = hexRelation(ra, rb);
      lines.push(`Quẻ riêng: ${ra.name} ↔ ${rb.name} — ngũ hành ${rel.element.label.trim()}; ${rel.transform.label}.`);
      if (rel.element.key === 'sinh' || rel.element.key === 'duoc-sinh') verdict = 'Tương sinh — thuận';
      else if (rel.element.key === 'khac' || rel.element.key === 'bi-khac') verdict = 'Tương khắc — cần thận trọng';
      else verdict = 'Tỷ hòa — cân bằng';
    }
  } else if (result.sides.length === 2 && result.sides[0].hex && result.sides[1].hex) {
    const rel = hexRelation(result.sides[0].hex, result.sides[1].hex);
    lines.push(`Hai quẻ: ${result.sides[0].hex.name} ↔ ${result.sides[1].hex.name} — ${rel.element.label}; ${rel.transform.label}.`);
    if (rel.element.key === 'sinh' || rel.element.key === 'duoc-sinh') verdict = 'Tương sinh — thuận';
    else if (rel.element.key === 'khac' || rel.element.key === 'bi-khac') verdict = 'Tương khắc — cần thận trọng';
  }

  if (result.main) {
    const { hex, moving } = result.main;
    if (moving && moving.bian) {
      const tf = transformBetween(hex, moving.bian);
      lines.push(`Quan hệ quẻ chủ – quẻ biến: ${tf.label}; biến quẻ là ${shortName(moving.bian)}.`);
    }
  }

  return { lines, verdict };
}