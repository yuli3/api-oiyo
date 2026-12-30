// 각국 세무·회계 현지판 핸들러 (2026-11-21, 1차 일본·2차 미국·3차 프랑스·4차 스페인·5차 중국·2차 영국·대만). 스키마: country-tax-spec.mjs. 계산은 tools-oiyo와 같은 vendored 파일이에요.
import { PRACTICE_OFFICE } from "./vendor/practice-office.mjs";
import { quitCalendar } from "./vendor/tools-tax/kr-quit-calendar-2026.mjs";
import { youthBenefitsFlow } from "./vendor/tools-tax/kr-youth-benefits-flow-2026.mjs";
import { babyFirstYear } from "./vendor/tools-tax/kr-baby-first-year-2026.mjs";
import { krPensionEstimate, krQuitPlan, jpFurusatoLimit, ukMarriageAllowance, caIncomeTax2025 } from "./vendor/tools-tax/new-calc-5-2026.mjs";
import { KR_DESKS, KR_DESKS_AS_OF, deskById, findDesks } from "./vendor/tools-tax/kr-desks-2026.mjs";
import { EXPERTS, EXPERT_VISIT_AS_OF, expertById, findExpertNeeds } from "./vendor/tools-tax/expert-visit-2026.mjs";
import { LETTER_TYPES, buildDemandLetter } from "./vendor/tools-tax/demand-letter-2026.mjs";
import { buildPropertyContract, clausesFor } from "./vendor/tools-tax/property-contract-2026.mjs";
import { householdCheckup } from "./vendor/tools-tax/household-checkup-2026.mjs";
import { buildConsultMemo } from "./vendor/tools-tax/consult-memo-2026.mjs";
import { JP_TAX_AS_OF, JP_TAX_NOTE, jpAppealDeadlines, jpBlueReturn, jpConsumptionTax, jpDepreciation, jpPenalty, jpTaxCalendar } from "./vendor/tools-tax/jp-tax-pack-2026.mjs";

import { US_TAX_AS_OF, US_TAX_NOTE, usAppealDeadlines, usDepreciation, usEstimatedTax, usPenalty, usSelfEmployment, usTaxCalendar } from "./vendor/tools-tax/us-tax-pack-2026.mjs";
import { FR_TAX_AS_OF, FR_TAX_NOTE, frAmortissement, frClaimDeadline, frMicro, frPenalty, frTaxCalendar, frTvaFranchise } from "./vendor/tools-tax/fr-tax-pack-2026.mjs";
import { ES_TAX_AS_OF, ES_TAX_NOTE, esAmortizacion, esAutonomo, esIva, esPlazos, esRecargo, esSancion, esTaxCalendar } from "./vendor/tools-tax/es-tax-pack-2026.mjs";
import { UK_TAX_AS_OF, UK_TAX_NOTE, ukAppealDeadlines, ukCapitalAllowances, ukInterest, ukSaPenalties, ukSelfEmployed, ukTaxCalendar, ukVatCheck } from "./vendor/tools-tax/uk-tax-pack-2026.mjs";
import { TW_TAX_AS_OF, TW_TAX_NOTE, twAppealDeadlines, twBusinessTax, twDepreciation, twIncomeTax, twLateFee, twTaxCalendar } from "./vendor/tools-tax/tw-tax-pack-2026.mjs";
import { intake as worldIntake } from "./vendor/tools-tax/world-law-intake-2026.mjs";
import { CELLS as SCOPE_CELLS, COUNTRIES as SCOPE_COUNTRIES, TASKS as SCOPE_TASKS, STATUS_LABEL as SCOPE_STATUS, FROM_LABEL as SCOPE_FROM, SCOPE_AS_OF, filledCount as scopeFilled, totalCells as scopeTotal, registersFor as scopeRegisters, selfHelpFor as scopeSelfHelp, sourcesFor as scopeSources, afterHireFor as scopeAfterHire, boundaryFor as scopeBoundary, CHANNEL_KIND as SCOPE_CHANNEL } from "./vendor/tools-tax/world-pro-scope.mjs";
import { KR_LEDGER_AS_OF, LEDGER_GROUPS, LEDGER_STATUS, ledgerJson, ledgerState } from "./vendor/tools-tax/kr-value-ledger.mjs";
import { FRESH_START_AS_OF, twDebtClearance, esSecondChance, esInheritanceDeadline } from "./vendor/tools-tax/world-fresh-start-2026.mjs";
import { COURT_FEES_AS_OF, jpCourtFee, deCourtFee } from "./vendor/tools-tax/world-court-fees-2026.mjs";
import { LABOR_PRACTICE_AS_OF, jpOvertimeCheck, ukIrregularHoliday } from "./vendor/tools-tax/world-labor-practice-2026.mjs";
import { SMALL_VAT_AS_OF, deKleinunternehmer, sgGstRegistration } from "./vendor/tools-tax/world-small-business-vat-2026.mjs";
import { PARENTAL_AS_OF, ukMaternityPay, ukChildBenefit, jpChildcareLeave, jpChildAllowance, deElterngeld } from "./vendor/tools-tax/world-parental-pay-2026.mjs";
import { lateInterest } from "./vendor/tools-tax/world-late-payment-2026.mjs";
import { DE_LIFE_AS_OF, erbschaftsteuer, mietkaution, pfaendung, verjaehrung, widerruf } from "./vendor/tools-tax/de-life-law-2026.mjs";
import { us401kLimit, usIraLimit, rothIraLimit, tradVsRoth, ukPensionRelief } from "./vendor/tools-tax/country-pension-4.mjs";
import { socialSecurityTable, pmiDates, ukStudentLoan, nisaPlan } from "./vendor/tools-tax/country-finance-2.mjs";
import { lisaPlan, cpfRefund } from "./vendor/tools-tax/country-finance-3.mjs";
import { caStressTest, cnComboLoan, jpHousingLoanCredit } from "./vendor/tools-tax/country-finance-5.mjs";
import { deTaxCalendar, deGrunderwerbsteuer, deMinijob, deEmployerCost, deAfa } from "./vendor/tools-tax/de-business-pack-2026.mjs";
import { cnBonusCompare, cnAnnualSettlement, cnEmployerCost } from "./vendor/tools-tax/cn-gap-pack-2026.mjs";
import { twSupplementPremium, twEmployerCost, twHouseLandTax } from "./vendor/tools-tax/tw-gap-pack-2026.mjs";
import { frNotaryFees, frAre, frEmployerCost } from "./vendor/tools-tax/fr-gap-pack-2026.mjs";
import { esParo, esPlusvalia, esRentaEstimate } from "./vendor/tools-tax/es-gap-pack-2026.mjs";
import { ukMtdCheck, usNexusCheck } from "./vendor/tools-tax/en-gap-pack-2026.mjs";
import { caRrspRoom, caTfsaRoom, caFhsaRoom, caCppEi, caSelfEmployed, caGstRegistration, caFederalTermination } from "./vendor/tools-tax/ca-gap-pack-2026.mjs";
import { caCrsScore, auSkilledPoints, jpHspPoints, ukSkilledWorkerSalary } from "./vendor/tools-tax/world-immigration-points-2026.mjs";
import { auTaxResidency, caTaxResidency, usForeignEarnedIncomeExclusion, jpForeignTaxCredit, ukStatePensionAbroad, caOasAbroad, leavingCountryChecklist } from "./vendor/tools-tax/world-abroad-money-2026.mjs";
import { auHelpRepayment, auTransferDuty, auRedundancy, auGstRegistration, auRentalBond } from "./vendor/tools-tax/au-gap-pack-2026.mjs";
import { auEmployerCost, caEmployerCost, sgEmployerCost } from "./vendor/tools-tax/world-employer-cost-2-2026.mjs";
import { jpSmallParcel, ukSmallParcel, caMailParcel } from "./vendor/tools-tax/small-parcel-import-2026.mjs";
import { auMedicareSafetyNet, ukPrescriptionCost } from "./vendor/tools-tax/world-medical-2-2026.mjs";
import { frFranchises, esCopagoFarmaceutico } from "./vendor/tools-tax/world-medical-3-2026.mjs";
import { ukEnergyPriceCap, ontarioRpp, sgElectricityTariff, auDefaultMarketOffer } from "./vendor/tools-tax/world-energy-2026.mjs";
import { ukVaccinationSchedule, auVaccinationSchedule, sgVaccinationSchedule, frVaccinationSchedule } from "./vendor/tools-tax/world-vaccines-2026.mjs";
import { ukVehicleTax, deKfzSteuer, jpAutomobileTax, sgRoadTax, twVehicleLicenseTax } from "./vendor/tools-tax/world-car-tax-2026.mjs";
import { ukChildMaintenance, auChildSupport } from "./vendor/tools-tax/world-child-support-2026.mjs";
import { onChildSupport } from "./vendor/tools-tax/world-child-support-ca-2026.mjs";
import { usEitc, usNewDeductions, ukDividendCgt, jpFilingRequired } from "./vendor/tools-tax/world-tax-season-3-2026.mjs";
import { sgPropertyTax, auMedicareLevySurcharge, caEiRegular } from "./vendor/tools-tax/world-tax-season-4-2026.mjs";
import { deCommuteDeduction, deLateSurcharge } from "./vendor/tools-tax/de-tax-return-2026.mjs";
import { twSalary } from "./vendor/tools-tax/taiwan-salary.mjs";
import { cnSalary, SI_BASE_CAP, SI_BASE_MIN } from "./vendor/tools-tax/china-salary.mjs";
import { calculateTaiwanLeave } from "./vendor/tools-tax/taiwan-leave.mjs";
import { calculateTaiwanOvertime } from "./vendor/tools-tax/taiwan-overtime.mjs";
import { calculateCaliforniaOvertime } from "./vendor/tools-tax/california-overtime.mjs";
import { holidays2027, holidayName, workdays2027 } from "./vendor/tools-tax/world-holidays-2027.mjs";
import { FREELANCER_TAX_AS_OF, japanFreelance, chinaFreelance, franceMicro, spainAutonomo } from "./vendor/tools-tax/freelancer-tax-countries.mjs";
import { CAPITAL_GAINS_TAX_AS_OF, japanCapitalGainsTax, chinaCapitalGainsTax, franceCapitalGainsTax, spainCapitalGainsTax } from "./vendor/tools-tax/capital-gains-tax-countries.mjs";
import { krDepreciation } from "./vendor/tools-tax/kr-tax-depreciation-2026.mjs";
import { twParcel, usParcel } from "./vendor/tools-tax/world-parcel-import-3-2026.mjs";
import { euParcel, auParcel, sgParcel, cnCrossBorder } from "./vendor/tools-tax/world-parcel-import-2-2026.mjs";
import { usChildTaxCredit, deKindergeld, caChildBenefit, auFtbA, frAllocationsFamiliales, esCapi, cnChildcareSubsidy, twChildAllowance, sgChildSupport } from "./vendor/tools-tax/world-child-benefit-2026.mjs";
import { cnStudentAidLoan, twStudentLoan, caStudentLoan, frStudentLoan, sgTuitionFeeLoan } from "./vendor/tools-tax/world-student-loan-2-2026.mjs";
import { usRapPayment, jpJassoIncomeLinked, deBafoegRepayment, usAcaOutOfPocket, jpKogakuLimit, deBelastungsgrenze } from "./vendor/tools-tax/world-loans-medical-2026.mjs";
import { jpHouterasu, frAideJuridictionnelle, ukCivilLegalAid, dePkhRate, usLscEligibility } from "./vendor/tools-tax/world-legal-aid-2026.mjs";
import { sgSmallClaims, onClaims, nswDebtClaim } from "./vendor/tools-tax/world-claims-2026.mjs";
import { deGewerbesteuer, twPracticeIncome, sgSelfEmployedMedisave, auSoleTrader } from "./vendor/tools-tax/world-self-employed-2026.mjs";
import { sgAnnualLeave, onRentRules } from "./vendor/tools-tax/world-work-tenancy-2026.mjs";
import { calculateSingaporeOvertime, calculateSingaporeRestDay } from "./vendor/tools-tax/singapore-work-pay.mjs";
import { deResidency, cnResidency, sgResidency } from "./vendor/tools-tax/world-tax-residency-2-2026.mjs";
import { cnCompanyCalendar, twCompanyCalendar, sgCompanyCalendar, caCompanyCalendar, auCompanyCalendar } from "./vendor/tools-tax/world-company-calendar-2-2026.mjs";
import { ukMortgage, deMortgage, frMortgage, esMortgage, twYouthLoan, auMortgage, usHomeSaleExclusion, onLandTransferTax } from "./vendor/tools-tax/world-home-2026.mjs";
import { withholding2 } from "./vendor/tools-tax/world-withholding-2-2026.mjs";
import { auInheritedHouseCgt, caEstateDeadlines, cnInheritanceShares, sgIntestateSuccession } from "./vendor/tools-tax/world-inheritance-2-2026.mjs";
import { auDebtRelief, caDebtRelief, cnLoanInterestCap, frGarnishment, jpGarnishment, sgDebtRelief, ukDebtReliefOrder, usGarnishment } from "./vendor/tools-tax/world-debt-relief-2-2026.mjs";
import { auUnsolicitedCoolingOff, caOntarioCoolingOff, krWithdrawal, sgCancellationPeriod } from "./vendor/tools-tax/world-cooling-off-2-2026.mjs";
import { auTaxCalendar2026_27, caTaxCalendar2027 } from "./vendor/tools-tax/world-tax-calendar-2-2026.mjs";
import { auSmallBusinessDepreciation, caCca, sgCapitalAllowance } from "./vendor/tools-tax/world-depreciation-2-2026.mjs";
import { auCompanyTax, caCorporateTax, sgCorporateTax, twProfitSeekingTax } from "./vendor/tools-tax/world-corporate-tax-2-2026.mjs";
import { auParentalLeavePay, caEiParental, esBirthLeave, frMaternity, sgMaternity, twParental } from "./vendor/tools-tax/world-parental-pay-2-2026.mjs";
import { EXAMPLE_PRICES, gramsFromVolume, printCost, swings as printSwings } from "./vendor/tools-tax/print-cost.mjs";
import { auNationalMinimumWage, caFederalMinimumWage, cnMinimumWage, esSmi, frSmic, twMinimumWage } from "./vendor/tools-tax/world-minimum-wage-2026.mjs";
import { sgStampDuty, sgDueDates, sgTdsr } from "./vendor/tools-tax/sg-gap-pack-2026.mjs";
import { krNpsEarlyDefer, twLaborPensionVoluntary, deRiester, deBasisrente, auSuper } from "./vendor/tools-tax/plan-gap-4-2026.mjs";
import { jpIdecoMonthlyLimit, japanIdecoSaving, chinaPensionSaving, francePerSaving, frPerCeilingSalarie, spainPensionLimit } from "./vendor/tools-tax/pension-countries.mjs";
import { homePurchaseTax } from "./vendor/tools-tax/world-home-purchase-2026.mjs";
import { corporateTax } from "./vendor/tools-tax/world-corporate-tax-2026.mjs";
import { withholding } from "./vendor/tools-tax/world-withholding-2026.mjs";
import { pickWorldYear as wy } from "./vendor/tools-tax/world-year.mjs";
import { ukTakeHome, usTakeHome, jpTakeHome, frTakeHome, esTakeHome } from "./vendor/tools-tax/world-take-home-2026.mjs";
import { usRefund2026, jpKakutei2026, caTakeHome2026, auTakeHome } from "./vendor/tools-tax/world-tax-season-2027.mjs";
import { deEInvoice, deIncomeTax, deMinimumWage, deNoticePeriod, sgCpf, sgIncomeTax, sgNotice } from "./vendor/tools-tax/world-de-sg-pack-2026.mjs";
import { esResidency, frResidency, jpResidency, twResidency, ukStatutoryResidence, usSubstantialPresence } from "./vendor/tools-tax/world-tax-residency-2026.mjs";
import { esVerifactu, frEInvoice, jpInvoiceTransition } from "./vendor/tools-tax/world-einvoice-pack-2026.mjs";
import { frCompanyCalendar, jpCompanyCalendar, ukCompanyCalendar, usCompanyCalendar } from "./vendor/tools-tax/world-company-calendar-2026.mjs";
import { esEmployerCost, jpEmployerCost, ukEmployerCost, usEmployerCost } from "./vendor/tools-tax/world-employer-cost-pack-2026.mjs";
import { caLimitation, cnSmallClaims, frLimitation, jpLimitation, twLimitation, ukLimitation } from "./vendor/tools-tax/world-limitation-pack-2026.mjs";
import { frSuccession, jpGift, jpInheritance, twEstate, ukInheritance, usEstateGift } from "./vendor/tools-tax/world-inheritance-pack-2026.mjs";
import { cnCoolingOff, esCoolingOff, frCoolingOff, jpCoolingOff, twCoolingOff, ukCoolingOff, usCoolingOff } from "./vendor/tools-tax/world-consumer-pack-2026.mjs";
import { TENANCY_AS_OF, cnTenancy, esTenancy, frTenancy, jpTenancy, twTenancy, ukTenancy, usTenancy } from "./vendor/tools-tax/world-tenancy-pack-2026.mjs";
import { LABOR_AS_OF, cnLaborExit, esLaborExit, frLaborExit, jpLaborExit, twLaborExit, ukLaborExit, usLaborExit } from "./vendor/tools-tax/world-labor-pack-2026.mjs";
import { CN_TAX_AS_OF, CN_TAX_NOTE, cnAppealDeadlines, cnBusinessIncome, cnComprehensive, cnDepreciation, cnLateFee, cnSmallProfitCit, cnSmallScaleVat, cnTaxCalendar } from "./vendor/tools-tax/cn-tax-pack-2026.mjs";

