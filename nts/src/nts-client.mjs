// 국세청 국세법령정보시스템(taxlaw.nts.go.kr) 조회 클라이언트.
// 사이트 검색 화면이 쓰는 공개 조회 액션(action.do, actionId ASEISA001MR01)만 부르고, 쓰기 액션은 부르지 않는다.
// 요청 모양은 taxwoong/nts-tax-mcp(MIT)의 2026-12-08 실측 기록을 참고했다. 사이트가 바뀌면 조용히 깨질 수 있어
// 응답 모양이 다르면 NtsUpstreamError로 멈추고, 추측한 결과를 돌려주지 않는다.

export const NTS_BASE = "https://taxlaw.nts.go.kr";
export const NTS_SEARCH_PAGE = `${NTS_BASE}/qt/USEQTA001M.do?ntstDcmClCd=01`;
const ACTION_URL = `${NTS_BASE}/action.do`;
const SEARCH_ACTION = "ASEISA001MR01";
const FILE_META_ACTION = "ACMCMA001MR02";
export const USER_AGENT = "OIYO-NTS-MCP/1.0 (+https://api.oiyo.net/nts)";

// 우리 쪽 이름 → 사이트 컬렉션 코드. 이름은 영어로 고정하고 설명은 도구 스키마에서 한국어로 준다.
export const KINDS = {
  ruling: { collection: "question", label: "질의회신(예규·해석)" },
  court_tribunal: { collection: "precedent", label: "판례·심판례·심사례" },
  statute: { collection: "statute", label: "법령·기본통칙·집행기준·훈령·고시·조세조약" },
  form: { collection: "appendForm", label: "서식" },
  hometax_qa: { collection: "hometaxCnslThan", label: "홈택스 상담사례" },
  international: { collection: "intEpn", label: "국제조세 해석" },
  old_ruling: { collection: "formerLibrary", label: "옛 해석 자료실" },
};
const KIND_BY_COLLECTION = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [v.collection, k]));
export const DEFAULT_KINDS = ["ruling", "court_tribunal", "statute"];

// 법령 컬렉션 안의 종류(서버측 mainIdCtl 필터).
export const STATUTE_TYPES = {
  "법령": "LBM001_999",
  "기본통칙": "BM001_04",
  "집행기준": "BM001_05",
  "훈령": "BM021_03",
  "고시": "BM021_01",
  "조세조약": "BL027_00",
};

// 검색 화면 select[name=tlawClCd] 세목 코드.
export const TAX_TYPES = {
  "국세기본": "301", "국세징수": "302", "법인세": "303", "종합소득세": "305", "부가가치세": "306",
  "양도소득세": "307", "상속증여세": "308", "조세특례": "309", "국제조세": "310", "종합부동산세": "311",
  "원천세": "312", "소비세": "313", "주세": "314", "교육세": "315",
};

export const SORTS = {
  relevance: "SCORE/DESC",
  newest: "DCM_RGT_DTM/DESC",
  oldest: "DCM_RGT_DTM/ASC",
  newly_registered: "FRS_RGT_DTM/DESC",
};
export const DATE_BASES = { decision: "DCM_RGT_DTM", registered: "FRS_RGT_DTM" };

const ORG_CODES = { "01": "국세청", "02": "기획재정부", "03": "법제처", "04": "조세심판원" };

export class NtsUpstreamError extends Error {
  constructor(message, detail = {}) {
    super(message);
    this.name = "NtsUpstreamError";
    this.detail = detail;
  }
}

const compactDate = (value) => (value ? String(value).replace(/\D/g, "") : "");

export function buildSearchParams({
  query, collections, page = 1, perKind = 5, sort = "relevance", taxCodes = [], dateBase = "decision",
  mainIds = [], dateFrom, dateTo,
}) {
  const params = {
    schVcb: query,
    startCount: (page - 1) * perKind + 1,
    collection: collections.join(","),
    wnKey: "",
    searchType: "",
    sortField: SORTS[sort],
    ntstTlawClCdList: [...taxCodes],
    icldVcbCtl: [],
    exclVcbCtl: [],
    rltnStttCtl: [],
    schDtBase: DATE_BASES[dateBase],
    viewCount: String(perKind),
    prtsSprcChiefJdgmYn: "",
    prtsAttrYrCtl: [],
    prtsPrgrStatCtl: [],
    mainIdCtl: [...mainIds],
    useSynonymYn: "N",
  };
  const from = compactDate(dateFrom);
  const to = compactDate(dateTo);
  if (from) params.bltnStrtDtm = `${from}000000`;
  if (to) params.bltnEndDtm = `${to}999999`;
  return params;
}

