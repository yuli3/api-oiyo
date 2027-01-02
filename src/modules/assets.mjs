import brand from "./public-brand.mjs";

const PUBLIC_LINKS = brand.socials.map(item => `<a href="${item.url}" target="_blank" rel="me noopener noreferrer">${item.label}</a>`).join("");

/**
 * Static metadata, documentation templates, and verification assets for api.oiyo.net
 */

export const DOCS_HTML = `<!doctype html>
<html lang="ko">
  <head>
    <title>OIYO API Reference (B2A Compute Gateway)</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="msvalidate.01" content="783A69A1E6B2817777BDE8F3083852CD" />
    <meta name="description" content="OIYO API: LLM 토큰 0개, 외부 의존 0개의 결정적 연산 전용 B2A 게이트웨이. 달력, 노동, 금융, 공과금, 단위변환, 사주 OpenAPI 명세." />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="canonical" href="https://api.oiyo.net/docs" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="OIYO API 사용 안내" />
    <meta property="og:description" content="달력·노동·세금·생활 계산을 JSON과 MCP로 호출하는 결정적 연산 API" />
    <meta property="og:url" content="https://api.oiyo.net/docs" />
    <meta property="og:image" content="https://oiyo.net/images/api/og-docs.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <style>
      /* 2026-11-20: intro block sat above Scalar unstyled (black text on Scalar's dark body, full-bleed hero).
         Use Scalar's own theme variables so the intro follows its light/dark mode and type. */
      .oiyo-intro{box-sizing:border-box;max-width:1120px;margin:0 auto;padding:40px 24px 28px;font-family:var(--scalar-font,ui-sans-serif,system-ui,sans-serif);color:var(--scalar-color-1,#1b1b1b);border-bottom:1px solid var(--scalar-border-color,#e5e5e5)}
      .oiyo-intro *{box-sizing:border-box}
      .oiyo-top{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:32px;align-items:center}
      .oiyo-intro h1{margin:0 0 12px;font-size:30px;line-height:1.25;font-weight:700;letter-spacing:-.01em}
      .oiyo-lead{margin:0 0 20px;font-size:16px;line-height:1.65;color:var(--scalar-color-2,#555);max-width:62ch}
      .oiyo-links{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px;padding:0;list-style:none}
      .oiyo-links a{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border:1px solid var(--scalar-border-color,#ddd);border-radius:8px;background:var(--scalar-background-2,#f6f6f6);color:var(--scalar-color-1,#1b1b1b);font-size:14px;font-weight:500;text-decoration:none}
      .oiyo-links a:hover{border-color:var(--scalar-color-accent,#0a85d1)}
      .oiyo-links li:first-child a{background:var(--scalar-color-accent,#0a85d1);border-color:transparent;color:#fff}
      .oiyo-endpoint{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0;font-size:13px;color:var(--scalar-color-2,#555)}
      .oiyo-endpoint code{padding:4px 8px;border-radius:6px;background:var(--scalar-background-2,#f6f6f6);border:1px solid var(--scalar-border-color,#ddd);color:var(--scalar-color-1,#1b1b1b);font-size:13px;word-break:break-all}
      .oiyo-hero{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:12px;border:1px solid var(--scalar-border-color,#ddd)}
      .oiyo-mods{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:28px 0 0}
      .oiyo-mods li{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px;background:var(--scalar-background-2,#f6f6f6);border:1px solid var(--scalar-border-color,#ddd);font-size:13px;color:var(--scalar-color-2,#555)}
      .oiyo-mods img{width:24px;height:24px;border-radius:50%}
      .oiyo-more{margin-top:20px;font-size:14px;line-height:1.65;color:var(--scalar-color-2,#555)}
      .oiyo-more summary{cursor:pointer;min-height:32px;color:var(--scalar-color-1,#1b1b1b);font-weight:500}
      .oiyo-more h2{margin:16px 0 6px;font-size:15px;color:var(--scalar-color-1,#1b1b1b)}
      .oiyo-more p{margin:0 0 10px}
      .oiyo-intro a{color:var(--scalar-color-accent,#0a85d1)}
      .oiyo-intro .oiyo-links a{color:inherit}.oiyo-intro .oiyo-links li:first-child a{color:#fff}
      .oiyo-intro code{font-family:var(--scalar-font-code,ui-monospace,SFMono-Regular,Menlo,monospace)}
      .oiyo-note{margin:16px 0 0;font-size:12px;line-height:1.6;color:var(--scalar-color-3,#777)}
      @media (max-width:760px){.oiyo-intro{padding:28px 16px 20px}.oiyo-top{grid-template-columns:1fr;gap:20px}.oiyo-hero{max-width:420px}.oiyo-intro h1{font-size:24px}}

      /* 2027-01-01 Apple contract first pass: only OIYO introduction, not Scalar behavior. */
      .oiyo-intro{background:#fff;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Apple SD Gothic Neo',system-ui,sans-serif;border-color:#d2d2d7}
      /* All OIYO pages are light only (2027-01-02); Scalar is forced to light below. The intro also pins the variables so its text stays readable before Scalar loads. */
      .light-mode{--scalar-color-accent:#5243d2}
      .oiyo-intro{color-scheme:light;--scalar-color-1:#1d1d1f;--scalar-color-2:#66666b;--scalar-color-3:#66666b;--scalar-color-accent:#5243d2;--scalar-background-2:#f5f5f7;--scalar-border-color:#d2d2d7}
      .oiyo-intro .oiyo-lead{color:#66666b}.oiyo-intro a{color:#5243d2;min-height:44px}
      .oiyo-intro a:focus-visible{outline:3px solid #5243d2;outline-offset:3px}
      .oiyo-contact{display:flex;flex-wrap:wrap;gap:4px 20px;margin-top:20px;padding-top:16px;border-top:1px solid #d2d2d7;font-size:14px}
      .oiyo-contact a{display:inline-flex;align-items:center;min-height:44px;overflow-wrap:anywhere}
    </style>
  </head>
  <body>
    <main class="oiyo-intro">
      <div class="oiyo-top">
        <div>
          <h1>OIYO API 사용 안내</h1>
          <p class="oiyo-lead">달력·한국 노동·세금·생활 계산·단위 변환을 JSON과 MCP로 호출하는 결정적 연산 API예요. 요청·응답과 입력 조건은 아래 OpenAPI 문서에서 확인할 수 있어요.</p>
          <nav aria-label="API 참고 자료"><ul class="oiyo-links"><li><a href="#mcp" onclick="document.getElementById('mcp').open=true">MCP 연결</a></li><li><a href="/openapi.json">OpenAPI 명세</a></li><li><a href="/tools.json">에이전트 도구 정의</a></li><li><a href="/llms-full.txt">전체 사용 가이드</a></li><li><a href="/health">서비스 상태</a></li></ul></nav>
          <p class="oiyo-endpoint"><span>MCP 서버</span><code>https://api-oiyo.861106.workers.dev/mcp</code></p>
        </div>
        <img class="oiyo-hero" src="https://oiyo.net/images/api/docs-hero.webp" alt="" width="1280" height="853" />
      </div>
      <ul class="oiyo-mods" aria-label="계산 모듈"><li><img src="https://oiyo.net/images/api/module-calendar.webp" alt="" width="24" height="24" loading="lazy" /><span>달력·공휴일</span></li><li><img src="https://oiyo.net/images/api/module-labor.webp" alt="" width="24" height="24" loading="lazy" /><span>노동·수당</span></li><li><img src="https://oiyo.net/images/api/module-kr-payroll-2026.webp" alt="" width="24" height="24" loading="lazy" /><span>급여 실수령</span></li><li><img src="https://oiyo.net/images/api/module-kr-income-tax-2026.webp" alt="" width="24" height="24" loading="lazy" /><span>종합소득세</span></li><li><img src="https://oiyo.net/images/api/module-kr-year-end-2026.webp" alt="" width="24" height="24" loading="lazy" /><span>연말정산</span></li><li><img src="https://oiyo.net/images/api/module-kr-personal-tax.webp" alt="" width="24" height="24" loading="lazy" /><span>개인 세금</span></li><li><img src="https://oiyo.net/images/api/module-kr-vat-2026.webp" alt="" width="24" height="24" loading="lazy" /><span>부가가치세</span></li><li><img src="https://oiyo.net/images/api/module-kr-real-estate-tax.webp" alt="" width="24" height="24" loading="lazy" /><span>부동산 세금</span></li><li><img src="https://oiyo.net/images/api/module-real-estate.webp" alt="" width="24" height="24" loading="lazy" /><span>부동산</span></li><li><img src="https://oiyo.net/images/api/module-finance.webp" alt="" width="24" height="24" loading="lazy" /><span>금융</span></li><li><img src="https://oiyo.net/images/api/module-assets.webp" alt="" width="24" height="24" loading="lazy" /><span>자산</span></li><li><img src="https://oiyo.net/images/api/module-insurance.webp" alt="" width="24" height="24" loading="lazy" /><span>보험</span></li><li><img src="https://oiyo.net/images/api/module-auto.webp" alt="" width="24" height="24" loading="lazy" /><span>자동차</span></li><li><img src="https://oiyo.net/images/api/module-energy.webp" alt="" width="24" height="24" loading="lazy" /><span>공과금</span></li><li><img src="https://oiyo.net/images/api/module-military.webp" alt="" width="24" height="24" loading="lazy" /><span>군 복무</span></li><li><img src="https://oiyo.net/images/api/module-units.webp" alt="" width="24" height="24" loading="lazy" /><span>단위 변환</span></li><li><img src="https://oiyo.net/images/api/module-saju.webp" alt="" width="24" height="24" loading="lazy" /><span>사주</span></li><li><img src="https://oiyo.net/images/api/module-usage.webp" alt="" width="24" height="24" loading="lazy" /><span>사용량</span></li></ul>
      <details class="oiyo-more" id="mcp">
        <summary>MCP 연결과 연도별 요율</summary>
        <p>MCP를 지원하는 클라이언트에는 <code>https://api-oiyo.861106.workers.dev/mcp</code>를 Streamable HTTP 서버로 등록해요(<code>https://api.oiyo.net/mcp</code>도 같은 도구를 제공해요). 도구를 줄인 전용 주소도 있어요. 한국 밖 국가(일본·영국·미국·프랑스·스페인·독일·중국·대만·싱가포르) 세금·실수령·노동·임대 도구만 쓰려면 <code>https://api-oiyo.861106.workers.dev/mcp/world</code>, 복지·노동권 계산만 쓰려면 <code>https://api-oiyo.861106.workers.dev/mcp/welfare</code>를 등록해요. 공식 SDK가 2026-07-28과 구형 초기화 방식의 요청을 처리해요. 별도 로그인 없이 기존 공개 계산 도구를 호출하며, 앱은 입력을 별도 저장하지 않아요. 개인 생년월일·재정 정보를 보내기 전 클라이언트가 전송할 입력을 확인해 주세요.</p><p><code>tools/list</code>로 목록을 확인하고 <code>tools/call</code>로 호출해요. 예: <code>convert_units</code>에 value=1, from=m, to=cm → 100cm; <code>get_kr_minimum_wage</code>에 year=2027 → 시급10,700원; <code>calculate_weekly_allowance</code>는 고용기간·출근 확인값을 명시해요. 최저임금의 월209시간 환산은 예시이며 2027 실수령액 계산 지원을 뜻하지 않아요. <a href="https://minimumwage.go.kr/minWage/policy/decisionMain.do">최저임금위원회 공식 결정현황</a></p>
        <h2>계산 결과 안내</h2>
        <p>세금·수당 결과는 모의계산이며 신고·수급 자격 확정이나 전문가 상담을 대체하지 않아요. 근로소득세는 연간 환산 추정치예요. 사주 연주·월주는 단순 근사이며 정밀 절기·시간대 계산을 제공하지 않아요.</p>
      </details>
      <p class="oiyo-note">공개 문서 화면은 방문 통계와 광고를 사용해요. JSON API 응답에는 브라우저 통계·광고 스크립트를 넣지 않아요. <a href="https://blog.oiyo.net/ko/privacy/">개인정보 처리방침</a></p>
<nav class="oiyo-contact" aria-label="OIYO 공식 채널·문의">${PUBLIC_LINKS}<a href="${brand.directory.replace('{locale}', 'ko')}">모든 채널</a><a href="mailto:${brand.support_email}">${brand.support_email}</a></nav>
    </main>
    <script id="api-reference" data-url="/openapi.json" data-configuration='{"forceDarkModeState":"light","hideDarkModeToggle":true}'></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
    <!-- OIYO_BROWSER_TAGS -->
  </body>
</html>`;

