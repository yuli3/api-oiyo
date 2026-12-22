// OIYO 국세청 MCP Worker (nts.oiyo.net). api.oiyo.net 본체와 따로 배포한다:
// 본체는 결정적 계산만 하는데, 이 서버는 국세청 사이트를 실시간으로 조회하고 서울 근처에서 돌아야 한다(wrangler placement).
import { handleNtsMcp, SERVER_NAME, VERSION, INSTRUCTIONS, runSearch, runGet, runNew, runBizStatus, SEARCH_SCHEMA, GET_SCHEMA, NEW_SCHEMA, BIZ_SCHEMA } from "./tools.mjs";
import { NtsUpstreamError } from "./nts-client.mjs";
import { BizStatusError } from "./bizno.mjs";

const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store",
};
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name",
};
const SEARCH_TTL = 3600;

const json = (body, status = 200, extra = {}) => Response.json(body, { status, headers: { ...SECURITY, ...CORS, ...extra } });

// 같은 검색은 1시간 Workers 캐시에서 돌려준다(국세청 서버 부담 줄이기). 사업자 상태조회는 캐시하지 않는다.
export function cachedFetcher(baseFetch, cache, ctx) {
  if (!cache) return baseFetch;
  return async (url, init = {}) => {
    if (init.method !== "POST" || !String(url).startsWith("https://taxlaw.nts.go.kr/")) return baseFetch(url, init);
    const bodyText = String(init.body);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(bodyText));
    const key = new Request(`https://cache.nts.oiyo.net/${[...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")}`);
    const hit = await cache.match(key);
    if (hit) return hit;
    const response = await baseFetch(url, { ...init, body: bodyText });
    if (response.ok) {
      const copy = new Response(await response.clone().arrayBuffer(), {
        status: 200, headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${SEARCH_TTL}` },
      });
      const put = cache.put(key, copy);
      if (ctx?.waitUntil) ctx.waitUntil(put); else await put;
    }
    return response;
  };
}

async function limited(request, env) {
  if (!env.RATE_LIMITER) return false;
  try {
    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const { success } = await env.RATE_LIMITER.limit({ key: ip });
    return !success;
  } catch {
    return false;
  }
}

async function readArgs(request, url) {
  if (request.method === "POST") return request.json();
  const args = {};
  for (const [k, v] of url.searchParams) {
    if (["kinds", "statute_types", "business_numbers"].includes(k)) args[k] = v.split(",").filter(Boolean);
    else if (["page", "per_kind", "days"].includes(k)) args[k] = Number(v);
    else if (k === "include_attachments") args[k] = v !== "false";
    else args[k] = v;
  }
  return args;
}

const REST = {
  "/v1/rulings/search": [SEARCH_SCHEMA, (deps, args) => runSearch(deps.fetcher, args)],
  "/v1/rulings/get": [GET_SCHEMA, (deps, args) => runGet(deps.fetcher, args)],
  "/v1/rulings/new": [NEW_SCHEMA, (deps, args) => runNew(deps.fetcher, args)],
  "/v1/business/status": [BIZ_SCHEMA, (deps, args) => runBizStatus(deps.fetcher, deps.serviceKey, args)],
};

function landing() {
  return json({
    name: SERVER_NAME, version: VERSION, mcp: "https://nts.oiyo.net/mcp",
    about: INSTRUCTIONS.split("\n"),
    tools: ["search_nts_tax_rulings", "get_nts_tax_ruling", "list_new_nts_rulings", "check_kr_business_status"],
    rest: Object.keys(REST), source: "https://github.com/yuli3/api-oiyo/tree/main/nts",
  });
}

export default {
  async fetch(request, env = {}, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...CORS, ...SECURITY } });
    if (url.pathname === "/health") return json({ ok: true, version: VERSION });
    if (url.pathname === "/" && request.method === "GET") return landing();
    if (url.pathname === "/robots.txt") return new Response("User-agent: *\nDisallow: /v1/\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    const cache = typeof caches !== "undefined" ? caches.default : null;
    const deps = { fetcher: cachedFetcher(env.FETCH ?? fetch, cache, ctx), serviceKey: env.DATA_GO_KR_KEY };
    if (url.pathname === "/mcp") {
      if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, { Allow: "POST, OPTIONS" });
      if (await limited(request, env)) return json({ jsonrpc: "2.0", error: { code: -32029, message: "rate_limited" }, id: null }, 429, { "Retry-After": "60" });
      const response = await handleNtsMcp(request, deps);
      const headers = new Headers(response.headers);
      for (const [k, v] of Object.entries({ ...SECURITY, ...CORS })) headers.set(k, v);
      return new Response(response.body, { status: response.status, headers });
    }
    const route = REST[url.pathname];
    if (route) {
      if (!["GET", "POST"].includes(request.method)) return json({ error: "method_not_allowed" }, 405);
      if (await limited(request, env)) return json({ error: "rate_limited" }, 429, { "Retry-After": "60" });
      let raw;
      try { raw = await readArgs(request, url); } catch { return json({ error: "invalid_json" }, 400); }
      const parsed = route[0].safeParse(raw);
      if (!parsed.success) return json({ error: "invalid_arguments", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 400);
      try {
        return json(await route[1](deps, parsed.data));
      } catch (error) {
        if (error instanceof NtsUpstreamError) return json({ error: "nts_unavailable", message: error.message }, 502);
        if (error instanceof BizStatusError) return json({ error: "status_api_unavailable", message: error.message }, 502);
        console.log(JSON.stringify({ path: url.pathname, status: 500 }));
        return json({ error: "internal_error" }, 500);
      }
    }
    return json({ error: "not_found" }, 404);
  },
};
