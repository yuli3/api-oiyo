import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.mjs";
import { TOOLS_SPEC, TOOL_ENDPOINTS } from "../src/modules/tools-spec.mjs";
import { OPENAPI_SPEC } from "../src/modules/openapi.mjs";
import { MCP_PROFILES } from "../src/modules/mcp-profiles.mjs";
import { NO_RECEIPT } from "../src/modules/receipt.mjs";
import { fixtures } from "./fixtures/mcp-inputs.mjs";
import { rpc, ntsInputs, validateInput, date, at, success, markdownInputs } from "./helpers/mcp-contract.mjs";

// A contract audit must never depend on a live tax service, credentials or paid APIs.
mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected external fetch in contract test"); });
const dateContracts = JSON.parse(readFileSync(new URL("./fixtures/mcp-date-contracts.json", import.meta.url), "utf8"));
const specs = new Map(TOOLS_SPEC.tools.map(({ function: tool }) => [tool.name, tool]));
const inputs = { ...fixtures, ...ntsInputs,
  describe_oiyo_tool: { names: ["calculate_net_salary"] },
  run_oiyo_tool: { name: "calculate_kr_year_end_settlement", arguments: fixtures.calculate_kr_year_end_settlement },
};
const paths = ["/mcp", ...Object.values(MCP_PROFILES).map(profile => profile.paths[0])];
const catalogs = new Map();
const tools = new Map();
for (const path of paths) {
  const { tools: listed } = await rpc(path, "tools/list");
  catalogs.set(path, listed);
  for (const tool of listed) if (!tools.has(tool.name)) tools.set(tool.name, { ...tool, path });
}

function link(value, hosts) {
  const url = new URL(value);
  assert.equal(url.protocol, "https:");
  assert.ok(hosts.includes(url.hostname), `Unexpected source host: ${url.hostname}`);
  return url;
}
function timestamp(value) {
  assert.equal(typeof value, "string", "Missing reference date");
  date(value.slice(0, 10));
  if (value.length > 10) {
    assert.match(value, /^\d{4}-\d{2}-\d{2}T/);
    assert.ok(Number.isFinite(Date.parse(value)), "Invalid reference timestamp");
  }
}
function source(name, value) {
  const url = link(value.sourcePage, ["tools.oiyo.net", "oiyo.net"]);
  assert.notEqual(url.pathname, "/");
  assert.equal(url.searchParams.get("utm_source"), "mcp");
  assert.equal(url.searchParams.get("utm_medium"), "unknown");
  assert.equal(url.searchParams.get("utm_campaign"), "mcp-pilot");
  assert.equal(url.searchParams.get("utm_content"), name);
}

test("every advertised MCP tool has an example, with no orphan examples or date contracts", () => {
  assert.deepEqual([...tools.keys()].sort(), Object.keys(inputs).sort());
  for (const name of Object.keys(dateContracts)) assert.ok(tools.has(name), name);
});

for (const [name, tool] of tools) {
  test(`contract ${name}`, async (t) => {
    const args = inputs[name];
    await t.test("example passes every advertised input schema", () => {
      assert.ok(Object.hasOwn(inputs, name), `${name}: missing example`);
      for (const listed of catalogs.values()) {
        const advertised = listed.find(entry => entry.name === name);
        if (advertised) validateInput(advertised.inputSchema, args);
      }
    });
    let value;
    await t.test("example runs through the real MCP handler", async () => {
      value = success(await rpc(tool.path, "tools/call", { name, arguments: args }));
    });
    await t.test("promised source links are present", () => {
      assert.ok(value, "No successful result");
      if (specs.has(name)) source(name, value);
      else if (name === "run_oiyo_tool") source(args.name, value);
      else if (name === "describe_oiyo_tool") {
        assert.deepEqual(value.tools.map(tool => tool.name), args.names);
        assert.ok(value.tools.every(tool => tool.inputSchema && !tool.error));
        for (const tool of value.tools) assert.deepEqual(tool.inputSchema, specs.get(tool.name).parameters);
      } else if (name === "check_kr_business_status") {
        assert.equal(value.statusChecked, true);
        link(value.source.url, ["www.data.go.kr"]);
      } else if (name === "get_nts_tax_ruling") {
        assert.equal(value.found, true);
        link(value.item.url, ["taxlaw.nts.go.kr"]);
      } else {
        const items = Object.values(value.results).flatMap(group => group.items ?? []).filter(item => !item.revision);
        assert.ok(items.length > 0, "Saved search must exercise source links");
        for (const item of items) link(item.url, ["taxlaw.nts.go.kr"]);
      }
    });
    await t.test("promised reference dates are present and valid", () => {
      assert.ok(value, "No successful result");
      // Pin established response fields independently of today's response. A deleted field
      // must fail even if the catalog prose is later edited to omit the promise.
      const datedTool = name === "run_oiyo_tool" ? args.name : name;
      for (const path of dateContracts[datedTool] ?? []) timestamp(at(value, path));
      if (/\bas[ -]of\s+\d{4}-\d{2}-\d{2}/i.test(tool.description)) date(value.asOf);
      if (name in ntsInputs) {
        date(value.receipt.madeOn);
        if (name === "get_nts_tax_ruling") date(value.item.date);
        if (name === "search_nts_tax_rulings" || name === "list_new_nts_rulings") {
          const items = Object.values(value.results).flatMap(group => group.items ?? []);
          assert.ok(items.length > 0);
          // Statutes publish an effective date; rulings publish a decision date.
          for (const item of items) date(item.kind === "statute" ? item.effectiveFrom : item.date);
        }
      }
    });
  });
}