export const ROBOTS_TXT = `User-agent: *
Allow: /
Allow: /docs
Allow: /openapi.json
Allow: /tools.json
Allow: /llms.txt
Allow: /llms-full.txt
Allow: /health
Disallow: /v1/

Sitemap: https://api.oiyo.net/sitemap.xml
`;

// 2026-10-17: only /docs is indexable. "/" is noindex (JSON index / docs alias) and the
// machine files carry X-Robots-Tag: noindex, so listing them here would contradict that.
export const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://api.oiyo.net/docs</loc>
    <changefreq>weekly</changefreq>
  </url>
</urlset>`;

export const LLMS_TXT = `# OIYO API (api.oiyo.net)
> High-performance, deterministic computational APIs for AI agents and web applications. Zero LLM tokens, zero external subscriptions.

## Base URL
https://api.oiyo.net

## Specifications
- OpenAPI 3.0: https://api.oiyo.net/openapi.json
- Agent Tool Schemas: https://api.oiyo.net/tools.json
- Interactive Docs: https://api.oiyo.net/docs
- Full Agent Guide: https://api.oiyo.net/llms-full.txt
- MCP Streamable HTTP: https://api-oiyo.861106.workers.dev/mcp (POST; alias https://api.oiyo.net/mcp; official SDK, 2026-07-28 and legacy stateless initialization)
- Focused MCP servers (same formulas, fewer tools to pick from): https://api-oiyo.861106.workers.dev/mcp/world (147 country tools outside Korea: JP UK US FR ES DE CN TW SG CA tax, take-home pay, labor, tenancy, consumer law; registry io.github.yuli3/oiyo-world) and https://api-oiyo.861106.workers.dev/mcp/welfare (Korean welfare and worker-rights calculators; registry io.github.yuli3/oiyo-welfare); one country per connector: https://api-oiyo.861106.workers.dev/mcp/<cc> for jp us uk de fr es cn tw sg ca au (that country's tools plus the shared world intake and professional-scope tools; registry io.github.yuli3/oiyo-<cc>); https://api-oiyo.861106.workers.dev/mcp/lite lists only find_oiyo_tools, list_kr_life_themes, describe_oiyo_tool and run_oiyo_tool (every calculator on demand, small tools/list; registry io.github.yuli3/oiyo-lite)
- MCP tools/list and tools/call reuse the same deterministic REST dispatcher, with no LLM calls or application-level input persistence. Review personal birth/financial inputs before sending them. Browser Origin is restricted; native clients without Origin are supported.
- GET /v1/labor/kr/minimum-wage?year=2027: verified KR minimum wage and explicit 8/209-hour examples. Not 2027 net pay; missing insurance is not_collected, not confirmed unpublished.

