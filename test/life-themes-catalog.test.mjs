import test from "node:test";
import nodeModule from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import worker from "../src/worker.mjs";
import { LIFE_THEMES, PUBLIC_JOB_REGIONS, getPublicJobsGuide, listLifeThemes } from "../src/modules/life-themes-catalog.mjs";

test("listLifeThemes returns all 7 themes by default and matches broad Korean queries", () => {
  const all = listLifeThemes();
  assert.equal(all.totalThemes, 7);
  assert.equal(all.matchedCount, 7);
  assert.equal(all.liveFeedUrl, "https://tools.oiyo.net/data/ai-themes.json");

  const retirement = listLifeThemes({ query: "노후 대비 어떻게 하죠" });
  assert.equal(retirement.themes[0].id, "retirement");
  assert.ok(retirement.themes[0].mcpTools.includes("estimate_kr_national_pension"));

  const youth = listLifeThemes({ query: "청년 지원금 혜택" });
  assert.equal(youth.themes[0].id, "youth-benefits");

  const exact = listLifeThemes({ theme: "year-end-tax" });
  assert.equal(exact.matchedCount, 1);
  assert.equal(exact.themes[0].id, "year-end-tax");
});

test("getPublicJobsGuide maps Korean and English region names to static JSON feeds", () => {
  assert.equal(PUBLIC_JOB_REGIONS.length, 17);
  const seoul = getPublicJobsGuide({ region: "서울", keyword: "AI" });
  assert.equal(seoul.selectedRegion.code, "seoul");
  assert.equal(seoul.regionFeedUrl, "https://tools.oiyo.net/data/public-jobs/seoul.json");
  assert.equal(seoul.keyword, "AI");
  assert.ok(seoul.assistantWorkflow.some((line) => line.includes("seoul.json")));

  const nationwide = getPublicJobsGuide({ region: "전국" });
  assert.equal(nationwide.selectedRegion.code, "all");
  assert.equal(nationwide.regionFeedUrl, null);
});

test("REST endpoints for life-themes and public-jobs validate methods and parameters", async () => {
  const okThemes = await worker.fetch(new Request("https://api.oiyo.net/v1/catalog/life-themes?query=%EB%85%B8%ED%9B%84"));
  assert.equal(okThemes.status, 200);
  const bodyThemes = await okThemes.json();
  assert.equal(bodyThemes.themes[0].id, "retirement");

  const badTheme = await worker.fetch(new Request("https://api.oiyo.net/v1/catalog/life-themes?theme=unknown"));
  assert.equal(badTheme.status, 400);

  const wrongMethod = await worker.fetch(new Request("https://api.oiyo.net/v1/catalog/life-themes", { method: "POST" }));
  assert.equal(wrongMethod.status, 405);

  const okJobs = await worker.fetch(new Request("https://api.oiyo.net/v1/catalog/public-jobs?region=%EA%B2%BD%EA%B8%B0&keyword=%ED%96%89%EC%A0%95"));
  assert.equal(okJobs.status, 200);
  const bodyJobs = await okJobs.json();
  assert.equal(bodyJobs.selectedRegion.code, "gyeonggi");
  assert.equal(bodyJobs.keyword, "행정");
});

test("every theme declares at least one web tool and MCP tool", () => {
  for (const theme of LIFE_THEMES) {
    assert.ok(theme.webTools.length >= 1, theme.id);
    assert.ok(theme.mcpTools.length >= 1, theme.id);
  }
});

// 2026-12-25: 카탈로그가 없는 계산기 쪽(404)과 없는 MCP 도구 이름을 AI 비서에게 알려 주던 것을 막아요.
test("every theme MCP tool name is a real registered tool", async () => {
  const { TOOLS_SPEC } = await import("../src/modules/tools-spec.mjs");
  const { LIFE_THEMES_TOOL_NAME, PUBLIC_JOBS_TOOL_NAME } = await import("../src/modules/tool-finder-spec.mjs");
  const names = new Set([...TOOLS_SPEC.tools.map((t) => t.function.name), LIFE_THEMES_TOOL_NAME, PUBLIC_JOBS_TOOL_NAME]);
  for (const theme of LIFE_THEMES) for (const name of theme.mcpTools) assert.ok(names.has(name), `${theme.id}: ${name}`);
});

const toolsDir = process.env.OIYO_TOOLS_DIR ?? resolve(import.meta.dirname ?? ".", "../../tools-oiyo");
const toolsThemes = resolve(toolsDir, "src/data/life-themes.ts");
test("webTools follow tools-oiyo life-themes.ts hrefs (local checkout only)", { skip: !nodeModule.stripTypeScriptTypes || !existsSync(toolsThemes) }, async () => {
  const src = nodeModule.stripTypeScriptTypes(readFileSync(toolsThemes, "utf8"));
  const { LIFE_THEMES: TOOLS_THEMES } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);
  for (const theme of LIFE_THEMES) {
    const ssot = TOOLS_THEMES.find((t) => t.id === theme.id);
    assert.ok(ssot, theme.id);
    assert.deepEqual(theme.webTools, ssot.tools.map((t) => `https://tools.oiyo.net${t.href}`), theme.id);
  }
});
