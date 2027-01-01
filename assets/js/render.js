// Kết xuất HTML cho các màn hình.

import { TRIGRAMS, fullName, shortName, PHASE_CLASS, elementRelation } from './core.js';
import { compareResult } from './compare.js';
import { DUNG_THAN, buildBoard } from './liuyao.js';
import { hexById } from './data.js';
import { relationTargets, movingRule, LINE_NAMES, YONG } from './sodo.js';
import { NAME_MODES } from './relation.js';
import { highlightHTML } from './search.js';
import { hexagramArtSVG } from './hexArt.js';

export function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function nl2br(v) { return esc(v).replace(/\n/g, '<br>'); }

export function diagram(hex, moving = [], small = false) {
  const bits = Array.isArray(hex) ? hex : hex.bits;
  const rows = [];
  for (let i = 5; i >= 0; i--) {
    const isMoving = moving.includes(i + 1);
    rows.push(
      `<div class="hline${isMoving ? ' moving' : ''}" title="Hào ${i + 1}${isMoving ? ' động' : ''}">` +
      `<span class="bar${bits[i] ? '' : ' yin'}"></span>` +
      (isMoving ? '<span class="dot"></span>' : '') +
      '</div>',
    );
  }
  return `<div class="hex-figure${small ? ' small' : ''}">${rows.join('')}</div>`;
}

export function elementPill(el) {
  const map = { Kim: 'blue', Mộc: 'green', Thủy: 'cyan', Hỏa: 'red', Thổ: 'gold' };
  return `<span class="pill ${map[el] || ''}">${esc(el)}</span>`;
}

function trigramText(hex) {
  const n = TRIGRAMS[hex.noi], g = TRIGRAMS[hex.ngoai];
  return `Nội ${n.name} ${n.symbol} (${n.image}) · Ngoại ${g.name} ${g.symbol} (${g.image})`;
}

export function calendarPills(cal) {
  if (!cal) return '';
  return `<div class="cal-strip">
    <span class="pill gold">${esc(cal.lunar.day)}/${esc(cal.lunar.month)}${cal.lunar.leap ? ' nhuận' : ''} âm lịch</span>
    <span class="pill">${esc(cal.year.canChi)}</span>
    <span class="pill">${esc(cal.month.canChi)}</span>
    <span class="pill">${esc(cal.day.canChi)}</span>
    <span class="pill">${esc(cal.hour.canChi)}</span>
    <span class="pill">${esc(cal.term.name)}</span>
    <span class="pill red">Tuần không: ${esc(cal.xunKong.label)}</span>
  </div>`;
}

function sideCard(side) {
  if (!side.hex) {
    return `<div class="card tight">
      <div class="card-title"><h4 style="margin:0">${esc(side.label)}</h4><span class="pill">${esc(side.valueLabel || '')}</span></div>
      <p class="muted small" style="margin:0 0 8px;overflow-wrap:anywhere">${esc(side.input)}</p>
      ${side.self ? `<div class="hex-card">
        ${diagram(side.self.hex, side.self.moving ? [side.self.moving.line] : [], true)}
        <div class="hex-info">
          <div class="n muted small">Quẻ riêng · ${side.self.hex.id}</div>
          <h3>${esc(shortName(side.self.hex))}</h3>
          <div class="sub">${elementPill(side.self.hex.palace.element)} ${esc(side.self.hex.palace.name)}${side.self.moving ? ` · động ${side.self.moving.line}` : ''}</div>
        </div></div>` : ''}
      ${side.letters ? `<details style="margin-top:8px"><summary>Bảng chữ cái</summary><div class="body small">${side.letters.map((x) => `${esc(x.ch)}=${x.value}`).join(' · ')}</div></details>` : ''}
    </div>`;
  }
  const mv = side.moving;
  return `<div class="card tight">
    <div class="card-title"><h4 style="margin:0">${esc(side.label)}</h4><span class="pill">${esc(side.valueLabel || '')}</span></div>
    <div class="hex-card">
      ${diagram(side.hex, mv ? [mv.line] : [], true)}
      <div class="hex-info">
        <div class="n muted small">${side.hex.id} · ${esc(side.hex.binary)}</div>
        <h3>${esc(shortName(side.hex))}</h3>
        <div class="sub">${elementPill(side.hex.palace.element)} ${esc(side.hex.palace.name)} · ${esc(side.hex.palace.type)}</div>
        ${mv ? `<div class="sub">Động hào ${mv.line}${mv.bian ? ` → ${esc(shortName(mv.bian))}` : ''}</div>` : ''}
        ${side.self ? `<div class="sub" style="margin-top:6px">Quẻ riêng: ${esc(shortName(side.self.hex))}${side.self.moving ? ` · động ${side.self.moving.line}` : ''}</div>` : ''}
      </div>
    </div>
    ${side.linhso ? linhsoHTML(side.linhso) : ''}
  </div>`;
}

export function linhsoHTML(ls) {
  if (!ls) return '';
  return `<div class="linhso-box">
    <div class="linhso-head"><span class="pill gold">Linh số ${esc(ls.id)}</span> <span class="grade">${esc(ls.grade || '')}</span></div>
    <div class="linhso-line"><strong>${esc(ls.name || '')}</strong>${ls.poem ? ` — ${esc(ls.poem)}` : ''}</div>
    ${ls.meaning ? `<details class="linhso-more"><summary>Mở nội dung luận</summary><div class="body">${nl2br(ls.meaning)}</div></details>` : ''}
  </div>`;
}

