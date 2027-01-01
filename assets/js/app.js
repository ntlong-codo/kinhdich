// Điều khiển ứng dụng: định tuyến, sự kiện, nạp dữ liệu.

import {
  loadCore, loadTexts, loadTopics, loadLinhso, loadLines, loadLthg, loadRelation,
  loadSearchIndex, loadSearchLines,
  getStore, hexById, hexByBits, searchHex,
} from './data.js';
import { calendarInfo, solarToLunar, yearPillar } from './calendar.js';
import { analyze, METHODS, groups, digitSum } from './numerology.js';
import { analyzeV2, V2_METHODS, v2Availability, digitsOf } from './numerology2.js';
import { elementRelation, flipBits } from './core.js';
import { APP_VERSION } from './version.js';
import { buildBoard } from './liuyao.js';
import { movingRule, relationTargets, LINE_NAMES } from './sodo.js';
import { matrixSVG, mermaidCode } from './matrix.js';
import { matrix384PanelHTML, matrix384PanelsHTML } from './matrix384Panel.js';
import { hexFocusHTML } from './hexFocus.js';
import {
  NAME_MODES, pairReading, personInfo, relationFacts, napAmOf,
  savedPairEntry, upsertSavedPair, removeSavedPair, sanitizeSavedPairs,
} from './relation.js';
import { SEARCH_SCOPES, prepareSearch, runSearch } from './search.js';
import {
  analysisHTML, boardHTML, bigHexSearchResults, hexDetailHTML, lineCompareHTML, lineDetailHTML,
  calendarPills, diagram, elementPill, esc, linhsoHTML, sodoHTML, relationHTML, relationTopicBody, lookupHTML,
  searchResultsHTML,
} from './render.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const state = {
  a: '', b: '', method: 'cong-day-8', dateStr: nowLocalInput(),
  result: null, topicIndex: -1,
  boardHexId: 1, boardMoving: [], boardTopicIndex: -1,
  sodoHexId: 1, sodoMoving: [], sodoDateStr: nowLocalInput(), sodoSeq: 0,
  hexSearch: '', hexActive: null, hexScope: 'name', hexLine: null,
  numInput: '', numDateStr: nowLocalInput(), numDone: false,
  numMethod: 'tach-doi', numMoving: null, numAutoLine: null,
  numHexId: 0, numLine: null, numYong: 'Thế',
  numMode: 'sim', numV2Done: false, numV2TimeOn: true, numV2Method: 'mai-hoa-hai-so',
  rel: {
    a: { name: '', gender: 'male', date: '' },
    b: { name: '', gender: 'female', date: '' },
    mode: 'khong-dau', topicIndex: -1, topicSeeded: false, done: false, result: null,
  },
  look: { dateStr: nowLocalInput(), year: '', linhsoId: '', done: false, result: null },
  booted: false,
};

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function nowLocalInput(d = new Date()) {
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return x.toISOString().slice(0, 16);
}

function dateFromInput(str) {
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return {
    name: parts[0] || 'day-so',
    id: parts[1] ? Number(parts[1]) : null,
    params: new URLSearchParams(query || ''),
  };
}

function ensureTopics() {
  if (getStore().topics.length) return Promise.resolve();
  return loadTopics().catch(() => []);
}
function ensureTexts() {
  if (getStore().texts) return Promise.resolve(getStore().texts);
  return loadTexts();
}
function ensureLinhso() {
  if (getStore().linhso.length) return Promise.resolve();
  return loadLinhso().catch(() => []);
}
function ensureLthg() {
  if (getStore().lthg.length) return Promise.resolve(getStore().lthg);
  return loadLthg();
}
function ensureRelation() {
  if (getStore().relation) return Promise.resolve(getStore().relation);
  return loadRelation();
}

/* ---------- Khung màn hình ---------- */

function banner() {
  if (location.protocol === 'file:') {
    return '<div class="banner">Bạn đang mở bằng <code>file://</code>. Trình duyệt sẽ chặn tải JSON — hãy chạy <code>npx serve</code> tại thư mục dự án hoặc đưa lên GitHub Pages.</div>';
  }
  return '';
}

function methodOptions(selected) {
  return groups().map((g) => `<optgroup label="${esc(g.label)}">${METHODS.filter((m) => m.group === g.id)
    .map((m) => `<option value="${m.key}"${m.key === selected ? ' selected' : ''}>${esc(m.label)}</option>`).join('')}</optgroup>`).join('');
}

function renderSoChuoi() {
  const m = METHODS.find((x) => x.key === state.method) || METHODS[0];
  $('#view').innerHTML = `${banner()}
    <form id="soChuoiForm" class="card" autocomplete="off">
      <div class="card-title"><h2>Luận hai chuỗi</h2><span class="pill gold">2 chuỗi → quẻ</span></div>
      <div class="grid two">
        <div class="field"><label for="inA">Chuỗi 1 — Ngoại quái</label>
          <input type="text" id="inA" inputmode="text" placeholder="Số điện thoại, dãy số, họ tên…" value="${esc(state.a)}"></div>
        <div class="field"><label for="inB">Chuỗi 2 — Nội quái</label>
          <input type="text" id="inB" inputmode="text" placeholder="Năm sinh, số nhà, mã số…" value="${esc(state.b)}"></div>
      </div>
      <div class="grid two">
        <div class="field"><label for="methodSel">Phương pháp</label>
          <select id="methodSel">${methodOptions(state.method)}</select>
          <div class="method-note" id="methodNote">${esc(m.note)}</div>
        </div>
        <div class="field"><label for="dtSo">Thời điểm luận (can chi)</label>
          <div class="row"><input type="datetime-local" id="dtSo" value="${esc(state.dateStr)}">
          <button type="button" class="btn ghost small auto" id="nowBtn">Bây giờ</button></div>
        </div>
      </div>
      <div class="chips" style="margin:4px 0 14px">
        <button type="button" class="chip" data-example="so">Số + năm</button>
        <button type="button" class="chip" data-example="ten">Hai họ tên</button>
        <button type="button" class="chip" data-example="ngay">Ngày sinh + số</button>
      </div>
      <button class="btn block" type="submit">Luận quẻ</button>
    </form>
    <div id="analysisOut">${state.result ? analysisHTML(state.result, { topics: getStore().topics, topicIndex: state.topicIndex, methodLabel: state.result.method.label }) : introHTML()}</div>`;
}

function introHTML() {
  return `<div class="card">
    <h3>Cách luận</h3>
    <p class="muted">Nhập hai chuỗi — chuỗi 1 làm Ngoại quái, chuỗi 2 làm Nội quái. Ứng dụng tách hào động, lập quẻ biến, rồi mở bàn Lục Hào với ngũ hành, lục thân, lục thú, thế ứng, tuần không và vượng suy theo tháng lệnh. Muốn luận một dãy số, dùng tab <a href="#/day-so">Dãy số</a>.</p>
    <div class="grid two">
      <div class="kv"><span class="k">Ngoại quái</span><span class="v">từ chuỗi 1</span></div>
      <div class="kv"><span class="k">Nội quái</span><span class="v">từ chuỗi 2</span></div>
      <div class="kv"><span class="k">Hào động</span><span class="v">tổng giá trị ÷ 6</span></div>
      <div class="kv"><span class="k">Quẻ biến</span><span class="v">lật hào động</span></div>
    </div>
    <div class="note">Mọi phép chia lấy dư: dư 0 quy về 8 (quái) hoặc 6 (hào). Giờ chi dùng cho Mai Hoa lấy theo thời điểm đã chọn.</div>
  </div>`;
}

/* ---------- Lục Hào ---------- */

function boardFormHTML() {
  const opts = getStore().list.map((h) => `<option value="${h.id}"${h.id === state.boardHexId ? ' selected' : ''}>${h.id}. ${esc(h.name.replace(/^\s*\d+\.\s*Quẻ\s*/, ''))}</option>`).join('');
  return `<form id="boardForm" class="card" autocomplete="off">
    <div class="card-title"><h2>Bàn Lục Hào</h2><span class="pill gold">Nạp giáp · Thế ứng</span></div>
    <div class="field"><label for="boardHexSel">Chọn quẻ</label><select id="boardHexSel">${opts}</select></div>
    <div class="grid two">
      <div class="field"><label>Hào động</label>
        <div class="chips">${[1, 2, 3, 4, 5, 6].map((n) => `<label class="chip" style="cursor:pointer"><input type="checkbox" class="mv" value="${n}"${state.boardMoving.includes(n) ? ' checked' : ''}> Hào ${n}</label>`).join('')}</div>
      </div>
      <div class="field"><label for="boardDate">Thời điểm</label>
        <div class="row"><input type="datetime-local" id="boardDate" value="${esc(state.dateStr)}">
        <button class="btn ghost small auto" type="button" id="boardNow">Bây giờ</button></div>
      </div>
    </div>
    <button class="btn block" type="submit">Lập bàn</button>
  </form>
  <div id="boardOut"><div class="loading">Đang lập bàn…</div></div>`;
}

function updateBoard() {
  const sel = $('#boardHexSel');
  if (!sel) return;
  state.boardHexId = Number(sel.value) || 1;
  state.dateStr = $('#boardDate').value || state.dateStr;
  state.boardMoving = $$('.mv:checked').map((x) => Number(x.value)).sort((a, b) => a - b);
  try {
    const cal = calendarInfo(dateFromInput(state.dateStr));
    const board = buildBoard(hexById(state.boardHexId), state.boardMoving, cal);
    $('#boardOut').innerHTML = boardHTML(board, getStore().topics, state.boardTopicIndex);
  } catch (err) {
    $('#boardOut').innerHTML = `<div class="banner">Không lập được bàn: ${esc(err.message)}</div>`;
  }
}

/* ---------- Sơ đồ quẻ ---------- */

function sodoFormHTML() {
  const opts = getStore().list.map((h) => `<option value="${h.id}"${h.id === state.sodoHexId ? ' selected' : ''}>${h.id}. ${esc(h.name.replace(/^\s*\d+\.\s*Quẻ\s*/, ''))}</option>`).join('');
  return `${banner()}
  <form id="sodoForm" class="card" autocomplete="off">
    <div class="card-title"><h2>Sơ đồ quẻ</h2><span class="pill gold">Quan hệ · Hào động</span></div>
    <div class="field"><label for="sodoHexSel">Chọn quẻ</label><select id="sodoHexSel">${opts}</select></div>
    <div class="grid two">
      <div class="field"><label>Hào động</label>
        <div class="chips">${[1, 2, 3, 4, 5, 6].map((n) => `<label class="chip" style="cursor:pointer"><input type="checkbox" class="sodo-mv" value="${n}"${state.sodoMoving.includes(n) ? ' checked' : ''}> Hào ${n}</label>`).join('')}</div>
      </div>
      <div class="field"><label for="sodoDate">Thời điểm</label>
        <div class="row"><input type="datetime-local" id="sodoDate" value="${esc(state.sodoDateStr)}">
        <button class="btn ghost small auto" type="button" id="sodoNow">Bây giờ</button></div>
      </div>
    </div>
    <button class="btn block" type="submit">Xem sơ đồ</button>
  </form>
  <div id="sodoOut"><div class="loading">Đang lập sơ đồ…</div></div>`;
}

