// Hình quẻ tự vẽ bằng SVG: dùng nội tuyến trong trang (theo theme) và xuất ra 64 file tĩnh.
// Không nhúng chữ có âm tiết để ảnh dùng được cho cả 5 ngôn ngữ; chú thích do giao diện vẽ.

const FIGURE = {
  width: 224,
  height: 184,
  padX: 34,
  padTop: 18,
  barHeight: 14,
  barGap: 12,
  radius: 3,
  yinGapRatio: 0.16,
  markX: 16,
  markSize: 9,
  numberY: 172,
};

const LIGHT = { ink: '#a3741a', move: '#c0332f', faint: 'rgba(163, 116, 26, .14)', number: '#6f6858' };
const DARK = { ink: '#d4a24c', move: '#e5484d', faint: 'rgba(212, 162, 76, .16)', number: '#b9b0a0' };

function bitsOf(hex) {
  if (Array.isArray(hex)) return hex;
  if (typeof hex === 'string') return hex.split('').map((b) => (b === '1' ? 1 : 0));
  return hex?.bits || [];
}

function lineRects(bit, y, cls) {
  const w = FIGURE.width - FIGURE.padX * 2;
  const solid = `<rect class="${cls}" x="${FIGURE.padX}" y="${y}" width="${w}" height="${FIGURE.barHeight}" rx="${FIGURE.radius}"/>`;
  if (bit) return solid;
  const gap = Math.round(w * FIGURE.yinGapRatio);
  const half = (w - gap) / 2;
  return [
    `<rect class="${cls}" x="${FIGURE.padX}" y="${y}" width="${half}" height="${FIGURE.barHeight}" rx="${FIGURE.radius}"/>`,
    `<rect class="${cls}" x="${FIGURE.padX + half + gap}" y="${y}" width="${half}" height="${FIGURE.barHeight}" rx="${FIGURE.radius}"/>`,
  ].join('');
}

function movingMark(bit, y) {
  const cy = y + FIGURE.barHeight / 2;
  const r = FIGURE.markSize / 2;
  return bit
    ? `<circle class="hxart-mark" cx="${FIGURE.markX}" cy="${cy}" r="${r}" fill="none" stroke-width="2"/>`
    : `<g class="hxart-mark" stroke-width="2" fill="none">`
      + `<line x1="${FIGURE.markX - r}" y1="${cy - r}" x2="${FIGURE.markX + r}" y2="${cy + r}"/>`
      + `<line x1="${FIGURE.markX - r}" y1="${cy + r}" x2="${FIGURE.markX + r}" y2="${cy - r}"/></g>`;
}

/**
 * Vẽ một quẻ.
 * @param {object|string|number[]} hex quẻ (hoặc bits/mã nhị phân)
 * @param {{activeLine?: number, id?: number, showNumber?: boolean, className?: string, standalone?: boolean, title?: string}} opts
 */
export function hexagramArtSVG(hex, opts = {}) {
  const bits = bitsOf(hex);
  if (bits.length !== 6) return '';
  const active = Number(opts.activeLine) || 0;
  const step = FIGURE.barHeight + FIGURE.barGap;
  const rows = [];
  for (let line = 6; line >= 1; line -= 1) {
    const y = FIGURE.padTop + (6 - line) * step;
    const moving = line === active;
    rows.push(lineRects(bits[line - 1] ? 1 : 0, y, moving ? 'hxart-move' : 'hxart-bar'));
    if (moving) rows.push(movingMark(bits[line - 1] ? 1 : 0, y));
  }
  const id = Number(opts.id ?? hex?.id) || 0;
  const number = opts.showNumber === false || !id ? ''
    : `<text class="hxart-number" x="${FIGURE.width / 2}" y="${FIGURE.numberY}" text-anchor="middle">${id}</text>`;
  const frame = `<rect class="hxart-frame" x="1" y="1" width="${FIGURE.width - 2}" height="${FIGURE.height - 2}" rx="14" fill="none" stroke-width="1"/>`;
  const inner = `${frame}<g class="hxart-lines">${rows.join('')}</g>${number}`;
  const attrs = `viewBox="0 0 ${FIGURE.width} ${FIGURE.height}" role="img"${opts.className ? ` class="${opts.className}"` : ''}${opts.title ? ` aria-label="${String(opts.title).replace(/"/g, '&quot;')}"` : ''}`;
  if (!opts.standalone) return `<svg ${attrs}>${inner}</svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${embeddedStyle()}${inner}</svg>\n`;
}

/** Màu nhúng trong file .svg độc lập: nền sáng mặc định, tự đảo theo hệ thống. */
function embeddedStyle() {
  const block = (v) => `.hxart-bar{fill:${v.ink}}.hxart-move{fill:${v.move}}.hxart-mark{stroke:${v.move}}`
    + `.hxart-frame{stroke:${v.faint}}.hxart-number{fill:${v.number};font:600 13px/1 ui-monospace,"SFMono-Regular",Consolas,monospace}`;
  return `<style>${block(LIGHT)}@media (prefers-color-scheme: dark){${block(DARK)}}</style>`;
}

export function hexagramArtPath(id) {
  return `assets/img/hexagrams/hex-${String(Number(id)).padStart(2, '0')}.svg`;
}

export const HEX_ART_FIGURE = FIGURE;
