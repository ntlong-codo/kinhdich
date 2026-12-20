import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { initStore, getStore, hexById } from '../assets/js/data.js';
import { TRIGRAMS } from '../assets/js/core.js';
import { yearPillar } from '../assets/js/calendar.js';
import {
  NAME_MODES, nameProfile, modeSum, trigramFromSum, hexMatrix, pairReading,
  personInfo, coupleRoles, marriageCell, phaseCell, caoLyEntry, relationFacts, napAmOf,
  SAVED_PAIR_LIMIT, savedPairEntry, sameSavedPair, upsertSavedPair, removeSavedPair, sanitizeSavedPairs,
} from '../assets/js/relation.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hexagrams = JSON.parse(readFileSync(join(root, 'data/hexagrams.json'), 'utf8'));
const lthg = JSON.parse(readFileSync(join(root, 'data/lthg.json'), 'utf8'));
const relation = JSON.parse(readFileSync(join(root, 'data/relation.json'), 'utf8'));
initStore({ hexagrams, lthg, source: 'test' });
const store = getStore();

test('relation.json: hợp đồng dữ liệu', () => {
  assert.equal(relation.caoLy.length, 120);
  assert.equal(Object.keys(relation.daiKy).length, 60);
  assert.equal(relation.tamThe.length, 5);
  assert.equal(relation.months.length, 12);
  for (const el of ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']) {
    assert.equal(relation.marriages[el].male.length, 12, el);
    assert.equal(relation.marriages[el].female.length, 12, el);
  }
  for (const g of ['male', 'female']) {
    assert.equal(Object.keys(relation.phases[g]).length, 12);
    for (const chi of Object.keys(relation.phases[g])) assert.equal(relation.phases[g][chi].length, 12);
  }
  assert.ok(relation.daiKy['Giáp Tý'].includes('ĐạI Kỵ'));
  assert.ok(relation.caoLy.every((x) => x.can && x.chi && x.title));
});

test('bốn cách đếm tên', () => {
  assert.equal(NAME_MODES.length, 4);
  const p = nameProfile('Đại');
  assert.deepEqual(
    { letters: p.letters, tones: p.tones, marks: p.marks, strokes: p.strokes, egypt: p.egypt },
    { letters: 3, tones: 1, marks: 0, strokes: 1, egypt: 14 },
  );
  assert.equal(modeSum('khong-dau', p), 3);
  assert.equal(modeSum('co-dau', p), 4);
  assert.equal(modeSum('dau-net', p), 5);
  assert.equal(modeSum('than-so', p), 14);
  const q = nameProfile('Ấn');
  assert.equal(q.letters, 2);
  assert.equal(q.tones, 1);
  assert.equal(q.marks, 1);
  assert.equal(modeSum('dau-net', q), 4);
});

test('tổng tên → quái: dư 8 thành 8, dư 0 thành 8', () => {
  assert.equal(trigramFromSum(15), 7);
  assert.equal(trigramFromSum(14), 6);
  assert.equal(trigramFromSum(8), 8);
  assert.equal(trigramFromSum(16), 8);
  assert.equal(trigramFromSum(9), 1);
  assert.equal(trigramFromSum(0), 8);
});

test('ma trận 8×8 khớp 64 quẻ', () => {
  const m = hexMatrix(store);
  for (let noi = 1; noi <= 8; noi++) {
    for (let ngoai = 1; ngoai <= 8; ngoai++) {
      const h = m[noi][ngoai];
      assert.ok(h, `${noi}/${ngoai}`);
      assert.equal(h.noi, noi);
      assert.equal(h.ngoai, ngoai);
      assert.equal(h.binary, TRIGRAMS[noi].bits + TRIGRAMS[ngoai].bits);
    }
  }
});

test('pairReading: hai quẻ song song và hào động chung', () => {
  const pair = pairReading('An', 'Bình', 'khong-dau', store);
  assert.equal(pair.sumA, 2);
  assert.equal(pair.sumB, 4);
  assert.equal(pair.triA, 2);
  assert.equal(pair.triB, 4);
  assert.equal(pair.moving, 6);
  assert.equal(pair.hexA.id, hexMatrix(store)[2][4].id);
  assert.equal(pair.hexB.id, hexMatrix(store)[4][2].id);
  assert.ok(pair.bianA && pair.bianB);
  assert.equal(pair.bianA.bits[pair.moving - 1], pair.hexA.bits[pair.moving - 1] ? 0 : 1);
});

