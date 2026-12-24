// 근거 영수증 (2026-12-23, 세운 카드 「1~4번 바로 시작」 4번). 세무 묶음(/mcp/tax) 결과 끝에만 붙는다.
// 무엇을 넣고(inputs) 언제 값으로(baseDate) 어느 조문(basis)·어느 해석(rulings)에 기대어 나온 답인지 적어,
// 다른 사람이나 다른 AI가 같은 입력으로 다시 확인하게 한다. 새 계산은 없고 결과에 이미 있는 것만 옮긴다.
import { SOURCE_PAGES } from "./source-pages.mjs";

export const RECEIPT_FORMAT = "oiyo-receipt/1";
// 사건 파일은 영수증을 담는 그릇이라 영수증을 또 붙이지 않는다(입력에 사건 전체가 들어 있어 답이 두 배가 된다).
export const NO_RECEIPT = new Set(["build_kr_tax_case_file", "get_kr_tax_brief"]);

// 결과에 근거 조문 칸이 없는 도구만 여기서 채운다. 조문은 tools-oiyo 각 lib 머리말의 근거와 같다
// (kr-payroll-2026.ts·kr-expert-guide-2026.ts·kr-corp-tax-2026.ts·kr-vat-credits-2026.ts·kr-inheritance-share-2026.ts·kr-withholding-table-2026.ts).
const STATIC_BASIS = {
  calculate_capital_gains_tax: ["소득세법 제89조(1세대 1주택 비과세)", "소득세법 제95조(장기보유특별공제)", "소득세법 제103조(기본공제)", "소득세법 제104조(세율)"],
  calculate_inheritance_gift_tax: ["상속세 및 증여세법 제19조·제21조·제22조(상속공제)", "상속세 및 증여세법 제26조(세율)", "상속세 및 증여세법 제53조·제53조의2(증여재산 공제)", "상속세 및 증여세법 제69조(신고세액공제)"],
  calculate_kr_corporate_tax: ["법인세법 제13조(이월결손금)", "법인세법 제24조(기부금)", "법인세법 제25조(기업업무추진비)", "법인세법 제55조(세율)", "조세특례제한법 제132조(최저한세)", "지방세법 제103조의19·제103조의20·제103조의22(법인지방소득세)"],
  calculate_kr_vat_credits: ["부가가치세법 제42조(의제매입세액)", "부가가치세법 제45조(대손세액공제)", "부가가치세법 제46조(신용카드 등 발행세액공제)"],
  calculate_kr_simplified_withholding_tax: ["소득세법 시행령 별표 2(근로소득 간이세액표, 2026-02-27 개정)"],
  calculate_kr_inheritance_reserve: ["민법 제1000조·제1003조(상속 순위)", "민법 제1009조(법정상속분)", "민법 제1112조(유류분)"],
};

export function kstDate(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

const isText = (value) => typeof value === "string" && value.trim() !== "";

/** 결과의 basis·cite 칸(글 또는 글 배열)과 한 단계 안쪽 목록의 cite를 모은다. 숫자 basis(유류분 산정 기초액)는 조문이 아니다. */
export function collectBasis(name, result) {
  const found = [];
  const add = (value) => { for (const v of Array.isArray(value) ? value : [value]) if (isText(v)) found.push(v.trim()); };
  add(result?.basis);
  add(result?.cite);
  for (const value of Object.values(result ?? {})) {
    if (!Array.isArray(value)) continue;
    for (const row of value) if (row && typeof row === "object") add(row.cite);
  }
  if (!found.length) add(STATIC_BASIS[name]);
  return [...new Set(found)].slice(0, 12);
}

export function calculationReceipt(name, args, result, version, now = new Date()) {
  const basis = collectBasis(name, result);
  return {
    format: RECEIPT_FORMAT, kind: "calculation", tool: name, madeOn: kstDate(now),
    baseDate: isText(result?.asOf) ? result.asOf : null,
    inputs: args, basis,
    ...(basis.length ? {} : { basisNote: "이 결과에는 근거 조문 칸이 없습니다. page에서 근거를 확인하세요." }),
    version, page: SOURCE_PAGES[name] ?? null,
    replay: "같은 도구에 inputs를 그대로 넣으면 같은 답이 나옵니다. version이 다르면 값이 바뀌었을 수 있습니다.",
  };
}

const rulingRow = (item) => ({ docNo: item.docNo ?? null, date: item.date ?? null, title: item.title ?? null, url: item.url ?? null });

export function ntsReceipt(name, args, result, now = new Date()) {
  const base = { format: RECEIPT_FORMAT, tool: name, madeOn: kstDate(now), source: "국세청 공개 자료 (OIYO가 조회, 국세청 공식 서버 아님)" };
  if (name === "check_kr_business_status") {
    // 거래처 번호는 영수증에 다시 적지 않는다. 결과 표에 이미 있고, 영수증은 다른 사람에게 넘기는 종이다.
    return { ...base, kind: "vendor-check", numbers: args.business_numbers.length, checkedAt: result.checkedAt ?? null, counts: result.counts ?? {} };
  }
  if (name === "get_nts_tax_ruling") {
    // changed: 국세청 「세법해석정비」 기록이 있으면 true. 기록을 못 찾은 것은 "안 바뀜"의 증명이 아니라 null로 둔다.
    const changed = result.revisions?.length ? true : null;
    return {
      ...base, kind: "ruling", inputs: args,
      ruling: result.item ? rulingRow(result.item) : { docNo: args.doc_no, date: null, title: null, url: result.originalUrl ?? null },
      changed, changedNote: changed ? "해석이 바뀐 기록이 있습니다. 바뀐 해석을 인용하세요." : "바뀐 기록을 찾지 못했습니다. 인용 전에 원문을 확인하세요.",
    };
  }
  const rulings = Object.values(result.results ?? {}).flatMap((group) => group.items ?? []).slice(0, 10).map(rulingRow);
  return { ...base, kind: "search", inputs: args, rulings, note: "찾은 목록입니다. 인용할 문서는 get_nts_tax_ruling으로 열어 해석이 바뀌었는지 확인하세요." };
}
