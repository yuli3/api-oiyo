import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.mjs";
import { TOOLS_SPEC, TOOL_ENDPOINTS } from "../src/modules/tools-spec.mjs";
import { OPENAPI_SPEC } from "../src/modules/openapi.mjs";
import { SOURCE_PAGES, mcpMedium, sourcePageUrl } from "../src/modules/source-pages.mjs";

const fixtures = {
  find_oiyo_tools: { question: "퇴직금이랑 실업급여 얼마 받아요?" },
  list_kr_life_themes: { query: "노후 대비" },
  get_kr_public_jobs_guide: { region: "서울", keyword: "AI" },
  get_kr_minimum_wage: { year: 2027 },
  get_kr_holidays: { year: 2026 },
  check_kr_business_day: { date: "2026-10-16" },
  calculate_saju_astrology: { year: 1990, month: 5, day: 15, hour: 14 },
  get_zodiac_daily_fortune: { birthDate: "1990-05-12", date: "2026-12-25" },
  calculate_unemployment_benefits: { wage: 3000000, age: "under", period: "p3" },
  calculate_weekly_allowance: { hourlyWage: 10320, hours: 20, tax: "none", employedWholeWeek: true, completedScheduledDays: true },
  calculate_overtime_pay: { hourlyWage: 10320, overtimeHours: 2 },
  calculate_net_salary: { salary: 3500000 },
  calculate_severance_pay: { startDate: "2024-01-01", endDate: "2026-01-01", threeMonthSalary: 9000000 },
  calculate_annual_leave: { yearsOfService: 2 },
  calculate_military_service: { enlistmentDate: "2026-03-01", currentDate: "2026-10-16", branch: "army" },
  calculate_gas_bill: { usageM3: 50 },
  convert_units: { value: 1, from: "m", to: "cm" },
  calculate_cagr: { initialValue: 100, finalValue: 200, years: 5 },
  calculate_compound_interest: { principal: 1000000, rate: 5, years: 10 },
  calculate_health_insurance: { businessIncome: 30000000 },
  diagnose_hug_guarantee: { officialPrice: 300000000, jeonseDeposit: 200000000 },
  calculate_capital_gains_tax: { transferPrice: 500000000, acquisitionPrice: 400000000 },
  compare_vat_tax: { revenue: 50000000 },
  calculate_inheritance_gift_tax: { assetValue: 100000000, mode: "gift", relationship: "child_adult" },
  calculate_loan_refinance: { loanBalance: 200000000, currentRate: 4.8, newRate: 3.9 },
  calculate_card_tax_deduction: { annualSalary: 50000000 },
  calculate_kr_year_end_settlement: { salary: 50000000, persons: 1, withheld: 2000000 },
  calculate_kr_freelancer_income_tax: { revenue: 30000000 },
  calculate_kr_acquisition_tax: { price: 700000000 },
  calculate_kr_property_tax: { officialPrice: 500000000 },
  value_kr_unlisted_shares: { sharesOutstanding: 100000, netIncome1: 600000000, netIncome2: 500000000, netIncome3: 400000000, netAssets: 3000000000, heldShares: 60000 },
  calculate_kr_family_business_deduction: { businessValue: 10000000000, years: 15, size: "sme" },
  calculate_kr_incorporation_conversion: { realEstateMarket: 1000000000, realEstateCost: 400000000, holdYears: 10 },
  calculate_dcf_valuation: { revenue0: 10000000000, growth: 0.1, ebitMargin: 0.12, terminalGrowth: 0.02, shares: 1000000, wacc: 0.1 },
  evaluate_decision_tree: { question: "신규 매장?", options: [{ label: "열기", successProb: 0.4, ifSuccess: 500, ifFail: -100, cost: 50 }, { label: "보류", successProb: 1, ifSuccess: 60, ifFail: 60 }] },
  schedule_critical_path: { tasks: [{ id: "a", name: "기획", duration: 3 }, { id: "b", name: "개발", duration: 10, deps: ["a"], optimistic: 7, pessimistic: 16 }], deadline: 14, startDate: "2026-11-16", workdaysOnly: true },
  analyze_swot: { items: [{ kind: "S", text: "충성 고객", impact: 5, weight: 0.6, rating: 4 }, { kind: "T", text: "대기업 진입", impact: 4, weight: 1, rating: 2 }] },
  classify_bcg_portfolio: { units: [{ name: "매장", revenue: 3000, marketGrowth: 0.02, share: 0.18, rivalShare: 0.12 }, { name: "구독", revenue: 400, marketGrowth: 0.25, share: 0.02, rivalShare: 0.1 }] },
  map_brand_positioning: { brands: [{ name: "우리", x: -2, y: 4, ours: true }, { name: "A사", x: 7, y: 7 }, { name: "B사", x: -6, y: -5 }], idealX: 3, idealY: 6 },
  calculate_unit_economics_runway: { arpu: 50000, grossMargin: 0.7, monthlyChurn: 0.04, cac: 300000, cash: 300000000, revenue: 20000000, revenueGrowth: 0.06, expenses: 45000000, expenseGrowth: 0.01 },
  rank_priorities: { method: "weighted", criteria: [{ name: "비용", weight: 2 }, { name: "속도", weight: 1 }], options: [{ name: "X", scores: [5, 1] }, { name: "Y", scores: [2, 4] }] },
  get_kr_business_tax_calendar: { year: 2026, entity: "corp", vat: "general", employer: true, from: "2026-11-15", stage: "hire" },
  plan_kr_small_business_month: { month: "2026-12", entity: "indiv", vat: "general", employer: true, payday: 25, hires: ["2026-11-17"], today: "2026-11-20" },
  plan_campaign_supply: { demand: [100, 100, 300, 300, 100], openingStock: 100, capacityPerWeek: 150, leadTimeWeeks: 1 },
  evaluate_influencer_deal: { fee: 3000000, views: 200000, clickRate: 0.02, conversionRate: 0.05, aov: 30000, grossMargin: 0.7, payee: "freelancer" },
  plan_quality_recovery: { lots: [{ id: "L1", units: 1000, defectRate: 0.1, shippedRatio: 0.5 }], recallCostPerUnit: 500, remakeCostPerUnit: 2000, goodStock: 600, customers: [{ name: "A", demand: 600, priority: 2, penaltyPerUnit: 1000 }, { name: "B", demand: 400, priority: 1, penaltyPerUnit: 200 }] },
  compare_alternative_materials: { currentPrice: 1000, annualVolume: 100000, candidates: [{ name: "X", unitPrice: 900, quality: 4, supply: 3, testWeeks: 6, testCost: 5000000 }, { name: "Y", unitPrice: 800, quality: 2, supply: 2, testWeeks: 12, testCost: 8000000, needsFiling: true }], weights: { cost: 1, quality: 1, supply: 1, speed: 1 } },
  check_big_order_capacity: { capacity: 1000, existing: [{ name: "핵심", qty: 500, price: 100, unitCost: 60, penaltyPerUnit: 100, locked: true }, { name: "일반", qty: 300, price: 80, unitCost: 60, penaltyPerUnit: 5 }], newOrder: { name: "대형", qty: 500, price: 110, unitCost: 60 } },
  analyze_market_test: { baseline: 0.05, lift: 0.2, convA: 100, nA: 2000, convB: 140, nB: 2000 },
  check_sales_rebates: { tiers: [{ from: 0, rate: 0.01 }, { from: 100000000, rate: 0.03 }], partners: [{ name: "D1", sales: 60000000, group: "G", related: true, paid: 1800000 }, { name: "E", sales: 80000000, paid: 800000 }], aggregateGroups: false, armsLengthCheck: true },
  evaluate_acquisition: { price: 10000, targetNetIncome: 1000, acquirerNetIncome: 5000, acquirerShares: 1000, sharePrice: 50, stockPortion: 1, debtRate: 0.05, taxRate: 0.2, synergy: 0, rampYears: 1, integrationCost: 0, years: 12 },
  calculate_kr_work_child_incentive: { household: "oneEarner", income: 20000000, assets: 100000000, children: 1 },
  calculate_kr_maternity_leave_pay: { monthlyWage: 3000000, priorityFirm: true, kind: "single" },
  calculate_kr_wage_guarantee: { kind: "simpleRetired", age: 40, monthlyWage: 3000000, unpaidMonths: 3, unpaidSeverance: 9000000, serviceYears: 3 },
  calculate_kr_injury_leave_pay: { avgDailyWage: 150000, days: 30 },
  calculate_kr_monthly_rent_credit: { income: 50000000, incomeType: "wage", monthlyRent: 600000, months: 12 },
  plan_kr_rent_move: { deposit: 10000000, monthlyRent: 500000, salary: 25000000, age: 27, rentCreditEligible: true, livesApart: true, youthAssets: 5000000 },
  compare_kr_retirement_pension: { monthlyWage: 4000000, yearsServed: 5, yearsLeft: 20, wageGrowth: 0.03, dcReturn: 0.04 },
  calculate_kr_ordinary_wage: { basePay: 2500000, fixedAllowances: 300000, bonusAnnual: 6000000, bonusConditional: true, overtime: 20, night: 0, holiday: 0 },
  check_kr_fixed_overtime_pay: { basePay: 2508000, fixedOtPay: 300000, overtime: 30, night: 0, holiday: 0 },
  calculate_kr_comprehensive_real_estate_tax: { prices: [1500000000], oneHouse: true },
  calculate_kr_long_term_care_copay: { grade: "3", kind: "home", reduction: "none" },
  check_kr_dependent_deduction: { salary: 50000000, married: true, people: [{ relation: "spouse", birthYear: 1990 }, { relation: "parent", birthYear: 1950 }] },
  calculate_kr_stock_major_shareholder_tax: { market: "kospi", heldValue: 6000000000, gain: 500000000, overOneYear: true },
  calculate_kr_car_tax: { engineCc: 1998, registeredYear: 2024, taxYear: 2027 },
  calculate_kr_dismissal_notice_pay: { monthlyOrdinaryWage: 2090000, noticeDays: 10, tenureMonths: 12 },
  calculate_kr_shutdown_allowance: { threeMonthWages: 9200000, monthlyOrdinaryWage: 3650000, shutdownDays: 10 },
  calculate_kr_reduced_hours_childcare_pay: { monthlyOrdinaryWage: 3000000, afterHours: 20 },
  check_kr_probation_minimum_wage: { hourlyWage: 9300, contractMonths: 0, monthsIntoProbation: 1, simpleLabor: false },
  plan_kr_annual_leave_promotion: { kind: "annual", periodEnd: "2026-12-31" },
  check_kr_voluntary_quit_unemployment: { reasons: ["unpaidWages"], months: 2, insuredDays: 200 },
  check_kr_subcontract_direct_payment: { cause: "twoMissed", missedInstallments: 2, requested: true, workValue: 50000000, receivedFromPrime: 10000000, ownerUnpaidToPrime: 30000000, daysSinceDelivery: 125 },
  check_kr_family_loan_interest: { principal: 300000000, rate: 0 },
  check_kr_parent_house_free_use: { propertyValue: 1500000000 },
  check_kr_family_low_price_sale: { marketValue: 1100000000, price: 700000000 },
  check_kr_commercial_rent_increase: { region: "seoul", deposit: 100000000, monthlyRent: 5000000, newDeposit: 100000000, newMonthlyRent: 5300000, monthsSinceLast: 24 },
  calculate_kr_sme_youth_tax_reduction: { salary: 36000000, ageAtContract: 29, start: "2026-03" },
  calculate_kr_yellow_umbrella_deduction: { kind: "business", income: 35000000, paid: 6000000 },
  compare_kr_general_vs_simplified_vat: { sector: "retail", sales: 100000000, purchases: 50000000 },
  calculate_kr_business_car_expense: { ownership: "own", amount: 60000000, otherCosts: 8000000, logbook: false },
  compare_kr_overseas_stock_vs_etf_tax: { gain: 10000000 },
  check_kr_officetel_house_count: { price: 250000000, acquired: "2023-05-01", residentialUse: true, otherHouses: 1, nextHomePrice: 800000000, nextRegulated: true },
  compare_kr_ticket_vs_presale_tax: { kind: "presale", gain: 100000000, holdYears: 1.5 },
  compare_kr_inherited_house_valuation: { official: 600000000, appraisal: 900000000, otherEstate: 200000000, spouse: false, salePrice: 1000000000, yearsAfter: 1 },
  plan_kr_after_death_tasks: { deathDate: "2026-03-10", realEstate: true, today: "2026-05-01" },
  plan_kr_inheritance_gift_filing_deadline: { kind: "gift", date: "2026-11-16", tax: 10000000 },
  check_kr_youth_rent_support: { age: 27, livesApart: true, ownsHome: false, youthIncome: 1400000, youthAssets: 30000000, parentIncome: 5000000, parentAssets: 300000000, deposit: 10000000, rent: 550000 },
  check_kr_special_supply: { sector: "private", householdSize: 3, monthlyIncome: 9000000, dualIncome: true, realEstate: 0, noHome: true, neverOwned: true, marriedYears: 2, childUnder2: false, minorChildren: 1, taxPaid5y: true, elderParent3y: false },
  find_kr_policy_housing_loans: { purpose: "jeonse", age: 28, income: 40000000, netAssets: 50000000, newlywed: false, children: 0, newbornWithin2y: false, firstTimeBuyer: true, metro: true, amount: 200000000 },
  get_kr_professional_scope: { domain: "labor" },
  get_kr_tax_brief: { profile_code: "OB1-IG-E-P25", today: "2027-01-18" },
  build_kr_tax_case_file: { case_file: { format: "oiyo-tax-case/1", id: "case-1", topic: "tax-estate" }, answers: { kind: "inherit", eventDate: "2026-10-05" }, today: "2026-12-23" },
  start_kr_law_intake: { situation: "회사에서 문자로 해고 통보를 받았어요", answers: { size: "5plus", dismissDate: "2026-10-30" }, today: "2026-11-16" },
  search_kr_statutes: { query: "경정청구" },
  calculate_kr_fine_reduction: { fine: 500000, noticeDate: "2026-11-02", when: "early" },
  calculate_kr_import_duty: { price: 1000, freight: 50, fx: 1400, baseRate: 0.13, ftaRate: 0, hasOrigin: true },
  simulate_ifrs17_csm: { premium: 1000000, years: 10, claims: 600000, rate: 0.03 },
  calculate_kics_ratio: { available: 300e9, life: 100e9, market: 100e9 },
  calculate_insurance_claim_payout: { kind: "fault", damage: 10000000, fault: 0.3 },
  analyze_journal_entries: { entries: [{ date: "2026-03-07", account: "여비", amount: 4980000 }], approvalLimit: 5000000 },
  check_kr_privacy_breach_policy: { knownAt: "2026-11-20T09:00", affected: 1500 },
  calculate_kr_simplified_withholding_tax: { pay: 3510000, family: 4, children: 2 },
  calculate_kr_join_leave_month_insurance: { join: "2026-03-15", leave: "2026-06-10", monthlyPay: 3000000 },
  estimate_kr_midyear_leaver_settlement: { salaryToDate: 24000000, withheld: 600000, extra: { persons: 3 } },
  calculate_kr_corporate_tax: { size: "sme", profit: 500000000, revenue: 10000000000, entertainment: 50000000 },
  calculate_kr_tax_penalty: { kind: "none", tax: 10000000, due: "2026-05-31", filed: "2026-06-20", today: "2026-06-20" },
  find_kr_appeal_deadlines: { from: "2026-11-02", domain: "tax", today: "2026-11-20" },
  calculate_kr_inheritance_reserve: { spouse: true, children: 2, estate: 1000000000, gifts: { child1: 300000000 }, bequests: { child1: 500000000 }, death: "2026-06-01" },
  simulate_kr_auction_distribution: { sale: 300000000, cost: 3000000, region: "seoul", baseDate: "2024-01-10", tenants: [{ label: "A", deposit: 50000000, date: "2024-03-01" }], claims: [{ label: "은행", amount: 200000000, date: "2024-01-10", kind: "mortgage" }], today: "2026-11-21" },
  calculate_kr_customs_practice: { mode: "travel", totalUsd: 1500, fx: 1400, selfReport: true },
  check_kr_workforce: { mode: "count", daily: [5, 6, 4, 5, 5, 3, 6, 5, 5, 4] },
  build_accounting_schedule: { mode: "depreciation", cost: 10000000, residual: 0, years: 5, method: "declining", firstMonths: 6 },
  calculate_kr_license_points: { mode: "status", events: [{ date: "2026-03-01", violation: "speed40" }, { date: "2026-08-01", violation: "signal", schoolZone: true }], asOf: "2026-11-21" },
  estimate_kr_appraisal_compensation: { mode: "land", officialPrice: 2000000, area: 100, landChange: 0.03, individual: 0.95 },
  plan_kr_ip_deadlines: { kind: "patent", filed: "2026-03-02", disclosed: "2025-12-01", today: "2026-11-21" },
  calculate_kr_vat_credits: { mode: "deemed", type: "restaurant-individual", purchases: 60000000, taxBase: 150000000 },
  check_kr_franchise_contract: { infoGiven: "2026-11-01", signed: "2026-11-10", currentEnd: "2027-12-31", firstStart: "2020-01-01" },
  check_kr_apartment_management: { households: 200, elevator: true, useApproval: "2022-05-10", handover: "2022-06-01", today: "2026-11-21" },
  calculate_kr_deferred_tax: { items: [{ label: "퇴직급여충당부채", amount: 100000000 }, { label: "일시상각충당금", amount: -40000000 }], rate: 0.209, openingNet: 5000000, currentTax: 30000000 },
  plan_kr_audit_materiality_sample: { benchmark: "pretax", base: 1000000000, population: 5000000000, tolerableRate: 0.05 },
  calculate_kr_injury_disability_benefit: { grade: 7, avgWage: 150000, healed: "2026-10-01" },
  check_kr_court_deposit: { amount: 30000000, deposited: "2025-03-02", withdrawn: "2026-11-20", ground: "refused" },
  estimate_kr_self_registration_cost: { price: 500000000, standardPrice: 350000000, metro: true, houses: 1, method: "efile" },
  calculate_kr_f27_points: { age: 31, degree: "master", korean: 4, income: 45000000 },
  check_kr_withholding_statement: { kind: "annual-wage", year: 2026, amount: 100000000, submitted: "2027-04-20" },
  calculate_kr_student_loan_repayment: { incomeType: "salary", amount: 40000000, loan: "undergrad" },
  check_kr_serious_accident: { deaths: 1, headcount: 30, date: "2026-11-02" },
  calculate_kr_accident_report_deadline: { date: "2026-11-10", lostDays3: true, today: "2026-11-21" },
  calculate_kr_safety_education_hours: { job: "other", hire: "regular", workers: 10, supervisors: 1 },
  check_kr_safety_staffing: { sector: "mfg-heavy", headcount: 120 },
  get_jp_tax_calendar: { year: 2027, prepaid: true, today: "2027-03-01" },
  calculate_jp_blue_return_deduction: { income: 5000000, otherDeductions: 600000 },
  check_jp_consumption_tax: { year: 2027, baseSales: 8000000, invoice: true, wasExempt: true, sales: 8000000, type: 5 },
  calculate_jp_penalty_tax: { kind: "none", stage: "audit", tax: 1000000 },
  calculate_jp_appeal_deadlines: { noticed: "2026-11-30" },
  calculate_jp_depreciation: { cost: 1200000, life: 4, acquired: "2026-10-15" },
  get_us_tax_calendar: { taxYear: 2026, selfEmployed: true, today: "2027-03-01" },
  calculate_us_self_employment_tax: { net: 80000, filing: "single" },
  calculate_us_estimated_tax: { priorTax: 10000, priorAgi: 100000, currentTax: 20000 },
  calculate_us_irs_penalty: { tax: 2000, due: "2027-04-15", filed: "2027-07-01", paid: "2027-07-01" },
  calculate_us_tax_appeal_deadlines: { notice: "2027-05-03" },
  calculate_us_depreciation: { cost: 10000, life: 5, placed: "2026-05-01", bonus: false },
  get_fr_tax_calendar: { year: 2027, is: true, cfe: true, tva: "simplifie", today: "2027-03-01" },
  calculate_fr_micro_entrepreneur: { activity: "services", ca: 50000, rfr: 20000, vl: true },
  check_fr_vat_franchise: { activity: "services", caPrev: 30000, ca: 42000 },
  calculate_fr_tax_penalty: { tax: 10000, fault: "retard", months: 3 },
  calculate_fr_claim_deadline: { eventYear: 2026 },
  calculate_fr_depreciation: { cost: 10000, life: 5, start: "2026-04-10", method: "degressif" },
  get_es_tax_calendar: { year: 2026, iva: true, pago: "130", sociedad: true, today: "2026-11-21" },
  calculate_es_autonomo_quota: { netMonthly: 2000, ingresos: 40000, gastos: 10000 },
  calculate_es_vat: { base: 1000, tipo: 21, recargo: true },
  calculate_es_late_filing_surcharge: { cuota: 2000, due: "2026-04-20", filed: "2026-07-21" },
  calculate_es_tax_sanction: { base: 10000, gravedad: "grave", acuerdo: "conformidad" },
  calculate_es_appeal_deadlines: { notificacion: "2026-01-31", finPlazoVoluntario: "2026-06-30" },
  calculate_es_depreciation: { elemento: "equipos-informaticos", coste: 2000, inicio: "2026-07-02" },
  get_cn_tax_calendar: { year: 2026, vat: "quarter", business: "month", today: "2026-11-21" },
  calculate_cn_business_income_tax: { taxable: 100000 },
  calculate_cn_comprehensive_income_tax: { income: 96000 },
  calculate_cn_small_profit_cit: { taxable: 1000000, employees: 20, assets: 3000000 },
  check_cn_small_scale_vat: { sales: 310000, period: "quarter" },
  calculate_cn_late_payment_surcharge: { tax: 10000, due: "2026-05-22", paid: "2026-06-21" },
  calculate_cn_tax_appeal_deadlines: { known: "2026-03-02", kind: "penalty" },
  calculate_cn_depreciation: { category: "electronics", cost: 30000, start: "2026-03-10" },
  get_uk_tax_calendar: { taxYear: 2025, mtd: true, companyYearEnd: "2026-03-31", today: "2026-11-21" },
  calculate_uk_self_employed_tax: { profit: 40000 },
  check_uk_vat_registration: { last12: 91000 },
  calculate_uk_sa_penalty: { tax: 2000, taxYear: 2024, filed: "2026-08-15", paid: "2026-03-15" },
  calculate_uk_late_payment_interest: { amount: 10000, from: "2026-01-31", to: "2026-03-15" },
  calculate_uk_tax_appeal_deadlines: { decision: "2026-11-21", taxYear: 2022 },
  calculate_uk_capital_allowances: { cost: 50000, pool: "main", company: true, date: "2026-06-01" },
  get_tw_tax_calendar: { year: 2026, company: true, today: "2026-11-21" },
  calculate_tw_income_tax: { year: 2025, salary: 1000000 },
  check_tw_business_tax: { serviceSales: 50000 },
  calculate_tw_late_fee: { tax: 100000, due: "2026-06-01", paid: "2026-06-04" },
  calculate_tw_tax_appeal_deadlines: { paymentPeriodEnd: "2026-06-10", paid: "2026-06-01" },
  calculate_tw_depreciation: { category: "computer", cost: 90000, start: "2026-10-05" },
  calculate_jp_labor_exit: { start: "2018-04-01", end: "2026-10-31", age: 40, insuredYears: 8, reason: "dismissal", dailyAverageWage: 12000, noticeDays: 10 },
  calculate_uk_labor_exit: { start: "2016-01-04", end: "2026-10-30", age: 45, weeklyPay: 800, incident: "2026-10-30" },
  check_us_labor_rights: { state: "CA", hourlyWage: 20, weeklyHours: 45, incident: "2026-10-01", employees: 150, layoffAtSite: 60, fired: true },
  calculate_fr_labor_exit: { start: "2016-03-01", end: "2026-09-30", monthlyReference: 3000 },
  calculate_es_labor_exit: { start: "2015-01-01", end: "2026-10-31", annualSalary: 30000, type: "improcedente", contributedDays: 2000 },
  calculate_cn_labor_exit: { start: "2018-03-01", end: "2026-10-31", monthlyWage: 12000, insuredYears: 8 },
  calculate_tw_labor_exit: { start: "2016-01-01", end: "2026-10-31", averageMonthlyWage: 50000, system: "new", insuredMonthlyWage: 45800 },
  check_jp_rental_deposit_notice: { rent: 80000, deposit: 160000, lease: "ordinary", noticeDate: "2026-12-01" },
  check_uk_tenancy_deposit_notice: { monthlyRent: 1300, deposit: 1600, received: "2026-11-01" },
  check_us_security_deposit_notice: { state: "CA", rent: 2000, deposit: 4000, moveOut: "2026-12-31", monthsLived: 14, region: "la" },
  check_fr_deposit_notice_irl: { lease: "vide", rentHC: 800, deposit: 800, keysReturned: "2026-12-01", sameInventory: true },
  check_es_fianza_preaviso: { rent: 1000, fianza: 1000, extraGuarantee: 0, company: false },
  check_cn_rental_contract_deposit: { termMonths: 12, written: true, deposit: 6000, rent: 3000 },
  check_tw_rental_deposit_termination: { rent: 20000, deposit: 50000 },
  start_world_law_intake: { country: "JP", question: "退去したのに敷金が返ってきません" },
  get_world_professional_scope: { country: "JP", task: "taxFiling" },
  get_kr_reference_values: { group: "wage" },
  visit_practice_office: { country: "KR", room: "plan", lang: "ko" },
  find_kr_life_desk: { question: "다음 달에 퇴사해요" },
  prepare_kr_expert_visit: { question: "종합소득세 신고를 맡겨야 할까요" },
  draft_kr_property_contract: { kind: "sale", propertyType: "apartment", contractDate: "2027-01-04", property: { address: "서울", buildingArea: 84.97 }, money: { total: 800000000, down: 80000000, balanceDate: "2027-03-31" }, seller: { name: "김매도", address: "서울" }, buyer: { name: "이매수", address: "경기" }, clauses: ["s-mortgage"], listClauses: true },
  draft_kr_demand_letter: { type: "loan", sender: "홍길동", receiver: "김철수", amount: 3000000, since: "2026-03-02", dueDate: "2026-12-15" },
  draft_kr_consult_memo: { situation: "퇴사했는데 월급을 못 받았어요", events: [{ date: "2026-10-31", what: "퇴사" }], questions: ["진정은 어디에"] },
  check_kr_household_finance: { monthlyNet: 3000000, monthlySpend: 1800000, monthlySaving: 400000, monthlyDebtPay: 500000, monthlyInsurance: 200000, emergencyFund: 3000000 },
  estimate_kr_national_pension: { startYear: 2010, endYear: 2040, monthlyIncome: 3000000 },
  plan_kr_quit: { monthlyWage: 3000000, years: 5, insuredYears: 5, involuntary: true },
  plan_kr_quit_calendar: { start: "2023-01-01", last: "2026-12-31", monthlyWage: 3500000, involuntary: true },
  plan_kr_youth_benefits: { age: 27, salary: 30000000, smeYouth: true, monthlyRent: 500000, rentEligible: true, livesApart: true, savingsMonthly: 500000 },
  plan_kr_baby_first_year: { birthDate: "2027-03-15", birthOrder: 1, momWage: 3000000, momLeaveMonths: 12, dadWage: 3500000, dadLeaveMonths: 6, dadLeaveStartMonth: 3, spouseLeave: true, taxSalary: 42000000 },
  calculate_jp_furusato_limit: { residentIncomeLevy: 200000, incomeTaxRatePct: 10 },
  check_uk_marriage_allowance: { lowerIncome: 9000, higherIncome: 32000, married: true },
  calculate_us_california_income_tax: { taxableIncome: 90000, filing: "single" },
  check_jp_cooling_off: { kind: "visit", documentReceived: "2026-11-20" },
  check_uk_cancellation_period: { kind: "goods", delivered: "2026-11-03" },
  check_fr_retractation: { kind: "biens", delivered: "2026-11-07" },
  check_es_desistimiento: { kind: "bienes", delivered: "2026-11-01" },
  check_cn_7day_return: { online: true, signedFor: "2026-11-11" },
  check_tw_7day_cancellation: { channel: "mail", received: "2026-11-10" },
  check_us_cooling_off: { place: "home", price: 500, saleDate: "2026-11-20" },
  calculate_jp_inheritance_gift_tax: { kind: "inheritance", estate: 100000000, heirs: 2, death: "2026-01-15" },
  calculate_uk_inheritance_tax: { estate: 600000, homeToDescendants: true, homeValue: 300000, death: "2026-03-10" },
  check_us_estate_gift_exclusion: { estate: 16000000, death: "2026-02-28" },
  calculate_fr_droits_succession: { part: 200000, relation: "enfant", death: "2026-05-31" },
  check_tw_estate_tax_deadline: { death: "2026-01-15" },
  check_jp_limitation_small_claims: { claim: "general", knew: "2022-04-01", couldExercise: "2022-04-01", amount: 300000 },
  check_uk_limitation_small_claims: { claim: "contract", accrued: "2021-06-01", amount: 2500 },
  check_ca_limitation_small_claims: { claim: "writtenContract", start: "2023-05-01", amount: 5000 },
  check_fr_prescription: { claim: "general", start: "2022-01-15", amount: 3000 },
  check_tw_limitation_small_claims: { claim: "shortTwoYear", start: "2025-03-01", amount: 80000 },
  check_cn_small_claims: { amount: 50000, provincialAverageWage: 120000 },
  calculate_jp_employer_cost: { monthly: 300000, age: 30 },
  calculate_uk_employer_cost: { annual: 30000, employees: 4, allowance: true },
  calculate_us_employer_cost: { annual: 100000 },
  calculate_es_employer_cost: { monthly: 2000, group: 4 },
  check_jp_company_calendar: { yearEnd: "2026-03-31", consumptionTax: true },
  check_uk_company_calendar: { yearEnd: "2026-03-31" },
  check_us_company_calendar: { yearEnd: "2026-12-31", entity: "ccorp" },
  check_fr_company_calendar: { yearEnd: "2025-12-31" },
  check_fr_einvoicing: { size: "pme" },
  calculate_jp_invoice_transition: { purchaseDate: "2026-11-22", taxAmount: 10000 },
  check_es_verifactu: { sociedades: false },
  check_us_residency: { current: 120, prior1: 120, prior2: 120 },
  check_uk_residency: { days: 100, residentInPrior3: true, ties: 2 },
  check_es_residency: { days: 200 },
  check_tw_residency: { days: 40, householdRegistration: true },
  check_jp_residency: { domicileInJapan: true },
  check_fr_residency: { foyerInFrance: true },
  calculate_de_income_tax: { zvE: 50000 },
  calculate_de_notice_period: { noticeDate: "2026-11-20", startDate: "2020-01-01", by: "employer" },
  check_de_minimum_wage: { date: "2026-11-22", hourly: 13 },
  check_de_einvoicing: { turnover2026: 500000 },
  calculate_sg_cpf: { monthlyWage: 5000, age: 30 },
  check_jp_withholding: { type: "royalty", amount: 1000 },
  check_us_withholding: { type: "royalty", amount: 1000 },
  check_fr_withholding: { type: "royalty", amount: 1000 },
  check_es_withholding: { type: "royalty", amount: 1000 },
  check_tw_withholding: { type: "royalty", amount: 1000 },
  check_de_withholding: { type: "royalty", amount: 1000 },
  calculate_jp_corporate_tax: { profit: 100000 },
  calculate_uk_corporate_tax: { profit: 100000 },
  calculate_us_corporate_tax: { profit: 100000 },
  calculate_fr_corporate_tax: { profit: 100000 },
  calculate_es_corporate_tax: { profit: 100000 },
  calculate_de_corporate_tax: { profit: 100000 },
  calculate_us_retirement_limits: { age: 62, magi: 160000, filing: "single" },
  compare_us_traditional_vs_roth: { contribution: 7000, years: 30, growth: 0.06, rateNow: 0.22, rateLater: 0.12 },
  calculate_us_social_security_claiming: { birthDate: "1970-05-15", pia: 2000, lifeAge: 85 },
  calculate_us_pmi_removal: { value: 400000, loan: 360000, rate: 6, years: 30 },
  calculate_uk_pension_tax_relief: { earnings: 60000, netContribution: 4000 },
  plan_uk_lifetime_isa: { age: 30, yearly: 4000 },
  calculate_uk_student_loan_repayment: { plan: "plan2", balance: 45000, salary: 35000 },
  plan_jp_nisa_limits: { monthly: 100000, growthYear: 2400000 },
  calculate_jp_ideco: { category: "employee", period: "current", salary: 6000000, socialInsurance: 900000, annualContribution: 276000 },
  calculate_jp_housing_loan_credit: { loan: 40000000, annualRatePct: 0.8, termYears: 35, borrowingLimit: 30000000, creditYears: "13", incomeTax: 150000, residentTaxCap: 97500 },
  calculate_cn_personal_pension_tax: { income: 300000, socialInsurance: 30000, specialAdditional: 36000, contribution: 12000 },
  calculate_cn_provident_fund_combo_loan: { fundAmount: 1000000, fundRatePct: 2.6, commercialAmount: 1000000, commercialRatePct: 3.5, years: 30 },
  calculate_fr_per_deduction: { revenusPro2025: 45000, revenu: 45000, versement: 5000 },
  calculate_es_pension_plan_limit: { individual: 1500, employer: 1000, workerEmployment: 2000, netIncome: 40000 },
  calculate_sg_cpf_housing_refund: { upfront: 50000, monthly: 1500, months: 120, rate: 2.5, price: 600000, loan: 400000 },
  calculate_ca_mortgage_stress_test: { grossAnnualIncome: 120000, contractRatePct: 4.5, amortizationYears: 25, propertyTaxMonthly: 350, heatingMonthly: 100, otherDebtMonthly: 500 },
  compare_kr_national_pension_early_deferred: { birthYear: 1966, monthly: 1000000, mode: "early", earlyYears: 3 },
  calculate_tw_labor_pension_voluntary: { monthlyWage: 50000, voluntaryPct: 6, marginalRatePct: 12 },
  calculate_de_riester_ruerup: { vorjahresEinnahmen: 40000, eigenbeitrag: 1125, kinderAb2008: 1, grenzsteuersatzPct: 30, basisrenteJahr: 2025, basisrenteBeitrag: 5000, grvBeitraegeGesamt: 7440 },
  get_de_tax_calendar: {"vat": "monthly", "payroll": true},
  calculate_de_grunderwerbsteuer: {"price": 400000, "land": "BY"},
  calculate_de_minijob: {"monthlyPay": 550, "kind": "business"},
  calculate_de_employer_cost: {"monthlyGross": 4000},
  calculate_de_afa: {"cost": 12000, "life": 6, "purchase": "2026-03-15", "method": "degressive"},
  compare_cn_year_end_bonus_tax: {"salary": 180000, "bonus": 40000, "deductions": 30000},
  estimate_cn_annual_tax_settlement: {"income": 200000, "special": 20000, "additional": 24000, "prepaid": 9000},
  calculate_cn_employer_social_insurance_cost: {"wage": 12000, "pension": 16, "medical": 9, "unemployment": 0.5, "injury": 0.2, "housing": 7},
  calculate_tw_nhi_supplementary_premium: {"kind": "bonus", "amount": 200000, "insured": 45800},
  calculate_tw_employer_cost: {"wage": 50000},
  calculate_tw_house_land_tax: {"price": 15000000, "cost": 11000000, "years": 3, "resident": true},
  calculate_fr_notary_fees: {"price": 250000, "kind": "ancien", "departmentRate": 0.05},
  calculate_fr_unemployment_benefit: {"monthlyGross": 2500, "age": 40},
  calculate_fr_employer_cost: {"monthlyGross": 3000},
  calculate_es_unemployment_benefit: {"base": 1800, "contributedDays": 900},
  calculate_es_plusvalia_municipal: {"landValue": 60000, "coefficient": 0.2, "years": 10, "rate": 30, "salePrice": 250000, "purchasePrice": 200000},
  estimate_es_renta_result: {"base": 30000, "withheld": 5200},
  check_uk_making_tax_digital: {"selfEmployment": 42000, "property": 12000},
  check_us_sales_tax_nexus: {"state": "NY", "sales": 600000, "transactions": 120},
  calculate_ca_registered_plan_room: {"year": 2026, "earnedIncomePrev": 80000, "birthYear": 1990, "fhsaPriorYears": [4000]},
  calculate_ca_cpp_ei: {"earnings": 100000},
  calculate_ca_self_employed_tax: {"netIncome": 60000, "province": "on"},
  check_ca_gst_hst_registration: {"quarters": [10000, 10000, 10000, 5000]},
  calculate_ca_federal_termination: {"years": 5, "weeklyWage": 1200},
  calculate_ca_crs_score: {"age": 29, "education": "master", "firstClb": [9, 9, 9, 9], "canadianWorkYears": 1, "foreignWorkYears": 3},
  calculate_au_skilled_points: {"age": 28, "english": "superior", "qualification": "bachelor", "partner": "single_or_au_partner"},
  calculate_jp_hsp_points: {"age": 29, "degree": "master", "annualSalary": 4500000},
  check_uk_skilled_worker_salary: {"salary": 42000, "goingRate": 45000},
  check_au_tax_residency: {"resides": "no", "daysInAustralia": 200},
  check_ca_tax_residency: {"significantTies": false, "daysInCanada": 190},
  calculate_us_foreign_earned_income_exclusion: {"year": 2025, "earnedIncome": 200000, "qualifyingDays": 140},
  calculate_jp_foreign_tax_credit: {"incomeTax": 1000000, "totalIncome": 8000000, "foreignSourceIncome": 2000000, "foreignTax": 400000},
  check_uk_state_pension_abroad: {"country": "Canada", "ukQualifyingYears": 12},
  calculate_ca_oas_abroad: {"yearsInCanadaAfter18": 20, "country": "Australia"},
  plan_leaving_country_tax: {"country": "JP", "departure": "2026-12-20"},
  calculate_au_help_repayment: {"year": "2026-27", "taxableIncome": 86380},
  calculate_au_transfer_duty: {"state": "nsw", "value": 1350000},
  calculate_au_redundancy_pay: {"years": 5.5, "weeklyBasePay": 1500, "age": 50},
  check_au_gst_registration: {"last11Months": 55000, "thisMonth": 7000, "next11Months": 70000},
  check_au_rental_bond: {"state": "qld", "weeklyRent": 650, "asked": 3000},
  estimate_3d_print_cost: {"material": "pla", "grams": 60},
  check_fr_minimum_wage: {"date": "2026-12-15", "hourly": 12.2},
  check_es_minimum_wage: {"year": 2026, "annualGross": 17000},
  check_cn_minimum_wage: {"localStandard": 2540, "wage": 3000, "overtimePay": 600, "monthsOwed": 3},
  check_tw_minimum_wage: {"date": "2027-01-01", "monthly": 29500},
  check_ca_minimum_wage: {"date": "2026-05-01", "hourly": 18},
  check_au_minimum_wage: {"date": "2026-08-01", "hourly": 26},
  calculate_fr_maternity_pay: { monthlyGross: 3000, situation: "twins" },
  calculate_es_birth_leave: { monthlyBase: 2400, singleParent: true },
  calculate_tw_parental_leave_allowance: { insuredMonthly: 45800, months: 6, birth: true },
  calculate_ca_ei_parental: { weeklyEarnings: 1200, maternity: true, plan: "extended" },
  calculate_au_parental_leave_pay: { days: 100 },
  calculate_world_parcel_import_duty: { country: "de", value: 40, shipping: 5, lines: 2 },
  calculate_kr_depreciation: { basis: "industry", ksic: "62", cost: 10000000 },
  calculate_world_energy_bill: { country: "uk", elecKwh: 3000, gasKwh: 12000 },
  get_world_vaccination_schedule: { country: "uk", birthDate: "2026-01-31", today: "2026-12-25" },
  calculate_world_vehicle_tax: { country: "uk", co2: 120, fuel: "petrol", listPrice: 45000, registered: "2026-05-01" },
  calculate_us_earned_income_credit: { children: 2, earnedIncome: 20000, joint: false },
  calculate_us_tips_overtime_senior_deduction: { magi: 80000, joint: false, tips: 30000 },
  calculate_uk_dividend_capital_gains_tax: { otherIncome: 40000, dividends: 10000 },
  check_jp_tax_return_required: { salary: 5000000, otherIncome: 250000 },
  calculate_sg_property_tax: { annualValue: 30000, use: "owner", hdb: true, year: 2026 },
  calculate_au_medicare_levy_surcharge: { mlsIncome: 130000, year: "2026-27" },
  calculate_ca_ei_regular_benefit: { regionalRate: 6.5, annualEarnings: 55000, year: 2027 },
  calculate_de_commute_home_office_deduction: { km: 25, officeDays: 180, homeDays: 40, car: true },
  calculate_de_late_filing_surcharge: { tax: 4000, prepaid: 1000, monthsLate: 3 },
  calculate_tw_take_home: { gross: 50000, people: 1, bonus: 1 },
  calculate_cn_take_home: { gross: 20000, hf: 0.07, special: 1000 },
  calculate_tw_annual_leave: { hireDate: "2023-03-10", asOf: "2026-12-29", used: 2 },
  calculate_tw_overtime_pay: { hourly: 250, hours: 3, kind: "workday" },
  calculate_us_california_overtime: { hours: [10, 8, 8, 8, 9, 0, 0], regularRate: 25 },
  get_world_public_holidays_2027: { country: "de", state: "BY" },
  calculate_world_freelancer_tax: { country: "fr", revenue: 50000, activity: "bnc" },
  calculate_world_property_capital_gains_tax: { country: "fr", salePrice: 400000, purchasePrice: 250000, years: 12 },
  calculate_world_child_support: { country: "uk", grossWeekly: 600, children: 2, nightsPerYear: 104 },
  calculate_world_child_benefit: { country: "ca", youngerChildren: 1, olderChildren: 1, income: 50000 },
  calculate_world_student_loan_repayment: { country: "us", income: 60000, dependents: 1 },
  calculate_world_medical_cost_cap: { country: "jp", band: "u", totalMedicalCost: 1000000 },
  calculate_world_mortgage_rules: { country: "tw", price: 15000000, age: 35, income: 1200000 },
  calculate_world_home_purchase_or_sale_tax: { country: "ca", price: 800000, firstTimeBuyer: true },
  calculate_world_self_employed_tax: { country: "de", profit: 60000, hebesatz: 400 },
  check_world_tax_residency: { country: "de", wohnsitz: false, stayMonths: 7 },
  calculate_sg_overtime_leave_pay: { mode: "overtime", kind: "nonworkman", basic: 2600, hours: 2 },
  check_ca_rent_deposit_increase: { monthlyRent: 2000, deposit: 2000, year: 2027 },
  check_world_company_calendar: { country: "ca", yearEnd: "2026-12-31", registered: "2020-03-15", today: "2027-01-05" },
  check_us_termination_layoff_deadlines: { state: "CA", end: "2026-12-31", fired: true, employees: 300, layoffAtSite: 60 },
  check_world_legal_aid_eligibility: { country: "de", income: 2200, employed: true, housing: 700 },
  check_world_limitation_small_claims: { country: "ca", amount: 12000, eventDate: "2026-03-10", today: "2026-12-25" },
  calculate_sg_maternity_leave_pay: { monthlyGross: 6000, childOrder: 3 },
  calculate_ca_corporate_tax: { taxableIncome: 600000, taxableCapital: 15000000, aaii: 60000 },
  calculate_au_company_tax: { taxableIncome: 200000, turnover: 2000000 },
  calculate_sg_corporate_tax: { chargeableIncome: 300000, localEmployee: true },
  calculate_tw_corporate_tax: { taxableIncome: 160000 },
  calculate_ca_cca: { cost: 10000, classId: "8", years: 3 },
  calculate_au_small_business_depreciation: { cost: 50000, turnover: 1000000 },
  calculate_sg_capital_allowance: { cost: 4000, kind: "lowValue" },
  get_ca_tax_calendar: { selfEmployed: true, instalments: true, gst: "quarterly", today: "2027-01-10" },
  get_au_tax_calendar: { bas: "quarterly", today: "2026-12-23" },
  check_kr_withholding: { type: "interest", amount: 1000000 },
  check_uk_withholding: { type: "rent", amount: 1000 },
  check_cn_withholding: { type: "dividend", amount: 1000 },
  check_sg_withholding: { type: "services", amount: 1000 },
  check_ca_withholding: { type: "dividend", amount: 1000 },
  check_au_withholding: { type: "royalty", amount: 1000 },
  calculate_cn_inheritance_shares: { spouse: true, children: 2, parents: 1 },
  calculate_sg_intestate_succession: { spouse: true, issueBranches: 2, parents: 2 },
  get_ca_estate_return_deadlines: { death: "2026-03-10" },
  check_au_inherited_house_cgt: { deathBefore1985: false, mainResidenceAtDeath: true, settleWithin2Years: true },
  calculate_jp_garnishment: { net: 240000, period: "monthly" },
  calculate_us_garnishment: { disposable: 1000, period: "weekly" },
  check_uk_debt_relief_order: { debts: 20000, spareIncome: 50, assets: 1000 },
  calculate_fr_garnishment: { monthlyNet: 2000 },
  check_sg_debt_relief_options: { liabilities: 100000 },
  check_ca_debt_relief_options: { debtsExcludingHomeMortgage: 200000 },
  check_au_debt_relief_options: { unsecuredDebts: 50000, divisibleProperty: 0, afterTaxIncome: 60000 },
  check_cn_private_loan_interest_cap: { principal: 100000, agreedRatePct: 24, lprPct: 3 },
  calculate_ca_employer_cost: { salary: 70000, year: "2027" },
  calculate_au_employer_cost: { salary: 80000 },
  calculate_sg_employer_cost: { monthlyWage: 5000, age: 30 },
  check_kr_withdrawal_deadline: { kind: "online", received: "2027-03-02", today: "2027-03-05" },
  check_ca_cooling_off: { copyReceived: "2027-01-05", today: "2027-01-10" },
  check_au_cooling_off: { signed: "2027-01-08", today: "2027-01-10" },
  check_sg_cooling_off: { entered: "2027-01-08", today: "2027-01-10" },
  calculate_sg_stamp_duty: {"value": 1000000, "buyer": "sc", "propertyCount": 2},
  get_sg_tax_calendar: {"type": "gst", "today": "2026-06-01"},
  calculate_sg_tdsr: {"fixedIncome": 10000, "otherDebts": 500, "years": 25, "loan": 500000},
  calculate_au_super_contribution_caps: { year: "2025-26", salary: 120000, salarySacrifice: 10000, tsbUnder500k: true, marginalRatePct: 32 },
  calculate_uk_home_purchase_tax: { price: 300000 },
  calculate_jp_home_purchase_tax: { price: 300000 },
  calculate_fr_home_purchase_tax: { price: 300000 },
  calculate_es_home_purchase_tax: { price: 300000 },
  calculate_cn_home_purchase_tax: { price: 300000 },
  calculate_de_inheritance_tax: { value: 1000000, relation: "child" },
  calculate_de_garnishment: { net: 2000 },
  check_de_withdrawal_deadline: { start: "2026-11-02", kind: "goods" },
  check_de_rent_deposit: { coldRent: 800 },
  check_de_limitation_period: { arose: "2026-03-10" },
  calculate_de_late_payment_b2b: { amount: 10000, due: "2026-08-01", paid: "2026-08-31" },
  calculate_fr_late_payment_b2b: { amount: 10000, due: "2026-08-01", paid: "2026-08-31" },
  calculate_es_late_payment_b2b: { amount: 10000, due: "2026-08-01", paid: "2026-08-31" },
  calculate_uk_late_payment_b2b: { amount: 10000, due: "2026-08-01", paid: "2026-08-31", baseRate: 3.75 },
  calculate_uk_maternity_pay: { weeklyEarnings: 600 },
  calculate_uk_child_benefit: { children: 2, adjustedNetIncome: 70000 },
  calculate_jp_childcare_leave_benefit: { monthlyWage: 300000, months: 12 },
  calculate_jp_child_allowance: { under3: 1, from3: 2 },
  calculate_de_elterngeld: { netBefore: 2000 },
  calculate_de_kleinunternehmer_vat: { priorYear: 20000, currentYear: 60000 },
  calculate_sg_gst_registration: { forecastNext12: 1200000, forecastDate: "2026-09-02" },
  calculate_jp_overtime_cap_check: { special: true, months: [{ overtime: 60, holiday: 8 }, { overtime: 40 }] },
  calculate_uk_irregular_hours_holiday: { hours: [100, 80] },
  calculate_jp_court_fee: { value: 3000000, kind: "suit" },
  calculate_de_court_fee: { value: 5000 },
  check_tw_debt_clearance: { totalDebt: 3000000, hasBankDebt: true },
  check_es_second_chance: { priorExoneration: "none" },
  get_es_inheritance_deadline: { death: "2026-08-31" },
  calculate_uk_take_home: { annual: 35000 },
  calculate_us_take_home: { annual: 60000 },
  estimate_us_tax_refund_2026: { wages: 50000, withheld: 2000, filing: "mfj", children: 2 },
  estimate_jp_kakutei_2026: { salary: 5000000, withheld: 120000, social: 750000, medical: 300000 },
  calculate_ca_take_home: { annual: 80000, province: "on" },
  calculate_au_take_home: { annual: 90000 },
  calculate_jp_take_home: { annual: 5000000 },
  calculate_fr_take_home: { annual: 40000 },
  calculate_es_take_home: { annual: 30000, pagas: "14" },
  calculate_sg_income_tax: { chargeableIncome: 80000, resident: true, ya: 2025 },
  calculate_sg_notice_period: { startDate: "2020-01-01", noticeDate: "2026-11-02" },
  compare_kr_bookkeeping_vs_estimate: { group: "c", prevRevenue: 80000000, revenue: 90000000, actualExpense: 30000000, simpleRate: 60, standardRate: 20, majorExpense: 20000000 },
  check_kr_exempt_business_report: { year: 2026, kind: "medical", unreported: 100000000, today: "2026-11-21" },
  compare_kr_private_pension_tax: { privatePension: 20000000, age: 66, publicPension: 12000000 },
  check_kr_employment_contract: { kind: "partTime", written: ["wage", "hours"], handedOver: false, weeklyHours: 20 },
  check_kr_income_tax_filing_mistakes: { wagePlus: "yes", dependentShared: "yes", rateChecked: "no" },
  check_kr_freelance_contract: { contractText: "대금은 고객사로부터 결제를 받은 후 지급한다.", amount: 1000000, creative: true },
  get_kr_practice_guide: { guide: "visa-stay-status-guide", case: "arrival", dates: { register: "2026-09-01" } },
  check_insurance_explanation_record: { date: "2026-11-17", delivered: "paper", confirm: "sign" },
  plan_shop_ai_adoption: { industry: "food", pains: ["review", "money"], level: "none" },
  build_ai_company_blueprint: { industry: "food", size: "small", pains: ["stock"], builds: ["db", "dashboard", "org"], target: "notion" },
  calculate_kr_housing_rental_income_tax: { houses: 2, annualRent: 12000000, deposits: 0, registered: false, otherIncome: 40000000 },
};

