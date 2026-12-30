# api.oiyo.net B2A Gateway

## 역할 및 설계 계약
- LLM 토큰 0개, 외부 유료 API 의존 0개의 결정적 연산 전용 Cloudflare Worker Gateway.
- 예외는 `nts/` 하나다(2026-12-22, 세운 「국세청 MCP 만들기」): 국세청 사이트를 실시간 조회하는 **별도 Worker** `oiyo-nts-mcp`(nts.oiyo.net). 본체 `src/`가 nts에서 가져오는 것은 도구 정의 `nts/src/tool-defs.mjs` 하나이고(`nts-bridge.mjs`), 실행은 서비스 바인딩 `NTS`로 nts Worker에 맡긴다. nts는 본체 계산을 부르지 않는다. 자세한 것은 `nts/README.md`.
- 두 번째 예외 `feedback/`(2026-12-29, 세운 「웹사이트도 피드백 중요」): 사이트 「의견 새」(좋아요·아쉬워요·한마디)를 D1 `oiyo-feedback`에 적는 **별도 Worker** `oiyo-feedback`(feedback.oiyo.net). 본체 `src/`는 이것을 부르지도, 저장소를 갖지도 않는다. IP·이름·연락처는 받지 않는다. 자세한 것은 `feedback/README.md`.
- B2A (Business-to-Agent) 아키텍처: AI 에이전트 및 웹 클라이언트가 직접 호출 가능한 구조화된 OpenAPI 3.0 엔드포인트 제공.

## 엔드포인트
- `GET /health`: 상태 체크
- `GET /docs`: 대화형 OpenAPI 명세 문서 (Scalar UI)
- `GET /openapi.json`: OpenAPI 3.0 스키마 명세
- `GET /robots.txt`: 검색엔진 크롤러 정책
- `GET /sitemap.xml`: XML 사이트맵
- `GET /llms.txt`: AI 에이전트 인터페이스 명세
- `GET /ads.txt`: Google AdSense 게시자 인증
- `GET /favicon.svg`: SVG 파비콘
- `GET /naverfeb1d8514db116d06b5d11e882ee9d1c.html`: 네이버 서치어드바이저 소유권 확인
- `GET /0f2131ccadd8edf19887c99ca7aa9f4795a4cae4.txt`: Bing IndexNow 소유권 확인
- `GET /v1/kr/calendar/holidays`: 법정공휴일 및 대체공휴일
- `GET /v1/kr/calendar/is-business-day`: 영업일/휴일 판정
- `POST /v1/astrology/saju/calculate`: 음양오행 및 사주 원국 계산
- `GET /v1/labor/kr/unemployment-benefits`: 고용보험 구직급여(실업급여) 모의계산
- `GET /v1/labor/kr/weekly-allowance`: 주휴수당 계산
- `GET /v1/labor/kr/overtime-pay`: 연장·야간·휴일 가산수당 계산
- `GET /v1/labor/kr/net-salary`: 2026 실수령액 및 4대보험·근로소득세 계산
- `GET /v1/labor/kr/severance-pay`: 법정 퇴직금 및 계속근로일수 계산
- `GET /v1/labor/kr/annual-leave`: 근속연수별 법정 연차일수 및 미사용 연차수당 계산
- `GET /v1/military/kr/service-calculator`: 군 복무기간 및 계급 진급일 계산
- `GET /v1/energy/kr/gas-bill`: 도시가스 요금 계산
- `GET /v1/math/units/convert`: 단위 변환 (길이, 넓이, 무게, 온도)
- `POST /v1/tax/kr/year-end-settlement`, `GET /v1/tax/kr/freelancer-income-tax`, `GET /v1/tax/kr/acquisition-tax`, `GET /v1/tax/kr/property-tax`: 개인 세금(연말정산·3.3% 종소세·취득세·재산세). MCP 도구로도 노출

## 개인 세금 계산 정본 (2026-11-09)
- 연말정산·3.3%·취득세·재산세 공식은 tools-oiyo `src/lib/kr-*.ts`가 정본이다. 이 저장소는 `node scripts/sync-tools-tax.mjs`(Node 22.13+)로 만든 `src/modules/vendor/tools-tax/*.mjs` 복사본만 쓴다. 손으로 고치지 않는다.
- tools 세금 라이브러리를 고치면 이 저장소에서 sync를 다시 돌리고 같은 내용의 PR을 연다. `test/kr-personal-tax.test.mjs`가 로컬 tools 체크아웃과 다르면 실패한다(CI에는 체크아웃이 없어 skip).
- `src/modules/kr-personal-tax.mjs`는 입력 확인과 응답 모양만 맡는다. 모르는 입력·지원하지 않는 연도는 추정하지 않고 400으로 거부하고, 결과에 `basis`(근거 조문)·`notCovered`·`disclaimer`를 붙인다.
- 예전 `/v1/real-estate/acquisition-tax`·`/v1/real-estate/property-tax`(재산세 부분)·`/v1/tax/freelancer`는 2026-11-09부터 같은 tools 라이브러리를 쓰는 호환용 경로다(응답 필드 유지, `deprecated: true`, `replacement`). 새 기능은 `/v1/tax/kr/*`에만 넣는다. 종합부동산세 계산은 아직 예전 property-tax 경로에만 있다.

## 세무·회계 실무 도구 (2026-11-14)
- `POST|GET /v1/tax/kr/unlisted-share-valuation`, `/v1/tax/kr/family-business-inheritance`, `/v1/tax/kr/incorporation-conversion`, `/v1/finance/dcf-valuation`. MCP 도구 `value_kr_unlisted_shares`·`calculate_kr_family_business_deduction`·`calculate_kr_incorporation_conversion`·`calculate_dcf_valuation`.
- 공식 정본은 tools-oiyo `src/lib/kr-advisory-2026.ts`(sync 대상에 추가). `src/modules/kr-advisory.mjs`는 입력 확인·응답 모양만 맡고 개인 세금과 같은 규칙(모르는 입력 400, basis·notCovered·disclaimer)을 따른다.
- 국회를 통과하지 않은 세법개정안(최대주주 할증 폐지, 2026-08 가업상속 개편)은 넣지 않는다. 통과되면 tools lib부터 고친다.
- 2026-11-16 법령 길잡이 3종(MCP `start_kr_law_intake`, `search_kr_statutes`, `get_kr_professional_scope`, REST `/v1/law/kr/*`)은 tools-oiyo `src/lib/kr-expert-guide-2026.ts`가 정본(sync 대상, kr-legal-2026·kr-business-day 함께). 스키마 `src/modules/law-guide-spec.mjs`. 자격 명칭(세무사·노무사 등)을 도구 설명·응답에서 자칭하지 않아요(유사명칭 금지, 세무사법 제20조③). 스킬은 tools-oiyo `skills/oiyo-kr-law-guide`.
- 같은 공식을 쓰는 Claude 스킬은 tools-oiyo `skills/kr-tax-advisor`(다운로드 tools.oiyo.net/downloads/oiyo-kr-tax-advisor-skill.zip).

