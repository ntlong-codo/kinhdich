// Tiện ích dùng chung cho release/rollback: đọc, tăng và đồng bộ phiên bản.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LOCAL_ONLY = new Set(['assets/js/config.js']);

const PKG = path.join(ROOT, 'package.json');
const WEB = path.join(ROOT, 'assets/js/version.js');
const GS = path.join(ROOT, 'apps-script/Code.gs');
const README = path.join(ROOT, 'README.md');
export const VERSION_FILES = [PKG, WEB, GS, README];

export function git(args, { capture = true } = {}) {
  const out = execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  });
  return capture ? out.trim() : '';
}

export function readVersion() {
  return JSON.parse(fs.readFileSync(PKG, 'utf8')).version;
}

export function bumpVersion(version, mode = 'small') {
  const m = /^(\d{4})\.(\d+)\.(\d+)$/.exec(version);
  if (!m) throw new Error(`Phiên bản không hợp lệ: "${version}" (cần dạng 2027.1.0)`);
  let [year, big, small] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mode === 'edition') { year += 1; big = 0; small = 0; }
  else if (mode === 'big') { big += 1; small = 0; }
  else if (mode === 'small') { small += 1; }
  else throw new Error(`Kiểu tăng không hợp lệ: ${mode}`);
  return `${year}.${big}.${small}`;
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function writeVersion(version) {
  const pkg = JSON.parse(fs.readFileSync(PKG, 'utf8'));
  pkg.version = version;
  fs.writeFileSync(PKG, `${JSON.stringify(pkg, null, 2)}\n`);

  fs.writeFileSync(WEB, `// Sinh bởi tools/release.mjs — không sửa tay.\n// Phiên bản hiển thị trên web và dùng cho quy trình phát hành.\nexport const APP_VERSION = '${version}';\nexport const BUILD_DATE = '${today()}';\n`);

  const gs = fs.readFileSync(GS, 'utf8');
  if (!/VERSION:\s*'[^']*'/.test(gs)) throw new Error('Không tìm thấy API_CFG.VERSION trong apps-script/Code.gs');
  fs.writeFileSync(GS, gs.replace(/VERSION:\s*'[^']*'/, `VERSION: '${version}'`));

  let readme = fs.readFileSync(README, 'utf8');
  const line = `**Phiên bản:** v${version} · [GitHub Releases](../../releases)`;
  if (/^\*\*Phiên bản:\*\*.*$/m.test(readme)) {
    readme = readme.replace(/^\*\*Phiên bản:\*\*.*$/m, line);
  } else {
    const firstBreak = readme.indexOf('\n');
    readme = `${readme.slice(0, firstBreak)}\n\n${line}${readme.slice(firstBreak)}`;
  }
  fs.writeFileSync(README, readme);

  return VERSION_FILES;
}

export function saveOriginals() {
  const saved = new Map();
  for (const file of VERSION_FILES) {
    saved.set(file, fs.existsSync(file) ? fs.readFileSync(file) : null);
  }
  return saved;
}

export function restoreOriginals(saved) {
  for (const [file, buf] of saved) {
    if (buf === null) fs.rmSync(file, { force: true });
    else fs.writeFileSync(file, buf);
  }
}

export function runTests() {
  execFileSync('npm', ['test'], { cwd: ROOT, stdio: 'inherit', shell: true });
}

export function assertUpToDate() {
  try {
    git(['fetch', 'origin', 'main'], { capture: false });
  } catch {
    console.warn('· Không fetch được origin/main; bỏ qua kiểm tra remote (có thể đang offline).');
    return;
  }
  const behind = Number(git(['rev-list', '--count', 'HEAD..origin/main']));
  if (behind > 0) {
    throw new Error(
      `Remote main có ${behind} commit mới chưa có ở máy. Đồng bộ trước rồi chạy lại:\n` +
      '  git pull --rebase origin main\n' +
      '  (nếu vướng assets/js/config.js: sao lưu tệp, git checkout -- tệp, pull, rồi dán lại)',
    );
  }
  const ahead = Number(git(['rev-list', '--count', 'origin/main..HEAD']));
  if (ahead > 0) console.log(`· Có ${ahead} commit cục bộ sẽ đẩy lên cùng bản này.`);
}

export function dirtyPaths() {
  const tracked = git(['diff', '--name-only', 'HEAD']).split('\n');
  const untracked = git(['ls-files', '--others', '--exclude-standard']).split('\n');
  return [...new Set([...tracked, ...untracked])]
    .map((file) => file.trim())
    .filter((file) => file && !LOCAL_ONLY.has(file));
}

const BLOCKED = [
  /(^|\/)\.env(\.|$)/i,
  /\.(xlsx|xls|pem|key|p12|pfx|jks)$/i,
  /(^|\/)(secrets?|credentials?|tokens?)(\/|$)/i,
  /(^|\/)\.shots(\/|$)/i,
  /(^|\/)backups?(\/|$)/i,
  /(^|\/)assets\/js\/config\.js$/i,
];
const SECRET = /(script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}|BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,})/;

export function assertSafeFiles(files) {
  const bad = files.filter((file) => BLOCKED.some((re) => re.test(file)));
  if (bad.length) throw new Error(`Từ chối các tệp nhạy cảm: ${bad.join(', ')}`);
  for (const file of files) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;
    if (/\.(png|jpe?g|gif|webp|ico|woff2?|zip|pdf)$/i.test(file)) continue;
    if (fs.statSync(full).size > 3_000_000) throw new Error(`Tệp quá lớn để commit: ${file}`);
    const text = fs.readFileSync(full, 'utf8');
    const hit = SECRET.exec(text);
    if (hit) throw new Error(`Phát hiện chuỗi bí mật trong ${file} (${hit[0].slice(0, 24)}…)`);
  }
}

export const BACKUP_DIR = process.env.KD_BACKUP_DIR || path.resolve(ROOT, '..', 'backups');

export function createBackup(tag, version) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const out = path.join(BACKUP_DIR, `kinhdich-${version}.zip`);
  git(['archive', '--format=zip', `--output=${out}`, tag]);
  const size = fs.statSync(out).size;
  return { path: out, size };
}

export function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
