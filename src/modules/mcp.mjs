import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import * as z from "zod";
import { TOOLS_SPEC, TOOL_ENDPOINTS } from "./tools-spec.mjs";
import { mcpMedium, sourcePageUrl } from "./source-pages.mjs";
import { MCP_PROFILES } from "./mcp-profiles.mjs";
import { NTS_TOOL_DEFS } from "./nts-bridge.mjs";
import { NO_RECEIPT, calculationReceipt, ntsReceipt } from "./receipt.mjs";
import * as TOOLS_LIST from "./mcp-tools-list.generated.mjs";

// 2026-11-12 세운 승인: Glama health checks send Origin https://glama.ai; allow exactly that origin.
const ALLOWED_ORIGINS = new Set([
  "https://api.oiyo.net", "https://oiyo.net", "https://tools.oiyo.net",
  "https://glama.ai",
]);

// 2026-11-15: business tools take arrays of objects, so the converter is recursive. Objects with
// properties are strict (unknown keys refused); an object without properties (a decision tree) is
// passed through and checked by the REST validator, which is the same code path as public REST.
function propertySchema(property) {
  let schema;
  if (property.enum) schema = z.union(property.enum.map(value => z.literal(value)));
  else if (property.type === "boolean") schema = z.boolean();
  else if (property.type === "integer") schema = z.number().int().safe();
  else if (property.type === "number") schema = z.number().finite();
  else if (property.type === "string") {
    schema = z.string().max(property.maxLength ?? 200);
    if (property.pattern) schema = schema.regex(new RegExp(property.pattern));
  } else if (property.type === "array") {
    schema = z.array(propertySchema(property.items));
    if (property.minItems !== undefined) schema = schema.min(property.minItems);
    if (property.maxItems !== undefined) schema = schema.max(property.maxItems);
  } else if (property.type === "object" && property.properties) schema = inputSchema(property);
  else if (property.type === "object") schema = z.record(z.string(), z.unknown());
  else throw new Error("Unsupported tool schema type");
  if (!property.enum && (property.type === "number" || property.type === "integer")) {
    if (property.minimum !== undefined) schema = schema.min(property.minimum);
    if (property.maximum !== undefined) schema = schema.max(property.maximum);
  }
  if (property.description) schema = schema.describe(property.description);
  return schema;
}

// 2026-12-27: 전체 목록(/mcp, 도구 400여 개)은 요청마다 zod 스키마를 새로 만들어 initialize·도구 호출 한 번에도
// 70ms쯤 CPU를 썼어요(묶음 경로는 5~9ms). 「OIYO Calculations」 커넥터만 가끔 503이 나던 원인으로 보여요.
// 도구 정의는 고정이고 zod 스키마는 바뀌지 않으니 격리 공간(isolate)마다 한 번만 만들어 다시 써요.
const SCHEMA_CACHE = new WeakMap();
function inputSchema(parameters) {
  let cached = SCHEMA_CACHE.get(parameters);
  if (!cached) SCHEMA_CACHE.set(parameters, (cached = buildInputSchema(parameters)));
  return cached;
}
function buildInputSchema(parameters) {
  const required = new Set(parameters.required || []);
  const shape = {};
  for (const [name, property] of Object.entries(parameters.properties)) {
    const schema = propertySchema(property);
    shape[name] = required.has(name) ? schema : schema.optional();
  }
  return z.strictObject(shape);
}

// 2026-11-25 (RT-02): the Claude connector directory reads annotations.title as the listing name.
const TITLE_WORDS = {
  kr: "Korea", jp: "Japan", uk: "UK", us: "US", fr: "France", es: "Spain", de: "Germany", cn: "China",
  tw: "Taiwan", sg: "Singapore", ca: "Canada", au: "Australia", world: "World",
  vat: "VAT", gst: "GST", dcf: "DCF", cagr: "CAGR", swot: "SWOT", bcg: "BCG", hug: "HUG", mcp: "MCP", ai: "AI",
};
export function toolTitle(name) {
  const words = name.split("_").map(word => TITLE_WORDS[word] ?? word);
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  return words.join(" ");
}

const TOOLS_BY_NAME = new Map(TOOLS_SPEC.tools.map(({ function: tool }) => [tool.name, tool]));
const TOOL_NAME = z.string().max(80).regex(/^[a-z0-9_]+$/);
const unknownTool = (name) => ({
  content: [{ type: "text", text: JSON.stringify({ error: "unknown_tool", name, hint: "Call find_oiyo_tools with the question to get valid tool names." }) }],
  structuredContent: { error: "unknown_tool", name }, isError: true,
});
const GATEWAY_ANNOTATIONS = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