async function updateSodo() {
  const sel = $('#sodoHexSel');
  if (!sel) return;
  const seq = ++state.sodoSeq;
  state.sodoHexId = Number(sel.value) || 1;
  state.sodoDateStr = $('#sodoDate').value || state.sodoDateStr;
  state.sodoMoving = $$('.sodo-mv:checked').map((x) => Number(x.value)).sort((a, b) => a - b);
  const hex = hexById(state.sodoHexId) || getStore().list[0];
  const out = $('#sodoOut');
  if (!hex || !out) return;
  state.sodoHexId = hex.id;
  const moving = state.sodoMoving;
  try {
    const cal = calendarInfo(dateFromInput(state.sodoDateStr));
    const rule = movingRule(hex, moving);
    const rels = relationTargets(hex, moving);
    const board = buildBoard(hex, moving, cal);
    const bianBoard = rule.bian ? buildBoard(rule.bian, [], cal) : null;
    const base = {
      hex, moving, cal, dateStr: state.sodoDateStr, board, bianBoard, rule, rels,
    };
    $('#sodoOut').innerHTML = sodoHTML({ ...base, texts: getStore().texts, pending: true });

    const needMain = rule.refs.some((ref) => ref.kind === 'line' && ref.side === 'main');
    const needBian = rule.refs.some((ref) => ref.kind === 'line' && ref.side === 'bian');
    const [texts, mainLines, bianLines] = await Promise.all([
      ensureTexts().catch(() => ({})),
      needMain ? loadLines(hex.id).catch(() => null) : Promise.resolve(null),
      needBian && rule.bian ? loadLines(rule.bian.id).catch(() => null) : Promise.resolve(null),
    ]);
    if (seq !== state.sodoSeq || !$('#sodoOut')) return;
    $('#sodoOut').innerHTML = sodoHTML({ ...base, texts, mainLines, bianLines, pending: false });
    const m384 = $('#sodoM384');
    if (m384 && moving.length) {
      m384.innerHTML = await matrix384PanelsHTML(hex.id, moving);
      if (seq !== state.sodoSeq) return;
    }
  } catch (err) {
    if (seq !== state.sodoSeq || !$('#sodoOut')) return;
    $('#sodoOut').innerHTML = `<div class="banner">Không lập được sơ đồ: ${esc(err.message)}</div>`;
  }
}

/* ---------- 64 quẻ & tìm kiếm toàn văn ---------- */

const searchCache = { hexPrepared: null, linePrepared: null };
const SEARCH_PLACEHOLDER = {
  name: 'Tìm theo tên, số quẻ, hành, nhị phân…',
  full: 'Nhập từ khóa — không dấu vẫn tìm được…',
};
let searchSeq = 0;
let searchTimer = null;

function hexScopeInfo(scope) {
  return SEARCH_SCOPES.find((s) => s.key === scope) || SEARCH_SCOPES[0];
}

function hexScreenHTML(activeId) {
  const scope = state.hexScope;
  const info = hexScopeInfo(scope);
  const placeholder = scope === 'name' ? SEARCH_PLACEHOLDER.name : SEARCH_PLACEHOLDER.full;
  return `${banner()}
    <div class="card">
      <div class="card-title"><h2>64 quẻ</h2><span class="pill">Tìm kiếm</span></div>
      <div class="chips">${SEARCH_SCOPES.map((s) => `<button type="button" class="chip${scope === s.key ? ' active' : ''}" data-action="hex-scope" data-scope="${s.key}">${esc(s.label)}</button>`).join('')}</div>
      <input type="search" id="hexSearch" placeholder="${esc(placeholder)}" value="${esc(state.hexSearch)}">
      <div class="method-note" id="hexScopeNote">${esc(info.note)}</div>
    </div>
    <div id="hexGrid"${scope === 'name' ? '' : ' hidden'}>${scope === 'name' ? bigHexSearchResults(searchHex(state.hexSearch)) : ''}</div>
    <div id="searchOut"${scope === 'name' ? ' hidden' : ''}></div>
    <div id="hexDetail">${activeId ? '<div class="loading">Đang nạp luận giải…</div>' : '<div class="card"><p class="muted">Chọn một quẻ để xem đại ý, sáu hào và các quẻ biến đổi.</p></div>'}</div>`;
}

async function ensureSearchPrepared(scope) {
  if (scope === 'line') {
    if (!searchCache.linePrepared) {
      const idx = await loadSearchLines();
      searchCache.linePrepared = prepareSearch({ lineIndex: idx });
    }
    return searchCache.linePrepared;
  }
  if (!searchCache.hexPrepared) {
    const idx = await loadSearchIndex();
    searchCache.hexPrepared = prepareSearch({ hexIndex: idx });
  }
  return searchCache.hexPrepared;
}

async function runFullSearch() {
  const scope = state.hexScope;
  const out = $('#searchOut');
  if (!out || scope === 'name') return;
  const seq = ++searchSeq;
  const q = state.hexSearch.trim();
  if (!q) {
    out.innerHTML = `<div class="card"><p class="muted">Nhập từ khóa để tìm trong ${esc(hexScopeInfo(scope).label.toLowerCase())}. Không cần gõ dấu.</p></div>`;
    return;
  }
  out.innerHTML = '<div class="loading">Đang tải chỉ mục tìm kiếm…</div>';
  try {
    const prepared = await ensureSearchPrepared(scope);
    if (seq !== searchSeq || state.hexScope !== scope || !$('#searchOut')) return;
    const res = runSearch(prepared, q, { scope });
    $('#searchOut').innerHTML = searchResultsHTML(res, scope);
  } catch (err) {
    if (seq !== searchSeq || !$('#searchOut')) return;
    $('#searchOut').innerHTML = `<div class="banner">Không tải được chỉ mục tìm kiếm: ${esc(err.message)}</div>`;
  }
}

async function showHexDetail(id, activeLine = null) {
  state.hexActive = id;
  const box = $('#hexDetail');
  if (!box) return;
  box.innerHTML = '<div class="loading">Đang nạp luận giải…</div>';
  try {
    const [texts, lines] = await Promise.all([ensureTexts(), loadLines(id)]);
    if (state.hexActive !== id || !$('#hexDetail')) return;
    if (activeLine) {
      box.innerHTML = await hexFocusHTML(id, activeLine);
    } else {
      box.innerHTML = hexDetailHTML(hexById(id), texts[String(id)], lines, activeLine);
    }
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    box.innerHTML = `<div class="banner">Không tải được dữ liệu quẻ: ${esc(err.message)}</div>`;
  }
}

/* ---------- Dãy số ---------- */

const NUM_METHOD_ORDER = ['ha-lac', 'leibniz', 'c8-mai-hoa', 'tach-doi', 'c2-nua-so', 'don-384', 'don-64', 'don-128'];

function numberScreenHTML() {
  const v2 = state.numMode === 'chuan';
  return `${banner()}
    <div class="card num-mode">
      <div class="chips num-mode-chips">
        <button type="button" class="chip${v2 ? '' : ' active'}" data-action="num-mode" data-mode="sim">Sim 2026 · C1–C8</button>
        <button type="button" class="chip${v2 ? ' active' : ''}" data-action="num-mode" data-mode="chuan">Chuẩn v2 · Mai Hoa</button>
      </div>
      <div class="method-note">${v2
        ? 'Bản chuẩn lập quẻ chỉ từ dãy số — không gieo quẻ, không ngẫu nhiên. Thời điểm là tùy chọn: bật để cộng giờ chi vào hào động (và mở phép một số), tắt để chỉ dùng dãy.'
        : 'Bản sim 2026 giữ nguyên tám cách C1–C8. Bản chuẩn v2 nằm kế bên, dùng Mai Hoa báo số và nhị phân Phục Hy.'}</div>
    </div>
    <div class="card tight quick-links">
      <span class="muted small">Tra cứu nhanh:</span>
      <a class="chip" href="#/tra-cuu">Lịch âm &amp; can chi</a>
      <a class="chip" href="#/tra-cuu">Hoa giáp · nạp âm</a>
      <a class="chip" href="#/tra-cuu">Linh số 81</a>
    </div>
    ${v2 ? numV2FormHTML() : numSimFormHTML()}
    <div id="numOut"><div class="card"><p class="muted">${v2
      ? 'Nhập dãy số để xem kết quả ba phép chuẩn; chạm một phép để đọc bốn quẻ, hào động, dụng thần và sơ đồ ma trận.'
      : 'Nhập một dãy số để xem kết quả của cả tám cách tính; chạm vào một cách để xem chi tiết.'}</p></div></div>`;
}

function numSimFormHTML() {
  return `<form id="numForm" class="card" autocomplete="off">
      <div class="card-title"><h2>Nhập dãy số</h2><span class="pill gold">Một chuỗi · hào động</span></div>
      <div class="field"><label for="numInput">Dãy số hoặc chuỗi</label>
        <input type="text" id="numInput" inputmode="numeric" placeholder="Số điện thoại, số xe, mã số…" value="${esc(state.numInput)}"></div>
      <div class="field"><label for="numDate">Thời điểm</label>
        <input type="datetime-local" id="numDate" value="${esc(state.numDateStr)}"></div>
      <button class="btn block" type="submit">Luận dãy số</button>
      <div class="method-note">Kết quả của cả tám cách hiện cùng lúc; chạm vào cách muốn xem để mở quẻ chủ, hào động, quẻ biến. Sáu cách chuẩn 2026 là C6 Hà Lạc, C7 Leibniz, C8 Mai Hoa, C1 tách đôi, C2 nửa số, C3 384 Khổng Minh; C4 ÷64 và C5 ÷128 là bổ sung.</div>
    </form>`;
}

function numV2FormHTML() {
  return `<form id="numForm" class="card" autocomplete="off">
      <div class="card-title"><h2>Dãy số chuẩn v2</h2><span class="pill gold">Mai Hoa</span></div>
      <div class="field"><label for="numInput">Dãy số</label>
        <input type="text" id="numInput" inputmode="numeric" placeholder="Số điện thoại, số xe, mã số…" value="${esc(state.numInput)}"></div>
      <div class="field">
        <label class="v2-time-toggle"><input type="checkbox" id="v2TimeOn"${state.numV2TimeOn ? ' checked' : ''}> Dùng thời điểm cho hào động</label>
        <div class="method-note">Bật khi muốn cộng giờ chi như Mai Hoa cổ điển; tắt để hào động chỉ tính từ dãy số.</div>
      </div>
      ${state.numV2TimeOn ? `<div class="field"><label for="numDate">Thời điểm (giờ chi)</label>
        <div class="row"><input type="datetime-local" id="numDate" value="${esc(state.numDateStr)}">
        <button type="button" class="btn ghost small auto" id="numV2Now">Bây giờ</button></div></div>` : ''}
      <button class="btn block" type="submit">Luận dãy số v2</button>
      <div class="method-note">Ba phép: Mai Hoa hai nửa, Mai Hoa một số (cần giờ), Nhị phân Phục Hy. Không dùng đồng xu, cỏ thi hay ngẫu nhiên.</div>
    </form>`;
}

const NUT = {
  1: { name: 'Khảm', element: 'Thủy' }, 2: { name: 'Khôn', element: 'Thổ' },
  3: { name: 'Chấn', element: 'Mộc' }, 4: { name: 'Tốn', element: 'Mộc' },
  5: { name: 'Trung cung', element: 'Thổ' }, 6: { name: 'Càn', element: 'Kim' },
  7: { name: 'Đoài', element: 'Kim' }, 8: { name: 'Cấn', element: 'Thổ' },
  9: { name: 'Ly', element: 'Hỏa' },
};