test('pairReading: động chia hết cho 6 thành hào 6', () => {
  const pair = pairReading('An', 'Bình', 'khong-dau', store);
  assert.equal((pair.sumA + pair.sumB) % 6, 0);
  assert.equal(pair.moving, 6);
});

test('nhân thân: nạp âm và vai chồng/vợ', () => {
  const yp = yearPillar(1984).canChi;
  assert.equal(yp, 'Giáp Tý');
  const A = personInfo(store, { name: 'A', gender: 'male', canChi: yp, lunar: { month: 1 } });
  assert.equal(A.stem, 'Giáp');
  assert.equal(A.branch, 'Tý');
  assert.equal(A.element, 'Kim');
  assert.ok(A.napAm);
  const B = personInfo(store, { name: 'B', gender: 'female', canChi: 'Ất Sửu', lunar: { month: 6 } });
  assert.deepEqual(coupleRoles(B, A), { chong: A, vo: B });
  assert.deepEqual(coupleRoles(A, B), { chong: A, vo: B });
});

test('3 đời vợ/chồng và tháng phá sự nghiệp', () => {
  const A = personInfo(store, { name: 'A', gender: 'male', canChi: 'Giáp Tý', lunar: { month: 1 } });
  const B = personInfo(store, { name: 'B', gender: 'female', canChi: 'Giáp Tý', lunar: { month: 1 } });
  assert.equal(marriageCell(relation, A), relation.marriages.Kim.male[0]);
  assert.equal(marriageCell(relation, B), relation.marriages.Kim.female[0]);
  assert.equal(phaseCell(relation, A), relation.phases.male['Tý'][0] || '');
  assert.equal(phaseCell(relation, B), relation.phases.female['Tý'][0] || '');
  assert.equal(marriageCell(relation, personInfo(store, { name: 'C', gender: 'male', canChi: 'Giáp Tý', lunar: null })), '');
  assert.equal(phaseCell(relation, personInfo(store, { name: 'C', gender: 'male', canChi: '', lunar: null })), '');
});

test('ngũ hành nạp âm không dấu được chuẩn hoá để tra bảng', () => {
  const B = personInfo(store, { name: 'B', gender: 'female', canChi: 'Canh Ngọ', lunar: { month: 7 } });
  assert.equal(B.element, 'Thổ');
  assert.ok(B.napAm.startsWith('Đất'));
  assert.equal(marriageCell(relation, B), relation.marriages['Thổ'].female[6]);
  assert.ok(marriageCell(relation, B));
});

test('tra hoa giáp: can chi, nạp âm, vòng 60, xung khắc', () => {
  assert.equal(yearPillar(2026).canChi, 'Bính Ngọ');
  assert.equal(yearPillar(1984).canChi, 'Giáp Tý');
  const e = napAmOf(store, 'Giáp Tý');
  assert.equal(e.element, 'Kim');
  assert.equal(e.napAm, 'Vàng trong biển (Kim)');
  assert.ok(e.xungKhac.includes('Mậu Ngọ'));
  assert.equal(yearPillar(1984).index, 0);
  assert.equal(napAmOf(store, 'Không Có'), null);
});

test('Cao Ly Đầu Hình: tra theo can chồng + chi vợ', () => {
  const A = personInfo(store, { name: 'A', gender: 'male', canChi: 'Giáp Tý', lunar: { month: 1 } });
  const B = personInfo(store, { name: 'B', gender: 'female', canChi: 'Bính Dần', lunar: { month: 3 } });
  const e = caoLyEntry(relation, A, B);
  assert.ok(e);
  assert.equal(e.can, 'Giáp');
  assert.equal(e.chi, 'Dần');
  assert.equal(caoLyEntry(relation, personInfo(store, { name: 'X', gender: 'male', canChi: '', lunar: null }), B), null);
});

