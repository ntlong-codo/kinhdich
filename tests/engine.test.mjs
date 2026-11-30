import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { initStore, getStore, hexByBinary, hexById } from '../assets/js/data.js';
import {
  TRIGRAMS, sixRelative, phaseOf, branchRelations, naJia, flipBits, bitsToVision, elementRelation,
} from '../assets/js/core.js';
import { solarToLunar, calendarInfo, dayPillar, monthPillar, hourPillar, xunKong, yearPillar } from '../assets/js/calendar.js';
import { buildBoard } from '../assets/js/liuyao.js';
import { analyze, METHODS, sumOf, letterSum, sequenceReading } from '../assets/js/numerology.js';
import { compareResult, transformBetween } from '../assets/js/compare.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hexagrams = JSON.parse(readFileSync(join(root, 'data/hexagrams.json'), 'utf8'));
const linhso = JSON.parse(readFileSync(join(root, 'data/linhso.json'), 'utf8'));
const lthg = JSON.parse(readFileSync(join(root, 'data/lthg.json'), 'utf8'));
initStore({ hexagrams, linhso, lthg, source: 'test' });

const calFor = (s) => calendarInfo(new Date(s));

test('64 quẻ: đủ, binary duy nhất, nội/ngoại khớp', () => {
  const { list, byBinary } = getStore();
  assert.equal(list.length, 64);
  assert.equal(Object.keys(byBinary).length, 64);
  for (const h of list) {
    assert.equal(h.binary, TRIGRAMS[h.noi].bits + TRIGRAMS[h.ngoai].bits, `quẻ ${h.id}`);
    assert.equal(h.bits.join(''), h.binary);
    assert.ok(h.palace && h.palace.shi >= 1 && h.palace.shi <= 6);
    assert.equal((h.palace.shi + 2) % 6 + 1, h.palace.ying);
  }
});

test('bát cung: Càn thuần ở cung Càn, Cấu nhất thế, Bĩ tam thế', () => {
  const can = hexById(1);
  assert.equal(can.palace.code, 1);
  assert.equal(can.palace.shi, 6);
  assert.equal(can.palace.ying, 3);
  const cau = hexByBinary('011111');
  assert.equal(cau.palace.code, 1);
  assert.equal(cau.palace.shi, 1);
  const bi = hexByBinary('000111');
  assert.equal(bi.palace.code, 1);
  assert.equal(bi.palace.shi, 3);
});

test('nạp giáp Càn: hào 1 Giáp Tý, hào 6 Nhâm Tuất', () => {
  const nj = naJia(hexById(1));
  assert.deepEqual(nj[0], { stem: 'Giáp', branch: 'Tý' });
  assert.deepEqual(nj[5], { stem: 'Nhâm', branch: 'Tuất' });
  const kun = naJia(hexById(2));
  assert.deepEqual(kun[0], { stem: 'Ất', branch: 'Mùi' });
  assert.deepEqual(kun[5], { stem: 'Quý', branch: 'Dậu' });
});

test('lục thân và vượng suy', () => {
  assert.equal(sixRelative('Kim', 'Thủy'), 'Tử Tôn');
  assert.equal(sixRelative('Kim', 'Thổ'), 'Phụ Mẫu');
  assert.equal(sixRelative('Kim', 'Hỏa'), 'Quan Quỷ');
  assert.equal(sixRelative('Kim', 'Mộc'), 'Thê Tài');
  assert.equal(sixRelative('Kim', 'Kim'), 'Huynh Đệ');
  assert.equal(phaseOf('Mộc', 'Hỏa'), 'Tướng');
  assert.equal(phaseOf('Mộc', 'Thủy'), 'Hưu');
  assert.equal(phaseOf('Mộc', 'Kim'), 'Tù');
  assert.equal(phaseOf('Mộc', 'Thổ'), 'Tử');
});

test('quan hệ chi: lục hợp, lục xung, bán hợp', () => {
  assert.ok(branchRelations('Tý', 'Sửu').some((x) => x.key === 'he'));
  assert.ok(branchRelations('Tý', 'Ngọ').some((x) => x.key === 'chong'));
  assert.ok(branchRelations('Thân', 'Tý').some((x) => x.key === 'ban-hop'));
});

test('âm lịch: Tết 2024 và 2025', () => {
  assert.deepEqual(solarToLunar(10, 2, 2024), { day: 1, month: 1, year: 2024, leap: false });
  assert.deepEqual(solarToLunar(29, 1, 2025), { day: 1, month: 1, year: 2025, leap: false });
  assert.equal(yearPillar(2024).canChi, 'Giáp Thìn');
  assert.equal(yearPillar(2025).canChi, 'Ất Tỵ');
});