const FRP = "https://tools.oiyo.net/fr/";
const ESP = "https://tools.oiyo.net/es/";
const ZHP = "https://tools.oiyo.net/zh/";
const ukToday = () => new Date().toISOString().slice(0, 10); // London (GMT in winter)
const twToday = () => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10); // 臺北時間
const cnToday = () => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10); // 北京时间
const esToday = () => new Date(Date.now() + 1 * 3_600_000).toISOString().slice(0, 10); // Madrid (hora de invierno)
const frToday = () => new Date(Date.now() + 1 * 3_600_000).toISOString().slice(0, 10); // Paris (heure d'hiver)
const EN = "https://tools.oiyo.net/en/";
const usToday = () => new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10); // US Eastern (standard time) date
const JA = "https://tools.oiyo.net/ja/";
const jpToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10); // 일본 날짜(JST = KST)

// 실무 오피스 방문 (2026-11-23): tools.oiyo.net 오피스와 같은 층·방 데이터 (scripts/sync-practice-office.mjs).
export function visitOffice(i) {
  const O = PRACTICE_OFFICE;
  const lang = O.langs[i?.lang] ? i.lang : "en";
  const L = O.langs[lang];
  // Korea-only rooms (insurance, realty, biz, welfare) are named in ko and en only.
  const nm = (k, id) => L[k][id] ?? O.langs.en[k][id] ?? O.langs.ko[k][id];
  const fl = O.floors[i?.country];
  if (!fl) return { error: `country must be one of ${Object.keys(O.floors).join(", ")}` };
  const page = `https://tools.oiyo.net/${lang}/${O.slugs[lang]}/`;
  const base = { asOf: O.asOf, country: fl.id, floor: `${fl.flag} ${L.countries[fl.id]}`, page, mcpServer: fl.mcp, note: "General information only: no legal, tax or investment advice, representation or filing. Check the free official help for individual cases." };
  if (!i?.room) return { ...base, rooms: fl.rooms.map((r) => ({ id: r.id, name: nm("rooms", r.id), about: nm("roomDesc", r.id), tools: r.tools.length, open: r.tools.length > 0 })) };
  const r = fl.rooms.find((x) => x.id === i.room);
  if (!r) return { ...base, error: `room must be one of ${fl.rooms.map((x) => x.id).join(", ")}` };
  const tools = r.tools.filter((t) => !i?.audience || t.who === i.audience).map((t) => ({ title: t.title, url: `https://tools.oiyo.net${t.href}`, for: t.who === "pro" ? "practitioners" : "clients", ...(t.mcp ? { mcpTool: t.mcp } : {}) }));
  return { ...base, room: r.id, name: nm("rooms", r.id), about: nm("roomDesc", r.id), intake: nm("intake", r.id), tools, skills: r.skills.map((k) => ({ name: k.id, download: `https://tools.oiyo.net${k.zip}` })), freeHelp: r.help, open: tools.length > 0 };
}

