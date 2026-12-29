import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initStore } from '../assets/js/data.js';
import {
  DM384_ORDER,
  dm384CellFromLot,
  dm384ExplicitAxes,
  dm384Edge,
  dm384Lot,
  dm384LotInfo,
  dm384Neighbors,
  dm384Read,
} from '../assets/js/matrix384.js';

const list = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8')).list;
initStore({ hexagrams: list });

const LINES = [1, 2, 3, 4, 5, 6];
const allEdges = [];
for (const hex of list) {
  for (const line of LINES) allEdges.push(dm384Edge(hex.id, line));
}

test('DM384_ORDER: đủ 64 quẻ Văn Vương, không trùng', () => {
  assert.equal(DM384_ORDER.length, 64);
  assert.deepEqual([...DM384_ORDER].sort((a, b) => a - b), Array.from({ length: 64 }, (_, i) => i + 1));
});

test('Ma Trận 384: ánh xạ ô tới lui đúng và đủ 384 lá', () => {
  const sourceLots = allEdges.map((e) => e.sourceLot).sort((a, b) => a - b);
  const targetLots = allEdges.map((e) => e.targetLot).sort((a, b) => a - b);
  assert.deepEqual(sourceLots, Array.from({ length: 384 }, (_, i) => i + 1));
  assert.deepEqual(targetLots, Array.from({ length: 384 }, (_, i) => i + 1));
  for (let lot = 1; lot <= 384; lot += 1) {
    const cell = dm384CellFromLot(lot);
    assert.equal(dm384Lot(cell.hexId, cell.line), lot);
  }
});

test('Ma Trận 384: mỗi cạnh lật đúng 1 bit, giữ hào và có cạnh ngược', () => {
  for (const e of allEdges) {
    assert.equal(e.hammingDistance, 1);
    assert.deepEqual(e.changedLines, [e.line]);
    assert.equal(e.sourceHex.bian[e.line - 1], e.targetHexId);
    assert.equal(e.reciprocal, true);
    assert.notEqual(e.sourceLot, e.targetLot);

    const back = dm384Edge(e.targetHexId, e.line);
    assert.equal(back.targetHexId, e.sourceHexId);
    assert.equal(back.sourceLot, e.targetLot);
    assert.equal(back.targetLot, e.sourceLot);

    for (const row of e.lineCompare) {
      assert.equal(row.bitChanged, row.line === e.line);
      assert.ok(row.lotChanged);
      assert.equal(row.kind, row.bitChanged ? 'edge' : 'context');
    }
  }
});

test('Ví dụ Càn: hào động cho đúng cặp Lá Ma Trận 384', () => {
  const e = dm384Edge(1, 1);
  assert.equal(e.sourceLot, 1);
  assert.equal(e.targetLot, 25);
  assert.equal(e.targetHexId, 44);
  assert.equal(e.lineCompare[0].sourceBit, 1);
  assert.equal(e.lineCompare[0].targetBit, 0);
  assert.equal(e.lineCompare[1].bitChanged, false);
  assert.equal(e.lineCompare[1].sourceLot, 2);
  assert.equal(e.lineCompare[1].targetLot, 26);

  const edges = dm384Neighbors(1);
  assert.deepEqual(edges.map((x) => x.targetHexId), [44, 13, 10, 9, 14, 43]);
  assert.deepEqual(edges.map((x) => x.targetLot), [25, 14, 9, 202, 131, 78]);
});

test('Parse trục Lạc Thư: nhận dạng cả dạng có gạch lẫn dạng số liền', () => {
  const axes = dm384ExplicitAxes('Trục 168, trục 1-6-8, trục 3-4-8, trục 3-5-9');
  const byKey = Object.fromEntries(axes.map((a) => [a.key, a]));
  assert.equal(byKey['1-6-8'].count, 2);
  assert.equal(byKey['1-6-8'].canonical, true);
  assert.equal(byKey['3-4-8'].canonical, true);
  assert.equal(byKey['3-5-9'].canonical, false);

  const spread = dm384ExplicitAxes('Quẻ 25, tự vận động trục thổ duy nhất 2-5-8. Số 2 thuộc Hôn nhân.');
  assert.deepEqual(spread.map((a) => a.key), ['2-5-8']);
  assert.equal(spread[0].canonical, true);

  assert.deepEqual(dm384ExplicitAxes('Bước ma trận phải là 1-2-3, dạng khác 2-3-1 đều nghịch.'), []);
});

test('Thông tin Lá 384: chữ số, số 0, và trục trong matrix text', () => {
  const info = dm384LotInfo(25, 'Ma trận tự thân kết trục 2-4-9.');
  assert.equal(info.hexId, 44);
  assert.equal(info.line, 1);
  assert.deepEqual(info.digits, [2, 5]);
  assert.deepEqual(info.digitInfo.map((d) => d.key), ['khon', 'trung-cung']);
  assert.equal(info.oddCount, 1);
  assert.equal(info.evenCount, 1);
  assert.equal(info.zeroCount, 0);
  assert.equal(info.explicitAxes[0].key, '2-4-9');

  const ten = dm384LotInfo(10);
  assert.deepEqual(ten.digits, [1, 0]);
  assert.equal(ten.zeroCount, 1);
  assert.equal(ten.evenCount, 0);
  assert.equal(ten.hasZero, true);
});

test('dm384Read: gộp cạnh, ngữ cảnh, so sánh chữ số và trục chung', () => {
  const r = dm384Read(1, 1, {
    sourceMatrix: 'Quẻ 1, bước ma trận khởi đầu.',
    targetMatrix: 'Quẻ 25, tự thân kết trục 1-6-8.',
  });
  assert.equal(r.edge.sourceLot, 1);
  assert.equal(r.edge.targetLot, 25);
  assert.deepEqual(r.sourceLotInfo.digits, [1]);
  assert.deepEqual(r.targetLotInfo.digits, [2, 5]);
  assert.equal(r.targetLotInfo.explicitAxes[0].key, '1-6-8');
  assert.deepEqual(r.digitCompare.removed, [{ digit: 1, count: 1 }]);
  assert.deepEqual(r.digitCompare.added, [{ digit: 2, count: 1 }, { digit: 5, count: 1 }]);
  assert.equal(r.sharedExplicitAxes.length, 0);
});
