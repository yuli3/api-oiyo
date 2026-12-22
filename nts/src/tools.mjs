import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import {
  DEFAULT_KINDS, NtsUpstreamError,
  searchRulings, getRulingByDocNo, getAttachments, getRulingDetail, NTS_SEARCH_PAGE,
} from "./nts-client.mjs";
import { NTS_TOOL_DEFS, SEARCH_SCHEMA, GET_SCHEMA, NEW_SCHEMA, BIZ_SCHEMA } from "./tool-defs.mjs";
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

export { SEARCH_SCHEMA, GET_SCHEMA, NEW_SCHEMA, BIZ_SCHEMA };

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
  const run = {
    search_nts_tax_rulings: (args) => runSearch(fetcher, args),
    get_nts_tax_ruling: (args) => runGet(fetcher, args),
    list_new_nts_rulings: (args) => runNew(fetcher, args),
    check_kr_business_status: (args) => runBizStatus(fetcher, serviceKey, args),
  };
  for (const { name, title, description, inputSchema, annotations } of NTS_TOOL_DEFS) {
    server.registerTool(name, { title, description, inputSchema, annotations }, wrap(run[name]));
  }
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
