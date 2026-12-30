// Local comparison only: Node wall/process CPU times are not Workers request CPU times.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { cpus } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import worker from "../src/worker.mjs";
import { TOOLS_SPEC } from "../src/modules/tools-spec.mjs";
import { NTS_TOOL_DEFS } from "../src/modules/nts-bridge.mjs";
import { fixtures } from "./fixtures/mcp-call.mjs";

export function callCases() {
  assert.deepEqual(Object.keys(fixtures).sort(), TOOLS_SPEC.tools.map(t => t.function.name).sort(), "every catalog tool needs a successful fixture");
  const cases = Object.entries(fixtures).map(([name, args]) => ({ name, args, path: "/mcp", scope: "calculation" }));
  cases.push(
    { name: "describe_oiyo_tool", args: { names: ["calculate_severance_pay"] }, path: "/mcp/lite", scope: "gateway" },
    { name: "run_oiyo_tool", args: { name: "convert_units", arguments: fixtures.convert_units }, path: "/mcp/lite", scope: "gateway" },
  );
  const ntsArgs = {
    search_nts_tax_rulings: { query: "가산세" },
    get_nts_tax_ruling: { doc_no: "local-benchmark-document" },
    list_new_nts_rulings: { days: 14, query: "가산세" },
    check_kr_business_status: { business_numbers: ["0000000000"] },
  };
  for (const def of NTS_TOOL_DEFS) {
    def.inputSchema.parse(ntsArgs[def.name]);
    cases.push({ name: def.name, args: ntsArgs[def.name], path: "/mcp/tax", scope: "NTS binding stub only" });
  }
  return cases;
}

// Fixed empty upstream data measures gateway forwarding and receipt work, never the NTS network/Worker.
export const benchmarkEnv = { NTS: { fetch: async () => Response.json({ results: {}, items: [], counts: {}, checkedAt: "2026-12-29T00:00:00Z" }) } };

export function callRequest(row, era) {
  const meta = era === "2026-07-28" ? { _meta: {
    "io.modelcontextprotocol/protocolVersion": era,
    "io.modelcontextprotocol/clientInfo": { name: "local-benchmark", version: "1" },
    "io.modelcontextprotocol/clientCapabilities": {},
  } } : {};
  return new Request(`https://api.oiyo.net${row.path}`, {
    method: "POST", headers: {
      "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": "node",
      "MCP-Protocol-Version": era,
      ...(era === "2026-07-28" ? { "Mcp-Method": "tools/call", "Mcp-Name": row.name } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: row.name, arguments: row.args, ...meta } }),
  });
}

export function successfulReply(status, text, name) {
  assert.equal(status, 200, `${name}: HTTP ${status}: ${text}`);
  const data = text.startsWith("{") ? text : text.split("\n").find(line => line.startsWith("data:"))?.slice(5);
  const body = JSON.parse(data);
  assert.equal(body.error, undefined, `${name}: ${text}`);
  assert.equal(body.result?.isError, false, `${name}: ${text}`);
  return body;
}

export function percentile(values, fraction) {
  assert.ok(values.length > 0);
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
}

