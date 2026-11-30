import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('phiên bản đồng bộ giữa package, web và README', () => {
  const pkg = JSON.parse(read('package.json')).version;
  const web = /APP_VERSION = '([^']+)'/.exec(read('assets/js/version.js'))?.[1];
  const readme = /\*\*Phiên bản:\*\* v([0-9.]+)/.exec(read('README.md'))?.[1];

  assert.match(pkg, /^2027\.\d+\.\d+$/);
  assert.equal(web, pkg, 'assets/js/version.js lệch package.json');
  assert.equal(readme, pkg, 'README.md lệch package.json');
});

test('Apps Script không nhúng số phiên bản (khỏi deploy lại mỗi bản)', () => {
  const gs = read('apps-script/Code.gs');
  assert.doesNotMatch(gs, /VERSION\s*:/);
  assert.doesNotMatch(gs, /2027\.\d+\.\d+/);
});

test('version.js có ngày build hợp lệ', () => {
  assert.match(read('assets/js/version.js'), /BUILD_DATE = '\d{4}-\d{2}-\d{2}'/);
});
