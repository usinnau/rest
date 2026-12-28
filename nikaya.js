/* nikaya.js — 초기경전 니까야 전용 페이지 (열 때만 불러옵니다)
   약속: mountNikaya(panelEl, ctx) -> { open, close, isOpen }
   저장글·로터리 공통 세트와 소리 창구는 본채에 남기고 ctx로 연결합니다. */
const NIKAYA_CSS = `  .nikaya-card{position:relative;overflow:hidden;padding:18px 16px 16px;background-color:#faf6ed;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' fill='none' stroke='rgba(140,115,72,0.08)' stroke-width='0.8'/%3E%3Ccircle cx='24' cy='24' r='12' fill='none' stroke='rgba(140,115,72,0.06)' stroke-width='0.7'/%3E%3C/svg%3E")}
  html[data-theme="dark"] .nikaya-card{background-color:#1c1f1d;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' fill='none' stroke='rgba(215,195,155,0.06)' stroke-width='0.8'/%3E%3Ccircle cx='24' cy='24' r='12' fill='none' stroke='rgba(215,195,155,0.045)' stroke-width='0.7'/%3E%3C/svg%3E")}
  .nikaya-head{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
  .nikaya-head h2{margin:0;white-space:nowrap;font-family:var(--serif);font-size:clamp(16px,4.2vw,20px);color:var(--ink)}
  .nikaya-badge{font:inherit;font-size:11px;padding:4px 10px;border-radius:999px;border:1px solid rgba(90,122,95,.28);background:var(--sage-soft);color:var(--sage);font-weight:700;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
  .nikaya-badge::after{content:'▾';font-size:10px;opacity:.8}
  .nikaya-badge-wrap{position:relative;display:inline-flex;flex:none;margin-left:auto}
  .nikaya-title-wrap{display:inline-flex;align-items:center;gap:6px;min-width:0}
  #nikayaNew{position:static;width:auto;margin:0;flex:none;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
  @media (max-width:380px){.nikaya-head{gap:5px}.nikaya-head h2{font-size:14.5px}.nikaya-title-wrap{gap:5px}.nikaya-badge{font-size:10.5px;padding:4px 7px}}
  @media (max-width:360px){.nikaya-head{gap:4px}.nikaya-head h2{font-size:13.5px}.nikaya-title-wrap{gap:4px}.nikaya-badge{font-size:10px;padding:4px 6px}}
  .nk-quick-pop{position:absolute;right:0;top:calc(100% + 4px);z-index:45;width:min(280px,calc(100vw - 44px));max-height:56dvh;overflow-y:auto;border-radius:14px;border:1px solid var(--line);background:var(--card);box-shadow:0 12px 30px rgba(0,0,0,.22);padding:8px}
  .nk-quick-pop.is-center{position:fixed;left:50%;right:auto;top:auto;bottom:max(18px,calc(env(safe-area-inset-bottom) + 14px));transform:translateX(-50%);z-index:96;width:min(340px,calc(100vw - 28px));max-height:48dvh;padding:12px;border-radius:18px;background:#fcfaf4;box-shadow:0 18px 46px rgba(0,0,0,.32)}
  html[data-theme="dark"] .nk-quick-pop.is-center{background:#22201b}
  .nk-quick-pop.is-center .nk-quick-grp{font-size:13.5px;padding:8px 8px 4px}
  .nk-quick-pop.is-center .nk-quick-opt{font-size:14.5px;padding:9px 10px 9px 26px}
  .nk-quick-pop.is-center .nk-quick-foot{font-size:12px;padding:9px 8px 4px}
  .nk-quick-backdrop{position:fixed;inset:0;z-index:95;background:rgba(16,14,10,.42);backdrop-filter:blur(2px)}
  .nk-quick-backdrop[hidden]{display:none}
  .nk-float-toc{position:fixed;left:14px;bottom:max(18px,calc(env(safe-area-inset-bottom) + 14px));z-index:84;display:inline-flex;align-items:center;gap:5px;padding:8px 13px;border-radius:999px;border:1px solid rgba(90,122,95,.34);background:rgba(252,250,244,.90);backdrop-filter:blur(6px);color:var(--sage);font:inherit;font-size:12.5px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.16);cursor:pointer;-webkit-tap-highlight-color:transparent}
  html[data-theme="dark"] .nk-float-toc{background:rgba(34,32,27,.88);border-color:rgba(155,190,160,.32)}
  .nk-float-toc svg{width:15px;height:15px;flex:0 0 auto}
  .nk-float-toc[hidden]{display:none}
  .nk-float-toc{transition:bottom .25s ease}
  body.vc-mini-on .nk-float-toc{bottom:calc(max(18px,env(safe-area-inset-bottom) + 14px) + 47px)}
  .nk-quick-pop[hidden]{display:none}
  .nk-quick-grp{padding:6px 6px 3px;font-size:11.5px;font-weight:700;color:var(--sage)}
  .nk-quick-opt{width:100%;text-align:left;border:none;background:transparent;color:var(--ink);font:inherit;font-size:12.5px;padding:7px 9px 7px 24px;border-radius:8px;cursor:pointer;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .nk-quick-opt:hover{background:var(--sage-soft)}
  .nk-quick-opt.is-cur{background:var(--sage-soft);color:var(--sage);font-weight:700}
  .nk-quick-foot{margin-top:6px;padding:7px 8px 3px;border-top:1px dashed var(--line);font-size:11px;color:var(--ink-soft);text-align:center;line-height:1.4}
  .nikaya-meta{margin:0 0 4px;font-size:12px;color:var(--sage);font-weight:600}
  .nikaya-title{margin:0 0 4px;font-family:var(--serif);font-size:clamp(17px,4.6vw,21px);color:var(--ink);line-height:1.4}
  .nikaya-sub{margin:0 0 14px;padding:5px 10px;border-left:3px solid var(--sage);background:var(--sage-soft);border-radius:0 8px 8px 0;font-size:13px;font-weight:600;color:var(--ink-soft)}
  .nikaya-body{font-family:var(--serif);font-size:15.5px;line-height:1.9;color:var(--ink);white-space:pre-wrap;word-break:keep-all;margin:0 0 14px;padding:14px 12px;border-radius:12px;background:rgba(255,255,255,.55);border:1px solid var(--line-soft)}
  html[data-theme="dark"] .nikaya-body{background:rgba(0,0,0,.22)}
  .nikaya-foot-info{font-size:11.5px;color:var(--ink-faint);text-align:right;margin:0 0 12px}
  .nikaya-nav{display:grid;grid-template-columns:auto 1fr auto;gap:6px;align-items:center}
  .nikaya-btn{padding:8px 11px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap}
  .nikaya-btn:disabled{opacity:.4;cursor:default}
  .nikaya-sel{min-width:0;width:100%;padding:8px 8px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:12.5px}
  .nikaya-tts-row{position:relative;display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px}
  .nikaya-tts-pop{left:0;width:min(272px,100%);min-width:0;box-sizing:border-box}
  .nikaya-body{touch-action:pan-y pinch-zoom}
  .nikaya-body.nk-zoomed{touch-action:pan-x pan-y pinch-zoom}
  .nikaya-btn svg{width:15px;height:15px;flex:none}
  .nk-search-wrap{position:relative;margin:0 0 14px;padding:11px 12px;border:1px solid var(--line);border-radius:14px;background:var(--sage-soft);box-shadow:inset 0 1px 0 rgba(255,255,255,.38)}
  html[data-theme="dark"] .nk-search-wrap{box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
  .nk-search-row{position:relative;display:flex;gap:6px;align-items:stretch}
  .nk-search-row .nk-search-box{flex:1;min-width:0}
  .nk-dict-btn{flex:none;display:flex;align-items:center;gap:4px;padding:6px 10px;border-radius:12px;border:1px solid #d89b38;background:rgba(216,155,56,.12);color:var(--ink);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
  .nk-dict-btn svg{width:14px;height:14px;color:#b57f22}
  .nk-dict-btn[aria-expanded="true"]{background:rgba(216,155,56,.28)}
  .nk-dict{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:60;max-height:310px;overflow-y:auto;border-radius:12px;border:1px solid #d89b38;background:var(--card);padding:8px;box-shadow:0 14px 34px rgba(0,0,0,.26)}
  .nk-dict[hidden]{display:none}
  .nk-dict-search{display:flex;align-items:center;gap:6px;margin-bottom:8px;padding:0 4px 0 10px;border:1px solid rgba(216,155,56,.55);border-radius:999px;background:rgba(216,155,56,.07)}
  .nk-dict-search svg{flex:none;width:14px;height:14px;color:#b57f22}
  .nk-dict-search-inp{flex:1 1 auto;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:13.5px;padding:7px 0}
  .nk-dict-search-inp::placeholder{color:var(--ink-faint)}
  .nk-dict-search-inp::-webkit-search-cancel-button{display:none}
  .nk-dict-search-clr{flex:none;width:26px;height:26px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--ink-faint);font:inherit;font-size:15px;line-height:1;cursor:pointer}
  .nk-dict-search-clr[hidden]{display:none}
  .nk-dict-head{display:flex;gap:4px;margin-bottom:8px;touch-action:none;-webkit-user-select:none;user-select:none}
  .nk-dict-cho-bubble{position:fixed;z-index:10001;min-width:62px;padding:8px 14px 10px;border-radius:18px;border:1.5px solid #d89b38;background:var(--card);color:var(--ink);font-size:36px;font-weight:800;line-height:1.15;text-align:center;box-shadow:0 10px 28px rgba(0,0,0,.28);pointer-events:none;transform:translate(-50%,-100%)}
  .nk-dict-cho-bubble[hidden]{display:none}
  .nk-dict-cho{flex:1 1 0;min-width:0;padding:6px 0;border-radius:999px;border:1px solid rgba(216,155,56,.55);background:transparent;color:var(--ink);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
  .nk-dict-cho[aria-pressed="true"]{background:rgba(216,155,56,.32)}
  .nk-dict-items{display:flex;flex-wrap:wrap;gap:7px}
  .nk-dict-item{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;min-height:0;padding:4px 10px;border:1px solid rgba(216,155,56,.55);border-radius:999px;background:rgba(216,155,56,.10);color:var(--ink);font:inherit;font-size:14px;font-weight:400;line-height:1.3;cursor:pointer;white-space:nowrap}
  .nk-dict-item:active{background:rgba(216,155,56,.18)}
  .nk-dict-item small{font-size:11.5px;font-weight:400;color:var(--ink-faint);white-space:nowrap}
  .nk-dict-item.is-req{border-color:var(--nk-req);box-shadow:inset 0 0 0 0.5px var(--nk-req)}
  .nk-ep-notes{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:0 0 10px;padding:7px 8px;border:1px solid rgba(216,155,56,.45);border-radius:14px;background:linear-gradient(180deg,rgba(216,155,56,.13),rgba(216,155,56,.06));box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
  .nk-ep-notes[hidden]{display:none}
  .nk-ep-notes-label{padding:4px 9px;border-radius:999px;background:rgba(216,155,56,.22);font-size:12px;font-weight:800;letter-spacing:.06em;color:#8a5a10;white-space:nowrap}
  html[data-theme="dark"] .nk-ep-notes-label{color:#f0c46b;background:rgba(216,155,56,.18)}
  .nk-ep-note{display:inline-flex;align-items:center;gap:4px;min-height:0;padding:3px 9px 3px 5px;border:1px solid rgba(216,155,56,.6);border-radius:999px;background:rgba(255,255,255,.55);color:var(--ink);font:inherit;font-size:12px;font-weight:400;line-height:1.25;cursor:pointer;white-space:nowrap;transition:background .15s,transform .15s}
  .nk-ep-note::before{content:"?";display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#f3d98b;color:#7a5205;font-size:10.5px;font-weight:800;line-height:1}
  .nk-ep-note:active{background:rgba(216,155,56,.22);transform:scale(.97)}
  html[data-theme="dark"] .nk-ep-note{background:rgba(0,0,0,.22)}
  .nk-ep-note.is-pending{border-color:var(--line);background:transparent;color:var(--ink-faint)}
  .nk-ep-note.is-pending::before{background:#e8e4d8;color:#8a8574}
  html[data-theme="dark"] .nk-ep-note.is-pending::before{background:#33362f;color:#b9b3a4}
  .nk-ep-note.is-req::before{background:#e9bd55;border:1px solid var(--nk-req);box-sizing:border-box;color:#7a5205}
  html[data-theme="dark"] .nk-ep-note.is-req::before{background:rgba(194,106,51,.22);border-color:var(--nk-req);color:var(--nk-req)}
  .nk-note-word.is-flash{background:rgba(243,217,139,.85);border-radius:4px;transition:background .3s}
  .nk-note-goto{margin-top:12px;padding:8px 14px;border-radius:999px;border:1px solid #d89b38;background:rgba(216,155,56,.14);color:var(--ink);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
  .nk-note-goto[hidden]{display:none}
  .nk-search-box{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.78)}
  html[data-theme="dark"] .nk-search-box{background:rgba(0,0,0,.28)}
  .nk-search-box svg{width:15px;height:15px;color:var(--sage);flex:none}
  .nk-search-inp{flex:1;min-width:0;border:none;background:transparent;color:var(--ink);font:inherit;font-size:13px;outline:none}
  .nk-search-inp::placeholder{color:var(--ink-faint)}
  .nk-search-clr{border:none;background:transparent;color:var(--ink-faint);padding:2px 4px;cursor:pointer;display:flex;align-items:center}
  .nk-search-clr[hidden]{display:none}
  .nk-search-inp::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
  .nk-search-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
  .nk-search-chips[hidden]{display:none}
  .nk-qchip{display:inline-flex;align-items:center;gap:4px;padding:3px 8px 3px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card-2);color:var(--ink-soft);font-size:11.5px;line-height:1.4}
  .nk-qchip-word{border:none;background:transparent;color:inherit;font:inherit;font-weight:600;padding:0;cursor:pointer}
  .nk-qchip-del{border:none;background:transparent;color:var(--ink-faint);font:inherit;font-size:12px;line-height:1;padding:0 2px;cursor:pointer}
  .nk-search-res{margin-top:8px;max-height:310px;overflow-y:auto;border-radius:12px;border:1px solid var(--line);background:var(--card);padding:6px;display:flex;flex-direction:column;gap:6px}
  .nk-search-res[hidden]{display:none}
  .nk-search-empty{padding:12px 8px;text-align:center;font-size:12.5px;color:var(--ink-faint)}
  .nk-res-item{padding:9px 10px;border-radius:10px;border:1px solid var(--line-soft);background:rgba(255,255,255,.55);display:flex;flex-direction:column;gap:5px}
  html[data-theme="dark"] .nk-res-item{background:rgba(255,255,255,.04)}
  .nk-res-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
  .nk-res-title{font-size:12.5px;font-weight:700;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .nk-res-go{border:1px solid var(--sage);background:var(--sage-soft);color:var(--sage);border-radius:8px;padding:3px 8px;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;flex:none}
  .nk-res-qa-btn{text-align:left;border:1px solid rgba(188,132,38,.35);background:rgba(247,220,142,.18);color:var(--ink);border-radius:8px;padding:6px 8px;font:inherit;font-size:12px;line-height:1.5;cursor:pointer}
  html[data-theme="dark"] .nk-res-qa-btn{background:rgba(247,220,142,.08)}
  .nk-res-badge{display:inline-block;font-size:11px;font-weight:700;color:#8a5a10;margin-right:4px}
  html[data-theme="dark"] .nk-res-badge{color:#f0c46b}
  .nk-res-ans{margin-top:4px;padding:6px 8px;border-left:2.5px solid #d89b38;background:rgba(255,255,255,.6);border-radius:0 8px 8px 0;font-size:12px;line-height:1.55;color:var(--ink-soft)}
  html[data-theme="dark"] .nk-res-ans{background:rgba(0,0,0,.22)}
  .nk-res-snip{font-size:12px;line-height:1.55;color:var(--ink-soft)}
  .nk-res-snip mark,.nk-res-qa-btn mark,.nk-res-ans mark{background:rgba(247,220,142,.65);color:inherit;border-radius:3px;padding:0 2px}
  @media (max-width:380px){.nk-search-wrap{padding:9px 9px;border-radius:12px;margin-bottom:12px}.nk-search-row{gap:5px}.nk-search-box{padding:6px 8px}.nk-search-inp{font-size:12.5px}.nk-dict-btn{padding:6px 8px;font-size:12px;gap:3px}}
  .nk-sel-float{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:85;display:flex;align-items:center;gap:6px;padding:9px 15px;border-radius:999px;border:1px solid var(--sage);background:var(--card);color:var(--ink);box-shadow:0 8px 24px rgba(0,0,0,.18);font:inherit;font-size:13px;font-weight:700;cursor:pointer;max-width:calc(100vw - 32px);white-space:nowrap}
  .nk-sel-float[hidden]{display:none}
  .nk-swipe-hint{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:86;padding:8px 15px;border-radius:999px;background:rgba(28,24,18,.88);color:#FFF5DE;font-size:12.5px;font-weight:600;box-shadow:0 8px 22px rgba(0,0,0,.22);pointer-events:none;white-space:nowrap;transition:opacity .16s ease}
  .nk-swipe-hint[hidden]{display:none}
  /* 편을 넘길 때 달력 월 숫자처럼 숫자만 크게 떠올랐다 사라집니다 */
  .nk-seq-flash{position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:87;pointer-events:none;opacity:0;font-family:var(--serif);font-weight:600;line-height:1;font-size:clamp(72px,24vw,124px);color:var(--sage);text-shadow:0 2px 18px var(--card),0 0 42px var(--card);white-space:nowrap}
  .nk-seq-flash.long{font-size:clamp(54px,18vw,96px)}
  @keyframes nkCoachArrows{0%,100%{transform:translateX(0);opacity:.78}50%{transform:translateX(-4px);opacity:1}}
  @keyframes nkCoachArrowsR{0%,100%{transform:translateX(0);opacity:.78}50%{transform:translateX(4px);opacity:1}}
  .nk-swipe-coach{position:fixed;left:50%;top:62%;transform:translate(-50%,-50%) scale(.96);z-index:92;width:162px;height:162px;border-radius:50%;border:1.5px solid rgba(216,155,56,.58);background:radial-gradient(circle at 38% 30%,rgba(255,250,238,.94),rgba(244,236,216,.92));box-shadow:0 16px 40px rgba(0,0,0,.22),inset 0 0 22px rgba(216,155,56,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:16px;box-sizing:border-box;color:#2c251c;opacity:0;pointer-events:none;transition:opacity .48s ease,transform .48s ease}
  html[data-theme="dark"] .nk-swipe-coach{background:radial-gradient(circle at 38% 30%,rgba(38,34,26,.95),rgba(24,21,16,.94));color:#FFF5DE}
  .nk-swipe-coach.is-show{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}
  .nk-swipe-coach[hidden]{display:none}
  .nk-swipe-coach-ico{display:flex;align-items:center;gap:10px;color:var(--sage)}
  .nk-swipe-coach-ico svg{width:22px;height:22px}
  .nk-swipe-coach-ico svg:first-child{animation:nkCoachArrows 1.4s ease-in-out infinite}
  .nk-swipe-coach-ico svg:last-child{animation:nkCoachArrowsR 1.4s ease-in-out infinite}
  .nk-swipe-coach b{font-family:var(--serif);font-size:13.5px;line-height:1.35;font-weight:700}
  .nk-swipe-coach span{font-size:11.5px;color:var(--ink-soft);line-height:1.35}
  .nk-sel-float svg{width:15px;height:15px;color:var(--sage);flex:none}
  .nk-sel-float span{overflow:hidden;text-overflow:ellipsis}
  .nk-sg-float{position:fixed;left:0;top:0;right:auto;bottom:auto;transform:none;z-index:86;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1px solid var(--sage);background:var(--card);color:var(--ink);box-shadow:0 8px 24px rgba(0,0,0,.18);font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;max-width:calc(100vw - 16px)}
  .nk-sg-float[hidden]{display:none}
  .nk-sg-float svg{width:15px;height:15px;color:var(--sage);flex:none}
  .nk-sg-float:active{transform:scale(.96)}
  .nk-note-float{position:fixed;left:0;top:0;right:auto;bottom:auto;transform:none;z-index:86;display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid #d89b38;background:var(--card);color:var(--ink);box-shadow:0 8px 24px rgba(0,0,0,.18);font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
  .nk-note-float[hidden]{display:none}
  .nk-note-float:active{transform:scale(.96)}
  .nk-note-del{display:flex;gap:8px;margin-top:12px}
  .nk-note-del button{flex:1;padding:9px 0;border-radius:999px;border:1px solid #d89b38;background:rgba(216,155,56,.14);color:var(--ink);font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
  .nk-note-del button.is-no{border-color:var(--line);background:transparent}
  .nk-note-del-btn{margin-left:6px;padding:2px 10px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink-soft);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;vertical-align:1px}
  .nk-note-confirm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(78%,260px);box-sizing:border-box;padding:14px 16px;border-radius:14px;border:1px solid #d89b38;background:var(--card);box-shadow:0 12px 32px rgba(0,0,0,.28);text-align:center;z-index:2}
  .nk-note-confirm[hidden]{display:none}
  .nk-note-confirm p{font-size:13.5px;font-weight:700;color:var(--ink)}
  .nk-note-word{text-decoration:underline;text-decoration-color:#b9b3a4;text-decoration-thickness:2px;text-underline-offset:3px}
  .nk-note-word.is-done{text-decoration-color:#d89b38}
  .nk-note-btn{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;margin:0 1px;padding:0;border-radius:50%;border:1px solid #b9b3a4;background:#e8e4d8;color:#8a8574;font:inherit;font-size:11px;font-weight:800;line-height:1;vertical-align:super;cursor:pointer}
  .nk-note-btn::after{content:"?"}
  .nk-note-btn.is-done{border-color:#d89b38;background:#f3d98b;color:#7a5205}
  html[data-theme="dark"] .nk-note-btn{background:#33362f;color:#b9b3a4}
  html[data-theme="dark"] .nk-note-btn.is-done{background:#8a6a1f;color:#ffe9a8}
  .nk-note-btn.is-req{border-color:var(--nk-req);background:#e9bd55;color:#7a5205}
  html[data-theme="dark"] .nk-note-btn.is-req{border-color:var(--nk-req);background:rgba(194,106,51,.22);color:var(--nk-req)}
  .nk-note-pop{--nk-arrow-x:50%;position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:94;width:min(92vw,420px);box-sizing:border-box;padding:16px 18px;border-radius:16px;border:1px solid #d89b38;background:var(--card);color:var(--ink);box-shadow:0 16px 40px rgba(0,0,0,.25)}
  .nk-note-pop[hidden]{display:none}
  .nk-note-arrow{position:absolute;top:-8px;left:var(--nk-arrow-x);width:14px;height:14px;box-sizing:border-box;background:var(--card);border-left:1px solid #d89b38;border-top:1px solid #d89b38;transform:translateX(-50%) rotate(45deg);pointer-events:none}
  .nk-note-pop.is-above .nk-note-arrow{top:auto;bottom:-8px;border-left:0;border-top:0;border-right:1px solid #d89b38;border-bottom:1px solid #d89b38}
  .nk-note-pop h3{margin:0 28px 8px 0;font-size:16px}
  .nk-note-pop p{margin:0;font-size:14px;line-height:1.65;color:var(--ink-soft);white-space:pre-line}
  .nk-note-pop mark{background:rgba(247,220,142,.85);color:inherit;border-radius:3px;padding:0 2px}
  html[data-theme="dark"] .nk-note-pop mark{background:rgba(247,220,142,.45)}
  .nk-note-pop .nk-note-by{margin-top:10px;font-size:11.5px;opacity:.65}
  .nk-note-x{position:absolute;top:8px;right:10px;border:0;background:none;color:inherit;font-size:20px;cursor:pointer;padding:4px}
  html[data-theme="dark"] .nk-sg-float{background:#232720;border-color:#86a88d;color:#f5f1e6;box-shadow:0 8px 24px rgba(0,0,0,.5)}
  @keyframes nkFlash{0%{background:rgba(247,220,142,.55)}100%{background:transparent}}
  .nk-flash{animation:nkFlash 1.8s ease-out}
  @keyframes nkWordBlink{0%{background:rgba(247,210,95,.32);box-shadow:0 0 0 0 rgba(216,155,56,0)}50%{background:rgba(247,210,95,.98);box-shadow:0 0 0 4px rgba(216,155,56,.38)}100%{background:rgba(247,210,95,.55);box-shadow:inset 0 -2px 0 rgba(216,155,56,.55)}}
  .nk-word-hit{border-radius:4px;padding:0 2px;color:inherit;animation:nkWordBlink .42s ease-in-out 3 forwards}
  .nk-word-hit.is-multi{cursor:pointer}
  .nk-word-idx{font-size:10px;font-weight:700;color:#8a5a10;background:rgba(255,255,255,.78);border:1px solid rgba(216,155,56,.45);border-radius:999px;padding:0 4px;margin-left:3px;vertical-align:super;line-height:1.3}
  html[data-theme="dark"] .nk-word-idx{color:#f7dc8e;background:rgba(0,0,0,.45)}
  .nikaya-saved-wrap{width:84px;height:84px;flex-direction:column;gap:3px;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.65),transparent 55%),var(--sage-soft);border:1.5px solid var(--sage);justify-content:center;box-sizing:border-box;font:inherit;color:inherit;padding:0;box-shadow:0 2px 8px rgba(90,110,80,.18),inset 0 0 0 3px rgba(255,255,255,.35);transition:background .2s ease,border-color .2s ease,transform .12s ease}
  .nikaya-saved-wrap:active{transform:scale(.96)}
  .nikaya-saved-wrap.is-saved{background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.7),transparent 55%),#f3d98b;border-color:#d9b84f;color:#5c4a12}
  .nikaya-save-check{width:15px;height:15px;flex:none;border:1.5px solid currentColor;border-radius:4px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;font-size:11px;line-height:1;font-weight:800;color:#fff;background:transparent;pointer-events:none}
  .nikaya-saved-wrap.is-saved .nikaya-save-check{background:var(--sage);border-color:var(--sage)}
  .nikaya-saved-wrap.is-saved .nikaya-save-check::after{content:"✓"}
  .nikaya-saved-wrap #nikayaContTxt,.nikaya-saved-wrap .nikaya-saved-count{pointer-events:none}
  .nikaya-saved-count{position:absolute;top:-5px;right:-4px;padding:1px 6px;border-radius:999px;background:var(--sage);color:#fff;font-size:10px;font-weight:700;line-height:1.5}
  .nikaya-saved-count[hidden]{display:none}
  .nikaya-tts-row{justify-content:flex-start}
  .nikaya-tts-row>*{flex:none}
  .nikaya-saved-wrap{margin-left:auto;min-width:0;flex:0 1 auto;font-weight:600;-webkit-touch-callout:none}
  .nikaya-saved-wrap #nikayaContTxt{overflow:hidden;text-overflow:ellipsis}
  .nikaya-cont{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:12px;color:var(--ink-soft);white-space:nowrap;cursor:pointer;user-select:none;-webkit-touch-callout:none}
  .nikaya-cont input{width:15px;height:15px;margin:0;accent-color:var(--sage);flex:none}
  .nikaya-cont.is-disabled{opacity:.45;cursor:default}
  .nikaya-cont + .nikaya-saved-wrap{margin-left:0}
  .nikaya-circle-row{display:inline-flex;align-items:center;justify-content:center;gap:4px;background:transparent;border:0;padding:2px 5px;margin:0;font:inherit;color:inherit;cursor:pointer;border-radius:999px;line-height:1.25;white-space:nowrap}
  .nikaya-saved-wrap .nikaya-cont{margin:0;font-size:12px}
  .nikaya-picker .ring-progress{stroke:url(#nkRingGrad)}
  @media (max-width:380px){
    .nikaya-tts-row{gap:5px}
    .nikaya-tts-row .tts-btn{padding:5px 7px;font-size:11px}
    .nikaya-tts-row .nikaya-btn{padding:7px 8px;font-size:11.5px}
    .nikaya-saved-wrap{font-size:11px;gap:2px;width:76px;height:76px}
    .nikaya-saved-wrap .nikaya-cont{font-size:11px}
    .nikaya-save-check{width:13px;height:13px}
    .nikaya-cont{font-size:11px;gap:3px}
    .nikaya-cont input{width:13px;height:13px}
  }
  .nk-hanja-pop{position:absolute;transform:translate(-50%,-130%);margin-left:-20px;z-index:30;background:#fff8e6;border:1px solid #c9a86a;border-radius:10px;padding:4px 8px;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,.18);white-space:nowrap}
  .nk-hanja{position:relative;background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline dotted;cursor:pointer}
  .nk-sent{transition:background .3s ease,color .3s ease;border-radius:4px;padding:2px 3px;margin:0 -3px}
  .nk-sent.active{background:#F6DF78;color:#1A1A1A;border-bottom:2px solid #C89B4B;box-decoration-break:clone;-webkit-box-decoration-break:clone}
  html[data-theme="dark"] .nk-sent.active{background:rgba(200,155,75,.34);color:#FFF5DE;border-bottom:2px solid #E5B968}
  .nk-p{margin:0 0 12px;padding:3px 6px;border-radius:8px;transition:background .25s ease}
  .nk-p:last-child{margin-bottom:0}
  .nk-p.active{background:rgba(215,176,84,.24);box-shadow:inset 3px 0 0 var(--sage)}
  html[data-theme="dark"] .nk-p.active{background:rgba(215,176,84,.22)}
  .nk-q{display:inline-block;margin:14px 0 6px;padding:2px 10px;border:1px solid var(--line);border-radius:999px;background:var(--gold-soft);color:var(--ink-soft);font-size:12.5px;letter-spacing:.02em}
  .nk-q:first-child{margin-top:0}
  .nk-l-row{margin:14px 0 6px}
  .nk-l-row:first-child{margin-top:0}
  .nk-l{display:inline-flex;align-items:center;padding:2px 11px;border:1px solid rgba(56,72,120,.32);border-radius:999px;background:rgba(62,78,125,.11);color:#384A7D;font:inherit;font-size:12.5px;font-weight:700;line-height:1.5;letter-spacing:.02em;white-space:nowrap;cursor:pointer}
  html[data-theme="dark"] .nk-l{border-color:rgba(147,165,216,.34);background:rgba(104,122,178,.15);color:#93A5D8}
  .nk-l:active{transform:scale(.96)}
  .nk-p.nk-buddha{padding:6px 10px 6px 12px;background:var(--gold-soft);box-shadow:inset 3px 0 0 var(--gold);font-weight:600}
  .nk-p.nk-pali{position:relative;margin-top:-6px;padding-left:12px;font-size:13px;line-height:1.6;color:var(--ink-soft);font-style:italic}
  .nk-pali-txt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .nk-p.nk-pali.has-more:not(.is-open) .nk-pali-btn{position:absolute;right:0;bottom:0;margin-top:0;padding:0 6px 0 16px;border:none;border-radius:0 6px 6px 0;background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(252,250,245,.95) 22%,rgba(252,250,245,.99) 100%);color:var(--sage);font:inherit;font-size:11.5px;font-style:normal;font-weight:700;line-height:1.6}
  .nk-p.nk-pali.has-more:not(.is-open) .nk-pali-btn::before{content:'… ';color:var(--ink-soft);font-weight:400}
  html[data-theme="dark"] .nk-p.nk-pali.has-more:not(.is-open) .nk-pali-btn{background:linear-gradient(90deg,rgba(24,26,24,0) 0%,rgba(24,26,24,.94) 24%,rgba(24,26,24,.98) 100%)}
  .nk-p.nk-pali.is-open .nk-pali-txt{display:inline;-webkit-line-clamp:unset;overflow:visible}
  .nk-pali-btn{display:inline-flex;align-items:center;gap:3px;margin-left:6px;padding:1px 8px;border-radius:999px;border:1px solid var(--line);background:var(--card-2);color:var(--ink-soft);font:inherit;font-size:11px;font-style:normal;font-weight:600;cursor:pointer;line-height:1.4;vertical-align:middle}
  .nk-pali-btn[hidden]{display:none}
  .nk-pali-btn svg{width:12px;height:12px;flex:none;color:var(--sage)}
`;
const NIKAYA_HTML = `    <div class="card nikaya-card">
      <div class="nikaya-head">
        <div class="nikaya-title-wrap"><h2>📖 초기경전 니까야</h2><button type="button" class="menu-new-badge" id="nikayaNew" hidden aria-expanded="false" aria-controls="nikayaNewPop" aria-label="새로 추가된 편 목록 보기"></button></div>
        <span class="nikaya-badge-wrap" id="nikayaBadgeWrap"><button type="button" class="nikaya-badge" id="nikayaBadge" aria-expanded="false" aria-controls="nikayaQuickPop">불러오는 중…</button></span>
        <div class="nk-quick-pop" id="nikayaQuickPop" hidden></div>
        <div class="nk-quick-pop" id="nikayaNewPop" hidden></div>
      </div>
      <div class="nk-search-wrap" id="nikayaSearchWrap">
        <div class="nk-search-row">
        <div class="nk-search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          <input type="search" class="nk-search-inp" id="nikayaSearchInp" autocomplete="off" placeholder="질문·주제·단어 검색 (또는 본문 단어 꾹 누르기)" aria-label="니까야 검색">
          <button type="button" class="nk-search-clr" id="nikayaSearchClr" hidden aria-label="검색 지우기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>
        <button type="button" class="nk-dict-btn" id="nkDictBtn" aria-expanded="false" aria-controls="nkDict"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg><span>각주 사전</span></button>
        <div class="nk-dict" id="nkDict" hidden></div>
        </div>
        <div class="nk-search-chips" id="nikayaSearchChips" hidden></div>
        <div class="nk-search-res" id="nikayaSearchRes" hidden></div>
      </div>
      <div class="nikaya-tts-row">
        <button class="tts-btn" id="nikayaTtsBtn" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" stroke="none"/><path d="M15 9.5a4 4 0 0 1 0 5"/><path d="M17.5 7a7.5 7.5 0 0 1 0 10"/></svg><span>글 듣기</span></button>
        <button class="tts-btn" id="nikayaTtsCfgBtn" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg><span>라디오 끄기 ▾</span></button>
        <div class="tts-pop nikaya-tts-pop" id="nikayaTtsPop" hidden>
          <div class="tts-pop-opts" role="group" aria-label="글 듣기 배경 라디오">
            <button class="tts-opt" type="button" data-tts-bg="off" aria-pressed="true">라디오 끄기</button>
            <button class="tts-opt" type="button" data-tts-bg="meditation" aria-pressed="false">라디오 명상 (글 끝나면 꺼짐)</button>
            <button class="tts-opt" type="button" data-tts-bg="nature" aria-pressed="false">라디오 자연 (글 끝나면 꺼짐)</button>
            <button class="tts-opt" type="button" data-tts-bg="keep" aria-pressed="false">기존 라디오 계속 듣기</button>
          </div>
          <div class="tts-pop-foot">
            <label class="tts-restart"><input type="checkbox" id="nikayaTtsResetBtn"><span>처음부터 다시 듣기</span></label>
          </div>
        </div>
        <div class="tts-cont nikaya-saved-wrap" id="nikayaContWrap" role="group" aria-label="저장과 이어듣기" title="저장을 짧게 누르면 저장·해제, 동그라미를 길게 누르면 골라 듣기"><button type="button" class="nikaya-circle-row" id="nikayaSaveBtn" aria-pressed="false" aria-label="이 편 저장"><span class="nikaya-save-check" aria-hidden="true"></span><span id="nikayaContTxt">저장</span></button><label class="nikaya-cont nikaya-circle-row is-disabled" id="nikayaSavedContWrap"><input type="checkbox" id="nikayaSavedContChk" disabled><span>이어듣기</span></label><span class="nikaya-saved-count" id="nikayaSavedCount" hidden></span><span class="tts-rotary tts-rotary-prev" id="nkRotaryPrev" hidden aria-hidden="true"><span class="tts-rotary-item prev2" id="nkRotaryPrev2"></span><span class="tts-rotary-item prev1" id="nkRotaryPrev1"></span></span><span class="tts-rotary tts-rotary-next" id="nkRotaryNext" hidden aria-hidden="true"><span class="tts-rotary-item next" id="nkRotaryNextTitle"></span></span></div>
      </div>
      <p class="nikaya-meta" id="nikayaMeta"></p>
      <h3 class="nikaya-title" id="nikayaTitle"></h3>
      <p class="nikaya-sub" id="nikayaSub"></p>
      <div class="nk-ep-notes" id="nkEpNotes" hidden aria-label="이 편 각주"></div>
      <div class="nikaya-body" id="nikayaBody">경전을 불러오고 있습니다…</div>
      <p class="nikaya-foot-info" id="nikayaInfo"></p>
      <div class="nikaya-nav">
        <button type="button" class="nikaya-btn" id="nikayaPrevBtn" disabled>◀ 이전</button>
        <select class="nikaya-sel" id="nikayaSelect" aria-label="니까야 편 선택"></select>
        <button type="button" class="nikaya-btn" id="nikayaNextBtn" disabled>다음 ▶</button>
      </div>
    </div>
  </section>
`;