function rpcRequest(method, params = {}, headers = {}) {
  return new Request("https://api.oiyo.net/mcp", {
    method: "POST", headers: {
      "Content-Type": "application/json", Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2026-07-28", "Mcp-Method": method,
      ...(params.name ? { "Mcp-Name": params.name } : {}), ...headers,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {
      ...params, _meta: {
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientInfo": { name: "oiyo-regression", version: "1.0.0" },
        "io.modelcontextprotocol/clientCapabilities": {},
      },
    } }),
  });
}

async function rpc(method, params) {
  const response = await worker.fetch(rpcRequest(method, params));
  const body = await response.json();
  assert.equal(response.status, 200, JSON.stringify(body));
  return body;
}

test("MCP catalog is generated from the function schema SSOT", async () => {
  const body = await rpc("tools/list");
  assert.deepEqual(body.result.tools.map(t => t.name).sort(), TOOLS_SPEC.tools.map(t => t.function.name).sort());
  assert.deepEqual(Object.keys(TOOL_ENDPOINTS).sort(), Object.keys(fixtures).sort());
  for (const tool of body.result.tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.inputSchema.additionalProperties, false);
    const endpoint = TOOL_ENDPOINTS[tool.name];
    assert.equal(OPENAPI_SPEC.paths[endpoint.path][(endpoint.method || "GET").toLowerCase()].operationId, tool.name);
  }
});

