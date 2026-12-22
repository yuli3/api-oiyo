import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import * as z from "zod";
import {
  KINDS, DEFAULT_KINDS, STATUTE_TYPES, TAX_TYPES, SORTS, NtsUpstreamError,
  searchRulings, getRulingByDocNo, getAttachments, getRulingDetail, NTS_SEARCH_PAGE,
} from "./nts-client.mjs";
import { checkBizNoFormat, formatBizNo, lookupBusinessStatus, BizStatusError, STATUS_API_DOC } from "./bizno.mjs";

export const SERVER_NAME = "oiyo-nts";
export const VERSION = "1.0.0";

export const INSTRUCTIONS = [
  "OIYO 국세청 MCP: 국세청 국세법령정보시스템(taxlaw.nts.go.kr)의 질의회신(예규)·판례·심판례·기본통칙·집행기준·서식·홈택스 상담사례를 찾고, 국세청 사업자등록 상태(휴·폐업, 과세유형)를 조회합니다.",
  "국세청이 운영하는 공식 서버가 아니라 OIYO가 국세청 공개 자료를 찾아 주는 서버입니다. 결과마다 국세청 원문 주소(url)를 붙이니 인용 전에 원문을 확인하세요.",
  "세액 계산은 OIYO Calculations MCP(https://api.oiyo.net/mcp), 법령 조문 원문은 법제처 국가법령정보 MCP(https://www.law.go.kr/lawmcp)와 함께 쓰면 좋습니다.",
  "개별 세무 상담·신고 대리를 하지 않습니다. 결론이 금액이나 가산세에 영향을 주면 관할 세무서(국번 없이 126) 또는 세무 자격사에게 확인하세요.",
].join("\n");

const DISCLAIMER = "국세청 공개 자료를 찾아 보여 줄 뿐 세무 상담이 아닙니다. 해석은 사실관계에 따라 달라지고 이후 바뀌었을 수 있으니 원문(url)과 날짜를 확인하세요.";
const SOURCE = { name: "국세청 국세법령정보시스템", url: NTS_SEARCH_PAGE };

const KIND_ENUM = z.enum(Object.keys(KINDS));
const DATE = z.string().regex(/^\d{4}-?\d{2}-?\d{2}$/, "YYYY-MM-DD");
const kindDescription = Object.entries(KINDS).map(([k, v]) => `${k}=${v.label}`).join(", ");

export const SEARCH_SCHEMA = z.strictObject({
  query: z.string().trim().min(1).max(100).describe("검색어. 쟁점 낱말로 짧게(예: '접대비 한도', '폐업자 세금계산서', '사택 부당행위')"),
  kinds: z.array(KIND_ENUM).min(1).max(7).optional().describe(`찾을 자료 종류. 기본 ruling·court_tribunal·statute. ${kindDescription}`),
  statute_types: z.array(z.enum(Object.keys(STATUTE_TYPES))).max(6).optional().describe("법령 자료를 종류로 좁힐 때(예: ['집행기준'], ['기본통칙'])"),
  tax_type: z.enum(Object.keys(TAX_TYPES)).optional().describe("세목으로 좁히기"),
  date_from: DATE.optional().describe("기간 시작(YYYY-MM-DD)"),
  date_to: DATE.optional().describe("기간 끝(YYYY-MM-DD)"),
  date_base: z.enum(["decision", "registered"]).optional().describe("기간 기준: decision=생산·결정일(기본), registered=국세청 등록일"),
  sort: z.enum(Object.keys(SORTS)).optional().describe("relevance=정확도순(기본), newest=최신 결정순, oldest, newly_registered=국세청 등록 최신순"),
  page: z.number().int().min(1).max(20).optional().describe("쪽 번호(1부터)"),
  per_kind: z.number().int().min(1).max(10).optional().describe("종류마다 가져올 건수(기본 5)"),
});

export const GET_SCHEMA = z.strictObject({
  doc_no: z.string().trim().min(3).max(80).describe("문서번호·사건번호(예: '서면-2021-법령해석법인-1922', '조심-2023-서-9465', '대법원-2020-두-12345')"),
  include_attachments: z.boolean().optional().describe("붙임 파일 목록과 내려받기 주소도 가져오기(기본 true)"),
});

export const NEW_SCHEMA = z.strictObject({
  days: z.number().int().min(1).max(90).optional().describe("최근 며칠 사이 국세청에 새로 등록된 자료(기본 14)"),
  query: z.string().trim().min(1).max(100).optional().describe("좁힐 낱말(없으면 '세금')"),
  tax_type: z.enum(Object.keys(TAX_TYPES)).optional().describe("세목으로 좁히기"),
  kinds: z.array(KIND_ENUM).min(1).max(7).optional().describe("기본 ruling·court_tribunal"),
  per_kind: z.number().int().min(1).max(10).optional(),
});

