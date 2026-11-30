/**
 * Kinh Dịch 2027 — Web App API (Google Apps Script).
 *
 * Chỉ đọc các tab Kinh Dịch được khai báo trong API_CFG.SHEETS.
 * TUYỆT ĐỐI không thêm tab ghi chú / khách hàng / Note vào đây — API này
 * được deploy công khai cho trang GitHub Pages.
 *
 * Endpoint:
 *   ?action=ping                     → kiểm tra kết nối
 *   ?action=all                      → 64 quẻ + văn bản + chủ đề + linh số (+ LTHG nếu có)
 *   ?action=lines&hex=37             → 6 hào của một quẻ
 *
 * Bảo vệ tùy chọn: Script Properties API_TOKEN. Nếu đặt, mọi request phải
 * kèm &token=... ; nếu để trống, API chỉ đọc dữ liệu công khai Kinh Dịch.
 */

const API_CFG = {
  VERSION: '2027.5.0',
  SHEETS: {
    dm64: 'DM64',
    ynghia: 'YNghia',
    dm384: 'DM384',
    dm81: 'DM81',
    lthg: '60-LTHG',
    kmque: 'KMQUE',
  },
};

var TRI = {
  1: { name: 'Càn', bits: '111', element: 'Kim' },
  2: { name: 'Đoài', bits: '110', element: 'Kim' },
  3: { name: 'Ly', bits: '101', element: 'Hỏa' },
  4: { name: 'Chấn', bits: '100', element: 'Mộc' },
  5: { name: 'Tốn', bits: '011', element: 'Mộc' },
  6: { name: 'Khảm', bits: '010', element: 'Thủy' },
  7: { name: 'Cấn', bits: '001', element: 'Thổ' },
  8: { name: 'Khôn', bits: '000', element: 'Thổ' },
};

/* ---------- HTTP ---------- */

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    requireToken_(p.token);
    var action = p.action || 'ping';
    var data;
    if (action === 'ping') {
      data = { ok: true, version: API_CFG.VERSION, actions: ['ping', 'all', 'lines'] };
    } else if (action === 'all') {
      data = apiAll_();
    } else if (action === 'lines') {
      data = apiLines_(p.hex);
    } else {
      throw new Error('action không hỗ trợ: ' + action);
    }
    return respond_(data, p.callback);
  } catch (err) {
    return respond_({ ok: false, error: String((err && err.message) || err) }, p.callback);
  }
}

function respond_(data, callback) {
  if (callback && /^[A-Za-z_$][\w$.]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(data) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function requireToken_(token) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (expected && String(token || '') !== expected) throw new Error('Sai hoặc thiếu token');
}

function book_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Web App phải được tạo từ project gắn với Sheet 2027 (Extensions > Apps Script).');
  return ss;
}

function rowsOf_(ss, name, required) {
  var sh = name ? ss.getSheetByName(name) : null;
  if (!sh) {
    if (required) throw new Error('Thiếu tab “' + name + '” trong Sheet 2027.');
    return null;
  }
  return sh.getDataRange().getValues();
}

/* ---------- API: all ---------- */

function apiAll_() {
  var ss = book_();
  var dm = rowsOf_(ss, API_CFG.SHEETS.dm64, true);
  var yn = rowsOf_(ss, API_CFG.SHEETS.ynghia, true);
  var d81 = rowsOf_(ss, API_CFG.SHEETS.dm81, true);
  var lthgRows = rowsOf_(ss, API_CFG.SHEETS.lthg, false);
  return buildAll_({ dm: dm, yn: yn, d81: d81, lthg: lthgRows });
}