export function makeCountryTaxHandlers() {
  const jp = (slug, body) => ({ asOf: JP_TAX_AS_OF, country: "JP", ...(Array.isArray(body) ? { deadlines: body } : body), page: `${JA}${slug}/`, note: JP_TAX_NOTE });
  const us = (slug, body) => ({ asOf: US_TAX_AS_OF, country: "US", ...(Array.isArray(body) ? { deadlines: body } : body), page: `${EN}${slug}/`, note: US_TAX_NOTE });
  const fr = (slug, body) => ({ asOf: FR_TAX_AS_OF, country: "FR", ...(Array.isArray(body) ? { deadlines: body } : body), page: `${FRP}${slug}/`, note: FR_TAX_NOTE });
  const es = (slug, body) => ({ asOf: ES_TAX_AS_OF, country: "ES", ...(Array.isArray(body) ? { deadlines: body } : body), page: `${ESP}${slug}/`, note: ES_TAX_NOTE });
  const cn = (slug, body) => ({ asOf: CN_TAX_AS_OF, country: "CN", ...(Array.isArray(body) ? { deadlines: body } : body), page: `${ZHP}${slug}/`, note: CN_TAX_NOTE });
  const uk = (slug, body) => ({ asOf: UK_TAX_AS_OF, country: "GB", ...(Array.isArray(body) ? { deadlines: body } : body), page: `${EN}${slug}/`, note: UK_TAX_NOTE });
  const tw = (slug, body) => ({ asOf: TW_TAX_AS_OF, country: "TW", ...(Array.isArray(body) ? { deadlines: body } : body), page: `${ZHP}${slug}/`, note: TW_TAX_NOTE });
  const LABOR_NOTE = "General information and estimates only: no legal advice, no representation, no filing. Values that could not be verified are flagged in items, not computed. Check with the local labour office or a qualified professional.";
  const lab = (base, slug, body) => ({ asOf: LABOR_AS_OF, ...body, page: `${base}${slug}/`, note: LABOR_NOTE });
  const TENANCY_NOTE = "General information and estimates only: no legal advice, no representation, no filing. Values that could not be verified are flagged in items, not computed. Check with a free local housing advice service or a qualified professional.";
  const ten = (base, slug, body) => ({ asOf: TENANCY_AS_OF, ...body, page: `${base}${slug}/`, note: TENANCY_NOTE });
  const CONSUMER_NOTE = "General information only: no legal advice, no representation, no notices sent. Holiday calendars and unverified rules are flagged in items, not computed. Send the notice early and keep proof; check with a free local consumer advice service.";
  const con = (base, slug, body) => ({ ...body, page: `${base}${slug}/`, note: CONSUMER_NOTE });
  const INHERITANCE_NOTE = "General information and estimates only: no tax advice, no representation, no filing. Values that could not be verified are flagged in items, not computed. Check with the tax office or a qualified professional.";
  const inh = (base, slug, body) => ({ ...body, page: `${base}${slug}/`, note: INHERITANCE_NOTE });
  const CLAIMS_NOTE = "General information only: no legal advice, no representation, no filing. The limitation date is an estimate from the start date given; interruption, suspension and discovery rules are not applied. Act well before it.";
  const clm = (base, slug, body) => ({ ...body, page: `${base}${slug}/`, note: CLAIMS_NOTE });
  const EMP_NOTE = "General estimate only: not payroll or tax advice, no filing. Items listed as not included were not verified and are not added.";
  const emp = (base, slug, body) => ({ ...body, page: `${base}${slug}/`, note: EMP_NOTE });
  const CAL_NOTE = "General information only: not tax or company-law advice, no filing. Weekends move to Monday; public holidays are not applied.";
  const cal = (base, slug, body) => ({ ...body, page: `${base}${slug}/`, note: CAL_NOTE });
  const FRESH_START_NOTE = "General information only: debt relief conditions and deadlines, not legal advice, nothing filed.";
  const COURT_FEE_NOTE = "General information only: statutory court fees, not legal advice, nothing filed.";
  const LABOR_PRACTICE_NOTE = "General information only: working-time caps and holiday accrual, not legal advice, nothing filed.";
  const SMALL_VAT_NOTE = "General information only: VAT/GST registration status, not tax advice, nothing filed.";
  const PARENTAL_NOTE = "General information only: statutory parental pay and child benefit, eligibility not checked, no claims filed.";
  const LATE_NOTE = "General information only: statutory late payment interest between businesses, not legal advice, no claims filed.";
  const DE_LIFE_NOTE = "Allgemeine Information, keine Rechts- oder Steuerberatung. General information only, not legal or tax advice.";
  const PLAN_NOTE = "General information only: scheme limits, tax relief and loan figures from official rules. Not financial, tax or investment advice; no product is recommended.";
  const T = "https://tools.oiyo.net";
  const pl = (page, body) => ({ ...(body ?? { error: "Check the inputs." }), page: `${T}${page}`, note: PLAN_NOTE });
  const GAP_NOTE = "General information only, from official sources read on 2 Dec 2026. Unverified items are flagged and not computed. Not tax, legal or financial advice; nothing is filed.";
  const gap = (page, body) => ({ ...(body ?? { error: "Check the inputs." }), page: `${T}${page}`, note: GAP_NOTE });
  const MW_NOTE = "General information only, from official minimum wage pages read on 23 Dec 2026. Unverified values are null and not computed. Not legal advice.";
  const mw = (page, body) => ({ ...body, page: `${T}${page}`, note: MW_NOTE });
  const PP_NOTE = "General information only, from official parental pay pages read on 23 Dec 2026. Eligibility is not checked; unverified values are not computed.";
  const pp = (page, body) => ({ ...body, page: `${T}${page}`, note: PP_NOTE });
  const CT_NOTE = "General information only, from official corporate tax pages read on 23 Dec 2026. National tax only; not tax advice.";
  const ct = (page, body) => ({ ...body, page: `${T}${page}`, note: CT_NOTE });
  const LIFE_NOTE = "General information only, from official pages read on 25 Dec 2026 (JP, UK, CA parcels: 23 Nov 2026). Eligibility is not checked; unverified values are not computed. Not tax or customs advice.";
  const TS4_NOTE = "General information from official sources read on 29 Dec 2026 (IRAS, gov.sg, ATO, canada.ca). Not tax advice and not a benefit decision.";
  const DE_NOTE = "Allgemeine Information nach EStG/AO (gesetze-im-internet.de, gelesen 29.12.2026), keine Steuerberatung.";
  const TS3_NOTE = "General information from official sources read on 29 Dec 2026 (IRS, U.S. Code, GOV.UK). Not tax advice and not a return.";
  const S = (v) => (v === undefined || v === null ? "" : String(v));
  const n = (v, d = 0) => (Number.isFinite(Number(v)) && v !== "" && v !== null && v !== undefined ? Number(v) : d);
  const HOME_NOTE = "General information only: taxes on buying a home from official rates, not tax or legal advice; fees not included.";
  const CIT_NOTE = "General information only: national statutory rate on the taxable profit given, not tax advice, no filing.";
  const WHT_NOTE = "General information only: domestic rate before any tax treaty, not tax advice, no filing.";
  const TH_NOTE = "General estimate for one year: not tax advice and not the payroll withholding. Items listed as not included were not verified and are not added.";
  const DSG_NOTE = "General information only: not tax or legal advice.";
  const DEP = "https://tools.oiyo.net/de/";
  const dsg = (url, body) => ({ ...body, page: url, note: DSG_NOTE });
  const RES_NOTE = "General information only: not tax advice; tax treaties can override the result.";
  const res = (url, body) => ({ ...body, page: url, note: RES_NOTE });
  const EIN_NOTE = "General information only: not tax advice, no filing, no software certification.";
  const ein = (base, slug, body) => ({ ...body, page: `${base}${slug}/`, note: EIN_NOTE });
  return {
    "/v1/withholding/jp": (i) => ({ ...withholding({ ...i, country: "JP" }), page: `${EN}withholding-tax-non-resident-payments/`, note: WHT_NOTE }),
    "/v1/withholding/us": (i) => ({ ...withholding({ ...i, country: "US" }), page: `${EN}withholding-tax-non-resident-payments/`, note: WHT_NOTE }),
    "/v1/withholding/fr": (i) => ({ ...withholding({ ...i, country: "FR" }), page: `${EN}withholding-tax-non-resident-payments/`, note: WHT_NOTE }),
    "/v1/withholding/es": (i) => ({ ...withholding({ ...i, country: "ES" }), page: `${EN}withholding-tax-non-resident-payments/`, note: WHT_NOTE }),
    "/v1/withholding/tw": (i) => ({ ...withholding({ ...i, country: "TW" }), page: `${EN}withholding-tax-non-resident-payments/`, note: WHT_NOTE }),
    "/v1/withholding/de": (i) => ({ ...withholding({ ...i, country: "DE" }), page: `${EN}withholding-tax-non-resident-payments/`, note: WHT_NOTE }),
    "/v1/corporate-tax/jp": (i) => ({ ...corporateTax({ ...i, country: "JP" }), page: `${EN}corporate-tax-calculator-2026/`, note: CIT_NOTE }),
    "/v1/corporate-tax/uk": (i) => ({ ...corporateTax({ ...i, country: "UK" }), page: `${EN}corporate-tax-calculator-2026/`, note: CIT_NOTE }),
    "/v1/corporate-tax/us": (i) => ({ ...corporateTax({ ...i, country: "US" }), page: `${EN}corporate-tax-calculator-2026/`, note: CIT_NOTE }),
    "/v1/corporate-tax/fr": (i) => ({ ...corporateTax({ ...i, country: "FR" }), page: `${EN}corporate-tax-calculator-2026/`, note: CIT_NOTE }),
    "/v1/corporate-tax/es": (i) => ({ ...corporateTax({ ...i, country: "ES" }), page: `${EN}corporate-tax-calculator-2026/`, note: CIT_NOTE }),
    "/v1/corporate-tax/de": (i) => ({ ...corporateTax({ ...i, country: "DE" }), page: `${EN}corporate-tax-calculator-2026/`, note: CIT_NOTE }),
    "/v1/home-purchase/uk": (i) => ({ ...homePurchaseTax({ ...i, country: "UK" }), page: `${EN}uk-stamp-duty-calculator-2026/`, note: HOME_NOTE }),
    "/v1/home-purchase/jp": (i) => ({ ...homePurchaseTax({ ...i, country: "JP" }), page: "https://tools.oiyo.net/ja/acquisition-tax-calculator/", note: HOME_NOTE }),
    "/v1/home-purchase/fr": (i) => ({ ...homePurchaseTax({ ...i, country: "FR" }), page: "https://tools.oiyo.net/fr/acquisition-tax-calculator/", note: HOME_NOTE }),
    "/v1/home-purchase/es": (i) => ({ ...homePurchaseTax({ ...i, country: "ES" }), page: "https://tools.oiyo.net/es/acquisition-tax-calculator/", note: HOME_NOTE }),
    "/v1/home-purchase/cn": (i) => ({ ...homePurchaseTax({ ...i, country: "CN" }), page: "https://tools.oiyo.net/zh/acquisition-tax-calculator/", note: HOME_NOTE }),
    "/v1/de/inheritance-tax": (i) => ({ ...erbschaftsteuer(i), asOf: DE_LIFE_AS_OF, page: "https://tools.oiyo.net/de/erbschaftsteuer-rechner-2026/", note: DE_LIFE_NOTE }),
    "/v1/de/garnishment": (i) => ({ ...pfaendung(i), asOf: DE_LIFE_AS_OF, page: "https://tools.oiyo.net/de/pfaendungsfreigrenze-rechner-2026/", note: DE_LIFE_NOTE }),
    "/v1/de/withdrawal": (i) => ({ ...widerruf(i), asOf: DE_LIFE_AS_OF, page: "https://tools.oiyo.net/de/widerruf-kaution-verjaehrung-rechner/", note: DE_LIFE_NOTE }),
    "/v1/de/rent-deposit": (i) => ({ ...mietkaution(i), asOf: DE_LIFE_AS_OF, page: "https://tools.oiyo.net/de/widerruf-kaution-verjaehrung-rechner/", note: DE_LIFE_NOTE }),
    "/v1/de/limitation": (i) => ({ ...verjaehrung(i), asOf: DE_LIFE_AS_OF, page: "https://tools.oiyo.net/de/widerruf-kaution-verjaehrung-rechner/", note: DE_LIFE_NOTE }),
    "/v1/late-payment/de": (i) => ({ ...lateInterest({ ...i, country: "DE" }), page: `${EN}b2b-late-payment-interest-calculator/`, note: LATE_NOTE }),
    "/v1/late-payment/fr": (i) => ({ ...lateInterest({ ...i, country: "FR" }), page: `${EN}b2b-late-payment-interest-calculator/`, note: LATE_NOTE }),
    "/v1/late-payment/es": (i) => ({ ...lateInterest({ ...i, country: "ES" }), page: `${EN}b2b-late-payment-interest-calculator/`, note: LATE_NOTE }),
    "/v1/late-payment/uk": (i) => ({ ...lateInterest({ ...i, country: "UK" }), page: `${EN}b2b-late-payment-interest-calculator/`, note: LATE_NOTE }),
    "/v1/parental/uk-maternity-pay": (i) => ({ ...ukMaternityPay(i), asOf: PARENTAL_AS_OF, page: `${EN}parental-pay-calculator-2026/`, note: PARENTAL_NOTE }),
    "/v1/parental/uk-child-benefit": (i) => ({ ...ukChildBenefit(i), asOf: PARENTAL_AS_OF, page: `${EN}parental-pay-calculator-2026/`, note: PARENTAL_NOTE }),
    "/v1/parental/jp-childcare-leave": (i) => ({ ...jpChildcareLeave(i), asOf: PARENTAL_AS_OF, page: `${EN}parental-pay-calculator-2026/`, note: PARENTAL_NOTE }),
    "/v1/parental/jp-child-allowance": (i) => ({ ...jpChildAllowance(i), asOf: PARENTAL_AS_OF, page: `${EN}parental-pay-calculator-2026/`, note: PARENTAL_NOTE }),
    "/v1/parental/de-elterngeld": (i) => ({ ...deElterngeld(i), asOf: PARENTAL_AS_OF, page: `${EN}parental-pay-calculator-2026/`, note: PARENTAL_NOTE }),
    "/v1/small-business-vat/de": (i) => ({ ...deKleinunternehmer(i), asOf: SMALL_VAT_AS_OF, page: `${EN}small-business-vat-registration-check/`, note: SMALL_VAT_NOTE }),
    "/v1/small-business-vat/sg": (i) => ({ ...sgGstRegistration(i), asOf: SMALL_VAT_AS_OF, page: `${EN}small-business-vat-registration-check/`, note: SMALL_VAT_NOTE }),
    "/v1/labor-practice/jp-overtime": (i) => ({ ...jpOvertimeCheck(i), asOf: LABOR_PRACTICE_AS_OF, page: `${EN}overtime-cap-holiday-accrual-check/`, note: LABOR_PRACTICE_NOTE }),
    "/v1/labor-practice/uk-holiday": (i) => ({ ...ukIrregularHoliday(i), asOf: LABOR_PRACTICE_AS_OF, page: `${EN}overtime-cap-holiday-accrual-check/`, note: LABOR_PRACTICE_NOTE }),
    "/v1/court-fee/jp": (i) => ({ ...jpCourtFee(i), asOf: COURT_FEES_AS_OF, page: `${EN}court-fee-calculator-japan-germany/`, note: COURT_FEE_NOTE }),
    "/v1/court-fee/de": (i) => ({ ...deCourtFee(i), asOf: COURT_FEES_AS_OF, page: `${EN}court-fee-calculator-japan-germany/`, note: COURT_FEE_NOTE }),
    "/v1/fresh-start/tw-debt": (i) => ({ ...twDebtClearance(i), asOf: FRESH_START_AS_OF, page: "https://tools.oiyo.net/zh/taiwan-debt-clearance-checker/", note: FRESH_START_NOTE }),
    "/v1/fresh-start/es-second-chance": (i) => ({ ...esSecondChance(i), asOf: FRESH_START_AS_OF, page: "https://tools.oiyo.net/es/segunda-oportunidad-plazo-sucesiones/", note: FRESH_START_NOTE }),
    "/v1/fresh-start/es-inheritance": (i) => ({ ...esInheritanceDeadline(i), asOf: FRESH_START_AS_OF, page: "https://tools.oiyo.net/es/segunda-oportunidad-plazo-sucesiones/", note: FRESH_START_NOTE }),
    "/v1/take-home/uk": (i) => ({ ...ukTakeHome(i), page: `${EN}uk-take-home-pay-calculator-2026/`, note: TH_NOTE }),
    "/v1/take-home/us": (i) => ({ ...usTakeHome(i), page: `${EN}us-take-home-pay-calculator-2026/`, note: TH_NOTE }),
    "/v1/take-home/jp": (i) => ({ ...jpTakeHome(i), page: `${JA}japan-salary-calculator/`, note: TH_NOTE }),
    "/v1/tax-season/us-refund": (i) => ({ ...usRefund2026(i), page: `${EN}us-tax-refund-estimator-2026/`, note: TH_NOTE }),
    "/v1/tax-season/jp-kakutei": (i) => ({ ...jpKakutei2026(i), page: `${JA}kakutei-shinkoku-2027-calculator/`, note: TH_NOTE }),
    "/v1/take-home/ca": (i) => ({ ...caTakeHome2026(i), page: `${EN}canada-take-home-pay-calculator-2026/`, note: TH_NOTE }),
    "/v1/take-home/au": (i) => ({ ...auTakeHome(i), page: `${EN}australia-take-home-pay-calculator-2026-27/`, note: TH_NOTE }),
    "/v1/take-home/fr": (i) => ({ ...frTakeHome(i), page: `${FRP}france-salary-calculator/`, note: TH_NOTE }),
    "/v1/planning/us/retirement-limits": (i) => pl("/en/us-401k-ira-limits-calculator/", { year: wy(i?.year), k401: us401kLimit(n(i?.age, 40), wy(i?.year)), ira: usIraLimit(n(i?.age, 40), wy(i?.year)), roth: rothIraLimit(n(i?.age, 40), n(i?.magi), i?.filing ?? "single", wy(i?.year)) }),
    "/v1/planning/us/traditional-vs-roth": (i) => pl("/en/us-401k-ira-limits-calculator/", tradVsRoth({ contribution: n(i?.contribution), years: n(i?.years, 30), growth: n(i?.growth, 0.06), rateNow: n(i?.rateNow, 0.22), rateLater: n(i?.rateLater, 0.12) })),
    "/v1/planning/us/social-security": (i) => pl("/en/social-security-claiming-age-calculator/", socialSecurityTable(S(i?.birthDate), S(i?.pia), S(i?.lifeAge ?? 85))),
    "/v1/planning/us/pmi": (i) => pl("/en/pmi-removal-date-calculator/", pmiDates(S(i?.value), S(i?.loan), S(i?.rate), S(i?.years ?? 30), i?.extra ? S(i.extra) : "")),
    "/v1/planning/uk/pension-relief": (i) => pl("/en/uk-pension-tax-relief-calculator/", ukPensionRelief({ earnings: n(i?.earnings), netContribution: n(i?.netContribution) })),
    "/v1/planning/uk/lifetime-isa": (i) => pl("/en/lifetime-isa-bonus-calculator/", lisaPlan(S(i?.age), S(i?.balance ?? 0), S(i?.yearly), S(i?.growth ?? 4), S(i?.targetAge ?? 50))),
    "/v1/planning/uk/student-loan": (i) => pl("/en/uk-student-loan-plan-2-plan-5-calculator/", ukStudentLoan(i?.plan === "plan5" ? "plan5" : "plan2", S(i?.balance), S(i?.salary), S(i?.growth ?? 2), S(i?.base ?? 4.1), S(i?.thresholdGrowth ?? 0))),
    "/v1/planning/jp/nisa": (i) => pl("/ja/nisa-limit-planner/", nisaPlan(S(i?.used ?? 0), S(i?.usedGrowth ?? 0), S(i?.monthly), S(i?.growthYear ?? 0), S(i?.startYear ?? 2026))),
    "/v1/planning/jp/ideco": (i) => pl("/ja/pension-optimizer-calculator/", { monthlyLimit: jpIdecoMonthlyLimit(i?.category ?? "employee", i?.period === "reform" ? "reform" : "current", n(i?.otherMonthly)), saving: i?.salary ? japanIdecoSaving({ salary: n(i.salary), otherIncome: n(i.otherIncome), socialInsurance: n(i.socialInsurance), spouse: !!i.spouse, dependents: n(i.dependents), annualContribution: n(i.annualContribution) }) : null }),
    "/v1/planning/jp/housing-loan-credit": (i) => pl("/ja/housing-loan-deduction-calculator/", jpHousingLoanCredit({ loan: n(i?.loan), annualRatePct: n(i?.annualRatePct), termYears: n(i?.termYears, 35), borrowingLimit: n(i?.borrowingLimit), creditYears: Number(i?.creditYears) === 10 ? 10 : 13, incomeTax: n(i?.incomeTax), residentTaxCap: n(i?.residentTaxCap, 97500) })),
    "/v1/planning/cn/personal-pension": (i) => pl("/zh/personal-pension-tax-calculator/", chinaPensionSaving({ income: n(i?.income), socialInsurance: n(i?.socialInsurance), specialAdditional: n(i?.specialAdditional), otherDeductions: n(i?.otherDeductions), contribution: n(i?.contribution) })),
    "/v1/planning/cn/combo-loan": (i) => pl("/zh/housing-provident-fund-combo-loan-calculator/", cnComboLoan({ fundAmount: n(i?.fundAmount), fundRatePct: n(i?.fundRatePct), commercialAmount: n(i?.commercialAmount), commercialRatePct: n(i?.commercialRatePct), years: n(i?.years, 30), method: i?.method === "principal" ? "principal" : "annuity" })),
    "/v1/planning/fr/per": (i) => { const plafond = n(i?.plafond) > 0 ? n(i.plafond) : frPerCeilingSalarie(n(i?.revenusPro2025, n(i?.revenu))); return pl("/fr/pension-optimizer-calculator/", { plafond, ...francePerSaving({ revenu: n(i?.revenu), couple: !!i?.couple, children: n(i?.children), versement: n(i?.versement), plafond }) }); },
    "/v1/planning/es/pension-plan": (i) => pl("/es/pension-optimizer-calculator/", spainPensionLimit({ individual: n(i?.individual), employer: n(i?.employer), workerEmployment: n(i?.workerEmployment), workIncomeOver60k: !!i?.workIncomeOver60k, autonomo: n(i?.autonomo), netIncome: n(i?.netIncome) })),
    "/v1/planning/sg/cpf-housing-refund": (i) => pl("/en/cpf-housing-refund-calculator/", cpfRefund(S(i?.upfront), S(i?.monthly ?? 0), S(i?.months ?? 0), S(i?.rate ?? 2.5), S(i?.price), S(i?.loan ?? 0))),
    "/v1/planning/ca/stress-test": (i) => pl("/en/canada-mortgage-stress-test-calculator/", caStressTest({ grossAnnualIncome: n(i?.grossAnnualIncome), contractRatePct: n(i?.contractRatePct), amortizationYears: n(i?.amortizationYears, 25), propertyTaxMonthly: n(i?.propertyTaxMonthly), heatingMonthly: n(i?.heatingMonthly), condoFeesMonthly: n(i?.condoFeesMonthly), otherDebtMonthly: n(i?.otherDebtMonthly) })),
    "/v1/planning/kr/national-pension-timing": (i) => pl("/ko/national-pension-early-deferred-calculator/", krNpsEarlyDefer({ birthYear: n(i?.birthYear), monthly: n(i?.monthly), mode: i?.mode === "defer" ? "defer" : "early", earlyYears: n(i?.earlyYears, 1), deferMonths: n(i?.deferMonths, 12), deferSharePct: n(i?.deferSharePct, 100), untilAge: n(i?.untilAge, 85) })),
    "/v1/planning/tw/labor-pension-voluntary": (i) => pl("/zh/taiwan-labor-pension-voluntary-contribution/", twLaborPensionVoluntary({ monthlyWage: n(i?.monthlyWage), voluntaryPct: n(i?.voluntaryPct, 6), marginalRatePct: n(i?.marginalRatePct, 5) })),
    "/v1/planning/de/riester-ruerup": (i) => pl("/de/riester-ruerup-rechner/", { riester: deRiester({ vorjahresEinnahmen: n(i?.vorjahresEinnahmen), eigenbeitrag: n(i?.eigenbeitrag), kinderVor2008: n(i?.kinderVor2008), kinderAb2008: n(i?.kinderAb2008), berufseinsteiger: i?.berufseinsteiger === true, grenzsteuersatzPct: n(i?.grenzsteuersatzPct, 30) }), basisrente: i?.basisrenteBeitrag === undefined ? null : deBasisrente({ jahr: n(i?.basisrenteJahr, 2026) === 2025 ? 2025 : 2026, beitrag: n(i?.basisrenteBeitrag), grvBeitraegeGesamt: n(i?.grvBeitraegeGesamt), zusammen: i?.zusammen === true, grenzsteuersatzPct: n(i?.grenzsteuersatzPct, 30) }) }),
    "/v1/planning/kr/national-pension-estimate": (i) => pl("/ko/national-pension-estimate-calculator/", krPensionEstimate({ startYear: n(i?.startYear), endYear: n(i?.endYear), monthlyIncome: n(i?.monthlyIncome), gapMonths: n(i?.gapMonths), spouse: i?.spouse === true, dependents: n(i?.dependents) })),
    "/v1/planning/kr/youth-benefits": (i) => pl("/ko/youth-benefits-flow/", youthBenefitsFlow({ age: n(i?.age), salary: n(i?.salary), smeYouth: i?.smeYouth === true, monthlyRent: n(i?.monthlyRent), deposit: n(i?.deposit), rentEligible: i?.rentEligible === true, livesApart: i?.livesApart === true, youthAssets: n(i?.youthAssets), parentIncome: i?.parentIncome == null ? undefined : n(i?.parentIncome), parentAssets: i?.parentAssets == null ? undefined : n(i?.parentAssets), savingsMonthly: n(i?.savingsMonthly), work: ["smeEmployee", "smeNewHire", "otherEmployee"].includes(i?.work) ? i.work : undefined, household: ["upTo150", "upTo200", "over200"].includes(i?.household) ? i.household : undefined, rentYear: n(i?.rentYear) === 2027 ? 2027 : 2026 })),
    "/v1/planning/kr/baby-first-year": (i) => {
      const order = n(i?.birthOrder);
      const pickOf = (v, list) => (list.includes(v) ? v : undefined);
      return pl("/ko/baby-first-year-flow/", babyFirstYear({
        birthDate: String(i?.birthDate ?? ""), birthOrder: order === 3 ? 3 : order === 2 ? 2 : 1, kind: pickOf(i?.kind, ["single", "premature", "multiple"]),
        mom: { insured: i?.momInsured !== false, monthlyWage: n(i?.momWage), priorityFirm: i?.momPriorityFirm === true, leaveMonths: n(i?.momLeaveMonths) },
        dad: { insured: i?.dadInsured !== false, monthlyWage: n(i?.dadWage), priorityFirm: i?.dadPriorityFirm === true, leaveMonths: n(i?.dadLeaveMonths), leaveStartMonth: n(i?.dadLeaveStartMonth), spouseLeave: i?.spouseLeave === true },
        daycareFromMonth: i?.daycareFromMonth == null ? undefined : n(i?.daycareFromMonth), region: pickOf(i?.region, ["capital", "nonCapital", "depopulation", "depopulationSpecial"]),
        preferredRegion: i?.preferredRegion === true, taxSalary: i?.taxSalary == null ? undefined : n(i?.taxSalary), taxPersons: i?.taxPersons == null ? undefined : n(i?.taxPersons),
      }));
    },
    "/v1/planning/kr/quit-calendar": (i) => pl("/ko/quit-date-calendar/", quitCalendar({ start: String(i?.start ?? ""), last: String(i?.last ?? ""), monthlyWage: n(i?.monthlyWage), involuntary: i?.involuntary === true, age50OrDisabled: i?.age50OrDisabled === true, age55: i?.age55 === true, insuredYears: i?.insuredYears == null ? undefined : n(i?.insuredYears), unusedLeaveDays: i?.unusedLeaveDays == null ? 0 : n(i?.unusedLeaveDays), hoursPerDay: i?.hoursPerDay == null ? undefined : n(i?.hoursPerDay) })),
    "/v1/planning/kr/quit": (i) => pl("/ko/quit-one-stop-calculator/", krQuitPlan({ monthlyWage: n(i?.monthlyWage), years: n(i?.years), annualBonus: n(i?.annualBonus), annualLeavePay: n(i?.annualLeavePay), insuredYears: n(i?.insuredYears), age50OrDisabled: i?.age50OrDisabled === true, involuntary: i?.involuntary === true })),
    "/v1/planning/jp/furusato-limit": (i) => pl("/ja/furusato-nozei-limit-calculator/", jpFurusatoLimit({ residentIncomeLevy: n(i?.residentIncomeLevy), incomeTaxRatePct: n(i?.incomeTaxRatePct, 10), donation: i?.donation === undefined ? undefined : n(i?.donation) })),
    "/v1/planning/uk/marriage-allowance": (i) => pl("/en/uk-marriage-allowance-calculator/", ukMarriageAllowance({ lowerIncome: n(i?.lowerIncome), higherIncome: n(i?.higherIncome), scotland: i?.scotland === true, married: i?.married !== false })),
    "/v1/planning/us/california-income-tax": (i) => pl("/en/california-income-tax-calculator-2025/", caIncomeTax2025({ taxableIncome: n(i?.taxableIncome), filing: i?.filing === "mfj" ? "mfj" : "single" })),
    "/v1/gap/de/tax-calendar": (i) => gap("/de/steuerkalender-2026/", deTaxCalendar(i)),
    "/v1/gap/de/grunderwerbsteuer": (i) => gap("/de/grunderwerbsteuer-rechner-bundeslaender/", deGrunderwerbsteuer(i)),
    "/v1/gap/de/minijob": (i) => gap("/de/minijob-rechner-2026/", deMinijob(i)),
    "/v1/gap/de/employer-cost": (i) => gap("/de/arbeitgeberkosten-rechner-2026/", deEmployerCost(i)),
    "/v1/gap/de/afa": (i) => gap("/de/afa-rechner-2026/", deAfa(i)),
    "/v1/gap/cn/bonus-compare": (i) => gap("/zh/china-year-end-bonus-tax-comparison/", cnBonusCompare(i)),
    "/v1/gap/cn/annual-settlement": (i) => gap("/zh/china-annual-tax-settlement-refund-estimator/", cnAnnualSettlement(i)),
    "/v1/gap/cn/employer-cost": (i) => gap("/zh/china-employer-social-insurance-housing-fund-cost/", cnEmployerCost(i)),
    "/v1/gap/tw/nhi-supplement": (i) => gap("/zh/taiwan-nhi-supplementary-premium-calculator/", twSupplementPremium(i)),
    "/v1/gap/tw/employer-cost": (i) => gap("/zh/taiwan-employer-labor-health-insurance-cost/", twEmployerCost(i)),
    "/v1/gap/tw/house-land-tax": (i) => gap("/zh/taiwan-house-land-income-tax-2-calculator/", twHouseLandTax(i)),
    "/v1/gap/fr/notary-fees": (i) => gap("/fr/frais-de-notaire-calcul-2026/", frNotaryFees(i)),
    "/v1/gap/fr/are": (i) => gap("/fr/allocation-chomage-are-calcul/", frAre(i)),
    "/v1/gap/fr/employer-cost": (i) => gap("/fr/cout-employeur-cotisations-patronales-2026/", frEmployerCost(i)),
    "/v1/gap/es/paro": (i) => gap("/es/calculo-paro-prestacion-desempleo/", esParo(i)),
    "/v1/gap/es/plusvalia": (i) => gap("/es/plusvalia-municipal-calculo/", esPlusvalia(i)),
    "/v1/gap/es/renta": (i) => gap("/es/renta-devolucion-estimacion/", esRentaEstimate(i)),
    "/v1/gap/uk/making-tax-digital": (i) => gap("/en/uk-making-tax-digital-income-tax-check/", ukMtdCheck(i)),
    "/v1/gap/us/sales-tax-nexus": (i) => gap("/en/us-sales-tax-economic-nexus-by-state/", usNexusCheck(i)),
    "/v1/gap/ca/registered-plan-room": (i) => gap("/en/canada-rrsp-tfsa-fhsa-contribution-room-calculator/", { rrsp: caRrspRoom({ year: Number(i?.year) === 2027 ? 2027 : 2026, earnedIncomePrev: i?.earnedIncomePrev, pensionAdjustment: i?.pensionAdjustment, unusedRoom: i?.unusedRrspRoom }), tfsa: i?.birthYear ? caTfsaRoom({ birthYear: i.birthYear, year: Number(i?.year) === 2027 ? 2027 : 2026, contributed: i?.tfsaContributed, withdrawnBeforeThisYear: i?.tfsaWithdrawn }) : null, fhsa: Array.isArray(i?.fhsaPriorYears) ? caFhsaRoom({ prior: i.fhsaPriorYears.slice(0, 15) }) : null }),
    "/v1/gap/ca/cpp-ei": (i) => gap("/en/canada-cpp-ei-contributions-calculator-2026/", caCppEi({ earnings: i?.earnings, year: wy(i?.year), worker: i?.worker === "self" ? "self" : "employee", eiOptIn: i?.eiOptIn === true })),
    "/v1/gap/ca/self-employed": (i) => gap("/en/canada-self-employed-tax-cpp-calculator-2026/", caSelfEmployed(i)),
    "/v1/gap/ca/gst-hst-registration": (i) => gap("/en/canada-gst-hst-registration-threshold-check/", caGstRegistration({ quarters: Array.isArray(i?.quarters) ? i.quarters.slice(-4) : [], publicServiceBody: i?.publicServiceBody === true, taxiOrRideShare: i?.taxiOrRideShare === true })),
    "/v1/gap/ca/federal-termination": (i) => gap("/en/canada-federal-termination-notice-severance-calculator/", caFederalTermination(i)),
    "/v1/gap/ca/crs-score": (i) => gap("/en/canada-express-entry-crs-calculator/", caCrsScore({ ...(i ?? {}), spouse: i?.spouse && typeof i.spouse === "object" ? i.spouse : null })),
    "/v1/gap/au/skilled-points": (i) => gap("/en/australia-skilled-visa-points-calculator/", auSkilledPoints(i ?? {})),
    "/v1/gap/jp/hsp-points": (i) => gap("/en/japan-highly-skilled-professional-points-calculator/", jpHspPoints(i ?? {})),
    "/v1/gap/uk/skilled-worker-salary": (i) => gap("/en/uk-skilled-worker-visa-salary-check/", ukSkilledWorkerSalary(i ?? {})),
    "/v1/gap/au/tax-residency": (i) => gap("/en/australia-tax-residency-tests-check/", auTaxResidency(i ?? {})),
    "/v1/gap/ca/tax-residency": (i) => gap("/en/canada-tax-residency-status-check/", caTaxResidency(i ?? {})),
    "/v1/gap/us/foreign-earned-income-exclusion": (i) => gap("/en/us-foreign-earned-income-exclusion-calculator/", usForeignEarnedIncomeExclusion(i ?? {})),
    "/v1/gap/jp/foreign-tax-credit": (i) => gap("/en/japan-foreign-tax-credit-limit-calculator/", jpForeignTaxCredit(i ?? {})),
    "/v1/gap/uk/state-pension-abroad": (i) => gap("/en/uk-state-pension-abroad-increase-check/", ukStatePensionAbroad(i ?? {})),
    "/v1/gap/ca/oas-abroad": (i) => gap("/en/canada-oas-pension-outside-canada-calculator/", caOasAbroad(i ?? {})),
    "/v1/gap/world/leaving-country-tax": (i) => gap("/en/leaving-country-tax-checklist/", leavingCountryChecklist(i ?? {})),
    "/v1/gap/au/help-repayment": (i) => gap("/en/australia-help-debt-repayment-calculator-2026-27/", auHelpRepayment(i)),
    "/v1/gap/au/transfer-duty": (i) => gap("/en/australia-stamp-duty-calculator-nsw-qld/", auTransferDuty({ state: i?.state === "qld" ? "qld" : "nsw", value: i?.value, residential: i?.residential !== false })),
    "/v1/gap/au/redundancy-pay": (i) => gap("/en/australia-redundancy-pay-calculator/", auRedundancy(i)),
    "/v1/gap/au/gst-registration": (i) => gap("/en/australia-gst-registration-threshold-check/", auGstRegistration(i)),
    "/v1/gap/au/rental-bond": (i) => gap("/en/australia-rental-bond-maximum-check/", auRentalBond({ state: i?.state === "vic" ? "vic" : "qld", weeklyRent: i?.weeklyRent, asked: i?.asked })),
    "/v1/maker/print-cost": (i) => {
      const country = /^[a-z]{2}$/i.test(S(i?.country)) ? S(i.country).toLowerCase() : "kr";
      const currency = ["KRW", "USD", "JPY", "CNY", "EUR"].includes(i?.currency) ? i.currency : country === "kr" ? "KRW" : "USD";
      const material = ["pla", "petg", "abs", "tpu", "resin"].includes(i?.material) ? i.material : "pla";
      const printer = material === "resin" ? "resin" : ["basic", "fast"].includes(i?.printer) ? i.printer : "basic";
      const ex = EXAMPLE_PRICES[currency];
      const grams = n(i?.grams) > 0 ? n(i.grams) : gramsFromVolume(n(i?.volumeCm3), material);
      if (!(grams > 0)) return { error: "Give grams or volumeCm3 (from your slicer)." };
      const assumed = [];
      const val = (key, v, d) => (n(v) > 0 ? n(v) : (assumed.push(key), d));
      const pct = (key, v, d) => (v === undefined || v === null || v === "" ? (assumed.push(key), d) : n(v) / 100);
      const job = { material, printer, grams, hours: n(i?.hours), pricePerKg: val("pricePerKg", i?.pricePerKg, ex.perKg[material]), kwhPrice: val("kwhPrice", i?.kwhPrice, ex.kwh), waste: pct("wastePct", i?.wastePct, 0.1), printerPrice: val("printerPrice", i?.printerPrice, printer === "resin" ? ex.resinPrinter : ex.printer), printerLifeHours: val("printerLifeHours", i?.printerLifeHours, 5000), laborRate: val("laborRate", i?.laborRate, ex.labor), laborMinutes: i?.laborMinutes === undefined ? (assumed.push("laborMinutes"), 10) : n(i.laborMinutes), failRate: pct("failPct", i?.failPct, 0.1), markup: pct("markupPct", i?.markupPct, 1) };
      const noPrinter = country === "kr"
        ? [{ name: "창업진흥원 메이커 스페이스 사업 안내", url: "https://www.kised.or.kr/menu.es?mid=a10211010000", contact: "창업진흥원 지역전략실 044-410-1959" }, { name: "메이크올 (KISED related maker portal)", url: "https://www.makeall.com/" }, { name: "K-Startup", url: "https://www.k-startup.go.kr/", contact: "중소기업통합콜센터 1357" }, { name: "fablabs.io (Korea)", url: "https://fablabs.io/labs?country=kr" }]
        : [{ name: "fablabs.io lab directory (Fab Foundation)", url: `https://fablabs.io/labs?country=${country}` }, { name: "Fab Foundation global community", url: "https://fabfoundation.org/global-community" }];
      return { input: { ...job, currency, country }, cost: printCost(job), swings: printSwings(job), assumed, assumedNote: "Assumed values are typical examples, not quotes; replace them with receipts and slicer numbers.", noPrinter, makeAModel: "https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds", page: `${T}/${country === "kr" ? "ko" : "en"}/3d-print-cost-calculator/`, note: "Estimate only. Test anything load-bearing or for children before use." };
    },
    "/v1/min-wage/fr": (i) => mw("/fr/smic-2026-verifier-salaire-minimum/", frSmic({ date: S(i?.date) || undefined, mayotte: i?.mayotte === true, hourly: n(i?.hourly) || undefined, monthly: n(i?.monthly) || undefined, hoursPerWeek: n(i?.hoursPerWeek) || undefined })),
    "/v1/min-wage/es": (i) => mw("/es/salario-minimo-2026-2027-comprobar/", esSmi({ year: n(i?.year) === 2027 ? 2027 : 2026, annualGross: i?.annualGross === undefined ? undefined : n(i.annualGross), jornadaPct: n(i?.jornadaPct) || undefined })),
    "/v1/min-wage/cn": (i) => mw("/zh/china-minimum-wage-check/", cnMinimumWage({ fullTime: i?.fullTime !== false, localStandard: n(i?.localStandard), wage: n(i?.wage), overtimePay: n(i?.overtimePay), specialAllowances: n(i?.specialAllowances), welfare: n(i?.welfare), monthsOwed: n(i?.monthsOwed, 1) })),
    "/v1/min-wage/tw": (i) => mw("/zh/taiwan-minimum-wage-2027/", twMinimumWage({ date: S(i?.date) || undefined, monthly: n(i?.monthly) || undefined, hourly: n(i?.hourly) || undefined })),
    "/v1/min-wage/ca": (i) => mw("/en/canada-federal-minimum-wage-check/", caFederalMinimumWage({ date: S(i?.date) || undefined, hourly: n(i?.hourly) || undefined, provincialRate: n(i?.provincialRate) || undefined })),
    "/v1/withholding/kr": (i) => ct("/ko/nonresident-withholding-tax-calculator/", withholding2({ country: "KR", type: S(i?.type), amount: n(i?.amount), krGovBond: i?.krGovBond === true })),
    "/v1/withholding/uk": (i) => ct("/en/uk-non-resident-withholding-tax-calculator/", withholding2({ country: "UK", type: S(i?.type), amount: n(i?.amount), ukWeeklyRent: i?.ukWeeklyRent == null ? undefined : n(i.ukWeeklyRent) })),
    "/v1/withholding/cn": (i) => ct("/zh/china-non-resident-enterprise-withholding-tax/", withholding2({ country: "CN", type: S(i?.type), amount: n(i?.amount), enterprise: i?.enterprise !== false })),
    "/v1/withholding/sg": (i) => ct("/en/singapore-non-resident-withholding-tax-calculator/", withholding2({ country: "SG", type: S(i?.type), amount: n(i?.amount) })),
    "/v1/withholding/ca": (i) => ct("/en/canada-part-xiii-non-resident-tax-calculator/", withholding2({ country: "CA", type: S(i?.type), amount: n(i?.amount) })),
    "/v1/withholding/au": (i) => ct("/en/australia-non-resident-withholding-tax-calculator/", withholding2({ country: "AU", type: S(i?.type), amount: n(i?.amount) })),
    "/v1/inheritance/cn/shares": (i) => ct("/zh/china-statutory-inheritance-share-calculator/", cnInheritanceShares({ spouse: i?.spouse === true, children: n(i?.children), predeceasedChildBranches: n(i?.predeceasedChildBranches), parents: n(i?.parents), siblings: n(i?.siblings), predeceasedSiblingBranches: n(i?.predeceasedSiblingBranches), grandparents: n(i?.grandparents) })),
    "/v1/inheritance/sg/intestacy": (i) => ct("/en/singapore-intestate-succession-calculator/", sgIntestateSuccession({ spouse: i?.spouse === true, issueBranches: n(i?.issueBranches), parents: n(i?.parents), siblingBranches: n(i?.siblingBranches), grandparents: n(i?.grandparents), unclesAunts: n(i?.unclesAunts) })),
    "/v1/inheritance/ca/returns": (i) => ct("/en/canada-final-return-deadline-after-death/", caEstateDeadlines({ death: S(i?.death), business: i?.business === true, priorYearFiled: i?.priorYearFiled !== false, noticeOfAssessment: i?.noticeOfAssessment ? S(i.noticeOfAssessment) : undefined, trustYearEnd: i?.trustYearEnd ? S(i.trustYearEnd) : undefined })),
    "/v1/inheritance/au/house-cgt": (i) => ct("/en/australia-inherited-house-cgt-exemption-check/", auInheritedHouseCgt({ deathBefore1985: i?.deathBefore1985 === true, deceasedAcquiredBefore1985: i?.deceasedAcquiredBefore1985 === true, mainResidenceAtDeath: i?.mainResidenceAtDeath === true, incomeProducingAtDeath: i?.incomeProducingAtDeath === true, settleWithin2Years: i?.settleWithin2Years === true, afterDeathHome: i?.afterDeathHome === true, afterDeathIncome: i?.afterDeathIncome === true })),
    "/v1/debt/jp/garnishment": (i) => ct("/ja/kyuryo-sashiosae-calculator/", jpGarnishment({ net: n(i?.net), period: S(i?.period) || "monthly", support: i?.support === true })),
    "/v1/debt/us/garnishment": (i) => ct("/en/us-wage-garnishment-limit-calculator/", usGarnishment({ disposable: n(i?.disposable), period: S(i?.period) || "weekly", support: S(i?.support) || "none", arrears12w: i?.arrears12w === true })),
    "/v1/debt/uk/dro": (i) => ct("/en/uk-debt-relief-options/", ukDebtReliefOrder({ debts: n(i?.debts), spareIncome: n(i?.spareIncome), assets: n(i?.assets), vehicle: n(i?.vehicle), livedEW3y: i?.livedEW3y !== false })),
    "/v1/debt/fr/garnishment": (i) => ct("/fr/saisie-sur-salaire-bareme-2026/", frGarnishment({ monthlyNet: n(i?.monthlyNet), dependants: n(i?.dependants), alimony: i?.alimony === true })),
    "/v1/debt/sg/drs": (i) => ct("/en/singapore-debt-repayment-scheme-eligibility/", sgDebtRelief({ liabilities: n(i?.liabilities), employed: i?.employed !== false, bankruptOrDrsIn5y: i?.bankruptOrDrsIn5y === true, courtArrangementIn5y: i?.courtArrangementIn5y === true, soleProprietorOrPartner: i?.soleProprietorOrPartner === true })),
    "/v1/debt/ca/consumer-proposal": (i) => ct("/en/canada-consumer-proposal-eligibility-check/", caDebtRelief({ debtsExcludingHomeMortgage: n(i?.debtsExcludingHomeMortgage) })),
    "/v1/debt/au/debt-agreement": (i) => ct("/en/australia-debt-agreement-eligibility-check/", auDebtRelief({ unsecuredDebts: n(i?.unsecuredDebts), divisibleProperty: n(i?.divisibleProperty), afterTaxIncome: n(i?.afterTaxIncome), insolvent: i?.insolvent !== false, previousIn10y: i?.previousIn10y === true })),
    "/v1/debt/cn/interest-cap": (i) => ct("/zh/china-private-loan-interest-cap-calculator/", cnLoanInterestCap({ principal: n(i?.principal), agreedRatePct: n(i?.agreedRatePct), lprPct: n(i?.lprPct), years: n(i?.years, 1) })),
    "/v1/employer-cost/ca": (i) => ct("/en/canada-employer-payroll-cost-calculator/", caEmployerCost({ salary: n(i?.salary), year: String(i?.year) === "2026" ? 2026 : 2027 })),
    "/v1/employer-cost/au": (i) => ct("/en/australia-employer-super-cost-calculator/", auEmployerCost({ salary: n(i?.salary), packageIncludesSuper: i?.packageIncludesSuper === true })),
    "/v1/employer-cost/sg": (i) => ct("/en/singapore-employer-cpf-cost-calculator/", sgEmployerCost({ monthlyWage: n(i?.monthlyWage), age: n(i?.age), cpfMember: i?.cpfMember !== false })),
    "/v1/cooling-off/kr": (i) => ct("/ko/cheongyak-cheolhoe-deadline-calculator/", krWithdrawal({ kind: ["online", "door", "installment"].includes(i?.kind) ? i.kind : "online", received: S(i?.received), notAsAdvertised: i?.notAsAdvertised === true, learned: S(i?.learned) || undefined, today: S(i?.today) || new Date().toISOString().slice(0, 10) })),
    "/v1/cooling-off/ca": (i) => ct("/en/ontario-contract-cooling-off-calculator/", caOntarioCoolingOff({ copyReceived: S(i?.copyReceived), today: S(i?.today) || new Date().toISOString().slice(0, 10) })),
    "/v1/cooling-off/au": (i) => ct("/en/australia-unsolicited-sale-cooling-off/", auUnsolicitedCoolingOff({ signed: S(i?.signed), brokeRules: ["hours", "supplied"].includes(i?.brokeRules) ? i.brokeRules : "none", today: S(i?.today) || new Date().toISOString().slice(0, 10) })),
    "/v1/cooling-off/sg": (i) => ct("/en/singapore-direct-sales-cooling-off/", sgCancellationPeriod({ entered: S(i?.entered), noticeGiven: S(i?.noticeGiven) || undefined, today: S(i?.today) || new Date().toISOString().slice(0, 10) })),
    "/v1/tax-calendar/ca": (i) => ct("/en/canada-tax-deadlines-2027/", caTaxCalendar2027({ selfEmployed: i?.selfEmployed === true, instalments: i?.instalments === true, gst: ["monthly", "quarterly", "annual"].includes(i?.gst) ? i.gst : "none", employer: i?.employer === true, corpYearEnd: S(i?.corpYearEnd) || undefined, ccpc3Months: i?.ccpc3Months === true, today: S(i?.today) || new Date().toISOString().slice(0, 10) })),
    "/v1/tax-calendar/au": (i) => ct("/en/australia-tax-due-dates-2026-27/", auTaxCalendar2026_27({ bas: ["quarterly", "monthly"].includes(i?.bas) ? i.bas : "none", ownReturn: i?.ownReturn !== false, today: S(i?.today) || new Date().toISOString().slice(0, 10) })),
    "/v1/depreciation/ca": (i) => ct("/en/canada-cca-depreciation-calculator/", caCca({ cost: n(i?.cost), classId: S(i?.classId) || undefined, years: i?.years === undefined ? undefined : n(i.years) })),
    "/v1/depreciation/au": (i) => ct("/en/australia-instant-asset-write-off-calculator/", auSmallBusinessDepreciation({ cost: n(i?.cost), turnover: n(i?.turnover), poolOpening: n(i?.poolOpening), years: i?.years === undefined ? undefined : n(i.years) })),
    "/v1/depreciation/sg": (i) => ct("/en/singapore-capital-allowance-calculator/", sgCapitalAllowance({ cost: n(i?.cost), kind: ["computer", "lowValue", "other"].includes(i?.kind) ? i.kind : "other", lowValueClaimedThisYa: n(i?.lowValueClaimedThisYa) })),
    "/v1/corporate-tax/ca": (i) => ct("/en/canada-corporate-tax-small-business-calculator/", caCorporateTax({ taxableIncome: n(i?.taxableIncome), ccpc: i?.ccpc !== false, activeBusinessIncome: i?.activeBusinessIncome === undefined ? undefined : n(i.activeBusinessIncome), businessLimit: i?.businessLimit === undefined ? undefined : n(i.businessLimit), taxableCapital: n(i?.taxableCapital), aaii: n(i?.aaii) })),
    "/v1/corporate-tax/au": (i) => ct("/en/australia-company-tax-rate-calculator/", auCompanyTax({ taxableIncome: n(i?.taxableIncome), turnover: n(i?.turnover), passivePct: i?.passivePct === undefined ? undefined : n(i.passivePct) })),
    "/v1/corporate-tax/sg": (i) => ct("/en/singapore-corporate-tax-ya2026-calculator/", sgCorporateTax({ chargeableIncome: n(i?.chargeableIncome), startUp: i?.startUp === true, localEmployee: i?.localEmployee === true })),
    "/v1/corporate-tax/tw": (i) => ct("/zh/taiwan-profit-seeking-enterprise-income-tax/", twProfitSeekingTax({ taxableIncome: n(i?.taxableIncome) })),
    "/v1/parental/fr": (i) => pp("/fr/conge-maternite-indemnites-2026/", frMaternity({ monthlyGross: n(i?.monthlyGross), situation: ["1", "3", "twins", "triplets"].includes(i?.situation) ? i.situation : "1" })),
    "/v1/parental/es": (i) => pp("/es/permiso-nacimiento-20-semanas-calcular/", esBirthLeave({ monthlyBase: n(i?.monthlyBase), singleParent: i?.singleParent === true, birthDate: S(i?.birthDate) || undefined })),
    "/v1/parental/tw": (i) => pp("/zh/taiwan-parental-leave-allowance-2026/", twParental({ insuredMonthly: n(i?.insuredMonthly), months: i?.months === undefined ? undefined : n(i.months), birth: i?.birth === true })),
    "/v1/parental/ca": (i) => pp("/en/canada-ei-maternity-parental-calculator/", caEiParental({ weeklyEarnings: n(i?.weeklyEarnings), maternity: i?.maternity === true, plan: i?.plan === "extended" ? "extended" : "standard", parentalWeeks: i?.parentalWeeks === undefined ? undefined : n(i.parentalWeeks) })),
    // 해외직구 관세·아동수당 (2026-12-25). Same libs as the tools.oiyo.net pages.
    "/v1/tax/kr/depreciation": (i) => {
      const body = krDepreciation({ basis: S(i?.basis) === "industry" ? "industry" : "building", row: n(i?.row, 1), special: i?.special === true, ksic: S(i?.ksic), reportedYears: i?.reportedYears === undefined ? undefined : n(i.reportedYears), cost: n(i?.cost), method: S(i?.method) === "declining" ? "declining" : "straight" });
      return { ...body, page: `${T}/ko/kr-tax-depreciation-useful-life-calculator/`, note: "General information from 법인세법 시행규칙 별표 4·5·6 and 시행령 제28조 (law.go.kr, in force 1 Jul 2026, read 25 Dec 2026). Not tax advice." };
    },
    "/v1/life/world/parcel-import": (i) => {
      const c = S(i?.country).toLowerCase();
      const v = n(i?.value);
      const PAGE = { jp: "/ja/japan-import-10000-yen-duty-free/", uk: "/en/uk-parcel-import-vat-duty-135/", ca: "/en/canada-mail-import-20-exemption/", de: "/de/zoll-pakete-150-euro-rechner/", fr: "/fr/droits-de-douane-colis-150-euros/", es: "/es/aduana-paquetes-150-euros-calculo/", au: "/en/australia-overseas-purchase-gst-1000/", sg: "/en/singapore-low-value-goods-gst-400/", cn: "/zh/china-cross-border-ecommerce-import-tax/", tw: "/zh/taiwan-overseas-shopping-2000-duty-calculator/", us: "/en/us-de-minimis-suspended-import-duty-calculator/" };
      const body = c === "jp" ? jpSmallParcel({ taxableValue: v, alcoholOrTobacco: i?.liquorOrTobacco === true })
        : c === "uk" ? ukSmallParcel({ value: v, gift: i?.gift === true, excise: i?.excise === true })
        : c === "ca" ? caMailParcel({ value: v })
        : c === "de" || c === "fr" || c === "es" ? euParcel({ country: c, value: v, shipping: n(i?.shipping), lines: i?.lines === undefined ? 1 : Math.max(1, Math.round(n(i.lines, 1))), date: S(i?.date) || undefined })
        : c === "au" ? auParcel({ value: v, sellerRegistered: i?.sellerRegistered !== false })
        : c === "sg" ? sgParcel({ value: v, cif: i?.cif === undefined ? undefined : n(i.cif), sellerRegistered: i?.sellerRegistered !== false, airOrPost: i?.bySea !== true, liquorOrTobacco: i?.liquorOrTobacco === true })
        : c === "cn" ? cnCrossBorder({ value: v, boughtThisYear: n(i?.boughtThisYear), vatRate: i?.vatRate === undefined ? undefined : n(i.vatRate), consumptionRate: n(i?.consumptionRate), singleItem: i?.singleItem !== false })
        : c === "us" ? usParcel({ value: v, dutyRatePct: n(i?.dutyRatePct), gift: i?.gift === true, postal: i?.postal === true })
        : c === "tw" ? twParcel({ value: v, dutyRatePct: n(i?.dutyRatePct), importsThisHalfYear: i?.importsThisHalfYear === undefined ? 1 : n(i.importsThisHalfYear, 1), excluded: i?.excluded === true })
        : null;
      if (!body) return { error: "country must be one of jp, uk, ca, de, fr, es, au, sg, cn, tw, us." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/life/world/child-benefit": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { us: "/en/us-child-tax-credit-calculator-2026/", de: "/de/kindergeld-rechner-2026/", ca: "/en/canada-child-benefit-calculator-2026-27/", au: "/en/australia-family-tax-benefit-a-calculator-2026-27/", fr: "/fr/allocations-familiales-calcul-2026/", es: "/es/complemento-ayuda-infancia-capi-2026/", cn: "/zh/china-childcare-subsidy-3600-calculator/", tw: "/zh/taiwan-childcare-allowance-calculator/", sg: "/en/singapore-child-support-package-calculator/" };
      const kids = n(i?.children), young = n(i?.youngerChildren), old = n(i?.olderChildren), inc = n(i?.income);
      const body = c === "us" ? usChildTaxCredit({ children: kids, otherDependents: n(i?.otherDependents), magi: inc, earnedIncome: i?.earnedIncome === undefined ? inc : n(i.earnedIncome), joint: i?.joint === true, taxBeforeCredits: i?.taxBeforeCredits === undefined ? undefined : n(i.taxBeforeCredits), year: i?.year })
        : c === "de" ? deKindergeld({ children: kids })
        : c === "ca" ? caChildBenefit({ under6: young, age6to17: old, afni: inc })
        : c === "au" ? auFtbA({ under13: young, age13to19: old, familyIncome: inc })
        : c === "fr" ? frAllocationsFamiliales({ children: kids, resources: inc })
        : c === "es" ? esCapi({ under3: young, age3to6: n(i?.middleChildren), age6to18: old, adults: i?.adults === undefined ? 2 : n(i.adults, 2), monthlyIncome: inc })
        : c === "cn" && /^\d{4}-\d{2}-\d{2}$/.test(S(i?.birthDate)) ? cnChildcareSubsidy({ birth: S(i.birthDate) })
        : c === "tw" ? twChildAllowance({ orders: Array.from({ length: Math.min(20, Math.round(kids)) }, (_, k) => k + 1 + Math.round(n(i?.olderSiblings))) })
        : c === "sg" && /^\d{4}-\d{2}-\d{2}$/.test(S(i?.birthDate)) ? sgChildSupport({ birth: S(i.birthDate) })
        : null;
      if (!body) return { error: "country must be one of us, de, ca, au, fr, es, cn, tw, sg (cn and sg need birthDate YYYY-MM-DD)." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/life/world/student-loan": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { us: "/en/us-student-loan-rap-calculator-2026/", jp: "/ja/jasso-shotoku-rendo-henkan-keisan/", de: "/de/bafoeg-rueckzahlung-rechner/", cn: "/zh/china-national-student-loan-repayment-calculator/", tw: "/zh/taiwan-student-loan-repayment-calculator/", ca: "/en/canada-student-loan-repayment-calculator/", fr: "/fr/pret-etudiant-garanti-etat-calcul/", sg: "/en/singapore-moe-tuition-fee-loan-calculator/" };
      const body = c === "us" ? usRapPayment({ agi: n(i?.income), dependents: n(i?.dependents) })
        : c === "jp" ? jpJassoIncomeLinked({ taxableIncome: n(i?.income), children: n(i?.dependents) })
        : c === "de" ? deBafoegRepayment({ loanPart: n(i?.loanPart), endYear: i?.endYear === undefined ? undefined : n(i.endYear) })
        : c === "cn" ? cnStudentAidLoan({ perYear: n(i?.perYear), studyYears: n(i?.studyYears, 4), lpr5y: n(i?.lpr5y), graduate: i?.graduate === true })
        : c === "tw" ? twStudentLoan({ total: n(i?.total), semesters: n(i?.semesters, 8), monthlyIncome: i?.income === undefined ? undefined : n(i.income), children: n(i?.dependents) })
        : c === "sg" ? sgTuitionFeeLoan({ yearlySubsidisedFee: n(i?.yearlySubsidisedFee), studyYears: n(i?.studyYears, 4), sora3mPct: n(i?.sora3mPct), years: n(i?.years, 10) })
        : c === "fr" ? frStudentLoan({ amount: n(i?.amount), ratePct: n(i?.ratePct), years: n(i?.years, 5), deferral: ["none", "interest", "total"].includes(i?.deferral) ? i.deferral : "none", deferralMonths: n(i?.deferralMonths), age: i?.age === undefined ? undefined : n(i.age) })
        : c === "ca" ? caStudentLoan({ federalBalance: n(i?.balance), householdIncome: n(i?.income), repaymentYears: n(i?.repaymentYears, 10) })
        : null;
      if (!body) return { error: "country must be one of us, jp, de, cn, tw, ca, fr, sg. UK and AU: use calculate_uk_student_loan_repayment or calculate_au_help_repayment." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/tax/us/eitc": (i) => ({ ...usEitc({ children: n(i?.children), earnedIncome: n(i?.earnedIncome), agi: i?.agi === undefined ? undefined : n(i.agi), joint: i?.joint === true, investmentIncome: n(i?.investmentIncome), age: i?.age === undefined ? undefined : n(i.age) }), page: `${T}/en/us-earned-income-tax-credit-calculator-2026/`, note: TS3_NOTE }),
    "/v1/tax/us/schedule-1a": (i) => ({ ...usNewDeductions({ magi: n(i?.magi), joint: i?.joint === true, tips: n(i?.tips), overtimePremium: n(i?.overtimePremium), seniors: n(i?.seniors), marriedSeparate: i?.marriedSeparate === true, taxYear: i?.taxYear === undefined ? 2026 : n(i.taxYear) }), page: `${T}/en/us-tips-overtime-senior-deduction-calculator/`, note: TS3_NOTE }),
    "/v1/tax/uk/dividend-cgt": (i) => ({ ...ukDividendCgt({ year: S(i?.year) === "2026-27" ? "2026-27" : "2025-26", otherIncome: n(i?.otherIncome), dividends: n(i?.dividends), gains: n(i?.gains), bandExtension: n(i?.bandExtension), lastYearTax: i?.lastYearTax === undefined ? undefined : n(i.lastYearTax), deductedAtSourcePct: n(i?.deductedAtSourcePct) }), page: `${T}/en/uk-dividend-capital-gains-tax-calculator/`, note: TS3_NOTE }),
    "/v1/tax/jp/filing-required": (i) => ({ ...jpFilingRequired({ salary: n(i?.salary), employers: i?.employers === undefined ? undefined : n(i.employers), otherIncome: n(i?.otherIncome), unadjustedSalary: n(i?.unadjustedSalary), deductionsExceptSmall: n(i?.deductionsExceptSmall), pension: n(i?.pension), foreignPension: i?.foreignPension === true, familyCompanyOfficerPayments: i?.familyCompanyOfficerPayments === true, noWithholdingPayer: i?.noWithholdingPayer === true }), page: `${T}/ja/kakutei-shinkoku-hitsuyo-hantei/`, note: "国税庁タックスアンサーに基づく一般的な情報です。個別の判断は税務署にご確認ください。" }),
    "/v1/tax/sg/property-tax": (i) => ({ ...sgPropertyTax({ annualValue: n(i?.annualValue), use: ["owner", "residential", "other"].includes(S(i?.use)) ? S(i.use) : "owner", hdb: i?.hdb === true, year: i?.year === undefined ? undefined : n(i.year) }), page: `${T}/en/singapore-property-tax-calculator/`, note: TS4_NOTE }),
    "/v1/tax/au/medicare-levy-surcharge": (i) => ({ ...auMedicareLevySurcharge({ year: S(i?.year) === "2025-26" ? "2025-26" : "2026-27", family: i?.family === true, mlsIncome: n(i?.mlsIncome), partnerMlsIncome: n(i?.partnerMlsIncome), dependentChildren: n(i?.dependentChildren), taxableIncome: i?.taxableIncome === undefined ? undefined : n(i.taxableIncome), reportableFringeBenefits: n(i?.reportableFringeBenefits), daysWithoutCover: i?.daysWithoutCover === undefined ? undefined : n(i.daysWithoutCover) }), page: `${T}/en/australia-medicare-levy-surcharge-calculator/`, note: TS4_NOTE }),
    "/v1/labor/ca/ei-regular": (i) => ({ ...caEiRegular({ regionalRate: n(i?.regionalRate), bestWeeksEarnings: i?.bestWeeksEarnings === undefined ? undefined : n(i.bestWeeksEarnings), annualEarnings: n(i?.annualEarnings), year: i?.year === undefined ? undefined : n(i.year) }), page: `${T}/en/canada-ei-regular-benefits-calculator/`, note: TS4_NOTE }),
    "/v1/tax/de/werbungskosten": (i) => ({ ...deCommuteDeduction({ km: n(i?.km), officeDays: n(i?.officeDays), homeDays: n(i?.homeDays), car: i?.car === true, otherCosts: n(i?.otherCosts) }), page: `${T}/de/pendlerpauschale-homeoffice-rechner-2026/`, note: DE_NOTE }),
    "/v1/tax/de/verspaetungszuschlag": (i) => ({ ...deLateSurcharge({ tax: n(i?.tax), prepaid: n(i?.prepaid), monthsLate: n(i?.monthsLate), extended: i?.extended === true }), page: `${T}/de/verspaetungszuschlag-rechner/`, note: DE_NOTE }),
    "/v1/salary/tw/take-home": (i) => ({ ...twSalary({ gross: n(i?.gross), people: i?.people === undefined ? 1 : n(i.people), bonus: n(i?.bonus) }), page: `${T}/zh/taiwan-salary-calculator/`, note: "估算：勞保2.5%、健保1.551%、115年度綜合所得稅級距與扣除額（財政部）。實際扣繳可能不同。" }),
    "/v1/salary/cn/take-home": (i) => ({ ...cnSalary({ gross: n(i?.gross), hf: i?.hf === undefined ? 0.07 : Math.min(0.12, Math.max(0.05, n(i.hf))), special: n(i?.special) }), baseMin: SI_BASE_MIN, baseCap: SI_BASE_CAP, page: `${T}/zh/china-salary-calculator/`, note: "估算：上海2026年度社保公积金基数，个税按综合所得年度税率表。其他城市基数不同。" }),
    "/v1/labor/tw/annual-leave": (i) => ({ ...calculateTaiwanLeave({ hireDate: S(i?.hireDate), asOf: S(i?.asOf) || new Date().toISOString().slice(0, 10), used: n(i?.used) }), page: `${T}/zh/taiwan-annual-leave-calculator/`, note: "勞動基準法第38條。" }),
    "/v1/labor/tw/overtime": (i) => ({ ...calculateTaiwanOvertime({ hourly: n(i?.hourly), hours: n(i?.hours), kind: ["workday", "restday", "holiday"].includes(S(i?.kind)) ? S(i.kind) : "workday", scopeConfirmed: true }), page: `${T}/zh/taiwan-overtime-pay-calculator/`, note: "勞動基準法第24條、第39條；不含變形工時與責任制。" }),
    "/v1/labor/us/california-overtime": (i) => ({ ...calculateCaliforniaOvertime({ hours: Array.isArray(i?.hours) ? i.hours.map((h) => n(h)) : [], regularRate: n(i?.regularRate), scopeConfirmed: true }), page: `${T}/en/california-overtime-calculator/`, note: "California Labor Code §510; seventh-day, alternative workweek and wage-order exceptions not covered." }),
    "/v1/life/world/holidays-2027": (i) => {
      const c = S(i?.country).toLowerCase();
      const country = ["jp", "us", "uk", "fr", "de", "cn", "es", "tw", "sg", "ca", "au"].includes(c) ? c : "us";
      const region = S(i?.region).toUpperCase() || undefined, state = S(i?.state).toUpperCase() || undefined;
      const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const days = [...holidays2027(country, { state, region })].filter((d) => d.startsWith("2027-")).sort().map((d) => ({ date: d, weekday: wd[new Date(d + "T00:00:00Z").getUTCDay()], name: holidayName(country, d, region ?? state) }));
      const makeUp = [...workdays2027(country)].filter((d) => d.startsWith("2027-")).sort();
      const pages = { jp: "/ja/yukyu-renkyu-2027/", us: "/en/us-pto-planner-2027/", uk: "/en/uk-annual-leave-planner-2027/", fr: "/fr/ponts-2027/", de: "/de/brueckentage-2027/", cn: "/zh/pinjia-2027/", es: "/es/puentes-2027/", tw: "/zh/taiwan-lianjia-2027/", sg: "/en/singapore-annual-leave-planner-2027/", ca: "/en/canada-vacation-planner-2027/", au: "/en/australia-annual-leave-planner-2027/" };
      return { country, state: state ?? null, region: region ?? null, count: days.length, weekdayCount: days.filter((d) => d.weekday !== "Sat" && d.weekday !== "Sun").length, holidays: days, makeUpWorkdays: makeUp, page: `${T}${pages[country]}`, note: "Official 2027 holiday lists (cabinet offices, statutes, labour ministries); area-only days are not included." };
    },
    "/v1/tax/world/freelancer": (i) => {
      const c = S(i?.country).toLowerCase();
      const page = `${T}/${{ jp: "ja", cn: "zh", fr: "fr", es: "es" }[c] ?? "en"}/freelancer-tax-calculator/`;
      const note = `Estimate from the freelancer tax engine (values as of ${FREELANCER_TAX_AS_OF}). Not tax advice or a return.`;
      if (c === "jp") return { country: c, ...japanFreelance({ revenue: n(i?.revenue), expenses: n(i?.expenses), blueDeduction: ["65", "55", "10", "0"].includes(S(i?.jpBlueDeduction)) ? Number(S(i.jpBlueDeduction)) * 10_000 : 650_000, healthInsurance: n(i?.healthInsurance), pension: n(i?.pension), otherDeductions: 0, spouse: false, dependents: 0, enterpriseRate: n(i?.enterpriseRate), withheld: n(i?.withheld) }), asOf: FREELANCER_TAX_AS_OF, page, note };
      if (c === "cn") return { country: c, ...chinaFreelance({ revenue: n(i?.revenue), costs: n(i?.expenses), hasComprehensive: i?.hasComprehensive === true, socialInsurance: n(i?.socialInsurance), specialAdditional: 0, other: 0, selfEmployedHalf: i?.selfEmployedHalf === true, prepaid: n(i?.withheld) }), asOf: FREELANCER_TAX_AS_OF, page, note };
      if (c === "fr") return { country: c, ...franceMicro({ turnover: n(i?.revenue), activity: ["vente", "bic-services", "bnc", "cipav"].includes(S(i?.activity)) ? S(i.activity) : "bnc", acre: [0, 0.5, 0.25].includes(n(i?.acre)) ? n(i.acre) : 0, versementLiberatoire: i?.versementLiberatoire === true, otherHouseholdNet: n(i?.otherHouseholdNet), couple: i?.couple === true, children: n(i?.children) }), asOf: FREELANCER_TAX_AS_OF, page, note };
      if (c === "es") return { country: c, ...spainAutonomo({ income: n(i?.revenue), expenses: n(i?.expenses), tarifaPlana: i?.tarifaPlana === true, withholdingRate: [0, 0.07, 0.15].includes(n(i?.withholdingRate)) ? n(i.withholdingRate) : 0.15, children: n(i?.children), over65: i?.over65 === true }), asOf: FREELANCER_TAX_AS_OF, page, note };
      return { error: "country must be jp, cn, fr or es" };
    },
    "/v1/tax/world/property-capital-gains": (i) => {
      const c = S(i?.country).toLowerCase();
      const page = `${T}/${{ jp: "ja", cn: "zh", fr: "fr", es: "es" }[c] ?? "en"}/capital-gains-tax-calculator/`;
      const note = `Estimate from the property capital gains engine (values as of ${CAPITAL_GAINS_TAX_AS_OF}). Not tax advice.`;
      if (c === "jp") return { country: c, ...japanCapitalGainsTax({ salePrice: n(i?.salePrice), acquisitionCost: n(i?.purchasePrice), estimatedCost: i?.estimatedCost === true, sellingCosts: n(i?.costs), acquisitionYear: i?.acquisitionYear === undefined ? 2026 - Math.round(n(i?.years)) : n(i.acquisitionYear), saleYear: i?.saleYear === undefined ? 2026 : n(i.saleYear), residence: i?.residence === true, reducedRate: i?.reducedRate === true }), asOf: CAPITAL_GAINS_TAX_AS_OF, page, note };
      if (c === "cn") return { country: c, ...chinaCapitalGainsTax({ salePrice: n(i?.salePrice), originalValue: n(i?.purchasePrice), expenses: n(i?.costs), method: S(i?.method) === "deemed" ? "deemed" : "actual", deemedRate: i?.deemedRate === undefined ? 0.01 : n(i.deemedRate), fiveYearsOnly: i?.fiveYearsOnly === true }), asOf: CAPITAL_GAINS_TAX_AS_OF, page, note };
      if (c === "fr") return { country: c, ...franceCapitalGainsTax({ salePrice: n(i?.salePrice), purchasePrice: n(i?.purchasePrice), acquisitionFees: n(i?.costs), forfaitAcquisition: i?.forfaitAcquisition === true, works: 0, forfaitTravaux: i?.forfaitTravaux === true, years: n(i?.years), residencePrincipale: i?.residence === true }), asOf: CAPITAL_GAINS_TAX_AS_OF, page, note };
      if (c === "es") return { country: c, ...spainCapitalGainsTax({ salePrice: n(i?.salePrice), saleCosts: 0, purchasePrice: n(i?.purchasePrice), purchaseCosts: n(i?.costs), reinvested: n(i?.reinvested), viviendaHabitual: i?.residence === true, over65: i?.over65 === true }), asOf: CAPITAL_GAINS_TAX_AS_OF, page, note };
      return { error: "country must be jp, cn, fr or es" };
    },
    "/v1/life/world/vehicle-tax": (i) => {
      const c = S(i?.country).toLowerCase();
      if (c === "de") {
        const f = S(i?.fuel) || "petrol";
        if (!["petrol", "diesel", "electric"].includes(f)) return { error: "fuel must be petrol, diesel or electric for de." };
        if (f !== "electric" && !(n(i?.ccm) > 0)) return { error: "ccm is required for de petrol or diesel cars." };
        const body = deKfzSteuer({ ccm: n(i?.ccm), co2: n(i?.co2), fuel: f, registered: S(i?.registered) || "2026-01-01" });
        return { country: c, ...body, page: `${T}/de/kfz-steuer-rechner-2026/`, note: LIFE_NOTE };
      }
      if (c === "jp") {
        const f = S(i?.fuel) || "petrol";
        if (!["petrol", "diesel", "hybrid", "electric"].includes(f)) return { error: "fuel must be petrol, diesel, hybrid or electric for jp." };
        if (f !== "electric" && !(n(i?.ccm) > 0)) return { error: "ccm is required for jp." };
        const body = jpAutomobileTax({ cc: n(i?.ccm), fuel: f === "petrol" ? "gasoline" : f, registered: S(i?.registered) || "2026-04-01", fiscalYear: n(i?.fiscalYear, 2026) });
        return { country: c, ...body, page: `${T}/ja/jidoshazei-keisan-2026/`, note: LIFE_NOTE };
      }
      if (c === "sg") {
        const f = S(i?.fuel) || "petrol";
        if (!["petrol", "electric"].includes(f)) return { error: "fuel must be petrol or electric for sg (diesel special tax not computed)." };
        if (f === "petrol" && !(n(i?.ccm) > 0)) return { error: "ccm is required for sg petrol cars." };
        if (f === "electric" && !(n(i?.powerKw) > 0)) return { error: "powerKw is required for sg electric cars." };
        const body = sgRoadTax({ fuel: f, engineCc: n(i?.ccm), powerKw: n(i?.powerKw), ageYears: n(i?.ageYears) });
        return { country: c, ...body, page: `${T}/en/singapore-road-tax-calculator/`, note: LIFE_NOTE };
      }
      if (c === "tw") {
        const f = S(i?.fuel) || "petrol";
        const electric = f === "electric";
        if (!electric && !(n(i?.ccm) > 0)) return { error: "ccm is required for tw (non-electric cars)." };
        const body = twVehicleLicenseTax({ fuel: electric ? "electric" : "gasoline", cc: n(i?.ccm), year: n(i?.fiscalYear, 2027) });
        return { country: c, ...body, page: `${T}/zh/taiwan-vehicle-license-tax-calculator/`, note: LIFE_NOTE };
      }
      if (c !== "uk") return { error: "country must be uk, de, jp, sg or tw." };
      const fuel = S(i?.fuel) || "petrol";
      if (!["petrol", "dieselRde2", "dieselOther", "alternative", "electric"].includes(fuel)) return { error: "fuel must be petrol, dieselRde2, dieselOther, alternative or electric." };
      const body = ukVehicleTax({ co2: n(i?.co2), fuel, listPrice: n(i?.listPrice), registered: S(i?.registered) || "2026-04-01" });
      return { country: c, ...body, page: `${T}/en/uk-car-tax-calculator-2026/`, note: LIFE_NOTE };
    },
    "/v1/life/world/child-support": (i) => {
      const c = S(i?.country).toLowerCase();
      if (c === "au") {
        if (i?.incomeA === undefined || i?.incomeB === undefined) return { error: "incomeA and incomeB are required for au." };
        if (i?.nightsA === undefined) return { error: "nightsA (nights a year with parent A) is required for au." };
        const ages = ["young", "teen", "mixed"].includes(S(i?.ages)) ? S(i.ages) : "young";
        const body = auChildSupport({ incomeA: n(i?.incomeA), incomeB: n(i?.incomeB), nightsA: n(i?.nightsA), children: n(i?.children) || 1, ages });
        return { country: c, ...body, page: `${T}/en/australia-child-support-calculator/`, note: LIFE_NOTE };
      }
      if (c === "ca") {
        if (i?.income === undefined) return { error: "income (paying parent's yearly income) is required for ca." };
        const body = onChildSupport({ income: n(i?.income), children: n(i?.children) || 1 });
        return { country: c, region: "Ontario", ...body, page: `${T}/en/ontario-child-support-calculator/`, note: LIFE_NOTE };
      }
      if (c !== "uk") return { error: "country must be uk, au or ca." };
      if (i?.grossWeekly === undefined) return { error: "grossWeekly is required for uk." };
      const body = ukChildMaintenance({ grossWeekly: n(i?.grossWeekly), children: n(i?.children) || 1, otherChildren: n(i?.otherChildren), nightsPerYear: n(i?.nightsPerYear), onBenefits: i?.onBenefits === true });
      return { country: c, ...body, page: `${T}/en/uk-child-maintenance-calculator/`, note: LIFE_NOTE };
    },
    "/v1/life/world/vaccination-schedule": (i) => {
      const c = S(i?.country).toLowerCase();
      const V = { uk: [ukVaccinationSchedule, "/en/uk-baby-vaccination-schedule-dates/"], au: [auVaccinationSchedule, "/en/australia-baby-vaccination-schedule-dates/"], sg: [sgVaccinationSchedule, "/en/singapore-baby-vaccination-schedule-dates/"], fr: [frVaccinationSchedule, "/fr/calendrier-vaccinal-bebe-dates/"] };
      if (!V[c]) return { error: "country must be uk, au, sg or fr." };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(S(i?.birthDate))) return { error: "birthDate must be YYYY-MM-DD." };
      const body = V[c][0]({ birthDate: S(i?.birthDate), today: S(i?.today) || undefined });
      return { country: c, ...body, page: `${T}${V[c][1]}`, note: LIFE_NOTE };
    },
    "/v1/life/world/energy-bill": (i) => {
      const c = S(i?.country).toLowerCase();
      if (c === "ca") {
        if (!(n(i?.monthlyKwh) > 0)) return { error: "monthlyKwh is required for ca (Ontario)." };
        const opt = (k) => (i?.[k] === undefined || i?.[k] === null || i?.[k] === "" ? undefined : n(i[k]));
        const body = ontarioRpp({ monthlyKwh: n(i?.monthlyKwh), season: i?.season === "summer" ? "summer" : "winter", smallBusiness: i?.smallBusiness === true, touOffPct: opt("touOffPct"), touMidPct: opt("touMidPct"), uloOvernightPct: opt("uloOvernightPct"), uloWeekendPct: opt("uloWeekendPct"), uloOnPct: opt("uloOnPct") });
        return { country: c, region: "Ontario", ...body, page: `${T}/en/ontario-electricity-price-plan-calculator/`, note: LIFE_NOTE };
      }
      if (c === "sg") {
        if (i?.elecKwh === undefined || !(n(i?.elecKwh) >= 0)) return { error: "elecKwh (a month) is required for sg." };
        const body = sgElectricityTariff({ elecKwh: n(i?.elecKwh), gasKwh: n(i?.gasKwh) });
        return { country: c, ...body, page: `${T}/en/singapore-electricity-tariff-calculator/`, note: LIFE_NOTE };
      }
      if (c === "au") {
        const zones = ["ausgrid", "endeavour", "essential", "energex", "sapn"];
        const zone = S(i?.zone).toLowerCase();
        if (!zones.includes(zone)) return { error: "zone must be ausgrid, endeavour, essential, energex or sapn for au." };
        const has = (k) => !(i?.[k] === undefined || i?.[k] === null || i?.[k] === "");
        const body = auDefaultMarketOffer({ zone, planYearly: has("planYearly") ? n(i.planYearly) : undefined, planVsRefPct: has("planVsRefPct") ? n(i.planVsRefPct) : undefined });
        return { country: c, ...body, page: `${T}/en/australia-default-market-offer-check/`, note: LIFE_NOTE };
      }
      if (c !== "uk") return { error: "country must be uk, ca, sg or au." };
      if (!(n(i?.elecKwh) >= 0) || i?.elecKwh === undefined) return { error: "elecKwh is required for uk." };
      const body = ukEnergyPriceCap({ elecKwh: n(i?.elecKwh), gasKwh: n(i?.gasKwh), hasGas: i?.hasGas !== false, period: i?.period === "2026q4" ? "2026q4" : "2027q1" });
      return { country: c, ...body, page: `${T}/en/uk-energy-price-cap-bill-calculator/`, note: LIFE_NOTE };
    },
    "/v1/life/world/medical-cap": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { us: "/en/us-aca-out-of-pocket-maximum-2026-2027/", jp: "/ja/kogaku-ryoyohi-keisan-2026-08/", de: "/de/zuzahlung-belastungsgrenze-rechner-2026/", au: "/en/australia-medicare-safety-net-2026-calculator/", uk: "/en/england-prescription-prepayment-certificate-calculator/", fr: "/fr/franchise-medicale-participation-forfaitaire-plafond-2026/", es: "/es/copago-farmaceutico-2026-tope-mensual/" };
      const body = c === "us" ? usAcaOutOfPocket({ year: Number(i?.year) === 2027 ? 2027 : 2026, family: i?.family === true, expectedCostShare: n(i?.costShare) })
        : c === "jp" ? jpKogakuLimit({ band: ["a", "i", "u", "e", "o"].includes(i?.band) ? i.band : "u", totalMedicalCost: n(i?.totalMedicalCost), manyTimes: i?.manyTimes === true })
        : c === "au" ? auMedicareSafetyNet({ gapSoFar: n(i?.gapSoFar), outOfPocketSoFar: n(i?.outOfPocketSoFar), concession: i?.concession === true, nextOutOfPocket: n(i?.nextOutOfPocket) })
        : c === "uk" ? ukPrescriptionCost({ itemsPerMonth: n(i?.itemsPerMonth), exempt: i?.exempt === true })
        : c === "fr" ? frFranchises({ boxes: n(i?.boxes), paramedicalActs: n(i?.paramedicalActs), transports: n(i?.transports), consultations: n(i?.consultations), exempt: i?.exempt === true })
        : c === "es" ? esCopagoFarmaceutico({ pensioner: i?.pensioner === true, income: n(i?.income), monthlyPvp: n(i?.monthlyPvp), exempt: i?.exempt === true })
        : c === "de" ? deBelastungsgrenze({ grossIncome: n(i?.grossIncome), allowances: n(i?.allowances), chronic: i?.chronic === true, paidSoFar: n(i?.paidSoFar) })
        : null;
      if (!body) return { error: "country must be one of us, jp, de, au, uk, fr, es." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/life/world/mortgage": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { uk: "/en/uk-mortgage-loan-to-income-calculator/", de: "/de/baufinanzierung-rechner-kuendigung-489-bgb/", fr: "/fr/simulateur-pret-immobilier-taux-endettement-35/", es: "/es/hipoteca-cuota-comision-amortizacion-anticipada/", tw: "/zh/taiwan-youth-home-loan-calculator/", au: "/en/australia-mortgage-serviceability-buffer-calculator/" };
      const loan = n(i?.loan), rate = n(i?.ratePct), years = n(i?.years, 25), inc = n(i?.income);
      const body = c === "uk" ? ukMortgage({ loan, income: inc, ratePct: rate, years })
        : c === "de" ? deMortgage({ loan, ratePct: rate, years, fixedYears: n(i?.fixedYears, 10) })
        : c === "fr" ? frMortgage({ loan, ratePct: rate, years, netIncome: inc, otherLoans: n(i?.otherDebt) })
        : c === "es" ? esMortgage({ loan, ratePct: rate, years, fixed: i?.fixed === true, repayYear: n(i?.repayYear, 1), repayAmount: n(i?.repayAmount) })
        : c === "tw" ? twYouthLoan({ price: n(i?.price), household: ["general", "newlywed", "minorChild"].includes(i?.household) ? i.household : "general", age: n(i?.age, 30), years: i?.years === undefined ? 40 : years, graceYears: n(i?.graceYears), income: inc })
        : c === "au" ? auMortgage({ loan, ratePct: rate, years, income: inc, otherDebt: n(i?.otherDebt) })
        : null;
      if (!body) return { error: "country must be one of uk, de, fr, es, tw, au." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/life/world/home-tax": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { us: "/en/us-home-sale-capital-gains-exclusion/", ca: "/en/ontario-land-transfer-tax-calculator/" };
      const body = c === "us" ? usHomeSaleExclusion({ price: n(i?.price), basis: n(i?.basis), sellingCosts: n(i?.sellingCosts), joint: i?.joint === true, owned2of5: i?.owned2of5 === true, used2of5: i?.used2of5 === true, excludedInLast2Years: i?.excludedInLast2Years === true })
        : c === "ca" ? onLandTransferTax({ price: n(i?.price), firstTimeBuyer: i?.firstTimeBuyer === true, singleFamily: i?.singleFamily !== false })
        : null;
      if (!body) return { error: "country must be us (home sale exclusion) or ca (Ontario land transfer tax)." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/life/world/legal-aid": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { jp: "/ja/houterasu-eligibility-check/", fr: "/fr/aide-juridictionnelle-plafonds-2026/", uk: "/en/uk-civil-legal-aid-means-test-calculator/", de: "/de/prozesskostenhilfe-rechner-raten-2026/", us: "/en/us-legal-aid-income-eligibility-2026/" };
      const inc = n(i?.income), ppl = Math.max(1, Math.round(n(i?.people, 1)));
      const body = c === "jp" ? jpHouterasu({ people: ppl, bigCity: i?.bigCity === true, tokyo23: i?.tokyo23 === true, monthlyTakeHome: inc, rentOrLoan: n(i?.housing), cashSavings: n(i?.savings) })
        : c === "fr" ? frAideJuridictionnelle({ people: ppl, rfr: inc, movable: n(i?.savings), property: n(i?.property) })
        : c === "uk" ? ukCivilLegalAid({ grossMonthly: inc, disposableMonthly: n(i?.disposableIncome), capital: n(i?.savings), children: n(i?.children), passported: i?.passported === true, immigration: i?.immigration === true })
        : c === "de" ? dePkhRate({ netIncome: inc, employed: i?.employed === true, spouse: i?.spouse === true, under7: n(i?.children), housing: n(i?.housing) })
        : c === "us" ? usLscEligibility({ householdSize: ppl, annualIncome: inc, region: ["alaska", "hawaii"].includes(i?.region) ? i.region : "lower48" })
        : null;
      if (!body) return { error: "country must be one of jp, fr, uk, de, us." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/company-calendar/world": (i) => {
      const c = S(i?.country).toLowerCase();
      const d = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(S(x)) ? S(x) : undefined);
      const today = d(i?.today) ?? new Date().toISOString().slice(0, 10);
      const PAGE = { cn: "/zh/china-annual-report-cit-deadline-calendar/", tw: "/zh/taiwan-company-act-22-1-filing-deadline/", sg: "/en/singapore-acra-annual-return-deadline/", ca: "/en/canada-corporation-t2-annual-return-deadlines/", au: "/en/australia-asic-annual-review-deadlines/" };
      const body = c === "cn" ? cnCompanyCalendar({ yearEnd: d(i?.yearEnd), registered: d(i?.registered), closedOn: d(i?.closedOn), today })
        : c === "tw" ? twCompanyCalendar({ changedOn: d(i?.changedOn), today })
        : c === "sg" ? sgCompanyCalendar({ yearEnd: d(i?.yearEnd), listed: i?.listed === true, overseasBranchRegister: i?.overseasBranchRegister === true, today })
        : c === "ca" ? caCompanyCalendar({ yearEnd: d(i?.yearEnd), incorporated: d(i?.registered), ccpcSmallBusiness: i?.ccpcSmallBusiness === true, today })
        : c === "au" ? auCompanyCalendar({ registered: d(i?.registered), reviewDate: d(i?.reviewDate), changedOn: d(i?.changedOn), today })
        : null;
      if (!body) return { error: "country must be cn, tw, sg, ca or au." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/self-employed/world": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { de: "/de/gewerbesteuer-rechner-einzelunternehmer-2026/", tw: "/zh/taiwan-professional-practice-income-expense-rate/", sg: "/en/singapore-self-employed-medisave-calculator-2026/", au: "/en/australia-sole-trader-tax-offset-calculator/" };
      const body = c === "de" ? deGewerbesteuer({ profit: n(i?.profit), hebesatz: n(i?.hebesatz, 280), corporation: i?.corporation === true })
        : c === "tw" ? twPracticeIncome({ profession: S(i?.profession) || "lawyer", receipts: n(i?.receipts) })
        : c === "sg" ? sgSelfEmployedMedisave({ nti: n(i?.nti), age: n(i?.age, 30) })
        : c === "au" ? auSoleTrader({ netBusinessIncome: n(i?.netBusinessIncome), otherTaxable: n(i?.otherTaxable), year: i?.year === "2025-26" ? "2025-26" : "2026-27", turnoverUnder5m: i?.turnoverUnder5m !== false })
        : null;
      if (!body) return { error: "country must be de, tw, sg or au." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/labor/sg/overtime-leave": (i) => {
      const mode = S(i?.mode);
      const kind = i?.kind === "workman" ? "workman" : "nonworkman";
      if (mode === "leave") return { mode, ...sgAnnualLeave({ monthsOfService: n(i?.monthsOfService), monthsInThisYear: i?.monthsInThisYear === undefined ? undefined : n(i.monthsInThisYear) }), page: `${T}/en/singapore-annual-leave-entitlement-calculator/`, note: LIFE_NOTE };
      if (mode === "overtime") return { mode, ...calculateSingaporeOvertime({ basic: n(i?.basic), kind, hours: n(i?.hours), scopeConfirmed: true }), page: `${T}/en/singapore-overtime-calculator/`, note: LIFE_NOTE };
      if (mode === "restDay") return { mode, ...calculateSingaporeRestDay({ basic: n(i?.basic), kind, scopeConfirmed: true, daysPerWeek: n(i?.daysPerWeek, 5.5), normalHours: n(i?.normalHours, 8), hours: n(i?.hours), request: i?.request === "employee" ? "employee" : "employer", otherMonthlyOT: n(i?.otherMonthlyOT) }), page: `${T}/en/singapore-rest-day-pay-calculator/`, note: LIFE_NOTE };
      return { error: "mode must be overtime, restDay or leave." };
    },
    "/v1/tenancy/ca/ontario-rent": (i) => {
      if (!(n(i?.monthlyRent) > 0)) return { error: "monthlyRent is required." };
      return { ...onRentRules({ monthlyRent: n(i.monthlyRent), deposit: i?.deposit === undefined ? undefined : n(i.deposit), year: i?.year === undefined ? undefined : n(i.year), firstOccupiedAfter2018: i?.firstOccupiedAfter2018 === true }), page: `${T}/en/ontario-rent-deposit-interest-increase-calculator/`, note: LIFE_NOTE };
    },
    "/v1/tax-residency/world": (i) => {
      const c = S(i?.country).toLowerCase();
      const PAGE = { de: "/de/unbeschraenkte-steuerpflicht-wohnsitz-6-monate/", cn: "/zh/china-tax-resident-183-days-check/", sg: "/en/singapore-tax-residency-183-days-check/" };
      const role = ["employee", "director", "entertainer", "professional"].includes(i?.role) ? i.role : "employee";
      const body = c === "de" ? deResidency({ wohnsitz: i?.wohnsitz === true ? true : i?.wohnsitz === false ? false : undefined, stayMonths: n(i?.stayMonths), privateStayOnly: i?.privateStayOnly === true })
        : c === "cn" ? cnResidency({ domicile: i?.domicile === true, days: n(i?.days) })
        : c === "sg" ? sgResidency({ days: n(i?.days), threeConsecutiveYears: i?.threeConsecutiveYears === true, twoYearContinuous183: i?.twoYearContinuous183 === true, role })
        : null;
      if (!body) return { error: "country must be de, cn or sg." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/life/world/claims": (i) => {
      const c = S(i?.country).toLowerCase();
      const today = /^\d{4}-\d{2}-\d{2}$/.test(S(i?.today)) ? S(i.today) : new Date().toISOString().slice(0, 10);
      const ev = S(i?.eventDate);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ev)) return { error: "eventDate (YYYY-MM-DD) is required." };
      const d = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(S(x)) ? S(x) : undefined);
      const PAGE = { sg: "/en/singapore-small-claims-tribunal-limit-deadline/", ca: "/en/ontario-small-claims-limitation-deadline/", au: "/en/nsw-debt-claim-time-limit-small-claims/" };
      const body = c === "sg" ? sgSmallClaims({ amount: n(i?.amount), eventDate: ev, consent: i?.consent === true, type: i?.listedType === false ? "other" : "goods", today })
        : c === "ca" ? onClaims({ amount: n(i?.amount), discovered: ev, actDate: d(i?.actDate), today })
        : c === "au" ? nswDebtClaim({ amount: n(i?.amount), owedFrom: ev, lastPayment: d(i?.lastPayment), lastAcknowledged: d(i?.lastAcknowledged), today })
        : null;
      if (!body) return { error: "country must be sg, ca (Ontario) or au (NSW)." };
      return { country: c, ...body, page: `${T}${PAGE[c]}`, note: LIFE_NOTE };
    },
    "/v1/parental/au": (i) => pp("/en/australia-parental-leave-pay-calculator/", auParentalLeavePay({ days: i?.days === undefined ? undefined : n(i.days), birthDate: S(i?.birthDate) || undefined })),
    "/v1/parental/sg": (i) => pp("/en/singapore-maternity-leave-pay-calculator/", sgMaternity({ monthlyGross: n(i?.monthlyGross), childOrder: n(i?.childOrder, 1), selfEmployed: i?.selfEmployed === true })),
    "/v1/min-wage/au": (i) => mw("/en/australia-national-minimum-wage-check/", auNationalMinimumWage({ date: S(i?.date) || undefined, casual: i?.casual === true, hourly: n(i?.hourly) || undefined })),
    "/v1/gap/sg/stamp-duty": (i) => gap("/en/singapore-bsd-absd-stamp-duty-calculator/", sgStampDuty({ value: i?.value, residential: i?.residential !== false, buyer: ["sc", "spr", "foreigner", "entity"].includes(i?.buyer) ? i.buyer : "sc", propertyCount: i?.propertyCount })),
    "/v1/gap/sg/tax-calendar": (i) => gap("/en/singapore-tax-calendar-2026/", sgDueDates({ type: ["individual", "corporate", "gst", "employer", "international"].includes(i?.type) ? i.type : "all", today: i?.today ?? new Date().toISOString().slice(0, 10) })),
    "/v1/gap/sg/tdsr": (i) => gap("/en/singapore-tdsr-msr-calculator/", sgTdsr({ ...i, residential: i?.residential !== false, msrApplies: i?.msrApplies === true })),
    "/v1/planning/au/super-caps": (i) => pl("/en/australia-super-contribution-caps-calculator/", auSuper({ year: i?.year === "2026-27" ? "2026-27" : "2025-26", salary: n(i?.salary), salarySacrifice: n(i?.salarySacrifice), personalDeductible: n(i?.personalDeductible), unusedCarryForward: n(i?.unusedCarryForward), tsbUnder500k: i?.tsbUnder500k === true, div293Income: n(i?.div293Income, n(i?.salary)), nonConcessional: n(i?.nonConcessional), marginalRatePct: n(i?.marginalRatePct) })),
    "/v1/take-home/es": (i) => ({ ...esTakeHome({ ...i, pagas: Number(i?.pagas) === 14 ? 14 : 12 }), page: `${ESP}spain-salary-calculator/`, note: TH_NOTE }),
    "/v1/de/income-tax": (i) => dsg(`${DEP}einkommensteuer-rechner-2026/`, deIncomeTax(i)),
    "/v1/de/notice": (i) => dsg(`${DEP}kuendigungsfrist-rechner/`, deNoticePeriod(i)),
    "/v1/de/minimum-wage": (i) => dsg(`${DEP}kuendigungsfrist-rechner/`, deMinimumWage(i)),
    "/v1/de/einvoice": (i) => dsg(`${DEP}e-rechnung-pflicht-ab-wann/`, deEInvoice(i)),
    "/v1/sg/cpf": (i) => dsg(`${EN}singapore-cpf-contribution-calculator-2026/`, sgCpf(i)),
    "/v1/sg/income-tax": (i) => dsg(`${EN}singapore-income-tax-calculator/`, sgIncomeTax(i)),
    "/v1/sg/notice": (i) => dsg(`${EN}singapore-notice-period-calculator/`, sgNotice(i)),
    "/v1/residency/us": (i) => res(`${EN}us-substantial-presence-test-calculator/`, usSubstantialPresence(i)),
    "/v1/residency/uk": (i) => res(`${EN}uk-statutory-residence-test-calculator/`, ukStatutoryResidence(i)),
    "/v1/residency/es": (i) => res(`${ESP}residencia-fiscal-espana-183-dias/`, esResidency(i)),
    "/v1/residency/tw": (i) => res(`${ZHP}taiwan-tax-resident-183-31-days/`, twResidency(i)),
    "/v1/residency/jp": (i) => res(`${JA}zeirishi-law-scope/`, jpResidency(i)),
    "/v1/residency/fr": (i) => res(`${FRP}conseil-fiscal-qui-peut/`, frResidency(i)),
    "/v1/einvoice/fr": (i) => ein(FRP, "facturation-electronique-calendrier-entreprise", frEInvoice(i)),
    "/v1/einvoice/jp": (i) => ein(JA, "japan-invoice-keika-sochi-70", jpInvoiceTransition(i)),
    "/v1/einvoice/es": (i) => ein(ESP, "verifactu-plazo-obligatorio-2027", esVerifactu(i)),
    "/v1/company-calendar/jp": (i) => cal(JA, "japan-hojin-shinkoku-kigen-calendar", jpCompanyCalendar(i)),
    "/v1/company-calendar/uk": (i) => cal(EN, "uk-company-accounts-ct600-deadlines", ukCompanyCalendar(i)),
    "/v1/company-calendar/us": (i) => cal(EN, "us-business-tax-return-due-dates", usCompanyCalendar(i)),
    "/v1/company-calendar/fr": (i) => cal(FRP, "delai-approbation-depot-comptes-annuels", frCompanyCalendar(i)),
    "/v1/employer/jp": (i) => emp(JA, "japan-employer-social-insurance-cost", jpEmployerCost(i)),
    "/v1/employer/uk": (i) => emp(EN, "uk-employer-national-insurance-2026", ukEmployerCost(i)),
    "/v1/employer/us": (i) => emp(EN, "us-employer-payroll-tax-fica-2026", usEmployerCost(i)),
    "/v1/employer/es": (i) => emp(ESP, "coste-empresa-seguridad-social-2026", esEmployerCost({ ...i, group: i.group ? Math.round(i.group) : undefined })),
    "/v1/claims/jp": (i) => clm(JA, "japan-shometsu-jiko-shogaku-sosho", jpLimitation(i)),
    "/v1/claims/uk": (i) => clm(EN, "uk-limitation-period-small-claims", ukLimitation(i)),
    "/v1/claims/us-ca": (i) => clm(EN, "california-statute-of-limitations-small-claims", caLimitation(i)),
    "/v1/claims/fr": (i) => clm(FRP, "delai-prescription-dette-injonction", frLimitation(i)),
    "/v1/claims/tw": (i) => clm(ZHP, "taiwan-statute-limitation-small-claims", twLimitation(i)),
    "/v1/claims/cn": (i) => clm(ZHP, "china-small-claims-threshold", cnSmallClaims(i)),
    "/v1/inheritance/jp": (i) => inh(JA, "japan-inheritance-gift-tax-deadline", i.kind === "gift" ? jpGift(i) : jpInheritance(i)),
    "/v1/inheritance/uk": (i) => inh(EN, "uk-inheritance-tax-threshold-deadline", ukInheritance(i)),
    "/v1/inheritance/us": (i) => inh(EN, "us-estate-gift-tax-exclusion-2026", usEstateGift(i)),
    "/v1/inheritance/fr": (i) => inh(FRP, "droits-succession-abattement-delai", frSuccession(i)),
    "/v1/inheritance/tw": (i) => inh(ZHP, "taiwan-estate-tax-filing-deadline", twEstate(i)),
    "/v1/consumer/jp": (i) => con(JA, "japan-cooling-off-deadline", jpCoolingOff(i)),
    "/v1/consumer/uk": (i) => con(EN, "uk-consumer-cancellation-period", ukCoolingOff(i)),
    "/v1/consumer/fr": (i) => con(FRP, "delai-retractation-achat-distance", frCoolingOff(i)),
    "/v1/consumer/es": (i) => con(ESP, "plazo-desistimiento-compra-online", esCoolingOff(i)),
    "/v1/consumer/cn": (i) => con(ZHP, "china-7-day-return-deadline", cnCoolingOff(i)),
    "/v1/consumer/tw": (i) => con(ZHP, "taiwan-7-day-cancellation", twCoolingOff(i)),
    "/v1/consumer/us": (i) => con(EN, "ftc-cooling-off-rule-deadline", usCoolingOff(i)),
    "/v1/law/world/intake": (i) => ({ ...worldIntake(i), page: `${EN}world-law-guide/` }),
    "/v1/law/world/professional-scope": (i) => worldProfessionalScope(i),
    "/v1/reference/kr/values": (i) => krReferenceValues(i),
    "/v1/office/visit": (i) => visitOffice(i),
    "/v1/kr/life-desk": (i) => {
      const full = (d) => ({ ...d, tools: d.tools.map((t) => ({ ...t, url: `${T}${t.href}` })) });
      const kind = i?.kind === "job" || i?.kind === "event" ? i.kind : undefined;
      if (i?.id) { const d = deskById(String(i.id)); return d ? { asOf: KR_DESKS_AS_OF, desk: full(d) } : { error: "unknown id" }; }
      if (i?.question) return { asOf: KR_DESKS_AS_OF, matches: findDesks(String(i.question), kind).map(full), page: `${T}/ko/${kind === "event" ? "life-event-navigator" : "job-desk"}/` };
      return { asOf: KR_DESKS_AS_OF, desks: KR_DESKS.filter((d) => !kind || d.kind === kind).map((d) => ({ id: d.id, kind: d.kind, title: d.title })) };
    },
    "/v1/kr/expert-visit": (i) => {
      const link = (t) => ({ ...t, url: `${T}${t.href}` });
      const full = (e) => ({ ...e, guide: `${T}${e.guide}`, needs: e.needs.map((n) => ({ ...n, tools: n.tools.map(link) })) });
      const page = `${T}/ko/before-expert-visit/`;
      if (i?.id) { const e = expertById(String(i.id)); return e ? { asOf: EXPERT_VISIT_AS_OF, expert: full(e), page } : { error: "unknown id" }; }
      if (i?.question) return { asOf: EXPERT_VISIT_AS_OF, matches: findExpertNeeds(String(i.question)).map((h) => { const e = expertById(h.expert); return { expert: h.expert, name: e?.name, need: { ...h.need, tools: h.need.tools.map(link) }, bring: e?.bring, free: e?.free, lawyerWhen: e?.lawyerWhen }; }), page };
      return { asOf: EXPERT_VISIT_AS_OF, experts: EXPERTS.map((e) => ({ id: e.id, name: e.name, scope: e.scope })), page };
    },
    "/v1/kr/property-contract": (i) => {
      if (!["sale", "house-lease", "shop-lease"].includes(i?.kind)) return { error: "kind must be sale, house-lease or shop-lease." };
      const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
      const party = (v) => { const p = obj(v); return { name: S(p.name), address: S(p.address), phone: S(p.phone) }; }; // 주민등록번호는 받지 않아요.
      const strs = (v, max) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, max) : []);
      const values = Object.fromEntries(Object.entries(obj(i?.clauseValues)).filter(([k, v]) => typeof v === "string" || typeof v === "number").slice(0, 60).map(([k, v]) => [k, String(v)]));
      const r = buildPropertyContract({ kind: i.kind, propertyType: i?.propertyType, leaseMode: i?.leaseMode, contractDate: i?.contractDate, property: obj(i?.property), money: obj(i?.money), sale: obj(i?.sale), lease: obj(i?.lease), seller: party(i?.seller), buyer: party(i?.buyer), broker: i?.broker ? obj(i.broker) : undefined, clauses: strs(i?.clauses, 30), clauseValues: values, customClauses: strs(i?.customClauses, 20) });
      const { sections, ...rest } = r;
      return { ...rest, ...(i?.listClauses ? { clauseList: clausesFor(i.kind, i?.propertyType).map((c) => ({ id: c.id, title: c.title, why: c.why, recommended: !!c.recommended, needsAgreement: !!c.needsAgreement, blanks: (c.vars ?? []).map((v) => `${c.id}.${v.key}`) })) } : {}), page: `${T}/ko/property-contract-writer/` };
    },
    "/v1/kr/demand-letter": (i) => {
      if (!LETTER_TYPES.some((t) => t.id === i?.type)) return { error: "type must be one of " + LETTER_TYPES.map((t) => t.id).join(", ") };
      return { ...buildDemandLetter(i), page: `${T}/ko/demand-letter-builder/` };
    },
    "/v1/kr/consult-memo": (i) => {
      if (!String(i?.situation ?? "").trim()) return { error: "situation is required" };
      return { ...buildConsultMemo(i), page: `${T}/ko/consult-memo-builder/` };
    },
    "/v1/planning/kr/household-checkup": (i) => ({ ...householdCheckup(i), page: `${T}/ko/household-money-checkup/` }),
    "/v1/tenancy/jp": (i) => ten(JA, "japan-rental-deposit-notice-checker", jpTenancy(i)),
    "/v1/tenancy/uk": (i) => ten(EN, "england-tenancy-deposit-notice-checker", ukTenancy(i)),
    "/v1/tenancy/us": (i) => ten(EN, "california-new-york-security-deposit-notice", usTenancy(i)),
    "/v1/tenancy/fr": (i) => ten(FRP, "depot-de-garantie-preavis-irl", frTenancy(i)),
    "/v1/tenancy/es": (i) => ten(ESP, "fianza-alquiler-preaviso-actualizacion", esTenancy(i)),
    "/v1/tenancy/cn": (i) => ten(ZHP, "china-rental-contract-deposit-check", cnTenancy(i)),
    "/v1/tenancy/tw": (i) => ten(ZHP, "taiwan-rental-deposit-termination", twTenancy(i)),
    "/v1/labor/jp": (i) => lab(JA, "japan-dismissal-unemployment-checker", jpLaborExit(i)),
    "/v1/labor/uk": (i) => lab(EN, "uk-redundancy-notice-tribunal-calculator", ukLaborExit(i)),
    "/v1/labor/us": (i) => lab(EN, "us-wage-layoff-deadline-checker", usLaborExit(i)),
    "/v1/labor/us/job-end": (i) => lab(EN, "us-wage-layoff-deadline-checker", usLaborExit(i)),
    "/v1/labor/fr": (i) => lab(FRP, "indemnite-licenciement-delais-prudhommes", frLaborExit(i)),
    "/v1/labor/es": (i) => lab(ESP, "indemnizacion-despido-paro-plazos", esLaborExit(i)),
    "/v1/labor/cn": (i) => lab(ZHP, "china-severance-compensation-calculator", cnLaborExit(i)),
    "/v1/labor/tw": (i) => lab(ZHP, "taiwan-severance-notice-calculator", twLaborExit(i)),
    "/v1/tax/jp/calendar": (i) => jp("jp-tax-calendar", jpTaxCalendar({ ...i, today: i.today ?? jpToday() })),
    "/v1/tax/jp/blue-return": (i) => jp("aoiro-shinkoku-deduction-calculator", jpBlueReturn(i)),
    "/v1/tax/jp/consumption-tax": (i) => jp("consumption-tax-invoice-check", jpConsumptionTax(i)),
    "/v1/tax/jp/penalty": (i) => jp("kasanzei-entaizei-calculator", jpPenalty(i)),
    "/v1/tax/jp/appeal-deadlines": (i) => jp("kasanzei-entaizei-calculator", jpAppealDeadlines(i)),
    "/v1/tax/jp/depreciation": (i) => jp("genka-shokyaku-calculator", jpDepreciation(i)),
    "/v1/tax/us/calendar": (i) => us("us-tax-deadline-calendar", usTaxCalendar({ ...i, today: i.today ?? usToday() })),
    "/v1/tax/us/self-employment": (i) => us("self-employment-tax-qbi-calculator", usSelfEmployment(i)),
    "/v1/tax/us/estimated-tax": (i) => us("estimated-tax-safe-harbor-calculator", usEstimatedTax(i)),
    "/v1/tax/us/penalty": (i) => us("irs-penalty-interest-calculator", usPenalty(i)),
    "/v1/tax/us/appeal-deadlines": (i) => us("irs-penalty-interest-calculator", usAppealDeadlines(i)),
    "/v1/tax/us/depreciation": (i) => us("macrs-section-179-calculator", usDepreciation(i)),
    "/v1/tax/fr/calendar": (i) => fr("calendrier-fiscal-entreprise", frTaxCalendar({ ...i, today: i.today ?? frToday() })),
    "/v1/tax/fr/micro-entrepreneur": (i) => fr("micro-entrepreneur-cotisations-impot", frMicro(i)),
    "/v1/tax/fr/vat-franchise": (i) => fr("franchise-tva-seuils", frTvaFranchise(i)),
    "/v1/tax/fr/penalty": (i) => fr("interet-de-retard-majoration", frPenalty(i)),
    "/v1/tax/fr/claim-deadline": (i) => fr("interet-de-retard-majoration", frClaimDeadline(i)),
    "/v1/tax/fr/depreciation": (i) => fr("amortissement-lineaire-degressif", frAmortissement(i)),
    "/v1/tax/es/calendar": (i) => es("calendario-fiscal-autonomos-2026", esTaxCalendar({ ...i, today: i.today ?? esToday() })),
    "/v1/tax/es/autonomo": (i) => es("cuota-autonomos-tramos-irpf", esAutonomo(i)),
    "/v1/tax/es/vat": (i) => es("iva-tipos-recargo-equivalencia", esIva(i)),
    "/v1/tax/es/late-filing": (i) => es("recargo-extemporaneo-sanciones-plazos", esRecargo(i)),
    "/v1/tax/es/sanction": (i) => es("recargo-extemporaneo-sanciones-plazos", esSancion(i)),
    "/v1/tax/es/appeal-deadlines": (i) => es("recargo-extemporaneo-sanciones-plazos", esPlazos(i)),
    "/v1/tax/es/depreciation": (i) => es("amortizacion-tablas-oficiales", esAmortizacion(i)),
    "/v1/tax/cn/calendar": (i) => cn("china-tax-filing-calendar-2026", cnTaxCalendar({ ...i, today: i.today ?? cnToday() })),
    "/v1/tax/cn/business-income": (i) => cn("china-business-income-tax-calculator", cnBusinessIncome(i)),
    "/v1/tax/cn/comprehensive-income": (i) => cn("china-business-income-tax-calculator", cnComprehensive(i)),
    "/v1/tax/cn/small-profit-cit": (i) => cn("china-business-income-tax-calculator", cnSmallProfitCit(i)),
    "/v1/tax/cn/small-scale-vat": (i) => cn("china-small-scale-vat-threshold", cnSmallScaleVat(i)),
    "/v1/tax/cn/late-payment": (i) => cn("china-late-payment-surcharge-appeal", cnLateFee(i)),
    "/v1/tax/cn/appeal-deadlines": (i) => cn("china-late-payment-surcharge-appeal", cnAppealDeadlines(i)),
    "/v1/tax/cn/depreciation": (i) => cn("china-depreciation-calculator", cnDepreciation(i)),
    "/v1/tax/uk/calendar": (i) => uk("uk-self-assessment-deadlines-2026", ukTaxCalendar({ ...i, today: i.today ?? ukToday() })),
    "/v1/tax/uk/self-employed": (i) => uk("uk-self-employed-tax-ni-calculator", ukSelfEmployed(i)),
    "/v1/tax/uk/vat-registration": (i) => uk("uk-vat-registration-threshold-check", ukVatCheck(i)),
    "/v1/tax/uk/penalty": (i) => uk("hmrc-late-filing-penalty-interest-calculator", ukSaPenalties(i)),
    "/v1/tax/uk/interest": (i) => uk("hmrc-late-filing-penalty-interest-calculator", ukInterest(i.amount, i.from, i.to)),
    "/v1/tax/uk/appeal-deadlines": (i) => uk("hmrc-late-filing-penalty-interest-calculator", ukAppealDeadlines(i)),
    "/v1/tax/uk/capital-allowances": (i) => uk("uk-capital-allowances-aia-calculator", ukCapitalAllowances(i)),
    "/v1/tax/tw/calendar": (i) => tw("taiwan-tax-filing-calendar-2026", twTaxCalendar({ ...i, today: i.today ?? twToday() })),
    "/v1/tax/tw/income-tax": (i) => tw("taiwan-income-tax-calculator", twIncomeTax(i)),
    "/v1/tax/tw/business-tax": (i) => tw("taiwan-business-tax-threshold", twBusinessTax(i)),
    "/v1/tax/tw/late-fee": (i) => tw("taiwan-late-tax-penalty-appeal", twLateFee(i)),
    "/v1/tax/tw/appeal-deadlines": (i) => tw("taiwan-late-tax-penalty-appeal", twAppealDeadlines(i)),
    "/v1/tax/tw/depreciation": (i) => tw("taiwan-depreciation-calculator", twDepreciation(i)),
  };
}

// 주요 나라 전문가 업무 범위 (2026-12-14). 정본은 tools-oiyo src/data/world-pro-scope.ts.
// 읽지 못한 칸은 unverified로만 돌려줘요. 추정해서 채우지 않아요.
export function worldProfessionalScope(i = {}) {
  const c = i.country ? String(i.country).toLowerCase() : undefined;
  const t = i.task ? String(i.task) : undefined;
  const countries = SCOPE_COUNTRIES.filter((x) => !c || x.id === c);
  const tasks = SCOPE_TASKS.filter((x) => !t || x.id === t);
  if (!countries.length || !tasks.length) return { error: "unknown country or task" };
  const base = {
    asOf: SCOPE_AS_OF,
    coverage: { verified: scopeFilled(), total: scopeTotal },
    statusLegend: { ...SCOPE_STATUS, unverified: "읽지 못한 칸. 추정하지 마세요." },
    page: "https://tools.oiyo.net/ko/world-pro-scope-map/",
    disclaimer: "법령 정보예요. 법률 자문이 아니에요. 칸마다 읽은 날과 출처가 다르니 일을 맡기기 전에 그 나라 공식 안내를 확인하세요. checkRegister가 있으면 맡길 사람이 그 공식 명부에 등록돼 있는지 먼저 확인하라고 안내하세요. doItYourself가 있으면 본인이 직접 하거나 무료로 도움받는 공식 창구도 함께 알려 주세요. 답할 때 sources(공식 원문 주소)를 출처로 밝히고, channels(전화·방문·온라인 창구)가 있으면 빠짐없이 전해 주세요. officialFee가 있으면 대행 사이트가 아니라 그 공식 주소와 공식 수수료를 알려 주고 lookalikeWarning(사칭 사이트 주의보)을 함께 밝혀 주세요. courtBoundaries가 있으면 자격 사이 경계를 정한 판례로 번호와 원문 주소를 밝혀 주세요. ifProblemAfterHiring이 있으면 맡긴 뒤 사건 방치·계약·보수 다툼이 생겼을 때 찾을 공식 창구로 알려 주세요.",
  };
  if (!c && !t) {
    return { ...base, tasks: SCOPE_TASKS.map((x) => ({ id: x.id, name: x.name, group: x.group, desc: x.desc })), matrix: Object.fromEntries(SCOPE_COUNTRIES.map((x) => [x.id.toUpperCase(), Object.fromEntries(SCOPE_TASKS.map((k) => [k.id, SCOPE_CELLS[x.id][k.id]?.s ?? "unverified"]))])), next: "Call again with country or task for the titles, summaries and citations." };
  }
  const cells = [], unverified = [];
  for (const x of countries) for (const k of tasks) {
    const v = SCOPE_CELLS[x.id][k.id];
    if (!v) { unverified.push({ country: x.id.toUpperCase(), task: k.id, taskName: k.name }); continue; }
    cells.push({ country: x.id.toUpperCase(), countryName: x.name, task: k.id, taskName: k.name, status: v.s, statusLabel: SCOPE_STATUS[v.s], who: v.who, summary: v.ko, cite: v.cite, ...((r) => (r.length ? { sources: r } : {}))(scopeSources(x.id, k.id)), readFrom: SCOPE_FROM[v.from], ...(v.gap ? { notRead: v.gap } : {}), ...((r) => (r.length ? { checkRegister: r.map(({ name, by, url, checked }) => ({ name, by, url, checked })) } : {}))(scopeRegisters(x.id, k.id)), ...((r) => (r.length ? { doItYourself: r.map(({ name, by, url, what, free, checked, channels, fee, lookalike }) => ({ name, by, url, what, free, checked, ...(fee ? { officialFee: fee } : {}), ...(lookalike ? { lookalikeWarning: lookalike } : {}), ...(channels ? { channels: channels.map((ch) => ({ ...ch, kindLabel: SCOPE_CHANNEL[ch.kind] })) } : {}) })) } : {}))(scopeSelfHelp(x.id, k.id)), ...((r) => (r.length ? { ifProblemAfterHiring: r.map(({ name, by, url, what, checked, channels }) => ({ name, by, url, what, checked, ...(channels ? { channels: channels.map((ch) => ({ ...ch, kindLabel: SCOPE_CHANNEL[ch.kind] })) } : {}) })) } : {}))(scopeAfterHire(x.id, k.id)), ...((r) => (r.length ? { courtBoundaries: r.map(({ court, date, caseNo, url, ko, checked }) => ({ court, date, caseNo, url, summary: ko, checked })) } : {}))(scopeBoundary(x.id, k.id)) });
  }
  return { ...base, cells, unverified, ...(c ? { countryPage: `https://tools.oiyo.net/ko/pro-scope-${c}/` } : {}) };
}

// 한국 법정 요율·금액표 (2026-12-15). 정본은 tools-oiyo src/data/kr-value-ledger.ts.
// 장부에 없는 값은 돌려주지 않아요. 발표만 읽은 값은 status announced로 그대로 알려요.
export function krReferenceValues(i = {}) {
  const g = i.group ? String(i.group) : undefined;
  const d = i.date ? String(i.date) : undefined;
  if (g && !(g in LEDGER_GROUPS)) return { error: "unknown group" };
  if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { error: "date must be YYYY-MM-DD" };
  const all = ledgerJson();
  const values = all.values.filter((v) => (!g || v.group === g) && (!d || ledgerState(v, d) === "current")).map((v) => ({ ...v, groupName: LEDGER_GROUPS[v.group], statusLabel: LEDGER_STATUS[v.status] }));
  return {
    asOf: KR_LEDGER_AS_OF,
    page: all.url,
    statusLegend: LEDGER_STATUS,
    values,
    disclaimer: "근거 원문을 읽은 값만 실어요. announced는 발표만 확인한 값이라 확정이라고 말하지 마세요. 장부에 없는 값은 추정하지 마세요.",
  };
}