## Endpoints
- GET /health: Health status check
- GET /openapi.json: OpenAPI 3.0.3 specification
- GET /tools.json: OpenAI/Claude function-calling tool declarations
- GET /llms-full.txt: Full reference with parameter details & curl samples
- GET /v1/kr/calendar/holidays?year=2026: South Korea statutory public and substitute holidays
- GET /v1/kr/calendar/is-business-day?date=YYYY-MM-DD: Working day vs holiday determination
- POST /v1/astrology/saju/calculate: Sexagenary cycle (60 Gapja) four pillars and five elements distribution
- GET /v1/labor/kr/unemployment-benefits?wage=...&age=...&period=...&hours=...: Statutory unemployment benefits simulation
- GET /v1/labor/kr/weekly-allowance?hourlyWage=...&hours=...&tax=...: Weekly holiday allowance computation
- GET /v1/labor/kr/overtime-pay?hourlyWage=...&overtimeHours=...&nightHours=...: Overtime & night wage premiums
- GET /v1/labor/kr/net-salary?salary=...&isAnnual=...&nonTaxable=...&dependents=...: 2026 Net salary & 4 major insurances calculation
- GET /v1/labor/kr/severance-pay?startDate=...&endDate=...&threeMonthSalary=...: Statutory severance pay calculation
- GET /v1/labor/kr/annual-leave?yearsOfService=...&hourlyWage=...&unusedDays=...: Statutory annual leave days & unused leave pay
- GET /v1/military/kr/service-calculator?enlistmentDate=...&branch=...: South Korea military service milestones & promotion dates
- GET /v1/energy/kr/gas-bill?usageM3=...&type=...: City gas heating/cooking bill calculator
- GET /v1/math/units/convert?value=...&from=...&to=...: Exact engineering unit converter (length, area, mass, temperature)
- GET /v1/finance/cagr?initialValue=...&finalValue=...&years=...: Compound Annual Growth Rate (CAGR) calculation
- GET /v1/finance/compound-interest?principal=...&rate=...&years=...&monthlyContribution=...: Compound interest & savings simulator
- POST /v1/tax/kr/year-end-settlement: 2026 귀속 year-end tax settlement (연말정산) with refund estimate (JSON body; MCP calculate_kr_year_end_settlement)
- GET /v1/tax/kr/freelancer-income-tax?revenue=...: Freelancer 3.3% May income tax estimate, 2025-2026 귀속
- GET /v1/tax/kr/acquisition-tax?price=...&houses=...: 2026 housing acquisition tax with education and rural taxes
- GET /v1/tax/kr/property-tax?officialPrice=...&oneHouse=...: 2026 housing property tax from the official price
- POST /v1/tax/kr/unlisted-share-valuation: 상증법 unlisted share valuation (net income 3 : net assets 2, 80% floor, largest-shareholder premium)
- POST /v1/tax/kr/family-business-inheritance: family business inheritance deduction (30/40/60B KRW caps) and tax with vs without it
- POST /v1/tax/kr/incorporation-conversion: sole proprietor → corporation: minimum capital, deferred capital gains tax, 50% acquisition tax relief
- POST /v1/finance/dcf-valuation: DCF enterprise/equity value with CAPM WACC builder and sensitivity table
- POST /v1/biz/decision-tree: decision tree expected value (simple options or full tree), breakeven success probability
- POST /v1/biz/critical-path: CPM/PERT project schedule, critical path, on-time probability, calendar dates
- POST /v1/biz/swot: SWOT stance with TOWS pairs, IFE/EFE scores and IE matrix
- POST /v1/biz/bcg: BCG growth-share matrix with revenue mix and recommended moves
- POST /v1/biz/positioning-map: brand positioning map, nearest competitors and the largest empty spot
- POST /v1/biz/unit-economics-runway: LTV/CAC, payback, cash runway, default alive, break-even units
- POST /v1/biz/priorities: RICE ranking or weighted decision matrix with weight flips
- GET /v1/tax/kr/business-calendar?year=...&entity=corp|indiv&vat=general|simple|exempt&employer=...: Korean business filing calendar with holiday-shifted due dates and must-do checklist
- POST /v1/biz/campaign-supply, /influencer-deal, /quality-recovery, /alternative-materials, /big-order, /market-test, /sales-rebates, /acquisition: operating problems (campaign stockout, creator deal ROAS and withholding, recall scope and stock allocation, material switch, big order vs commitments, A/B and market entry, rebate and related-party check, acquisition EPS and payback)
- POST /v1/benefits/kr/work-child-incentive, /v1/benefits/kr/maternity-leave-pay, /v1/labor/kr/wage-guarantee, /v1/labor/kr/injury-leave-pay, /v1/tax/kr/monthly-rent-credit, /v1/labor/kr/retirement-pension-db-dc: Korean benefits and labor rights (EITC/CTC, maternity and spouse leave pay, unpaid-wage guarantee, industrial accident leave pay, monthly rent credit, DB vs DC pension) with where and when to apply
- POST /v1/labor/kr/ordinary-wage, /v1/labor/kr/fixed-overtime-check, /v1/tax/kr/comprehensive-real-estate-tax, /v1/tax/kr/housing-rental-income-tax: ordinary wage before/after the 2024-12-19 ruling, fixed overtime allowance shortfall (3 years), comprehensive real estate holding tax on housing, housing rental income tax (separate 14% vs comprehensive)
- POST /v1/benefits/kr/long-term-care-copay: long-term care insurance copay by grade, home vs facility, reductions
- GET /v1/tax/kr/brief?profile_code=OB1-IG-E-P25: should an assistant say anything today about Korean business tax and payroll deadlines? notify false = stay silent; nextAlertOn = next date worth checking
- POST /v1/law/kr/tax-case: one portable case file for a Korean tax matter (facts, open questions, deadlines, receipts); stateless, same file as https://tools.oiyo.net/ko/tax-case-file/
- POST /v1/law/kr/intake, /v1/law/kr/statutes, /v1/law/kr/professional-scope: clarify-first legal-information guide for Korean tax, accounting, labor, administrative, court/registry, insurance, customs, patent/trademark, appraisal and real estate brokerage problems (next questions, deadlines with D-day, statute citations with law.go.kr links, free help, licensed-profession scope); not representation or advice
- POST /v1/law/kr/fine-reduction, /v1/customs/kr/import-duty, /v1/insurance/ifrs17-csm, /v1/insurance/kics-ratio, /v1/insurance/claim-payout, /v1/audit/journal-entries, /v1/law/kr/practice-guide, /v1/insurance/explanation-record: practice calculators and checklists next to licensed professions (fine reduction and surcharge, import duty with FTA comparison, IFRS 17 CSM and K-ICS teaching models, disability/fault insurance payout, journal-entry analytics, permit/visa/e-portal/professional-document checklists, insurance sales explanation record); information only
- POST /v1/tax/kr/dependent-deduction, /v1/tax/kr/stock-major-shareholder: year-end dependent deduction check (age, income, living together) with tax saved per person; listed stock major shareholder test (5B KRW or 1/2/4% stake at previous year-end) and capital gains tax
- POST /v1/tax/kr/car-tax: yearly car tax (자동차세) and the saving, window and total when prepaid in January, March, June or September (연납)
- POST /v1/labor/kr/dismissal-notice-pay, /v1/labor/kr/shutdown-allowance, /v1/benefits/kr/reduced-hours-childcare-pay, /v1/labor/kr/probation-minimum-wage, /v1/labor/kr/annual-leave-promotion: dismissal notice pay (30 days of ordinary wage), shutdown allowance (70% of average wage), 2026 reduced-hours childcare benefit (caps 2.5M/1.6M), probation minimum wage (90% rule) and the 제61조 leave promotion schedule
- POST /v1/labor/kr/voluntary-quit-unemployment, /v1/business/kr/subcontract-direct-payment: justified reasons for voluntary resignation (고용보험법 시행규칙 별표 2) with evidence lists; subcontract direct payment from the client (하도급법 제14조) and 15.5% late interest
- POST /v1/tax/kr/family-loan-interest, /v1/tax/kr/parent-house-free-use, /v1/tax/kr/family-low-price-sale, /v1/lease/kr/commercial-rent-increase: gift tax on family loans below 4.6% (10M KRW a year rule), rent-free use of a family home (2% × 5-year present value, 100M rule) and free collateral, below-market family sales (30%/300M gift, 5%/300M capital gains at market value), and the commercial lease 5% rent increase cap with regional converted-deposit limits
- POST /v1/tax/kr/sme-youth-reduction, /v1/tax/kr/yellow-umbrella, /v1/tax/kr/vat-type-compare: SME young-employee income tax reduction (90%, 2M a year, 5 years), 노란우산공제 income deduction and tax saved, and general vs simplified VAT taxpayer comparison by sector value-added rate
- POST /v1/tax/kr/business-car-expense, /v1/tax/kr/overseas-stock-vs-etf: business car expense limits (15M without logbook, 8M depreciation carry-over) and tax on overseas stocks held directly vs domestically listed overseas ETFs vs ISA
- POST /v1/tax/kr/officetel-house-count, /v1/tax/kr/ticket-vs-presale, /v1/tax/kr/inherited-house-valuation, /v1/tax/kr/inheritance-gift-filing-deadline: officetel house-count by tax (acquisition, surcharge/종부세, exemption, subscription, small new-build rule), redevelopment member right vs pre-sale right capital gains tax, inherited house official price vs appraisal (inheritance + later capital gains), and inheritance/gift filing deadlines with penalties
- POST /v1/law/kr/privacy-check: personal-information breach 72-hour notice/report clock (mode=breach) or privacy-policy required-item check (mode=policy)
- POST /v1/benefits/kr/after-death-tasks: dated to-do list after a death (death report, asset/debt inquiry, renunciation, wages, lease, business closing, income/acquisition/inheritance tax, car transfer, insurance, industrial-accident and pension claims)
- POST /v1/benefits/kr/youth-rent-support, /v1/benefits/kr/policy-housing-loans: youth monthly rent support (200k × 24 months) eligibility, and Housing and Urban Fund loans (디딤돌, 신생아 특례, 청년 주택드림, 버팀목, 청년전용 버팀목, 월세대출) eligibility with max loan and rate range
- POST /v1/benefits/kr/special-supply: housing subscription special supply eligibility (newlywed, newborn, first-time, multi-child, elderly parent) with priority / general / lottery tier by urban worker income share
- Business routes validate against the published tool schema, refuse unknown inputs (400 invalid_input with problems[]) and return the method and a disclaimer.
- Personal tax routes refuse unknown inputs and unsupported tax years (400 invalid_input with problems[]) and return basis, notCovered and a not-tax-advice disclaimer.

