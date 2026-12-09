import test from "node:test";
import assert from "node:assert/strict";
import { calculateSaju } from "../src/modules/saju.mjs";

test("calculateSaju calculates sexagenary pillars and five elements distribution", () => {
  const result = calculateSaju({
    year: 1984,
    month: 5,
    day: 15,
    hour: 14,
    minute: 30,
  });

  assert.ok(result.day_master);
  assert.ok(result.day_master.stem);
  assert.ok(result.pillars.year.ganzhi);
  assert.ok(result.pillars.month.ganzhi);
  assert.ok(result.pillars.day.ganzhi);
  assert.ok(result.pillars.hour.ganzhi);

  // 오행 합 100% 검증
  const totalPercent = Object.values(result.five_elements).reduce(
    (sum, el) => sum + el.percentage,
    0
  );
  assert.ok(totalPercent >= 98 && totalPercent <= 102); // 반올림 오차 허용

  // 해석 텍스트나 사주 풀이가 전혀 없음을 검증
  assert.equal(result.interpretation, undefined);
  assert.equal(result.fortune, undefined);
});

test("calculateSaju handles null hour correctly", () => {
  const result = calculateSaju({
    year: 1995,
    month: 10,
    day: 20,
    hour: null,
  });

  assert.equal(result.pillars.hour, null);
  assert.ok(result.pillars.year);
  assert.ok(result.pillars.month);
  assert.ok(result.pillars.day);
});

// 2026-12-10: 월주가 양력 월 번호로 계산되던 버그 회귀 방지.
// 정답은 만세력(KASI 절입) 기준. oiyo.net 공개 계산기와 같은 산식이다.
import { readFileSync } from "node:fs";
import { getSolarMonthPillar } from "../src/modules/solar-terms.mjs";

const gz = (p) => p.ganzhi;

test("calculateSaju month pillar follows solar terms (절기), not calendar month", () => {
  const cases = [
    [{ year: 1990, month: 5, day: 15, hour: 14 }, ["庚午", "辛巳", "庚辰", "癸未"]],
    [{ year: 2000, month: 1, day: 1, hour: 12 }, ["己卯", "丙子", "戊午", "戊午"]],
    [{ year: 1995, month: 9, day: 20, hour: 8 }, ["乙亥", "乙酉", "甲寅", "戊辰"]],
    [{ year: 1984, month: 5, day: 15, hour: 14 }, ["甲子", "己巳", "己酉", "辛未"]],
  ];
  for (const [input, expected] of cases) {
    const r = calculateSaju(input);
    const got = [r.pillars.year, r.pillars.month, r.pillars.day, r.pillars.hour].map(gz);
    assert.deepEqual(got, expected, JSON.stringify(input));
  }
});

test("year pillar switches at 입춘 time, not at Jan 1", () => {
  // 2000 입춘 2/4 21:40 KST
  assert.equal(calculateSaju({ year: 2000, month: 2, day: 4, hour: 12 }).pillars.year.ganzhi, "己卯");
  assert.equal(calculateSaju({ year: 2000, month: 2, day: 4, hour: 23 }).pillars.year.ganzhi, "庚辰");
});

test("month branch changes at every KASI 절입 time (±30 min)", () => {
  const golden = JSON.parse(readFileSync(new URL("./fixtures/solar-terms-kasi.json", import.meta.url)));
  const JIE = { 입춘: 2, 경칩: 3, 청명: 4, 입하: 5, 망종: 6, 소서: 7, 입추: 8, 백로: 9, 한로: 10, 입동: 11, 대설: 0, 소한: 1 };
  let checked = 0;
  for (const t of golden.terms) {
    if (!(t.name in JIE)) continue;
    const [y, mo, d] = t.date.split("-").map(Number);
    const [hh, mm] = t.kst.split(":").map(Number);
    const at = Date.UTC(y, mo - 1, d, hh, mm);
    const pick = (ms) => {
      const dt = new Date(ms);
      return getSolarMonthPillar(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), dt.getUTCHours(), dt.getUTCMinutes()).branch;
    };
    assert.equal(pick(at + 30 * 60000), JIE[t.name], `${t.date} ${t.kst} ${t.name} after`);
    assert.equal(pick(at - 30 * 60000), (JIE[t.name] + 11) % 12, `${t.date} ${t.kst} ${t.name} before`);
    checked++;
  }
  assert.ok(checked >= 80, `checked ${checked}`);
});

test("lunar input is rejected instead of silently treated as solar", () => {
  assert.throws(() => calculateSaju({ year: 1990, month: 4, day: 21, isLunar: true }), /Lunar input is not supported/);
});

test("response states its calculation basis", () => {
  const r = calculateSaju({ year: 1990, month: 5, day: 15 });
  assert.match(r.calculation_basis.month_pillar, /절입/);
  assert.match(r.calculation_basis.true_solar_time, /미적용/);
});