function buildAll_(src) {
  var yn = src.yn || [];
  var ynHeader = (yn[0] || []).map(str_);
  var poemIdx = -1;
  for (var i = 0; i < ynHeader.length; i++) {
    if (ynHeader[i] === 'Thơ & Nghĩa  9' || ynHeader[i] === 'Thơ & Nghĩa') { poemIdx = i; break; }
  }
  var MAIN_COLS = {
    poem: poemIdx >= 0 ? poemIdx : 2,
    meaning: 3, meaning2: 4, picture: 5, image: 6, thoan: 7, explain: 8, portrait: 9, chiem: 10,
    cohoc: 11, cohoc7: 12, bagua: 13, yNghia: 14, giaiDoan: 15, advice: 16, note: 17, ungHop: 18,
    short: 19, yNghia2: 20, doan: 21,
    yQua: 57, yNghiaFull: 58, nhanDinh: 59, chiemNghiem: 60, hinhAnh: 61, kinhDoanh: 62,
    taiChinh: 63, sucKhoe: 64, tinhCam: 65, sinhDe: 66, duLich: 67, chuY: 68, diemQuanTrong: 69,
  };

  var TOPIC_COLS = [];
  for (var c = 22; c <= 56; c++) {
    if (ynHeader[c]) TOPIC_COLS.push({ col: c, label: ynHeader[c].replace(/\s+\d+$/, '') });
  }
  for (var c2 = 70; c2 <= 77; c2++) {
    if (ynHeader[c2]) TOPIC_COLS.push({ col: c2, label: ynHeader[c2] });
  }

  var dmRows = (src.dm || []).slice(1).filter(function (r) { return num_(r[0]) != null; });
  var raw = dmRows.map(function (r) {
    return { id: num_(r[0]), name: str_(r[2]), noi: num_(r[6]), ngoai: num_(r[7]) };
  });
  if (raw.length !== 64) throw new Error('DM64 phải có 64 quẻ, đang thấy ' + raw.length + '.');

  var byBinary = {};
  var binOfId = {};
  var hexes = raw.map(function (r) {
    if (!TRI[r.noi] || !TRI[r.ngoai]) throw new Error('Quẻ ' + r.id + ': Nội/Ngoại phải là 1–8.');
    var binary = TRI[r.noi].bits + TRI[r.ngoai].bits;
    if (byBinary[binary]) throw new Error('Trùng nhị phân ' + binary + ' (quẻ ' + byBinary[binary].id + ' và ' + r.id + ').');
    var h = { id: r.id, name: r.name, binary: binary, noi: r.noi, ngoai: r.ngoai };
    byBinary[binary] = h;
    binOfId[r.id] = binary;
    return h;
  });
  var idOfBinary = function (b) { return byBinary[b] ? byBinary[b].id : null; };

  var palaceOf = {};
  var TYPE_NAMES = ['Thuần', 'Nhất thế', 'Nhị thế', 'Tam thế', 'Tứ thế', 'Ngũ thế', 'Du hồn', 'Quy hồn'];
  var PALACE_ORDER = [1, 8, 4, 5, 6, 3, 7, 2];
  for (var pi = 0; pi < PALACE_ORDER.length; pi++) {
    var pc = PALACE_ORDER[pi];
    var pureBits = TRI[pc].bits + TRI[pc].bits;
    var order = [];
    var cur = pureBits;
    order.push(cur);
    for (var l = 1; l <= 5; l++) { cur = flip_(cur, l); order.push(cur); }
    var du = flip_(cur, 4); order.push(du);
    var quy = TRI[pc].bits + du.slice(3); order.push(quy);
    for (var k = 0; k < order.length; k++) {
      palaceOf[order[k]] = { code: pc, type: order[k] === pureBits ? 0 : k, shi: [6, 1, 2, 3, 4, 5, 4, 3][k], ying: 0 };
    }
    Object.keys(palaceOf).forEach(function (bits) {
      if (palaceOf[bits].code === pc) palaceOf[bits].ying = ((palaceOf[bits].shi + 2) % 6) + 1;
    });
  }

  var ynRows = yn.slice(1);
  var textsAll = {};
  var list = hexes.map(function (h) {
    var py = palaceOf[h.binary];
    if (!py) throw new Error('Quẻ ' + h.id + ' không thuộc bát cung.');
    var ynRow = null;
    for (var i2 = 0; i2 < ynRows.length; i2++) {
      if (num_(ynRows[i2][0]) === h.id) { ynRow = ynRows[i2]; break; }
    }
    ynRow = ynRow || [];
    var texts = {};
    Object.keys(MAIN_COLS).forEach(function (key) {
      var val = str_(ynRow[MAIN_COLS[key]]);
      if (val) texts[key] = val;
    });
    if (!texts.short) texts.short = h.name.replace(/^\d+\.\s*Quẻ\s*/, '');
    if (Object.keys(texts).length) textsAll[h.id] = texts;

    var elMatch = (texts.ungHop || '').match(/Hành:\s*([^\n\r.]+)/i);
    var element = elMatch ? elMatch[1].trim() : TRI[py.code].element;

    var transforms = {
      complement: idOfBinary(notBits_(h.binary)),
      reverse: idOfBinary(revBits_(h.binary)),
      mirror: idOfBinary(mirrorHalves_(h.binary)),
      opposite: idOfBinary(swapHalves_(h.binary)),
      nuclear: idOfBinary(nuclearBits_(h.binary)),
      anti: idOfBinary(notBits_(revBits_(h.binary))),
      evolution: ((h.id - 1 + 32) % 64) + 1,
      regression: ((h.id - 1 + 16) % 64) + 1,
      resonance: ((h.id - 1 + 8) % 64) + 1,
      conflict: ((h.id - 1 + 4) % 64) + 1,
      balance: ((h.id - 1 + 2) % 64) + 1,
      cycleNext: ((h.id - 1 + 1) % 64) + 1,
    };
    var bian = [];
    for (var ln = 1; ln <= 6; ln++) bian.push(idOfBinary(flip_(h.binary, ln)));

    return {
      id: h.id, name: h.name, binary: h.binary,
      bits: h.binary.split('').map(Number),
      noi: h.noi, ngoai: h.ngoai,
      element: element,
      palace: { code: py.code, name: TRI[py.code].name, element: TRI[py.code].element, type: TYPE_NAMES[py.type], shi: py.shi, ying: py.ying },
      bian: bian,
      transforms: transforms,
      brief: {
        short: texts.short || '',
        poem: texts.poem || '',
        meaning: texts.meaning || '',
        image: texts.image || '',
        thoan: texts.thoan || '',
        chiem: texts.chiem || '',
        advice: texts.advice || '',
        ungHop: texts.ungHop || '',
        portrait: texts.portrait || '',
      },
    };
  }).sort(function (a, b) { return a.id - b.id; });

  var topics = TOPIC_COLS.map(function (t) {
    var texts = {};
    for (var i3 = 0; i3 < ynRows.length; i3++) {
      var id = num_(ynRows[i3][0]);
      if (!id) continue;
      var txt = str_(ynRows[i3][t.col]);
      if (txt) texts[id] = txt;
    }
    return { key: slug_(t.label), label: t.label, col: t.col + 1, texts: texts };
  });

  var linhso = (src.d81 || []).slice(1).filter(function (r) { return num_(r[0]) != null; }).map(function (r) {
    return { id: num_(r[0]), grade: str_(r[1]), name: str_(r[2]), poem: str_(r[3]), meaning: str_(r[4]) };
  });

  var payload = {
    ok: true,
    version: API_CFG.VERSION,
    source: 'Sheet 2027 (Apps Script)',
    hexagrams: { version: API_CFG.VERSION, source: ['Sheet 2027'], list: list },
    texts: textsAll,
    topics: topics,
    linhso: linhso,
    counts: { hexagrams: list.length, texts: Object.keys(textsAll).length, topics: topics.length, linhso: linhso.length },
  };

  if (src.lthg && src.lthg.length > 3) {
    var lthg = src.lthg.slice(3, 63).filter(function (r) { return num_(r[0]) != null && str_(r[1]); })
      .map(function (r) {
        return { id: num_(r[0]), canChi: str_(r[1]), napAm: str_(r[2]), xungKhac: str_(r[3]), can: str_(r[4]), chi: str_(r[5]), element: str_(r[6]) };
      });
    if (lthg.length === 60) payload.lthg = lthg;
  }

  return payload;
}