## Operational Guarantees
- All responses are UTF-8 JSON.
- CORS enabled (Access-Control-Allow-Origin: *).
- Deterministic output without application-level result storage. Browser documentation uses analytics and advertising; infrastructure access logs are outside this statement.
`;

export const LLMS_FULL_TXT = `# OIYO API - Complete AI Agent Reference Manual (llms-full.txt)
> Host: https://api.oiyo.net
> Protocol: HTTPS REST / JSON
> Purpose: Deterministic computational endpoints for AI agents. Outputs depend on model assumptions, input validation and documented scope; statutory or astronomical accuracy is not guaranteed.

## Standard Error Response
All endpoints return standard HTTP error status codes (400, 404, 405) with JSON payload:
\`\`\`json
{ "error": "Human readable error description" }
\`\`\`

---

## 1. Calendar Services

### GET /v1/kr/calendar/holidays
Returns the implemented public/substitute holiday list for South Korea. Solar terms are not returned. Check the current year range and response contract in /openapi.json.
- Query Parameters:
  - \`year\` (integer, optional, default: current year): e.g. 2026
- Example:
  \`curl "https://api.oiyo.net/v1/kr/calendar/holidays?year=2026"\`

### GET /v1/kr/calendar/is-business-day
Checks if a date is a South Korea working business day or a public holiday/weekend.
- Query Parameters:
  - \`date\` (string, required, format YYYY-MM-DD): e.g. 2026-10-16
- Response:
  \`\`\`json
  { "date": "2026-10-16", "isBusinessDay": true, "isWeekend": false, "isHoliday": false, "dayOfWeek": "금요일" }
  \`\`\`

---

## 2. Astrology & Four Pillars

### POST /v1/astrology/saju/calculate
Computes the traditional Korean sexagenary cycle (60 Gapja) four pillars and five elements balance.
This is a simplified model: the year boundary approximates February 4 and the month pillar uses Gregorian months. It does not perform precise solar-term, birthplace or timezone correction. Do not treat it as a precision astronomical calendar or diagnosis.
- Request Body (JSON):
  \`\`\`json
  { "year": 1995, "month": 5, "day": 12, "hour": 14, "isLunar": false }
  \`\`\`
- Response:
  Contains yearPillar, monthPillar, dayPillar, hourPillar, and fiveElementsDistribution.

---

## 3. Statutory Labor Standards (South Korea)

### GET /v1/labor/kr/unemployment-benefits
- Query Parameters:
  - \`wage\` (number, monthly wage in KRW)
  - \`age\` ("under" | "over")
  - \`period\` ("p1" | "p2" | "p3" | "p4" | "p5"; insured-period bands are defined in /openapi.json)
  - \`hours\` (number, daily working hours, default 8)

### GET /v1/labor/kr/weekly-allowance
- Query Parameters:
  - \`hourlyWage\` (number, KRW)
  - \`hours\` (number, weekly contractual hours >= 15)
  - \`tax\` ("none" | "freelance" | "four", optional)

### GET /v1/labor/kr/overtime-pay
- Query Parameters:
  - \`hourlyWage\` (number, KRW)
  - \`overtimeHours\` (number, hours > 8h/day or 40h/week, 1.5x)
  - \`nightHours\` (number, 22:00-06:00, 0.5x)
  - \`holidayHours8orLess\` (number, 1.5x)
  - \`holidayHoursOver8\` (number, 2.0x)

### GET /v1/labor/kr/net-salary
- Query Parameters:
  - \`salary\` (number, monthly or annual salary in KRW)
  - \`isAnnual\` (boolean, default false)
  - \`nonTaxable\` (number, non-taxable allowance in KRW, default 200,000)
  - \`dependents\` (integer, number of dependents, default 1)
  - \`payMonth\` (YYYY-MM, optional, default 2026-07; selects pension base bounds)
- Rates: 2026 statutory (effective 2026-01-01). Income tax comes from the NTS simplified withholding table (Annex 2, 2026-02-27 revision, 100%, no child reduction).

### GET /v1/labor/kr/severance-pay
- Query Parameters:
  - \`startDate\` (YYYY-MM-DD)
  - \`endDate\` (YYYY-MM-DD, first date no longer employed; excluded from service days)
  - \`threeMonthSalary\` (number, total 3-month salary in KRW)
  - \`annualBonus\` (number, optional)
  - \`annualLeaveAllowance\` (number, optional)
  - \`hourlyWage\` (finite nonnegative ordinary hourly wage; default 10,320)
  - \`dailyHours\` (greater than 0, at most 8; default 8)
- Uses the actual preceding three calendar months, not a fixed 90/92-day denominator.
  - \`weeklyHoursCondition\` ("all_at_least_15" | "all_below_15" | "mixed" | "unknown", optional)
- Weekly-hours eligibility is a self-confirmed input; excluded wage periods are not assessed and the result is never a final ruling.

### GET /v1/labor/kr/annual-leave
- Query Parameters:
  - \`yearsOfService\` (number, continuous service years)
  - \`completedPerfectMonths\` (integer 0–11, required when yearsOfService < 1)
  - \`hourlyWage\` (number, default 10,320 KRW — 2026 minimum wage)
  - \`unusedDays\` (number, optional)
  - \`dailyHours\` (greater than 0, at most 8; default 8)
- Blank, nonfinite and negative amounts are rejected with HTTP 400; omitted optional inputs use defaults.
  - \`workplaceSize\` ("5_or_more" | "under_5" | "unknown", optional)
  - \`weeklyHoursCondition\` ("at_least_15" | "below_15" | "unknown", optional)
  - \`attendanceCondition\` ("at_least_80" | "below_80" | "unknown", optional; below_80 requires completedPerfectMonths)
- Eligibility inputs are self-confirmed; unknown ones are returned in eligibility.unassessedCriteria and the result is never a final ruling. Unused days are supplied by the caller, not determined by this API.

---

## 4. Military Service Milestones

### GET /v1/military/kr/service-calculator
- Query Parameters:
  - \`enlistmentDate\` (YYYY-MM-DD, required)
  - \`branch\` ("army" | "marines" | "navy" | "airforce" | "public", default army)
  - \`currentDate\` (YYYY-MM-DD, optional)

---

## 5. Utilities & Energy

### GET /v1/energy/kr/gas-bill
- Query Parameters:
  - \`usageM3\` (number, volume in m³, default 50)
  - \`type\` ("heating" | "cooking", default heating)
  - \`calorific\` (number, optional MJ/m³, default 42.8)

---

## 6. Unit Conversion

### GET /v1/math/units/convert
Universal deterministic conversion for area, length, mass, and temperature.
- Query Parameters:
  - \`value\` (number, required)
  - \`from\` (string, e.g. "pyeong", "m2", "sqft", "ha", "cm", "inch", "ft", "kg", "lb", "c", "f")
  - \`to\` (string, e.g. "m2", "pyeong", "sqft", "ft", "inch", "lb", "kg", "f", "c")
- Example:
  \`curl "https://api.oiyo.net/v1/math/units/convert?value=33&from=pyeong&to=m2"\`

---

## 7. Finance & Investment

### GET /v1/finance/cagr
Calculates Compound Annual Growth Rate (CAGR) and Rule of 72 doubling horizon.
- Query Parameters:
  - \`initialValue\` (number, required, > 0): Beginning asset or investment value
  - \`finalValue\` (number, required, >= 0): Ending asset value
  - \`years\` (number, required, > 0): Investment duration in years
- Example:
  \`curl "https://api.oiyo.net/v1/finance/cagr?initialValue=10000000&finalValue=20000000&years=5"\`
- Response:
  \`\`\`json
  {
    "initialValue": 10000000,
    "finalValue": 20000000,
    "years": 5,
    "cagr": 0.1487,
    "cagrPercent": 14.87,
    "totalReturn": 1.0,
    "totalReturnPercent": 100.0,
    "multiplier": 2.0,
    "ruleOf72Years": 4.84,
    "annualBreakdown": [...]
  }
  \`\`\`

### GET /v1/finance/compound-interest
Simulates compound interest growth with optional monthly recurring contributions.
- Query Parameters:
  - \`principal\` (number, default 10,000,000): Initial lump sum
  - \`rate\` (number, default 7): Annual yield / interest rate in percent (%)
  - \`years\` (number, default 10): Duration in years
  - \`monthlyContribution\` (number, default 0): Additional monthly savings
  - \`compoundingFrequency\` ("monthly" | "annually", default "monthly")
- Example:
  \`curl "https://api.oiyo.net/v1/finance/compound-interest?principal=10000000&rate=8&years=10&monthlyContribution=500000"\`
- Response:
  Returns final balance, total principal, total interest earned, ROI percentage, Rule of 72, and annual progress chart data.
`;

