// Panel Ma Trận 384: hiển thị cạnh hào động (Lá N ↔ Lá N') khi người dùng chọn quẻ + hào.

import { loadLines } from './data.js';
import { shortName } from './core.js';
import { esc, nl2br } from './render.js';
import { dm384Edge, dm384Read } from './matrix384.js';

const UI = {
  vi: {
    title: 'Ma Trận 384 · cạnh hào động',
    edge: 'Lá',
    lotNote: 'Số Lá là ô trong Ma Trận 384 (6 ô/quẻ), không phải số quẻ Văn Vương.',
    from: 'quẻ chủ',
    to: 'quẻ biến',
    bit: 'bit',
    before: 'trước',
    after: 'sau',
    position: 'Vị trí',
    lower: 'Nội quái (hào 1–3)',
    upper: 'Ngoại quái (hào 4–6)',
    cell: 'Ô chủ',
    cellTarget: 'Ô biến',
    row: 'Hàng',
    col: 'Cột',
    block: 'Khối',
    tableHead: ['Hào', 'Bit chủ', 'Bit biến', 'Lá chủ', 'Lá biến', 'Loại'],
    kindEdge: 'Cạnh động',
    kindContext: 'Dịch ngữ cảnh',
    kept: 'giữ bit',
    flipped: 'lật bit',
    digits: 'Chữ số Lá',
    odd: 'lẻ (dương)',
    even: 'chẵn (âm)',
    zero: 'số 0 (đức tin ẩn)',
    axes: 'Trục Lạc Thư nêu trong ô',
    axesShared: 'Trục chung chủ ↔ biến',
    axesNone: 'Ô không nêu trục nào.',
    canonical: 'chuẩn',
    anomaly: 'ngoại lệ',
    digitDiff: 'Chênh chữ số Lá',
    added: 'thêm',
    removed: 'mất',
    reciprocalYes: 'hai chiều xác nhận',
    reciprocalNo: 'một chiều',
    matrixText: 'Nguyên văn lời bình Ma Trận của ô',
    note: 'Ba lớp đọc tách biệt: (1) nhị phân — chỉ hào đang chọn lật bit; (2) Ma Trận 384 — cả khối 6 ô dời sang vị trí quẻ mới nên 5 hào còn vẫn đổi số Lá dù giữ bit; (3) Lạc Thư — đọc chữ số/trục của ô. Nhiều hào động không phải một cạnh mà là chuỗi cạnh.',
    unavailable: 'Chưa tính được Ma Trận 384 cho lựa chọn này.',
    quickPick: 'Thử từng hào',
    multiNote: (k) => `${k} hào động — Ma Trận 384 không có một cạnh duy nhất; đây là ${k} cạnh đọc theo chuỗi.`,
  },
  en: {
    title: 'Matrix 384 · moving-line edge',
    edge: 'Lot',
    lotNote: 'Lot numbers index the 384 matrix cells (6 per hexagram), not King Wen ids.',
    from: 'host hexagram',
    to: 'changed hexagram',
    bit: 'bit',
    before: 'before',
    after: 'after',
    position: 'Position',
    lower: 'Inner trigram (lines 1–3)',
    upper: 'Outer trigram (lines 4–6)',
    cell: 'Source cell',
    cellTarget: 'Target cell',
    row: 'Row',
    col: 'Col',
    block: 'Block',
    tableHead: ['Line', 'Src bit', 'Tgt bit', 'Src lot', 'Tgt lot', 'Kind'],
    kindEdge: 'Moving edge',
    kindContext: 'Context shift',
    kept: 'bit kept',
    flipped: 'bit flipped',
    digits: 'Lot digits',
    odd: 'odd (yang)',
    even: 'even (yin)',
    zero: 'digit 0 (hidden faith)',
    axes: 'Lo Shu axes stated in the cell',
    axesShared: 'Axes shared by both cells',
    axesNone: 'No axis stated in this cell.',
    canonical: 'canonical',
    anomaly: 'variant',
    digitDiff: 'Lot digit difference',
    added: 'added',
    removed: 'removed',
    reciprocalYes: 'two-way confirmed',
    reciprocalNo: 'one-way',
    matrixText: 'Original matrix commentary of the cell',
    note: 'Three separate reading layers: (1) binary — only the chosen line flips a bit; (2) Matrix 384 — the whole 6-cell block moves to the new hexagram, so the other five lines keep their bit but change lot number; (3) Lo Shu — reading the cell digits and axes. Several moving lines form a path of edges, not one edge.',
    unavailable: 'Matrix 384 is unavailable for this selection.',
    quickPick: 'Try each line',
    multiNote: (k) => `${k} moving lines — Matrix 384 has no single edge here; these are ${k} edges read as a chain.`,
  },
  zh: {
    title: '384 矩阵 · 动爻之边',
    edge: '第',
    lotNote: '序号指 384 格（每卦 6 格），不是文王卦号。',
    from: '主卦',
    to: '变卦',
    bit: '爻象',
    before: '变前',
    after: '变后',
    position: '位置',
    lower: '内卦（初–三爻）',
    upper: '外卦（四–上爻）',
    cell: '主格',
    cellTarget: '变格',
    row: '行',
    col: '列',
    block: '块',
    tableHead: ['爻', '主象', '变象', '主序号', '变序号', '类型'],
    kindEdge: '动爻边',
    kindContext: '语境转移',
    kept: '爻象未变',
    flipped: '爻象已变',
    digits: '序号数字',
    odd: '奇（阳）',
    even: '偶（阴）',
    zero: '数字 0（阴信）',
    axes: '格文所述洛书轴',
    axesShared: '两格共通轴',
    axesNone: '此格未述轴。',
    canonical: '标准',
    anomaly: '异文',
    digitDiff: '序号数字差异',
    added: '增',
    removed: '减',
    reciprocalYes: '双向确认',
    reciprocalNo: '单向',
    matrixText: '此格矩阵原文',
    note: '三层分开读：一、二进制只有所选爻变；二、384 矩阵整块六格随新卦位移，故其余五爻虽不变象仍换序号；三、洛书读序号数字与轴。多爻动是边的路径，不是单边。',
    unavailable: '此选择无法计算 384 矩阵。',
    quickPick: '逐爻试看',
    multiNote: (k) => `${k} 爻动：384 矩阵此处没有单一边，而是 ${k} 条边依序成链。`,
  },
  ja: {
    title: '384マトリクス · 動爻の辺',
    edge: '番',
    lotNote: '番号は384マス（1卦6マス）の位置で、文王の卦番号ではありません。',
    from: '主卦',
    to: '変卦',
    bit: '爻',
    before: '前',
    after: '後',
    position: '位置',
    lower: '内卦（初〜三爻）',
    upper: '外卦（四〜上爻）',
    cell: '主マス',
    cellTarget: '変マス',
    row: '行',
    col: '列',
    block: 'ブロック',
    tableHead: ['爻', '主', '変', '主番号', '変番号', '種別'],
    kindEdge: '動爻の辺',
    kindContext: '文脈の移動',
    kept: '爻は不変',
    flipped: '爻が反転',
    digits: '番号の数字',
    odd: '奇（陽）',
    even: '偶（陰）',
    zero: '数字0（陰信）',
    axes: 'マス文中の洛書の軸',
    axesShared: '両マス共通の軸',
    axesNone: 'このマスに軸の記載なし。',
    canonical: '標準',
    anomaly: '変体',
    digitDiff: '番号の数字の差',
    added: '加',
    removed: '減',
    reciprocalYes: '双方向確認',
    reciprocalNo: '単方向',
    matrixText: 'このマスのマトリクス原文',
    note: '三層を分けて読む：①二進では選んだ爻だけ反転、②384マトリクスでは6マス/blockが新卦へ移るので他5爻は爻を保っても番号が変わる、③洛書は番号の数字と軸。多爻動は辺の経路であり単一の辺ではない。',
    unavailable: 'この選択では384マトリクスを計算できません。',
    quickPick: '各爻で試す',
    multiNote: (k) => `${k}爻が動くため、384マトリクスに単一の辺は存在せず、${k}本の辺を順に読む。`,
  },
  ko: {
    title: '384 매트릭스 · 동작 변효',
    edge: '번',
    lotNote: '번호는 384칸(괘당 6칸) 위치이며 문왕 괘번이 아닙니다.',
    from: '주괘',
    to: '변괘',
    bit: '효',
    before: '전',
    after: '후',
    position: '위치',
    lower: '내괘(초~삼효)',
    upper: '외괘(사~상효)',
    cell: '주 칸',
    cellTarget: '변 칸',
    row: '행',
    col: '열',
    block: '블록',
    tableHead: ['효', '주', '변', '주 번호', '변 번호', '종류'],
    kindEdge: '동작 변',
    kindContext: '문맥 이동',
    kept: '효 유지',
    flipped: '효 반전',
    digits: '번호 숫자',
    odd: '홀(陽)',
    even: '짝(陰)',
    zero: '숫자 0(음신)',
    axes: '칸 본문에 명시된 낙서 축',
    axesShared: '두 칸 공통 축',
    axesNone: '이 칸에는 축이 없음.',
    canonical: '표준',
    anomaly: '이형',
    digitDiff: '번호 숫자 차이',
    added: '추가',
    removed: '제거',
    reciprocalYes: '양방향 확인',
    reciprocalNo: '단방향',
    matrixText: '이 칸의 매트릭스 원문',
    note: '세 층을 나누어 읽는다: ① 이진에서는 선택한 효만 반전한다. ② 384 매트릭스는 블록의 6칸이 새 괘로 옮겨 가므로 나머지 5효도 효는 그대로라도 번호가 바뀐다. ③ 낙서는 칸의 숫자와 축으로 읽는다. 다동효는 하나의 변이 아니라 여러 변의 경로이다.',
    unavailable: '이 선택에 대해 384 매트릭스를 계산할 수 없음.',
    quickPick: '각 효로 보기',
    multiNote: (k) => `${k}개 효가 움직이면 384 매트릭스에 하나의 변은 없으며, ${k}개의 변을 순서대로 읽는다.`,
  },
};