for (const [name, args] of Object.entries(fixtures)) {
  test(`MCP ${name} returns the same data as the public REST route`, async () => {
    const { path, method = "GET" } = TOOL_ENDPOINTS[name];
    const url = new URL(path, "https://api.oiyo.net");
    const options = { method };
    if (method === "POST") {
      options.body = JSON.stringify(args); options.headers = { "Content-Type": "application/json" };
    } else for (const [key, value] of Object.entries(args)) url.searchParams.set(key, String(value));
    const rest = await worker.fetch(new Request(url, options));
    assert.equal(rest.status, 200, await rest.clone().text());
    const expected = await rest.json();
    const body = await rpc("tools/call", { name, arguments: args });
    assert.equal(body.result.isError, false);
    const { sourcePage, ...restFields } = body.result.structuredContent;
    assert.deepEqual(restFields, expected);
    assert.deepEqual(JSON.parse(body.result.content[0].text), body.result.structuredContent);
    assert.equal(sourcePage, sourcePageUrl(name, "unknown"));
    assert.equal(body.result.content[1].text, `Interactive calculator (Korean, OIYO): ${sourcePage}`);
  });
}

test("MCP transport rejects invalid origins, media, methods and oversized bodies", async () => {
  assert.equal((await worker.fetch(rpcRequest("tools/list", {}, { Origin: "https://untrusted.example" }))).status, 403);
  assert.equal((await worker.fetch(new Request("https://api.oiyo.net/mcp"))).status, 405);
  assert.equal((await worker.fetch(new Request("https://api.oiyo.net/mcp", { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" }))).status, 415);
  assert.equal((await worker.fetch(new Request("https://api.oiyo.net/mcp", { method: "POST", headers: { "Content-Type": "application/json" }, body: " ".repeat(32769) }))).status, 413);
  const response = await worker.fetch(rpcRequest("tools/list"));
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("X-Robots-Tag"), "noindex");
});

test("MCP validates arguments, unknown tools and version header mismatches", async () => {
  const bad = await rpc("tools/call", { name: "convert_units", arguments: { value: "1", from: "m", to: "cm" } });
  assert.ok(bad.error || bad.result?.isError);
  const extra = await rpc("tools/call", { name: "convert_units", arguments: { value: 1, from: "m", to: "cm", unknown: true } });
  assert.ok(extra.error || extra.result?.isError);
  const unknown = await rpc("tools/call", { name: "does_not_exist", arguments: {} });
  assert.ok(unknown.error || unknown.result?.isError);
  assert.equal((await worker.fetch(rpcRequest("tools/list", {}, { "MCP-Protocol-Version": "2025-06-18" }))).status, 400);
});

test("legacy initialize stays available without persistent sessions", async () => {
  const response = await worker.fetch(new Request("https://api.oiyo.net/mcp", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "legacy-test", version: "1" } } }),
  }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("mcp-session-id"), null);
  assert.match(await response.text(), /2025-06-18/);
});

