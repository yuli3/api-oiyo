import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildSearchParams, parseSearchResponse, plain, normalizeDocNo, searchRulings, getRulingByDocNo, NtsUpstreamError,
} from "../src/nts-client.mjs";
import { checkBizNoFormat, normalizeStatusRow, lookupBusinessStatus } from "../src/bizno.mjs";
import { runBizStatus, runNew, runGet, runSearch } from "../src/tools.mjs";
import worker, { cachedFetcher } from "../src/worker.mjs";

const FIXTURE = new URL("./fixtures/search-sample.json", import.meta.url);
const sample = JSON.parse(readFileSync(FIXTURE, "utf8"));
const fileMeta = JSON.parse(readFileSync(new URL("./fixtures/file-meta.json", import.meta.url), "utf8"));
const detail = JSON.parse(readFileSync(new URL("./fixtures/detail.json", import.meta.url), "utf8"));
const byAction = (init) => {
  const action = new URLSearchParams(String(init.body)).get("actionId");
  return okJson(action === "ACMCMA001MR02" ? fileMeta : action === "ASIQTB002PR01" ? detail : sample);
};

function fakeFetch(handler) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url: String(url), init });
    return handler(String(url), init, calls.length);
  };
  fn.calls = calls;
  return fn;
}
const okJson = (body) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
const paramOf = (init) => JSON.parse(new URLSearchParams(String(init.body)).get("paramData"));

test("검색 파라미터: 기간·세목·정렬이 사이트 형식으로 들어간다", () => {
  const p = buildSearchParams({ query: "가산세", collections: ["question"], page: 2, perKind: 5, sort: "newly_registered", taxCodes: ["306"], dateBase: "registered", dateFrom: "2026-11-01", dateTo: "2026-12-22" });
  assert.equal(p.startCount, 6);
  assert.equal(p.viewCount, "5");
  assert.equal(p.sortField, "FRS_RGT_DTM/DESC");
  assert.equal(p.schDtBase, "FRS_RGT_DTM");
  assert.equal(p.bltnStrtDtm, "20261101000000");
  assert.equal(p.bltnEndDtm, "20261222999999");
  assert.deepEqual(p.ntstTlawClCdList, ["306"]);
});

test("응답 정리: 강조 표시·내부 필드를 걷어내고 원문 주소를 붙인다", () => {
  const parsed = parseSearchResponse(sample);
  const ruling = parsed.ruling.items[0];
  assert.equal(ruling.docNo, "법인22601-1201");
  assert.equal(ruling.date, "1985-04-22");
  assert.ok(!ruling.title.includes("<!HS>"));
  assert.match(ruling.url, /^https:\/\/taxlaw\.nts\.go\.kr\/qt\/USEQTA002P\.do\?ntstDcmId=/);
  assert.ok(parsed.ruling.total > 0);
  const text = JSON.stringify(parsed);
  assert.ok(!text.includes("debugMsg") && !/\b10\.\d+\.\d+\.\d+/.test(text), "내부 검색서버 주소가 새면 안 된다");
});

