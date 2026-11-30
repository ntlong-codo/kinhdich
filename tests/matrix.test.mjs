import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { initStore, hexById } from '../assets/js/data.js';
import { buildMatrix, mermaidCode, matrixSVG } from '../assets/js/matrix.js';

const list = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8')).list;
initStore({ hexagrams: list });

const gsSource = fs.readFileSync(new URL('../apps-script/Mermaid.gs', import.meta.url), 'utf8');

function gsCode(stt) {
  const rows = [Array(20).fill('')];
  for (const h of list) {
    const row = Array(20).fill('');
    row[0] = h.id;
    row[2] = h.name;
    h.bian.forEach((id, i) => { row[9 + i] = id; });
    row[19] = h.transforms.opposite;
    rows.push(row);
  }
  const cells = { B1: stt, G1: true, H1: '', I1: '' };
  const sheet = (name) => ({
    getName: () => name,
    getRange(row, col, numRows, numCols) {
      if (typeof row === 'string') {
        return { getValue: () => cells[row], setValue: (v) => { cells[row] = v; } };
      }
      return {
        getValues: () => rows.slice(row - 1, row - 1 + numRows).map((r) => r.slice(col - 1, col - 1 + numCols)),
      };
    },
  });
  const ma = sheet('Ma_Tran');
  const dm = sheet('DM64');
  const ctx = {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: (n) => (n === 'DM64' ? dm : ma) }),
      flush: () => {},
    },
  };
  vm.createContext(ctx);
  vm.runInContext(gsSource, ctx);
  ctx.generateMermaidMatrix(ma);
  return cells.I1;
}

function parseEdges(code) {
  const edges = [];
  for (const line of code.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (/^(%%|classDef|style |linkStyle|subgraph|flowchart|config:|layout:)/.test(t) || t === 'end' || t === '---') continue;
    if (t.includes('-->') || t.includes('---') || t.includes('x--x') || t.includes('~~~')) edges.push(t);
  }
  return edges;
}

test('ma trận web: mã Mermaid trùng khít bản Apps Script 2026', () => {
  for (const stt of [1, 37, 64]) {
    const js = mermaidCode(hexById(stt));
    assert.equal(js, gsCode(stt), `quẻ ${stt} lệch mã Mermaid`);
    assert.equal(parseEdges(js).length, 37);
    const styled = [...js.matchAll(/linkStyle ([\d,]+) stroke:#/g)].flatMap((m) => m[1].split(',').map(Number));
    assert.equal(styled.length, 33);
  }
});

test('ma trận web: dựng đủ 3 cặp, End2 là đối ứng của End', () => {
  const m = buildMatrix(hexById(37));
  assert.equal(m.caps.length, 3);
  assert.equal(m.b.id, hexById(37).transforms.opposite);
  for (const c of m.caps) {
    assert.equal(c.ax.id, hexById(37).bian[c.x - 1]);
    assert.equal(c.ay.id, hexById(37).bian[c.y - 1]);
    assert.equal(c.end.id, c.ax.bian[c.y - 1]);
    assert.equal(c.end2.id, c.end.transforms.opposite);
  }
});

test('ma trận web: SVG đủ nhãn, không lọt undefined', () => {
  const svg = matrixSVG(hexById(37), 3);
  assert.match(svg, /^<svg/);
  assert.match(svg, /A · quẻ chủ/);
  assert.match(svg, /B · quẻ đối ứng/);
  assert.match(svg, /Cặp 3 · hào 3 Nội/);
  assert.match(svg, /đang xét hào 3/);
  assert.doesNotMatch(svg, /undefined|NaN/);
});