test("every MCP tool links back to an OIYO page with pilot UTM tags", () => {
  assert.deepEqual(Object.keys(SOURCE_PAGES).sort(), Object.keys(TOOL_ENDPOINTS).sort());
  for (const name of Object.keys(TOOL_ENDPOINTS)) {
    const url = new URL(sourcePageUrl(name, "smithery"));
    assert.match(url.origin, /^https:\/\/(tools\.)?oiyo\.net$/);
    // 2026-11-21: 각국 현지판(*_jp_* 등)은 그 나라 언어 페이지로 보내요.
    assert.ok(/^\/(ko|ja|en|fr|es|zh|de)\//.test(url.pathname) && url.pathname.endsWith("/"));
    // 2026-11-22: 비거주자 원천징수(jp us fr es tw de)는 6개국 공용 /en/ 페이지 하나로 보내요. 2026-12-23 kr uk cn sg ca au는 나라별 쪽.
    // 2026-12-02: 일본 고도전문직 점수는 일본에 오려는 외국인이 쓰는 도구라 /en/ 페이지예요.
    const shared = /^calculate_jp_hsp_points$|^calculate_jp_foreign_tax_credit$|^check_(jp|us|fr|es|tw|de)_withholding$|_court_fee$|^calculate_jp_overtime_cap_check$|^calculate_de_kleinunternehmer_vat$|^calculate_jp_childcare_leave_benefit$|^calculate_jp_child_allowance$|^calculate_de_elterngeld$|_late_payment_b2b$|^calculate_(jp|uk|us|fr|es|de)_corporate_tax$/.test(name);
    if (shared) assert.ok(url.pathname.startsWith("/en/"), name);
    if (!shared && /_(jp)_/.test(name)) assert.ok(url.pathname.startsWith("/ja/"), name);
    if (!shared && /_(us)_/.test(name)) assert.ok(url.pathname.startsWith("/en/"), name);
    if (!shared && /_(fr)_/.test(name)) assert.ok(url.pathname.startsWith("/fr/"), name);
    if (!shared && /_(es)_/.test(name)) assert.ok(url.pathname.startsWith("/es/"), name);
    if (!shared && /_(cn|tw)_/.test(name)) assert.ok(url.pathname.startsWith("/zh/"), name);
    if (!shared && /_(uk)_/.test(name)) assert.ok(url.pathname.startsWith("/en/"), name);
    if (!shared && /_(de)_/.test(name)) assert.ok(url.pathname.startsWith("/de/"), name);
    if (!shared && /_(sg)_/.test(name)) assert.ok(url.pathname.startsWith("/en/"), name);
    assert.equal(url.searchParams.get("utm_source"), "mcp");
    assert.equal(url.searchParams.get("utm_medium"), "smithery");
    assert.equal(url.searchParams.get("utm_campaign"), "mcp-pilot");
    assert.equal(url.searchParams.get("utm_content"), name);
  }
});

test("MCP medium trusts only listed registry refs, then the client family", async () => {
  const req = (query, ua) => new Request(`https://api.oiyo.net/mcp${query}`, { method: "POST", headers: ua ? { "user-agent": ua } : {} });
  assert.equal(mcpMedium(req("?ref=glama", "Claude-User")), "glama");
  assert.equal(mcpMedium(req("?ref=<script>", "Claude-User")), "claude");
  assert.equal(mcpMedium(req("", "openai-mcp/1.0")), "chatgpt");
  assert.equal(mcpMedium(req("", "Cursor/2.1")), "cursor");
  assert.equal(mcpMedium(req("", "python-httpx/0.28")), "other");
  assert.equal(mcpMedium(req("", "")), "unknown");
  const call = await worker.fetch(new Request("https://api.oiyo.net/mcp?ref=cursor-directory", rpcRequest("tools/call", { name: "convert_units", arguments: { value: 1, from: "m", to: "cm" } })));
  const body = await call.json();
  assert.equal(new URL(body.result.structuredContent.sourcePage).searchParams.get("utm_medium"), "cursor-directory");
});

test("workers.dev host serves the same MCP tools and redirects everything else to api.oiyo.net", async () => {
  const init = { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "python-httpx/0.28.1" } };
  const list = await worker.fetch(new Request("https://api-oiyo.861106.workers.dev/mcp", { ...init, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }) }));
  assert.equal(list.status, 200);
  const tools = await worker.fetch(new Request("https://api-oiyo.861106.workers.dev/mcp", { ...init, headers: { ...init.headers, "MCP-Protocol-Version": "2025-06-18" }, body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) }));
  assert.equal(tools.status, 200);
  const text = await tools.text();
  const payload = JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5));
  assert.equal(payload.result.tools.length, (await import("../src/modules/tools-spec.mjs")).TOOLS_SPEC.tools.length);
  const docs = await worker.fetch(new Request("https://api-oiyo.861106.workers.dev/docs?x=1"));
  assert.equal(docs.status, 301);
  assert.equal(docs.headers.get("Location"), "https://api.oiyo.net/docs?x=1");
  assert.equal((await worker.fetch(new Request("https://api-oiyo.861106.workers.dev/robots.txt"))).status, 301);
});