test('can chi ngày: 2000-01-01 là Mậu Ngọ', () => {
  const dp = dayPillar(new Date(2000, 0, 1));
  assert.equal(dp.canChi, 'Mậu Ngọ');
  assert.deepEqual(xunKong(dp).branches, ['Tý', 'Sửu']);
});

test('can chi tháng và giờ', () => {
  const mp = monthPillar(new Date(2024, 1, 10));
  assert.equal(mp.canChi, 'Bính Dần');
  const hp = hourPillar(new Date(2024, 1, 10, 12));
  assert.equal(hp.branch, 'Ngọ');
  assert.equal(hp.canChi, 'Canh Ngọ');
});

test('bàn lục hào Càn: thế 6 ứng 3, lục thú theo ngày Mậu', () => {
  const cal = calFor('2000-01-01T10:00:00');
  const board = buildBoard(hexById(1), [], cal);
  assert.equal(board.lines.length, 6);
  assert.equal(board.shiLine.n, 6);
  assert.equal(board.yingLine.n, 3);
  assert.equal(board.lines[0].relative, 'Tử Tôn');
  assert.equal(board.lines[0].beast, 'Câu Trần');
  assert.equal(board.bianHex, null);
});

test('hào động 1 của Càn biến Thiên Phong Cấu', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const board = buildBoard(hexById(1), [1], cal);
  assert.ok(board.bianHex.name.includes('Cấu'));
  assert.equal(board.lines[0].bian.hexId, board.bianHex.id);
  assert.ok(board.lines[0].bian.relative);
  assert.deepEqual(flipBits([1, 1, 1, 1, 1, 1], [1]), [0, 1, 1, 1, 1, 1]);
});

test('phục thần chỉ gồm lục thân thiếu', () => {
  const cal = calFor('2026-11-30T08:00:00');
  for (const h of getStore().list) {
    const board = buildBoard(h, [], cal);
    const present = new Set(board.lines.map((l) => l.relative));
    for (const f of board.fushen) assert.ok(!present.has(f.relative));
    assert.ok(board.fushen.length <= 5);
  }
});

test('phương pháp cộng dãy 123 + 456 → Thủy Sơn Kiển, hào 3', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const r = analyze('cong-day-8', '123', '456', cal);
  assert.equal(r.main.hex.id, 39);
  assert.equal(r.main.moving.line, 3);
  assert.equal(r.main.moving.bian.id, hexByBinary(flipBits(hexById(39).bits, [3]).join('')).id);
  assert.equal(sumOf('123').toString(), '6');
  assert.equal(sumOf('456').toString(), '15');
});

test('Pythagore và độ dài', () => {
  assert.equal(letterSum('ABC').toString(), '6');
  assert.equal(letterSum('XYZ').toString(), '21');
  const cal = calFor('2026-11-30T08:00:00');
  const r = analyze('do-dai', 'abcdef', 'xy', cal);
  assert.equal(r.main.formula.upper, 6);
  assert.equal(r.main.formula.lower, 2);
  assert.equal(r.main.formula.line, 2);
});

test('Mai Hoa cộng giờ chi', () => {
  const cal = calFor('2026-11-30T12:00:00');
  assert.equal(cal.hour.branch, 'Ngọ');
  const r = analyze('mai-hoa', '1', '2', cal);
  assert.equal(r.main.formula.hour, 7);
  assert.equal(r.main.formula.upper, 8);
  assert.equal(r.main.formula.lower, 2);
});

test('C7 Leibniz: 6 số cuối 0336525312 → Cách 49 hào 6', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const r = analyze('leibniz', '0336525312', '', cal);
  assert.equal(r.sides[0].hex.id, 49);
  assert.equal(r.sides[0].bits, '101110');
  assert.equal(r.sides[0].moving.line, 6);
});

test('C3 ÷384: 383 → Thái 11 hào 5, 384 → Thái 11 hào 6', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const a = analyze('don-384', '383', '', cal);
  assert.equal(a.sides[0].hex.id, 11);
  assert.equal(a.sides[0].moving.line, 5);
  const b = analyze('don-384', '384', '', cal);
  assert.equal(b.sides[0].hex.id, 11);
  assert.equal(b.sides[0].moving.line, 6);
});