test("종류별 필드: 홈택스 상담·집행기준·심판례", () => {
  const parsed = parseSearchResponse(sample);
  assert.equal(parsed.hometax_qa.items[0].category, "법인세-손금");
  assert.match(parsed.hometax_qa.items[0].title, /^1회 접대비 한도/);
  assert.equal(parsed.statute.items[0].statuteType, "집행기준");
  assert.equal(parsed.statute.items[0].title, "41-0-1 부당행위계산");
  const tribunal = parsed.court_tribunal.items[0];
  assert.equal(tribunal.docNo, "조심-2016-중-0233");
  assert.equal(tribunal.outcome, "인용");
  assert.equal(tribunal.sourceOrg, "조세심판원");
  assert.equal(tribunal.body, undefined, "붙임 안내 문구는 본문으로 쓰지 않는다");
  assert.equal(tribunal.url, "https://taxlaw.nts.go.kr/pd/USEPDA002P.do?ntstDcmId=000000000000236381");
  assert.equal(parsed.statute.items[0].url, "https://taxlaw.nts.go.kr/st/USESTE001P.do?ntstBscId=100000000000001565&rgtYr=2026&ntstExrBaseSn=2026267");
  assert.equal(parsed.hometax_qa.items[0].url, "https://taxlaw.nts.go.kr/is/USEISA004P.do?reqStdId=1453");
  assert.match(parsed.old_ruling.items[0].url, /^https:\/\/taxlaw\.nts\.go\.kr\/el\/USEELA002P\.do\?ntstPlcnBkId=511100000000000003/);
  const rev = parsed.ruling.items.find((it) => it.revision);
  assert.equal(rev.url, undefined, "정비 기록은 상세 화면이 안 열리니 주소를 주지 않는다");
});

test("세법해석정비: 문서번호로 열면 바뀐 해석 경고와 원문 주소를 준다", async () => {
  const f = fakeFetch(() => okJson(sample));
  const out = await runGet(f, { doc_no: "서면-2021-법령해석법인-1922" });
  assert.equal(out.found, false);
  assert.match(out.warning, /세법해석정비/);
  assert.equal(out.revisions[0].replacedBy.docNo, "기획재정부 조세정책과-1837");
  assert.equal(out.originalUrl, "https://taxlaw.nts.go.kr/qt/USEQTA002P.do?ntstDcmId=010000000000514814");
});

test("문서번호로 열면 붙임 내려받기 주소를 붙인다", async () => {
  const f = fakeFetch((url, init) => byAction(init));
  const out = await runGet(f, { doc_no: "법인22601-1201" });
  assert.deepEqual(paramOf(f.calls[1].init), { dcmDVO: { ntstDcmId: "010000000000094680" } });
  assert.match(out.item.body, /\(전문\)$/, "상세 본문 전체로 바꾼다");
  assert.equal(out.item.similar[0].docNo, "법인22601-1300");
  assert.ok(!JSON.stringify(out).includes("inptOptrMemNo") && !JSON.stringify(out).includes("ZZZZZZZ"));
  assert.equal(out.found, true);
  assert.equal(out.item.attachments[0].downloadUrl, "https://taxlaw.nts.go.kr/downloadFile.do?fleId=100000000001335820&fleSn=1585383");
  assert.equal(out.item.attachments[0].format, "hwp");
  assert.equal(out.item.attachmentId, undefined);
  assert.match(out.item.body, /손금에 산입하는 것임/);
});

test("검색 결과에는 내부 붙임 ID를 싣지 않는다", async () => {
  const out = await runSearch(fakeFetch(() => okJson(sample)), { query: "접대비 한도" });
  assert.ok(!JSON.stringify(out).includes("attachmentId"));
});

test("plain: 태그·엔티티·강조 제거", () => {
  assert.equal(plain("<!HS>접대비<!HE> &amp; <b>한도</b>"), "접대비 & 한도");
  assert.equal(plain(""), null);
});

test("응답 모양이 다르면 추측하지 않고 멈춘다", () => {
  assert.throws(() => parseSearchResponse({ status: "FAIL" }), NtsUpstreamError);
});

test("법령 종류를 거르면 법령만 따로 한 번 더 묻는다", async () => {
  const f = fakeFetch(() => okJson(sample));
  await searchRulings(f, { query: "부당행위계산", kinds: ["ruling"], statuteTypes: ["집행기준"] });
  assert.equal(f.calls.length, 2);
  assert.deepEqual(paramOf(f.calls[0].init).mainIdCtl, ["BM001_05"]);
  assert.equal(paramOf(f.calls[0].init).collection, "statute");
  assert.deepEqual(paramOf(f.calls[1].init).mainIdCtl, []);
  assert.equal(f.calls[0].init.headers["User-Agent"].startsWith("OIYO-NTS-MCP"), true);
});

