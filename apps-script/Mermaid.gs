/**
 * Kinh Dịch 2027 — Sinh ma trận Mermaid từ tab DM64.
 *
 * Cách dùng (giữ nguyên thói quen bản 2026):
 *   - Tab "Ma_Tran": B1 = STT quẻ chính (1–64), G1 = TRUE để chạy.
 *   - Kết quả mã Mermaid ghi vào I1, trạng thái ở H1.
 *
 * Bản này bỏ danh sách linkStyle đánh số cứng — chỉ số được tính khi dựng
 * từng cạnh, nên thêm/bớt cạnh không còn làm lệch màu.
 */

var MT_CFG = {
  sheetTrigger: 'Ma_Tran',
  sheetData: 'DM64',
  cellHex: 'B1',
  cellTrigger: 'G1',
  cellStatus: 'H1',
  cellOutput: 'I1',
};

function onEdit(e) {
  var sheet = e.source.getActiveSheet();
  if (sheet.getName() !== MT_CFG.sheetTrigger) return;
  if (e.range.getA1Notation() !== MT_CFG.cellTrigger) return;
  if (sheet.getRange(MT_CFG.cellTrigger).getValue() !== true) return;
  try {
    generateMermaidMatrix(sheet);
  } catch (err) {
    sheet.getRange(MT_CFG.cellStatus).setValue('Lỗi: ' + err.message);
    sheet.getRange(MT_CFG.cellTrigger).setValue(false);
  }
}