## 경영 도구 (2026-11-15)
- `POST /v1/biz/decision-tree`·`critical-path`·`swot`·`bcg`·`positioning-map`·`unit-economics-runway`·`priorities`, `GET /v1/tax/kr/business-calendar`. MCP 도구 8개(`src/modules/biz-tools-spec.mjs`의 `BIZ_TOOLS`).
- 공식 정본은 tools-oiyo `src/lib/biz-strategy.ts`·`biz-checklist.ts`·`kr-business-day.ts`(sync 대상). `src/modules/biz-strategy.mjs`는 입력 확인·응답 모양만 맡는다. 입력 확인은 도구 스키마(`BIZ_TOOLS`) 하나로 REST·MCP가 같이 쓰고, 모르는 입력은 400으로 거부한다.
- 배열·객체 입력이 있어 `mcp.mjs`의 스키마 변환이 재귀다. 속성 없는 object(의사결정 트리)는 MCP에서 통과시키고 REST 검사(`readTree`, 12단계·200노드 한도)가 막는다.
- 2026-11-16 운영 문제 8유형(`/v1/biz/campaign-supply` 등 8개, MCP `plan_campaign_supply`…`evaluate_acquisition`)은 tools-oiyo `src/lib/biz-ops.ts`가 정본(sync 대상). 응답에 `note`(영향 부서·사람 승인 지점)와 disclaimer를 붙인다.
- 2026-11-16 생활 지원금·노동권 6종(`/v1/benefits/kr/*`, `/v1/labor/kr/wage-guarantee` 등, MCP `calculate_kr_work_child_incentive`…`compare_kr_retirement_pension`)은 tools-oiyo `src/lib/kr-welfare-2026.ts`가 정본(sync 대상). 스키마는 `src/modules/welfare-tools-spec.mjs`, 처리는 `biz-strategy.mjs`. 응답에 `basis`(조문)·`apply`(신청 방법)·`page`(웹 도구)가 있어요.
- 2026-11-16 2차 4종(MCP `calculate_kr_ordinary_wage`, `check_kr_fixed_overtime_pay`, `calculate_kr_comprehensive_real_estate_tax`, `calculate_kr_housing_rental_income_tax`)과 3차 `calculate_kr_long_term_care_copay`는 같은 스키마 파일에 있고, 종부세·임대소득은 tools-oiyo `src/lib/kr-home-tax-2026.ts`가 정본이에요.
- 2026-11-16 4차 `check_kr_dependent_deduction`(`/v1/tax/kr/dependent-deduction`)과 `calculate_kr_stock_major_shareholder_tax`(`/v1/tax/kr/stock-major-shareholder`)는 tools-oiyo `src/lib/kr-household-tax-2026.ts`가 정본(sync 대상, 연말정산은 kr-year-end-2026 그대로 호출). 스키마는 같은 welfare-tools-spec.mjs.
- 2026-11-16 노동권 묶음 A: `calculate_kr_dismissal_notice_pay`, `calculate_kr_shutdown_allowance`, `calculate_kr_reduced_hours_childcare_pay`, `check_kr_probation_minimum_wage`, `plan_kr_annual_leave_promotion`도 tools-oiyo `src/lib/kr-welfare-2026.ts`가 정본이에요(sync 대상). 육아기 단축 상한(250만·160만)은 2027 시행령 개정 때 tools 쪽부터 고쳐요. 자진퇴사 점검(`check_kr_voluntary_quit_unemployment`)과 하도급 직접 지급(`check_kr_subcontract_direct_payment`)도 같은 파일이 정본이에요.
- 2026-11-16 B묶음 1차: `check_kr_family_loan_interest`, `check_kr_parent_house_free_use`, `check_kr_family_low_price_sale`, `check_kr_commercial_rent_increase`는 tools-oiyo `src/lib/kr-household-tax-2026.ts`가 정본이에요(sync 대상). 4.6%·2%·기준금리 기본값(3.0%)이 바뀌면 tools 쪽부터 고쳐요. B묶음 2차 `calculate_kr_sme_youth_tax_reduction`, `calculate_kr_yellow_umbrella_deduction`, `compare_kr_general_vs_simplified_vat`, 3차 `calculate_kr_business_car_expense`, `compare_kr_overseas_stock_vs_etf_tax`, 4차 `check_kr_officetel_house_count`, `compare_kr_ticket_vs_presale_tax`, `compare_kr_inherited_house_valuation`, `plan_kr_inheritance_gift_filing_deadline`도 같은 파일이 정본이에요(4차는 kr-real-estate-tax 재사용). C묶음 `check_kr_youth_rent_support`, `find_kr_policy_housing_loans`, `check_kr_special_supply`는 tools-oiyo `src/lib/kr-welfare-2026.ts`가 정본(기준중위소득·기금 한도는 매년 tools 쪽부터 고쳐요).
- 2026-12-29 `calculate_kr_car_tax`(`/v1/tax/kr/car-tax`, 자동차세·연납)는 tools-oiyo `src/lib/kr-auto-tax.ts`가 정본(sync 대상)이고 예전 `GET /v1/auto/tax`도 같은 계산을 써요. 연납 이자율(시행령 제125조⑥)은 해마다 1월 전에 원문으로 다시 봐요.
- 2026-12-30 `check_strategy_document`(`POST /v1/biz/strategy-document`): 결정 메모·기안서·보고서·장표 원고의 형식 검사(결론 먼저·문장 제목·담당·기한·숫자 근거·경계·다른 안·쉬운 말). 정본은 yuli3/oiyo-skills `skills/oiyo-strategy-desk/scripts/check-core.mjs`; `node scripts/sync-strategy-check.mjs`로 `src/modules/vendor/oiyo-skills/strategy-check.mjs`에 복사하고 손으로 고치지 않는다.
- 같은 공식을 쓰는 Claude 스킬은 tools-oiyo `skills/oiyo-business-strategist`(다운로드 tools.oiyo.net/downloads/oiyo-business-strategist-skill.zip).

