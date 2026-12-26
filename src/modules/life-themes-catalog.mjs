// WHY 2026-12-19: 사용자가 "노후 대비", "청년 혜택", "연말정산", "공공 일자리" 같은 막연한
// 인생 고민을 AI 비서(Claude·ChatGPT·Gemini)에 던졌을 때, tools.oiyo.net의 7대 인생 테마
// (/data/ai-themes.json)와 공공 일자리 17개 지역 JSON 피드(/data/public-jobs/*.json)를
// 즉시 탐색·추천하고 계산기 MCP 도구로 이어 줄 수 있도록 결정적 카탈로그를 제공해요.
// webTools는 tools-oiyo src/data/life-themes.ts(정본)의 tools[].href 순서 그대로예요. 2026-12-25 11개가 없는 쪽(404)을
// 가리키던 것을 바로잡았고, test/life-themes-catalog.test.mjs가 로컬 tools 체크아웃과 다르면 실패해요.

const TOOLS_ORIGIN = "https://tools.oiyo.net";

export const LIFE_THEMES = Object.freeze([
  {
    id: "retirement",
    title: "노후 대비·은퇴 준비",
    titleEn: "Retirement & Pension Planning",
    summary: "국민연금 예상 수령액, 조기/연기 손익분기점, 퇴직금·IRP 절세, 연금저축, 은퇴 후 건강보험료를 한 번에 점검해요.",
    keywords: ["노후", "노후대비", "은퇴", "국민연금", "연금", "퇴직연금", "IRP", "연금저축", "건강보험", "피부양자"],
    page: `${TOOLS_ORIGIN}/ko/#theme-retirement`,
    webTools: [
      `${TOOLS_ORIGIN}/ko/national-pension-estimate-calculator/`,
      `${TOOLS_ORIGIN}/ko/national-pension-early-deferred-calculator/`,
      `${TOOLS_ORIGIN}/ko/basic-pension-calculator/`,
      `${TOOLS_ORIGIN}/ko/retirement-pension-db-dc-calculator/`,
      `${TOOLS_ORIGIN}/ko/retirement-tax-calculator/`,
      `${TOOLS_ORIGIN}/ko/private-pension-separate-tax-calculator/`,
      `${TOOLS_ORIGIN}/ko/isa-vs-pension-calculator/`,
      `${TOOLS_ORIGIN}/ko/health-insurance-dependent-checker/`,
    ],
    mcpTools: [
      "estimate_kr_national_pension",
      "compare_kr_national_pension_early_deferred",
      "compare_kr_retirement_pension",
      "calculate_severance_pay",
      "calculate_health_insurance",
    ],
  },
  {
    id: "youth-benefits",
    title: "청년 혜택·지원금",
    titleEn: "Youth Benefits & Subsidies",
    summary: "청년월세 지원, 청년도약계좌, 중소기업 취업자 소득세 90% 감면, 정책 주거대출, 근로장려금을 한눈에 확인해요.",
    keywords: ["청년", "지원금", "혜택", "청년월세", "청년도약계좌", "중소기업 감면", "근로장려금", "디딤돌", "버팀목"],
    page: `${TOOLS_ORIGIN}/ko/#theme-youth-benefits`,
    webTools: [
      `${TOOLS_ORIGIN}/ko/youth-benefits-flow/`,
      `${TOOLS_ORIGIN}/ko/benefit-finder/`,
      `${TOOLS_ORIGIN}/ko/sme-youth-income-tax-reduction-calculator/`,
      `${TOOLS_ORIGIN}/ko/youth-monthly-rent-support-checker/`,
      `${TOOLS_ORIGIN}/ko/youth-future-savings-calculator/`,
      `${TOOLS_ORIGIN}/ko/policy-housing-loan-eligibility-checker/`,
      `${TOOLS_ORIGIN}/ko/subscription-points-calculator/`,
      `${TOOLS_ORIGIN}/ko/isa-calculator/`,
    ],
    mcpTools: [
      "check_kr_youth_rent_support",
      "calculate_kr_sme_youth_tax_reduction",
      "calculate_kr_work_child_incentive",
      "find_kr_policy_housing_loans",
    ],
  },
  {
    id: "year-end-tax",
    title: "연말정산·절세 총정리",
    titleEn: "Year-End Tax Settlement",
    summary: "신용/체크카드 황금비율, 월세 세액공제, 연금저축·IRP, 부양가족 공제, 예상 환급액을 한 번에 시뮬레이션해요.",
    keywords: ["연말정산", "환급", "세액공제", "소득공제", "카드공제", "월세공제", "부양가족", "의료비", "교육비", "절세"],
    page: `${TOOLS_ORIGIN}/ko/#theme-year-end-tax`,
    webTools: [
      `${TOOLS_ORIGIN}/ko/year-end-settlement-preview-2026/`,
      `${TOOLS_ORIGIN}/ko/card-income-deduction-calculator/`,
      `${TOOLS_ORIGIN}/ko/monthly-rent-tax-credit-calculator/`,
      `${TOOLS_ORIGIN}/ko/medical-expense-tax-credit-calculator/`,
      `${TOOLS_ORIGIN}/ko/dependent-deduction-checker/`,
      `${TOOLS_ORIGIN}/ko/midyear-leaver-year-end-settlement/`,
      `${TOOLS_ORIGIN}/ko/year-end-settlement-consult-prep/`,
    ],
    mcpTools: [
      "calculate_kr_year_end_settlement",
      "calculate_card_tax_deduction",
      "check_kr_dependent_deduction",
      "calculate_kr_sme_youth_tax_reduction",
    ],
  },
  {
    id: "housing-moving",
    title: "내 집 마련·전월세·이사",
    titleEn: "Housing, Jeonse & Moving",
    summary: "HUG 전세보증 126% 룰, 전월세 전환율, 주택 취득세·양도세·종부세, 중개수수료, 특별공급·청약 가점을 점검해요.",
    keywords: ["내집마련", "전세", "월세", "이사", "취득세", "양도세", "종부세", "청약", "복비", "주담대", "HUG"],
    page: `${TOOLS_ORIGIN}/ko/#theme-housing-moving`,
    webTools: [
      `${TOOLS_ORIGIN}/ko/monthly-rent-move-flow/`,
      `${TOOLS_ORIGIN}/ko/jeonse-guarantee-calculator/`,
      `${TOOLS_ORIGIN}/ko/jeonse-monthly-converter/`,
      `${TOOLS_ORIGIN}/ko/jeonse-vs-buy-calculator/`,
      `${TOOLS_ORIGIN}/ko/dsr-calculator/`,
      `${TOOLS_ORIGIN}/ko/first-home-tax-calculator/`,
      `${TOOLS_ORIGIN}/ko/brokerage-calculator/`,
      `${TOOLS_ORIGIN}/ko/property-contract-writer/`,
      `${TOOLS_ORIGIN}/ko/temporary-two-house-tax-calculator/`,
      `${TOOLS_ORIGIN}/ko/comprehensive-real-estate-tax-calculator/`,
    ],
    mcpTools: [
      "plan_kr_rent_move",
      "diagnose_hug_guarantee",
      "calculate_kr_acquisition_tax",
      "calculate_capital_gains_tax",
      "check_kr_special_supply",
      "find_kr_policy_housing_loans",
    ],
  },
  {
    id: "career-exit",
    title: "이직·퇴사·실업급여",
    titleEn: "Job Change, Resignation & Unemployment",
    summary: "이직 실수령액 비교, 법정 퇴직금, 미사용 연차수당, 실업급여·자진퇴사 정당사유, 퇴사 원스톱 정산을 확인해요.",
    keywords: ["퇴사", "이직", "실업급여", "구직급여", "퇴직금", "연차수당", "실수령액", "해고", "체불", "연봉협상"],
    page: `${TOOLS_ORIGIN}/ko/#theme-career-exit`,
    webTools: [
      `${TOOLS_ORIGIN}/ko/quit-date-calendar/`,
      `${TOOLS_ORIGIN}/ko/quit-one-stop-calculator/`,
      `${TOOLS_ORIGIN}/ko/quit-year-runway-calculator/`,
      `${TOOLS_ORIGIN}/ko/job-switch-roi-calculator/`,
      `${TOOLS_ORIGIN}/ko/study-payback-calculator/`,
      `${TOOLS_ORIGIN}/ko/side-hustle-roi-calculator/`,
      `${TOOLS_ORIGIN}/ko/unemployment-benefits-calculator/`,
      `${TOOLS_ORIGIN}/ko/voluntary-quit-unemployment-checker/`,
      `${TOOLS_ORIGIN}/ko/retirement-tax-calculator/`,
      `${TOOLS_ORIGIN}/ko/ordinary-wage-calculator/`,
      `${TOOLS_ORIGIN}/ko/overtime-pay-calculator/`,
      `${TOOLS_ORIGIN}/ko/weekly-holiday-pay-calculator/`,
      `${TOOLS_ORIGIN}/ko/health-insurance-leaver-settlement/`,
    ],
    mcpTools: [
      "calculate_net_salary",
      "calculate_severance_pay",
      "calculate_unemployment_benefits",
      "calculate_annual_leave",
      "check_kr_voluntary_quit_unemployment",
    ],
  },
  {
    id: "family-parenting",
    title: "결혼·출산·육아",
    titleEn: "Marriage, Birth & Parenting",
    summary: "출산전후휴가·2026 육아휴직 급여, 육아기 근로시간 단축, 혼인·출산 증여공제, 자녀장려금, 노인장기요양을 정리해요.",
    keywords: ["결혼", "혼인", "출산", "육아", "육아휴직", "단축근무", "신생아", "증여", "자녀", "장기요양"],
    page: `${TOOLS_ORIGIN}/ko/#theme-family-parenting`,
    webTools: [
      `${TOOLS_ORIGIN}/ko/baby-first-year-flow/`,
      `${TOOLS_ORIGIN}/ko/maternity-leave-pay-calculator/`,
      `${TOOLS_ORIGIN}/ko/parental-leave-calculator/`,
      `${TOOLS_ORIGIN}/ko/reduced-hours-childcare-pay-calculator/`,
      `${TOOLS_ORIGIN}/ko/childcare-service-fee-calculator/`,
      `${TOOLS_ORIGIN}/ko/work-child-incentive-calculator/`,
      `${TOOLS_ORIGIN}/ko/gift-limit-checker/`,
      `${TOOLS_ORIGIN}/ko/policy-housing-loan-eligibility-checker/`,
    ],
    mcpTools: [
      "calculate_kr_reduced_hours_childcare_pay",
      "calculate_inheritance_gift_tax",
      "calculate_kr_work_child_incentive",
      "calculate_kr_long_term_care_copay",
    ],
  },
  {
    id: "public-jobs",
    title: "공공 일자리·취업 지원",
    titleEn: "Korea Public-Sector Jobs & Hiring",
    summary: "전국 17개 시도 공공기관·지자체 채용 공고(하루 4회 갱신)를 지역·키워드로 찾고 AI 비서로 지원 전략을 세워요.",
    keywords: ["일자리", "취업", "채용", "공공기관", "공기업", "지자체", "알바", "공고", "지원", "구직"],
    page: `${TOOLS_ORIGIN}/ko/public-jobs/`,
    webTools: [
      `${TOOLS_ORIGIN}/ko/public-jobs/`,
      `${TOOLS_ORIGIN}/ko/job-desk/`,
      `${TOOLS_ORIGIN}/ko/unemployment-benefits-calculator/`,
      `${TOOLS_ORIGIN}/ko/sme-youth-income-tax-reduction-calculator/`,
      `${TOOLS_ORIGIN}/ko/benefit-finder/`,
      `${TOOLS_ORIGIN}/ko/job-exit-consult-prep/`,
      `${TOOLS_ORIGIN}/ko/midyear-leaver-year-end-settlement/`,
    ],
    mcpTools: [
      "get_kr_public_jobs_guide",
      "calculate_net_salary",
      "calculate_unemployment_benefits",
    ],
  },
]);