export function analysisHTML(result, opts = {}) {
  const { topics = [], topicIndex = -1, methodLabel = '' } = opts;
  const cmp = compareResult(result);
  const main = result.main;

  let html = `<div class="card">
    <div class="card-title"><h2>${main ? 'Quẻ chung' : 'Kết quả'}</h2><span class="pill gold">${esc(methodLabel || result.method.label)}</span></div>
    ${calendarPills(result.cal)}`;

  if (main) {
    const h = main.hex;
    const mv = main.moving;
    html += `<div class="hex-main" style="margin-top:12px">
      <div>${diagram(h, mv ? [mv.line] : [])}</div>
      <div class="hex-info">
        <div class="muted small">Quẻ ${h.id} · nhị phân ${esc(h.binary)}</div>
        <h3>${esc(shortName(h))}</h3>
        <div class="muted small" style="margin-bottom:6px">${esc(fullName(h))}</div>
        <div>${elementPill(h.element)} <span class="pill gold">${esc(h.palace.name)} · ${esc(h.palace.type)}</span> <span class="pill">Thế ${h.palace.shi} / Ứng ${h.palace.ying}</span></div>
        <div class="meta-list">
          <div><span class="k">Nội:</span>${esc(TRIGRAMS[h.noi].name)} ${TRIGRAMS[h.noi].symbol} · ${esc(TRIGRAMS[h.noi].element)}</div>
          <div><span class="k">Ngoại:</span>${esc(TRIGRAMS[h.ngoai].name)} ${TRIGRAMS[h.ngoai].symbol} · ${esc(TRIGRAMS[h.ngoai].element)}</div>
        </div>
        <div class="formula" style="margin-top:8px">Ngoại ${main.formula.upper} · Nội ${main.formula.lower} · Động ${main.formula.line}${main.formula.hour ? ` · Giờ ${main.formula.hour}` : ''}${main.formula.total ? ` · Tổng ${esc(main.formula.total)}` : ''}</div>
      </div>
    </div>`;

    html += `<div class="grid two" style="margin-top:14px">
      <div class="card tight">
        <h4>Hào động</h4>
        ${mv ? `<p>Hào <strong>${mv.line}</strong> (${['', 'sơ', 'nhị', 'tam', 'tứ', 'ngũ', 'thượng'][mv.line]}) phát động.</p>
          ${mv.bian ? `<div class="kv"><span class="k">Sang quẻ</span><span class="v">${esc(mv.bian.name)}</span></div>` : ''}`
          : '<p class="muted">Quẻ tĩnh — không có hào động.</p>'}
      </div>
      <div class="card tight">
        <h4>Biến quẻ</h4>
        ${mv && mv.bian ? `<div class="hex-card">
            ${diagram(mv.bian, [mv.line], true)}
            <div class="hex-info"><h3>${esc(shortName(mv.bian))}</h3>
            <div class="sub">${elementPill(mv.bian.palace.element)} ${esc(mv.bian.palace.name)} · ${esc(mv.bian.palace.type)}</div></div>
          </div>` : '<p class="muted">—</p>'}
      </div>
    </div>`;

    html += `<div class="note"><div class="verdict">${esc(cmp.verdict)}</div>
      ${cmp.lines.map((l) => `<div>• ${esc(l)}</div>`).join('')}</div>`;

    html += `<div class="row" style="margin-top:6px">
      <a class="btn" href="#/ban-que/${h.id}${mv ? `?lines=${mv.line}` : ''}" data-action="open-board" data-hex="${h.id}" data-lines="${mv ? mv.line : ''}">Bàn Lục Hào</a>
      <a class="btn ghost" href="#/so-do/${h.id}${mv ? `?dong=${mv.line}` : ''}" data-action="open-sodo" data-hex="${h.id}">Sơ đồ quẻ</a>
      <a class="btn ghost" href="#/que/${h.id}" data-action="open-hex" data-hex="${h.id}">Xem 64 quẻ</a>
    </div>`;
  } else {
    html += `<div class="note">${cmp.lines.map((l) => `<div>• ${esc(l)}</div>`).join('')}</div>`;
  }

  html += '<div class="grid two" style="margin-top:14px">';
  for (const s of result.sides) html += sideCard(s);
  html += '</div>';

  if (result.notes && result.notes.length) {
    html += `<div class="method-note">${result.notes.map((n) => `• ${esc(n)}`).join('<br>')}</div>`;
  }

  html += `<div class="method-note">${esc(result.method.note)}</div>`;

  if (main) {
    html += `<div class="card" style="margin-top:14px">
      <div class="card-title"><h3>Luận theo chủ đề</h3></div>
      <select id="topicSel" data-hex="${main.hex.id}">
        <option value="-1">— Chọn chủ đề —</option>
        ${topics.map((t, i) => `<option value="${i}"${i === topicIndex ? ' selected' : ''}>${esc(t.label)}</option>`).join('')}
      </select>
      <div id="topicOut" class="topic-text">${topicIndex >= 0 && topics[topicIndex] ? esc(topicTextOf(topics[topicIndex], main.hex.id)) || '<span class="muted">Chủ đề này chưa có luận giải cho quẻ này.</span>' : ''}</div>
    </div>
    <div class="card" id="lineBox" data-hex="${main.hex.id}" data-line="${main.moving ? main.moving.line : ''}">
      <div class="card-title"><h3>Hào từ 384</h3><span class="muted small">${esc(shortName(main.hex))}</span></div>
      <div class="chips">${[1, 2, 3, 4, 5, 6].map((n) => `<button class="chip${main.moving && main.moving.line === n ? ' active' : ''}" data-action="line" data-line="${n}">Hào ${n}</button>`).join('')}</div>
      <div id="lineOut"><p class="muted small" style="margin-top:10px">Chọn hào để xem lời hào, chú giải và luận giải.</p></div>
    </div>`;
  }

  html += '</div>';
  return html;
}

function topicTextOf(topic, hexId) {
  return (topic.texts && (topic.texts[String(hexId)] || topic.texts[hexId])) || '';
}

function lineMeaningHTML(obj) {
  const p = (v) => `<p style="white-space:pre-wrap">${nl2br(v)}</p>`;
  return `${obj.brief ? `<h4>Đại ý hào</h4>${p(obj.brief)}` : ''}
    ${obj.forecast ? `<h4>Dự báo</h4>${p(obj.forecast)}` : ''}
    ${obj.advice ? `<h4>Lời khuyên</h4>${p(obj.advice)}` : ''}
    ${obj.source ? `<details><summary>Nguyên văn · Tượng viết</summary><div class="body">${p(obj.source)}</div></details>` : ''}
    ${obj.full ? `<details><summary>Hán-Việt · Dịch · Giảng</summary><div class="body">${p(obj.full)}</div></details>` : ''}`;
}

function linhSoLineHTML(obj) {
  const p = (v) => `<p style="white-space:pre-wrap">${nl2br(v)}</p>`;
  return `${obj.original ? `<h4>Thơ linh số</h4>${p(obj.original)}` : ''}
    ${obj.meaning ? `<h4>Nghĩa linh số</h4>${p(obj.meaning)}` : ''}`;
}

export function lineDetailHTML(hex, lineNo, obj) {
  if (!obj) return '<p class="muted">Không có dữ liệu hào này.</p>';
  return `<div class="grid two" style="margin-top:10px">
    <div>
      <pre class="vision">${esc(obj.vision || '')}</pre>
      <div><span class="pill gold">Hào ${lineNo}</span> <span class="grade">${esc(obj.grade || '')}</span></div>
      <p class="small muted" style="margin-top:6px">${nl2br(obj.intro || '')}</p>
      ${lineMeaningHTML(obj)}
      ${linhSoLineHTML(obj)}
    </div>
    <div>
      ${obj.comment ? `<h4>Bàn linh số</h4><p style="white-space:pre-wrap">${esc(obj.comment)}</p>` : ''}
      ${obj.synthesis ? `<h4>Tổng luận</h4><p style="white-space:pre-wrap">${esc(obj.synthesis)}</p>` : ''}
      ${obj.poem ? `<h4>Thơ</h4><p style="white-space:pre-wrap">${esc(obj.poem)}</p>` : ''}
      ${obj.conclusion ? `<h4>Kết luận</h4><p style="white-space:pre-wrap">${esc(obj.conclusion)}</p>` : ''}
      <details><summary>Ma trận & phụ chú</summary><div class="body">
        ${obj.matrix ? `<p><strong>Ma trận:</strong> ${nl2br(obj.matrix)}</p>` : ''}
        ${obj.km ? `<p><strong>Khổng Minh:</strong> ${nl2br(obj.km)}</p>` : ''}
        ${obj.other ? `<p><strong>Khác:</strong> ${nl2br(obj.other)}</p>` : ''}
        ${obj.kmSentiment ? `<p><strong>Cảm nhận KM:</strong> ${nl2br(obj.kmSentiment)}</p>` : ''}
        ${obj.cdSentiment ? `<p><strong>Cảm nhận CĐ:</strong> ${nl2br(obj.cdSentiment)}</p>` : ''}
      </div></details>
    </div>
  </div>`;
}

