import test from "node:test";
import assert from "node:assert/strict";
import { callCases, callRequest, successfulReply, percentile, median, benchmark, markdown } from "../scripts/benchmark-mcp-call.mjs";
import { TOOLS_SPEC } from "../src/modules/tools-spec.mjs";
import { NTS_TOOL_DEFS } from "../src/modules/nts-bridge.mjs";

// A missing fixture must fail the measurement, rather than silently shrinking the catalog.
test("benchmark covers the full calculation catalog and the six profile-only tools", () => {
  const cases = callCases();
  assert.equal(new Set(cases.map(row => row.name)).size, cases.length);
  assert.deepEqual(cases.filter(row => row.path === "/mcp").map(row => row.name).sort(), TOOLS_SPEC.tools.map(t => t.function.name).sort());
  assert.deepEqual(cases.filter(row => row.path === "/mcp/tax").map(row => row.name).sort(), NTS_TOOL_DEFS.map(t => t.name).sort());
  assert.equal(cases.length, TOOLS_SPEC.tools.length + 6);
});

test("nearest-rank p95 selects the slowest five percent boundary without mutating samples", () => {
  const values = Array.from({ length: 20 }, (_, i) => 20 - i);
  assert.equal(median(values), 10.5);
  assert.equal(median([7, 1, 3]), 3);
  assert.equal(percentile(values, 0.95), 19);
  assert.equal(values[0], 20);
  assert.throws(() => percentile([], 0.95));
});

test("measurement refuses HTTP, JSON-RPC and tool errors and accepts JSON or legacy SSE success", () => {
  const text = JSON.stringify({ jsonrpc: "2.0", id: 1, result: { isError: false, content: [] } });
  assert.deepEqual(successfulReply(200, text, "tool"), successfulReply(200, `event: message\ndata: ${text}\n\n`, "tool"));
  assert.throws(() => successfulReply(503, text, "tool"));
  assert.throws(() => successfulReply(200, '{"error":{"code":-32602}}', "tool"));
  assert.throws(() => successfulReply(200, '{"result":{"isError":true}}', "tool"));
});

for (const era of ["2025-06-18", "2026-07-28"]) {
  test(`benchmark measures successful complete calls (${era}), excludes warmups and restores fetch`, async () => {
    const originalFetch = globalThis.fetch;
    const request = callRequest(callCases().find(row => row.name === "convert_units"), era);
    assert.equal(request.headers.get("MCP-Protocol-Version"), era);
    const result = await benchmark({ samples: 20, warmup: 2, era, filter: "convert_units" });
    assert.equal(globalThis.fetch, originalFetch);
    assert.equal(result.rows.length, 1);
    const row = result.rows[0];
    assert.equal(row.wallMs.length, 20);
    assert.equal(row.cpuMs.length, 20);
    assert.ok(row.wallMs.every(n => n > 0));
    assert.match(row.sha256, /^[a-f0-9]{64}$/);
    assert.equal(row.p95Ms, percentile(row.wallMs, 0.95));
    assert.match(markdown(result), /convert_units/);
    assert.match(markdown(result), /Cloudflare/);
    await assert.rejects(benchmark({ samples: 1 }));
  });
}
