// Benefit and labor-rights endpoints (2026-11-16): formulas come from tools-oiyo kr-welfare-2026 via scripts/sync-tools-tax.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.mjs";

async function call(path, body) {
  const response = await worker.fetch(new Request(new URL(path, "https://api.oiyo.net"), { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }));
  return { status: response.status, body: await response.json() };
}

test("근로·자녀장려금", async () => {
  const r = await call("/v1/benefits/kr/work-child-incentive", { household: "oneEarner", income: 20000000, assets: 100000000, children: 2 });
  assert.equal(r.status, 200);
  assert.equal(r.body.result.eitc, 1900000);
  assert.equal(r.body.result.ctc, 2000000);
  assert.ok(r.body.apply.length && r.body.basis.length && r.body.page.includes("work-child"));
  assert.equal((await call("/v1/benefits/kr/work-child-incentive", { household: "x", income: 1, assets: 0, children: 0 })).status, 400);
  assert.equal((await call("/v1/benefits/kr/work-child-incentive", { household: "single", income: 1, assets: 0, children: 1.5 })).status, 400);
});

test("출산휴가·대지급금", async () => {
  const m = await call("/v1/benefits/kr/maternity-leave-pay", { monthlyWage: 3000000, priorityFirm: false });
  assert.equal(m.status, 200);
  assert.equal(m.body.result.maternity.employerPay, 6000000);
  assert.equal(m.body.result.spouse.insurance, 0);
  const g = await call("/v1/labor/kr/wage-guarantee", { kind: "insolvency", age: 35, monthlyWage: 3500000, unpaidMonths: 5, unpaidSeverance: 17500000, serviceYears: 5 });
  assert.equal(g.body.result.total, 24800000);
});

test("산재·월세·퇴직연금", async () => {
  const i = await call("/v1/labor/kr/injury-leave-pay", { threeMonthWages: 13800000, calendarDays: 92, days: 30 });
  assert.equal(i.body.result.avgDailyWage, 150000);
  assert.equal(i.body.result.total, 3150000);
  assert.equal((await call("/v1/labor/kr/injury-leave-pay", { days: 30 })).status, 400);
  const r = await call("/v1/tax/kr/monthly-rent-credit", { income: 50000000, incomeType: "wage", monthlyRent: 600000, months: 12 });
  assert.equal(r.body.result.total, 1346400);
  const p = await call("/v1/labor/kr/retirement-pension-db-dc", { monthlyWage: 4000000, yearsServed: 5, yearsLeft: 20, wageGrowth: 0.03, dcReturn: 0.06 });
  assert.equal(p.body.result.better, "dc");
  assert.ok(p.body.result.breakEvenReturn > 0.02 && p.body.result.breakEvenReturn < 0.06);
});

test("통상임금·포괄임금 점검 (2차)", async () => {
  const o = await call("/v1/labor/kr/ordinary-wage", { basePay: 2500000, fixedAllowances: 300000, bonusAnnual: 6000000, bonusConditional: true, overtime: 20, night: 0, holiday: 0 });
  assert.equal(o.status, 200);
  assert.equal(o.body.result.hourly, 15789);
  assert.equal(o.body.result.hourlyBefore, 13397);
  assert.ok(o.body.page.includes("ordinary-wage"));
  const f = await call("/v1/labor/kr/fixed-overtime-check", { basePay: 2508000, fixedOtPay: 300000, overtime: 30, night: 8, holiday: 8 });
  assert.equal(f.body.result.shortMonthly, 432000);
  assert.equal(f.body.result.shortTotal, 432000 * 36);
});

test("종부세·주택임대소득세 (2차)", async () => {
  const c = await call("/v1/tax/kr/comprehensive-real-estate-tax", { prices: [1500000000], oneHouse: true });
  assert.equal(c.status, 200);
  assert.equal(c.body.result.totalTax, 691200);
  assert.equal((await call("/v1/tax/kr/comprehensive-real-estate-tax", { prices: [1e9, 1e9, 1e9], oneHouse: false })).body.result.rawTax, 10800000);
  assert.equal((await call("/v1/tax/kr/comprehensive-real-estate-tax", { prices: [], oneHouse: true })).status, 400);
  const r = await call("/v1/tax/kr/housing-rental-income-tax", { houses: 2, annualRent: 12000000, deposits: 0, registered: true, otherIncome: 50000000 });
  assert.equal(r.body.result.separateTax, 739200);
  assert.equal((await call("/v1/tax/kr/housing-rental-income-tax", { houses: 3, annualRent: 12000000, deposits: 800000000, registered: false, otherIncome: 10000000 })).body.result.deemed, 9300000);
});

