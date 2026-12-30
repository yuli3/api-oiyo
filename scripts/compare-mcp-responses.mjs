// Freeze time and upstream I/O so this comparison measures response changes only.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const [mode, first, second] = process.argv.slice(2);
if (mode === "capture") {
  const RealDate = Date;
  globalThis.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : ["2026-12-31T03:00:00.000Z"])); }
    static now() { return new RealDate("2026-12-31T03:00:00.000Z").getTime(); }
  };
  globalThis.fetch = async () => { throw new Error("Unexpected external fetch in response comparison"); };
  const { fixtures } = await import("./fixtures/mcp-call.mjs");
  const { rpc, ntsInputs, success } = await import("../test/helpers/mcp-contract.mjs");
  const { MCP_PROFILES } = await import("../src/modules/mcp-profiles.mjs");
  const inputs = { ...fixtures, ...ntsInputs,
    describe_oiyo_tool: { names: ["calculate_net_salary"] },
    run_oiyo_tool: { name: "calculate_kr_year_end_settlement", arguments: fixtures.calculate_kr_year_end_settlement },
  };
  const paths = ["/mcp", ...Object.values(MCP_PROFILES).map(p => p.paths[0])];
  const seen = new Set(), responses = {};
  for (const path of paths) {
    const { tools } = await rpc(path, "tools/list");
    for (const { name } of tools) {
      if (seen.has(name)) continue;
      seen.add(name);
      assert.ok(Object.hasOwn(inputs, name), `Missing fixture: ${name}`);
      responses[name] = success(await rpc(path, "tools/call", { name, arguments: inputs[name] }));
    }
  }
  const receipts = {};
  for (const profile of Object.values(MCP_PROFILES).filter(p => p.receipts)) {
    for (const name of profile.tools) {
      receipts[`${profile.paths[0]}:${name}`] = success(await rpc(profile.paths[0], "tools/call", { name, arguments: inputs[name] }));
    }
  }
  writeFileSync(first, JSON.stringify({ responses, receipts }, null, 2) + "\n");
  console.log(JSON.stringify({ tools: seen.size, receipts: Object.keys(receipts).length, output: first }));
} else if (mode === "compare") {
  const before = JSON.parse(readFileSync(first, "utf8")), after = JSON.parse(readFileSync(second, "utf8"));
  const changes = [];
  for (const group of ["responses", "receipts"]) {
    assert.deepEqual(Object.keys(before[group]).sort(), Object.keys(after[group]).sort());
    for (const name of Object.keys(before[group])) {
      const a = structuredClone(before[group][name]), b = structuredClone(after[group][name]);
      // Only these two paths may change. All other dates, links, prose and numeric values stay checked.
      for (const path of ["asOf", "receipt.baseDate"]) {
        const parts = path.split("."), key = parts.pop();
        const parent = obj => parts.reduce((v, p) => v?.[p], obj);
        const x = parent(a), y = parent(b);
        if (!isDeepStrictEqual(x?.[key], y?.[key])) changes.push({ group, name, path, before: x?.[key] ?? null, after: y?.[key] ?? null });
        if (x) delete x[key];
        if (y) delete y[key];
      }
      assert.deepEqual(b, a, `${group}:${name}: non-date response changed`);
    }
  }
  console.log(JSON.stringify({ tools: Object.keys(before.responses).length, receipts: Object.keys(before.receipts).length, nonDateDifferences: 0, changes }, null, 2));
} else {
  throw new Error("Usage: node scripts/compare-mcp-responses.mjs capture OUTPUT | compare BEFORE AFTER");
}
