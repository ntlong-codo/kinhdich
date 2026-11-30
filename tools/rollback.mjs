#!/usr/bin/env node
// Phục hồi mã nguồn về một tag cũ bằng commit revert (giữ lịch sử),
// sau đó phát hành một phiên bản nhỏ mới để GitHub Pages triển khai lại.
//
// Dùng: npm run rollback -- v2027.2.0
//       npm run rollback -- v2027.2.0 "hoàn tác bản lỗi" --dry-run
// Không xóa tag cũ; bản đang chạy vẫn tải lại được từ GitHub Releases/backups.

import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT, git, readVersion, bumpVersion, writeVersion, saveOriginals,
  restoreOriginals, runTests, dirtyPaths, assertSafeFiles, createBackup,
  humanSize, assertUpToDate,
} from './version-lib.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const dryRun = flags.has('--dry-run');
const noPush = flags.has('--no-push') || dryRun;
const noBackup = flags.has('--no-backup');
const positional = args.filter((a) => !a.startsWith('--'));
const tag = positional[0] || '';
const message = positional.slice(1).join(' ');
const CONFIG = path.join(ROOT, 'assets/js/config.js');

function tagExists(name) {
  try { git(['rev-parse', '-q', '--verify', `refs/tags/${name}`]); return true; }
  catch { return false; }
}
function fail(msg) { throw new Error(msg); }

function main() {
  if (!/^v\d{4}\.\d+\.\d+$/.test(tag)) fail('Thiếu tag hợp lệ, ví dụ: npm run rollback -- v2027.2.0');
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== 'main') fail(`Đang ở nhánh "${branch}", hãy chuyển về main trước.`);

  try { git(['fetch', '--tags', 'origin'], { capture: false }); }
  catch { console.warn('· Không fetch được tag từ GitHub; dùng tag đang có trong máy.'); }
  assertUpToDate();

  if (!tagExists(tag)) fail(`Không thấy tag ${tag}. Xem danh sách: git tag -n`);
  try { git(['merge-base', '--is-ancestor', tag, 'HEAD']); }
  catch { fail(`${tag} không nằm trên nhánh hiện tại; không thể revert an toàn.`); }
  try { git(['cat-file', '-e', `${tag}:tools/release.mjs`]); git(['cat-file', '-e', `${tag}:assets/js/version.js`]); }
  catch { fail(`${tag} quá cũ (chưa có quy trình phát hành). Hãy phục hồi thủ công hoặc dùng tag mới hơn.`); }

  const commits = git(['log', '--oneline', `${tag}..HEAD`]).split('\n').filter(Boolean);
  if (!commits.length) fail(`HEAD đang trùng với ${tag}, không có gì để revert.`);

  const current = readVersion();
  let next = bumpVersion(current, 'small');
  while (tagExists(`v${next}`)) next = bumpVersion(next, 'small');

  console.log(`· Phục hồi mã nguồn về ${tag}`);
  console.log(`· Các commit sẽ bị đảo:\n  ${commits.join('\n  ')}`);
  console.log(`· Phiên bản mới sau phục hồi: ${current} → ${next}`);
  if (dirtyPaths().length) console.log(`· Lưu ý: có thay đổi chưa commit sẽ được giữ nguyên:\n  - ${dirtyPaths().join('\n  - ')}`);

  if (dryRun) {
    console.log(`\n[dry-run] Sẽ revert ${commits.length} commit, chạy test, tạo tag v${next} và push.`);
    return;
  }

  const configBefore = fs.existsSync(CONFIG) ? fs.readFileSync(CONFIG) : null;
  try {
    git(['revert', '--no-commit', `${tag}..HEAD`]);
  } catch (err) {
    try { git(['revert', '--abort']); } catch {}
    if (configBefore) fs.writeFileSync(CONFIG, configBefore);
    console.error(`\nLỖI: revert bị xung đột. Đã hủy thao tác, chưa thay đổi gì.`);
    console.error(err.message);
    process.exitCode = 1;
    return;
  }

  const originals = saveOriginals();
  writeVersion(next);
  console.log('· Chạy test trên mã nguồn đã phục hồi…');
  try {
    runTests();
  } catch {
    restoreOriginals(originals);
    console.error('\nLỖI: test không qua sau khi phục hồi. Chưa commit/push.');
    console.error('Các thay đổi revert vẫn nằm trong working tree để kiểm tra.');
    console.error('Hủy thao tác: git revert --abort');
    process.exitCode = 1;
    return;
  }

  try {
    git(['add', '-A', '--', '.', ':(exclude)assets/js/config.js']);
    const staged = git(['diff', '--cached', '--name-only']).split('\n').filter(Boolean);
    assertSafeFiles(staged);
    const title = message ? `revert: quay về ${tag} (v${next}) — ${message}` : `revert: quay về ${tag} (v${next})`;
    git(['commit', '-m', title]);
    git(['tag', '-a', `v${next}`, '-m', `Kinh Dịch 2027 v${next} — phục hồi ${tag}`]);
    console.log(`· Đã commit và tạo tag v${next}.`);
  } catch (err) {
    console.error(`\nLỖI: ${err.message}`);
    console.error('Chưa push. Kiểm tra working tree trước khi chạy lại.');
    process.exitCode = 1;
    return;
  }

  if (!noBackup) {
    try {
      const backup = createBackup(`v${next}`, next);
      console.log(`· Bản dự phòng: ${backup.path} (${humanSize(backup.size)})`);
    } catch (err) {
      console.error(`\nLỖI sao lưu: ${err.message}`);
      console.error(`Tag v${next} đã có trong máy nhưng CHƯA push.`);
      process.exitCode = 1;
      return;
    }
  }

  if (noPush) {
    console.log(`\nĐã tạo v${next} cục bộ (chưa push vì --no-push).`);
    return;
  }

  try {
    git(['push', 'origin', 'main'], { capture: false });
    git(['push', 'origin', `v${next}`], { capture: false });
  } catch (err) {
    console.error(`\nLỖI push: ${err.message}`);
    console.error(`Chạy lại: git push origin main && git push origin v${next}`);
    process.exitCode = 1;
    return;
  }

  console.log(`\nĐã phục hồi mã nguồn về ${tag} và phát hành v${next}.`);
  console.log(`Bản cũ ${tag} vẫn còn nguyên trong tag/GitHub Releases.`);
}

try {
  main();
} catch (err) {
  console.error(`\nLỖI: ${err.message}`);
  process.exitCode = 1;
}
