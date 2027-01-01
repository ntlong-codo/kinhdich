// Xuất 64 file SVG cho 64 quẻ vào assets/img/hexagrams/.
// Dùng: node tools/build-hex-svgs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './version-lib.mjs';

const OUT_DIR = path.join(ROOT, 'assets', 'img', 'hexagrams');
const { list } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'hexagrams.json'), 'utf8'));

const { hexagramArtSVG, hexagramArtPath } = await import('../assets/js/hexArt.js');

fs.mkdirSync(OUT_DIR, { recursive: true });
const wanted = new Set();
let bytes = 0;
for (const hex of list) {
  const name = path.basename(hexagramArtPath(hex.id));
  const svg = hexagramArtSVG(hex.bits, { id: hex.id, standalone: true, title: `Quẻ ${hex.id}` });
  if (!svg) throw new Error(`Không vẽ được quẻ ${hex.id}`);
  fs.writeFileSync(path.join(OUT_DIR, name), svg, 'utf8');
  wanted.add(name);
  bytes += fs.statSync(path.join(OUT_DIR, name)).size;
}
for (const name of fs.readdirSync(OUT_DIR)) {
  if (name.endsWith('.svg') && !wanted.has(name)) fs.unlinkSync(path.join(OUT_DIR, name));
}
console.log(`Đã xuất ${list.length} file SVG (${(bytes / 1024).toFixed(1)} KB) vào assets/img/hexagrams/`);
