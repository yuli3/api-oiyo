// 「의견 새」 위젯 (2026-12-29, 세운 "웹사이트 깔끔한 거 보면 새 같은 거 돌아다니잖아요? 그런 거 하나 만들어서 의견 수집").
// 사이트에 <script src="https://feedback.oiyo.net/widget.js" defer></script> 한 줄만 넣는다.
// 화면 오른쪽 아래 가장자리에만 앉아 가끔 깡충 뛰거나 몇 걸음 걷는다. 눌렀을 때만 의견 창이 열리고, 「새 숨기기」로 7일 끈다.
// 글 읽기·계산을 막지 않게: 그림자 DOM(사이트 CSS와 섞이지 않음), 움직임 줄이기 설정이면 가만히, 탭이 안 보이면 멈춤.
// 이름·연락처·IP는 받지 않는다. 보내는 것: 사이트 주소(서버가 Origin으로 확인), 경로(검색어 뺌), 언어, 좋아요/아쉬워요, 한마디.
export const WIDGET_JS = String.raw`(() => {
  if (window.__oiyoFeedback) return; window.__oiyoFeedback = 1;
  const S = document.currentScript;
  const API = (S && S.dataset.api) || "https://feedback.oiyo.net/v1/feedback";
  const HIDE_KEY = "oiyo-fb-hide-until";
  try { if (Number(localStorage.getItem(HIDE_KEY) || 0) > Date.now()) return; } catch (e) {}
  if (document.documentElement.hasAttribute("data-oiyo-feedback-off")) return;

  const T = {
    ko: ["이 페이지 어땠어요?", "좋아요", "아쉬워요", "한마디 남겨 주세요 (안 써도 돼요). 이름·연락처는 적지 마세요.", "보내기", "고마워요! 꼭 읽어 볼게요.", "새 숨기기", "의견 남기기", "이 페이지 어때요?", "닫기", "보내지 못했어요. 잠시 뒤 다시 해 주세요."],
    en: ["How was this page?", "Good", "Not great", "Anything to tell us? (optional) Please don't include your name or contact details.", "Send", "Thanks! We read every note.", "Hide bird", "Send feedback", "How's this page?", "Close", "Couldn't send. Please try again later."],
    ja: ["このページはいかがでしたか？", "よかった", "いまいち", "ひとことどうぞ（任意）。名前や連絡先は書かないでください。", "送信", "ありがとうございます！必ず読みます。", "鳥をかくす", "ご意見を送る", "このページ、どうですか？", "閉じる", "送信できませんでした。しばらくしてからもう一度お試しください。"],
    zh: ["这个页面怎么样？", "不错", "不太好", "想说点什么吗？（可不填）请不要写姓名或联系方式。", "发送", "谢谢！每条留言我们都会看。", "隐藏小鸟", "留下意见", "这个页面怎么样？", "关闭", "发送失败，请稍后再试。"],
    es: ["¿Qué te pareció esta página?", "Me gustó", "No mucho", "¿Algo que contarnos? (opcional) No escribas tu nombre ni datos de contacto.", "Enviar", "¡Gracias! Leemos todos los comentarios.", "Ocultar pájaro", "Enviar opinión", "¿Qué tal esta página?", "Cerrar", "No se pudo enviar. Inténtalo más tarde."],
    fr: ["Cette page vous a-t-elle plu ?", "Oui", "Bof", "Un mot à nous dire ? (facultatif) N'indiquez ni nom ni coordonnées.", "Envoyer", "Merci ! Nous lisons chaque message.", "Masquer l'oiseau", "Donner votre avis", "Cette page vous plaît ?", "Fermer", "Envoi impossible. Réessayez plus tard."],
  };
  const seg = (location.pathname.split("/")[1] || "").toLowerCase();
  const raw = ((document.documentElement.lang || "") + "").toLowerCase();
  let lang = raw.slice(0, 2);
  if (T[seg] || seg === "cn") lang = seg === "cn" ? "zh" : seg;
  if (!T[lang]) lang = "en";
  const t = T[lang];

  // 사이트마다 강조색(패밀리 테마): tools 청록, game 감, news 남색, wiki 갈색, 그 밖은 oiyo 초록.
  const host = location.hostname;
  const ACC = { tools: "#0f766e", game: "#c2410c", news: "#1e3a8a", wiki: "#7c4a21", blog: "#7c4a21" };
  const accent = (S && S.dataset.color) || ACC[host.split(".")[0]] || "#2f6b4f";
  const lift = Number((S && S.dataset.bottom) || 0) || 0;

  const el = document.createElement("div");
  el.setAttribute("data-oiyo-feedback", "");
  const root = el.attachShadow({ mode: "open" });
  root.innerHTML = '<style>' +
  ':host{all:initial}' +
  '.w{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:calc(' + (12 + lift) + 'px + env(safe-area-inset-bottom));z-index:2147483000;font:15px/1.5 system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#1f2937}' +
  '.bird{all:unset;cursor:pointer;display:block;width:48px;height:48px;transition:transform .9s cubic-bezier(.3,.7,.3,1);-webkit-tap-highlight-color:transparent}' +
  '.bird:focus-visible{outline:3px solid ' + accent + ';outline-offset:3px;border-radius:50%}' +
  '.bird svg{width:48px;height:48px;overflow:visible;filter:drop-shadow(0 2px 3px rgba(0,0,0,.18))}' +
  '.hop svg{animation:hop .5s ease-out}' +
  '.walk svg .wing{animation:flap .18s ease-in-out 5}' +
  '.walk svg .legs{animation:step .22s steps(2) 4}' +
  '.tilt svg .head{animation:tilt 1.2s ease-in-out}' +
  '.lid{transform-box:fill-box;transform-origin:center;transform:scaleY(0);animation:blink 5s infinite}' +
  '@keyframes hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-14px)}70%{transform:translateY(0) scaleY(.92)}}' +
  '@keyframes flap{50%{transform:rotate(-18deg)}}' +
  '@keyframes step{50%{transform:translateX(2px)}}' +
  '@keyframes tilt{30%,70%{transform:rotate(-12deg)}}' +
  '@keyframes blink{0%,94%,100%{transform:scaleY(0)}96%{transform:scaleY(1)}}' +
  '.wing,.head{transform-box:fill-box;transform-origin:30% 30%}' +
  '.bub{position:absolute;right:52px;bottom:30px;white-space:nowrap;background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:12px 12px 2px 12px;padding:6px 10px;font-size:14px;box-shadow:0 4px 14px rgba(0,0,0,.12);opacity:0;transform:translateY(4px);transition:opacity .3s,transform .3s;pointer-events:none}' +
  '.bub.on{opacity:1;transform:none}' +
  '.p{position:absolute;right:0;bottom:58px;width:min(320px,calc(100vw - 24px));box-sizing:border-box;background:#fff;border:1px solid rgba(0,0,0,.1);border-radius:16px;padding:16px;box-shadow:0 12px 36px rgba(0,0,0,.18)}' +
  '.p[hidden]{display:none}' +
  '.q{font-weight:700;margin:0 36px 12px 0;font-size:16px}' +
  '.x{all:unset;position:absolute;top:8px;right:8px;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;cursor:pointer;font-size:20px;color:#6b7280}' +
  '.x:focus-visible,.v:focus-visible,.s:focus-visible,.h:focus-visible{outline:3px solid ' + accent + ';outline-offset:2px}' +
  '.vs{display:flex;gap:8px;margin-bottom:10px}' +
  '.v{all:unset;flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid #d1d5db;border-radius:12px;cursor:pointer;font-size:15px;box-sizing:border-box}' +
  '.v[aria-pressed=true]{border-color:' + accent + ';background:' + accent + '14;color:' + accent + ';font-weight:700}' +
  'textarea{width:100%;box-sizing:border-box;min-height:76px;resize:vertical;border:1px solid #d1d5db;border-radius:12px;padding:10px;font-family:inherit;font-size:16px;line-height:1.45;color:inherit;background:#fff}' +
  'textarea:focus{outline:2px solid ' + accent + ';border-color:transparent}' +
  '.row{display:flex;align-items:center;justify-content:space-between;margin-top:10px;gap:8px}' +
  '.h{all:unset;cursor:pointer;color:#6b7280;font-size:13px;text-decoration:underline;padding:12px 4px}' +
  '.s{all:unset;cursor:pointer;min-height:44px;padding:0 18px;border-radius:12px;background:' + accent + ';color:#fff;font-weight:700;display:flex;align-items:center}' +
  '.s[disabled]{opacity:.45;cursor:default}' +
  '.msg{margin:8px 0 0;font-size:14px;color:#6b7280}' +
  '@media (prefers-color-scheme:dark){.p,.bub{background:#1f2937;color:#f3f4f6;border-color:rgba(255,255,255,.14)}textarea{background:#111827;color:#f3f4f6;border-color:#374151}.v{border-color:#4b5563}.msg,.h,.x{color:#9ca3af}}' +
  '@media (prefers-reduced-motion:reduce){.bird,.bird *{animation:none!important;transition:none!important}}' +
  '</style>' +
  '<div class="w"><div class="bub" aria-hidden="true"></div>' +
  '<div class="p" role="dialog" aria-modal="false" hidden><button class="x" type="button">×</button><p class="q"></p>' +
  '<div class="vs"><button class="v" type="button" data-v="1" aria-pressed="false">👍 <span></span></button><button class="v" type="button" data-v="-1" aria-pressed="false">👎 <span></span></button></div>' +
  '<textarea maxlength="500" rows="3"></textarea><input class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
  '<div class="row"><button class="h" type="button"></button><button class="s" type="button" disabled></button></div><p class="msg" role="status" aria-live="polite"></p></div>' +
  '<button class="bird" type="button" aria-expanded="false">' +
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M9 30 L2 26 L5 33 Z" fill="' + accent + '"/>' +
  '<g class="legs" stroke="#b45309" stroke-width="1.8" stroke-linecap="round"><path d="M22 40 v5 M19 45 h5"/><path d="M28 40 v5 M25 45 h5"/></g>' +
  '<ellipse cx="25" cy="31" rx="16" ry="11.5" fill="' + accent + '"/>' +
  '<ellipse cx="28" cy="35" rx="10" ry="6.5" fill="#fff7ed"/>' +
  '<path class="wing" d="M14 28 Q22 22 30 30 Q22 36 14 28 Z" fill="#000" fill-opacity=".18"/>' +
  '<g class="head"><circle cx="34" cy="20" r="9.5" fill="' + accent + '"/>' +
  '<circle cx="37" cy="23" r="3" fill="#fb7185" fill-opacity=".35"/>' +
  '<circle cx="36" cy="18" r="2.2" fill="#111"/><circle cx="36.8" cy="17.2" r=".7" fill="#fff"/>' +
  '<rect class="lid" x="33.6" y="15.6" width="4.8" height="4.8" rx="2.4" fill="' + accent + '"/>' +
  '<path d="M42.5 19.5 L48 21 L42.5 23 Z" fill="#f59e0b"/></g></svg></button></div>';

  const $ = (s) => root.querySelector(s);
  const bird = $(".bird"), panel = $(".p"), bub = $(".bub"), ta = $("textarea"), send = $(".s"), msg = $(".msg"), hp = $(".hp");
  bird.setAttribute("aria-label", t[7]); bird.title = t[7];
  $(".q").textContent = t[0]; $(".x").setAttribute("aria-label", t[9]);
  root.querySelectorAll(".v span")[0].textContent = t[1]; root.querySelectorAll(".v span")[1].textContent = t[2];
  ta.placeholder = t[3]; ta.setAttribute("aria-label", t[3]); send.textContent = t[4]; $(".h").textContent = t[6];
  panel.setAttribute("aria-label", t[7]); bub.textContent = t[8];

  let vote = 0, open = false, sent = false;
  const ready = () => { send.disabled = sent || !(vote || ta.value.trim()); };
  root.querySelectorAll(".v").forEach((b) => b.addEventListener("click", () => {
    vote = vote === Number(b.dataset.v) ? 0 : Number(b.dataset.v);
    root.querySelectorAll(".v").forEach((o) => o.setAttribute("aria-pressed", String(Number(o.dataset.v) === vote)));
    ready();
  }));
  ta.addEventListener("input", ready);
  const toggle = (on) => {
    open = on; panel.hidden = !on; bird.setAttribute("aria-expanded", String(on)); bub.classList.remove("on");
    if (on) { home(); setTimeout(() => (root.querySelector(".v") || ta).focus(), 30); } else bird.focus();
  };
  bird.addEventListener("click", () => toggle(!open));
  $(".x").addEventListener("click", () => toggle(false));
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) toggle(false); });
  $(".h").addEventListener("click", () => { try { localStorage.setItem(HIDE_KEY, String(Date.now() + 7 * 864e5)); } catch (e) {} el.remove(); });
  send.addEventListener("click", async () => {
    if (send.disabled) return;
    send.disabled = true; msg.textContent = "";
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit", keepalive: true,
        body: JSON.stringify({ path: location.pathname, lang, vote, text: ta.value.trim(), title: (document.title || "").slice(0, 120), hp: hp.value }) });
      if (!r.ok) throw new Error(String(r.status));
      sent = true; msg.textContent = t[5]; ta.value = ""; ta.disabled = true;
      root.querySelectorAll(".v").forEach((o) => (o.disabled = true));
      setTimeout(() => toggle(false), 2200);
    } catch (e) { msg.textContent = t[10]; ready(); }
  });

  // 움직임: 가끔 깡충·고개 갸웃·몇 걸음 걷고 돌아오기. 창이 열려 있거나 탭이 안 보이면 쉰다.
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let x = 0;
  const home = () => { x = 0; bird.style.transform = ""; };
  const once = (cls, ms) => { bird.classList.add(cls); setTimeout(() => bird.classList.remove(cls), ms); };
  const act = () => {
    if (!open && !document.hidden) {
      const r = Math.random();
      if (r < 0.4) once("hop", 600);
      else if (r < 0.65) once("tilt", 1300);
      else {
        const max = Math.min(160, window.innerWidth * 0.25);
        x = x ? 0 : -Math.round(40 + Math.random() * (max - 40));
        bird.style.transform = "translateX(" + x + "px)" + (x ? " scaleX(-1)" : "");
        once("walk", 900);
        if (x) setTimeout(() => { if (!open) bird.style.transform = "translateX(" + x + "px)"; }, 950);
      }
    }
    setTimeout(act, 14000 + Math.random() * 22000);
  };
  const start = () => {
    document.body.appendChild(el);
    if (still) return;
    setTimeout(act, 6000);
    try {
      if (!sessionStorage.getItem("oiyo-fb-bub")) {
        sessionStorage.setItem("oiyo-fb-bub", "1");
        setTimeout(() => { if (!open) { bub.classList.add("on"); once("hop", 600); setTimeout(() => bub.classList.remove("on"), 4500); } }, 9000);
      }
    } catch (e) {}
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();`;
