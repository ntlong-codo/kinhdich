#!/usr/bin/env node
// Phát hành một phiên bản: tăng version, chạy test, commit, tag, sao lưu zip, push.
// Dùng: npm run release -- --small "mô tả"   (mặc định)
//       npm run release -- --big "mô tả"     (bản lớn, reset số nhỏ)
//       npm run release -- --edition         (sang năm mới)
// Tệp assets/js/config.js (chứa API URL cục bộ) luôn bị loại khỏi commit.

import {
  git, readVersion, bumpVersion, writeVersion,
  saveOriginals, restoreOriginals, runTests, dirtyPaths, assertSafeFiles,
  createBackup, humanSize, BACKUP_DIR, assertUpToDate,
} from './version-lib.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const mode = flags.has('--edition') ? 'edition' : flags.has('--big') ? 'big' : 'small';
const dryRun = flags.has('--dry-run');
const noPush = flags.has('--no-push') || dryRun;
const noBackup = flags.has('--no-backup');
let message = '';
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--message') { message = args[i + 1] || ''; i += 1; }
  else if (!args[i].startsWith('--')) message = `${message} ${args[i]}`.trim();
}

function tagName(version) { return `v${version}`; }
function tagExists(version) {
  try { git(['rev-parse', '-q', '--verify', `refs/tags/${tagName(version)}`]); return true; }
  catch { return false; }
}
function fail(msg) { throw new Error(msg); }

function main() {
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== 'main') fail(`Đang ở nhánh "${branch}", hãy chuyển về main trước khi phát hành.`);
  assertUpToDate();
  for (const marker of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'rebase-merge', 'rebase-apply']) {
    try { git(['rev-parse', '-q', '--verify', marker]); fail(`Đang dở merge/rebase (${marker}); hãy xử lý xong trước.`); }
    catch (err) { if (err.message.startsWith('Đang dở')) throw err; }
  }
  try {
    if (git(['diff', '--name-only', '--', 'assets/js/config.js'])) {
      console.log('· Bỏ qua assets/js/config.js (API URL cục bộ, không đưa lên GitHub).');
    }
  } catch {}

  const current = readVersion();
  let next = bumpVersion(current, mode);
  while (tagExists(next)) next = bumpVersion(next, 'small');
  if (tagExists(next)) fail(`Tag ${tagName(next)} đã tồn tại.`);

  const dirty = dirtyPaths();
  console.log(`· Phiên bản: ${current} → ${next} (${mode})`);
  if (dirty.length) console.log(`· Thay đổi sẽ đưa vào bản này:\n  - ${dirty.join('\n  - ')}`);
  else console.log('· Không có thay đổi mã nguồn, chỉ tăng phiên bản.');

  if (dryRun) {
    console.log(`\n[dry-run] Sẽ tạo tag ${tagName(next)}, chạy test, commit và push.`);
    if (!noBackup) console.log(`[dry-run] Zip dự phòng: ${BACKUP_DIR}\\kinhdich-${next}.zip`);
    return;
  }

  const originals = saveOriginals();
  let committed = false;
  try {
    writeVersion(next);
    console.log('· Đã đồng bộ package.json, assets/js/version.js, README.md (Code.gs không còn số phiên bản).');
    console.log('· Chạy test…');
    runTests();

    git(['add', '-A', '--', '.', ':(exclude)assets/js/config.js']);
    const staged = git(['diff', '--cached', '--name-only']).split('\n').filter(Boolean);
    assertSafeFiles(staged);
    if (!staged.length) fail('Không có tệp nào để commit.');

    const title = message ? `chore(release): v${next} — ${message}` : `chore(release): v${next}`;
    git(['commit', '-m', title]);
    committed = true;
    git(['tag', '-a', tagName(next), '-m', `Kinh Dịch 2027 ${tagName(next)}${message ? ` — ${message}` : ''}`]);
    console.log(`· Đã commit và tạo tag ${tagName(next)}.`);
  } catch (err) {
    if (!committed) {
      try { git(['reset', '-q']); } catch {}
      restoreOriginals(originals);
    }
    console.error(`\nLỖI: ${err.message}`);
    console.error('Chưa push. Sửa lỗi rồi chạy lại.');
    process.exitCode = 1;
    return;
  }

  if (!noBackup) {
    try {
      const backup = createBackup(tagName(next), next);
      console.log(`· Bản dự phòng: ${backup.path} (${humanSize(backup.size)})`);
    } catch (err) {
      console.error(`\nLỖI sao lưu: ${err.message}`);
      console.error(`Commit và tag ${tagName(next)} đã có trong máy nhưng CHƯA push.`);
      console.error('Kiểm tra quyền ghi thư mục backups rồi chạy: npm run backup -- ' + tagName(next));
      process.exitCode = 1;
      return;
    }
  }

  if (noPush) {
    console.log(`\nĐã tạo ${tagName(next)} cục bộ (chưa push vì --no-push).`);
    return;
  }

  try {
    git(['push', 'origin', 'main'], { capture: false });
    git(['push', 'origin', tagName(next)], { capture: false });
  } catch (err) {
    console.error(`\nLỖI push: ${err.message}`);
    console.error('Commit/tag vẫn còn trong máy. Kiểm tra mạng rồi chạy:');
    console.error(`  git push origin main && git push origin ${tagName(next)}`);
    process.exitCode = 1;
    return;
  }

  console.log(`\nĐã phát hành ${tagName(next)}.`);
  console.log('GitHub Actions sẽ tạo GitHub Release kèm zip mã nguồn cho tag này.');
  console.log(`Khôi phục bản này về sau: npm run rollback -- ${tagName(next)}`);
}

try {
  main();
} catch (err) {
  console.error(`\nLỖI: ${err.message}`);
  process.exitCode = 1;
}