export function mountNikaya(panelEl, ctx){
  if (!document.getElementById('nikaya-page-style')){
    const st = document.createElement('style');
    st.id = 'nikaya-page-style';
    st.textContent = NIKAYA_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = NIKAYA_HTML;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const { toast, showTab, hasSpeech, menuBadgeNikaya } = ctx;
  const { createSavedPicker, createSavedScrollGuard, highlightSavedChunk, savedPickerCleanTtsText, savedPickerForgetSaved, savedPickerItems, savedPickerRemoveSaved, savedPickerResolveStartCont, savedPickerRotateTo, savedPickerSentenceChunks, savedPickerShortTitle, savedPickerToggleSaved, savedTtsAudioStart, savedTtsAudioStop, savedTtsCancelSpeech, speakSavedChunk, updateSavedRotaryTitles } = ctx.saved;
  const todayKey = () => ctx.getToday();
  let nikayaOpen = false;

const nikayaState = { catalog: null, chunks: {}, items: [], seq: Number(localStorage.getItem('shimteo.nikaya.seq') || 1), ttsOn: false, ttsGen: 0 };
/* 쉬는 글 TTS와 같은 방식: 문장 하이라이트·저장글 이어듣기.
   저장 목록과 이어듣기 체크는 니까야용으로 기기에 두고, 듣던 위치는 저장하지 않습니다.
   새로고침·재실행해도 이어듣기 체크는 그대로 이어지고,
   같은 세션에서 탭만 옮겼다 돌아오면 읽던 위치에서 이어 듣습니다. */
const NIKAYA_SAVED_LS = 'shimteo.nikaya.saved';
try { localStorage.removeItem('shimteo.nikaya.pos'); } catch(e){}
nikayaState.savedSeqs = []; nikayaState.savedCont = false; nikayaState.savedMode = false;
nikayaState.ttsPaused = false; nikayaState.ttsChunks = []; nikayaState.ttsIdx = 0;
let nkScrollGuard = null; /* 공통 스크롤 5초 대기(아래에서 만듭니다) */
/* 쉬는 글 로터리와 같은 표시 기록(메모리만): 들은 편은 저장에서 빠져도
   체크 표시로 로터리와 표기 위에 남고, 새로고침하면 사라집니다 */
nikayaState.savedHistorySeqs = []; nikayaState.savedDoneSeqs = new Set(); nikayaState.pickerOrderSeqs = [];
/* 이어듣기 체크는 새로고침·재실행해도 기기에 저장된 상태로 복원합니다 */
/* 저장글 안정 식별자: seq는 재정렬로 밀릴 수 있어 경전 id+segStart를 함께 저장합니다.
   불러올 때는 식별자로 현재 seq를 다시 찾으므로 번호가 또 밀려도 깨지지 않습니다.
   옛 형식(seq만 있음, 67편 시절)은 2026-12-20 재정렬 분리 지점(옛 seq 1·3·14·27·29·31·38)
   기준으로 한 번 변환합니다. 분리된 편 자체를 저장했던 경우는 앞부분으로 둡니다. */
const NK_SPLIT_OLD_SEQS = [1, 3, 14, 27, 29, 31, 38];
nikayaState.savedKeys = {}; nikayaState.pendingSavedKeys = null;
(function loadNikayaSaved(){
  let sv = null;
  try { sv = JSON.parse(localStorage.getItem(NIKAYA_SAVED_LS) || 'null'); } catch(e){}
  const ids = (sv && Array.isArray(sv.ids)) ? [...new Set(sv.ids.filter(n => Number.isInteger(n) && n > 0))] : [];
  nikayaState.savedCont = !!(sv && sv.cont === true);
  if (sv && sv.rev >= 2 && Array.isArray(sv.keys)){
    nikayaState.savedSeqs = ids;
    nikayaState.pendingSavedKeys = sv.keys.filter(k => typeof k === 'string' && k.includes('|'));
    ids.forEach((seq, i) => { if (sv.keys[i]) nikayaState.savedKeys[seq] = sv.keys[i]; });
  } else {
    nikayaState.savedSeqs = ids.map(old => old + NK_SPLIT_OLD_SEQS.filter(x => x < old).length);
    if (ids.length) nikayaState.savedMigrated = true;
  }
  /* 현재 편 위치도 같은 기준으로 한 번만 변환합니다 */
  try {
    if (localStorage.getItem('shimteo.nikaya.seqRev') !== '2'){
      const cur = nikayaState.seq;
      if (cur > 1 && cur <= 67) nikayaState.seq = cur + NK_SPLIT_OLD_SEQS.filter(x => x < cur).length;
      localStorage.setItem('shimteo.nikaya.seqRev', '2');
    }
  } catch(e){}
})();
function nikayaKeyOfSeq(seq){
  if (nikayaState.savedKeys[seq]) return nikayaState.savedKeys[seq];
  const item = nikayaState.items.find(x => x.seq === seq)
    || (nikayaState.fullOrder || []).find(x => x.seq === seq);
  if (item && item.id && item.segStart){
    const key = item.id + '|' + item.segStart;
    nikayaState.savedKeys[seq] = key;
    return key;
  }
  return null;
}
function persistNikayaSaved(){
  const keys = nikayaState.savedSeqs.map(seq => nikayaKeyOfSeq(seq));
  try { localStorage.setItem(NIKAYA_SAVED_LS, JSON.stringify({ ids: nikayaState.savedSeqs, keys, cont: !!nikayaState.savedCont, rev: 2 })); } catch(e){}
}
function resolveNikayaSavedKeys(){
  const pending = nikayaState.pendingSavedKeys;
  if (!pending || !pending.length || !nikayaState.fullOrder) return;
  const byKey = {};
  nikayaState.fullOrder.forEach(x => { if (x.id && x.segStart) byKey[x.id + '|' + x.segStart] = x.seq; });
  const resolved = [];
  pending.forEach(key => {
    const seq = byKey[key];
    if (seq && !resolved.includes(seq)){ resolved.push(seq); nikayaState.savedKeys[seq] = key; }
  });
  /* 식별자로 못 찾은 편은 버리지 않고 기존 seq를 그대로 둡니다 */
  nikayaState.savedSeqs.forEach(seq => { if (!resolved.includes(seq) && !nikayaState.savedKeys[seq]) resolved.push(seq); });
  nikayaState.savedSeqs = resolved;
  nikayaState.pendingSavedKeys = null;
  persistNikayaSaved();
  updateNikayaSavedUi();
}
function nikayaPos(){ return null; }
function saveNikayaPos(){
  try { localStorage.removeItem('shimteo.nikaya.pos'); } catch(e){}
}
const NK_ICON = {
  play:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" stroke="none"/><path d="M15 9.5a4 4 0 0 1 0 5"/><path d="M17.5 7a7.5 7.5 0 0 1 0 10"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  resume:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  bookmark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>'
};
function updateNikayaTtsBtn(){
  const btn = $('#nikayaTtsBtn'); if (!btn) return;
  btn.classList.toggle('playing', nikayaState.ttsOn);
  btn.setAttribute('aria-pressed', String(nikayaState.ttsOn));
  const resumable = nikayaState.ttsPaused;
  btn.innerHTML = nikayaState.ttsOn ? NK_ICON.pause + '<span>잠깐 멈춤</span>'
    : resumable ? NK_ICON.resume + '<span>이어 듣기</span>'
    : NK_ICON.play + '<span>글 듣기</span>';
  updateNikayaSavedUi();
}
function nikayaTitleOf(seq){
  /* 로터리 표시 제목: '범망경 - 소제목'처럼 경전 이름 뒤에 소제목을 붙입니다.
     제목 끝 괄호(한문·빨리어)는 빼고, 소제목이 없으면 기존 제목만 씁니다. */
  /* 아직 묶음을 불러오지 않은 편은 순서표(order)의 제목·소제목으로 먼저 보여줍니다.
     새로 들어올 때 로터리 위 이전글·아래 다음글이 '6편'처럼 번호로만 나오지 않게 하기 위함입니다. */
  const item = nikayaState.items.find(x => x.seq === seq)
    || (nikayaState.order || []).find(x => x.seq === seq);
  if (!item) return seq + '편';
  const title = String(item.title || '').trim();
  const sub = String(item.sub || '').trim();
  if (!sub) return title;
  const base = title.replace(/\s*[（(][^）)]*[）)]\s*$/, '').trim() || title;
  return base + ' - ' + sub;
}
function shortNikayaTitle(seq, maxLen){ return savedPickerShortTitle(nikayaTitleOf(seq), maxLen); }
function updateNikayaSavedUi(){
  const n = nikayaState.savedSeqs.length;
  const wrap = $('#nikayaContWrap'), txt = $('#nikayaContTxt'), cnt = $('#nikayaSavedCount');
  const isSaved = nikayaState.savedSeqs.includes(nikayaState.seq);
  if (wrap){ wrap.classList.toggle('is-saved', isSaved); }
  const saveBtn = $('#nikayaSaveBtn'); if (saveBtn) saveBtn.setAttribute('aria-pressed', String(isSaved));
  if (txt) txt.textContent = '저장';
  if (cnt){ cnt.hidden = !n; cnt.textContent = n + '편'; }
  if (typeof nkPicker !== 'undefined' && nkPicker) nkPicker.syncCont();
  const base = n >= 2 ? '저장된 ' + n + '편 이어듣기' : '저장된 글 듣기';
  /* 바닥 로터리 표기(위 이전·이이전, 아래 다음)는 공통 세트가 그립니다 */
  updateSavedRotaryTitles({
    prevWrap:()=>$('#nkRotaryPrev'), nextWrap:()=>$('#nkRotaryNext'),
    prev1:()=>$('#nkRotaryPrev1'), prev2:()=>$('#nkRotaryPrev2'), nextTitle:()=>$('#nkRotaryNextTitle'),
    saved:()=>nikayaState.savedSeqs, history:()=>nikayaState.savedHistorySeqs,
    done:()=>nikayaState.savedDoneSeqs, current:()=>nikayaState.seq,
    shortTitle:shortNikayaTitle, baseLabel:()=>base,
    nextId:()=>{
      const curIdx = nikayaState.savedSeqs.indexOf(nikayaState.seq);
      return curIdx >= 0 ? (nikayaState.savedSeqs[curIdx + 1] || null) : (nikayaState.savedSeqs[0] || null);
    }
  });
  /* 순서표에도 제목이 없는 저장글이 있으면 그 묶음만 미리 불러와 제목을 채웁니다.
     한 번 시도한 편은 다시 시도하지 않아 불러오기 실패 때 반복 호출되지 않습니다. */
  if (nikayaState.catalog && n){
    const tried = nikayaState.savedTitleTried || (nikayaState.savedTitleTried = new Set());
    const missing = [...nikayaState.savedSeqs, ...(nikayaState.savedHistorySeqs || [])].filter(s => !tried.has(s)
      && !nikayaState.items.some(x => x.seq === s)
      && !(nikayaState.order || []).some(x => x.seq === s));
    if (missing.length){
      missing.forEach(s => tried.add(s));
      Promise.all(missing.map(s => ensureNikayaChunkFor(s)))
        .then(()=>updateNikayaSavedUi()).catch(()=>{});
    }
  }
  if (typeof syncNikayaPicker === 'function') syncNikayaPicker();
  if (typeof nkPicker !== 'undefined' && nkPicker){ if (n) nkPicker.maybeShowNudge(); else nkPicker.dismissNudge(); }
}
nkScrollGuard = createSavedScrollGuard({
  isPlaying:()=>nikayaState.ttsOn,
  getLayer:()=>(typeof nkPicker !== 'undefined' && nkPicker) ? nkPicker.layer : null,
  onResume:()=>{
    const el = $('#nikayaBody .nk-sent.active');
    if (el){ try { el.scrollIntoView({ behavior:'smooth', block:'center' }); } catch(err){} }
  }
});
function highlightNikayaChunk(idx){
  highlightSavedChunk({
    clearSelector:'#nikayaBody .nk-sent.active', idx,
    element: idx > 0 ? $('#nikayaBody .nk-sent[data-chunk="' + idx + '"]') : null,
    canScroll:()=>nkScrollGuard.canScroll()
  });
}
function pauseNikayaTts(){
  if (!nikayaState.ttsOn && !nikayaState.ttsPaused) { updateNikayaTtsBtn(); return; }
  nikayaState.ttsOn = false; nikayaState.ttsPaused = true; nikayaState.ttsGen++;
  saveNikayaPos();
  savedTtsCancelSpeech();
  savedTtsAudioStop();
  updateNikayaTtsBtn();
}
function stopNikayaTts(){
  /* 다른 편으로 옮길 때만 이어듣기를 남기지 않습니다.
     탭 이동은 pauseNikayaTts로 위치를 보존합니다(저장글은 유지). */
  const wasActive = nikayaState.ttsOn || nikayaState.ttsPaused;
  nikayaState.ttsOn = false; nikayaState.ttsPaused = false; nikayaState.ttsIdx = 0;
  nikayaState.savedCont = false; nikayaState.savedMode = false;
  persistNikayaSaved();
  nikayaState.ttsGen++;
  saveNikayaPos();
  if (wasActive){ savedTtsCancelSpeech(); savedTtsAudioStop(); }
  highlightNikayaChunk(-1);
  updateNikayaTtsBtn();
}
function cleanNikayaTtsText(t){ return savedPickerCleanTtsText(t);}
function nikayaChunksOf(item){
  /* 쉬는 글과 같은 문장 나누기·읽기 함수: 시작 지점만 '범망경'으로 넘깁니다.
     니까야 마커는 읽기 목록에서 뺍니다: [Q:...] 질문 배지 태그와 [P]빨리어[/P]는
     제외하되 질문 본문은 읽고, [B:ID]...[/B]는 태그만 벗겨 부처님 말씀을 읽습니다.
     [Q:...][B:ID]말씀[/B][/Q] 중첩도 배지만 빼고 말씀 본문만 읽습니다.
     빨리어 원문은 어떤 경로에서도 읽지 않습니다: [P] 문단뿐 아니라 제목·소제목·
     본문 괄호 안 빨리어(예: 암밧타경 (Ambaṭṭhasutta))와 마커 없이 섞인
     빨리어만 있는 문단도 뺍니다. 한문 괄호 중복 건너뛰기는 그대로입니다.
     마커 자리를 줄바꿈으로 바꿔 화면 문단·문장 번호와 하이라이트가 어긋나지 않게 합니다. */
  const stripPaliParen = t => String(t || '').replace(/\s*[（(][^）)]*[）)]/g, m =>
    (/[A-Za-zĀāĪīŪūṆṇṬṭḌḍḶḷṀṃṄṅÑñ]/.test(m) && !/[가-힣]/.test(m)) ? '' : m);
  const blankSentences = t => {
    const n = (String(t).match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []).filter(x => x.trim()).length;
    return Array(Math.max(1, n)).fill('….').join(' ');
  };
  const body = stripPaliParen(String(item.body || '')
    .replace(/\[P\][\s\S]*?\[\/P\]/g, '\n')
    .replace(/\[L:[^\]]*\]\s*/g, '')
    .replace(/\[Q:[^\]]*\]/g, '\n')
    .replace(/\[\/Q\]/g, '\n')
    .replace(/\[B:[^\]]*\]/g, '\n')
    .replace(/\[\/B\]/g, '\n'))
    .split('\n').map(line => {
      /* 닫히지 않은 [P]가 남아도 그 뒤 빨리어는 읽지 않습니다 */
      const pAt = line.indexOf('[P]');
      if (pAt >= 0) line = line.slice(0, pAt) + ' ' + blankSentences(line.slice(pAt + 3).replace(/\[\/P\]/g, ''));
      line = line.replace(/\[\/P\]/g, '');
      /* 마커 없는 옛 본문에 섞인 빨리어만 있는 문단도 읽지 않되,
         빈칸 문장 수만큼 자리를 남겨 화면 번호와 맞춥니다 */
      if (!/[가-힣]/.test(line) && (line.match(/[A-Za-zĀāĪīŪūṆṇṬṭḌḍḶḷṀṃṄṅÑñ]/g) || []).length >= 3)
        return blankSentences(line);
      return line;
    }).join('\n');
  return savedPickerSentenceChunks(
    item.group + ', ' + stripPaliParen(item.title) + (item.parts > 1 ? ', ' + item.parts + '회 중 ' + item.part + '회' : '') + (item.sub ? ', ' + stripPaliParen(item.sub) : ''),
    body, { startMarker:'범망경', skipDuplicateHanja:true });
}
async function finishNikayaTts(){
  const doneSeq = nikayaState.seq;
  nikayaState.ttsOn = false; nikayaState.ttsPaused = false; nikayaState.ttsIdx = 0;
  saveNikayaPos(doneSeq, 0);
  highlightNikayaChunk(-1);
  savedTtsAudioStop();
  if (nikayaState.savedMode){
    savedPickerRemoveSaved({
      saved:()=>nikayaState.savedSeqs, setSaved:v=>{ nikayaState.savedSeqs = v; },
      history:()=>nikayaState.savedHistorySeqs, setHistory:v=>{ nikayaState.savedHistorySeqs = v; },
      done:()=>nikayaState.savedDoneSeqs
    }, doneSeq, true);
    persistNikayaSaved();
    if (nikayaState.savedCont && nikayaState.savedSeqs.length){
      await renderNikayaSeq(nikayaState.savedSeqs[0]);
      window.scrollTo({top:0,behavior:'smooth'});
      /* 다음 편으로 넘어가는 짧은 사이 탭을 옮겨도 다른 탭에서 재생되지 않고,
         돌아와 이어 듣기를 누르면 이 편 처음부터 이어집니다 */
      nikayaState.ttsPaused = true; nikayaState.ttsIdx = 0;
      updateNikayaTtsBtn();
      const finishGen = nikayaState.ttsGen;
      setTimeout(()=>{ if (finishGen === nikayaState.ttsGen && ctx.getState().tab === 'nikaya' && nikayaState.ttsPaused) playNikayaTts(); }, 380);
      return;
    }
    nikayaState.savedMode = false;
    toast(nikayaState.savedSeqs.length ? '저장된 경전을 들었습니다 🪷' : '저장된 경전을 모두 들었습니다 🪷');
  } else {
    toast('경전 한 편을 다 들었습니다 🪷');
  }
  updateNikayaTtsBtn();
}
function speakNikayaChunk(myGen){
  speakSavedChunk({
    chunks:()=>nikayaState.ttsChunks,
    getIndex:()=>nikayaState.ttsIdx, setIndex:v=>{ nikayaState.ttsIdx = v; },
    isActive:()=>nikayaState.ttsOn && myGen === nikayaState.ttsGen,
    begin:()=>myGen, isCurrent:t=>t === nikayaState.ttsGen,
    highlight:highlightNikayaChunk,
    onFinish:()=>finishNikayaTts(),
    onError:()=>pauseNikayaTts(),
    onCatch:()=>pauseNikayaTts()
  });
}
function playNikayaTts(){
  if (!hasSpeech) { toast('이 기기에서는 음성 듣기를 지원하지 않습니다.'); return; }
  const cur = nikayaState.items.find(x => x.seq === nikayaState.seq);
  if (!cur) return;
  const _ts = ctx.todaySound && ctx.todaySound(); if (_ts && _ts.isPlaying()) { try { _ts.pauseTts(); } catch(e){} }
  nikayaState.ttsGen++;
  savedTtsCancelSpeech();
  nikayaState.ttsChunks = nikayaChunksOf(cur);
  nikayaState.ttsIdx = (nikayaState.ttsPaused && nikayaState.ttsIdx < nikayaState.ttsChunks.length) ? nikayaState.ttsIdx : 0;
  nikayaState.ttsOn = true; nikayaState.ttsPaused = false;
  /* 배경음·라디오 볼륨·Wake Lock 순서는 공통 세트가 정합니다 */
  savedTtsAudioStart(null, ()=>updateNikayaTtsBtn());
  const myGen = nikayaState.ttsGen;
  setTimeout(()=>speakNikayaChunk(myGen), 80);
}
async function startNikayaSaved(seq, opts){
  if (!nikayaState.savedSeqs.length) return;
  nikayaState.savedSeqs = savedPickerRotateTo(nikayaState.savedSeqs, seq || nikayaState.savedSeqs[0]);
  nikayaState.savedMode = true;
  /* 로터리에서 다른 글을 선택·재생해도 이어듣기 체크는 기존 상태를 따라갑니다 */
  nikayaState.savedCont = savedPickerResolveStartCont(opts && opts.single, nikayaSavedContChk && nikayaSavedContChk.checked, true);
  persistNikayaSaved();
  if (typeof nkPicker !== 'undefined' && nkPicker) nkPicker.syncCont();
  if (opts && opts.single){ saveNikayaPos(nikayaState.savedSeqs[0], 0); nikayaState.ttsIdx = 0; }
  await renderNikayaSeq(nikayaState.savedSeqs[0]);
  window.scrollTo({top:0,behavior:'smooth'});
  playNikayaTts();
}
const nikayaTtsBtn = $('#nikayaTtsBtn');
if (nikayaTtsBtn) nikayaTtsBtn.addEventListener('click', ()=>{ if (nikayaState.ttsOn) pauseNikayaTts(); else playNikayaTts(); });
const nikayaTtsResetBtn = $('#nikayaTtsResetBtn');
if (nikayaTtsResetBtn) nikayaTtsResetBtn.addEventListener('change', ()=>{
  if (!nikayaTtsResetBtn.checked) return;
  nikayaTtsResetBtn.checked = false;
  const pop = $('#nikayaTtsPop'), cfg = $('#nikayaTtsCfgBtn');
  if (pop) pop.hidden = true;
  if (cfg) cfg.setAttribute('aria-expanded', 'false');
  saveNikayaPos(nikayaState.seq, 0);
  nikayaState.ttsIdx = 0; nikayaState.ttsPaused = false;
  highlightNikayaChunk(-1);
  playNikayaTts();
});
const nikayaContWrap = $('#nikayaContWrap');
const nikayaSavedContChk = $('#nikayaSavedContChk');
function toggleNikayaSaveCurrent(){
  const seq = nikayaState.seq;
  const added = savedPickerToggleSaved({
    saved:()=>nikayaState.savedSeqs, setSaved:v=>{ nikayaState.savedSeqs = v; },
    history:()=>nikayaState.savedHistorySeqs, setHistory:v=>{ nikayaState.savedHistorySeqs = v; },
    done:()=>nikayaState.savedDoneSeqs,
    order:()=>nikayaState.pickerOrderSeqs, setOrder:v=>{ nikayaState.pickerOrderSeqs = v; },
    /* 저장·해제가 이어듣기 체크를 바꾸지 않습니다(체크돼 있으면 유지, 아니면 해제 유지).
       저장글이 0개가 될 때의 기존 비활성·해제 처리만 그대로 둡니다. */
    clearContWhenEmpty:true, setCont:v=>{ nikayaState.savedCont = v; }
  }, seq);
  toast(added ? '저장했습니다. 동그라미를 길게 누르면 골라 들을 수 있어요' : '저장을 해제했습니다');
  persistNikayaSaved(); updateNikayaTtsBtn();
}
if (nikayaContWrap) nikayaContWrap.addEventListener('click', e=>{
  /* 이어듣기 체크는 저장 토글과 따로 작동합니다(길게 누른 뒤 클릭은 막음) */
  const suppressed = typeof nkPicker !== 'undefined' && nkPicker && Date.now() < nkPicker.suppressUntil;
  if (e.target.closest && e.target.closest('#nikayaSavedContWrap')){
    if (suppressed) e.preventDefault();
    return;
  }
  e.preventDefault();
  if (suppressed) return;
  /* 위·아래 이전/다음 편 제목을 누르면 저장 토글이 아니라 로터리를 엽니다 */
  if (e.target.closest && e.target.closest('.tts-rotary')){
    if (nikayaState.savedSeqs.length || nikayaState.savedHistorySeqs.length) showNikayaPicker(e.clientX, e.clientY);
    return;
  }
  toggleNikayaSaveCurrent();
});
/* 길게 눌러 로터리 열기는 아래 createSavedPicker 세트가 함께 붙입니다 */

