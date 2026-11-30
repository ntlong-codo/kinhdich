import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initStore } from '../assets/js/data.js';
import { analyzeV2, v2Availability, digitsOf } from '../assets/js/numerology2.js';

const list = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8')).list;
initStore({ hexagrams: list });

const TY = { hour: { branch: 'Tý', canChi: 'Giáp Tý' } };
const SUU = { hour: { branch: 'Sửu', canChi: 'Ất Sửu' } };

test('v2: chỉ lấy chữ số, bỏ khoảng trắng và dấu', () => {
  assert.equal(digitsOf('0336 525.312'), '0336525312');
  assert.equal(digitsOf('abc'), '');
});

test('v2 Mai Hoa hai nửa: 0336525312 → Quan 20, động 3 khi không giờ', () => {
  const r = analyzeV2('mai-hoa-hai-so', '0336525312', { useTime: false, cal: TY });
  assert.equal(r.main.hex.id, 20);
  assert.equal(r.main.formula.upper, 5);
  assert.equal(r.main.formula.lower, 8);
  assert.equal(r.main.moving.line, 3);
  assert.equal(r.main.moving.bian.id, 53);
  assert.equal(r.main.formula.hour, undefined);
});

test('v2 Mai Hoa hai nửa: bật giờ Tý thì động 4, có ghi giờ', () => {
  const r = analyzeV2('mai-hoa-hai-so', '0336525312', { useTime: true, cal: TY });
  assert.equal(r.main.hex.id, 20);
  assert.equal(r.main.moving.line, 4);
  assert.equal(r.main.formula.hour, 1);
  assert.equal(r.main.moving.bian.id, 12);
});

test('v2 Mai Hoa một số: bắt buộc thời điểm, ra Thái 11 động 1', () => {
  assert.throws(() => analyzeV2('mai-hoa-mot-so', '0336525312', { useTime: false }), /thời điểm/);
  const r = analyzeV2('mai-hoa-mot-so', '0336525312', { useTime: true, cal: TY });
  assert.equal(r.main.hex.id, 11);
  assert.equal(r.main.formula.upper, 8);
  assert.equal(r.main.formula.lower, 1);
  assert.equal(r.main.moving.line, 1);
});

test('v2 nhị phân Phục Hy: 0 → Khôn, 18 → Khảm, hào 1 là bit thấp', () => {
  const k = analyzeV2('phuc-hy-nhi-phan', '0336525312', {});
  assert.equal(k.main.hex.id, 2);
  assert.equal(k.main.moving.line, 6);
  assert.equal(k.sides[0].valueLabel.includes('bit 000000'), true);

  const m = analyzeV2('phuc-hy-nhi-phan', '1234567890', { cal: SUU });
  assert.equal(m.main.hex.id, 29);
  assert.equal(m.main.moving.line, 6);
  assert.equal(m.sides[0].valueLabel.includes('bit 010010'), true);
});

test('v2: giờ không ảnh hưởng phép nhị phân', () => {
  const a = analyzeV2('phuc-hy-nhi-phan', '1234567890', {});
  const b = analyzeV2('phuc-hy-nhi-phan', '1234567890', { useTime: true, cal: TY });
  assert.equal(a.main.hex.id, b.main.hex.id);
  assert.equal(a.main.moving.line, b.main.moving.line);
});

test('v2: sẵn dùng theo số chữ số và thời điểm', () => {
  assert.equal(v2Availability('mai-hoa-mot-so', '0336525312', false).ok, false);
  assert.equal(v2Availability('mai-hoa-mot-so', '0336525312', true).ok, true);
  assert.equal(v2Availability('mai-hoa-hai-so', '7', true).ok, false);
  assert.equal(v2Availability('mai-hoa-hai-so', '77', true).ok, true);
  assert.equal(v2Availability('phuc-hy-nhi-phan', '7', false).ok, true);
  assert.equal(v2Availability('phuc-hy-nhi-phan', 'abc', false).ok, false);
});
