// GENERATED from tools-oiyo src/lib/tax-receipt.ts by scripts/sync-tools-tax.mjs. Do not edit here.
// 근거 영수증 (2026-12-23, 세무 서비스 연동 계획 4번). 웹 계산기 결과를 남에게 보여 주고 다시 확인할 수 있게
// 입력값·계산한 날·근거 조문을 적어요. 새 계산은 없고 화면에 이미 있는 값만 옮겨요.
// 모양은 세무 묶음 MCP의 receipt(api-oiyo src/modules/receipt.mjs, oiyo-receipt/1)와 같아서 사건 파일에 같이 담겨요.
                                                         

export const RECEIPT_FORMAT = "oiyo-receipt/1";

                          
                                
                                                                                    
               
               
                 
                 
               
                  
                   
                                             
                                
                                   
                   
                           
                       
                                                                                                   
                                                                 
                           
                          
                       
 

const yn = (v         ) => (v ? "예" : "아니요");
                       
                
                  
                                                     
                                         
                             
                                                                                                            
                                                      
                                                    
                                                        
 

const isNum = (v         )              => typeof v === "number" && Number.isFinite(v);
const GIFT_LABEL                         = {
  child_adult: "부모님이 성인 자녀에게", marriage_child: "결혼·출산하는 자녀에게", child_minor: "미성년 자녀에게",
  spouse: "배우자에게", parent: "자녀가 부모님께", relative: "형제·친척에게",
};
/** 상담 질문의 "주는 사람과의 관계" → 계산기의 관계. 부모가 주면 성인 자녀로 보고, 미성년이면 계산기에서 바꿔요. */
const RELATION_IN                         = { spouse: "spouse", parent: "child_adult", child: "parent", other: "relative" };
const RELATION_OUT                         = { spouse: "spouse", child_adult: "parent", marriage_child: "parent", child_minor: "parent", parent: "child", relative: "other" };
const isHouse = (i                         ) => i.kind === "house";

/** 이 목록에 있는 계산기에만 영수증이 붙어요. 근거는 각 계산 lib 머리말과 법령 길잡이 STATUTES에 적힌 조문이에요. */
export const RECEIPT_TOOLS                              = {
  "capital-gains-tax-calculator": {
    title: "양도소득세 계산",
    topic: "tax-home-sale",
    basis: ["소득세법 제89조(1세대 1주택 비과세)", "소득세법 제95조(장기보유특별공제)", "소득세법 제103조(기본공제)", "소득세법 제104조(세율)"],
    extra: {
      kind: { label: "파는 것", show: (v) => (v === "house" ? "주택" : "토지·상가 등") },
      houses: { label: "세대 주택 수", show: (v, i) => (isHouse(i) ? (v === 3 ? "3채 이상" : `${v}채`) : null) },
      exemptEligible: { label: "1세대 1주택 비과세 요건", show: (v, i) => (isHouse(i) && i.houses === 1 ? yn(v) : null) },
      regulated: { label: "조정대상지역", show: (v, i) => (isHouse(i) && i.houses !== 1 ? yn(v) : null) },
    },
    toAnswers: (i) => ({ price: i.sale          , holdYears: i.holdYears          , ...(isHouse(i) ? { homes: i.houses           } : {}) }),
    fromAnswers: (a) => ({
      ...(isNum(a.price) ? { sale: a.price } : {}),
      ...(isNum(a.holdYears) ? { holdYears: a.holdYears } : {}),
      ...(isNum(a.homes) && a.homes >= 1 ? { houses: Math.min(3, Math.floor(a.homes)) } : {}),
    }),
  },
  "inheritance-tax-calculator": {
    title: "상속세 계산",
    topic: "tax-estate",
    basis: ["상속세 및 증여세법 제19조·제21조·제22조(상속공제)", "상속세 및 증여세법 제26조(세율)", "상속세 및 증여세법 제69조(신고세액공제)"],
    extra: { spouse: { label: "배우자", show: (v) => (v ? "있음" : "없음") } },
    toAnswers: (i) => ({ kind: "inherit", value: i.estate           }),
    fromAnswers: (a) => (a.kind === "inherit" && isNum(a.value) ? { estate: a.value } : {}),
  },
  "gift-tax-calculator": {
    title: "증여세 계산",
    topic: "tax-estate",
    basis: ["상속세 및 증여세법 제26조(세율)", "상속세 및 증여세법 제53조·제53조의2(증여재산 공제)", "상속세 및 증여세법 제69조(신고세액공제)"],
    extra: { relation: { label: "누가 누구에게", show: (v) => GIFT_LABEL[String(v)] ?? String(v) } },
    toAnswers: (i) => ({ kind: "gift", value: i.amount          , relation: RELATION_OUT[String(i.relation)] }),
    fromAnswers: (a) => (a.kind === "gift" ? { ...(isNum(a.value) ? { amount: a.value } : {}), ...(RELATION_IN[String(a.relation)] ? { relation: RELATION_IN[String(a.relation)] } : {}) } : {}),
  },
  "acquisition-tax-calculator": {
    title: "취득세 계산",
    basis: ["지방세법 제11조(주택 취득세율)", "지방세법 제13조의2(다주택·조정대상지역 중과)", "지방세법 제151조(지방교육세)", "농어촌특별세법 제5조"],
    extra: {
      houses: { label: "이번 집을 포함한 세대 주택 수", show: (v) => (v === 4 ? "4채 이상" : `${v}채`) },
      regulated: { label: "조정대상지역", show: yn },
      temporaryTwo: { label: "일시적 2주택", show: (v, i) => (i.houses === 2 ? yn(v) : null) },
      over85: { label: "전용면적 85㎡ 초과", show: yn },
    },
  },
  "property-tax-calculator": {
    title: "재산세 계산",
    basis: ["지방세법 제111조(주택 표준세율)", "지방세법 제111조의2(1세대 1주택 특례세율)", "지방세법 제112조(도시지역분)", "지방세법 제151조(지방교육세)"],
    extra: { oneHouse: { label: "1세대 1주택", show: yn }, urban: { label: "도시지역분", show: (v) => (v ? "포함" : "없음") } },
  },
};

                        
              
                
                
 

