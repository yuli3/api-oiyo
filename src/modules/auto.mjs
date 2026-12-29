import { defaultTaxYear, prepayPlan } from "./vendor/tools-tax/kr-auto-tax.mjs";

/**
 * 자동차세와 연납 할인 (예전 GET /v1/auto/tax 호환용, 새 경로는 /v1/tax/kr/car-tax).
 * WHY 2026-12-29: 4.6/3.8/2.3%를 곱하던 어림 계산을 tools-oiyo kr-auto-tax.ts와 같은 계산식으로 바꿨어요.
 * vehicleAgeYears는 차령이에요(0과 1은 새 차).
 */
export function calculateCarTax({
  powerType = "ice",
  engineCc = 1998,
  vehicleAgeYears = 0,
  prepaymentMonth = "jan",
  taxYear = defaultTaxYear(new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10)),
}) {
  const ageYears = Math.max(0, parseInt(vehicleAgeYears, 10) || 0);
  const electric = powerType === "ev";
  const cc = electric ? 0 : parseInt(engineCc, 10);
  if (!electric && !(cc > 0)) throw new Error("Engine displacement cc must be a positive number");
  const { base, options } = prepayPlan({
    fuel: electric ? "electric" : "engine", cc, taxYear, regYear: taxYear - Math.max(1, ageYears - 1), regHalf: "first",
  });
  const pick = options.find((o) => o.month === { jan: 1, mar: 3, jun: 6, sep: 9 }[prepaymentMonth]);
  const saving = pick?.saving ?? 0;
  return {
    powerType,
    engineCc: electric ? null : cc,
    vehicleAgeYears: ageYears,
    ageDiscountRate: Number((base.periods[0].relief * 100).toFixed(1)),
    baseTax: base.carTax,
    eduTax: base.educationTax,
    prepaymentMonth,
    prepaymentDiscountRate: Number(((saving / base.total) * 100).toFixed(1)),
    prepaymentDiscountAmount: saving,
    annualTax: base.total - saving,
    taxYear,
    replacement: "/v1/tax/kr/car-tax",
  };
}

/**
 * Calculates South Korean motor vehicle acquisition tax (자동차 취득세)
 * @param {Object} params
 * @param {number} params.price - Vehicle acquisition price in KRW (> 0)
 * @param {"sedan"|"compact"|"van"|"commercial"} [params.vehicleType="sedan"]
 * @param {"none"|"hybrid"|"ev"} [params.ecoType="none"]
 */
export function calculateCarRegistration({
  price,
  vehicleType = "sedan",
  ecoType = "none",
}) {
  const p = Number(price);
  if (isNaN(p) || p <= 0) {
    throw new Error("Vehicle price must be a positive number in KRW");
  }

  let taxRatePercent = 7;
  let compactExemption = 0;

  if (vehicleType === "compact") {
    taxRatePercent = 4;
    compactExemption = 750000;
  } else if (vehicleType === "van") {
    taxRatePercent = 5;
  } else if (vehicleType === "commercial") {
    taxRatePercent = 4;
  } else {
    taxRatePercent = 7;
  }

  const grossTax = Math.round(p * (taxRatePercent / 100));
  let ecoDiscount = 0;

  if (vehicleType === "compact") {
    ecoDiscount = Math.min(grossTax, compactExemption);
  } else if (ecoType === "hybrid") {
    ecoDiscount = Math.min(grossTax, 400000);
  } else if (ecoType === "ev") {
    ecoDiscount = Math.min(grossTax, 1400000);
  }

  const netAcquisitionTax = Math.max(0, grossTax - ecoDiscount);

  return {
    price: p,
    vehicleType,
    ecoType,
    taxRatePercent,
    grossTax,
    ecoDiscount,
    netAcquisitionTax,
  };
}