function nutOf(str) {
  const sum = digitSum(str);
  if (!sum) return null;
  let root = Number(sum);
  while (root > 9) root = String(root).split('').reduce((a, d) => a + Number(d), 0);
  return { sum: Number(sum), root, ...NUT[root] };
}

function verdictOf(rel) {
  if (rel.key === 'ty') return 'Tỷ hòa — cân bằng';
  if (rel.key === 'sinh') return 'Tương sinh — thuận';
  if (rel.key === 'duoc-sinh') return 'Được sinh — thuận';
  return 'Tương khắc — cần thận trọng';
}

function readingHeroHTML(res, dateStr = '') {
  const { hex, moving } = res.main;
  const bian = moving && moving.bian;
  const rel = bian ? elementRelation(hex.palace.element, bian.palace.element) : null;
  const nut = nutOf(res.input.a);
  const sodoQuery = new URLSearchParams();
  if (moving) sodoQuery.set('dong', moving.line);
  if (dateStr) sodoQuery.set('date', dateStr);
  return `<div class="card">
    <div class="card-title"><h3>Quẻ từ dãy số</h3><span class="pill gold">${esc(res.method.label)}</span></div>
    <div class="hex-main">
      <div>${diagram(hex, moving ? [moving.line] : [])}</div>
      <div class="hex-info">
        <div class="muted small">Quẻ ${hex.id} · nhị phân ${esc(hex.binary)}</div>
        <h3>${esc(shortNameOf(hex))}</h3>
        <div class="muted small" style="margin-bottom:6px">${esc(hex.name)}</div>
        <div>${elementPill(hex.element)} <span class="pill gold">${esc(hex.palace.name)} · ${esc(hex.palace.type)}</span>${moving ? ` <span class="pill red">Động hào ${moving.line}</span>` : ''}</div>
        <div class="meta-list">
          <div><span class="k">Biến quẻ:</span>${bian ? esc(bian.name) : '—'}</div>
          <div><span class="k">Ngũ hành dãy:</span>${nut ? `nút ${nut.root} · ${esc(nut.name)} · ${esc(nut.element)}` : '—'}</div>
        </div>
      </div>
    </div>
    ${rel ? `<div class="note"><div class="verdict">${verdictOf(rel)}</div><div>Quẻ chủ → biến: ${esc(rel.label)}.</div></div>` : ''}
    <div class="row" style="margin-top:6px">
      <a class="btn" href="#/so-do/${hex.id}?${sodoQuery.toString()}">Sơ đồ biến đổi</a>
      <a class="btn ghost" href="#/ban-que/${hex.id}${moving ? `?lines=${moving.line}` : ''}">Bàn Lục Hào</a>
      <a class="btn ghost" href="#/que/${hex.id}">Xem 64 quẻ</a>
    </div>
  </div>`;
}

const NUM_AFFECT = {
  bian: 'Chỗ hào động đổi hướng — đọc lời hào chủ rồi lời hào biến.',
  opposite: 'Đổi Nội/Ngoại — góc nhìn của đối phương, hoàn cảnh bên ngoài.',
  mirror: 'Đảo trong từng quái — động cơ bên trong mỗi bên.',
  reverse: 'Đảo trên dưới — nhìn sự việc từ đầu kia.',
  complement: 'Lật cả sáu hào — mặt trái, phần đối lập của vấn đề.',
  nuclear: 'Hỗ quái — diễn biến bên trong, giai đoạn kế tiếp.',
};

function applyMovingOverride(res, line) {
  const hex = res.main.hex;
  if (!hex || !line) return;
  const bian = hexByBits(flipBits(hex.bits, [line]));
  res.main.moving = { line, bian };
  res.main.formula.line = line;
  if (res.sides && res.sides[0]) res.sides[0].moving = res.main.moving;
}

function numTransformHTML(res, dateStr, opts = {}) {
  const hex = res.main.hex;
  const moving = res.main.moving;
  const line = moving ? moving.line : null;
  const autoLine = state.numAutoLine;
  const showChips = opts.chips !== false;
  const rels = relationTargets(hex, line ? [line] : []);
  const keys = ['bian', 'opposite', 'mirror', 'reverse', 'complement', 'nuclear'];
  const nodes = keys.map((k) => rels.find((r) => r.key === k)).filter((r) => r && r.target);
  const href = (id) => {
    const q = new URLSearchParams();
    if (line) q.set('dong', line);
    if (dateStr) q.set('date', dateStr);
    return `#/so-do/${id}?${q.toString()}`;
  };
  const chip = (value, label, active) =>
    `<button type="button" class="chip${active ? ' active' : ''}" data-action="num-moving" data-line="${value}">${label}</button>`;
  const chips = [
    chip('auto', `Tự động${autoLine ? ` · ${autoLine}` : ''}`, state.numMoving === null),
    ...[1, 2, 3, 4, 5, 6].map((n) => chip(n, `Hào ${n}`, state.numMoving === n)),
  ].join('');
  const nodeHTML = nodes.map((rel) => {
    const t = rel.target;
    const er = elementRelation(hex.palace.element, t.palace.element);
    return `<a class="num-node${rel.key === 'bian' ? ' primary' : ''}" href="${href(t.id)}" title="${esc(rel.help)}">
      <div class="num-node-top"><span>${esc(rel.label)}</span><span class="pill">${rel.self ? 'Trùng quẻ chủ' : `${rel.diff} hào khác`}</span></div>
      <div class="num-node-body">
        ${diagram(t, rel.key === 'bian' && line ? [line] : [], true)}
        <div class="num-node-info">
          <div class="muted small">Quẻ ${t.id}</div>
          <strong>${esc(shortNameOf(t))}</strong>
          <div>${elementPill(t.palace.element)} <span class="small muted">${esc(er.label)}</span></div>
        </div>
      </div>
      <div class="num-node-affect">${esc(NUM_AFFECT[rel.key] || rel.help)}</div>
    </a>`;
  }).join('');
  return `<div class="card num-map">
    <div class="card-title"><h3>Biến đổi &amp; ảnh hưởng</h3><span class="pill red">${line ? `Động hào ${line}` : 'Quẻ tĩnh'}</span></div>
    <div class="chips num-line-chips"><span class="muted small">Hào động</span>${showChips ? chips : `<span class="pill">${line ? `Công thức chọn hào ${line}` : 'Quẻ tĩnh'}</span>`}</div>
    <div class="num-map-grid">${nodeHTML}</div>
    <a class="btn block" href="${href(hex.id)}">Xem sơ đồ đầy đủ · 12 phép</a>
    <div class="method-note">Chạm một ô để mở sơ đồ quẻ đó (giữ hào động và ngày). ${showChips ? 'Đổi hào 1–6 để so quẻ biến tức thì.' : 'Hào động do phép chuẩn quyết định; muốn đổi hào, dùng bản sim.'}</div>
  </div>`;
}

/* ---------- Đọc kết quả dãy số: bốn quẻ, ma trận, dụng thần ---------- */

const YONG_OPTS = ['Thế', 'Ứng', 'Huynh Đệ', 'Phụ Mẫu', 'Tử Tôn', 'Thê Tài', 'Quan Quỷ'];

function oppositeHex(h) {
  if (!h) return null;
  const b = h.bits;
  return hexByBits([b[3], b[4], b[5], b[0], b[1], b[2]]);
}

function numQuHTML(tag, h, line, hint) {
  if (!h) return '';
  return `<button type="button" class="num-qu" data-action="num-read" data-hex="${h.id}" data-line="${line || ''}" data-tag="${esc(tag)}">
    <span class="q-fig">${diagram(h, line ? [line] : [], true)}</span>
    <span class="q-meta">
      <span class="q-tag">${esc(tag)}</span>
      <strong>${esc(shortNameOf(h))}</strong>
      <span class="mini">Quẻ ${h.id} · ${esc(h.palace.name)} ${esc(h.palace.element)}</span>
      <span class="mini">${line ? `Hào ${line} · ${LINE_NAMES[line]}` : 'Quẻ tĩnh'}${hint ? ` · ${esc(hint)}` : ''}</span>
    </span>
  </button>`;
}

function numReadingHTML(main) {
  const hex = main.hex;
  const line = main.moving ? main.moving.line : null;
  const bian = main.moving ? main.moving.bian : null;
  const oppChu = oppositeHex(hex);
  const oppBian = oppositeHex(bian);
  const pairMain = `<div class="num-read-pair">
    ${numQuHTML('Quẻ chủ', hex, line, 'đang dùng')}
    ${line ? `<div class="pair-arrow">↓ biến thành</div>${numQuHTML('Quẻ biến', bian, line, 'cùng hào động')}` : '<div class="pair-arrow">quẻ tĩnh — không có quẻ biến</div>'}
  </div>`;
  const pairOpp = oppChu ? `<div class="num-read-pair">
    ${numQuHTML('Đối ứng chủ', oppChu, line, 'đảo Nội/Ngoại')}
    ${line && oppBian ? `<div class="pair-arrow">↓ đối ứng của quẻ biến</div>${numQuHTML('Đối ứng biến', oppBian, line, 'đảo Nội/Ngoại')}` : ''}
  </div>` : '';
  return `<div class="card num-read">
    <div class="card-title"><h3>Bốn quẻ cần đọc</h3><span class="pill gold">${line ? `Động hào ${line}` : 'Quẻ tĩnh'}</span></div>
    <div class="num-read-grid">${pairMain}${pairOpp}</div>
    <div id="numReadOut" class="num-read-out"><p class="muted small">Chạm “Quẻ chủ”, “Quẻ biến”, “Đối ứng chủ”, “Đối ứng biến” để đọc lần lượt nội dung hào động của từng quẻ tại đây.</p></div>
    <div class="method-note">Thứ tự đọc: hào động quẻ chủ → hào động quẻ biến → quẻ đối ứng (đảo Nội/Ngoại) của chủ và của biến. Dụng thần và sơ đồ ma trận ở ngay dưới.</div>
  </div>`;
}

let numReadToken = 0;
async function openReadLine(hexId, line, tag) {
  const out = $('#numReadOut');
  const hex = hexId ? hexById(Number(hexId)) : null;
  const n = Number(line);
  if (!out || !hex) return;
  if (!n) {
    out.innerHTML = `<p class="muted">${esc(tag)} là quẻ tĩnh — đọc thoán từ quẻ chủ ở phần luận giải bên dưới.</p>`;
    return;
  }
  const token = ++numReadToken;
  out.innerHTML = `<div class="method-note">Đang tải hào ${n} của ${esc(tag)}…</div>`;
  try {
    const data = await loadLines(Number(hexId));
    const panel = await matrix384PanelHTML(hexId, n);
    if (token !== numReadToken) return;
    out.innerHTML = `<div class="num-read-head"><span class="pill gold">${esc(tag)}</span><span class="pill">${esc(shortNameOf(hex))} · hào ${n} (${LINE_NAMES[n]})</span></div>
      ${lineDetailHTML(hex, n, data[String(n)])}
      ${panel}`;
  } catch (err) {
    if (token !== numReadToken) return;
    out.innerHTML = `<p class="muted small">Không tải được hào: ${esc(err.message)}</p>`;
  }
}

