// Copies the tested Korean personal-tax libraries from tools-oiyo (tools.oiyo.net) into this Worker.
// WHY 2026-11-09: MCP tools must use the same formulas as the public Tools pages, not a second copy
// written by hand. Run after a tools-oiyo tax change:
//   node scripts/sync-tools-tax.mjs [path/to/tools-oiyo]   (needs Node >= 22.13 for stripTypeScriptTypes)
// test/kr-personal-tax.test.mjs fails when the committed copy drifts from a local tools-oiyo checkout.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";

export const TOOLS_TAX_FILES = ["kr-rent-move-flow-2026", "kr-brokerage-fee", "small-parcel-import-2026", "world-parcel-import-2-2026", "world-parcel-import-3-2026", "world-child-benefit-2026", "world-loans-medical-2026", "world-student-loan-2-2026", "world-work-tenancy-2026", "singapore-work-pay", "world-home-2026", "world-claims-2026", "world-legal-aid-2026", "world-company-calendar-2-2026", "world-tax-residency-2-2026", "world-self-employed-2026", "kr-tax-depreciation-2026", "world-medical-2-2026", "world-medical-3-2026", "world-energy-2026", "world-car-tax-2026", "world-child-support-2026", "world-child-support-ca-2026", "world-vaccines-2026", "country-pension-4", "country-finance-2", "country-finance-3", "country-finance-5", "pension-countries", "comprehensive-income-tax-countries", "year-end-settlement-countries", "plan-gap-4-2026", "new-calc-5-2026", "kr-retirement-tax", "kr-desks-2026", "expert-visit-2026", "demand-letter-2026", "property-contract-2026", "household-checkup-2026", "consult-memo-2026", "kr-vat-2026", "kr-payroll-2026", "kr-min-wage", "kr-income-tax-2026", "kr-real-estate-tax", "kr-year-end-2026", "kr-advisory-2026", "kr-business-day", "kr-auto-tax", "biz-strategy", "biz-checklist", "biz-ops", "kr-welfare-2026", "kr-rent-credit-actual-2026", "kr-annual-leave", "kr-quit-calendar-2026", "kr-youth-benefits-flow-2026", "kr-youth-savings-2026", "kr-baby-first-year-2026", "kr-home-tax-2026", "kr-household-tax-2026", "kr-legal-2026", "kr-law-packs-2026", "kr-expert-guide-2026", "tax-receipt", "tax-case", "tax-brief", "tax-brief-guide", "scenario", "pro-practice-2026", "pro-practice-guides-2026", "after-death-timeline-2026", "privacy-check-2026", "freelance-contract-check-2026", "kr-public-forms-2026", "kr-incorporation-2026", "kr-corp-tax-2026", "kr-tax-penalty-2026", "kr-appeal-deadlines-2026", "kr-inheritance-share-2026", "kr-auction-distribution-2026", "kr-customs-pack-2026", "kr-workforce-2026", "kr-accounting-schedules-2026", "kr-license-points-2026", "kr-appraisal-2026", "kr-ip-deadlines-2026", "kr-vat-credits-2026", "kr-franchise-housing-2026", "kr-audit-deferred-2026", "kr-injury-disability-2026", "kr-court-deposit-2026", "kr-self-registration-2026", "kr-f27-points-2026", "kr-nts-pack-2026", "kr-industrial-safety-2026", "japan-salary", "jp-tax-pack-2026", "us-tax-pack-2026", "fr-tax-pack-2026", "es-tax-pack-2026", "cn-tax-pack-2026", "uk-tax-pack-2026", "tw-tax-pack-2026", "world-labor-pack-2026", "world-tenancy-pack-2026", "world-law-intake-2026", "world-consumer-pack-2026", "world-inheritance-pack-2026", "world-limitation-pack-2026", "world-employer-cost-pack-2026", "world-company-calendar-2026", "world-einvoice-pack-2026", "world-tax-residency-2026", "world-de-sg-pack-2026", "france-salary", "spain-salary", "world-take-home-2026", "world-tax-season-2027", "world-tax-season-3-2026", "world-withholding-2026", "world-corporate-tax-2026", "world-home-purchase-2026", "de-life-law-2026", "world-late-payment-2026", "world-parental-pay-2026", "world-small-business-vat-2026", "world-labor-practice-2026", "world-court-fees-2026", "world-fresh-start-2026", "acquisition-tax-countries", "kr-withholding-table-2026", "kr-payroll-month-2026", "kr-midyear-leaver-2026", "kr-office-checks-2026", "kr-income-tax-mistakes-2026", "de-business-pack-2026", "cn-gap-pack-2026", "tw-gap-pack-2026", "fr-gap-pack-2026", "es-gap-pack-2026", "en-gap-pack-2026", "ca-gap-pack-2026", "au-gap-pack-2026", "world-minimum-wage-2026", "world-parental-pay-2-2026", "world-corporate-tax-2-2026", "world-depreciation-2-2026", "world-tax-calendar-2-2026", "world-cooling-off-2-2026", "world-employer-cost-2-2026", "world-withholding-2-2026", "world-inheritance-2-2026", "world-debt-relief-2-2026", "world-immigration-points-2026", "world-abroad-money-2026", "world-year", "sg-gap-pack-2026", "world-pro-scope", "kr-value-ledger", "shop-ai-helper", "company-blueprint", "kr-electricity-2026", "print-cost"];
// Files that live outside tools-oiyo src/lib (2026-12-14: the scope map is data, src/data).
const SOURCE_DIR = { "world-pro-scope": "src/data", "kr-value-ledger": "src/data" };
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const VENDOR_DIR = resolve(repoRoot, "src/modules/vendor/tools-tax");

export function renderToolsTaxFile(toolsDir, name) {
  const dir = SOURCE_DIR[name] ?? "src/lib";
  const source = readFileSync(resolve(toolsDir, dir, `${name}.ts`), "utf8");
  // kr-rates-2026.mjs lives in src/modules (same file as tools-oiyo src/lib/kr-rates-2026.mjs), not in the vendor dir.
  const code = stripTypeScriptTypes(source).replace(/from ["']\.\/([\w-]+)\.ts["']/g, 'from "./$1.mjs"').replace(/from ["']\.\/kr-rates-2026\.mjs["']/g, 'from "../../kr-rates-2026.mjs"')
    // src/data files import from ../lib (2026-12-15, kr-value-ledger): libs sit beside them here, rates files two levels up.
    .replace(/from ["']\.\.\/lib\/(kr-rates-202[67])\.mjs["']/g, 'from "../../$1.mjs"').replace(/from ["']\.\.\/(?:lib|data)\/([\w-]+)\.ts["']/g, 'from "./$1.mjs"');
  return `// GENERATED from tools-oiyo ${dir}/${name}.ts by scripts/sync-tools-tax.mjs. Do not edit here.\n${code}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const toolsDir = resolve(process.argv[2] ?? resolve(repoRoot, "../tools-oiyo"));
  for (const name of TOOLS_TAX_FILES) writeFileSync(resolve(VENDOR_DIR, `${name}.mjs`), renderToolsTaxFile(toolsDir, name));
  console.log(`synced ${TOOLS_TAX_FILES.length} files from ${toolsDir}`);
}