export function makeReceipt(toolId        , input                         , named         , answer        , madeOn        , hasExample = false)          {
  const tool = RECEIPT_TOOLS[toolId];
  if (!tool) throw new Error(`no receipt for ${toolId}`);
  const extra = Object.entries(tool.extra).flatMap(([key, f]) => {
    const value = input[key] === undefined ? null : f.show(input[key], input);
    return value === null ? [] : [{ label: f.label, value }];
  });
  return {
    format: RECEIPT_FORMAT, kind: "calculation", tool: toolId, title: tool.title, madeOn, answer,
    facts: [...extra, ...named.map(({ label, value }) => ({ label, value }))],
    inputs: { ...input }, basis: tool.basis, page: `https://tools.oiyo.net/ko/${toolId}/`,
    ...(hasExample ? { hasExample: true } : {}),
  };
}

export function receiptText(r         )         {
  const lines = [`[근거 영수증] ${r.title ?? r.tool}`, `만든 날: ${r.madeOn}`];
  if (r.answer) lines.push(`결과: ${r.answer}`);
  if (r.baseDate) lines.push(`값 기준일: ${r.baseDate}`);
  if (r.facts?.length) lines.push("넣은 값", ...r.facts.map((f) => `- ${f.label}: ${f.value}`));
  else if (r.inputs) lines.push(`넣은 값: ${JSON.stringify(r.inputs)}`);
  if (r.basis?.length) lines.push("근거 조문", ...r.basis.map((b) => `- ${b}`));
  if (r.ruling?.docNo) lines.push(`국세청 해석: ${[r.ruling.docNo, r.ruling.date, r.ruling.title].filter(Boolean).join(" · ")}`);
  if (r.kind === "ruling") lines.push(r.changed ? "해석 변경: 바뀐 기록이 있음" : "해석 변경: 바뀐 기록을 찾지 못함(인용 전에 원문 확인)");
  if (r.ruling?.url ?? r.page) lines.push(`다시 확인: ${r.ruling?.url ?? r.page}`);
  if (r.hasExample) lines.push("주의: 예시 값이 섞여 있음");
  return lines.join("\n");
}