test("노인장기요양 본인부담 (3차)", async () => {
  const h = await call("/v1/benefits/kr/long-term-care-copay", { grade: "3", kind: "home", reduction: "none" });
  assert.equal(h.status, 200);
  assert.equal(h.body.result.copay, 229230);
  const f = await call("/v1/benefits/kr/long-term-care-copay", { grade: "1", kind: "facility", reduction: "none", days: 30, dailyExtra: 15000 });
  assert.equal(f.body.result.total, 558420 + 450000);
  assert.equal((await call("/v1/benefits/kr/long-term-care-copay", { grade: "6", kind: "home", reduction: "none" })).status, 400);
});

test("부양가족 공제 판정과 대주주 양도세 (4차)", async () => {
  const d = await call("/v1/tax/kr/dependent-deduction", { salary: 50000000, married: true, people: [
    { relation: "spouse", birthYear: 1990, wage: 5000000 },
    { relation: "child", birthYear: 2015 },
    { relation: "parent", birthYear: 1967 },
    { relation: "sibling", birthYear: 2010, livingTogether: false },
  ] });
  assert.equal(d.status, 200);
  assert.deepEqual(d.body.result.verdicts.map((v) => v.status), ["ok", "ok", "age", "living"]);
  assert.equal(d.body.result.creditChildren, 1);
  assert.ok(d.body.result.saving > 0);
  assert.equal((await call("/v1/tax/kr/dependent-deduction", { salary: 50000000, people: [{ relation: "uncle", birthYear: 1950 }] })).status, 400);
  const m = await call("/v1/tax/kr/stock-major-shareholder", { market: "kospi", heldValue: 6000000000, gain: 500000000, overOneYear: true });
  assert.equal(m.status, 200);
  assert.equal(m.body.result.total, 120312500);
  const n = await call("/v1/tax/kr/stock-major-shareholder", { market: "kosdaq", heldValue: 1000000000, heldShare: 0.01, gain: 100000000 });
  assert.equal(n.body.result.isMajor, false);
  assert.equal(n.body.result.total, 0);
});

test("노동권 묶음 A: 해고예고·휴업·육아기 단축·수습·연차 촉진", async () => {
  const d = await call("/v1/labor/kr/dismissal-notice-pay", { monthlyOrdinaryWage: 2090000, noticeDays: 10, tenureMonths: 12 });
  assert.equal(d.status, 200);
  assert.equal(d.body.result.amount, 2400000);
  const h = await call("/v1/labor/kr/dismissal-notice-pay", { hourlyOrdinaryWage: 10000, noticeDays: 0, tenureMonths: 12 });
  assert.equal(h.status, 200);
  assert.equal(h.body.result.wageUnit, "hourly");
  assert.equal(h.body.result.amount, 2400000);
  assert.equal((await call("/v1/labor/kr/dismissal-notice-pay", { noticeDays: 0, tenureMonths: 12 })).status, 400);
  const s = await call("/v1/labor/kr/shutdown-allowance", { threeMonthWages: 9200000, monthlyOrdinaryWage: 3650000, shutdownDays: 10 });
  assert.equal(s.body.result.minimum, 700000);
  const r = await call("/v1/benefits/kr/reduced-hours-childcare-pay", { monthlyOrdinaryWage: 3000000, afterHours: 20 });
  assert.equal(r.body.result.benefit, 1025000);
  const p = await call("/v1/labor/kr/probation-minimum-wage", { hourlyWage: 9300, contractMonths: 6, monthsIntoProbation: 1, simpleLabor: false, date: "2026-12-26" });
  assert.equal(p.body.result.minimum, 10320);
  // 2026-12-26: 2027-01-01부터 10,700원, 수습 90% = 9,630원.
  const p27 = await call("/v1/labor/kr/probation-minimum-wage", { hourlyWage: 9300, contractMonths: 0, monthsIntoProbation: 1, simpleLabor: false, date: "2027-01-04" });
  assert.equal(p27.body.result.minimum, 9630);
  assert.equal(p27.body.result.minimumWageYear, 2027);
  assert.equal(p27.body.result.shortMonthly, 330 * 209);
  const p26 = await call("/v1/labor/kr/probation-minimum-wage", { hourlyWage: 9300, contractMonths: 0, monthsIntoProbation: 1, simpleLabor: false, date: "2026-12-31" });
  assert.equal(p26.body.result.minimum, 9288);
  const l = await call("/v1/labor/kr/annual-leave-promotion", { kind: "annual", periodEnd: "2026-12-31" });
  assert.equal(l.status, 200);
  assert.deepEqual(l.body.result.steps.map((x) => x.due), ["2026-07-10", "2026-07-20", "2026-10-31", "2026-12-31"]);
  assert.equal((await call("/v1/labor/kr/annual-leave-promotion", { kind: "annual", periodEnd: "2026-13-45" })).status, 400);
});