const BEAST_SHORT = { 'Thanh Long': 'Long', 'Chu Tước': 'Tước', 'Câu Trần': 'Trần', 'Đằng Xà': 'Xà', 'Bạch Hổ': 'Hổ', 'Huyền Vũ': 'Vũ' };

export function boardHTML(board, topics = [], topicIndex = -1) {
  const h = board.hex;
  const topic = topicIndex >= 0 ? topics[topicIndex] : null;
  const yong = topic ? DUNG_THAN[topic.key] : null;
  const primary = yong ? yong.primary : '';
  const rows = [];
  const cards = [];
  for (const l of [...board.lines].reverse()) {
    const isYong = primary === l.relative || (primary === 'Thế' && l.shi) || (primary === 'Ứng' && l.ying);
    const dayTags = [l.dayRel, ...l.dayCmp.filter((c) => c.key === 'chong' || c.key === 'he').map((c) => c.label)].filter(Boolean).join(' · ');
    const monthTags = [l.monthRel, ...l.monthCmp.filter((c) => c.key === 'chong' || c.key === 'he').map((c) => c.label)].filter(Boolean).join(' · ');
    const lineLabel = ['', 'Sơ', 'Nhị', 'Tam', 'Tứ', 'Ngũ', 'Thượng'][l.n];
    rows.push(`<tr class="${isYong ? 'yongshen ' : ''}${l.moving ? 'moving-row' : ''}">
      <td class="beast" title="${esc(l.beast)}">${esc(BEAST_SHORT[l.beast] || l.beast)}</td>
      <td>${l.moving && l.bian ? `<span class="rel">${esc(l.bian.relative)}</span><span class="mini">${esc(l.bian.branch)} ${esc(l.bian.element)}</span>` : '<span class="muted">—</span>'}</td>
      <td class="moving">${l.moving ? (l.bit ? '○' : '×') : ''}</td>
      <td class="${l.void ? 'void' : ''}"><span class="rel">${esc(l.relative)}</span><span class="mini ${PHASE_CLASS[l.phase] || ''}">${esc(l.branch)} ${esc(l.element)}</span></td>
      <td class="${l.shi ? 'shi' : l.ying ? 'ying' : 'muted'}">${l.shi ? 'Thế' : l.ying ? 'Ứng' : ''}</td>
      <td class="lbl-line">${lineLabel}</td>
      <td class="${l.void ? 'void' : 'muted'}">${l.void ? '空' : ''}</td>
      <td class="${PHASE_CLASS[l.phase] || ''}">${esc(l.phase)}</td>
      <td class="mini" style="text-align:left">日 ${esc(dayTags)}<br>月 ${esc(monthTags)}</td>
    </tr>`);
    cards.push(`<div class="line-card${isYong ? ' yongshen' : ''}${l.moving ? ' moving-row' : ''}">
      <div class="lc-top">
        <span class="lbl-line">${lineLabel}${l.shi ? ' · Thế' : l.ying ? ' · Ứng' : ''}</span>
        <span class="beast">${esc(BEAST_SHORT[l.beast] || l.beast)}</span>
        <span class="moving">${l.moving ? (l.bit ? '○ động' : '× động') : ''}</span>
      </div>
      <div class="lc-main">
        <span class="rel">${esc(l.relative)}</span>
        <span class="${PHASE_CLASS[l.phase] || ''}">${esc(l.branch)} ${esc(l.element)}</span>
        <span class="pill">${esc(l.phase)}</span>
        ${l.void ? '<span class="pill red">Tuần không</span>' : ''}
      </div>
      <div class="lc-sub">${l.bian ? `Biến: ${esc(l.bian.relative)} · ${esc(l.bian.branch)} ${esc(l.bian.element)}` : 'Tĩnh'}</div>
      <div class="lc-sub">Nhật ${esc(dayTags)} · Nguyệt ${esc(monthTags)}</div>
    </div>`);
  }

  return `<div class="card tight">
    <div class="hex-card">
      ${diagram(h, board.moving)}
      <div class="hex-info">
        <div class="muted small">Quẻ ${h.id} · ${esc(h.binary)}</div>
        <h2 style="margin:0 0 2px">${esc(shortName(h))}</h2>
        <div class="muted small">${esc(fullName(h))}</div>
        <div style="margin-top:6px">${elementPill(h.element)} <span class="pill gold">${esc(h.palace.name)} · ${esc(h.palace.type)}</span> <span class="pill">Thế ${h.palace.shi} · Ứng ${h.palace.ying}</span></div>
        <div class="small muted" style="margin-top:4px">${esc(trigramText(h))}</div>
      </div>
    </div>
    <div style="margin-top:10px">${calendarPills(board.cal)}</div>
  </div>

  <div class="card tight">
    <div class="card-title"><h3>Bàn Lục Hào</h3>
      <select id="boardTopicSel">
        <option value="-1">— Dụng thần —</option>
        ${topics.map((t, i) => DUNG_THAN[t.key] ? `<option value="${i}"${i === topicIndex ? ' selected' : ''}>${esc(t.label)}</option>` : '').join('')}
      </select>
    </div>
    <div class="board-wrap">
      <table class="board">
        <thead><tr>
          <th>Lục thú</th><th>Biến</th><th>Đ</th><th>Bản</th><th>Thế/Ứng</th><th>Hào</th><th>Không</th><th>Vượng</th><th>Nhật/Nguyệt</th>
        </tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>
    <div class="board-cards">${cards.join('')}</div>
    ${yong ? `<div class="note">Dụng thần: <strong>${esc(yong.primary)}</strong>${yong.secondary ? ` (tham khảo ${esc(yong.secondary)})` : ''} — ${esc(yong.note)}</div>` : '<div class="method-note">Chọn dụng thần theo câu hỏi (Tài lộc → Thê Tài, bệnh → Quan Quỷ, thi cử → Quan Quỷ/Phụ Mẫu…).</div>'}
    <div class="small muted">Ký hiệu: ○ hào dương động, × hào âm động; gạch ngang = tuần không; Thế/Ứng theo cung ${esc(h.palace.name)}.</div>
  </div>

  ${board.fushen.length ? `<div class="card tight">
    <h3>Phục thần</h3>
    <div class="board-wrap"><table class="board" style="min-width:420px">
      <thead><tr><th>Lục thân</th><th>Hào</th><th>Chi</th><th>Ngũ hành</th><th>Quẻ gốc cung</th></tr></thead>
      <tbody>${board.fushen.map((f) => `<tr><td class="rel">${esc(f.relative)}</td><td>${f.line}</td><td>${esc(f.branch)}</td><td>${esc(f.element)}</td><td class="mini">${esc(f.pureName)}</td></tr>`).join('')}</tbody>
    </table></div>
  </div>` : ''}

  <div class="card tight">
    <h3>Biến quẻ</h3>
    ${board.bianHex ? `<div class="hex-card">${diagram(board.bianHex, [], true)}
      <div class="hex-info"><h3>${esc(shortName(board.bianHex))}</h3>
      <div class="sub">${elementPill(board.bianHex.palace.element)} ${esc(board.bianHex.palace.name)} · ${esc(board.bianHex.palace.type)}</div>
      <div class="sub">${board.moving.length ? `Hào động: ${board.moving.join(', ')}` : ''}</div>
      </div></div>` : '<p class="muted">Không có hào động — quẻ tĩnh.</p>'}
  </div>`;
}