test("문서번호: 표기 차이를 흡수해 정확히 맞는 것을 고른다", async () => {
  assert.equal(normalizeDocNo("서울고법 2022-누-45199"), normalizeDocNo("서울고등법원-2022-누-45199"));
  const f = fakeFetch(() => okJson(sample));
  const got = await getRulingByDocNo(f, " 사전-2020-법규소득-0419 ");
  assert.equal(got.found, true);
  assert.equal(got.item.docNo, "사전-2020-법규소득-0419");
});

test("사업자번호 검증번호", () => {
  assert.equal(checkBizNoFormat("220-81-62517").ok, true);
  assert.equal(checkBizNoFormat("220-81-62518").ok, false);
  assert.equal(checkBizNoFormat("12345").ok, false);
});

test("상태조회 응답 정리와 할 일 안내", () => {
  const closed = normalizeStatusRow({ b_no: "2208162517", b_stt: "폐업자", b_stt_cd: "03", tax_type: "부가가치세 일반과세자", tax_type_cd: "01", end_dt: "20260630", utcc_yn: "N", tax_type_change_dt: "", invoice_apply_dt: "", rbf_tax_type: "", rbf_tax_type_cd: "" });
  assert.equal(closed.businessNumber, "220-81-62517");
  assert.equal(closed.closedDate, "2026-06-30");
  assert.match(closed.advice, /폐업/);
  const unknown = normalizeStatusRow({ b_no: "2208162517", b_stt: "", b_stt_cd: "", tax_type: "국세청에 등록되지 않은 사업자등록번호입니다.", tax_type_cd: "" });
  assert.equal(unknown.registered, false);
  assert.match(unknown.message, /등록되지/);
  const simple = normalizeStatusRow({ b_no: "2208162517", b_stt: "계속사업자", b_stt_cd: "01", tax_type: "부가가치세 간이과세자", tax_type_cd: "02" });
  assert.match(simple.advice, /세금계산서를 발급하지 않는/);
});

test("상태조회: 잘못된 번호는 API를 부르지 않고, 키가 없으면 형식 검사만 한다", async () => {
  const f = fakeFetch(() => { throw new Error("불리면 안 됨"); });
  const onlyBad = await runBizStatus(f, "key", { business_numbers: ["220-81-62518"] });
  assert.equal(onlyBad.invalid.length, 1);
  assert.equal(f.calls.length, 0);
  const noKey = await runBizStatus(f, undefined, { business_numbers: ["220-81-62517"] });
  assert.equal(noKey.statusChecked, false);
  assert.deepEqual(noKey.formatValid, ["220-81-62517"]);
});

test("상태조회: 키가 URL에만 실리고 본문에는 번호만 간다", async () => {
  const f = fakeFetch(() => okJson({ request_cnt: 1, match_cnt: 1, status_code: "OK", data: [{ b_no: "2208162517", b_stt: "계속사업자", b_stt_cd: "01", tax_type: "부가가치세 일반과세자", tax_type_cd: "01", end_dt: "" }] }));
  const out = await runBizStatus(f, "SECRET", { business_numbers: ["220-81-62517", "2208162517"] });
  assert.equal(out.results.length, 1, "중복 번호는 한 번만");
  assert.deepEqual(JSON.parse(f.calls[0].init.body), { b_no: ["2208162517"] });
  assert.ok(!JSON.stringify(out).includes("SECRET"));
  const bad = fakeFetch(() => new Response(JSON.stringify({ status_code: "ERR" }), { status: 401 }));
  await assert.rejects(() => lookupBusinessStatus(bad, "k", ["2208162517"]));
});

test("새 예규 목록은 등록일 기준 기간으로 묻는다", async () => {
  const f = fakeFetch(() => okJson(sample));
  const out = await runNew(f, { days: 7 }, new Date("2026-12-22T00:00:00Z"));
  const p = paramOf(f.calls[0].init);
  assert.equal(p.schDtBase, "FRS_RGT_DTM");
  assert.equal(p.bltnStrtDtm, "20261215000000");
  assert.equal(out.window.registeredFrom, "2026-12-15");
});

