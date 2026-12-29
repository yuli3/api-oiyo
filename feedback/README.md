# feedback.oiyo.net — 「의견 새」

사이트 오른쪽 아래 가장자리에 앉아 가끔 깡충 뛰고 몇 걸음 걷는 작은 새. 누르면 「이 페이지 어땠어요? 👍 좋아요 / 👎 아쉬워요 + 한마디」 창이 열린다. 「새 숨기기」를 누르면 7일 동안 안 나온다. 움직임 줄이기 설정이면 가만히 있다.

- 사이트에 넣기: `<script src="https://feedback.oiyo.net/widget.js" defer></script>`
- 3D 판: `public/art3d/`(hop-blink·wave 움직이는 WebP 3초 + 정지 그림, Gemini GIF에서 뽑음). 스크립트에 `data-bird="3d"` 를 붙이면 이 판을 쓴다. 숨쉬기·걷기·고개 갸웃은 아직 없다.
- 기본 새는 흰머리오목눈이(`public/art-shima/`, 12-29). 예전 뱁새 그림은 `data-bird="parrotbill"`.
- `data-tuck`: 게임처럼 화면을 계속 만지는 사이트용. 쪽을 누르거나 키를 치면 새가 숨고 15초 뒤 돌아와요. `data-bottom="56"` 처럼 높이를 올릴 수도 있어요.
- 새 그림: `public/art/*.webp`(Gemini 「Parrotbill Mascot Generation」로 만든 뱁새 8동작, 244×192, 원본은 맥 SSD `_outbox/feedback-bird-2026-12-29/`). 정적 파일로 `/art/` 에서 나가고, 위젯은 스크립트 주소 옆 `art/` 를 읽는다(`data-art` 로 바꿀 수 있음). 캐릭터는 SVG로 그리지 않는다(세운 12-29). 한눈 시트 `art-sheet.jpg`.
  - `data-color="#hex"` 강조색(없으면 호스트별 패밀리 색), `data-bottom="64"` 아래 띄울 px(하단 고정 막대가 있을 때), `<html data-oiyo-feedback-off>`면 그 쪽에서 안 뜸.
- 받는 곳: `POST /v1/feedback` (`*.oiyo.net` Origin만, IP당 1분 10번). D1 `oiyo-feedback`의 `site_feedback`(스키마 `schema.sql`).
- 적지 않는 것: IP·이름·연락처·쿠키. 한마디 속 메일·전화번호는 서버가 가린다.
- 모으기·고르기·반영: company-brain `projects/ops-dashboard/feedback-loop.md` (Hermes 매일 수집 → 주간 반영).
- 배포: 이 폴더에서 `npx wrangler deploy`(맥). 테스트는 루트 `npm test`.