export function lineCompareHTML(hex, movingLines = [], cal) {
  const board = buildBoard(hex, movingLines, cal);
  const moving = board.moving;
  const rows = [...board.lines].reverse().map((l) => {
    const bian = l.bian;
    const er = bian ? elementRelation(l.element, bian.element) : null;
    return `<tr class="${l.moving ? 'moving-row' : ''}">
      <td class="lbl-line">${l.n} · ${LINE_NAMES[l.n]}${l.shi ? ' · Thế' : l.ying ? ' · Ứng' : ''}</td>
      <td class="beast">${esc(BEAST_SHORT[l.beast] || l.beast)}</td>
      <td>${esc(l.relative)}<span class="mini">${esc(l.branch)} ${esc(l.element)}</span></td>
      <td class="${l.void ? 'void' : 'muted'}">${l.void ? '空' : '—'}</td>
      <td class="${PHASE_CLASS[l.phase] || ''}">${esc(l.phase)}</td>
      <td class="moving">${l.moving ? (l.bit ? '○' : '×') : '—'}</td>
      <td>${bian ? `${esc(bian.relative)}<span class="mini">${esc(bian.branch)} ${esc(bian.element)}</span>` : '<span class="muted">—</span>'}</td>
      <td class="mini">${er ? esc(er.label) : '—'}</td>
    </tr>`;
  }).join('');
  return `<div class="card">
    <div class="card-title"><h3>Sáu hào chủ ↔ biến</h3><span class="pill red">${moving.length ? `Động ${moving.join(', ')}` : 'Quẻ tĩnh'}</span></div>
    ${moving.length ? `<div class="scroll-x"><table class="board compare-board" style="min-width:680px">
      <thead><tr><th>Hào</th><th>Lục thú</th><th>Quẻ chủ</th><th>Không</th><th>Vượng</th><th>Động</th><th>Quẻ biến</th><th>Chủ → Biến</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="method-note">Hào động tô đỏ; cột “Quẻ biến” chỉ điền ở hào động. Vuốt ngang bảng nếu cần; đổi hào ở thanh phía trên để đối chiếu nhanh.</div>`
      : '<p class="muted">Chọn một hào động để so sánh hào chủ với hào biến.</p>'}
  </div>`;
}

/* ---------- Sơ đồ quẻ ---------- */

function sodoHref(hexId, moving, dateStr) {
  const q = new URLSearchParams();
  if (moving && moving.length) q.set('dong', moving.join(','));
  if (dateStr) q.set('date', dateStr);
  const qs = q.toString();
  return `#/so-do/${hexId}${qs ? `?${qs}` : ''}`;
}

function sodoRolePill(role) {
  return `<span class="pill ${role === 'chu' ? 'gold' : ''}">${role === 'chu' ? 'Chủ' : 'Tham khảo'}</span>`;
}

function sodoRelationNode(rel, hex, moving, dateStr) {
  if (!rel.target) {
    return `<div class="sodo-node sodo-${rel.key} empty">
      <div class="sodo-label"><span>${esc(rel.label)}</span><span class="pill">${esc(rel.desc)}</span></div>
      <div class="sodo-empty">Chọn hào động để xem quẻ biến</div>
      <div class="sodo-note">${esc(rel.help)}</div>
    </div>`;
  }
  const t = rel.target;
  const el = elementRelation(hex.palace.element, t.palace.element);
  const diffText = rel.self ? 'Trùng quẻ chủ' : `${esc(el.label)} · ${rel.diff} hào khác`;
  return `<a class="sodo-node sodo-${rel.key}${rel.self ? ' self' : ''}" href="${sodoHref(t.id, moving, dateStr)}">
    <div class="sodo-label"><span>${esc(rel.label)}</span><span class="pill">${esc(rel.desc)}</span></div>
    <div class="sodo-target">
      ${diagram(t, rel.key === 'bian' ? moving : [], true)}
      <div class="sodo-info">
        <div class="muted small">Quẻ ${t.id} · ${esc(t.binary)}</div>
        <h3>${esc(shortName(t))}</h3>
        <div class="sub">${elementPill(t.palace.element)} ${esc(t.palace.name)} · ${esc(t.palace.type)}</div>
        <div class="sub">${diffText}</div>
      </div>
    </div>
    <div class="sodo-note">${esc(rel.help)}</div>
  </a>`;
}

function sodoMoreRow(rel, hex, moving, dateStr) {
  if (!rel.target) return '';
  const t = rel.target;
  const er = elementRelation(hex.palace.element, t.palace.element);
  const diffText = rel.self ? 'Trùng quẻ chủ' : `${rel.diff} hào khác`;
  return `<a class="sodo-more-row" href="${sodoHref(t.id, moving, dateStr)}" title="${esc(rel.help)}">
    ${diagram(t, [], true)}
    <span class="sodo-more-body">
      <span class="sodo-more-name"><strong>${esc(rel.label)}</strong><span class="muted small">${esc(rel.desc)}</span></span>
      <span class="sodo-more-target">Quẻ ${t.id} · ${esc(shortName(t))}</span>
      <span class="muted small">${diffText} · ${esc(er.label)}</span>
    </span>
  </a>`;
}

function sodoTuanReading(ref, ctx) {
  const { hex, texts, rule } = ctx;
  const target = ref.side === 'main' ? hex : rule.bian;
  if (!target) return '';
  const t = (texts && texts[String(target.id)]) || {};
  const body = t.thoan || t.meaning || '';
  return `<div class="sodo-reading ${ref.role}">
    <div class="sodo-reading-head">
      <div><span class="pill ${ref.side === 'main' ? 'gold' : 'red'}">${ref.side === 'main' ? 'Quẻ chủ' : 'Quẻ biến'}</span> <strong>Thoán từ</strong></div>
      ${sodoRolePill(ref.role)}
    </div>
    <div class="muted small">Quẻ ${target.id} · ${esc(shortName(target))}</div>
    ${body ? `<p class="sodo-text">${nl2br(body)}</p>` : `<p class="muted">${ctx.pending ? 'Đang tải thoán từ…' : 'Chưa có thoán từ.'}</p>`}
    ${t.chiem ? `<details><summary>Chiêm đoán</summary><div class="body"><p>${nl2br(t.chiem)}</p></div></details>` : ''}
  </div>`;
}

