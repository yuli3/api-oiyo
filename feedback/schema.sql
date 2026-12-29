-- D1 oiyo-feedback (2026-12-29 만듦). 사이트 「의견 새」가 보낸 것. IP·이름·연락처 칸은 없다.
CREATE TABLE IF NOT EXISTS site_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,              -- UTC ISO
  site TEXT NOT NULL,            -- Origin 호스트(oiyo.net, tools.oiyo.net …)
  path TEXT NOT NULL,            -- 검색어 뺀 경로
  lang TEXT NOT NULL DEFAULT '',
  vote INTEGER NOT NULL DEFAULT 0,   -- 1 좋아요, -1 아쉬워요, 0 글만
  text TEXT NOT NULL DEFAULT '',     -- 500자, 메일·전화번호는 가림
  device TEXT NOT NULL DEFAULT '',   -- mobile | desktop
  title TEXT NOT NULL DEFAULT ''     -- 쪽 제목 120자
);
CREATE INDEX IF NOT EXISTS site_feedback_at ON site_feedback(at);
CREATE INDEX IF NOT EXISTS site_feedback_page ON site_feedback(site, path);
