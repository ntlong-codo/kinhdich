// Bố cục đọc quẻ khi có 1 hào động: văn bản hào động của quẻ chủ và quẻ biến đặt lên đầu, phần còn lại ẩn sau nút mở.

import { hexById, loadLines, textOf } from './data.js';
import { shortName } from './core.js';
import { briefHTML, elementPill, esc, nl2br } from './render.js';
import { dm384Read } from './matrix384.js';
import { dm384Labels, dm384Lang, matrix384PanelHTML } from './matrix384Panel.js';
import { HEX_ART_FIGURE, hexagramArtPath, hexagramArtSVG } from './hexArt.js';
import {
  dm384Automorphisms,
  dm384GridLaw,
  dm384PalaceOf,
  dm384ParallelEdge,
  dm384Parity,
} from './structure384.js';

const TRANSFORM_LABELS = {
  vi: { complement: '错 · lật cả 6 hào', reverse: '综 · lộn ngược', mirror: '反 · gương 6 hào', opposite: '對 · đối quái', nuclear: '互 · hỗ quái', anti: '反综 · phản đảo' },
  en: { complement: '錯 · six lines flipped', reverse: '綜 · reversed', mirror: '反 · mirrored', opposite: '對 · opposite', nuclear: '互 · nuclear', anti: '反綜 · reversed mirror' },
  zh: { complement: '错卦 · 六爻全变', reverse: '综卦 · 颠倒', mirror: '反卦 · 镜像', opposite: '对卦', nuclear: '互卦', anti: '反综' },
  ja: { complement: '錯卦 · 六爻反転', reverse: '綜卦 · 倒掛', mirror: '反卦 · 鏡像', opposite: '対卦', nuclear: '互卦', anti: '反綜' },
  ko: { complement: '錯卦 · 六爻 반전', reverse: '綜卦 · 전도', mirror: '反卦 · 거울', opposite: '對卦', nuclear: '互卦', anti: '反綜' },
};
const LINE_FIELDS = [
  ['briefLine', ['brief'], true],
  ['hanVietLabel', ['full']],
  ['forecastLabel', ['forecast', 'advice']],
  ['originalLabel', ['source']],
  ['kmLabel', ['km']],
  ['linhSoLabel', ['poem', 'original', 'meaning']],
  ['synthesisLabel', ['synthesis']],
  ['commentLabel', ['comment', 'conclusion', 'other']],
];

function para(text) {
  return text ? `<p class="hx-para">${nl2br(text)}</p>` : '';
}

function detailsBlock(label, inner, open = false) {
  if (!inner) return '';
  return `<details${open ? ' open' : ''}><summary>${esc(label)}</summary><div class="body">${inner}</div></details>`;
}

/** Một cột văn bản hào động: hàng tab 384 mở sẵn, các lớp luận giải khác thu gọn. */
function lineDoc(label, info, obj, L, opts = {}) {
  if (!obj) return `<article class="hx-line-doc"><h4>${esc(label)}</h4><p class="muted small">${esc(L.unavailable)}</p></article>`;
  const p = info.parse || {};
  const pills = [
    `<span class="pill gold">${L.edge} ${info.lot}</span>`,
    obj.grade ? `<span class="grade">${esc(obj.grade)}</span>` : '',
    p.state ? `<span class="pill cyan">${esc(L.stateLabel)}: ${esc(p.state)}</span>` : '',
    `<span class="pill ${p.lotSelfMatch ? 'green' : ''}">${p.lotSelfMatch ? esc(L.lotSelfYes) : esc(L.lotSelfNo)}</span>`,
    `<span class="pill">${esc(L.digits)} <b>${info.digits.join('·')}</b> · ${info.oddCount} ${esc(L.odd)} · ${info.evenCount} ${esc(L.even)}${info.zeroCount ? ` · ${info.zeroCount} ${esc(L.zero)}` : ''}</span>`,
  ].filter(Boolean).join('');
  const axes = (info.explicitAxes || []).length
    ? `<div class="m384-axes">${info.explicitAxes.map((a) => `<span class="pill ${a.canonical ? 'blue' : 'red'}" title="×${a.count}">${esc(a.key)} · ${esc(a.canonical ? L.canonical : L.anomaly)}</span>`).join('')}</div>` : '';
  const foreign = (p.foreignLots || []).length
    ? `<p class="muted small">${esc(L.lotRefsLabel)}: ${p.foreignLots.map((n) => `<b>${n}</b>`).join(' · ')}</p>` : '';
  const fields = LINE_FIELDS.map(([key, names, open]) => {
    const html = names.map((f) => para(obj[f])).join('');
    return detailsBlock(L[key], html, Boolean(open));
  }).join('');
  const sentiment = [obj.kmSentiment, obj.cdSentiment].filter(Boolean).map((s) => `<span class="pill">${esc(s)}</span>`).join('');

  return `<article class="hx-line-doc">
    <h4>${esc(label)}</h4>
    <div class="hx-pills">${pills}</div>
    ${obj.intro ? `<p class="small muted">${nl2br(obj.intro)}</p>` : ''}
    ${p.epigraph ? `<blockquote class="hx-epi"><span class="hx-epi-label">${esc(L.epigraph)}</span>${nl2br(p.epigraph)}</blockquote>` : ''}
    ${p.translation ? `<p class="hx-trans">${nl2br(p.translation)}</p>` : ''}
    <div class="hx-384">
      <div class="hx-384-title">${esc(L.analysisTitle)}</div>
      ${(p.analysis || []).map(para).join('')}
      ${axes}
      ${(p.verdicts || []).map((v) => `<p class="hx-verdict">${esc(v)}</p>`).join('')}
      ${foreign}
      ${(p.extras || []).map((x) => detailsBlock(x.title, para(x.text))).join('')}
      ${p.credit ? `<p class="muted small">${esc(L.creditLabel)}: ${esc(p.credit)}</p>` : ''}
    </div>
    ${fields}
    ${sentiment ? `<div class="hx-pills">${sentiment}</div>` : ''}
    ${opts.href ? `<a class="btn ghost small" href="${esc(opts.href)}">${esc(shortName(opts.hex))} · ${esc(L.edge)} ${info.lot}</a>` : ''}
  </article>`;
}

