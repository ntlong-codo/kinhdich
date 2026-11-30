// Bàn Lục Hào: nạp giáp, lục thân, lục thú, thế ứng, tuần không, vượng suy, biến quái.

import {
  BEASTS, BEAST_START, BRANCH_ELEMENT, TRIGRAMS,
  SHENG, KE, sixRelative, phaseOf, branchRelations, changShengStage, naJia, flipBits,
} from './core.js';
import { hexByBits } from './data.js';

export const DUNG_THAN = {
  'tai-loc': { primary: 'Thê Tài', note: 'Tiền của, lợi nhuận → Thê Tài. Xem Thê Tài vượng hay bị khắc.' },
  'vay-von': { primary: 'Thê Tài', secondary: 'Phụ Mẫu', note: 'Vay vốn: Thê Tài là tiền, Phụ Mẫu là giấy tờ, hợp đồng.' },
  'kinh-doanh': { primary: 'Thê Tài', secondary: 'Tử Tôn', note: 'Kinh doanh: Thê Tài là lợi nhuận, Tử Tôn sinh Tài là nguồn hàng, khách.' },
  'chung-khoan': { primary: 'Thê Tài', secondary: 'Tử Tôn', note: 'Chứng khoán: Thê Tài là giá trị, Tử Tôn là dòng tiền vào.' },
  'mat-cua': { primary: 'Thê Tài', secondary: 'Quan Quỷ', note: 'Mất của: Thê Tài là vật mất, Quan Quỷ là kẻ lấy.' },
  'vat-bi-mat': { primary: 'Thê Tài', note: 'Vật bị mất → Thê Tài; xem sinh khắc với Thế.' },
  'hon-nhan': { primary: 'Thê Tài', secondary: 'Quan Quỷ', note: 'Nam xem vợ → Thê Tài; nữ xem chồng → Quan Quỷ; Ứng là đối phương.' },
  'tinh-yeu': { primary: 'Thê Tài', secondary: 'Quan Quỷ', note: 'Tình cảm: Thê Tài (nữ) / Quan Quỷ (nam) và Ứng.' },
  'con-cai': { primary: 'Tử Tôn', note: 'Con cái, thai nghén → Tử Tôn.' },
  'thai-nghen': { primary: 'Tử Tôn', secondary: 'Huynh Đệ', note: 'Thai nghén: Tử Tôn là thai, Huynh Đệ là anh em hỗ trợ.' },
  'gia-dao': { primary: 'Phụ Mẫu', secondary: 'Thê Tài', note: 'Gia đạo: Phụ Mẫu là nhà cửa, Thê Tài là người bạn đời.' },
  'benh-tat': { primary: 'Quan Quỷ', secondary: 'Tử Tôn', note: 'Bệnh: Quan Quỷ là bệnh, Tử Tôn là thuốc chữa.' },
  'benh-tat-2': { primary: 'Quan Quỷ', secondary: 'Tử Tôn', note: 'Bệnh: Quan Quỷ là bệnh, Tử Tôn là thuốc chữa.' },
  'thi-cu': { primary: 'Quan Quỷ', secondary: 'Phụ Mẫu', note: 'Thi cử: Quan Quỷ là công danh, Phụ Mẫu là bài vở, giấy bút.' },
  'viec-lam': { primary: 'Quan Quỷ', secondary: 'Phụ Mẫu', note: 'Việc làm: Quan Quỷ là chức vụ, Phụ Mẫu là hợp đồng.' },
  'xem-nham-chuc': { primary: 'Quan Quỷ', secondary: 'Phụ Mẫu', note: 'Nhậm chức: Quan Quỷ là chức, Phụ Mẫu là văn bản bổ nhiệm.' },
  'kien-tung': { primary: 'Quan Quỷ', secondary: 'Phụ Mẫu', note: 'Kiện tụng: Quan Quỷ là việc kiện, Phụ Mẫu là đơn từ, Ứng là đối phương.' },
  'phap-ly': { primary: 'Quan Quỷ', secondary: 'Phụ Mẫu', note: 'Pháp lý: Quan Quỷ là cơ quan, Phụ Mẫu là hồ sơ.' },
  'tim-nguoi': { primary: 'Ứng', secondary: 'Thê Tài', note: 'Tìm người: Ứng là người được tìm, Thê Tài là thân thể.' },
  'cho-nguoi': { primary: 'Ứng', note: 'Chờ người: Ứng là người mình chờ.' },
  'nguoi-ra-di': { primary: 'Ứng', note: 'Người ra đi: Ứng là người đi.' },
  'xem-doi-nguoi': { primary: 'Ứng', note: 'Đợi người: Ứng là người mình đợi.' },
  'xem-xuat-hanh-di-xa': { primary: 'Thế', secondary: 'Phụ Mẫu', note: 'Xuất hành: Thế là bản thân, Phụ Mẫu là xe cộ, giấy tờ.' },
  'du-lich': { primary: 'Thế', secondary: 'Phụ Mẫu', note: 'Du lịch: Thế là người đi, Phụ Mẫu là phương tiện.' },
  'tuoi-tho': { primary: 'Thế', secondary: 'Phụ Mẫu', note: 'Tuổi thọ: Thế là bản thân, Phụ Mẫu là thọ nguyên.' },
  'thoi-tiet': { primary: 'Quan Quỷ', secondary: 'Tử Tôn', note: 'Thời tiết: Quan Quỷ là mây mưa, Tử Tôn là trời quang.' },
  'uoc-muon': { primary: 'Thế', secondary: 'Thê Tài', note: 'Ước muốn: Thế là bản thân, xem Thế vượng suy.' },
  'hy-vong': { primary: 'Thế', secondary: 'Thê Tài', note: 'Hy vọng: Thế là mình, Thê Tài là kết quả.' },
  'xem-su-viec': { primary: 'Thế', secondary: 'Ứng', note: 'Sự việc: Thế là mình, Ứng là việc/đối phương.' },
  'xem-su-nghiep': { primary: 'Quan Quỷ', secondary: 'Thê Tài', note: 'Sự nghiệp: Quan Quỷ là chức, Thê Tài là thành quả.' },
  'xem-nghe-nghiep': { primary: 'Quan Quỷ', note: 'Nghề nghiệp: Quan Quỷ là nghề, Phụ Mẫu là giấy phép.' },
  'the-van': { primary: 'Thê Tài', note: 'Thê vận: Thê Tài là vợ, Ứng là duyên.' },
  'xem-tinh-yeu': { primary: 'Thê Tài', secondary: 'Quan Quỷ', note: 'Tình yêu: nam xem Thê Tài, nữ xem Quan Quỷ.' },
  'xem-hon-nhan': { primary: 'Thê Tài', secondary: 'Quan Quỷ', note: 'Hôn nhân: nam xem Thê Tài, nữ xem Quan Quỷ, Ứng là đối phương.' },
};