function pickLang() {
  try {
    const saved = String(localStorage.getItem('kd-lang') || '').toLowerCase();
    for (const key of ['vi', 'en', 'zh', 'ja', 'ko']) if (saved.startsWith(key)) return key;
  } catch { /* localStorage bị chặn */ }
  const nav = typeof navigator !== 'undefined' ? String(navigator.language || '').toLowerCase() : 'vi';
  for (const key of ['zh', 'ja', 'ko']) if (nav.startsWith(key)) return key;
  return 'vi';
}

function bitGlyph(bit) {
  return bit ? '━━━' : '━━ ━━';
}

function axesList(axes, L) {
  if (!axes.length) return `<p class="muted small">${esc(L.axesNone)}</p>`;
  return `<div class="m384-axes">${axes.map((a) => `<span class="pill ${a.canonical ? 'blue' : 'red'}" title="×${a.count}">${esc(a.key)} · ${esc(a.canonical ? L.canonical : L.anomaly)} ×${a.count}</span>`).join('')}</div>`;
}

function lotBlock(label, info, L) {
  const parity = `${info.oddCount} ${esc(L.odd)} · ${info.evenCount} ${esc(L.even)}${info.zeroCount ? ` · ${info.zeroCount} ${esc(L.zero)}` : ''}`;
  return `<div class="m384-lot">
    <div class="m384-lot-head"><span class="pill gold">${esc(label)}</span><strong>${L.edge} ${info.lot}</strong></div>
    <div class="small muted">${esc(L.digits)}: <b>${info.digits.join(' · ')}</b> — ${parity}</div>
    <div class="small">${esc(L.axes)}:</div>
    ${axesList(info.explicitAxes, L)}
    ${info.matrixText ? `<details><summary>${esc(L.matrixText)}</summary><div class="body">${nl2br(info.matrixText)}</div></details>` : ''}
  </div>`;
}

