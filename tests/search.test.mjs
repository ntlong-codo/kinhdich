import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  fold, foldWithMap, tokensOf, prepareSearch, runSearch, makeSnippet, highlightHTML,
} from '../assets/js/search.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hexIndex = JSON.parse(readFileSync(join(root, 'data/search.json'), 'utf8'));
const lineIndex = {
  lines: [
    ...JSON.parse(readFileSync(join(root, 'data/search-lines-1.json'), 'utf8')).lines,
    ...JSON.parse(readFileSync(join(root, 'data/search-lines-2.json'), 'utf8')).lines,
  ],
};
const prepared = prepareSearch({ hexIndex, lineIndex });

test('chỉ mục tìm kiếm: hợp đồng dữ liệu', () => {
  assert.equal(hexIndex.hex.length, 64);
  assert.ok(hexIndex.topics.length >= 2000, `chỉ có ${hexIndex.topics.length} luận chủ đề`);
  assert.equal(lineIndex.lines.length, 384);
  for (const h of hexIndex.hex) {
    assert.ok(h.id >= 1 && h.id <= 64);
    assert.ok(h.name, `quẻ ${h.id} thiếu tên ngắn`);
    assert.ok(Array.isArray(h.fields) && h.fields.length > 0, `quẻ ${h.id} rỗng`);
    for (const [label, text] of h.fields) assert.ok(label && text, `quẻ ${h.id} field lỗi`);
  }
  const seen = new Set();
  for (const l of lineIndex.lines) {
    assert.ok(l.hex >= 1 && l.hex <= 64);
    assert.ok(l.line >= 1 && l.line <= 6);
    assert.ok(l.fields.length > 0, `quẻ ${l.hex} hào ${l.line} rỗng`);
    seen.add(`${l.hex}-${l.line}`);
  }
  assert.equal(seen.size, 384);
  const first = lineIndex.lines.find((l) => l.hex === 1 && l.line === 1);
  assert.ok(first.fields.some(([label]) => label === 'Đại ý hào'));
  for (const tp of hexIndex.topics) assert.ok(tp.hex >= 1 && tp.hex <= 64 && tp.label && tp.text);
});

test('fold: bỏ dấu, đ → d, chữ thường; ánh xạ ngược đúng vị trí', () => {
  assert.equal(fold('Rồng Đất Ấn'), 'rong dat an');
  assert.equal(fold('Thoán Từ'), 'thoan tu');
  assert.deepEqual(tokensOf('  Rồng   rồng LONG '), ['rong', 'long']);
  const m = foldWithMap('Đại Ấn');
  assert.equal(m.text, 'dai an');
  assert.equal(m.map.length, m.text.length);
  assert.equal('Đại Ấn'.slice(m.map[0], m.map[0] + 1), 'Đ');
  assert.equal(m.map[4], 4);
  for (let i = 0; i < m.map.length; i++) assert.ok(m.map[i] <= 6 && m.map[i] >= 0);
});

test('prepareSearch: bỏ dấu sẵn toàn bộ chỉ mục', () => {
  assert.equal(prepared.hex.length, 64);
  assert.equal(prepared.lines.length, 384);
  assert.equal(prepared.topics.length, hexIndex.topics.length);
  assert.ok(prepared.hasLines);
  const h1 = prepared.hex.find((h) => h.id === 1);
  assert.ok(h1.nameFold.includes('can') && h1.nameFold.includes('1'));
  assert.ok(h1.fields.every((f) => f.fold === fold(f.text)));
});

test('tìm quẻ: không dấu khớp có dấu, nhiều từ khóa cùng xuất hiện', () => {
  const a = runSearch(prepared, 'rồng', { scope: 'hex' });
  const b = runSearch(prepared, 'rong', { scope: 'hex' });
  assert.ok(a.counts.hex > 0);
  assert.equal(a.counts.hex, b.counts.hex);
  const h1 = a.hex.find((d) => d.id === 1);
  assert.ok(h1, 'quẻ Càn phải khớp “rồng”');
  assert.ok(h1.matches.some((m) => /rồng/i.test(m.snippet)));
  const c = runSearch(prepared, 'càn', { scope: 'hex' });
  const c1 = c.hex.find((d) => d.id === 1);
  assert.ok(c1 && c1.matches.some((m) => m.label === 'Tên quẻ'), 'tìm theo tên quẻ phải có mục Tên quẻ');
  const multi = runSearch(prepared, 'rồng nước', { scope: 'hex' });
  assert.ok(multi.counts.hex > 0 && multi.counts.hex < a.counts.hex);
  assert.ok(multi.hex[0].matches.some((m) => /rồng/i.test(m.snippet) && /nước/i.test(m.snippet)));
  const none = runSearch(prepared, 'zzz khongtontai', { scope: 'hex' });
  assert.equal(none.counts.hex, 0);
  assert.equal(none.hex.length, 0);
});

test('tìm hào 384: “tiềm long” ra quẻ Càn hào 1; giới hạn hiển thị giữ tổng đếm', () => {
  const r = runSearch(prepared, 'tiềm long', { scope: 'line' });
  assert.ok(r.counts.lines > 0);
  const first = r.lines.find((d) => d.hex === 1 && d.line === 1);
  assert.ok(first, 'hào 1 quẻ Càn phải khớp “tiềm long”');
  assert.ok(first.matches.length >= 1 && first.matches.length <= 2);
  assert.ok(first.matches.every((m) => fold(m.snippet).includes('tiem') || fold(m.snippet).includes('long')));
  const limited = runSearch(prepared, 'rong', { scope: 'line', limit: { lines: 3 } });
  assert.equal(limited.counts.lines, 380);
  assert.equal(limited.lines.length, 3);
  const none = runSearch(prepared, 'zzz khongtontai', { scope: 'line' });
  assert.equal(none.counts.lines, 0);
});

test('tìm chủ đề và từ khóa rỗng', () => {
  const r = runSearch(prepared, 'hôn nhân', { scope: 'topic' });
  assert.ok(r.counts.topics > 100);
  assert.ok(r.topics.length <= 20);
  for (const d of r.topics) {
    assert.equal(d.kind, 'topic');
    assert.ok(d.id >= 1 && d.id <= 64 && d.label);
    assert.equal(d.matches.length, 1);
  }
  assert.ok(r.topics.some((d) => d.key === 'hon-nhan' && fold(d.label).includes('hon nhan')));
  const empty = runSearch(prepared, '   ', { scope: 'topic' });
  assert.equal(empty.tokens.length, 0);
  assert.equal(empty.counts.topics, 0);
});

test('makeSnippet và highlightHTML', () => {
  const long = `${'a '.repeat(80)}Rồng gặp nước${' b'.repeat(80)}`;
  const snip = makeSnippet(long, ['rong'], 20);
  assert.ok(snip.startsWith('…') && snip.endsWith('…'));
  assert.ok(snip.includes('Rồng gặp nước'));
  const snip2 = makeSnippet('Đoạn ngắn có rồng.', ['rong']);
  assert.equal(snip2, 'Đoạn ngắn có rồng.');
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  assert.equal(highlightHTML('Rồng gặp nước', ['rong'], esc), '<mark>Rồng</mark> gặp nước');
  assert.equal(highlightHTML('Rồng rồng', ['rong'], esc), '<mark>Rồng</mark> <mark>rồng</mark>');
  assert.equal(highlightHTML('a <b> rồng', ['rong'], esc), 'a &lt;b&gt; <mark>rồng</mark>');
  assert.equal(highlightHTML('không khớp', ['xyz'], esc), 'không khớp');
});
