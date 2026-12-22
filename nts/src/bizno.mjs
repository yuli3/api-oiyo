// 사업자등록번호 형식 검사(검증번호)와 국세청 사업자등록 상태조회.
// 상태조회는 공공데이터포털(data.go.kr) 「국세청_사업자등록정보 진위확인 및 상태조회 서비스」의 status API를 쓴다.
// 대표자 이름·개업일이 필요한 진위확인 API는 개인 정보를 받게 되므로 쓰지 않는다.

export const STATUS_API = "https://api.odcloud.kr/api/nts-businessman/v1/status";
export const STATUS_API_DOC = "https://www.data.go.kr/data/15081808/openapi.do";

// 국세청 사업자등록번호 검증번호(10번째 자리) 계산.
const WEIGHTS = [1, 3, 7, 1, 3, 7, 1, 3, 5];
export function normalizeBizNo(value) {
  return String(value ?? "").replace(/[\s-]/g, "");
}
export function checkBizNoFormat(value) {
  const digits = normalizeBizNo(value);
  if (!/^\d{10}$/.test(digits)) return { ok: false, reason: "숫자 10자리가 아닙니다." };
  const d = [...digits].map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += d[i] * WEIGHTS[i];
  sum += Math.floor((d[8] * 5) / 10);
  const check = (10 - (sum % 10)) % 10;
  if (check !== d[9]) return { ok: false, reason: "검증번호(끝자리)가 맞지 않습니다. 오타일 가능성이 큽니다." };
  return { ok: true, digits };
}
export function formatBizNo(digits) {
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}

const STATE = { "01": "계속사업자", "02": "휴업자", "03": "폐업자" };
const ymd = (value) => (/^\d{8}$/.test(value ?? "") ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : null);

// 결과마다 사람이 바로 할 일을 붙인다. 판단은 국세청 응답 그대로이고, 법 해석은 링크로만 안내한다.
function adviceFor(row) {
  if (!row.registered) return "국세청에 없는 번호입니다. 상대에게 사업자등록증 사본을 다시 받아 번호를 확인하세요.";
  if (row.statusCode === "03") return `폐업한 사업자입니다(폐업일 ${row.closedDate ?? "미상"}). 폐업일 뒤 날짜로 받은 세금계산서는 매입세액 공제를 받지 못할 수 있으니 거래 전에 확인하세요.`;
  if (row.statusCode === "02") return "휴업 중인 사업자입니다. 거래·세금계산서 발급이 가능한지 상대에게 확인하세요.";
  if (row.taxTypeCode === "02") return "세금계산서를 발급하지 않는 간이과세자입니다. 세금계산서 대신 영수증·현금영수증을 받게 됩니다.";
  if (row.taxTypeCode === "07") return "세금계산서를 발급하는 간이과세자입니다(직전 연도 공급대가 4,800만 원 이상).";
  if (row.taxTypeCode === "04") return "부가가치세 면세사업자입니다. 세금계산서 대신 계산서를 받습니다.";
  if (row.taxTypeCode === "05" || row.taxTypeCode === "06") return "사업자가 아닌 단체·기관(고유번호)입니다. 세금계산서 발급 대상인지 상대에게 확인하세요.";
  return "정상 영업 중인 사업자입니다.";
}

export function normalizeStatusRow(raw) {
  const digits = normalizeBizNo(raw.b_no);
  const registered = Boolean(raw.b_stt_cd);
  const row = {
    businessNumber: digits.length === 10 ? formatBizNo(digits) : digits,
    registered,
    status: registered ? (raw.b_stt || STATE[raw.b_stt_cd] || raw.b_stt_cd) : null,
    statusCode: raw.b_stt_cd || null,
    taxType: registered ? (raw.tax_type || null) : null,
    taxTypeCode: raw.tax_type_cd || null,
    closedDate: ymd(raw.end_dt),
    taxTypeChangedDate: ymd(raw.tax_type_change_dt),
    invoiceApplyDate: ymd(raw.invoice_apply_dt),
    previousTaxType: raw.rbf_tax_type || null,
    unitTaxpayer: raw.utcc_yn === "Y",
  };
  if (!registered) row.message = raw.tax_type || "국세청에 등록되지 않은 사업자등록번호입니다.";
  row.advice = adviceFor(row);
  for (const key of Object.keys(row)) if (row[key] === null) delete row[key];
  return row;
}

export class BizStatusError extends Error {
  constructor(message, detail = {}) {
    super(message);
    this.name = "BizStatusError";
    this.detail = detail;
  }
}

export async function lookupBusinessStatus(fetcher, serviceKey, digitsList, { timeoutMs = 10000 } = {}) {
  if (!serviceKey) throw new BizStatusError("상태조회 인증키가 아직 설정되지 않았습니다.", { code: "not_configured" });
  const url = `${STATUS_API}?serviceKey=${encodeURIComponent(serviceKey)}&returnType=JSON`;
  let response;
  try {
    response = await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ b_no: digitsList }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new BizStatusError("국세청 상태조회 API에 연결하지 못했습니다.", { cause: error?.name ?? "fetch_failed" });
  }
  let json = null;
  try { json = await response.json(); } catch { /* 아래에서 처리 */ }
  if (!response.ok || !json || json.status_code !== "OK" || !Array.isArray(json.data)) {
    throw new BizStatusError("국세청 상태조회 API가 오류를 돌려줬습니다.", {
      httpStatus: response.status, code: json?.status_code ?? null,
    });
  }
  return json.data.map(normalizeStatusRow);
}