## MCP Registry (2026-11-09)
- `server.json`이 공식 MCP Registry 등록 정보다(`io.github.yuli3/oiyo-calculations`, remote `https://api-oiyo.861106.workers.dev/mcp` 우선, `https://api.oiyo.net/mcp` 보조). `version`은 `tools-spec.mjs`의 `version`과 같이 올린다(테스트가 확인).
- 2026-11-22 `/mcp/world`(`io.github.yuli3/oiyo-world`, `registry/oiyo-world/server.json`): 한국 밖 국가 도구만 모은 프로필. 도구 목록은 이름 패턴(`WORLD_TOOL_PATTERN`, `_jp_`·`_uk_`… `_world_`)으로 자동이라 새 국가 도구는 이름만 규칙대로 지으면 들어가요.
- 2026-12-21 `/mcp/lite`(`io.github.yuli3/oiyo-lite`, `registry/oiyo-lite/server.json`): 전체 `/mcp`의 tools/list가 약 60만 자(도구 360여 개)라 클라이언트 맥락을 먹는다(REA hot/cold 참고). lite는 `find_oiyo_tools`·`list_kr_life_themes`와 게이트웨이 2개(`describe_oiyo_tool` 전체 입력 스키마, `run_oiyo_tool` 이름+인자 실행)만 알린다(약 3,600자). 실행은 `/mcp`와 같은 스키마 검사·같은 디스패처라 결과가 같다(테스트가 확인). 서버가 상태 없음이라 연결별 `tools/list_changed` 로딩은 쓰지 않는다.
- 2026-12-23 `/mcp/assistant`(`oiyo-assistant`): 예약 실행하는 휴대폰 AI 비서용. `get_kr_tax_brief`(알릴 날만 notify, `nextAlertOn`) + 이어 묻기 도구 4개 + 국세청 4개. 도구를 늘리지 않는다(앱이 목록을 통째로 읽음).
- 2026-12-23 `/mcp/tax`(`io.github.yuli3/oiyo-tax`, `registry/oiyo-tax/server.json`): 세무 묶음. 한국 세무 도구 39개(1.90.0에 사건 파일 `build_kr_tax_case_file` 추가, 서버 저장 없음) + 국세청 도구 4개(nts Worker로 전달). 이 프로필만 결과 끝에 `receipt`(근거 영수증: 입력값·값 기준일·조문·문서번호·해석 변경 여부, `src/modules/receipt.mjs`)를 붙인다. REST와 다른 프로필의 응답은 그대로다. `nts/src/tool-defs.mjs`를 고치면 맥에서 nts를 다시 배포해야 두 곳의 입력 규칙이 맞는다.
- 2026-12-25 `/mcp/kakao`(`oiyo-kakao`): 카카오 PlayMCP 심사용. 반려 사유(서버당 도구 20개까지, 도구 설명마다 서비스명 포함)에 맞춰 한국 생활 계산 20개만 두고 설명 앞에 `descriptionPrefix`로 「오이요 생활·세금 계산기」를 붙인다. 도구를 바꿀 때 20개를 넘기지 않는다(테스트가 막음).
- 2026-12-29 `/mcp/kr-tax-filing`(`oiyo-kr-tax-filing`): PlayMCP 두 번째 계산 묶음 「오이요 세금 신고·집 세금」 20개(자동차세·보유세·부가세·종소세·상속·증여). 첫 묶음과 도구가 겹치지 않는다(테스트가 막음).
- 2026-12-29 PlayMCP 분야별 묶음 네 개, 각 20개: `/mcp/kr-labor`(노무·퇴사), `/mcp/kr-business`(사장님 세무·회계), `/mcp/kr-legal`(법무·행정), `/mcp/kr-benefits`(지원금·집 구하기). 카카오에 내는 묶음끼리는 도구가 겹치지 않는다(테스트가 막음).
- 2026-12-25 `get_zodiac_daily_fortune`·`GET /v1/astrology/zodiac/today`(1.103.0)와 `/mcp/fortune`(`oiyo-fortune`, 도구 2개): 띠별 오늘의 운세. 엔진은 oiyo-astro `src/lib/fortune`을 `scripts/sync-fortune.mjs`로 `src/modules/vendor/fortune/`에 복사한 것이라 손으로 고치지 않는다. oiyo.net·토스 「오늘의 띠 운세」(tools-oiyo `apps/toss-fortune`)와 같은 값(`test/zodiac-fortune.test.mjs` 골든). 재미용이라는 문구를 응답 `notes`에 둔다.
- main에서 server.json이 바뀌면 `.github/workflows/publish-mcp-registry.yml`이 GitHub OIDC로 게시한다. 수동 실행도 가능.

## MCP 도구 목록 미리 만들기 (2026-12-28)
- Workers 무료 요금제는 요청당 CPU 10ms다. `/mcp`(도구 438개)·`/mcp/world`(279개)는 요청마다 도구를 전부 등록하고 tools/list에서 zod→JSON Schema 변환을 해 60~90ms를 써서 Glama 점검에 Error 1102(503)가 났다.
- 이제 tools/list는 `src/modules/mcp-tools-list.generated.mjs`(배포 전에 만든 답)를 그대로 보내고, tools/call은 부른 도구 하나만, initialize·ping은 도구 없이 등록한다(`mcp.mjs`의 `only`). 묶음(batch)은 예전처럼 전체 등록.
- **도구·설명·스키마·프로필을 바꾸면 `npm run build:mcp-list`로 다시 만든다.** `test/mcp-tools-list.test.mjs`가 파일이 낡았는지, 모든 프로필의 목록이 전체 등록 서버와 글자 하나까지 같은지 확인한다. 파일의 `version`이 `TOOLS_SPEC.version`과 다르면 실행 중에는 느린 전체 등록으로 답한다(틀린 목록은 안 보냄).

## 도구 찾기 (2026-11-24)
- MCP `find_oiyo_tools` · REST `POST /v1/catalog/find-tools`: 사용자 질문을 받아 맞는 도구 이름·입력·페이지와 `answerable`(likely/partial/none)을 돌려줘요. 계산은 하지 않아요. NVIDIA Auto Ontology의 retrieve·check_answerable 생각을 300개 넘는 도구 목록에 적용한 것이에요(검토 기록 company-brain `projects/research/references/a2ui-auto-ontology-review-2026-11-24.md`).
- 정본은 `TOOLS_SPEC`의 이름·설명 + `src/modules/tool-finder.mjs`의 한국어 동의어 표예요. 새 도구의 한국어 설명에 사람들이 쓰는 말을 넣으면 따로 등록할 것이 없고, 설명에 없는 일상어만 동의어 표에 더해요. 스키마는 `tool-finder-spec.mjs`(순환 import 방지).

