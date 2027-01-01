import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initStore } from '../assets/js/data.js';
import { dm384Edge } from '../assets/js/matrix384.js';
import {
  dm384Automorphisms,
  dm384BlockCoordinate,
  dm384GridLaw,
  dm384PalaceChain,
  dm384PalaceOf,
  dm384ParallelEdge,
  dm384Parity,
  dm384TrigramGroup,
  hammingDistance,
} from '../assets/js/structure384.js';

const list = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8')).list;
initStore({ hexagrams: list });
const by = Object.fromEntries(list.map((h) => [h.id, h]));

test('京房 bát cung: chuỗi 8 quẻ là 6 cạnh 384 thật + 1 bước 3 bit', () => {
  for (let code = 1; code <= 8; code += 1) {
    const chain = dm384PalaceChain(code);
    assert.equal(chain.stages.length, 8, `cung ${code} phải có 8 bậc`);
    assert.deepEqual(chain.steps, [1, 1, 1, 1, 1, 1, 3]);
    assert.equal(chain.realEdges, 6);
    assert.equal(chain.totalEdges, 7);
    assert.deepEqual(chain.stages.map((s) => s.distanceFromRoot), [0, 1, 2, 3, 4, 5, 4, 1]);
  }
});

test('Số Thế = khoảng cách Hamming tới quẻ thuần, đúng cho 5 bậc thế + Du hồn', () => {
  for (let code = 1; code <= 8; code += 1) {
    const chain = dm384PalaceChain(code);
    for (const stage of chain.stages) {
      const exempt = stage.type === 'Thuần' || stage.type === 'Quy hồn';
      if (exempt) {
        assert.equal(stage.shiMatchesDistance, false, `${stage.type} không theo quy luật`);
      } else {
        assert.equal(stage.shiMatchesDistance, true, `${stage.type}: shi ${stage.shi} vs dist ${stage.distanceFromRoot}`);
        assert.equal(stage.changingLine, stage.distanceFromRoot);
      }
    }
    const quyHon = chain.stages.find((s) => s.type === 'Quy hồn');
    assert.equal(quyHon.distanceFromRoot, 1);
    assert.equal(quyHon.shi, 3);
  }
});

test('错 (complement) là tự đẳng cấu duy nhất của đồ thị hào động', () => {
  const auto = dm384Automorphisms();
  assert.equal(auto.complement.isAutomorphism, true);
  assert.equal(auto.complement.holds, 384);
  assert.equal(auto.complement.checked, 384);
  assert.equal(auto.mirror.isAutomorphism, false);
  assert.equal(auto.mirror.holds, 128);
  for (const key of ['reverse', 'opposite', 'nuclear', 'anti']) {
    assert.equal(auto[key].isAutomorphism, false, `${key} không được bảo toàn`);
  }
});

test('Lưới khối 8×8 của Ma Trận 384 là nhóm chu trình Z8', () => {
  const g = dm384TrigramGroup();
  assert.equal(g.outerOrdered, true);
  assert.equal(g.identity, 1);
  assert.equal(g.generator, 2);
  assert.equal(g.symmetric, true);
  assert.equal(g.assocFail, 0);
  assert.equal(g.isCyclic, true);
  assert.deepEqual(g.orders, { 1: 1, 2: 8, 3: 4, 4: 8, 5: 8, 6: 4, 7: 8, 8: 2 });
  assert.deepEqual(g.pow, [1, 2, 3, 4, 8, 7, 6, 5]);
});

test('Luật toạ độ khối khớp 64/64 và không hào nào là tịnh tiến Z8', () => {
  const law = dm384GridLaw();
  assert.equal(law.matched, 64);
  assert.equal(law.ok, true);
  const expected = { 1: [1, 3, 5, 7], 2: [2, 6], 3: [1, 7], 4: [1, 3, 5, 7], 5: [2, 6], 6: [1, 7] };
  for (const line of [1, 2, 3, 4, 5, 6]) {
    assert.deepEqual(law.perLine[line].shifts, expected[line]);
    assert.equal(law.perLine[line].isTranslation, false);
    assert.equal(law.perLine[line].trigram, line <= 3 ? 'noi' : 'ngoai');
  }
});

test('Toạ độ một khối: Càn hàng 0 cột 0, Cấu hàng 0 cột 5', () => {
  const can = dm384BlockCoordinate(1);
  assert.deepEqual([can.row, can.col, can.blockIndex, can.lotStart], [0, 0, 1, 1]);
  assert.equal(can.lawHolds, true);
  const cau = dm384BlockCoordinate(44);
  assert.equal(cau.blockIndex, 5);
  assert.deepEqual([cau.row, cau.col], [0, 4]);
  assert.equal(cau.lawHolds, true);
});

test('Cạnh song song qua 错: cùng hào, đích là quẻ 错 của đích', () => {
  for (const h of list) {
    for (const line of [1, 4]) {
      const p = dm384ParallelEdge(h.id, line);
      assert.ok(p, `quẻ ${h.id} phải có quẻ 错`);
      assert.equal(p.edge.line, line);
      assert.equal(p.edge.sourceHexId, h.transforms.complement);
      assert.equal(p.edge.targetHexId, by[by[h.bian[line - 1]].transforms.complement].id);
      assert.equal(p.sameLine, true);
      assert.equal(hammingDistance(by[h.id], by[h.transforms.complement]), 6);
      assert.equal(hammingDistance(by[p.mirrorOf.targetHexId], by[p.edge.targetHexId]), 6);
    }
  }
});

test('dm384PalaceOf + parity: H1 thuộc cung Càn bậc Thuần, 6 dương', () => {
  const palace = dm384PalaceOf(1);
  assert.equal(palace.stage.type, 'Thuần');
  assert.equal(palace.index, 0);
  assert.equal(dm384Parity(1).parity, 'even');
  assert.equal(dm384Parity(44).yangCount, 5);
  const edge = dm384Edge(1, 1);
  assert.equal(dm384Parity(edge.sourceHexId).parity !== dm384Parity(edge.targetHexId).parity, true);
});