// 2026-12-21: /mcp/lite gateway (see mcp-profiles.mjs). Arguments are checked with the exact schema the
// full server registers, so a call through run_oiyo_tool can never accept what /mcp would refuse.
function registerGateway(server, runTool, wanted) {
  if (wanted("describe_oiyo_tool")) server.registerTool("describe_oiyo_tool", {
    title: "Describe OIYO tool",
    description: "Returns the full description and JSON input schema of up to 5 OIYO tools by exact name (names come from find_oiyo_tools). Read this before run_oiyo_tool. No calculation.",
    inputSchema: z.strictObject({ names: z.array(TOOL_NAME).min(1).max(5).describe("Exact tool names, e.g. ['calculate_severance_pay']") }),
    annotations: { title: "Describe OIYO tool", ...GATEWAY_ANNOTATIONS },
  }, async ({ names }) => {
    const tools = names.map((name) => {
      const tool = TOOLS_BY_NAME.get(name);
      return tool ? { name, description: tool.description, inputSchema: tool.parameters } : { name, error: "unknown_tool" };
    });
    const structured = { tools };
    return { content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, isError: tools.every((t) => t.error) };
  });
  if (wanted("run_oiyo_tool")) server.registerTool("run_oiyo_tool", {
    title: "Run OIYO tool",
    description: "Runs one OIYO calculation tool by exact name with its arguments (schema from describe_oiyo_tool). Same formulas, validation and result as calling that tool on the full OIYO MCP server. Read-only, deterministic, no LLM.",
    inputSchema: z.strictObject({
      name: TOOL_NAME.describe("Exact tool name from find_oiyo_tools"),
      arguments: z.record(z.string(), z.unknown()).describe("The tool's own arguments as an object"),
    }),
    annotations: { title: "Run OIYO tool", ...GATEWAY_ANNOTATIONS },
  }, async ({ name, arguments: args }) => {
    const tool = TOOLS_BY_NAME.get(name);
    if (!tool) return unknownTool(name);
    const parsed = inputSchema(tool.parameters).safeParse(args);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
      return { content: [{ type: "text", text: JSON.stringify({ error: "invalid_arguments", name, issues }) }], structuredContent: { error: "invalid_arguments", name, issues }, isError: true };
    }
    return runTool(tool, parsed.data);
  });
}

// 2026-12-23: the four NTS tools of a profile with nts: true. The bridge returns the NTS Worker's REST
// response untouched; only the receipt is added.
function registerNtsTools(server, callNtsTool, wanted) {
  for (const { name, title, description, inputSchema: schema, annotations } of NTS_TOOL_DEFS) {
    if (!wanted(name)) continue;
    server.registerTool(name, { title, description, inputSchema: schema, annotations }, async (args) => {
      const response = await callNtsTool(name, args);
      const result = await response.json().catch(() => ({ error: "nts_unavailable" }));
      const structured = response.ok ? { ...result, receipt: ntsReceipt(name, args, result) } : result;
      return { content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, isError: !response.ok };
    });
  }
}