test('relationFacts: ghép đủ khối hôn nhân', () => {
  const A = personInfo(store, { name: 'A', gender: 'male', canChi: 'Giáp Tý', lunar: { month: 1 } });
  const B = personInfo(store, { name: 'B', gender: 'female', canChi: 'Bính Dần', lunar: { month: 3 } });
  const f = relationFacts({ A, B, relation });
  assert.equal(f.chong, A);
  assert.equal(f.vo, B);
  assert.equal(f.people.length, 2);
  assert.ok(f.people[0].marriage);
  assert.ok(f.people[0].daiKy);
  assert.ok(f.caoLy);
  assert.equal(f.tamThe.length, 5);
  const none = relationFacts({
    A: personInfo(store, { name: 'A', gender: 'male', canChi: '', lunar: null }),
    B: personInfo(store, { name: 'B', gender: 'female', canChi: '', lunar: null }),
    relation,
  });
  assert.equal(none.caoLy, null);
  assert.equal(none.people[0].marriage, '');
});

test('lưu cặp đôi: làm sạch, chống trùng, cập nhật, giới hạn 30', () => {
  const e = savedPairEntry({ a: { name: '  An ', gender: 'x', date: '1990-01-01' }, b: { name: 'Bình', gender: 'female', date: '' }, mode: 'bogus', topicIndex: 'nope' }, 1000);
  assert.deepEqual(e.a, { name: 'An', gender: 'male', date: '1990-01-01' });
  assert.deepEqual(e.b, { name: 'Bình', gender: 'female', date: '' });
  assert.equal(e.mode, 'khong-dau');
  assert.equal(e.topicIndex, -1);
  assert.equal(e.at, 1000);

  const first = savedPairEntry({ a: { name: 'An', gender: 'male', date: '1990-01-01' }, b: { name: 'Bình', gender: 'female', date: '' }, mode: 'co-dau', topicIndex: 24 }, 2000);
  let list = [];
  let r = upsertSavedPair(list, first);
  assert.equal(r.updated, false);
  assert.equal(r.list.length, 1);
  list = r.list;

  const sameAgain = savedPairEntry({ a: { name: 'An', gender: 'male', date: '1990-01-01' }, b: { name: 'Bình', gender: 'female', date: '' }, mode: 'than-so', topicIndex: 3 }, 3000);
  r = upsertSavedPair(list, sameAgain);
  assert.equal(r.updated, true);
  assert.equal(r.list.length, 1);
  assert.equal(r.list[0].mode, 'than-so');
  assert.equal(r.list[0].topicIndex, 3);
  list = r.list;

  const other = savedPairEntry({ a: { name: 'Chi', gender: 'female', date: '' }, b: { name: 'Dũng', gender: 'male', date: '1985-05-05' }, mode: 'dau-net', topicIndex: -1 }, 4000);
  r = upsertSavedPair(list, other);
  assert.equal(r.updated, false);
  assert.equal(r.list.length, 2);
  assert.equal(r.list[0].b.name, 'Dũng');
  list = r.list;
  assert.equal(sameSavedPair(list[0], list[1]), false);

  assert.equal(removeSavedPair(list, 0).length, 1);
  assert.equal(removeSavedPair(list, 9).length, 2);
  assert.equal(removeSavedPair(list, -1).length, 2);

  const many = [];
  for (let i = 0; i < 35; i++) {
    const item = savedPairEntry({ a: { name: `A${i}`, gender: 'male', date: '' }, b: { name: `B${i}`, gender: 'female', date: '' }, mode: 'khong-dau' }, i);
    many.push(item);
  }
  const acc = [];
  let accList = [];
  for (const item of many) {
    accList = upsertSavedPair(accList, item).list;
    acc.push(accList.length);
  }
  assert.equal(accList.length, SAVED_PAIR_LIMIT);
  assert.equal(accList[0].a.name, 'A34');

  const clean = sanitizeSavedPairs([
    null, {}, { a: { name: '' }, b: { name: 'X' } },
    { a: { name: ' An ', gender: 'male', date: '1990-01-01' }, b: { name: 'Bình', gender: 'female', date: '' }, mode: 'than-so', topicIndex: 5, at: 777 },
    'rác',
  ]);
  assert.equal(clean.length, 1);
  assert.equal(clean[0].a.name, 'An');
  assert.equal(clean[0].mode, 'than-so');
  assert.equal(clean[0].topicIndex, 5);
  assert.equal(clean[0].at, 777);
  assert.deepEqual(sanitizeSavedPairs('không phải mảng'), []);
});
