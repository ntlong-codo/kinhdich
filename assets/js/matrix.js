// Ma trận quẻ chủ ↔ quẻ đối ứng (kiểu Mermaid của bản 2026), dựng thuần JS.
// Cùng dữ liệu với apps-script/Mermaid.gs nhưng không cần Sheet hay thư viện ngoài:
//   - mermaidCode(): sinh đúng mã Mermaid để dán vào mermaid.live
//   - matrixSVG(): sơ đồ SVG hiển thị thẳng trong web

import { hexById } from './data.js';

const PAIRS = [[1, 4], [2, 5], [3, 6]];

const STYLE_OF = {
  x: 'stroke:#9C27B0,stroke-width:2px,color:#9C27B0,font-weight:bold',
  y: 'stroke:#FFB300,stroke-width:2px,color:#FFB300,font-weight:bold',
  cross: 'stroke:#4CAF50,stroke-width:2px,color:#4CAF50,font-weight:bold',
  'A-odd': 'stroke:#D50000,stroke-width:2px,color:#D50000,font-weight:bold',
  'A-even': 'stroke:#2962FF,stroke-width:2px,color:#2962FF,font-weight:bold',
  'B-odd': 'stroke:#FF9800,stroke-width:2px,color:#FF9800,font-weight:bold',
  'B-even': 'stroke:#00BCD4,stroke-width:2px,color:#00BCD4,font-weight:bold',
};

function mq(name) {
  return String(name).replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();
}

function shortOf(h) {
  return (h.brief && h.brief.short) || h.name.replace(/^\s*\d+\.\s*Quẻ\s*/, '');
}

export function buildMatrix(hex) {
  if (!hex) return null;
  const a = hex;
  const b = hexById(a.transforms.opposite);
  if (!b) return null;
  const caps = [];
  for (const [x, y] of PAIRS) {
    const ax = hexById(a.bian[x - 1]);
    const ay = hexById(a.bian[y - 1]);
    const bx = hexById(b.bian[x - 1]);
    const by = hexById(b.bian[y - 1]);
    const end = ax && hexById(ax.bian[y - 1]);
    const end2 = end && hexById(end.transforms.opposite);
    if (!ax || !ay || !bx || !by || !end || !end2) return null;
    caps.push({ n: caps.length + 1, x, y, ax, ay, bx, by, end, end2 });
  }
  return { a, b, caps };
}