## MCP 출처 링크·등재 (2026-11-12, 파일럿 #1)
- 성공한 MCP 도구 결과에는 `sourcePage`(tools.oiyo.net/ko 또는 oiyo.net/ko 계산기 페이지 + `utm_source=mcp&utm_medium=<등재처|클라이언트>&utm_campaign=mcp-pilot&utm_content=<도구>`)를 붙인다. 정본은 `src/modules/source-pages.mjs`. 새 도구를 추가하면 매핑도 추가한다(테스트가 누락을 막는다). REST 응답 필드는 그대로 둔다.
- 등재처 URL은 `/mcp?ref=<등재처>`로 단다(허용 목록만 신뢰). 사용량 점의 blob 7이 이 값이다. 입력값은 남기지 않는다.
- `README.md`(영문 연결 안내), `.mcp.json`(cursor.directory), `glama.json`(Glama 소유권)은 등재 메타데이터다.

## 2026 요율 단일 정본 (2026-10-17)
- 급여·4대보험·구직급여·육아휴직·지역건보 요율과 공식은 `src/modules/kr-rates-2026.mjs` 하나에만 둔다. labor·insurance 모듈에 숫자 요율을 새로 쓰지 않는다.
- tools는 같은 파일을 `src/lib/kr-rates-2026.mjs`로 바이트 동일하게 복사해 쓴다(tools `npm run sync:kr-rates`). 이 파일을 고치면 tools에도 같은 PR을 연다.
- blog `src/lib/kr-payroll-2026.ts`와의 값 일치는 `test/kr-rates-2026.test.mjs`가 확인한다(blog 체크아웃이 없으면 live 비교만 skip, 고정 스냅샷은 항상 실행).
- 근로소득세는 국세청 간이세액표가 아닌 연간 환산 **추정**이다. 응답 `taxes.isEstimate=true`를 유지한다.
- 상속·증여세(세율·공제·할증·신고세액공제)와 신용카드 등 소득공제(공제율·자녀 수별 한도) 값과 계산식도 같은 파일(`inheritanceGift`, `cardDeduction`, `inheritanceGiftTax2026`, `cardDeduction2026`)에만 둔다. finance.mjs는 응답 모양만 맞춘다(2026-10-17).

## 색인 정책 (2026-10-17)
- 색인 대상은 `/docs` 하나다. sitemap에는 `/docs`만 둔다. `/`(HTML·JSON)는 noindex.
- `/openapi.json`·`/tools.json`·`/llms.txt`·`/llms-full.txt`는 robots Allow + `X-Robots-Tag: noindex`. `/v1/`는 Disallow 유지.

## 검증 명령
- 테스트: `npm test`
- 문법 검사: `npm run check`