function generateMermaidMatrix(sheet) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var dmSheet = ss.getSheetByName(MT_CFG.sheetData);
  if (!dmSheet) throw new Error('Không tìm thấy tab dữ liệu “' + MT_CFG.sheetData + '”.');

  sheet.getRange(MT_CFG.cellStatus).setValue('Đang đọc DM64…');
  SpreadsheetApp.flush();

  var dmData = dmSheet.getRange(2, 1, 64, 20).getValues();
  var map = {};
  for (var i = 0; i < dmData.length; i++) {
    var row = dmData[i];
    var stt = parseInt(row[0], 10);
    if (isNaN(stt)) continue;
    map[stt] = {
      ten: String(row[2] || ''),
      doiUng: parseInt(row[19], 10),
      bien: [9, 10, 11, 12, 13, 14].map(function (c) { return parseInt(row[c], 10); }),
    };
  }

  var sttA = parseInt(sheet.getRange(MT_CFG.cellHex).getValue(), 10);
  if (isNaN(sttA) || sttA < 1 || sttA > 64) throw new Error('B1 phải là STT quẻ từ 1 đến 64.');
  var queA = getQue_(map, sttA);
  var sttB = queA.doiUng;
  var queB = getQue_(map, sttB);

  sheet.getRange(MT_CFG.cellStatus).setValue('Đang dựng ma trận…');
  SpreadsheetApp.flush();

  var caps = [];
  var pairs = [[1, 4], [2, 5], [3, 6]];
  for (var p = 0; p < pairs.length; p++) {
    var x = pairs[p][0], y = pairs[p][1];
    var ax = getQue_(map, queA.bien[x - 1]);
    var ay = getQue_(map, queA.bien[y - 1]);
    var bx = getQue_(map, queB.bien[x - 1]);
    var by = getQue_(map, queB.bien[y - 1]);
    var end = getQue_(map, ax.bien[y - 1]);
    var end2 = getQue_(map, end.doiUng);
    caps.push({ x: x, y: y, ax: ax.ten, ay: ay.ten, bx: bx.ten, by: by.ten, end: end.ten, end2: end2.ten });
  }

  var edges = [];
  function edge(from, to, label, group) {
    edges.push({ from: from, to: to, label: label, group: group });
  }

  function capBlock(n) {
    var cap = caps[n - 1];
    var lines = [];
    lines.push('    subgraph Cap' + n + ' [Vòng lặp Cặp ' + n + ': Hào ' + cap.x + ' Nội & Hào ' + cap.y + ' Ngoại]');
    lines.push('        A_x' + n + '["' + mq_(cap.ax) + '"]:::queTa');
    lines.push('        A_y' + n + '["' + mq_(cap.ay) + '"]:::queTa');
    lines.push('        B_x' + n + '["' + mq_(cap.bx) + '"]:::queKhach');
    lines.push('        B_y' + n + '["' + mq_(cap.by) + '"]:::queKhach');
    lines.push('        End_' + n + '["' + mq_(cap.end) + '"]:::queEnd');
    lines.push('        End2_' + n + '["' + mq_(cap.end2) + '"]:::queEnd');
    lines.push('');
    edge('A_x' + n, 'End_' + n, 'động ' + cap.y, 'x');
    lines.push('        A_x' + n + ' -- "động ' + cap.y + '" --> End_' + n);
    edge('A_y' + n, 'End_' + n, 'động ' + cap.x, 'y');
    lines.push('        A_y' + n + ' -- "động ' + cap.x + '" --> End_' + n);
    edge('B_x' + n, 'End2_' + n, 'động ' + cap.y, 'x');
    lines.push('        B_x' + n + ' -- "động ' + cap.y + '" --> End2_' + n);
    edge('B_y' + n, 'End2_' + n, 'động ' + cap.x, 'y');
    lines.push('        B_y' + n + ' -- "động ' + cap.x + '" --> End2_' + n);
    lines.push('');
    edge('A_x' + n, 'B_y' + n, '', 'cross');
    lines.push('        A_x' + n + ' x--x B_y' + n);
    edge('A_y' + n, 'B_x' + n, '', 'cross');
    lines.push('        A_y' + n + ' x--x B_x' + n);
    edge('End_' + n, 'End2_' + n, '', 'cross');
    lines.push('        End_' + n + ' x--x End2_' + n);
    lines.push('    end');
    return lines;
  }

  var body = [];
  body.push('A["' + mq_(queA.ten) + '"]:::hub');
  body.push('');
  for (var n = 1; n <= 3; n++) {
    body = body.concat(capBlock(n));
    if (n < 3) {
      // Giữ trật tự khung không nhảy vị trí; hai cạnh ẩn này cũng tính vào linkStyle.
      edge('End_' + n, 'A_x' + (n + 1), '', 'hidden');
      body.push('    End_' + n + ' ~~~ A_x' + (n + 1));
      edge('End2_' + n, 'B_x' + (n + 1), '', 'hidden');
      body.push('    End2_' + n + ' ~~~ B_x' + (n + 1));
      body.push('');
    }
  }
  body.push('B["' + mq_(queB.ten) + '"]:::hub');
  body.push('');

  var fromA = [];
  var toB = [];
  for (var ca = 0; ca < 3; ca++) {
    var capA = caps[ca];
    var na = ca + 1;
    edge('A', 'A_x' + na, 'động ' + capA.x, capA.x % 2 ? 'A-odd' : 'A-even');
    fromA.push('    A -- "động ' + capA.x + '" --> A_x' + na);
    edge('A', 'A_y' + na, 'động ' + capA.y, capA.y % 2 ? 'A-odd' : 'A-even');
    fromA.push('    A -- "động ' + capA.y + '" --> A_y' + na);
  }
  for (var cb = 0; cb < 3; cb++) {
    var capB = caps[cb];
    var nb = cb + 1;
    edge('B_x' + nb, 'B', 'động ' + capB.x, capB.x % 2 ? 'B-odd' : 'B-even');
    toB.push('    B_x' + nb + ' -- "động ' + capB.x + '" --- B');
    edge('B_y' + nb, 'B', 'động ' + capB.y, capB.y % 2 ? 'B-odd' : 'B-even');
    toB.push('    B_y' + nb + ' -- "động ' + capB.y + '" --- B');
  }
  body = body.concat(fromA);
  body.push('');
  body = body.concat(toB);

  var styleOf = {
    x: 'stroke:#9C27B0,stroke-width:2px,color:#9C27B0,font-weight:bold',
    y: 'stroke:#FFB300,stroke-width:2px,color:#FFB300,font-weight:bold',
    cross: 'stroke:#4CAF50,stroke-width:2px,color:#4CAF50,font-weight:bold',
    'A-odd': 'stroke:#D50000,stroke-width:2px,color:#D50000,font-weight:bold',
    'A-even': 'stroke:#2962FF,stroke-width:2px,color:#2962FF,font-weight:bold',
    'B-odd': 'stroke:#FF9800,stroke-width:2px,color:#FF9800,font-weight:bold',
    'B-even': 'stroke:#00BCD4,stroke-width:2px,color:#00BCD4,font-weight:bold',
  };
  var byGroup = {};
  for (var e = 0; e < edges.length; e++) {
    var g = edges[e].group;
    if (!styleOf[g]) continue;
    (byGroup[g] = byGroup[g] || []).push(e);
  }
  var styleLines = ['', '    %% 3. Màu cạnh theo nhóm (chỉ số tính tự động)'];
  Object.keys(byGroup).forEach(function (g) {
    styleLines.push('    linkStyle ' + byGroup[g].join(',') + ' ' + styleOf[g] + ';');
  });

  var code = [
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

  sheet.getRange(MT_CFG.cellOutput).setValue(code);
  sheet.getRange(MT_CFG.cellStatus).setValue('Hoàn thành! Quẻ ' + sttA + ' ↔ ' + sttB + ' · ' + edges.length + ' cạnh.');
  sheet.getRange(MT_CFG.cellTrigger).setValue(false);
}

function getQue_(map, stt) {
  if (isNaN(stt) || !map[stt]) throw new Error('Không tìm thấy quẻ STT ' + stt + ' trong DM64.');
  return map[stt];
}

function mq_(name) {
  return String(name).replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();
}