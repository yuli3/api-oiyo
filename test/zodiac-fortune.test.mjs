import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import worker from "../src/worker.mjs";
import { todayInKorea, zodiacDailyFortune, zodiacYearOf } from "../src/modules/zodiac-fortune.mjs";
import { FORTUNE_DIR, FORTUNE_FILES, renderFortuneFile } from "../scripts/sync-fortune.mjs";

test("zodiac year switches at 입춘 (Feb 4), not Jan 1", () => {
  assert.equal(zodiacYearOf("1990-02-03"), 1989);
  assert.equal(zodiacYearOf("1990-02-04"), 1990);
  assert.throws(() => zodiacYearOf("1990-02-30"), /real calendar date/);
  assert.throws(() => zodiacYearOf("90-2-3"), /YYYY-MM-DD/);
});

test("same birth date and day give the same fortune; golden value matches oiyo.net and the Toss app", () => {
  const a = zodiacDailyFortune({ birthDate: "1990-05-12", date: "2026-12-25" });
  assert.deepEqual(a, zodiacDailyFortune({ birthDate: "1990-05-12", date: "2026-12-25" }));
  assert.equal(a.animal.nameKo, "말");
  assert.deepEqual(a.scores, { overall: 67, love: 31, money: 65, work: 34, health: 32 });
  assert.equal(a.changeFromYesterday, -6);
  assert.equal(a.rankAmong12.length, 12);
  assert.equal(a.year2027.relation, "육합");
  assert.match(a.notes[0], /not a prediction/);
});

test("the reading follows the locale and changes with the day", () => {
  const en = zodiacDailyFortune({ birthDate: "1984-07-01", date: "2027-01-01", locale: "en" });
  assert.equal(en.animal.name, "Rat");
  assert.match(en.reading.opening, /[a-z]/);
  const seen = new Set();
  for (let d = 1; d <= 28; d++) seen.add(zodiacDailyFortune({ birthDate: "1984-07-01", date: `2027-01-${String(d).padStart(2, "0")}` }).scores.overall);
  assert.ok(seen.size >= 18, `distinct=${seen.size}`);
});

test("default date is today in Korea, not UTC", () => {
  assert.equal(todayInKorea(new Date("2026-12-31T15:30:00Z")), "2027-01-01");
});

test("REST endpoint answers and rejects bad input", async () => {
  const ok = await worker.fetch(new Request("https://api.oiyo.net/v1/astrology/zodiac/today?birthDate=1990-05-12&date=2026-12-25"), {}, {});
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).scores.overall, 67);
  const bad = await worker.fetch(new Request("https://api.oiyo.net/v1/astrology/zodiac/today"), {}, {});
  assert.equal(bad.status, 400);
});

test("vendored engine matches oiyo-astro when a checkout is beside this repo", { skip: !existsSync(resolve(import.meta.dirname, "../../oiyo-astro/src/lib/fortune/periodic.ts")) }, () => {
  const astro = resolve(import.meta.dirname, "../../oiyo-astro");
  for (const name of FORTUNE_FILES) assert.equal(readFileSync(resolve(FORTUNE_DIR, `${name}.mjs`), "utf8"), renderFortuneFile(astro, name), `${name}.mjs drifted: run node scripts/sync-fortune.mjs`);
});