test("MCP Origin allowlist admits Glama health checks exactly, nothing broader", async () => {
  const init = (origin, host = "https://api-oiyo.861106.workers.dev") => new Request(`${host}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Origin: origin }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "glama", version: "1" } } }) });
  for (const host of ["https://api-oiyo.861106.workers.dev", "https://api.oiyo.net"]) {
    const ok = await worker.fetch(init("https://glama.ai", host));
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("Access-Control-Allow-Origin"), "https://glama.ai");
  }
  for (const origin of ["https://evil.example", "https://www.glama.ai", "https://glama.ai.evil.example", "http://glama.ai", "https://x.glama.ai"]) {
    assert.equal((await worker.fetch(init(origin))).status, 403, origin);
  }
});

test("/mcp/ with a trailing slash is served as MCP on workers.dev and api.oiyo.net, never redirected", async () => {
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node" };
  const initBody = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "glama", version: "1" } } });
  const listBody = JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  const count = (await import("../src/modules/tools-spec.mjs")).TOOLS_SPEC.tools.length;
  for (const host of ["https://api-oiyo.861106.workers.dev", "https://api.oiyo.net"]) {
    const init = await worker.fetch(new Request(`${host}/mcp/`, { method: "POST", headers, body: initBody }));
    assert.equal(init.status, 200, host);
    assert.equal(init.headers.get("Location"), null);
    const list = await worker.fetch(new Request(`${host}/mcp/`, { method: "POST", headers: { ...headers, "MCP-Protocol-Version": "2025-06-18" }, body: listBody }));
    const text = await list.text();
    const payload = JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5));
    assert.equal(payload.result.tools.length, count);
    assert.equal((await worker.fetch(new Request(`${host}/mcp/`))).status, 405);
  }
  assert.equal((await worker.fetch(new Request("https://api-oiyo.861106.workers.dev/mcp/sse"))).status, 301, "non-MCP subpaths keep redirecting");
});

test("/.well-known/glama.json is served on both hosts and matches the repo glama.json", async () => {
  const { readFileSync } = await import("node:fs");
  const expected = JSON.parse(readFileSync(new URL("../glama.json", import.meta.url), "utf8"));
  for (const host of ["https://api-oiyo.861106.workers.dev", "https://api.oiyo.net"]) {
    const response = await worker.fetch(new Request(`${host}/.well-known/glama.json`));
    assert.equal(response.status, 200, host);
    assert.deepEqual(await response.json(), expected);
  }
});

test("/mcp/welfare serves only the welfare profile, with the same results as /mcp", async () => {
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const names = new Set(TOOLS_SPEC.tools.map(t => t.function.name));
  const profile = MCP_PROFILES.welfare.tools;
  assert.equal(new Set(profile).size, profile.length, "no duplicates");
  for (const name of profile) assert.ok(names.has(name), `${name} exists in TOOLS_SPEC`);
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  for (const host of ["https://api-oiyo.861106.workers.dev", "https://api.oiyo.net"]) {
    for (const path of ["/mcp/welfare", "/mcp/welfare/"]) {
      const init = await worker.fetch(new Request(`${host}${path}`, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }) }));
      assert.equal(init.status, 200, `${host}${path}`);
      assert.equal((await parse(init)).result.serverInfo.name, "oiyo-welfare");
      const list = await parse(await worker.fetch(new Request(`${host}${path}`, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) })));
      assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...profile].sort());
    }
  }
  const call = (path, name) => worker.fetch(new Request(`https://api.oiyo.net${path}`, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: fixtures[name] } }) }));
  const welfare = await parse(await call("/mcp/welfare", "calculate_kr_work_child_incentive"));
  const full = await parse(await call("/mcp", "calculate_kr_work_child_incentive"));
  assert.equal(welfare.result.isError, false);
  assert.deepEqual(welfare.result.structuredContent, full.result.structuredContent);
  const outside = await parse(await call("/mcp/welfare", "calculate_dcf_valuation"));
  assert.ok(outside.error || outside.result?.isError, "tools outside the profile are not callable");
});

test("/mcp/world serves every country tool outside Korea and nothing Korean", async () => {
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const profile = MCP_PROFILES.world.tools;
  assert.ok(profile.length >= 100, `world profile has ${profile.length} tools`);
  assert.ok(profile.every(name => !/_kr_/.test(name)), "no Korean tools");
  for (const name of ["calculate_jp_take_home", "calculate_uk_take_home", "check_de_rent_deposit", "check_fr_retractation", "start_world_law_intake"]) {
    assert.ok(profile.includes(name), name);
  }
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = (path, body) => worker.fetch(new Request(`https://api.oiyo.net${path}`, { method: "POST", headers, body: JSON.stringify(body) }));
  const init = await parse(await post("/mcp/world", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }));
  assert.equal(init.result.serverInfo.name, "oiyo-world");
  const list = await parse(await post("/mcp/world/", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
  assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...profile].sort());
  const call = (path, name) => post(path, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: fixtures[name] } });
  const world = await parse(await call("/mcp/world", "calculate_jp_take_home"));
  const full = await parse(await call("/mcp", "calculate_jp_take_home"));
  assert.equal(world.result.isError, false);
  assert.deepEqual(world.result.structuredContent, full.result.structuredContent);
  const outside = await parse(await call("/mcp/world", "calculate_kr_work_child_incentive"));
  assert.ok(outside.error || outside.result?.isError, "Korean tools are not callable on /mcp/world");
});