function numMatrixHTML(hex, line) {
  const code = mermaidCode(hex);
  return `<details class="card num-matrix">
    <summary class="num-matrix-sum"><span class="m-title">Sơ đồ ma trận · chủ ↔ đối ứng</span><span class="pill">${line ? `Hào ${line}` : 'Quẻ tĩnh'}</span></summary>
    <div class="mt-wrap">${matrixSVG(hex, line)}</div>
    <div class="mt-legend">
      <span><i class="sw x"></i>Tím: cạnh hào Nội (x)</span>
      <span><i class="sw y"></i>Vàng: cạnh hào Ngoại (y)</span>
      <span><i class="sw cross"></i>Đối ứng chéo: A_x↔B_y · A_y↔B_x · End↔End2</span>
      <span><i class="dot a"></i>A lẻ/chẵn <i class="dot b"></i>B lẻ/chẵn</span>
    </div>
    <div class="method-note">Ba vòng cặp (1,4), (2,5), (3,6). A = quẻ chủ; B = quẻ đối ứng (đảo Nội/Ngoại); End = A động hào x rồi hào y. Sơ đồ dựng trực tiếp bằng SVG, không tải thư viện ngoài.</div>
    <details class="mt-code"><summary>Mã Mermaid (dán vào mermaid.live)</summary>
      <textarea id="mermaidCode" readonly rows="8" spellcheck="false">${esc(code)}</textarea>
      <button type="button" class="btn ghost" data-action="copy-mermaid">Sao chép mã</button>
    </details>
  </details>`;
}

function yongHTML(hex, line, cal, pick) {
  const board = buildBoard(hex, line ? [line] : [], cal);
  const sel = YONG_OPTS.includes(pick) ? pick : 'Thế';
  const lines = board.lines.filter((l) => (sel === 'Thế' ? l.shi : sel === 'Ứng' ? l.ying : l.relative === sel));
  const shi = board.shiLine;
  if (!lines.length) {
    const fs = board.fushen.find((f) => f.relative === sel);
    return fs
      ? `<div class="note">Dụng thần <strong>${esc(sel)}</strong> không hiện trong sáu hào — <strong>phục thần</strong> tại hào ${fs.line}: ${esc(fs.relative)} ${esc(fs.branch)} ${esc(fs.element)}, lấy từ quẻ thuần ${esc(fs.pureName)}.</div>`
      : `<p class="muted">Quẻ không có ${esc(sel)}.</p>`;
  }
  return lines.map((l) => {
    const rel = l.n === shi.n ? null : elementRelation(l.element, shi.element);
    const dayTags = [l.dayRel, ...l.dayCmp.filter((c) => c.key === 'chong' || c.key === 'he').map((c) => c.label)].filter(Boolean).join(' · ');
    const monthTags = [l.monthRel, ...l.monthCmp.filter((c) => c.key === 'chong' || c.key === 'he').map((c) => c.label)].filter(Boolean).join(' · ');
    return `<div class="yong-line${l.moving ? ' is-moving' : ''}">
      <div class="yong-top"><span class="pill gold">Hào ${l.n} · ${LINE_NAMES[l.n]}</span>${l.shi ? '<span class="pill">Thế</span>' : l.ying ? '<span class="pill">Ứng</span>' : ''}${l.moving ? '<span class="pill red">Động</span>' : '<span class="pill">Tĩnh</span>'}</div>
      <div class="small"><strong>${esc(l.relative)}</strong> · ${esc(l.beast)} · ${esc(l.branch)} ${esc(l.element)} · ${esc(l.phase)}${l.void ? ' · <span class="void">Tuần không</span>' : ''}</div>
      ${l.bian ? `<div class="small muted">Biến: ${esc(l.bian.relative)} · ${esc(l.bian.branch)} ${esc(l.bian.element)} (${esc(l.bian.phase)}${l.bian.void ? ', tuần không' : ''})</div>` : ''}
      <div class="small muted">Nhật ${esc(dayTags)} · Nguyệt ${esc(monthTags)}</div>
      ${rel ? `<div class="small">Với Thế hào ${shi.n}: ${esc(rel.label)}</div>` : ''}
    </div>`;
  }).join('');
}

