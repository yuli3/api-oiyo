# feedback.oiyo.net — 「의견 새」

사이트 오른쪽 아래 가장자리에 앉아 가끔 깡충 뛰고 몇 걸음 걷는 작은 새. 누르면 「이 페이지 어땠어요? 👍 좋아요 / 👎 아쉬워요 + 한마디」 창이 열린다. 「새 숨기기」를 누르면 7일 동안 안 나온다. 움직임 줄이기 설정이면 가만히 있다.

- 사이트에 넣기: `<script src="https://feedback.oiyo.net/widget.js" defer></script>`
  - `data-color="#hex"` 강조색(없으면 호스트별 패밀리 색), `data-bottom="64"` 아래 띄울 px(하단 고정 막대가 있을 때), `<html data-oiyo-feedback-off>`면 그 쪽에서 안 뜸.
- 받는 곳: `POST /v1/feedback` (`*.oiyo.net` Origin만, IP당 1분 10번). D1 `oiyo-feedback`의 `site_feedback`(스키마 `schema.sql`).
- 적지 않는 것: IP·이름·연락처·쿠키. 한마디 속 메일·전화번호는 서버가 가린다.
- 모으기·고르기·반영: company-brain `projects/ops-dashboard/feedback-loop.md` (Hermes 매일 수집 → 주간 반영).
- 배포: 이 폴더에서 `npx wrangler deploy`(맥). 테스트는 루트 `npm test`.
