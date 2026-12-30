// GENERATED: copied from yuli3/oiyo-skills skills/oiyo-strategy-desk/scripts/check-core.mjs by scripts/sync-strategy-check.mjs. Do not edit here.
// 경영기법 데스크 결과물 검사기: 마크다운 결정 메모·기안서·보고서·장표 원고를 읽고
// 형식으로 셀 수 있는 것만 센다(결론 먼저, 문장 제목, 다음 행동, 숫자 근거, 경계, 다른 안, 쉬운 말).
// 논리가 맞는지는 references/review.md로 사람이(또는 모델이) 본다.
// 순수 함수만 둔다(파일·process 없음): api-oiyo MCP check_strategy_document가 이 파일을 그대로 복사해 쓴다.

// 틀에 늘 나오는 칸 이름. 문장이 아니어도 괜찮다.
const STRUCTURAL = [
  "다음 행동", "할 일", "실행 계획", "가정", "가정과 범위", "출처", "근거", "붙임", "요청", "목적", "현황",
  "안 비교", "추천과 까닭", "예산", "예산·사람", "일정", "위험과 대응", "위험", "경계", "결론이 바뀌는 경계",
  "고른 것과 고르지 않은 것", "요약", "부록", "참고", "차례", "용어", "next steps", "assumptions", "sources",
];
// 이름뿐인 제목에 흔한 말.
const LABEL_WORDS = /^(시장|경쟁|고객|사업|제품|채널|재무|매출|비용|현황|개요|배경|분석|전망|결과|결론|소개|문제|이슈|기회|위협|강점|약점|전략|swot|bcg|overview|analysis|market|background)/i;
const SENTENCE_END = /(다|요|음|함|임|자|까|죠|라|!|\?|\.)\s*$/;
const BANNED = [
  ["값 장부", "지어낸 말"], ["작업대", "지어낸 말"], ["엮기", "지어낸 말"], ["책장", "내부 이름"], ["해자", "내부 이름(쉬운 말로: 따라 하기 어려운 강점)"],
  ["결정론적", "지어낸 말"], ["에 대한", "번역투"], ["을 통해", "번역투"], ["를 통해", "번역투"], ["를 제공", "번역투"], ["을 제공", "번역투"],
  ["하는 것이 가능", "번역투"], ["시너지를 창출", "빈말"], ["극대화", "빈말(얼마나?)"], ["기운이 흐", "막연한 말"], ["에너지가 흐", "막연한 말"],
];
const NUMBER = /\d[\d,.]*\s*(%|퍼센트|원|만\s?원|억|조|달러|\$|명|건|회|배|개월|분|초|점|p|pp)|[$₩€]\s?\d/;
const SOURCE_CUE = /(출처|자료|기준|가정|추정|실측|계산|도구|MCP|calc|공식|발표|보고서|통계|조사|\(\s*\d{4}|\d{4}[-.]\d{1,2}|https?:\/\/|예시|범위)/i;
const CONCLUSION_CUE = /([가-힣]자(?=[\s.!,)]|$)|[가-힣]시다|추천|권합니다|권한다|결론은|해야 (한다|합니다)|하세요|고릅니다|고른다|정합니다|정했다|미룹니다|미루자|멈춥니다|접습니다|늘립니다|줄입니다|바꿉니다|(으)?로 간다|[A-C]안(으로|을|이)|안\s?[A-C](으로|을|이))/;
const BOUNDARY_CUE = /(경계|뒤집|바뀐다|바뀝니다|바뀌면|민감|이하로 떨어지면|이상이면|보다 낮아지면|보다 높아지면|넘으면|밑돌면|손익분기)/;
const ALTERNATIVE_CUE = /(고르지 않|버린|대안|안 비교|하지 않을|하지 않는다|[A-C]안|안\s?[A-C]\b|선택지|그대로 두기|현상 유지)/;
const DATE_CUE = /(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}|\d+월|\d+일|까지|주차|W\d|이번 주|다음 주|오늘|내일|분기|매주|매달)/;
const OWNER_CUE = /(담당|책임|누가|owner|대표|팀|님|본인|나|우리)/i;