function numYongCardHTML(hex, line, cal) {
  const pick = YONG_OPTS.includes(state.numYong) ? state.numYong : 'Thế';
  return `<div class="card num-yong">
    <div class="card-title"><h3>Dụng thần</h3><span class="pill">Bàn Lục Hào</span></div>
    <div class="field"><label for="numYongSel">Chọn dụng thần theo câu hỏi</label>
      <select id="numYongSel">${YONG_OPTS.map((k) => `<option value="${esc(k)}"${k === pick ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
    <div id="numYongOut">${yongHTML(hex, line, cal, pick)}</div>
    <div class="method-note">Thê Tài → tiền của, lợi nhuận; Quan Quỷ → việc làm, bệnh, kiện tụng; Tử Tôn → con cái, thuốc, nguồn hàng; Phụ Mẫu → giấy tờ, nhà cửa; Huynh Đệ → anh em, đối thủ; Thế/Ứng → mình và đối phương. Dụng thần vượng, được sinh, động sinh Thế là thuận; bị khắc, tuần không, lâm Tử là ngại.</div>
  </div>`;
}

async function runNumbers(opts = {}) {
  const s = $('#numInput').value.trim();
  if (!s) { toast('Nhập một dãy số.'); return; }
  if (!opts.keepMoving) state.numMoving = null;
  state.numInput = s;
  state.numDateStr = $('#numDate').value || state.numDateStr;
  state.numDone = true;
  const cal = calendarInfo(dateFromInput(state.numDateStr));

  const list = NUM_METHOD_ORDER.map((key) => {
    const m = METHODS.find((x) => x.key === key);
    if (!m) return null;
    try { return { m, r: analyze(m.key, s, '', cal) }; } catch (err) { return { m, error: err.message }; }
  }).filter(Boolean);

  const usable = list.filter((x) => x.r && x.r.main && x.r.main.hex);
  let methodKey = NUM_METHOD_ORDER.includes(state.numMethod) ? state.numMethod : (usable.length ? usable[0].m.key : null);
  state.numMethod = methodKey;

  const quick = methodKey ? analyze(methodKey, s, '', cal) : null;
  const hasMain = !!(quick && quick.main && quick.main.hex);
  state.numAutoLine = hasMain && quick.main.moving ? quick.main.moving.line : null;
  if (hasMain && state.numMoving) applyMovingOverride(quick, state.numMoving);

  const linh = (() => {
    try {
      const side = analyze('linh-so-80', s, '', cal).sides[0];
      return side ? side.linhso : null;
    } catch { return null; }
  })();

  const activeMoving = hasMain ? quick.main.moving : null;
  state.numHexId = hasMain ? quick.main.hex.id : 0;
  state.numLine = activeMoving ? activeMoving.line : null;
  const ways = list.map(({ m, r, error }) => {
    const active = m.key === methodKey;
    if (error || !r || !r.sides[0]) {
      return `<button type="button" class="num-way empty${active ? ' active' : ''}" data-action="num-way" data-key="${esc(m.key)}" aria-pressed="${active}">
        <span class="k">${esc(m.label)}</span><span class="q">—</span><span class="meta">${esc(error || 'Không lập quẻ')}</span></button>`;
    }
    const side = r.sides[0];
    const hex = active && hasMain ? quick.main.hex : side.hex;
    const moving = active ? activeMoving : side.moving;
    const meta = hex
      ? `Quẻ ${hex.id}${moving ? ` · động ${moving.line}${moving.bian ? ` → ${esc(shortNameOf(moving.bian))}` : ''}` : ' · tĩnh'}`
      : 'Không lập quẻ';
    return `<button type="button" class="num-way${active ? ' active' : ''}" data-action="num-way" data-key="${esc(m.key)}" aria-pressed="${active}">
      <span class="k">${esc(m.label)}</span>
      <span class="q">${hex ? esc(shortNameOf(hex)) : '—'}</span>
      <span class="meta">${meta}</span></button>`;
  }).join('');

  await ensureTopics();
  const topics = getStore().topics;
  const detail = hasMain ? analysisHTML(quick, { topics, topicIndex: -1, methodLabel: quick.method.label }) : '';

  const out = [`<div class="card">
      <div class="card-title"><h3>Kết quả theo tám cách</h3><span class="pill">${esc(s)}</span></div>
      ${calendarPills(cal)}
      ${linh ? `<div style="margin-top:12px">${linhsoHTML(linh)}</div>` : ''}
      <div class="num-ways">${ways}</div>
      <div class="method-note">Linh số đứng riêng, không lập quẻ. Chạm một ô cách tính để mở bốn quẻ cần đọc (chủ, biến, đối ứng chủ, đối ứng biến), dụng thần và sơ đồ ma trận bên dưới.</div>
    </div>`];
  if (hasMain) {
    out.push(numReadingHTML(quick.main));
    out.push(numYongCardHTML(quick.main.hex, state.numLine, cal));
    out.push(numMatrixHTML(quick.main.hex, state.numLine));
    out.push(readingHeroHTML(quick, state.numDateStr));
    out.push(numTransformHTML(quick, state.numDateStr));
    out.push(lineCompareHTML(quick.main.hex, quick.main.moving ? [quick.main.moving.line] : [], cal));
    out.push(`<details class="reading-details">
      <summary>Luận giải đầy đủ — hào động, quẻ biến, chủ đề, hào từ</summary>
      <div class="body analysis-embed">${detail}</div>
    </details>`);
  } else {
    out.push(`<div class="card"><div class="banner">${quick
      ? `Cách ${esc(quick.method.label)} không cho ra quẻ với dãy này (dư gập về 0).`
      : 'Không có cách nào lập được quẻ cho dãy này.'} Chạm ô khác để xem quẻ chủ và hào động.</div></div>`);
  }
  $('#numOut').innerHTML = out.join('');
}

/* ---------- Dãy số chuẩn v2 ---------- */

function numV2WaysHTML(items, activeKey) {
  return items.map(({ m, av, res, err }) => {
    const active = m.key === activeKey;
    const ok = !!res;
    const meta = ok
      ? `Quẻ ${res.main.hex.id} · động ${res.main.moving.line}${res.main.moving.bian ? ` → ${shortNameOf(res.main.moving.bian)}` : ''}`
      : (err || av.reason || 'Không lập quẻ');
    return `<button type="button" class="num-way${active ? ' active' : ''}${ok ? '' : ' empty'}" data-action="numv2-way" data-key="${esc(m.key)}" aria-pressed="${active}"${ok ? '' : ' aria-disabled="true"'}>
      <span class="k">${esc(m.label)}</span>
      <span class="q">${ok ? esc(shortNameOf(res.main.hex)) : '—'}</span>
      <span class="meta">${esc(meta)}</span></button>`;
  }).join('');
}

let numV2Run = 0;
async function runNumbersV2() {
  const runId = ++numV2Run;
  const s = $('#numInput').value.trim();
  if (!s) { toast('Nhập một dãy số.'); return; }
  if (!digitsOf(s)) { toast('Bản chuẩn v2 chỉ nhận dãy số.'); return; }
  state.numInput = s;
  const timeEl = $('#v2TimeOn');
  state.numV2TimeOn = timeEl ? timeEl.checked : state.numV2TimeOn;
  const dateEl = $('#numDate');
  if (dateEl && state.numV2TimeOn) state.numDateStr = dateEl.value || state.numDateStr;
  state.numV2Done = true;
  const cal = calendarInfo(dateFromInput(state.numDateStr));
  await Promise.all([ensureTopics(), ensureLinhso()]);
  if (runId !== numV2Run || state.numMode !== 'chuan' || !$('#numOut')) return;

  const items = V2_METHODS.map((m) => {
    const av = v2Availability(m.key, s, state.numV2TimeOn);
    if (!av.ok) return { m, av, res: null, err: '' };
    try {
      return { m, av, res: analyzeV2(m.key, s, { cal, useTime: state.numV2TimeOn }), err: '' };
    } catch (err) {
      return { m, av, res: null, err: err.message };
    }
  });
  const usable = items.filter((x) => x.res);
  if (!usable.some((x) => x.m.key === state.numV2Method)) {
    state.numV2Method = usable.length ? usable[0].m.key : null;
  }
  const quick = (usable.find((x) => x.m.key === state.numV2Method) || {}).res || null;
  const linh = analyze('linh-so-80', s, '', cal).sides[0]?.linhso;
  const topics = getStore().topics;

  if (quick) {
    state.numHexId = quick.main.hex.id;
    state.numLine = quick.main.moving ? quick.main.moving.line : null;
  }

  const out = [`<div class="card">
      <div class="card-title"><h3>Kết quả chuẩn v2</h3><span class="pill">${esc(s)}</span></div>
      ${calendarPills(cal)}
      <div class="method-note">${state.numV2TimeOn
        ? 'Có cộng giờ chi vào hào động (Mai Hoa cổ điển); phép nhị phân không dùng giờ.'
        : 'Không dùng thời điểm — hào động chỉ tính từ dãy số.'}</div>
      ${linh ? `<div style="margin-top:12px">${linhsoHTML(linh)}</div>` : ''}
      <div class="num-ways">${numV2WaysHTML(items, state.numV2Method)}</div>
      <div class="method-note">Linh số đứng riêng. Chạm một phép để đọc bốn quẻ cần đọc, hào động, dụng thần và sơ đồ ma trận bên dưới.</div>
    </div>`];

  if (quick) {
    out.push(numReadingHTML(quick.main));
    out.push(numYongCardHTML(quick.main.hex, state.numLine, cal));
    out.push(numMatrixHTML(quick.main.hex, state.numLine));
    out.push(readingHeroHTML(quick, state.numDateStr));
    out.push(numTransformHTML(quick, state.numDateStr, { chips: false }));
    out.push(lineCompareHTML(quick.main.hex, state.numLine ? [state.numLine] : [], cal));
    out.push(`<details class="reading-details">
      <summary>Luận giải đầy đủ — hào động, quẻ biến, chủ đề, hào từ</summary>
      <div class="body analysis-embed">${analysisHTML(quick, { topics, topicIndex: -1, methodLabel: quick.method.label })}</div>
    </details>`);
  } else {
    out.push('<div class="card"><div class="banner">Không phép chuẩn nào lập được quẻ với dãy này.</div></div>');
  }
  $('#numOut').innerHTML = out.join('');
}

function shortNameOf(h) {
  return (h.brief && h.brief.short) || h.name.replace(/^\s*\d+\.\s*Quẻ\s*/, '');
}

/* ---------- Phương pháp ---------- */

function docHTML() {
  return `<div class="card doc">
    <h2>Phương pháp & quy ước</h2>
    <p class="muted">Bản 2027 bổ sung ngũ hành, hào động, lục thân, lục thú, thế ứng, tuần không, vượng suy và quẻ biến — những phần còn thiếu ở bản 2025–2026.</p>
    <h3>1. Hai chuỗi → một quẻ</h3>
    <ul>
      <li><strong>Ngoại quái</strong> lấy từ chuỗi 1; <strong>Nội quái</strong> lấy từ chuỗi 2.</li>
      <li>Mỗi phép (cộng dãy, chia trực tiếp, Pythagore, độ dài, nét chữ, Mai Hoa) cho một cặp số dư 1–8 và hào động 1–6.</li>
      <li>Quy ước quái: 1 Càn, 2 Đoài, 3 Ly, 4 Chấn, 5 Tốn, 6 Khảm, 7 Cấn, 8 Khôn.</li>
    </ul>
    <h3>2. Một chuỗi → quẻ (sáu cách chuẩn 2026)</h3>
    <p class="muted">Sáu cách dưới đây lấy đúng công thức tab đầu workbook 2026 (C6, C7, C8, C1, C2, C3); kết quả đã đối chiếu với dãy mẫu 0336525312. Trang Dãy số tính sẵn cả tám cách và hiện kết quả cùng lúc — chạm vào ô của cách nào để xem quẻ chủ, hào động và quẻ biến của cách đó.</p>
    <p class="muted">Sau khi chọn cách, khối <strong>Bốn quẻ cần đọc</strong> hiện quẻ chủ, quẻ biến, quẻ đối ứng của chủ và quẻ đối ứng của biến (đảo Nội/Ngoại). Chạm lần lượt từng quẻ để đọc hào động của quẻ đó, rồi xem <strong>Dụng thần</strong> và <strong>sơ đồ ma trận</strong> ngay dưới.</p>
    <ul>
      <li><strong>C1 · Tách đôi ÷ 8:</strong> chặt dãy làm đôi (nửa đầu làm tròn xuống) — nửa đầu → Ngoại, phần còn lại → Nội, cộng chữ số từng nửa ÷ 8; hào động = tổng chữ số cả dãy ÷ 6. (Dãy mẫu: Cấu 44, hào 6.)</li>
      <li><strong>C2 · Nửa số ÷ 8:</strong> nửa đầu → Nội, nửa sau → Ngoại, lấy nguyên số từng nửa ÷ 8 (dư 0 → 8); hào động = tổng chữ số ÷ 6. (Thăng 46, hào 6.)</li>
      <li><strong>C3 · 384 Khổng Minh:</strong> nguyên số cả dãy ÷ 384 (dư 0 → 384) tra bảng 384 quẻ Khổng Minh — đồng thời ra quẻ và hào động. (Thái 11, hào 6.)</li>
      <li><strong>C4 · Cộng dồn ÷ 64:</strong> nguyên số ÷ 64 (dư 0 → 64) thành quẻ; chia 6 lấy hào động. (Vị Tế 64.)</li>
      <li><strong>C5 · Cộng dồn ÷ 128:</strong> nguyên số ÷ 128 rồi gập 65–128 về 1–64; hào động = (dư − 1) ÷ 6 + 1. (Dãy mẫu dư 128 — bảng gốc báo không có quẻ.)</li>
      <li><strong>C6 · Hà Lạc ÷ 64:</strong> tổng chữ số ÷ 64 (dư 0 → 64) thành quẻ; hào động = tổng ÷ 6. (Ly 30, hào 6.)</li>
      <li><strong>C7 · Leibniz 6 số cuối:</strong> sáu số cuối, chẵn = 0 / lẻ = 1 (số thứ 6 từ cuối là hào 1) thành quẻ; hào động = tổng 6 số cuối ÷ 6. (Cách 49, hào 6.)</li>
      <li><strong>C8 · Mai Hoa (chia nửa):</strong> chặt đôi làm tròn — nửa đầu → Ngoại, nửa sau → Nội, nguyên số từng nửa ÷ 8 (dư 0 → 8); hào động = tổng chữ số ÷ 6. (Quan 20, hào 6.)</li>
    </ul>
    <h3>2b. Ngũ hành dãy &amp; linh số</h3>
    <ul>
      <li><strong>Ngũ hành dãy:</strong> số nút (tổng chữ số rút gọn 1–9) chiếu Lạc Thư — 1 Khảm Thủy, 2 Khôn Thổ, 3 Chấn Mộc, 4 Tốn Mộc, 5 Trung cung Thổ, 6 Càn Kim, 7 Đoài Kim, 8 Cấn Thổ, 9 Ly Hỏa.</li>
      <li><strong>Linh số (vòng 80):</strong> lấy 4 số cuối của dãy, chia vòng 80 (dư 0 → 80). Dãy từ 81 trở lên rơi vào 1 thì tra lời linh số 81 — linh số 1 chỉ dành riêng cho số 1. Linh số đứng riêng, không dùng để lập quẻ.</li>
      <li><strong>Trùng lặp:</strong> “Số riêng ÷ 64” với một dãy cho cùng kết quả C4 nên không hiện trong lưới kết quả; trước đây C4 và C6 cùng dùng tổng chữ số, nay C4 dùng nguyên số, C6 vẫn dùng tổng chữ số.</li>
    </ul>
    <h3>2c. Bản chuẩn v2 (chỉ từ dãy số)</h3>
    <ul>
      <li><strong>Mai Hoa · hai nửa:</strong> chặt đôi dãy (nửa đầu làm tròn xuống) — nửa đầu → Ngoại, nửa sau → Nội, mỗi nửa lấy nguyên số ÷ 8 (dư 0 → 8). Hào động = (hai nửa + giờ chi) ÷ 6; bật/tắt thời điểm để cộng giờ.</li>
      <li><strong>Mai Hoa · một số:</strong> Ngoại = N ÷ 8; Nội = (N + giờ chi) ÷ 8; hào động = (N + giờ chi) ÷ 6. Bắt buộc có thời điểm — tắt thời điểm thì phép này ẩn.</li>
      <li><strong>Nhị phân Phục Hy:</strong> N ÷ 64 lấy 0–63, đọc sáu bit theo thứ tự Phục Hy (Khôn 000000 = 0 … Càn 111111 = 63), hào 1 là bit thấp; hào động = N ÷ 6; không dùng giờ.</li>
      <li>Bản v2 chỉ dùng dãy số nhập vào — không gieo quẻ, không đồng xu, không ngẫu nhiên. Bản sim C1–C8 vẫn giữ nguyên, chuyển bằng nút ở đầu trang Dãy số.</li>
    </ul>
    <h3>3. Lục Hào</h3>
    <ul>
      <li><strong>Nạp giáp:</strong> can chi từng hào theo bát quái (Càn Giáp/Nhâm, Khôn Ất/Quý, Chấn Canh, Tốn Tân, Khảm Mậu, Ly Kỷ, Cấn Bính, Đoài Đinh).</li>
      <li><strong>Lục thân:</strong> so ngũ hành hào với ngũ hành cung — Huynh Đệ, Tử Tôn, Thê Tài, Quan Quỷ, Phụ Mẫu.</li>
      <li><strong>Lục thú:</strong> khởi theo can ngày (Giáp/Ất Thanh Long … Nhâm/Quý Huyền Vũ), thuận 6 hào.</li>
      <li><strong>Thế/Ứng:</strong> theo bát cung Kinh Phòng; Ứng cách Thế 3 hào.</li>
      <li><strong>Tuần không:</strong> hai chi trống trong tuần can chi của ngày.</li>
      <li><strong>Vượng suy:</strong> theo ngũ hành tháng lệnh — Vượng, Tướng, Hưu, Tù, Tử.</li>
      <li><strong>Phục thần:</strong> lục thân thiếu trong quẻ, lấy từ quẻ thuần cùng cung.</li>
      <li><strong>Dụng thần:</strong> chọn vai (Thế, Ứng, Huynh Đệ, Phụ Mẫu, Tử Tôn, Thê Tài, Quan Quỷ) — trang Dãy số hiện hào giữ dụng thần, vượng suy, tuần không, hào biến và quan hệ với Thế; thiếu thì báo phục thần.</li>
    </ul>
    <h3>4. Ngũ hành tương tác</h3>
    <ul>
      <li>Ngũ hành cung, hào, ngày, tháng được đối chiếu sinh – khắc – tỷ hòa, hợp – xung – hại – bán hợp.</li>
      <li>Hào động biến sang hào mới; lục thân hào biến tính theo ngũ hành cung quẻ chủ.</li>
    </ul>
    <h3>5. Sơ đồ ma trận</h3>
    <p class="muted">Dựng từ quẻ chủ A và quẻ đối ứng B: ba vòng cặp hào (1,4), (2,5), (3,6). Mỗi vòng, A động hào x rồi hào y về đích End, B đi tương tự về End2 (đối ứng của End); cạnh tím ứng hào Nội, cạnh vàng ứng hào Ngoại, cạnh xanh ứng cặp đối ứng chéo. Sơ đồ vẽ bằng SVG ngay trong web, kèm ô mã Mermaid để dán sang mermaid.live nếu cần.</p>
    <h3>6. Nguồn dữ liệu</h3>
    <ul>
      <li>Dữ liệu 64 quẻ, 384 hào, chủ đề luận giải, 81 linh số, 60 hoa giáp được trích từ hai workbook 2025–2026 (chỉ các tab Kinh Dịch).</li>
      <li>Không xuất các cột ghi chú cá nhân. Lỗi nguồn đã biết: quẻ 56 (Hỏa Sơn Lữ) sai cột D/B trong sheet gốc — bản dựng giữ cảnh báo tại <code>data/BUILD_WARNINGS.txt</code>.</li>
      <li>Khi cấu hình <code>API_URL</code>, ứng dụng ưu tiên dữ liệu từ Sheet 2027; nếu lỗi sẽ quay về JSON trong repo.</li>
    </ul>
    <h3>7. Quan hệ hai người</h3>
    <ul>
      <li><strong>Hai tên → hai quẻ:</strong> quẻ người thứ nhất = Nội quái tên A × Ngoại quái tên B; quẻ người thứ hai đảo lại. Hào động = (tổng A + tổng B) ÷ 6, dư 0 → hào 6, dùng chung cho cả hai quẻ.</li>
      <li><strong>Bốn cách đếm tên theo workbook:</strong> Không Dấu (mỗi chữ 1), Có Dấu (+1 mỗi dấu thanh), Dấu và Nét (+ dấu mũ/trăng/óc và nét chữ đ), Thần Số Ai Cập (bảng quy đổi chữ cái của workbook). Tổng ÷ 8, dư 0 → 8: 1 Càn … 8 Khôn.</li>
      <li><strong>Khối hôn nhân:</strong> 3 đời vợ/chồng theo nạp âm năm sinh + giới tính + tháng sinh âm lịch; tháng phá sự nghiệp theo chi năm + tháng; Cao Ly Đầu Hình tra can chồng × chi vợ; Đại Kỵ Hiệp Hôn theo tuổi từng người; 5 mức Diễn đàn Tam Thế chỉ để tham khảo.</li>
      <li><strong>Lỗi nguồn đã sửa:</strong> bảng tháng dùng đúng bảng Nam/Nữ; chữ hoa có dấu được đếm đúng; mỗi người tự lấy quái từ tên mình thay vì trộn hai cách đếm của workbook.</li>
      <li><strong>Lưu và in:</strong> nút “Lưu cặp này” cất tên, giới tính, ngày sinh, cách đếm và chủ đề vào localStorage của trình duyệt (tối đa 30 cặp, trùng tên + ngày sinh thì cập nhật); không gửi lên máy chủ. Nút “In / Lưu PDF” mở hộp thoại in với bản in gọn: mở sẵn mục Đại Kỵ, ẩn nút và biểu mẫu, có tiêu đề kèm ngày in.</li>
    </ul>
    <h3>8. Tra cứu</h3>
    <ul>
      <li><strong>Lịch âm:</strong> đổi bất kỳ thời điểm dương lịch sang âm lịch, can chi năm/tháng/ngày/giờ, tiết khí, tuần không — cùng thuật toán dùng khi luận quẻ.</li>
      <li><strong>Hoa giáp:</strong> năm âm lịch → can chi, nạp âm, vòng 60 và xung khắc. Người sinh trước Lập Xuân thuộc năm trước.</li>
      <li><strong>Linh số:</strong> tra trực tiếp 1–81 theo bộ linh số của workbook.</li>
    </ul>
    <h3>9. Tìm kiếm toàn văn</h3>
    <ul>
      <li>Tab <strong>64 quẻ</strong> có bốn phạm vi: <strong>Theo tên</strong> (lọc 64 quẻ), <strong>Quẻ</strong> (toàn bộ văn bản 64 quẻ), <strong>Hào 384</strong> (đại ý, dự báo, lời khuyên, linh số, tổng luận… của 384 hào) và <strong>Chủ đề</strong> (43 chủ đề luận giải).</li>
      <li>Tìm không phân biệt hoa thường và <strong>không cần gõ dấu</strong> (“rong” khớp “Rồng”); nhiều từ khóa thì phải cùng xuất hiện trong một quẻ/hào. Kết quả tô sáng từ khóa, bấm vào mở thẳng quẻ (với hào thì mở sẵn hào đó).</li>
      <li>Chỉ mục dựng sẵn bằng <code>node tools/build-search.mjs</code> thành <code>data/search.json</code> (quẻ + chủ đề) và <code>data/search-lines-1.json</code> + <code>data/search-lines-2.json</code> (384 hào); chỉ tải khi cần và được cache trong IndexedDB.</li>
    </ul>
    <h3>10. Lưu ý</h3>
    <ul>
      <li>Can chi tính theo múi giờ 7; tiết khí theo thuật toán Hồ Ngọc Đức.</li>
      <li>Số nét chữ Latin là quy ước gần đúng để tạo số, không phải bút thuận Hán tự.</li>
      <li>Kết quả mang tính tham khảo văn hóa, không thay thế quyết định thực tế.</li>
    </ul>
  </div>`;
}

/* ---------- Quan hệ hai người ---------- */

function relBirth(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = String(dateStr).split('-').map(Number);
  if (!y || !m || !d) return null;
  const lunar = solarToLunar(d, m, y);
  return { canChi: yearPillar(lunar.year).canChi, lunar };
}

function relPersonFieldsHTML(side, legend, p) {
  const id = (k) => `rel${side}${k}`;
  return `<fieldset class="rel-person">
    <legend>${esc(legend)}</legend>
    <div class="field"><label for="${id('Name')}">Họ tên</label>
      <input type="text" id="${id('Name')}" value="${esc(p.name)}" placeholder="Nguyễn Văn An" autocomplete="off"></div>
    <div class="field"><label for="${id('Gender')}">Giới tính</label>
      <select id="${id('Gender')}">
        <option value="male"${p.gender === 'male' ? ' selected' : ''}>Nam</option>
        <option value="female"${p.gender === 'female' ? ' selected' : ''}>Nữ</option>
      </select></div>
    <div class="field"><label for="${id('Date')}">Ngày sinh dương lịch (không bắt buộc)</label>
      <input type="date" id="${id('Date')}" value="${esc(p.date)}"></div>
  </fieldset>`;
}

const REL_SAVED_KEY = 'kd-rel-saved-v1';

function relSavedList() {
  try {
    const raw = localStorage.getItem(REL_SAVED_KEY);
    return raw ? sanitizeSavedPairs(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function relWriteSaved(list) {
  try { localStorage.setItem(REL_SAVED_KEY, JSON.stringify(list)); } catch { /* bộ nhớ bị chặn */ }
}

function relModeLabel(key) {
  return (NAME_MODES.find((m) => m.key === key) || NAME_MODES[0]).label;
}

function relSavedHTML() {
  const list = relSavedList();
  if (!list.length) return '';
  return `<div class="card tight rel-saved" id="relSaved">
    <div class="card-title"><h3>Cặp đã lưu</h3><span class="pill">${list.length}</span></div>
    <div class="rel-saved-list">${list.map((it, i) => {
      const dates = it.a.date || it.b.date ? ` · ${esc(it.a.date || '—')} / ${esc(it.b.date || '—')}` : '';
      return `<div class="rel-saved-row">
        <button type="button" class="rel-saved-open" data-action="rel-open" data-idx="${i}">
          <strong>${esc(it.a.name)} &amp; ${esc(it.b.name)}</strong>
          <span class="muted small">${esc(relModeLabel(it.mode))}${dates}</span>
        </button>
        <button type="button" class="btn ghost small" data-action="rel-del" data-idx="${i}" aria-label="Xóa cặp ${esc(it.a.name)} và ${esc(it.b.name)}">Xóa</button>
      </div>`;
    }).join('')}</div>
    <div class="small muted">Lưu trong trình duyệt này (localStorage), không gửi lên máy chủ.</div>
  </div>`;
}

function relRefreshSaved() {
  const wrap = $('#relSavedWrap');
  if (wrap) wrap.innerHTML = relSavedHTML();
}

function relOpenSaved(idx) {
  const it = relSavedList()[idx];
  if (!it) return;
  state.rel.mode = it.mode;
  state.rel.topicIndex = Number.isInteger(it.topicIndex) ? it.topicIndex : -1;
  state.rel.a = { ...it.a };
  state.rel.b = { ...it.b };
  const set = (id, v) => { const el = $(id); if (el) el.value = v; };
  set('#relAName', it.a.name); set('#relAGender', it.a.gender); set('#relADate', it.a.date || '');
  set('#relBName', it.b.name); set('#relBGender', it.b.gender); set('#relBDate', it.b.date || '');
  $$('[data-action="rel-mode"]').forEach((b) => b.classList.toggle('active', b.dataset.key === state.rel.mode));
  const note = $('#relModeNote');
  if (note) note.textContent = (NAME_MODES.find((m) => m.key === state.rel.mode) || {}).note || '';
  const sel = $('#relTopicSel');
  if (sel) sel.value = String(state.rel.topicIndex);
  runRelation(null);
}

function printRelation() {
  if (!state.rel.done || !state.rel.result) { toast('Hãy xem quan hệ trước khi in.'); return; }
  const root = $('#relOut');
  if (!root) return;
  const closed = [];
  $$('details', root).forEach((d) => { if (!d.open) { closed.push(d); d.open = true; } });
  const cleanup = () => closed.forEach((d) => { d.open = false; });
  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
}

function relScreenHTML() {
  const r = state.rel;
  const mode = NAME_MODES.find((m) => m.key === r.mode) || NAME_MODES[0];
  const topics = getStore().topics;
  return `${banner()}
  <div id="relSavedWrap">${relSavedHTML()}</div>
  <form id="relForm" class="card" autocomplete="off">
    <div class="card-title"><h2>Quan hệ hai người</h2><span class="pill gold">Hai quẻ song song</span></div>
    <p class="muted small" style="margin-top:0">Nhập họ tên hai người để ra hai quẻ đối chiếu. Thêm ngày sinh dương lịch (tự đổi âm lịch, can chi) để mở khối hôn nhân: 3 đời vợ/chồng, Cao Ly Đầu Hình, Đại Kỵ Hiệp Hôn.</p>
    <div class="grid two">
      ${relPersonFieldsHTML('A', 'Người thứ nhất', r.a)}
      ${relPersonFieldsHTML('B', 'Người thứ hai', r.b)}
    </div>
    <div class="field"><label>Cách xem tên</label>
      <div class="chips">${NAME_MODES.map((m) => `<button type="button" class="chip${r.mode === m.key ? ' active' : ''}" data-action="rel-mode" data-key="${m.key}">${esc(m.label)}</button>`).join('')}</div>
      <div class="method-note" id="relModeNote">${esc(mode.note)}</div>
    </div>
    <div class="field"><label for="relTopicSel">Chủ đề luận</label>
      <select id="relTopicSel">
        <option value="-1">— Chọn chủ đề —</option>
        ${topics.map((t, i) => `<option value="${i}"${i === r.topicIndex ? ' selected' : ''}>${esc(t.label)}</option>`).join('')}
      </select>
    </div>
    <button class="btn block" type="submit">Xem quan hệ</button>
  </form>
  <div id="relOut">${r.done && r.result ? '' : '<div class="card"><p class="muted">Nhập tên hai người rồi bấm Xem quan hệ.</p></div>'}</div>`;
}

async function runRelation(e, opts = {}) {
  if (e && e.preventDefault) e.preventDefault();
  const form = $('#relForm');
  if (!form) return;
  const a = { name: $('#relAName').value.trim(), gender: $('#relAGender').value, date: $('#relADate').value };
  const b = { name: $('#relBName').value.trim(), gender: $('#relBGender').value, date: $('#relBDate').value };
  if (!a.name || !b.name) { toast('Nhập họ tên cả hai người.'); return; }
  state.rel.a = a;
  state.rel.b = b;
  const sel = $('#relTopicSel');
  if (sel) state.rel.topicIndex = Number(sel.value);
  const btn = $('#relForm button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Đang luận…';
  try {
    await Promise.all([ensureTopics(), ensureTexts(), ensureLthg(), ensureRelation()]);
    const store = getStore();
    const pair = pairReading(a.name, b.name, state.rel.mode, store);
    if (!pair.hexA || !pair.hexB) throw new Error('Không lập được cặp quẻ từ tên đã nhập.');
    const birthA = relBirth(a.date);
    const birthB = relBirth(b.date);
    const infoA = personInfo(store, { name: a.name, gender: a.gender, canChi: birthA && birthA.canChi, lunar: birthA && birthA.lunar });
    const infoB = personInfo(store, { name: b.name, gender: b.gender, canChi: birthB && birthB.canChi, lunar: birthB && birthB.lunar });
    const facts = relationFacts({ A: infoA, B: infoB, relation: store.relation });
    state.rel.result = { pair, infoA, infoB, facts };
    state.rel.done = true;
    $('#relOut').innerHTML = relationHTML({
      pair, infoA, infoB, facts,
      topics: store.topics, topicIndex: state.rel.topicIndex, texts: store.texts || {},
    });
    if (opts.scroll !== false) $('#relOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    toast(err.message || 'Không luận được quan hệ.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Xem quan hệ';
  }
}

/* ---------- Tra cứu ---------- */

function lookScreenHTML() {
  const l = state.look;
  return `${banner()}
  <form id="lookForm" class="card" autocomplete="off">
    <div class="card-title"><h2>Tra cứu</h2><span class="pill gold">Lịch âm · Hoa giáp · Linh số</span></div>
    <p class="muted small" style="margin-top:0">Đổi dương lịch sang âm lịch, can chi, tiết khí; tra can chi và nạp âm theo năm; tra lời linh số 1–81. Dùng cùng bộ dữ liệu với các tab luận quẻ.</p>
    <div class="grid two">
      <div class="field"><label for="lookDate">Lịch âm & can chi</label>
        <div class="row"><input type="datetime-local" id="lookDate" value="${esc(l.dateStr)}">
        <button type="button" class="btn ghost small auto" id="lookNow">Bây giờ</button></div></div>
      <div class="field"><label for="lookYear">Năm âm lịch → hoa giáp, nạp âm</label>
        <input type="number" id="lookYear" min="1800" max="2200" inputmode="numeric" placeholder="VD 1990" value="${esc(l.year)}"></div>
    </div>
    <div class="field"><label for="lookLinhso">Linh số (1–81)</label>
      <input type="number" id="lookLinhso" min="1" max="81" inputmode="numeric" placeholder="VD 68" value="${esc(l.linhsoId)}"></div>
    <button class="btn block" type="submit">Tra cứu</button>
  </form>
  <div id="lookOut">${l.done && l.result ? '' : '<div class="card"><p class="muted">Chọn thời điểm, năm hoặc số cần tra rồi bấm Tra cứu.</p></div>'}</div>`;
}

async function runLookup(e) {
  if (e && e.preventDefault) e.preventDefault();
  const form = $('#lookForm');
  if (!form) return;
  state.look.dateStr = $('#lookDate').value || state.look.dateStr;
  state.look.year = $('#lookYear').value.trim();
  state.look.linhsoId = $('#lookLinhso').value.trim();
  const btn = $('#lookForm button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Đang tra…';
  try {
    await Promise.all([ensureLthg(), ensureLinhso()]);
    const cal = calendarInfo(dateFromInput(state.look.dateStr));
    let yearInfo = null;
    if (state.look.year) {
      const y = Number(state.look.year);
      if (!Number.isInteger(y) || y < 1800 || y > 2200) {
        toast('Năm tra cứu trong khoảng 1800–2200.');
      } else {
        const yp = yearPillar(y);
        const entry = napAmOf(getStore(), yp.canChi);
        yearInfo = {
          year: y, ...yp,
          napAm: entry ? entry.napAm : '',
          element: entry ? entry.element : '',
          entry,
        };
      }
    }
    let ls = null;
    if (state.look.linhsoId) {
      const id = Number(state.look.linhsoId);
      ls = getStore().linhso.find((x) => Number(x.id) === id) || null;
      if (!ls) toast('Linh số trong khoảng 1–81.');
    }
    state.look.result = { cal, yearInfo, linhso: ls };
    state.look.done = true;
    $('#lookOut').innerHTML = lookupHTML(state.look.result);
  } catch (err) {
    toast(err.message || 'Không tra được.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Tra cứu';
  }
}

/* ---------- Điều hướng ---------- */

let renderToken = 0;
async function renderApp() {
  const token = ++renderToken;
  const r = parseRoute();
  if (r.name === 'ban-que') {
    if (r.id) state.boardHexId = r.id;
    const q = r.params.get('lines');
    if (q) state.boardMoving = q.split(',').map(Number).filter((n) => n >= 1 && n <= 6);
  }
  if (r.name === 'so-do') {
    if (r.id) state.sodoHexId = r.id;
    const dong = r.params.get('dong');
    if (dong !== null) state.sodoMoving = dong.split(',').map(Number).filter((n) => n >= 1 && n <= 6).sort((a, b) => a - b);
    const date = r.params.get('date');
    if (date) state.sodoDateStr = date;
  }
  if (r.name === 'que') {
    if (r.id) state.hexActive = r.id;
    const line = Number(r.params.get('line'));
    state.hexLine = r.id && line >= 1 && line <= 6 ? line : null;
  }
  $$('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.route === r.name));
  window.scrollTo({ top: 0 });

  switch (r.name) {
    case 'so-chuoi':
      renderSoChuoi();
      break;
    case 'ban-que':
      $('#view').innerHTML = boardFormHTML();
      $('#view').insertAdjacentHTML('afterbegin', banner());
      await ensureTopics();
      if (token === renderToken) updateBoard();
      break;
    case 'so-do':
      $('#view').innerHTML = sodoFormHTML();
      await updateSodo();
      break;
    case 'que':
      $('#view').innerHTML = hexScreenHTML(state.hexActive);
      if (state.hexActive) await showHexDetail(state.hexActive, state.hexLine);
      if (state.hexScope !== 'name') await runFullSearch();
      break;
    case 'day-so':
      $('#view').innerHTML = numberScreenHTML();
      if (state.numMode === 'chuan') { if (state.numV2Done) runNumbersV2(); }
      else if (state.numDone) runNumbers({ keepMoving: true });
      break;
    case 'phuong-phap':
      $('#view').innerHTML = `${banner()}${docHTML()}`;
      break;
    case 'quan-he':
      await ensureTopics();
      if (!state.rel.topicSeeded) {
        const i = getStore().topics.findIndex((t) => t.key === 'hon-nhan');
        if (i >= 0) state.rel.topicIndex = i;
        state.rel.topicSeeded = true;
      }
      $('#view').innerHTML = relScreenHTML();
      if (state.rel.done) { await runRelation(null, { scroll: false }); }
      break;
    case 'tra-cuu':
      $('#view').innerHTML = lookScreenHTML();
      if (state.look.done) { await runLookup(); }
      break;
    default:
      location.hash = '#/day-so';
  }
}

/* ---------- Sự kiện ---------- */

function fillExample(kind) {
  const a = $('#inA'), b = $('#inB');
  if (!a || !b) return;
  if (kind === 'so') { a.value = '1234567890'; b.value = '2027'; }
  if (kind === 'ten') { a.value = 'Nguyễn Văn An'; b.value = 'Trần Thị Bình'; }
  if (kind === 'ngay') { a.value = '1990'; b.value = '15081990'; }
  toast('Đã điền ví dụ — bấm Luận quẻ.');
}

async function runAnalysis(e) {
  e.preventDefault();
  const a = $('#inA').value.trim();
  const b = $('#inB').value.trim();
  if (!a && !b) { toast('Nhập ít nhất một chuỗi.'); return; }
  state.a = a;
  state.b = b;
  state.dateStr = $('#dtSo').value || state.dateStr;
  const btn = $('#soChuoiForm button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Đang luận…';
  try {
    await Promise.all([ensureTopics(), ensureLinhso()]);
    const cal = calendarInfo(dateFromInput(state.dateStr));
    state.result = analyze(state.method, a, b, cal);
    state.topicIndex = -1;
    $('#analysisOut').innerHTML = analysisHTML(state.result, {
      topics: getStore().topics, topicIndex: -1, methodLabel: state.result.method.label,
    });
    $('#analysisOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    toast(err.message || 'Không luận được.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Luận quẻ';
  }
}

async function showLine(btn) {
  const box = $('#lineBox');
  const hexId = Number(box.dataset.hex);
  const n = Number(btn.dataset.line);
  try {
    const data = await loadLines(hexId);
    const out = $('#lineOut');
    if (!out) return;
    out.innerHTML = lineDetailHTML(hexById(hexId), n, data[String(n)]);
    $$('#lineBox .chip').forEach((c) => c.classList.toggle('active', Number(c.dataset.line) === n));
    out.insertAdjacentHTML('beforeend', await matrix384PanelHTML(hexId, n));
  } catch (err) {
    toast(`Không tải được hào: ${err.message}`);
  }
}

function onChange(e) {
  const t = e.target;
  if (t.id === 'methodSel') {
    state.method = t.value;
    const m = METHODS.find((x) => x.key === state.method);
    $('#methodNote').textContent = m ? m.note : '';
  } else if (t.id === 'v2TimeOn') {
    state.numInput = $('#numInput')?.value ?? state.numInput;
    state.numDateStr = $('#numDate')?.value || state.numDateStr;
    state.numV2TimeOn = t.checked;
    $('#view').innerHTML = numberScreenHTML();
    if (state.numV2Done) runNumbersV2();
  } else if (t.id === 'numYongSel') {
    state.numYong = t.value;
    const hex = state.numHexId ? hexById(state.numHexId) : null;
    const out = $('#numYongOut');
    if (hex && out) out.innerHTML = yongHTML(hex, state.numLine, calendarInfo(dateFromInput(state.numDateStr)), state.numYong);
  } else if (t.id === 'topicSel') {
    state.topicIndex = Number(t.value);
    const topic = getStore().topics[state.topicIndex];
    const hexId = Number(t.dataset.hex);
    const out = $('#topicOut');
    const text = topic && (topic.texts[String(hexId)] || topic.texts[hexId]);
    out.innerHTML = text ? esc(text) : '<span class="muted">Chủ đề này chưa có luận giải cho quẻ này.</span>';
  } else if (t.id === 'boardTopicSel') {
    state.boardTopicIndex = Number(t.value);
    updateBoard();
  } else if (t.id === 'boardHexSel' || t.id === 'boardDate' || t.classList.contains('mv')) {
    if (t.id === 'boardDate') state.dateStr = t.value;
    updateBoard();
  } else if (t.id === 'sodoHexSel' || t.id === 'sodoDate' || t.classList.contains('sodo-mv')) {
    if (t.id === 'sodoDate') state.sodoDateStr = t.value;
    updateSodo();
  } else if (t.id === 'relTopicSel') {
    state.rel.topicIndex = Number(t.value);
    if (state.rel.done && state.rel.result) {
      const topic = getStore().topics[state.rel.topicIndex] || null;
      $('#relTopicOut').innerHTML = relationTopicBody(topic, state.rel.result.pair);
    }
  }
}

function onClick(e) {
  const btn = e.target.closest('button');
  if (btn && btn.id === 'syncBtn') {
    const cfg = window.KD_CONFIG || {};
    if (cfg.API_URL) location.reload();
    else toast('Chưa cấu hình API_URL trong assets/js/config.js.');
    return;
  }
  if (btn && btn.id === 'nowBtn') {
    state.dateStr = nowLocalInput();
    $('#dtSo').value = state.dateStr;
    return;
  }
  if (btn && btn.id === 'boardNow') {
    state.dateStr = nowLocalInput();
    $('#boardDate').value = state.dateStr;
    updateBoard();
    return;
  }
  if (btn && btn.id === 'sodoNow') {
    state.sodoDateStr = nowLocalInput();
    $('#sodoDate').value = state.sodoDateStr;
    updateSodo();
    return;
  }
  if (btn && btn.id === 'numV2Now') {
    state.numDateStr = nowLocalInput();
    $('#numDate').value = state.numDateStr;
    return;
  }
  if (btn && btn.id === 'lookNow') {
    state.look.dateStr = nowLocalInput();
    $('#lookDate').value = state.look.dateStr;
    runLookup();
    return;
  }
  const chip = e.target.closest('[data-example]');
  if (chip) { fillExample(chip.dataset.example); return; }
  const act = e.target.closest('[data-action]');
  if (!act) return;
  if (act.dataset.action === 'rel-mode') {
    const key = act.dataset.key;
    if (!key || key === state.rel.mode) return;
    state.rel.mode = key;
    $$('[data-action="rel-mode"]').forEach((b) => b.classList.toggle('active', b.dataset.key === key));
    const note = $('#relModeNote');
    if (note) note.textContent = (NAME_MODES.find((m) => m.key === key) || {}).note || '';
    if (state.rel.done) runRelation(null, { scroll: false });
    return;
  }
  if (act.dataset.action === 'rel-save') {
    if (!state.rel.done || !state.rel.result) { toast('Hãy xem quan hệ trước khi lưu.'); return; }
    const entry = savedPairEntry({ a: state.rel.a, b: state.rel.b, mode: state.rel.mode, topicIndex: state.rel.topicIndex });
    const { list, updated } = upsertSavedPair(relSavedList(), entry);
    relWriteSaved(list);
    relRefreshSaved();
    toast(updated ? 'Đã cập nhật cặp đã lưu.' : 'Đã lưu cặp đôi.');
    return;
  }
  if (act.dataset.action === 'rel-del') {
    const idx = Number(act.dataset.idx);
    const list = relSavedList();
    if (!Number.isInteger(idx) || !list[idx]) return;
    relWriteSaved(removeSavedPair(list, idx));
    relRefreshSaved();
    toast('Đã xóa cặp đã lưu.');
    return;
  }
  if (act.dataset.action === 'rel-open') {
    relOpenSaved(Number(act.dataset.idx));
    return;
  }
  if (act.dataset.action === 'rel-print') {
    printRelation();
    return;
  }
  if (act.dataset.action === 'hex-scope') {
    const scope = act.dataset.scope;
    if (!SEARCH_SCOPES.some((s) => s.key === scope) || scope === state.hexScope) return;
    state.hexScope = scope;
    $$('[data-action="hex-scope"]').forEach((b) => b.classList.toggle('active', b.dataset.scope === scope));
    const info = hexScopeInfo(scope);
    const note = $('#hexScopeNote');
    if (note) note.textContent = info.note;
    const input = $('#hexSearch');
    if (input) input.placeholder = scope === 'name' ? SEARCH_PLACEHOLDER.name : SEARCH_PLACEHOLDER.full;
    const grid = $('#hexGrid');
    const out = $('#searchOut');
    if (grid) grid.hidden = scope !== 'name';
    if (out) out.hidden = scope === 'name';
    clearTimeout(searchTimer);
    if (scope === 'name') {
      searchSeq += 1;
      if (grid) grid.innerHTML = bigHexSearchResults(searchHex(state.hexSearch));
      if (out) out.innerHTML = '';
    } else {
      runFullSearch();
    }
    return;
  }
  if (act.dataset.action === 'focus-toggle') {
    const card = act.closest('.hx-focus-more');
    const list = [...(card?.querySelectorAll('details') || [])];
    const open = list.some((d) => !d.open);
    list.forEach((d) => { d.open = open; });
    act.textContent = open ? act.dataset.closeLabel : act.dataset.openLabel;
    return;
  }
  if (act.dataset.action === 'line') { showLine(act); }
  if (act.dataset.action === 'num-mode') {
    const mode = act.dataset.mode === 'chuan' ? 'chuan' : 'sim';
    if (mode === state.numMode) return;
    state.numInput = $('#numInput')?.value ?? state.numInput;
    state.numDateStr = $('#numDate')?.value || state.numDateStr;
    state.numMode = mode;
    $('#view').innerHTML = numberScreenHTML();
    if (mode === 'chuan') { if (state.numV2Done) runNumbersV2(); }
    else if (state.numDone) runNumbers({ keepMoving: true });
    return;
  }
  if (act.dataset.action === 'numv2-way') {
    const key = act.dataset.key;
    if (!key || key === state.numV2Method) return;
    if (act.getAttribute('aria-disabled') === 'true') { toast('Phép này chưa dùng được — xem ghi chú trên ô.'); return; }
    state.numV2Method = key;
    runNumbersV2();
    return;
  }
  if (act.dataset.action === 'num-way') {
    const key = act.dataset.key;
    if (!key || key === state.numMethod) return;
    state.numMethod = key;
    state.numMoving = null;
    runNumbers();
    return;
  }
  if (act.dataset.action === 'num-read') {
    document.querySelectorAll('.num-qu[data-action="num-read"]').forEach((b) => b.classList.toggle('active', b === act));
    openReadLine(act.dataset.hex, act.dataset.line, act.dataset.tag);
    return;
  }
  if (act.dataset.action === 'copy-mermaid') {
    const ta = document.querySelector('#mermaidCode');
    if (ta) {
      ta.select();
      navigator.clipboard?.writeText(ta.value)
        .then(() => toast('Đã sao chép mã Mermaid.'))
        .catch(() => toast('Chọn mã trong ô rồi sao chép thủ công.'));
    }
    return;
  }
  if (act.dataset.action === 'num-moving') {
    const raw = act.dataset.line;
    state.numMoving = raw === 'auto' ? null : Number(raw);
    runNumbers({ keepMoving: true });
    return;
  }
  if (act.dataset.action === 'pick-hex') {
    const id = Number(act.dataset.hex);
    if (location.hash.startsWith('#/que')) showHexDetail(id);
    else location.hash = `#/que/${id}`;
  }
}