export const BIZ_SCHEMA = z.strictObject({
  business_numbers: z.array(z.string().trim().min(10).max(14)).min(1).max(100)
    .describe("사업자등록번호 1~100개(하이픈 있어도 됨, 예: '123-45-67890'). 대표자 이름 등 다른 정보는 받지 않습니다."),
});

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

const ok = (structured) => ({ content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, isError: false });
const fail = (structured) => ({ content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, isError: true });

function upstreamFailure(error) {
  if (error instanceof NtsUpstreamError) {
    return fail({ error: "nts_unavailable", message: `${error.message} 잠시 뒤 다시 시도하거나 원문 검색 화면을 여세요.`, searchPage: NTS_SEARCH_PAGE, detail: error.detail });
  }
  if (error instanceof BizStatusError) {
    return fail({ error: error.detail?.code === "not_configured" ? "not_configured" : "status_api_unavailable", message: error.message, source: STATUS_API_DOC });
  }
  throw error;
}

const isoDaysAgo = (days, now) => new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10);

export async function runSearch(fetcher, args) {
  const results = await searchRulings(fetcher, {
    query: args.query, kinds: args.kinds ?? DEFAULT_KINDS, statuteTypes: args.statute_types ?? [],
    taxType: args.tax_type, dateFrom: args.date_from, dateTo: args.date_to, dateBase: args.date_base ?? "decision",
    sort: args.sort ?? "relevance", page: args.page ?? 1, perKind: args.per_kind ?? 5,
  });
  for (const r of Object.values(results)) for (const it of r.items) delete it.attachmentId;
  const total = Object.values(results).reduce((n, r) => n + r.total, 0);
  return {
    query: args.query, total, results,
    hint: total === 0 ? "0건입니다. 낱말을 줄이거나(예: '접대비') 다른 표현(예: '기업업무추진비')으로 다시 찾아 보세요." : undefined,
    source: SOURCE, disclaimer: DISCLAIMER,
  };
}

const REVISION_WARNING = "국세청 「세법해석정비」 기록이 이 해석을 바꾸거나 정리했습니다. 예전 해석을 그대로 인용하지 말고 바뀐 해석(replacedBy)과 날짜를 확인하세요.";

export async function runGet(fetcher, args) {
  const found = await getRulingByDocNo(fetcher, args.doc_no);
  const revisions = found.revisions?.length ? found.revisions : undefined;
  if (!found.found) {
    if (revisions) {
      return {
        found: false, docNo: args.doc_no, revisions, warning: REVISION_WARNING,
        originalUrl: revisions[0].revisedRef?.url,
        message: "검색에 원문은 나오지 않고 정비 기록만 나옵니다. 원문 주소(originalUrl)에서 확인하세요.",
        source: SOURCE, disclaimer: DISCLAIMER,
      };
    }
    return { found: false, docNo: args.doc_no, message: "그 문서번호와 똑같은 자료를 찾지 못했습니다. 아래 후보를 확인하세요.", candidates: found.candidates, source: SOURCE };
  }
  const item = { ...found.item };
  const docId = item.url ? new URL(item.url).searchParams.get("ntstDcmId") : null;
  if (docId && (item.kind === "ruling" || item.kind === "court_tribunal")) {
    try {
      const detail = await getRulingDetail(fetcher, docId);
      if (detail?.fullText && !/붙임과\s*같습니다/.test(detail.fullText)) item.body = detail.fullText;
      if (detail?.similar?.length) item.similar = detail.similar;
      if (!item.attachmentId && detail?.attachmentId) item.attachmentId = detail.attachmentId;
    } catch (error) {
      if (!(error instanceof NtsUpstreamError)) throw error;
      item.detailNote = "상세 본문을 가져오지 못해 검색 결과의 본문(일부일 수 있음)을 보여 줍니다.";
    }
  }
  if (item.attachmentId && args.include_attachments !== false) {
    try {
      item.attachments = await getAttachments(fetcher, item.attachmentId);
    } catch (error) {
      if (!(error instanceof NtsUpstreamError)) throw error;
      item.attachmentNote = "붙임 목록을 가져오지 못했습니다. 원문 주소(url)에서 내려받으세요.";
    }
  }
  delete item.attachmentId;
  return {
    found: true, item, revisions, warning: revisions ? REVISION_WARNING : undefined,
    note: item.kind === "court_tribunal" ? "판결·결정 이유 전문은 붙임(HWP·PDF)에 있습니다." : undefined,
    source: SOURCE, disclaimer: DISCLAIMER,
  };
}

export async function runNew(fetcher, args, now = new Date()) {
  const days = args.days ?? 14;
  const results = await searchRulings(fetcher, {
    query: args.query ?? "세금", kinds: args.kinds ?? ["ruling", "court_tribunal"], taxType: args.tax_type,
    dateFrom: isoDaysAgo(days, now), dateTo: now.toISOString().slice(0, 10), dateBase: "registered",
    sort: "newly_registered", perKind: args.per_kind ?? 10,
  });
  return {
    window: { days, registeredFrom: isoDaysAgo(days, now), registeredTo: now.toISOString().slice(0, 10) },
    results, source: SOURCE, disclaimer: DISCLAIMER,
    note: "국세청에 새로 등록된 날 기준입니다. 결정·회신 날짜(date)는 더 예전일 수 있습니다.",
  };
}

