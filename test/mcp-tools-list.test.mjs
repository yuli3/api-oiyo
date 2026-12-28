// 2026-12-28: tools/list is served from mcp-tools-list.generated.mjs (Workers Free CPU limit, Glama Error 1102).
// These tests pin that the cached answer is byte-for-byte what the full server would send, for /mcp and
// every profile, on both protocol eras, and that tools/call and initialize behave as with every tool registered.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMcpHandler } from "@modelcontextprotocol/server";
import worker from "../src/worker.mjs";
import { createCalculationServer } from "../src/modules/mcp.mjs";
import { MCP_PROFILES } from "../src/modules/mcp-profiles.mjs";
import { mcpMedium } from "../src/modules/source-pages.mjs";
import { buildSource, OUTPUT } from "../scripts/build-mcp-tools-list.mjs";

const env = { NTS: { fetch: async () => Response.json({ items: [] }) } };
const ctx = { waitUntil() {} };
const PROFILE_PATH = Object.fromEntries(Object.entries(MCP_PROFILES).map(([name, profile]) => [name, profile.paths[0]]));
const TARGETS = [[null, "/mcp"], ...Object.entries(PROFILE_PATH)];

function message(era, id, method, params = {}) {
  if (era === "2025-06-18") return { jsonrpc: "2.0", id, method, params };
  return { jsonrpc: "2.0", id, method, params: { ...params, _meta: {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientInfo": { name: "oiyo-regression", version: "1.0.0" },
    "io.modelcontextprotocol/clientCapabilities": {},
  } } };
}
function headers(era, method, name) {
  return {
    "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node",
    "MCP-Protocol-Version": era, ...(era === "2026-07-28" ? { "Mcp-Method": method, ...(name ? { "Mcp-Name": name } : {}) } : {}),
  };
}

// The answer the server gave before 2026-12-28: every tool of the profile registered, SDK builds the list.
async function reference(profileName, era, body) {
  const request = new Request("https://api.oiyo.net/mcp", { method: "POST", headers: headers(era, body.method, body.params?.name), body: JSON.stringify(body) });
  const handler = createMcpHandler(() => createCalculationServer(async (req) => worker.fetch(req, env, ctx), mcpMedium(request), profileName,
    async () => Response.json({ items: [] })), { responseMode: "auto", maxRequestBodySize: 32768, maxSubscriptions: 0 });
  try {
    const response = await handler.fetch(request);
    return { status: response.status, type: response.headers.get("Content-Type"), text: await response.text() };
  } finally {
    await handler.close();
  }
}
async function served(path, era, body) {
  const response = await worker.fetch(new Request(`https://api.oiyo.net${path}`, { method: "POST", headers: headers(era, body.method, body.params?.name), body: JSON.stringify(body) }), env, ctx);
  return { status: response.status, type: response.headers.get("Content-Type"), text: await response.text() };
}

test("generated tools/list file matches the current catalog (run node scripts/build-mcp-tools-list.mjs)", async () => {
  assert.equal(readFileSync(OUTPUT, "utf8"), await buildSource());
});

for (const era of ["2025-06-18", "2026-07-28"]) {
  for (const [profileName, path] of TARGETS) {
    test(`tools/list on ${path} (${era}) is byte-identical to the full server`, async () => {
      const body = message(era, 7, "tools/list");
      const expected = await reference(profileName, era, body);
      const actual = await served(path, era, body);
      assert.equal(actual.status, expected.status);
      assert.equal(actual.type, expected.type);
      assert.equal(actual.text, expected.text);
      assert.ok(actual.text.includes('"tools":[{'), "list is not empty");
    });
  }
  test(`initialize and tool calls (${era}) answer as with every tool registered`, async () => {
    const cases = [
      [null, "/mcp", message(era, 1, "initialize", { protocolVersion: era, capabilities: {}, clientInfo: { name: "glama", version: "1" } })],
      [null, "/mcp", message(era, 2, "ping")],
      [null, "/mcp", message(era, 3, "tools/call", { name: "calculate_net_salary", arguments: { salary: 3500000 } })],
      [null, "/mcp", message(era, 4, "tools/call", { name: "convert_units", arguments: { value: "1", from: "m", to: "cm" } })],
      [null, "/mcp", message(era, 5, "tools/call", { name: "no_such_tool", arguments: {} })],
      ["world", "/mcp/world", message(era, 6, "tools/call", { name: "calculate_net_salary", arguments: { salary: 3500000 } })],
      ["world", "/mcp/world", message(era, 7, "tools/call", { name: "calculate_jp_take_home", arguments: { annualSalary: 6000000 } })],
      ["lite", "/mcp/lite", message(era, 8, "tools/call", { name: "describe_oiyo_tool", arguments: { names: ["calculate_severance_pay"] } })],
      ["lite", "/mcp/lite", message(era, 9, "tools/call", { name: "run_oiyo_tool", arguments: { name: "convert_units", arguments: { value: 1, from: "m", to: "cm" } } })],
      ["kakao", "/mcp/kakao", message(era, 10, "initialize", { protocolVersion: era, capabilities: {}, clientInfo: { name: "kakao", version: "1" } })],
      ["tax", "/mcp/tax", message(era, 11, "tools/call", { name: "search_nts_tax_rulings", arguments: { query: "업무용 승용차" } })],
    ];
    for (const [profileName, path, body] of cases) {
      const expected = await reference(profileName, era, body);
      const actual = await served(path, era, body);
      // Receipts carry a timestamp-free fingerprint, so whole bodies compare equal.
      assert.equal(actual.status, expected.status, `${path} ${body.method} ${body.params?.name ?? ""}`);
      assert.equal(actual.text, expected.text, `${path} ${body.method} ${body.params?.name ?? ""}`);
    }
  });
}

test("a JSON-RPC batch still reaches the full server", async () => {
  const batch = [message("2025-06-18", 1, "tools/list"), message("2025-06-18", 2, "ping")];
  const response = await worker.fetch(new Request("https://api.oiyo.net/mcp", { method: "POST", headers: headers("2025-06-18", "tools/list"), body: JSON.stringify(batch) }), env, ctx);
  assert.ok(response.status < 500);
});