export const PUBLIC_JOB_REGIONS = Object.freeze([
  { code: "seoul", label: "서울", aliases: ["서울", "서울특별시", "seoul"] },
  { code: "gyeonggi", label: "경기", aliases: ["경기", "경기도", "gyeonggi"] },
  { code: "incheon", label: "인천", aliases: ["인천", "인천광역시", "incheon"] },
  { code: "busan", label: "부산", aliases: ["부산", "부산광역시", "busan"] },
  { code: "daegu", label: "대구", aliases: ["대구", "대구광역시", "daegu"] },
  { code: "gwangju", label: "광주", aliases: ["광주", "광주광역시", "gwangju"] },
  { code: "daejeon", label: "대전", aliases: ["대전", "대전광역시", "daejeon"] },
  { code: "ulsan", label: "울산", aliases: ["울산", "울산광역시", "ulsan"] },
  { code: "sejong", label: "세종", aliases: ["세종", "세종특별자치시", "sejong"] },
  { code: "gangwon", label: "강원", aliases: ["강원", "강원특별자치도", "gangwon"] },
  { code: "chungbuk", label: "충북", aliases: ["충북", "충청북도", "chungbuk"] },
  { code: "chungnam", label: "충남", aliases: ["충남", "충청남도", "chungnam"] },
  { code: "jeonbuk", label: "전북", aliases: ["전북", "전북특별자치도", "jeonbuk"] },
  { code: "jeonnam", label: "전남", aliases: ["전남", "전라남도", "jeonnam"] },
  { code: "gyeongbuk", label: "경북", aliases: ["경북", "경상북도", "gyeongbuk"] },
  { code: "gyeongnam", label: "경남", aliases: ["경남", "경상남도", "gyeongnam"] },
  { code: "jeju", label: "제주", aliases: ["제주", "제주특별자치도", "jeju"] },
]);

