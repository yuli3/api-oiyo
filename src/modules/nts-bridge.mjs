// 세무 묶음(/mcp/tax)이 국세청 도구 4개를 부르는 다리 (2026-12-23, 세운 카드 「1~4번 바로 시작」).
// 본체는 국세청 사이트를 직접 조회하지 않는다. 서비스 바인딩 NTS로 별도 Worker oiyo-nts-mcp(nts.oiyo.net)의
// REST를 부르고 그 응답을 그대로 돌려준다. 도구 정의는 nts/src/tool-defs.mjs 하나를 같이 읽는다.
import { NTS_TOOL_DEFS } from "../../nts/src/tool-defs.mjs";

export { NTS_TOOL_DEFS };
export const NTS_TOOL_NAMES = NTS_TOOL_DEFS.map(({ name }) => name);
const BY_NAME = new Map(NTS_TOOL_DEFS.map((def) => [def.name, def]));
const TIMEOUT_MS = 25_000;

const unavailable = (message) => Response.json({
  error: "nts_unavailable", message, direct: "https://nts.oiyo.net/mcp", searchPage: "https://taxlaw.nts.go.kr/",
}, { status: 502 });

/** 바인딩이 없거나(로컬·테스트) 늦으면 추측하지 않고 오류를 돌려준다. 계산 도구는 영향을 받지 않는다. */
export async function callNts(binding, name, args, clientIp = null) {
  const def = BY_NAME.get(name);
  if (!def) throw new Error("Unknown NTS tool");
  if (!binding || typeof binding.fetch !== "function") return unavailable("국세청 자료 서버가 연결되지 않았습니다. 국세청 원문 검색 화면에서 확인하세요.");
  const headers = { "Content-Type": "application/json" };
  // nts Worker의 호출 제한은 방문자 IP 기준이다.
  if (clientIp) headers["CF-Connecting-IP"] = clientIp;
  try {
    return await binding.fetch(new Request(`https://nts.oiyo.net${def.rest}`, {
      method: "POST", headers, body: JSON.stringify(args), signal: AbortSignal.timeout(TIMEOUT_MS),
    }));
  } catch {
    return unavailable("국세청 자료 서버가 응답하지 않았습니다. 잠시 뒤 다시 시도하세요.");
  }
}