## 전문 직군 전수조사 계산 20종 + 국세청 주제 5종 (2026-11-21)
- MCP `calculate_kr_corporate_tax`, `calculate_kr_tax_penalty`, `find_kr_appeal_deadlines`, `calculate_kr_inheritance_reserve`, `simulate_kr_auction_distribution`, `calculate_kr_customs_practice`, `check_kr_workforce`, `build_accounting_schedule`, `calculate_kr_license_points`, `estimate_kr_appraisal_compensation`, `plan_kr_ip_deadlines`, `calculate_kr_vat_credits`, `check_kr_franchise_contract`, `check_kr_apartment_management`. 스키마 `src/modules/pro-gap-spec.mjs`, 처리 `src/modules/pro-gap.mjs`(여러 계산을 묶은 도구는 `mode`로 고르고, 모드에 필요한 입력이 없으면 400).
- 공식 정본은 tools-oiyo `src/lib/kr-corp-tax-2026.ts` … `kr-franchise-housing-2026.ts`(sync 대상 14개, tools #120~#128). 세율·표가 바뀌면 tools 쪽부터 고치고 sync해요. 2027 부가세 정부안(카드 공제 1.2%·500만 원)은 국회 통과 전이라 넣지 않았어요.
- 1.33.0 추가 6종: `calculate_kr_deferred_tax`, `plan_kr_audit_materiality_sample`(결산 계산기 페이지), `calculate_kr_injury_disability_benefit`, `check_kr_court_deposit`, `estimate_kr_self_registration_cost`, `calculate_kr_f27_points`. 정본 tools `kr-audit-deferred-2026`·`kr-injury-disability-2026`·`kr-court-deposit-2026`·`kr-self-registration-2026`·`kr-f27-points-2026`(tools #130). 공탁 이자 일수 계산은 어림이라고 응답 note에 밝혀요.
- 1.34.0 국세청 주제 5종: `check_kr_withholding_statement`, `calculate_kr_student_loan_repayment`, `compare_kr_bookkeeping_vs_estimate`, `check_kr_exempt_business_report`, `compare_kr_private_pension_tax`. 정본 tools `kr-nts-pack-2026`(tools #132, 법령 원문 2026-11-21 확인). 학자금 상환기준소득은 학기별 교육부 고시라 바뀌면 tools부터 고쳐요.
- 1.38.0 각국 현지판 3차 프랑스 6종: `get_fr_tax_calendar`, `calculate_fr_micro_entrepreneur`, `check_fr_vat_franchise`, `calculate_fr_tax_penalty`, `calculate_fr_claim_deadline`, `calculate_fr_depreciation`. 정본 tools `fr-tax-pack-2026`(service-public·BOFiP 2026-11-21 대조). 결과 페이지는 /fr/. 2026 소득분 barème(2027 예산법)·RSD 개편 나오면 tools부터 고쳐요.
- 1.39.0 각국 현지판 4차 스페인 7종: `get_es_tax_calendar`, `calculate_es_autonomo_quota`, `calculate_es_vat`, `calculate_es_late_filing_surcharge`, `calculate_es_tax_sanction`, `calculate_es_appeal_deadlines`, `calculate_es_depreciation`. 정본 tools `es-tax-pack-2026`(BOE·AEAT·Seguridad Social 2026-11-21 대조). 결과 페이지는 /es/. 2026 tarifa plana·interés de demora·2027 달력 확인되면 tools부터 고쳐요.
- 1.40.0 각국 현지판 5차 중국 8종: `get_cn_tax_calendar`, `calculate_cn_business_income_tax`, `calculate_cn_comprehensive_income_tax`, `calculate_cn_small_profit_cit`, `check_cn_small_scale_vat`, `calculate_cn_late_payment_surcharge`, `calculate_cn_tax_appeal_deadlines`, `calculate_cn_depreciation`. 정본 tools `cn-tax-pack-2026`(국가세무총국 법규고 2026-11-21 대조). 결과 페이지는 /zh/. 2027年度申报纳税期限 공표되면 tools부터 고쳐요.
- 1.41.0 각국 현지판 2차 영국 7종: `get_uk_tax_calendar`, `calculate_uk_self_employed_tax`, `check_uk_vat_registration`, `calculate_uk_sa_penalty`, `calculate_uk_late_payment_interest`, `calculate_uk_tax_appeal_deadlines`, `calculate_uk_capital_allowances`. 정본 tools `uk-tax-pack-2026`(gov.uk·legislation.gov.uk 2026-11-21 대조). 결과 페이지는 /en/(en-GB). 스코틀랜드 세율·MTD 3·4분기 날짜·2026-01-09 이전 이자율은 계산하지 않아요.
- 1.42.0 각국 현지판 2차 대만 6종: `get_tw_tax_calendar`, `calculate_tw_income_tax`, `check_tw_business_tax`, `calculate_tw_late_fee`, `calculate_tw_tax_appeal_deadlines`, `calculate_tw_depreciation`. 정본 tools `tw-tax-pack-2026`(全國法規資料庫·財政部 2026-11-21 대조). 결과 페이지는 /zh/(zh-Hant-TW). 115年度 基本生活費가 공고되면 tools부터 고쳐요.
- 1.69.0 실무 오피스 급여 3종 `calculate_kr_simplified_withholding_tax` `calculate_kr_join_leave_month_insurance` `estimate_kr_midyear_leaver_settlement` (`/v1/tax/kr/simplified-withholding`, `/v1/labor/kr/join-leave-month-insurance`, `/v1/tax/kr/midyear-leaver-settlement`). 정본 tools `kr-payroll-month-2026`·`kr-withholding-table-2026`(별표2 2026.2.27)·`kr-midyear-leaver-2026` (tools #206). sync 스크립트가 `./kr-rates-2026.mjs`를 `../../kr-rates-2026.mjs`로 바꿔요.
- 1.72.0 실무 오피스·생활 창구·새 계산 5종: `visit_practice_office` (`/v1/office/visit`, 나라·방별 접수 질문·도구·스킬·창구, 데이터 `scripts/sync-practice-office.mjs`), `find_kr_life_desk` (`/v1/kr/life-desk`), 국민연금 예상액·퇴사 원스톱·ふるさと納税 상한·UK Marriage Allowance·California 2025 세금 (`/v1/planning/*`). 정본 tools `new-calc-5-2026`·`kr-desks-2026`. sync 정규식이 작은따옴표 import도 바꿔요.
- 1.73.0 한국 본관 새 방 4개(보험·부동산·창업경영·복지의료)를 `visit_practice_office`에 반영(해외 층은 다섯 방 그대로, 새 방 이름은 ko·en만), `find_kr_life_desk` 창구 4곳 추가(학원·과외 강사, 집주인, 집 사기, 교통사고). 새 계산 없음.
- 1.73.1 `visit_practice_office`에 통관·무역실(`trade`, 모든 층; 소액 수입 점검은 KR·JP·UK·CA만 열림) 반영. 새 계산 없음(계산은 tools 페이지).
- 1.74.0 전문가 상담 전 준비 `prepare_kr_expert_visit`, 내용증명 뼈대 `draft_kr_demand_letter`, 가계 재무 건강검진 `check_kr_household_finance`(어림 참고선, 세금 없음) 추가. `find_kr_life_desk`에 해고·임금체불·괴롭힘·빌려준 돈·보증금·세금 고지·영업정지·보험금 거절 창구.
- 1.75.0 상담 메모 `draft_kr_consult_memo` 추가. `find_kr_life_desk`에 이혼·창업·폐업·산재·온라인 환불 창구. 실무 오피스에 무료 대리 자격·양도세 필요경비 점검 반영.
- 1.75.1 `find_kr_life_desk`에 보이스피싱·사기, 상가 임대차·권리금 창구. 실무 오피스에 감정평가 수수료·법률구조공단 대상 확인 반영.
- 1.71.0 재무설계 빈 나라 4종 (`/v1/planning/{kr/national-pension-timing,tw/labor-pension-voluntary,de/riester-ruerup,au/super-caps}`): 국민연금 조기·연기, 勞退自提, Riester·Rürup(2026 Basisrente 상한 미확인 → 미계산), 호주 super 한도·Division 293. 정본 tools `plan-gap-4-2026`.
- 1.77.0 나라별 빈칸 32종 (`/v1/gap/{de,cn,tw,fr,es,uk,us,ca,au,sg}/*`, 스키마 `GAP_TOOLS`): tools-oiyo `de-business-pack-2026`·`{cn,tw,fr,es,en,ca,au,sg}-gap-pack-2026`이 정본(sync 대상). 확인하지 못한 값(중국 지역 요율, 스페인 paro 상·하한, 빅토리아 취득세, NSW 보증금, 미국 주별 기준의 공식 확인 등)은 결과에 그렇게 적고 계산하지 않아요. 싱가포르 GST 등록은 기존 `calculate_sg_gst_registration`을 그대로 써요.
- 1.78.0 이민·체류 점수 4종 (`/v1/gap/{ca/crs-score,au/skilled-points,jp/hsp-points,uk/skilled-worker-salary}`): tools-oiyo `world-immigration-points-2026`이 정본(sync 대상). 캐나다는 2026-11-03 개편 점수. 고임금 일자리 제안 점수, 호주 합격선, 일본 イ·ハ 유형, 영국 시급 기준은 확인하지 못해 계산하지 않아요.
- 1.79.0 해외 살이 돈 7종 (`/v1/gap/{au/tax-residency,ca/tax-residency,us/foreign-earned-income-exclusion,jp/foreign-tax-credit,uk/state-pension-abroad,ca/oas-abroad,world/leaving-country-tax}`): tools-oiyo `world-abroad-money-2026`이 정본(sync 대상). 미국 외국세액공제 한도, 캐나다 출국자 간주처분, 영국 연금 주당 금액, 캐나다 비거주자 세율 표의 읽지 못한 나라는 확인하지 못해 계산하지 않아요.
- 1.80.0 해외 도구 2027년 값 전환: tools-oiyo `world-year`(sync 대상)가 달력 연도로 기본 연도를 골라요(2027-01-01부터 2027). `year`(2026·2027)를 받는 도구: 미국 실수령·자영업세·사업주 부담·유산증여·401(k)/IRA, 캐나다 CPP·EI. 해외근로소득 제외는 2027 귀속(137,300달러)을 고를 수 있고 기본은 2026이에요. 캐나다 실수령(주 세율), 영국·호주·일본·독일·프랑스·스페인·싱가포르 2027 값은 확인하지 못해 그대로예요. 테스트는 연도를 고정해요.
- 1.83.0 주요 나라 전문가 업무 범위 `get_world_professional_scope` (`/v1/law/world/professional-scope`): 일 17가지 × 나라 12곳, 정본은 tools-oiyo `src/data/world-pro-scope.ts`(sync 대상, `SOURCE_DIR`로 src/data에서 읽음). 읽지 못한 칸은 `unverified`로만 돌려주고 추정하지 않아요. 입력 없이 부르면 상태 표만, country·task를 주면 자격 이름·요약·근거를 줘요.
- 1.84.0 한국 법정 요율·금액표 `get_kr_reference_values` (`/v1/reference/kr/values`): 최저임금·4대보험 값과 근거 원문·확인한 날·인용 주소. 정본은 tools-oiyo `src/data/kr-value-ledger.ts`(sync 대상). 발표만 읽은 값은 `announced`, 장부에 없는 값은 돌려주지 않음.
- 1.81.0 법령 길잡이 18번째 분야 `finance`(금융·자산): 주제 `fin-advice-check`·`fin-loan-check`·`fin-debt-relief`·`fin-pro-scope`, 조문 16개(자본시장법·금융소비자보호법·대부업법·유사수신행위법·채무자회생법·서민금융법). 새 도구는 없고 `start_kr_law_intake`·`search_kr_statutes`·`get_kr_professional_scope`의 `domain`에 `finance`가 늘었어요. 상품·종목·대출을 추천하지 않아요. 벌칙과 시행령 최고이자율은 읽지 못해 싣지 않았어요.
- 1.70.0 재무설계 9개국 16종 (`/v1/planning/{us,uk,jp,cn,fr,es,sg,ca}/*`): 401(k)·IRA·Roth, 전통 vs Roth, Social Security 수령 나이, PMI, UK 연금 세액공제·LISA·학자금, 新NISA·iDeCo·住宅ローン控除, 个人养老金·公积金组合贷, PER, plan de pensiones, CPF housing refund, 캐나다 스트레스 테스트. 정본 tools `country-pension-4`·`country-finance-2/3/5`·`pension-countries`(+ `comprehensive-income-tax-countries`·`year-end-settlement-countries`). 상품 추천 없음.
- 1.68.0 해외 세금 시즌 4종 `estimate_us_tax_refund_2026` `estimate_jp_kakutei_2026` `calculate_ca_take_home` `calculate_au_take_home` (`/v1/tax-season/*`, `/v1/take-home/ca|au`). 정본 tools `world-tax-season-2027` (tools #202).
- 1.67.0 `calculate_jp_child_allowance`(児童手当, こども家庭庁) `/v1/parental/jp-child-allowance`. 정본 tools `world-parental-pay-2026` `jpChildAllowance`(tools #193).
- 1.66.0 새 출발 3종 `check_tw_debt_clearance`(消債條例), `check_es_second_chance`(TRLC 487-488), `get_es_inheritance_deadline`(6개월) (`/v1/fresh-start/*`). 정본 tools `world-fresh-start-2026`(tools #177). 결과 페이지는 현지 언어(zh, es).
- 1.65.0 소송 비용 2종 `calculate_jp_court_fee`(민소비용법 별표1, 구법 표), `calculate_de_court_fee`(GKG) (`/v1/court-fee/<cc>`). 정본 tools `world-court-fees-2026`(tools #176). 일본 신법(2026-05-21 이후 제기) 금액은 계산 안 함.
- 1.64.0 노무 실무 2종 `calculate_jp_overtime_cap_check`(36協定 상한), `calculate_uk_irregular_hours_holiday`(12.07%) (`/v1/labor-practice/*`). 정본 tools `world-labor-practice-2026`(tools #175). 결과 페이지는 /en/ 공용.
- 1.63.0 소규모 사업자 부가세 2종 `calculate_de_kleinunternehmer_vat`, `calculate_sg_gst_registration` (`/v1/small-business-vat/<cc>`). 정본 tools `world-small-business-vat-2026`(tools #174). 결과 페이지는 /en/ 공용.
- 1.62.0 육아휴직 급여·아동수당 4종 `calculate_uk_maternity_pay`, `calculate_uk_child_benefit`, `calculate_jp_childcare_leave_benefit`, `calculate_de_elterngeld` (`/v1/parental/*`). 정본 tools `world-parental-pay-2026`(tools #173). 결과 페이지는 /en/ 공용. 수급 자격은 확인 안 함.
- 1.61.0 기업 간 지연이자 4종 `calculate_{de,fr,es,uk}_late_payment_b2b` (`/v1/late-payment/<cc>`). 정본 tools `world-late-payment-2026`(tools #172). 영국은 기준금리 입력 필수. 결과 페이지는 /en/ 공용.
- 1.60.0 독일 생활법 5종 `calculate_de_inheritance_tax`, `calculate_de_garnishment`(2026.7.1 고시), `check_de_withdrawal_deadline`, `check_de_rent_deposit`, `check_de_limitation_period` (`/v1/de/*`). 정본 tools `de-life-law-2026`(tools #171).
- 1.59.0 집 살 때 세금 5종 `calculate_{uk,jp,fr,es,cn}_home_purchase_tax` (`/v1/home-purchase/<cc>`). 정본 tools `world-home-purchase-2026` + `acquisition-tax-countries`(tools #170). 영국 SDLT 신규, 일·프·스·중은 기존 취득세 계산. 독일 제외.
- 1.58.0 법인세 6종 `calculate_{jp,uk,us,fr,es,de}_corporate_tax` (`/v1/corporate-tax/<cc>`). 정본 tools `world-corporate-tax-2026`(tools #169). 국세만, 지방세·부가세 미포함. 결과 페이지는 /en/(6개국 공용).
- 1.57.0 비거주자 지급 원천징수 국내 세율 6종 `check_{jp,us,fr,es,tw,de}_withholding` (`/v1/withholding/<cc>`). 정본 tools `world-withholding-2026`(tools #168). 영국·싱가포르·중국은 원문 확인 못 해 제외. 결과 페이지는 /en/(6개국 공용).
- 1.56.0 근로자 실수령액 5종 `calculate_uk_take_home`·`calculate_us_take_home`·`calculate_jp_take_home`·`calculate_fr_take_home`·`calculate_es_take_home` (`/v1/take-home/<cc>`). 정본 tools `world-take-home-2026`(tools #166). JP·FR·ES는 기존 급여 계산기 코드 그대로.
- 1.55.0 `start_world_law_intake`에 `audience`(person|pro) 필터 추가, 결과 도구마다 audience 태그, 독일(DE)·싱가포르(SG) 라우팅(StBerG·RDG·BerHG, MOM/TADM·법원 원문). 정본 tools `world-law-intake-2026`(tools #165).
- 1.54.0 `calculate_sg_income_tax` (`/v1/sg/income-tax`): IRAS 거주자 누진세율(YA 2024~)·YA 2024/2025 리베이트·비거주자 15%/24%. YA 2026 리베이트는 IRAS에 없어 미적용. 정본 tools `world-de-sg-pack-2026`(tools #164).
- 1.53.1 (같은 PR) 노동 팩 동기화: JP 給付制限 2025-04~, FR ARE 2025-04~, TW 調解 창구.
- 1.53.1 `calculate_de_income_tax`에 Solidaritätszuschlag(SolZG §§3·4·6) 추가.
- 1.53.0 독일·싱가포르 첫 묶음 6종 `calculate_de_income_tax`·`calculate_de_notice_period`·`check_de_minimum_wage`·`check_de_einvoicing`·`calculate_sg_cpf`·`calculate_sg_notice_period` (`/v1/de/*`, `/v1/sg/*`). 정본 tools `world-de-sg-pack-2026`(tools #162). 소스 페이지 테스트에 /de/ 허용.
- 1.52.0 개인 세법상 거주자 판정 6종 `check_us_residency`·`check_uk_residency`·`check_es_residency`·`check_tw_residency`·`check_jp_residency`·`check_fr_residency` (`/v1/residency/<cc>`). 정본 tools `world-tax-residency-2026`(tools #161). JP·FR은 요건 확인만.
- 1.51.0 전자세금계산서·인보이스 일정 3종 `check_fr_einvoicing`·`calculate_jp_invoice_transition`·`check_es_verifactu` (`/v1/einvoice/<cc>`). 정본 tools `world-einvoice-pack-2026`(tools #160).
- 1.50.0 회사 연간 일정 4종 `check_jp_company_calendar`·`check_uk_company_calendar`·`check_us_company_calendar`·`check_fr_company_calendar` (`/v1/company-calendar/<cc>`). 정본 tools `world-company-calendar-2026`(tools #159). 길잡이 tax 영역에 연결.
- 1.49.0 고용주 급여 비용 4종 `calculate_jp_employer_cost`·`calculate_uk_employer_cost`·`calculate_us_employer_cost`·`calculate_es_employer_cost` (`/v1/employer/<cc>`). 정본 tools `world-employer-cost-pack-2026`(tools #158). 길잡이 labor 영역에 연결.
- 1.48.0 소멸시효·소액소송 6종 `check_jp_limitation_small_claims`·`check_uk_limitation_small_claims`·`check_ca_limitation_small_claims`·`check_fr_prescription`·`check_tw_limitation_small_claims`·`check_cn_small_claims` (`/v1/claims/<cc>`). 정본 tools `world-limitation-pack-2026`(tools #157). 길잡이에 claims 영역.
- 1.47.0 상속·증여 5종 `calculate_jp_inheritance_gift_tax`·`calculate_uk_inheritance_tax`·`check_us_estate_gift_exclusion`·`calculate_fr_droits_succession`·`check_tw_estate_tax_deadline` (`/v1/inheritance/<cc>`): 기본 공제·추정 세액·신고/납부 기한. 정본 tools `world-inheritance-pack-2026`(tools #156).
- 1.46.0 청약철회 7종 `check_jp_cooling_off`·`check_uk_cancellation_period`·`check_fr_retractation`·`check_es_desistimiento`·`check_cn_7day_return`·`check_tw_7day_cancellation`·`check_us_cooling_off` (`/v1/consumer/<cc>`): 마지막 철회일·환불 기한·제외 품목. 정본 tools `world-consumer-pack-2026`(tools #155). 길잡이에 consumer 영역 추가.
- 1.45.0 각국 길잡이 `start_world_law_intake` (`/v1/law/world/intake`): 질문(현지어)을 7곳의 현지 도구·무료 상담처·세무 자격사 범위로 안내, 계산 아님. 정본 tools `world-law-intake-2026`(tools #154). 노동 7종 동기화: 프랑스 해고 예고, 중국 연차·중재 기한(tools #153).
- 1.44.0 각국 임대차 7곳: `check_jp_rental_deposit_notice`, `check_uk_tenancy_deposit_notice`, `check_us_security_deposit_notice`(CA·NY), `check_fr_deposit_notice_irl`, `check_es_fianza_preaviso`, `check_cn_rental_contract_deposit`, `check_tw_rental_deposit_termination` (`/v1/tenancy/<cc>`). 정본 tools `world-tenancy-pack-2026`(tools #150, 2026-11-21 공식 원문 대조). 미확인 값(프랑스 11-24 이후 임대료 상한, 스페인 RDL 29/2026 범위 등)은 계산하지 않아요. 같은 판에서 노동 7종의 대만·중국 최저임금을 동기화했어요(tools #151). 법률 자문·대리 없음.
- 1.43.0 각국 현지판 3차 노동 7종: `calculate_jp_labor_exit`, `calculate_uk_labor_exit`, `check_us_labor_rights`, `calculate_fr_labor_exit`, `calculate_es_labor_exit`, `calculate_cn_labor_exit`, `calculate_tw_labor_exit` (`/v1/labor/<cc>`). 정본 tools `world-labor-pack-2026`(e-Gov·gov.uk·DOL·service-public·BOE·flk·全國法規資料庫 2026-11-21 대조). 결과 페이지는 각국 언어. 미확인 값은 계산하지 않고 items에 표시해요. 법률 자문·대리 없음.
- 1.37.0 각국 현지판 2차 미국 6종: `get_us_tax_calendar`, `calculate_us_self_employment_tax`, `calculate_us_estimated_tax`, `calculate_us_irs_penalty`, `calculate_us_tax_appeal_deadlines`, `calculate_us_depreciation`. 정본 tools `us-tax-pack-2026`(tools #137, IRS·eCFR 2026-11-21 대조). 결과 페이지는 /en/. 2027 분기 이자율·2026 승용차 한도 공표되면 tools부터 고쳐요.
- 1.36.0 각국 세무·회계 현지판 1차 일본 6종: `get_jp_tax_calendar`, `calculate_jp_blue_return_deduction`, `check_jp_consumption_tax`, `calculate_jp_penalty_tax`, `calculate_jp_appeal_deadlines`, `calculate_jp_depreciation` (`country-tax-spec.mjs`/`country-tax.mjs`). 정본 tools `jp-tax-pack-2026`(tools #136, e-Gov·국세청 2026-11-21 대조). 결과 페이지는 /ja/. 미국·프랑스·스페인·중국도 같은 두 파일에 `*_us_*`처럼 더해요. 개별 세무상담·신고서 작성은 하지 않아요(税理士法 第52条).
- 1.35.0 산업안전 4종: `check_kr_serious_accident`, `calculate_kr_accident_report_deadline`, `calculate_kr_safety_education_hours`, `check_kr_safety_staffing`. 정본 tools `kr-industrial-safety-2026`(tools #135, 현행 원문 2026-11-21 대조). 별표 4·35, 위험성평가 고시가 바뀌면 tools부터 고쳐요.

## 속도 제한·로그 (2026-11-23)
- `wrangler.jsonc` `ratelimits` RATE_LIMITER: IP당 위치별 60초 300회(대략값). 넘으면 429 + `Retry-After: 60`(MCP는 JSON-RPC `-32029`). `/health`·robots·sitemap·favicon·glama.json·OPTIONS는 세지 않음. 바인딩이 없거나 오류면 막지 않음. 코드 `src/modules/rate-limit.mjs`.
- observability 켜짐. 5xx와 429만 `console.log` 한 줄(경로·상태만, IP·본문 없음). 한도를 낮출 땐 MCP 공유 출구 IP(Claude·디렉터리 프록시)를 먼저 생각할 것.

## Apify Actor (2026-11-25, 싱크탱크 RT-01 유료화 첫 시험)
- `apify/`는 Apify 스토어용 Actor다(`apify/.actor/actor.json`, 입력 `input_schema.json`, Docker `apify/actor-node:22`). 공개 MCP `https://api-oiyo.861106.workers.dev/mcp?ref=apify`를 상태 없이 부르는 얇은 래퍼라 공식·도구 목록을 따로 고칠 필요가 없다. 새 도구는 자동으로 들어간다.
- 과금은 pay-per-event `calculation` 1건 = 성공한 계산 1건. 거부·오류·`listTools` 목록은 무료. 가격은 Apify Console(Publication → Monetization)에서 정한다(저장소 파일 없음).
- 핵심 로직은 SDK 없는 `apify/src/core.mjs`, 루트 `test/apify-actor.test.mjs`가 실제 worker로 확인한다. 설명 문구는 "300+"로 두어 도구가 늘어도 고칠 일이 없다.
- Apify 빌드는 GitHub 연결 시 저장소 `#main:apify` 폴더를 쓴다. 로컬 확인: `cd apify && npm i && ACTOR_TEST_PAY_PER_EVENT=true ACTOR_USE_CHARGING_LOG_DATASET=true npm start`.

## AI 앱 디렉터리 준비 (2026-11-25, 싱크탱크 RT-02)
- `/privacy`·`/terms`·`/support`(`src/modules/legal-pages.mjs`)는 Claude 커넥터 디렉터리·ChatGPT 앱 제출에 필요한 공개 페이지다. 계측(`usage.mjs`)·속도 제한·observability를 바꾸면 개인정보 문구도 같이 고친다(`test/legal-pages.test.mjs`가 IP 미기록을 확인). sitemap은 계속 /docs만 둔다.
- 2026-12-25 `chatgpt-plugin/oiyo-korea-calculators/`는 ChatGPT 플러그인 디렉터리(platform.openai.com/plugins, 2026-07 앱 디렉터리를 대체) 제출 꾸러미다: `plugin.json`·`mcp.json`(`/mcp/korea`, 인증 없음)·시작 스킬·로고. `node scripts/build-chatgpt-plugin.mjs`가 검사하고 `python3`로 zip을 만든다. 심사 자료(테스트 5+3, 시작 문장)는 `chatgpt-plugin/REVIEW.md`. 도메인 확인값은 `src/modules/openai-challenge.mjs`에 넣으면 `/.well-known/openai-apps-challenge`가 돌려준다. 본인 인증·업로드·서약은 세운.
- `gemini-extension.json`은 Gemini CLI 확장 매니페스트(`?ref=gemini`). 도구는 원격으로 바로 반영되니 `version`은 매니페스트를 바꿀 때만 올린다. 갤러리 노출에는 저장소 토픽 `gemini-cli-extension`이 필요하다.

## 사주 계산 (2026-12-10)
- `calculate_saju_astrology`·`/v1/astrology/saju/calculate`·`/v1/saju/elements-balance`의 연주는 입춘, 월주는 절입(태양 겉보기 황경) 기준이다. 산식 정본은 oiyo-astro `src/lib/ontology/kernel/astronomy.ts`·`saju/calculator-solar.ts`이고 `src/modules/solar-terms.mjs`는 옮겨 적은 것이다. 식을 바꾸면 oiyo-astro부터 고친다.
- 2026-12-10 전에는 양력 월 번호로 월주를 계산해 모든 출생의 월주가 틀렸다. `test/saju.test.mjs`가 KASI 절입 골든(`test/fixtures/solar-terms-kasi.json`)으로 막는다.
- 음력 입력은 변환하지 않고 400으로 거부한다(조용히 양력으로 처리하던 것을 막음). 응답의 `calculation_basis`는 진태양시·야자시 미적용 같은 한계를 적어 둔다.
- 2026-12-22 `/mcp/korea`(`oiyo-korea`): Claude 디렉터리 등록 「OIYO Korea Calculators」용. 전체 `/mcp`(도구 364개·약 47만 자, 대부분 한국 밖)는 자동 심사에서 "doesn't work, is incomplete, or isn't useful enough"로 돌아왔다. 한국 급여·노동권·개인 세금·지원금·공휴일 39개만 알리고 `find_oiyo_tools`는 넣지 않는다(프로필 밖 도구를 가리킴). 테스트가 도구마다 fixture 호출 성공을 확인한다.
