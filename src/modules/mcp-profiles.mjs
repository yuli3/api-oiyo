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

export const MCP_PROFILES = {
  welfare: {
    serverName: "oiyo-welfare",
    paths: ["/mcp/welfare", "/mcp/welfare/"],
    tools: [
      // Income support and tax credits
      "calculate_kr_work_child_incentive",
      "calculate_kr_monthly_rent_credit",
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
      "calculate_kr_monthly_rent_credit", "check_kr_dependent_deduction", "calculate_kr_freelancer_income_tax",
      "compare_kr_general_vs_simplified_vat", "get_kr_business_tax_calendar", "calculate_kr_tax_penalty",
      // Housing and wealth tax
      "calculate_kr_acquisition_tax", "calculate_kr_property_tax", "calculate_kr_comprehensive_real_estate_tax",
      "calculate_kr_housing_rental_income_tax", "calculate_capital_gains_tax", "calculate_inheritance_gift_tax",
      // Benefits and pensions
      "calculate_kr_work_child_incentive", "check_kr_youth_rent_support", "find_kr_policy_housing_loans",
      "calculate_kr_long_term_care_copay", "estimate_kr_national_pension",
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