test("/mcp/<country> serves only that country's tools plus shared world tools that accept it", async () => {
  const { MCP_PROFILES, COUNTRY_SERVERS } = await import("../src/modules/mcp-profiles.mjs");
  assert.equal(Object.keys(COUNTRY_SERVERS).length, 11);
  for (const cc of Object.keys(COUNTRY_SERVERS)) {
    const tools = MCP_PROFILES[cc].tools;
    assert.ok(tools.length >= 8, `${cc} has ${tools.length} tools`);
    assert.ok(tools.every(name => name.includes(`_${cc}_`) || name.includes("_world_")), cc);
    assert.ok(tools.includes("get_world_professional_scope"), cc);
  }
  assert.ok(MCP_PROFILES.jp.tools.includes("start_world_law_intake"));
  assert.ok(!MCP_PROFILES.ca.tools.includes("start_world_law_intake"), "intake does not accept CA yet");
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = (path, body) => worker.fetch(new Request(`https://api.oiyo.net${path}`, { method: "POST", headers, body: JSON.stringify(body) }));
  const init = await parse(await post("/mcp/jp", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }));
  assert.equal(init.result.serverInfo.name, "oiyo-jp");
  const list = await parse(await post("/mcp/jp/", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
  assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...MCP_PROFILES.jp.tools].sort());
  const call = (path, name) => post(path, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: fixtures[name] } });
  const jp = await parse(await call("/mcp/jp", "calculate_jp_take_home"));
  const full = await parse(await call("/mcp", "calculate_jp_take_home"));
  assert.equal(jp.result.isError, false);
  assert.deepEqual(jp.result.structuredContent, full.result.structuredContent);
  const other = await parse(await call("/mcp/jp", "calculate_uk_take_home"));
  assert.ok(other.error || other.result?.isError, "another country's tool is not callable on /mcp/jp");
});