function onInput(e) {
  if (e.target.id === 'hexSearch') {
    state.hexSearch = e.target.value;
    if (state.hexScope === 'name') {
      $('#hexGrid').innerHTML = bigHexSearchResults(searchHex(state.hexSearch));
      return;
    }
    clearTimeout(searchTimer);
    searchTimer = setTimeout(runFullSearch, 140);
  }
}

function onSubmit(e) {
  if (e.target.id === 'soChuoiForm') runAnalysis(e);
  if (e.target.id === 'boardForm') { e.preventDefault(); updateBoard(); }
  if (e.target.id === 'sodoForm') { e.preventDefault(); updateSodo(); }
  if (e.target.id === 'numForm') {
    e.preventDefault();
    if (state.numMode === 'chuan') runNumbersV2();
    else runNumbers();
  }
  if (e.target.id === 'relForm') runRelation(e);
  if (e.target.id === 'lookForm') runLookup(e);
}

/* ---------- Khởi động ---------- */

const THEME_KEY = 'kd-theme';

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#0e1014' : '#f6f3ea';
  const btn = $('#themeBtn');
  if (btn) {
    btn.textContent = dark ? '☀' : '☾';
    btn.setAttribute('aria-label', dark ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối');
  }
}

function initTheme() {
  let saved = '';
  try { saved = localStorage.getItem(THEME_KEY) || ''; } catch { /* bộ nhớ bị chặn */ }
  applyTheme(saved === 'dark' ? 'dark' : 'light');
  $('#themeBtn')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch { /* bộ nhớ bị chặn */ }
    applyTheme(next);
  });
}

