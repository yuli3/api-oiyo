# OIYO 국세청 MCP (`nts.oiyo.net/mcp`)

국세청 국세법령정보시스템(taxlaw.nts.go.kr)의 **질의회신(예규)·판례·심판례·기본통칙·집행기준·서식·홈택스 상담사례**를 찾고,
국세청 **사업자등록 상태(계속·휴업·폐업, 과세유형)**를 조회하는 원격 MCP 서버예요. 설치·키 없이 주소 하나로 붙어요.

> 국세청이 운영하는 공식 서버가 아니에요. OIYO가 국세청 공개 자료를 찾아 원문 주소와 함께 보여 줘요.

## 연결
- Claude: 설정 → 커넥터 → 사용자 지정 커넥터 추가 → `https://nts.oiyo.net/mcp`
- Claude Code: `claude mcp add --transport http oiyo-nts https://nts.oiyo.net/mcp`
- 함께 쓰면 좋은 것: 세액 계산 [OIYO Calculations](https://api.oiyo.net/mcp), 법령 조문 [법제처 국가법령정보 MCP](https://www.law.go.kr/lawmcp)

## 도구
| 도구 | 하는 일 |
|---|---|
| `search_nts_tax_rulings` | 낱말로 예규·판례·통칙·집행기준·서식·홈택스 상담 찾기(세목·기간·정렬) |
| `get_nts_tax_ruling` | 문서번호로 한 건 열기(요지·회신·붙임 내려받기 주소·원문 주소) |
| `list_new_nts_rulings` | 최근 N일 사이 국세청에 새로 올라온 예규·판례 |
| `check_kr_business_status` | 사업자등록번호 1~100개 상태조회(폐업일·과세유형·세금계산서 안내), 검증번호 먼저 확인 |

REST도 같아요: `GET|POST /v1/rulings/search`, `/v1/rulings/get`, `/v1/rulings/new`, `/v1/business/status`.

## 만든 방식
- 국세청 검색 화면이 쓰는 공개 조회 요청만 보내요(쓰기 없음). 같은 검색은 1시간 캐시해요. 응답 모양이 바뀌면 추측하지 않고 오류로 멈춰요.
- 사업자 상태조회는 공공데이터포털 「국세청_사업자등록정보 진위확인 및 상태조회 서비스」 status API예요. 대표자 이름 등 개인 정보는 받지 않아요.
- 서울 근처에서 돌도록 `placement`를 걸었어요(국세청 사이트는 한국에서 접속 확인).
- 요청 형식은 [taxwoong/nts-tax-mcp](https://github.com/taxwoong/nts-tax-mcp)(MIT)의 실측 기록을 참고했어요.

## 개발
루트에서 `npm test`(이 폴더 테스트도 같이 돌아요). 배포는 이 폴더에서 `npx wrangler deploy`, 인증키는 `npx wrangler secret put DATA_GO_KR_KEY`.