function sodoYongReading(ref) {
  const y = YONG[ref.hexId];
  if (!y) return '';
  return `<div class="sodo-reading ${ref.role}">
    <div class="sodo-reading-head">
      <div><span class="pill gold">${esc(y.title)}</span> <strong>Sáu hào đều động</strong></div>
      ${sodoRolePill(ref.role)}
    </div>
    <pre class="sodo-han">${esc(y.original)}</pre>
    <p class="sodo-text">${esc(y.meaning)}</p>
    <div class="method-note">${esc(y.note)}</div>
  </div>`;
}

function sodoLineReading(ref, ctx) {
  const { hex, rule, board, bianBoard, mainLines, bianLines } = ctx;
  const isBian = ref.side === 'bian';
  const target = isBian ? rule.bian : hex;
  const sideBoard = isBian ? bianBoard : board;
  if (!target || !sideBoard) return '';
  const line = sideBoard.lines[ref.line - 1];
  const obj = (isBian ? bianLines : mainLines)?.[String(ref.line)] || null;
  const tags = [line.relative, line.branch, line.element, line.phase, line.void ? 'Tuần không' : '', line.shi ? 'Thế' : '', line.ying ? 'Ứng' : ''].filter(Boolean);
  return `<div class="sodo-reading ${ref.role}">
    <div class="sodo-reading-head">
      <div><span class="pill ${isBian ? 'red' : 'gold'}">${isBian ? 'Quẻ biến' : 'Quẻ chủ'}</span> <strong>Hào ${ref.line} · ${LINE_NAMES[ref.line]}</strong></div>
      ${sodoRolePill(ref.role)}
    </div>
    <div class="sodo-meta">${tags.map((tag) => `<span class="pill">${esc(tag)}</span>`).join('')}
      <span class="mini">${isBian ? 'Tĩnh ở quẻ biến' : line.moving ? (line.bit ? 'Dương động ○' : 'Âm động ×') : 'Tĩnh'}</span>
    </div>
    ${!isBian && line.bian ? `<div class="sodo-bian-line">Biến: ${esc(line.bian.relative)} · ${esc(line.bian.branch)} ${esc(line.bian.element)}${line.bian.void ? ' · Tuần không' : ''}</div>` : ''}
    ${obj ? `${obj.grade ? `<div class="grade">${esc(obj.grade)}</div>` : ''}
      ${obj.vision ? `<pre class="vision">${esc(obj.vision)}</pre>` : ''}
      ${lineMeaningHTML(obj)}
      ${obj.original || obj.meaning || obj.comment || obj.synthesis ? `<details><summary>Linh số 384</summary><div class="body">
        ${obj.original ? `<p><strong>Thơ:</strong> ${nl2br(obj.original)}</p>` : ''}
        ${obj.meaning ? `<p><strong>Nghĩa:</strong> ${nl2br(obj.meaning)}</p>` : ''}
        ${obj.comment ? `<p><strong>Bàn:</strong> ${nl2br(obj.comment)}</p>` : ''}
        ${obj.synthesis ? `<p><strong>Tổng luận:</strong> ${nl2br(obj.synthesis)}</p>` : ''}
      </div></details>` : ''}`
      : `<p class="muted">${ctx.pending ? 'Đang tải lời hào…' : 'Chưa có dữ liệu lời hào.'}</p>`}
  </div>`;
}

export function sodoHTML({ hex, moving = [], cal, dateStr = '', board, bianBoard, texts, mainLines, bianLines, rule, rels, pending = false }) {
  const R = rule || movingRule(hex, moving);
  const RL = rels || relationTargets(hex, moving);
  const mainRels = RL.filter((rel) => (rel.group || 'main') === 'main');
  const moreRels = RL.filter((rel) => rel.group === 'more');
  const ctx = { hex, rule: R, board, bianBoard, texts, mainLines, bianLines, pending };
  const movs = board ? board.lines.filter((l) => l.moving) : [];
  const readings = R.refs.map((ref) => {
    if (ref.kind === 'tuan') return sodoTuanReading(ref, ctx);
    if (ref.kind === 'yong') return sodoYongReading(ref);
    return sodoLineReading(ref, ctx);
  }).join('');

  return `${calendarPills(cal)}
  <div class="card tight sodo-map-card">
    <div class="card-title"><h2>Sơ đồ quan hệ</h2><span class="pill gold">Quẻ ${hex.id}</span></div>
    <div class="sodo-map">
      <div class="sodo-node sodo-center">
        <div class="sodo-label"><span class="pill gold">Quẻ chủ</span><span class="muted small">${hex.id} · ${esc(hex.binary)}</span></div>
        <div class="sodo-target">
          ${diagram(hex, moving)}
          <div class="sodo-info">
            <h3>${esc(shortName(hex))}</h3>
            <div class="sub">${elementPill(hex.palace.element)} ${esc(hex.palace.name)} · ${esc(hex.palace.type)}</div>
            <div class="sub">${esc(trigramText(hex))}</div>
            <div class="sub">Thế hào ${hex.palace.shi} · Ứng hào ${hex.palace.ying}</div>
          </div>
        </div>
        <div class="sodo-move-strip">${movs.length
          ? movs.map((l) => `<span class="pill red">Hào ${l.n} ${LINE_NAMES[l.n]} · ${esc(l.relative)} ${esc(l.branch)}${l.bian ? ` → ${esc(l.bian.relative)} ${esc(l.bian.branch)}` : ''}</span>`).join('')
          : '<span class="pill">Không hào động</span>'}</div>
      </div>
      ${mainRels.map((rel) => sodoRelationNode(rel, hex, moving, dateStr)).join('')}
    </div>
    ${moreRels.length ? `<div class="sodo-more">
      <div class="sodo-more-title">Biến đổi khác <span class="muted small">cột DM64</span></div>
      <div class="sodo-more-grid">${moreRels.map((rel) => sodoMoreRow(rel, hex, moving, dateStr)).join('')}</div>
    </div>` : ''}
    <div class="sodo-help">Biến: lật hào động · Đối ứng: đổi Nội/Ngoại · Gương: đảo trong từng quái · Tổng: đảo trên dưới · Complement: lật cả sáu hào. Chạm một thẻ để mở quẻ đó.</div>
  </div>

  <div class="card tight sodo-rule-card">
    <div class="card-title"><h2>Luận hào động</h2><span><span class="pill red">${R.n}/6 hào động</span>${pending ? '<span class="pill">Đang tải…</span>' : ''}</span></div>
    <div class="sodo-rule">
      <span class="pill gold">Quy tắc Chu Hy</span>
      <h3>${esc(R.title)}</h3>
      <p>${esc(R.summary)}</p>
    </div>
    <div class="sodo-readings${R.refs.length > 1 ? ' many' : ' one'}">${readings}</div>
    <div id="sodoM384"></div>
    <div class="row" style="margin-top:10px">
      <a class="btn small" href="#/ban-que/${hex.id}${moving.length ? `?lines=${moving.join(',')}` : ''}">Bàn Lục Hào</a>
      <a class="btn ghost small" href="#/que/${hex.id}">Chi tiết quẻ</a>
      ${R.bian ? `<a class="btn ghost small" href="${sodoHref(R.bian.id, [], dateStr)}">Sơ đồ quẻ biến</a>` : ''}
    </div>
    <div class="method-note">Quy tắc theo Chu Hy, 《易學啟蒙 · 考變占》. ${R.n > 0 ? 'Các hào không được đọc vẫn hiện trong sơ đồ để tham khảo.' : 'Quẻ tĩnh đọc thoán từ quẻ chủ.'}</div>
  </div>`;
}

