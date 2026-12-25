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
 * The zodiac year. By saju convention the animal changes at 입춘 (around Feb 4), so a birth on
 * Jan 1 ~ Feb 3 belongs to the previous year's animal. The exact 입춘 minute is not applied.
 */
export function zodiacYearOf(birthDate) {
  const { y, mo, d } = parseDate(birthDate, "birthDate");
  if (y < 1900 || y > 2100) throw new Error("birthDate year must be 1900-2100");
  return mo === 1 || (mo === 2 && d < 4) ? y - 1 : y;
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
      "Births on Jan 1 - Feb 3 use the previous year's animal (입춘 convention).",
      "rankAmong12 ranks the 12 animals as groups; the personal score above also uses the birth year, so it can differ from the animal's group score.",
      "The same input returns the same result all day; it changes at midnight (date defaults to today in Korea).",
    ],
    source: "https://oiyo.net/ko/fortune/today/",
  };
}