test('sáu cách chuẩn 2026 khớp dãy mẫu 0336525312', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const expected = {
    'tach-doi': 44, 'c2-nua-so': 46, 'don-384': 11,
    'ha-lac': 30, leibniz: 49, 'c8-mai-hoa': 20,
  };
  for (const [key, id] of Object.entries(expected)) {
    const r = analyze(key, '0336525312', '', cal);
    assert.equal(r.sides[0].hex.id, id, key);
    assert.equal(r.sides[0].moving.line, 6, key);
    assert.equal(r.main.hex.id, id, `${key} main`);
  }
  assert.equal(analyze('don-64', '0336525312', '', cal).sides[0].hex.id, 64);
  assert.equal(analyze('don-128', '0336525312', '', cal).sides[0].hex, null);
});

test('C1 tách đôi làm tròn xuống, C8 làm tròn: dãy 9 số khác nhau', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const c1 = analyze('tach-doi', '336525312', '', cal).sides[0];
  const c8 = analyze('c8-mai-hoa', '336525312', '', cal).sides[0];
  assert.equal(c1.self.a, '3365');
  assert.equal(c8.valueLabel.includes('33652'), true);
});

test('linh số: 4 số cuối, vòng 80, số 81 giữ lời 81', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const id = (s) => analyze('linh-so-80', s, '', cal).sides[0].linhso.id;
  assert.equal(id('1'), 1);
  assert.equal(id('13'), 13);
  assert.equal(id('80'), 80);
  assert.equal(id('81'), 81);
  assert.equal(id('82'), 2);
  assert.equal(id('161'), 81);
  assert.equal(id('4320'), 80);
  assert.equal(id('0000'), 80);
  assert.equal(id('0987654321'), 81);
  const r = analyze('linh-so-80', '0987654321', '', cal);
  assert.equal(r.sides[0].linhso.tail, '4321');
  assert.ok(r.sides[0].linhso.meaning.length > 0);
});

test('so sánh hai quẻ không lỗi và có verdict', () => {
  const cal = calFor('2026-11-30T08:00:00');
  const r = analyze('cong-day-8', '1234567890', '2027', cal);
  const cmp = compareResult(r);
  assert.ok(cmp.lines.length >= 2);
  assert.ok(cmp.verdict.length > 0);
  const tf = transformBetween(hexById(1), hexById(2));
  assert.equal(tf.label, 'Phản (bù) — mọi hào đối nghịch');
});

test('mọi phương pháp chạy được với dữ liệu mẫu', () => {
  const cal = calFor('2026-11-30T14:30:00');
  for (const m of METHODS) {
    const r = analyze(m.key, 'Long 2027', '1234567890', cal);
    assert.ok(r.method.key === m.key);
    if (m.kind === 'pair') assert.ok(r.main && r.main.hex, m.key);
    else assert.ok(r.sides.length >= 1, m.key);
    for (const s of r.sides) {
      if (s.hex) assert.ok(s.hex.name, m.key);
      if (s.moving) assert.ok(s.moving.line >= 1 && s.moving.line <= 6);
    }
  }
});

test('tách đôi dãy: 1234567890 → Sơn Thủy Mông, hào 3', () => {
  const cal = calFor('2026-11-30T14:30:00');
  const r = sequenceReading('1234567890', cal);
  assert.equal(r.main.hex.id, 4);
  assert.equal(r.main.moving.line, 3);
  assert.equal(r.main.formula.upper, 7);
  assert.equal(r.main.formula.lower, 6);
  assert.equal(r.main.formula.total, 45);
  assert.equal(r.main.moving.bian.id, 18);

  const pair = analyze('tach-doi', '1234567890', '2027', cal);
  assert.equal(pair.sides.length, 2);
  assert.equal(pair.sides[0].hex.id, 4);
  assert.ok(pair.sides[1].hex && pair.sides[1].self);
});

test('không có hào nào undefined khi lập bàn mọi quẻ', () => {
  const cal = calFor('2026-11-30T14:30:00');
  for (const h of getStore().list) {
    const board = buildBoard(h, [1, 4], cal);
    for (const l of board.lines) {
      assert.ok(l.relative && l.element && l.branch && l.beast && l.phase, `quẻ ${h.id} hào ${l.n}`);
      if (l.moving) assert.ok(l.bian && l.bian.relative && l.bian.branch);
    }
    assert.ok(board.bianHex);
  }
});

test('hình quẻ 6 hào đúng chiều', () => {
  assert.equal(bitsToVision([1, 0, 0, 1, 0, 1]).split('\n')[0], '———');
  assert.equal(bitsToVision([1, 0, 0, 1, 0, 1]).split('\n')[5], '———');
  assert.equal(elementRelation('Mộc', 'Hỏa').key, 'sinh');
});