/* ---------- Quan hệ hai người ---------- */

function relHexCard({ label, person, hex, bian, moving, sum, tri, texts }) {
  const t = (texts && texts[String(hex.id)]) || {};
  const lunarLabel = person.lunar
    ? `${person.lunar.day}/${person.lunar.month}${person.lunar.leap ? ' nhuận' : ''} âm lịch`
    : '';
  return `<div class="card tight rel-card">
    <div class="card-title"><h3>${esc(label)}</h3><span class="pill">Tổng ${sum} → ${esc(TRIGRAMS[tri].name)} ${TRIGRAMS[tri].symbol}</span></div>
    <div class="rel-name">${esc(person.name)}${person.element ? ` ${elementPill(person.element)}` : ''}</div>
    ${person.canChi ? `<div class="small muted">Tuổi ${esc(person.canChi)}${person.napAm ? ` · nạp âm ${esc(person.napAm)}` : ''}${lunarLabel ? ` · sinh ${esc(lunarLabel)}` : ''}</div>` : '<div class="small muted">Chưa nhập ngày sinh — chỉ luận theo tên.</div>'}
    <div class="hex-card" style="margin-top:10px">
      ${diagram(hex, [moving])}
      <div class="hex-info">
        <div class="muted small">Quẻ ${hex.id} · ${esc(hex.binary)}</div>
        <h3 style="margin:0">${esc(shortName(hex))}</h3>
        <div class="muted small">${esc(fullName(hex))}</div>
        <div style="margin-top:6px">${elementPill(hex.element)} <span class="pill gold">${esc(hex.palace.name)} · ${esc(hex.palace.type)}</span></div>
        <div class="small muted" style="margin-top:4px">${esc(trigramText(hex))}</div>
      </div>
    </div>
    <div class="rel-change">
      <span class="pill red">Hào động ${moving}</span>
      ${bian ? `<span class="rel-arrow">→</span>${diagram(bian, [], true)}<span class="small">${esc(shortName(bian))}</span>` : ''}
    </div>
    ${t.poem ? `<p class="rel-poem">${nl2br(t.poem)}</p>` : ''}
    ${t.meaning ? `<p class="small muted rel-meaning">${esc(t.meaning)}</p>` : ''}
    <div class="row" style="margin-top:8px">
      <a class="btn ghost small" href="#/ban-que/${hex.id}?lines=${moving}">Bàn Lục Hào</a>
      <a class="btn ghost small" href="#/que/${hex.id}">Xem quẻ</a>
    </div>
  </div>`;
}

export function relationTopicBody(topic, pair) {
  if (!topic) return '<p class="muted">Chọn chủ đề để xem luận giải cho cả hai quẻ.</p>';
  const one = (hex) => {
    const txt = (topic.texts && (topic.texts[String(hex.id)] || topic.texts[hex.id])) || '';
    return `<h4 style="margin:12px 0 4px">${esc(shortName(hex))} — quẻ ${hex.id}</h4>
      <p class="rel-topic-text">${txt ? nl2br(txt) : '<span class="muted">Chủ đề này chưa có luận giải cho quẻ.</span>'}</p>`;
  };
  return one(pair.hexA) + one(pair.hexB);
}

function relPersonMarriage({ person, marriage, phase, daiKy, months }) {
  const role = person.gender === 'female' ? 'Vợ' : 'Chồng';
  if (!person.lunar) {
    return `<div class="rel-person-block">
      <h4>${esc(role)} · ${esc(person.name)}</h4>
      <p class="muted small">Cần ngày sinh dương lịch để tra 3 đời vợ/chồng và tháng phá sự nghiệp.</p>
    </div>`;
  }
  const monthName = (i) => months[i] || String(i + 1);
  const phaseRows = phase ? months.map((n, i) => [n, phase[i]]).filter(([, v]) => v) : [];
  return `<div class="rel-person-block">
    <h4>${esc(role)} · ${esc(person.name)}</h4>
    <div class="small muted">Tuổi ${esc(person.canChi)}${person.napAm ? ` · nạp âm ${esc(person.napAm)} ${elementPill(person.element)}` : ''} · sinh tháng ${esc(monthName(person.lunar.month - 1))} âm lịch</div>
    <div class="kv"><span class="k">3 đời ${role === 'Vợ' ? 'chồng' : 'vợ'}</span><span class="v">${esc(marriage) || '<span class="muted">—</span>'}</span></div>
    <div class="rel-phase">${phaseRows.length
      ? phaseRows.map(([n, v]) => `<span class="pill red">Tháng ${esc(n)}: ${esc(v)}</span>`).join(' ')
      : '<span class="pill">Không phạm tháng nào</span>'}</div>
    ${daiKy ? `<details class="rel-daiky"><summary>Đại Kỵ Hiệp Hôn · tuổi ${esc(person.canChi)}</summary>
      <div class="body rel-daiky-body">${nl2br(daiKy)}</div></details>`
      : '<p class="small muted">Chưa có mục Đại Kỵ cho tuổi này.</p>'}
  </div>`;
}