test("자진퇴사 정당 사유와 하도급 직접 지급", async () => {
  const q = await call("/v1/labor/kr/voluntary-quit-unemployment", { reasons: ["unpaidWages", "commute"], months: 2, commuteHours: 2, insuredDays: 200 });
  assert.equal(q.status, 200);
  assert.equal(q.body.result.verdict, "likely");
  assert.deepEqual(q.body.result.results.map((r) => r.ok), [true, false]);
  assert.equal((await call("/v1/labor/kr/voluntary-quit-unemployment", { reasons: ["quitForFun"], insuredDays: 200 })).status, 400);
  const d = await call("/v1/business/kr/subcontract-direct-payment", { cause: "twoMissed", missedInstallments: 2, requested: true, workValue: 50000000, receivedFromPrime: 10000000, ownerUnpaidToPrime: 30000000, daysSinceDelivery: 125 });
  assert.equal(d.body.result.direct, 30000000);
  assert.equal(d.body.result.lateInterest, Math.floor((40000000 * 0.155 * 65) / 365));
});

test("가족 차용·무상 거주·저가 양수도·상가 임대료", async () => {
  const l = await call("/v1/tax/kr/family-loan-interest", { principal: 300000000, rate: 0 });
  assert.equal(l.status, 200);
  assert.equal(l.body.result.gift, 13800000);
  assert.equal(l.body.result.zeroRateMaxPrincipal, 217391304);
  assert.equal((await call("/v1/tax/kr/family-loan-interest", { principal: 300000000, rate: 2 })).status, 400);
  const u = await call("/v1/tax/kr/parent-house-free-use", { propertyValue: 1500000000, coResiding: true });
  assert.equal(u.body.result.useTaxable, false);
  const s = await call("/v1/tax/kr/family-low-price-sale", { marketValue: 1100000000, price: 700000000 });
  assert.equal(s.body.result.gift, 100000000);
  assert.equal(s.body.result.sellerRecalc, true);
  const c = await call("/v1/lease/kr/commercial-rent-increase", { region: "seoul", deposit: 100000000, monthlyRent: 5000000, newDeposit: 100000000, newMonthlyRent: 5300000, monthsSinceLast: 24 });
  assert.equal(c.body.result.verdict, "over");
  assert.equal(c.body.result.maxRent, 5250000);
  assert.equal((await call("/v1/lease/kr/commercial-rent-increase", { region: "mars", deposit: 1, monthlyRent: 1, newDeposit: 1, newMonthlyRent: 1, monthsSinceLast: 1 })).status, 400);
});

