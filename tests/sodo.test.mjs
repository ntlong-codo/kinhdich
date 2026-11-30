import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { initStore, getStore, hexById, hexByBits } from '../assets/js/data.js';
import { flipBits } from '../assets/js/core.js';
import { calendarInfo } from '../assets/js/calendar.js';
import { buildBoard } from '../assets/js/liuyao.js';
import { relationTargets, movingRule, LINE_NAMES, YONG } from '../assets/js/sodo.js';
import { sodoHTML, lineCompareHTML } from '../assets/js/render.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hexagrams = JSON.parse(readFileSync(join(root, 'data/hexagrams.json'), 'utf8'));
const linhso = JSON.parse(readFileSync(join(root, 'data/linhso.json'), 'utf8'));
const lthg = JSON.parse(readFileSync(join(root, 'data/lthg.json'), 'utf8'));
initStore({ hexagrams, linhso, lthg, source: 'test' });

const allSubsets = () => {
  const out = [];
  for (let mask = 0; mask < 64; mask++) {
    out.push([1, 2, 3, 4, 5, 6].filter((n) => mask & (1 << (n - 1))));
  }
  return out;
};

test('sơ đồ: đối ứng, gương, tổng khớp transforms của 64 quẻ', () => {
  for (const h of getStore().list) {
    const rels = Object.fromEntries(relationTargets(h, []).map((r) => [r.key, r]));
    assert.equal(rels.bian.target, null, `quẻ ${h.id} không có hào động`);
    for (const key of ['opposite', 'mirror', 'reverse', 'complement', 'nuclear', 'anti']) {
      assert.ok(rels[key].target, `quẻ ${h.id} thiếu ${key}`);
      assert.equal(rels[key].target.id, h.transforms[key], `quẻ ${h.id} ${key}`);
      const expectedDiff = h.bits.reduce((n, bit, i) => n + (bit !== rels[key].target.bits[i] ? 1 : 0), 0);
      assert.equal(rels[key].diff, expectedDiff, `quẻ ${h.id} ${key} số hào khác`);
    }
  }
});

test('sơ đồ: chu kỳ +32/+16/+8/+4/+2/+1 khớp transforms và công thức', () => {
  const offs = { evolution: 32, regression: 16, resonance: 8, conflict: 4, balance: 2, cycleNext: 1 };
  for (const h of getStore().list) {
    const rels = Object.fromEntries(relationTargets(h, []).map((r) => [r.key, r]));
    for (const [key, off] of Object.entries(offs)) {
      assert.ok(rels[key].target, `quẻ ${h.id} thiếu ${key}`);
      assert.equal(rels[key].target.id, ((h.id - 1 + off) % 64) + 1, `quẻ ${h.id} ${key}`);
      assert.equal(rels[key].target.id, h.transforms[key], `quẻ ${h.id} ${key} DM64`);
      assert.equal(rels[key].self, false, `quẻ ${h.id} ${key} không thể tự trùng`);
    }
  }
});

test('sơ đồ: quẻ biến lật đúng hào động', () => {
  for (const h of getStore().list) {
    for (const lines of [[1], [3], [1, 3, 6], [1, 2, 3, 4, 5]]) {
      const rel = relationTargets(h, lines).find((r) => r.key === 'bian');
      const expected = hexByBits(flipBits(h.bits, lines));
      assert.equal(rel.target.id, expected.id, `quẻ ${h.id} động ${lines.join(',')}`);
      assert.equal(rel.diff, lines.length);
    }
  }
});

test('sơ đồ: quẻ 4 động hào 3 biến quẻ 18', () => {
  const rel = relationTargets(hexById(4), [3]).find((r) => r.key === 'bian');
  assert.equal(rel.target.id, 18);
  assert.equal(rel.self, false);
});

test('quy tắc Chu Hy: không động đọc thoán từ quẻ chủ', () => {
  const rule = movingRule(hexById(4), []);
  assert.equal(rule.n, 0);
  assert.equal(rule.bian, null);
  assert.deepEqual(rule.refs, [{ kind: 'tuan', side: 'main', role: 'chu' }]);
});

test('quy tắc Chu Hy: một động đọc hào đó', () => {
  const rule = movingRule(hexById(4), [3]);
  assert.equal(rule.n, 1);
  assert.equal(rule.bian.id, 18);
  assert.deepEqual(rule.refs, [{ kind: 'line', side: 'main', line: 3, role: 'chu' }]);
});

test('quy tắc Chu Hy: hai động lấy hào trên làm chủ', () => {
  const rule = movingRule(hexById(4), [5, 2]);
  assert.deepEqual(rule.refs, [
    { kind: 'line', side: 'main', line: 2, role: 'tham-khao' },
    { kind: 'line', side: 'main', line: 5, role: 'chu' },
  ]);
});

test('quy tắc Chu Hy: ba động đọc thoán chủ và thoán biến', () => {
  const rule = movingRule(hexById(4), [5, 1, 3]);
  assert.deepEqual(rule.refs, [
    { kind: 'tuan', side: 'main', role: 'chu' },
    { kind: 'tuan', side: 'bian', role: 'tham-khao' },
  ]);
});