function relMarriageBlock({ facts }) {
  if (!facts) {
    return `<div class="card"><h3>Khối hôn nhân</h3>
      <p class="muted">Nhập ngày sinh dương lịch cho cả hai người để tra 3 đời vợ/chồng, Cao Ly Đầu Hình và Đại Kỵ Hiệp Hôn.</p></div>`;
  }
  const { chong, vo, people, months, caoLy } = facts;
  const caoLyHTML = caoLy
    ? `<div class="rel-caoly">
        <div class="card-title"><h4 style="margin:0">Cao Ly Đầu Hình</h4>
          <span class="pill ${/kỵ|xấu|buồn|biệt ly|tuyệt/i.test(caoLy.verdict || '') ? 'red' : 'gold'}">${esc(caoLy.verdict || 'Nguồn chưa có kết luận')}</span></div>
        <div class="small muted">${esc(caoLy.title || `Chồng ${chong.stem} · Vợ ${vo.branch}`)}</div>
        ${caoLy.prose ? `<p class="rel-prose">${nl2br(caoLy.prose)}</p>` : ''}
        ${caoLy.poem ? `<p class="rel-poem">${nl2br(caoLy.poem)}</p>` : ''}
      </div>`
    : `<p class="muted small">Cần biết can của chồng và chi của vợ — nhập ngày sinh cho cả hai người.</p>`;
  return `<div class="card rel-marriage">
    <h3>Khối hôn nhân</h3>
    <p class="small muted">Chồng tính theo can năm sinh, vợ tính theo chi năm sinh. Hai người cùng giới thì người thứ nhất giữ vai chồng.</p>
    <div class="grid two">${people.map((p) => relPersonMarriage({ ...p, months })).join('')}</div>
    ${caoLyHTML}
    <details class="rel-tamthe"><summary>Diễn đàn Tam Thế — 5 mức tham khảo</summary>
      <div class="body">${(facts.tamThe || []).map((t) => `<details><summary>${esc(t.grade)}</summary><div class="body">${nl2br(t.text)}</div></details>`).join('')}
      <p class="small muted">Workbook chỉ liệt kê 5 mức này, không gắn công thức chọn mức cho một cặp cụ thể.</p></div>
    </details>
  </div>`;
}

export function relationHTML({ pair, infoA, infoB, facts, topics = [], topicIndex = -1, texts }) {
  const mode = NAME_MODES.find((m) => m.key === pair.mode) || NAME_MODES[0];
  const topic = topicIndex >= 0 ? topics[topicIndex] : null;
  const now = new Date();
  const printDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  return `
  <div class="print-only print-head">
    <h1>Quan hệ đôi · ${esc(infoA.name)} &amp; ${esc(infoB.name)}</h1>
    <div class="print-sub">Kinh Dịch 2027 · in ngày ${printDate}</div>
  </div>
  <div class="grid two rel-pair">
    ${relHexCard({ label: 'Người thứ nhất', person: infoA, hex: pair.hexA, bian: pair.bianA, moving: pair.moving, sum: pair.sumA, tri: pair.triA, texts })}
    ${relHexCard({ label: 'Người thứ hai', person: infoB, hex: pair.hexB, bian: pair.bianB, moving: pair.moving, sum: pair.sumB, tri: pair.triB, texts })}
  </div>
  <div class="row no-print rel-actions">
    <button type="button" class="btn small" data-action="rel-save">Lưu cặp này</button>
    <button type="button" class="btn ghost small" data-action="rel-print">In / Lưu PDF</button>
  </div>
  <div class="method-note">Cách xem tên: <strong>${esc(mode.label)}</strong> — ${esc(mode.note)} Tổng hai tên ${pair.sumA} + ${pair.sumB} = ${pair.sumA + pair.sumB}; hào động ${pair.moving} là hào chung cho cả hai quẻ.</div>
  <div class="card rel-topic-card${topic ? '' : ' no-topic'}">
    <div class="card-title"><h3>Luận theo chủ đề</h3></div>
    <select id="relTopicSel">
      <option value="-1">— Chọn chủ đề —</option>
      ${topics.map((t, i) => `<option value="${i}"${i === topicIndex ? ' selected' : ''}>${esc(t.label)}</option>`).join('')}
    </select>
    <div id="relTopicOut" class="rel-topic">${relationTopicBody(topic, pair)}</div>
  </div>
  ${relMarriageBlock({ facts })}
  `;
}

/* ---------- Tra cứu ---------- */

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function yearLookupHTML(info) {
  if (!info) {
    return `<div class="card"><h3>Hoa giáp · nạp âm</h3>
      <p class="muted small">Nhập năm âm lịch (hoặc năm sinh sau Lập Xuân) để tra can chi và nạp âm.</p></div>`;
  }
  return `<div class="card">
    <div class="card-title"><h3>Hoa giáp · năm ${esc(info.year)}</h3><span class="pill">Vòng ${info.index + 1}/60</span></div>
    <div class="hex-info">
      <div><h2 style="margin:0">${esc(info.canChi)}</h2>
      <div style="margin-top:6px">${elementPill(info.element)} <span class="pill gold">${esc(info.napAm || '—')}</span></div></div>
    </div>
    ${info.entry && info.entry.xungKhac ? `<div class="note" style="margin-top:10px">Xung khắc: ${esc(info.entry.xungKhac)}</div>` : ''}
    <div class="small muted" style="margin-top:8px">Can chi tính theo năm âm lịch; người sinh trước Lập Xuân thuộc năm trước.</div>
  </div>`;
}