test("get_world_professional_scope returns read cells with citations and lists unread cells as unverified", async () => {
  const { worldProfessionalScope } = await import("../src/modules/country-tax.mjs");
  const all = worldProfessionalScope({});
  assert.equal(all.coverage.total, 204);
  assert.equal(Object.keys(all.matrix).length, 12);
  assert.equal(all.matrix.JP.taxFiling, "licensed");
  const jp = worldProfessionalScope({ country: "JP", task: "taxFiling" });
  assert.equal(jp.cells.length, 1);
  assert.match(jp.cells[0].cite, /税理士法/);
  const us = worldProfessionalScope({ country: "US" });
  assert.equal(us.cells.length + us.unverified.length, 17);
  assert.ok(us.unverified.length > 0);
  for (const c of us.cells) assert.ok(c.cite && c.summary);
  assert.equal(worldProfessionalScope({ country: "XX" }).error, "unknown country or task");
});

test("get_kr_reference_values gives each value with its source and never marks an announcement as final", async () => {
  const { krReferenceValues } = await import("../src/modules/country-tax.mjs");
  const all = krReferenceValues({});
  assert.ok(all.values.length >= 25);
  for (const v of all.values) { assert.match(v.url, /^https:/); assert.match(v.checked, /^\d{4}-\d{2}-\d{2}$/); assert.ok(v.basis && v.cite.endsWith(`#${v.id}`)); }
  const wage = krReferenceValues({ group: "wage" });
  assert.deepEqual(wage.values.map((v) => v.number), [10320, 10700]);
  assert.deepEqual(krReferenceValues({ group: "wage", date: "2027-01-01" }).values.map((v) => v.number), [10700]);
  assert.deepEqual(krReferenceValues({ group: "wage", date: "2026-12-31" }).values.map((v) => v.number), [10320]);
  assert.equal(all.values.find((v) => v.id === "employment-rate-2027").status, "announced");
  assert.match(krReferenceValues({ group: "tax" }).values.find((v) => v.id === "income-tax-brackets").value, /10억 원 초과 45%$/);
  assert.equal(krReferenceValues({ group: "vat" }).values.find((v) => v.id === "vat-deemed-input-restaurant").value, "9/109");
  assert.equal(krReferenceValues({ group: "x" }).error, "unknown group");
  assert.equal(krReferenceValues({ date: "2027" }).error, "date must be YYYY-MM-DD");
});

test("/mcp/lite lists four tools and runs any catalog tool with the same result as /mcp", async () => {
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = (path, body) => worker.fetch(new Request(`https://api.oiyo.net${path}`, { method: "POST", headers, body: JSON.stringify(body) }));
  const init = await parse(await post("/mcp/lite", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }));
  assert.equal(init.result.serverInfo.name, "oiyo-lite");
  const lite = await post("/mcp/lite/", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  const liteText = await lite.clone().text();
  const list = await parse(lite);
  assert.deepEqual(list.result.tools.map(t => t.name).sort(), ["describe_oiyo_tool", "find_oiyo_tools", "list_kr_life_themes", "run_oiyo_tool"]);
  const fullText = await (await post("/mcp", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} })).text();
  assert.ok(liteText.length * 50 < fullText.length, `lite tools/list ${liteText.length} chars vs full ${fullText.length}`);

  const call = (path, name, args) => post(path, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args } });
  const described = await parse(await call("/mcp/lite", "describe_oiyo_tool", { names: ["calculate_severance_pay", "no_such_tool"] }));
  const [known, unknown] = described.result.structuredContent.tools;
  assert.deepEqual(known.inputSchema, TOOLS_SPEC.tools.find(t => t.function.name === "calculate_severance_pay").function.parameters);
  assert.equal(unknown.error, "unknown_tool");

  for (const name of ["calculate_severance_pay", "calculate_jp_take_home", "calculate_kr_work_child_incentive"]) {
    const viaLite = await parse(await call("/mcp/lite", "run_oiyo_tool", { name, arguments: fixtures[name] }));
    const direct = await parse(await call("/mcp", name, fixtures[name]));
    assert.equal(viaLite.result.isError, false, name);
    assert.deepEqual(viaLite.result.structuredContent, direct.result.structuredContent, name);
  }
  const bad = await parse(await call("/mcp/lite", "run_oiyo_tool", { name: "calculate_severance_pay", arguments: { ...fixtures.calculate_severance_pay, surprise: 1 } }));
  assert.equal(bad.result.isError, true);
  assert.equal(bad.result.structuredContent.error, "invalid_arguments", "unknown keys are refused exactly as on /mcp");
  const missing = await parse(await call("/mcp/lite", "run_oiyo_tool", { name: "not_a_tool", arguments: {} }));
  assert.equal(missing.result.structuredContent.error, "unknown_tool");
  const hidden = await parse(await call("/mcp/lite", "calculate_severance_pay", fixtures.calculate_severance_pay));
  assert.ok(hidden.error || hidden.result?.isError, "catalog tools are reached only through run_oiyo_tool");
});

test("/mcp/korea serves the Korea listing's tools, and every one of them answers its fixture", async () => {
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const profile = MCP_PROFILES.korea.tools;
  const names = new Set(TOOLS_SPEC.tools.map(t => t.function.name));
  assert.equal(new Set(profile).size, profile.length, "no duplicates");
  for (const name of profile) assert.ok(names.has(name), `${name} exists in TOOLS_SPEC`);
  assert.ok(!profile.includes("find_oiyo_tools"), "no finder that names tools outside the profile");
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = (path, body) => worker.fetch(new Request(`https://api-oiyo.861106.workers.dev${path}`, { method: "POST", headers, body: JSON.stringify(body) }));
  const init = await parse(await post("/mcp/korea", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }));
  assert.equal(init.result.serverInfo.name, "oiyo-korea");
  const list = await parse(await post("/mcp/korea/", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
  assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...profile].sort());
  assert.ok(JSON.stringify(list.result.tools).length < 120_000, "tools/list stays small");
  for (const tool of list.result.tools) {
    assert.equal(tool.annotations?.readOnlyHint, true, tool.name);
    assert.ok(tool.annotations?.title, tool.name);
  }
  for (const name of profile) {
    assert.ok(fixtures[name], `${name} has a fixture`);
    const res = await parse(await post("/mcp/korea", { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: fixtures[name] } }));
    assert.equal(res.result?.isError, false, `${name}: ${JSON.stringify(res.result ?? res.error).slice(0, 200)}`);
  }
  const outside = await parse(await post("/mcp/korea", { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "calculate_jp_take_home", arguments: fixtures.calculate_jp_take_home } }));
  assert.ok(outside.error || outside.result?.isError, "tools outside the profile are not callable");
});