/* 니까야 로터리: 공통 함수에 니까야 데이터·재생만 옵션으로 넘깁니다.
배경 그림 없음, 읽기 시작은 '범망경', 저장 키는 니까야용으로 분리. */
var nkPicker = createSavedPicker({
    storageKey: NIKAYA_SAVED_LS,
    readStart: '범망경',
    skipDuplicateHanja: true,
    className: 'nikaya-picker',
    ariaLabel: '저장된 경전 고르기',
    ringGradId: 'nkRingGrad',
    datasetKey: 'seq',
    parseId: v => Number(v),
    anchor: ()=>$('#nikayaContWrap'),
    nudge: {
      id: 'nikayaSavedNudge',
      lsKey: 'shimteo.nikaya.savedNudge',
      container: () => document.querySelector('.nikaya-tts-row'),
      placement: 'below'
    },
    canShow: ()=>!!(nikayaState.savedSeqs.length || nikayaState.savedHistorySeqs.length),
    items: ()=>{
      nikayaState.pickerOrderSeqs = savedPickerItems(nikayaState.savedSeqs, nikayaState.savedHistorySeqs, nikayaState.pickerOrderSeqs);
      return [...nikayaState.pickerOrderSeqs];
    },
    contControl: {
      checkbox:()=>$('#nikayaSavedContChk'), wrap:()=>$('#nikayaSavedContWrap'),
      get:()=>nikayaState.savedCont, set:v=>{ nikayaState.savedCont = v; },
      disableWhenEmpty:true, syncWhenEmpty:true, clearWhenEmpty:true
    },
    longPress: {
      canOpen:()=>!!(nikayaState.savedSeqs.length || nikayaState.savedHistorySeqs.length),
      onEmpty:()=>toast('저장한 경전이 없습니다'),
      fromLongPress:true
    },
    saved: ()=>nikayaState.savedSeqs,
    setSaved: v => { nikayaState.savedSeqs = v;},
    done: ()=>nikayaState.savedDoneSeqs,
    setOrder: v => { nikayaState.pickerOrderSeqs = v;},
    persist: persistNikayaSaved,
    current: ()=>nikayaState.seq,
    isPlaying: ()=>nikayaState.ttsOn,
    savedMode: ()=>nikayaState.savedMode,
    titleOf: seq => nikayaTitleOf(seq),
    shortTitle: (seq, limit) => shortNikayaTitle(seq, limit),
    bgOf: ()=> '',
    play: (seq, chooseOpts) => startNikayaSaved(seq, chooseOpts),
    rightSlideOpts: { single:true},
    canResume: ()=>nikayaState.ttsPaused,
    onPause: pauseNikayaTts,
    onResume: ()=>{
      if (nikayaState.savedSeqs.includes(nikayaState.seq)) nikayaState.savedMode = true;
      playNikayaTts();
    },
    deleteItems: seqs => {
      seqs.forEach(seq => savedPickerForgetSaved({
        saved:()=>nikayaState.savedSeqs, setSaved:v=>{ nikayaState.savedSeqs = v; },
        history:()=>nikayaState.savedHistorySeqs, setHistory:v=>{ nikayaState.savedHistorySeqs = v; },
        order:()=>nikayaState.pickerOrderSeqs, setOrder:v=>{ nikayaState.pickerOrderSeqs = v; },
        done:()=>nikayaState.savedDoneSeqs
      }, seq));
      if (!nikayaState.savedSeqs.length &&!nikayaState.ttsOn &&!nikayaState.ttsPaused) nikayaState.savedMode = false;
      persistNikayaSaved();
      toast(seqs.length === 1? '해당 경전을 저장에서 지웠어요': '선택한 ' + seqs.length + '편을 저장에서 지웠어요');
      updateNikayaTtsBtn();
    },
    afterShow: api => {
      /* 저장한 편 제목은 그 편이 든 묶음을 불러온 뒤 채웁니다 */
      Promise.all(api.layer? nikayaState.pickerOrderSeqs.map(seq => ensureNikayaChunkFor(seq)): [])
        .then(()=>{ if (api.layer &&!api.layer.hidden) api.render();})
        .catch(()=>{});
    }
  });