/* ---------- API: lines ---------- */

function apiLines_(hexParam) {
  var hex = int_(hexParam);
  if (!hex || hex < 1 || hex > 64) throw new Error('Tham số hex phải nằm trong 1–64.');
  var ss = book_();
  var rows = rowsOf_(ss, API_CFG.SHEETS.dm384, true).slice(1);
  var kmRows = rowsOf_(ss, API_CFG.SHEETS.kmque, false);

  var kmByKey = {};
  if (kmRows) {
    for (var i = 0; i < kmRows.length; i++) {
      var r = kmRows[i];
      var kh = num_(r[11]), kl = num_(r[12]);
      if (kh && kl) kmByKey[kh + '-' + kl] = r;
    }
  }

  var out = {};
  for (var j = 0; j < rows.length; j++) {
    var row = rows[j];
    if (num_(row[0]) == null) continue;
    if (num_(row[1]) !== hex) continue;
    var line = num_(row[2]);
    if (!line) continue;
    var km = kmByKey[hex + '-' + line] || [];
    var item = {
      hex: hex, line: line,
      vision: str_(row[4]),
      brief: str_(row[5]),
      full: str_(row[6]),
      forecast: str_(row[7]),
      source: str_(row[8]),
      advice: str_(row[9]),
      grade: str_(row[11]),
      intro: str_(row[12]),
      original: str_(row[13]),
      meaning: str_(row[14]),
      comment: str_(row[15]),
      matrix: str_(row[16]),
      km: str_(row[17]),
      other: str_(row[18]),
      poem: str_(row[19]),
      synthesis: str_(row[20]),
      kmSentiment: str_(km[14]),
      cdSentiment: str_(km[15]),
      conclusion: str_(km[16]),
    };
    Object.keys(item).forEach(function (key) { if (item[key] === '') delete item[key]; });
    out[line] = item;
  }

  var count = Object.keys(out).length;
  if (!count) throw new Error('DM384 không có hào nào cho quẻ ' + hex + '.');
  return { ok: true, version: API_CFG.VERSION, hex: hex, count: count, lines: out };
}

