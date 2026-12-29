import test from "node:test";
import assert from "node:assert/strict";
import worker, { allowedSite, cleanText, cleanPath, parseFeedback } from "../src/worker.mjs";
import { WIDGET_JS } from "../src/widget.mjs";

test("only oiyo.net origins are accepted", () => {
  assert.equal(allowedSite("https://tools.oiyo.net"), "tools.oiyo.net");
  assert.equal(allowedSite("https://oiyo.net"), "oiyo.net");
  assert.equal(allowedSite("https://evil-oiyo.net"), "");
  assert.equal(allowedSite("https://oiyo.net.evil.com"), "");
  assert.equal(allowedSite("http://oiyo.net"), "");
  assert.equal(allowedSite(""), "");
});

test("text is cleaned and contact details are masked", () => {
  assert.equal(cleanText("메일 a.b@c.com 로 연락", 500), "메일 [메일 가림] 로 연락");
  assert.equal(cleanText("010-1234-5678 전화", 500), "[번호 가림] 전화");
  assert.equal(cleanText("x".repeat(600), 500).length, 500);
  assert.equal(cleanPath("/ko/tool/?q=secret#a"), "/ko/tool/");
  assert.equal(cleanPath("javascript:x"), "/");
});

test("feedback needs a vote or text; honeypot is spam", () => {
  assert.equal(parseFeedback({}).error, "empty");
  assert.equal(parseFeedback({ vote: 1, hp: "bot" }).spam, true);
  assert.deepEqual(parseFeedback({ vote: "-1", path: "/a?b", lang: "ko" }), { vote: -1, text: "", lang: "ko", path: "/a", title: "" });
  assert.equal(parseFeedback({ vote: 5, text: "좋네요" }).vote, 0);
});

function fakeDb() {
  const rows = [];
  return { rows, prepare: (sql) => ({ bind: (...v) => ({ run: async () => { rows.push({ sql, v }); return {}; } }) }) };
}
const post = (body, origin = "https://tools.oiyo.net") => new Request("https://feedback.oiyo.net/v1/feedback", {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json", "User-Agent": "iPhone" }, body: JSON.stringify(body),
});

test("POST stores one row with site from Origin, never the IP", async () => {
  const DB = fakeDb();
  const r = await worker.fetch(post({ vote: 1, text: "계산 빨라요", path: "/ko/x/?q=1", lang: "ko", title: "T" }), { DB });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://tools.oiyo.net");
  assert.equal(DB.rows.length, 1);
  const [, site, path, lang, vote, text, device, title] = DB.rows[0].v;
  assert.deepEqual([site, path, lang, vote, text, device, title], ["tools.oiyo.net", "/ko/x/", "ko", 1, "계산 빨라요", "mobile", "T"]);
  assert.ok(!/ip/i.test(DB.rows[0].sql));
});

test("foreign origin is refused and nothing is stored", async () => {
  const DB = fakeDb();
  const r = await worker.fetch(post({ vote: 1 }, "https://example.com"), { DB });
  assert.equal(r.status, 403);
  assert.equal(DB.rows.length, 0);
});

test("rate limit answers 429", async () => {
  const DB = fakeDb();
  const req = post({ vote: 1 });
  const env = { DB, RATE_LIMITER: { limit: async () => ({ success: false }) } };
  const r = await worker.fetch(new Request(req, { headers: { ...Object.fromEntries(req.headers), "cf-connecting-ip": "1.2.3.4" } }), env);
  assert.equal(r.status, 429);
  assert.equal(DB.rows.length, 0);
});

test("widget script is served and parses", async () => {
  const r = await worker.fetch(new Request("https://feedback.oiyo.net/widget.js"), {});
  assert.equal(r.status, 200);
  assert.match(r.headers.get("Content-Type"), /javascript/);
  assert.doesNotThrow(() => new Function(WIDGET_JS));
  for (const k of ["prefers-reduced-motion", "oiyo-fb-hide-until", "attachShadow", "aria-label"]) assert.ok(WIDGET_JS.includes(k), k);
});