function lineRow(n, hex, bit, moving, cal, palaceElement) {
  const nj = naJia(hex)[n - 1];
  const element = BRANCH_ELEMENT[nj.branch];
  const dayCmp = branchRelations(nj.branch, cal.day.branch);
  const monthCmp = branchRelations(nj.branch, cal.month.branch);
  return {
    n,
    bit,
    moving,
    stem: nj.stem,
    branch: nj.branch,
    element,
    relative: sixRelative(palaceElement, element),
    shi: n === hex.palace.shi,
    ying: n === hex.palace.ying,
    beast: BEASTS[(BEAST_START[cal.day.stem] + n - 1) % 6],
    void: cal.xunKong.branches.includes(nj.branch),
    phase: phaseOf(cal.monthElement, element),
    stage: changShengStage(element, nj.branch),
    dayCmp,
    monthCmp,
    dayRel: elementRelationShort(element, cal.day),
    monthRel: elementRelationShort(element, cal.month),
  };
}

function elementRelationShort(lineEl, pillar) {
  const pillarEl = BRANCH_ELEMENT[pillar.branch];
  if (!pillarEl) return '';
  if (pillarEl === lineEl) return 'đồng';
  if (SHENG[pillarEl] === lineEl) return 'được sinh';
  if (SHENG[lineEl] === pillarEl) return 'sinh';
  if (KE[pillarEl] === lineEl) return 'bị khắc';
  return 'khắc';
}