function palaceTable(id, L) {
  const { chain, index } = dm384PalaceOf(id);
  const rows = chain.stages.map((s, i) => `<tr class="${i === index ? 'hx-here' : ''}">
      <td>${esc(s.type)}</td>
      <td><a href="#/que/${s.hexId}">${esc(shortName(hexById(s.hexId)))}</a>${i === index ? ` <span class="muted small">· ${esc(L.youAreHere)}</span>` : ''}</td>
      <td>${s.stepFromPrev}</td>
      <td>${s.distanceFromRoot}</td>
      <td>${s.shi}</td>
      <td>${i === 0 ? '—' : s.edgeIsReal384 ? esc(L.realEdge) : esc(L.fakeEdge)}</td>
    </tr>`).join('');
  return `<p class="small muted">${esc(L.palaceNote)}</p>
    <div class="board-wrap"><table class="board hx-table">
      <thead><tr>${L.palaceTableHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p class="small">${esc(chain.name)} · ${esc(chain.element)} · ${chain.realEdges}/${chain.totalEdges} ${esc(L.kindEdge)} 384.</p>`;
}

function automorphismTable(parallel, L, lang) {
  const auto = dm384Automorphisms();
  const names = TRANSFORM_LABELS[lang] || TRANSFORM_LABELS.vi;
  const rows = Object.values(auto).map((a) => `<tr class="${a.isAutomorphism ? 'hx-yes' : ''}">
      <td>${esc(names[a.key] || a.key)}</td>
      <td>${a.holds}/${a.checked}</td>
      <td><span class="pill ${a.isAutomorphism ? 'green' : 'red'}">${esc(a.isAutomorphism ? L.autoYes : L.autoNo)}</span></td>
    </tr>`).join('');
  const twin = parallel ? `<p class="small">${esc(L.parallelTitle)}: <b>${esc(shortName(parallel.edge.sourceHex))} ${L.edge} ${parallel.edge.sourceLot} ↔ ${parallel.edge.targetLot}</b> · ${L.from} ${L.edge} ${parallel.mirrorOf.sourceLot} ↔ ${parallel.mirrorOf.targetLot} · ${L.hammingLabel} ${e_ham(parallel)}.` : '';
  return `<p class="small muted">${esc(L.autoNote)}</p>
    <div class="board-wrap"><table class="board hx-table">
      <thead><tr>${L.autoTableHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>${twin}`;
}

function e_ham(parallel) {
  const a = parallel.mirrorOf.sourceHex.bits;
  const b = parallel.edge.sourceHex.bits;
  let d = 0;
  for (let i = 0; i < 6; i += 1) if (a[i] !== b[i]) d += 1;
  return d;
}

