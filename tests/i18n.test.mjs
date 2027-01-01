// Bắt buộc bản địa hóa: mọi nhãn của panel 384 / màn đọc hào động phải có đủ 5 ngôn ngữ.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { dm384Labels } from '../assets/js/matrix384Panel.js';

const LANGS = ['vi', 'en', 'zh', 'ja', 'ko'];
const base = dm384Labels('vi');

test('5 ngôn ngữ có cùng danh sách nhãn', () => {
  for (const lang of LANGS) {
    const dict = dm384Labels(lang);
    if (lang !== 'vi') assert.notEqual(dict, base, `thiếu bảng nhãn ${lang}`);
    const missing = Object.keys(base).filter((k) => !(k in dict));
    const extra = Object.keys(dict).filter((k) => !(k in base));
    assert.deepEqual(missing, [], `${lang} thiếu nhãn: ${missing.join(', ')}`);
    assert.deepEqual(extra, [], `${lang} có nhãn lạ: ${extra.join(', ')}`);
  }
});

test('Nhãn dạng danh sách cùng số phần tử ở cả 5 ngôn ngữ', () => {
  for (const key of Object.keys(base)) {
    if (!Array.isArray(base[key])) continue;
    for (const lang of LANGS) {
      assert.equal(dm384Labels(lang)[key].length, base[key].length, `${lang}.${key} lệch số phần tử`);
    }
  }
});

test('Không có nhãn rỗng hay để tiếng Việt nguyên văn ở bản dịch', () => {
  for (const lang of ['en', 'zh', 'ja', 'ko']) {
    const dict = dm384Labels(lang);
    for (const key of Object.keys(base)) {
      const value = dict[key];
      if (Array.isArray(value)) {
        value.forEach((v, i) => assert.ok(String(v).trim(), `${lang}.${key}[${i}] rỗng`));
        assert.notEqual(value.join('|'), base[key].join('|'), `${lang}.${key} chưa dịch`);
        continue;
      }
      if (typeof base[key] !== 'string') continue;
      assert.ok(String(value).trim(), `${lang}.${key} rỗng`);
      if (/^[A-Za-z0-9 .·:()\/+-]+$/.test(base[key])) continue; // chữ đã không có dấu thì bỏ qua
      assert.notEqual(value, base[key], `${lang}.${key} còn nguyên tiếng Việt`);
    }
  }
});

test('Mọi nhãn hexFocus.js dùng đều có trong bảng từ vựng', () => {
  const src = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'assets', 'js', 'hexFocus.js'), 'utf8');
  const used = [...new Set([...src.matchAll(/\bL\.([A-Za-z0-9_]+)/g)].map((m) => m[1]))];
  assert.ok(used.length > 40, 'không đọc được nhãn từ hexFocus.js');
  for (const lang of LANGS) {
    const dict = dm384Labels(lang);
    const missing = used.filter((k) => !(k in dict));
    assert.deepEqual(missing, [], `${lang} thiếu: ${missing.join(', ')}`);
  }
});