export function listLifeThemes({ theme, query } = {}) {
  let items = [...LIFE_THEMES];
  if (theme) {
    const cleanTheme = String(theme).trim().toLowerCase();
    items = items.filter((item) => item.id === cleanTheme);
  } else if (query) {
    const q = String(query).trim().toLowerCase();
    const tokens = q.match(/[가-힣]{2,}|[a-z0-9-]{2,}/g) ?? [q];
    const scored = items
      .map((item) => {
        const hay = `${item.id} ${item.title} ${item.titleEn} ${item.summary} ${item.keywords.join(" ")}`.toLowerCase();
        let score = 0;
        for (const tok of tokens) {
          if (item.keywords.some((kw) => kw.toLowerCase().includes(tok) || tok.includes(kw.toLowerCase()))) score += 3;
          else if (hay.includes(tok)) score += 1;
        }
        return { item, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);
    items = scored.map((entry) => entry.item);
  }
  return {
    totalThemes: LIFE_THEMES.length,
    matchedCount: items.length,
    liveFeedUrl: `${TOOLS_ORIGIN}/data/ai-themes.json`,
    llmsTxtUrl: `${TOOLS_ORIGIN}/llms.txt`,
    themes: items,
    note: items.length
      ? "각 테마의 mcpTools를 호출해 결정적 수치를 계산하거나 webTools 링크를 사용자에게 안내하세요."
      : "일치하는 테마가 없어요. theme/query 없이 호출하면 전체 7대 인생 테마를 확인할 수 있어요.",
  };
}

export function getPublicJobsGuide({ region, keyword } = {}) {
  const cleanRegion = region ? String(region).trim().toLowerCase() : "";
  const matchedRegion = cleanRegion && cleanRegion !== "all" && cleanRegion !== "전국"
    ? PUBLIC_JOB_REGIONS.find((r) => r.code === cleanRegion || r.aliases.some((a) => a.toLowerCase() === cleanRegion))
    : null;

  const indexFeedUrl = `${TOOLS_ORIGIN}/data/public-jobs/index.json`;
  const regionFeedUrl = matchedRegion ? `${TOOLS_ORIGIN}/data/public-jobs/${matchedRegion.code}.json` : null;

  return {
    portalUrl: `${TOOLS_ORIGIN}/ko/public-jobs/`,
    indexFeedUrl,
    regionFeedUrl,
    selectedRegion: matchedRegion ? { code: matchedRegion.code, label: matchedRegion.label } : { code: "all", label: "전국 17개 시도" },
    keyword: keyword ? String(keyword).trim() : null,
    updateCadence: "하루 4회 자동 갱신 (Cloudflare Pages 정적 JSON)",
    availableRegions: PUBLIC_JOB_REGIONS.map(({ code, label }) => ({ code, label, feedUrl: `${TOOLS_ORIGIN}/data/public-jobs/${code}.json` })),
    assistantWorkflow: [
      `1. ${regionFeedUrl ?? indexFeedUrl} 에서 최신 공공 일자리 JSON 피드를 가져오세요.`,
      keyword ? `2. 제목·기관·직무 필드에서 '${String(keyword).trim()}' 관련 공고와 마감일을 필터링하세요.` : "2. 사용자의 희망 직무·고용형태·마감일 조건으로 공고를 필터링하세요.",
      "3. 적합한 공고의 예상 연봉·실수령액은 calculate_net_salary MCP 도구로 함께 계산해 안내하세요.",
    ],
  };
}

export function handleLifeThemesCatalog(request, url, headers) {
  if (url.pathname === "/v1/catalog/life-themes") {
    if (request.method !== "GET") {
      return Response.json({ error: "method_not_allowed" }, { status: 405, headers: { ...headers, Allow: "GET" } });
    }
    const theme = url.searchParams.get("theme") ?? undefined;
    const query = url.searchParams.get("query") ?? undefined;
    if (theme && !LIFE_THEMES.some((item) => item.id === theme.trim().toLowerCase())) {
      return Response.json(
        { error: "invalid_input", problems: [`theme: must be one of ${LIFE_THEMES.map((item) => item.id).join(", ")}`] },
        { status: 400, headers },
      );
    }
    return Response.json(listLifeThemes({ theme, query }), { status: 200, headers });
  }

  if (url.pathname === "/v1/catalog/public-jobs") {
    if (request.method !== "GET") {
      return Response.json({ error: "method_not_allowed" }, { status: 405, headers: { ...headers, Allow: "GET" } });
    }
    const region = url.searchParams.get("region") ?? undefined;
    const keyword = url.searchParams.get("keyword") ?? undefined;
    return Response.json(getPublicJobsGuide({ region, keyword }), { status: 200, headers });
  }

  return null;
}
