import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.mjs";
import { TOOLS_SPEC, TOOL_ENDPOINTS } from "../src/modules/tools-spec.mjs";
import { OPENAPI_SPEC } from "../src/modules/openapi.mjs";
import { SOURCE_PAGES, mcpMedium, sourcePageUrl } from "../src/modules/source-pages.mjs";

import { fixtures } from "../scripts/fixtures/mcp-call.mjs";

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
