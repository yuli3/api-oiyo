// 띠별 오늘의 운세 — oiyo.net 운세 엔진(vendor/fortune)을 그대로 불러 같은 날 같은 띠면 같은 값을 낸다.
// 점수·문장은 날짜와 띠·생년으로 정해지는 재미용 콘텐츠다(예측이 아니다). 응답에 그렇게 적는다.
import { animalOf, elementOf, reading } from "./vendor/fortune/periodic.mjs";
import { AXES, animalRanking, delta, grade, lucky, scores } from "./vendor/fortune/score.mjs";
import { YEAR, ZODIAC_2027 } from "./vendor/fortune/zodiac-2027-copy.mjs";

const LOCALES = ["ko", "en", "ja", "zh", "fr", "es"];
const ANIMALS = {
  ko: ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"],
  en: ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"],
};
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDate(text, label) {
  const m = DATE_RE.exec(String(text ?? ""));
  if (!m) throw new Error(`${label} must be YYYY-MM-DD`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const at = new Date(Date.UTC(y, mo - 1, d));
  if (at.getUTCFullYear() !== y || at.getUTCMonth() !== mo - 1 || at.getUTCDate() !== d) throw new Error(`${label} is not a real calendar date`);
  return { y, mo, d, at };
}

/** Today's date in Korea as YYYY-MM-DD (the Worker clock is UTC). */
export function todayInKorea(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/**
 * The zodiac year. By saju convention the animal changes at 입춘, so a birth before that day
 * belongs to the previous year's animal. The day is exact (Feb 3, 4 or 5 KST); the minute is not applied.
 */
// 띠는 입춘(태양 황경 315°) 기준이다. 입춘은 대개 2월 4일(KST)이지만 아래 해는 하루 다르다.
// astronomy-engine(광행차·장동 포함)으로 1900~2100년 입춘 시각을 UTC+9로 계산해 2월 4일이 아닌 해만 적었다
// (2026-12-28, oiyo.net zodiac-year.ts·사주 연주와 같은 기준. 예: 1951년 입춘 2월 5일 00:13 → 1951-02-04생은 범띠).
const LICHUN_FEB_5 = new Set([
  1902, 1903, 1904, 1906, 1907, 1908, 1910, 1911, 1912, 1914, 1915, 1916,
  1919, 1920, 1923, 1924, 1927, 1928, 1931, 1932, 1935, 1936, 1939, 1940,
  1943, 1944, 1947, 1948, 1951, 1952, 1956, 1960, 1964, 1968, 1972, 1976,
  1980, 1984,
]);
const LICHUN_FEB_3 = new Set([
  2021, 2025, 2029, 2033, 2037, 2041, 2045, 2049, 2053, 2057, 2058, 2061,
  2062, 2065, 2066, 2069, 2070, 2073, 2074, 2077, 2078, 2081, 2082, 2085,
  2086, 2089, 2090, 2091, 2093, 2094, 2095, 2097, 2098, 2099,
]);

export function lichunDayOf(year) {
  if (LICHUN_FEB_5.has(year)) return 5;
  if (LICHUN_FEB_3.has(year)) return 3;
  return 4;
}

export function zodiacYearOf(birthDate) {
  const { y, mo, d } = parseDate(birthDate, "birthDate");
  if (y < 1900 || y > 2100) throw new Error("birthDate year must be 1900-2100");
  return mo === 1 || (mo === 2 && d < lichunDayOf(y)) ? y - 1 : y;
}

export function zodiacDailyFortune({ birthDate, date, locale = "ko" } = {}) {
  if (!birthDate) throw new Error("Missing required parameter: birthDate (YYYY-MM-DD)");
  const lang = LOCALES.includes(locale) ? locale : "ko";
  const year = zodiacYearOf(birthDate);
  const day = date || todayInKorea();
  const { at } = parseDate(day, "date");
  const animal = animalOf(year);
  const base = `animal-${animal}-y${year}`;
  const s = scores(base, "today", at);
  const g = grade(s.overall);
  const names = ANIMALS[lang] ?? ANIMALS.en;
  const z = ZODIAC_2027[animal];
  return {
    date: day,
    birthDate,
    zodiacYear: year,
    animal: { index: animal, name: names[animal], nameKo: ANIMALS.ko[animal] },
    scores: Object.fromEntries(AXES.map((a) => [a, s[a]])),
    grade: g,
    changeFromYesterday: delta(base, "today", at),
    reading: reading(elementOf(year), "today", base, lang, at, g),
    lucky: lucky(base, "today", lang, at),
    rankAmong12: animalRanking("today", at).map((r) => ({ rank: r.rank, animal: names[r.idx], score: r.score })),
    year2027: { year: YEAR.label, hanja: YEAR.hanja, relation: z.tag, summary: z.hook, lines: z.body, tip: z.tip, language: "ko" },
    notes: [
      "For fun: scores and sentences are picked deterministically from the date, the zodiac animal and the birth year. This is traditional symbolism, not a prediction; do not present it as a basis for decisions.",
      "Births before 입춘 (Feb 4 KST in most years, Feb 5 or Feb 3 in some) use the previous year's animal. Places that switch at Lunar New Year can show a different animal for Jan-Feb births.",
      "rankAmong12 ranks the 12 animals as groups; the personal score above also uses the birth year, so it can differ from the animal's group score.",
      "The same input returns the same result all day; it changes at midnight (date defaults to today in Korea).",
    ],
    source: "https://oiyo.net/ko/fortune/today/",
  };
}