// 검색 엔진 강조 표시(<!HS>…<!HE>)와 HTML 태그·연속 공백을 걷어낸다.
export function plain(text, limit) {
  if (text === undefined || text === null) return null;
  let out = String(text)
    .replace(/<!H[SE]>/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
  if (!out) return null;
  if (limit && out.length > limit) out = `${out.slice(0, limit)}…`;
  return out;
}

function formatDate(value) {
  const digits = compactDate(value);
  if (digits.length >= 8) return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  return value ? String(value) : null;
}

export const STATUTE_TYPE_BY_MAIN_ID = Object.fromEntries(Object.entries(STATUTE_TYPES).map(([k, v]) => [v, k]));

// 상세 화면 주소(사이트 common_link.js LinkBroker 기준, 2026-12-22 한국 IP에서 200 확인).
export function detailUrl(docId, page = "/qt/USEQTA002P.do") {
  return docId ? `${NTS_BASE}${page}?ntstDcmId=${encodeURIComponent(docId)}` : null;
}
const q = (params) => new URLSearchParams(params).toString();

// 세법해석정비 기록의 BSAF_RFK_NO1~3 = "ZZ^ZZ^문서번호^YYYYMMDD^DOC_ID".
export function parseRevisionRef(value) {
  if (!value) return null;
  const parts = String(value).split("^");
  if (parts.length < 5 || !parts[2]) return null;
  return { docNo: plain(parts[2]), date: formatDate(parts[3]), url: detailUrl(parts[4]) };
}

function dropEmpty(item) {
  for (const key of Object.keys(item)) {
    const v = item[key];
    if (v === null || v === undefined || v === false || (Array.isArray(v) && v.length === 0)) delete item[key];
  }
  return item;
}

export function cleanItem(raw, collection, { snippetLimit = 600 } = {}) {
  const docId = raw.DOC_ID ?? null;
  const kind = KIND_BY_COLLECTION[collection] ?? collection;
  if (collection === "hometaxCnslThan") {
    return dropEmpty({
      kind, title: plain(raw.STD_TITLE), category: plain(raw.REQ_TP_NM), date: formatDate(raw.REGST_DT ?? raw.DCM_RGT_DTM),
      answer: plain(raw.ANSWER_STD_CONTENT, 1500), views: Number(raw.VIEW_CNT) || null, docType: "홈택스 상담사례",
      url: raw.REQ_STD_ID || docId ? `${NTS_BASE}/is/USEISA004P.do?${q({ reqStdId: raw.REQ_STD_ID || docId })}` : null,
    });
  }
  if (collection === "statute") {
    return dropEmpty({
      kind, statuteType: plain(raw.STTT_CL_NM) ?? STATUTE_TYPE_BY_MAIN_ID[raw.MAIN_ID] ?? null, law: plain(raw.NM ?? raw.LBL2_TTL),
      title: plain(raw.TEXT_KRN_NM), body: plain(raw.TEXT_KRN_CNTN, 3000), effectiveFrom: formatDate(raw.PMG_DT),
      // 집행기준은 본문 API가 없고 PDF 뷰어 화면만 있다.
      url: raw.MAIN_ID === "BM001_05" && raw.BSC_ID && raw.RGT_YR && raw.TEXT_SN
        ? `${NTS_BASE}/st/USESTE001P.do?${q({ ntstBscId: raw.BSC_ID, rgtYr: raw.RGT_YR, ntstExrBaseSn: raw.TEXT_SN })}` : null,
    });
  }
  if (collection === "formerLibrary") {
    return dropEmpty({
      kind, title: plain(raw.NM ?? raw.NTST_PLCN_BK_TTL), docType: plain(raw.STTT_CL_NM ?? raw.LBL1_TTL), date: formatDate(raw.PLCN_DT ?? raw.DCM_RGT_DTM),
      dept: plain(raw.NTST_JRSD_DNO_NM), snippet: plain(raw.FILE_CN, snippetLimit),
      url: raw.NTST_PLCN_BK_ID && raw.NTST_FLE_ID
        ? `${NTS_BASE}/el/USEELA002P.do?${q({ ntstPlcnBkId: raw.NTST_PLCN_BK_ID, ntstPlcnBkTtl: raw.NTST_PLCN_BK_TTL ?? "", ntstFleId: raw.NTST_FLE_ID, pageNum: raw.PAGE_NUM ?? "1" })}` : null,
    });
  }
  const org = raw.NTST_DCM_SRCS_ORGN_CL_CD;
  const body = plain(raw.CNTN);
  const item = {
    kind,
    docNo: plain(raw.NTST_DCM_DSCM_CNTN),
    title: plain(raw.TTL),
    docType: plain(raw.LBL1_TTL ?? raw.NTST_DCM_CL_NM),
    date: formatDate(raw.DCM_RGT_DTM_S || raw.DCM_RGT_DTM),
    taxType: plain(raw.NTST_TLAW_CL_NM),
    sourceOrg: ORG_CODES[org] ?? (org ? String(org) : null),
    outcome: plain(raw.NTST_DCM_DCS_CL_NM),
    replyNo: plain(raw.NTST_DCM_RPLY_CNTN),
    summary: plain(raw.GIST_CNTN, 1500),
    // 심판·심사례 본문은 늘 「결정 내용은 붙임과 같습니다」라서 빼고 붙임 안내로 대신한다.
    body: body && !/붙임과\s*같습니다/.test(body) ? plain(raw.CNTN, 3000) : null,
    snippet: plain(raw.FILE_CN, snippetLimit),
    attachmentId: raw.NTST_FLE_ID || null,
    url: collection === "precedent" ? detailUrl(docId, "/pd/USEPDA002P.do")
      : collection === "question" ? detailUrl(docId, raw.MAIN_ID === "001_41" ? "/qt/USEQTM002P.do" : "/qt/USEQTA002P.do")
        : null,
  };
  // 세법해석정비: 예전 해석(BSAF_RFK_NO2)이 새 해석(BSAF_RFK_NO1)으로 바뀌었거나 삭제된 기록.
  if (raw.MAIN_ID === "002_01" || raw.LBL1_TTL === "세법해석정비") {
    item.revision = dropEmpty({
      note: plain(raw.CNTN),
      replacedBy: parseRevisionRef(raw.BSAF_RFK_NO1),
      revised: [parseRevisionRef(raw.BSAF_RFK_NO2), parseRevisionRef(raw.BSAF_RFK_NO3)].filter(Boolean),
    });
    item.body = null;
    item.url = null; // 정비 기록 자체는 상세 화면이 열리지 않는다(사이트가 「등록된 게시물이 없습니다」).
  }
  return dropEmpty(item);
}

export function parseSearchResponse(json) {
  const vo = json?.data?.[SEARCH_ACTION]?.searchResultVO;
  if (!vo || !Array.isArray(vo.collectionList)) {
    throw new NtsUpstreamError("국세법령정보시스템 응답 모양이 예상과 다릅니다(사이트 개편 가능성).", { status: json?.status ?? null });
  }
  const result = {};
  for (const coll of vo.collectionList) {
    const kind = KIND_BY_COLLECTION[coll.nameEn] ?? coll.nameEn;
    result[kind] = {
      label: KINDS[kind]?.label ?? plain(coll.nameKr),
      total: Number(coll.totalCount ?? 0),
      items: (coll.resultList ?? []).map((raw) => cleanItem(raw, coll.nameEn)),
    };
  }
  return result;
}

async function postAction(fetcher, actionId, paramData, { timeoutMs = 10000 } = {}) {
  const body = new URLSearchParams({ actionId, paramData: JSON.stringify(paramData) });
  let response;
  try {
    response = await fetcher(ACTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        Referer: NTS_SEARCH_PAGE,
        "User-Agent": USER_AGENT,
        Accept: "application/json, text/javascript, */*; q=0.01",
      },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new NtsUpstreamError("국세법령정보시스템에 연결하지 못했습니다.", { cause: error?.name ?? "fetch_failed" });
  }
  if (!response.ok) throw new NtsUpstreamError("국세법령정보시스템이 오류를 돌려줬습니다.", { httpStatus: response.status });
  try {
    return await response.json();
  } catch {
    throw new NtsUpstreamError("국세법령정보시스템 응답을 JSON으로 읽지 못했습니다.", { httpStatus: response.status });
  }
}

export async function searchRulings(fetcher, {
  query, kinds = DEFAULT_KINDS, statuteTypes = [], taxType, dateFrom, dateTo, dateBase = "decision",
  sort = "relevance", page = 1, perKind = 5,
}) {
  const taxCodes = taxType ? [TAX_TYPES[taxType]] : [];
  const mainIds = statuteTypes.map((t) => STATUTE_TYPES[t]);
  const wanted = [...new Set(statuteTypes.length ? [...kinds, "statute"] : kinds)];
  const base = { query, page, perKind, sort, taxCodes, dateBase, dateFrom, dateTo };
  const results = {};
  // mainIdCtl은 요청 전체에 걸린다 → 법령 종류를 거를 때는 법령만 따로 묻는다.
  if (mainIds.length) {
    Object.assign(results, parseSearchResponse(await postAction(fetcher, SEARCH_ACTION,
      buildSearchParams({ ...base, collections: [KINDS.statute.collection], mainIds }))));
    if (results.statute) results.statute.statuteTypes = statuteTypes;
  }
  const others = wanted.filter((k) => !(mainIds.length && k === "statute"));
  if (others.length) {
    Object.assign(results, parseSearchResponse(await postAction(fetcher, SEARCH_ACTION,
      buildSearchParams({ ...base, collections: others.map((k) => KINDS[k].collection) }))));
  }
  const ordered = {};
  for (const k of wanted) if (results[k]) ordered[k] = results[k];
  return ordered;
}

// 문서번호 표기 차이(공백·하이픈·법원 약칭)를 흡수해 비교한다.
const COURT_ABBR = [["고법", "고등법원"], ["지법", "지방법원"], ["행법", "행정법원"]];
export function normalizeDocNo(value) {
  let s = String(value ?? "").replace(/\s+/g, "").replace(/[‐‑–—]/g, "-");
  for (const [short, long] of COURT_ABBR) s = s.replace(short, long);
  return s.replace(/-/g, "");
}

export async function getRulingByDocNo(fetcher, docNo) {
  const results = await searchRulings(fetcher, {
    query: docNo, kinds: ["ruling", "court_tribunal", "old_ruling", "international"], perKind: 10,
  });
  const target = normalizeDocNo(docNo);
  const all = Object.values(results).flatMap((r) => r.items);
  const same = (value) => value && normalizeDocNo(value) === target;
  // 세법해석정비 기록이 이 문서를 바꾸거나 지웠는지 함께 본다.
  const revisions = all.filter((it) => it.revision && (it.revision.revised ?? []).some((r) => same(r.docNo)))
    .map((it) => ({ title: it.title, note: it.revision.note, replacedBy: it.revision.replacedBy, recordedOn: it.date, revisedRef: it.revision.revised.find((r) => same(r.docNo)) }));
  const exact = all.filter((it) => !it.revision && same(it.docNo));
  if (exact.length) return { found: true, item: exact[0], others: exact.slice(1), revisions };
  if (revisions.length) return { found: false, revisions };
  const partial = all.filter((it) => it.docNo && normalizeDocNo(it.docNo).includes(target));
  return { found: false, candidates: (partial.length ? partial : all).slice(0, 5), revisions };
}

const DETAIL_ACTION = "ASIQTB002PR01";
const unescapeHtml = (t) => (t == null ? t : String(t).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"));

// 질의회신·판례 상세(본문 전체, 비슷한 문서). 사이트 상세 화면과 같은 호출 모양 {dcmDVO:{ntstDcmId}}.
export async function getRulingDetail(fetcher, docId) {
  const json = await postAction(fetcher, DETAIL_ACTION, { dcmDVO: { ntstDcmId: docId } });
  if (json?.status !== "SUCCESS") throw new NtsUpstreamError("국세법령정보시스템 상세 조회가 실패했습니다.", { status: json?.status ?? null });
  const data = json.data?.[DETAIL_ACTION];
  const dvo = data?.dcmDVO;
  if (!dvo) return null;
  const similar = (data.trilPsagList ?? []).map((d) => dropEmpty({ docNo: plain(d.ntstDcmDscmCntn), url: detailUrl(d.ntstDcmId) })).filter((d) => d.docNo).slice(0, 5);
  return dropEmpty({
    title: plain(unescapeHtml(dvo.ntstDcmTtl)),
    summary: plain(unescapeHtml(dvo.ntstDcmGistCntn)),
    fullText: plain(unescapeHtml(dvo.ntstDcmCntn), 12000),
    attachmentId: dvo.fleId || null,
    similar,
  });
}

export async function getAttachments(fetcher, attachmentId) {
  const json = await postAction(fetcher, FILE_META_ACTION, { fleId: attachmentId });
  const data = json?.data?.[FILE_META_ACTION];
  const list = Array.isArray(data) ? data : null;
  if (!Array.isArray(list)) return [];
  return list.map((f) => dropEmpty({
    name: plain(f.orcFleNm) ?? (f.fleNm ? `${f.fleNm}.${f.fleXsnNm ?? ""}` : null),
    format: f.fleXsnNm ?? null,
    bytes: Number(f.fleSz) || null,
    downloadUrl: f.fleDwldUri ? new URL(f.fleDwldUri, NTS_BASE).href : null,
  })).filter((f) => f.downloadUrl);
}