test('quy tắc Chu Hy: bốn động lấy hai hào tĩnh quẻ biến, hào dưới chủ', () => {
  const rule = movingRule(hexById(4), [1, 2, 4, 6]);
  assert.deepEqual(rule.staticLines, [3, 5]);
  assert.deepEqual(rule.refs, [
    { kind: 'line', side: 'bian', line: 3, role: 'chu' },
    { kind: 'line', side: 'bian', line: 5, role: 'tham-khao' },
  ]);
});

test('quy tắc Chu Hy: năm động đọc hào tĩnh duy nhất quẻ biến', () => {
  const rule = movingRule(hexById(4), [1, 2, 3, 4, 6]);
  assert.deepEqual(rule.staticLines, [5]);
  assert.deepEqual(rule.refs, [{ kind: 'line', side: 'bian', line: 5, role: 'chu' }]);
});

test('quy tắc Chu Hy: sáu động dùng Dụng cửu/lục cho Càn Khôn', () => {
  const can = movingRule(hexById(1), [6, 5, 4, 3, 2, 1]);
  assert.equal(can.yong.hexId, 1);
  assert.ok(can.title.includes('Dụng cửu'));
  assert.deepEqual(can.refs, [{ kind: 'yong', hexId: 1, role: 'chu' }]);

  const kun = movingRule(hexById(2), [1, 2, 3, 4, 5, 6]);
  assert.equal(kun.yong.hexId, 2);
  assert.ok(kun.title.includes('Dụng lục'));

  const other = movingRule(hexById(4), [1, 2, 3, 4, 5, 6]);
  assert.equal(other.yong, null);
  assert.deepEqual(other.refs, [{ kind: 'tuan', side: 'bian', role: 'chu' }]);
  assert.ok(other.bian);
});

test('quy tắc Chu Hy: chuẩn hoá hào động trùng và ngoài phạm vi', () => {
  const rule = movingRule(hexById(4), [3, 3, 0, 9]);
  assert.deepEqual(rule.moving, [3]);
  assert.equal(rule.n, 1);
  assert.deepEqual(rule.refs, [{ kind: 'line', side: 'main', line: 3, role: 'chu' }]);
});

test('quy tắc Chu Hy: mọi tổ hợp 64 quẻ × 64 kiểu động đều có đúng một chủ', () => {
  for (const h of getStore().list) {
    for (const lines of allSubsets()) {
      const rule = movingRule(h, lines);
      assert.equal(rule.n, lines.length, `quẻ ${h.id} động ${lines.join(',')}`);
      assert.equal(rule.refs.filter((r) => r.role === 'chu').length, 1, `quẻ ${h.id} động ${lines.join(',')}`);
      if (lines.length) {
        assert.ok(rule.bian, `quẻ ${h.id} động ${lines.join(',')} thiếu quẻ biến`);
        assert.equal(rule.bian.id, hexByBits(flipBits(h.bits, lines)).id);
      } else {
        assert.equal(rule.bian, null);
      }
      for (const ref of rule.refs) {
        assert.ok(['tuan', 'line', 'yong'].includes(ref.kind));
        assert.ok(['chu', 'tham-khao'].includes(ref.role));
        if (ref.kind === 'line') {
          assert.ok(ref.line >= 1 && ref.line <= 6);
          assert.ok(['main', 'bian'].includes(ref.side));
        }
        if (ref.kind === 'tuan') assert.ok(['main', 'bian'].includes(ref.side));
      }
    }
  }
});

test('tên hào và Dụng cửu/lục', () => {
  assert.deepEqual(LINE_NAMES.slice(1), ['Sơ', 'Nhị', 'Tam', 'Tứ', 'Ngũ', 'Thượng']);
  assert.ok(YONG[1].original.includes('群龍無首'));
  assert.ok(YONG[2].original.includes('永貞'));
  assert.ok(YONG[1].meaning.length > 0 && YONG[2].meaning.length > 0);
});

test('sơ đồ: mỗi nút đều vẽ hình quẻ, kể cả 9 phép phụ', () => {
  const h = hexById(4);
  const cal = calendarInfo(new Date('2026-11-30T10:00:00'));
  const moving = [3];
  const rule = movingRule(h, moving);
  const rels = relationTargets(h, moving);
  const board = buildBoard(h, moving, cal);
  const bianBoard = rule.bian ? buildBoard(rule.bian, [], cal) : null;
  const html = sodoHTML({ hex: h, moving, cal, dateStr: '', board, bianBoard, rule, rels, pending: true });
  const withTarget = rels.filter((r) => r.target);
  assert.equal((html.match(/class="hex-figure/g) || []).length, 1 + withTarget.length);
  assert.equal((html.match(/class="sodo-more-row/g) || []).length, rels.filter((r) => r.group === 'more' && r.target).length);
});

test('bảng sáu hào chủ ↔ biến: đủ 6 hào, đánh dấu hào động', () => {
  const h = hexById(4);
  const cal = calendarInfo(new Date('2026-11-30T10:00:00'));
  const html = lineCompareHTML(h, [3], cal);
  assert.ok(html.includes('Sáu hào chủ ↔ biến'));
  assert.equal((html.match(/<tr /g) || []).length, 6);
  assert.equal((html.match(/moving-row/g) || []).length, 1);
  assert.ok(html.includes('Quẻ biến'));

  const still = lineCompareHTML(h, [], cal);
  assert.ok(still.includes('Quẻ tĩnh'));
  assert.ok(!still.includes('compare-board'));
});
