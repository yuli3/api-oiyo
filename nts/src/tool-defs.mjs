// 국세청 도구 4개의 이름·설명·입력 스키마·REST 경로. 부작용이 없는 정의만 둔다.
// 2026-12-23: 본체의 세무 묶음(/mcp/tax, src/modules/nts-bridge.mjs)도 이 파일을 읽어 같은 도구를 알린다.
// 본체가 nts/에서 가져가는 것은 이 파일 하나이고, 실행은 서비스 바인딩으로 이 Worker에 맡긴다.
import * as z from "zod";
import { KINDS, STATUTE_TYPES, TAX_TYPES, SORTS } from "./nts-client.mjs";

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

export const NTS_TOOL_DEFS = Object.freeze([
  {
    name: "search_nts_tax_rulings", title: "Search NTS tax rulings", rest: "/v1/rulings/search", inputSchema: SEARCH_SCHEMA,
    description: "Searches the Korean National Tax Service law database (국세법령정보시스템) for 질의회신·예규, 판례·심판례, 기본통칙·집행기준, 서식, 홈택스 상담사례. 세법 쟁점·국세청 해석·예규·판례 찾기. Returns document numbers, dates, summaries and the official NTS link for each item. Read-only.",
    annotations: { title: "Search NTS tax rulings", ...READ_ONLY },
  },
  {
    name: "get_nts_tax_ruling", title: "Get NTS tax ruling", rest: "/v1/rulings/get", inputSchema: GET_SCHEMA,
    description: "Opens one NTS ruling, court or tribunal decision by its document number (문서번호·사건번호), with summary, reply text where published, attachment download links and the official NTS link. 예규·판례 원문 확인, 인용 검증. Read-only.",
    annotations: { title: "Get NTS tax ruling", ...READ_ONLY },
  },
  {
    name: "list_new_nts_rulings", title: "List new NTS rulings", rest: "/v1/rulings/new", inputSchema: NEW_SCHEMA,
    description: "Lists rulings and decisions newly registered on the NTS law database in the last N days (최근 새로 올라온 국세청 예규·판례·심판례), optionally by tax type or keyword. Read-only.",
    annotations: { title: "List new NTS rulings", ...READ_ONLY },
  },
  {
    name: "check_kr_business_status", title: "Check Korea business status", rest: "/v1/business/status", inputSchema: BIZ_SCHEMA,
    description: "Checks up to 100 Korean business registration numbers (사업자등록번호) against the National Tax Service: 계속·휴업·폐업 상태, 폐업일, 과세유형(일반·간이·면세), 세금계산서 발급 여부. 거래처 폐업 확인, 세금계산서 받기 전 확인. Validates the check digit first. Read-only.",
    annotations: { title: "Check Korea business status", ...READ_ONLY },
  },
]);