export function buildBoard(hex, movingLines, cal) {
  const moving = [...new Set((movingLines || []).map(Number).filter((n) => n >= 1 && n <= 6))].sort((a, b) => a - b);
  const palaceElement = hex.palace.element;
  const lines = [];
  for (let n = 1; n <= 6; n++) {
    lines.push(lineRow(n, hex, hex.bits[n - 1], moving.includes(n), cal, palaceElement));
  }

  const bianHex = moving.length ? hexByBits(flipBits(hex.bits, moving)) : null;
  if (bianHex) {
    for (const ln of lines) {
      if (!ln.moving) continue;
      const nj = naJia(bianHex)[ln.n - 1];
      const element = BRANCH_ELEMENT[nj.branch];
      ln.bian = {
        stem: nj.stem,
        branch: nj.branch,
        element,
        relative: sixRelative(palaceElement, element),
        phase: phaseOf(cal.monthElement, element),
        void: cal.xunKong.branches.includes(nj.branch),
        hexId: bianHex.id,
        hexName: bianHex.name,
      };
    }
  }

  // Phục thần: lục thân thiếu trong 6 hào, lấy từ quẻ thuần của cung
  const present = new Set(lines.map((l) => l.relative));
  const fushen = [];
  const pure = hexByBits([...TRIGRAMS[hex.palace.code].bits].map(Number).concat([...TRIGRAMS[hex.palace.code].bits].map(Number)));
  if (pure) {
    const nj = naJia(pure);
    const seen = new Set();
    for (const r of ['Phụ Mẫu', 'Huynh Đệ', 'Tử Tôn', 'Thê Tài', 'Quan Quỷ']) {
      if (present.has(r) || seen.has(r)) continue;
      const idx = nj.findIndex((x) => sixRelative(palaceElement, BRANCH_ELEMENT[x.branch]) === r);
      if (idx >= 0) {
        seen.add(r);
        fushen.push({
          relative: r,
          line: idx + 1,
          stem: nj[idx].stem,
          branch: nj[idx].branch,
          element: BRANCH_ELEMENT[nj[idx].branch],
          pureName: pure.name,
        });
      }
    }
  }

  return {
    hex,
    bianHex,
    moving,
    lines,
    fushen,
    palace: hex.palace,
    cal,
    shiLine: lines[hex.palace.shi - 1],
    yingLine: lines[hex.palace.ying - 1],
    binary: hex.binary,
  };
}

export function boardSummary(board) {
  const h = board.hex;
  const bits = board.binary;
  const noi = TRIGRAMS[h.noi];
  const ngoai = TRIGRAMS[h.ngoai];
  const shi = board.shiLine;
  const ying = board.yingLine;
  const movingLabels = board.moving.map((n) => `${n}${['', ' (sơ)', ' (nhị)', ' (tam)', ' (tứ)', ' (ngũ)', ' (thượng)'][n]}`).join(', ');
  return {
    title: h.name,
    noi: `Nội ${noi.name} ${noi.symbol} (${noi.image})`,
    ngoai: `Ngoại ${ngoai.name} ${ngoai.symbol} (${ngoai.image})`,
    shi: `Thế hào ${h.palace.shi} — ${shi.relative} ${shi.branch} ${shi.element}`,
    ying: `Ứng hào ${h.palace.ying} — ${ying.relative} ${ying.branch} ${ying.element}`,
    movingLabels: movingLabels || 'Không có hào động',
    binary: bits,
  };
}