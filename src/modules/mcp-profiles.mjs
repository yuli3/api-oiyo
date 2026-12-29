// Focused MCP endpoints (2026-11-20). One 93-tool server is hard to discover and hard for a model to pick
// from, and nobody had published a Korean welfare / benefits MCP (survey 2026-11-20). A profile is only a
// filter over TOOLS_SPEC: same schemas, same in-process REST dispatcher, no second formula.
// Each profile has its own MCP Registry entry (registry/<name>/server.json).
import { TOOLS_SPEC } from "./tools-spec.mjs";

// 2026-11-22: country tools outside Korea (JP UK US FR ES DE CN TW SG CA). The full server is listed as
// "Korean ...", so people looking for Japanese take-home pay or a German notice period never find these.
// Derived from the tool name (calculate_<cc>_..., check_<cc>_..., start_world_...) so new country tools join
// without a second list to maintain.
// 2026-11-24: au added (calculate_au_take_home etc. existed but never reached /mcp/world).
export const WORLD_TOOL_PATTERN = /_(jp|uk|us|fr|es|de|cn|tw|sg|ca|au|world)_/;

// Countries with their own connector (/mcp/<cc>). Korea keeps /mcp/korea, /mcp/welfare and /mcp/tax.
export const COUNTRY_SERVERS = {
  jp: "Japan Tax, Payroll & Everyday Law",
  us: "US Tax, Payroll & Everyday Law",
  uk: "UK Tax, Payroll & Everyday Law",
  de: "Germany Tax, Payroll & Everyday Law",
  fr: "France Tax, Payroll & Everyday Law",
  es: "Spain Tax, Payroll & Everyday Law",
  cn: "China Tax, Payroll & Everyday Law",
  tw: "Taiwan Tax, Payroll & Everyday Law",
  sg: "Singapore Tax, Payroll & Everyday Law",
  ca: "Canada Tax, Payroll & Everyday Law",
  au: "Australia Tax, Payroll & Everyday Law",
};

/** A tool belongs to country cc when its name carries _cc_, or it is a shared _world_ tool whose country enum lists cc. */
export function countryAccepts(tool, cc) {
  const name = tool.function.name;
  if (name.includes(`_${cc}_`)) return true;
  if (!name.includes("_world_")) return false;
  const accepted = tool.function.parameters?.properties?.country?.enum;
  return Array.isArray(accepted) && accepted.map(c => c.toLowerCase()).includes(cc);
}