// README promises a value date in tax receipts. madeOn is the receipt creation date,
// and cannot stand in for an absent baseDate (receipt.mjs deliberately exposes null).
for (const [profileName, profile] of Object.entries(MCP_PROFILES).filter(([, p]) => p.receipts)) {
  for (const name of profile.tools) {
    test(`${profileName} receipt ${name}`, async () => {
      const value = success(await rpc(profile.paths[0], "tools/call", { name, arguments: inputs[name] }));
      source(name, value);
      if (NO_RECEIPT.has(name)) {
        assert.equal(value.receipt, undefined);
      } else {
        assert.equal(value.receipt.format, "oiyo-receipt/1");
        assert.equal(value.receipt.tool, name);
        assert.deepEqual(value.receipt.inputs, inputs[name]);
        date(value.receipt.madeOn);
        date(value.receipt.baseDate);
        assert.equal(value.receipt.baseDate, value.asOf);
      }
    });
  }
}

const published = [];
for (const file of ["README.md", "apify/README.md", "nts/README.md", "chatgpt-plugin/REVIEW.md"]) {
  published.push(...markdownInputs(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), file));
}
for (const path of ["/llms.txt", "/llms-full.txt"]) {
  const response = await worker.fetch(new Request(`https://api.oiyo.net${path}`));
  assert.equal(response.status, 200);
  const text = await response.text();
  for (const match of text.matchAll(/curl\s+"(https:\/\/api\.oiyo\.net\/v1\/[^"\s]+)"/g)) {
    const url = new URL(match[1]);
    const name = Object.keys(TOOL_ENDPOINTS).find(name => TOOL_ENDPOINTS[name].path === url.pathname);
    assert.ok(name, `Unmapped published endpoint: ${url.pathname}`);
    const properties = specs.get(name).parameters.properties;
    const args = Object.fromEntries([...url.searchParams].map(([key, value]) => [key,
      ["number", "integer"].includes(properties[key]?.type) ? Number(value) : properties[key]?.type === "boolean" ? JSON.parse(value) : value]));
    published.push({ name, args, source: `${path} curl ${url.pathname}` });
  }
  for (const section of text.split(/^### /m).slice(1)) {
    const heading = section.match(/^(POST|GET) (\/v1\/[^\s]+)/);
    const body = section.match(/- Request Body \(JSON\):\s*```json\s*([\s\S]*?)```/);
    if (body) {
      assert.ok(heading, "Request example needs an endpoint heading");
      const name = Object.keys(TOOL_ENDPOINTS).find(name => TOOL_ENDPOINTS[name].path === heading[2]);
      assert.ok(name, heading[2]);
      published.push({ name, args: JSON.parse(body[1]), source: `${path} body ${heading[2]}` });
    }
  }
}
const actor = JSON.parse(readFileSync(new URL("../apify/.actor/input_schema.json", import.meta.url), "utf8"));
published.push({ name: actor.properties.tool.prefill, args: actor.properties.arguments.prefill, source: "Apify prefill" });
for (const [name, endpoint] of Object.entries(TOOL_ENDPOINTS)) {
  const operation = OPENAPI_SPEC.paths[endpoint.path][(endpoint.method ?? "GET").toLowerCase()];
  for (const [mediaType, media] of Object.entries(operation.requestBody?.content ?? {})) {
    const examples = [...(media.example ? [media.example] : []), ...Object.values(media.examples ?? {}).map(example => example.value)];
    const schemaExample = Object.fromEntries(Object.entries(media.schema?.properties ?? {}).filter(([, schema]) => Object.hasOwn(schema, "example")).map(([key, schema]) => [key, schema.example]));
    if (Object.keys(schemaExample).length) examples.push(schemaExample);
    for (const args of examples) published.push({ name, args, source: `OpenAPI ${endpoint.path} ${mediaType}` });
  }
}
test("public input discovery finds the documented batch, prefill and OpenAPI samples", () => {
  for (const source of ["apify/README.md JSON 1", "apify/README.md JSON 2", "Apify prefill", "OpenAPI /v1/astrology/saju/calculate application/json", "/llms-full.txt body /v1/astrology/saju/calculate", "/llms-full.txt curl /v1/math/units/convert"]) {
    assert.ok(published.some(example => example.source === source), source);
  }
});
for (const { name, args, source: origin } of published) {
  test(`published ${origin}: ${name}`, async () => {
    const tool = tools.get(name);
    assert.ok(tool, "Published example names an unknown tool");
    validateInput(tool.inputSchema, args);
    const value = success(await rpc(tool.path, "tools/call", { name, arguments: args }));
    if (specs.has(name)) source(name, value);
    for (const path of dateContracts[name] ?? []) timestamp(at(value, path));
  });
}

test("contract assertions reject malformed inputs, missing metadata and impossible dates", () => {
  const schema = tools.get("calculate_net_salary").inputSchema;
  for (const args of [{}, { salary: "3500000" }, { salary: 3500000, extra: true }]) assert.throws(() => validateInput(schema, args));
  for (const value of [undefined, null, "", "2026-02-30", "2026-13-01"]) assert.throws(() => date(value));
  for (const value of [{}, { sourcePage: "http://tools.oiyo.net/ko/" }, { sourcePage: "https://example.com/" }]) assert.throws(() => source("calculate_net_salary", value));
  assert.throws(() => success({ isError: true, structuredContent: {} }));
});