export async function runBizStatus(fetcher, serviceKey, args) {
  const invalid = [];
  const valid = [];
  for (const input of args.business_numbers) {
    const check = checkBizNoFormat(input);
    if (check.ok) valid.push(check.digits);
    else invalid.push({ input, reason: check.reason });
  }
  const unique = [...new Set(valid)];
  if (unique.length && !serviceKey) {
    return {
      statusChecked: false, formatValid: unique.map(formatBizNo), invalid: invalid.length ? invalid : undefined,
      message: "번호 형식(검증번호)만 확인했습니다. 국세청 상태조회는 이 서버에 아직 연결되지 않았습니다. 홈택스 「사업자 상태 조회」에서 바로 확인할 수 있습니다.",
      hometax: "https://hometax.go.kr", source: { name: "국세청 사업자등록 상태조회(공공데이터포털)", url: STATUS_API_DOC },
    };
  }
  const rows = unique.length ? await lookupBusinessStatus(fetcher, serviceKey, unique) : [];
  const counts = rows.reduce((acc, r) => { const k = r.registered ? r.status : "미등록"; acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
  return {
    statusChecked: rows.length > 0, checkedAt: new Date().toISOString(), counts, results: rows,
    invalid: invalid.length ? invalid : undefined,
    source: { name: "국세청 사업자등록 상태조회(공공데이터포털)", url: STATUS_API_DOC },
    note: "국세청 전산의 조회 시점 상태입니다. 거래 직전에 다시 확인하고, 상대 동의 없이 남의 정보를 모으는 용도로 쓰지 마세요.",
  };
}

export function createNtsServer({ fetcher, serviceKey }) {
  const server = new McpServer({ name: SERVER_NAME, version: VERSION }, { instructions: INSTRUCTIONS });
  const wrap = (fn) => async (args) => {
    try { return ok(await fn(args)); } catch (error) { return upstreamFailure(error); }
  };
  server.registerTool("search_nts_tax_rulings", {
    title: "Search NTS tax rulings",
    description: "Searches the Korean National Tax Service law database (국세법령정보시스템) for 질의회신·예규, 판례·심판례, 기본통칙·집행기준, 서식, 홈택스 상담사례. 세법 쟁점·국세청 해석·예규·판례 찾기. Returns document numbers, dates, summaries and the official NTS link for each item. Read-only.",
    inputSchema: SEARCH_SCHEMA,
    annotations: { title: "Search NTS tax rulings", ...READ_ONLY },
  }, wrap((args) => runSearch(fetcher, args)));
  server.registerTool("get_nts_tax_ruling", {
    title: "Get NTS tax ruling",
    description: "Opens one NTS ruling, court or tribunal decision by its document number (문서번호·사건번호), with summary, reply text where published, attachment download links and the official NTS link. 예규·판례 원문 확인, 인용 검증. Read-only.",
    inputSchema: GET_SCHEMA,
    annotations: { title: "Get NTS tax ruling", ...READ_ONLY },
  }, wrap((args) => runGet(fetcher, args)));
  server.registerTool("list_new_nts_rulings", {
    title: "List new NTS rulings",
    description: "Lists rulings and decisions newly registered on the NTS law database in the last N days (최근 새로 올라온 국세청 예규·판례·심판례), optionally by tax type or keyword. Read-only.",
    inputSchema: NEW_SCHEMA,
    annotations: { title: "List new NTS rulings", ...READ_ONLY },
  }, wrap((args) => runNew(fetcher, args)));
  server.registerTool("check_kr_business_status", {
    title: "Check Korea business status",
    description: "Checks up to 100 Korean business registration numbers (사업자등록번호) against the National Tax Service: 계속·휴업·폐업 상태, 폐업일, 과세유형(일반·간이·면세), 세금계산서 발급 여부. 거래처 폐업 확인, 세금계산서 받기 전 확인. Validates the check digit first. Read-only.",
    inputSchema: BIZ_SCHEMA,
    annotations: { title: "Check Korea business status", ...READ_ONLY },
  }, wrap((args) => runBizStatus(fetcher, serviceKey, args)));
  return server;
}

export async function handleNtsMcp(request, deps) {
  const handler = createMcpHandler(() => createNtsServer(deps), {
    responseMode: "auto", maxRequestBodySize: 32768, maxSubscriptions: 0,
  });
  try {
    const response = await handler.fetch(request);
    const body = await response.text();
    return new Response(body || null, { status: response.status, headers: response.headers });
  } finally {
    await handler.close();
  }
}
