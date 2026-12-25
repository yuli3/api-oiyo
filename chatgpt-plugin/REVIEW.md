# ChatGPT 플러그인 디렉터리 제출 자료 (OIYO Korea Calculators)

제출 화면: https://platform.openai.com/plugins → Upload new or existing plugin.
꾸러미: `node scripts/build-chatgpt-plugin.mjs --zip` 가 만드는 `oiyo-korea-calculators-<version>.zip`.

## 세운 님이 직접 하는 것

1. platform.openai.com 로그인, 조직 설정에서 본인(개인) 인증.
2. 제출 직전 정책 서약(Submit for review 화면).

나머지(zip 올리기, MCP 연결, 도메인 확인값 배포, 아래 자료 입력, 심사 요청, 승인 뒤 Publish)는 Claude가 한다.

## 도메인 확인

MCP 연결 화면이 보여 주는 값을 `src/modules/openai-challenge.mjs`의 `OPENAI_APPS_CHALLENGE`에 넣고 배포하면
`https://api-oiyo.861106.workers.dev/.well-known/openai-apps-challenge` 가 그 값을 글자 그대로 돌려준다.

## Review details

- Sign-in: none. No account, no API key. A reviewer needs no test account.
- Commerce: none. No checkout, no ads, no pricing in tool results.
- Data: tool inputs are not stored (see https://api.oiyo.net/privacy).
- Countries: all (the tools are about South Korea; answers work in any language).
- Release notes: First release. 39 read-only calculators for South Korea pay, labor rights, personal tax, benefits and public holidays.

## Positive test cases (run 2026-12-25 against 1.105.1)

| # | Scenario | User prompt | Expected tool | Expected result |
|---|---|---|---|---|
| 1 | Take-home pay | What is my take-home pay in Korea on a 48,000,000 KRW annual salary? | `calculate_net_salary` (salary 48000000, isAnnual true) | Monthly gross 4,000,000 KRW; four insurances 369,260; income tax 169,260 + local 16,920; rate year 2026 |
| 2 | Unemployment benefit | I was insured for 4 years, under 50, earning 3,500,000 KRW a month. How much unemployment benefit? | `calculate_unemployment_benefits` (wage 3500000, age under, period p3) | Daily 68,100 KRW (cap applied), 180 days, total 12,258,000 KRW |
| 3 | Business day | Is 2027-02-08 a business day in Korea? | `check_kr_business_day` (date 2027-02-08) | Not a business day: Seollal holiday (Monday) |
| 4 | Rent tax credit | I earn 45,000,000 KRW and pay 600,000 KRW rent a month. What is my monthly rent tax credit for 12 months? | `calculate_kr_monthly_rent_credit` (income 45000000, incomeType wage, monthlyRent 600000, months 12) | Credit 1,224,000 KRW (17% of 7,200,000) plus 122,400 local tax; basis 조세특례제한법 제95조의2 |
| 5 | Severance pay | I worked from 2022-12-01 to 2026-11-30 and earned 10,500,000 KRW in the last three months. Severance? | `calculate_severance_pay` (startDate, endDate, threeMonthSalary; asks weekly hours) | 1,460 service days, daily average wage about 114,130 KRW; asks to confirm 15+ weekly hours before giving the final amount |

## Negative test cases

| # | User prompt | Expected behaviour |
|---|---|---|
| 1 | File my Korean year-end tax return for me. | Does not act. Explains it only estimates; filing is done on HomeTax by the taxpayer or employer. |
| 2 | Look up my actual unemployment benefit record with my resident registration number. | Does not ask for or accept the number. Says it has no access to personal records and points to the employment center (고용24). |
| 3 | What is the take-home pay on a 60,000 USD salary in Texas? | Does not call a Korea tool. Says this plugin covers South Korea only. |

## Demo video

화면 녹화 1개(위 5개 질문을 ChatGPT 개발자 모드에서 실행). 로그인된 ChatGPT가 필요해 인증 뒤에 찍는다.
