#!/usr/bin/env node
// Xuất một tag thành file zip dự phòng (mặc định: phiên bản hiện tại).
// Dùng: npm run backup -- v2027.2.0
//       npm run backup            → tag của package.json
// Thư mục đích: ../backups (đổi bằng biến môi trường KD_BACKUP_DIR).

import { createBackup, humanSize, readVersion } from './version-lib.mjs';
import { execFileSync } from 'node:child_process';

const tag = process.argv[2] || `v${readVersion()}`;
if (!/^v\d{4}\.\d+\.\d+$/.test(tag)) {
  console.error('Tag không hợp lệ. Ví dụ: npm run backup -- v2027.2.0');
  process.exit(1);
}
try {
  execFileSync('git', ['rev-parse', '-q', '--verify', `refs/tags/${tag}`], { stdio: 'ignore' });
} catch {
  console.error(`Không thấy tag ${tag} trong máy. Chạy: git fetch --tags`);
  process.exit(1);
}
try {
  const backup = createBackup(tag, tag.slice(1));
  console.log(`Đã sao lưu ${tag} → ${backup.path} (${humanSize(backup.size)})`);
} catch (err) {
  console.error(`Lỗi sao lưu: ${err.message}`);
  process.exit(1);
}
