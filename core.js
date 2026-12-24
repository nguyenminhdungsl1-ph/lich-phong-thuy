// src/calendar.ts
var TZ_VN = 7;
var CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
var CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
var PI = Math.PI;
var INT = Math.floor;
function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161)
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}
function jdToDate(jd) {
  let a, b, c;
  if (jd > 2299160) {
    a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT(b * 146097 / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT(1461 * d / 4);
  const m = INT((5 * e + 2) / 153);
  return {
    day: e - INT((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * INT(m / 10),
    year: b * 100 + d - 4800 + INT(m / 10)
  };
}
function newMoon(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Jd1 + C1 - deltat;
}
function newMoonDay(k, tz) {
  return INT(newMoon(k) + 0.5 + tz / 24);
}
function sunLongCore(jdn, apparent) {
  const T = (jdn - 2451545) / 36525, T2 = T * T, dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = L0 + DL;
  if (apparent) {
    const omega = 125.04 - 1934.136 * T;
    L = L - 0.00569 - 0.00478 * Math.sin(omega * dr);
  }
  return (L % 360 + 360) % 360;
}
var sunLongitudeDeg = (jdn) => sunLongCore(jdn, true);
function sunSector(dayNumber, tz) {
  return INT(sunLongCore(dayNumber - 0.5 - tz / 24, false) / 30);
}
function lunarMonth11(yy, tz) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = newMoonDay(k, tz);
  if (sunSector(nm, tz) >= 9)
    nm = newMoonDay(k - 1, tz);
  return nm;
}
function leapMonthOffset(a11, tz) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last, i = 1;
  let arc = sunSector(newMoonDay(k + i, tz), tz);
  do {
    last = arc;
    i++;
    arc = sunSector(newMoonDay(k + i, tz), tz);
  } while (arc !== last && i < 14);
  return i - 1;
}
function solarToLunar(dd, mm, yy, tz = TZ_VN) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = newMoonDay(k + 1, tz);
  if (monthStart > dayNumber)
    monthStart = newMoonDay(k, tz);
  let a11 = lunarMonth11(yy, tz);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = lunarMonth11(yy - 1, tz);
  } else {
    lunarYear = yy + 1;
    b11 = lunarMonth11(yy + 1, tz);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapDiff = leapMonthOffset(a11, tz);
    if (diff >= leapDiff) {
      lunarMonth = diff + 10;
      if (diff === leapDiff)
        leap = true;
    }
  }
  if (lunarMonth > 12)
    lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4)
    lunarYear -= 1;
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap, jd: dayNumber };
}
function lunarToSolar(ld, lm, ly, leap = false, tz = TZ_VN) {
  let a11, b11;
  if (lm < 11) {
    a11 = lunarMonth11(ly - 1, tz);
    b11 = lunarMonth11(ly, tz);
  } else {
    a11 = lunarMonth11(ly, tz);
    b11 = lunarMonth11(ly + 1, tz);
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lm - 11;
  if (off < 0)
    off += 12;
  if (b11 - a11 > 365) {
    const leapOff = leapMonthOffset(a11, tz);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0)
      leapMonth += 12;
    if (leap && lm !== leapMonth)
      return null;
    if (leap || off >= leapOff)
      off += 1;
  }
  const monthStart = newMoonDay(k + off, tz);
  return jdToDate(monthStart + ld - 1);
}
var mod = (a, n) => (a % n + n) % n;
var ccName = (c) => `${CAN[c.can]} ${CHI[c.chi]}`;
var hoaGiapIndex = (c) => mod(6 * c.can - 5 * c.chi, 60);
var yearCanChi = (lunarYear) => ({ can: mod(lunarYear - 4, 10), chi: mod(lunarYear - 4, 12) });
var dayCanChi = (jd) => ({ can: mod(jd + 9, 10), chi: mod(jd + 1, 12) });
var lunarMonthCanChi = (lunarYear, lunarMonth) => ({
  can: mod(lunarYear * 12 + lunarMonth + 3, 10),
  chi: mod(lunarMonth + 1, 12)
});
var hourChi = (hour) => mod(Math.floor((hour + 1) / 2), 12);
var hourCanChi = (dayCan, hChi) => ({ can: mod(2 * dayCan + hChi, 10), chi: hChi });
var TIET_KHI = [
  "Xuân phân",
  "Thanh minh",
  "Cốc vũ",
  "Lập hạ",
  "Tiểu mãn",
  "Mang chủng",
  "Hạ chí",
  "Tiểu thử",
  "Đại thử",
  "Lập thu",
  "Xử thử",
  "Bạch lộ",
  "Thu phân",
  "Hàn lộ",
  "Sương giáng",
  "Lập đông",
  "Tiểu tuyết",
  "Đại tuyết",
  "Đông chí",
  "Tiểu hàn",
  "Đại hàn",
  "Lập xuân",
  "Vũ thủy",
  "Kinh trập"
];
var sunLongEndOfDay = (jd, tz = TZ_VN) => sunLongitudeDeg(jd + 0.5 - tz / 24);
var sunLongStartOfDay = (jd, tz = TZ_VN) => sunLongitudeDeg(jd - 0.5 - tz / 24);
function solarTermOnDay(jd, tz = TZ_VN) {
  const a = sunLongStartOfDay(jd, tz), b = sunLongEndOfDay(jd, tz);
  const ia = Math.floor(a / 15), ib = Math.floor(b / 15);
  if (ia === ib)
    return null;
  return TIET_KHI[mod(ib, 24)];
}
function solarMonthChi(jd, tz = TZ_VN) {
  const L = sunLongEndOfDay(jd, tz);
  return mod(Math.floor(mod(L - 315, 360) / 30) + 2, 12);
}
function solarYear(dd, mm, yy, tz = TZ_VN) {
  const jd = jdFromDate(dd, mm, yy);
  if (mm <= 2) {
    const L = sunLongEndOfDay(jd, tz);
    if (L >= 270 && L < 315)
      return yy - 1;
  }
  return yy;
}
// src/tables.ts
var HANH = ["Mộc", "Hoả", "Thổ", "Kim", "Thuỷ"];
var CAN_HANH = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
var CHI_HANH = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
function quanHeHanh(a, b) {
  const d = ((b - a) % 5 + 5) % 5;
  return ["dong", "sinh", "khac", "bi_khac", "duoc_sinh"][d];
}
var thongQuan = (aKhac) => (aKhac + 1) % 5;
var MAU_HANH = ["Xanh lá", "Đỏ, hồng, tím, cam", "Vàng, nâu đất", "Trắng, xám, bạc", "Đen, xanh dương"];
var NAP_AM = [
  "Hải Trung Kim",
  "Lư Trung Hoả",
  "Đại Lâm Mộc",
  "Lộ Bàng Thổ",
  "Kiếm Phong Kim",
  "Sơn Đầu Hoả",
  "Giản Hạ Thuỷ",
  "Thành Đầu Thổ",
  "Bạch Lạp Kim",
  "Dương Liễu Mộc",
  "Tuyền Trung Thuỷ",
  "Ốc Thượng Thổ",
  "Tích Lịch Hoả",
  "Tùng Bách Mộc",
  "Trường Lưu Thuỷ",
  "Sa Trung Kim",
  "Sơn Hạ Hoả",
  "Bình Địa Mộc",
  "Bích Thượng Thổ",
  "Kim Bạch Kim",
  "Phú Đăng Hoả",
  "Thiên Hà Thuỷ",
  "Đại Trạch Thổ",
  "Thoa Xuyến Kim",
  "Tang Đố Mộc",
  "Đại Khê Thuỷ",
  "Sa Trung Thổ",
  "Thiên Thượng Hoả",
  "Thạch Lựu Mộc",
  "Đại Hải Thuỷ"
];
var napAmHanh = (idx30) => {
  const n = NAP_AM[idx30];
  if (n.endsWith("Kim"))
    return 3;
  if (n.endsWith("Mộc"))
    return 0;
  if (n.endsWith("Thuỷ"))
    return 4;
  if (n.endsWith("Hoả"))
    return 1;
  return 2;
};
var TU = [
  ["Giác", "Mộc", "Giao long", "tot"],
  ["Cang", "Kim", "Rồng", "xau"],
  ["Đê", "Thổ", "Lạc đà", "xau"],
  ["Phòng", "Nhật", "Thỏ", "tot"],
  ["Tâm", "Nguyệt", "Chồn", "xau"],
  ["Vĩ", "Hoả", "Hổ", "tot"],
  ["Cơ", "Thuỷ", "Báo", "tot"],
  ["Đẩu", "Mộc", "Giải", "tot"],
  ["Ngưu", "Kim", "Trâu", "xau"],
  ["Nữ", "Thổ", "Dơi", "xau"],
  ["Hư", "Nhật", "Chuột", "xau"],
  ["Nguy", "Nguyệt", "Én", "xau"],
  ["Thất", "Hoả", "Lợn", "tot"],
  ["Bích", "Thuỷ", "Rái cá", "tot"],
  ["Khuê", "Mộc", "Sói", "binh"],
  ["Lâu", "Kim", "Chó", "tot"],
  ["Vị", "Thổ", "Trĩ", "tot"],
  ["Mão", "Nhật", "Gà", "xau"],
  ["Tất", "Nguyệt", "Quạ", "tot"],
  ["Chủy", "Hoả", "Khỉ", "xau"],
  ["Sâm", "Thuỷ", "Vượn", "tot"],
  ["Tỉnh", "Mộc", "Hãn", "tot"],
  ["Quỷ", "Kim", "Dê", "xau"],
  ["Liễu", "Thổ", "Gấu ngựa", "xau"],
  ["Tinh", "Nhật", "Ngựa", "xau"],
  ["Trương", "Nguyệt", "Nai", "tot"],
  ["Dực", "Hoả", "Rắn", "xau"],
  ["Chẩn", "Thuỷ", "Giun", "tot"]
];
var tuIndex = (jd) => ((jd + 11) % 28 + 28) % 28;
var TRUC = ["Kiến", "Trừ", "Mãn", "Bình", "Định", "Chấp", "Phá", "Nguy", "Thành", "Thu", "Khai", "Bế"];
var THAN12 = [
  "Thanh Long",
  "Minh Đường",
  "Thiên Hình",
  "Chu Tước",
  "Kim Quỹ",
  "Kim Đường",
  "Bạch Hổ",
  "Ngọc Đường",
  "Thiên Lao",
  "Huyền Vũ",
  "Tư Mệnh",
  "Câu Trận"
];
var THAN12_HOANG_DAO = new Set([0, 1, 4, 5, 7, 10]);
var thanhLongStart = (chi) => [8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6][chi];
var than12 = (baseChi, targetChi) => ((targetChi - thanhLongStart(baseChi)) % 12 + 12) % 12;
var isXung = (a, b) => Math.abs(a - b) === 6;
var isLucHop = (a, b) => (a + b) % 12 === 1;
var isTamHop = (a, b) => a !== b && a % 4 === b % 4;
var HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
var isHai = (a, b) => HAI.some(([x, y]) => a === x && b === y || a === y && b === x);
var HINH_GROUPS = [[2, 5, 8], [1, 10, 7]];
function isHinh(a, b) {
  if (a === b)
    return [4, 6, 9, 11].includes(a);
  if (a === 0 && b === 3 || a === 3 && b === 0)
    return true;
  return HINH_GROUPS.some((g) => g.includes(a) && g.includes(b));
}
var isPha = (a, b) => [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]].some(([x, y]) => a === x && b === y || a === y && b === x);
var CAN_HOP = { 0: 5, 5: 0, 1: 6, 6: 1, 2: 7, 7: 2, 3: 8, 8: 3, 4: 9, 9: 4 };
var isCanXung = (a, b) => [[0, 6], [1, 7], [2, 8], [3, 9]].some(([x, y]) => a === x && b === y || a === y && b === x);
var HUONG8 = ["Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"];
var HY_THAN = ["Đông Bắc", "Tây Bắc", "Tây Nam", "Nam", "Đông Nam", "Đông Bắc", "Tây Bắc", "Tây Nam", "Nam", "Đông Nam"];
var TAI_THAN = ["Đông Nam", "Đông Nam", "Đông", "Đông", "Bắc", "Nam", "Tây Nam", "Tây Nam", "Tây", "Tây Bắc"];
function hacThan(hg) {
  if (hg >= 29 && hg <= 44)
    return null;
  const seq = [["Đông Bắc", 6], ["Đông", 5], ["Đông Nam", 6], ["Nam", 5], ["Tây Nam", 6], ["Tây", 5], ["Tây Bắc", 6], ["Bắc", 5]];
  let k = ((hg - 45) % 60 + 60) % 60;
  for (const [h, n] of seq) {
    if (k < n)
      return h;
    k -= n;
  }
  return null;
}
var BANH_TO_CAN = [
  "Giáp bất khai thương: không mở kho, xuất tiền hàng",
  "Ất bất tài thực: không trồng cây",
  "Bính bất tu táo: không sửa bếp",
  "Đinh bất thế đầu: không cắt tóc",
  "Mậu bất thụ điền: không nhận ruộng đất",
  "Kỷ bất phá khoán: không huỷ giấy tờ, khế ước",
  "Canh bất kinh lạc: không dệt cửi",
  "Tân bất hợp tương: không trộn tương",
  "Nhâm bất ương thuỷ: không tháo nước",
  "Quý bất từ tụng: không kiện tụng"
];
var BANH_TO_CHI = [
  "Tý bất vấn bốc: không xem bói",
  "Sửu bất quán đái: không đội mũ, nhận chức",
  "Dần bất tế tự: không cúng tế",
  "Mão bất xuyên tỉnh: không đào giếng",
  "Thìn bất khốc khấp: không khóc lóc",
  "Tỵ bất viễn hành: không đi xa",
  "Ngọ bất thiêm cái: không lợp nhà",
  "Mùi bất phục dược: (thông tin văn hoá, không áp dụng cho việc dùng thuốc)",
  "Thân bất an sàng: không kê giường",
  "Dậu bất hội khách: không tiếp khách, tiệc tùng",
  "Tuất bất cật khuyển: không ăn thịt chó",
  "Hợi bất giá thú: không cưới hỏi"
];
var CUNG = ["", "Khảm", "Khôn", "Chấn", "Tốn", "", "Càn", "Đoài", "Cấn", "Ly"];
var CUNG_HUONG = {
  Khảm: "Bắc",
  Ly: "Nam",
  Chấn: "Đông",
  Tốn: "Đông Nam",
  Càn: "Tây Bắc",
  Khôn: "Tây Nam",
  Cấn: "Đông Bắc",
  Đoài: "Tây"
};
var DONG_TU = new Set(["Khảm", "Ly", "Chấn", "Tốn"]);
var DU_NIEN = ["Sinh Khí", "Thiên Y", "Diên Niên", "Phục Vị", "Hoạ Hại", "Lục Sát", "Ngũ Quỷ", "Tuyệt Mệnh"];
var DU_NIEN_TOT = new Set(["Sinh Khí", "Thiên Y", "Diên Niên", "Phục Vị"]);
var DU_NIEN_INFO = {
  "Sinh Khí": { sao: "Tham Lang", hanh: 0, y: "Tài lộc, thăng tiến" },
  "Thiên Y": { sao: "Cự Môn", hanh: 2, y: "Sức khoẻ, quý nhân" },
  "Diên Niên": { sao: "Vũ Khúc", hanh: 3, y: "Hoà thuận, quan hệ" },
  "Phục Vị": { sao: "Tả Phù", hanh: 0, y: "Ổn định, tinh thần" },
  "Hoạ Hại": { sao: "Lộc Tồn", hanh: 2, y: "Thị phi nhỏ" },
  "Lục Sát": { sao: "Văn Khúc", hanh: 4, y: "Kiện tụng, tình cảm" },
  "Ngũ Quỷ": { sao: "Liêm Trinh", hanh: 1, y: "Hoả hoạn, mất mát" },
  "Tuyệt Mệnh": { sao: "Phá Quân", hanh: 3, y: "Nặng nhất" }
};
var BAT_TRACH = {
  Khảm: ["Đông Nam", "Đông", "Nam", "Bắc", "Tây", "Tây Bắc", "Đông Bắc", "Tây Nam"],
  Ly: ["Đông", "Đông Nam", "Bắc", "Nam", "Đông Bắc", "Tây Nam", "Tây", "Tây Bắc"],
  Chấn: ["Nam", "Bắc", "Đông Nam", "Đông", "Tây Nam", "Đông Bắc", "Tây Bắc", "Tây"],
  Tốn: ["Bắc", "Nam", "Đông", "Đông Nam", "Tây Bắc", "Tây", "Tây Nam", "Đông Bắc"],
  Càn: ["Tây", "Đông Bắc", "Tây Nam", "Tây Bắc", "Đông Nam", "Bắc", "Đông", "Nam"],
  Khôn: ["Đông Bắc", "Tây", "Tây Bắc", "Tây Nam", "Đông", "Nam", "Đông Nam", "Bắc"],
  Cấn: ["Tây Nam", "Tây Bắc", "Tây", "Đông Bắc", "Nam", "Đông", "Bắc", "Đông Nam"],
  Đoài: ["Tây Bắc", "Tây Nam", "Đông Bắc", "Tây", "Bắc", "Đông Nam", "Nam", "Đông"]
};
function duNienOf(cung, huong) {
  return DU_NIEN[BAT_TRACH[cung].indexOf(huong)];
}
var SON24 = [
  "Nhâm",
  "Tý",
  "Quý",
  "Sửu",
  "Cấn",
  "Dần",
  "Giáp",
  "Mão",
  "Ất",
  "Thìn",
  "Tốn",
  "Tỵ",
  "Bính",
  "Ngọ",
  "Đinh",
  "Mùi",
  "Khôn",
  "Thân",
  "Canh",
  "Dậu",
  "Tân",
  "Tuất",
  "Càn",
  "Hợi"
];
// src/ngocHapData.ts
var NGOC_HAP = [
  {
    name: "Thiên đức",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Đinh",
      "Thân",
      "Nhâm",
      "Tân",
      "Hợi",
      "Giáp",
      "Quý",
      "Dần",
      "Bính",
      "Ất",
      "Tỵ",
      "Canh"
    ]
  },
  {
    name: "Thiên đức hợp",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Nhâm",
      "Tý",
      "Đinh",
      "Bính",
      "Dần",
      "Kỷ",
      "Mậu",
      "Hợi",
      "Tân",
      "Canh",
      "Thân",
      "Ất"
    ]
  },
  {
    name: "Nguyệt đức",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Bính",
      "Giáp",
      "Nhâm",
      "Canh",
      "Bính",
      "Giáp",
      "Nhâm",
      "Canh",
      "Bính",
      "Giáp",
      "Nhâm",
      "Canh"
    ]
  },
  {
    name: "Nguyệt đức hợp",
    type: "tot",
    note: "Tốt mọi việc, kỵ tố tụng",
    m: [
      "Tân",
      "Kỷ",
      "Đinh",
      "Ất",
      "Tân",
      "Kỷ",
      "Đinh",
      "Ất",
      "Tân",
      "Kỷ",
      "Đinh",
      "Ất"
    ]
  },
  {
    name: "Thiên hỷ",
    type: "tot",
    note: "Tốt mọi việc, nhất là cưới hỏi",
    m: [
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu"
    ]
  },
  {
    name: "Thiên phú",
    type: "tot",
    note: "Tốt mọi việc, nhất là xây nhà, khai trương, an táng",
    m: [
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão"
    ]
  },
  {
    name: "Thiên quý",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Giáp/Ất",
      "Giáp/Ất",
      "Giáp/Ất",
      "Bính/Đinh",
      "Bính/Đinh",
      "Bính/Đinh",
      "Canh/Tân",
      "Canh/Tân",
      "Canh/Tân",
      "Nhâm/Quý",
      "Nhâm/Quý",
      "Nhâm/Quý"
    ]
  },
  {
    name: "Thiên xá",
    type: "tot",
    note: "Tốt tế tự, giải oan; kỵ động thổ",
    m: [
      "Mậu Dần",
      "Mậu Dần",
      "Mậu Dần",
      "Giáp Ngọ",
      "Giáp Ngọ",
      "Giáp Ngọ",
      "Mậu Thân",
      "Mậu Thân",
      "Mậu Thân",
      "Giáp Tý",
      "Giáp Tý",
      "Giáp Tý"
    ]
  },
  {
    name: "Sinh khí",
    type: "tot",
    note: "Tốt mọi việc, nhất là làm nhà, trồng cây",
    m: [
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi"
    ]
  },
  {
    name: "Thiên thành",
    type: "tot",
    note: "Tốt mọi việc (trùng Ngọc Đường)",
    m: [
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ"
    ]
  },
  {
    name: "Thiên quan",
    type: "tot",
    note: "Tốt mọi việc (trùng Tư Mệnh)",
    m: [
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân"
    ]
  },
  {
    name: "Thiên mã",
    type: "tot",
    note: "Tốt xuất hành, giao dịch, cầu tài",
    m: [
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn"
    ]
  },
  {
    name: "Thiên tài",
    type: "tot",
    note: "Tốt cầu tài, khai trương (trùng Kim Quỹ)",
    m: [
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần"
    ]
  },
  {
    name: "Địa tài",
    type: "tot",
    note: "Tốt cầu tài, khai trương (trùng Bảo Quang)",
    m: [
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão"
    ]
  },
  {
    name: "Nguyệt tài",
    type: "tot",
    note: "Tốt cầu tài, khai trương, xuất hành, giao dịch",
    m: [
      "Ngọ",
      "Tỵ",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Ngọ",
      "Tỵ",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi"
    ]
  },
  {
    name: "Nguyệt ân",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Bính",
      "Đinh",
      "Canh",
      "Kỷ",
      "Mậu",
      "Tân",
      "Nhâm",
      "Quý",
      "Canh",
      "Ất",
      "Giáp",
      "Tân"
    ]
  },
  {
    name: "Nguyệt không",
    type: "tot",
    note: "Tốt làm giường, sửa nhà",
    m: [
      "Nhâm",
      "Canh",
      "Bính",
      "Giáp",
      "Nhâm",
      "Canh",
      "Bính",
      "Giáp",
      "Nhâm",
      "Canh",
      "Bính",
      "Giáp"
    ]
  },
  {
    name: "Minh tinh",
    type: "tot",
    note: "Tốt mọi việc (trùng Thiên Lao thì giảm)",
    m: [
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ"
    ]
  },
  {
    name: "Thánh tâm",
    type: "tot",
    note: "Tốt mọi việc, nhất là cầu phúc, tế tự",
    m: [
      "Hợi",
      "Tỵ",
      "Tý",
      "Ngọ",
      "Sửu",
      "Mùi",
      "Dần",
      "Thân",
      "Mão",
      "Dậu",
      "Thìn",
      "Tuất"
    ]
  },
  {
    name: "Ngũ phú",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Hợi",
      "Dần",
      "Tỵ",
      "Thân",
      "Hợi",
      "Dần",
      "Tỵ",
      "Thân",
      "Hợi",
      "Dần",
      "Tỵ",
      "Thân"
    ]
  },
  {
    name: "Lộc khố",
    type: "tot",
    note: "Tốt cầu tài, khai trương, giao dịch",
    m: [
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão"
    ]
  },
  {
    name: "Phúc sinh",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Dậu",
      "Mão",
      "Tuất",
      "Thìn",
      "Hợi",
      "Tỵ",
      "Tý",
      "Ngọ",
      "Sửu",
      "Mùi",
      "Dần",
      "Thân"
    ]
  },
  {
    name: "Cát khánh",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Dậu",
      "Dần",
      "Hợi",
      "Thìn",
      "Sửu",
      "Ngọ",
      "Mão",
      "Thân",
      "Tỵ",
      "Tuất",
      "Mùi",
      "Tý"
    ]
  },
  {
    name: "Âm đức",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Dậu",
      "Mùi",
      "Tỵ",
      "Mão",
      "Sửu",
      "Hợi",
      "Dậu",
      "Mùi",
      "Tỵ",
      "Mão",
      "Sửu",
      "Hợi"
    ]
  },
  {
    name: "U vi tinh",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Hợi",
      "Thìn",
      "Sửu",
      "Ngọ",
      "Mão",
      "Thân",
      "Tỵ",
      "Tuất",
      "Mùi",
      "Tý",
      "Dậu",
      "Dần"
    ]
  },
  {
    name: "Mãn đức tinh",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Dần",
      "Mùi",
      "Thìn",
      "Dậu",
      "Ngọ",
      "Hợi",
      "Thân",
      "Sửu",
      "Tuất",
      "Mão",
      "Tý",
      "Tỵ"
    ]
  },
  {
    name: "Kính tâm",
    type: "tot",
    note: "Tốt tang lễ",
    m: [
      "Mùi",
      "Sửu",
      "Thân",
      "Dần",
      "Dậu",
      "Mão",
      "Tuất",
      "Thìn",
      "Hợi",
      "Tỵ",
      "Tý",
      "Ngọ"
    ]
  },
  {
    name: "Tuế hợp",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Sửu",
      "Tý",
      "Hợi",
      "Tuất",
      "Dậu",
      "Thân",
      "Mùi",
      "Ngọ",
      "Tỵ",
      "Thìn",
      "Mão",
      "Dần"
    ]
  },
  {
    name: "Nguyệt giải",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Thân",
      "Thân",
      "Dậu",
      "Dậu",
      "Tuất",
      "Tuất",
      "Hợi",
      "Hợi",
      "Ngọ",
      "Ngọ",
      "Mùi",
      "Mùi"
    ]
  },
  {
    name: "Quan nhật",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Mão",
      "Mão",
      "Mão",
      "Ngọ",
      "Ngọ",
      "Ngọ",
      "Dậu",
      "Dậu",
      "Dậu",
      "Tý",
      "Tý",
      "Tý"
    ]
  },
  {
    name: "Hoạt diệu",
    type: "tot",
    note: "Tốt, gặp Thụ tử thì xấu",
    m: [
      "Tỵ",
      "Tuất",
      "Mùi",
      "Tý",
      "Dậu",
      "Dần",
      "Hợi",
      "Thìn",
      "Sửu",
      "Ngọ",
      "Mão",
      "Thân"
    ]
  },
  {
    name: "Giải thần",
    type: "tot",
    note: "Tốt tế tự, tố tụng, giải được sao xấu",
    m: [
      "Thân",
      "Thân",
      "Tuất",
      "Tuất",
      "Tý",
      "Tý",
      "Dần",
      "Dần",
      "Thìn",
      "Thìn",
      "Ngọ",
      "Ngọ"
    ]
  },
  {
    name: "Phổ hộ",
    type: "tot",
    note: "Tốt mọi việc, làm phúc, cưới hỏi, xuất hành",
    m: [
      "Thân",
      "Dần",
      "Dậu",
      "Mão",
      "Tuất",
      "Thìn",
      "Hợi",
      "Tỵ",
      "Tý",
      "Ngọ",
      "Sửu",
      "Mùi"
    ]
  },
  {
    name: "Ích hậu",
    type: "tot",
    note: "Tốt mọi việc, nhất là cưới hỏi",
    m: [
      "Tý",
      "Ngọ",
      "Sửu",
      "Mùi",
      "Dần",
      "Thân",
      "Mão",
      "Dậu",
      "Thìn",
      "Tuất",
      "Tỵ",
      "Hợi"
    ]
  },
  {
    name: "Tục thế",
    type: "tot",
    note: "Tốt mọi việc, nhất là cưới hỏi",
    m: [
      "Sửu",
      "Mùi",
      "Dần",
      "Thân",
      "Mão",
      "Dậu",
      "Thìn",
      "Tuất",
      "Tỵ",
      "Hợi",
      "Ngọ",
      "Tý"
    ]
  },
  {
    name: "Yếu yên",
    type: "tot",
    note: "Tốt mọi việc, nhất là cưới hỏi",
    m: [
      "Dần",
      "Thân",
      "Mão",
      "Dậu",
      "Thìn",
      "Tuất",
      "Tỵ",
      "Hợi",
      "Ngọ",
      "Tý",
      "Mùi",
      "Sửu"
    ]
  },
  {
    name: "Dịch mã",
    type: "tot",
    note: "Tốt mọi việc, nhất là xuất hành",
    m: [
      "Thân",
      "Tỵ",
      "Dần",
      "Hợi",
      "Thân",
      "Tỵ",
      "Dần",
      "Hợi",
      "Thân",
      "Tỵ",
      "Dần",
      "Hợi"
    ]
  },
  {
    name: "Tam hợp",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Ngọ/Tuất",
      "Mùi/Hợi",
      "Thân/Tý",
      "Dậu/Sửu",
      "Tuất/Dần",
      "Hợi/Mão",
      "Tý/Thìn",
      "Sửu/Tỵ",
      "Dần/Ngọ",
      "Mão/Mùi",
      "Thìn/Thân",
      "Tỵ/Dậu"
    ]
  },
  {
    name: "Lục hợp",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Hợi",
      "Tuất",
      "Dậu",
      "Thân",
      "Mùi",
      "Ngọ",
      "Tỵ",
      "Thìn",
      "Mão",
      "Dần",
      "Sửu",
      "Tý"
    ]
  },
  {
    name: "Mẫu thương",
    type: "tot",
    note: "Tốt cầu tài, khai trương",
    m: [
      "Hợi/Tý",
      "Hợi/Tý",
      "Hợi/Tý",
      "Dần/Mão",
      "Dần/Mão",
      "Dần/Mão",
      "Thìn/Sửu",
      "Thìn/Sửu",
      "Thìn/Sửu",
      "Thân/Dậu",
      "Thân/Dậu",
      "Thân/Dậu"
    ]
  },
  {
    name: "Phúc hậu",
    type: "tot",
    note: "Tốt cầu tài, khai trương",
    m: [
      "Dần",
      "Dần",
      "Dần",
      "Tỵ",
      "Tỵ",
      "Tỵ",
      "Thân",
      "Thân",
      "Thân",
      "Hợi",
      "Hợi",
      "Hợi"
    ]
  },
  {
    name: "Đại hồng sa",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Tý/Sửu",
      "Tý/Sửu",
      "Tý/Sửu",
      "Thìn/Tỵ",
      "Thìn/Tỵ",
      "Thìn/Tỵ",
      "Ngọ/Mùi",
      "Ngọ/Mùi",
      "Ngọ/Mùi",
      "Thân/Tuất",
      "Thân/Tuất",
      "Thân/Tuất"
    ]
  },
  {
    name: "Dân nhật",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Ngọ",
      "Ngọ",
      "Ngọ",
      "Dậu",
      "Dậu",
      "Dậu",
      "Tý",
      "Tý",
      "Tý",
      "Mão",
      "Mão",
      "Mão"
    ]
  },
  {
    name: "Hoàng ân",
    type: "tot",
    note: "Tốt mọi việc",
    m: [
      "Tuất",
      "Sửu",
      "Dần",
      "Tỵ",
      "Dậu",
      "Mão",
      "Tý",
      "Ngọ",
      "Hợi",
      "Thìn",
      "Thân",
      "Mùi"
    ]
  },
  {
    name: "Thanh long",
    type: "tot",
    note: "Hoàng đạo, tốt mọi việc",
    m: [
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất"
    ]
  },
  {
    name: "Minh đường",
    type: "tot",
    note: "Hoàng đạo, tốt mọi việc",
    m: [
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi"
    ]
  },
  {
    name: "Kim đường",
    type: "tot",
    note: "Hoàng đạo, tốt mọi việc",
    m: [
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão"
    ]
  },
  {
    name: "Ngọc đường",
    type: "tot",
    note: "Hoàng đạo, tốt mọi việc",
    m: [
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ"
    ]
  },
  {
    name: "Thiên cương",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Tỵ",
      "Tý",
      "Mùi",
      "Dần",
      "Dậu",
      "Thìn",
      "Hợi",
      "Ngọ",
      "Sửu",
      "Thân",
      "Mão",
      "Tuất"
    ]
  },
  {
    name: "Thiên lại",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Dậu",
      "Ngọ",
      "Mão",
      "Tý",
      "Dậu",
      "Ngọ",
      "Mão",
      "Tý",
      "Dậu",
      "Ngọ",
      "Mão",
      "Tý"
    ]
  },
  {
    name: "Thiên ngục thiên hoả",
    type: "xau",
    note: "Xấu mọi việc, nhất là lợp nhà",
    m: [
      "Tý",
      "Mão",
      "Ngọ",
      "Dậu",
      "Tý",
      "Mão",
      "Ngọ",
      "Dậu",
      "Tý",
      "Mão",
      "Ngọ",
      "Dậu"
    ]
  },
  {
    name: "Tiểu hồng sa",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Tỵ",
      "Dậu",
      "Sửu",
      "Tỵ",
      "Dậu",
      "Sửu",
      "Tỵ",
      "Dậu",
      "Sửu",
      "Tỵ",
      "Dậu",
      "Sửu"
    ]
  },
  {
    name: "Đại hao",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ"
    ]
  },
  {
    name: "Tiểu hao",
    type: "xau",
    note: "Xấu kinh doanh, cầu tài",
    m: [
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn"
    ]
  },
  {
    name: "Nguyệt phá",
    type: "xau",
    note: "Xấu xây dựng nhà cửa",
    m: [
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi"
    ]
  },
  {
    name: "Kiếp sát",
    type: "xau",
    note: "Kỵ xuất hành, cưới hỏi, an táng, xây dựng",
    m: [
      "Hợi",
      "Thân",
      "Tỵ",
      "Dần",
      "Hợi",
      "Thân",
      "Tỵ",
      "Dần",
      "Hợi",
      "Thân",
      "Tỵ",
      "Dần"
    ]
  },
  {
    name: "Địa phá",
    type: "xau",
    note: "Kỵ xây dựng",
    m: [
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất"
    ]
  },
  {
    name: "Thổ phủ",
    type: "xau",
    note: "Kỵ xây dựng, động thổ",
    m: [
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu"
    ]
  },
  {
    name: "Thổ ôn",
    type: "xau",
    note: "Kỵ xây dựng, đào ao giếng, tế tự",
    m: [
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão"
    ]
  },
  {
    name: "Thiên ôn",
    type: "xau",
    note: "Kỵ xây dựng",
    m: [
      "Mùi",
      "Tuất",
      "Thìn",
      "Dần",
      "Ngọ",
      "Tý",
      "Dậu",
      "Thân",
      "Tỵ",
      "Hợi",
      "Sửu",
      "Mão"
    ]
  },
  {
    name: "Thụ tử",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Tuất",
      "Thìn",
      "Hợi",
      "Tỵ",
      "Tý",
      "Ngọ",
      "Sửu",
      "Mùi",
      "Dần",
      "Thân",
      "Mão",
      "Dậu"
    ]
  },
  {
    name: "Hoang vu",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Tỵ/Dậu/Sửu",
      "Tỵ/Dậu/Sửu",
      "Tỵ/Dậu/Sửu",
      "Thân/Tý/Thìn",
      "Thân/Tý/Thìn",
      "Thân/Tý/Thìn",
      "Hợi/Mão/Mùi",
      "Hợi/Mão/Mùi",
      "Hợi/Mão/Mùi",
      "Dần/Ngọ/Tuất",
      "Dần/Ngọ/Tuất",
      "Dần/Ngọ/Tuất"
    ]
  },
  {
    name: "Thiên tặc",
    type: "xau",
    note: "Xấu khởi tạo, động thổ, nhập trạch, khai trương",
    m: [
      "Thìn",
      "Dậu",
      "Dần",
      "Mùi",
      "Tý",
      "Tỵ",
      "Tuất",
      "Mão",
      "Thân",
      "Sửu",
      "Ngọ",
      "Hợi"
    ]
  },
  {
    name: "Địa tặc",
    type: "xau",
    note: "Xấu khởi tạo, an táng, động thổ, xuất hành",
    m: [
      "Sửu",
      "Tý",
      "Hợi",
      "Tuất",
      "Dậu",
      "Thân",
      "Mùi",
      "Ngọ",
      "Tỵ",
      "Thìn",
      "Mão",
      "Dần"
    ]
  },
  {
    name: "Hoả tai",
    type: "xau",
    note: "Xấu làm nhà, lợp nhà",
    m: [
      "Sửu",
      "Mùi",
      "Dần",
      "Thân",
      "Mão",
      "Dậu",
      "Thìn",
      "Tuất",
      "Tỵ",
      "Hợi",
      "Ngọ",
      "Tý"
    ]
  },
  {
    name: "Nguyệt hoả độc hoả",
    type: "xau",
    note: "Xấu lợp nhà, làm bếp",
    m: [
      "Tỵ",
      "Thìn",
      "Mão",
      "Dần",
      "Sửu",
      "Tý",
      "Hợi",
      "Tuất",
      "Dậu",
      "Thân",
      "Mùi",
      "Ngọ"
    ]
  },
  {
    name: "Nguyệt yếm đại hoạ",
    type: "xau",
    note: "Xấu xuất hành, cưới hỏi",
    m: [
      "Tuất",
      "Dậu",
      "Thân",
      "Mùi",
      "Ngọ",
      "Tỵ",
      "Thìn",
      "Mão",
      "Dần",
      "Sửu",
      "Tý",
      "Hợi"
    ]
  },
  {
    name: "Nguyệt hư",
    type: "xau",
    note: "Xấu cưới hỏi, mở cửa hàng",
    m: [
      "Sửu",
      "Tuất",
      "Mùi",
      "Thìn",
      "Sửu",
      "Tuất",
      "Mùi",
      "Thìn",
      "Sửu",
      "Tuất",
      "Mùi",
      "Thìn"
    ]
  },
  {
    name: "Hoàng sa",
    type: "xau",
    note: "Xấu xuất hành",
    m: [
      "Ngọ",
      "Dần",
      "Tý",
      "Ngọ",
      "Dần",
      "Tý",
      "Ngọ",
      "Dần",
      "Tý",
      "Ngọ",
      "Dần",
      "Tý"
    ]
  },
  {
    name: "Lục bất thành",
    type: "xau",
    note: "Xấu xây dựng",
    m: [
      "Dần",
      "Ngọ",
      "Tuất",
      "Tỵ",
      "Dậu",
      "Sửu",
      "Thân",
      "Tý",
      "Thìn",
      "Hợi",
      "Mão",
      "Mùi"
    ]
  },
  {
    name: "Nhân cách",
    type: "xau",
    note: "Xấu cưới hỏi, khởi tạo",
    m: [
      "Dậu",
      "Mùi",
      "Tỵ",
      "Mão",
      "Sửu",
      "Hợi",
      "Dậu",
      "Mùi",
      "Tỵ",
      "Mão",
      "Sửu",
      "Hợi"
    ]
  },
  {
    name: "Thần cách",
    type: "xau",
    note: "Kỵ tế tự",
    m: [
      "Tỵ",
      "Mão",
      "Sửu",
      "Hợi",
      "Dậu",
      "Mùi",
      "Tỵ",
      "Mão",
      "Sửu",
      "Hợi",
      "Dậu",
      "Mùi"
    ]
  },
  {
    name: "Phi ma sát",
    type: "xau",
    note: "Kỵ cưới hỏi, nhập trạch",
    m: [
      "Tý",
      "Dậu",
      "Ngọ",
      "Mão",
      "Tý",
      "Dậu",
      "Ngọ",
      "Mão",
      "Tý",
      "Dậu",
      "Ngọ",
      "Mão"
    ]
  },
  {
    name: "Ngũ quỷ",
    type: "xau",
    note: "Kỵ xuất hành",
    m: [
      "Ngọ",
      "Dần",
      "Thìn",
      "Dậu",
      "Mão",
      "Thân",
      "Sửu",
      "Tỵ",
      "Tý",
      "Hợi",
      "Mùi",
      "Tuất"
    ]
  },
  {
    name: "Băng tiêu ngoạ hãm",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Tỵ",
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Tuất",
      "Hợi",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Thìn"
    ]
  },
  {
    name: "Hà khôi cẩu giảo",
    type: "xau",
    note: "Kỵ khởi công xây nhà, xấu mọi việc",
    m: [
      "Hợi",
      "Ngọ",
      "Sửu",
      "Thân",
      "Mão",
      "Tuất",
      "Tỵ",
      "Tý",
      "Mùi",
      "Dần",
      "Dậu",
      "Thìn"
    ]
  },
  {
    name: "Vãng vong",
    type: "xau",
    note: "Kỵ xuất hành, cưới hỏi, cầu tài, động thổ",
    m: [
      "Dần",
      "Tỵ",
      "Thân",
      "Hợi",
      "Mão",
      "Ngọ",
      "Dậu",
      "Tý",
      "Thìn",
      "Mùi",
      "Tuất",
      "Sửu"
    ]
  },
  {
    name: "Cửu không",
    type: "xau",
    note: "Kỵ xuất hành, cầu tài, khai trương",
    m: [
      "Thìn",
      "Sửu",
      "Tuất",
      "Mùi",
      "Mão",
      "Tý",
      "Dậu",
      "Ngọ",
      "Dần",
      "Hợi",
      "Thân",
      "Tỵ"
    ]
  },
  {
    name: "Trùng tang",
    type: "xau",
    note: "Kỵ cưới hỏi, an táng, khởi công",
    m: [
      "Giáp",
      "Ất",
      "Kỷ",
      "Bính",
      "Đinh",
      "Kỷ",
      "Canh",
      "Tân",
      "Kỷ",
      "Nhâm",
      "Quý",
      "Kỷ"
    ]
  },
  {
    name: "Trùng phục",
    type: "xau",
    note: "Kỵ cưới hỏi, an táng",
    m: [
      "Canh",
      "Tân",
      "Kỷ",
      "Nhâm",
      "Quý",
      "Mậu",
      "Giáp",
      "Ất",
      "Kỷ",
      "Nhâm",
      "Quý",
      "Kỷ"
    ]
  },
  {
    name: "Chu tước",
    type: "xau",
    note: "Hắc đạo, kỵ nhập trạch, khai trương",
    m: [
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu"
    ]
  },
  {
    name: "Bạch hổ",
    type: "xau",
    note: "Hắc đạo, kỵ mai táng",
    m: [
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn",
      "Ngọ",
      "Thân",
      "Tuất",
      "Tý",
      "Dần",
      "Thìn"
    ]
  },
  {
    name: "Huyền vũ",
    type: "xau",
    note: "Hắc đạo, kỵ mai táng",
    m: [
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi"
    ]
  },
  {
    name: "Câu trận",
    type: "xau",
    note: "Hắc đạo, kỵ mai táng",
    m: [
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu",
      "Hợi",
      "Sửu",
      "Mão",
      "Tỵ",
      "Mùi",
      "Dậu"
    ]
  },
  {
    name: "Lôi công",
    type: "xau",
    note: "Xấu xây dựng nhà cửa",
    m: [
      "Dần",
      "Hợi",
      "Tỵ",
      "Thân",
      "Dần",
      "Hợi",
      "Tỵ",
      "Thân",
      "Dần",
      "Hợi",
      "Tỵ",
      "Thân"
    ]
  },
  {
    name: "Cô thần",
    type: "xau",
    note: "Xấu cưới hỏi",
    m: [
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu"
    ]
  },
  {
    name: "Quả tú",
    type: "xau",
    note: "Xấu cưới hỏi",
    m: [
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
      "Tý",
      "Sửu",
      "Dần",
      "Mão"
    ]
  },
  {
    name: "Sát chủ",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Tỵ",
      "Tý",
      "Mùi",
      "Mão",
      "Thân",
      "Tuất",
      "Sửu",
      "Hợi",
      "Ngọ",
      "Dậu",
      "Dần",
      "Thìn"
    ]
  },
  {
    name: "Nguyệt hình",
    type: "xau",
    note: "Xấu mọi việc",
    m: [
      "Tỵ",
      "Tý",
      "Thìn",
      "Thân",
      "Ngọ",
      "Sửu",
      "Dần",
      "Dậu",
      "Mùi",
      "Hợi",
      "Mão",
      "Tuất"
    ]
  },
  {
    name: "Tội chỉ",
    type: "xau",
    note: "Xấu tế tự, kiện cáo",
    m: [
      "Ngọ",
      "Tý",
      "Mùi",
      "Sửu",
      "Thân",
      "Dần",
      "Dậu",
      "Mão",
      "Tuất",
      "Thìn",
      "Hợi",
      "Tỵ"
    ]
  },
  {
    name: "Nguyệt kiến chuyển sát",
    type: "xau",
    note: "Kỵ động thổ",
    m: [
      "Mão",
      "Mão",
      "Mão",
      "Ngọ",
      "Ngọ",
      "Ngọ",
      "Dậu",
      "Dậu",
      "Dậu",
      "Tý",
      "Tý",
      "Tý"
    ]
  },
  {
    name: "Thiên địa chính chuyển",
    type: "xau",
    note: "Kỵ động thổ",
    m: [
      "Quý Mão",
      "Quý Mão",
      "Quý Mão",
      "Bính Ngọ",
      "Bính Ngọ",
      "Bính Ngọ",
      "Đinh Dậu",
      "Đinh Dậu",
      "Đinh Dậu",
      "Canh Tý",
      "Canh Tý",
      "Canh Tý"
    ]
  },
  {
    name: "Thiên địa chuyển sát",
    type: "xau",
    note: "Kỵ động thổ",
    m: [
      "Ất Mão",
      "Ất Mão",
      "Ất Mão",
      "Bính Ngọ",
      "Bính Ngọ",
      "Bính Ngọ",
      "Tân Dậu",
      "Tân Dậu",
      "Tân Dậu",
      "Nhâm Tý",
      "Nhâm Tý",
      "Nhâm Tý"
    ]
  },
  {
    name: "Lỗ ban sát",
    type: "xau",
    note: "Kỵ khởi tạo",
    m: [
      "Tý",
      "Tý",
      "Tý",
      "Mão",
      "Mão",
      "Mão",
      "Ngọ",
      "Ngọ",
      "Ngọ",
      "Dậu",
      "Dậu",
      "Dậu"
    ]
  },
  {
    name: "Phủ đầu sát",
    type: "xau",
    note: "Kỵ khởi tạo",
    m: [
      "Thìn",
      "Thìn",
      "Thìn",
      "Mùi",
      "Mùi",
      "Mùi",
      "Dậu",
      "Dậu",
      "Dậu",
      "Tý",
      "Tý",
      "Tý"
    ]
  },
  {
    name: "Tam tang",
    type: "xau",
    note: "Kỵ khởi tạo, cưới hỏi, an táng",
    m: [
      "Thìn",
      "Thìn",
      "Thìn",
      "Mùi",
      "Mùi",
      "Mùi",
      "Tuất",
      "Tuất",
      "Tuất",
      "Sửu",
      "Sửu",
      "Sửu"
    ]
  },
  {
    name: "Ngũ hư",
    type: "xau",
    note: "Kỵ khởi tạo, cưới hỏi, an táng",
    m: [
      "Tỵ/Dậu/Sửu",
      "Tỵ/Dậu/Sửu",
      "Tỵ/Dậu/Sửu",
      "Thân/Tý/Thìn",
      "Thân/Tý/Thìn",
      "Thân/Tý/Thìn",
      "Hợi/Mão/Mùi",
      "Hợi/Mão/Mùi",
      "Hợi/Mão/Mùi",
      "Dần/Ngọ/Tuất",
      "Dần/Ngọ/Tuất",
      "Dần/Ngọ/Tuất"
    ]
  },
  {
    name: "Tứ thời đại mộ",
    type: "xau",
    note: "Kỵ an táng",
    m: [
      "Ất Mùi",
      "Ất Mùi",
      "Ất Mùi",
      "Bính Tuất",
      "Bính Tuất",
      "Bính Tuất",
      "Tân Sửu",
      "Tân Sửu",
      "Tân Sửu",
      "Nhâm Thìn",
      "Nhâm Thìn",
      "Nhâm Thìn"
    ]
  },
  {
    name: "Thổ cẩm",
    type: "xau",
    note: "Kỵ xây dựng, an táng",
    m: [
      "Hợi",
      "Hợi",
      "Hợi",
      "Dần",
      "Dần",
      "Dần",
      "Tỵ",
      "Tỵ",
      "Tỵ",
      "Thân",
      "Thân",
      "Thân"
    ]
  },
  {
    name: "Ly sàng",
    type: "xau",
    note: "Kỵ cưới hỏi",
    m: [
      "Dậu",
      "Dậu",
      "Dậu",
      "Dần/Ngọ",
      "Dần/Ngọ",
      "Dần/Ngọ",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tỵ",
      "Tỵ",
      "Tỵ"
    ]
  },
  {
    name: "Tứ thời cô quả",
    type: "xau",
    note: "Kỵ cưới hỏi",
    m: [
      "Sửu",
      "Sửu",
      "Sửu",
      "Thìn",
      "Thìn",
      "Thìn",
      "Mùi",
      "Mùi",
      "Mùi",
      "Tuất",
      "Tuất",
      "Tuất"
    ]
  },
  {
    name: "Không phòng",
    type: "xau",
    note: "Kỵ cưới hỏi",
    m: [
      "Thìn",
      "Tỵ",
      "Tý",
      "Tuất",
      "Hợi",
      "Mùi",
      "Dần",
      "Mão",
      "Ngọ",
      "Thân",
      "Dậu",
      "Sửu"
    ]
  },
  {
    name: "Âm thác",
    type: "xau",
    note: "Kỵ xuất hành, cưới hỏi, an táng",
    m: [
      "Canh Tuất",
      "Tân Dậu",
      "Canh Thân",
      "Đinh Mùi",
      "Bính Ngọ",
      "Đinh Tỵ",
      "Giáp Thìn",
      "Ất Mão",
      "Giáp Dần",
      "Quý Sửu",
      "Nhâm Tý",
      "Quý Hợi"
    ]
  },
  {
    name: "Dương thác",
    type: "xau",
    note: "Kỵ xuất hành, cưới hỏi, an táng",
    m: [
      "Giáp Dần",
      "Ất Mão",
      "Giáp Thìn",
      "Đinh Tỵ",
      "Bính Ngọ",
      "Đinh Mùi",
      "Canh Thân",
      "Tân Dậu",
      "Canh Tuất",
      "Quý Hợi",
      "Nhâm Tý",
      "Quý Sửu"
    ]
  },
  {
    name: "Quỷ khốc",
    type: "xau",
    note: "Xấu tế tự, mai táng",
    m: [
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất",
      "Tuất"
    ]
  }
];

