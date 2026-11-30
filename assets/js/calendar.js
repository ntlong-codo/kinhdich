// Âm lịch Việt Nam + can chi + tiết khí.
// Thuật toán âm lịch theo Hồ Ngọc Đức, múi giờ 7.

import { STEMS, BRANCHES, BRANCH_ELEMENT } from './core.js';

const TZ = 7;
const PI = Math.PI;
const INT = Math.floor;

export function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}

function newMoon(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
  let Jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat;
  if (T < -11) deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  else deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd + C1 - deltat;
}

function sunLongitude(jdn) {
  const T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L -= 2 * PI * INT(L / (2 * PI));
  return L / dr;
}

function getNewMoonDay(k) { return INT(newMoon(k) + 0.5 + TZ / 24); }
function sunLongitudeDeg(dayNumber) { return sunLongitude(dayNumber - 0.5 - TZ / 24); }
// Chỉ số tiết 0..11 (mỗi 30°), dùng cho thuật toán tháng 11 âm lịch
function getSunLongitude(dayNumber) { return INT(sunLongitudeDeg(dayNumber) / 30); }

function getLunarMonth11(yy) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853 + 0.5);
  let nm = getNewMoonDay(k);
  if (getSunLongitude(nm) >= 9) nm = getNewMoonDay(k - 1);
  return nm;
}

function getLeapMonthOffset(a11) {
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let last = 0, i = 1, arc = getSunLongitude(getNewMoonDay(k + i));
  do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i)); } while (arc !== last && i < 14);
  return i - 1;
}

export function solarToLunar(dd, mm, yy) {
  const dayNumber = jdFromDate(dd, mm, yy);
  let k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k);
  let a11 = getLunarMonth11(yy);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let lunarLeap = 0;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) lunarLeap = 1;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap === 1 };
}

// Tiết khí: 24 tên bắt đầu từ Lập Xuân 315°
const TERMS = ['Lập Xuân', 'Vũ Thủy', 'Kinh Trập', 'Xuân Phân', 'Thanh Minh', 'Cốc Vũ',
  'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng', 'Hạ Chí', 'Tiểu Thử', 'Đại Thử',
  'Lập Thu', 'Xử Thử', 'Bạch Lộ', 'Thu Phân', 'Hàn Lộ', 'Sương Giáng',
  'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết', 'Đông Chí', 'Tiểu Hàn', 'Đại Hàn'];

export function solarTerm(jdn) {
  const lon = sunLongitudeDeg(jdn);
  const idx = INT(((lon - 315 + 360) % 360) / 15);
  return { name: TERMS[idx], longitude: Math.round(lon * 100) / 100, monthBranch: BRANCHES[(INT(((lon - 315 + 360) % 360) / 30) + 2) % 12] };
}

export function yearPillar(solarYear) {
  const idx = ((solarYear - 4) % 60 + 60) % 60;
  return { stem: STEMS[idx % 10], branch: BRANCHES[idx % 12], index: idx, canChi: `${STEMS[idx % 10]} ${BRANCHES[idx % 12]}` };
}

export function dayPillar(date) {
  // JDN ứng với đúng ngày (không phụ thuộc giờ)
  const jdn = jdFromDate(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const stem = STEMS[(jdn + 9) % 10];
  const branch = BRANCHES[(jdn + 1) % 12];
  return { stem, branch, index: (jdn + 1) % 60, canChi: `${stem} ${branch}`, jdn };
}

// Ngày Lập Xuân (JDN) của năm dương lịch
function lichunJdn(year) {
  const start = jdFromDate(20, 1, year);
  for (let d = 0; d < 30; d++) {
    if (sunLongitudeDeg(start + d) >= 315) return start + d;
  }
  return jdFromDate(4, 2, year);
}

export function monthPillar(date) {
  const jdn = jdFromDate(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const lon = sunLongitudeDeg(jdn);
  const branchIdx = (INT(((lon - 315 + 360) % 360) / 30) + 2) % 12;
  const solarYear = jdn >= lichunJdn(date.getFullYear()) ? date.getFullYear() : date.getFullYear() - 1;
  const ys = yearPillar(solarYear);
  const yearStemIdx = STEMS.indexOf(ys.stem);
  const offset = (branchIdx - 2 + 12) % 12; // Dần = 0
  const stemIdx = (yearStemIdx % 5 * 2 + 2 + offset) % 10;
  return {
    stem: STEMS[stemIdx],
    branch: BRANCHES[branchIdx],
    element: BRANCH_ELEMENT[BRANCHES[branchIdx]],
    solarYear,
    canChi: `${STEMS[stemIdx]} ${BRANCHES[branchIdx]}`,
  };
}

export function hourPillar(date) {
  const dp = dayPillar(date);
  const hour = date.getHours();
  const branchIdx = INT((hour + 1) / 2) % 12;
  const stemIdx = ((STEMS.indexOf(dp.stem) % 5) * 2 + branchIdx) % 10;
  return {
    stem: STEMS[stemIdx],
    branch: BRANCHES[branchIdx],
    canChi: `${STEMS[stemIdx]} ${BRANCHES[branchIdx]}`,
  };
}

export function xunKong(day) {
  const stemIdx = STEMS.indexOf(day.stem);
  const branchIdx = BRANCHES.indexOf(day.branch);
  const start = (branchIdx - stemIdx + 12) % 12;
  const branches = [BRANCHES[(start + 10) % 12], BRANCHES[(start + 11) % 12]];
  return {
    start: `${STEMS[0]} ${BRANCHES[start]}`,
    branches,
    label: branches.join(', '),
  };
}

export function calendarInfo(date) {
  const lunar = solarToLunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const dp = dayPillar(date);
  const mp = monthPillar(date);
  const yp = yearPillar(mp.solarYear);
  const hp = hourPillar(date);
  const term = solarTerm(dp.jdn);
  const kong = xunKong(dp);
  return {
    input: date,
    lunar,
    lunarLabel: `${lunar.day}/${lunar.month}${lunar.leap ? ' nhuận' : ''} âm lịch`,
    year: yp,
    month: mp,
    day: dp,
    hour: hp,
    term,
    xunKong: kong,
    monthElement: mp.element,
  };
}

export function parseLocalDate(str) {
  if (!str) return new Date();
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function formatDateVi(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const _internal = { newMoon, getNewMoonDay, getLunarMonth11, getLeapMonthOffset, sunLongitudeDeg, getSunLongitude };