export function mermaidCode(hex) {
  const m = buildMatrix(hex);
  if (!m) return '';
  const edges = [];
  const edge = (from, to, label, group) => edges.push({ from, to, label, group });

  const body = [`A["${mq(m.a.name)}"]:::hub`, ''];
  for (const c of m.caps) {
    body.push(`    subgraph Cap${c.n} [Vòng lặp Cặp ${c.n}: Hào ${c.x} Nội & Hào ${c.y} Ngoại]`);
    body.push(`        A_x${c.n}["${mq(c.ax.name)}"]:::queTa`);
    body.push(`        A_y${c.n}["${mq(c.ay.name)}"]:::queTa`);
    body.push(`        B_x${c.n}["${mq(c.bx.name)}"]:::queKhach`);
    body.push(`        B_y${c.n}["${mq(c.by.name)}"]:::queKhach`);
    body.push(`        End_${c.n}["${mq(c.end.name)}"]:::queEnd`);
    body.push(`        End2_${c.n}["${mq(c.end2.name)}"]:::queEnd`);
    body.push('');
    edge(`A_x${c.n}`, `End_${c.n}`, `động ${c.y}`, 'x');
    body.push(`        A_x${c.n} -- "động ${c.y}" --> End_${c.n}`);
    edge(`A_y${c.n}`, `End_${c.n}`, `động ${c.x}`, 'y');
    body.push(`        A_y${c.n} -- "động ${c.x}" --> End_${c.n}`);
    edge(`B_x${c.n}`, `End2_${c.n}`, `động ${c.y}`, 'x');
    body.push(`        B_x${c.n} -- "động ${c.y}" --> End2_${c.n}`);
    edge(`B_y${c.n}`, `End2_${c.n}`, `động ${c.x}`, 'y');
    body.push(`        B_y${c.n} -- "động ${c.x}" --> End2_${c.n}`);
    body.push('');
    edge(`A_x${c.n}`, `B_y${c.n}`, '', 'cross');
    body.push(`        A_x${c.n} x--x B_y${c.n}`);
    edge(`A_y${c.n}`, `B_x${c.n}`, '', 'cross');
    body.push(`        A_y${c.n} x--x B_x${c.n}`);
    edge(`End_${c.n}`, `End2_${c.n}`, '', 'cross');
    body.push(`        End_${c.n} x--x End2_${c.n}`);
    body.push('    end');
    if (c.n < 3) {
      edge(`End_${c.n}`, `A_x${c.n + 1}`, '', 'hidden');
      body.push(`    End_${c.n} ~~~ A_x${c.n + 1}`);
      edge(`End2_${c.n}`, `B_x${c.n + 1}`, '', 'hidden');
      body.push(`    End2_${c.n} ~~~ B_x${c.n + 1}`);
      body.push('');
    }
  }
  body.push(`B["${mq(m.b.name)}"]:::hub`, '');

  const fromA = [];
  const toB = [];
  for (const c of m.caps) {
    edge('A', `A_x${c.n}`, `động ${c.x}`, c.x % 2 ? 'A-odd' : 'A-even');
    fromA.push(`    A -- "động ${c.x}" --> A_x${c.n}`);
    edge('A', `A_y${c.n}`, `động ${c.y}`, c.y % 2 ? 'A-odd' : 'A-even');
    fromA.push(`    A -- "động ${c.y}" --> A_y${c.n}`);
  }
  for (const c of m.caps) {
    edge(`B_x${c.n}`, 'B', `động ${c.x}`, c.x % 2 ? 'B-odd' : 'B-even');
    toB.push(`    B_x${c.n} -- "động ${c.x}" --- B`);
    edge(`B_y${c.n}`, 'B', `động ${c.y}`, c.y % 2 ? 'B-odd' : 'B-even');
    toB.push(`    B_y${c.n} -- "động ${c.y}" --- B`);
  }
  body.push(...fromA);
  body.push('');
  body.push(...toB);

  const byGroup = {};
  edges.forEach((e, i) => {
    if (!STYLE_OF[e.group]) return;
    (byGroup[e.group] = byGroup[e.group] || []).push(i);
  });
  const styleLines = ['', '    %% 3. Màu cạnh theo nhóm (chỉ số tính tự động)'];
  for (const g of Object.keys(byGroup)) {
    styleLines.push(`    linkStyle ${byGroup[g].join(',')} ${STYLE_OF[g]};`);
  }

  return [
    '---',
    'config:',
    '  layout: dagre',
    '---',
    'flowchart TB',
    '    %% 1. Ô quẻ trong suốt để tương thích dark mode',
    '    classDef queTa fill:none,stroke:#D50000,stroke-width:2px;',
    '    classDef queKhach fill:none,stroke:#2962FF,stroke-width:2px;',
    '    classDef queEnd fill:none,stroke:#AA00FF,stroke-width:2px;',
    '    classDef hub fill:none,stroke:#888888,stroke-width:4px,font-weight:bold;',
    '',
    '    %% 2. Khung bao quanh các cặp',
    '    style Cap1 fill:none,stroke:#ccc,stroke-dasharray: 5 5',
    '    style Cap2 fill:none,stroke:#ccc,stroke-dasharray: 5 5',
    '    style Cap3 fill:none,stroke:#ccc,stroke-dasharray: 5 5',
    '',
  ].concat(body).concat(styleLines).join('\n');
}

/* ---------- SVG ---------- */

const escX = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const BOX_W = 104;
const BOX_H = 30;
const COL_L = 4;
const COL_M = 128;
const COL_R = 252;
const CAP_STEP = 120;
const CAP_TOP = 48;

function node(x, y, h, kind, movingLine) {
  const name = shortOf(h);
  const size = name.length > 18 ? 7 : name.length > 14 ? 8 : 9;
  const stroke = kind === 'A' ? '#D50000' : kind === 'B' ? '#2962FF' : '#AA00FF';
  const hit = movingLine && kind === 'A';
  return `<g>
    <rect x="${x}" y="${y}" width="${BOX_W}" height="${BOX_H}" rx="8" fill="var(--surface2)" stroke="${stroke}" stroke-width="${hit ? 2.4 : 1.6}"/>
    <text x="${x + BOX_W / 2}" y="${y + 13}" text-anchor="middle" font-size="${size}" font-weight="600" fill="var(--text)">${escX(name)}</text>
    <text x="${x + BOX_W / 2}" y="${y + 24}" text-anchor="middle" font-size="7" fill="var(--muted)">Quẻ ${h.id}</text>
  </g>`;
}