/* ---------- Tiện ích ---------- */

function str_(c) {
  if (c == null) return '';
  var x = typeof c === 'object' && 'v' in c ? c.v : c;
  return x == null ? '' : String(x).replace(/\r/g, '').trim();
}
function num_(c) {
  var x = typeof c === 'object' && c && 'v' in c ? c.v : c;
  if (x == null || x === '') return null;
  var k = Number(x);
  return isFinite(k) ? k : null;
}
function int_(c) {
  var k = num_(c);
  return k == null ? null : Math.round(k);
}

function flip_(bits, line) {
  var a = bits.split('');
  a[line - 1] = a[line - 1] === '1' ? '0' : '1';
  return a.join('');
}
function notBits_(bits) { return bits.split('').map(function (b) { return b === '1' ? '0' : '1'; }).join(''); }
function revBits_(bits) { return bits.split('').reverse().join(''); }
function swapHalves_(bits) { return bits.slice(3) + bits.slice(0, 3); }
function mirrorHalves_(bits) { return revBits_(bits.slice(0, 3)) + revBits_(bits.slice(3)); }
function nuclearBits_(bits) { return bits.slice(1, 4) + bits.slice(2, 5); }

function slug_(label) {
  var map = {
    'Ước muốn': 'uoc-muon', 'Hôn nhân': 'hon-nhan', 'Tình yêu': 'tinh-yeu', 'Gia đạo': 'gia-dao',
    'Con cái': 'con-cai', 'Thai Nghén': 'thai-nghen', 'Vay vốn': 'vay-von', 'Kinh doanh': 'kinh-doanh',
    'chứng khoán': 'chung-khoan', 'Tuổi thọ': 'tuoi-tho', 'Bệnh tật': 'benh-tat', 'Chờ người': 'cho-nguoi',
    'Tìm người': 'tim-nguoi', 'Vật bị mất': 'vat-bi-mat', 'Du lịch': 'du-lich', 'Kiện tụng và tranh chấp': 'kien-tung',
    'Việc làm': 'viec-lam', 'Thi cử': 'thi-cu', 'Thời tiết': 'thoi-tiet', 'Thê Vận': 'the-van',
    'Hy Vọng': 'hy-vong', 'Tài Lộc': 'tai-loc', 'Pháp lý': 'phap-ly', 'Xem sự việc': 'xem-su-viec',
    'Bệnh Tật': 'benh-tat-2', 'Mất Của': 'mat-cua', 'Người ra đi': 'nguoi-ra-di',
  };
  for (var key in map) {
    if (map.hasOwnProperty(key) && label.indexOf(key) === 0) return map[key];
  }
  return label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

/* ---------- Kiểm tra trong trình soạn Apps Script ---------- */

function selfTest() {
  var all = apiAll_();
  var errors = [];
  if (all.counts.hexagrams !== 64) errors.push('Số quẻ = ' + all.counts.hexagrams);
  if (!all.linhso || all.linhso.length !== 81) errors.push('Số linh số = ' + (all.linhso || []).length);
  if (!all.topics || !all.topics.length) errors.push('Không có chủ đề');
  var seen = {};
  all.hexagrams.list.forEach(function (h) {
    if (seen[h.binary]) errors.push('Trùng nhị phân ' + h.binary);
    seen[h.binary] = true;
  });
  var lines = apiLines_(37);
  if (lines.count !== 6) errors.push('Quẻ 37 chỉ có ' + lines.count + ' hào');
  if (errors.length) {
    Logger.log('LỖI: ' + errors.join(' | '));
  } else {
    Logger.log('OK: 64 quẻ, ' + all.counts.topics + ' chủ đề, 81 linh số, 6 hào quẻ 37.');
  }
  return !errors.length;
}