// 2026-12-28: `only` picks which tools get registered. undefined = every tool of the profile (the list
// builder and the fallback path). null = none: initialize, ping and the cached tools/list need no tool
// objects. A name = that one tool, for tools/call. Registering 438 tools per request cost the most CPU on
// a cold isolate (Workers Free allows 10ms per request; Glama saw Error 1102).
export function createCalculationServer(dispatch, medium = "unknown", profileName = null, callNtsTool = null, only = undefined) {
  const profile = profileName ? MCP_PROFILES[profileName] : null;
  if (profileName && !profile) throw new Error("Unknown MCP profile");
  const allowed = profile ? new Set(profile.tools) : null;
  const wanted = only === undefined ? () => true : (name) => name === only;
  const server = new McpServer({ name: profile ? profile.serverName : "oiyo-calculations", version: TOOLS_SPEC.version },
    profile?.instructions ? { instructions: profile.instructions } : undefined);
  // The SDK installs tools/list and tools/call (and the tools capability) on the first registerTool.
  // Register and remove a placeholder so a server with no wanted tool answers exactly like the full one
  // (same capabilities, "Tool X not found" for a name outside the profile).
  server.registerTool("oiyo_placeholder", { description: "placeholder" }, () => ({ content: [] })).remove();
  const runTool = async (tool, args) => {
    const endpoint = TOOL_ENDPOINTS[tool.name];
    // 2026-10-25: route through the in-process REST dispatcher, never public HTTP,
    // so MCP cannot acquire a second formula or send birth/financial inputs elsewhere.
    const url = new URL(endpoint.path, "https://api.oiyo.net");
    const options = { method: endpoint.method || "GET" };
    if (options.method === "POST") {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(args);
    } else {
      for (const [key, value] of Object.entries(args)) url.searchParams.set(key, String(value));
    }
    const response = await dispatch(new Request(url, options));
    const result = await response.json();
    if (!response.ok) {
      return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result, isError: true };
    }
    // Additive field only: every REST field stays byte-for-byte the same (see test/mcp.test.mjs).
    const sourcePage = sourcePageUrl(tool.name, medium);
    const receipt = profile?.receipts && !NO_RECEIPT.has(tool.name) ? { receipt: calculationReceipt(tool.name, args, result, TOOLS_SPEC.version) } : {};
    const structured = { ...result, sourcePage, ...receipt };
    return {
      content: [
        { type: "text", text: JSON.stringify(structured) },
        { type: "text", text: `Interactive calculator (Korean, OIYO): ${sourcePage}` },
      ],
      structuredContent: structured, isError: false,
    };
  };
  for (const { function: tool } of TOOLS_SPEC.tools) {
    if (allowed && !allowed.has(tool.name)) continue;
    if (!TOOL_ENDPOINTS[tool.name]) throw new Error("Tool endpoint missing");
    if (!wanted(tool.name)) continue;
    server.registerTool(tool.name, {
      title: toolTitle(tool.name), description: (profile?.descriptionPrefix ?? "") + tool.description,
      inputSchema: inputSchema(tool.parameters),
      annotations: { title: toolTitle(tool.name), readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, (args) => runTool(tool, args));
  }
  if (profile?.gateway) registerGateway(server, runTool, wanted);
  if (profile?.nts) registerNtsTools(server, callNtsTool, wanted);
  return server;
}

// 2026-12-28: tools/list answers from mcp-tools-list.generated.mjs (scripts/build-mcp-tools-list.mjs), built
// from this same createCalculationServer before deploy. Turning 438 zod schemas into JSON Schema took
// ~90ms per tools/list. The SDK still handles the request (protocol version, framing, errors) for an
// empty list; the empty array in its answer is then swapped for the prebuilt one. If the generated file
// is older than TOOLS_SPEC.version, the full server answers instead (slow but never wrong); a test fails
// in CI first.
const LIST_MARKER = '"tools":[]';
const listCache = new Map();
export function cachedToolsJson(profileName) {
  if (TOOLS_LIST.version !== TOOLS_SPEC.version) return null;
  const key = profileName ?? "default";
  let json = listCache.get(key);
  if (json === undefined) {
    const indexes = TOOLS_LIST.profiles[key];
    json = indexes ? `[${indexes.map((i) => TOOLS_LIST.entries[i]).join(",")}]` : null;
    listCache.set(key, json);
  }
  return json;
}

// Which tools a request needs: undefined = all (a batch may hold tools/list or any call), null = none
// (initialize, ping, notifications, bad JSON or an oversized body that the SDK refuses anyway), a name =
// that tool only. A name outside the profile registers nothing and gets the SDK's usual "not found".
function peekMessage(text) {
  if (text.length > 32768) return { method: null };
  let message;
  try { message = JSON.parse(text); } catch { return { method: null }; }
  if (Array.isArray(message)) return null;
  if (!message || typeof message !== "object" || typeof message.method !== "string") return { method: null };
  return { method: message.method, name: typeof message.params?.name === "string" ? message.params.name : "", cursor: message.params?.cursor };
}

export async function handleMcp(request, dispatch, profileName = null, callNtsTool = null) {
  const headers = {
    "Cache-Control": "no-store", "X-Robots-Tag": "noindex",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name",
    Vary: "Origin",
  };
  const origin = request.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return Response.json({ error: "origin_not_allowed" }, { status: 403, headers });
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return Response.json({ error: "method_not_allowed" }, { status: 405, headers: { ...headers, Allow: "POST, OPTIONS" } });
  // No server subscriptions, persistence, or shared session state in this gateway.
  const medium = mcpMedium(request);
  const text = await request.text();
  const message = peekMessage(text);
  const toolsJson = message?.method === "tools/list" && message.cursor === undefined ? cachedToolsJson(profileName) : null;
  const only = !message ? undefined
    : message.method === "tools/call" ? message.name
      : message.method === "tools/list" && !toolsJson ? undefined : null;
  const run = async (only, emptyList) => {
    const handler = createMcpHandler(() => {
      const server = createCalculationServer(dispatch, medium, profileName, callNtsTool, only);
      if (emptyList) server.server.setRequestHandler("tools/list", () => ({ tools: [] }));
      return server;
    }, { responseMode: "auto", maxRequestBodySize: 32768, maxSubscriptions: 0 });
    try {
      const response = await handler.fetch(new Request(request.url, { method: request.method, headers: request.headers, body: text }));
      // SDK-owned output is bounded by our fixed catalog and deterministic calculations.
      // Materialize before closing the request-scoped legacy transport (SSE compatibility).
      return { response, body: await response.text() };
    } finally {
      await handler.close();
    }
  };
  let { response, body } = await run(only, Boolean(toolsJson));
  if (toolsJson && response.ok) {
    const at = body.indexOf(LIST_MARKER);
    if (at !== -1 && at === body.lastIndexOf(LIST_MARKER)) body = body.slice(0, at) + '"tools":' + toolsJson + body.slice(at + LIST_MARKER.length);
    else ({ response, body } = await run(undefined, false));
  }
  const merged = new Headers(response.headers);
  merged.delete("Content-Length");
  for (const [key, value] of Object.entries(headers)) merged.set(key, value);
  return new Response(body || null, { status: response.status, headers: merged });
}
