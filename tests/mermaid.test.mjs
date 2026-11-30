import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const hexagrams = JSON.parse(fs.readFileSync(new URL('../data/hexagrams.json', import.meta.url), 'utf8')).list;
const gsSource = fs.readFileSync(new URL('../apps-script/Mermaid.gs', import.meta.url), 'utf8');

function runGenerator(stt) {
  const rows = [Array(20).fill('')];
  for (const h of hexagrams) {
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
  return { code: cells.I1, status: cells.H1 };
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

test('Mermaid: STT 1–64 chạy được, 37 cạnh, 33 cạnh được tô màu', () => {
  for (const stt of [1, 37, 64]) {
    const { code, status } = runGenerator(stt);
    assert.match(status, /Hoàn thành/);
    const edges = parseEdges(code);
    assert.equal(edges.length, 37);
    const styled = [...code.matchAll(/linkStyle ([\d,]+) stroke:#/g)].flatMap((m) => m[1].split(',').map(Number));
    assert.equal(styled.length, 33);
    for (const i of styled) assert.ok(edges[i], `linkStyle trỏ ra ngoài: ${i}`);
  }
});

test('Mermaid: nhóm màu khớp đúng loại cạnh', () => {
  const { code } = runGenerator(37);
  const edges = parseEdges(code);
  const groups = {};
  for (const m of code.matchAll(/linkStyle ([\d,]+) stroke:#([0-9A-Fa-f]{6})/g)) {
    groups[m[2].toUpperCase()] = m[1].split(',').map(Number).map((i) => edges[i]);
  }
  for (const e of groups['9C27B0']) assert.match(e, /^[AB]_x\d -- "động [456]" --> End/);
  for (const e of groups['FFB300']) assert.match(e, /^[AB]_y\d -- "động [123]" --> End/);
  for (const e of groups['4CAF50']) assert.match(e, /x--x/);
  for (const e of groups['D50000']) assert.match(e, /^A -- "động [135]"/);
  for (const e of groups['2962FF']) assert.match(e, /^A -- "động [246]"/);
  for (const e of groups['FF9800']) assert.match(e, /^B_[xy]\d -- "động [135]" --- B/);
  for (const e of groups['00BCD4']) assert.match(e, /^B_[xy]\d -- "động [246]" --- B/);
});