export const MCP_PROFILES = {
  welfare: {
    serverName: "oiyo-welfare",
    paths: ["/mcp/welfare", "/mcp/welfare/"],
    tools: [
      // Income support and tax credits
      "calculate_kr_work_child_incentive",
      "calculate_kr_monthly_rent_credit",
      "plan_kr_rent_move",
      "check_kr_dependent_deduction",
      // Jobs: unemployment, unpaid wages, injury, leave
      "calculate_unemployment_benefits",
      "check_kr_voluntary_quit_unemployment",
      "calculate_kr_wage_guarantee",
      "calculate_kr_injury_leave_pay",
      "calculate_kr_shutdown_allowance",
      "calculate_kr_dismissal_notice_pay",
      "calculate_severance_pay",
      "calculate_weekly_allowance",
      "calculate_overtime_pay",
      "calculate_annual_leave",
      "calculate_kr_ordinary_wage",
      "get_kr_minimum_wage",
      "check_kr_probation_minimum_wage",
      // Family: birth, childcare, care
      "calculate_kr_maternity_leave_pay",
      "calculate_kr_reduced_hours_childcare_pay",
      "calculate_kr_long_term_care_copay",
      "calculate_health_insurance",
      // Housing
      "check_kr_youth_rent_support",
      "find_kr_policy_housing_loans",
      "check_kr_special_supply",
      "diagnose_hug_guarantee",
    ],
  },
  // 2026-12-21: the full /mcp lists 360+ tools (~480k characters of schemas) on every tools/list, which
  // can cost a client more context than the question. REA (morluto/rea) loads tools on demand for the
  // same reason. This server is stateless (no per-connection tools/list_changed), so lite lists only the
  // finder plus two gateway tools: describe_oiyo_tool returns full input schemas, run_oiyo_tool runs any
  // catalog tool with the same schema check and the same in-process dispatcher as /mcp.
  lite: {
    serverName: "oiyo-lite",
    paths: ["/mcp/lite", "/mcp/lite/"],
    gateway: true,
    tools: ["find_oiyo_tools", "list_kr_life_themes"],
  },
  // 2026-12-22: Claude directory listing "OIYO Korea Calculators". The directory's automatic review refused
  // the full /mcp ("doesn't work, is incomplete, or isn't useful enough"): 364 tools and ~470k characters
  // of schemas on every tools/list, most of them outside Korea, for a listing named Korea. This profile is
  // what the listing promises: Korean payroll, labor rights, personal tax, benefits and holidays. No finder:
  // find_oiyo_tools searches the whole catalog and would name tools this server can't run.
  korea: {
    serverName: "oiyo-korea",
    paths: ["/mcp/korea", "/mcp/korea/"],
    tools: [
      // Calendar and minimum wage
      "get_kr_holidays", "check_kr_business_day", "get_kr_minimum_wage",
      // Payroll and leaving a job
      "calculate_net_salary", "calculate_health_insurance", "calculate_weekly_allowance", "calculate_overtime_pay",
      "calculate_annual_leave", "calculate_kr_ordinary_wage", "check_kr_probation_minimum_wage",
      "calculate_severance_pay", "calculate_unemployment_benefits", "check_kr_voluntary_quit_unemployment",
      "calculate_kr_dismissal_notice_pay", "calculate_kr_shutdown_allowance", "calculate_kr_wage_guarantee",
      "calculate_kr_injury_leave_pay",
      // Family leave
      "calculate_kr_maternity_leave_pay", "calculate_kr_reduced_hours_childcare_pay",
      // Personal tax
      "calculate_kr_year_end_settlement", "calculate_kr_simplified_withholding_tax", "calculate_card_tax_deduction",
      "calculate_kr_monthly_rent_credit", "plan_kr_rent_move", "check_kr_dependent_deduction", "calculate_kr_freelancer_income_tax",
      "compare_kr_general_vs_simplified_vat", "get_kr_business_tax_calendar", "calculate_kr_tax_penalty",
      // Housing and wealth tax
      "calculate_kr_acquisition_tax", "calculate_kr_property_tax", "calculate_kr_comprehensive_real_estate_tax",
      "calculate_kr_housing_rental_income_tax", "calculate_capital_gains_tax", "calculate_inheritance_gift_tax",
      // Benefits and pensions
      "calculate_kr_work_child_incentive", "check_kr_youth_rent_support", "find_kr_policy_housing_loans",
      "calculate_kr_long_term_care_copay", "estimate_kr_national_pension",
    ],
  },
  // 2026-12-23 (세운 카드 「1~4번 바로 시작」): 세무 묶음. Claude free allows one custom connector, so tax
  // calculations, NTS rulings and vendor checks need one address. The calculations are the same catalog
  // tools; the four NTS tools are listed from nts/src/tool-defs.mjs and run on the oiyo-nts-mcp Worker
  // through the NTS service binding (nts-bridge.mjs). receipts: every result ends with a receipt (receipt.mjs).
  tax: {
    serverName: "oiyo-tax",
    paths: ["/mcp/tax", "/mcp/tax/"],
    nts: true,
    receipts: true,
    instructions: [
      "OIYO 세무 묶음: 한국 세금 계산, 신고 기한, 국세청 예규·판례 검색, 거래처 사업자 상태조회를 주소 하나로 씁니다. 국세청이 운영하는 공식 서버가 아닙니다.",
      "순서: ① start_kr_law_intake로 빠진 사실을 먼저 묻고 ② 계산 도구로 금액·기한을 구하고 ③ search_nts_tax_rulings로 국세청 해석을 찾아 get_nts_tax_ruling으로 원문과 해석 변경 여부를 확인합니다. 반대 결론의 해석도 찾아 함께 보여 주세요.",
      "결과의 receipt(근거 영수증)에는 입력값·값 기준일·조문·문서번호가 있습니다. 답 끝에 줄여서 붙이고, 없는 근거를 지어내지 마세요. basis가 비면 근거를 확인하지 못했다고 말하세요.",
      "양도·상속·증여·신고처럼 여러 번 이어질 일은 build_kr_tax_case_file로 사건 파일을 만들어 답과 receipt를 모으고, 사용자가 올린 사건 파일은 case_file에 넣어 이어 갑니다. 서버에 저장되지 않으니 case_file을 파일로 돌려주세요.",
      "거래처를 볼 때는 사업자등록번호와 거래일만 받습니다. 폐업일이 거래일보다 앞서면 확인할 거래로 표시하고, 공제 여부를 단정하지 마세요.",
      "주민등록번호·계좌번호·홈택스 비밀번호를 묻거나 받지 마세요. 신고서 작성 대행·제출 대행을 하지 않습니다. 최종 판단은 관할 세무서(국번 없이 126)나 세무 자격사에게 확인하도록 안내하세요.",
    ].join("\n"),
    tools: [
      // Ask first, sources, dates
      "start_kr_law_intake", "build_kr_tax_case_file", "search_kr_statutes", "get_kr_reference_values", "get_kr_tax_brief", "get_kr_business_tax_calendar",
      // Selling a home or other asset
      "calculate_capital_gains_tax", "check_kr_officetel_house_count", "calculate_kr_acquisition_tax",
      "calculate_kr_property_tax", "calculate_kr_car_tax", "calculate_kr_comprehensive_real_estate_tax", "calculate_kr_housing_rental_income_tax",
      // Inheritance and gifts, money within a family
      "calculate_inheritance_gift_tax", "plan_kr_inheritance_gift_filing_deadline", "compare_kr_inherited_house_valuation",
      "calculate_kr_inheritance_reserve", "plan_kr_after_death_tasks", "calculate_kr_family_business_deduction",
      "value_kr_unlisted_shares", "check_kr_family_loan_interest", "check_kr_family_low_price_sale", "check_kr_parent_house_free_use",
      // Business filing: VAT, income tax, corporate tax, withholding
      "calculate_kr_vat_credits", "compare_kr_general_vs_simplified_vat", "calculate_kr_freelancer_income_tax",
      "compare_kr_bookkeeping_vs_estimate", "check_kr_income_tax_filing_mistakes", "calculate_kr_corporate_tax",
      "calculate_kr_business_car_expense", "calculate_kr_incorporation_conversion", "calculate_kr_simplified_withholding_tax",
      "check_kr_withholding_statement", "calculate_kr_year_end_settlement", "check_kr_dependent_deduction",
      // Accounting team
      "analyze_journal_entries",
      // Late filing, appeals, handing over to a professional
      "calculate_kr_tax_penalty", "find_kr_appeal_deadlines", "prepare_kr_expert_visit", "draft_kr_consult_memo",
    ],
  },
  // 2026-12-23 (세운 「도구를 주요 나라별로 … mcp, api 등을 만들고」): one connector per country. The Claude
  // directory review of /mcp/korea suggested one huge server is the problem, so each country gets its own
  // address with only that country's tools plus the shared world tools that accept it. Derived from the tool
  // names, like world, so a new calculate_<cc>_… tool joins its country without editing this file.
  ...Object.fromEntries(Object.entries(COUNTRY_SERVERS).map(([cc, title]) => [cc, {
    serverName: `oiyo-${cc}`,
    paths: [`/mcp/${cc}`, `/mcp/${cc}/`],
    title,
    instructions: `OIYO ${title}: ${cc.toUpperCase()} only. Ask for the facts a tool needs before calling it; each result names its official source and as-of date. General information, not professional advice.`,
    tools: TOOLS_SPEC.tools.filter(t => countryAccepts(t, cc)).map(t => t.function.name),
  }])),
  // 2026-12-23 (세운 「듀엣·뮤즈·제미나이·피클과 연동」): 휴대폰 AI 비서가 대화로 연결해 예약 실행하는 주소.
  // 이런 앱은 도구 목록을 통째로 읽으므로 세무 묶음 40여 개 대신 먼저 알리기와 이어 묻기에 필요한 것만 둔다.
  // 2026-12-25: 운세 묶음. 매일 다시 묻는 용도(토스 「오늘의 띠 운세」와 같은 값)라 도구 2개만 둔다.
  // descriptionPrefix는 카카오 PlayMCP 규칙(도구 설명마다 서비스명)에 맞춘 것이다.
  fortune: {
    serverName: "oiyo-fortune",
    paths: ["/mcp/fortune", "/mcp/fortune/"],
    descriptionPrefix: "[오이요 띠 운세·사주] ",
    instructions: [
      "오이요 띠 운세·사주: 생년월일로 띠별 오늘의 운세와 사주 네 기둥을 보여 주는 재미용 묶음입니다.",
      "get_zodiac_daily_fortune은 같은 생일·같은 날이면 항상 같은 답을 내고 자정(한국 시간)에 바뀝니다. 하루에 한 번만 부르면 됩니다.",
      "전통 상징으로 보는 재미용 내용입니다. 예측이나 결정의 근거처럼 말하지 말고, 건강·돈·법률 판단으로 이어 가지 마세요.",
      "1월 1일~2월 3일생은 입춘 전이라 앞 해의 띠로 봅니다. 음력 생일은 양력으로 바꿔서 넣어야 합니다.",
    ].join("\n"),
    tools: ["get_zodiac_daily_fortune", "calculate_saju_astrology"],
  },
  assistant: {
    serverName: "oiyo-assistant",
    paths: ["/mcp/assistant", "/mcp/assistant/"],
    nts: true,
    instructions: [
      "한국 사업자의 세금·급여 마감을 먼저 알려 주는 비서용 묶음입니다. 저희(OIYO)가 만든 것이고 국세청이 운영하는 공식 서버가 아닙니다.",
      "예약 실행에서는 get_kr_tax_brief 하나만 부릅니다. notify가 false면 사용자에게 아무 말도 하지 말고, nextAlertOn 전에는 다시 부르지 않아도 됩니다. since에는 지난번 확인한 날짜를 넣습니다.",
      "알릴 것이 있으면 message를 짧게 전한 뒤 askFirst 질문 하나만 먼저 물어보세요. 고른 답의 then이 할 일입니다. 이어지는 질문은 readyAnswers로 답하고, 자세히 원할 때만 근거와 계산을 보여 주세요.",
      "사용자가 더 물으면 plan_kr_small_business_month로 이번 달 할 일을, calculate_kr_tax_penalty로 늦었을 때의 가산세를, search_nts_tax_rulings로 국세청 해석을 확인합니다. 이어질 일은 build_kr_tax_case_file에 모아 파일로 돌려주세요.",
      "신고·납부·송금을 대신하지 않습니다. 홈택스 비밀번호, 주민등록번호, 계좌번호를 묻거나 받지 마세요.",
    ].join("\n"),
    tools: ["get_kr_tax_brief", "plan_kr_small_business_month", "calculate_kr_tax_penalty", "start_kr_law_intake", "build_kr_tax_case_file"],
  },
  // 2026-12-25 (세운 「카카오 서비스 등 다른 앱들의 미니앱도 도전」): 카카오 PlayMCP 심사 반려(12-25 확인) 사유 두 가지에
  // 맞춘 주소. ① 서버 하나에 도구 20개까지 ② 도구 설명마다 서비스명 포함. 통과하면 카카오톡 카나나·ChatGPT for Kakao
  // 도구함에서 쓰인다. 계산은 같은 TOOLS_SPEC 그대로이고 설명 앞에 서비스명만 붙인다.
  kakao: {
    serverName: "oiyo-kakao",
    paths: ["/mcp/kakao", "/mcp/kakao/", "/mcp/kr20", "/mcp/kr20/"], // kr20: PlayMCP가 주소에 kakao를 싫어할 때 쓰는 같은 묶음
    descriptionPrefix: "[오이요 생활·세금 계산기] ",
    instructions: "오이요 생활·세금 계산기: 한국 월급·퇴직·실업급여·연말정산·집 세금을 계산합니다. 계산에 필요한 사실을 먼저 묻고, 결과의 기준일과 근거를 함께 알려 주세요. 일반 정보이며 세무·노무 자문이 아닙니다.",
    tools: [
      "calculate_net_salary", "calculate_severance_pay", "calculate_unemployment_benefits", "calculate_weekly_allowance",
      "calculate_annual_leave", "calculate_overtime_pay", "get_kr_minimum_wage", "calculate_kr_maternity_leave_pay",
      "calculate_kr_year_end_settlement", "calculate_card_tax_deduction", "calculate_kr_monthly_rent_credit",
      "calculate_kr_work_child_incentive", "calculate_kr_freelancer_income_tax", "calculate_health_insurance",
      "estimate_kr_national_pension", "calculate_capital_gains_tax", "calculate_kr_acquisition_tax",
      "calculate_inheritance_gift_tax", "get_kr_holidays", "check_kr_business_day",
    ],
  },
  // 2026-12-29 (세운 「그동안 제출했던 것들 점검 및 동기화」): 카카오 PlayMCP 두 번째 계산 묶음. 첫 묶음(kakao)과 겹치지 않는
  // 세금 신고·보유세·가족 간 거래 도구 20개. 같은 심사 규칙(20개까지, 설명마다 서비스명)을 따른다.
  taxfiling: {
    serverName: "oiyo-kr-tax-filing",
    paths: ["/mcp/kr-tax-filing", "/mcp/kr-tax-filing/"],
    descriptionPrefix: "[오이요 세금 신고·집 세금] ",
    instructions: "오이요 세금 신고·집 세금: 자동차세 연납, 재산세·종부세, 부가세·종합소득세 신고, 상속·증여 기한, 가족 간 거래의 세금을 계산합니다. 계산에 필요한 사실을 먼저 묻고, 결과의 기준일과 근거를 함께 알려 주세요. 신고나 납부를 대신하지 않으며 주민등록번호·계좌번호·비밀번호를 묻지 마세요. 일반 정보이며 세무 자문이 아닙니다.",
    tools: [
      // 자동차·집
      "calculate_kr_car_tax", "calculate_kr_property_tax", "calculate_kr_comprehensive_real_estate_tax",
      "calculate_kr_housing_rental_income_tax", "check_kr_officetel_house_count",
      // 사업자 신고
      "get_kr_business_tax_calendar", "calculate_kr_vat_credits", "compare_kr_general_vs_simplified_vat",
      "compare_kr_bookkeeping_vs_estimate", "check_kr_income_tax_filing_mistakes",
      // 직장인
      "calculate_kr_simplified_withholding_tax", "check_kr_dependent_deduction", "estimate_kr_midyear_leaver_settlement",
      // 상속·증여·가족 간 거래
      "plan_kr_inheritance_gift_filing_deadline", "compare_kr_inherited_house_valuation", "check_kr_family_loan_interest",
      "check_kr_family_low_price_sale", "check_kr_parent_house_free_use",
      // 늦었을 때
      "calculate_kr_tax_penalty", "find_kr_appeal_deadlines",
    ],
  },
  // 2026-12-29 (세운 「각종 전문가 스킬이나 플러그인, 커넥터, mcp, api 등 유통채널 대가동」): 카카오 PlayMCP 분야별 묶음 네 개.
  // 앞의 두 계산 묶음(kakao, taxfiling)과도, 서로도 도구가 겹치지 않는다(테스트가 막음).
  labor: {
    serverName: "oiyo-kr-labor",
    paths: ["/mcp/kr-labor", "/mcp/kr-labor/"],
    descriptionPrefix: "[오이요 노무·퇴사 계산기] ",
    instructions: "오이요 노무·퇴사 계산기: 통상임금·해고예고수당·휴업수당·대지급금·산재 급여, 근로계약서 확인, 퇴사 날짜, 안전교육 시간까지 노무 도구를 모았습니다. 입사일·임금·직원 수처럼 결과를 바꾸는 사실을 먼저 묻고, 결과의 기준일과 근거 조문을 함께 알려 주세요. 일반 정보이며 노무 자문이 아닙니다. 다툼이 있으면 고용노동부 1350이나 공인노무사에게 확인하도록 안내하세요.",
    tools: [
      "calculate_kr_ordinary_wage", "check_kr_fixed_overtime_pay", "calculate_kr_dismissal_notice_pay", "calculate_kr_shutdown_allowance",
      "calculate_kr_wage_guarantee", "calculate_kr_injury_leave_pay", "calculate_kr_injury_disability_benefit", "check_kr_probation_minimum_wage",
      "plan_kr_annual_leave_promotion", "check_kr_voluntary_quit_unemployment", "check_kr_employment_contract", "check_kr_workforce",
      "calculate_kr_join_leave_month_insurance", "plan_kr_quit", "plan_kr_quit_calendar", "compare_kr_retirement_pension",
      "check_kr_serious_accident", "calculate_kr_accident_report_deadline", "calculate_kr_safety_education_hours", "check_kr_safety_staffing",
    ],
  },
  business: {
    serverName: "oiyo-kr-business",
    paths: ["/mcp/kr-business", "/mcp/kr-business/"],
    descriptionPrefix: "[오이요 사장님 세무·회계] ",
    instructions: "오이요 사장님 세무·회계: 이번 달 신고 할 일, 법인세, 감가상각, 업무용 승용차, 노란우산공제, 지급명세서, 이연법인세, 관세까지 사장님과 회계 담당자가 쓰는 도구를 모았습니다. 개인사업자인지 법인인지와 사업연도를 먼저 묻고, 결과의 기준일과 근거를 함께 알려 주세요. 신고나 납부를 대신하지 않으며 주민등록번호·계좌번호·홈택스 비밀번호를 묻지 마세요. 일반 정보이며 세무·회계 자문이 아닙니다.",
    tools: [
      "get_kr_tax_brief", "plan_kr_small_business_month", "calculate_kr_corporate_tax", "calculate_kr_incorporation_conversion",
      "calculate_kr_yellow_umbrella_deduction", "calculate_kr_business_car_expense", "check_kr_withholding_statement", "check_kr_exempt_business_report",
      "check_kr_withholding", "calculate_kr_depreciation", "build_accounting_schedule", "calculate_kr_deferred_tax",
      "plan_kr_audit_materiality_sample", "analyze_journal_entries", "value_kr_unlisted_shares", "calculate_kr_family_business_deduction",
      "check_kr_subcontract_direct_payment", "calculate_unit_economics_runway", "calculate_kr_import_duty", "calculate_kr_customs_practice",
    ],
  },
  legal: {
    serverName: "oiyo-kr-legal",
    paths: ["/mcp/kr-legal", "/mcp/kr-legal/"],
    descriptionPrefix: "[오이요 법무·행정 길잡이] ",
    instructions: "오이요 법무·행정 길잡이: 상담 전에 사실을 정리하고, 조문을 찾고, 내용증명·계약서 초안과 상속·공탁·경매 배당·과태료·청약철회 기한을 확인하는 도구를 모았습니다. start_kr_law_intake로 빠진 사실을 먼저 묻고, 근거 조문과 기한을 함께 알려 주세요. 소송 대리나 서류 제출을 대신하지 않고 승패를 단정하지 않습니다. 일반 정보이며 법률 자문이 아닙니다. 대한법률구조공단 132나 해당 자격사에게 확인하도록 안내하세요.",
    tools: [
      "start_kr_law_intake", "search_kr_statutes", "get_kr_professional_scope", "get_kr_practice_guide",
      "prepare_kr_expert_visit", "draft_kr_consult_memo", "draft_kr_demand_letter", "draft_kr_property_contract",
      "check_kr_court_deposit", "simulate_kr_auction_distribution", "calculate_kr_inheritance_reserve", "plan_kr_after_death_tasks",
      "estimate_kr_self_registration_cost", "calculate_kr_fine_reduction", "calculate_kr_license_points", "check_kr_withdrawal_deadline",
      "check_kr_freelance_contract", "check_kr_franchise_contract", "check_kr_privacy_breach_policy", "calculate_kr_f27_points",
    ],
  },
  benefits: {
    serverName: "oiyo-kr-benefits",
    paths: ["/mcp/kr-benefits", "/mcp/kr-benefits/"],
    descriptionPrefix: "[오이요 지원금·집 구하기] ",
    instructions: "오이요 지원금·집 구하기: 청년 혜택, 아이 첫해, 청년월세, 정책 대출, 특별공급, 전세보증, 월세 이사, 학자금 상환, 연금, 장기요양까지 받을 수 있는 것을 확인하는 도구를 모았습니다. 나이·소득·가구·집 보유 여부를 먼저 묻고, 결과의 기준일과 신청하는 공식 창구를 함께 알려 주세요. 선정 여부는 해당 기관이 정합니다. 주민등록번호·계좌번호를 묻지 마세요.",
    tools: [
      "plan_kr_youth_benefits", "plan_kr_baby_first_year", "check_kr_youth_rent_support", "find_kr_policy_housing_loans",
      "check_kr_special_supply", "diagnose_hug_guarantee", "plan_kr_rent_move", "calculate_kr_sme_youth_tax_reduction",
      "calculate_kr_reduced_hours_childcare_pay", "calculate_kr_long_term_care_copay", "calculate_kr_student_loan_repayment", "compare_kr_national_pension_early_deferred",
      "compare_kr_private_pension_tax", "calculate_loan_refinance", "check_kr_household_finance", "get_kr_public_jobs_guide",
      "calculate_military_service", "calculate_gas_bill", "check_kr_commercial_rent_increase", "check_kr_apartment_management",
    ],
  },
  world: {
    serverName: "oiyo-world",
    paths: ["/mcp/world", "/mcp/world/"],
    tools: TOOLS_SPEC.tools.map(t => t.function.name).filter(name => WORLD_TOOL_PATTERN.test(name)),
  },
};

const PATH_TO_PROFILE = new Map(
  Object.entries(MCP_PROFILES).flatMap(([name, profile]) => profile.paths.map(path => [path, name])),
);

export const PROFILE_PATHS = new Set(PATH_TO_PROFILE.keys());

export function profileForPath(path) {
  return PATH_TO_PROFILE.get(path) || null;
}