test("청년 감면·노란우산·일반 vs 간이", async () => {
  const y = await call("/v1/tax/kr/sme-youth-reduction", { salary: 36000000, ageAtContract: 29, start: "2026-03" });
  assert.equal(y.status, 200);
  assert.equal(y.body.result.ageOk, true);
  assert.equal(y.body.result.endMonth, "2031-03");
  assert.equal((await call("/v1/tax/kr/sme-youth-reduction", { salary: 36000000, ageAtContract: 29, start: "2026-13" })).status, 400);
  const u = await call("/v1/tax/kr/yellow-umbrella", { kind: "business", income: 50000000, paid: 6000000 });
  assert.equal(u.body.result.deduction, 5000000);
  const v = await call("/v1/tax/kr/vat-type-compare", { sector: "retail", sales: 100000000, purchases: 50000000 });
  assert.equal(v.body.result.simple, 1250000);
  assert.equal(v.body.result.better, "simple");
});

test("업무용 승용차·해외주식 vs ETF", async () => {
  const c = await call("/v1/tax/kr/business-car-expense", { ownership: "own", amount: 60000000, otherCosts: 8000000, logbook: false });
  assert.equal(c.status, 200);
  assert.equal(c.body.result.deductible, 14000000);
  assert.equal(c.body.result.carriedOver, 1000000);
  const o = await call("/v1/tax/kr/overseas-stock-vs-etf", { gain: 10000000 });
  assert.equal(o.body.result.etf, 1540000);
  assert.equal(o.body.result.breakEven, 8333334);
  assert.equal((await call("/v1/tax/kr/overseas-stock-vs-etf", { gain: -1 })).status, 400);
});

test("오피스텔·입주권 vs 분양권·상속주택 평가·신고기한", async () => {
  const o = await call("/v1/tax/kr/officetel-house-count", { price: 250000000, acquired: "2023-05-01", residentialUse: true, areaM2: 30, metro: true, firstSaleNew: false, otherHouses: 1, nextHomePrice: 800000000, nextRegulated: true });
  assert.equal(o.status, 200);
  assert.equal(o.body.result.officetelTax, 11500000);
  assert.equal(o.body.result.acquisitionCount, true);
  assert.equal((await call("/v1/tax/kr/officetel-house-count", { price: 1, acquired: "x", residentialUse: true, otherHouses: 0 })).status, 400);
  const t = await call("/v1/tax/kr/ticket-vs-presale", { kind: "ticket", gain: 300000000, holdYears: 8, original: true, preApprovalGain: 150000000, yearsToApproval: 6 });
  assert.equal(t.body.result.longTerm, 18000000);
  const v = await call("/v1/tax/kr/inherited-house-valuation", { official: 300000000, appraisal: 450000000, otherEstate: 0, spouse: false, salePrice: 500000000, yearsAfter: 1 });
  assert.equal(v.body.result.better, "appraisal");
  const f = await call("/v1/tax/kr/inheritance-gift-filing-deadline", { kind: "inheritance", date: "2026-03-15", tax: 100000000, lateDays: 20 });
  assert.equal(f.body.result.filingDue, "2026-09-30");
  assert.equal(f.body.result.extra, 13440000);
});

test("청년월세·정책 주거대출", async () => {
  const y = await call("/v1/benefits/kr/youth-rent-support", { age: 27, livesApart: true, ownsHome: false, youthIncome: 1400000, youthAssets: 30000000, parentIncome: 5000000, parentHousehold: 3, parentAssets: 300000000, deposit: 10000000, rent: 550000 });
  assert.equal(y.status, 200);
  assert.equal(y.body.result.total, 4800000);
  const l = await call("/v1/benefits/kr/policy-housing-loans", { purpose: "jeonse", age: 28, income: 40000000, netAssets: 50000000, newlywed: false, children: 0, newbornWithin2y: false, firstTimeBuyer: true, metro: true, amount: 200000000, areaM2: 40 });
  assert.equal(l.body.result.best, "youthBeotimmok");
  assert.equal((await call("/v1/benefits/kr/policy-housing-loans", { purpose: "rent" })).status, 400);
});

test("청약 특별공급", async () => {
  const s = await call("/v1/benefits/kr/special-supply", { sector: "private", householdSize: 3, monthlyIncome: 13000000, dualIncome: true, realEstate: 0, noHome: true, neverOwned: true, marriedYears: 2, childUnder2: false, minorChildren: 1, taxPaid5y: true, elderParent3y: false });
  assert.equal(s.status, 200);
  assert.equal(s.body.result.results.find((o) => o.type === "newlywed").tier, "lottery");
  assert.equal((await call("/v1/benefits/kr/special-supply", { sector: "x" })).status, 400);
});