function setVersion() {
  const ver = $('#appVer');
  if (ver) {
    ver.textContent = `v${APP_VERSION}`;
    ver.title = `Phiên bản web v${APP_VERSION}`;
  }
}

function renderHeader() {
  try {
    const now = new Date();
    const cal = calendarInfo(now);
    $('#lunarToday').textContent = `Âm ${cal.lunar.day}/${cal.lunar.month}${cal.lunar.leap ? ' nhuận' : ''} · ${cal.year.canChi} · ${cal.term.name}`;
  } catch {
    $('#lunarToday').textContent = '';
  }
}

function setSource() {
  const s = getStore();
  const el = $('#dataSource');
  el.textContent = s.source === 'JSON tĩnh (repo)' ? 'JSON' : (s.api ? 'Sheet 2027' : s.source);
  el.title = `${s.source} · web v${APP_VERSION}`;
}

async function boot() {
  initTheme();
  setVersion();
  try {
    await loadCore();
    setSource();
    renderHeader();
    ensureLinhso();
    if (!location.hash) history.replaceState(null, '', '#/day-so');
    state.booted = true;
    await renderApp();
  } catch (err) {
    $('#view').innerHTML = `<div class="banner">Không tải được dữ liệu: ${esc(err.message)}<br>Nếu mở bằng file://, hãy chạy <code>npx serve</code> tại thư mục dự án.</div>`;
  }
}

window.addEventListener('hashchange', renderApp);
document.addEventListener('change', onChange);
document.addEventListener('click', onClick);
document.addEventListener('input', onInput);
document.addEventListener('submit', onSubmit);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && $('#soChuoiForm')) $('#soChuoiForm').requestSubmit();
});
boot();