// src/almanac.ts
var fmt = (c) => `${CAN[c.can]} ${CHI[c.chi]}`;
function matchCell(cell, can, chi) {
  return cell.split("/").some((alt) => {
    const a = alt.trim();
    if (a.includes(" ")) {
      const [c, z] = a.split(" ");
      return c === can && z === chi;
    }
    return a === can || a === chi;
  });
}
function ngocHapStars(lunarMonth, day, rows = NGOC_HAP) {
  const can = CAN[day.can], chi = CHI[day.chi];
  return rows.filter((r) => matchCell(r.m[lunarMonth - 1], can, chi)).map((r) => ({ name: r.name, type: r.type, note: r.note }));
}
var DUONG_CONG = [[1, 13], [2, 11], [3, 9], [4, 7], [5, 5], [6, 3], [7, 8], [7, 29], [8, 27], [9, 25], [10, 23], [11, 21], [12, 19]];
function termTomorrow(jd, degs) {
  const a = sunLongStartOfDay(jd + 1), b = sunLongEndOfDay(jd + 1);
  return degs.some((d) => {
    const x = mod(a - d + 180, 360) - 180, y = mod(b - d + 180, 360) - 180;
    return x < 0 && y >= 0;
  });
}
function ngayKy(lunar, jd) {
  const out = [];
  if ([3, 7, 13, 18, 22, 27].includes(lunar.day))
    out.push({ code: "tam_nuong", name: "Tam Nương", hard: false });
  if ([5, 14, 23].includes(lunar.day))
    out.push({ code: "nguyet_ky", name: "Nguyệt Kỵ", hard: false });
  if (!lunar.leap && DUONG_CONG.some(([m, d]) => m === lunar.month && d === lunar.day))
    out.push({ code: "duong_cong", name: "Dương Công Kỵ Nhật", hard: true });
  if (termTomorrow(jd, [0, 90, 180, 270]))
    out.push({ code: "tu_ly", name: "Tứ Ly", hard: false });
  if (termTomorrow(jd, [315, 45, 135, 225]))
    out.push({ code: "tu_tuyet", name: "Tứ Tuyệt", hard: false });
  return out;
}
var GIO_RANGE = ["23–1h", "1–3h", "3–5h", "5–7h", "7–9h", "9–11h", "11–13h", "13–15h", "15–17h", "17–19h", "19–21h", "21–23h"];
var LTP = ["Tuyệt Lộ", "Đại An", "Tốc Hỷ", "Lưu Niên", "Xích Khẩu", "Tiểu Cát"];
var LTP_TOT = new Set([1, 2, 5]);
function lyThuanPhong(lunarDay, lunarMonth, khac) {
  const x = mod(lunarDay + lunarMonth + khac - 2, 6);
  return { name: LTP[x], tot: LTP_TOT.has(x) };
}
function getDayInfo(day, month, year) {
  const jd = jdFromDate(day, month, year);
  const lunar = solarToLunar(day, month, year);
  const dCC = dayCanChi(jd);
  const mCC = lunarMonthCanChi(lunar.year, lunar.month);
  const yCC = yearCanChi(lunar.year);
  const smChi = solarMonthChi(jd);
  const tu = TU[tuIndex(jd)];
  const t12 = than12(mCC.chi, dCC.chi);
  const gio = [];
  for (let h = 0;h < 12; h++) {
    const t = than12(dCC.chi, h);
    const khac = h % 6 + 1;
    gio.push({
      chi: h,
      name: CHI[h],
      range: GIO_RANGE[h],
      canChi: fmt(hourCanChi(dCC.can, h)),
      than: THAN12[t],
      hoangDao: THAN12_HOANG_DAO.has(t),
      lyThuanPhong: [lyThuanPhong(lunar.day, lunar.month, khac)]
    });
  }
  const xungChi = mod(dCC.chi + 6, 12);
  const xungTuoi = [];
  for (let c = 0;c < 10; c++) {
    if (c % 2 !== xungChi % 2)
      continue;
    const khac = (dCC.can + 6) % 10 === c || (dCC.can + 4) % 10 === c;
    if (khac)
      xungTuoi.push(`${CAN[c]} ${CHI[xungChi]}`);
  }
  const hg = hoaGiapIndex(dCC);
  return {
    solar: { day, month, year },
    jd,
    weekday: mod(jd + 1, 7),
    lunar,
    canChi: { day: dCC, month: mCC, year: yCC },
    names: { day: fmt(dCC), month: fmt(mCC), year: fmt(yCC) },
    napAmNgay: NAP_AM[Math.floor(hg / 2)],
    solarMonthChi: smChi,
    solarTerm: solarTermOnDay(jd),
    truc: TRUC[mod(dCC.chi - smChi, 12)],
    tu: { name: tu[0], that: tu[1], animal: tu[2], luck: tu[3] },
    than12: { name: THAN12[t12], hoangDao: THAN12_HOANG_DAO.has(t12) },
    stars: ngocHapStars(lunar.month, dCC),
    ky: ngayKy(lunar, jd),
    gio,
    huong: { hyThan: HY_THAN[dCC.can], taiThan: TAI_THAN[dCC.can], hacThan: hacThan(hg) },
    banhTo: [BANH_TO_CAN[dCC.can], BANH_TO_CHI[dCC.chi]],
    xungTuoi
  };
}
function addDays(day, month, year, n) {
  return jdToDate(jdFromDate(day, month, year) + n);
}
// src/person.ts
function cungPhi(lunarYear, gender) {
  let n = gender === "nam" ? mod(101 - lunarYear, 9) : mod(lunarYear + 4, 9);
  if (n === 0)
    n = 9;
  if (n === 5)
    return gender === "nam" ? "Khôn" : "Cấn";
  return CUNG[n];
}
var SAO_HAN_NAM = ["La Hầu", "Thổ Tú", "Thuỷ Diệu", "Thái Bạch", "Thái Dương", "Vân Hán", "Kế Đô", "Thái Âm", "Mộc Đức"];
var SAO_HAN_NU = ["Kế Đô", "Vân Hán", "Mộc Đức", "Thái Âm", "Thổ Tú", "La Hầu", "Thái Dương", "Thái Bạch", "Thuỷ Diệu"];
var SAO_TOT = new Set(["Thái Dương", "Thái Âm", "Mộc Đức"]);
var SAO_XAU = new Set(["La Hầu", "Kế Đô", "Thái Bạch"]);
var HOANG_OC = ["Nhất Cát", "Nhì Nghi", "Tam Địa Sát", "Tứ Tấn Tài", "Ngũ Thọ Tử", "Lục Hoang Ốc"];
var KIM_LAU = { 1: "Kim Lâu Thân", 3: "Kim Lâu Thê", 6: "Kim Lâu Tử", 8: "Kim Lâu Lục Súc" };
function hanNam(birthLunarYear, gender, year) {
  const T = year - birthLunarYear + 1;
  const bChi = yearCanChi(birthLunarYear).chi, yChi = yearCanChi(year).chi;
  const ho = mod(Math.floor(T / 10) - 1 + T % 10, 6);
  const TT = { 0: [2, 3, 4], 1: [11, 0, 1], 2: [8, 9, 10], 3: [5, 6, 7] };
  const thaiTue = [];
  if (bChi === yChi)
    thaiTue.push("Trực Thái Tuế (năm tuổi)");
  if (isXung(bChi, yChi))
    thaiTue.push("Xung Thái Tuế");
  if (isHinh(bChi, yChi) && bChi !== yChi)
    thaiTue.push("Hình Thái Tuế");
  if (isHai(bChi, yChi))
    thaiTue.push("Hại Thái Tuế");
  if (isPha(bChi, yChi))
    thaiTue.push("Phá Thái Tuế");
  const sh = (gender === "nam" ? SAO_HAN_NAM : SAO_HAN_NU)[mod(T - 10, 9)];
  return {
    year,
    tuoiMu: T,
    yearName: `${CAN[yearCanChi(year).can]} ${CHI[yChi]}`,
    kimLau: KIM_LAU[T % 9] ?? null,
    hoangOc: { name: HOANG_OC[ho], xau: [2, 4, 5].includes(ho) },
    tamTai: TT[bChi % 4].includes(yChi),
    thaiTue,
    saoHan: { name: sh, muc: SAO_TOT.has(sh) ? "tot" : SAO_XAU.has(sh) ? "xau" : "trung" }
  };
}
var TANG_CAN = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 4, 6], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]];
var THAP_THAN = {
  dong: ["Tỷ Kiên", "Kiếp Tài"],
  sinh: ["Thực Thần", "Thương Quan"],
  khac: ["Thiên Tài", "Chính Tài"],
  bi_khac: ["Thất Sát", "Chính Quan"],
  duoc_sinh: ["Thiên Ấn", "Chính Ấn"]
};
function thapThan(dayMaster, other) {
  const rel = quanHeHanh(CAN_HANH[dayMaster], CAN_HANH[other]);
  const same = dayMaster % 2 === other % 2;
  return THAP_THAN[rel][same ? 0 : 1];
}
function buildProfile(p) {
  if (p.yearOnly) {
    const prof = buildProfile({ ...p, yearOnly: false, birth: { day: 1, month: 7, year: p.birth.year } });
    delete prof.tuTru;
    prof.input = p;
    return prof;
  }
  const { day, month, year, hour } = p.birth;
  const lb = solarToLunar(day, month, year);
  const yc = yearCanChi(lb.year);
  const hg = hoaGiapIndex(yc);
  const na = Math.floor(hg / 2);
  const h = napAmHanh(na);
  const cp = cungPhi(lb.year, p.gender);
  const bt = BAT_TRACH[cp];
  const prof = {
    input: p,
    lunarBirth: { day: lb.day, month: lb.month, year: lb.year, leap: lb.leap },
    tuoi: `${CAN[yc.can]} ${CHI[yc.chi]}`,
    chi: yc.chi,
    can: yc.can,
    napAm: NAP_AM[na],
    hanhNapAm: HANH[h],
    mauHop: [MAU_HANH[mod(h + 4, 5)], MAU_HANH[h]],
    mauKy: MAU_HANH[mod(h + 3, 5)],
    cungPhi: cp,
    nhom: DONG_TU.has(cp) ? "Đông tứ mệnh" : "Tây tứ mệnh",
    huongTot: DU_NIEN.slice(0, 4).map((d, i) => ({ duNien: d, huong: bt[i] })),
    huongXau: DU_NIEN.slice(4).map((d, i) => ({ duNien: d, huong: bt[i + 4] }))
  };
  const jd0 = jdFromDate(day, month, year);
  const jd = hour !== undefined && hour >= 23 ? jd0 + 1 : jd0;
  const sy = solarYear(day, month, year);
  const ycS = yearCanChi(sy);
  const mChi = solarMonthChi(jd0);
  const firstMonthCan = mod(ycS.can * 2 + 2, 10);
  const mCan = mod(firstMonthCan + mod(mChi - 2, 12), 10);
  const dCC = dayCanChi(jd);
  const pillars = [["year", ycS], ["month", { can: mCan, chi: mChi }], ["day", dCC]];
  if (hour !== undefined)
    pillars.push(["hour", hourCanChi(dCC.can, hourChi(hour))]);
  const count = { Mộc: 0, Hoả: 0, Thổ: 0, Kim: 0, Thuỷ: 0 };
  const tt = {};
  for (const [k, c] of pillars) {
    count[HANH[CAN_HANH[c.can]]] += 1;
    const w = TANG_CAN[c.chi].length === 1 ? [1] : TANG_CAN[c.chi].length === 2 ? [0.7, 0.3] : [0.6, 0.3, 0.1];
    TANG_CAN[c.chi].forEach((tc, i) => count[HANH[CAN_HANH[tc]]] += w[i]);
    if (k !== "day")
      tt[k] = thapThan(dCC.can, c.can);
  }
  const ts = (c) => `${CAN[c.can]} ${CHI[c.chi]}`;
  prof.tuTru = {
    year: ts(ycS),
    month: ts({ can: mCan, chi: mChi }),
    day: ts(dCC),
    hour: hour !== undefined ? ts(hourCanChi(dCC.can, hourChi(hour))) : undefined,
    nhatChu: `${CAN[dCC.can]} (${HANH[CAN_HANH[dCC.can]]})`,
    nguHanh: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v * 10) / 10])),
    thapThan: tt
  };
  return prof;
}
// src/space.ts
var huong8 = (deg) => HUONG8[Math.floor(mod(deg + 22.5, 360) / 45)];
function son24(deg) {
  const x = mod(deg + 22.5, 360);
  const i = Math.floor(x / 15);
  const offset = x - i * 15;
  const nearEdge = Math.min(offset, 15 - offset);
  const quaiEdge = Math.min(mod(deg + 22.5, 45), 45 - mod(deg + 22.5, 45));
  return { son: SON24[i], kiemHuong: nearEdge < 3, khongVong: quaiEdge < 1.5 };
}
function circularMean(degs) {
  const r = Math.PI / 180;
  const s = degs.reduce((a, d) => a + Math.sin(d * r), 0), c = degs.reduce((a, d) => a + Math.cos(d * r), 0);
  const mean = mod(Math.atan2(s, c) / r, 360);
  const spread = Math.max(...degs.map((d) => Math.abs(mod(d - mean + 180, 360) - 180)));
  return { mean, spread, ok: spread <= 5 };
}
function hoaGiaiDuNien(d) {
  const info = DU_NIEN_INFO[d];
  const tiet = (info.hanh + 1) % 5;
  return `Sao ${info.sao} (${HANH[info.hanh]}) → dùng ${HANH[tiet]} để tiết`;
}
function analyzeHouse(facingDeg, cungChu) {
  const h = huong8(facingDeg), s = son24(facingDeg);
  const toaDeg = mod(facingDeg + 180, 360), th = huong8(toaDeg), ts = son24(toaDeg);
  const dn = duNienOf(cungChu, h);
  const trachCung = Object.entries(CUNG_HUONG).find(([, v]) => v === th)[0];
  const warnings = [];
  if (s.khongVong)
    warnings.push("Hướng nằm sát ranh giới hai quái (Không vong): nên đo lại.");
  else if (s.kiemHuong)
    warnings.push("Hướng gần ranh giới hai sơn (kiêm hướng): nên đo lại 3 lần.");
  const bt = BAT_TRACH[cungChu];
  return {
    facingDeg,
    huong: h,
    son: s.son,
    toaDeg,
    toaHuong: th,
    toaSon: ts.son,
    warnings,
    theoHuong: { duNien: dn, tot: DU_NIEN_TOT.has(dn), y: DU_NIEN_INFO[dn].y, hoaGiai: DU_NIEN_TOT.has(dn) ? undefined : hoaGiaiDuNien(dn) },
    theoToa: { trach: trachCung, nhomTrach: DONG_TU.has(trachCung) ? "Đông tứ trạch" : "Tây tứ trạch", hopMenh: DONG_TU.has(trachCung) === DONG_TU.has(cungChu) },
    cungTot: DU_NIEN.slice(0, 4).map((d, i) => ({ duNien: d, huong: bt[i] })),
    cungXau: DU_NIEN.slice(4).map((d, i) => ({ duNien: d, huong: bt[i + 4], hoaGiai: hoaGiaiDuNien(d) }))
  };
}
var LAC_THU_PATH = ["Trung cung", "Tây Bắc", "Tây", "Đông Bắc", "Nam", "Bắc", "Tây Nam", "Đông", "Đông Nam"];
var SAO_PHI = ["", "Nhất Bạch", "Nhị Hắc", "Tam Bích", "Tứ Lục", "Ngũ Hoàng", "Lục Bạch", "Thất Xích", "Bát Bạch", "Cửu Tử"];
var SAO_PHI_HOA_GIAI = {
  2: "Bệnh: dùng Kim (đồ đồng, chuông gió kim loại); tránh để người già, người ốm ngủ ở đây",
  3: "Thị phi: dùng Hoả (đèn, màu đỏ); tránh đặt phòng họp, bàn đàm phán",
  5: "Ngũ Hoàng: dùng Kim; không động thổ, khoan đục, tránh màu đỏ/vàng",
  7: "Trộm cắp: dùng Thuỷ; cẩn thận két, tài sản"
};
function flyFrom(center) {
  const out = {};
  LAC_THU_PATH.forEach((p, i) => out[p] = mod(center - 1 + i, 9) + 1);
  return out;
}
function yearStar(year) {
  let n = mod(11 - mod(year, 9), 9);
  return n === 0 ? 9 : n;
}
function annualFlyingStars(day, month, year) {
  const sy = solarYear(day, month, year);
  return { solarYear: sy, center: yearStar(sy), grid: flyFrom(yearStar(sy)) };
}
function monthlyFlyingStars(day, month, year) {
  const sy = solarYear(day, month, year);
  const yChi = yearCanChi(sy).chi;
  const start = [0, 6, 3, 9].includes(yChi) ? 8 : [4, 10, 1, 7].includes(yChi) ? 5 : 2;
  const mChi = solarMonthChi(jdFromDate(day, month, year));
  const k = mod(mChi - 2, 12);
  const center = mod(start - 1 - k, 9) + 1;
  return { center, grid: flyFrom(center) };
}
function yearDirections(day, month, year) {
  const yChi = yearCanChi(solarYear(day, month, year)).chi;
  const chiHuong = (c) => ["Bắc", "Đông Bắc", "Đông Bắc", "Đông", "Đông Nam", "Đông Nam", "Nam", "Tây Nam", "Tây Nam", "Tây", "Tây Bắc", "Tây Bắc"][c];
  const tamSat = ["Nam", "Đông", "Bắc", "Tây"][yChi % 4];
  return { yearChi: CHI[yChi], thaiTue: chiHuong(yChi), tuePha: chiHuong(mod(yChi + 6, 12)), tamSat };
}
var LO_BAN = {
  "52.2": { cycle: 520, n: 8, cung: ["Quý Nhân", "Hiểm Hoạ", "Thiên Tai", "Thiên Tài", "Nhân Lộc", "Cô Độc", "Thiên Tặc", "Tể Tướng"], tot: [0, 3, 4, 7], dung: "Thông thuỷ: cửa, cửa sổ" },
  "42.9": { cycle: 429, n: 8, cung: ["Tài", "Bệnh", "Ly", "Nghĩa", "Quan", "Nạn", "Hại", "Mạng"], tot: [0, 3, 4, 7], dung: "Khối đặc: bếp, bệ, bậc, giường, tủ" },
  "38.8": { cycle: 388, n: 10, cung: ["Đinh", "Hại", "Vượng", "Khổ", "Nghĩa", "Quan", "Tử", "Hưng", "Thất", "Tài"], tot: [0, 2, 4, 5, 7, 9], dung: "Âm phần: bàn thờ, mộ" }
};
function loBan(mm, type) {
  const r = LO_BAN[type], size = r.cycle / r.n;
  const i = Math.floor(mod(mm, r.cycle) / size);
  const tot = r.tot.includes(i);
  let goiY = null;
  if (!tot)
    for (let d = 1;d <= 60; d++) {
      for (const cand of [mm + d, mm - d]) {
        if (cand > 0 && r.tot.includes(Math.floor(mod(cand, r.cycle) / size))) {
          goiY = cand;
          break;
        }
      }
      if (goiY !== null)
        break;
    }
  return { cung: r.cung[i], tot, dung: r.dung, goiYGanNhat: goiY };
}
function hopCungPhi(cungA, cungB) {
  const d = duNienOf(cungA, CUNG_HUONG[cungB]);
  return { duNien: d, tot: DU_NIEN_TOT.has(d) };
}
// src/planner.ts
var ACTIVITIES = {
  dong_tho: { name: "Động thổ, khởi công, sửa nhà", kw: ["động thổ", "xây", "khởi tạo", "khởi công", "làm nhà", "lợp nhà"] },
  nhap_trach: { name: "Nhập trạch, chuyển nhà", kw: ["nhập trạch", "dọn nhà", "xây"] },
  khai_truong: { name: "Khai trương, mở cửa hàng", kw: ["khai trương", "mở cửa hàng", "mở hàng", "cầu tài", "kinh doanh"] },
  ky_ket: { name: "Ký hợp đồng, giao dịch", kw: ["giao dịch", "cầu tài", "kinh doanh", "ký"] },
  cuoi_hoi: { name: "Cưới hỏi", kw: ["cưới hỏi", "giá thú"] },
  xuat_hanh: { name: "Xuất hành, đi xa", kw: ["xuất hành"] },
  mua_xe: { name: "Mua xe, nhận xe", kw: ["giao dịch", "xuất hành", "cầu tài"] },
  nham_chuc: { name: "Nhậm chức, phỏng vấn, ra mắt", kw: ["nhậm chức", "nhận chức"] },
  an_tang: { name: "An táng, cải táng", kw: ["an táng", "mai táng", "tang"] },
  te_tu: { name: "Cúng tế, cầu an", kw: ["tế tự", "cầu phúc"] }
};
var T = {
  dong_tho: [-8, 2, 4, 3, 6, 6, -10, -6, 8, -2, -4, -6],
  nhap_trach: [2, 2, 5, 3, 8, -4, -10, -6, 10, 2, 6, -8],
  khai_truong: [6, 0, 6, 2, 6, -2, -10, -6, 10, -4, 10, -10],
  ky_ket: [4, 0, 4, 2, 8, 2, -10, -6, 8, 2, 6, -8],
  cuoi_hoi: [2, -4, 4, 3, 8, 2, -10, -6, 10, -2, 6, -8],
  xuat_hanh: [6, -2, 6, 2, 2, -6, -10, -8, 6, -2, 8, -10],
  mua_xe: [4, 0, 6, 2, 6, 2, -10, -6, 8, 4, 6, -8],
  nham_chuc: [8, 0, -4, 2, 6, 2, -10, -6, 8, -2, 8, -8],
  an_tang: [-4, 4, 2, 4, 4, 2, -6, -4, 4, -8, -8, 2],
  te_tu: [4, 4, 6, 4, 4, 2, -4, 2, 6, 2, 4, 0]
};
var BIG_GOOD = new Set(["Thiên đức", "Thiên đức hợp", "Nguyệt đức", "Nguyệt đức hợp", "Thiên xá", "Giải thần"]);
var SKIP_STARS = new Set(["Thanh long", "Minh đường", "Kim đường", "Ngọc đường", "Chu tước", "Bạch hổ", "Huyền vũ", "Câu trận"]);
var HARD_BAD_ALL = new Set(["Thụ tử", "Sát chủ"]);
function applies(note, act) {
  const n = note.toLowerCase();
  if (n.includes("mọi việc"))
    return true;
  return ACTIVITIES[act].kw.some((k) => n.includes(k));
}
function scoreDay(info, act, people = []) {
  const reasons = [], warnings = [];
  let s = 50, blocked = false;
  const add = (delta, text) => {
    if (delta) {
      s += delta;
      reasons.push({ delta, text });
    }
  };
  add(info.than12.hoangDao ? 10 : -8, `${info.than12.name} (${info.than12.hoangDao ? "hoàng đạo" : "hắc đạo"})`);
  add(T[act][TRUC.indexOf(info.truc)], `Trực ${info.truc}`);
  add(info.tu.luck === "tot" ? 4 : info.tu.luck === "xau" ? -4 : 0, `Sao ${info.tu.name} (28 tú)`);
  let hasBigGood = false;
  for (const st of info.stars) {
    if (SKIP_STARS.has(st.name))
      continue;
    if (st.type === "tot") {
      if (BIG_GOOD.has(st.name)) {
        hasBigGood = true;
        add(6, st.name);
      } else if (applies(st.note, act))
        add(st.note.toLowerCase().includes("mọi việc") ? 2 : 3, st.name);
    }
  }
  for (const st of info.stars) {
    if (SKIP_STARS.has(st.name) || st.type !== "xau")
      continue;
    if (HARD_BAD_ALL.has(st.name)) {
      add(-12, `${st.name}: ${st.note}`);
      continue;
    }
    if (applies(st.note, act)) {
      const base = st.note.toLowerCase().includes("mọi việc") ? -5 : -7;
      add(hasBigGood ? Math.round(base / 2) : base, `${st.name}: ${st.note}${hasBigGood ? " (được Thiên/Nguyệt đức giải một phần)" : ""}`);
    }
  }
  for (const k of info.ky) {
    if (k.hard) {
      blocked = true;
      reasons.push({ delta: 0, text: `${k.name} (loại)` });
    } else if (k.code === "tam_nuong" && act === "cuoi_hoi") {
      blocked = true;
      reasons.push({ delta: 0, text: "Tam Nương (kỵ cưới hỏi)" });
    } else
      add(k.code === "tu_ly" || k.code === "tu_tuyet" ? -8 : -12, k.name);
  }
  const d = info.canChi.day;
  for (const p of people) {
    const who = p.input.name ? `${p.input.name} (${p.tuoi})` : p.tuoi;
    const xung = isXung(d.chi, p.chi);
    const canKhac = quanHeHanh(CAN_HANH[d.can], CAN_HANH[p.can]) === "khac" || isCanXung(d.can, p.can);
    if (xung && canKhac) {
      blocked = true;
      reasons.push({ delta: 0, text: `Thiên khắc địa xung với ${who} (loại)` });
      continue;
    }
    if (xung)
      add(-20, `Ngày xung tuổi ${who}`);
    else if (isHai(d.chi, p.chi))
      add(-8, `Ngày hại tuổi ${who}`);
    else if (isHinh(d.chi, p.chi))
      add(-6, `Ngày hình tuổi ${who}`);
    else if (isTamHop(d.chi, p.chi))
      add(6, `Ngày tam hợp tuổi ${who}`);
    else if (isLucHop(d.chi, p.chi))
      add(5, `Ngày lục hợp tuổi ${who}`);
  }
  const gioTot = info.gio.filter((g) => g.hoangDao && g.lyThuanPhong[0].tot && !people.some((p) => isXung(g.chi, p.chi))).map((g) => `${g.name} (${g.range}, ${g.than}, ${g.lyThuanPhong[0].name})`);
  if (!gioTot.length)
    warnings.push("Không có giờ vừa hoàng đạo vừa tốt theo Lý Thuần Phong.");
  s = Math.max(0, Math.min(100, s));
  const level = blocked ? "Loại" : s >= 75 ? "Tốt" : s >= 60 ? "Khá" : s >= 45 ? "Trung bình" : "Nên tránh";
  const { day, month, year } = info.solar;
  return { date: `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`, info, score: s, level, blocked, reasons, warnings, gioTot };
}
function planDays(from, n, act, people = []) {
  const out = [];
  for (let i = 0;i < n; i++) {
    const d = addDays(from.day, from.month, from.year, i);
    out.push(scoreDay(getDayInfo(d.day, d.month, d.year), act, people));
  }
  const ranked = [...out].sort((a, b) => Number(a.blocked) - Number(b.blocked) || b.score - a.score);
  return { byDate: out, ranked };
}
var fmtCanChi = (can, chi) => `${CAN[can]} ${CHI[chi]}`;
// src/summary.ts
var tone = (s, blocked = false) => blocked ? "xau" : s >= 75 ? "tot" : s >= 60 ? "kha" : s >= 45 ? "trung" : "xau";
var TRUC_INFO = {
  "Kiến": { nen: "xuất hành, khai trương, nhậm chức", ky: "động thổ, đào đất" },
  "Trừ": { nen: "dọn dẹp, trừ bỏ cái cũ", ky: "cưới hỏi, ký kết lớn" },
  "Mãn": { nen: "cầu tài, cúng tế, nhập kho", ky: "kiện tụng, nhậm chức" },
  "Bình": { nen: "sửa sang, việc thường ngày", ky: "việc trọng đại" },
  "Định": { nen: "ký kết, cưới hỏi, nhập trạch, mua bán", ky: "kiện tụng, đi xa" },
  "Chấp": { nen: "xây dựng, tuyển dụng", ky: "xuất hành, chuyển nhà, xuất tiền" },
  "Phá": { nen: "phá dỡ nhà cũ", ky: "hầu hết việc lớn (ngày Nguyệt phá)" },
  Nguy: { nen: "cúng tế", ky: "leo cao, đi thuyền, việc mạo hiểm" },
  "Thành": { nen: "khai trương, cưới hỏi, nhập trạch, ký kết", ky: "kiện tụng" },
  Thu: { nen: "thu nợ, nhập hàng, thu hoạch", ky: "an táng, xuất vốn" },
  Khai: { nen: "khai trương, mở cửa hàng, nhập học, nhậm chức", ky: "an táng, động thổ" },
  "Bế": { nen: "đắp đê, lấp hố, kết thúc việc", ky: "khai trương, xuất hành" }
};
var ACT_KEYS = Object.keys(ACTIVITIES);
var worst = (d) => (d.blocked ? d.reasons.find((r) => r.text.includes("loại") || r.text.includes("kỵ cưới")) : undefined) ?? [...d.reasons].sort((a, b) => a.delta - b.delta).find((r) => r.delta < 0);
function concludeDay(info, person) {
  const scores = ACT_KEYS.filter((a) => a !== "an_tang").map((a) => ({ a, s: scoreDay(info, a, person ? [person] : []) }));
  const general = Math.round(scores.reduce((x, y) => x + (y.s.blocked ? 25 : y.s.score), 0) / scores.length);
  const blockedAll = info.ky.some((k) => k.hard);
  const tot = [], xau = [], nen = [], khongNen = [];
  if (info.than12.hoangDao)
    tot.push({ text: `Ngày hoàng đạo (${info.than12.name})`, why: "Thần trực nhật là thần tốt, thuận cho việc lớn." });
  else
    xau.push({ text: `Ngày hắc đạo (${info.than12.name})`, why: "Thần trực nhật là thần xấu; việc lớn nên chọn giờ hoàng đạo hoặc ngày khác." });
  const ti = TRUC_INFO[info.truc];
  (["Thành", "Khai", "Định", "Mãn"].includes(info.truc) ? tot : ["Phá", "Nguy", "Bế"].includes(info.truc) ? xau : tot).push({ text: `Trực ${info.truc}`, why: `Hợp: ${ti.nen}. Kỵ: ${ti.ky}.` });
  if (info.tu.luck === "tot")
    tot.push({ text: `Sao ${info.tu.name} (28 tú)`, why: "Thuộc nhóm 14 sao tốt của Nhị thập bát tú." });
  else if (info.tu.luck === "xau")
    xau.push({ text: `Sao ${info.tu.name} (28 tú)`, why: "Thuộc nhóm sao xấu của Nhị thập bát tú." });
  for (const s of info.stars)
    if (!SKIP_STARS.has(s.name))
      (s.type === "tot" ? tot : xau).push({ text: s.name, why: s.note });
  for (const k of info.ky)
    xau.push({ text: k.name, why: k.hard ? "Ngày đại kỵ, tránh mọi việc lớn." : k.code === "tam_nuong" ? "Ngày Tam Nương, dân gian kỵ cưới hỏi, khởi sự." : k.code === "nguyet_ky" ? "Ngày Nguyệt Kỵ (mùng 5, 14, 23), kỵ đi xa, khởi sự." : "Ngày trước giao tiết lớn, khí tiết chưa ổn định." });
  if (person) {
    const d = info.canChi.day.chi, p = person.chi;
    const who = `tuổi ${person.tuoi}`;
    if (isXung(d, p))
      xau.push({ text: `Ngày xung ${who}`, why: `Chi ngày ${CHI[d]} xung chi tuổi ${CHI[p]}.` });
    else if (isHai(d, p))
      xau.push({ text: `Ngày hại ${who}`, why: `${CHI[d]} và ${CHI[p]} là cặp lục hại.` });
    else if (isTamHop(d, p))
      tot.push({ text: `Ngày tam hợp ${who}`, why: `${CHI[d]} và ${CHI[p]} cùng nhóm tam hợp.` });
    else if (isLucHop(d, p))
      tot.push({ text: `Ngày lục hợp ${who}`, why: `${CHI[d]} và ${CHI[p]} là cặp lục hợp.` });
  }
  const ranked = scores.map(({ a, s }) => ({ act: a, name: ACTIVITIES[a].name, score: s.score, blocked: s.blocked, s }));
  for (const r of [...ranked].sort((x, y) => y.score - x.score)) {
    if (!r.blocked && r.score >= 65)
      nen.push({ text: r.name, why: `${r.score} điểm; ${r.s.reasons.filter((x) => x.delta > 0).slice(0, 3).map((x) => x.text).join(", ")}.` });
    else if (r.blocked || r.score < 45) {
      const w = worst(r.s);
      khongNen.push({ text: r.name, why: `${r.blocked ? "Bị loại" : r.score + " điểm"}; chủ yếu do ${w ? w.text : "nhiều sao xấu"}.` });
    }
  }
  const good = info.gio.filter((g) => g.hoangDao && g.lyThuanPhong[0].tot && !(person && isXung(g.chi, person.chi)));
  if (good.length)
    nen.push({ text: `Làm việc quan trọng vào giờ ${good.map((g) => `${g.name} (${g.range})`).join(", ")}`, why: "Giờ hoàng đạo và tốt theo Lý Thuần Phong" + (person ? ", không xung tuổi." : ".") });
  const hac = info.huong.hacThan;
  const goodDirs = [[info.huong.hyThan, "Hỷ thần"], [info.huong.taiThan, "Tài thần"]].filter(([h]) => h !== hac);
  const merged = goodDirs.length === 2 && goodDirs[0][0] === goodDirs[1][0] ? [[goodDirs[0][0], "Hỷ thần, Tài thần"]] : goodDirs;
  if (merged.length)
    nen.push({ text: `Xuất hành về hướng ${merged.map(([h, n]) => `${h} (${n})`).join(" hoặc ")}`, why: "Hướng thần tốt theo can ngày" + (goodDirs.length < 2 ? `; bỏ hướng ${hac} vì trùng Hạc thần.` : ".") });
  if (hac)
    khongNen.push({ text: `Xuất hành về hướng ${hac}`, why: "Hướng Hạc thần (hung thần) đang ngự" + ([info.huong.hyThan, info.huong.taiThan].includes(hac) ? ", lấn cả cát thần cùng hướng." : ".") });
  const banhTo = (t) => {
    const x = (t.split(":")[1] || t).trim().replace(/^không /, "");
    return x.charAt(0).toUpperCase() + x.slice(1);
  };
  khongNen.push({ text: banhTo(info.banhTo[0]), why: `Bành Tổ bách kỵ theo can ${CAN[info.canChi.day.can]}.` });
  if (!info.banhTo[1].includes("thông tin văn hoá"))
    khongNen.push({ text: banhTo(info.banhTo[1]), why: `Bành Tổ bách kỵ theo chi ${CHI[info.canChi.day.chi]}.` });
  const t = tone(general, blockedAll);
  const label = { tot: "Ngày tốt", kha: "Ngày khá", trung: "Ngày trung bình", xau: "Ngày xấu" }[t];
  const headline = blockedAll ? `${label}: phạm ${info.ky.filter((k) => k.hard).map((k) => k.name).join(", ")}, nên dời các việc lớn.` : `${label} (${general}/100). ${nen.length > 2 ? `Thuận nhất cho ${nen.slice(0, 2).map((n) => n.text.toLowerCase()).join(" và ")}.` : "Ít việc lớn thật sự thuận."}${info.than12.hoangDao ? "" : " Ngày hắc đạo, nên chọn giờ tốt."}`;
  return { tone: t, headline, tot, xau, nen, khongNen, general, byActivity: ranked.map(({ act, name, score, blocked }) => ({ act, name, score, blocked })) };
}
function concludeMoment(date, hour, minute, act, people) {
  const base = hour >= 23 ? addDays(date.day, date.month, date.year, 1) : date;
  const info = getDayInfo(base.day, base.month, base.year);
  const ds = scoreDay(info, act, people);
  const hChi = mod(Math.floor((hour + 1) / 2), 12);
  const g = info.gio[hChi];
  const hourReasons = [];
  let hs = 0;
  const add = (d, t) => {
    hs += d;
    hourReasons.push({ delta: d, text: t });
  };
  add(g.hoangDao ? 8 : -6, `Giờ ${g.name} là ${g.than} (${g.hoangDao ? "hoàng đạo" : "hắc đạo"})`);
  add(g.lyThuanPhong[0].tot ? 5 : -5, `Giờ ${g.lyThuanPhong[0].name} theo Lý Thuần Phong`);
  for (const p of people) {
    const who = p.input.name ? `${p.input.name} (${p.tuoi})` : p.tuoi;
    if (isXung(hChi, p.chi))
      add(-10, `Giờ ${g.name} xung tuổi ${who}`);
    else if (isTamHop(hChi, p.chi) || isLucHop(hChi, p.chi))
      add(3, `Giờ ${g.name} hợp tuổi ${who}`);
  }
  const score = Math.max(0, Math.min(100, ds.score + hs));
  const blocked = ds.blocked;
  const t = tone(score, blocked);
  const betterHours = info.gio.filter((x) => x.hoangDao && x.lyThuanPhong[0].tot && !people.some((p) => isXung(x.chi, p.chi)) && x.chi !== hChi).map((x) => ({ text: `Giờ ${x.name} (${x.range})`, why: `${x.than}, ${x.lyThuanPhong[0].name}` }));
  const plan = planDays(date, 30, act, people);
  const betterDays = plan.ranked.filter((d) => !d.blocked && d.score > ds.score && d.score >= 65).slice(0, 3).map((d) => ({ text: `${d.date} (${d.info.names.day}), ${d.score} điểm`, why: `${d.reasons.filter((r) => r.delta > 0).slice(0, 3).map((r) => r.text).join(", ")}. Giờ tốt: ${d.gioTot.slice(0, 2).join("; ") || "xem chi tiết"}` }));
  const all = [...ds.reasons, ...hourReasons];
  const tot = all.filter((r) => r.delta > 0).map((r) => ({ text: r.text, why: `+${r.delta} điểm` }));
  const xau = all.filter((r) => r.delta < 0 || r.delta === 0 && r.text.includes("loại")).map((r) => ({ text: r.text, why: r.delta ? `${r.delta} điểm` : "Loại ngày" }));
  const nen = [], khongNen = [];
  const when = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ngày ${String(date.day).padStart(2, "0")}/${String(date.month).padStart(2, "0")}/${date.year}`;
  let headline;
  if (blocked) {
    headline = `Không nên ${ACTIVITIES[act].name.toLowerCase()} vào ${when}: ngày bị loại (${xau.find((x) => x.why === "Loại ngày")?.text}).`;
    khongNen.push({ text: `Làm vào ${when}`, why: "Ngày phạm điều kỵ nặng, giờ tốt cũng không bù được." });
  } else if (t === "tot" || t === "kha") {
    headline = `${t === "tot" ? "Nên" : "Có thể"} ${ACTIVITIES[act].name.toLowerCase()} vào ${when} (${score}/100).`;
    nen.push({ text: `Tiến hành vào ${when}`, why: `Ngày ${ds.score} điểm, giờ ${hs >= 0 ? "+" : ""}${hs}.` });
  } else {
    headline = `Chưa đẹp để ${ACTIVITIES[act].name.toLowerCase()} vào ${when} (${score}/100); nên đổi giờ hoặc ngày.`;
    khongNen.push({ text: `Làm vào ${when}`, why: `Tổng ${score} điểm, dưới ngưỡng khá (60).` });
  }
  if (betterHours.length && !(t === "tot" && g.hoangDao))
    nen.push({ text: "Giờ tốt hơn trong cùng ngày", why: betterHours.map((b) => `${b.text}: ${b.why}`).join("; ") });
  if (betterDays.length && t !== "tot")
    for (const b of betterDays)
      nen.push({ text: `Ngày thay thế: ${b.text}`, why: b.why });
  const ti = TRUC_INFO[info.truc];
  khongNen.push({ text: `Trong ngày trực ${info.truc} tránh: ${ti.ky}`, why: "Theo 12 trực." });
  return {
    info,
    hourInfo: { name: g.name, range: g.range, canChi: `${CAN[hourCanChi(info.canChi.day.can, hChi).can]} ${CHI[hChi]}`, than: g.than, hoangDao: g.hoangDao, ltp: g.lyThuanPhong[0].name },
    dayScore: ds.score,
    hourDelta: hs,
    score,
    blocked,
    conclusion: { tone: t, headline, tot, xau, nen, khongNen }
  };
}
var NGOAI_LE_NAP_AM = {
  "Kiếm Phong Kim": "Ngoại lệ nạp âm: Kiếm Phong Kim cần Hoả tôi luyện, gặp Hoả không xấu.",
  "Sa Trung Kim": "Ngoại lệ nạp âm: Sa Trung Kim cần Hoả luyện thành khí, gặp Hoả không xấu."
};
function concludeProfile(p, viewYearLunar) {
  const han = hanNam(p.lunarBirth.year, p.input.gender, viewYearLunar);
  const tot = [], xau = [], nen = [], khongNen = [];
  const hIdx = HANH.indexOf(p.hanhNapAm);
  tot.push({ text: `Mệnh ${p.napAm}`, why: `Hành ${p.hanhNapAm}; hợp màu ${p.mauHop.join("; ")} (hành sinh và cùng hành).` });
  for (const h of p.huongTot)
    tot.push({ text: `Hướng ${h.huong}: ${h.duNien}`, why: DU_NIEN_INFO[h.duNien].y });
  for (const h of p.huongXau)
    xau.push({ text: `Hướng ${h.huong}: ${h.duNien}`, why: DU_NIEN_INFO[h.duNien].y });
  nen.push({ text: `Cửa chính, bàn làm việc, đầu giường quay về ${p.huongTot.slice(0, 3).map((h) => h.huong).join(", ")}`, why: `Ba hướng Sinh Khí, Thiên Y, Diên Niên của cung ${p.cungPhi}.` });
  nen.push({ text: `Dùng màu ${MAU_HANH[mod(hIdx + 4, 5)]}`, why: `${HANH[mod(hIdx + 4, 5)]} sinh ${p.hanhNapAm} (tương sinh).` });
  khongNen.push({ text: `Đặt cửa chính, giường, bàn thờ về ${p.huongXau.find((h) => h.duNien === "Tuyệt Mệnh").huong}`, why: "Hướng Tuyệt Mệnh, xấu nhất với cung phi." });
  if (NGOAI_LE_NAP_AM[p.napAm])
    tot.push({ text: `Không kỵ màu ${p.mauKy}`, why: NGOAI_LE_NAP_AM[p.napAm] });
  else
    khongNen.push({ text: `Dùng nhiều màu ${p.mauKy}`, why: `${HANH[mod(hIdx + 3, 5)]} khắc ${p.hanhNapAm}.` });
  khongNen.push({ text: `Chọn ngày ${CHI[mod(p.chi + 6, 12)]} cho việc lớn`, why: `Chi ${CHI[mod(p.chi + 6, 12)]} xung tuổi ${CHI[p.chi]}.` });
  const hopChi = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((c) => isTamHop(c, p.chi) || isLucHop(c, p.chi)).map((c) => CHI[c]);
  nen.push({ text: `Ưu tiên ngày ${hopChi.join(", ")} cho việc lớn`, why: "Các chi tam hợp, lục hợp với tuổi." });
  const y = `năm ${han.yearName}`;
  let bad = 0;
  if (han.kimLau) {
    bad++;
    xau.push({ text: `${han.kimLau} (${y})`, why: `Tuổi mụ ${han.tuoiMu} chia 9 dư ${han.tuoiMu % 9}.` });
    khongNen.push({ text: "Đứng tên làm nhà" + (p.input.gender === "nu" ? ", cưới hỏi" : "") + ` trong ${y}`, why: han.kimLau });
  }
  if (han.hoangOc.xau) {
    bad++;
    xau.push({ text: `${han.hoangOc.name} (${y})`, why: "Cung xấu khi làm nhà." });
  } else
    tot.push({ text: `${han.hoangOc.name} (${y})`, why: "Cung Hoang Ốc tốt, thuận làm nhà." });
  if (han.tamTai) {
    bad++;
    xau.push({ text: `Tam Tai (${y})`, why: "Năm thuộc 3 năm Tam Tai của tuổi." });
    khongNen.push({ text: `Khởi sự việc lớn liên tục trong ${y}`, why: "Đang hạn Tam Tai." });
  }
  for (const tt of han.thaiTue) {
    bad++;
    xau.push({ text: `${tt} (${y})`, why: `Chi tuổi ${CHI[p.chi]} với chi năm.` });
  }
  if (han.saoHan.muc === "xau") {
    bad++;
    xau.push({ text: `Sao hạn ${han.saoHan.name}`, why: "Sao chiếu mệnh xấu theo Cửu Diệu." });
  } else if (han.saoHan.muc === "tot")
    tot.push({ text: `Sao hạn ${han.saoHan.name}`, why: "Sao chiếu mệnh tốt theo Cửu Diệu." });
  if (han.kimLau || han.hoangOc.xau || han.tamTai)
    nen.push({ text: `Nếu cần xây, sửa nhà trong ${y}: mượn tuổi`, why: "Nhờ người hợp tuổi, không phạm hạn đứng lễ động thổ, nhập trạch." });
  if (p.tuTru) {
    const e = Object.entries(p.tuTru.nguHanh).sort((a, b) => a[1] - b[1]);
    nen.push({ text: `Bổ sung hành ${e[0][0]} (yếu nhất trong Tứ trụ: ${e[0][1]})`, why: `Ước lượng đơn giản; hành mạnh nhất là ${e[4][0]} (${e[4][1]}). Cần chuyên gia xét vượng/nhược để chốt dụng thần.` });
  }
  const t = bad === 0 ? "tot" : bad <= 1 ? "kha" : bad <= 3 ? "trung" : "xau";
  const headline = `${p.input.name || "Người này"}: ${p.tuoi}, mệnh ${p.napAm}, cung ${p.cungPhi} (${p.nhom}). ${bad === 0 ? `Năm ${han.yearName} không phạm hạn lớn.` : `Năm ${han.yearName} có ${bad} điểm cần lưu ý${han.kimLau || han.hoangOc.xau ? ", không thuận làm nhà" : ""}.`}`;
  return { tone: t, headline, tot, xau, nen, khongNen, han };
}
function concludeHouse(deg, p, date) {
  const a = analyzeHouse(deg, p.cungPhi);
  const ys = annualFlyingStars(date.day, date.month, date.year), ms = monthlyFlyingStars(date.day, date.month, date.year);
  const yd = yearDirections(date.day, date.month, date.year);
  const tot = [], xau = [], nen = [], khongNen = [];
  (a.theoHuong.tot ? tot : xau).push({ text: `Hướng cửa ${a.huong} là ${a.theoHuong.duNien} với cung ${p.cungPhi}`, why: DU_NIEN_INFO[a.theoHuong.duNien].y + "." });
  (a.theoToa.hopMenh ? tot : xau).push({ text: `Theo toạ: nhà ${a.theoToa.trach} trạch (${a.theoToa.nhomTrach})`, why: `${a.theoToa.hopMenh ? "Cùng" : "Khác"} nhóm với ${p.nhom} (cách xét nâng cao).` });
  const doorStar = ys.grid[a.huong];
  ([1, 6, 8, 9, 4].includes(doorStar) ? tot : xau).push({ text: `Phi tinh năm tại cửa: sao ${doorStar} ${SAO_PHI[doorStar]}`, why: SAO_PHI_HOA_GIAI[doorStar] ?? "Sao tốt hoặc trung tính trong Vận 9." });
  for (const w of a.warnings)
    xau.push({ text: "Độ đo cần kiểm tra lại", why: w });
  if (!a.theoHuong.tot)
    nen.push({ text: "Hoá giải hướng cửa", why: `${a.theoHuong.hoaGiai}: đặt vật trang trí, màu của hành này ở sảnh/cửa.` });
  nen.push({ text: `Giường, bàn làm việc, bàn thờ quay về ${a.cungTot.slice(0, 3).map((c) => c.huong).join(", ")}`, why: "Sinh Khí, Thiên Y, Diên Niên của gia chủ." });
  nen.push({ text: `Bếp, nhà vệ sinh, kho đặt ở ${a.cungXau.map((c) => c.huong).join(", ")}`, why: 'Dùng việc ít quan trọng để "đè" các cung xấu; bếp toạ hung hướng cát.' });
  for (const [k, v] of Object.entries(ys.grid))
    if ([2, 5].includes(v)) {
      khongNen.push({ text: `Động thổ, khoan đục, đặt giường người già ở ${k}`, why: `Sao ${v} ${SAO_PHI[v]} năm nay. ${SAO_PHI_HOA_GIAI[v]}.` });
    }
  khongNen.push({ text: `Động thổ ở phương ${yd.thaiTue} (Thái Tuế), ${yd.tuePha} (Tuế Phá), ${yd.tamSat} (Tam Sát)`, why: `Thần sát phương vị của năm ${yd.yearChi}.` });
  khongNen.push({ text: `Ngồi quay lưng về ${yd.tamSat}`, why: "Tam Sát chỉ nên đối mặt, không tựa lưng." });
  const ok = (a.theoHuong.tot ? 1 : 0) + (a.theoToa.hopMenh ? 1 : 0);
  const t = a.warnings.length ? "trung" : ok === 2 ? "tot" : ok === 1 ? "kha" : "xau";
  const headline = `Nhà hướng ${a.huong} ${deg}° (sơn ${a.son}) ${a.theoHuong.tot ? "hợp" : "chưa hợp"} gia chủ cung ${p.cungPhi} theo hướng cửa${a.theoHuong.tot ? "" : ` (${a.theoHuong.duNien}, cần hoá giải)`}; ${a.theoToa.hopMenh === a.theoHuong.tot ? a.theoToa.hopMenh ? "cách xét toạ cũng hợp." : "cách xét toạ cũng không hợp." : a.theoToa.hopMenh ? "nhưng theo cách xét toạ thì hợp." : "nhưng theo cách xét toạ thì không hợp."}`;
  return { analysis: a, ys, ms, yd, conclusion: { tone: t, headline, tot, xau, nen, khongNen } };
}
function concludeCompat(a, b, w = { cp: 2, chi: 1, nh: 1, can: 1 }) {
  const cp = hopCungPhi(a.cungPhi, b.cungPhi);
  const chi = isTamHop(a.chi, b.chi) ? ["Tam hợp", 2, "cùng nhóm tam hợp"] : isLucHop(a.chi, b.chi) ? ["Lục hợp", 1.5, "cặp lục hợp"] : isXung(a.chi, b.chi) ? ["Lục xung", -2, "cặp đối xung"] : isHai(a.chi, b.chi) ? ["Lục hại", -1, "cặp lục hại"] : isHinh(a.chi, b.chi) ? ["Tương hình", -1, "thuộc nhóm hình"] : ["Bình thường", 0, "không hợp không xung"];
  const ha = HANH.indexOf(a.hanhNapAm), hb = HANH.indexOf(b.hanhNapAm);
  const rel = quanHeHanh(ha, hb);
  const nh = { dong: ["Đồng hành " + a.hanhNapAm, 0.5], sinh: [`${a.hanhNapAm} sinh ${b.hanhNapAm}`, 1], duoc_sinh: [`${b.hanhNapAm} sinh ${a.hanhNapAm}`, 1], khac: [`${a.hanhNapAm} khắc ${b.hanhNapAm}`, -1], bi_khac: [`${b.hanhNapAm} khắc ${a.hanhNapAm}`, -1] }[rel];
  const can = CAN_HOP[a.can] === b.can ? [`Can ${CAN[a.can]}–${CAN[b.can]} ngũ hợp`, 1] : isCanXung(a.can, b.can) ? [`Can ${CAN[a.can]}–${CAN[b.can]} tương xung`, -1] : ["Can bình thường", 0];
  const total = (cp.tot ? w.cp : -w.cp) + chi[1] * w.chi + nh[1] * w.nh + can[1] * w.can;
  const min = -w.cp - 2 * w.chi - w.nh - w.can, max = w.cp + 2 * w.chi + w.nh + w.can;
  const tot = [], xau = [], nen = [], khongNen = [];
  (cp.tot ? tot : xau).push({ text: `Cung phi ${a.cungPhi}–${b.cungPhi}: ${cp.duNien}`, why: cp.tot ? "Cùng nhóm Đông/Tây tứ mệnh." : "Khác nhóm Đông/Tây tứ mệnh." });
  if (chi[1] !== 0)
    (chi[1] > 0 ? tot : xau).push({ text: `Địa chi ${CHI[a.chi]}–${CHI[b.chi]}: ${chi[0]}`, why: `Hai chi ${chi[2]}.` });
  (nh[1] > 0 ? tot : nh[1] < 0 ? xau : tot).push({ text: `Nạp âm: ${nh[0]}`, why: `${a.napAm} và ${b.napAm}.` });
  if (can[1] !== 0)
    (can[1] > 0 ? tot : xau).push({ text: can[0], why: can[1] > 0 ? "Thiên can hợp." : "Thiên can xung." });
  if (total >= 2)
    nen.push({ text: "Giao việc chung, ngồi gần, đứng tên cùng nhau", why: "Tổng điểm hợp tốt." });
  else
    nen.push({ text: "Phân rõ vai trò, có người trung gian hợp cả hai", why: "Giảm va chạm khi điểm hợp thấp." });
  if (rel === "khac" || rel === "bi_khac")
    nen.push({ text: `Dùng màu, vật hành ${HANH[thongQuan(rel === "khac" ? ha : hb)]} trong không gian chung`, why: "Hành thông quan nối hai hành đang khắc nhau." });
  const tam = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((c) => isTamHop(c, a.chi) && isTamHop(c, b.chi)).map((c) => CHI[c]);
  if (chi[1] < 0 && tam.length)
    nen.push({ text: `Người trung gian tuổi ${tam.join(", ")}`, why: "Tam hợp với cả hai người." });
  if (chi[1] < 0)
    khongNen.push({ text: "Ngồi đối diện trực tiếp, cùng ký quyết định lớn vào ngày xung một trong hai tuổi", why: `${CHI[a.chi]}–${CHI[b.chi]}: ${chi[0]}.` });
  khongNen.push({ text: "Dùng kết quả để đánh giá, tuyển dụng hay loại bỏ ai", why: "Đây là gợi ý văn hoá, không phải nhận xét về con người." });
  const t = total >= 3 ? "tot" : total >= 1 ? "kha" : total >= -1 ? "trung" : "xau";
  const headline = `${a.input.name || "Người 1"} (${a.tuoi}) và ${b.input.name || "Người 2"} (${b.tuoi}): ${{ tot: "rất hợp", kha: "khá hợp", trung: "trung bình", xau: "dễ xung khắc" }[t]} (${total > 0 ? "+" : ""}${total} điểm, thang −7 đến +6,5).`;
  return { total, min, max, conclusion: { tone: t, headline, tot, xau, nen, khongNen } };
}
var LTP_Y = {
  "Đại An": "Yên ổn, mọi việc thuận; cầu tài, xuất hành đều tốt.",
  "Tốc Hỷ": "Tin vui đến nhanh; hợp gặp gỡ, giao dịch, xuất hành.",
  "Lưu Niên": "Việc dây dưa, chậm trễ; giấy tờ dễ vướng.",
  "Xích Khẩu": "Dễ cãi vã, thị phi; tránh đàm phán, tranh luận.",
  "Tiểu Cát": "May mắn nhỏ, có quý nhân; việc thường ngày thuận.",
  "Tuyệt Lộ": "Khó thành, dễ hỏng việc; nên tránh khởi sự."
};
function concludeHour(info, hChi, people = []) {
  const g = info.gio[hChi];
  const ltp = g.lyThuanPhong[0];
  const hcc = hourCanChi(info.canChi.day.can, hChi);
  const hg = mod(6 * hcc.can - 5 * hcc.chi, 60);
  const tot = [], xau = [], nen = [], khongNen = [];
  let delta = 0;
  if (g.hoangDao) {
    delta += 8;
    tot.push({ text: `Giờ hoàng đạo (${g.than})`, why: "Thần giờ tốt, thuận khởi sự." });
  } else {
    delta -= 6;
    xau.push({ text: `Giờ hắc đạo (${g.than})`, why: "Thần giờ xấu, việc lớn nên tránh." });
  }
  (ltp.tot ? tot : xau).push({ text: `${ltp.name} (Lý Thuần Phong)`, why: LTP_Y[ltp.name] ?? "" });
  delta += ltp.tot ? 5 : -5;
  const xungPeople = [];
  for (const p of people) {
    const who = p.input.name ? `${p.input.name} (${p.tuoi})` : p.tuoi;
    if (isXung(hChi, p.chi)) {
      delta -= 10;
      xungPeople.push(who);
      xau.push({ text: `Giờ xung tuổi ${who}`, why: `Chi giờ ${CHI[hChi]} xung chi tuổi ${CHI[p.chi]}.` });
    } else if (isTamHop(hChi, p.chi) || isLucHop(hChi, p.chi)) {
      delta += 3;
      tot.push({ text: `Giờ hợp tuổi ${who}`, why: `${CHI[hChi]} và ${CHI[p.chi]} ${isTamHop(hChi, p.chi) ? "tam hợp" : "lục hợp"}.` });
    }
  }
  const byActivity = ACT_KEYS.filter((a) => a !== "an_tang").map((a) => {
    const s = scoreDay(info, a, people);
    const score = Math.max(0, Math.min(100, s.score + delta));
    return { act: a, name: ACTIVITIES[a].name, score, blocked: s.blocked, s };
  }).sort((x, y) => y.score - x.score);
  for (const r of byActivity) {
    if (!r.blocked && r.score >= 65)
      nen.push({ text: r.name, why: `${r.score}/100 điểm trong giờ này.` });
    else if (r.blocked || r.score < 45) {
      const w = worst(r.s);
      khongNen.push({ text: r.name, why: r.blocked ? `Ngày bị loại (${w?.text ?? "ngày kỵ"}).` : `${r.score}/100 điểm; ${w ? "chủ yếu do " + w.text : "nhiều yếu tố xấu"}.` });
    }
  }
  const xungChi = mod(hChi + 6, 12);
  khongNen.push({ text: `Người tuổi ${CHI[xungChi]} khởi sự việc lớn trong giờ này`, why: `Giờ ${CHI[hChi]} xung tuổi ${CHI[xungChi]}.` });
  const general = Math.round(byActivity.reduce((x, y) => x + (y.blocked ? 25 : y.score), 0) / byActivity.length);
  const t = tone(general, info.ky.some((k) => k.hard));
  const hq = delta >= 8 ? "tốt" : delta >= 0 ? "khá" : delta >= -6 ? "trung bình" : "xấu";
  const act = { tot: "thuận làm việc quan trọng", kha: "làm được việc thường và vừa", trung: "chỉ nên làm việc nhỏ", xau: "nên tránh khởi sự" }[t];
  const dayGood = ["tot", "kha"].includes(tone(Math.round(byActivity.reduce((x, y) => x + (y.blocked ? 25 : y.s.score), 0) / byActivity.length)));
  const headline = `Giờ ${g.name} (${g.range}) bản thân là giờ ${hq} (${g.hoangDao ? "hoàng đạo" : "hắc đạo"}, ${ltp.name})` + `${(hq === "tốt" || hq === "khá") && !dayGood ? ", nhưng ngày không tốt" : (hq === "trung bình" || hq === "xấu") && dayGood ? ", dù ngày khá tốt" : ""}; tính cả ngày được ${general}/100 điểm: ${act}.`;
  return {
    gio: g,
    canChi: `${CAN[hcc.can]} ${CHI[hChi]}`,
    napAm: NAP_AM[Math.floor(hg / 2)],
    ltp: { ...ltp, y: LTP_Y[ltp.name] },
    xungTuoi: CHI[xungChi],
    xungPeople,
    delta,
    general,
    byActivity: byActivity.map(({ act, name, score, blocked }) => ({ act, name, score, blocked })),
    conclusion: { tone: t, headline, tot, xau, nen, khongNen }
  };
}
// src/hanDetail.ts
var BH_NAM = {
  "Huỳnh Tuyền": [18, 27, 36, 45, 54, 63, 72, 81, 89, 90, 98],
  "Tam Kheo": [11, 19, 20, 28, 37, 46, 55, 64, 73, 82, 91],
  "Ngũ Mộ": [12, 21, 29, 30, 38, 47, 56, 65, 74, 83, 92],
  "Thiên Tinh": [13, 22, 31, 39, 40, 48, 57, 66, 75, 84, 93],
  "Toán Tận": [14, 23, 32, 41, 49, 50, 58, 67, 76, 85, 94],
  "Thiên La": [15, 24, 33, 42, 51, 59, 60, 68, 77, 86, 95],
  "Địa Võng": [16, 25, 34, 43, 52, 61, 69, 70, 78, 87, 96],
  "Diêm Vương": [17, 26, 35, 44, 53, 62, 71, 79, 80, 88, 97]
};
var BH_NU = {
  "Huỳnh Tuyền": BH_NAM["Toán Tận"],
  "Tam Kheo": BH_NAM["Thiên Tinh"],
  "Ngũ Mộ": BH_NAM["Ngũ Mộ"],
  "Thiên Tinh": BH_NAM["Tam Kheo"],
  "Toán Tận": BH_NAM["Huỳnh Tuyền"],
  "Thiên La": BH_NAM["Diêm Vương"],
  "Địa Võng": BH_NAM["Địa Võng"],
  "Diêm Vương": BH_NAM["Thiên La"]
};
function batHan(tuoiMu, gender) {
  const T = gender === "nam" ? BH_NAM : BH_NU;
  for (const [k, v] of Object.entries(T))
    if (v.includes(tuoiMu))
      return k;
  return null;
}
var BAT_HAN_INFO = {
  "Huỳnh Tuyền": { muc: "nang", y: "Đại hạn về sức khoẻ: dễ ốm nặng, đau đầu, chóng mặt, kèm hao tài.", nen: "Khám sức khoẻ tổng quát đầu năm; hạn chế đi sông nước, buôn bán liên quan sông nước; không đứng ra bảo lãnh nợ cho người khác.", danGian: "Lễ chùa đầu năm cầu an, làm việc thiện." },
  "Toán Tận": { muc: "nang", y: "Đại hạn về tiền bạc: dễ mất của bất ngờ, trộm cắp, tai nạn khi đi xa, thua lỗ khi làm ăn chung; nam chịu nặng hơn.", nen: "Không mang nhiều tiền, đồ quý khi đi xa; kiểm tra kỹ trước khi góp vốn, cho vay; mua bảo hiểm tài sản, xe cộ.", danGian: "Lễ chùa đầu năm, phóng sinh, bố thí." },
  "Diêm Vương": { muc: "nang", y: "Hạn xấu: dễ nhận tin buồn từ xa, cần để ý sức khoẻ người lớn tuổi trong nhà; nặng với phụ nữ mang thai, người đang có bệnh.", nen: "Khám, chữa bệnh đúng phác đồ; hỏi thăm người thân ở xa thường xuyên; phụ nữ mang thai khám thai đều, tránh làm việc nặng.", danGian: "Lễ chùa cầu an cho cả nhà." },
  "Thiên La": { muc: "nang", y: "Hạn xấu về gia đạo: lo âu, vợ chồng dễ ghen tuông, cãi vã, có khi xa cách.", nen: "Giữ bình tĩnh, nhường nhịn khi bất đồng; dành thời gian cho gia đình; tránh quyết định lớn khi đang căng thẳng.", danGian: "Lễ chùa cầu gia đạo yên ổn." },
  "Địa Võng": { muc: "nang", y: "Hạn xấu về danh tiếng: dễ bị hiểu lầm, tai tiếng, vướng giấy tờ, kiện tụng.", nen: "Giữ lời nói, giấy tờ rõ ràng; hạn chế đi đêm, không cho người lạ ngủ nhờ; đọc kỹ hợp đồng trước khi ký.", danGian: "Lễ chùa đầu năm, giữ tâm an." },
  "Thiên Tinh": { muc: "nhe", y: "Hạn nhẹ: dễ ngộ độc thức ăn, thị phi, kiện cáo nhỏ; phụ nữ mang thai dễ té ngã.", nen: "Ăn uống sạch, chín; tránh trèo cao (nhất là phụ nữ mang thai); không tranh cãi nơi đông người.", danGian: "Thành tâm cầu an, chữa bệnh vẫn theo bác sĩ." },
  "Ngũ Mộ": { muc: "nhe", y: "Tiểu hạn về tiền: hao tài vì mua hàng kém chất lượng, bị lừa, cho người ngủ nhờ rồi mất đồ.", nen: "Mua hàng có nguồn gốc rõ ràng; cẩn thận đầu tư theo lời mời chào; không cho người lạ ngủ nhờ.", danGian: "Làm việc thiện, giữ tiết kiệm." },
  "Tam Kheo": { muc: "nhe", y: "Tiểu hạn về sức khoẻ: đau nhức tay chân, xương khớp, đau mắt, va chạm nhỏ.", nen: "Tránh nơi ẩm thấp; tập thể dục nhẹ cho xương khớp; tránh xô xát, chỗ đông người hỗn loạn.", danGian: "Lễ chùa cầu an." }
};
var SAO_INFO = {
  "La Hầu": { muc: "xau", y: 'Hung tinh, nam chịu nặng hơn nữ ("nam La Hầu"): khẩu thiệt, thị phi, kiện tụng, bệnh về máu, mắt, tai.', thang: [1, 7], nen: "Giữ lời nói, tránh tranh chấp; kiểm soát chi tiêu, không làm việc trái luật; khám sức khoẻ khi có dấu hiệu bất thường.", ngay: 8, huong: "Bắc", den: 9, baiVi: "đỏ" },
  "Kế Đô": { muc: "xau", y: 'Hung tinh, nữ chịu nặng hơn nam ("nữ Kế Đô"): buồn phiền, tai tiếng, hao tài, ốm đau.', thang: [3, 9], nen: "Khám sức khoẻ định kỳ; lùi quyết định tài chính lớn; hạn chế tranh cãi trong gia đình.", ngay: 18, huong: "Tây", den: 21, baiVi: "vàng cam" },
  "Thái Bạch": { muc: "xau", y: "Hung tinh về tiền bạc: hao tài vào việc không đáng, gặp tiểu nhân, kiện tụng, bệnh nội tạng.", thang: [2, 5, 8], nen: "Lập ngân sách, tránh vay mượn, đầu tư mạo hiểm; giữ giấy tờ tài chính rõ ràng.", ngay: 15, huong: "Tây", den: 8, baiVi: "trắng" },
  "Thổ Tú": { muc: "trung", y: "Sao trung bình: dễ gặp tiểu nhân, thị phi, gia đạo kém yên, đi xa không thuận.", thang: [4, 8], nen: "Giữ hoà khí trong nhà; hạn chế đi xa vào tháng cần để ý; không nghe lời đồn mà quyết vội.", ngay: 19, huong: "Tây", den: 5, baiVi: "vàng" },
  "Thuỷ Diệu": { muc: "trung", y: "Sao trung bình, có lộc: tài lộc, hỷ sự, nhưng kỵ sông nước; nữ cần giữ lời nói.", thang: [4, 8], nen: "Hạn chế đi sông, biển, bơi lội vào tháng cần để ý; nói năng cẩn trọng.", ngay: 21, huong: "Bắc", den: 7, baiVi: "đen" },
  "Vân Hán": { muc: "trung", y: "Sao trung bình: nóng nảy, dễ cãi vã, vướng giấy tờ, kiện tụng nhỏ.", thang: [2, 8], nen: "Kiềm chế nóng giận; giấy tờ, hợp đồng đọc kỹ; tránh tranh chấp không cần thiết.", ngay: 29, huong: "Nam", den: 15, baiVi: "đỏ" },
  "Thái Dương": { muc: "tot", y: "Cát tinh: công danh, tài lộc, được nâng đỡ; nam được lợi nhiều hơn, nữ cần giữ sức khoẻ, tránh nóng trong.", thang: [], thangTot: [6, 10], nen: "Tận dụng để xin việc, thăng tiến, ký kết, mở rộng làm ăn.", ngay: 27, huong: "Đông", den: 12, baiVi: "vàng" },
  "Thái Âm": { muc: "tot", y: "Cát tinh: danh lợi, hỷ sự, tin vui về tiền bạc; nữ nên giữ sức khoẻ vào tháng 9.", thang: [], thangTot: [9], nen: "Tận dụng để cầu tài, gặp gỡ, ký kết việc nhỏ và vừa.", ngay: 26, huong: "Tây", den: 7, baiVi: "vàng" },
  "Mộc Đức": { muc: "tot", y: "Cát tinh: hôn nhân, hỷ sự, công việc thuận; nên giữ gìn mắt và máu huyết.", thang: [], thangTot: [10, 12], nen: "Hợp cưới hỏi, khởi sự việc mới, học hành.", ngay: 25, huong: "Đông", den: 20, baiVi: "xanh" }
};
var TAM_TAI_THAN = {
  0: { than: "Địa Vong", ngay: 22, huong: "Bắc" },
  1: { than: "Địa Hình", ngay: 14, huong: "Đông Bắc" },
  2: { than: "Thiên Linh", ngay: 15, huong: "Đông Bắc" },
  3: { than: "Thiên Hình", ngay: 14, huong: "Đông" },
  4: { than: "Thiên Kiếp", ngay: 13, huong: "Đông Nam" },
  5: { than: "Hắc Sát", ngay: 11, huong: "Đông Nam" },
  6: { than: "Âm Mưu", ngay: 20, huong: "Nam" },
  7: { than: "Bạch Sát", ngay: 8, huong: "Tây Nam" },
  8: { than: "Nhân Hoàng", ngay: 8, huong: "Tây Nam" },
  9: { than: "Thiên Hoạ", ngay: 7, huong: "Tây" },
  10: { than: "Địa Tai", ngay: 6, huong: "Tây Bắc" },
  11: { than: "Địa Bại", ngay: 21, huong: "Tây Bắc" }
};
var TT_NAM = { 0: [2, 3, 4], 1: [11, 0, 1], 2: [8, 9, 10], 3: [5, 6, 7] };
var KL_Y = {
  "Kim Lâu Thân": "hại cho chính người đứng tên",
  "Kim Lâu Thê": "hại cho vợ, chồng",
  "Kim Lâu Tử": "hại cho con cái",
  "Kim Lâu Lục Súc": "hại cho vật nuôi, của cải, việc làm ăn"
};
var TT_Y = {
  "Trực Thái Tuế (năm tuổi)": ["nang", "Năm tuổi: hay có thay đổi bất ngờ, áp lực công việc, sức khoẻ."],
  "Xung Thái Tuế": ["nang", "Năm xung tuổi: nặng nhất trong các loại Thái Tuế, dễ biến động lớn (chuyển việc, chuyển nhà, đi xa, sức khoẻ)."],
  "Hình Thái Tuế": ["nhe", "Dễ vướng thị phi, giấy tờ, mâu thuẫn người thân."],
  "Hại Thái Tuế": ["nhe", "Dễ gặp tiểu nhân, hiểu lầm, bị người khác gây khó."],
  "Phá Thái Tuế": ["nhe", "Kế hoạch dễ đổ vỡ giữa chừng, hao tài."]
};
function hanChiTiet(birthLunarYear, gender, year) {
  const h = hanNam(birthLunarYear, gender, year);
  const bChi = ((birthLunarYear - 4) % 12 + 12) % 12, yChi = ((year - 4) % 12 + 12) % 12;
  const items = [], khongPham = [];
  const si = SAO_INFO[h.saoHan.name];
  const saoMuc = si.muc === "xau" ? "nang" : si.muc === "trung" ? "nhe" : "tot";
  const nangGioi = h.saoHan.name === "La Hầu" && gender === "nam" || h.saoHan.name === "Kế Đô" && gender === "nu";
  items.push({
    key: "sao",
    ten: `Sao ${h.saoHan.name}`,
    loai: "sao chiếu mệnh",
    muc: saoMuc,
    y: si.y + (nangGioi ? " Năm nay sao này chiếu đúng giới chịu nặng hơn." : "") + (si.thang.length ? ` Tháng cần để ý: ${si.thang.map((m) => "tháng " + m).join(", ")} âm lịch.` : si.thangTot ? ` Tháng thuận: ${si.thangTot.map((m) => "tháng " + m).join(", ")} âm lịch.` : ""),
    nen: si.nen,
    danGian: `Dâng sao ngày ${si.ngay} âm lịch hằng tháng (hoặc tháng Giêng), khoảng 19–23 giờ, quay mặt hướng ${si.huong}, thắp ${si.den} ngọn đèn hoặc nến, bài vị màu ${si.baiVi}.`
  });
  const bh = batHan(h.tuoiMu, gender);
  if (bh) {
    const b = BAT_HAN_INFO[bh];
    items.push({ key: "bathan", ten: `Hạn ${bh}`, loai: "bát hạn", muc: b.muc, y: b.y, nen: b.nen, danGian: b.danGian });
  }
  if (h.tamTai) {
    const ys = TT_NAM[bChi % 4], th = ys.indexOf(yChi) + 1, tt = TAM_TAI_THAN[yChi];
    const nextOk = year + (3 - th) + 1;
    items.push({
      key: "tamtai",
      ten: "Tam Tai",
      loai: `năm thứ ${th}/3 (${ys.map((c) => CHI[c]).join(" – ")})`,
      muc: "nang",
      y: `Ba năm liên tiếp dễ gặp trắc trở; năm ${CHI[yChi]} là năm thứ ${th}.${th === 2 ? " Nhiều nơi coi năm giữa là năm nặng nhất." : th === 3 ? " Năm cuối: tránh kết thúc việc quan trọng đúng năm này." : ""} Dân gian kiêng làm nhà, cưới hỏi, mở công ty.`,
      nen: `Việc lớn nên hoãn sang năm ${nextOk}; nếu buộc phải làm thì mượn tuổi người khác đứng tên và chọn kỹ ngày giờ. Cẩn thận khi đi đường, đầu tư.`,
      danGian: `Năm ${CHI[yChi]} thần Tam Tai là ông ${tt.than}: cúng giải ngày ${tt.ngay} âm lịch hằng tháng, lạy về hướng ${tt.huong}.`
    });
  } else
    khongPham.push("Tam Tai");
  if (h.thaiTue.length) {
    const nang = h.thaiTue.some((t) => TT_Y[t]?.[0] === "nang");
    items.push({
      key: "thaitue",
      ten: h.thaiTue.map((t) => t.replace(" (năm tuổi)", "")).join(", "),
      loai: "Thái Tuế",
      muc: nang ? "nang" : "nhe",
      y: h.thaiTue.map((t) => TT_Y[t]?.[1] ?? "").join(" "),
      nen: "Giữ ổn định, tránh thay đổi lớn khi chưa chuẩn bị kỹ; không động thổ, sửa nhà ở phương của năm.",
      danGian: "Cúng Thái Tuế đầu năm (rằm tháng Giêng hoặc lễ chùa), không ngồi quay lưng về phương năm."
    });
  } else
    khongPham.push("Thái Tuế");
  if (h.kimLau)
    items.push({
      key: "kimlau",
      ten: h.kimLau,
      loai: `tuổi mụ ${h.tuoiMu} chia 9 dư ${h.tuoiMu % 9}`,
      muc: "nhe",
      y: `Chỉ xét khi làm nhà${gender === "nu" ? " và khi cưới (theo tuổi cô dâu)" : ""}: ${KL_Y[h.kimLau]}.`,
      nen: `Làm nhà thì mượn tuổi người không phạm đứng tên; sửa chữa nhỏ không ảnh hưởng.${gender === "nu" ? " Cưới hỏi nhiều nơi chọn năm khác hoặc chọn ngày giờ đại lợi cho cô dâu." : ""}`,
      danGian: "Người được mượn tuổi làm lễ động thổ thay; gia chủ tránh mặt lúc động thổ."
    });
  else
    khongPham.push("Kim Lâu");
  if (h.hoangOc.xau)
    items.push({
      key: "hoangoc",
      ten: `Hoang Ốc: ${h.hoangOc.name}`,
      loai: "chỉ xét khi làm nhà",
      muc: "nhe",
      y: "Cung Hoang Ốc xấu: làm nhà năm này dễ không yên.",
      nen: "Dời việc xây sang năm cung tốt, hoặc mượn tuổi người khác đứng tên.",
      danGian: "Người được mượn tuổi đứng ra làm lễ động thổ, cất nóc."
    });
  else
    khongPham.push(`Hoang Ốc (${h.hoangOc.name}, tốt)`);
  const dem = { nang: items.filter((x) => x.muc === "nang").length, nhe: items.filter((x) => x.muc === "nhe").length, ok: items.filter((x) => x.muc === "tot").length + khongPham.length };
  const tone = dem.nang >= 2 ? "xau" : dem.nang === 1 ? "trung" : dem.nhe ? "kha" : "tot";
  const headline = { xau: "Năm cần cẩn trọng, không nên khởi sự lớn", trung: "Năm có hạn, việc lớn nên chọn kỹ thời điểm", kha: "Năm tương đối thuận, có vài điểm cần để ý", tot: "Năm thuận, không phạm hạn đáng kể" }[tone];
  const thang = [];
  for (const m of si.thang)
    thang.push({ m, kind: si.muc === "xau" ? "xau" : "chuY", why: `Sao ${h.saoHan.name}` });
  for (const m of si.thangTot ?? [])
    thang.push({ m, kind: h.saoHan.name === "Thái Âm" && gender === "nu" ? "chuY" : "tot", why: `Sao ${h.saoHan.name}` });
  return { year, yearName: h.yearName, tuoiMu: h.tuoiMu, tone, headline, dem, items, khongPham, thang, batHan: bh, sao: h.saoHan.name };
}

// src/explain.ts
var THAM_KHAO = "Đây là quan niệm dân gian, nên dùng để tham khảo khi cân nhắc, không thay cho lời khuyên chuyên môn.";
var CAN_Y = [
  "Giáp (Mộc dương): hình tượng cây đại thụ. Thẳng thắn, có chí vươn lên, thích làm người dẫn đầu; nhược điểm là cứng, khó uốn.",
  "Ất (Mộc âm): hình tượng cây cỏ, dây leo, hoa. Mềm mỏng, khéo léo, biết dựa thế mà lên; nhược điểm là dễ phụ thuộc.",
  "Bính (Hoả dương): hình tượng mặt trời. Nhiệt tình, hào phóng, thích được chú ý; nhược điểm là nóng vội.",
  "Đinh (Hoả âm): hình tượng ngọn đèn, ngọn nến. Tinh tế, chu đáo, sâu sắc; nhược điểm là hay lo nghĩ.",
  "Mậu (Thổ dương): hình tượng núi, đất lớn. Vững vàng, đáng tin, bao dung; nhược điểm là chậm thay đổi.",
  "Kỷ (Thổ âm): hình tượng đất ruộng vườn. Chăm chỉ, thực tế, biết nuôi dưỡng người khác; nhược điểm là hay ôm việc.",
  "Canh (Kim dương): hình tượng sắt thép, binh khí. Quyết đoán, trọng nghĩa, mạnh mẽ; nhược điểm là cứng rắn, dễ va chạm.",
  "Tân (Kim âm): hình tượng vàng bạc, trang sức. Tinh tế, có thẩm mỹ, trọng thể diện; nhược điểm là nhạy cảm, dễ tự ái.",
  "Nhâm (Thuỷ dương): hình tượng sông lớn, biển. Thông minh, phóng khoáng, thích di chuyển; nhược điểm là khó giữ ổn định.",
  "Quý (Thuỷ âm): hình tượng mưa, sương. Kín đáo, trực giác tốt, kiên nhẫn; nhược điểm là hay giữ trong lòng."
];
var CHI_Y = [
  "Tý (Chuột): lanh lợi, nhạy bén, biết tích luỹ.",
  "Sửu (Trâu): cần cù, bền bỉ, đáng tin.",
  "Dần (Hổ): dũng cảm, tự tin, thích dẫn dắt.",
  "Mão (Mèo): hoà nhã, khéo léo, chuộng sự êm ấm.",
  "Thìn (Rồng): có khí chất, tham vọng, nhiều năng lượng.",
  "Tỵ (Rắn): sâu sắc, điềm tĩnh, có tầm nhìn.",
  "Ngọ (Ngựa): năng động, thẳng thắn, thích tự do.",
  "Mùi (Dê): hiền hoà, giàu cảm xúc, có khiếu nghệ thuật.",
  "Thân (Khỉ): thông minh, linh hoạt, nhiều sáng kiến.",
  "Dậu (Gà): chỉn chu, đúng giờ, có tổ chức.",
  "Tuất (Chó): trung thành, chính trực, có trách nhiệm.",
  "Hợi (Lợn): thật thà, rộng lượng, được hưởng phúc."
];
var NAP_AM_Y = {
  "Hải Trung Kim": "Vàng dưới đáy biển: có giá trị nhưng ẩn mình, cần thời cơ và người phát hiện mới toả sáng.",
  "Lư Trung Hoả": "Lửa trong lò: nhiệt huyết, bền bỉ, cần “củi” (Mộc) nuôi dưỡng; hợp việc rèn luyện, chế tác.",
  "Đại Lâm Mộc": "Gỗ rừng già: vững chãi, che chở được nhiều người; hợp vai trò trụ cột.",
  "Lộ Bàng Thổ": "Đất ven đường: chăm chỉ, bao dung, gánh vác; cần nước (Thuỷ) để màu mỡ.",
  "Kiếm Phong Kim": "Vàng mũi kiếm: sắc bén, quyết đoán; kim loại phải qua lửa tôi luyện mới thành kiếm, nên không sợ Hoả.",
  "Sơn Đầu Hoả": "Lửa trên đỉnh núi: rực rỡ, phóng khoáng, dễ được nhiều người biết đến.",
  "Giản Hạ Thuỷ": "Nước khe suối: trong trẻo, mềm mại, linh hoạt; thích môi trường yên tĩnh.",
  "Thành Đầu Thổ": "Đất trên tường thành: vững chắc, có tinh thần bảo vệ, trọng kỷ luật.",
  "Bạch Lạp Kim": "Vàng chân đèn (kim loại còn non): tinh tế, cần mài giũa và thời gian để thành tài.",
  "Dương Liễu Mộc": "Gỗ cây dương liễu: mềm mại, uyển chuyển, nhạy cảm, giàu cảm xúc.",
  "Tuyền Trung Thuỷ": "Nước giữa giếng: sâu lắng, kín đáo, bền bỉ, nuôi dưỡng người xung quanh.",
  "Ốc Thượng Thổ": "Đất trên mái nhà (ngói): che chở gia đình, chu toàn, trách nhiệm.",
  "Tích Lịch Hoả": "Lửa sấm sét: mạnh mẽ, bộc phát, quyết liệt; hợp việc cần tốc độ.",
  "Tùng Bách Mộc": "Gỗ tùng bách: kiên cường, chịu được khó khăn, trọng khí tiết.",
  "Trường Lưu Thuỷ": "Nước chảy dài: bền bỉ, kiên trì, đi đường dài.",
  "Sa Trung Kim": "Vàng lẫn trong cát: cần kiên nhẫn đãi lọc; cần lửa để nung chảy thành hình, nên không sợ Hoả.",
  "Sơn Hạ Hoả": "Lửa dưới chân núi: ấm áp, kín đáo, âm thầm đóng góp.",
  "Bình Địa Mộc": "Cây đồng bằng: giản dị, dễ hoà hợp, phát triển đều.",
  "Bích Thượng Thổ": "Đất trên vách: chắc chắn, nguyên tắc, cần chỗ dựa vững.",
  "Kim Bạch Kim": "Vàng lá, bạch kim: sáng giá, trọng danh dự, có tài quản lý.",
  "Phú Đăng Hoả": "Lửa đèn dầu: soi sáng, tận tuỵ, hợp nghề dạy dỗ, phục vụ.",
  "Thiên Hà Thuỷ": "Nước sông trời (mưa): bao dung, rộng rãi, đem lợi cho nhiều người.",
  "Đại Trạch Thổ": "Đất đầm lớn: phúc hậu, rộng lượng, giữ được của.",
  "Thoa Xuyến Kim": "Vàng trang sức: duyên dáng, tinh tế, có thẩm mỹ.",
  "Tang Đố Mộc": "Gỗ cây dâu: cần mẫn, hữu ích, làm nhiều được nhiều.",
  "Đại Khê Thuỷ": "Nước khe lớn: mạnh mẽ, xông xáo, thích thử thách.",
  "Sa Trung Thổ": "Đất pha cát: linh hoạt, dễ thích nghi, cần được vun đắp.",
  "Thiên Thượng Hoả": "Lửa trên trời (ánh mặt trời): rực rỡ, độ lượng, có sức ảnh hưởng.",
  "Thạch Lựu Mộc": "Gỗ cây thạch lựu: cứng cỏi, sung túc, sống tình cảm.",
  "Đại Hải Thuỷ": "Nước biển lớn: bao la, nhiều hoài bão, chứa được nhiều thứ."
};
var CUNG_HANH = { Khảm: 4, Khôn: 2, Chấn: 0, Tốn: 0, Càn: 3, Đoài: 3, Cấn: 2, Ly: 1 };
var DU_NIEN_EX = {
  "Sinh Khí": "Hướng tốt nhất cho tiền bạc, công danh, sinh khí dồi dào. Ưu tiên cho cửa chính, hướng ngồi bàn làm việc, quầy thu ngân.",
  "Thiên Y": "Hướng sức khoẻ, gặp thầy gặp thuốc, có quý nhân giúp. Hợp cho phòng ngủ, đầu giường, người ốm nên nằm quay về đây.",
  "Diên Niên": "Hướng hoà khí, tình cảm vợ chồng, quan hệ đối tác bền. Hợp cho phòng khách, bàn tiếp khách, giường vợ chồng.",
  "Phục Vị": "Hướng bình yên, giữ ổn định tinh thần, học hành tập trung. Hợp cho bàn học, bàn thờ, phòng làm việc riêng.",
  "Hoạ Hại": "Hung nhẹ nhất: thị phi vặt, thất thoát nhỏ. Hợp để đặt nhà vệ sinh, kho; tránh để cửa chính, giường.",
  "Lục Sát": "Hung: kiện tụng, rắc rối tình cảm, tai nạn nhỏ. Hợp để đặt nhà vệ sinh, nhà tắm; tránh giường ngủ.",
  "Ngũ Quỷ": "Hung: hao tài, hoả hoạn, tiểu nhân, mất trộm. Hợp để đặt bếp (toạ hung hướng cát), kho; tránh cửa chính.",
  "Tuyệt Mệnh": "Hung nặng nhất: bệnh nặng, đổ vỡ, tổn thất lớn. Chỉ nên đặt nhà vệ sinh, kho; tuyệt đối tránh cửa chính, giường, bàn thờ."
};
var SO_HA_DO = ["3, 8", "2, 7", "5, 0", "4, 9", "1, 6"];
var NGHE_HANH = [
  "giáo dục, xuất bản, giấy, gỗ, nội thất, nông lâm nghiệp, dược thảo, thời trang vải sợi, thiết kế",
  "điện, năng lượng, nhà hàng ăn uống, truyền thông, quảng cáo, mỹ phẩm, làm đẹp, công nghệ, sân khấu",
  "bất động sản, xây dựng, vật liệu, gốm sứ, nông nghiệp, bảo hiểm, tư vấn, quản lý hành chính",
  "tài chính ngân hàng, kế toán, cơ khí, kim hoàn, ô tô xe máy, luật, an ninh quốc phòng, thiết bị máy móc",
  "vận tải, logistics, du lịch, thương mại xuất nhập khẩu, thuỷ sản, đồ uống, dịch vụ, nghiên cứu"
];
var DA_HANH = [
  "xanh lục (ngọc bích, thạch anh xanh, gỗ)",
  "đỏ, hồng, tím (thạch anh hồng, thạch anh tím, ruby)",
  "vàng, nâu (thạch anh vàng, mắt hổ, đá gốm)",
  "trắng, ánh kim (thạch anh trắng, ngọc trai, kim loại)",
  "đen, xanh dương (obsidian, aquamarine, thuỷ tinh)"
];
var HOANG_OC_Y = {
  "Nhất Cát": ["tot", "Cung Nhất Cát: làm nhà được an cư, mọi việc yên ổn."],
  "Nhì Nghi": ["tot", "Cung Nhì Nghi: làm nhà thuận, làm ăn phát đạt."],
  "Tam Địa Sát": ["xau", "Cung Tam Địa Sát: làm nhà dễ gặp ốm đau, bệnh tật."],
  "Tứ Tấn Tài": ["tot", "Cung Tứ Tấn Tài: làm nhà tiền của vào, thuận lợi."],
  "Ngũ Thọ Tử": ["xau", "Cung Ngũ Thọ Tử: làm nhà dễ gặp chia ly, tang sự trong nhà."],
  "Lục Hoang Ốc": ["xau", "Cung Lục Hoang Ốc: làm nhà khó thành, làm ăn sa sút, nhà dễ bỏ hoang."]
};
var KIM_LAU_Y = {
  "Kim Lâu Thân": "Hại cho chính bản thân người đứng tên (sức khoẻ, công việc).",
  "Kim Lâu Thê": "Hại cho vợ hoặc chồng của người đứng tên.",
  "Kim Lâu Tử": "Hại cho con cái.",
  "Kim Lâu Lục Súc": "Hại cho vật nuôi, của cải, việc làm ăn trong nhà."
};
var THAI_TUE_Y = {
  "Trực Thái Tuế (năm tuổi)": "Năm trùng tuổi (năm tuổi). Hay có thay đổi bất ngờ, áp lực; nên giữ ổn định, tránh quyết định vội.",
  "Xung Thái Tuế": "Chi năm đối xung chi tuổi: nặng nhất trong các loại phạm Thái Tuế. Dễ biến động lớn: chuyển việc, chuyển nhà, đi xa, sức khoẻ.",
  "Hình Thái Tuế": "Chi năm hình chi tuổi: dễ vướng thị phi, giấy tờ, kiện tụng, mâu thuẫn người thân.",
  "Hại Thái Tuế": "Chi năm hại chi tuổi: dễ gặp tiểu nhân, hiểu lầm, bị người khác gây khó.",
  "Phá Thái Tuế": "Chi năm phá chi tuổi: kế hoạch dễ đổ vỡ giữa chừng, hao tài."
};
var SAO_Y = {
  "La Hầu": { y: "Hung tinh, kỵ nam hơn nữ: dễ gặp khẩu thiệt, thị phi, kiện tụng, phiền muộn.", thang: "tháng Giêng và tháng 7 âm lịch", cung: 8 },
  "Kế Đô": { y: "Hung tinh, kỵ nữ hơn nam: dễ buồn phiền, tai tiếng, hao tài, đau ốm.", thang: "tháng 3 và tháng 9 âm lịch", cung: 18 },
  "Thái Bạch": { y: "Hung tinh về tiền bạc: dễ hao tài, gặp tiểu nhân, kiện tụng.", thang: "tháng 2, 5 và 8 âm lịch", cung: 15 },
  "Thổ Tú": { y: "Sao trung bình: dễ gặp tiểu nhân, thị phi, đi xa không thuận, chăn nuôi kém.", thang: "tháng 4 và tháng 8 âm lịch", cung: 19 },
  "Thuỷ Diệu": { y: "Sao trung bình: có lộc nhưng kỵ sông nước, đi xa; nữ cần cẩn trọng lời nói.", thang: "tháng 4 và tháng 8 âm lịch", cung: 21 },
  "Vân Hán": { y: "Sao trung bình: dễ khẩu thiệt, giấy tờ, kiện tụng nhỏ; nam cần cẩn thận hơn.", thang: "tháng 2 và tháng 8 âm lịch", cung: 29 },
  "Thái Dương": { y: "Cát tinh, tốt cho nam: công danh, tài lộc, được nâng đỡ.", thang: "tháng 6 và tháng 10 âm lịch tốt nhất", cung: 27 },
  "Thái Âm": { y: "Cát tinh: danh lợi, hỷ sự, tin vui về tiền bạc; nữ nên giữ sức khoẻ vào tháng 9.", thang: "tháng 9 âm lịch", cung: 26 },
  "Mộc Đức": { y: "Cát tinh: hôn nhân, hỷ sự, công việc thuận; nên giữ gìn mắt và máu huyết.", thang: "tháng 10 và tháng 12 âm lịch", cung: 25 }
};
var THAP_THAN_Y = {
  "Tỷ Kiên": "Anh em, bạn bè ngang hàng: tự lập, ý chí mạnh, có người cùng chí hướng.",
  "Kiếp Tài": "Cạnh tranh: dễ có người tranh phần, hao tài vì người khác; bù lại gan dạ.",
  "Thực Thần": "Tài năng, hưởng thụ, phúc lộc ăn uống; với nữ còn chỉ con cái.",
  "Thương Quan": "Sáng tạo, nói thẳng, giỏi biểu đạt; dễ va chạm cấp trên.",
  "Chính Tài": "Tiền lương, tài sản ổn định, tính tiết kiệm; với nam còn chỉ vợ.",
  "Thiên Tài": "Tiền bất ngờ, kinh doanh, hào phóng; còn chỉ cha.",
  "Chính Quan": "Địa vị, danh tiếng, kỷ luật; với nữ còn chỉ chồng.",
  "Thất Sát": "Áp lực, thử thách, quyền lực; người mạnh mẽ, dám làm.",
  "Chính Ấn": "Học vấn, bằng cấp, quý nhân che chở; còn chỉ mẹ.",
  "Thiên Ấn": "Học thuật riêng, trực giác, tôn giáo, nghề đặc thù."
};
var MAU_TOT = (h) => `${MAU_HANH[mod(h + 4, 5)]} (${HANH[mod(h + 4, 5)]} sinh ${HANH[h]}) và ${MAU_HANH[h]} (cùng hành ${HANH[h]})`;
var ALL12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
var chiList = (f) => ALL12.filter(f).map((c) => CHI[c]);
function tuoiHop(p, purpose, range = 12, top = 6) {
  const y0 = p.lunarBirth.year;
  const g = purpose === "hon_nhan" ? p.input.gender === "nam" ? "nu" : "nam" : p.input.gender;
  const res = [];
  for (let y = y0 - range;y <= y0 + range; y++) {
    const o = buildProfile({ gender: g, birth: { day: 1, month: 7, year: y } });
    const c = concludeCompat(p, o);
    const cp = c.conclusion.tot.concat(c.conclusion.xau).find((i) => i.text.startsWith("Cung phi"));
    const total = purpose === "lam_an" && cp ? c.total - (c.conclusion.tot.includes(cp) ? 2 : -2) : c.total;
    const why = c.conclusion.tot.concat(c.conclusion.xau).filter((i) => purpose === "hon_nhan" || !i.text.startsWith("Cung phi")).map((i) => i.text);
    res.push({ year: y, tuoi: o.tuoi, total, why });
  }
  return res.sort((a, b) => b.total - a.total || Math.abs(a.year - y0) - Math.abs(b.year - y0)).slice(0, top);
}
function explainProfile(p, viewYearLunar, yearsAhead = 10) {
  const h = HANH.indexOf(p.hanhNapAm);
  const out = [];
  const ch = CUNG_HANH[p.cungPhi];
  const relCung = quanHeHanh(ch, h);
  out.push({
    id: "ban-menh",
    title: "Bản mệnh",
    color: "jade",
    intro: "Những thông tin gốc, cố định theo năm sinh. Bấm từng dòng để xem giải thích.",
    items: [
      { label: "Tuổi can chi", value: p.tuoi, body: [
        `Năm sinh âm lịch ${p.lunarBirth.year} là năm ${p.tuoi}: thiên can ${CAN[p.can]}, địa chi ${CHI[p.chi]}.${p.input.yearOnly ? " (Chỉ nhập năm sinh nên app hiểu đây là năm âm lịch; không có phần Tứ trụ.)" : ""}`,
        CAN_Y[p.can],
        CHI_Y[p.chi],
        "Tuổi tính theo năm âm lịch: người sinh trước Tết âm lịch thuộc tuổi của năm trước."
      ] },
      { label: "Mệnh (nạp âm)", value: `${p.napAm} · ${p.hanhNapAm}`, body: [
        NAP_AM_Y[p.napAm] ?? "",
        `Mệnh nạp âm thuộc hành ${p.hanhNapAm}. Đây là “mệnh” người ta hay hỏi (“mệnh Kim”, “mệnh Hoả”), dùng để chọn màu sắc, con số, xem hợp tuổi, chọn nghề.`,
        `Hành sinh ra mệnh: ${HANH[mod(h + 4, 5)]} (tốt, được nâng đỡ). Cùng hành: ${p.hanhNapAm} (tốt, tương trợ). Mệnh sinh ra: ${HANH[mod(h + 1, 5)]} (mình phải cho đi, hao sức). Mệnh khắc: ${HANH[mod(h + 2, 5)]} (mình chế ngự được, vất vả). Khắc mệnh: ${HANH[mod(h + 3, 5)]} (xấu, nên tránh).`,
        ...NGOAI_LE_NAP_AM[p.napAm] ? [`Ngoại lệ: ${NGOAI_LE_NAP_AM[p.napAm]}`] : []
      ] },
      { label: "Cung phi (cung mệnh)", value: `${p.cungPhi} · ${p.nhom}`, body: [
        `Cung phi ${p.cungPhi} (quẻ ${p.cungPhi}, hành ${HANH[ch]}, gốc ở hướng ${CUNG_HUONG[p.cungPhi]}). Cung phi tính theo năm sinh và giới tính, nên anh chị em sinh cùng năm khác giới có cung khác nhau.`,
        `Cung phi dùng cho Bát Trạch: chọn hướng nhà, cửa, giường, bàn làm việc, bếp. Cung phi khác mệnh nạp âm: mệnh dùng chọn màu, số, xem hợp tuổi; cung phi dùng chọn hướng. Người này mệnh ${p.hanhNapAm}, cung phi hành ${HANH[ch]}.`,
        `${p.nhom}: ${p.nhom === "Đông tứ mệnh" ? "các cung Khảm, Ly, Chấn, Tốn; hợp nhà toạ Bắc, Nam, Đông, Đông Nam" : "các cung Càn, Khôn, Cấn, Đoài; hợp nhà toạ Tây Bắc, Tây Nam, Đông Bắc, Tây"}. Vợ chồng cùng nhóm dễ chọn được hướng nhà hợp cả hai.`,
        relCung === "dong" ? `Hành cung phi (${HANH[ch]}) cùng hành với mệnh: hai lớp hài hoà.` : relCung === "duoc_sinh" ? `Mệnh ${p.hanhNapAm} sinh hành cung phi ${HANH[ch]}: vẫn hài hoà, chọn màu ưu tiên theo mệnh.` : `Hành cung phi (${HANH[ch]}) và mệnh (${p.hanhNapAm}): ${{ sinh: `${HANH[ch]} sinh ${p.hanhNapAm}, tốt`, khac: `${HANH[ch]} khắc ${p.hanhNapAm}, chọn màu nên ưu tiên theo mệnh`, bi_khac: `${p.hanhNapAm} khắc ${HANH[ch]}, chọn màu nên ưu tiên theo mệnh` }[relCung]}.`
      ] }
    ]
  });
  out.push({
    id: "huong",
    title: "Hướng hợp và hướng kỵ",
    color: "blue",
    intro: `Theo Bát Trạch cho cung ${p.cungPhi}. Xét theo hướng nhìn ra (hướng cửa, hướng mặt khi ngồi). Bấm từng hướng để xem nên đặt gì.`,
    items: [...p.huongTot, ...p.huongXau].map((x) => {
      const good = p.huongTot.includes(x);
      const d = x.duNien;
      return { label: x.huong, value: `${x.duNien} · ${DU_NIEN_INFO[d].y}`, tone: good ? d === "Sinh Khí" ? "tot" : "kha" : d === "Tuyệt Mệnh" || d === "Ngũ Quỷ" ? "xau" : "trung", body: [
        DU_NIEN_EX[d],
        `Sao chủ: ${DU_NIEN_INFO[d].sao} (hành ${HANH[DU_NIEN_INFO[d].hanh]}).`,
        good ? "Cách tận dụng: quay cửa chính, mặt bàn làm việc, đầu giường về hướng này; giữ khu vực này sáng sủa, sạch sẽ." : `Nếu cửa hoặc giường đã lỡ quay về hướng này: ${hoaGiaiDuNien(d)} (dùng màu, vật phẩm của hành đó), hoặc đổi hướng ngồi, hướng giường sang hướng tốt.`
      ] };
    })
  });
  const hs = mod(h + 4, 5);
  out.push({
    id: "mau-so",
    title: "Màu sắc, con số, nghề nghiệp",
    color: "gold",
    intro: "Theo ngũ hành của mệnh nạp âm: ưu tiên hành sinh ra mệnh và hành cùng mệnh.",
    items: [
      { label: "Màu hợp", value: p.mauHop.join("; "), tone: "tot", body: [
        `Hợp nhất: ${MAU_TOT(h)}.`,
        `Dùng cho quần áo, xe, ốp điện thoại, ví, sơn tường phòng riêng. Màu của hành ${HANH[mod(h + 2, 5)]} (${MAU_HANH[mod(h + 2, 5)]}) là hành mệnh khắc được: dùng được nhưng không nên làm màu chủ đạo.`
      ] },
      { label: "Màu kỵ", value: p.mauKy, tone: NGOAI_LE_NAP_AM[p.napAm] ? "trung" : "xau", body: [
        NGOAI_LE_NAP_AM[p.napAm] ? `Thông thường ${HANH[mod(h + 3, 5)]} khắc ${p.hanhNapAm} nên kỵ màu ${p.mauKy}. ${NGOAI_LE_NAP_AM[p.napAm]}` : `${HANH[mod(h + 3, 5)]} khắc ${p.hanhNapAm}, nên hạn chế dùng ${p.mauKy} làm màu chính.`,
        `Màu của hành ${HANH[mod(h + 1, 5)]} (${MAU_HANH[mod(h + 1, 5)]}) làm mệnh hao sức (mình sinh nó), dùng vừa phải.`,
        `Nếu buộc phải dùng màu kỵ (đồng phục, xe công ty…): thêm chi tiết màu ${MAU_HANH[h]} hoặc ${MAU_HANH[hs]} để cân bằng.`
      ] },
      { label: "Con số may mắn", value: `${SO_HA_DO[h]}, ${SO_HA_DO[hs]}`, tone: "tot", body: [
        `Theo Hà Đồ: số của hành ${p.hanhNapAm} là ${SO_HA_DO[h]}, số của hành sinh ra mệnh (${HANH[hs]}) là ${SO_HA_DO[hs]}.`,
        `Số nên hạn chế: ${SO_HA_DO[mod(h + 3, 5)]} (thuộc hành ${HANH[mod(h + 3, 5)]}, khắc mệnh).`,
        "Dùng khi chọn số điện thoại, biển số xe, số nhà, số tầng: nên có nhiều số hợp, nhất là ở cuối. " + THAM_KHAO
      ] },
      { label: "Nghề, ngành hợp", value: `Ngành hành ${p.hanhNapAm}, ${HANH[hs]}`, body: [
        `Ngành thuộc hành ${p.hanhNapAm} (cùng hành): ${NGHE_HANH[h]}.`,
        `Ngành thuộc hành ${HANH[hs]} (sinh ra mệnh): ${NGHE_HANH[hs]}.`,
        `Ngành hành ${HANH[mod(h + 3, 5)]} (khắc mệnh) dễ vất vả hơn: ${NGHE_HANH[mod(h + 3, 5)]}.`,
        "Năng lực, sở thích và thị trường quan trọng hơn ngũ hành; bảng này chỉ để tham khảo khi còn phân vân."
      ] },
      { label: "Đá, vật phẩm hợp", value: `Màu ${DA_HANH[hs].split(" (")[0]}; ${DA_HANH[h].split(" (")[0]}`, body: [
        `Hành ${HANH[hs]}: ${DA_HANH[hs]}.`,
        `Hành ${p.hanhNapAm}: ${DA_HANH[h]}.`,
        `Tránh đá màu của hành ${HANH[mod(h + 3, 5)]}: ${DA_HANH[mod(h + 3, 5)]}. ${THAM_KHAO}`
      ] }
    ]
  });
  const tam = chiList((c) => c !== p.chi && isTamHop(c, p.chi));
  const luc = chiList((c) => isLucHop(c, p.chi));
  const xung = CHI[mod(p.chi + 6, 12)];
  const tuHanh = chiList((c) => c !== p.chi && c % 3 === p.chi % 3);
  const hai = chiList((c) => isHai(c, p.chi));
  const hinh = chiList((c) => c !== p.chi && isHinh(c, p.chi));
  const canHop = CAN[CAN_HOP[p.can]];
  const canXung = ALL12.slice(0, 10).filter((c) => isCanXung(c, p.can)).map((c) => CAN[c]);
  const la = tuoiHop(p, "lam_an"), hn = tuoiHop(p, "hon_nhan");
  const fmt = (r) => `${r.tuoi} ${r.year}`;
  out.push({
    id: "hop-tuoi",
    title: "Tuổi hợp và tuổi kỵ",
    color: "plum",
    intro: "Dùng khi chọn người hợp tác, kết hôn, mượn tuổi làm nhà. Muốn xem chi tiết hai người cụ thể, vào tab Hợp tuổi.",
    items: [
      { label: "Tam hợp", value: tam.join(", "), tone: "tot", body: [
        `${CHI[p.chi]} cùng ${tam.join(", ")} tạo thành bộ tam hợp: ba tuổi hỗ trợ nhau mạnh nhất, hợp làm ăn chung, kết bạn, chọn người mượn tuổi.`,
        `Ngày, giờ, năm mang chi ${tam.join(" hoặc ")} cũng là lúc thuận cho người tuổi ${CHI[p.chi]}.`
      ] },
      { label: "Lục hợp (nhị hợp)", value: luc.join(", "), tone: "tot", body: [
        `${CHI[p.chi]} và ${luc.join(", ")} là cặp lục hợp: hợp tình cảm, vợ chồng, hai người làm việc cặp đôi.`
      ] },
      { label: "Thiên can hợp", value: `${CAN[p.can]} hợp ${canHop}`, tone: "tot", body: [
        `Can ${CAN[p.can]} ngũ hợp với can ${canHop}: người có can năm ${canHop} dễ đồng lòng với mình. Can xung: ${canXung.join(", ") || "không có"}.`
      ] },
      { label: "Tuổi hợp làm ăn", value: la.slice(0, 3).map(fmt).join("; "), tone: "tot", body: [
        `Xét chi, thiên can và mệnh nạp âm với người sinh trong khoảng ±12 năm. Hợp nhất: ${la.map((r) => `${fmt(r)} (${r.total > 0 ? "+" : ""}${r.total})`).join("; ")}.`,
        `Lý do người đứng đầu: ${la[0].why.join("; ")}.`
      ] },
      { label: p.input.gender === "nam" ? "Tuổi vợ hợp" : "Tuổi chồng hợp", value: hn.slice(0, 3).map(fmt).join("; "), tone: "tot", body: [
        `Xét thêm cung phi vợ chồng (Bát Trạch). Hợp nhất trong khoảng ±12 năm: ${hn.map((r) => `${fmt(r)} (${r.total > 0 ? "+" : ""}${r.total})`).join("; ")}.`,
        `Lý do người đứng đầu: ${hn[0].why.join("; ")}.`,
        "Hợp tuổi chỉ là một yếu tố văn hoá; tình cảm, tính cách và sự tôn trọng nhau mới là nền tảng."
      ] },
      { label: "Tứ hành xung", value: `Xung ${xung}; nhóm ${tuHanh.join(", ")}`, tone: "xau", body: [
        `${CHI[p.chi]} đối xung trực tiếp với ${xung} (nặng nhất). Cả nhóm ${[CHI[p.chi], ...tuHanh].join(", ")} là tứ hành xung, dễ bất đồng quan điểm.`,
        `Tránh chọn ngày ${xung}, giờ ${xung}, năm ${xung} cho việc lớn. Với người tuổi ${xung}: nên có người trung gian tuổi ${tam.join(" hoặc ")}.`
      ] },
      { label: "Lục hại, tương hình", value: `Hại ${hai.join(", ")}${hinh.length ? `; hình ${hinh.join(", ")}` : ""}`, tone: "trung", body: [
        `Lục hại với ${hai.join(", ")}: dễ hiểu lầm, ngấm ngầm cản trở nhau.`,
        hinh.length ? `Tương hình với ${hinh.join(", ")}: dễ va chạm, thị phi, kiện tụng.` : `${CHI[p.chi]} không thuộc nhóm tương hình với tuổi khác (chỉ tự hình).`,
        "Mức xấu nhẹ hơn lục xung; chỉ cần lưu ý khi hợp tác lớn."
      ] }
    ]
  });
  const han = hanNam(p.lunarBirth.year, p.input.gender, viewYearLunar);
  const TT = { 0: [2, 3, 4], 1: [11, 0, 1], 2: [8, 9, 10], 3: [5, 6, 7] };
  const ttYears = TT[p.chi % 4].map((c) => CHI[c]);
  const sy = SAO_Y[han.saoHan.name];
  out.push({
    id: "han-nam",
    title: `Hạn năm ${han.yearName} (tuổi mụ ${han.tuoiMu})`,
    color: "red",
    intro: "Tuổi mụ = năm âm lịch đang xem − năm sinh âm lịch + 1. Bấm từng hạn để xem ý nghĩa và cách hoá giải dân gian.",
    items: [
      { label: "Kim Lâu", value: han.kimLau ?? "Không phạm", tone: han.kimLau ? "xau" : "tot", body: [
        `Cách tính: tuổi mụ ${han.tuoiMu} chia 9 dư ${han.tuoiMu % 9}. Dư 1, 3, 6, 8 là phạm Kim Lâu (Thân, Thê, Tử, Lục Súc).`,
        han.kimLau ? `${han.kimLau}: ${KIM_LAU_Y[han.kimLau]}` : "Năm nay không phạm Kim Lâu.",
        "Kim Lâu xét cho người đứng tên làm nhà, và theo phổ biến xét tuổi cô dâu khi cưới.",
        ...han.kimLau ? ["Hoá giải dân gian: mượn tuổi người không phạm đứng tên làm nhà; việc cưới thì nhiều nơi chọn năm khác hoặc chọn tháng, ngày đại lợi cho cô dâu."] : []
      ] },
      { label: "Hoang Ốc", value: han.hoangOc.name, tone: HOANG_OC_Y[han.hoangOc.name]?.[0] ?? "trung", body: [
        HOANG_OC_Y[han.hoangOc.name]?.[1] ?? "",
        "Hoang Ốc gồm 6 cung (Nhất Cát, Nhì Nghi, Tam Địa Sát, Tứ Tấn Tài, Ngũ Thọ Tử, Lục Hoang Ốc), chỉ xét khi làm nhà. Ba cung Tam Địa Sát, Ngũ Thọ Tử, Lục Hoang Ốc là xấu.",
        ...han.hoangOc.xau ? ["Hoá giải: mượn tuổi làm nhà, hoặc dời việc xây sang năm cung tốt (xem phần Hạn các năm tới)."] : []
      ] },
      { label: "Tam Tai", value: han.tamTai ? "Phạm" : "Không phạm", tone: han.tamTai ? "xau" : "tot", body: [
        `Tuổi ${CHI[p.chi]} gặp Tam Tai vào 3 năm liên tiếp: ${ttYears.join(", ")}. Năm ${han.yearName} ${han.tamTai ? "nằm trong" : "không thuộc"} ba năm này.`,
        "Tam Tai là ba năm dễ gặp trắc trở liên tiếp; dân gian kiêng khởi sự lớn (làm nhà, cưới hỏi, mở công ty) trong những năm này.",
        ...han.tamTai ? ["Hoá giải dân gian: làm lễ giải Tam Tai đầu năm, cẩn trọng khi đầu tư, đi đường; việc lớn nên chọn kỹ ngày giờ."] : []
      ] },
      { label: "Thái Tuế", value: han.thaiTue.length ? han.thaiTue.join(", ") : "Không phạm", tone: han.thaiTue.length ? "xau" : "tot", body: [
        "Thái Tuế là vị thần cai quản năm. Phạm Thái Tuế khi chi năm trùng, xung, hình, hại hoặc phá chi tuổi.",
        ...han.thaiTue.length ? han.thaiTue.map((t) => `${t}: ${THAI_TUE_Y[t] ?? ""}`) : ["Năm nay chi năm không xung khắc với tuổi."],
        ...han.thaiTue.length ? ["Hoá giải dân gian: cúng Thái Tuế đầu năm, giữ ổn định, tránh động thổ ở phương Thái Tuế, không ngồi quay lưng về phương năm."] : []
      ] },
      ...(() => {
        const bh = batHan(han.tuoiMu, p.input.gender);
        if (!bh)
          return [];
        const b = BAT_HAN_INFO[bh];
        return [{ label: "Hạn (Bát hạn)", value: bh, tone: b.muc === "nang" ? "xau" : "trung", body: [`Bát hạn gồm 8 hạn đi kèm sao chiếu mệnh, tính theo tuổi mụ và giới tính. Tuổi mụ ${han.tuoiMu} (${p.input.gender === "nam" ? "nam" : "nữ"}) gặp hạn ${bh}.`, b.y, `Nên làm: ${b.nen}`, `Theo dân gian: ${b.danGian}`] }];
      })(),
      { label: "Sao hạn", value: han.saoHan.name, tone: han.saoHan.muc, body: [
        `Sao Cửu Diệu chiếu mệnh năm nay (tính theo tuổi mụ và giới tính): ${han.saoHan.name}.`,
        sy ? sy.y : "",
        sy ? `Thời điểm cần lưu ý: ${sy.thang}.` : "",
        sy ? `Tập quán dâng sao giải hạn: làm lễ vào tối ngày ${sy.cung} âm lịch hằng tháng (hoặc tháng Giêng). ${THAM_KHAO}` : ""
      ].filter(Boolean) }
    ]
  });
  const rows = [];
  for (let y = viewYearLunar;y < viewYearLunar + yearsAhead; y++) {
    const hy = hanNam(p.lunarBirth.year, p.input.gender, y);
    const flags = [hy.kimLau, hy.hoangOc.xau ? hy.hoangOc.name : null, hy.tamTai ? "Tam Tai" : null, ...hy.thaiTue.map((t) => t.replace(" (năm tuổi)", "")), SAO_Y[hy.saoHan.name] && ["La Hầu", "Kế Đô", "Thái Bạch"].includes(hy.saoHan.name) ? `sao ${hy.saoHan.name}` : null].filter(Boolean);
    const bhy = batHan(hy.tuoiMu, p.input.gender);
    const lamNha = !hy.kimLau && !hy.hoangOc.xau && !hy.tamTai;
    rows.push({
      label: `${y} · ${hy.yearName}`,
      value: (flags.length ? flags.join(", ") : "Không phạm hạn lớn") + ` · sao ${hy.saoHan.name}${bhy ? `, hạn ${bhy}` : ""}`,
      tone: flags.length === 0 ? "tot" : flags.length === 1 ? "kha" : flags.length === 2 ? "trung" : "xau",
      body: [
        `Tuổi mụ ${hy.tuoiMu}. Kim Lâu: ${hy.kimLau ?? "không"}. Hoang Ốc: ${hy.hoangOc.name}. Tam Tai: ${hy.tamTai ? "có" : "không"}. Thái Tuế: ${hy.thaiTue.join(", ") || "không"}. Sao: ${hy.saoHan.name}${bhy ? `, hạn ${bhy}` : ""}.`,
        lamNha ? "Làm nhà: thuận (không phạm Kim Lâu, Hoang Ốc xấu, Tam Tai)." : "Làm nhà: không thuận, nếu cần thì mượn tuổi.",
        p.input.gender === "nu" ? hy.kimLau ? "Cưới hỏi: phạm Kim Lâu, dân gian thường tránh." : "Cưới hỏi: không phạm Kim Lâu." : "Cưới hỏi: dân gian chủ yếu xét Kim Lâu theo tuổi cô dâu."
      ]
    });
  }
  out.push({ id: "han-10", title: `Hạn ${yearsAhead} năm tới`, color: "red", intro: "Dùng để lên kế hoạch làm nhà, cưới hỏi, khởi nghiệp. Xanh là năm thuận, đỏ là năm phạm nhiều hạn.", items: rows });
  if (p.tuTru) {
    const tt = p.tuTru;
    const e = Object.entries(tt.nguHanh).sort((a, b) => b[1] - a[1]);
    const dCan = CAN.indexOf(tt.day.split(" ")[0]);
    const tru = [
      ["Trụ năm", tt.year, "gốc gác, ông bà, tổ tiên, giai đoạn tuổi nhỏ", tt.thapThan.year],
      ["Trụ tháng", tt.month, "cha mẹ, anh chị em, môi trường sự nghiệp, tuổi thanh niên", tt.thapThan.month],
      ["Trụ ngày", tt.day, "chính bản thân (thiên can) và vợ hoặc chồng (địa chi), tuổi trung niên", undefined],
      ["Trụ giờ", tt.hour ?? "Chưa có giờ sinh", "con cái, kết quả cuối đời, tuổi già", tt.thapThan.hour]
    ];
    out.push({
      id: "tu-tru",
      title: "Tứ trụ (Bát tự)",
      color: "ink",
      intro: "Bốn cặp can chi của năm, tháng, ngày, giờ sinh. Năm tính từ Lập xuân, tháng theo tiết khí, ngày đổi lúc 23 giờ.",
      items: [
        { label: "Nhật chủ (bản thân)", value: tt.nhatChu, body: [
          "Nhật chủ là thiên can của ngày sinh, đại diện cho chính mình trong Tứ trụ.",
          dCan >= 0 ? CAN_Y[dCan] : ""
        ] },
        ...tru.map(([l, v, y, t]) => ({ label: l, value: v + (t ? ` · ${t}` : ""), body: [
          `${l} nói về ${y}.`,
          ...t ? [`Thiên can trụ này so với nhật chủ là ${t}: ${THAP_THAN_Y[t] ?? ""}`] : [],
          ...v === "Chưa có giờ sinh" ? ["Nhập giờ sinh trong hồ sơ để có trụ giờ; thiếu trụ giờ thì việc cân ngũ hành kém chính xác."] : []
        ] })),
        { label: "Cân bằng ngũ hành", value: `Mạnh ${e[0][0]}, yếu ${e[4][0]}`, body: [
          `Điểm từng hành (can tính 1, chi chia theo tàng can): ${e.map(([k, v]) => `${k} ${Math.round(v * 10) / 10}`).join(", ")}.`,
          `Hành yếu nhất là ${e[4][0]}: có thể bổ sung qua màu ${MAU_HANH[HANH.indexOf(e[4][0])]}, số ${SO_HA_DO[HANH.indexOf(e[4][0])]}.`,
          "Đây là ước lượng đơn giản. Muốn biết chính xác cần bổ sung hành nào (dụng thần), phải xét nhật chủ vượng hay nhược theo mùa sinh, nên hỏi người chuyên Tứ trụ."
        ] }
      ]
    });
  }
  const sum = (id, summary, tone) => {
    const x = out.find((o) => o.id === id);
    if (x) {
      x.summary = summary;
      x.tone = tone;
    }
  };
  sum("ban-menh", `${p.tuoi} · ${p.napAm} · cung ${p.cungPhi}`);
  sum("huong", `Tốt nhất: ${p.huongTot[0].huong} (Sinh Khí); tránh ${p.huongXau[3].huong}`, "tot");
  sum("mau-so", `Màu ${p.mauHop[0].split(",")[0].toLowerCase()}, ${p.mauHop[1].split(",")[0].toLowerCase()} · số ${SO_HA_DO[h]}`, "tot");
  sum("hop-tuoi", `Hợp ${[...tam, ...luc].join(", ")} · kỵ ${xung}`);
  const bad = [han.kimLau, han.hoangOc.xau ? han.hoangOc.name : null, han.tamTai ? "Tam Tai" : null, ...han.thaiTue.map((t) => t.replace(" (năm tuổi)", "")), han.saoHan.muc === "xau" ? "sao " + han.saoHan.name : null].filter(Boolean);
  sum("han-nam", bad.length ? "Phạm " + bad.join(", ") : "Không phạm hạn lớn", bad.length === 0 ? "tot" : bad.length <= 1 ? "kha" : bad.length <= 3 ? "trung" : "xau");
  const thuan = rows.filter((r) => r.body[1].startsWith("Làm nhà: thuận")).map((r) => r.label.split(" ·")[0]);
  sum("han-10", thuan.length ? `Năm thuận làm nhà: ${thuan.slice(0, 3).join(", ")}` : "Không có năm thuận làm nhà", thuan.length ? "tot" : "trung");
  if (p.tuTru) {
    const e = Object.entries(p.tuTru.nguHanh).sort((x, y) => y[1] - x[1]);
    sum("tu-tru", `Nhật chủ ${p.tuTru.nhatChu} · mạnh ${e[0][0]}, yếu ${e[4][0]}`);
  }
  return out;
}
// src/holidays.ts
var DA_CONG_BO = [
  ...[4, 5, 6, 7, 8, 9, 10].map((d) => [2027, 2, d, "Nghỉ Tết Nguyên đán Đinh Mùi"]),
  [2027, 9, 3, "Nghỉ Quốc khánh (ngày liền kề)"]
];
var NAM_CO_TET_CONG_BO = new Set([2027]);
var NAM_CO_QK_CONG_BO = new Set([2027]);
function ngayNghi(day, month, year) {
  const out = [];
  for (const [y, m, d, n] of DA_CONG_BO)
    if (y === year && m === month && d === day)
      out.push({ name: n });
  if (month === 1 && day === 1)
    out.push({ name: "Tết Dương lịch" });
  if (month === 4 && day === 30)
    out.push({ name: "Ngày Giải phóng miền Nam, thống nhất đất nước" });
  if (month === 5 && day === 1)
    out.push({ name: "Ngày Quốc tế Lao động" });
  if (month === 9 && day === 2)
    out.push({ name: "Quốc khánh" });
  if (month === 9 && !NAM_CO_QK_CONG_BO.has(year) && (day === 1 || day === 3))
    out.push({ name: "Có thể nghỉ Quốc khánh (ngày liền kề, chờ thông báo)", duKien: true });
  if (year >= 2027 && month === 7 && day === 27)
    out.push({ name: "Ngày Tổ quốc tri ân, Thương binh liệt sĩ" });
  if (year >= 2026 && month === 11 && day === 24)
    out.push({ name: "Ngày Văn hoá Việt Nam" });
  const L = solarToLunar(day, month, year);
  if (!L.leap && L.month === 3 && L.day === 10)
    out.push({ name: "Giỗ Tổ Hùng Vương" });
  const tetYear = L.month === 1 ? L.year : L.year + 1;
  const t = lunarToSolar(1, 1, tetYear, false);
  if (t && !NAM_CO_TET_CONG_BO.has(t.year)) {
    const jd = jdFromDate(day, month, year), jt = jdFromDate(t.day, t.month, t.year);
    if (jd >= jt - 1 && jd <= jt + 3)
      out.push({ name: jd === jt ? "Tết Nguyên đán (mùng 1)" : "Nghỉ Tết Nguyên đán", duKien: true });
  }
  return out;
}
function ngayNghiThang(month, year) {
  const out = [];
  const days = jdToDate(jdFromDate(1, month === 12 ? 1 : month + 1, month === 12 ? year + 1 : year) - 1).day;
  for (let d = 1;d <= days; d++) {
    const items = ngayNghi(d, month, year);
    if (items.length)
      out.push({ day: d, items });
  }
  return out;
}

// src/explainDay.ts
var THAN12_Y = {
  "Thanh Long": "Hoàng đạo mạnh nhất: tốt cho mọi việc, nhất là khởi sự, cưới hỏi, khai trương.",
  "Minh Đường": "Hoàng đạo: lợi gặp quý nhân, cầu công danh, ra mắt, gặp cấp trên.",
  "Thiên Hình": "Hắc đạo: dễ vướng kiện tụng, hình phạt; kỵ tranh chấp, ký kết quan trọng.",
  "Chu Tước": "Hắc đạo: dễ thị phi, cãi vã, tranh cãi giấy tờ; kỵ nhập trạch, khai trương.",
  "Kim Quỹ": "Hoàng đạo: tốt cho cưới hỏi, cầu con, cầu tài, nhập kho.",
  "Kim Đường": "Hoàng đạo (Bảo Quang): tốt mọi việc, nhất là xây dựng, ký kết, khai trương.",
  "Bạch Hổ": "Hắc đạo nặng: kỵ mai táng, động thổ, việc lớn; dễ gặp tai nạn, tang tóc.",
  "Ngọc Đường": "Hoàng đạo: tốt cho văn thư, học hành, khai trương, nhậm chức.",
  "Thiên Lao": "Hắc đạo: dễ bị trói buộc, ách tắc; kỵ việc lớn, đi xa.",
  "Huyền Vũ": "Hắc đạo: dễ mất mát, trộm cắp, lừa gạt; kỵ kiện tụng, giao tiền.",
  "Tư Mệnh": "Hoàng đạo: tốt vào ban ngày, hợp làm việc thường, cúng tế.",
  "Câu Trận": "Hắc đạo: dễ vướng víu, chậm trễ; kỵ xây dựng, dời nhà, chôn cất."
};
var TU_Y = {
  "Giác": ["tạo tác, cưới hỏi, thi cử, cầu công danh", "chôn cất, sửa mộ"],
  Cang: ["cắt may quần áo", "cưới hỏi, chôn cất, xây nhà, kiện tụng"],
  "Đê": ["việc nhỏ thường ngày", "khởi công, chôn cất, cưới hỏi, đi thuyền"],
  "Phòng": ["hầu hết mọi việc: xây dựng, cưới hỏi, chôn cất, khai trương", "mua ruộng đất (có nơi kiêng)"],
  "Tâm": ["việc nhỏ bình thường", "xây cất, cưới hỏi, chôn cất, kiện tụng"],
  "Vĩ": ["xây dựng, cưới hỏi, chôn cất, trổ cửa", "đóng giường, may áo"],
  "Cơ": ["chôn cất, trổ cửa, khai trương, xuất hành, thuỷ lợi", "đóng giường, đi thuyền"],
  "Đẩu": ["xây dựng, sửa mộ, kinh doanh, giao dịch, cầu công danh", "đi thuyền"],
  "Ngưu": ["đi thuyền, cắt may", "xây dựng, cưới hỏi, trổ cửa"],
  "Nữ": ["kết màn, may áo", "chôn cất, cưới hỏi, trổ cửa, kiện tụng"],
  "Hư": ["việc nhỏ", "xây dựng, cưới hỏi, khai trương, trổ cửa"],
  Nguy: ["chôn cất, lót giường", "dựng nhà, trổ cửa, đào mương, đi thuyền"],
  "Thất": ["khởi công, cưới hỏi, chôn cất, trổ cửa, thuỷ lợi", "hầu như không kiêng gì"],
  "Bích": ["xây dựng, cưới hỏi, chôn cất, khai trương, xuất hành", "không có việc gì phải kiêng"],
  "Khuê": ["dựng nhà, nhập học, cầu công danh, cắt áo", "chôn cất, khai trương, trổ cửa"],
  "Lâu": ["khởi công, cưới hỏi, trổ cửa, làm ruộng", "đóng giường, đi đường thuỷ"],
  "Vị": ["khởi công, cưới hỏi, chôn cất, gieo trồng", "đi thuyền"],
  "Mão": ["xây dựng, tạo tác", "chôn cất, cưới hỏi, trổ cửa, khai trương"],
  "Tất": ["khởi công, chôn cất, cưới hỏi, trổ cửa, khai trương", "đi thuyền"],
  "Chủy": ["việc nhỏ", "hầu hết việc lớn, nhất là chôn cất"],
  "Sâm": ["xây dựng, cầu công danh, khai trương", "cưới hỏi, chôn cất, kết bạn"],
  "Tỉnh": ["khởi công, thi cử, trổ cửa, thuỷ lợi", "may áo, làm sinh phần"],
  "Quỷ": ["chôn cất, dọn cỏ", "xây dựng, cưới hỏi, trổ cửa"],
  "Liễu": ["việc nhỏ", "khởi công, chôn cất, cưới hỏi, trổ cửa"],
  Tinh: ["xây phòng mới", "chôn cất, cưới hỏi, trổ cửa"],
  "Trương": ["khởi công, cưới hỏi, chôn cất, khai trương, cúng tế", "làm hoặc sửa thuyền"],
  "Dực": ["cắt áo", "chôn cất, cưới hỏi, xây nhà, trổ cửa"],
  "Chẩn": ["xây cất, chôn cất, cưới hỏi, xuất hành", "đi thuyền"]
};
var TIET_Y = {
  "Lập xuân": "bắt đầu mùa xuân",
  "Vũ thủy": "mưa ẩm, cây cối đâm chồi",
  "Kinh trập": "sâu bọ thức dậy, sấm đầu mùa",
  "Xuân phân": "giữa xuân, ngày đêm dài bằng nhau",
  "Thanh minh": "trời trong sáng, mùa tảo mộ",
  "Cốc vũ": "mưa rào, hợp gieo trồng",
  "Lập hạ": "bắt đầu mùa hè",
  "Tiểu mãn": "lúa bắt đầu chắc hạt",
  "Mang chủng": "lúa trổ bông, mùa gieo hạt",
  "Hạ chí": "giữa hè, ngày dài nhất năm",
  "Tiểu thử": "nóng nhẹ",
  "Đại thử": "nóng nhất năm",
  "Lập thu": "bắt đầu mùa thu",
  "Xử thử": "hết nóng",
  "Bạch lộ": "sương trắng, trời mát",
  "Thu phân": "giữa thu, ngày đêm dài bằng nhau",
  "Hàn lộ": "sương lạnh",
  "Sương giáng": "sương muối xuất hiện",
  "Lập đông": "bắt đầu mùa đông",
  "Tiểu tuyết": "lạnh dần, tuyết nhẹ ở phương Bắc",
  "Đại tuyết": "lạnh nhiều",
  "Đông chí": "giữa đông, đêm dài nhất năm",
  "Tiểu hàn": "rét nhẹ",
  "Đại hàn": "rét nhất năm"
};
var KY_Y = {
  tam_nuong: { title: "Tam Nương", y: "Các ngày 3, 7, 13, 18, 22, 27 âm lịch. Dân gian kiêng cưới hỏi, khai trương, xuất hành, khởi sự việc lớn." },
  nguyet_ky: { title: "Nguyệt Kỵ", y: "Các ngày 5, 14, 23 âm lịch (“mùng năm, mười bốn, hai ba, đi chơi cũng lỗ nữa là đi buôn”). Kiêng xuất hành, buôn bán, khởi sự." },
  duong_cong: { title: "Dương Công Kỵ Nhật", y: "13 ngày âm lịch trong năm được coi là rất xấu, nặng nhất với động thổ, xây sửa, cưới hỏi, an táng. App loại hẳn các việc lớn vào ngày này." },
  tu_ly: { title: "Tứ Ly", y: "Ngày ngay trước Xuân phân, Hạ chí, Thu phân, Đông chí: khí âm dương chia lìa. Kiêng xuất hành, cưới hỏi, khởi sự." },
  tu_tuyet: { title: "Tứ Tuyệt", y: "Ngày ngay trước Lập xuân, Lập hạ, Lập thu, Lập đông: khí mùa cũ đã cạn. Kiêng khởi sự việc lớn." }
};
var LE_AM = [
  [1, 1, "Tết Nguyên Đán"],
  [1, 2, "Mùng 2 Tết"],
  [1, 3, "Mùng 3 Tết"],
  [1, 15, "Rằm tháng Giêng (Tết Nguyên Tiêu)"],
  [3, 3, "Tết Hàn thực"],
  [3, 10, "Giỗ Tổ Hùng Vương"],
  [4, 15, "Lễ Phật đản"],
  [5, 5, "Tết Đoan Ngọ"],
  [7, 15, "Rằm tháng Bảy (Vu Lan, xá tội vong nhân)"],
  [8, 15, "Tết Trung thu"],
  [9, 9, "Tết Trùng Cửu"],
  [10, 10, "Tết Thường tân (cơm mới)"],
  [12, 23, "Ông Công ông Táo về trời"]
];
var LE_DUONG = [
  [1, 1, "Tết Dương lịch"],
  [2, 3, "Ngày thành lập Đảng"],
  [2, 14, "Lễ Tình nhân"],
  [3, 8, "Quốc tế Phụ nữ"],
  [4, 30, "Ngày Giải phóng miền Nam"],
  [5, 1, "Quốc tế Lao động"],
  [6, 1, "Quốc tế Thiếu nhi"],
  [7, 27, "Ngày Thương binh Liệt sĩ"],
  [9, 2, "Quốc khánh"],
  [10, 20, "Ngày Phụ nữ Việt Nam"],
  [11, 20, "Ngày Nhà giáo Việt Nam"],
  [12, 22, "Ngày thành lập Quân đội"],
  [12, 24, "Đêm Giáng sinh"],
  [12, 25, "Lễ Giáng sinh"]
];
function suKien(info) {
  const { lunar: L, solar: s } = info, out = [];
  const nghi = ngayNghi(s.day, s.month, s.year);
  for (const x of nghi)
    out.push(`${x.name} (${x.duKien ? "dự kiến được nghỉ" : "được nghỉ chính thức"})`);
  const coNghi = nghi.length > 0;
  if (!L.leap) {
    for (const [m, d, n] of LE_AM)
      if (m === L.month && d === L.day && !(coNghi && n.startsWith("Giỗ Tổ")))
        out.push(n);
  }
  for (const [m, d, n] of LE_DUONG)
    if (m === s.month && d === s.day && !(coNghi && [[1, 1], [4, 30], [5, 1], [9, 2], [7, 27]].some(([a, b]) => a === m && b === d && (m !== 7 || s.year >= 2027))))
      out.push(n);
  if (L.day === 1 && !(L.month === 1))
    out.push("Mùng 1 âm lịch (ngày Sóc): cúng gia tiên, thần tài");
  if (L.day === 15 && ![1, 4, 7, 8].includes(L.month))
    out.push("Rằm (ngày Vọng): cúng gia tiên, lễ chùa");
  return out;
}
function tietHienTai(jd) {
  const idx = Math.floor(sunLongEndOfDay(jd) / 15) % 24;
  let n = 1;
  while (n < 20 && Math.floor(sunLongEndOfDay(jd + n) / 15) % 24 === idx)
    n++;
  return { ten: TIET_KHI[idx], tiep: TIET_KHI[(idx + 1) % 24], conNgay: n };
}
var CAN_CHI_NGAY = {
  dong: ["Chuyên nhật", "tot", "Can và chi cùng hành: khí ngày thuần nhất, là ngày cát."],
  sinh: ["Bảo nhật", "tot", "Can sinh chi: trên nuôi dưỡng dưới, là ngày cát."],
  duoc_sinh: ["Nghĩa nhật", "tot", "Chi sinh can: dưới phụng sự trên, là ngày cát."],
  khac: ["Chế nhật", "trung", "Can khắc chi: trên chế ngự được dưới, cát ở mức trung bình."],
  bi_khac: ["Phạt nhật", "xau", "Chi khắc can: dưới phạm trên, là ngày hung; việc lớn nên cân nhắc."]
};
var CHI_HANH2 = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
function explainDay(info, me) {
  const out = [];
  const dc = info.canChi.day;
  const tq = TRUC_INFO[info.truc];
  const tuY = TU_Y[info.tu.name];
  const cc = CAN_CHI_NGAY[quanHeHanh(CAN_HANH[dc.can], CHI_HANH2[dc.chi])];
  const tiet = tietHienTai(info.jd);
  const le = suKien(info);
  const hdGio = info.gio.filter((g) => g.hoangDao).map((g) => `${g.name} (${g.range})`);
  out.push({
    id: "thong-tin",
    title: "Thông tin ngày",
    color: "blue",
    intro: "Các yếu tố chính để đánh giá một ngày. Bấm từng dòng để xem giải thích.",
    items: [
      ...le.length ? [{ label: "Lễ, sự kiện", value: le.join("; "), body: le.map((x) => x + ".").concat("Các ngày lễ là để nhắc việc cúng lễ, nghỉ lễ; không làm thay đổi điểm tốt xấu của ngày.") }] : [],
      { label: "Hoàng đạo / Hắc đạo", value: `${info.than12.hoangDao ? "Hoàng đạo" : "Hắc đạo"} · ${info.than12.name}`, tone: info.than12.hoangDao ? "tot" : "xau", body: [
        THAN12_Y[info.than12.name] ?? "",
        "Mỗi ngày do một trong 12 vị thần cai quản (Thanh Long, Minh Đường, Kim Quỹ, Kim Đường, Ngọc Đường, Tư Mệnh là hoàng đạo; còn lại là hắc đạo). Ngày hắc đạo vẫn làm được việc nếu chọn giờ hoàng đạo và có nhiều sao tốt.",
        `Giờ hoàng đạo hôm nay: ${hdGio.join(", ")}.`
      ] },
      { label: "Trực", value: `${info.truc}`, tone: ["Phá", "Nguy", "Bế"].includes(info.truc) ? "xau" : ["Thành", "Khai", "Định", "Mãn"].includes(info.truc) ? "tot" : "trung", body: [
        `Trực ${info.truc}: nên ${tq?.nen ?? "—"}; kỵ ${tq?.ky ?? "—"}.`,
        "12 trực (Kiến, Trừ, Mãn, Bình, Định, Chấp, Phá, Nguy, Thành, Thu, Khai, Bế) xoay vòng theo tiết khí. Trực cho biết khí của ngày hợp với loại việc nào, nên ảnh hưởng mạnh tới điểm từng việc."
      ] },
      { label: "Sao Nhị thập bát tú", value: `${info.tu.name} (${info.tu.that}, ${info.tu.animal}) · ${info.tu.luck === "tot" ? "tốt" : info.tu.luck === "xau" ? "xấu" : "bình"}`, tone: info.tu.luck === "tot" ? "tot" : info.tu.luck === "xau" ? "xau" : "trung", body: [
        `Sao ${info.tu.name} thuộc ${info.tu.that}, tướng tinh con ${info.tu.animal.toLowerCase()}.`,
        tuY ? `Nên: ${tuY[0]}. Kiêng: ${tuY[1]}.` : "",
        "28 sao xoay vòng đều đặn theo ngày, mỗi sao chủ trị một ngày. Có những ngoại lệ theo chi của ngày (sao đăng viên, phục đoạn) mà app chưa tính."
      ].filter(Boolean) },
      { label: "Ngũ hành can chi ngày", value: `${CAN[dc.can]} (${HANH[CAN_HANH[dc.can]]}) – ${CHI[dc.chi]} (${HANH[CHI_HANH2[dc.chi]]}) · ${cc[0]}`, tone: cc[1], body: [
        cc[2],
        "Năm kiểu quan hệ: Bảo nhật (can sinh chi), Nghĩa nhật (chi sinh can), Chuyên nhật (cùng hành) là ngày cát; Chế nhật (can khắc chi) trung bình; Phạt nhật (chi khắc can) là ngày hung."
      ] },
      { label: "Nạp âm ngày", value: `${info.napAmNgay} · ${HANH[napAmHanh(NAP_AM.indexOf(info.napAmNgay))]}`, body: [
        `Ngày ${info.names.day} thuộc nạp âm ${info.napAmNgay}, hành ${HANH[napAmHanh(NAP_AM.indexOf(info.napAmNgay))]}. Dùng để xem ngày có hợp mệnh người làm việc hay không (xem phần “Ngày với tuổi”).`
      ] },
      { label: "Tiết khí", value: `${tiet.ten}${info.solarTerm ? " (giao tiết hôm nay)" : ""}`, body: [
        `Đang trong tiết ${tiet.ten}: ${TIET_Y[tiet.ten] ?? ""}.`,
        tiet.conNgay === 1 ? `Ngày mai giao sang tiết ${tiet.tiep}.` : `Còn ${tiet.conNgay} ngày nữa sang tiết ${tiet.tiep}.`,
        "24 tiết khí chia năm theo vị trí mặt trời. Tháng theo tiết khí (không phải tháng âm) dùng để tính trực và Tứ trụ."
      ] }
    ]
  });
  if (me) {
    const rel = isTamHop(dc.chi, me.chi) ? ["Tam hợp", "tot", "Chi ngày và chi tuổi cùng bộ tam hợp: rất thuận."] : isLucHop(dc.chi, me.chi) ? ["Lục hợp", "tot", "Chi ngày và chi tuổi là cặp lục hợp: thuận."] : dc.chi === me.chi ? ["Trùng tuổi", "trung", "Ngày cùng chi với tuổi: bình thường, có nơi cho là “ngày tuổi” nên giữ ổn định."] : isXung(dc.chi, me.chi) ? ["Xung tuổi", "xau", `Chi ngày ${CHI[dc.chi]} xung chi tuổi ${CHI[me.chi]}: không nên làm việc lớn đứng tên mình.`] : isHai(dc.chi, me.chi) ? ["Lục hại", "xau", "Chi ngày hại chi tuổi: dễ trục trặc ngầm, nên cẩn thận."] : isHinh(dc.chi, me.chi) ? ["Tương hình", "trung", "Chi ngày hình chi tuổi: dễ va chạm, thị phi."] : ["Bình thường", "trung", "Chi ngày không hợp, không xung với tuổi."];
    const hNgay = napAmHanh(NAP_AM.indexOf(info.napAmNgay));
    const hMe = HANH.indexOf(me.hanhNapAm);
    const r2 = quanHeHanh(hNgay, hMe);
    const nap = {
      dong: ["Cùng hành", "tot", "Nạp âm ngày cùng hành với mệnh: tương trợ."],
      sinh: [`${HANH[hNgay]} sinh ${HANH[hMe]}`, "tot", "Nạp âm ngày sinh cho mệnh: ngày nâng đỡ mình, rất tốt."],
      duoc_sinh: [`${HANH[hMe]} sinh ${HANH[hNgay]}`, "trung", "Mệnh sinh cho nạp âm ngày: mình phải bỏ công sức, bình thường."],
      khac: [`${HANH[hNgay]} khắc ${HANH[hMe]}`, "xau", "Nạp âm ngày khắc mệnh: ngày bất lợi cho mình, việc lớn nên tránh."],
      bi_khac: [`${HANH[hMe]} khắc ${HANH[hNgay]}`, "trung", "Mệnh khắc nạp âm ngày: mình chế ngự được, làm được nhưng vất vả."]
    }[r2];
    const canRel = CAN_HOP[dc.can] === me.can ? ["Ngũ hợp", "tot"] : isCanXung(dc.can, me.can) ? ["Tương xung", "xau"] : ["Bình thường", "trung"];
    const tot = [rel[1], nap[1], canRel[1]].filter((x) => x === "tot").length, xau = [rel[1], nap[1], canRel[1]].filter((x) => x === "xau").length;
    const sn = !me.input.yearOnly && me.lunarBirth.day === info.lunar.day && me.lunarBirth.month === info.lunar.month;
    out.push({
      id: "voi-tuoi",
      title: `Ngày với tuổi ${me.input.name || ""} (${me.tuoi})`.replace("  ", " "),
      color: "plum",
      intro: "So ngày này với tuổi và mệnh của người đang xem (đổi người ở ô “Xem cho” trên cùng).",
      items: [
        { label: "Tóm lại", value: xau > tot ? "Ngày không hợp tuổi" : tot > xau ? "Ngày hợp tuổi" : "Ngày bình thường với tuổi", tone: xau > tot ? "xau" : tot > xau ? "tot" : "trung", body: [
          `Có ${tot} yếu tố hợp và ${xau} yếu tố xung khắc giữa ngày ${info.names.day} và tuổi ${me.tuoi}.`,
          "Hợp tuổi chỉ là một phần; vẫn phải xem thêm hoàng đạo, trực, sao và ngày kỵ (đã gộp trong điểm từng việc)."
        ] },
        { label: "Địa chi ngày – tuổi", value: `${CHI[dc.chi]} – ${CHI[me.chi]}: ${rel[0]}`, tone: rel[1], body: [rel[2], `Ngày hợp tuổi ${CHI[me.chi]} nhất là các ngày ${CHI.filter((_, c) => c !== me.chi && (isTamHop(c, me.chi) || isLucHop(c, me.chi))).join(", ")}; tránh ngày ${CHI[mod(me.chi + 6, 12)]}.`] },
        { label: "Nạp âm ngày – mệnh", value: `${info.napAmNgay} – ${me.napAm}: ${nap[0]}`, tone: nap[1], body: [nap[2]] },
        { label: "Thiên can ngày – tuổi", value: `${CAN[dc.can]} – ${CAN[me.can]}: ${canRel[0]}`, tone: canRel[1], body: [canRel[0] === "Ngũ hợp" ? "Can ngày ngũ hợp với can tuổi: thuận lợi." : canRel[0] === "Tương xung" ? "Can ngày xung can tuổi: nên tránh việc quan trọng." : "Can ngày không hợp không xung với can tuổi."] },
        { label: "Các tuổi xung ngày", value: info.xungTuoi.join(", "), tone: info.xungTuoi.some((t) => t.endsWith(CHI[me.chi]) && t.startsWith(CAN[me.can])) ? "xau" : undefined, body: [
          `Người tuổi ${info.xungTuoi.join(", ")} không nên khởi sự việc lớn hôm nay (chi xung chi ngày, kèm can khắc can ngày).`,
          "Khi việc có nhiều người, ai thuộc các tuổi này thì không nên đứng tên, cầm đầu hay làm lễ."
        ] },
        ...sn ? [{ label: "Sinh nhật âm lịch", value: "Hôm nay", tone: "tot", body: [`Hôm nay là ngày ${info.lunar.day}/${info.lunar.month} âm lịch, trùng ngày sinh âm của ${me.input.name || "người này"}.`] }] : []
      ]
    });
  }
  const good = info.stars.filter((s) => s.type === "tot"), bad = info.stars.filter((s) => s.type === "xau");
  out.push({
    id: "sao",
    title: "Sao tốt, sao xấu (Ngọc Hạp)",
    color: "gold",
    intro: "Các sao chiếu ngày theo tháng âm lịch. Sao tốt cộng điểm, sao xấu trừ điểm cho từng loại việc.",
    items: [
      { label: `Sao tốt (${good.length})`, value: good.map((s) => s.name).join(", ") || "Không có", tone: good.length ? "tot" : "trung", body: good.length ? good.map((s) => `${s.name}: ${s.note}.`) : ["Hôm nay không có sao tốt trong bảng Ngọc Hạp."] },
      { label: `Sao xấu (${bad.length})`, value: bad.map((s) => s.name).join(", ") || "Không có", tone: bad.length ? "xau" : "tot", body: bad.length ? bad.map((s) => `${s.name}: ${s.note}.`) : ["Hôm nay không có sao xấu trong bảng Ngọc Hạp."] }
    ]
  });
  out.push({
    id: "ngay-ky",
    title: "Ngày kỵ dân gian",
    color: "red",
    intro: "Các ngày kiêng phổ biến trong lịch Việt. App đã trừ điểm (Dương Công thì loại hẳn việc lớn).",
    items: Object.keys(KY_Y).map((code) => {
      const hit = info.ky.find((k) => k.code === code);
      return { label: KY_Y[code].title, value: hit ? "Phạm" : "Không phạm", tone: hit ? "xau" : "tot", body: [KY_Y[code].y] };
    })
  });
  const h = info.huong;
  const hacTrung = h.hacThan && (h.hacThan === h.hyThan || h.hacThan === h.taiThan);
  const goodDirs = [];
  if (me) {
    const bt = BAT_TRACH[me.cungPhi];
    for (const d of [h.hyThan, h.taiThan]) {
      const i = bt.indexOf(d);
      if (i >= 0 && i < 4 && d !== h.hacThan && !goodDirs.includes(d))
        goodDirs.push(`${d} (${DU_NIEN[i]})`);
    }
  }
  out.push({
    id: "xuat-hanh",
    title: "Hướng xuất hành",
    color: "jade",
    intro: "Hướng nên đi khi ra khỏi nhà lần đầu trong ngày, khai trương, đi xa, đón dâu.",
    items: [
      { label: "Hỷ thần", value: h.hyThan, tone: h.hyThan === h.hacThan ? "trung" : "tot", body: ["Thần niềm vui: đi về hướng này hợp cưới hỏi, gặp gỡ, cầu may, đón khách.", "Hỷ thần đổi theo thiên can của ngày."] },
      { label: "Tài thần", value: h.taiThan, tone: h.taiThan === h.hacThan ? "trung" : "tot", body: ["Thần tài lộc: đi về hướng này hợp cầu tài, khai trương, ký hợp đồng, đòi nợ.", "Tài thần đổi theo thiên can của ngày."] },
      { label: "Hạc thần (hướng xấu)", value: h.hacThan ?? "Lên trời (không ngại)", tone: h.hacThan ? "xau" : "tot", body: [
        h.hacThan ? `Hạc thần đang ở hướng ${h.hacThan}: nên tránh xuất hành, khởi công về hướng này.` : "Từ ngày Quý Tỵ đến Mậu Thân, Hạc thần lên trời nên không có hướng xấu.",
        ...hacTrung ? [`Hướng ${h.hacThan} vừa có thần tốt vừa có Hạc thần, tốt xấu trung hoà, chỉ ở mức bình thường.`] : []
      ] },
      ...me ? [{ label: `Hướng tốt cho ${me.input.name || "người xem"}`, value: goodDirs.length ? goodDirs.join(", ") : "Không trùng", tone: goodDirs.length ? "tot" : "trung", body: [
        `Kết hợp hướng Hỷ thần, Tài thần hôm nay với 4 hướng tốt của cung ${me.cungPhi} (${me.huongTot.map((x) => x.huong).join(", ")}).`,
        goodDirs.length ? `Hướng trùng là hướng xuất hành tốt nhất cho người này hôm nay: ${goodDirs.join(", ")}.` : "Hôm nay Hỷ thần, Tài thần không trùng hướng tốt của cung phi; vẫn có thể chọn Hỷ thần hoặc Tài thần (trừ hướng Hạc thần)."
      ] }] : []
    ]
  });
  out.push({
    id: "banh-to",
    title: "Bành Tổ bách kỵ",
    color: "ink",
    intro: "Lời kiêng của Bành Tổ theo thiên can và địa chi của ngày.",
    items: info.banhTo.map((b, k) => {
      const [a, y] = b.split(":");
      return { label: k === 0 ? `Can ${CAN[dc.can]}` : `Chi ${CHI[dc.chi]}`, value: y ? y.trim().replace(/^./, (c) => c.toUpperCase()) : b, body: [`“${a.trim()}”: ${y?.trim() ?? ""}.`, "Bành Tổ bách kỵ là các câu kiêng cổ, áp dụng cho mọi người trong ngày đó; mang tính nhắc nhở."] };
    })
  });
  return regroup(out, info);
}
function regroup(src, info) {
  const sec = (id) => src.find((x) => x.id === id);
  const tt = sec("thong-tin").items, sao = sec("sao").items, ky = sec("ngay-ky").items, bt = sec("banh-to").items;
  const pick = (labels) => tt.filter((x) => labels.some((l) => x.label.startsWith(l)));
  const out = [];
  const goodN = info.stars.filter((x) => x.type === "tot").length, badN = info.stars.length - goodN;
  out.push({
    id: "than-sao",
    title: "Thần, trực và các sao",
    color: "blue",
    intro: "Ba yếu tố chính quyết định ngày tốt hay xấu: thần cai quản ngày (hoàng đạo/hắc đạo), trực, và các sao chiếu ngày.",
    items: [...pick(["Hoàng đạo", "Trực", "Sao Nhị"]), ...sao],
    summary: `${info.than12.hoangDao ? "Hoàng đạo" : "Hắc đạo"} · trực ${info.truc} · ${goodN} sao tốt, ${badN} sao xấu`,
    tone: info.than12.hoangDao ? badN > goodN ? "trung" : "tot" : goodN > badN ? "trung" : "xau"
  });
  const hit = ky.filter((x) => x.value === "Phạm"), miss = ky.filter((x) => x.value !== "Phạm");
  out.push({
    id: "kieng-ky",
    title: "Kiêng kỵ trong ngày",
    color: "red",
    intro: "Các ngày kỵ dân gian và lời kiêng Bành Tổ áp dụng cho mọi người.",
    items: [...hit, ...miss.length ? [{ label: "Không phạm", value: miss.map((x) => x.label).join(", "), tone: "tot", body: miss.map((x) => `${x.label}: ${x.body[0]}`) }] : [], ...bt.map((x) => ({ ...x, label: "Bành Tổ: " + x.label }))],
    summary: hit.length ? `Phạm ${hit.map((x) => x.label).join(", ")}` : "Không phạm ngày kỵ",
    tone: hit.some((x) => x.label.startsWith("Dương Công")) ? "xau" : hit.length ? "trung" : "tot"
  });
  const vt = sec("voi-tuoi");
  if (vt)
    out.push({ ...vt, title: vt.title.replace("Ngày với tuổi", "Hợp tuổi:"), summary: vt.items[0].value, tone: vt.items[0].tone });
  const xh = sec("xuat-hanh");
  out.push({ ...xh, summary: `Hỷ thần ${info.huong.hyThan} · Tài thần ${info.huong.taiThan}`, tone: "tot" });
  const lich = pick(["Lễ", "Ngũ hành", "Nạp âm", "Tiết khí"]);
  const le = lich.find((x) => x.label.startsWith("Lễ"));
  out.push({
    id: "lich",
    title: "Lịch, tiết khí, ngày lễ",
    color: "blue",
    intro: "Can chi, ngũ hành, tiết khí và ngày lễ của ngày.",
    items: lich,
    summary: le ? le.value.split(";")[0] : `Tiết ${tietHienTai(info.jd).ten} · ${lich.find((x) => x.label.startsWith("Ngũ hành")).value.split("· ")[1]}`
  });
  return out;
}
// src/viewDir.ts
var DOI_TUONG = {
  nha: { ten: "Nhà ở", nguoi: "gia chủ", doHuong: "Đứng ở cửa chính, lưng quay vào nhà, đầu điện thoại hướng ra ngoài.", uuTien: ["Sinh Khí", "Diên Niên", "Thiên Y", "Phục Vị"] },
  van_phong: { ten: "Văn phòng, trụ sở, chi nhánh", nguoi: "người đứng đầu", doHuong: "Đứng ở cửa chính của trụ sở (hoặc cửa vào văn phòng), đầu điện thoại hướng ra ngoài.", uuTien: ["Sinh Khí", "Diên Niên", "Thiên Y", "Phục Vị"] },
  cua_hang: { ten: "Cửa hàng, quầy kinh doanh", nguoi: "chủ cửa hàng", doHuong: "Đứng ở cửa hàng, lưng quay vào trong, đầu điện thoại hướng ra đường.", uuTien: ["Sinh Khí", "Diên Niên", "Thiên Y", "Phục Vị"] },
  ban_lam_viec: { ten: "Bàn làm việc", nguoi: "người ngồi", doHuong: "Ngồi vào ghế, đặt điện thoại phẳng trên bàn, đầu điện thoại chỉ về phía trước mặt.", uuTien: ["Sinh Khí", "Phục Vị", "Diên Niên", "Thiên Y"] },
  giuong: { ten: "Giường ngủ", nguoi: "người ngủ", doHuong: "Đặt điện thoại phẳng trên gối, đầu điện thoại chỉ về phía đầu giường (bức tường sau gối).", uuTien: ["Thiên Y", "Diên Niên", "Sinh Khí", "Phục Vị"] },
  bep: { ten: "Bếp nấu", nguoi: "chủ nhà (nữ chủ nhà nếu có)", doHuong: "Đặt điện thoại phẳng trên mặt bếp, đầu điện thoại chỉ về phía người đứng nấu (hướng mặt bếp nhìn ra).", uuTien: ["Thiên Y", "Sinh Khí", "Diên Niên", "Phục Vị"] },
  ban_tho: { ten: "Bàn thờ", nguoi: "gia chủ", doHuong: "Đứng sát bàn thờ, lưng quay vào bàn thờ, đầu điện thoại hướng ra phía trước (hướng bàn thờ nhìn ra).", uuTien: ["Diên Niên", "Sinh Khí", "Phục Vị", "Thiên Y"] },
  phong: { ten: "Vị trí một phòng trong nhà", nguoi: "gia chủ", doHuong: "Đứng ở giữa nhà, đầu điện thoại chỉ về phía căn phòng cần xem.", uuTien: [] }
};
var SAO_PHI_Y = {
  1: { hanh: 4, muc: "tot", y: "Nhất Bạch (Thuỷ): quý nhân, tài lộc, thăng tiến, tình duyên.", nen: "Hợp đặt cửa, phòng khách, bàn làm việc.", hoa: "Kích hoạt bằng nước (bể cá nhỏ, bình nước sạch), đồ kim loại." },
  2: { hanh: 2, muc: "xau", y: "Nhị Hắc (Thổ): sao bệnh tật, sức khoẻ sa sút.", nen: "Tránh để người già, người ốm, phụ nữ có thai ngủ ở đây; không nên động thổ.", hoa: "Dùng Kim để tiết Thổ: hồ lô đồng, chuông gió kim loại 6 ống, đồ đồng; tránh màu đỏ, vàng." },
  3: { hanh: 0, muc: "xau", y: "Tam Bích (Mộc): thị phi, cãi vã, kiện tụng.", nen: "Tránh đặt phòng họp, bàn đàm phán, giường vợ chồng.", hoa: "Dùng Hoả để tiết Mộc: đèn sáng, đồ màu đỏ, thảm đỏ; bớt cây xanh ở góc này." },
  4: { hanh: 0, muc: "tot", y: "Tứ Lục (Mộc): Văn Xương, học hành, thi cử, sáng tạo.", nen: "Hợp đặt bàn học, phòng làm việc, thư viện.", hoa: "Kích hoạt bằng cây xanh, bình nước có cây thuỷ sinh, sách vở." },
  5: { hanh: 2, muc: "xau", y: "Ngũ Hoàng (Thổ): hung tinh nặng nhất, tai nạn, tổn thất, bệnh nặng.", nen: "Không động thổ, khoan đục, sửa chữa; giữ yên tĩnh; không đặt cửa chính, giường.", hoa: "Dùng Kim mạnh: chuông gió 6 ống kim loại, đồ đồng; tránh màu đỏ, vàng, tránh đèn quá sáng." },
  6: { hanh: 3, muc: "tot", y: "Lục Bạch (Kim): quyền lực, quý nhân, thăng chức, hỗ trợ từ cấp trên.", nen: "Hợp phòng làm việc của lãnh đạo, phòng khách.", hoa: "Kích hoạt bằng đồ kim loại, màu trắng, đá." },
  7: { hanh: 3, muc: "xau", y: "Thất Xích (Kim): trộm cắp, hao tài, khẩu thiệt.", nen: "Cẩn thận két sắt, tài sản; khoá cửa sổ góc này.", hoa: "Dùng Thuỷ để tiết Kim: bình nước tĩnh, màu xanh dương, đen; tránh đồ kim loại." },
  8: { hanh: 2, muc: "tot", y: "Bát Bạch (Thổ): tài lộc, bất động sản, ổn định (đã qua đỉnh từ Vận 9 nhưng vẫn tốt).", nen: "Hợp đặt két, quầy thu ngân, cửa phụ.", hoa: "Kích hoạt bằng đá, gốm sứ, đèn vàng ấm." },
  9: { hanh: 1, muc: "tot", y: "Cửu Tử (Hoả): vượng khí của Vận 9 (2024–2043), hỷ sự, danh tiếng, phát triển.", nen: "Rất hợp đặt cửa chính, phòng khách, bàn làm việc chính.", hoa: "Kích hoạt bằng đèn sáng, cây xanh (Mộc sinh Hoả), màu đỏ, tím." }
};
var VAT_HANH = [
  "cây xanh, chậu cây, đồ gỗ, tranh cây cỏ, màu xanh lá",
  "đèn sáng, nến, đồ màu đỏ, hồng, tím, tranh mặt trời",
  "đá, gốm sứ, pha lê, đồ màu vàng, nâu đất",
  "đồ đồng, chuông gió kim loại, hồ lô đồng, đồ màu trắng, xám, bạc",
  "bể cá, bình nước, tiểu cảnh nước, tranh sông nước, màu đen, xanh dương"
];
var TIPS = {
  nha: ["Giữ khu vực trước cửa thoáng, sạch, đủ sáng.", "Tránh cửa chính nhìn thẳng ra cột điện, góc nhọn nhà đối diện, đường đâm thẳng vào nhà; nếu có thì đặt chậu cây lớn hoặc bình phong che bớt.", "Không để cửa chính thẳng hàng với cửa sau (khí đi thẳng ra ngoài); nếu có thì đặt bình phong, kệ hoặc rèm ở giữa."],
  van_phong: ["Phòng người đứng đầu nên ở vị trí sâu bên trong, không sát cửa ra vào.", "Quầy lễ tân đặt ở sảnh, sáng sủa, có cây xanh.", "Tránh lối đi đâm thẳng vào bàn lãnh đạo."],
  cua_hang: ["Quầy thu ngân đặt chéo góc với cửa, không đối thẳng cửa.", "Biển hiệu sáng, sạch; lối vào không bị che chắn.", "Hàng chủ lực bày ở phía cửa có sao tốt năm nay."],
  ban_lam_viec: ["Lưng ghế tựa tường hoặc vách chắc chắn, không quay lưng ra cửa hay lối đi.", "Ngồi ở vị trí nhìn thấy được cửa ra vào nhưng không đối thẳng cửa.", "Không ngồi dưới xà ngang, điều hoà thổi thẳng vào người."],
  giuong: ["Đầu giường tựa tường chắc, không kê dưới cửa sổ.", "Không đặt giường dưới xà ngang; gương không chiếu thẳng vào giường.", "Chân giường không chĩa thẳng ra cửa phòng; không kê sát tường nhà vệ sinh."],
  bep: ["Bếp không đối diện cửa chính, không nằm ngay cạnh bồn rửa hoặc tủ lạnh (Thuỷ khắc Hoả); nếu sát thì cách bằng một khoảng hoặc tấm gỗ.", "Lưng bếp tựa tường, không để trống phía sau hay dưới cửa sổ.", "Không đặt bếp ngay dưới hoặc đối diện cửa nhà vệ sinh."],
  ban_tho: ["Bàn thờ tựa tường chắc, phía sau không phải nhà vệ sinh hoặc bếp.", "Không đặt bàn thờ dưới xà ngang, đối diện cửa nhà vệ sinh hoặc ngay lối đi.", "Bàn thờ ở nơi cao ráo, yên tĩnh, đủ sáng."],
  phong: ["Phòng ngủ, phòng khách, phòng làm việc nên ở các góc tốt; nhà vệ sinh, kho, bếp nên ở các góc xấu.", "Góc có sao xấu năm nay: hạn chế sửa chữa, khoan đục."]
};
var PHONG_HOP = {
  "Sinh Khí": "phòng khách, phòng làm việc, phòng ngủ chủ nhà",
  "Thiên Y": "phòng ngủ (nhất là người lớn tuổi, người hay ốm)",
  "Diên Niên": "phòng ngủ vợ chồng, phòng khách, phòng ăn",
  "Phục Vị": "phòng thờ, phòng học, phòng làm việc riêng",
  "Hoạ Hại": "kho, nhà vệ sinh, phòng giặt",
  "Lục Sát": "nhà vệ sinh, nhà tắm, kho",
  "Ngũ Quỷ": "bếp, kho, nhà vệ sinh",
  "Tuyệt Mệnh": "nhà vệ sinh, kho, cầu thang"
};
var tiet = (d) => mod(DU_NIEN_INFO[d].hanh + 1, 5);
var HOA_DN = {
  "Hoạ Hại": { ngan: "đồ kim loại (đồng, inox)", vat: "chặn giấy bằng đồng, đồng hồ kim loại, tượng đồng nhỏ; màu trắng, xám, vàng kim", tranh: "đồ màu vàng đất, nâu, đá, gốm sứ", viec: "Giữ lời nói, kiểm tra kỹ giấy tờ, tránh hứa hẹn vội", viecWhy: "Hướng Hoạ Hại dễ sinh thị phi vặt, hao hụt nhỏ." },
  "Lục Sát": { ngan: "chậu cây xanh lá to", vat: "kim tiền, trầu bà, lưỡi hổ, đồ gỗ; màu xanh lá", tranh: "bể cá, bình nước, đồ màu đen, xanh dương", viec: "Tránh tranh luận, đàm phán căng thẳng khi đang quay về hướng này", viecWhy: "Hướng Lục Sát dễ sinh cãi vã, rắc rối tình cảm, mất tập trung." },
  "Ngũ Quỷ": { ngan: "đá, gốm sứ, pha lê", vat: "quả cầu đá, bình gốm, pha lê; màu vàng, nâu đất", tranh: "đèn đỏ, đồ màu đỏ, tím, nhiều cây xanh", viec: "Cẩn thận tiền bạc, giấy tờ tài chính, thiết bị điện; đề phòng tiểu nhân", viecWhy: "Hướng Ngũ Quỷ dễ hao tài, mất mát, cháy chập." },
  "Tuyệt Mệnh": { ngan: "bình nước sạch hoặc bể cá nhỏ", vat: "bình nước, bể cá nhỏ, tranh sông nước; màu đen, xanh dương", tranh: "đồ kim loại, đồ màu trắng, bạc", viec: "Hạn chế ngồi, nằm lâu; tránh quyết định lớn khi đang quay về hướng này", viecWhy: "Tuyệt Mệnh là hướng xấu nhất với tuổi; nên ưu tiên đổi hướng khi có thể." }
};
var VERB = { nha: "Cửa chính quay về", van_phong: "Cửa trụ sở quay về", cua_hang: "Cửa hàng quay về", ban_lam_viec: "Đang ngồi quay mặt về", giuong: "Đầu giường quay về", bep: "Mặt bếp nhìn về", ban_tho: "Bàn thờ nhìn về", phong: "Góc" };
var CHO_DAT = { nha: "hai bên cửa chính hoặc ngay sảnh vào", van_phong: "hai bên cửa, quầy lễ tân", cua_hang: "hai bên cửa, quầy thu ngân", ban_lam_viec: "trên bàn, phía trước mặt hoặc góc bàn", giuong: "trên tab đầu giường", bep: "ở cửa bếp hoặc trên kệ bếp (không đặt nước sát lửa)", ban_tho: "hai bên bàn thờ", phong: "trong góc này" };
var HUONG_LIST = ["Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"];
function bangPhiTinh(grid, yd, mark) {
  const order = ["Trung cung", "Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"];
  return order.map((c) => {
    const n = grid[c], s = SAO_PHI_Y[n];
    const tags = [c === mark ? "vị trí đang xem" : "", c === yd.thaiTue ? "Thái Tuế" : "", c === yd.tuePha ? "Tuế Phá" : "", c === yd.tamSat ? "Tam Sát" : ""].filter(Boolean);
    return { cung: c, sao: n, ten: SAO_PHI[n], muc: s.muc, y: s.y, nen: s.nen, hoa: s.hoa, tag: tags.join(", ") || undefined };
  });
}
function concludeView(obj, deg, p, date) {
  const dt = DOI_TUONG[obj];
  const h = huong8(deg), s = son24(deg);
  const bt = BAT_TRACH[p.cungPhi];
  const dn = duNienOf(p.cungPhi, h);
  const good = DU_NIEN_TOT.has(dn);
  const ys = annualFlyingStars(date.day, date.month, date.year), ms = monthlyFlyingStars(date.day, date.month, date.year);
  const yd = yearDirections(date.day, date.month, date.year);
  const best = dt.uuTien.map((d) => ({ d, huong: bt[DU_NIEN.indexOf(d)] }));
  const warn = [];
  if (s.khongVong)
    warn.push({ text: "Độ đo nằm sát ranh giới hai hướng (Không vong)", why: "Lệch 1–2° là sang hướng khác: đo lại 3 lần ở 3 điểm, máy để phẳng, xa đồ sắt, ô tô, tủ điện." });
  else if (s.kiemHuong)
    warn.push({ text: "Độ đo gần ranh giới hai sơn (kiêm hướng)", why: "Nên đo lại 3 lần để chắc chắn." });
  let conclusion;
  let pos = h;
  const tot = [], xau = [], nen = [], khongNen = [];
  if (obj === "nha" || obj === "van_phong" || obj === "cua_hang") {
    const c = concludeHouse(deg, p, date).conclusion;
    const who = dt.nguoi;
    conclusion = {
      ...c,
      headline: c.headline.replace(/^Nhà hướng/, obj === "nha" ? "Nhà hướng" : obj === "van_phong" ? "Trụ sở hướng" : "Cửa hàng hướng").replace("gia chủ", who),
      tot: c.tot.map((x) => ({ ...x, text: x.text.replace("Hướng cửa", "Hướng cửa chính") }))
    };
    if (obj === "cua_hang")
      conclusion.nen.push({ text: `Đặt quầy thu ngân, két ở góc ${bt[0]} (Sinh Khí) hoặc góc có sao 8, 9, 1 năm nay`, why: "Góc tài lộc theo tuổi chủ và theo phi tinh năm." });
    if (obj === "van_phong")
      conclusion.nen.push({ text: `Bàn người đứng đầu quay mặt về ${bt[0]} (Sinh Khí) hoặc ${bt[3]} (Phục Vị)`, why: "Hướng tốt cho công danh, ổn định của người đứng đầu." });
  } else if (obj === "bep") {
    const toa = huong8(deg + 180), dnT = duNienOf(p.cungPhi, toa);
    const ok = good && !DU_NIEN_TOT.has(dnT);
    (good ? tot : xau).push({ text: `Mặt bếp nhìn về ${h}: ${dn}`, why: good ? "Hướng cát: lửa bếp đón khí tốt." : "Hướng hung: nên xoay mặt bếp sang hướng tốt." });
    (!DU_NIEN_TOT.has(dnT) ? tot : xau).push({ text: `Lưng bếp (toạ) ở ${toa}: ${dnT}`, why: !DU_NIEN_TOT.has(dnT) ? "Toạ hung: lửa bếp “đốt” cái xấu, đúng nguyên tắc." : "Toạ cát: lửa bếp đè lên cung tốt, làm hao khí tốt của nhà." });
    nen.push({ text: `Mặt bếp nhìn về ${best[0].huong} (${best[0].d}) hoặc ${best[1].huong} (${best[1].d}), lưng bếp tựa về một hướng xấu (${bt.slice(4).join(", ")})`, why: "Nguyên tắc “toạ hung hướng cát” của bếp." });
    khongNen.push({ text: "Đặt bếp đối diện cửa chính, sát bồn rửa, dưới cửa sổ", why: "Lửa bếp bị gió, nước xung." });
    conclusion = { tone: ok ? "tot" : good || !DU_NIEN_TOT.has(dnT) ? "trung" : "xau", headline: `Bếp nhìn về ${h} ${deg}°, lưng về ${toa}: ${ok ? "đúng “toạ hung hướng cát”, tốt" : good ? "hướng tốt nhưng lưng bếp đè cung tốt" : !DU_NIEN_TOT.has(dnT) ? "lưng bếp đúng nhưng mặt bếp nhìn hướng xấu" : "chưa hợp, nên xoay lại"} với ${dt.nguoi} cung ${p.cungPhi}.`, tot, xau, nen, khongNen };
  } else if (obj === "phong") {
    pos = h;
    (good ? tot : xau).push({ text: `Góc ${h} của nhà là cung ${dn}`, why: DU_NIEN_INFO[dn].y + "." });
    nen.push({ text: `Dùng góc này làm ${PHONG_HOP[dn]}`, why: good ? "Góc tốt nên dành cho nơi ở, làm việc." : "Góc xấu nên dành cho việc phụ để “đè” hung khí." });
    if (!good)
      khongNen.push({ text: "Đặt phòng ngủ chính, bàn thờ, phòng làm việc ở góc này", why: `Cung ${dn} theo tuổi ${dt.nguoi}.` });
    conclusion = { tone: good ? dn === "Sinh Khí" ? "tot" : "kha" : dn === "Tuyệt Mệnh" || dn === "Ngũ Quỷ" ? "xau" : "trung", headline: `Góc ${h} của nhà là cung ${dn} với ${dt.nguoi} cung ${p.cungPhi}: ${good ? "góc tốt" : "góc xấu"}, hợp làm ${PHONG_HOP[dn]}.`, tot, xau, nen, khongNen };
  } else {
    const ten = dt.ten.toLowerCase();
    (good ? tot : xau).push({ text: `${dt.ten} quay về ${h}: ${dn}`, why: DU_NIEN_INFO[dn].y + "." });
    if (good && dn !== dt.uuTien[0])
      nen.push({ text: `Nếu được, chọn ${best[0].huong} (${best[0].d})`, why: `${best[0].d} là hướng phù hợp nhất cho ${ten}.` });
    if (!good)
      nen.push({ text: `Xoay ${ten} về ${best[0].huong} (${best[0].d}) hoặc ${best[1].huong} (${best[1].d})`, why: `Hai hướng phù hợp nhất cho ${ten} theo cung ${p.cungPhi}.` });
    khongNen.push({ text: `Để ${ten} quay về ${bt[7]} (Tuyệt Mệnh) hoặc ${bt[6]} (Ngũ Quỷ)`, why: "Hai hướng xấu nhất với tuổi." });
    conclusion = { tone: good ? dt.uuTien.slice(0, 2).includes(dn) ? "tot" : "kha" : dn === "Tuyệt Mệnh" || dn === "Ngũ Quỷ" ? "xau" : "trung", headline: `${dt.ten} quay về ${h} ${deg}° (sơn ${s.son}) là ${dn} với ${dt.nguoi} cung ${p.cungPhi}: ${good ? dt.uuTien.slice(0, 2).includes(dn) ? "rất hợp" : "hợp" : "chưa hợp, nên điều chỉnh"}.`, tot, xau, nen, khongNen };
  }
  if (obj !== "phong") {
    const goods = HUONG_LIST.map((x, i) => ({ huong: x, c: i * 45, dn: duNienOf(p.cungPhi, x) })).filter((x) => DU_NIEN_TOT.has(x.dn));
    const near = goods.map((x) => ({ ...x, rot: (x.c - deg + 540) % 360 - 180 })).sort((a, b) => Math.abs(a.rot) - Math.abs(b.rot))[0];
    const rotTxt = (r) => `${Math.abs(Math.round(r))}° ${r >= 0 ? "sang phải (theo chiều kim đồng hồ)" : "sang trái (ngược chiều kim đồng hồ)"}`;
    const verdict = good ? dt.uuTien[0] === dn ? "tốt nhất" : "tốt" : dn === "Tuyệt Mệnh" ? "xấu nhất" : dn === "Ngũ Quỷ" ? "xấu" : "xấu nhẹ";
    const giu = [], tranh = [];
    if (!good) {
      const hz = HOA_DN[dn], hT2 = tiet(dn);
      giu.push({ text: `Giữ nguyên hướng: đặt ${hz.ngan} ${CHO_DAT[obj]}`, why: `Hướng ${dn} do sao ${DU_NIEN_INFO[dn].sao} (hành ${HANH[DU_NIEN_INFO[dn].hanh]}) chủ quản; hành ${HANH[hT2]} rút bớt khí xấu. Gợi ý: ${hz.vat}.` });
      if (obj === "ban_lam_viec") {
        giu.push({ text: `Việc quan trọng (ký kết, gọi khách, họp) thì xoay ghế về ${best[0].huong} (${best[0].d})`, why: "Không cần dời bàn: chỉ cần lúc làm việc quan trọng ngồi quay mặt về hướng tốt." });
        giu.push({ text: "Lưng ghế tựa tường hoặc dùng ghế lưng cao", why: "Có “chỗ dựa” vững giúp giảm ảnh hưởng của hướng xấu." });
      }
      if (obj === "giuong") {
        const opp = duNienOf(p.cungPhi, huong8(deg + 180));
        if (DU_NIEN_TOT.has(opp))
          giu.push({ text: `Đảo đầu nằm sang phía ${huong8(deg + 180)} (${opp})`, why: "Không cần kê lại giường: chỉ đổi gối sang đầu kia là đầu quay về hướng tốt." });
        giu.push({ text: "Đầu giường tựa tường chắc, không có gương chiếu vào giường", why: "Giảm động khí khi ngủ." });
      }
      if (obj === "nha" || obj === "van_phong" || obj === "cua_hang") {
        giu.push({ text: "Đặt bình phong, kệ hoặc chậu cây lớn sau cửa để khí đi vòng, không lao thẳng vào nhà", why: "Làm “lệch” luồng khí từ hướng xấu đi vào." });
        giu.push({ text: `Ưu tiên ra vào bằng cửa phụ, cổng hoặc lối đi quay về ${best[0].huong}, ${best[1].huong} nếu có`, why: "Khí vào nhà theo lối đi chính mà người dùng hằng ngày." });
      }
      if (obj === "bep")
        giu.push({ text: "Xoay riêng bếp nấu (bếp từ, bếp ga rời) trên mặt bàn bếp cho mặt bếp về hướng tốt", why: "Không cần làm lại tủ bếp." });
      if (obj === "ban_tho")
        giu.push({ text: "Giữ bàn thờ sạch, đèn thờ sáng, phía sau tựa tường chắc", why: "Giảm bớt ảnh hưởng khi chưa đổi được hướng." });
      if (Math.abs(near.rot) <= 45 && obj !== "nha" && obj !== "van_phong" && obj !== "cua_hang")
        giu.push({ text: `Nếu xoay được một chút: xoay ${rotTxt(near.rot)} là sang ${near.huong} (${near.dn})`, why: "Hướng tốt gần nhất với hướng đang đo, chỉ cần chỉnh lệch bàn, giường." });
      giu.push({ text: hz.viec, why: hz.viecWhy });
      tranh.push({ text: `Để ${hz.tranh} ở phía này`, why: `Các thứ này thuộc hành ${HANH[mod(DU_NIEN_INFO[dn].hanh + 4, 5)]}, nuôi sao ${DU_NIEN_INFO[dn].sao} mạnh thêm.` });
    } else {
      const hn = DU_NIEN_INFO[dn].hanh;
      giu.push({ text: `Giữ nguyên hướng ${h} (${dn})`, why: `${DU_NIEN_INFO[dn].y}.` });
      giu.push({ text: `Tăng cường: đặt ${VAT_HANH[mod(hn + 4, 5)].split(",").slice(0, 2).join(",")} ${CHO_DAT[obj]}`, why: `Hành ${HANH[mod(hn + 4, 5)]} sinh cho sao ${DU_NIEN_INFO[dn].sao} (hành ${HANH[hn]}).` });
    }
    conclusion.nen = [...giu, ...conclusion.nen.filter((x) => !giu.some((g) => g.text === x.text) && x.text !== "Hoá giải hướng cửa")];
    if (!good) {
      const cap = dn === "Tuyệt Mệnh" || dn === "Ngũ Quỷ" ? "xau" : "trung";
      const order = ["tot", "kha", "trung", "xau"];
      if (obj !== "bep" && order.indexOf(conclusion.tone) < order.indexOf(cap))
        conclusion.tone = cap;
    }
    conclusion.khongNen = [...tranh, ...conclusion.khongNen];
    conclusion.headline = `${VERB[obj]} ${h} ${deg}° (sơn ${s.son}): là ${dn} với tuổi ${p.tuoi} (cung ${p.cungPhi}), ${verdict}.` + (obj === "bep" ? ` Lưng bếp ở ${huong8(deg + 180)} (${duNienOf(p.cungPhi, huong8(deg + 180))}).` : "") + (good ? " Giữ nguyên và tăng cường theo gợi ý." : ` Nếu giữ nguyên hướng này, làm các việc ở mục “Nên làm” để hạn chế${Math.abs(near.rot) <= 45 && !["nha", "van_phong", "cua_hang"].includes(obj) ? `; hoặc xoay ${rotTxt(near.rot)} sang ${near.huong} (${near.dn})` : ""}.`);
  }
  conclusion.xau.push(...warn);
  if (warn.length && conclusion.tone === "tot")
    conclusion.tone = "kha";
  const starPos = ["ban_lam_viec", "giuong", "ban_tho"].includes(obj) ? null : pos;
  const pa = [];
  const hT = obj === "bep" ? null : tiet(dn);
  if (obj === "bep") {
    pa.push({ label: "Phương án: Xoay mặt bếp", value: `Mặt bếp nhìn về ${best[0].huong} hoặc ${best[1].huong}`, tone: "tot", body: [
      `Đặt bếp sao cho mặt bếp (phía người nấu đứng) nhìn về ${best[0].huong} (${best[0].d}) hoặc ${best[1].huong} (${best[1].d}), lưng bếp tựa về một trong các hướng xấu: ${bt.slice(4).join(", ")}.`,
      "Nếu không xoay được cả bếp, có thể xoay riêng bếp nấu (bếp từ, bếp ga rời) trên mặt bàn bếp."
    ] });
  } else if (obj !== "phong") {
    const target = obj === "nha" || obj === "van_phong" || obj === "cua_hang" ? "cửa" : dt.ten.toLowerCase();
    pa.push({ label: good ? "Giữ hướng hiện tại" : `Phương án: Đổi hướng ${target}`, value: good ? `${h} là ${dn}, không cần đổi` : `Về ${best[0].huong} (${best[0].d}) hoặc ${best[1].huong} (${best[1].d})`, tone: good ? "tot" : "kha", body: good ? [`Hướng ${h} là ${dn}: ${DU_NIEN_INFO[dn].y.toLowerCase()}.`, `Thứ tự ưu tiên cho ${dt.ten.toLowerCase()}: ${best.map((b) => `${b.huong} (${b.d})`).join(", ")}.`] : [
      `Cách khắc phục triệt để nhất: ${obj === "nha" || obj === "van_phong" || obj === "cua_hang" ? "mở hoặc dùng cửa chính, cửa phụ quay về hướng tốt; nếu không đổi được cửa thì xoay hướng cổng, hướng bậc tam cấp, hoặc lối đi vào để khí vào nhà theo hướng tốt" : `xoay ${dt.ten.toLowerCase()} sang hướng tốt`}.`,
      `Thứ tự ưu tiên: ${best.map((b) => `${b.huong} (${b.d})`).join(", ")}.`
    ] });
  }
  if (obj === "nha" || obj === "van_phong" || obj === "cua_hang") {
    pa.push({ label: good ? "Bố trí trong nhà" : "Phương án: Bù bằng bố trí bên trong", value: `Giường, bàn, bàn thờ về ${best.slice(0, 3).map((b) => b.huong).join(", ")}`, tone: "tot", body: [
      `Khi hướng cửa chưa đổi được, kê giường (đầu giường), bàn làm việc (hướng mặt), bàn thờ, bếp (mặt bếp) quay về các hướng tốt: ${best.map((b) => `${b.huong} (${b.d})`).join(", ")}.`,
      `Nhà vệ sinh, kho, cầu thang đặt ở các góc xấu: ${bt.slice(4).map((x, i) => `${x} (${DU_NIEN[i + 4]})`).join(", ")}.`,
      "Dùng tab này với lựa chọn “Bàn làm việc”, “Giường ngủ”, “Bếp”, “Bàn thờ” để kiểm tra từng thứ."
    ] });
  }
  if (!good && hT !== null && obj === "phong") {
    pa.push({ label: "Phương án: Hoá giải bằng ngũ hành", value: `Dùng hành ${HANH[hT]} để tiết sao ${DU_NIEN_INFO[dn].sao}`, tone: "kha", body: [
      `Hướng ${dn} do sao ${DU_NIEN_INFO[dn].sao} (hành ${HANH[DU_NIEN_INFO[dn].hanh]}) chủ quản. Dùng hành ${HANH[hT]} (hành mà sao này sinh ra) để rút bớt khí xấu.`,
      `Vật phẩm, màu sắc gợi ý đặt ở ${obj === "phong" ? "góc này" : "khu vực cửa, sảnh hoặc ngay phía trước"}: ${VAT_HANH[hT]}.`,
      `Tránh dùng nhiều đồ thuộc hành ${HANH[mod(DU_NIEN_INFO[dn].hanh + 4, 5)]} (${VAT_HANH[mod(DU_NIEN_INFO[dn].hanh + 4, 5)]}) vì làm sao xấu mạnh thêm.`,
      "Hoá giải ngũ hành chỉ giảm bớt, không thay được việc đổi hướng."
    ] });
  }
  if (good && obj !== "bep") {
    const hn = DU_NIEN_INFO[dn].hanh;
    pa.push({ label: "Tăng cường điểm tốt", value: `Dùng hành ${HANH[mod(hn + 4, 5)]}, ${HANH[hn]}`, tone: "tot", body: [
      `Sao ${DU_NIEN_INFO[dn].sao} (hành ${HANH[hn]}) chủ quản hướng này. Thêm đồ thuộc hành ${HANH[mod(hn + 4, 5)]} (sinh cho sao) hoặc cùng hành ${HANH[hn]} để tăng khí tốt.`,
      `Gợi ý: ${VAT_HANH[mod(hn + 4, 5)]}; hoặc ${VAT_HANH[hn]}.`
    ] });
  }
  if (starPos) {
    const n = ys.grid[starPos], si = SAO_PHI_Y[n];
    pa.push({ label: `Phi tinh năm ${ys.solarYear} tại ${starPos}`, value: `Sao ${n} ${SAO_PHI[n]} · ${si.muc === "tot" ? "tốt" : "cần hoá giải"}`, tone: si.muc, body: [si.y, si.nen, (si.muc === "tot" ? "Kích hoạt: " : "Hoá giải: ") + si.hoa] });
  }
  pa.push({ label: "Lưu ý bố trí", value: `${TIPS[obj].length} điều nên kiểm tra`, body: TIPS[obj] });
  pa.push({ label: "Đo lại cho chắc", value: `${deg}° · sơn ${s.son}${s.khongVong || s.kiemHuong ? " · gần ranh giới" : ""}`, tone: s.khongVong ? "xau" : s.kiemHuong ? "trung" : "tot", body: [
    dt.doHuong,
    "Đo 3 lần ở 3 điểm cách nhau 1–2 m, máy để phẳng, tránh xa cửa sắt, ô tô, tủ điện, loa. Nếu các lần lệch nhau quá 5° thì đo lại.",
    `Mỗi hướng rộng 45°, mỗi sơn rộng 15°. Hướng ${h} từ ${mod(["Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"].indexOf(h) * 45 - 22.5, 360)}° đến ${mod(["Bắc", "Đông Bắc", "Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc"].indexOf(h) * 45 + 22.5, 360)}°.`
  ] });
  if (!good && obj !== "phong" && HOA_DN[dn]) {
    const hz = HOA_DN[dn];
    pa.unshift({ label: `Phương án: Giữ nguyên hướng ${h} ${deg}°, hạn chế cái xấu`, value: `Dùng hành ${HANH[tiet(dn)]}: ${hz.ngan}`, tone: "kha", body: [
      `Đặt ${CHO_DAT[obj]}: ${hz.ngan} (${hz.vat}).`,
      `Tránh để ở phía này: ${hz.tranh}.`,
      `${hz.viec}. ${hz.viecWhy}`,
      "Cách này giảm bớt ảnh hưởng, không bằng đổi hướng; nên dùng khi chưa thể xoay hoặc dời được."
    ] });
  }
  let k = 0;
  for (const it of pa)
    if (it.label.startsWith("Phương án:"))
      it.label = it.label.replace("Phương án:", `Phương án ${++k}:`);
  const phuongAn = { id: "khac-phuc", title: good && obj !== "bep" ? "Cách tận dụng và lưu ý" : "Phương án khắc phục, hoá giải", color: "gold", intro: "Các phương án xếp theo mức hiệu quả: đổi hướng là triệt để nhất, hoá giải ngũ hành chỉ giảm bớt. Bấm từng mục để xem cách làm.", items: pa };
  const tam = { id: "tam-huong", title: `8 hướng của ${dt.nguoi} (cung ${p.cungPhi})`, color: "blue", intro: `Bảng Bát Trạch: dùng cho mọi đồ vật. Hướng đang xem được đánh dấu.`, items: DU_NIEN.map((d, i) => ({
    label: `${bt[i]}${bt[i] === h ? " · đang xem" : ""}`,
    value: `${d} · ${DU_NIEN_INFO[d].y}`,
    tone: i < 4 ? i === 0 ? "tot" : "kha" : i >= 6 ? "xau" : "trung",
    body: [i < 4 ? `Hướng tốt (sao ${DU_NIEN_INFO[d].sao}). Hợp làm: ${PHONG_HOP[d]}.` : `Hướng xấu (sao ${DU_NIEN_INFO[d].sao}). Chỉ nên đặt: ${PHONG_HOP[d]}. Hoá giải bằng hành ${HANH[tiet(d)]}: ${VAT_HANH[tiet(d)]}.`]
  })) };
  const mk = starPos ?? undefined;
  const bY = bangPhiTinh(ys.grid, yd, mk), bM = bangPhiTinh(ms.grid, yd, mk);
  const goodY = bY.filter((x) => x.muc === "tot" && x.cung !== "Trung cung"), badY = bY.filter((x) => x.muc === "xau" && x.cung !== "Trung cung");
  const ptConcl = {
    tone: starPos ? SAO_PHI_Y[ys.grid[starPos]].muc === "tot" ? "tot" : "trung" : "kha",
    headline: `Năm ${ys.solarYear} (tính từ Lập xuân): sao ${ys.center} ${SAO_PHI[ys.center]} nhập trung cung. ${starPos ? `Vị trí đang xem (${starPos}) gặp sao ${ys.grid[starPos]} ${SAO_PHI[ys.grid[starPos]]}: ${SAO_PHI_Y[ys.grid[starPos]].muc === "tot" ? "tốt" : "cần hoá giải"}.` : "Đồ vật này xét theo hướng nên phi tinh chỉ để tham khảo khi chọn chỗ đặt."}`,
    tot: goodY.map((x) => ({ text: `${x.cung}: sao ${x.sao} ${x.ten}`, why: x.y })),
    xau: badY.map((x) => ({ text: `${x.cung}: sao ${x.sao} ${x.ten}`, why: x.y })),
    nen: goodY.map((x) => ({ text: `Kích hoạt góc ${x.cung}`, why: x.hoa })),
    khongNen: [
      ...badY.map((x) => ({ text: `Góc ${x.cung}: ${x.nen.split(";")[0].toLowerCase()}`, why: x.hoa })),
      { text: `Động thổ, sửa chữa lớn ở ${yd.thaiTue} (Thái Tuế), ${yd.tuePha} (Tuế Phá), ${yd.tamSat} (Tam Sát)`, why: `Ba phương kỵ động thổ của năm ${yd.yearChi}.` }
    ]
  };
  const toEx = (b) => b.map((x) => ({ label: `${x.cung}${x.tag ? " · " + x.tag : ""}`, value: `Sao ${x.sao} ${x.ten}`, tone: x.muc, body: [x.y, x.nen, (x.muc === "tot" ? "Kích hoạt: " : "Hoá giải: ") + x.hoa, ...x.tag && /Thái Tuế|Tuế Phá|Tam Sát/.test(x.tag) ? [`Phương ${x.tag.replace("vị trí đang xem, ", "")} của năm: không động thổ, khoan đục, sửa chữa lớn ở đây.`] : []] }));
  const phiTinh = [
    { id: "pt-nam", title: `Phi tinh năm ${ys.solarYear}: 9 cung`, color: "red", intro: "Mỗi năm 9 sao bay vào 9 cung của ngôi nhà (chia nhà thành 9 ô theo hướng, tính từ tâm nhà). Sao tốt: 1, 4, 6, 8, 9; sao xấu: 2, 3, 5, 7.", items: toEx(bY) },
    { id: "pt-thang", title: `Phi tinh tháng này: sao ${ms.center} nhập trung`, color: "plum", intro: "Sao tháng đổi theo tiết khí (khoảng ngày 4–8 dương lịch mỗi tháng). Khi sao xấu của tháng trùng sao xấu của năm ở cùng một cung thì cung đó cần cẩn thận gấp đôi.", items: toEx(bM).map((x, i) => bY[i].muc === "xau" && bM[i].muc === "xau" ? { ...x, label: x.label + " · trùng sao xấu năm", tone: "xau" } : x) }
  ];
  return { doiTuong: dt, huong: h, son: s.son, duNien: dn, good, conclusion, phuongAn, tamHuong: tam, ys, ms, yd, phiTinh: { conclusion: ptConcl, sections: phiTinh, gridY: ys.grid, gridM: ms.grid } };
}
// src/compat.ts
var QUAN_HE = {
  vo_chong: { ten: "Vợ chồng, người yêu", a: "Người 1", b: "Người 2" },
  doi_tac: { ten: "Đối tác làm ăn", a: "Người 1", b: "Đối tác" },
  cap_tren: { ten: "Cấp trên – cấp dưới", a: "Cấp trên", b: "Cấp dưới" },
  dong_nghiep: { ten: "Đồng nghiệp, bạn bè", a: "Người 1", b: "Người 2" },
  gia_dinh: { ten: "Cha mẹ – con cái", a: "Cha/mẹ", b: "Con" },
  anh_em: { ten: "Anh chị – em", a: "Anh/chị", b: "Em" }
};
var VAT = ["cây xanh, đồ gỗ, màu xanh lá", "đèn sáng, màu đỏ, hồng, tím", "đá, gốm sứ, màu vàng, nâu", "đồ kim loại, màu trắng, xám, bạc", "bể cá, bình nước, màu đen, xanh dương"];
var hIdx = (p) => HANH.indexOf(p.hanhNapAm);
var nm = (p, d) => `${p.input.name || d} (${p.tuoi})`;
function explainCompat(a, b, rel, viewYear) {
  const q = QUAN_HE[rel];
  const A = nm(a, q.a), B = nm(b, q.b);
  const qa = a.input.name || q.a, qb = b.input.name || q.b;
  const W = rel === "anh_em" ? { cp: 1, chi: 1.25, nh: 1.5, can: 1 } : undefined;
  const base = concludeCompat(a, b, W);
  const score = W ? Math.max(0, Math.min(100, Math.round((base.total - base.min) / (base.max - base.min) * 100))) : Math.max(0, Math.min(100, Math.round((base.total + 7) / 13.5 * 100)));
  const ha = hIdx(a), hb = hIdx(b);
  const cpAB = hopCungPhi(a.cungPhi, b.cungPhi), cpBA = hopCungPhi(b.cungPhi, a.cungPhi);
  const sameGroup = a.nhom === b.nhom;
  const r = quanHeHanh(ha, hb);
  const chiRel = isTamHop(a.chi, b.chi) && a.chi !== b.chi ? ["Tam hợp", "tot", "Hai tuổi cùng một bộ tam hợp: hiểu nhau, cùng chí hướng, hỗ trợ nhau mạnh nhất."] : isLucHop(a.chi, b.chi) ? ["Lục hợp", "tot", "Cặp lục hợp (nhị hợp): hoà hợp tình cảm, dễ gắn bó lâu dài."] : a.chi === b.chi ? ["Cùng tuổi", "trung", "Cùng con giáp: dễ hiểu nhau nhưng cũng dễ “đụng” cá tính; bình thường."] : isXung(a.chi, b.chi) ? ["Lục xung", "xau", "Hai chi đối xung (trong tứ hành xung): quan điểm, nhịp sống trái ngược, dễ va chạm."] : isHai(a.chi, b.chi) ? ["Lục hại", "xau", "Cặp lục hại: dễ hiểu lầm, ngấm ngầm làm hại lợi ích của nhau."] : isHinh(a.chi, b.chi) ? ["Tương hình", "trung", "Cặp tương hình: dễ xích mích, thị phi, kiện tụng nhỏ."] : isPha(a.chi, b.chi) ? ["Tương phá", "trung", "Cặp tương phá: kế hoạch chung dễ đổ vỡ giữa chừng."] : ["Bình thường", "trung", "Hai chi không hợp không xung."];
  const nap = {
    dong: [`Cùng hành ${a.hanhNapAm}`, "tot", "Cùng hành: tương trợ, dễ đồng điệu (lưỡng Hoả, lưỡng Mộc có sách cho là “thành lâm”, “thành viêm”, nhìn chung tốt)."],
    sinh: [`${a.hanhNapAm} sinh ${b.hanhNapAm}`, "tot", `${A} nâng đỡ, hy sinh cho ${B}; quan hệ thuận.`],
    duoc_sinh: [`${b.hanhNapAm} sinh ${a.hanhNapAm}`, "tot", `${B} nâng đỡ, giúp ${A}; quan hệ thuận.`],
    khac: [`${a.hanhNapAm} khắc ${b.hanhNapAm}`, "xau", `${A} lấn át, áp đặt ${B}; ${B} dễ chịu thiệt.`],
    bi_khac: [`${b.hanhNapAm} khắc ${a.hanhNapAm}`, "xau", `${B} lấn át, áp đặt ${A}; ${A} dễ chịu thiệt.`]
  }[r];
  const canRel = CAN_HOP[a.can] === b.can ? ["Ngũ hợp", "tot", `Can ${CAN[a.can]} hợp can ${CAN[b.can]}: dễ đồng lòng, hợp tác.`] : isCanXung(a.can, b.can) ? ["Tương xung", "xau", `Can ${CAN[a.can]} xung can ${CAN[b.can]}: hay bất đồng trong cách làm.`] : ["Bình thường", "trung", "Thiên can không hợp không xung."];
  const mat = [
    { label: "Địa chi (con giáp)", value: `${CHI[a.chi]} – ${CHI[b.chi]}: ${chiRel[0]}`, tone: chiRel[1], body: [chiRel[2], "Địa chi là yếu tố người ta xem nhiều nhất khi “xem tuổi”, phản ánh tính cách và nhịp sống.", "Thang mức: tam hợp, lục hợp tốt nhất; lục xung xấu nhất; lục hại, tương hình, tương phá xấu nhẹ hơn."] },
    { label: "Mệnh (nạp âm)", value: `${a.napAm} – ${b.napAm}: ${nap[0]}`, tone: nap[1], body: [nap[2], `${A} mệnh ${a.napAm} (${a.hanhNapAm}); ${B} mệnh ${b.napAm} (${b.hanhNapAm}).`, "Mệnh nạp âm cho biết hai người bổ trợ hay kìm hãm nhau trong cuộc sống, làm ăn."] },
    { label: "Thiên can", value: `${CAN[a.can]} – ${CAN[b.can]}: ${canRel[0]}`, tone: canRel[1], body: [canRel[2], "Năm cặp ngũ hợp: Giáp–Kỷ, Ất–Canh, Bính–Tân, Đinh–Nhâm, Mậu–Quý. Can xung là các can cách nhau 6 vị trí và khắc nhau."] },
    { label: "Cung phi (Bát Trạch)", value: `${a.cungPhi} – ${b.cungPhi}: ${cpAB.duNien}`, tone: cpAB.tot ? "tot" : "xau", body: [
      `Với ${A} (cung ${a.cungPhi}), người cung ${b.cungPhi} rơi vào ${cpAB.duNien}: ${DU_NIEN_INFO[cpAB.duNien].y.toLowerCase()}. Ngược lại, với ${B}, cung ${a.cungPhi} là ${cpBA.duNien}.`,
      sameGroup ? `Hai người cùng ${a.nhom}: dễ chọn được hướng nhà, hướng giường hợp cả hai.` : `Một người ${a.nhom}, một người ${b.nhom}: hướng tốt của người này là hướng xấu của người kia, cần chọn hướng theo người trụ cột rồi bù cho người còn lại.`,
      "Cung phi quan trọng nhất với vợ chồng và người ở chung một nhà."
    ] }
  ];
  if (a.tuTru && b.tuTru) {
    const da = CAN.indexOf(a.tuTru.day.split(" ")[0]), db = CAN.indexOf(b.tuTru.day.split(" ")[0]);
    const rr = quanHeHanh(CAN_HANH[da], CAN_HANH[db]);
    const hop = CAN_HOP[da] === db;
    mat.push({ label: "Nhật chủ (Tứ trụ)", value: `${CAN[da]} – ${CAN[db]}: ${hop ? "ngũ hợp" : { dong: "cùng hành", sinh: "người 1 sinh người 2", duoc_sinh: "người 2 sinh người 1", khac: "người 1 khắc người 2", bi_khac: "người 2 khắc người 1" }[rr]}`, tone: hop || rr === "sinh" || rr === "duoc_sinh" ? "tot" : rr === "dong" ? "trung" : "xau", body: [
      "Nhật chủ là can ngày sinh, đại diện bản thân mỗi người. Hai nhật chủ hợp hoặc sinh nhau thì tính cách bổ trợ; khắc nhau thì dễ lấn át.",
      "Phần này cần ngày sinh chính xác; giờ sinh không bắt buộc."
    ] });
  }
  const years = [];
  if (rel === "vo_chong" || rel === "doi_tac" || rel === "anh_em") {
    for (let y = viewYear;y < viewYear + 6; y++) {
      const ha_ = hanNam(a.lunarBirth.year, a.input.gender, y), hb_ = hanNam(b.lunarBirth.year, b.input.gender, y);
      const nu = a.input.gender === "nu" ? ha_ : b.input.gender === "nu" ? hb_ : null;
      const bad = [];
      if (rel === "vo_chong" && nu?.kimLau)
        bad.push(`người nữ phạm ${nu.kimLau}`);
      if (ha_.tamTai)
        bad.push(`${qa} phạm Tam Tai`);
      if (hb_.tamTai)
        bad.push(`${qb} phạm Tam Tai`);
      const lamNha = [!ha_.kimLau && !ha_.hoangOc.xau && !ha_.tamTai ? q.a : "", !hb_.kimLau && !hb_.hoangOc.xau && !hb_.tamTai ? q.b : ""].filter(Boolean);
      years.push({ label: `${y} · ${ha_.yearName}`, value: bad.length ? bad.join("; ") : rel === "vo_chong" ? "Thuận cưới hỏi" : "Thuận khởi sự chung", tone: bad.length === 0 ? "tot" : bad.length === 1 ? "trung" : "xau", body: [
        rel === "vo_chong" ? nu ? nu.kimLau ? `Người nữ tuổi mụ ${nu.tuoiMu}, phạm ${nu.kimLau}: dân gian thường tránh cưới năm này.` : `Người nữ tuổi mụ ${nu.tuoiMu}, không phạm Kim Lâu.` : "Kim Lâu cưới hỏi xét theo tuổi cô dâu." : "Năm khởi sự chung nên tránh năm cả hai cùng phạm Tam Tai.",
        `Tam Tai: ${qa} ${ha_.tamTai ? "có" : "không"}, ${qb} ${hb_.tamTai ? "có" : "không"}.`,
        `Làm nhà, đứng tên tài sản năm này: ${lamNha.length ? lamNha.join(" hoặc ") + " đứng tên được" : "cả hai đều phạm hạn, nên mượn tuổi"}.`
      ] });
    }
  }
  const hopChung = CHI.map((_, c) => c).filter((c) => !isXung(c, a.chi) && !isXung(c, b.chi) && !isHai(c, a.chi) && !isHai(c, b.chi) && (isTamHop(c, a.chi) || isLucHop(c, a.chi)) && (isTamHop(c, b.chi) || isLucHop(c, b.chi))).map((c) => CHI[c]);
  const ngayChung = hopChung.length ? hopChung : CHI.map((_, c) => c).filter((c) => !isXung(c, a.chi) && !isXung(c, b.chi) && (isTamHop(c, a.chi) || isLucHop(c, a.chi) || isTamHop(c, b.chi) || isLucHop(c, b.chi))).map((c) => CHI[c]);
  const huongChung = a.huongTot.filter((x) => b.huongTot.some((y) => y.huong === x.huong));
  const nen = [];
  nen.push({ label: "Chọn ngày làm việc chung", value: `Ngày ${ngayChung.join(", ") || "—"}`, tone: "tot", body: [
    `Ngày có chi ${ngayChung.join(", ")} ${hopChung.length ? "hợp cả hai tuổi" : "hợp ít nhất một người và không xung ai"}. Tránh ngày ${CHI[mod(a.chi + 6, 12)]} (xung ${qa}) và ngày ${CHI[mod(b.chi + 6, 12)]} (xung ${qb}).`,
    "Dùng tab Ngày, mục “Việc nên làm”, tích thêm người thứ hai để app chấm điểm ngày theo cả hai tuổi."
  ] });
  if (rel === "anh_em") {
    nen.push({ label: "Góp vốn, làm ăn chung", value: nap[1] === "xau" ? "Rõ ràng giấy tờ, phân vai" : "Thuận góp sức", tone: nap[1] === "xau" ? "trung" : "tot", body: [
      nap[1] === "xau" ? `${nap[0]}: một người dễ lấn át người kia khi bàn chuyện tiền. Góp vốn thì ghi rõ phần mỗi người, ai quyết việc gì; tiền nong tách bạch với tình cảm.` : `${nap[0]}: hai anh em bổ trợ nhau, có thể cùng góp sức, cùng đứng tên việc chung.`,
      "Việc lớn (mua đất, chia tài sản, mở cửa hàng) nên làm vào ngày hợp cả hai tuổi ở mục bên dưới."
    ] });
    nen.push({ label: "Chăm lo cha mẹ, việc họ", value: chiRel[1] === "tot" ? "Dễ đồng lòng" : chiRel[1] === "xau" ? "Nên có người lớn đứng giữa" : "Bàn bạc là được", tone: chiRel[1], body: [
      chiRel[1] === "tot" ? `${chiRel[0]}: anh em dễ nhường nhịn, chia việc nhà, việc giỗ chạp thuận.` : chiRel[1] === "xau" ? `${chiRel[0]}: dễ bất đồng khi bàn việc gia đình. Nên họp cả nhà, có bố mẹ hoặc người lớn đứng giữa, chia việc rõ ai lo phần nào.` : "Không xung không hợp đặc biệt: cứ bàn bạc thẳng thắn, chia việc theo điều kiện mỗi người.",
      "Phần tình cảm anh em phụ thuộc cách cư xử nhiều hơn tuổi: tuổi chỉ gợi ý chỗ dễ va chạm để chủ động tránh."
    ] });
  }
  if (rel === "vo_chong" || rel === "gia_dinh" || rel === "anh_em") {
    nen.push({ label: rel === "anh_em" ? "Nếu ở chung một nhà" : "Hướng nhà, hướng giường", value: huongChung.length ? `Hướng chung: ${huongChung.map((x) => x.huong).join(", ")}` : "Không có hướng chung", tone: huongChung.length ? "tot" : "trung", body: huongChung.length ? [`Các hướng tốt với cả hai: ${huongChung.map((x) => `${x.huong} (${qa}: ${x.duNien}; ${qb}: ${b.huongTot.find((y) => y.huong === x.huong).duNien})`).join("; ")}.`, "Ưu tiên cho cửa chính, đầu giường chung, bàn thờ."] : [`Hai người khác nhóm Đông/Tây tứ mệnh. Cửa chính chọn theo người trụ cột (thường là người đứng tên nhà); đầu giường, bàn làm việc riêng của người kia quay theo hướng tốt của họ: ${qa}: ${a.huongTot.map((x) => x.huong).join(", ")}; ${qb}: ${b.huongTot.map((x) => x.huong).join(", ")}.`] });
  }
  if (rel === "doi_tac") {
    nen.push({ label: "Ai đứng tên, ai đối ngoại", value: nap[1] === "xau" ? "Phân rõ vai trò" : "Có thể cùng đứng tên", tone: nap[1] === "xau" ? "trung" : "tot", body: [
      r === "khac" ? `${A} khắc ${B} về mệnh: ${A} nên giữ vai trò quyết định, ${B} phụ trách mảng riêng để tránh bị lấn át.` : r === "bi_khac" ? `${B} khắc ${A} về mệnh: ${B} nên giữ vai trò quyết định, ${A} phụ trách mảng riêng.` : "Mệnh hai người không khắc nhau: có thể cùng đứng tên, cùng ra quyết định.",
      "Hợp đồng lớn nên ký vào ngày, giờ hợp cả hai tuổi (xem mục bên trên)."
    ] });
    nen.push({ label: "Chỗ ngồi khi làm việc chung", value: chiRel[1] === "xau" ? "Ngồi cạnh, không đối diện" : "Ngồi đối diện hoặc cạnh đều được", tone: chiRel[1] === "xau" ? "trung" : "tot", body: ["Hai người xung tuổi nên ngồi cạnh nhau hoặc chéo góc, tránh ngồi đối mặt trực tiếp khi đàm phán.", `Mặt bàn họp nên quay về hướng tốt của người chủ trì: ${a.huongTot[0].huong} (Sinh Khí của ${qa}).`] });
  }
  if (rel === "cap_tren") {
    nen.push({ label: "Giao việc và bố trí", value: r === "bi_khac" ? "Cấp dưới dễ “lấn” cấp trên" : r === "khac" ? "Cấp trên dễ áp đặt" : "Thuận", tone: r === "bi_khac" || r === "khac" ? "trung" : "tot", body: [
      r === "bi_khac" ? "Mệnh cấp dưới khắc mệnh cấp trên: cấp dưới có năng lực nhưng dễ tranh quyền; nên giao rõ phạm vi, đánh giá theo kết quả." : r === "khac" ? "Mệnh cấp trên khắc mệnh cấp dưới: cấp trên nên lắng nghe, tránh áp đặt để giữ người." : "Mệnh hai người thuận: phối hợp tốt, có thể giao việc quan trọng.",
      `Bàn cấp dưới nên đặt chéo, không ngồi lưng quay vào cấp trên; mỗi người ngồi quay về hướng tốt của mình (${qa}: ${a.huongTot[0].huong}; ${qb}: ${b.huongTot[0].huong}).`
    ] });
  }
  if (rel === "dong_nghiep") {
    nen.push({ label: "Làm việc nhóm", value: chiRel[1] === "tot" ? "Hợp làm cặp" : chiRel[1] === "xau" ? "Nên có người thứ ba" : "Bình thường", tone: chiRel[1], body: [chiRel[1] === "tot" ? "Hợp làm cặp, chia việc bổ trợ nhau." : chiRel[1] === "xau" ? "Nên làm việc qua quy trình rõ ràng hoặc có người thứ ba điều phối." : "Không có điểm đặc biệt."] });
  }
  if (rel === "gia_dinh") {
    nen.push({ label: "Nuôi dạy, giao tiếp", value: r === "khac" ? "Cha mẹ dễ áp đặt" : r === "bi_khac" ? "Con cứng đầu, khó bảo" : "Thuận", tone: r === "khac" || r === "bi_khac" ? "trung" : "tot", body: [
      r === "khac" ? "Mệnh cha mẹ khắc mệnh con: nên mềm mỏng, khuyến khích hơn ép buộc." : r === "bi_khac" ? "Mệnh con khắc mệnh cha mẹ: con có cá tính mạnh; nên trao đổi, tôn trọng ý kiến con." : r === "duoc_sinh" ? "Mệnh con sinh mệnh cha mẹ: con hiếu thuận, mang lại may mắn cho cha mẹ." : "Mệnh cha mẹ sinh hoặc cùng hành mệnh con: cha mẹ nâng đỡ con tốt."
    ] });
  }
  nen.push({ label: "Màu sắc, vật dụng chung", value: r === "khac" || r === "bi_khac" ? `Dùng hành ${HANH[thongQuan(r === "khac" ? ha : hb)]} làm cầu nối` : `Hành ${HANH[mod(ha + 4, 5)]}, ${HANH[mod(hb + 4, 5)]}`, tone: "tot", body: r === "khac" || r === "bi_khac" ? [`Hành ${HANH[thongQuan(r === "khac" ? ha : hb)]} là hành “thông quan”: được hành mạnh sinh ra và sinh cho hành yếu, giúp hai mệnh từ khắc chuyển sang sinh.`, `Trong nhà, phòng làm việc chung dùng: ${VAT[thongQuan(r === "khac" ? ha : hb)]}.`] : [`${qa} hợp màu ${a.mauHop.join("; ")}. ${qb} hợp màu ${b.mauHop.join("; ")}.`, `Không gian chung nên ưu tiên màu không khắc ai: tránh ${a.mauKy} (kỵ ${qa}) và ${b.mauKy} (kỵ ${qb}).`] });
  const hg = [];
  const tam = CHI.map((_, c) => c).filter((c) => isTamHop(c, a.chi) && isTamHop(c, b.chi) && c !== a.chi && c !== b.chi).map((c) => CHI[c]);
  const trungGian = CHI.map((_, c) => c).filter((c) => (isTamHop(c, a.chi) || isLucHop(c, a.chi)) && (isTamHop(c, b.chi) || isLucHop(c, b.chi)) && c !== a.chi && c !== b.chi).map((c) => CHI[c]);
  if (chiRel[1] !== "tot")
    hg.push({ label: "Hoá giải xung khắc địa chi", value: trungGian.length || tam.length ? `Người trung gian tuổi ${(tam.length ? tam : trungGian).join(", ")}` : "Giữ khoảng cách hợp lý", tone: "kha", body: [
      trungGian.length ? `Tuổi ${trungGian.join(", ")} hợp với cả hai người: nên có người tuổi này cùng tham gia (làm mối, làm chứng, cùng góp vốn, ngồi giữa khi đàm phán).` : "Không có tuổi nào hợp cả hai; nên phân rõ việc, hạn chế quyết định chung khi đang căng thẳng.",
      `Theo dân gian, cặp xung tuổi có thể dùng linh vật của bộ tam hợp hoặc lục hợp của mỗi người để “cầu nối”: ${qa} hợp ${CHI.filter((_, c) => c !== a.chi && (isTamHop(c, a.chi) || isLucHop(c, a.chi))).join(", ")}; ${qb} hợp ${CHI.filter((_, c) => c !== b.chi && (isTamHop(c, b.chi) || isLucHop(c, b.chi))).join(", ")}.`,
      "Quan trọng hơn cả là thói quen giao tiếp: thống nhất cách ra quyết định, không tranh luận khi đang nóng."
    ] });
  if (nap[1] === "xau")
    hg.push({ label: "Hoá giải mệnh khắc", value: `Hành thông quan ${HANH[thongQuan(r === "khac" ? ha : hb)]}`, tone: "kha", body: [
      `${nap[0]}: dùng hành ${HANH[thongQuan(r === "khac" ? ha : hb)]} để chuyển “khắc” thành “sinh”.`,
      `Vật dụng, màu sắc gợi ý cho phòng ngủ, phòng khách, văn phòng chung: ${VAT[thongQuan(r === "khac" ? ha : hb)]}.`,
      rel === "vo_chong" ? "Có thể chọn tuổi con hợp cả hai (mệnh con thuộc hành thông quan) để gắn kết gia đình, theo quan niệm dân gian." : ""
    ].filter(Boolean) });
  if (!cpAB.tot)
    hg.push({ label: "Hoá giải cung phi khác nhóm", value: "Bố trí hướng riêng cho từng người", tone: "kha", body: [
      `Cửa chính theo người trụ cột; mỗi người dùng hướng tốt riêng cho chỗ ngồi làm việc. Giường chung: đầu giường theo hướng tốt của người nhiều tuổi hơn hoặc người hay ốm (Thiên Y).`,
      `Hướng tốt ${qa}: ${a.huongTot.map((x) => `${x.huong} (${x.duNien})`).join(", ")}. Hướng tốt ${qb}: ${b.huongTot.map((x) => `${x.huong} (${x.duNien})`).join(", ")}.`
    ] });
  if (canRel[1] === "xau")
    hg.push({ label: "Hoá giải thiên can xung", value: "Thống nhất cách làm", tone: "kha", body: ["Can xung thể hiện ở cách làm việc khác nhau. Nên thống nhất quy trình, chia việc theo thế mạnh, tránh cùng giữ một việc."] });
  if (!hg.length)
    hg.push({ label: "Không cần hoá giải lớn", value: "Hai tuổi hợp", tone: "tot", body: ["Các mặt chính không xung khắc đáng kể. Chỉ cần chọn ngày, hướng hợp cả hai cho việc quan trọng."] });
  hg.push({ label: "Lưu ý chung", value: "Tham khảo văn hoá", body: ["Hợp tuổi là một góc nhìn văn hoá truyền thống, không phải lời phán về con người. Không dùng để đánh giá, tuyển dụng hay loại bỏ ai."] });
  const sections = [
    { id: "cac-mat", title: "Phân tích từng mặt", color: "blue", intro: "Mỗi mặt cộng hoặc trừ điểm. Bấm từng dòng để xem giải thích.", items: mat },
    { id: "nen-lam", title: "Nên làm gì khi đi cùng nhau", color: "jade", intro: `Gợi ý theo quan hệ: ${q.ten.toLowerCase()}.`, items: nen },
    ...years.length ? [{ id: "nam-thuan", title: rel === "vo_chong" ? "Năm thuận cưới hỏi, làm nhà" : rel === "anh_em" ? "Năm thuận làm việc chung" : "Năm thuận khởi sự chung", color: "gold", intro: "Xét Kim Lâu (tuổi cô dâu), Tam Tai, Hoang Ốc của cả hai.", items: years }] : [],
    { id: "hoa-giai", title: "Cách hoá giải", color: "red", intro: "Các cách giảm xung khắc, xếp từ quan trọng đến bổ trợ.", items: hg },
    { id: "hai-nguoi", title: "Thông tin hai người", color: "ink", items: [a, b].map((p, i) => ({ label: i === 0 ? q.a : q.b, value: `${p.input.name || ""} ${p.tuoi} · ${p.napAm} · cung ${p.cungPhi}`.trim(), body: [`Sinh năm âm lịch ${p.lunarBirth.year}, ${p.input.gender === "nam" ? "nam" : "nữ"}. Mệnh ${p.napAm} (${p.hanhNapAm}), hợp màu ${p.mauHop.join("; ")}.`, `Cung phi ${p.cungPhi}, ${p.nhom}. Hướng tốt: ${p.huongTot.map((x) => `${x.huong} (${x.duNien})`).join(", ")}.`, "Xem đầy đủ ở tab Người."] })) }
  ];
  const lv = score >= 75 ? "rất hợp" : score >= 60 ? "khá hợp" : score >= 45 ? "trung bình" : "dễ xung khắc";
  const c = base.conclusion;
  const conclusion = { ...c, tone: score >= 75 ? "tot" : score >= 60 ? "kha" : score >= 45 ? "trung" : "xau", headline: `${A} và ${B}: ${lv} (${score}/100 điểm) cho quan hệ ${q.ten.toLowerCase()}.`, nen: [...c.nen, ...nen.slice(0, 2).map((x) => ({ text: x.label + ": " + x.value, why: x.body[0] }))].slice(0, 5) };
  return { score, conclusion, sections };
}
// src/queData.ts
var q = (muc, y, nen, tranh) => ({ muc, y, nen, tranh });
var QUE_CHI_TIET = [
  q("tot", "Hình ảnh trời cao, sức mạnh đang lên. Bạn có năng lực và có cơ hội thể hiện. Việc có khí thế tốt, nhưng mạnh quá dễ kiêu, cần biết dừng đúng lúc.", "Chủ động làm việc lớn, giữ chữ tín.", "Kiêu căng, ôm đồm, coi thường người khác."),
  q("tot", "Hình ảnh đất mẹ: mềm mỏng, bao dung, bền bỉ. Việc thành nhờ kiên nhẫn và biết phối hợp, đi theo người dẫn đầu, chứ không nhờ tranh giành.", "Hỗ trợ, phối hợp, làm chắc từng việc.", "Tự đứng ra làm chủ khi chưa đủ sức."),
  q("trung", "Như cây non vừa nhú khỏi đất: khởi đầu vất vả, nhiều rối ren. Không hẳn xấu, nhưng cần thời gian và người giúp mới lớn được.", "Tìm người hỗ trợ, sắp xếp lại việc từ đầu.", "Nóng vội, bỏ cuộc giữa chừng."),
  q("trung", "Như người còn non kinh nghiệm, việc còn mù mờ chưa rõ đường đi. Hỏi người hiểu biết thì sẽ sáng ra.", "Học hỏi, hỏi ý người có kinh nghiệm.", "Tự cho mình biết hết; hỏi đi hỏi lại một việc."),
  q("kha", "Mây đã kéo đến nhưng chưa mưa: thời cơ sắp tới, cần chờ thêm. Chờ trong lúc chuẩn bị kỹ thì sẽ được việc.", "Chuẩn bị chu đáo, giữ sức chờ thời.", "Liều lĩnh làm khi chưa đến lúc."),
  q("xau", "Hai bên không cùng ý, dễ sinh cãi vã, tranh chấp, kiện tụng. Theo đến cùng thì cả hai đều thiệt.", "Hoà giải, nhờ người trung gian, giấy tờ rõ ràng.", "Cố cãi cho thắng, đưa nhau ra cơ quan chức năng."),
  q("trung", "Như một đội quân: muốn thắng phải có tổ chức, kỷ luật và người chỉ huy đúng. Việc nặng, cần nhiều người cùng làm.", "Phân công rõ ràng, chọn người đáng tin dẫn dắt.", "Làm theo cảm tính, thiếu kế hoạch."),
  q("tot", "Nước thấm vào đất, gắn bó thân thiết. Thời điểm tốt để kết giao, hợp tác, nhận người giúp đỡ.", "Kết nối, hợp tác với người cùng chí hướng.", "Chần chừ; đến muộn thì lỡ cơ hội."),
  q("trung", "Mây dày mà chưa mưa: đã có tích luỹ nhưng còn nhỏ, việc bị cản nhẹ. Làm từng bước nhỏ thì vẫn tiến.", "Tích góp dần, giữ thái độ mềm mỏng.", "Làm việc lớn, đầu tư mạnh lúc này."),
  q("kha", "Như đi sau đuôi hổ: đường có rủi ro, nhưng giữ lễ độ, cẩn thận từng bước thì qua an toàn.", "Cư xử đúng mực, làm đúng quy trình.", "Liều lĩnh, va chạm với người có quyền thế."),
  q("tot", "Trời đất giao hoà, trên dưới thông suốt. Một trong những quẻ tốt nhất: việc hanh thông, người giúp người.", "Mạnh dạn làm, mở rộng, hợp tác.", "Chủ quan, phung phí khi đang thuận."),
  q("xau", "Trời đất không gặp nhau: mọi việc tắc nghẽn, người với người khó hiểu nhau, nói không ai nghe.", "Giữ mình, làm việc nhỏ, chờ qua thời khó.", "Khởi sự việc lớn, tin người dễ dãi."),
  q("tot", "Mọi người cùng chung một lòng. Việc chung, việc tập thể, làm ăn chung đều thuận.", "Hợp tác, làm việc nhóm, công khai minh bạch.", "Kéo bè kéo cánh, tư lợi."),
  q("tot", "Mặt trời trên cao, của cải dồi dào. Thời kỳ thịnh vượng, có nhiều trong tay.", "Mở rộng, chia sẻ, làm việc thiện.", "Khoe khoang, tiêu xài hoang phí."),
  q("tot", "Núi cao mà nằm dưới đất: hình ảnh của sự khiêm tốn. Người khiêm nhường được giúp, mọi việc êm đẹp.", "Nhún nhường, lắng nghe, chia công cho người khác.", "Phô trương, giành phần hơn."),
  q("kha", "Sấm ra khỏi mặt đất, muôn vật hứng khởi. Có hứng làm việc, không khí vui; chuẩn bị trước thì thành.", "Lên kế hoạch, tạo không khí vui vẻ.", "Ham vui quên việc, buông thả."),
  q("kha", "Thuận theo thời thế mà thay đổi: theo đúng người, đúng lúc thì tốt.", "Linh hoạt, nghe người có kinh nghiệm.", "A dua theo cái xấu, hoặc quá cố chấp."),
  q("trung", "Đồ để lâu sinh sâu mọt: có việc hỏng, nếp cũ cần sửa. Chịu khó sửa thì sẽ tốt lên.", "Sửa sai, chỉnh đốn, giải quyết việc tồn đọng.", "Làm ngơ, để cái hỏng lan rộng."),
  q("tot", "Việc tốt đang đến gần, thế đang lên. Hãy tận dụng thời thuận.", "Tiến hành ngay, quan tâm người dưới.", "Chủ quan nghĩ sẽ thuận mãi."),
  q("trung", "Gió thổi khắp mặt đất: lúc để quan sát, xem xét, chưa phải lúc ra tay.", "Tìm hiểu, đánh giá kỹ trước khi quyết.", "Quyết vội khi chưa nắm rõ."),
  q("trung", "Như có vật cứng trong miệng phải cắn vỡ: có vướng mắc cần xử lý dứt khoát, đúng lẽ phải.", "Giải quyết thẳng vấn đề, theo đúng quy định.", "Né tránh, để dây dưa."),
  q("kha", "Lửa chiếu dưới núi, cảnh đẹp: hình thức đẹp. Việc nhỏ thì được, việc lớn cần thực chất.", "Chăm chút hình ảnh nhưng giữ thực chất.", "Chỉ lo bề ngoài."),
  q("xau", "Núi bị bào mòn dần: suy giảm, dễ bị người xấu lấn át. Không nên tiến.", "Giữ gìn cái đang có, ở yên.", "Đầu tư, mở rộng, tin người lạ."),
  q("kha", "Sấm trong lòng đất, dương khí trở lại: hồi phục sau khó khăn. Bắt đầu lại từ từ.", "Làm lại từ việc nhỏ, quay về nề nếp tốt.", "Nóng vội muốn lấy lại ngay."),
  q("kha", "Sống thật thà, không mưu mô thì yên ổn; tính toán gian dối sẽ gặp chuyện bất ngờ.", "Làm đúng, thật thà.", "Mưu lợi bất chính, đầu cơ."),
  q("tot", "Núi chứa cả trời: tích luỹ lớn về sức, tiền, kiến thức. Đủ sức làm việc lớn.", "Đầu tư dài hạn, học thêm, tích luỹ.", "Hưởng thụ sớm."),
  q("trung", "Hình cái miệng: chuyện ăn uống, nuôi dưỡng, lời nói. Cẩn thận điều mình nói ra và thứ mình nhận vào.", "Giữ lời, sống điều độ, chăm lo người thân.", "Nói nhiều, nhận của người khác."),
  q("xau", "Cây cột cong vì quá tải: gánh nặng vượt sức. Cần giảm bớt, tìm chỗ dựa.", "Bớt việc, chia sẻ trách nhiệm.", "Ôm thêm việc, liều."),
  q("xau", "Nước chồng nước, hiểm trở liên tiếp. Giữ lòng thành, bình tĩnh thì vượt qua được.", "Kiên trì, giữ chữ tín, đi từng bước.", "Hoảng loạn, liều mình."),
  q("kha", "Lửa nối lửa, sáng sủa. Việc rõ ràng; cần nương tựa đúng chỗ, đúng người.", "Minh bạch, dựa vào người có uy tín.", "Nóng nảy, thay đổi thất thường."),
  q("tot", "Hai bên cảm thông, có duyên với nhau. Rất tốt cho tình cảm, cưới hỏi, các mối quan hệ.", "Chân thành, mở lòng.", "Vụ lợi trong tình cảm."),
  q("kha", "Sấm và gió luôn đi cùng nhau: bền lâu. Giữ nếp đều đặn thì thành.", "Kiên trì với việc đang làm.", "Đứng núi này trông núi nọ."),
  q("trung", "Núi dưới trời, người khôn biết lui: lúc này nên lùi một bước để giữ mình.", "Rút lui khéo, tránh xung đột.", "Cố bám, đối đầu."),
  q("kha", "Sấm vang trên trời, sức mạnh lớn. Có thế mạnh nhưng dễ quá đà.", "Dùng sức đúng chỗ, giữ lẽ phải.", "Cậy mạnh, hấp tấp."),
  q("tot", "Mặt trời mọc trên mặt đất: tiến lên, thăng tiến, được trọng dụng.", "Thể hiện năng lực, đề xuất, xin thăng tiến.", "Giành công người khác."),
  q("xau", "Mặt trời lặn xuống đất: cái sáng bị che, gặp người không hiểu mình. Nên kín đáo giữ mình.", "Nhẫn nhịn, giữ kín ý định.", "Phô bày tài năng, phản kháng gay gắt."),
  q("kha", "Chuyện trong nhà: gia đình hoà thuận, nề nếp thì mọi việc ổn.", "Lo việc nhà, giữ nề nếp.", "Để việc nhà rối ren."),
  q("trung", "Lửa bốc lên, nước chảy xuống: hai bên trái ý nhau. Việc nhỏ được, việc lớn khó.", "Tìm điểm chung, làm việc nhỏ trước.", "Ép người khác theo mình."),
  q("xau", "Trước là núi, sau là nước: gặp trở ngại. Nên dừng lại, tìm người giúp, tự xét lại mình.", "Tạm dừng, nhờ người có kinh nghiệm.", "Cố vượt khi chưa đủ sức."),
  q("kha", "Sấm mưa làm tan khí bế tắc: khó khăn được giải toả dần.", "Giải quyết dứt điểm, bỏ qua lỗi nhỏ.", "Để chậm trễ."),
  q("trung", "Bớt chỗ này bù chỗ kia: chịu thiệt trước, được lợi sau.", "Cắt chi tiêu thừa, chấp nhận thiệt nhỏ.", "Tham, tiếc của."),
  q("tot", "Được thêm, có lợi. Thời điểm nên làm việc lớn, giúp người cũng là giúp mình.", "Bắt tay vào làm, giúp đỡ người khác.", "Chần chừ bỏ lỡ."),
  q("trung", "Nước dâng lên tận trời, phải quyết: dứt khoát loại bỏ cái xấu, nhưng làm công khai, đúng lẽ.", "Quyết đoán, nói rõ ràng.", "Dùng thủ đoạn, nóng giận."),
  q("trung", "Gió thổi dưới trời: gặp gỡ bất ngờ. Người mới đến có thể không như mình nghĩ.", "Tiếp xúc nhưng giữ khoảng cách.", "Vội tin, vội hứa."),
  q("kha", "Nước tụ trên đất: nhiều người tụ họp. Hợp với việc tập thể, lễ lạt, họp mặt.", "Tổ chức, họp mặt, gắn kết.", "Lơ là đề phòng khi đông người."),
  q("tot", "Cây mọc lên từ đất: đi lên từ từ mà chắc chắn.", "Tiến từng bước, gặp người có thẩm quyền.", "Đốt cháy giai đoạn."),
  q("xau", "Đầm cạn nước: khốn khó, nói không ai nghe. Giữ vững ý chí thì sẽ qua.", "Kiên nhẫn, làm nhiều hơn nói.", "Than vãn, bỏ cuộc."),
  q("kha", "Cái giếng nuôi cả làng: nguồn lực bền. Lo giữ gìn, khơi thông cái sẵn có.", "Củng cố nền tảng, giúp người.", "Bỏ bê cái cốt lõi."),
  q("kha", "Lửa trong đầm: thay đổi, đổi mới. Đổi đúng lúc thì được lòng người.", "Cải tiến, thay đổi khi đã chín muồi.", "Đổi vội vàng, nửa vời."),
  q("tot", "Cái vạc nấu ăn: ổn định, có thành tựu, dựng nên cái mới.", "Xây dựng, trọng dụng người tài.", "Dùng sai người."),
  q("trung", "Sấm dồn dập: biến động bất ngờ, giật mình. Giữ bình tĩnh thì sau đó lại vui.", "Bình tĩnh, rút kinh nghiệm.", "Hoảng hốt, quyết vội."),
  q("trung", "Núi chồng lên núi: dừng lại. Biết dừng đúng lúc là khôn.", "Nghỉ ngơi, suy nghĩ thêm.", "Cố tiến."),
  q("kha", "Cây trên núi lớn dần: tiến chậm mà chắc, đặc biệt tốt cho cưới hỏi.", "Làm đúng trình tự.", "Đốt cháy giai đoạn."),
  q("xau", "Việc không đúng thứ tự, không đúng vị trí nên dễ hỏng.", "Xem lại thứ tự, vị trí của mình.", "Vội vàng, làm trái lẽ."),
  q("kha", "Sấm chớp cùng đến: thịnh vượng đỉnh cao, như mặt trời giữa trưa, sau đó sẽ xế.", "Tận dụng thời thịnh, lo trước cho lúc khó.", "Mải hưởng, không lo xa."),
  q("trung", "Lửa cháy trên núi: hình ảnh người đi đường xa, tạm bợ. Việc nhỏ thì được.", "Khiêm nhường, cẩn thận ở nơi lạ.", "Kiêu ngạo nơi đất khách."),
  q("kha", "Gió nối gió, len lỏi khắp nơi: mềm mỏng, thuyết phục thì được việc.", "Khéo léo, kiên trì thuyết phục.", "Do dự quá lâu."),
  q("tot", "Hai đầm nước liền nhau: vui vẻ, nói năng thuận lợi, giao tiếp tốt.", "Đàm phán, gặp gỡ, trò chuyện.", "Nói ngọt mà không thật."),
  q("trung", "Gió thổi trên mặt nước: tan tác, phân tán. Cần gắn kết lại.", "Đoàn kết, tìm mục tiêu chung.", "Mỗi người một ngả."),
  q("kha", "Nước trong đầm có bờ giữ: tiết chế, giữ chừng mực.", "Chi tiêu vừa phải, đặt giới hạn.", "Quá khắt khe hoặc buông thả."),
  q("tot", "Lòng thành thật: được tin cậy, cảm hoá được cả người khó tính.", "Giữ chữ tín, chân thành.", "Giả dối."),
  q("trung", "Chim bay nên bay thấp: việc nhỏ được, việc lớn chưa nên.", "Làm việc nhỏ, khiêm tốn.", "Tham vọng lớn lúc này."),
  q("kha", "Nước ở trên lửa, nồi đã chín: việc đã thành. Nhưng xong rồi dễ sinh lơ là.", "Giữ thành quả, kiểm tra lại.", "Chủ quan."),
  q("trung", "Lửa ở trên nước, chưa chín: sắp thành nhưng chưa thành. Cẩn thận đoạn cuối.", "Kiên trì, làm cẩn thận đến cùng.", "Bỏ dở, mừng sớm.")
];
var LOI_KHUYEN = {
  chung: { tot: "Việc bạn hỏi có triển vọng tốt, có thể tiến hành.", kha: "Việc làm được nhưng cần cố gắng và chuẩn bị kỹ.", trung: "Việc còn trắc trở, kết quả chưa chắc; nên cân nhắc thêm.", xau: "Việc khó thành lúc này; nên hoãn hoặc đổi cách làm." },
  cau_tai: { tot: "Có lộc, buôn bán thuận, có thể chốt.", kha: "Có lời nhưng phải bỏ công, không nên đầu tư quá tay.", trung: "Tiền vào chậm, lời ít; giữ vốn là chính.", xau: "Dễ hao tài, không nên xuống tiền lúc này." },
  xuat_hanh: { tot: "Đi thuận lợi, có tin vui.", kha: "Đi được, nên chuẩn bị kỹ.", trung: "Đi có thể trễ, vướng; không gấp thì để lúc khác.", xau: "Không nên đi xa nếu không cần thiết." },
  cong_viec: { tot: "Việc trôi chảy, giấy tờ nhanh, được ủng hộ.", kha: "Việc tiến triển nhưng phải theo sát.", trung: "Việc chậm, dễ phát sinh; nên hỏi kỹ, chuẩn bị thêm.", xau: "Dễ vướng mắc, nên tạm hoãn, rà soát lại." },
  tinh_duyen: { tot: "Tình cảm thuận, hai bên dễ hiểu nhau.", kha: "Tình cảm ổn nếu chịu khó vun vén.", trung: "Còn hiểu lầm, cần nói chuyện thẳng thắn.", xau: "Dễ bất hoà; nên nhường nhịn, chưa nên quyết chuyện lớn." },
  tim_do: { tot: "Dễ tìm lại, tìm quanh những chỗ quen.", kha: "Tìm được nhưng mất công.", trung: "Khó tìm, nên hỏi người xung quanh.", xau: "Khả năng tìm lại thấp." }
};

// src/divination.ts
var mod2 = (a, n) => (a % n + n) % n;
var CHU_DE = {
  chung: "Hỏi chung",
  cau_tai: "Cầu tài, buôn bán",
  xuat_hanh: "Đi xa, xuất hành",
  cong_viec: "Công việc, giấy tờ",
  tinh_duyen: "Tình cảm, gia đạo",
  tim_do: "Tìm đồ thất lạc"
};
var LUC_DIEU = [
  {
    name: "Đại An",
    muc: "tot",
    y: 'Đại An nghĩa là "rất yên". Mọi việc đang ở thế ổn định, không có biến lớn. Việc tiến chậm mà chắc, hợp với những việc cần bền vững như nhà cửa, gia đình.',
    nen: "Giữ kế hoạch, làm chắc chắn từng bước.",
    tranh: "Thay đổi đột ngột, vội vàng.",
    viec: { chung: "Mọi việc bình ổn, cứ làm theo kế hoạch.", cau_tai: "Có lộc nhưng đến từ từ, không nên nóng vội.", xuat_hanh: "Đi lại bình an.", cong_viec: "Ổn định, giữ nhịp hiện tại là được.", tinh_duyen: "Êm ấm, trong nhà yên.", tim_do: "Đồ chưa đi xa, tìm quanh chỗ cũ." }
  },
  {
    name: "Lưu Niên",
    muc: "trung",
    y: 'Lưu Niên (còn gọi Lưu Liên) nghĩa là "dây dưa". Việc bị kéo dài, người hứa chưa làm, giấy tờ chưa xong. Không hẳn xấu nhưng phải chờ.',
    nen: "Nhắc lại, theo dõi sát, kiên nhẫn chờ.",
    tranh: "Thúc ép, nổi nóng.",
    viec: { chung: "Việc kéo dài, nên kiên nhẫn chờ thêm.", cau_tai: "Tiền về chậm, dễ bị treo.", xuat_hanh: "Dễ trễ hẹn, phải chờ đợi.", cong_viec: "Giấy tờ lâu, nên hỏi lại cho rõ.", tinh_duyen: "Còn mập mờ, chưa rõ ràng.", tim_do: "Khó thấy ngay, phải tìm lâu." }
  },
  {
    name: "Tốc Hỷ",
    muc: "tot",
    y: 'Tốc Hỷ nghĩa là "vui đến nhanh". Thời cơ đã tới, sắp có tin tốt. Việc nên làm ngay, để lâu lại lỡ.',
    nen: "Hành động sớm, chốt nhanh.",
    tranh: "Chần chừ, để sang hôm khác.",
    viec: { chung: "Có chuyện vui sắp đến, nên làm ngay.", cau_tai: "Có lợi, nên chốt nhanh.", xuat_hanh: "Đi thuận, có tin tốt.", cong_viec: "Việc trôi chảy, xong sớm.", tinh_duyen: "Có tin vui về tình cảm.", tim_do: "Dễ tìm lại, hỏi người gặp trên đường." }
  },
  {
    name: "Xích Khẩu",
    muc: "xau",
    y: 'Xích Khẩu nghĩa là "miệng đỏ", chủ về cãi vã, thị phi, hiểu lầm. Việc dễ sinh chuyện vì lời nói.',
    nen: "Nói ít, giấy tờ rõ ràng, nhường nhịn.",
    tranh: "Tranh cãi, ký kết vội.",
    viec: { chung: "Cẩn thận lời ăn tiếng nói, tránh tranh cãi.", cau_tai: "Dễ tranh chấp tiền bạc, giấy tờ phải rõ ràng.", xuat_hanh: "Đi đường cẩn thận, tránh va chạm.", cong_viec: "Đề phòng hiểu lầm, bị nói ra nói vào.", tinh_duyen: "Dễ to tiếng, nên nhường nhịn.", tim_do: "Tìm gấp, để lâu khó thấy." }
  },
  {
    name: "Tiểu Cát",
    muc: "tot",
    y: 'Tiểu Cát nghĩa là "may mắn nhỏ". Có người tốt giúp đỡ, việc thuận dần, nhất là những việc cần nhờ người khác.',
    nen: "Nhờ người, kết giao, xin giúp đỡ.",
    tranh: "Tham làm việc quá lớn.",
    viec: { chung: "Việc thuận, có quý nhân hỗ trợ.", cau_tai: "Có lộc nhỏ, tích dần.", xuat_hanh: "Đi thuận lợi, gặp người tốt.", cong_viec: "Được cấp trên, đồng nghiệp giúp.", tinh_duyen: "Hoà hợp, vui vẻ.", tim_do: "Hỏi người quen sẽ có manh mối." }
  },
  {
    name: "Không Vong",
    muc: "xau",
    y: 'Không Vong nghĩa là "trống rỗng". Việc dễ hụt, hứa không thành, tìm không thấy. Nên nghỉ ngơi, chuẩn bị thêm.',
    nen: "Hoãn lại, chuẩn bị thêm, nghỉ ngơi.",
    tranh: "Bỏ tiền, ký kết, đi xa.",
    viec: { chung: "Chưa nên bắt đầu việc lớn, để lúc khác.", cau_tai: "Khó có lợi, dễ mất tiền oan.", xuat_hanh: "Không nên đi lúc này nếu không gấp.", cong_viec: "Nên hoãn, chuẩn bị thêm.", tinh_duyen: "Lạnh nhạt, hứa hẹn khó thành.", tim_do: "Khó tìm lại được." }
  }
];
function khongMinh(lunarMonth, lunarDay, hourChi) {
  const m = mod2(lunarMonth - 1, 6), d = mod2(m + lunarDay - 1, 6), h = mod2(d + hourChi, 6);
  return { steps: [m, d, h], ...LUC_DIEU[h], index: h };
}
var BAT_QUAI = [
  { so: 1, name: "Càn", tuong: "Thiên", hanh: "Kim", lines: [1, 1, 1] },
  { so: 2, name: "Đoài", tuong: "Trạch", hanh: "Kim", lines: [1, 1, 0] },
  { so: 3, name: "Ly", tuong: "Hoả", hanh: "Hoả", lines: [1, 0, 1] },
  { so: 4, name: "Chấn", tuong: "Lôi", hanh: "Mộc", lines: [1, 0, 0] },
  { so: 5, name: "Tốn", tuong: "Phong", hanh: "Mộc", lines: [0, 1, 1] },
  { so: 6, name: "Khảm", tuong: "Thuỷ", hanh: "Thuỷ", lines: [0, 1, 0] },
  { so: 7, name: "Cấn", tuong: "Sơn", hanh: "Thổ", lines: [0, 0, 1] },
  { so: 8, name: "Khôn", tuong: "Địa", hanh: "Thổ", lines: [0, 0, 0] }
];
var quaiOf = (so) => BAT_QUAI[so - 1];
var quaiByLines = (l) => BAT_QUAI.find((q) => q.lines.every((x, i) => x === l[i]));
var KW = [
  [],
  [0, 1, 43, 14, 34, 9, 5, 26, 11],
  [0, 10, 58, 38, 54, 61, 60, 41, 19],
  [0, 13, 49, 30, 55, 37, 63, 22, 36],
  [0, 25, 17, 21, 51, 42, 3, 27, 24],
  [0, 44, 28, 50, 32, 57, 48, 18, 46],
  [0, 6, 47, 64, 40, 59, 29, 4, 7],
  [0, 33, 31, 56, 62, 53, 39, 52, 15],
  [0, 12, 45, 35, 16, 20, 8, 23, 2]
];
var QUE_64 = [
  ["Thuần Càn", "Sức mạnh dồi dào, chủ động tiến lên nhưng tránh kiêu căng."],
  ["Thuần Khôn", "Nhu thuận, bền bỉ; nên theo người dẫn dắt, không tranh phần trước."],
  ["Thuỷ Lôi Truân", "Khởi đầu gian nan, cần kiên nhẫn gây dựng và tìm người giúp."],
  ["Sơn Thuỷ Mông", "Còn mờ mịt, nên học hỏi, hỏi ý người hiểu biết."],
  ["Thuỷ Thiên Nhu", "Chờ thời cơ, chuẩn bị kỹ, chưa nên vội."],
  ["Thiên Thuỷ Tụng", "Dễ tranh chấp; nên hoà giải, tránh đối đầu."],
  ["Địa Thuỷ Sư", "Cần tổ chức, kỷ luật và người dẫn đầu đúng đắn."],
  ["Thuỷ Địa Tỷ", "Gần gũi, liên kết; hợp tác với người đáng tin."],
  ["Phong Thiên Tiểu Súc", "Tích luỹ nhỏ, còn bị cản; làm từng bước."],
  ["Thiên Trạch Lý", "Đi đường khó, giữ lễ độ và cẩn trọng thì qua."],
  ["Địa Thiên Thái", "Hanh thông, trên dưới hoà hợp, thuận lợi."],
  ["Thiên Địa Bĩ", "Bế tắc, trên dưới không thông; giữ mình, chờ thời."],
  ["Thiên Hoả Đồng Nhân", "Đồng lòng với mọi người, làm việc chung tốt."],
  ["Hoả Thiên Đại Hữu", "Có nhiều, thịnh vượng; giữ khiêm tốn để được lâu."],
  ["Địa Sơn Khiêm", "Khiêm tốn thì được giúp, mọi việc êm."],
  ["Lôi Địa Dự", "Vui vẻ, hứng khởi; chuẩn bị trước thì thành."],
  ["Trạch Lôi Tuỳ", "Thuận theo hoàn cảnh, theo đúng người thì tốt."],
  ["Sơn Phong Cổ", "Có việc hỏng cần sửa chữa, chỉnh đốn lại."],
  ["Địa Trạch Lâm", "Việc đang tới gần, thời thuận để tiến."],
  ["Phong Địa Quan", "Quan sát, xem xét kỹ trước khi làm."],
  ["Hoả Lôi Phệ Hạp", "Có vướng mắc phải giải quyết dứt khoát, đúng lý."],
  ["Sơn Hoả Bí", "Đẹp bề ngoài; việc nhỏ được, việc lớn cần thực chất."],
  ["Sơn Địa Bác", "Suy giảm, bị bào mòn; nên giữ yên, không tiến."],
  ["Địa Lôi Phục", "Trở lại, hồi phục; bắt đầu lại từ từ."],
  ["Thiên Lôi Vô Vọng", "Thành thật, không mưu cầu sai trái thì yên."],
  ["Sơn Thiên Đại Súc", "Tích luỹ lớn, nuôi sức để làm việc lớn."],
  ["Sơn Lôi Di", "Nuôi dưỡng bản thân, giữ gìn lời ăn tiếng nói."],
  ["Trạch Phong Đại Quá", "Gánh quá sức; cần bớt việc, tìm chỗ dựa."],
  ["Thuần Khảm", "Hiểm trở chồng chất; giữ lòng vững, đi từng bước."],
  ["Thuần Ly", "Sáng rõ; nương tựa đúng chỗ thì tốt."],
  ["Trạch Sơn Hàm", "Cảm ứng, có duyên gặp gỡ, hợp tình cảm."],
  ["Lôi Phong Hằng", "Bền lâu; giữ nếp đều đặn thì thành."],
  ["Thiên Sơn Độn", "Nên lui, tránh né, giữ mình."],
  ["Lôi Thiên Đại Tráng", "Sức mạnh lớn, nhưng tránh hấp tấp, quá đà."],
  ["Hoả Địa Tấn", "Tiến lên, thăng tiến, được trọng dụng."],
  ["Địa Hoả Minh Di", "Cái sáng bị che; nên kín đáo, giữ mình."],
  ["Phong Hoả Gia Nhân", "Việc nhà, gia đạo; giữ nề nếp trong nhà."],
  ["Hoả Trạch Khuê", "Bất đồng, ý kiến trái nhau; việc nhỏ còn được."],
  ["Thuỷ Sơn Kiển", "Gặp khó; nên dừng lại tìm người giúp."],
  ["Lôi Thuỷ Giải", "Được giải toả, khó khăn tan dần."],
  ["Sơn Trạch Tổn", "Bớt đi; chịu thiệt trước, được sau."],
  ["Phong Lôi Ích", "Có lợi, được thêm; nên làm việc lớn."],
  ["Trạch Thiên Quải", "Quyết đoán, dứt bỏ cái không tốt."],
  ["Thiên Phong Cấu", "Gặp gỡ bất ngờ; cẩn thận với người mới."],
  ["Trạch Địa Tuỵ", "Tụ họp, đông người; hợp làm việc chung."],
  ["Địa Phong Thăng", "Đi lên từ từ, thuận lợi."],
  ["Trạch Thuỷ Khốn", "Bị bó buộc, thiếu thốn; giữ vững chờ qua."],
  ["Thuỷ Phong Tỉnh", "Như giếng nước; giữ gìn nguồn lực sẵn có."],
  ["Trạch Hoả Cách", "Thay đổi, đổi mới đúng lúc thì tốt."],
  ["Hoả Phong Đỉnh", "Ổn định, gây dựng cái mới có thành quả."],
  ["Thuần Chấn", "Biến động bất ngờ; bình tĩnh thì qua."],
  ["Thuần Cấn", "Dừng lại, giữ tĩnh, chưa nên hành động."],
  ["Phong Sơn Tiệm", "Tiến dần dần, chậm mà chắc."],
  ["Lôi Trạch Quy Muội", "Việc không đúng trình tự, dễ hỏng; cẩn trọng."],
  ["Lôi Hoả Phong", "Thịnh vượng đỉnh cao; cần giữ, đề phòng đi xuống."],
  ["Hoả Sơn Lữ", "Xa nhà, tạm bợ; giữ khiêm nhường."],
  ["Thuần Tốn", "Mềm mỏng, thuận theo thì được việc."],
  ["Thuần Đoài", "Vui vẻ, giao tiếp, nói năng thuận lợi."],
  ["Phong Thuỷ Hoán", "Phân tán; cần gắn kết lại."],
  ["Thuỷ Trạch Tiết", "Tiết chế, giữ chừng mực."],
  ["Phong Trạch Trung Phu", "Thành tín từ trong lòng, được tin cậy."],
  ["Lôi Sơn Tiểu Quá", "Việc nhỏ được, việc lớn chưa nên."],
  ["Thuỷ Hoả Ký Tế", "Đã xong; giữ gìn kẻo sinh rối."],
  ["Hoả Thuỷ Vị Tế", "Chưa xong, sắp thành; cẩn thận đoạn cuối."]
];
function queOf(lines) {
  const duoi = quaiByLines(lines.slice(0, 3)), tren = quaiByLines(lines.slice(3, 6));
  const so = KW[duoi.so][tren.so];
  const ct = QUE_CHI_TIET[so - 1];
  return { so, name: QUE_64[so - 1][0], tom: QUE_64[so - 1][1], y: ct.y, muc: ct.muc, nen: ct.nen, tranh: ct.tranh, tren, duoi, lines };
}
var SINH = { Mộc: "Hoả", Hoả: "Thổ", Thổ: "Kim", Kim: "Thuỷ", Thuỷ: "Mộc" };
var KHAC = { Mộc: "Thổ", Thổ: "Thuỷ", Thuỷ: "Hoả", Hoả: "Kim", Kim: "Mộc" };
var THE_DUNG = {
  dung_sinh_the: { ten: "Việc nâng đỡ bạn", muc: "tot", y: "Hoàn cảnh và người xung quanh đang có lợi cho bạn; việc dễ thành mà không tốn nhiều sức." },
  ty_hoa: { ten: "Bạn và việc hoà hợp", muc: "tot", y: "Hai bên cân bằng, thuận theo nhau, việc suôn sẻ." },
  the_khac_dung: { ten: "Bạn làm chủ được việc", muc: "kha", y: "Bạn nắm thế chủ động, việc sẽ thành nhưng phải tự bỏ công sức, không tự nhiên mà có." },
  the_sinh_dung: { ten: "Bạn phải bỏ ra nhiều", muc: "trung", y: 'Việc này "hút" sức, tiền, thời gian của bạn; dễ hao tốn mà kết quả không như mong.' },
  dung_khac_the: { ten: "Việc gây áp lực cho bạn", muc: "xau", y: "Hoàn cảnh hoặc người khác đang chèn ép; dễ gặp cản trở, thua thiệt." }
};
function quanHe(the, dung) {
  if (the === dung)
    return "ty_hoa";
  if (SINH[dung] === the)
    return "dung_sinh_the";
  if (SINH[the] === dung)
    return "the_sinh_dung";
  if (KHAC[the] === dung)
    return "the_khac_dung";
  return "dung_khac_the";
}
function maiHoa(soNam, thang, ngay, soGio) {
  const s3 = soNam + thang + ngay, s4 = s3 + soGio;
  const tren = quaiOf(mod2(s3, 8) || 8), duoi = quaiOf(mod2(s4, 8) || 8), haoDong = mod2(s4, 6) || 6;
  const lines = [...duoi.lines, ...tren.lines];
  const chu = queOf(lines);
  const ho = queOf([...lines.slice(1, 4), ...lines.slice(2, 5)]);
  const bl = lines.slice();
  bl[haoDong - 1] = 1 - bl[haoDong - 1];
  const bien = queOf(bl);
  const dongODuoi = haoDong <= 3;
  const the = dongODuoi ? chu.tren : chu.duoi, dung = dongODuoi ? chu.duoi : chu.tren;
  const bienDung = dongODuoi ? bien.duoi : bien.tren;
  const qh = quanHe(the.hanh, dung.hanh), qhBien = quanHe(the.hanh, bienDung.hanh);
  return { tong: { s3, s4 }, haoDong, chu, ho, bien, the, dung, bienDung, quanHe: qh, ketCuc: qhBien };
}
function gieoQueTheoGio(day, month, year, hour) {
  let d = new Date(Date.UTC(year, month - 1, day));
  if (hour >= 23)
    d = new Date(d.getTime() + 86400000);
  const L = solarToLunar(d.getUTCDate(), d.getUTCMonth() + 1, d.getUTCFullYear());
  const chiGio = Math.floor((hour + 1) % 24 / 2);
  const chiNam = mod2(L.year + 8, 12);
  return {
    lunar: L,
    chiGio,
    chiNam,
    khongMinh: khongMinh(L.month, L.day, chiGio),
    maiHoa: maiHoa(chiNam + 1, L.month, L.day, chiGio + 1)
  };
}
var CHI_TEN = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
var DIEM = { tot: 3, kha: 2, trung: 1, xau: 0 };
function menhVoiThe(menh, the) {
  if (menh === the)
    return { ten: `Quẻ hợp mệnh: phần quẻ của bạn cùng hành ${the} với mệnh`, muc: "tot", y: "Quẻ đứng về phía người hỏi, thuận cho người này." };
  if (SINH[the] === menh)
    return { ten: `Quẻ nâng đỡ mệnh: ${the} sinh ra ${menh}`, muc: "tot", y: "Quẻ hỗ trợ người hỏi, có lợi." };
  if (KHAC[menh] === the)
    return { ten: `Mệnh mạnh hơn quẻ: ${menh} khắc ${the}`, muc: "kha", y: "Người hỏi đủ sức xoay xở, nhưng phải chủ động." };
  if (SINH[menh] === the)
    return { ten: `Mệnh phải nuôi quẻ: ${menh} sinh ra ${the}`, muc: "trung", y: "Người hỏi phải bỏ nhiều công sức, dễ mệt và hao." };
  return { ten: `Quẻ khắc mệnh: ${the} khắc ${menh}`, muc: "xau", y: "Quẻ không hợp người hỏi, nên thận trọng." };
}
function queVoiNguoi(r, nguoi, cach = "ca") {
  const chiNgay = mod2(r.lunar.jd + 1, 12);
  const xungGio = isXung(r.chiGio, nguoi.chi), xungNgay = isXung(chiNgay, nguoi.chi);
  const menh = cach === "km" ? null : menhVoiThe(nguoi.hanhNapAm, r.maiHoa.the.hanh);
  const mh = r.maiHoa, td = THE_DUNG[mh.quanHe].muc, kc = THE_DUNG[mh.ketCuc].muc;
  const goc = [];
  if (cach !== "mh")
    goc.push(DIEM[r.khongMinh.muc]);
  if (cach !== "km")
    goc.push((DIEM[td] + DIEM[kc]) / 2);
  let diem = goc.reduce((a, b) => a + b, 0) / goc.length;
  if (menh)
    diem += menh.muc === "tot" ? 0.75 : menh.muc === "xau" ? -0.75 : menh.muc === "trung" ? -0.25 : 0;
  if (xungGio)
    diem -= 0.75;
  if (xungNgay)
    diem -= 0.5;
  const muc = diem >= 2.5 ? "tot" : diem >= 1.75 ? "kha" : diem >= 1 ? "trung" : "xau";
  return {
    muc,
    diem: Math.round(diem * 100) / 100,
    menh,
    xungGio: xungGio ? `Giờ gieo (${CHI_TEN[r.chiGio]}) xung tuổi ${CHI_TEN[nguoi.chi]}` : null,
    xungNgay: xungNgay ? `Ngày gieo (${CHI_TEN[chiNgay]}) xung tuổi ${CHI_TEN[nguoi.chi]}` : null
  };
}
export {
  ACTIVITIES,
  BANH_TO_CAN,
  BANH_TO_CHI,
  BAT_HAN_INFO,
  BAT_QUAI,
  BAT_TRACH,
  CAN,
  CAN_HANH,
  CAN_HOP,
  CAN_Y,
  CHI,
  CHI_HANH,
  CHI_Y,
  CHU_DE,
  CUNG,
  CUNG_HUONG,
  DOI_TUONG,
  DONG_TU,
  DU_NIEN,
  DU_NIEN_INFO,
  DU_NIEN_TOT,
  HANH,
  HUONG8,
  HY_THAN,
  LOI_KHUYEN,
  LTP_Y,
  LUC_DIEU,
  MAU_HANH,
  NAP_AM,
  NAP_AM_Y,
  NGOAI_LE_NAP_AM,
  NGOC_HAP,
  QUAN_HE,
  QUE_64,
  QUE_CHI_TIET,
  SAO_INFO,
  SAO_PHI,
  SAO_PHI_HOA_GIAI,
  SAO_PHI_Y,
  SKIP_STARS,
  SON24,
  TAI_THAN,
  TAM_TAI_THAN,
  THAN12,
  THAN12_HOANG_DAO,
  THAN12_Y,
  THAP_THAN_Y,
  THE_DUNG,
  TIET_KHI,
  TIET_Y,
  TRUC,
  TRUC_INFO,
  TU,
  TU_Y,
  TZ_VN,
  addDays,
  analyzeHouse,
  annualFlyingStars,
  bangPhiTinh,
  batHan,
  buildProfile,
  ccName,
  circularMean,
  concludeCompat,
  concludeDay,
  concludeHour,
  concludeHouse,
  concludeMoment,
  concludeProfile,
  concludeView,
  cungPhi,
  dayCanChi,
  duNienOf,
  explainCompat,
  explainDay,
  explainProfile,
  fmtCanChi,
  getDayInfo,
  gieoQueTheoGio,
  hacThan,
  hanChiTiet,
  hanNam,
  hoaGiaiDuNien,
  hoaGiapIndex,
  hopCungPhi,
  hourCanChi,
  hourChi,
  huong8,
  isCanXung,
  isHai,
  isHinh,
  isLucHop,
  isPha,
  isTamHop,
  isXung,
  jdFromDate,
  jdToDate,
  khongMinh,
  loBan,
  lunarMonthCanChi,
  lunarToSolar,
  lyThuanPhong,
  maiHoa,
  menhVoiThe,
  mod,
  monthlyFlyingStars,
  napAmHanh,
  ngayKy,
  ngayNghi,
  ngayNghiThang,
  ngocHapStars,
  planDays,
  quanHeHanh,
  queVoiNguoi,
  scoreDay,
  solarMonthChi,
  solarTermOnDay,
  solarToLunar,
  solarYear,
  son24,
  suKien,
  sunLongEndOfDay,
  sunLongStartOfDay,
  sunLongitudeDeg,
  than12,
  thanhLongStart,
  thapThan,
  thongQuan,
  tietHienTai,
  tuIndex,
  tuoiHop,
  yearCanChi,
  yearDirections,
  yearStar
};