export const ADS_TXT = `google.com, pub-9541920090543312, DIRECT, f08c47fec0942fa0
`;

export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0284c7" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
  </defs>
  <rect width="100" height="100" rx="22" fill="url(#g)" />
  <path d="M35 32 L18 50 L35 68" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  <path d="M65 32 L82 50 L65 68" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  <line x1="56" y1="26" x2="44" y2="74" stroke="#ffffff" stroke-width="7" stroke-linecap="round" />
</svg>`;

export const NAVER_VERIFICATION_HTML = `naver-site-verification: naverfeb1d8514db116d06b5d11e882ee9d1c.html`;

// API-specific file supplied by the user on 2026-10-18; not a meta-verification token.
export const CURRENT_NAVER_VERIFICATION_HTML = `naver-site-verification: naver30ca6024e3afe9efab466a8203cc4f7c.html`;

export const DOCS_BROWSER_TAGS = `<aside aria-label="광고" data-manual-ad="api-docs-end" hidden>
<p>광고</p><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-9541920090543312" data-ad-slot="5187526223" data-ad-format="auto" data-full-width-responsive="true"></ins></aside>
<style>[data-manual-ad="api-docs-end"]{margin:48px 16px 24px;min-height:300px;padding-top:16px}[data-manual-ad="api-docs-end"][hidden]{display:none}[data-manual-ad="api-docs-end"] p{text-align:center}</style>
<script>
(function(){
  if(location.hostname!=='api.oiyo.net'||location.pathname!=='/docs')return;
  window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};
  gtag('js',new Date());gtag('config','G-915L6V38X6',{page_location:location.origin+location.pathname});
  var ga=document.createElement('script');ga.async=true;ga.src='https://www.googletagmanager.com/gtag/js?id=G-915L6V38X6';document.head.appendChild(ga);
  var host=document.querySelector('[data-manual-ad="api-docs-end"]');if(!host)return;host.hidden=false;
  var ins=host.querySelector('ins');
  if('MutationObserver'in window)new MutationObserver(function(){if(ins.getAttribute('data-ad-status')==='unfilled')host.hidden=true}).observe(ins,{attributes:true,attributeFilter:['data-ad-status']});
  function fill(){if(host.dataset.requested)return;host.dataset.requested='1';var loader=document.createElement('script');loader.async=true;loader.crossOrigin='anonymous';loader.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9541920090543312';document.head.appendChild(loader);(window.adsbygoogle=window.adsbygoogle||[]).push({})}
  if(!('IntersectionObserver'in window)){fill();return}
  var io=new IntersectionObserver(function(entries){if(entries.some(function(e){return e.isIntersecting})){fill();io.disconnect()}},{rootMargin:'300px'});io.observe(host);
})();
</script>`;

export const INDEXNOW_TXT = `0f2131ccadd8edf19887c99ca7aa9f4795a4cae4`;