export function median(values) {
  assert.ok(values.length > 0);
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export async function benchmark({ samples = 50, warmup = 5, era = "2026-07-28", filter = "" } = {}) {
  assert.ok(Number.isSafeInteger(samples) && samples >= 20, "at least 20 samples for p95");
  assert.ok(Number.isSafeInteger(warmup) && warmup >= 1);
  assert.ok(["2025-06-18", "2026-07-28"].includes(era));
  const cases = callCases().filter(row => !filter || row.name.includes(filter));
  assert.ok(cases.length, "no matching tools");
  const rows = cases.map(row => ({ ...row, wallMs: [], cpuMs: [] }));
  const originalFetch = globalThis.fetch;
  // Any accidental public HTTP lookup must fail instead of silently measuring network latency.
  globalThis.fetch = async () => { throw new Error("network disabled in local benchmark"); };
  try {
    for (let round = -warmup; round < samples; round++) {
      // Rotate the first tool so GC/JIT and background load do not always hit the same catalog edge.
      for (let offset = 0; offset < rows.length; offset++) {
        const row = rows[(offset + (round + warmup) * 131) % rows.length];
        const cpuStart = process.cpuUsage();
        const start = performance.now();
        const response = await worker.fetch(callRequest(row, era), benchmarkEnv);
        const text = await response.text();
        const wallMs = performance.now() - start;
        const cpu = process.cpuUsage(cpuStart);
        successfulReply(response.status, text, row.name);
        const sha256 = createHash("sha256").update(text).digest("hex");
        if (row.sha256) assert.equal(sha256, row.sha256, `${row.name}: response bytes changed between calls`);
        row.sha256 = sha256;
        row.bytes = Buffer.byteLength(text);
        if (round >= 0) {
          row.wallMs.push(wallMs);
          row.cpuMs.push((cpu.user + cpu.system) / 1000);
        }
      }
    }
  } finally { globalThis.fetch = originalFetch; }
  return {
    measuredAt: new Date().toISOString(), version: TOOLS_SPEC.version,
    runtime: { node: process.version, platform: process.platform, arch: process.arch, cpu: cpus()[0]?.model },
    samples, warmup, era, timing: "Request construction through worker.fetch and response.text; imports excluded; validation/hash excluded; no external network, analytics or rate-limit bindings",
    rows: rows.map(row => ({ ...row,
      medianMs: median(row.wallMs), p95Ms: percentile(row.wallMs, 0.95),
      cpuMedianMs: median(row.cpuMs), cpuP95Ms: percentile(row.cpuMs, 0.95),
    })),
  };
}

export function markdown(result) {
  const f = n => n.toFixed(3);
  return `# MCP tools/call 로컬 측정\n\n` +
    `측정: ${result.measuredAt} · 도구 버전 ${result.version} · ${result.runtime.node} ${result.runtime.platform}/${result.runtime.arch} · ${result.runtime.cpu}\n\n` +
    `프로토콜 ${result.era}. 도구마다 준비 ${result.warmup}회 후 ${result.samples}회. 백분위는 가까운 순위(ceil(n×p)), 짝수 표본의 중앙값은 가운데 두 값의 평균. 순차 호출하며 매 회 시작 도구를 바꿉니다.\n\n` +
    `범위: 요청 생성 → Worker 진입점 → MCP 검증·REST 처리 → 응답 본문 읽기. 모듈 로드·검증·해시 계산은 제외. 대표 입력은 scripts/fixtures/mcp-call.mjs와 JSON의 args에 있습니다. 각 응답은 성공과 반복 호출 간 SHA-256 일치를 확인합니다.\n\n` +
    `**로컬 경과 시간과 Node 프로세스 CPU 시간은 Cloudflare 요청 CPU 시간이 아닙니다. 10ms 한도 통과 여부를 판정할 수 없습니다.** CPU에는 Node의 다른 스레드·GC도 포함될 수 있습니다. 모듈 로드·새 격리 공간·최대 입력·모든 모드·프로필별 중복 호출은 이 표로 확인하지 못합니다. 사용량 기록·요청 제한 바인딩은 없습니다. 국세청 4개는 고정 빈 응답 바인딩을 쓰므로 별도 Worker와 실제 조회 비용은 포함하지 않습니다.\n\n` +
    `| 도구 | 경로 | 경과 중앙값 ms | 경과 p95 ms | 프로세스 CPU 중앙값 ms | 프로세스 CPU p95 ms | 응답 바이트 |\n|---|---|---:|---:|---:|---:|---:|\n` +
    [...result.rows].sort((a, b) => b.p95Ms - a.p95Ms).map(row => `| ${row.name} | ${row.path} | ${f(row.medianMs)} | ${f(row.p95Ms)} | ${f(row.cpuMedianMs)} | ${f(row.cpuP95Ms)} | ${row.bytes} |`).join("\n") + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values } = parseArgs({ options: {
    output: { type: "string", default: "docs/benchmarks/mcp-call" }, samples: { type: "string", default: "50" },
    warmup: { type: "string", default: "5" }, era: { type: "string", default: "2026-07-28" }, filter: { type: "string", default: "" },
  } });
  const result = await benchmark({ samples: Number(values.samples), warmup: Number(values.warmup), era: values.era, filter: values.filter });
  await mkdir(resolve(values.output, ".."), { recursive: true });
  await writeFile(`${values.output}.json`, JSON.stringify(result, null, 2) + "\n");
  await writeFile(`${values.output}.md`, markdown(result));
  console.log(`${result.rows.length} tools: ${values.output}.{json,md}`);
}