test("월세 세액공제: 산출세액을 안 주면 실제 덜 내는 세금도 줘요 (2026-12-25)", async () => {
  const low = await call("/v1/tax/kr/monthly-rent-credit", { income: 18000000, incomeType: "wage", monthlyRent: 500000, months: 12 });
  assert.equal(low.body.result.total, 1122000);
  assert.equal(low.body.result.actualSaving.total, 85541);
  assert.equal(low.body.result.actualSaving.limitedByTax, true);
  const high = await call("/v1/tax/kr/monthly-rent-credit", { income: 45000000, incomeType: "wage", monthlyRent: 500000, months: 12 });
  assert.equal(high.body.result.actualSaving.total, 1122000);
  const own = await call("/v1/tax/kr/monthly-rent-credit", { income: 18000000, incomeType: "wage", monthlyRent: 500000, months: 12, taxBeforeCredit: 50000 });
  assert.equal(own.body.result.actualSaving, undefined);
  const comp = await call("/v1/tax/kr/monthly-rent-credit", { income: 18000000, incomeType: "comprehensive", monthlyRent: 500000, months: 12 });
  assert.equal(comp.body.result.actualSaving, undefined);
  const m = await call("/v1/lease/kr/rent-move-flow", { deposit: 10000000, monthlyRent: 500000, salary: 25000000, age: 40, rentCreditEligible: true, livesApart: true, youthAssets: 5000000 });
  assert.equal(m.status, 200);
  assert.equal(m.body.result.oneTime, 264000);
  assert.equal(m.body.result.rentCredit.actual, 252387);
  assert.equal(m.body.result.youth.state, "no");
  assert.equal(m.body.result.report.required, true);
  assert.ok(m.body.page.includes("monthly-rent-move-flow"));
  // 2026-12-30: rent paid from 2027 uses the 14M limit; must equal the single-credit tool with the same year.
  const high27 = { deposit: 10000000, monthlyRent: 1100000, salary: 50000000, age: 40, rentCreditEligible: true, livesApart: true, youthAssets: 5000000 };
  const y26 = await call("/v1/lease/kr/rent-move-flow", high27);
  const y27 = await call("/v1/lease/kr/rent-move-flow", { ...high27, year: 2027 });
  const one27 = await call("/v1/tax/kr/monthly-rent-credit", { income: 50000000, incomeType: "wage", monthlyRent: 1100000, months: 12, year: 2027 });
  assert.ok(y27.body.result.rentCredit.actual > y26.body.result.rentCredit.actual);
  assert.equal(y27.body.result.rentCredit.actual, one27.body.result.actualSaving.total);
  assert.equal((await call("/v1/lease/kr/rent-move-flow", { deposit: 1, monthlyRent: 1 })).status, 400);
});

test("자동차세 연납: 2027년 1월 마감 2월 1일, 6월·9월은 2기분 세액 기준", async () => {
  const c = await call("/v1/tax/kr/car-tax", { engineCc: 1998, registeredYear: 2026, taxYear: 2027 });
  assert.equal(c.status, 200);
  assert.equal(c.body.result.total, 519480);
  assert.deepEqual(c.body.result.prepay.map((p) => p.carTaxCredit), [18280, 15050, 9990, 4990]);
  assert.equal(c.body.result.prepay[0].closes, "2027-02-01");
  assert.equal(c.body.result.prepay[0].totalIfPrepaid, 495710);
  const e = await call("/v1/tax/kr/car-tax", { fuel: "electric", registeredYear: 2024, taxYear: 2027 });
  assert.equal(e.body.result.total, 130000);
  assert.deepEqual(e.body.result.prepay.map((p) => [p.month, p.automatic]), [[1, false], [3, false], [6, true]]);
  assert.equal((await call("/v1/tax/kr/car-tax", { registeredYear: 2024 })).status, 400);
  assert.equal((await call("/v1/tax/kr/car-tax", { engineCc: 1998, registeredYear: 2027, taxYear: 2027 })).status, 400);
});