function gridTable(id, line, L) {
  const law = dm384GridLaw();
  const coord = law.cells.find((c) => c.hexId === Number(id));
  const rows = [1, 2, 3, 4, 5, 6].map((n) => {
    const p = law.perLine[n];
    return `<tr class="${n === Number(line) ? 'hx-here' : ''}">
      <td>${n}</td><td>${p.trigram === 'noi' ? esc(L.lower) : esc(L.upper)}</td><td>${p.shifts.join(' , ')}</td><td>${p.isTranslation ? '—' : esc(L.shiftNo)}</td>
    </tr>`;
  }).join('');
  const where = coord ? `<p class="small">${L.block} <b>${coord.blockIndex}</b> · ${L.row} ${coord.row + 1} · ${L.col} ${coord.col + 1} · E ${coord.eNgoai}/${coord.eNoi} · ${L.shiftCol || ''} ${coord.shift} → ${coord.lawHolds ? `${coord.eNgoai}+${coord.shift}≡${coord.eNoi} (mod 8)` : '≠'}.</p>` : '';
  return `<p class="small muted">${esc(L.gridNote)}</p>${where}
    <div class="board-wrap"><table class="board hx-table">
      <thead><tr>${L.shiftHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

function sixLinesDetails(label, lines, hex, activeLine, L) {
  if (!lines) return '';
  const body = [6, 5, 4, 3, 2, 1].map((n) => {
    const obj = lines[String(n)];
    if (!obj) return '';
    const role = n === hex.palace.shi ? ' · Thế' : n === hex.palace.ying ? ' · Ứng' : '';
    return `<details${n === activeLine ? ' open' : ''}><summary>${esc(L.tableHead[0])} ${n}${role} — ${esc(obj.grade || '')}</summary>
      <div class="body"><pre class="vision">${esc(obj.vision || '')}</pre>${para(obj.brief)}${detailsBlock(L.hanVietLabel, para(obj.full))}${detailsBlock(L.matrixText, para(obj.matrix))}</div>
    </details>`;
  }).join('');
  return detailsBlock(label, body);
}

/** Ảnh quẻ tự vẽ (file tĩnh) kèm mô tả chữ trong dữ liệu. */
function artDetails(hex, L) {
  const t = textOf(hex.id) || {};
  const src = hexagramArtPath(hex.id);
  const fig = `<figure class="hx-art-fig">
      <img src="${esc(src)}" alt="${esc(shortName(hex))}" width="${HEX_ART_FIGURE.width}" height="${HEX_ART_FIGURE.height}" loading="lazy">
      <figcaption><a href="${esc(src)}" target="_blank" rel="noopener">${esc(L.artFileLabel)}</a> · ${esc(L.artNote)}</figcaption>
    </figure>`;
  return detailsBlock(`${L.artTitle} · ${esc(shortName(hex))}`, `${fig}${para(t.picture)}${para(t.hinhAnh)}`);
}

function relatedPills(hex, lang) {  const names = TRANSFORM_LABELS[lang] || TRANSFORM_LABELS.vi;
  const trans = hex.transforms || {};
  return Object.keys(names).map((k) => {
    const t = trans[k] ? hexById(trans[k]) : null;
    return t ? `<a class="pill" href="#/que/${t.id}">${esc(names[k].split(' · ')[0])}: ${esc(shortName(t))}</a>` : '';
  }).join(' ');
}

export async function hexFocusHTML(id, line) {
  const L = dm384Labels();
  const lang = dm384Lang();
  const src = hexById(Number(id));
  const n = Number(line);
  if (!src || n < 1 || n > 6) return '';
  let read;
  let srcLines = null;
  let tgtLines = null;
  try {
    const ids = [Number(id)];
    const targetId = Number(src.bian?.[n - 1]);
    if (targetId) ids.push(targetId);
    const loaded = await Promise.all(ids.map((x) => loadLines(x).catch(() => null)));
    srcLines = loaded[0];
    tgtLines = loaded[1] || null;
    read = dm384Read(Number(id), n, {
      sourceMatrix: srcLines?.[String(n)]?.matrix || '',
      targetMatrix: tgtLines?.[String(n)]?.matrix || '',
    });
  } catch {
    return `<div class="card"><p class="muted">${esc(L.unavailable)}</p></div>`;
  }
  const e = read.edge;
  const srcText = textOf(e.sourceHexId) || {};
  const tgtText = textOf(e.targetHexId) || {};
  const parallel = dm384ParallelEdge(e.sourceHexId, e.line);
  const parity = dm384Parity(e.sourceHexId);
  const edgePanel = await matrix384PanelHTML(e.sourceHexId, e.line, {}).catch(() => '');
  const diff = read.digitCompare;
  const diffText = [...diff.added.map((d) => `${L.added} ${d.digit}${d.count > 1 ? `×${d.count}` : ''}`),
    ...diff.removed.map((d) => `${L.removed} ${d.digit}${d.count > 1 ? `×${d.count}` : ''}`)].join(' · ') || '—';
  const shared = (read.sharedExplicitAxes || []).map((a) => a.key).join(' · ') || '—';

  return `<div class="card hx-focus">
    <div class="hx-focus-hero">
      <div class="hx-focus-side">
        ${hexagramArtSVG(src, { id: src.id, activeLine: n, className: 'hx-art-svg', title: shortName(src) })}
        <div class="hx-focus-name"><b>${esc(shortName(src))}</b> <span class="muted small">${L.from} · ${L.edge} ${e.sourceLot}</span></div>
        <div class="hx-pills">${elementPill(src.element)} <span class="pill gold">${esc(src.palace.name)} · ${esc(src.palace.type)}</span></div>
      </div>
      <div class="hx-focus-mid">
        <div class="hx-focus-kicker">${esc(L.focusKicker)} ${n}</div>
        <div class="hx-focus-arrow">→</div>
        <div class="muted small">${L.bit} ${e.source.bits.join('')} → ${e.target.bits.join('')}</div>
        <div class="muted small">${esc(L.hammingLabel)} ${e.hammingDistance} · ${L.block} ${e.source.blockIndex}→${e.target.blockIndex}</div>
      </div>
      <div class="hx-focus-side">
        ${hexagramArtSVG(e.targetHex, { id: e.targetHexId, activeLine: n, className: 'hx-art-svg', title: shortName(e.targetHex) })}
        <div class="hx-focus-name"><b><a href="#/que/${e.targetHexId}?line=${n}">${esc(shortName(e.targetHex))}</a></b> <span class="muted small">${L.to} · ${L.edge} ${e.targetLot}</span></div>
        <div class="hx-pills">${elementPill(e.targetHex.element)} <span class="pill gold">${esc(e.targetHex.palace.name)} · ${esc(e.targetHex.palace.type)}</span></div>
      </div>
    </div>
    <div class="hx-pills">
      <span class="pill ${e.reciprocal ? 'green' : 'red'}">${esc(e.reciprocal ? L.reciprocalYes : L.reciprocalNo)}</span>
      <span class="pill">${esc(L.position)}: ${esc(e.line <= 3 ? L.lower : L.upper)}</span>
      <span class="pill">${esc(L.parityTitle)}: ${esc(parity.parity === 'even' ? L.even : L.odd)} · ${parity.yangCount}/6</span>
      ${[1, 2, 3, 4, 5, 6].map((k) => `<a class="pill${k === n ? ' gold' : ''}" href="#/que/${e.sourceHexId}?line=${k}">${L.tableHead[0]} ${k}</a>`).join('')}
    </div>
    <p class="small muted hx-art-legend">${esc(L.markNote)}</p>
  </div>

  <div class="card hx-focus-reading">
    <div class="card-title"><h3>${esc(L.readingTitle)}</h3><span class="pill red">${esc(L.focusKicker)} ${n}</span></div>
    <div class="hx-focus-cols">
      ${lineDoc(L.srcDoc, read.sourceLotInfo, srcLines?.[String(n)], L, { hex: src })}
      ${lineDoc(L.tgtDoc, read.targetLotInfo, tgtLines?.[String(n)], L, { hex: e.targetHex, href: `#/que/${e.targetHexId}?line=${n}` })}
    </div>
    <div class="hx-compare">
      <b>${esc(L.compareTitle)}</b>
      <span class="muted small">${esc(L.digitDiff)}: ${esc(diffText)}</span>
      <span class="muted small">${esc(L.axesShared)}: ${esc(shared)}</span>
    </div>
  </div>

  <div class="card hx-focus-struct">
    <div class="card-title"><h3>${esc(L.structTitle)}</h3></div>
    ${detailsBlock(L.palaceTitle, palaceTable(e.sourceHexId, L))}
    ${detailsBlock(L.autoTitle, automorphismTable(parallel, L, lang))}
    ${detailsBlock(L.gridTitle, gridTable(e.sourceHexId, n, L))}
    ${edgePanel ? detailsBlock(L.edgeTitle, `<div class="hx-inner">${edgePanel}</div>`) : ''}
  </div>

  <div class="card hx-focus-more">
    <div class="card-title">
      <h3>${esc(L.moreTitle)}</h3>
      <button class="btn ghost small" data-action="focus-toggle" data-open-label="${esc(L.expandAll)}" data-close-label="${esc(L.collapseAll)}">${esc(L.expandAll)}</button>
    </div>
    ${detailsBlock(L.overviewSrc, briefHTML(srcText))}
    ${detailsBlock(L.overviewTgt, briefHTML(tgtText))}
    ${artDetails(src, L)}
    ${sixLinesDetails(L.sixLinesSrc, srcLines, src, n, L)}
    ${sixLinesDetails(L.sixLinesTgt, tgtLines, e.targetHex, n, L)}
    ${artDetails(e.targetHex, L)}
    ${detailsBlock(L.relatedTitle, `<div class="hx-pills">${relatedPills(src, lang)}</div>`)}
  </div>`;
}