function showNikayaPicker(cx, cy, fromLongPress){ nkPicker.show(cx, cy, fromLongPress);}
function syncNikayaPicker(){ if (typeof nkPicker!== 'undefined' && nkPicker) nkPicker.sync();}


async function ensureNikayaCollectionTotals(){
  if (nikayaState.collectionTotals) return;
  try {
    const cached = JSON.parse(localStorage.getItem('shimteo.nikaya.totals.v1') || 'null');
    if (cached && typeof cached === 'object') {
      nikayaState.collectionTotals = cached;
      if (!nikayaState.pendingSavedKeys || !nikayaState.pendingSavedKeys.length) return;
    }
  } catch(e){}
  try {
    const res = await fetch('nikaya/order.json');
    if (!res.ok) return;
    const data = await res.json();
    const arr = Array.isArray(data) ? data : (data.items || []);
    const seen = {};
    arr.forEach(x => { if (x.group && x.id) (seen[x.group] = seen[x.group] || new Set()).add(x.id); });
    nikayaState.fullOrder = arr;
    resolveNikayaSavedKeys();
    const totals = {};
    Object.keys(seen).forEach(g => { totals[g] = seen[g].size; });
    nikayaState.collectionTotals = totals;
    try { localStorage.setItem('shimteo.nikaya.totals.v1', JSON.stringify(totals)); } catch(e){}
  } catch(e){}
}
async function ensureNikayaOrder(cat){
  if (nikayaState.order && nikayaState.order.some(x => x.seq === cat.lastSeq && x.title)) return;
  try {
    const cached = JSON.parse(localStorage.getItem('shimteo.nikaya.sidx.v1') || 'null');
    if (cached && cached.lastSeq === cat.lastSeq && cached.rev === (cat.rev || 1) && Array.isArray(cached.items)) {
      nikayaState.order = cached.items; return;
    }
  } catch(e){}
  try {
    const res = await fetch('nikaya/search-index.json?v=' + cat.lastSeq + '-' + (cat.rev || 1));
    if (!res.ok) return;
    const data = await res.json();
    if (data && Array.isArray(data.items)) {
      nikayaState.order = data.items;
      try { localStorage.setItem('shimteo.nikaya.sidx.v1', JSON.stringify(data)); } catch(e){}
    }
  } catch(e){}
}
async function ensureNikayaNewItem(seq, cat){
  let item = nikayaState.items.find(x => x.seq === seq);
  if (!item) { await ensureNikayaChunkFor(seq, cat); item = nikayaState.items.find(x => x.seq === seq); }
  return item;
}
async function computeNikayaNewBase(total, cat, getItem){
  /* 어제(마지막 방문일) 총편수와 비교해 늘어난 만큼 NEW 표시. 같은 날 다시 와도 유지됩니다.
     기록이 없거나 오늘 처음 심긴 기록이면, 오늘 날짜로 올라온 편수를 세어 오늘부터 바로 표시합니다.
     본문 #nikayaNew 와 메뉴 new +N 이 이 계산 결과(newBase)를 함께 씁니다. */
  const today = todayKey();
  let rec = null;
  try { rec = JSON.parse(localStorage.getItem('shimteo.nikaya.newBase') || 'null'); } catch(e){}
  let base;
  const seededToday = rec && typeof rec.base === 'number' && rec.base >= total;
  if ((!rec || typeof rec.total !== 'number' || seededToday) && cat && cat.updated === today) {
    let added = 0;
    try {
      for (let seq = total; seq >= 1 && added < 30; seq--) {
        /* 첫 방문에도 바로 뜨도록 청크를 두 개씩 묶어 미리 받습니다 */
        if (added % 10 === 0) await Promise.all([0, 5].map(d => seq - d >= 1 ? ensureNikayaChunkFor(seq - d, cat) : null));
        const item = await getItem(seq);
        if (!item || item.date !== today) break;
        added++;
      }
    } catch(e){}
    base = total - (added > 0 ? added : Math.min(10, total));
  }
  else if (!rec || typeof rec.total !== 'number') base = total;
  else if (rec.date === today) base = (typeof rec.base === 'number' ? rec.base : rec.total);
  else base = rec.total;
  if (base > total) base = total;
  try { localStorage.setItem('shimteo.nikaya.newBase', JSON.stringify({ date: today, base: base, total: total })); } catch(e){}
  return base;
}
async function updateNikayaNew(total, cat){
  const el = $('#nikayaNew'); if (!el || !total) return;
  const base = await computeNikayaNewBase(total, cat, seq => ensureNikayaNewItem(seq, cat));
  const diff = total - base;
  nikayaState.newFrom = base + 1; nikayaState.newTo = total;
  if (diff > 0) { el.textContent = 'new +' + diff; el.hidden = false; }
  else el.hidden = true;
}
async function loadNikayaCatalog(){
  if (nikayaState.catalog) {
    /* 같은 편으로 돌아온 경우 다시 그리면 읽던 위치가 지워지므로 그대로 둡니다 */
    if (nikayaState.renderedSeq === nikayaState.seq) { updateNikayaTtsBtn(); return; }
    renderNikayaSeq(nikayaState.seq); return;
  }
  try {
    const res = await fetch('nikaya/catalog.json?t=' + Date.now());
    if (!res.ok) throw new Error('catalog fetch fail');
    const cat = await res.json();
    nikayaState.catalog = cat;
    updateNikayaNew(cat.lastSeq, cat);
    menuBadgeNikaya(cat.lastSeq, true);
    if (!nikayaState.seq || nikayaState.seq < 1 || nikayaState.seq > cat.lastSeq) nikayaState.seq = 1;
    await ensureNikayaOrder(cat);
    await ensureNikayaCollectionTotals();
    if (nikayaState.savedMigrated){ nikayaState.savedMigrated = false; persistNikayaSaved(); }
    await renderNikayaSeq(nikayaState.seq);
  } catch(e) {
    const b = $('#nikayaBody');
    if (b) b.textContent = '경전 목록을 아직 불러오지 못했습니다.';
  }
}
async function ensureNikayaChunkFor(seq, catOverride){
  const cat = catOverride || nikayaState.catalog; if (!cat) return;
  const ch = (cat.chunks || []).find(c => seq >= c.from && seq <= c.to);
  if (!ch || nikayaState.chunks[ch.file]) return;
  /* catalog rev가 바뀌면 청크 주소도 바뀌어 옛 제목 캐시를 버리고 새로 받습니다 */
  const res = await fetch('nikaya/' + ch.file + '?v=' + cat.lastSeq + '-' + (cat.rev || 1) + '-' + ch.count + '-' + (ch.rev || 1));
  if (!res.ok) return;
  const arr = await res.json();
  nikayaState.chunks[ch.file] = arr;
  arr.forEach(item => {
    if (!nikayaState.items.some(x => x.seq === item.seq)) nikayaState.items.push(item);
  });
  nikayaState.items.sort((a,b)=>a.seq-b.seq);
}
/* 니까야 목차는 한곳에서만 만듭니다. 편 선택 셀렉트, 상단 배지 팝업,
   플로팅 목차 버튼 팝업이 모두 이 그룹을 씁니다. 그룹 기준은 경전 id뿐이라
   제목 표기가 캐시와 달라도 같은 경전이 쪼개져 중복 표시되지 않습니다. */
function nikayaTocGroups(){
  const cat = nikayaState.catalog; if (!cat || !cat.lastSeq) return [];
  const bySeq = {};
  (nikayaState.order || []).forEach(x => { if (x && x.seq) bySeq[x.seq] = x; });
  nikayaState.items.forEach(x => { if (x && x.seq) bySeq[x.seq] = Object.assign({}, bySeq[x.seq], x); });
  const groups = []; let cur = null;
  for (let i = 1; i <= cat.lastSeq; i++) {
    const f = bySeq[i];
    if (!f || !f.id) { cur = null; groups.push({ id:'', title:'', label:'', entries:[{ seq:i, idx:1, label:i + '.' }] }); continue; }
    if (!cur || cur.id !== f.id) { cur = { id:f.id, title:f.title || f.id, label:'', entries:[] }; groups.push(cur); }
    const subClean = String(f.sub || '').replace(/^제\d+장\s*[·.]\s*/, '').split(/\s*[—–-]\s*/)[0].trim();
    const idx = cur.entries.length + 1;
    cur.entries.push({ seq:i, idx, label:idx + '. ' + (subClean || cur.title) });
  }
  groups.forEach(g => { g.label = g.title ? g.title + ' ' + g.entries.length + '편' : ''; });
  return groups;
}
function renderNikayaTocSelect(sel, seq){
  const groups = nikayaTocGroups();
  const sig = JSON.stringify(groups.map(g => [g.id, g.label, g.entries.map(e => e.label)]));
  if (sel.dataset.tocSig !== sig) {
    sel.dataset.tocSig = sig;
    sel.innerHTML = '';
    groups.forEach(g => {
      const parent = g.id ? document.createElement('optgroup') : sel;
      if (g.id) { parent.label = g.label; sel.appendChild(parent); }
      g.entries.forEach(e => {
        const opt = document.createElement('option');
        opt.value = String(e.seq);
        opt.dataset.idx = String(e.idx);
        opt.textContent = e.label;
        parent.appendChild(opt);
      });
    });
  }
  sel.value = String(seq);
}
/* 글자 위 표시기 공통 함수: 질문 배지([Q])와 나열 배지([L])를 모두 여기서 만든다.
   모양·문구·눌림 동작을 고칠 때는 이 함수 한곳만 고치면 표시되는 전부에 적용된다.
   kind: 'q'(질문, 누름 없음) | 'l'(나열, 누르면 다음 항목으로 이동) */
function appendNikayaTopBadge(bodyEl, kind, text, data){
  if (!text) return null;
  if (kind === 'l'){
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'nk-l'; badge.textContent = text.replace(/^(\d+\/\d+)\s+(.+)$/, '$2 $1');
    badge.dataset.nkLNum = data.num; badge.dataset.nkLTotal = data.total;
    badge.title = '누르면 다음 항목으로 이동';
    badge.setAttribute('aria-label', badge.textContent + ' — 누르면 다음 항목으로 이동');
    badge.addEventListener('click', ()=>{
      const all = Array.from(bodyEl.querySelectorAll('.nk-l'));
      const cur = Number(badge.dataset.nkLNum), tot = badge.dataset.nkLTotal;
      const next = all.find(b => b.dataset.nkLTotal === tot && Number(b.dataset.nkLNum) === cur + 1)
        || all.find(b => b.dataset.nkLTotal === tot && Number(b.dataset.nkLNum) === 1);
      if (!next) return;
      const y = next.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.38;
      window.scrollTo({ top: Math.max(0, y), behavior:'smooth' });
    });
    const row = document.createElement('p');
    row.className = 'nk-l-row';
    row.appendChild(badge);
    bodyEl.appendChild(row);
    return badge;
  }
  const qe = document.createElement('p');
  qe.className = 'nk-q';
  if (data && data.q) qe.dataset.q = data.q;
  qe.textContent = text;
  bodyEl.appendChild(qe);
  return qe;
}

/* 니까야 주석: 본문은 건드리지 않고 nikaya/notes.json의 완성 각주는 모두에게 보이고,
   각주요청은 서버(nikaya_note_requests)에 남겨 누구든 볼 수 있게 하되, 지우는 것은 본인만 할 수 있습니다.
   길벗이 매일 06:10에 요청을 읽어 중복을 정리하고 설명을 답니다.
   설명이 달려 notes.json에 완성 각주가 되면 컬러 ?로 모두에게 보입니다.
   notes.json 항목: {seq, word, occ(본문에서 몇 번째 등장인지, 1부터), status:'done'|'pending', by, text}
   불러오기는 매번 새로 받지 않고 notes.json의 rev를 ?v=에 맞춰 캐시를 씁니다.
   각주를 바꿀 때는 notes.json rev와 아래 ?v= 숫자를 함께 올립니다. */
