import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOOLS_SPEC } from "../src/modules/tools-spec.mjs";
import { makeCountryTaxHandlers } from "../src/modules/country-tax.mjs";
import { DE_LIFE_TOOLS, PARENTAL_TOOLS, SMALL_VAT_TOOLS, LABOR_PRACTICE_TOOLS, COURT_FEE_TOOLS, FRESH_START_TOOLS } from "../src/modules/country-tax-spec.mjs";
import { DE_LIFE_AS_OF } from "../src/modules/vendor/tools-tax/de-life-law-2026.mjs";
import { PARENTAL_AS_OF } from "../src/modules/vendor/tools-tax/world-parental-pay-2026.mjs";
import { SMALL_VAT_AS_OF } from "../src/modules/vendor/tools-tax/world-small-business-vat-2026.mjs";
import { LABOR_PRACTICE_AS_OF } from "../src/modules/vendor/tools-tax/world-labor-practice-2026.mjs";
import { COURT_FEES_AS_OF } from "../src/modules/vendor/tools-tax/world-court-fees-2026.mjs";
import { FRESH_START_AS_OF } from "../src/modules/vendor/tools-tax/world-fresh-start-2026.mjs";
import { FREELANCER_TAX_AS_OF } from "../src/modules/vendor/tools-tax/freelancer-tax-countries.mjs";
import { CAPITAL_GAINS_TAX_AS_OF } from "../src/modules/vendor/tools-tax/capital-gains-tax-countries.mjs";
import { RATES_VERIFIED_ON } from "../src/modules/kr-rates-2026.mjs";
import { fixtures } from "./fixtures/mcp-inputs.mjs";
import { rpc, success } from "./helpers/mcp-contract.mjs";

const byName = new Map(TOOLS_SPEC.tools.map(t => [t.function.name, t]));
const groups = [
  [DE_LIFE_TOOLS, DE_LIFE_AS_OF], [PARENTAL_TOOLS, PARENTAL_AS_OF],
  [SMALL_VAT_TOOLS, SMALL_VAT_AS_OF], [LABOR_PRACTICE_TOOLS, LABOR_PRACTICE_AS_OF],
  [COURT_FEE_TOOLS, COURT_FEES_AS_OF], [FRESH_START_TOOLS, FRESH_START_AS_OF],
  [[byName.get("calculate_world_freelancer_tax")], FREELANCER_TAX_AS_OF],
  [[byName.get("calculate_world_property_capital_gains_tax")], CAPITAL_GAINS_TAX_AS_OF],
];
for (const [tools, expected] of groups) {
  for (const { function: tool } of tools) {
    test(`${tool.name}: catalog and response use the source reference date`, async () => {
      assert.equal(tool.description.match(/as of (\d{4}-\d{2}-\d{2})/)[1], expected);
      const value = success(await rpc("/mcp", "tools/call", { name: tool.name, arguments: fixtures[tool.name] }));
      assert.equal(value.asOf, expected);
    });
  }
}
for (const [name, expected] of [
  ["calculate_world_freelancer_tax", FREELANCER_TAX_AS_OF],
  ["calculate_world_property_capital_gains_tax", CAPITAL_GAINS_TAX_AS_OF],
]) {
  for (const country of ["jp", "cn", "fr", "es"]) {
    test(`${name}: ${country} keeps its reference date through lite`, async () => {
      const value = success(await rpc("/mcp/lite", "tools/call", { name: "run_oiyo_tool", arguments: { name, arguments: { ...fixtures[name], country } } }));
      assert.equal(value.asOf, expected);
    });
  }
}
test("tax receipt dates use the rate ledger and the journal holiday table's checked date", async () => {
  const table = readFileSync(new URL("../src/modules/vendor/tools-tax/kr-business-day.mjs", import.meta.url), "utf8");
  const holidaysChecked = table.match(/checked (\d{4}-\d{2}-\d{2}):/)[1];
  for (const [name, expected] of [["calculate_inheritance_gift_tax", RATES_VERIFIED_ON], ["analyze_journal_entries", holidaysChecked]]) {
    const value = success(await rpc("/mcp/tax", "tools/call", { name, arguments: fixtures[name] }));
    assert.equal(value.asOf, expected);
    assert.equal(value.receipt.baseDate, expected);
  }
});
test("unknown world countries still return only the existing error", () => {
  const handlers = makeCountryTaxHandlers();
  for (const path of ["/v1/tax/world/freelancer", "/v1/tax/world/property-capital-gains"]) {
    assert.deepEqual(handlers[path]({ country: "unknown" }), { error: "country must be jp, cn, fr or es" });
  }
});