function edgeLabel(x, y, text, color) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-size="7" font-weight="700" fill="${color}" stroke="var(--card)" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">${escX(text)}</text>`;
}

export function matrixSVG(hex, movingLine = null) {
  const m = buildMatrix(hex);
  if (!m) return '<p class="muted">Không dựng được ma trận cho quẻ này.</p>';
  const parts = [];
  parts.push(`<svg class="mt-svg" viewBox="0 0 360 402" role="img" aria-label="Ma trận quẻ ${escX(shortOf(m.a))} và đối ứng ${escX(shortOf(m.b))}">`);
  parts.push(`<rect x="4" y="4" width="352" height="22" rx="8" fill="var(--surface2)" stroke="#888" stroke-width="1.6"/>`);
  parts.push(`<text x="180" y="19" text-anchor="middle" font-size="9" font-weight="700" fill="var(--text)">A · quẻ chủ: ${escX(shortOf(m.a))}</text>`);

  for (const c of m.caps) {
    const top = CAP_TOP + (c.n - 1) * CAP_STEP;
    const onLine = movingLine ? ` · đang xét hào ${movingLine}` : '';
    parts.push(`<text x="4" y="${top - 7}" font-size="8" fill="${movingLine && (c.x === movingLine || c.y === movingLine) ? 'var(--red)' : 'var(--muted)'}">Cặp ${c.n} · hào ${c.x} Nội &amp; hào ${c.y} Ngoại${escX(onLine)}</text>`);
    parts.push(`<circle cx="342" cy="${top - 10}" r="3" fill="${c.x % 2 ? '#D50000' : '#2962FF'}"/>`);
    parts.push(`<circle cx="330" cy="${top - 10}" r="3" fill="${c.x % 2 ? '#FF9800' : '#00BCD4'}"/>`);

    parts.push(node(COL_L, top, c.ax, 'A', movingLine && c.x === movingLine));
    parts.push(node(COL_L, top + 42, c.ay, 'A', movingLine && c.y === movingLine));
    parts.push(node(COL_R, top, c.bx, 'B', movingLine && c.x === movingLine));
    parts.push(node(COL_R, top + 42, c.by, 'B', movingLine && c.y === movingLine));
    parts.push(node(COL_M, top, c.end, 'E', false));
    parts.push(node(COL_M, top + 42, c.end2, 'E', false));

    parts.push(`<line x1="${COL_L + BOX_W}" y1="${top + 15}" x2="${COL_M}" y2="${top + 15}" stroke="#9C27B0" stroke-width="1.4"/>`);
    parts.push(edgeLabel((COL_L + BOX_W + COL_M) / 2, top + 11, `động ${c.y}`, '#9C27B0'));
    parts.push(`<line x1="${COL_L + BOX_W / 2}" y1="${top + 42}" x2="${COL_M + 26}" y2="${top + BOX_H}" stroke="#FFB300" stroke-width="1.4"/>`);
    parts.push(edgeLabel(COL_L + BOX_W / 2 + 34, top + 39, `động ${c.x}`, '#FFB300'));

    parts.push(`<line x1="${COL_R}" y1="${top + 57}" x2="${COL_M + BOX_W}" y2="${top + 57}" stroke="#FFB300" stroke-width="1.4"/>`);
    parts.push(edgeLabel(242, top + 53, `động ${c.x}`, '#FFB300'));
    parts.push(`<line x1="${COL_R + BOX_W / 2}" y1="${top + BOX_H}" x2="${COL_M + BOX_W - 26}" y2="${top + 42}" stroke="#9C27B0" stroke-width="1.4"/>`);
    parts.push(edgeLabel(COL_R + BOX_W / 2 - 34, top + 39, `động ${c.y}`, '#9C27B0'));

    parts.push(`<line x1="${COL_M + BOX_W / 2}" y1="${top + BOX_H}" x2="${COL_M + BOX_W / 2}" y2="${top + 42}" stroke="#4CAF50" stroke-width="1.4" stroke-dasharray="3 2"/>`);
  }

  parts.push(`<rect x="4" y="372" width="352" height="22" rx="8" fill="var(--surface2)" stroke="#888" stroke-width="1.6"/>`);
  parts.push(`<text x="180" y="387" text-anchor="middle" font-size="9" font-weight="700" fill="var(--text)">B · quẻ đối ứng: ${escX(shortOf(m.b))}</text>`);
  parts.push('</svg>');
  return parts.join('');
}