export function check(md) {
  const lines = md.replace(/\r/g, "").split("\n");
  const findings = [];
  const add = (id, ok, label, detail = "") => findings.push({ id, ok, label, detail });

  // 1. 제목이 문장인가
  const headings = lines
    .map((l, i) => ({ m: l.match(/^(#{1,4})\s+(.*)$/), i }))
    .filter((h) => h.m)
    .map((h) => ({ level: h.m[1].length, text: h.m[2].replace(/[*`_]/g, "").trim(), line: h.i + 1 }));
  const labelHeads = headings.filter((h) => {
    const t = h.text.replace(/^\d+[.)]\s*/, "").replace(/^[\d~]+장[.:]?\s*/, "");
    if (STRUCTURAL.some((s) => t.toLowerCase() === s.toLowerCase() || t.toLowerCase().startsWith(s.toLowerCase() + " ("))) return false;
    if ((t.length >= 6 && SENTENCE_END.test(t)) || NUMBER.test(t)) return false;
    if (t.length >= 14 && /\s/.test(t) && !LABEL_WORDS.test(t)) return false;
    return true;
  });
  add("sentence-titles", headings.length > 0 && labelHeads.length <= Math.floor(headings.length / 4),
    "제목이 결론 문장이다",
    labelHeads.length ? `이름뿐인 제목 ${labelHeads.length}/${headings.length}: ` + labelHeads.slice(0, 5).map((h) => `${h.line}줄 「${h.text}」`).join(", ") : `${headings.length}개 모두 통과`);

  // 2. 첫 단락에 결론
  const firstHead = headings[0];
  const firstBody = [];
  for (let i = 0; i < lines.length && firstBody.length < 4; i++) {
    const l = lines[i].trim();
    if (!l || /^(---|```|\|[-: |]+\|$)/.test(l)) continue;
    firstBody.push(l.replace(/^#+\s+/, ""));
  }
  const lead = firstBody.slice(0, 3).join(" ");
  add("answer-first", CONCLUSION_CUE.test(lead), "첫 문장(제목 포함 3줄)에 결론이 있다", lead.slice(0, 120));

  // 3. 다음 행동에 담당·기한
  const actionHead = headings.find((h) => /(다음 행동|할 일|실행 계획|next step|요청)/i.test(h.text));
  let actionOk = false, actionDetail = "다음 행동 절이 없다";
  if (actionHead) {
    const end = headings.find((h) => h.line > actionHead.line && h.level <= actionHead.level)?.line ?? lines.length + 1;
    const block = lines.slice(actionHead.line, end - 1).join("\n");
    const hasDate = DATE_CUE.test(block), hasOwner = OWNER_CUE.test(block);
    actionOk = hasDate && hasOwner;
    actionDetail = `${actionHead.line}줄 「${actionHead.text}」: 기한 ${hasDate ? "있음" : "없음"}, 담당 ${hasOwner ? "있음" : "없음"}`;
  }
  add("next-actions", actionOk, "다음 행동에 담당과 기한이 있다", actionDetail);

  // 4. 숫자에 출처·가정
  const numLines = [];
  lines.forEach((l, i) => {
    if (/^\s*#/.test(l) || /^\|[-: |]+\|$/.test(l.trim())) return;
    if (NUMBER.test(l)) numLines.push(i);
  });
  // 표는 표 전체(와 바로 아래 두 줄)에 출처가 있으면 된다.
  const tableSpan = (i) => {
    if (!lines[i].trim().startsWith("|")) return [i, i];
    let a = i, b = i;
    while (a > 0 && lines[a - 1].trim().startsWith("|")) a--;
    while (b < lines.length - 1 && lines[b + 1].trim().startsWith("|")) b++;
    return [a, b];
  };
  const unsourced = numLines.filter((i) => {
    const [a, b] = tableSpan(i);
    const ctx = lines.slice(a, Math.min(lines.length, b + 3)).join(" ");
    return !SOURCE_CUE.test(lines[i]) && !SOURCE_CUE.test(ctx);
  });
  const globalSource = /(^|\n)#{1,4}\s*(출처|근거|가정|sources|assumptions)/i.test(md);
  const ratio = numLines.length ? unsourced.length / numLines.length : 0;
  add("numbers-sourced", numLines.length === 0 || ratio <= (globalSource ? 0.5 : 0.25),
    "숫자에 출처나 가정 표시가 있다",
    numLines.length ? `숫자 든 줄 ${numLines.length}개 중 근거 표시 없는 줄 ${unsourced.length}개` + (unsourced.length ? ` (예: ${unsourced.slice(0, 3).map((i) => i + 1 + "줄").join(", ")})` : "") : "숫자 없음");

  // 5. 경계
  add("boundary", BOUNDARY_CUE.test(md), "결론이 뒤집히는 경계가 있다");
  // 6. 다른 안
  add("alternatives", ALTERNATIVE_CUE.test(md), "고르지 않은 안이나 하지 않을 것이 있다");

  // 7. 쉬운 말
  const hits = [];
  lines.forEach((l, i) => BANNED.forEach(([w, why]) => { if (l.includes(w)) hits.push(`${i + 1}줄 「${w}」(${why})`); }));
  add("plain-words", hits.length === 0, "지어낸 말·번역투가 없다", hits.slice(0, 6).join(", "));

  // 8. 글머리표가 너무 길지 않다
  let run = 0, maxRun = 0;
  for (const l of lines) { if (/^\s*([-*]|\d+\.)\s+/.test(l)) { run++; maxRun = Math.max(maxRun, run); } else if (l.trim()) run = 0; }
  add("short-lists", maxRun <= 7, "글머리표가 한 덩어리에 7개 이하다", `가장 긴 덩어리 ${maxRun}개`);

  const passed = findings.filter((f) => f.ok).length;
  return { score: passed, total: findings.length, pass: passed >= findings.length - 1, findings };
}
