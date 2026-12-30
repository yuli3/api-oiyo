import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as z from "zod";
import worker from "../../src/worker.mjs";
import nts from "../../nts/src/worker.mjs";

const saved = (name) => JSON.parse(readFileSync(new URL(`../../nts/test/fixtures/${name}.json`, import.meta.url), "utf8"));
const search = saved("search-sample"), detail = saved("detail"), files = saved("file-meta");

// Only upstream I/O is replaced: the real NTS worker, bridge and MCP handler still run.
// This synthetic number is never sent to the public service.
export const ntsInputs = {
  search_nts_tax_rulings: { query: "가산세" },
  get_nts_tax_ruling: { doc_no: "법인22601-1201" },
  list_new_nts_rulings: { days: 7, query: "가산세" },
  check_kr_business_status: { business_numbers: ["1234567891"] },
};
const upstream = async (url, init) => {
  if (String(url).includes("odcloud")) {
    assert.deepEqual(JSON.parse(init.body).b_no, ntsInputs.check_kr_business_status.business_numbers);
    return Response.json({ status_code: "OK", data: [{ b_no: "1234567891", b_stt: "계속사업자", b_stt_cd: "01", tax_type: "부가가치세 일반과세자", tax_type_cd: "01", end_dt: "" }] });
  }
  assert.equal(new URL(url).hostname, "taxlaw.nts.go.kr");
  const action = new URLSearchParams(String(init.body)).get("actionId");
  assert.ok(["ASEISA001MR01", "ASIQTB002PR01", "ACMCMA001MR02"].includes(action), `Unexpected upstream action: ${action}`);
  return Response.json(action === "ASIQTB002PR01" ? detail : action === "ACMCMA001MR02" ? files : search);
};
const env = { NTS: { fetch: (request) => nts.fetch(request, { FETCH: upstream, DATA_GO_KR_KEY: "fixture-only" }, null) } };

export async function rpc(path, method, params = {}) {
  const response = await worker.fetch(new Request(`https://api.oiyo.net${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2026-07-28", "Mcp-Method": method,
      ...(params.name ? { "Mcp-Name": params.name } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { ...params, _meta: {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": { name: "contract-test", version: "1" },
      "io.modelcontextprotocol/clientCapabilities": {},
    } } }),
  }), env);
  assert.equal(response.status, 200, await response.clone().text());
  const body = await response.json();
  assert.equal(body.error, undefined, JSON.stringify(body.error));
  return body.result;
}

export function validateInput(schema, args) {
  const parsed = z.fromJSONSchema(schema).safeParse(args);
  assert.equal(parsed.success, true, JSON.stringify(parsed.error?.issues));
}

export function date(value) {
  assert.equal(typeof value, "string", "Missing date");
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10), value, "Invalid calendar date");
}

export function at(object, path) {
  return path.split(".").reduce((value, key) => value?.[key], object);
}

export function success(result) {
  assert.equal(result.isError, false, JSON.stringify(result));
  assert.ok(result.structuredContent && typeof result.structuredContent === "object");
  // Some successful calculators explicitly return error: null (for example UK LISA).
  assert.ok(result.structuredContent.error == null, JSON.stringify(result.structuredContent.error));
  assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  return result.structuredContent;
}

// Read published JSON inputs directly, so editing documentation cannot leave a passing stale copy.
export function markdownInputs(text, source) {
  const found = [];
  for (const [index, match] of [...text.matchAll(/```json\s*\n([\s\S]*?)```/g)].entries()) {
    const value = JSON.parse(match[1]);
    const add = (call) => {
      if (call?.tool && Object.hasOwn(call, "arguments")) found.push({ name: call.tool, args: call.arguments, source: `${source} JSON ${index + 1}` });
      if (call?.method === "tools/call") found.push({ name: call.params.name, args: call.params.arguments, source: `${source} JSON ${index + 1}` });
    };
    // Output examples are not input examples (Apify's output also contains tool/arguments).
    if (!Object.hasOwn(value, "result") && !Object.hasOwn(value, "ok")) add(value);
    for (const call of value.calls ?? []) add(call);
  }
  return found;
}
