// Kiểm tra ảnh quẻ SVG tự vẽ: hình dáng 6 hào, dấu hào động, file tĩnh đã build.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { HEX_ART_FIGURE, hexagramArtPath, hexagramArtSVG } from '../assets/js/hexArt.js';

const ALL_YANG = [1, 1, 1, 1, 1, 1];
const ALL_YIN = [0, 0, 0, 0, 0, 0];
const rects = (svg) => (svg.match(/<rect /g) || []).length;

test('hexagramArtSVG: quẻ thuần dương có 6 thanh liền, thuần âm có 12 thanh', () => {
  assert.equal(rects(hexagramArtSVG(ALL_YANG, { id: 1 })), 6 + 1); // +1 viền
  assert.equal(rects(hexagramArtSVG(ALL_YIN, { id: 2 })), 12 + 1);
});

test('hexagramArtSVG: vẽ hào 6 ở trên, hào 1 ở dưới', () => {
  const svg = hexagramArtSVG([1, 0, 0, 0, 0, 0], { id: 1 });
  const ys = [...svg.matchAll(/class="hxart-bar" x="34" y="(\d+)"/g)].map((m) => Number(m[1]));
  assert.equal(ys[0], HEX_ART_FIGURE.padTop, 'thanh đầu tiên là hàng trên cùng');
  const lastYang = svg.lastIndexOf('x="34"');
  assert.ok(svg.slice(lastYang, lastYang + 120).includes(String(HEX_ART_FIGURE.padTop + 5 * (HEX_ART_FIGURE.barHeight + HEX_ART_FIGURE.barGap))));
});

test('hexagramArtSVG: hào động được tô đỏ và gắn dấu ○ hoặc ✕', () => {
  const yang = hexagramArtSVG(ALL_YANG, { id: 1, activeLine: 3 });
  assert.equal((yang.match(/class="hxart-move"/g) || []).length, 1);
  assert.match(yang, /<circle class="hxart-mark"/);
  const yin = hexagramArtSVG(ALL_YIN, { id: 2, activeLine: 5 });
  assert.match(yin, /<g class="hxart-mark"/);
  assert.equal((yin.match(/class="hxart-move"/g) || []).length, 2, 'hào âm gồm hai thanh cùng đánh dấu');
});

test('hexagramArtSVG: không có hào động thì không có dấu, không có ô trống', () => {
  const svg = hexagramArtSVG(ALL_YANG, { id: 7 });
  assert.ok(!svg.includes('hxart-mark'));
  assert.ok(!/undefined|NaN/.test(svg));
});

test('hexagramArtSVG: bản standalone có xmlns và style tự đảo màu', () => {
  const svg = hexagramArtSVG(ALL_YANG, { id: 8, standalone: true });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<style>/);
  assert.match(svg, /prefers-color-scheme: dark/);
});

test('hexagramArtSVG:bits chuỗi và mảng cho cùng một hình', () => {
  assert.equal(hexagramArtSVG('101010', { id: 5 }), hexagramArtSVG([1, 0, 1, 0, 1, 0], { id: 5 }));
});

test('hexagramArtSVG: thiếu dữ liệu thì trả về chuỗi rỗng', () => {
  assert.equal(hexagramArtSVG([1, 0, 1], { id: 1 }), '');
  assert.equal(hexagramArtSVG({}, { id: 1 }), '');
});

test('Đủ 64 file ảnh quẻ đã build, nội dung khớp module vẽ', () => {
  const dir = path.resolve(import.meta.dirname, '..', 'assets', 'img', 'hexagrams');
  const { list } = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '..', 'data', 'hexagrams.json'), 'utf8'));
  assert.equal(list.length, 64);
  for (const hex of list) {
    const rel = hexagramArtPath(hex.id);
    assert.match(rel, /^assets\/img\/hexagrams\/hex-\d{2}\.svg$/);
    const file = path.join(dir, path.basename(rel));
    assert.ok(fs.existsSync(file), `thiếu ${rel}`);
    const onDisk = fs.readFileSync(file, 'utf8');
    const expected = hexagramArtSVG(hex.bits, { id: hex.id, standalone: true, title: `Quẻ ${hex.id}` });
    assert.equal(onDisk, expected, `${rel} cần build lại: node tools/build-hex-svgs.mjs`);
  }
});