export function lookupHTML({ cal, yearInfo, linhso }) {
  const d = cal.input;
  const solar = `${WEEKDAY[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const lunar = `${cal.lunar.day}/${cal.lunar.month}${cal.lunar.leap ? ' nhuận' : ''} · năm ${cal.lunar.year}`;
  return `<div class="card">
    <div class="card-title"><h3>Lịch âm & can chi</h3><span class="pill gold">${esc(cal.year.canChi)}</span></div>
    <div class="kv"><span class="k">Dương lịch</span><span class="v">${esc(solar)}</span></div>
    <div class="kv"><span class="k">Âm lịch</span><span class="v">${esc(lunar)}</span></div>
    <div class="kv"><span class="k">Năm</span><span class="v">${esc(cal.year.canChi)}</span></div>
    <div class="kv"><span class="k">Tháng</span><span class="v">${esc(cal.month.canChi)} · ${esc(cal.monthElement)}</span></div>
    <div class="kv"><span class="k">Ngày</span><span class="v">${esc(cal.day.canChi)}</span></div>
    <div class="kv"><span class="k">Giờ</span><span class="v">${esc(cal.hour.canChi)}</span></div>
    <div class="kv"><span class="k">Tiết khí</span><span class="v">${esc(cal.term.name)}</span></div>
    <div class="kv"><span class="k">Tuần không</span><span class="v">${esc(cal.xunKong.label)}</span></div>
  </div>
  ${yearLookupHTML(yearInfo)}
  <div class="card">
    <div class="card-title"><h3>Linh số 1–81</h3></div>
    ${linhso ? linhsoHTML(linhso) : '<p class="muted small">Nhập số từ 1 đến 81 để xem lời linh số.</p>'}
  </div>`;
}

export function hexItem(h) {  return `<button class="hex-item" data-action="pick-hex" data-hex="${h.id}">
    ${diagram(h, [], true)}
    <div><div class="n">Quẻ ${h.id}</div><div class="name">${esc(shortName(h))}</div></div>
  </button>`;
}

export function hexDetailHTML(h, texts, lines, activeLine) {
  const t = texts || {};
  const trans = h.transforms || {};
  const trNames = {
    complement: 'Phản', reverse: 'Đảo', mirror: 'Gương', opposite: 'Đối ứng', nuclear: 'Hỗ', anti: 'Phản đảo',
    evolution: 'Tiến +32', regression: 'Lùi +16', resonance: 'Hợp +8', conflict: 'Xung +4', balance: 'Ổn +2', cycleNext: 'Chu kỳ +1',
  };
  return `<div class="card">
    <div class="hex-main">
      <div>${hexagramArtSVG(h, { id: h.id, className: 'hx-art-svg', title: fullName(h) })}</div>
      <div class="hex-info">
        <div class="muted small">Quẻ ${h.id} · ${esc(h.binary)}</div>
        <h2>${esc(shortName(h))}</h2>
        <div class="muted small">${esc(fullName(h))}</div>
        <div style="margin-top:6px">${elementPill(h.element)} <span class="pill gold">${esc(h.palace.name)} · ${esc(h.palace.type)}</span> <span class="pill">Thế ${h.palace.shi} / Ứng ${h.palace.ying}</span></div>
        <div class="small muted" style="margin-top:4px">${esc(trigramText(h))}</div>
        <div style="margin-top:8px">${['complement', 'reverse', 'mirror', 'opposite', 'nuclear', 'anti'].map((k) => trans[k] && hexById(trans[k]) ? `<span class="pill">${trNames[k]}: ${esc(shortName(hexById(trans[k])))}</span>` : '').join('')}</div>
        <div style="margin-top:6px">${['evolution', 'regression', 'resonance', 'conflict', 'balance', 'cycleNext'].map((k) => trans[k] && hexById(trans[k]) ? `<span class="pill">${trNames[k]}: ${esc(shortName(hexById(trans[k])))}</span>` : '').join('')}</div>
        <div class="row" style="margin-top:10px">
          <a class="btn small" href="#/ban-que/${h.id}">Lập bàn Lục Hào</a>
          <a class="btn ghost small" href="#/so-do/${h.id}">Sơ đồ quẻ</a>
        </div>
      </div>
    </div>
  </div>

  <div class="card">
    <h3>Đại ý</h3>
    ${briefHTML(t)}
  </div>

  <div class="card">
    <h3>Sáu hào</h3>
    ${lines ? [6, 5, 4, 3, 2, 1].map((n) => {
      const obj = lines[String(n)];
      if (!obj) return '';
      return `<details${activeLine === n ? ' open' : ''}><summary>Hào ${n}${n === h.palace.shi ? ' · Thế' : n === h.palace.ying ? ' · Ứng' : ''} — ${esc(obj.grade || '')}</summary>
        <div class="body">
          <pre class="vision">${esc(obj.vision || '')}</pre>
          ${lineMeaningHTML(obj)}
          <p style="white-space:pre-wrap">${esc(obj.original || '')}</p>
          <p style="white-space:pre-wrap">${esc(obj.meaning || '')}</p>
          ${obj.comment ? `<p class="small muted" style="white-space:pre-wrap;margin-top:8px">${esc(obj.comment)}</p>` : ''}
        </div></details>`;
    }).join('') : '<p class="muted">Chưa nạp dữ liệu hào.</p>'}
  </div>`;
}

export function briefHTML(t) {
  const fields = [
    ['Cách cục', t.meaning], ['Hình tượng', t.image], ['Thoán từ', t.thoan],
    ['Đoán', t.chiem], ['Lời khuyên', t.advice], ['Ứng hợp', t.ungHop],
  ];
  return fields.filter(([, v]) => v).map(([k, v]) => `<details><summary>${k}</summary><div class="body"><p>${nl2br(v)}</p></div></details>`).join('');
}

export function bigHexSearchResults(hexes) {
  if (!hexes.length) return '<div class="empty">Không tìm thấy quẻ phù hợp.</div>';
  return `<div class="hex-grid">${hexes.map(hexItem).join('')}</div>`;
}

/* ---------- Tìm kiếm toàn văn ---------- */

function searchHitHTML(href, head, matches, tokens) {
  return `<a class="search-hit" href="${href}">
    <div class="search-hit-head">${head}</div>
    ${matches.map((m) => `<div class="search-hit-match"><span class="search-field">${esc(m.label)}:</span> ${highlightHTML(m.snippet, tokens, esc)}</div>`).join('')}
  </a>`;
}

function searchHexName(id) {
  const h = hexById(id);
  return h ? shortName(h) : '';
}

export function searchResultsHTML(result, scope) {
  const q = result.query;
  const tokens = result.tokens || [];
  if (!q) return '';
  const note = (shown, total) => (total > shown ? `<div class="method-note">Hiển thị ${shown}/${total} kết quả — thêm từ khóa để thu hẹp.</div>` : '');
  if (scope === 'hex') {
    const total = result.counts.hex;
    if (!total) return `<div class="card"><div class="empty">Không tìm thấy quẻ nào khớp “${esc(q)}”.</div></div>`;
    return `<div class="card tight">
      <div class="card-title"><h3>Quẻ · ${esc(q)}</h3><span class="pill gold">${total} kết quả</span></div>
      <div class="search-list">${result.hex.map((d) => searchHitHTML(`#/que/${d.id}`,
        `<span class="pill">Quẻ ${d.id}</span> <strong>${esc(d.name || searchHexName(d.id))}</strong>`, d.matches, tokens)).join('')}</div>
      ${note(result.hex.length, total)}
    </div>`;
  }
  if (scope === 'line') {
    const total = result.counts.lines;
    if (!total) return `<div class="card"><div class="empty">Không tìm thấy hào nào khớp “${esc(q)}”.</div></div>`;
    return `<div class="card tight">
      <div class="card-title"><h3>Hào 384 · ${esc(q)}</h3><span class="pill gold">${total} kết quả</span></div>
      <div class="search-list">${result.lines.map((d) => searchHitHTML(`#/que/${d.hex}?line=${d.line}`,
        `<span class="pill">Quẻ ${d.hex} · Hào ${d.line}</span> <strong>${esc(searchHexName(d.hex))}</strong>${d.grade ? ` <span class="muted small">${esc(d.grade)}</span>` : ''}`, d.matches, tokens)).join('')}</div>
      ${note(result.lines.length, total)}
    </div>`;
  }
  if (scope === 'topic') {
    const total = result.counts.topics;
    if (!total) return `<div class="card"><div class="empty">Không tìm thấy luận giải chủ đề nào khớp “${esc(q)}”.</div></div>`;
    return `<div class="card tight">
      <div class="card-title"><h3>Chủ đề · ${esc(q)}</h3><span class="pill gold">${total} kết quả</span></div>
      <div class="search-list">${result.topics.map((d) => searchHitHTML(`#/que/${d.id}`,
        `<span class="pill">Quẻ ${d.id}</span> <strong>${esc(searchHexName(d.id))}</strong> <span class="muted small">· ${esc(d.label)}</span>`, d.matches, tokens)).join('')}</div>
      ${note(result.topics.length, total)}
    </div>`;
  }
  return '';
}