export async function matrix384PanelHTML(hexId, line, opts = {}) {
  const L = UI[pickLang()];
  const id = Number(hexId);
  const n = Number(line);
  if (!id || n < 1 || n > 6) return '';
  let edge;
  try {
    edge = dm384Edge(id, n);
  } catch {
    return `<div class="card m384-panel"><p class="muted small">${esc(L.unavailable)}</p></div>`;
  }
  const [srcLines, tgtLines] = await Promise.all([
    loadLines(edge.sourceHexId).catch(() => null),
    loadLines(edge.targetHexId).catch(() => null),
  ]);
  const read = dm384Read(edge.sourceHexId, n, {
    sourceMatrix: srcLines?.[String(n)]?.matrix || '',
    targetMatrix: tgtLines?.[String(n)]?.matrix || '',
  });
  const e = read.edge;
  const src = e.sourceHex;
  const tgt = e.targetHex;
  const rows = e.lineCompare.map((r) => `<tr class="${r.bitChanged ? 'm384-changed' : ''}">
      <td>${r.line}</td>
      <td>${bitGlyph(r.sourceBit)} ${r.sourceBit}</td>
      <td>${bitGlyph(r.targetBit)} ${r.targetBit}</td>
      <td>${r.sourceLot}</td>
      <td>${r.targetLot}</td>
      <td><span class="pill ${r.kind === 'edge' ? 'red' : 'cyan'}">${esc(r.kind === 'edge' ? L.kindEdge : L.kindContext)}</span>${r.lotChanged && !r.bitChanged ? ` <span class="muted small">(${esc(L.kept)})</span>` : ''}</td>
    </tr>`).join('');
  const diff = read.digitCompare;
  const diffText = [...diff.added.map((d) => `${L.added} ${d.digit}${d.count > 1 ? `×${d.count}` : ''}`),
    ...diff.removed.map((d) => `${L.removed} ${d.digit}${d.count > 1 ? `×${d.count}` : ''}`)].join(' · ') || '—';
  const picker = opts.hrefs ? `<div class="chips m384-picker"><span class="muted small">${esc(L.quickPick)}:</span>${[1, 2, 3, 4, 5, 6].map((k) => `<a class="chip${k === n ? ' active' : ''}" href="#/que/${id}?line=${k}">${k}</a>`).join('')}</div>` : '';
  const multi = Array.isArray(opts.movingLines) && opts.movingLines.length > 1
    ? `<div class="method-note">${esc(L.multiNote(opts.movingLines.length))}</div>` : '';

  return `<div class="card m384-panel">
    ${multi}
    <div class="card-title">
      <h3>${esc(L.title)} · ${esc(L.tableHead[0])} ${n}</h3>
      <span class="pill gold">${L.edge} ${e.sourceLot} ↔ ${L.edge} ${e.targetLot}</span>
      <span class="pill ${e.reciprocal ? 'green' : 'red'}">${esc(e.reciprocal ? L.reciprocalYes : L.reciprocalNo)}</span>
    </div>
    <div class="m384-head">
      <span class="pill">${esc(shortName(src))} ${L.from}</span>
      <span class="muted">→</span>
      <span class="pill">${esc(shortName(tgt))} ${L.to}</span>
      <span class="muted small">${L.bit} ${L.before} ${e.source.bits.join('')} → ${L.after} ${e.target.bits.join('')}</span>
    </div>
    <p class="muted small">${esc(L.lotNote)} ${esc(L.position)}: ${esc(e.line <= 3 ? L.lower : L.upper)} · ${L.row} ${e.source.row + 1}→${e.target.row + 1}, ${L.col} ${e.source.col + 1}→${e.target.col + 1}, ${L.block} ${e.source.blockIndex}→${e.target.blockIndex}.</p>
    <div class="board-wrap"><table class="board m384-table" style="min-width:420px">
      <thead><tr>${L.tableHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="grid two m384-lots">
      ${lotBlock(L.cell, read.sourceLotInfo, L)}
      ${lotBlock(L.cellTarget, read.targetLotInfo, L)}
    </div>
    <div class="small">${esc(L.digitDiff)}: <b>${esc(diffText)}</b></div>
    <div class="small">${esc(L.axesShared)}:</div>
    ${axesList(read.sharedExplicitAxes, L)}
    ${picker}
    <div class="method-note">${esc(L.note)}</div>
  </div>`;
}

export async function matrix384PanelsHTML(hexId, lines = [], opts = {}) {
  const uniq = [...new Set(lines.map(Number).filter((n) => n >= 1 && n <= 6))];
  const parts = [];
  for (const [i, n] of uniq.entries()) parts.push(await matrix384PanelHTML(hexId, n, { ...opts, movingLines: i === 0 ? uniq : null }));
  return parts.filter(Boolean).join('');
}
