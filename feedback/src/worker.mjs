// OIYO 의견 받기 Worker (feedback.oiyo.net, 2026-12-29 세운 "웹사이트도 피드백 중요. 좋아요 싫어요 코멘트 등").
// api.oiyo.net 본체는 저장 없는 계산 전용이라, 사이트 의견을 적는 일은 이 별도 Worker가 D1 oiyo-feedback 에만 한다.
// 받는 것: 사이트(Origin으로 서버가 정함)·경로(검색어 뺌)·언어·좋아요(1)/아쉬워요(-1)·한마디(500자)·쪽 제목·기기 종류.
// 받지 않는 것: IP·이름·연락처·쿠키. IP는 속도 제한(바인딩 메모리)에만 쓰고 적지 않는다.
// 모으고 고르는 일은 맥 Hermes `oiyo-feedback-collect`가 매일 이 표를 읽어 company-brain 피드백 함으로 옮긴다.
import { WIDGET_JS } from "./widget.mjs";

const SECURITY = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };

// *.oiyo.net 과 oiyo.net 만 받는다(다른 사이트가 우리 표를 채우지 못하게). 로컬 개발은 localhost.
export function allowedSite(origin) {
  try {
    const u = new URL(origin);
    const h = u.hostname.toLowerCase();
    if (u.protocol === "https:" && (h === "oiyo.net" || h.endsWith(".oiyo.net"))) return h;
    if ((h === "localhost" || h === "127.0.0.1") && u.protocol === "http:") return h;
  } catch {}
  return "";
}

const corsFor = (origin) => (allowedSite(origin)
  ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" }
  : { Vary: "Origin" });

const json = (body, status, origin) => Response.json(body, { status, headers: { ...SECURITY, ...corsFor(origin), "Cache-Control": "no-store" } });

// 글 정리: 제어문자 빼고, 공백 접고, 길이 자르기. 이메일·전화번호처럼 보이는 것은 가린다(적지 말라고 안내해도 적는 사람이 있어서).
export function cleanText(s, max) {
  return String(s ?? "")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
    .replace(/[^\S\n]+/g, " ").replace(/\n{3,}/g, "\n\n").trim()
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[메일 가림]")
    .replace(/(?:\+?\d[\d\s-]{8,}\d)/g, "[번호 가림]")
    .slice(0, max);
}

export function cleanPath(p) {
  const s = String(p ?? "/").split(/[?#]/)[0].slice(0, 200);
  return s.startsWith("/") ? s : "/";
}

export function parseFeedback(body) {
  if (!body || typeof body !== "object") return { error: "bad_body" };
  if (body.hp) return { spam: true };
  const vote = [1, -1].includes(Number(body.vote)) ? Number(body.vote) : 0;
  const text = cleanText(body.text, 500);
  if (!vote && !text) return { error: "empty" };
  const lang = /^[a-z]{2}$/.test(String(body.lang ?? "")) ? String(body.lang) : "";
  return { vote, text, lang, path: cleanPath(body.path), title: cleanText(body.title, 120) };
}

const deviceOf = (ua) => (/Mobi|Android|iPhone|iPad/i.test(ua ?? "") ? "mobile" : "desktop");

async function limited(env, request) {
  const lim = env?.RATE_LIMITER;
  const ip = request.headers.get("cf-connecting-ip");
  if (!lim || !ip) return false;
  try { const { success } = await lim.limit({ key: `fb:${ip}` }); return success === false; } catch { return false; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") ?? "";
    const m = request.method;

    if (url.pathname === "/widget.js" && (m === "GET" || m === "HEAD")) {
      return new Response(m === "HEAD" ? null : WIDGET_JS, {
        headers: { ...SECURITY, "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" },
      });
    }
    if (url.pathname === "/health") return json({ status: "ok", service: "oiyo-feedback" }, 200, origin);
    if (url.pathname === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain" } });

    if (url.pathname === "/v1/feedback") {
      if (m === "OPTIONS") return new Response(null, { status: 204, headers: corsFor(origin) });
      if (m !== "POST") return json({ error: "method" }, 405, origin);
      const site = allowedSite(origin);
      if (!site) return json({ error: "origin" }, 403, origin);
      if (await limited(env, request)) return json({ error: "slow_down" }, 429, origin);
      const len = Number(request.headers.get("content-length") ?? 0);
      if (len > 4000) return json({ error: "too_big" }, 413, origin);
      let body;
      try { body = JSON.parse((await request.text()).slice(0, 4000)); } catch { return json({ error: "bad_json" }, 400, origin); }
      const fb = parseFeedback(body);
      if (fb.spam) return json({ ok: true }, 200, origin);
      if (fb.error) return json({ error: fb.error }, 400, origin);
      if (!env?.DB) return json({ error: "no_db" }, 503, origin);
      await env.DB.prepare("INSERT INTO site_feedback (at, site, path, lang, vote, text, device, title) VALUES (?,?,?,?,?,?,?,?)")
        .bind(new Date().toISOString(), site, fb.path, fb.lang, fb.vote, fb.text, deviceOf(request.headers.get("User-Agent")), fb.title)
        .run();
      return json({ ok: true }, 200, origin);
    }
    return new Response("Not found", { status: 404, headers: SECURITY });
  },
};