test("캐시: 같은 검색은 국세청을 한 번만 부른다", async () => {
  const store = new Map();
  const cache = { match: async (k) => store.get(k.url)?.clone(), put: async (k, v) => { store.set(k.url, v); } };
  const base = fakeFetch(() => okJson(sample));
  const f = cachedFetcher(base, cache, null);
  const init = { method: "POST", body: new URLSearchParams({ actionId: "ASEISA001MR01", paramData: "{}" }), headers: {} };
  await (await f("https://taxlaw.nts.go.kr/action.do", init)).json();
  const again = await (await f("https://taxlaw.nts.go.kr/action.do", { ...init, body: new URLSearchParams({ actionId: "ASEISA001MR01", paramData: "{}" }) })).json();
  assert.equal(base.calls.length, 1);
  assert.ok(again.data);
});

async function rpc(method, params, env) {
  const request = new Request("https://nts.oiyo.net/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-06-18" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const response = await worker.fetch(request, env, null);
  const text = await response.text();
  const line = text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data:")).slice(5);
  return { status: response.status, body: JSON.parse(line) };
}

test("MCP: 도구 4개를 알리고 검색을 실행한다", async () => {
  const env = { FETCH: fakeFetch(() => okJson(sample)) };
  const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } }, env);
  assert.match(init.body.result.instructions, /국세청/);
  const list = await rpc("tools/list", {}, env);
  assert.deepEqual(list.body.result.tools.map((t) => t.name).sort(), ["check_kr_business_status", "get_nts_tax_ruling", "list_new_nts_rulings", "search_nts_tax_rulings"]);
  for (const t of list.body.result.tools) assert.equal(t.annotations.readOnlyHint, true);
  const call = await rpc("tools/call", { name: "search_nts_tax_rulings", arguments: { query: "접대비 한도" } }, env);
  assert.equal(call.body.result.isError, false);
  assert.ok(call.body.result.structuredContent.total > 0);
});

test("MCP: 국세청이 오류면 isError와 원문 검색 주소를 준다", async () => {
  const env = { FETCH: fakeFetch(() => new Response("bad", { status: 503 })) };
  const call = await rpc("tools/call", { name: "search_nts_tax_rulings", arguments: { query: "가산세" } }, env);
  assert.equal(call.body.result.isError, true);
  assert.equal(call.body.result.structuredContent.error, "nts_unavailable");
});

test("REST: 입력 검사와 검색", async () => {
  const env = { FETCH: fakeFetch(() => okJson(sample)) };
  const bad = await worker.fetch(new Request("https://nts.oiyo.net/v1/rulings/search?query="), env, null);
  assert.equal(bad.status, 400);
  const good = await worker.fetch(new Request("https://nts.oiyo.net/v1/rulings/search?query=%EA%B0%80%EC%82%B0%EC%84%B8&kinds=ruling"), env, null);
  assert.equal(good.status, 200);
  const health = await worker.fetch(new Request("https://nts.oiyo.net/health"), env, null);
  assert.equal((await health.json()).ok, true);
});

test("registry/oiyo-nts/server.json은 서버 이름·버전·주소와 맞는다", async () => {
  const { SERVER_NAME, VERSION } = await import("../src/tools.mjs");
  const server = JSON.parse(readFileSync(new URL("../../registry/oiyo-nts/server.json", import.meta.url), "utf8"));
  assert.equal(server.name, `io.github.yuli3/${SERVER_NAME}`);
  assert.equal(server.version, VERSION, "nts VERSION을 올리면 server.json도 같이 올린다");
  assert.ok(server.description.length <= 100);
  assert.equal(server.remotes[0].url, "https://nts.oiyo.net/mcp");
});
