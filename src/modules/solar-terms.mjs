/**
 * 절기(태양황경) 계산 — 사주 연주·월주 경계용.
 *
 * oiyo-astro `src/lib/ontology/kernel/astronomy.ts`·`saju/calculator-solar.ts`를
 * 그대로 옮겼다(정본은 oiyo-astro). 겉보기 황경(광행차·장동 보정)까지 넣은 식이고,
 * KASI 절입 시각 168건과 평균 4분 안쪽으로 맞는다(test/saju.test.mjs 골든 검사).
 * 공개 계산기와 같은 답을 내야 하므로 식을 바꾸면 oiyo-astro부터 고친다.
 */

const D2R = Math.PI / 180;
const J2000_EPOCH = 2451545.0;

const normalizeAngle = (a) => ((a % 360) + 360) % 360;

function julianDayOf(date) {
  let year = date.getUTCFullYear();
  let month = date.getUTCMonth() + 1;
  const day = date.getUTCDate()
    + (date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600) / 24;
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

/** 태양의 겉보기 황경(도). 절기 경계가 이 값으로 정해진다. */
export function getSolarLongitude(date) {
  const T = (julianDayOf(date) - J2000_EPOCH) / 36525.0;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * D2R)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M * D2R)
    + 0.000289 * Math.sin(3 * M * D2R);
  const omega = 125.04 - 1934.136 * T;
  return normalizeAngle(L0 + C - 0.00569 - 0.00478 * Math.sin(omega * D2R));
}

/** termIndex 0(입춘)~23(대한)의 절입 시각. 정밀도 약 10분. */
export function getSolarTermDate(year, termIndex) {
  const target = (termIndex * 15 + 315) % 360;
  const approxDayOfYear = (79 + (target / 360) * 365.2425) % 365.2425;
  let refined = new Date(Date.UTC(year, 0, 1) + approxDayOfYear * 86400000);
  for (let i = 0; i < 3; i++) {
    const diff = ((target - getSolarLongitude(refined) + 540) % 360) - 180;
    refined = new Date(refined.getTime() + diff * (365.2425 / 360) * 86400000);
  }
  return refined;
}

/** KST 벽시계 → 절대 시각. 출생지를 받지 않으므로 KST(UTC+9) 고정. */
export function kstToInstant(year, month, day, hour, minute = 0) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - 9 * 3600000);
}

/** 연주 인덱스. 입춘 시각 이전 출생은 전년. 시각 미상이면 정오로 본다. */
export function getSolarYearPillar(year, month, day, hour, minute = 0) {
  const instant = kstToInstant(year, month, day, hour ?? 12, hour == null ? 0 : minute);
  const adjusted = instant < getSolarTermDate(year, 0) ? year - 1 : year;
  const idx = ((adjusted - 4) % 60 + 60) % 60; // 서기 4년 = 갑자년
  return { stem: idx % 10, branch: idx % 12, pillarYear: adjusted };
}

/** 월주 인덱스. 지지는 태양황경(입춘 315도 = 寅월, 30도마다 다음), 천간은 월두법. */
export function getSolarMonthPillar(year, month, day, hour, minute = 0) {
  const instant = kstToInstant(year, month, day, hour ?? 12, hour == null ? 0 : minute);
  const lon = getSolarLongitude(instant);
  const branch = (Math.floor(normalizeAngle(lon - 315) / 30) + 2) % 12;
  const yearStem = getSolarYearPillar(year, month, day, hour, minute).stem;
  const offset = (branch - 2 + 12) % 12;
  const stem = ((yearStem % 5) * 2 + 2 + offset) % 10;
  return { stem, branch };
}