test("/mcp/kakao keeps to the PlayMCP review rules: 20 tools at most, service name in every description", async () => {
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const profile = MCP_PROFILES.kakao.tools;
  const names = new Set(TOOLS_SPEC.tools.map(t => t.function.name));
  assert.ok(profile.length <= 20, "PlayMCP refuses a server with more than 20 tools");
  assert.equal(new Set(profile).size, profile.length, "no duplicates");
  for (const name of profile) assert.ok(names.has(name), `${name} exists in TOOLS_SPEC`);
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = (path, body) => worker.fetch(new Request(`https://api-oiyo.861106.workers.dev${path}`, { method: "POST", headers, body: JSON.stringify(body) }));
  const list = await parse(await post("/mcp/kakao", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
  assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...profile].sort());
  for (const tool of list.result.tools) assert.ok(tool.description.includes("오이요 생활·세금 계산기"), tool.name);
  for (const name of profile) {
    assert.ok(fixtures[name], `${name} has a fixture`);
    const res = await parse(await post("/mcp/kakao", { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: fixtures[name] } }));
    assert.equal(res.result?.isError, false, `${name}: ${JSON.stringify(res.result ?? res.error).slice(0, 200)}`);
  }
  const full = await parse(await post("/mcp", { jsonrpc: "2.0", id: 4, method: "tools/list", params: {} }));
  assert.ok(!full.result.tools.find(t => t.name === "calculate_net_salary").description.includes("오이요 생활·세금 계산기"), "other addresses keep their descriptions");
});

test("/mcp/kr-tax-filing keeps to the PlayMCP review rules: 20 tools at most, service name in every description", async () => {
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const profile = MCP_PROFILES.taxfiling.tools;
  const names = new Set(TOOLS_SPEC.tools.map(t => t.function.name));
  assert.ok(profile.length <= 20, "PlayMCP refuses a server with more than 20 tools");
  assert.equal(new Set(profile).size, profile.length, "no duplicates");
  for (const name of profile) assert.ok(names.has(name), `${name} exists in TOOLS_SPEC`);
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = (path, body) => worker.fetch(new Request(`https://api-oiyo.861106.workers.dev${path}`, { method: "POST", headers, body: JSON.stringify(body) }));
  const list = await parse(await post("/mcp/kr-tax-filing", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
  assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...profile].sort());
  for (const tool of list.result.tools) assert.ok(tool.description.includes("오이요 세금 신고·집 세금"), tool.name);
  for (const name of profile) {
    assert.ok(fixtures[name], `${name} has a fixture`);
    const res = await parse(await post("/mcp/kr-tax-filing", { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: fixtures[name] } }));
    assert.equal(res.result?.isError, false, `${name}: ${JSON.stringify(res.result ?? res.error).slice(0, 200)}`);
  }
  const shared = profile.filter(name => MCP_PROFILES.kakao.tools.includes(name));
  assert.deepEqual(shared, [], "the two PlayMCP calculator servers do not repeat each other");
});

for (const key of ["labor", "business", "legal", "benefits"]) {
  test(`PlayMCP field server ${key}: 20 tools at most, service name in every description, every tool answers`, async () => {
    const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
    const { tools: profile, paths: [path], descriptionPrefix } = MCP_PROFILES[key];
    const names = new Set(TOOLS_SPEC.tools.map(t => t.function.name));
    assert.ok(profile.length <= 20, "PlayMCP refuses a server with more than 20 tools");
    for (const name of profile) assert.ok(names.has(name), `${name} exists in TOOLS_SPEC`);
    const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
    const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
    const post = (body) => worker.fetch(new Request(`https://api-oiyo.861106.workers.dev${path}`, { method: "POST", headers, body: JSON.stringify(body) }));
    const list = await parse(await post({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
    assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...profile].sort());
    for (const tool of list.result.tools) assert.ok(tool.description.startsWith(descriptionPrefix), tool.name);
    for (const name of profile) {
      assert.ok(fixtures[name], `${name} has a fixture`);
      const res = await parse(await post({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: fixtures[name] } }));
      assert.equal(res.result?.isError, false, `${name}: ${JSON.stringify(res.result ?? res.error).slice(0, 200)}`);
    }
  });
}

test("the PlayMCP servers do not repeat each other's tools", async () => {
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const all = ["kakao", "taxfiling", "fortune", "labor", "business", "legal", "benefits"].flatMap(key => MCP_PROFILES[key].tools);
  assert.deepEqual(all.filter((name, i) => all.indexOf(name) !== i), []);
});

test("/mcp/tax puts Korean tax tools and the four NTS tools behind one address, each with a receipt", async () => {
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const { NTS_TOOL_NAMES } = await import("../src/modules/nts-bridge.mjs");
  const { default: nts } = await import("../nts/src/worker.mjs");
  const { readFileSync } = await import("node:fs");
  const sample = readFileSync(new URL("../nts/test/fixtures/search-sample.json", import.meta.url), "utf8");
  const profile = MCP_PROFILES.tax.tools;
  const names = new Set(TOOLS_SPEC.tools.map(t => t.function.name));
  assert.equal(new Set(profile).size, profile.length, "no duplicates");
  for (const name of profile) assert.ok(names.has(name), `${name} exists in TOOLS_SPEC`);
  assert.deepEqual(NTS_TOOL_NAMES.filter(name => names.has(name)), [], "NTS tools never enter the calculation catalog");

  // The binding runs the real NTS Worker over saved upstream answers.
  const forwarded = [];
  const upstream = async (url) => (String(url).includes("odcloud")
    ? Response.json({ status_code: "OK", data: [{ b_no: "1248100998", b_stt: "폐업자", b_stt_cd: "03", tax_type: "부가가치세 일반과세자", tax_type_cd: "01", end_dt: "20261130" }] })
    : new Response(sample, { headers: { "Content-Type": "application/json" } }));
  const env = { NTS: { fetch: (request) => { forwarded.push(request); return nts.fetch(request, { FETCH: upstream, DATA_GO_KR_KEY: "test" }, null); } } };
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18", "CF-Connecting-IP": "203.0.113.7" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = (path, body, bindings = env) => worker.fetch(new Request(`https://api-oiyo.861106.workers.dev${path}`, { method: "POST", headers, body: JSON.stringify(body) }), bindings);
  const call = async (path, name, args, bindings) => (await parse(await post(path, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args } }, bindings)));

  const init = await parse(await post("/mcp/tax", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }));
  assert.equal(init.result.serverInfo.name, "oiyo-tax");
  assert.match(init.result.instructions, /공식 서버가 아닙니다/);
  const list = await parse(await post("/mcp/tax/", { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
  assert.deepEqual(list.result.tools.map(t => t.name).sort(), [...profile, ...NTS_TOOL_NAMES].sort());
  assert.ok(JSON.stringify(list.result.tools).length < 120_000, "tools/list stays small");

  const noBasis = [];
  for (const name of profile) {
    const { result } = await call("/mcp/tax", name, fixtures[name]);
    assert.equal(result?.isError, false, name);
    const { receipt, ...rest } = result.structuredContent;
    if (name === "build_kr_tax_case_file" || name === "get_kr_tax_brief") { assert.equal(receipt, undefined, "a case file holds receipts and a brief is a reminder: neither gets one"); continue; }
    assert.equal(receipt.format, "oiyo-receipt/1", name);
    assert.deepEqual(receipt.inputs, fixtures[name], name);
    assert.ok(receipt.basis.every(b => typeof b === "string"), name);
    if (!receipt.basis.length) noBasis.push(name);
    const full = await call("/mcp", name, fixtures[name]);
    assert.deepEqual(rest, full.result.structuredContent, `${name}: only the receipt is added, /mcp stays as it was`);
  }
  // Tools that compute an amount must name their statutes. The rest list sources, dates or papers.
  assert.deepEqual(noBasis.filter(name => /^(calculate|compare|value)_/.test(name)), []);

  const search = await call("/mcp/tax", "search_nts_tax_rulings", { query: "가산세" });
  assert.equal(search.result.isError, false);
  assert.ok(search.result.structuredContent.total > 0);
  assert.equal(search.result.structuredContent.receipt.kind, "search");
  const vendor = await call("/mcp/tax", "check_kr_business_status", { business_numbers: ["124-81-00998"] });
  assert.equal(vendor.result.structuredContent.receipt.numbers, 1);
  assert.ok(!JSON.stringify(vendor.result.structuredContent.receipt).includes("00998"), "receipt does not repeat business numbers");
  assert.ok(forwarded.every(r => r.method === "POST" && !new URL(r.url).search), "inputs travel in the body, not in a URL");
  assert.equal(forwarded[0].headers.get("CF-Connecting-IP"), "203.0.113.7");

  const strict = await call("/mcp/tax", "check_kr_business_status", { business_numbers: ["124-81-00998"], owner: "x" });
  assert.ok(strict.error || strict.result?.isError, "extra personal fields are refused");
  const unbound = await call("/mcp/tax", "search_nts_tax_rulings", { query: "가산세" }, {});
  assert.equal(unbound.result.isError, true);
  assert.equal(unbound.result.structuredContent.error, "nts_unavailable");
  const outside = await call("/mcp", "search_nts_tax_rulings", { query: "가산세" });
  assert.ok(outside.error || outside.result?.isError, "NTS tools exist only on /mcp/tax");
});

test("/mcp/assistant stays small for phone assistants and answers the brief", async () => {
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node", "MCP-Protocol-Version": "2025-06-18" };
  const parse = async (response) => { const text = await response.text(); return JSON.parse(text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5)); };
  const post = async (method, params) => parse(await worker.fetch(new Request("https://api-oiyo.861106.workers.dev/mcp/assistant", { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), {}));
  const list = await post("tools/list", {});
  assert.equal(list.result.tools.length, 9);
  assert.ok(JSON.stringify(list.result.tools).length < 30_000, `${JSON.stringify(list.result.tools).length}`);
  const brief = await post("tools/call", { name: "get_kr_tax_brief", arguments: fixtures.get_kr_tax_brief });
  assert.equal(brief.result.structuredContent.notify, true);
  assert.ok(brief.result.structuredContent.askFirst.options.length >= 2);
  assert.ok(JSON.stringify(brief.result.structuredContent).length < 6_000, "a daily check costs little to read");
});
