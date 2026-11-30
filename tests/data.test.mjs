import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const dataUrl = new URL('../data/', import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, dataUrl), 'utf8'));

const hexagrams = read('hexagrams.json');
const texts = read('texts.json');
const topics = read('topics.json');
const linhso = read('linhso.json');
const lthg = read('lthg.json');

test('hexagrams.json: 64 quẻ duy nhất, có lục hào và biến quẻ', () => {
  assert.equal(hexagrams.list.length, 64);
  const bins = new Set(hexagrams.list.map((h) => h.binary));
  assert.equal(bins.size, 64);
  for (const h of hexagrams.list) {
    assert.match(h.binary, /^[01]{6}$/);
    assert.equal(h.bits.length, 6);
    assert.deepEqual(h.bits.map(String).join(''), h.binary);
    assert.ok(h.palace && h.palace.shi >= 1 && h.palace.shi <= 6);
    assert.ok(h.palace.ying >= 1 && h.palace.ying <= 6);
    assert.ok(h.brief && h.brief.short, `quẻ ${h.id} thiếu tên ngắn`);
    assert.equal(h.bian.length, 6);
    for (const id of h.bian) assert.ok(hexagrams.list.some((x) => x.id === id));
    for (const id of Object.values(h.transforms)) {
      if (id != null) assert.ok(hexagrams.list.some((x) => x.id === id), `transform trỏ tới quẻ ${id}`);
    }
    for (const key of ['complement', 'reverse', 'mirror', 'opposite', 'nuclear', 'anti', 'evolution', 'regression', 'resonance', 'conflict', 'balance', 'cycleNext']) {
      assert.ok(h.transforms[key], `quẻ ${h.id} thiếu transform ${key}`);
    }
  }
});

test('texts.json: đủ 64 mục, có nghĩa và thoán', () => {
  const keys = Object.keys(texts);
  assert.equal(keys.length, 64);
  for (let id = 1; id <= 64; id++) {
    const t = texts[String(id)];
    assert.ok(t, `thiếu văn bản quẻ ${id}`);
    assert.ok(t.meaning || t.meaning2, `quẻ ${id} thiếu nghĩa`);
    assert.ok(t.thoan || t.image, `quẻ ${id} thiếu thoán/tượng`);
  }
});

test('topics.json: chủ đề có nhãn và văn bản cho quẻ', () => {
  assert.ok(topics.length >= 40, `chỉ có ${topics.length} chủ đề`);
  let total = 0;
  for (const t of topics) {
    assert.ok(t.key && t.label);
    assert.ok(t.texts && Object.keys(t.texts).length > 0, `chủ đề ${t.label} rỗng`);
    total += Object.keys(t.texts).length;
  }
  assert.ok(total > 2000, `tổng văn bản chủ đề chỉ có ${total}`);
  assert.ok(topics.some((t) => t.texts['1']), 'không chủ đề nào có quẻ 1');
});

test('lines: 384 hào, mỗi quẻ đủ 6 hào', () => {
  let total = 0;
  for (let id = 1; id <= 64; id++) {
    const perHex = JSON.parse(fs.readFileSync(new URL(`lines/${id}.json`, dataUrl), 'utf8'));
    assert.equal(Object.keys(perHex).length, 6, `quẻ ${id} không đủ 6 hào`);
    total += Object.keys(perHex).length;
    for (let ln = 1; ln <= 6; ln++) {
      const obj = perHex[String(ln)];
      assert.ok(obj.original || obj.meaning, `quẻ ${id} hào ${ln} thiếu lời hào`);
      for (const k of ['brief', 'full', 'forecast', 'source']) {
        assert.ok(obj[k], `quẻ ${id} hào ${ln} thiếu ${k} (cột DM384)`);
      }
    }
  }
  assert.equal(total, 384);
});

test('linhso.json: 81 số liên tiếp', () => {
  assert.equal(linhso.length, 81);
  linhso.forEach((x, i) => assert.equal(Number(x.id), i + 1));
});

test('lthg.json: 60 hoa giáp', () => {
  assert.equal(lthg.length, 60);
  for (const x of lthg) {
    assert.ok(x.canChi && x.element);
  }
});