let nkNotesCache = null;
/* 사용자 요청 각주(대추빛 --nk-req): by가 'user'이거나, 길벗이 답하기 전 예전 요청 4건. */
const NK_LEGACY_USER_REQ = new Set(['1|세존','1|승가','95|나체 수행자','3|열 줄의 바둑판']);
const isNkUserNote = n => !!n && (n.by === 'user' || NK_LEGACY_USER_REQ.has(n.seq + '|' + n.word));
const NK_NOTES_LOCAL = 'shimteo.nikaya.notes.pending.v1';
function nkLocalNotes(){ try { const a = JSON.parse(localStorage.getItem(NK_NOTES_LOCAL) || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; } }
/* 기기에는 내 요청만 남깁니다(남의 요청까지 저장하면 내 것으로 다시 올라갑니다). */
function nkSaveLocalNotes(list){ try { localStorage.setItem(NK_NOTES_LOCAL, JSON.stringify(list.filter(n => n.mine !== false))); } catch(e){} }
/* 각주요청 서버 저장 규격: 필드 seq·word·occ·status('open')·uid·createdAt만.
   읽기는 누구든 가능해 전체 요청을 가져와 모두에게 보여주고, 삭제만 본인(uid) 것만 됩니다. */
let nkMyReqCache = null, nkMyReqPromise = null;
function nkReqDocId(uid, seq, word, occ){ return uid + '_' + seq + '_' + (occ || 1) + '_' + encodeURIComponent(word); }
async function nkLoadMyNoteRequests(){
  if (nkMyReqCache) return nkMyReqCache;
  if (nkMyReqPromise) return nkMyReqPromise;
  nkMyReqPromise = (async () => {
    try {
      const f = await ctx.readyForWrite();
      if (!f || !ctx.getUid()) return nkLocalNotes();
      const snap = await f.getDocs(f.query(f.collection(f.db, 'nikaya_note_requests'), f.limit(500)));
      let list = snap.docs.map(d => { const x = d.data() || {}; return { seq:Number(x.seq), word:x.word, occ:Number(x.occ || 1), status:'pending', by:'request', reqId:d.id, mine:x.uid === ctx.getUid() }; })
        .filter(n => n.seq > 0 && n.word);
      /* 완성 각주와 겹치는 요청은 중복이라 보여주지 않고, 본인 것은 니까야에 들어올 때
         자동으로 지웁니다. 설명이 안 달린 요청은 그대로 둡니다(중복만 삭제). */
      const done = await nkLoadNotes();
      const nkWordKey = w => String(w || '').replace(/\s+/g, '');
      const doneWords = new Set(done.filter(d => d.status === 'done' && d.text && d.word).map(d => nkWordKey(d.word)));
      const keepReqs = [];
      for (const n of list){
        if (!doneWords.has(nkWordKey(n.word))){ keepReqs.push(n); continue; }
        if (n.mine){ try { await f.deleteDoc(f.doc(f.db, 'nikaya_note_requests', n.reqId)); } catch(e){} }
      }
      /* 같은 자리를 여러 사람이 요청했으면 아이콘은 하나만 보이게 합칩니다(내 것을 우선). */
      const byKey = new Map();
      for (const n of keepReqs){
        const key = n.seq + '|' + n.word + '|' + n.occ;
        if (!byKey.has(key) || (n.mine && !byKey.get(key).mine)) byKey.set(key, n);
      }
      list = [...byKey.values()];
      /* 예전에 본인 폰에만 남아 있던 요청을 서버로 옮깁니다(완성 각주와 겹치는 중복은 제외). */
      const has = new Set(list.map(n => n.seq + '|' + n.word + '|' + n.occ));
      for (const n of nkLocalNotes()){
        const key = Number(n.seq) + '|' + n.word + '|' + (n.occ || 1);
        if (!n.word || has.has(key)) continue;
        if (doneWords.has(nkWordKey(n.word))) continue;
        const reqId = nkReqDocId(ctx.getUid(), Number(n.seq), n.word, n.occ || 1);
        try {
          await f.setDoc(f.doc(f.db, 'nikaya_note_requests', reqId),
            { seq:Number(n.seq), word:n.word, occ:Number(n.occ || 1), status:'open', uid:ctx.getUid(), createdAt:f.serverTimestamp() });
          list.push({ seq:Number(n.seq), word:n.word, occ:Number(n.occ || 1), status:'pending', by:'request', reqId, mine:true });
          has.add(key);
        } catch(e){}
      }
      nkMyReqCache = list;
      nkSaveLocalNotes(list);
      return list;
    } catch(e){ return nkLocalNotes(); }
    finally { nkMyReqPromise = null; }
  })();
  return nkMyReqPromise;
}
async function nkLoadNotes(){
  if (nkNotesCache) return nkNotesCache;
  let server = [];
  try { const r = await fetch('nikaya/notes.json?v=62'); if (r.ok){ const d = await r.json(); server = Array.isArray(d.notes) ? d.notes : []; } } catch(e){}
  nkNotesCache = server;
  return server;
}
let nkNoteAnchor = null, nkNoteRaf = 0;
/* 다른 편·다른 페이지로 이동하면 각주 설명글은 닫습니다. */
function nkCloseNotePop(){
  const pop = $('#nkNotePop'); if (pop) pop.hidden = true;
  const conf = $('#nkNoteConfirm'); if (conf) conf.hidden = true;
  nkNoteAnchor = null;
}
function nkPlaceNotePop(){
  const pop = $('#nkNotePop'); if (!pop || pop.hidden || !nkNoteAnchor) return;
  if (!nkNoteAnchor.isConnected){ pop.hidden = true; nkNoteAnchor = null; return; }
  const target = nkNoteAnchor.classList.contains('nk-dict-item') ? (nkNoteAnchor.querySelector('span') || nkNoteAnchor) : nkNoteAnchor;
  const a = target.getBoundingClientRect();
  if (a.bottom < 0 || a.top > window.innerHeight){ pop.hidden = true; nkNoteAnchor = null; return; }
  const w = pop.offsetWidth, h = pop.offsetHeight, gap = 12, edge = 8;
  const cx = a.left + a.width / 2;
  const left = Math.max(edge, Math.min(cx - w / 2, window.innerWidth - w - edge));
  const belowTop = a.bottom + gap, aboveTop = a.top - gap - h;
  const above = belowTop + h > window.innerHeight - edge && aboveTop >= edge;
  const top = above ? aboveTop : Math.max(edge, Math.min(belowTop, window.innerHeight - h - edge));
  pop.classList.toggle('is-above', above);
  pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.style.bottom = 'auto'; pop.style.transform = 'none';
  pop.style.setProperty('--nk-arrow-x', Math.max(20, Math.min(cx - left, w - 20)) + 'px');
}
function nkFollowNotePop(){
  if (nkNoteRaf) return;
  nkNoteRaf = requestAnimationFrame(() => { nkNoteRaf = 0; nkPlaceNotePop(); });
}
window.addEventListener('scroll', nkFollowNotePop, {capture:true, passive:true});
window.addEventListener('resize', nkFollowNotePop);
/* 각주 사전에서 검색한 글은 설명이 뜰 때 그 부분에 형광펜을 칠합니다(띄어쓰기 무시). */
function nkHighlightInto(el, text, query){
  const q = String(query || '').replace(/\s+/g,'');
  el.textContent = '';
  if (!q){ el.textContent = text; return; }
  const pat = [...q].map(c => c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*');
  const re = new RegExp(pat, 'gi');
  let last = 0, m;
  while ((m = re.exec(text))){
    if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
    const mk = document.createElement('mark'); mk.textContent = m[0]; el.appendChild(mk);
    last = m.index + m[0].length;
    if (!m[0].length) re.lastIndex++;
  }
  if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
  if (!el.childNodes.length) el.textContent = text;
}
function nkShowNotePop(note, fromDict, anchorEl, query){
  const pop = $('#nkNotePop'); if (!pop) return;
  const done = note.status === 'done' && note.text;
  nkHighlightInto($('#nkNoteTitle'), note.word, query);
  nkHighlightInto($('#nkNoteText'), done ? note.text : '설명을 준비하고 있어요.', done ? query : '');
  $('#nkNoteBy').textContent = done && note.by ? (note.by === 'gilbeot' ? '길벗' : note.by === 'doban' ? '도반' : note.by === 'user' ? '사용자 요청' : note.by) + ' 각주 · ' + note.seq + '편' : note.seq + '편';
  const conf = $('#nkNoteConfirm'); if (conf) conf.hidden = true;
  const go = $('#nkNoteGoto');
  if (go){ go.hidden = !fromDict; go.onclick = async () => { pop.hidden = true; nkNoteAnchor = null; const d = $('#nkDict'); if (d) d.hidden = true; const b = $('#nkDictBtn'); if (b) b.setAttribute('aria-expanded','false'); if (typeof stopNikayaTts === 'function') stopNikayaTts(); await renderNikayaSeq(Number(note.seq)); if (typeof scrollNkTopBar === 'function') scrollNkTopBar(); }; }
  nkNoteAnchor = anchorEl || null;
  pop.style.visibility = 'hidden'; pop.hidden = false;
  nkPlaceNotePop();
  pop.style.visibility = '';
}
/* 각주요청으로 생긴 ?를 다시 누르면 대기중 레이어가 뜹니다.
   준비한다는 말 끝에 삭제 버튼을 두고, 누를 때만 작은 예/아니오 레이어가 뜹니다. */
function nkAskDeleteNote(note, anchorEl){
  const pop = $('#nkNotePop'); if (!pop) return;
  $('#nkNoteTitle').textContent = note.word;
  const txt = $('#nkNoteText');
  txt.textContent = '설명을 준비하고 있어요.';
  const delBtn = document.createElement('button');
  delBtn.type = 'button'; delBtn.className = 'nk-note-del-btn'; delBtn.textContent = '삭제';
  delBtn.addEventListener('click', e => { e.stopPropagation(); const c = $('#nkNoteConfirm'); if (c) c.hidden = false; });
  txt.appendChild(delBtn);
  $('#nkNoteBy').textContent = note.seq + '편';
  const go = $('#nkNoteGoto'); if (go) go.hidden = true;
  const conf = $('#nkNoteConfirm'); if (conf) conf.hidden = true;
  const yes = $('#nkNoteDelYes'), no = $('#nkNoteDelNo');
  if (yes) yes.onclick = async () => {
    const keep = n => !(Number(n.seq) === Number(note.seq) && n.word === note.word && (n.occ || 1) === (note.occ || 1));
    nkSaveLocalNotes(nkLocalNotes().filter(keep));
    if (nkMyReqCache) nkMyReqCache = nkMyReqCache.filter(keep);
    pop.hidden = true; nkNoteAnchor = null;
    try {
      const f = await ctx.readyForWrite();
      if (f && ctx.getUid()) await f.deleteDoc(f.doc(f.db, 'nikaya_note_requests', note.reqId || nkReqDocId(ctx.getUid(), Number(note.seq), note.word, note.occ || 1)));
    } catch(e){}
    applyNikayaNotes(Number(note.seq));
    toast('“' + note.word + '” 각주 요청을 지웠어요.');
  };
  if (no) no.onclick = () => { const c = $('#nkNoteConfirm'); if (c) c.hidden = true; };
  nkNoteAnchor = anchorEl || null;
  pop.style.visibility = 'hidden'; pop.hidden = false;
  nkPlaceNotePop();
  pop.style.visibility = '';
}
/* 각주 사전: 완성 각주만, 있는 첫 자음만 상단에 한 줄로 놓고
   고른 자음의 각주를 '계목 110편' 버튼으로 가로로 이어 보여줍니다(검색과 별개). */
const NK_CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
let nkDictCho = '';
let nkDictQuery = '';
function nkWordCho(word){
  const c = String(word || '').trim().charCodeAt(0);
  if (c >= 0xAC00 && c <= 0xD7A3) return NK_CHO[Math.floor((c - 0xAC00) / 588)];
  return String(word || '').trim().charAt(0).toUpperCase() || '#';
}
async function nkToggleDict(){
  const box = $('#nkDict'), btn = $('#nkDictBtn'); if (!box || !btn) return;
  if (!box.hidden){ box.hidden = true; btn.setAttribute('aria-expanded','false'); return; }
  box.innerHTML = '<div class="nk-search-empty">불러오는 중…</div>';
  box.hidden = false; btn.setAttribute('aria-expanded','true');
  const notes = (await nkLoadNotes()).filter(n => n.status === 'done' && n.text && n.word)
    .sort((a,b) => String(a.word).localeCompare(String(b.word),'ko') || Number(a.seq) - Number(b.seq));
  box.innerHTML = '';
  if (!notes.length){ box.innerHTML = '<div class="nk-search-empty">아직 완성된 각주가 없어요.</div>'; return; }
  const chos = [...new Set(notes.map(n => nkWordCho(n.word)))]
    .sort((a,b) => (NK_CHO.indexOf(a) < 0 ? 99 : NK_CHO.indexOf(a)) - (NK_CHO.indexOf(b) < 0 ? 99 : NK_CHO.indexOf(b)) || a.localeCompare(b,'ko'));
  if (!chos.includes(nkDictCho)) nkDictCho = chos[0];
  const search = document.createElement('div'); search.className = 'nk-dict-search';
  search.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';
  const searchInp = document.createElement('input');
  searchInp.type = 'search'; searchInp.className = 'nk-dict-search-inp'; searchInp.autocomplete = 'off';
  searchInp.placeholder = '각주 단어·설명 검색'; searchInp.setAttribute('aria-label','각주 사전 검색');
  searchInp.value = nkDictQuery;
  const searchClr = document.createElement('button');
  searchClr.type = 'button'; searchClr.className = 'nk-dict-search-clr'; searchClr.textContent = '×';
  searchClr.setAttribute('aria-label','각주 검색 지우기'); searchClr.hidden = !nkDictQuery;
  search.append(searchInp, searchClr);
  const head = document.createElement('div'); head.className = 'nk-dict-head';
  const items = document.createElement('div'); items.className = 'nk-dict-items';
  const syncCho = () => head.querySelectorAll('.nk-dict-cho').forEach(b => b.setAttribute('aria-pressed', !nkDictQuery && b.textContent === nkDictCho ? 'true' : 'false'));
  const renderItems = () => {
    items.innerHTML = '';
    const q = nkDictQuery.replace(/\s+/g,'').toLowerCase();
    const shown = q ? notes.filter(n => (n.word + n.text + n.seq + '편').replace(/\s+/g,'').toLowerCase().includes(q))
                    : notes.filter(n => nkWordCho(n.word) === nkDictCho);
    const shownChos = new Set(shown.map(n => nkWordCho(n.word)));
    head.querySelectorAll('.nk-dict-cho').forEach(b => { b.style.display = (!q || shownChos.has(b.textContent)) ? '' : 'none'; });
    if (!shown.length){ items.innerHTML = '<div class="nk-search-empty">찾는 각주가 없어요.</div>'; return; }
    shown.forEach(note => {
      const it = document.createElement('button');
      it.type = 'button'; it.className = 'nk-dict-item' + (isNkUserNote(note) ? ' is-req' : '');
      const w = document.createElement('span'); w.textContent = note.word;
      const sm = document.createElement('small'); sm.textContent = note.seq + '편';
      it.append(w, sm);
      it.addEventListener('click', () => nkShowNotePop(note, true, it, nkDictQuery));
      items.appendChild(it);
    });
  };
  const pickCho = cho => {
    if (cho === nkDictCho && !nkDictQuery) return;
    nkDictCho = cho; nkDictQuery = ''; searchInp.value = ''; searchClr.hidden = true;
    syncCho(); renderItems();
  };
  chos.forEach(cho => {
    const cb = document.createElement('button');
    cb.type = 'button'; cb.className = 'nk-dict-cho'; cb.textContent = cho;
    cb.setAttribute('aria-pressed', cho === nkDictCho ? 'true' : 'false');
    cb.addEventListener('click', () => { if (navigator.vibrate) navigator.vibrate(12); pickCho(cho); });
    head.appendChild(cb);
  });
  /* 자음 줄을 누른 채 긁으면 손가락 아래 자음이 바로 선택되고,
     손에 가리지 않게 누른 자리 위에 큰 자음 말풍선이 뜹니다. */
  /* 자음 말풍선은 index.html 공용 window.showTapTip을 사용 */
  let choScrubbing = false, choSuppressClick = false;
  const choAtX = x => {
    let best = null, bestDist = Infinity;
    head.querySelectorAll('.nk-dict-cho').forEach(b => {
      if (b.style.display === 'none') return;
      const r = b.getBoundingClientRect();
      const d = x < r.left ? r.left - x : (x > r.right ? x - r.right : 0);
      if (d < bestDist){ bestDist = d; best = b; }
    });
    return best;
  };
  const choScrubTo = (e, fromMove) => {
    const b = choAtX(e.clientX); if (!b) return;
    if (fromMove && b.textContent !== nkDictCho && navigator.vibrate) navigator.vibrate(12);
    pickCho(b.textContent);
    /* 말풍선은 손가락을 화면 전체로 따라가지 않고 자음 줄 안에서만 움직입니다 */
    const hr = head.getBoundingClientRect(), br = b.getBoundingClientRect();
    const x = Math.max(hr.left + 34, Math.min(hr.right - 34, br.left + br.width / 2));
    const y = Math.max(84, hr.top - 12);
    if (typeof window.showTapTip === 'function') window.showTapTip(b, b.textContent, 0, { big: true, x, y, sticky: true });
  };
  let choDownAt = 0;
  head.addEventListener('pointerdown', e => {
    choDownAt = Date.now();
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (err){}
    choScrubbing = true; choSuppressClick = true;
    try { head.setPointerCapture(e.pointerId); } catch (err){}
    choScrubTo(e);
  });
  head.addEventListener('pointermove', e => { if (choScrubbing) choScrubTo(e, true); });
  const choScrubEnd = () => {
    choScrubbing = false;
    const held = Date.now() - choDownAt;
    if (window.showTapTip && window.showTapTip.hide) window.showTapTip.hide(held < 260 ? 320 : 0);
  };
  head.addEventListener('pointerup', choScrubEnd);
  head.addEventListener('pointercancel', choScrubEnd);
  head.addEventListener('click', e => {
    if (!choSuppressClick) return;
    choSuppressClick = false; e.preventDefault(); e.stopPropagation();
  }, true);
  searchInp.addEventListener('input', () => {
    nkDictQuery = searchInp.value.trim(); searchClr.hidden = !nkDictQuery;
    syncCho(); renderItems();
  });
  searchClr.addEventListener('click', () => {
    nkDictQuery = ''; searchInp.value = ''; searchClr.hidden = true;
    syncCho(); renderItems(); searchInp.focus();
  });
  box.append(search, head, items);
  syncCho(); renderItems();
}
if ($('#nkDictBtn')) $('#nkDictBtn').addEventListener('click', nkToggleDict);
async function applyNikayaNotes(seq){
  const bodyEl = $('#nikayaBody'); if (!bodyEl) return;
  const [server, myReqs] = await Promise.all([nkLoadNotes(),
    Promise.race([nkLoadMyNoteRequests(), new Promise(r => setTimeout(() => r(nkLocalNotes()), 3500))])]);
  if (nikayaState.renderedSeq !== seq) return;
  const merged = new Map();
  myReqs.forEach(n => merged.set(n.seq + '|' + n.word + '|' + (n.occ || 1), n)); /* 각주요청은 누구든 볼 수 있음 */
  server.filter(n => n.status === 'done' && n.text).forEach(n => merged.set(n.seq + '|' + n.word + '|' + (n.occ || 1), n)); /* 설명 달린 각주만 모두에게, 완성 각주가 이김(컬러) */
  const localKeys = new Set(myReqs.filter(n => n.mine !== false).map(n => n.seq + '|' + n.word + '|' + (n.occ || 1))); /* 삭제는 본인 요청만 */
  bodyEl.querySelectorAll('.nk-note-btn').forEach(b => b.remove());
  bodyEl.querySelectorAll('.nk-note-word').forEach(w => w.replaceWith(document.createTextNode(w.textContent)));
  bodyEl.normalize();
  merged.forEach(note => {
    if (Number(note.seq) !== seq || !note.word) return;
    let seen = 0; const want = Number(note.occ || 1);
    /* 한 칸 띄어진 말(예: 네 가지 대중)도 찾을 수 있게 띄어쓰기 차이는 무시합니다. */
    const pat = String(note.word).trim().split(/\s+/)
      .map(c => c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+');
    const re = new RegExp(pat, 'g');
    const walker = document.createTreeWalker(bodyEl, NodeFilter.SHOW_TEXT, null);
    const nodes = []; let tn;
    while ((tn = walker.nextNode())) {
      if (tn.parentElement && tn.parentElement.closest('.nk-pali,.nk-q,.nk-l-row')) continue;
      if (tn.nodeValue) nodes.push(tn);
    }
    for (const node of nodes){
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(node.nodeValue))){
        const at = m.index;
        seen++;
        if (seen === want){
          const mid = node.splitText(at);
          const after = mid.splitText(m[0].length);
          const wrap = document.createElement('span');
          wrap.className = 'nk-note-word' + (note.status === 'done' && note.text ? ' is-done' : '') + (isNkUserNote(note) ? ' is-req' : ''); wrap.dataset.noteKey = note.seq + '|' + note.word + '|' + (note.occ || 1);
          wrap.textContent = mid.nodeValue;
          mid.parentNode.replaceChild(wrap, mid);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'nk-note-btn' + (note.status === 'done' && note.text ? ' is-done' : '') + (isNkUserNote(note) ? ' is-req' : ''); btn.dataset.noteKey = note.seq + '|' + note.word + '|' + (note.occ || 1);
          btn.setAttribute('aria-label', note.word + (note.status === 'done' ? ' 주석 보기' : ' 각주 대기중'));
          btn.addEventListener('click', e => { e.stopPropagation(); if (localKeys.has(btn.dataset.noteKey) && !(note.status === 'done' && note.text)) nkAskDeleteNote(note, btn); else nkShowNotePop(note, false, btn); });
          after.parentNode.insertBefore(btn, after);
          return;
        }
        if (!m[0].length) re.lastIndex++;
      }
    }
  });
  /* 편별 각주 박스: 각주 있는 편만 본문 위 네모 박스에 '각주'와 단어들을 나란히.
     설명 달린 각주는 컬러로, 각주요청은 누구에게나 회색으로 보입니다.
     본문 밖이라 TTS가 읽지 않고, 누르면 이동하지 않고 그 자리에서 설명 레이어가 뜹니다. */
  const epBox = $('#nkEpNotes');
  if (epBox){
    epBox.innerHTML = '';
    const btns = [...bodyEl.querySelectorAll('.nk-note-btn')];
    const shownKeys = new Set(btns.map(b => b.dataset.noteKey));
    /* 본문에서 자리를 못 찾은 말(띄어쓰기가 갈리는 경우 등)도 상단에는 보이게 합니다. */
    const entries = btns.map(b => ({ key:b.dataset.noteKey, note:merged.get(b.dataset.noteKey) }));
    merged.forEach(note => {
      const key = note.seq + '|' + note.word + '|' + (note.occ || 1);
      if (Number(note.seq) === seq && note.word && !shownKeys.has(key)) entries.push({ key, note });
    });
    if (!entries.length){ epBox.hidden = true; }
    else {
      const label = document.createElement('span'); label.className = 'nk-ep-notes-label'; label.textContent = '각주';
      epBox.appendChild(label);
      entries.forEach(({ key, note }) => {
        if (!note) return;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'nk-ep-note' + (note.status === 'done' && note.text ? '' : ' is-pending') + (isNkUserNote(note) ? ' is-req' : '');
        chip.textContent = note.word;
        chip.setAttribute('aria-label', note.word + (note.status === 'done' ? ' 각주 설명 보기' : ' 각주 대기중'));
        chip.addEventListener('click', e => { e.stopPropagation(); if (localKeys.has(key) && !(note.status === 'done' && note.text)) nkAskDeleteNote(note, chip); else nkShowNotePop(note, false, chip); });
        epBox.appendChild(chip);
      });
      epBox.hidden = epBox.children.length < 2;
    }
  }
}
document.addEventListener('click', e => {
  const pop = $('#nkNotePop');
  if (pop && !pop.hidden && !pop.contains(e.target) && !e.target.closest('.nk-note-btn,.nk-dict-item,.nk-ep-note')) nkCloseNotePop();
  const dict = $('#nkDict'), dictBtn = $('#nkDictBtn');
  if (dict && !dict.hidden && !dict.contains(e.target) && !(dictBtn && dictBtn.contains(e.target)) && !(pop && pop.contains(e.target))){
    dict.hidden = true;
    if (dictBtn) dictBtn.setAttribute('aria-expanded', 'false');
  }
});
if ($('#nkNoteX')) $('#nkNoteX').addEventListener('click', nkCloseNotePop);
async function renderNikayaSeq(seq){
  const cat = nikayaState.catalog; if (!cat || !cat.lastSeq) return;
  seq = Math.max(1, Math.min(cat.lastSeq, seq));
  if (nikayaState.renderedSeq && nikayaState.renderedSeq !== seq) nkCloseNotePop();
  nikayaState.seq = seq;
  try { localStorage.setItem('shimteo.nikaya.seq', String(seq)); } catch(e){}
  await ensureNikayaChunkFor(seq);
  const item = nikayaState.items.find(x => x.seq === seq);
  if (!item) return;
  const sel = $('#nikayaSelect');
  if (sel) renderNikayaTocSelect(sel, seq);
  $('#nikayaBadge').textContent = seq + ' / ' + cat.lastSeq + '편 · ' + item.id.toUpperCase();
  await ensureNikayaCollectionTotals();
  const suttaNo = (String(item.id || '').match(/\d+/) || [''])[0];
  const collTotal = (nikayaState.collectionTotals || {})[item.group];
  $('#nikayaMeta').textContent = item.group + (suttaNo && collTotal ? ' ' + suttaNo + '/' + collTotal + '경' : '');
  $('#nikayaTitle').textContent = item.title + (item.parts>1 ? ' · ' + item.part + '/' + item.parts + '회' : '');
  $('#nikayaSub').textContent = item.sub || '';
  const bodyEl = $('#nikayaBody');
  bodyEl.innerHTML = '';
  const epBox0 = $('#nkEpNotes'); if (epBox0){ epBox0.innerHTML = ''; epBox0.hidden = true; }
  let chunkNo = 0;
  /* 니까야 마커: [Q:질문자|주제]질문 본문[/Q]는 작은 배지 + 일반 문단,
     [B:ID]말씀[/B]은 금빛 선 문단, [P]빨리어[/P]는 작고 연한 이탤릭으로 그립니다.
     배지와 P는 읽지 않으므로 문장 번호(chunk)를 매기지 않고, 질문 본문은
     번호를 매겨 TTS 하이라이트 순서와 맞습니다. [/Q] 없는 옛 형식도 그대로 됩니다.
     마커가 문단 중간에 섞여도 구간별로 나눠 순서대로 그립니다. */
  const addNikayaPara = (text, cls, seg)=>{
    /* 짝이 맞지 않는 마커 태그가 남아도 화면에 그대로 보이지 않게 벗깁니다 */
    if (cls !== 'nk-pali') text = String(text || '').replace(/\[\/?[QBP](?::[^\]]*)?\]/g, '').replace(/\[L:(?!\d+\/\d+\|[^\]]+\])[^\]]*\]/g, '');
    String(text || '').split(/\n+/).map(t=>t.trim()).filter(Boolean).forEach(p=>{
      const pe = document.createElement('p');
      pe.className = 'nk-p' + (cls ? ' ' + cls : '');
      if (seg) pe.dataset.seg = seg;
      if (cls === 'nk-pali'){
        const txt = document.createElement('span');
        txt.className = 'nk-pali-txt';
        txt.textContent = p;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nk-pali-btn';
        btn.setAttribute('aria-expanded', 'false');
        const svgBook = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
        btn.innerHTML = svgBook + '<span>원문보기</span>';
        btn.addEventListener('click', ()=>{
          const open = pe.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', String(open));
          btn.querySelector('span').textContent = open ? '원문접기' : '원문보기';
        });
        pe.appendChild(txt);
        pe.appendChild(btn);
        bodyEl.appendChild(pe);
        requestAnimationFrame(()=>{
          if (txt.scrollHeight <= txt.clientHeight + 2) btn.hidden = true;
          else pe.classList.add('has-more');
        });
        return;
      }
      const lm = p.match(/^\[L:(\d+)\/(\d+)\|([^\]]+)\]\s*/);
      if (lm){
        appendNikayaTopBadge(bodyEl, 'l', lm[1] + '/' + lm[2] + ' ' + lm[3].trim(), { num: lm[1], total: lm[2] });
        p = p.slice(lm[0].length);
      }
      (p.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [p]).forEach((sent, si)=>{
        const v = sent.trim(); if (!v) return;
        if (si > 0) pe.appendChild(document.createTextNode(' '));
        const sp = document.createElement('span');
        sp.className = 'nk-sent'; sp.dataset.chunk = String(++chunkNo); sp.textContent = v;
        pe.appendChild(sp);
      });
      bodyEl.appendChild(pe);
    });
  };
  /* 질문 본문은 한 문단(줄바꿈 없음)이라 같은 줄의 [/Q]까지만 감쌉니다.
     [Q:...][B:ID]말씀[/B][/Q]처럼 Q 안에 B가 중첩된 경우도 본문을 같은
     파서로 다시 그려 배지 + 부처님 말씀 문단(data-seg 유지)이 되고,
     [/Q]는 남지 않습니다. [/Q]가 없는 옛 형식은 배지만 그립니다. */
  const renderNikayaMarked = (raw)=>{
    const markerRe = /\[Q:([^\]|]*)(?:\|([^\]]*))?\](?:([^\n]*?)\[\/Q\])?|\[B:([^\]]+)\]([\s\S]*?)\[\/B\]|\[P\]([\s\S]*?)\[\/P\]/g;
    let lastAt = 0, mk;
    while ((mk = markerRe.exec(raw)) !== null){
      if (mk.index > lastAt) addNikayaPara(raw.slice(lastAt, mk.index));
      if (mk[1] !== undefined || mk[2] !== undefined){
        const who = (mk[1] || '').trim(), topic = (mk[2] || '').trim();
        appendNikayaTopBadge(bodyEl, 'q', [who, topic].filter(Boolean).join(' · '), { q: who + '|' + topic });
        if (mk[3] && mk[3].trim()){
          if (/\[(?:Q:|B:|P\])/.test(mk[3])) renderNikayaMarked(mk[3]);
          else addNikayaPara(mk[3]);
        }
      } else if (mk[4] !== undefined){
        addNikayaPara(mk[5], 'nk-buddha', mk[4].trim());
      } else {
        addNikayaPara(mk[6], 'nk-pali');
      }
      lastAt = markerRe.lastIndex;
    }
    if (lastAt < raw.length) addNikayaPara(raw.slice(lastAt));
  };
  renderNikayaMarked(String(item.body || ''));
  nikayaState.renderedSeq = seq;
  nikayaState.ttsPaused = false;
  if (!nikayaState.ttsOn) nikayaState.ttsIdx = 0;
  updateNikayaTtsBtn();
  $('#nikayaInfo').textContent = (item.by === 'gilbeot' ? '길벗' : '도반') + ' 정리 · ' + item.date;
  $('#nikayaPrevBtn').disabled = (seq <= 1);
  $('#nikayaNextBtn').disabled = (seq >= cat.lastSeq);
  applyNikayaNotes(seq);
  {
    const dict = {"婆羅門": "인도의 사제 계급", "沙門": "출가 수행자", "世尊": "세상에서 존귀하신 분", "受": "느낌", "比丘": "남자 출가 수행자", "尊者": "존경받는 분", "智慧": "바르게 아는 힘", "出家": "집을 떠나 수행함", "如來": "부처님", "梵天": "하늘의 큰 신", "衆生": "모든 살아 있는 존재", "人間": "사람 사는 세상", "三昧": "마음 모음", "貪欲": "움켜쥐려는 욕망", "解脫": "집착에서 벗어남", "見解": "굳게 믿는 생각", "自我": "변하지 않는 나라고 여기는 것", "布施": "베풂", "禪定": "마음이 고요히 모인 경지", "涅槃": "번뇌가 다한 경지", "業": "의도적 행위", "天上": "하늘 세상", "地獄": "괴로운 세상", "生": "태어남", "煩惱": "마음을 괴롭히는 것", "戒律": "계와 율", "果報": "업의 결과", "在家": "집에서 사는 삶", "輪廻": "돌고 도는 삶", "無常": "늘 그대로 있지 않음", "識": "알음알이", "精進": "부지런히 나아감", "行": "행위", "色": "몸·물질", "無色": "물질이 없음", "菩薩": "깨달음을 향해 가는 분", "知見": "알고 봄", "非人": "사람 아닌 존재", "遍淨天": "두루 맑은 하늘", "輪刀": "수레바퀴 칼", "觸": "닿음", "胎": "모태", "老死": "늙음과 죽음", "緣起": "인연하여 일어남", "相": "모양", "畜生": "짐승", "無明": "어리석음", "無作": "지음 없음", "灌頂": "머리에 물을 부음", "比丘尼": "여자 출가 수행자", "有": "존재·생성", "慈悲": "사랑하고 가엾이 여김", "愛": "갈망", "將軍": "장군", "天耳": "하늘 귀", "天眼": "하늘 눈", "取": "집착", "光音天": "빛나는 하늘", "修羅": "아수라 무리", "三明": "세 가지 앎", "沙門果經": "사문과경", "梵網經": "범망경", "大本經": "대본경", "大因緣經": "대인연경", "三明經": "삼명경", "名色": "정신과 물질", "功德": "마음을 맑히는 선한 힘", "因緣": "서로 의지해 맺어짐", "虛空": "텅 빈 공간", "空無邊處": "‘허공은 무한하다’고 들어 머무는 경지", "識無邊處": "‘식(알음알이)은 무한하다’고 들어 머무는 경지", "無所有處": "‘아무것도 없다’고 들어 머무는 경지", "非想非非想處": "생각도 아니고 생각 없음도 아닌 경지", "順行": "차례대로 나아감", "逆行": "거꾸로 되돌아감", "王": "임금", "神通力": "신통한 힘", "威力": "큰 힘과 위엄", "災殃": "큰 불행", "破滅": "무너져 사라짐", "大臣": "높은 벼슬아치", "病": "몸의 병환", "力": "힘", "對答": "물음에 답함", "人事": "서로 인사함", "繁榮": "번성하여 잘됨", "衰退": "점점 약해짐", "和合": "서로 어울려 하나 됨", "法": "이치와 법칙", "恭敬": "공손히 존경함", "尊重": "높이 받듦", "禮拜": "절하며 받듦", "女人": "여자", "處女": "처녀", "祠堂": "제사 지내는 집", "供物": "바치는 물건", "阿羅漢": "번뇌를 다 끊은 분", "保護": "지켜 줌", "安全": "위험이 없음", "賂物": "뇌물", "不和": "서로 사이가 좋지 않음", "堂": "모이는 집", "僧伽": "출가자 모임", "學習規則": "배우고 익힐 규칙", "引導者": "이끄는 분", "長老": "오래 수행한 스님", "渴愛": "갈망", "居處": "머무는 곳", "修行者": "수행하는 사람", "信": "믿는 마음", "念覺支": "마음챙김 각지", "擇法覺支": "법을 가리는 각지", "精進覺支": "정진 각지", "喜覺支": "기쁨 각지", "輕安覺支": "가볍고 편안한 각지", "定覺支": "마음 모음 각지", "捨覺支": "평온히 놓는 각지", "無我": "변하지 않는 나 없음", "不淨": "깨끗하지 않음", "慈愛": "사랑하고 아끼는 마음", "法談": "법에 대한 말씀", "戒行": "계를 지키는 행실", "利益": "이로움", "欲望": "바라는 마음", "存在": "있음", "休憩所": "쉬는 곳", "過去": "지나간 때", "未來": "앞으로 올 때", "獅子吼": "사자처럼 당당한 말씀", "城": "성", "門樓": "성문 위 누각", "生物": "살아 있는 것", "障礙": "막고 방해함", "四念處": "네 가지 마음챙김", "優婆塞": "재가 남자 신자", "客舍": "손님이 머무는 집", "沈默": "말없이 잠잠함", "燈": "등불", "鉢盂": "스님이 쓰는 밥그릇", "袈裟": "스님이 입는 법복", "居士": "집에서 사는 재가자", "放逸": "마음을 놓아 게을러짐", "財物": "재물", "刹帝利": "인도의 왕족 계급", "昏迷": "정신을 잃고 어지러움", "惡處": "나쁜 곳", "神": "하늘의 신", "忉利天": "서른셋 신의 하늘", "交易": "물건을 사고팖", "供養": "정성껏 바침", "宿所": "머물러 자는 곳", "午前": "낮 열두 시 전", "偈頌": "운율 있는 말씀", "節制": "알맞게 조절함", "感興": "마음에 우러난 감흥", "四聖諦": "네 가지 거룩한 진리", "修行": "마음을 닦아 행함", "善逝": "잘 가신 분, 부처님", "優婆夷": "재가 여자 신자", "五下分結": "아래로 묶는 다섯 매듭", "結縛": "묶어 매는 것", "法門": "법을 여는 문", "弟子": "제자", "宣言": "분명히 밝힘", "餓鬼": "굶주린 귀신", "境界": "경지", "惡道": "나쁜 길", "墮落": "나쁜 곳에 떨어짐", "確信": "굳게 믿음", "實踐": "실제로 행함", "具足": "갖추어짐", "合掌": "두 손을 모음", "禮敬": "예를 갖추어 받듦", "福田": "복을 짓는 밭", "妓女": "기녀", "裝飾": "꾸밈", "車軸": "수레바퀴 축", "十萬": "십만", "三十三天": "서른셋 신의 하늘", "安居": "한곳에 머물며 수행함", "生命力": "살아 있는 힘", "方向": "향하는 쪽", "表象": "마음에 떠오르는 상", "口誦": "입으로 외움", "托鉢": "발우 들고 공양을 받음", "四如意足": "뜻을 이루는 네 수행", "壽命": "사는 햇수", "暗示": "슬쩍 알려 줌", "幸福": "행복", "大般涅槃經": "큰 열반의 경", "意識": "생각으로 알아차리는 마음", "制約": "묶어 제한함", "傳承": "이어받아 전함", "呪文": "주문", "職業": "하는 일", "意": "생각으로 알아차리는 마음", "沙門果": "출가 수행의 열매", "歸依": "의지해 따름", "使者": "심부름하는 이", "方便": "이끄는 방법", "出離": "벗어남", "正見": "바른 견해", "正思惟": "바른 생각", "正語": "바른 말", "正業": "바른 행위", "正命": "바른 생계", "正精進": "바른 정진", "正念": "바른 마음챙김", "正定": "바른 선정", "律": "지켜야 할 규율", "具足戒": "비구가 받는 계", "別住": "따로 머무는 기간", "厭惡": "싫어하여 떠남", "離貪": "탐욕에서 떠남", "大梵天": "범천 가운데 가장 높은 신", "墜落": "떨어짐", "淸淨": "맑고 깨끗함", "歸依處": "의지해 따르는 곳", "隨行員": "곁에서 따르는 이", "金剛手": "금강저를 든 신", "六根": "눈 귀 코 혀 몸 뜻", "七覺支": "깨달음의 일곱 요소", "五力": "다섯 가지 힘", "五根": "다섯 가지 뿌리", "八正道": "여덟 가지 바른 길", "劫": "아주 긴 시간", "四正勤": "네 가지 바른 노력", "神通": "신통한 힘", "由旬": "옛 인도의 거리 단위", "塔": "탑", "轉輪聖王": "세상을 다스리는 성왕", "亞麻": "아마 섬유로 짠 천", "他化自在天": "욕계 여섯 하늘 가운데 가장 높은 하늘", "光彩": "빛나는 모양", "兜率天": "욕계 여섯 하늘 가운데 넷째 하늘", "內宮": "궁궐 안쪽, 왕비가 머무는 곳", "兵力": "군사의 힘", "副王": "왕을 돕는 버금가는 왕", "化樂天": "욕계 여섯 하늘 가운데 다섯째 하늘", "名聲": "널리 알려진 이름", "喜悅": "기뻐하는 마음", "四大王天": "욕계 여섯 하늘 가운데 첫째 하늘", "夜叉": "사람을 해치기도 하고 지키기도 하는 신령한 존재", "夜摩天": "욕계 여섯 하늘 가운데 셋째 하늘", "大王": "큰 왕", "天子": "하늘의 아들, 천신", "天蓋": "머리 위에 드리우는 덮개", "宮殿": "왕이 머무는 큰 집", "寶石": "귀하고 빛나는 돌", "布薩": "계를 되새기며 참회하는 날", "平牀": "평평한 침상", "平靜": "고요하고 평온함", "徵表": "겉으로 드러난 표시", "感官": "보고 듣고 느끼는 기관", "憐愍": "가엾이 여기는 마음", "梵住": "자비희사로 머무는 마음", "樓閣": "높게 지은 집", "毛布": "털로 짠 천", "水晶": "맑고 투명한 보석", "法王": "법으로 다스리는 왕", "王位": "왕의 자리", "王都": "왕이 머무는 도읍", "象牙": "코끼리 어금니", "跏趺坐": "두 발을 반대쪽 허벅지에 올려 앉는 자세", "都市": "큰 마을, 도읍", "阿修羅": "신들과 다투는 존재 무리", "雨安居": "우기에 한곳에 머물며 수행하는 기간", "雨期": "비가 많이 오는 철", "靑銅": "구리와 주석을 섞은 쇠붙이", "飮食": "먹고 마시는 것", "魔羅": "수행을 방해하는 마왕"};
    bodyEl.querySelectorAll('.nk-sent').forEach(sp=>{
      sp.innerHTML = sp.innerHTML.replace(/\(([\u4e00-\u9fff]+)\)/g, (m,h)=> dict[h] ? '<button type="button" class="nk-hanja" data-h="'+h+'">('+h+')</button>' : m);
    });
    bodyEl.querySelectorAll('.nk-hanja').forEach(b=>b.addEventListener('click',e=>{
      e.stopPropagation();
      document.querySelectorAll('.nk-hanja-pop').forEach(x=>x.remove());
      const pop=document.createElement('span'); pop.className='nk-hanja-pop';
      pop.textContent=b.dataset.h+' · '+dict[b.dataset.h];
      b.after(pop);
      const r=pop.getBoundingClientRect();
      if (r.left < 8) pop.style.marginLeft = (-20 + (8 - r.left)) + 'px';
      else if (r.right > innerWidth - 8) pop.style.marginLeft = (-20 - (r.right - (innerWidth - 8))) + 'px';
      setTimeout(()=>pop.remove(),3500);
    }));
  }
}
const scrollNkTopBar = () => {
  const t = $('.nikaya-tts-row') || $('#nikayaMeta') || $('#nikayaTitle');
  const navH = ($('nav.tabs') ? $('nav.tabs').getBoundingClientRect().height : 62) + 8;
  if (t) {
    const y = t.getBoundingClientRect().top + window.scrollY - navH;
    window.scrollTo({ top: Math.max(0, y), behavior:'smooth' });
  } else {
    window.scrollTo({ top:0, behavior:'smooth' });
  }
};
if ($('#nikayaPrevBtn')) $('#nikayaPrevBtn').addEventListener('click', ()=>{ stopNikayaTts(); renderNikayaSeq(nikayaState.seq - 1).then(scrollNkTopBar); });
if ($('#nikayaNextBtn')) $('#nikayaNextBtn').addEventListener('click', ()=>{ stopNikayaTts(); renderNikayaSeq(nikayaState.seq + 1).then(scrollNkTopBar); });
if ($('#nikayaSelect')) $('#nikayaSelect').addEventListener('change', e=>{ stopNikayaTts(); renderNikayaSeq(Number(e.target.value)).then(scrollNkTopBar); });
(function(){
  const badgeBtn = $('#nikayaBadge'), pop = $('#nikayaQuickPop'), sel = $('#nikayaSelect'), bd = $('#nkQuickBackdrop');
  if (!badgeBtn || !pop || !sel) return;
  const headEl = badgeBtn.parentElement;
  let openedAt = 0;
  const closePop = () => {
    pop.hidden = true;
    pop.classList.remove('is-center');
    if (headEl && pop.parentElement !== headEl) headEl.appendChild(pop);
    if (bd) bd.hidden = true;
    badgeBtn.setAttribute('aria-expanded', 'false');
  };
  const openPop = (asCenter) => {
    pop.innerHTML = '';
    nikayaTocGroups().forEach(g => {
      if (g.id) {
        const ge = document.createElement('div');
        ge.className = 'nk-quick-grp';
        ge.textContent = g.label;
        pop.appendChild(ge);
      }
      g.entries.forEach(e => addOpt(e));
    });
    function addOpt(e){
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nk-quick-opt' + (e.seq === nikayaState.seq ? ' is-cur' : '');
      b.textContent = e.label;
      b.addEventListener('click', () => {
        closePop();
        stopNikayaTts();
        renderNikayaSeq(e.seq).then(scrollNkTopBar);
      });
      pop.appendChild(b);
    }
    if (!nikayaState.catalog || !nikayaState.catalog.completed) {
      const f = document.createElement('div');
      f.className = 'nk-quick-foot';
      f.textContent = '🪷 매일 아침 새 경전이 순차로 추가됩니다';
      pop.appendChild(f);
    }
    pop.classList.toggle('is-center', !!asCenter);
    if (asCenter) document.body.appendChild(pop);
    else if (headEl && pop.parentElement !== headEl) headEl.appendChild(pop);
    if (bd) bd.hidden = !asCenter;
    openedAt = Date.now();
    pop.hidden = false;
    badgeBtn.setAttribute('aria-expanded', 'true');
    const cur = pop.querySelector('.is-cur');
    if (cur) setTimeout(() => { try { cur.scrollIntoView({ block:'nearest' }); } catch(e){} }, 10);
  };
  window._openNikayaCenterPop = () => openPop(true);
  badgeBtn.addEventListener('click', e => {
    e.stopPropagation();
    const np = $('#nikayaNewPop'); if (np) np.hidden = true;
    if (pop.hidden || pop.classList.contains('is-center')) openPop(false); else closePop();
  });
  if (bd) bd.addEventListener('click', () => { if (Date.now() - openedAt > 180) closePop(); });
  document.addEventListener('click', e => {
    if (!pop.hidden && Date.now() - openedAt > 180 && !pop.contains(e.target) && e.target !== badgeBtn) closePop();
  });
})();
(function(){
  const newBtn = $('#nikayaNew'), pop = $('#nikayaNewPop');
  if (!newBtn || !pop) return;
  let openedAt = 0;
  const closePop = () => { pop.hidden = true; newBtn.setAttribute('aria-expanded', 'false'); };
  const openPop = async () => {
    const cat = nikayaState.catalog; if (!cat) return;
    const from = nikayaState.newFrom || cat.lastSeq, to = nikayaState.newTo || cat.lastSeq;
    await ensureNikayaOrder(cat);
    const labelOf = {};
    nikayaTocGroups().forEach(g => {
      /* 제목은 팔리어 병기를 빼고 짧게, 소제목이 먼저 보이게 합니다. */
      let t = String(g.title || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
      if (t.length > 7) t = t.slice(0, 7) + '…';
      g.entries.forEach(e => { labelOf[e.seq] = (t ? t + ' · ' : '') + e.label; });
    });
    pop.innerHTML = '';
    const ge = document.createElement('div');
    ge.className = 'nk-quick-grp';
    ge.textContent = '새로 추가된 편 ' + Math.max(0, to - from + 1) + '편';
    pop.appendChild(ge);
    for (let seq = from; seq <= to; seq++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nk-quick-opt' + (seq === nikayaState.seq ? ' is-cur' : '');
      b.textContent = seq + '편 ' + (labelOf[seq] || '새 편');
      b.addEventListener('click', () => {
        closePop();
        stopNikayaTts();
        renderNikayaSeq(seq).then(scrollNkTopBar);
      });
      pop.appendChild(b);
    }
    openedAt = Date.now();
    pop.hidden = false;
    newBtn.setAttribute('aria-expanded', 'true');
  };
  newBtn.addEventListener('click', e => {
    e.stopPropagation();
    const qp = $('#nikayaQuickPop'); if (qp) qp.hidden = true;
    if (pop.hidden) openPop(); else closePop();
  });
  document.addEventListener('click', e => {
    if (!pop.hidden && Date.now() - openedAt > 180 && !pop.contains(e.target) && e.target !== newBtn) closePop();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) closePop(); });
})();
(function(){
  const inp = $('#nikayaSearchInp'), clr = $('#nikayaSearchClr'), resEl = $('#nikayaSearchRes'), chipsEl = $('#nikayaSearchChips');
  const floatBtn = $('#nkSelFloat'), floatTxt = $('#nkSelFloatTxt'), bodyEl = $('#nikayaBody');
  const sgFloatBtn = $('#nkSgFloat');
  const noteFloatBtn = $('#nkNoteFloat');
  const hideNoteFloat = () => { if (noteFloatBtn) noteFloatBtn.hidden = true; };
  if (!inp || !resEl) return;
  const SIDX_KEY = 'shimteo.nikaya.sidx.v1', QHIST_KEY = 'shimteo.nikaya.qhist.v1';
  let sidxCache = null, selTimer = null, pendingWord = '', pendingOcc = 1, pendingPassage = null, sgHoverDown = false, noteHoverDown = false;
  const hideSgFloat = () => { if (sgFloatBtn) sgFloatBtn.hidden = true; };
  const grabPassage = () => {
    if (!bodyEl) return;
    try {
      const sel = window.getSelection && window.getSelection();
      if (!sel || !sel.rangeCount || sel.isCollapsed) return;
      const range = sel.getRangeAt(0);
      if (!bodyEl.contains(range.commonAncestorContainer) && !range.intersectsNode(bodyEl)) return;
      const raw = sel.toString();
      const w = raw.replace(/\s+/g, ' ').trim();
      const text = ctx.sgNormalizeNikayaText(raw);
      if (!text || !(/\s/.test(w) || w.length > 10)) return;
      const titleEl = $('#nikayaTitle'), subEl = $('#nikayaSub');
      pendingPassage = Object.assign({}, pendingPassage || {}, {
        text,
        title: ((titleEl && titleEl.textContent) || '').trim(),
        sub: ((subEl && subEl.textContent) || '').trim()
      });
    } catch(e){}
  };
  const loadQHist = () => { try { const a = JSON.parse(localStorage.getItem(QHIST_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; } };
  const renderQChips = () => {
    if (!chipsEl) return;
    const list = loadQHist();
    chipsEl.innerHTML = '';
    if (!list.length) { chipsEl.hidden = true; return; }
    chipsEl.hidden = false;
    list.forEach(w => {
      const chip = document.createElement('span');
      chip.className = 'nk-qchip';
      const wb = document.createElement('button');
      wb.type = 'button'; wb.className = 'nk-qchip-word'; wb.textContent = w;
      wb.addEventListener('click', () => { inp.value = w; runSearch(w, false, true); });
      const db = document.createElement('button');
      db.type = 'button'; db.className = 'nk-qchip-del'; db.textContent = '×';
      db.setAttribute('aria-label', w + ' 검색 기록 삭제');
      db.addEventListener('click', () => {
        const next = loadQHist().filter(x => x !== w);
        try { localStorage.setItem(QHIST_KEY, JSON.stringify(next)); } catch(e){}
        renderQChips();
      });
      chip.appendChild(wb); chip.appendChild(db);
      chipsEl.appendChild(chip);
    });
  };
  const saveQHist = w => {
    const t = String(w || '').trim();
    if (!t) return;
    const next = [t, ...loadQHist().filter(x => x !== t)].slice(0, 12);
    try { localStorage.setItem(QHIST_KEY, JSON.stringify(next)); } catch(e){}
    renderQChips();
  };
  const escHtml = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const markTxt = (s, q) => {
    const safe = escHtml(s);
    if (!q) return safe;
    const eq = escHtml(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(eq, 'gi'), m => '<mark>' + m + '</mark>');
  };
  async function ensureSearchIdx(){
    const cat = nikayaState.catalog;
    const stamp = cat ? (cat.lastSeq + '-' + (cat.rev || 1)) : '';
    if (sidxCache && (!stamp || sidxCache._stamp === stamp)) return sidxCache;
    try {
      const saved = JSON.parse(localStorage.getItem(SIDX_KEY) || 'null');
      if (saved && stamp && saved._stamp === stamp && Array.isArray(saved.items)) {
        sidxCache = saved; return sidxCache;
      }
    } catch(e){}
    const res = await fetch('nikaya/search-index.json' + (stamp ? '?v=' + stamp : ''));
    if (!res.ok) throw new Error('sidx fetch fail');
    const data = await res.json();
    data._stamp = stamp || (data.lastSeq + '-' + (data.rev || 1));
    sidxCache = data;
    try { localStorage.setItem(SIDX_KEY, JSON.stringify(data)); } catch(e){}
    return sidxCache;
  }
  async function jumpToSeqWord(seq, word){
    stopNikayaTts();
    await renderNikayaSeq(seq);
    if (!bodyEl) return;
    const rawW = String(word || '').trim();
    if (!rawW) { window.scrollTo({ top:0, behavior:'smooth' }); return; }
    const escRe = rawW.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escRe, 'gi');
    let firstMark = null;
    const allMarks = [];
    const walker = document.createTreeWalker(bodyEl, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let tn;
    while ((tn = walker.nextNode())) {
      if (tn.nodeValue && re.test(tn.nodeValue)) nodes.push(tn);
      re.lastIndex = 0;
    }
    nodes.forEach(node => {
      const txt = node.nodeValue;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0, m;
      while ((m = re.exec(txt)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        const mk = document.createElement('mark');
        mk.className = 'nk-word-hit';
        mk.textContent = m[0];
        if (!firstMark) firstMark = mk;
        allMarks.push(mk);
        frag.appendChild(mk);
        last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
    const focusMark = mk => {
      const paliParent = mk.closest('.nk-p.nk-pali');
      if (paliParent && !paliParent.classList.contains('is-open')) {
        paliParent.classList.add('is-open');
        const pb = paliParent.querySelector('.nk-pali-btn');
        if (pb) { pb.setAttribute('aria-expanded', 'true'); const sp = pb.querySelector('span'); if (sp) sp.textContent = '원문접기'; }
      }
      mk.style.animation = 'none'; void mk.offsetWidth; mk.style.animation = '';
      mk.scrollIntoView({ behavior:'smooth', block:'center' });
    };
    if (allMarks.length > 1) {
      allMarks.forEach((mk, idx) => {
        mk.classList.add('is-multi');
        const sup = document.createElement('sup');
        sup.className = 'nk-word-idx';
        sup.textContent = (idx + 1) + '/' + allMarks.length;
        mk.appendChild(sup);
        mk.addEventListener('click', e => {
          e.stopPropagation();
          const next = allMarks[(idx + 1) % allMarks.length];
          focusMark(next);
        });
      });
    }
    if (firstMark) {
      setTimeout(() => { focusMark(firstMark); }, 60);
    } else {
      const btn = document.querySelector('#nikayaTtsBtn');
      if (typeof scrollNkTopBar === 'function') setTimeout(() => scrollNkTopBar(), 60);
      else window.scrollTo({ top:0, behavior:'smooth' });
    }
  }
  async function runSearch(rawQ, fromFloat, saveChip){
    const q = String(rawQ || '').trim();
    if (clr) clr.hidden = !q;
    if (!q) { resEl.hidden = true; resEl.innerHTML = ''; return; }
    if (!fromFloat) {
      resEl.hidden = false;
      resEl.innerHTML = '<div class="nk-search-empty">찾는 중…</div>';
    }
    try {
      const idx = await ensureSearchIdx();
      const ql = q.toLowerCase();
      const hits = [];
      for (const it of (idx.items || [])) {
        const qaHits = (it.qa || []).filter(qa =>
          (qa.who + ' ' + qa.topic + ' ' + qa.q + ' ' + qa.b).toLowerCase().includes(ql)
        );
        const pos = (it.txt || '').toLowerCase().indexOf(ql);
        if (qaHits.length || pos >= 0 || (it.title + ' ' + it.sub).toLowerCase().includes(ql)) {
          hits.push({ it, qaHits, pos });
        }
      }
      if (!hits.length) {
        if (fromFloat) {
          resEl.hidden = true; resEl.innerHTML = '';
          toast('“' + q + '” 검색 결과가 없습니다.');
          return;
        }
        resEl.innerHTML = '<div class="nk-search-empty">“' + escHtml(q) + '”에 맞는 말씀이 아직 없어요.</div>';
        return;
      }
      if (fromFloat || saveChip) saveQHist(q);
      resEl.hidden = false;
      resEl.innerHTML = '';
      hits.slice(0, 20).forEach(({ it, qaHits, pos }) => {
        const box = document.createElement('div');
        box.className = 'nk-res-item';
        const top = document.createElement('div');
        top.className = 'nk-res-top';
        const ttl = document.createElement('span');
        ttl.className = 'nk-res-title';
        ttl.textContent = it.seq + '편 · ' + it.title + (it.sub ? ' — ' + it.sub.replace(/^제\d+장\s*[·.]\s*/, '') : '');
        const go = document.createElement('button');
        go.type = 'button'; go.className = 'nk-res-go'; go.textContent = '원글 보기';
        go.addEventListener('click', () => { saveQHist(q); jumpToSeqWord(it.seq, q); });
        top.appendChild(ttl); top.appendChild(go); box.appendChild(top);
        qaHits.slice(0, 2).forEach(qa => {
          const qb = document.createElement('button');
          qb.type = 'button'; qb.className = 'nk-res-qa-btn';
          qb.innerHTML = '<span class="nk-res-badge">' + markTxt(qa.who, q) + ' · ' + markTxt(qa.topic, q) + '</span>' + markTxt(qa.q, q);
          const ans = document.createElement('div');
          ans.className = 'nk-res-ans'; ans.hidden = true;
          ans.innerHTML = '<b>부처님 말씀</b> · ' + markTxt(qa.b || '원글에서 이어집니다.', q);
          qb.addEventListener('click', () => { ans.hidden = !ans.hidden; });
          box.appendChild(qb); box.appendChild(ans);
        });
        if (!qaHits.length && pos >= 0) {
          const s0 = Math.max(0, pos - 28), s1 = Math.min(it.txt.length, pos + q.length + 52);
          const sn = document.createElement('div');
          sn.className = 'nk-res-snip';
          sn.innerHTML = (s0 > 0 ? '…' : '') + markTxt(it.txt.slice(s0, s1), q) + (s1 < it.txt.length ? '…' : '');
          box.appendChild(sn);
        }
        resEl.appendChild(box);
      });
      if (fromFloat) {
        inp.value = q;
        if (clr) clr.hidden = false;
        setTimeout(() => { window.scrollTo({ top:0, behavior:'smooth' }); }, 40);
      }
    } catch(e) {
      resEl.innerHTML = '<div class="nk-search-empty">색인을 불러오지 못했습니다.</div>';
    }
  }
  const resetSearchUi = () => {
    inp.value = '';
    if (clr) clr.hidden = true;
    resEl.hidden = true; resEl.innerHTML = '';
    if (floatBtn) floatBtn.hidden = true;
    hideSgFloat(); hideNoteFloat();
    pendingWord = ''; pendingPassage = null;
    renderQChips();
  };
  resetSearchUi();
  window.addEventListener('pageshow', resetSearchUi);
  let deb = null;
  inp.addEventListener('input', () => { if (floatBtn) floatBtn.hidden = true; if (clr) clr.hidden = !inp.value.trim(); clearTimeout(deb); deb = setTimeout(() => runSearch(inp.value), 120); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(deb); runSearch(inp.value, false, true); } });
  if (clr) clr.addEventListener('click', () => { inp.value = ''; runSearch(''); inp.focus(); });
  function checkSelection(){
    if (!floatBtn || !bodyEl || !$('#panel-nikaya') || $('#panel-nikaya').hidden) {
      if (floatBtn) floatBtn.hidden = true;
      hideSgFloat(); hideNoteFloat(); pendingWord = ''; pendingPassage = null;
      return;
    }
    const sel = window.getSelection ? window.getSelection() : null;
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      if (sgHoverDown || noteHoverDown) return; /* 사경하기·각주요청 버튼을 누르는 동안은 잠시 유지 */
      floatBtn.hidden = true; hideSgFloat(); hideNoteFloat();
      pendingWord = ''; pendingPassage = null;
      return;
    }
    const range = sel.getRangeAt(0);
    const anc = range.commonAncestorContainer;
    const titleEl = $('#nikayaTitle'), subEl = $('#nikayaSub');
    if (!bodyEl.contains(anc) && !(titleEl && titleEl.contains(anc)) && !(subEl && subEl.contains(anc))) {
      floatBtn.hidden = true; hideSgFloat(); hideNoteFloat();
      pendingWord = ''; pendingPassage = null;
      return;
    }
    const raw = sel.toString();
    const w = raw.replace(/\s+/g, ' ').trim();
    let inBody = bodyEl.contains(anc);
    if (!inBody) { try { inBody = range.intersectsNode(bodyEl); } catch(e){} }
    const passageText = ctx.sgNormalizeNikayaText(raw);
    /* 2어절 이상(공백 포함) 또는 10자 초과 구절 → 선택 영역 바로 아래 "사경하기" 버튼.
       한 칸 띄어진 말도 18자 이내면 각주요청 버튼을 함께 보여줍니다. */
    if (inBody && passageText && (/\s/.test(w) || w.length > 10)) {
      floatBtn.hidden = true; pendingWord = '';
      let last = null;
      try { const rects = range.getClientRects(); if (rects && rects.length) last = rects[rects.length - 1]; } catch(e){}
      const b = range.getBoundingClientRect();
      pendingPassage = {
        text: passageText,
        title: ((titleEl && titleEl.textContent) || '').trim(),
        sub: ((subEl && subEl.textContent) || '').trim(),
        left: b.left, top: b.top, right: b.right, bottom: b.bottom,
        lastLeft: last ? last.left : null, lastRight: last ? last.right : null, lastBottom: last ? last.bottom : null
      };
  if (sgFloatBtn) {
        sgFloatBtn.hidden = false;
        const bw = sgFloatBtn.offsetWidth || 108, bh = sgFloatBtn.offsetHeight || 36;
        const vw = window.innerWidth || 360, vh = window.innerHeight || 600;
        const cx = pendingPassage.lastLeft != null ? (pendingPassage.lastLeft + pendingPassage.lastRight) / 2 : (b.left + b.right) / 2;
        const under = pendingPassage.lastBottom != null ? pendingPassage.lastBottom : b.bottom;
        let left = cx - bw / 2;
        left = Math.max(8, Math.min(vw - bw - 8, left));
        let top = under + 8;
        if (top + bh > vh - 8) top = b.top - bh - 8;
        if (top < 8) top = Math.max(8, Math.min(vh - bh - 8, under + 8));
        sgFloatBtn.style.left = Math.round(left) + 'px';
        sgFloatBtn.style.top = Math.round(top) + 'px';
      }
      /* 띄어진 말도 각주요청 가능: 문단을 넘지 않고 18자 이내일 때만 선택 끝 행에 붙입니다. */
      if (noteFloatBtn && w.length >= 1 && w.length <= 18 && !/\n\s*\n/.test(raw)) {
        pendingWord = w; pendingOcc = 1;
        try {
          const pre = document.createRange(); pre.selectNodeContents(bodyEl); pre.setEnd(range.startContainer, range.startOffset);
          const pat = w.split(/\s+/).map(c => c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+');
          pendingOcc = (pre.toString().match(new RegExp(pat, 'g')) || []).length + 1;
        } catch(e){}
        const b2 = last || range.getBoundingClientRect();
        noteFloatBtn.hidden = false;
        const bw = noteFloatBtn.offsetWidth || 84, bh = noteFloatBtn.offsetHeight || 34;
        const vw = window.innerWidth || 360, vh = window.innerHeight || 600;
        let left = b2.right + 6;
        if (left + bw > vw - 8) left = b2.left - bw - 6;
        left = Math.max(8, Math.min(vw - bw - 8, left));
        let top = b2.top + (b2.height - bh) / 2;
        top = Math.max(8, Math.min(vh - bh - 8, top));
        noteFloatBtn.style.left = Math.round(left) + 'px';
        noteFloatBtn.style.top = Math.round(top) + 'px';
      } else hideNoteFloat();
      return;
    }
    pendingPassage = null; hideSgFloat(); hideNoteFloat();
    if (w.length < 1 || w.length > 18) { floatBtn.hidden = true; return; }
    pendingWord = w; pendingOcc = 1;
    try { const pre = document.createRange(); pre.selectNodeContents(bodyEl); pre.setEnd(range.startContainer, range.startOffset); pendingOcc = pre.toString().split(w).length; } catch(e){}
    if (floatTxt) floatTxt.textContent = '“' + w + '” 검색';
    floatBtn.hidden = false;
    /* 각주요청은 하단이 아니라 선택 끝부분과 같은 한 행에 붙입니다 */
    if (noteFloatBtn && inBody) {
      let last = null;
      try { const rects = range.getClientRects(); if (rects && rects.length) last = rects[rects.length - 1]; } catch(e){}
      const b = last || range.getBoundingClientRect();
      noteFloatBtn.hidden = false;
      const bw = noteFloatBtn.offsetWidth || 84, bh = noteFloatBtn.offsetHeight || 34;
      const vw = window.innerWidth || 360, vh = window.innerHeight || 600;
      let left = b.right + 6;
      if (left + bw > vw - 8) left = b.left - bw - 6;
      left = Math.max(8, Math.min(vw - bw - 8, left));
      let top = b.top + (b.height - bh) / 2;
      top = Math.max(8, Math.min(vh - bh - 8, top));
      noteFloatBtn.style.left = Math.round(left) + 'px';
      noteFloatBtn.style.top = Math.round(top) + 'px';
    }
  }
  document.addEventListener('selectionchange', () => { clearTimeout(selTimer); selTimer = setTimeout(checkSelection, 140); });
  if (floatBtn) floatBtn.addEventListener('click', () => {
    const w = pendingWord;
    floatBtn.hidden = true;
    try { window.getSelection().removeAllRanges(); } catch(e){}
    if (!w) return;
    runSearch(w, true);
  });
  if (noteFloatBtn) {
    ['pointerdown','touchstart','mousedown'].forEach(ev => noteFloatBtn.addEventListener(ev, () => { noteHoverDown = true; setTimeout(() => { noteHoverDown = false; }, 600); }, { passive:true }));
    noteFloatBtn.addEventListener('click', async () => {
      const w = pendingWord; hideNoteFloat(); hideSgFloat();
      if (floatBtn) floatBtn.hidden = true;
      if (!w) return;
      const occ = pendingOcc || 1;
      try { window.getSelection().removeAllRanges(); } catch(e){}
      const seq = nikayaState.seq;
      const done = (await nkLoadNotes()).some(n => Number(n.seq)===seq && n.word===w && (n.occ||1)===occ && n.status==='done');
      if (done){ toast('“' + w + '”는 이미 각주가 있어요.'); return; }
      const mine = await nkLoadMyNoteRequests();
      if (mine.some(n => Number(n.seq)===seq && n.word===w && (n.occ||1)===occ)){ toast('“' + w + '”는 이미 각주 요청이 있어요.'); return; }
      const note = { seq, word:w, occ, status:'pending', by:'request', mine:true };
      let saved = false;
      try {
        const f = await ctx.readyForWrite();
        if (f && ctx.getUid()){
          note.reqId = nkReqDocId(ctx.getUid(), seq, w, occ);
          const ref = f.doc(f.db, 'nikaya_note_requests', note.reqId);
          const exist = await f.getDoc(ref);
          if (exist.exists()){ toast('“' + w + '”는 이미 각주 요청이 있어요.'); return; }
          await f.setDoc(ref, { seq, word:w, occ, status:'open', uid:ctx.getUid(), createdAt:f.serverTimestamp() });
          saved = true;
        }
      } catch(err){}
      const list = (nkMyReqCache || mine).filter(n => !(Number(n.seq)===seq && n.word===w && (n.occ||1)===occ));
      list.push(note); nkMyReqCache = list; nkSaveLocalNotes(list);
      applyNikayaNotes(seq);
      toast(saved ? '“' + w + '” 각주를 요청했어요. 설명이 달리면 색이 들어갑니다.'
                  : '“' + w + '” 각주 요청이 이 기기에만 남았어요. 연결되면 다시 요청해 주세요.');
    });
    window.addEventListener('resize', () => { const _t = $('#jaeFocusTip'), _r = $('#jaeLunarPickRow'); if (_t && !_t.hidden && _t.dataset.for === 'jaeDateInfo' && _r && window._positionJaeFocusTip) window._positionJaeFocusTip(_r); });
  window.addEventListener('scroll', () => { hideNoteFloat(); }, true);
    window.addEventListener('resize', () => { hideNoteFloat(); });
  }
  if (sgFloatBtn) {
    /* 손을 대는 순간 펼쳐진 선택이 풀리기 전에 구절을 붙들어 둡니다 */
    ['pointerdown','touchstart','mousedown'].forEach(ev => sgFloatBtn.addEventListener(ev, () => {
      sgHoverDown = true;
      grabPassage();
      setTimeout(() => { sgHoverDown = false; }, 600);
    }, { passive:true }));
    sgFloatBtn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const p = pendingPassage;
      sgFloatBtn.hidden = true; hideNoteFloat(); pendingPassage = null;
      try { window.getSelection().removeAllRanges(); } catch(err){}
      if (!p || !p.text) return;
      ctx.openSagyeongPage().then(api => api.openFromNikaya(p.text, p.title, p.sub)).catch(() => toast('사경을 불러오지 못했어요'));
    });
    window.addEventListener('scroll', () => { hideSgFloat(); }, true);
    window.addEventListener('resize', () => { hideSgFloat(); });
  }
})();
(function(){
  const bodyEl = $('#nikayaBody'), hintEl = $('#nkSwipeHint'), seqEl = $('#nkSeqFlash');
  if (!bodyEl) return;
  let sx = 0, sy = 0, tracking = false, horiz = false, lastDx = 0, pinch = false, seqAnim = null;
  /* 편을 넘길 때 도착한 편 숫자만 한 번 띄우고 위로 사라지게 합니다. */
  const showSeqFlash = seq => {
    if (!seqEl) return;
    seqEl.classList.toggle('long', String(seq).length >= 4);
    seqEl.textContent = seq;
    if (seqAnim) seqAnim.cancel();
    seqEl.style.opacity = '0';
    if (!seqEl.animate) return;
    seqAnim = seqEl.animate([
      { opacity:0, transform:'translateX(-50%) translateY(16px)' },
      { opacity:.9, transform:'translateX(-50%) translateY(0)', offset:.28 },
      { opacity:.9, transform:'translateX(-50%) translateY(-4px)', offset:.65 },
      { opacity:0, transform:'translateX(-50%) translateY(-10px)' }
    ], { duration:950, easing:'cubic-bezier(.22,.7,.3,1)' });
  };
  const THRESH = 58;
  const zoomed = () => !!(window.visualViewport && window.visualViewport.scale > 1.01);
  const syncZoomPan = () => bodyEl.classList.toggle('nk-zoomed', zoomed());
  if (window.visualViewport) window.visualViewport.addEventListener('resize', syncZoomPan);
  syncZoomPan();
  const resetSwipe = () => {
    tracking = false; horiz = false; lastDx = 0;
    bodyEl.style.transition = 'transform .22s ease';
    bodyEl.style.transform = '';
    if (hintEl) hintEl.hidden = true;
  };
  bodyEl.addEventListener('touchstart', e=>{
    syncZoomPan();
    if (zoomed()) { resetSwipe(); return; }
    if (!e.touches || e.touches.length !== 1) { pinch = true; resetSwipe(); return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    tracking = true; horiz = false; lastDx = 0;
    bodyEl.style.transition = 'none';
  }, { passive: true });
  bodyEl.addEventListener('touchmove', e=>{
    if (zoomed()) { resetSwipe(); return; }
    if (e.touches && e.touches.length > 1) { pinch = true; resetSwipe(); return; }
    if (pinch || !tracking || !e.touches || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - sx;
    const dy = e.touches[0].clientY - sy;
    if (!horiz) {
      if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) { resetSwipe(); return; }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) horiz = true;
      else return;
    }
    lastDx = dx;
    const shift = Math.max(-44, Math.min(44, dx * 0.36));
    bodyEl.style.transform = 'translateX(' + shift.toFixed(1) + 'px)';
    if (hintEl) {
      const cat = nikayaState.catalog;
      if (dx <= -THRESH) {
        hintEl.textContent = (cat && nikayaState.seq < cat.lastSeq) ? '놓으시면 다음 편으로 이동합니다 ▶' : '다음 편은 준비 중입니다';
        hintEl.hidden = false;
      } else if (dx >= THRESH) {
        hintEl.textContent = (nikayaState.seq > 1) ? '◀ 놓으시면 이전 편으로 이동합니다' : '처음 글입니다';
        hintEl.hidden = false;
      } else {
        hintEl.hidden = true;
      }
    }
  }, { passive: true });
  bodyEl.addEventListener('touchend', e=>{
    if (zoomed()) { resetSwipe(); return; }
    if (pinch) { if (!e.touches || e.touches.length === 0) pinch = false; resetSwipe(); return; }
    if (!tracking) return;
    const dx = (e.changedTouches && e.changedTouches[0]) ? (e.changedTouches[0].clientX - sx) : lastDx;
    const wasHoriz = horiz;
    resetSwipe();
    if (!wasHoriz || Math.abs(dx) < THRESH) return;
    const cat = nikayaState.catalog; if (!cat) return;
    if (dx < 0){
      if (nikayaState.seq < cat.lastSeq){
        try { localStorage.setItem('shimteo.nikaya.coach.moved', '1'); } catch(e){}
        const nkCoachEl = $('#nkSwipeCoach'); if (nkCoachEl) { nkCoachEl.classList.remove('is-show'); nkCoachEl.hidden = true; }
        stopNikayaTts(); showSeqFlash(nikayaState.seq + 1); renderNikayaSeq(nikayaState.seq + 1).then(scrollNkTopBar);
      } else { toast('다음편은 준비중입니다'); }
    } else if (dx > 0){
      if (nikayaState.seq > 1){
        try { localStorage.setItem('shimteo.nikaya.coach.moved', '1'); } catch(e){}
        const nkCoachEl = $('#nkSwipeCoach'); if (nkCoachEl) { nkCoachEl.classList.remove('is-show'); nkCoachEl.hidden = true; }
        stopNikayaTts(); showSeqFlash(nikayaState.seq - 1); renderNikayaSeq(nikayaState.seq - 1).then(scrollNkTopBar);
      } else { toast('처음 글입니다'); }
    }
  }, { passive: true });
  bodyEl.addEventListener('touchcancel', e=>{ if (!e.touches || e.touches.length === 0) pinch = false; resetSwipe(); }, { passive: true });
})();
(function(){
  const coach = $('#nkSwipeCoach'), panel = $('#panel-nikaya'), floatToc = $('#nkFloatTocBtn');
  if (!panel) return;
  const syncFloatToc = () => {
    if (floatToc) floatToc.hidden = !!panel.hidden;
  };
  syncFloatToc();
  if (floatToc) floatToc.addEventListener('click', e => {
    e.stopPropagation();
    if (typeof window._openNikayaCenterPop === 'function') window._openNikayaCenterPop();
  });
  if (!coach) {
    if (typeof MutationObserver !== 'undefined') new MutationObserver(syncFloatToc).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    syncFloatToc();
    return;
  }
  const KEY = 'shimteo.nikaya.coach.day';
  let hideTm = null, rmTm = null;
  const hideCoach = () => {
    clearTimeout(hideTm); clearTimeout(rmTm);
    coach.classList.remove('is-show');
    rmTm = setTimeout(() => { coach.hidden = true; }, 480);
  };
  const bodyEl = $('#nikayaBody');
  /* 안내는 들어오자마자 띄우지 않습니다. 짧은 편이라도 마찬가지이며,
     사용자가 직접 스크롤해 본문 10% 지점에 닿을 때만 보여줍니다. */
  let entryScrollY = window.scrollY || 0, userScrolledDown = false;
  const atBodyTenth = () => {
    if (!bodyEl) return false;
    const r = bodyEl.getBoundingClientRect();
    if (!r.height) return false;
    return (r.top + r.height * 0.1) <= window.innerHeight * 0.55;
  };
  const maybeShowCoach = () => {
    syncFloatToc();
    if (panel.hidden || !userScrolledDown || !atBodyTenth()) return;
    try {
      if (localStorage.getItem('shimteo.nikaya.coach.moved')) return;
      if (localStorage.getItem(KEY) === todayKey()) return;
      localStorage.setItem(KEY, todayKey());
    } catch(e){}
    clearTimeout(hideTm); clearTimeout(rmTm);
    coach.hidden = false;
    requestAnimationFrame(() => coach.classList.add('is-show'));
    hideTm = setTimeout(hideCoach, 5000);
  };
  coach.addEventListener('click', hideCoach);
  window.addEventListener('scroll', () => {
    if (panel.hidden) return;
    /* 진입 시점보다 실제로 아래로 내렸을 때만 사용자 스크롤로 봅니다.
       (진입·편 이동 때의 자동 스크롤로는 뜨지 않습니다.) */
    const y = window.scrollY || 0;
    if (!userScrolledDown && y < entryScrollY) entryScrollY = y;
    if (y > entryScrollY + 80) userScrolledDown = true;
    maybeShowCoach();
  }, { passive: true });
  window.addEventListener('resize', syncFloatToc);
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      syncFloatToc();
      if (!panel.hidden) { entryScrollY = window.scrollY || 0; userScrolledDown = false; }
      else hideCoach();
    }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    /* 편이 바뀌어 본문이 새로 그려지면 다시 직접 내려야 뜹니다. */
    if (bodyEl) new MutationObserver(() => { entryScrollY = window.scrollY || 0; userScrolledDown = false; })
      .observe(bodyEl, { childList: true });
  }
})();


$$('[data-goto]').forEach(b => b.addEventListener('click', ()=> showTab(b.dataset.goto)));
$$('nav.tabs .seg [role=tab]').forEach((b,i,arr)=>{
  b.addEventListener('keydown', e=>{
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const j = (i + (e.key === 'ArrowRight' ? 1 : arr.length-1)) % arr.length;
    arr[j].focus(); showTab(arr[j].dataset.tab);
  });
});


  ctx.register({ pauseNikayaTts, loadNikayaCatalog, ttsOn: () => nikayaState.ttsOn,
    menuLastSeq: () => nikayaState.menuLastSeq || 0,
    newBase: (total, cat) => computeNikayaNewBase(total, cat, seq => ensureNikayaNewItem(seq, cat)),
    applyDeepLink: async (seq) => {
      const want = seq > 0 ? seq : 0;
      if (want){ nikayaState.seq = want; try { localStorage.setItem('shimteo.nikaya.seq', String(want)); } catch(e){} }
      await loadNikayaCatalog();
      for (let i = 0; i < 100 && (!nikayaState.catalog || !nikayaState.renderedSeq); i++) await new Promise(r => setTimeout(r, 100));
      const cat = nikayaState.catalog;
      if (!cat || !cat.lastSeq) return false;
      const target = want ? Math.max(1, Math.min(cat.lastSeq, want)) : cat.lastSeq;
      if (nikayaState.renderedSeq !== target) await renderNikayaSeq(target);
      updateNikayaTtsBtn();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return true;
    } });
  return {
    open(){ nikayaOpen = true; const _ts = ctx.todaySound && ctx.todaySound(); if (_ts && _ts.syncTtsBgUi) _ts.syncTtsBgUi(); loadNikayaCatalog(); },
    close(){ nikayaOpen = false; pauseNikayaTts(); nkCloseNotePop(); },
    isOpen(){ return nikayaOpen; }
  };
}
