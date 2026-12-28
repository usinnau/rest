/* sagyeong.js — 사경 전용 페이지 (열 때만 불러옵니다)
   약속: mountSagyeong(panelEl, ctx) -> { open, close, isOpen, refresh, openFromNikaya, openFromPost }
   ctx: toast, showTab, getToday, readyFirebase, readyForWrite, getUid, applyTheme, getTheme,
        sgStore(저장 키·형식 본채 소유), pager(공용 페이저 본채 소유)
   Firebase 객체·uid는 스냅샷으로 넘기지 않고 필요할 때 부르는 함수로만 받습니다. */
const SG_CSS = `  .sagyeong-card{position:relative;overflow:hidden;padding:12px 14px 14px;background-color:#faf6ed;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' fill='none' stroke='rgba(140,115,72,0.08)' stroke-width='0.8'/%3E%3Ccircle cx='24' cy='24' r='12' fill='none' stroke='rgba(140,115,72,0.06)' stroke-width='0.7'/%3E%3C/svg%3E")}
  html[data-theme="dark"] .sagyeong-card{background-color:#1c1f1d}
  .sg-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
  .sg-head h2{margin:0;flex:none;white-space:nowrap;font-family:var(--serif);font-size:clamp(16px,4.2vw,20px);color:var(--ink)}
  .sg-head span{font-size:11.5px;color:var(--ink-faint);white-space:nowrap}
  .sg-head-r{display:flex;align-items:center;gap:8px;flex:1;min-width:0;justify-content:flex-end}
  .sg-color-wrap{position:relative;flex:none}
  .sg-color-btn{width:30px;height:30px;padding:0;border:2px solid var(--line);border-radius:50%;background:var(--c,#24211d);cursor:pointer;box-shadow:0 0 0 2px var(--card),0 0 0 3px var(--line)}
  .sg-color-pop{position:absolute;right:0;top:calc(100% + 8px);z-index:30;display:flex;gap:7px;padding:10px 12px;border:1px solid var(--line);border-radius:999px;background:var(--card);box-shadow:var(--shadow)}
  .sg-color-pop[hidden]{display:none}
  .sg-color-pop::before{content:"";position:absolute;right:14px;top:-6px;width:10px;height:10px;transform:rotate(45deg);background:var(--card);border-left:1px solid var(--line);border-top:1px solid var(--line)}
  .sg-color-pop button{width:30px;height:30px;padding:0;border:2px solid var(--line);border-radius:50%;background:var(--c);cursor:pointer}
  .sg-color-pop button[aria-pressed="true"]{border-color:var(--gold);box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--gold)}
  .sg-selects{display:flex;gap:6px;margin-bottom:8px}.sg-selects select{flex:1 1 0;min-width:0;min-height:42px;padding:6px 4px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;font-size:14px;font-weight:600}.sg-selects #sgChapterSel{flex:1.6 1 0}
  .sg-row button{flex:1;min-width:0;min-height:44px;padding:8px 2px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink-soft);font-family:var(--serif);font-size:15px;font-weight:600;cursor:pointer}
  .sg-row button[aria-pressed="true"]{background:var(--sage);border-color:var(--sage);color:#fff}
  .sg-lang button{font-family:var(--sans);font-size:13.5px;min-height:40px}
  .sg-chapter{display:flex;gap:6px;align-items:center;margin-bottom:10px}
  .sg-chapter select{flex:1;min-width:0;min-height:42px;padding:6px 8px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;font-size:14px}
  .sg-progress-txt{margin:0;min-width:0;font-size:clamp(11px,3.3vw,12.5px);line-height:1.35;color:var(--ink-soft);text-align:right;overflow-wrap:break-word}
  .sg-progress-txt b{color:var(--sage)}
  .sg-bar{height:5px;border-radius:999px;background:var(--sage-soft);overflow:hidden;margin-bottom:8px}
  .sg-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--sage),var(--gold));border-radius:999px;transition:width .3s ease}
  .sg-context{margin:0 0 8px;padding:6px 8px;white-space:nowrap;overflow:hidden;border:1px solid var(--line-soft);border-radius:12px;background:rgba(255,255,255,.5);font-family:var(--serif);font-size:15.5px;line-height:1.6;text-align:center;color:var(--ink-faint);word-break:break-all}
  .sg-context span{cursor:pointer;padding:2px 1px;border-radius:4px;-webkit-tap-highlight-color:transparent}
  .sg-context .sg-sp{cursor:default;padding:0}
  html[data-theme="dark"] .sg-context{background:rgba(0,0,0,.22)}
  .sg-context .done{color:var(--ink-soft)}
  .sg-context .cur{color:var(--sage);font-weight:700;font-size:1.5em;line-height:1;vertical-align:-.12em;background:var(--gold-soft);border-radius:7px;padding:1px 4px}
  .sg-stage-wrap{position:relative;width:min(100%,430px);margin:0 auto 8px}
  .sg-nav{position:absolute;top:50%;z-index:3;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:40px;height:80px;padding:0;border:1px solid var(--line);border-radius:999px;background:var(--card);background:color-mix(in srgb,var(--card) 88%,transparent);backdrop-filter:blur(3px);color:var(--sage);font:inherit;font-size:11px;font-weight:700;cursor:pointer;box-shadow:var(--shadow);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}
  .sg-nav svg{width:19px;height:19px}
  .sg-nav:active{transform:translateY(-50%) scale(.96)}
  .sg-nav:disabled{opacity:.35;cursor:default}
  .sg-nav-prev{left:0}
  .sg-nav-next{right:0;background:var(--sage);border-color:var(--sage);color:#fff}
  .sg-stage{position:relative;width:min(88%,310px,45dvh);aspect-ratio:1/1;margin:0 auto;border:1px solid var(--line);border-radius:16px;background:linear-gradient(180deg,#fffdf6,#f7f1e2);box-shadow:inset 0 0 0 6px rgba(200,155,75,.08),var(--shadow);overflow:hidden;touch-action:none}
  html[data-theme="dark"] .sg-stage{background:linear-gradient(180deg,#2a2620,#211d17);border-color:rgba(215,195,155,.35)}
  html[data-theme="dark"] .sg-stage::before,html[data-theme="dark"] .sg-stage::after{background:rgba(232,180,150,.4)}
  .sg-stage::before,.sg-stage::after{content:"";position:absolute;background:rgba(196,118,92,.28);pointer-events:none}
  .sg-stage::before{left:50%;top:0;width:1px;height:100%}
  .sg-stage::after{top:50%;left:0;height:1px;width:100%}
  .sg-guide{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--serif);font-size:min(54vw,205px);line-height:1;color:rgba(76,107,83,.16);pointer-events:none;user-select:none}
  html[data-theme="dark"] .sg-guide{color:rgba(232,214,175,.34)}
  .sg-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}
  .sg-acts{display:grid;grid-template-columns:.9fr 1.25fr .9fr;gap:6px;width:min(88%,310px,45dvh);margin:0 auto}
  .sg-acts button{min-height:46px;padding:8px 2px;border:1px solid var(--line);border-radius:13px;background:var(--card);color:var(--ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
  .sg-acts button[aria-pressed="true"]{background:var(--sage);border-color:var(--sage);color:#fff}
  .sg-acts button:disabled{opacity:.4;cursor:default}
  .sg-acts .sg-next{background:var(--sage);border-color:var(--sage);color:#fff}
  .sg-save-acts{display:grid;grid-template-columns:1.15fr 1fr 1fr;gap:6px;width:min(100%,360px);margin:6px auto 0}
  .sg-save-acts button{min-height:46px;padding:8px 2px;border:1px solid var(--line);border-radius:13px;background:var(--card);color:var(--ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
  .sg-save-acts .sg-auto[aria-pressed="true"]{background:var(--sage);border-color:var(--sage);color:#fff}
  .sg-save-acts button:disabled{opacity:.4;cursor:default}
  .sg-save-acts .sg-save-main{background:var(--gold-soft);border-color:var(--gold);color:var(--ink)}
  .sg-saved{width:100%;margin:16px auto 0}
  .sg-saved h3{margin:0 0 8px;font-family:var(--serif);font-size:15px;color:var(--ink);text-align:left}
  .sg-saved-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .sg-saved-more{display:block;width:min(100%,240px);min-height:42px;margin:10px auto 0;padding:8px 12px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
  .sg-saved-more[hidden]{display:none}
  .sg-saved-tile.is-public{background:rgba(139,94,60,.16);border-color:rgba(139,94,60,.35)}
  .sg-saved-tile{position:relative;display:flex;flex-direction:column;gap:5px;padding:6px;border:1px solid var(--line-soft);border-radius:13px;background:rgba(255,255,255,.5);color:var(--ink-soft);font:inherit;text-align:left;cursor:pointer;min-width:0}
  html[data-theme="dark"] .sg-saved-tile{background:rgba(0,0,0,.22)}
  .sg-saved-tile img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;object-position:top;border:1px solid var(--line-soft);border-radius:9px;background:#faf6ed}
  .sg-saved-tile b{display:block;width:100%;font-size:12px;line-height:1.35;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sg-saved-tile b .sg-marq{display:flex;width:max-content;white-space:nowrap;text-overflow:clip;animation:sgSavedTitleFlow linear infinite;will-change:transform}
  .sg-saved-tile b .sg-marq>span{padding-right:2.2em}
  @keyframes sgSavedTitleFlow{0%,12%{transform:translateX(0)}88%,100%{transform:translateX(-50%)}}
  @media (prefers-reduced-motion:reduce){.sg-saved-tile b .sg-marq{animation:none}}
  .sg-saved-tile>span{font-size:11px;line-height:1.4;color:var(--ink-faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sg-modal{position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(16,14,10,.55);backdrop-filter:blur(2px)}
  .sg-modal[hidden]{display:none}
  .sg-modal-box{display:flex;flex-direction:column;gap:10px;width:min(100%,520px);max-height:calc(100dvh - 32px);padding:14px;border:1px solid var(--line);border-radius:18px;background:var(--card);box-shadow:0 18px 46px rgba(0,0,0,.35)}
  .sg-modal-box h3{margin:0;font-family:var(--serif);font-size:16px;color:var(--ink);text-align:center}
  .sg-modal-stage{position:relative;display:flex;min-height:0}
  #sgPreviewImg{touch-action:none}
  .sg-modal-box{touch-action:none}
  #sgPreviewImg{transform-origin:center center;will-change:transform}
  .sg-modal.is-zoomed .sg-modal-scroll{overflow:visible}
  .sg-modal.is-zoomed #sgPreviewImg{position:relative;z-index:5}
  .sg-modal-scroll{flex:1;min-width:0;overflow-y:auto;overflow-x:hidden;border:1px solid var(--line-soft);border-radius:12px;background:#faf6ed;touch-action:pan-y pinch-zoom}
  .sg-modal-scroll img{display:block;width:100%;height:auto;-webkit-user-drag:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .sg-swipe-coach{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.96);z-index:2;width:118px;height:118px;border-radius:50%;border:1.5px solid rgba(216,155,56,.58);background:radial-gradient(circle at 38% 30%,rgba(255,250,238,.94),rgba(244,236,216,.92));box-shadow:0 12px 30px rgba(0,0,0,.20),inset 0 0 18px rgba(216,155,56,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;padding:12px;box-sizing:border-box;color:#2c251c;opacity:0;pointer-events:none;transition:opacity .48s ease,transform .48s ease}
  html[data-theme="dark"] .sg-swipe-coach{background:radial-gradient(circle at 38% 30%,rgba(38,34,26,.95),rgba(24,21,16,.94));color:#FFF5DE}
  .sg-swipe-coach.is-show{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}
  .sg-swipe-coach[hidden]{display:none}
  .sg-swipe-coach-ico{display:flex;align-items:center;gap:8px;color:var(--sage)}
  .sg-swipe-coach-ico svg{width:17px;height:17px}
  .sg-swipe-coach-ico svg:first-child{animation:nkCoachArrows 1.4s ease-in-out infinite}
  .sg-swipe-coach-ico svg:last-child{animation:nkCoachArrowsR 1.4s ease-in-out infinite}
  .sg-swipe-coach b{font-family:var(--serif);font-size:12px;line-height:1.35;font-weight:700}
  .sg-swipe-coach span{font-size:10.5px;color:var(--ink-soft);line-height:1.35}
  .sg-modal-btns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
  .sg-modal-btns button{min-height:44px;padding:8px 2px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;touch-action:manipulation}
  .sg-modal-btns button[hidden]{display:none}
  .sg-modal-btns .sg-modal-dl,.sg-modal-btns .sg-modal-resume{background:var(--sage);border-color:var(--sage);color:#fff}
  .sg-public{width:100%;margin:18px auto 0}
  .sg-public-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 -4px 8px;padding:9px 12px;border-radius:12px;background:linear-gradient(90deg,rgba(139,94,60,.20),rgba(139,94,60,.08));border:1px solid rgba(139,94,60,.28)}
  .sg-public-bar h3{margin:0 !important}
  #sgPublicFold{flex:none;padding:5px 13px;border-radius:999px;border:1px solid rgba(139,94,60,.4);background:rgba(255,250,240,.75);color:#6d4a2f;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}
  .sg-public-pager{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:10px}
  .sg-public-pager button{width:34px;height:34px;border-radius:999px;border:1px solid rgba(139,94,60,.4);background:rgba(255,250,240,.8);color:#6d4a2f;font-size:20px;line-height:1;cursor:pointer}
  .sg-public-pager button:disabled{opacity:.35}
  .sg-public-pager span{font-size:13px;color:var(--ink-soft);min-width:52px;text-align:center}
  .sg-public h3{margin:0 0 4px;font-family:var(--serif);font-size:15px;color:var(--ink);text-align:left}
  .sg-public-sub{margin:0 0 10px;font-size:12px;line-height:1.6;color:var(--ink-faint)}
  .sg-public-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .sg-public-tile{position:relative;display:flex;flex-direction:column;gap:5px;padding:6px;border:1px solid var(--line-soft);border-radius:13px;background:rgba(255,255,255,.5);min-width:0}
  html[data-theme="dark"] .sg-public-tile{background:rgba(0,0,0,.22)}
  .sg-public-tile img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;object-position:top;border:1px solid var(--line-soft);border-radius:9px;background:#faf6ed;cursor:pointer}
  .sg-public-tile b{display:block;font-size:12px;line-height:1.35;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sg-like-badge{position:absolute;top:8px;right:8px;display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:999px;background:rgba(255,250,240,.85);color:#8a5a44;font-size:10.5px;font-weight:700;pointer-events:none;box-shadow:0 2px 8px rgba(60,40,20,.18)}
  .sg-like-badge svg{width:12px;height:12px}
  .sg-like-badge.is-liked{color:#b23a5e}
  .sg-like-badge.is-liked svg path{fill:#d94f70;stroke:#d94f70}
  .sg-public-tile b .sg-marq{display:flex;width:max-content;white-space:nowrap;animation:sgSavedTitleFlow linear infinite;will-change:transform}
  .sg-public-tile b .sg-marq>span{padding-right:2.2em}
  .sg-like-btn{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;min-height:34px;padding:4px 10px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink-soft);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;touch-action:manipulation}
  .sg-like-btn svg{width:16px;height:16px;flex:none}
  .sg-like-btn[aria-pressed="true"]{border-color:#d98a9e;background:#fbeef1;color:#b23a5e}
  .sg-like-btn[aria-pressed="true"] svg path{fill:#d94f70;stroke:#d94f70}
  .sg-modal-btns .sg-modal-pub{background:var(--gold-soft);border-color:var(--gold)}
  .sg-note{margin:12px 0 0;font-size:12.5px;line-height:1.7;color:var(--ink-faint);text-align:center}
  .sg-done-msg{margin:10px auto 0;width:min(100%,340px);padding:12px;border-radius:13px;background:var(--gold-soft);color:var(--ink);font-family:var(--serif);font-size:15px;text-align:center;line-height:1.7}
`;
const SG_HTML = `    <div class="card sagyeong-card">
      <div class="sg-head"><h2>🖌️ 사경</h2><div class="sg-head-r">
        <p class="sg-progress-txt" id="sgProgressTxt" aria-live="polite"></p>
        <div class="sg-color-wrap">
          <button type="button" id="sgColorBtn" class="sg-color-btn" style="--c:#24211d" aria-label="획 색상 고르기" aria-haspopup="true" aria-expanded="false" title="획 색상"></button>
          <div class="sg-color-pop" id="sgColorPop" role="group" aria-label="획 색상 고르기" hidden>
            <button type="button" data-sg-color="ink" style="--c:#24211d" aria-label="먹색" title="먹색"></button>
            <button type="button" data-sg-color="gold" style="--c:#c79a3b" aria-label="금색" title="금색"></button>
            <button type="button" data-sg-color="sage" style="--c:#4e7a5c" aria-label="녹색" title="녹색"></button>
            <button type="button" data-sg-color="blue" style="--c:#35648f" aria-label="청색" title="청색"></button>
            <button type="button" data-sg-color="red" style="--c:#b23a2e" aria-label="주홍색" title="주홍색"></button>
            <button type="button" data-sg-color="plum" style="--c:#7a3b69" aria-label="자색" title="자색"></button>
          </div>
        </div>
      </div></div>
      <div class="sg-selects">
        <select id="sgSutraSel" aria-label="사경 경전 고르기">
          <option value="heart">반야심경</option>
          <option value="diamond">금강경</option>
        </select>
        <select id="sgLangSel" aria-label="한글 한문 고르기">
          <option value="hangul">한글본</option>
          <option value="hanja">한문본</option>
        </select>
        <select id="sgChapterSel" aria-label="금강경 장 고르기" hidden></select>
      </div>
      <p class="sg-src-note" style="margin:4px 0 6px;font-size:11px;line-height:1.45;opacity:.62;text-align:center">한글본은 한문 원문(현장·구마라집 역, 퍼블릭 도메인)을 바탕으로 마음 쉼터가 직접 옮겼습니다.</p>
      <div class="sg-bar" aria-hidden="true"><i id="sgBarFill"></i></div>
      <p class="sg-context" id="sgContext" aria-hidden="true"></p>
      <div class="sg-stage-wrap">
        <button type="button" id="sgPrevBtn" class="sg-nav sg-nav-prev" aria-label="이전 글자"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 8 12l6.5 7"/></svg><span>이전</span></button>
        <div class="sg-stage" id="sgStage">
          <div class="sg-guide" id="sgGuide" aria-hidden="true"></div>
          <canvas class="sg-canvas" id="sgCanvas" aria-label="손가락으로 글자를 따라 쓰는 칸"></canvas>
        </div>
        <button type="button" id="sgNextBtn" class="sg-nav sg-nav-next" aria-label="다음 글자"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5 16 12l-6.5 7"/></svg><span id="sgNextLbl">다음</span></button>
      </div>
      <div class="sg-acts" id="sgActs">
        <button type="button" id="sgClearBtn">지우기</button>
        <button type="button" id="sgUndoBtn">한 획 지우기</button>
        <button type="button" id="sgVibBtn" aria-pressed="false" title="켜면 붓이 스치는 듯한 진동이 옵니다">진동 끔</button>
      </div>
      <div class="sg-save-acts">
        <button type="button" id="sgViewBtn">쓴 것 보기</button>
        <button type="button" id="sgSaveBtn" class="sg-save-main">쓴 것 저장</button>
        <button type="button" id="sgAutoBtn" class="sg-auto" aria-pressed="false" title="제대로 따라 쓰면 자동으로 다음 글자로 넘어갑니다">자동 넘김 끔</button>
      </div>
      <p class="sg-done-msg" id="sgDoneMsg" hidden></p>
      <div class="sg-saved" id="sgSavedWrap" hidden>
        <h3>저장한 사경</h3>
        <div id="sgSavedList" class="sg-saved-grid"></div>
        <button type="button" id="sgSavedMoreBtn" class="sg-saved-more" hidden>더 보기</button>
        <p class="sg-note" style="margin-top:8px">금강경은 쓴 장만 내려갑니다(2장 이상 압축 파일).</p>
      </div>
      <div class="sg-modal" id="sgPreviewModal" hidden role="dialog" aria-modal="true" aria-label="사경 크게 보기">
        <div class="sg-modal-box">
          <h3 id="sgPreviewTitle">사경</h3>
          <div class="sg-modal-stage"><div class="sg-modal-scroll"><img id="sgPreviewImg" alt="사경 쓴 것"></div><div class="sg-swipe-coach" id="sgSwipeCoach" hidden role="status" aria-live="polite"><div class="sg-swipe-coach-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div><b>좌·우로 밀어</b><span>이전 · 다음<br>사경 넘기기</span></div></div>
          <div class="sg-modal-btns">
            <button type="button" id="sgPreviewResume" class="sg-modal-resume">이어쓰기</button>
            <button type="button" id="sgPreviewPub" class="sg-modal-pub">공개하기</button>
            <button type="button" id="sgPreviewWrite" class="sg-modal-resume" hidden>나도 이 사경 쓰기</button>
            <button type="button" id="sgPreviewLike" class="sg-like-btn" hidden aria-pressed="false"></button>
            <button type="button" id="sgPreviewDl" class="sg-modal-dl">내려받기</button>
            <button type="button" id="sgPreviewDel">지우기</button>
            <button type="button" id="sgPreviewClose">닫기</button>
          </div>
        </div>
      </div>
      <p class="sg-note">연한 글자를 따라 써 보세요. 쓴 것은 남아 이어 쓸 수 있고, 보관한 것은 눌러 내려받거나 지울 수 있어요.</p>
      <div class="sg-public" id="sgPublicWrap" hidden>
        <div class="sg-public-bar"><h3>함께 보는 사경</h3><button type="button" id="sgPublicFold" aria-expanded="true">접기</button></div>
        <div id="sgPublicBody">
          <p class="sg-public-sub">공개한 사경은 누구나 볼 수 있어요. 마음에 닿으면 하트를 눌러 주세요.</p>
          <div id="sgPublicList" class="sg-public-grid"></div>
          <div class="sg-public-pager" id="sgPublicPager" hidden><button type="button" id="sgPublicPrev" aria-label="이전 페이지">‹</button><span id="sgPublicPageTxt"></span><button type="button" id="sgPublicNext" aria-label="다음 페이지">›</button></div>
        </div>
      </div>
    </div>
`;

export function mountSagyeong(panelEl, ctx){
  if (!document.getElementById('sagyeong-page-style')){
    const st = document.createElement('style');
    st.id = 'sagyeong-page-style';
    st.textContent = SG_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = SG_HTML;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const { toast, showTab } = ctx;
  const getTheme = ctx.getTheme;
  const todayKey = () => ctx.getToday();
  const SG_LS = ctx.sgStore.mainKey;
  const SG_COLORS = ctx.sgStore.colors;
  const SG_NK_LS = ctx.sgStore.nikayaKey;
  const SG_POST_LS = ctx.sgStore.postKey;
  const SG_SAVED_LS = ctx.sgStore.savedKey;
  const SG_SAVED_MAX = ctx.sgStore.savedMax;
  const SG_SAVED_PAGE = ctx.sgStore.savedPage;
  let sgSavedShown = SG_SAVED_PAGE;
  const sgCustomSlot = ctx.sgStore.customSlot;
  const sgSlotLs = ctx.sgStore.slotKey;
  const sgNormalizeNikayaText = ctx.sgStore.normalizeText;
  const sgLoadNk = ctx.sgStore.loadSlot;
  const sgSaveNk = ctx.sgStore.saveSlot;
  const sgLoadSaved = ctx.sgStore.loadSaved;
  const sgStoreSaved = ctx.sgStore.storeSaved;
  const swipeHintOnce = ctx.pager.swipeHintOnce;
  const slideDir = ctx.pager.slideDir;
  const paintPager = ctx.pager.paintPager;
  const bindSwipePage = ctx.pager.bindSwipePage;
  let sgOpen = false;

/* ---------- 사경 (반야심경·금강경, 한글본/한문본) ---------- */
const SG_HEART_HANJA = '摩訶般若波羅蜜多心經觀自在菩薩行深般若波羅蜜多時照見五蘊皆空度一切苦厄舍利子色不異空空不異色色卽是空空卽是色受想行識亦復如是舍利子是諸法空相不生不滅不垢不淨不增不減是故空中無色無受想行識無眼耳鼻舌身意無色聲香味觸法無眼界乃至無意識界無無明亦無無明盡乃至無老死亦無老死盡無苦集滅道無智亦無得以無所得故菩提薩埵依般若波羅蜜多故心無罣礙無罣礙故無有恐怖遠離顚倒夢想究竟涅槃三世諸佛依般若波羅蜜多故得阿耨多羅三藐三菩提故知般若波羅蜜多是大神呪是大明呪是無上呪是無等等呪能除一切苦眞實不虛故說般若波羅蜜多呪卽說呪曰揭諦揭諦波羅揭諦波羅僧揭諦菩提薩婆訶';
/* 현장 역 한문 원문(퍼블릭 도메인)을 바탕으로 마음 쉼터가 직접 옮긴 자체 한글본 */
const SG_HEART_HANGUL = '마하반야바라밀다심경 관자재보살이 깊은 지혜의 완성인 반야바라밀다를 닦을 때 다섯 무더기 오온이 모두 비어 있음을 꿰뚫어 보고 온갖 고통과 재액에서 벗어났다 사리자여 물질인 색이 빔인 공과 다르지 않고 공이 색과 다르지 않으니 색이 곧 공이며 공이 곧 색이다 느낌과 생각과 의지와 앎인 수상행식 또한 이와 같다 사리자여 모든 존재의 참모습은 공하므로 태어남도 없고 사라짐도 없으며 더러움도 없고 깨끗함도 없으며 불어남도 없고 줄어듦도 없다 그러므로 공한 가운데에는 색이 없고 수상행식도 없으며 눈 귀 코 혀 몸 뜻도 없고 빛깔 소리 냄새 맛 감촉 법도 없으며 눈의 영역에서부터 의식의 영역까지도 없으며 어리석음인 무명도 없고 무명이 다함도 없으며 늙고 죽음까지도 없고 그것이 다함도 없으며 괴로움과 원인과 소멸과 길인 고집멸도도 없으며 앎도 없고 얻음도 없다 얻을 것이 없기 때문에 보살은 반야바라밀다에 기대어 마음에 걸림이 없다 걸림이 없으니 두려움이 없고 뒤바뀐 헛된 꿈을 멀리 떠나 끝내 완전한 열반에 이른다 과거 현재 미래의 모든 부처님도 반야바라밀다에 기대어 가장 높고 바른 완전한 깨달음을 얻으신다 그러므로 알라 반야바라밀다는 크고 신묘한 말씀이며 크고 밝은 말씀이며 더 위없는 말씀이며 무엇과도 견줄 수 없는 말씀이어서 온갖 괴로움을 걷어 내고 참되어 헛되지 않다 이에 반야바라밀다의 주문을 설하니 곧 이와 같다 아제 아제 바라아제 바라승아제 모지 사바하';
const SG_DIAMOND_HANJA = [
['제1 법회인유분','如是我聞一時佛在舍衛國祇樹給孤獨園與大比丘眾千二百五十人俱爾時世尊食時著衣持鉢入舍衛大城乞食於其城中次第乞已還至本處飯食訖收衣鉢洗足已敷座而坐'],
['제2 선현기청분','時長老須菩提在大眾中即從座起偏袒右肩右膝著地合掌恭敬而白佛言希有世尊如來善護念諸菩薩善付囑諸菩薩世尊善男子善女人發阿耨多羅三藐三菩提心應云何住云何降伏其心佛言善哉善哉須菩提如汝所說如來善護念諸菩薩善付囑諸菩薩汝今諦聽當為汝說善男子善女人發阿耨多羅三藐三菩提心應如是住如是降伏其心唯然世尊願樂欲聞'],
['제3 대승정종분','佛告須菩提諸菩薩摩訶薩應如是降伏其心所有一切眾生之類若卵生若胎生若濕生若化生若有色若無色若有想若無想若非有想非無想我皆令入無餘涅槃而滅度之如是滅度無量無數無邊眾生實無眾生得滅度者何以故須菩提若菩薩有我相人相眾生相壽者相即非菩薩'],
['제4 묘행무주분','復次須菩提菩薩於法應無所住行於布施所謂不住色布施不住聲香味觸法布施須菩提菩薩應如是布施不住於相何以故若菩薩不住相布施其福德不可思量須菩提於意云何東方虛空可思量不不也世尊須菩提南西北方四維上下虛空可思量不不也世尊須菩提菩薩無住相布施福德亦復如是不可思量須菩提菩薩但應如所教住'],
['제5 여리실견분','須菩提於意云何可以身相見如來不不也世尊不可以身相得見如來何以故如來所說身相即非身相佛告須菩提凡所有相皆是虛妄若見諸相非相則見如來'],
['제6 정신희유분','須菩提白佛言世尊頗有眾生得聞如是言說章句生實信不佛告須菩提莫作是說如來滅後後五百歲有持戒修福者於此章句能生信心以此為實當知是人不於一佛二佛三四五佛而種善根已於無量千萬佛所種諸善根聞是章句乃至一念生淨信者須菩提如來悉知悉見是諸眾生得如是無量福德何以故是諸眾生無復我相人相眾生相壽者相無法相亦無非法相何以故是諸眾生若心取相則為著我人眾生壽者若取法相即著我人眾生壽者何以故若取非法相即著我人眾生壽者是故不應取法不應取非法以是義故如來常說汝等比丘知我說法如筏喻者法尚應捨何況非法'],
['제7 무득무설분','須菩提於意云何如來得阿耨多羅三藐三菩提耶如來有所說法耶須菩提言如我解佛所說義無有定法名阿耨多羅三藐三菩提亦無有定法如來可說何以故如來所說法皆不可取不可說非法非非法所以者何一切賢聖皆以無為法而有差別'],
['제8 의법출생분','須菩提於意云何若人滿三千大千世界七寶以用布施是人所得福德寧為多不須菩提言甚多世尊何以故是福德即非福德性是故如來說福德多若復有人於此經中受持乃至四句偈等為他人說其福勝彼何以故須菩提一切諸佛及諸佛阿耨多羅三藐三菩提法皆從此經出須菩提所謂佛法者即非佛法'],
['제9 일상무상분','須菩提於意云何須陀洹能作是念我得須陀洹果不須菩提言不也世尊何以故須陀洹名為入流而無所入不入色聲香味觸法是名須陀洹須菩提於意云何斯陀含能作是念我得斯陀含果不須菩提言不也世尊何以故斯陀含名一往來而實無往來是名斯陀含須菩提於意云何阿那含能作是念我得阿那含果不須菩提言不也世尊何以故阿那含名為不來而實無來是故名阿那含須菩提於意云何阿羅漢能作是念我得阿羅漢道不須菩提言不也世尊何以故實無有法名阿羅漢世尊若阿羅漢作是念我得阿羅漢道即為著我人眾生壽者世尊佛說我得無諍三昧人中最為第一是第一離欲阿羅漢我不作是念我是離欲阿羅漢世尊我若作是念我得阿羅漢道世尊則不說須菩提是樂阿蘭那行者以須菩提實無所行而名須菩提是樂阿蘭那行'],
['제10 장엄정토분','佛告須菩提於意云何如來昔在然燈佛所於法有所得不世尊如來在然燈佛所於法實無所得須菩提於意云何菩薩莊嚴佛土不不也世尊何以故莊嚴佛土者則非莊嚴是名莊嚴是故須菩提諸菩薩摩訶薩應如是生清淨心不應住色生心不應住聲香味觸法生心應無所住而生其心須菩提譬如有人身如須彌山王於意云何是身為大不須菩提言甚大世尊何以故佛說非身是名大身'],
['제11 무위복승분','須菩提如恒河中所有沙數如是沙等恒河於意云何是諸恒河沙寧為多不須菩提言甚多世尊但諸恒河尚多無數何況其沙須菩提我今實言告汝若有善男子善女人以七寶滿爾所恒河沙數三千大千世界以用布施得福多不須菩提言甚多世尊佛告須菩提若善男子善女人於此經中乃至受持四句偈等為他人說而此福德勝前福德'],
['제12 존중정교분','復次須菩提隨說是經乃至四句偈等當知此處一切世間天人阿修羅皆應供養如佛塔廟何況有人盡能受持讀誦須菩提當知是人成就最上第一希有之法若是經典所在之處則為有佛若尊重弟子'],
['제13 여법수지분','爾時須菩提白佛言世尊當何名此經我等云何奉持佛告須菩提是經名為金剛般若波羅蜜以是名字汝當奉持所以者何須菩提佛說般若波羅蜜則非般若波羅蜜須菩提於意云何如來有所說法不須菩提白佛言世尊如來無所說須菩提於意云何三千大千世界所有微塵是為多不須菩提言甚多世尊須菩提諸微塵如來說非微塵是名微塵如來說世界非世界是名世界須菩提於意云何可以三十二相見如來不不也世尊不可以三十二相得見如來何以故如來說三十二相即是非相是名三十二相須菩提若有善男子善女人以恒河沙等身命布施若復有人於此經中乃至受持四句偈等為他人說其福甚多'],
['제14 이상적멸분','爾時須菩提聞說是經深解義趣涕淚悲泣而白佛言希有世尊佛說如是甚深經典我從昔來所得慧眼未曾得聞如是之經世尊若復有人得聞是經信心清淨則生實相當知是人成就第一希有功德世尊是實相者則是非相是故如來說名實相世尊我今得聞如是經典信解受持不足為難若當來世後五百歲其有眾生得聞是經信解受持是人則為第一希有何以故此人無我相人相眾生相壽者相所以者何我相即是非相人相眾生相壽者相即是非相何以故離一切諸相則名諸佛佛告須菩提如是如是若復有人得聞是經不驚不怖不畏當知是人甚為希有何以故須菩提如來說第一波羅蜜非第一波羅蜜是名第一波羅蜜須菩提忍辱波羅蜜如來說非忍辱波羅蜜何以故須菩提如我昔為歌利王割截身體我於爾時無我相無人相無眾生相無壽者相何以故我於往昔節節支解時若有我相人相眾生相壽者相應生瞋恨須菩提又念過去於五百世作忍辱仙人於爾所世無我相無人相無眾生相無壽者相是故須菩提菩薩應離一切相發阿耨多羅三藐三菩提心不應住色生心不應住聲香味觸法生心應生無所住心若心有住則為非住是故佛說菩薩心不應住色布施須菩提菩薩為利益一切眾生應如是布施如來說一切諸相即是非相又說一切眾生則非眾生須菩提如來是真語者實語者如語者不誑語者不異語者須菩提如來所得法此法無實無虛須菩提若菩薩心住於法而行布施如人入闇則無所見若菩薩心不住法而行布施如人有目日光明照見種種色須菩提當來之世若有善男子善女人能於此經受持讀誦則為如來以佛智慧悉知是人悉見是人皆得成就無量無邊功德'],
['제15 지경공덕분','須菩提若有善男子善女人初日分以恒河沙等身布施中日分復以恒河沙等身布施後日分亦以恒河沙等身布施如是無量百千萬億劫以身布施若復有人聞此經典信心不逆其福勝彼何況書寫受持讀誦為人解說須菩提以要言之是經有不可思議不可稱量無邊功德如來為發大乘者說為發最上乘者說若有人能受持讀誦廣為人說如來悉知是人悉見是人皆得成就不可量不可稱無有邊不可思議功德如是人等則為荷擔如來阿耨多羅三藐三菩提何以故須菩提若樂小法者著我見人見眾生見壽者見則於此經不能聽受讀誦為人解說須菩提在在處處若有此經一切世間天人阿修羅所應供養當知此處則為是塔皆應恭敬作禮圍繞以諸華香而散其處'],
['제16 능정업장분','復次須菩提善男子善女人受持讀誦此經若為人輕賤是人先世罪業應墮惡道以今世人輕賤故先世罪業則為消滅當得阿耨多羅三藐三菩提須菩提我念過去無量阿僧祇劫於然燈佛前得值八百四千萬億那由他諸佛悉皆供養承事無空過者若復有人於後末世能受持讀誦此經所得功德於我所供養諸佛功德百分不及一千萬億分乃至算數譬喻所不能及須菩提若善男子善女人於後末世有受持讀誦此經所得功德我若具說者或有人聞心則狂亂狐疑不信須菩提當知是經義不可思議果報亦不可思議'],
['제17 구경무아분','爾時須菩提白佛言世尊善男子善女人發阿耨多羅三藐三菩提心云何應住云何降伏其心佛告須菩提善男子善女人發阿耨多羅三藐三菩提者當生如是心我應滅度一切眾生滅度一切眾生已而無有一眾生實滅度者何以故須菩提若菩薩有我相人相眾生相壽者相則非菩薩所以者何須菩提實無有法發阿耨多羅三藐三菩提者須菩提於意云何如來於然燈佛所有法得阿耨多羅三藐三菩提不不也世尊如我解佛所說義佛於然燈佛所無有法得阿耨多羅三藐三菩提佛言如是如是須菩提實無有法如來得阿耨多羅三藐三菩提須菩提若有法如來得阿耨多羅三藐三菩提者然燈佛則不與我受記汝於來世當得作佛號釋迦牟尼以實無有法得阿耨多羅三藐三菩提是故然燈佛與我受記作是言汝於來世當得作佛號釋迦牟尼何以故如來者即諸法如義若有人言如來得阿耨多羅三藐三菩提須菩提實無有法佛得阿耨多羅三藐三菩提須菩提如來所得阿耨多羅三藐三菩提於是中無實無虛是故如來說一切法皆是佛法須菩提所言一切法者即非一切法是故名一切法須菩提譬如人身長大須菩提言世尊如來說人身長大則為非大身是名大身須菩提菩薩亦如是若作是言我當滅度無量眾生則不名菩薩何以故須菩提實無有法名為菩薩是故佛說一切法無我無人無眾生無壽者須菩提若菩薩作是言我當莊嚴佛土是不名菩薩何以故如來說莊嚴佛土者即非莊嚴是名莊嚴須菩提若菩薩通達無我法者如來說名真是菩薩'],
['제18 일체동관분','須菩提於意云何如來有肉眼不如是世尊如來有肉眼須菩提於意云何如來有天眼不如是世尊如來有天眼須菩提於意云何如來有慧眼不如是世尊如來有慧眼須菩提於意云何如來有法眼不如是世尊如來有法眼須菩提於意云何如來有佛眼不如是世尊如來有佛眼須菩提於意云何恒河中所有沙佛說是沙不如是世尊如來說是沙須菩提於意云何如一恒河中所有沙有如是等恒河是諸恒河所有沙數佛世界如是寧為多不甚多世尊佛告須菩提爾所國土中所有眾生若干種心如來悉知何以故如來說諸心皆為非心是名為心所以者何須菩提過去心不可得現在心不可得未來心不可得'],
['제19 법계통화분','須菩提於意云何若有人滿三千大千世界七寶以用布施是人以是因緣得福多不如是世尊此人以是因緣得福甚多須菩提若福德有實如來不說得福德多以福德無故如來說得福德多'],
['제20 이색이상분','須菩提於意云何佛可以具足色身見不不也世尊如來不應以具足色身見何以故如來說具足色身即非具足色身是名具足色身須菩提於意云何如來可以具足諸相見不不也世尊如來不應以具足諸相見何以故如來說諸相具足即非具足是名諸相具足'],
['제21 비설소설분','須菩提汝勿謂如來作是念我當有所說法莫作是念何以故若人言如來有所說法即為謗佛不能解我所說故須菩提說法者無法可說是名說法爾時慧命須菩提白佛言世尊頗有眾生於未來世聞說是法生信心不佛言須菩提彼非眾生非不眾生何以故須菩提眾生眾生者如來說非眾生是名眾生'],
['제22 무법가득분','須菩提白佛言世尊佛得阿耨多羅三藐三菩提為無所得耶如是如是須菩提我於阿耨多羅三藐三菩提乃至無有少法可得是名阿耨多羅三藐三菩提'],
['제23 정심행선분','復次須菩提是法平等無有高下是名阿耨多羅三藐三菩提以無我無人無眾生無壽者修一切善法則得阿耨多羅三藐三菩提須菩提所言善法者如來說非善法是名善法'],
['제24 복지무비분','須菩提若三千大千世界中所有諸須彌山王如是等七寶聚有人持用布施若人以此般若波羅蜜經乃至四句偈等受持讀誦為他人說於前福德百分不及一百千萬億分乃至算數譬喻所不能及'],
['제25 화무소화분','須菩提於意云何汝等勿謂如來作是念我當度眾生須菩提莫作是念何以故實無有眾生如來度者若有眾生如來度者如來則有我人眾生壽者須菩提如來說有我者則非有我而凡夫之人以為有我須菩提凡夫者如來說則非凡夫'],
['제26 법신비상분','須菩提於意云何可以三十二相觀如來不須菩提言如是如是以三十二相觀如來佛言須菩提若以三十二相觀如來者轉輪聖王則是如來須菩提白佛言世尊如我解佛所說義不應以三十二相觀如來爾時世尊而說偈言若以色見我以音聲求我是人行邪道不能見如來'],
['제27 무단무멸분','須菩提汝若作是念如來不以具足相故得阿耨多羅三藐三菩提須菩提莫作是念如來不以具足相故得阿耨多羅三藐三菩提須菩提汝若作是念發阿耨多羅三藐三菩提者說諸法斷滅相莫作是念何以故發阿耨多羅三藐三菩提心者於法不說斷滅相'],
['제28 불수불탐분','須菩提若菩薩以滿恒河沙等世界七寶布施若復有人知一切法無我得成於忍此菩薩勝前菩薩所得功德須菩提以諸菩薩不受福德故須菩提白佛言世尊云何菩薩不受福德須菩提菩薩所作福德不應貪著是故說不受福德'],
['제29 위의적정분','須菩提若有人言如來若來若去若坐若臥是人不解我所說義何以故如來者無所從來亦無所去故名如來'],
['제30 일합이상분','須菩提若善男子善女人以三千大千世界碎為微塵於意云何是微塵眾寧為多不甚多世尊何以故若是微塵眾實有者佛則不說是微塵眾所以者何佛說微塵眾則非微塵眾是名微塵眾世尊如來所說三千大千世界則非世界是名世界何以故若世界實有者則是一合相如來說一合相則非一合相是名一合相須菩提一合相者則是不可說但凡夫之人貪著其事'],
['제31 지견불생분','須菩提若人言佛說我見人見眾生見壽者見須菩提於意云何是人解我所說義不世尊是人不解如來所說義何以故世尊說我見人見眾生見壽者見即非我見人見眾生見壽者見是名我見人見眾生見壽者見須菩提發阿耨多羅三藐三菩提心者於一切法應如是知如是見如是信解不生法相須菩提所言法相者如來說即非法相是名法相'],
['제32 응화비진분','須菩提若有人以滿無量阿僧祇世界七寶持用布施若有善男子善女人發菩薩心者持於此經乃至四句偈等受持讀誦為人演說其福勝彼云何為人演說不取於相如如不動何以故一切有為法如夢幻泡影如露亦如電應作如是觀佛說是經已長老須菩提及諸比丘比丘尼優婆塞優婆夷一切世間天人阿修羅聞佛所說皆大歡喜信受奉行']
];
const SG_DIAMOND_HANGUL = [["제1 법회인유분", "이와 같이 내가 들었다. 어느 때 부처님께서 사위국의 기수급고독원에 계시면서 큰 비구 대중 천이백오십 인과 함께 계셨다. 그때 세존께서 공양하실 때가 되어 가사를 입으시고 발우를 드시고 사위대성에 들어가 걸식하셨다. 그 성안에서 차례로 걸식을 마치시고 본래 계시던 곳으로 돌아오셨다. 공양을 마치시고 가사와 발우를 거두시고 발을 씻으신 뒤 자리를 펴고 앉으셨다."], ["제2 선현기청분", "그때 장로 수보리가 대중 가운데 있다가 곧 자리에서 일어나 오른쪽 어깨를 드러내고 오른쪽 무릎을 땅에 꿇고 합장하여 공경히 부처님께 여쭈었다.\n“희유하십니다, 세존이시여! 여래께서는 모든 보살을 잘 호념하시고, 모든 보살에게 잘 부촉하십니다. 세존이시여! 선남자와 선여인이 아뇩다라삼먁삼보리심을 내면 어떻게 머물러야 하며, 어떻게 그 마음을 항복시켜야 합니까?”\n부처님께서 말씀하셨다.\n“훌륭하다, 훌륭하다, 수보리야! 네가 말한 바와 같이 여래는 모든 보살을 잘 호념하고, 모든 보살에게 잘 부촉하느니라. 너는 이제 자세히 들으라. 마땅히 너를 위하여 말하리라. 선남자와 선여인이 아뇩다라삼먁삼보리심을 내면 마땅히 이와 같이 머물고, 이와 같이 그 마음을 항복시켜야 하느니라.”\n“그리하겠습니다, 세존이시여! 즐거이 듣고자 원합니다.”"], ["제3 대승정종분", "부처님께서 수보리에게 말씀하셨다.\n“모든 보살마하살은 마땅히 이와 같이 그 마음을 항복시켜야 하느니라. 있는 바 모든 중생의 무리, 곧 알로 태어나는 자거나 태로 태어나는 자거나 습기로 태어나는 자거나 화하여 태어나는 자거나, 형상이 있는 자거나 형상이 없는 자거나, 생각이 있는 자거나 생각이 없는 자거나, 생각이 있는 것도 아니고 생각이 없는 것도 아닌 자거나, 내가 모두 무여열반에 들게 하여 멸도하리라. 이와 같이 한량없고 수없고 끝없는 중생을 멸도하여도 실로 멸도를 얻는 중생은 없느니라. 어찌하여 그러한가? 수보리야! 만일 보살에게 아상·인상·중생상·수자상이 있으면 곧 보살이 아니니라.”"], ["제4 묘행무주분", "“다시 수보리야! 보살은 법에 머무는 바 없이 보시를 행하여야 하느니라. 이른바 색에 머물지 말고 보시하며, 소리·향기·맛·닿음·법에 머물지 말고 보시하여야 하느니라. 수보리야! 보살은 마땅히 이와 같이 보시하되 상에 머물지 말아야 하느니라. 어찌하여 그러한가? 만일 보살이 상에 머물지 않고 보시하면 그 복덕은 헤아려 생각할 수 없느니라.\n수보리야! 네 뜻에 어떠하냐? 동쪽 허공을 헤아려 생각할 수 있겠느냐?”\n“아닙니다, 세존이시여!”\n“수보리야! 남쪽·서쪽·북쪽과 네 간방과 위와 아래 허공을 헤아려 생각할 수 있겠느냐?”\n“아닙니다, 세존이시여!”\n“수보리야! 보살이 머무는 상 없이 보시하는 복덕도 또한 이와 같아서 헤아려 생각할 수 없느니라. 수보리야! 보살은 다만 마땅히 가르친 바와 같이 머물러야 하느니라.”"], ["제5 여리실견분", "“수보리야! 네 뜻에 어떠하냐? 몸의 상으로써 여래를 볼 수 있겠느냐?”\n“아닙니다, 세존이시여! 몸의 상으로써 여래를 볼 수 없습니다. 어찌하여 그러한가 하면, 여래께서 말씀하신 몸의 상은 곧 몸의 상이 아니기 때문입니다.”\n부처님께서 수보리에게 말씀하셨다.\n“무릇 있는 바 상은 모두 허망하니라. 만일 모든 상이 상 아님을 보면 곧 여래를 보느니라.”"], ["제6 정신희유분", "수보리가 부처님께 여쭈었다.\n“세존이시여! 혹 어떤 중생이 이와 같은 말씀과 글귀를 듣고 참된 믿음을 내겠습니까?”\n부처님께서 수보리에게 말씀하셨다.\n“그런 말을 하지 말라! 여래가 멸도한 뒤 후 오백 년에 계를 지니고 복을 닦는 자가 있어 이 글귀에 능히 믿음을 내고 이를 참되다고 여기리라. 마땅히 알라, 이 사람은 한 부처님이나 두 부처님이나 셋·넷·다섯 부처님께 선근을 심은 것이 아니라, 이미 한량없는 천만 부처님 계신 곳에서 모든 선근을 심었느니라. 이 글귀를 듣고 나아가 한 생각이라도 청정한 믿음을 내는 자는, 수보리야! 여래가 다 알고 다 보니, 이 모든 중생은 이와 같은 한량없는 복덕을 얻느니라. 어찌하여 그러한가? 이 모든 중생은 다시 아상·인상·중생상·수자상이 없고, 법상도 없으며, 비법상도 없느니라. 어찌하여 그러한가? 이 모든 중생이 만일 마음으로 상을 취하면 곧 나·남·중생·수자에 집착하게 되느니라. 만일 법상을 취하면 곧 나·남·중생·수자에 집착하게 되느니라. 어찌하여 그러한가? 만일 비법상을 취하면 곧 나·남·중생·수자에 집착하게 되느니라. 그러므로 마땅히 법을 취하지 말아야 하고, 마땅히 비법을 취하지 말아야 하느니라. 이러한 뜻으로 여래는 항상 말하느니라. ‘너희 비구들은 내가 말한 법이 뗏목의 비유와 같음을 알라. 법도 오히려 마땅히 버려야 하거늘, 하물며 비법이겠느냐.’”"], ["제7 무득무설분", "“수보리야! 네 뜻에 어떠하냐? 여래가 아뇩다라삼먁삼보리를 얻었느냐? 여래가 설한 법이 있느냐?”\n수보리가 말하였다.\n“제가 부처님께서 말씀하신 뜻을 이해하기로는, 정해진 법이 있어 아뇩다라삼먁삼보리라 이름할 것이 없고, 또한 정해진 법이 있어 여래가 가히 설할 것이 없습니다. 어찌하여 그러한가 하면, 여래께서 말씀하신 법은 모두 취할 수 없고 설할 수 없으며, 법도 아니고 비법도 아니기 때문입니다. 어찌하여 그러한가 하면, 일체 현인과 성인은 모두 무위법으로써 차별이 있기 때문입니다.”"], ["제8 의법출생분", "“수보리야! 네 뜻에 어떠하냐? 만일 어떤 사람이 삼천대천세계에 가득한 칠보로써 보시한다면, 이 사람이 얻는 복덕이 많겠느냐?”\n수보리가 말하였다.\n“매우 많습니다, 세존이시여! 어찌하여 그러한가 하면, 이 복덕은 곧 복덕의 성품이 아니므로 여래께서 복덕이 많다고 말씀하시기 때문입니다.”\n“만일 다시 어떤 사람이 이 경 가운데서 나아가 사구게 등을 수지하여 다른 사람을 위하여 설한다면, 그 복은 저보다 뛰어나느니라. 어찌하여 그러한가? 수보리야! 일체 모든 부처님과 모든 부처님의 아뇩다라삼먁삼보리법이 모두 이 경으로부터 나오느니라. 수보리야! 이른바 불법이라는 것은 곧 불법이 아니니라.”"], ["제9 일상무상분", "“수보리야! 네 뜻에 어떠하냐? 수다원이 능히 ‘내가 수다원의 과를 얻었다’는 생각을 하겠느냐?”\n수보리가 말하였다.\n“아닙니다, 세존이시여! 어찌하여 그러한가 하면, 수다원은 이름하여 흐름에 들어갔다고 하지만 들어간 바가 없어서 색·소리·향기·맛·닿음·법에 들어가지 않으니, 이를 수다원이라 이름하기 때문입니다.”\n“수보리야! 네 뜻에 어떠하냐? 사다함이 능히 ‘내가 사다함의 과를 얻었다’는 생각을 하겠느냐?”\n수보리가 말하였다.\n“아닙니다, 세존이시여! 어찌하여 그러한가 하면, 사다함은 이름하여 한 번 오고 간다고 하지만 실로 오고 감이 없으니, 이를 사다함이라 이름하기 때문입니다.”\n“수보리야! 네 뜻에 어떠하냐? 아나함이 능히 ‘내가 아나함의 과를 얻었다’는 생각을 하겠느냐?”\n수보리가 말하였다.\n“아닙니다, 세존이시여! 어찌하여 그러한가 하면, 아나함은 이름하여 오지 않는다고 하지만 실로 오지 않음이 없으니, 이를 아나함이라 이름하기 때문입니다.”\n“수보리야! 네 뜻에 어떠하냐? 아라한이 능히 ‘내가 아라한의 도를 얻었다’는 생각을 하겠느냐?”\n수보리가 말하였다.\n“아닙니다, 세존이시여! 어찌하여 그러한가 하면, 실로 법이 있어 아라한이라 이름할 것이 없기 때문입니다. 세존이시여! 만일 아라한이 ‘내가 아라한의 도를 얻었다’는 생각을 한다면 곧 나·남·중생·수자에 집착하게 됩니다. 세존이시여! 부처님께서는 제가 무쟁삼매를 얻어 사람 가운데 가장 제일이며, 이는 제일가는 욕심을 여읜 아라한이라고 말씀하셨습니다. 저는 ‘내가 욕심을 여읜 아라한이다’라는 생각을 하지 않습니다. 세존이시여! 제가 만일 ‘내가 아라한의 도를 얻었다’는 생각을 한다면, 세존께서는 수보리가 아란나행을 즐기는 자라고 말씀하시지 않았을 것입니다. 수보리는 실로 행하는 바가 없으므로 수보리가 아란나행을 즐긴다고 이름하는 것입니다.”"], ["제10 장엄정토분", "부처님께서 수보리에게 말씀하셨다.\n“네 뜻에 어떠하냐? 여래가 옛적에 연등불 계신 곳에서 법에 얻은 바가 있겠느냐?”\n“아닙니다, 세존이시여! 여래께서 연등불 계신 곳에서 법에 실로 얻은 바가 없습니다.”\n“수보리야! 네 뜻에 어떠하냐? 보살이 불토를 장엄하겠느냐?”\n“아닙니다, 세존이시여! 어찌하여 그러한가 하면, 불토를 장엄한다는 것은 곧 장엄이 아니므로 이를 장엄이라 이름하기 때문입니다.”\n“그러므로 수보리야! 모든 보살마하살은 마땅히 이와 같이 청정한 마음을 내어야 하느니라. 마땅히 색에 머물러 마음을 내지 말아야 하고, 마땅히 소리·향기·맛·닿음·법에 머물러 마음을 내지 말아야 하며, 마땅히 머무는 바 없이 그 마음을 내어야 하느니라. 수보리야! 비유컨대 어떤 사람이 있어 몸이 수미산왕과 같다면, 네 뜻에 어떠하냐? 이 몸이 크겠느냐?”\n수보리가 말하였다.\n“매우 큽니다, 세존이시여! 어찌하여 그러한가 하면, 부처님께서는 몸이 아니라고 말씀하시므로 이를 큰 몸이라 이름하기 때문입니다.”"], ["제11 무위복승분", "“수보리야! 항하 가운데 있는 모래의 수와 같이, 이와 같은 모래만큼의 항하가 있다면, 네 뜻에 어떠하냐? 이 모든 항하의 모래가 많겠느냐?”\n수보리가 말하였다.\n“매우 많습니다, 세존이시여! 다만 그 모든 항하만 하여도 오히려 많고 수없거늘, 하물며 그 모래이겠습니까!”\n“수보리야! 내가 이제 참되게 너에게 말하노라. 만일 선남자와 선여인이 있어 칠보로 저만큼의 항하 모래 수의 삼천대천세계를 가득 채워 보시한다면, 얻는 복이 많겠느냐?”\n수보리가 말하였다.\n“매우 많습니다, 세존이시여!”\n부처님께서 수보리에게 말씀하셨다.\n“만일 선남자와 선여인이 이 경 가운데서 나아가 사구게 등을 수지하여 다른 사람을 위하여 설한다면, 이 복덕은 앞의 복덕보다 뛰어나느니라.”"], ["제12 존중정교분", "“다시 수보리야! 이 경을 설하는 곳을 따라 나아가 사구게 등이라 하더라도, 마땅히 알라, 이 자리에는 일체 세간의 하늘과 사람과 아수라가 모두 마땅히 공양하여야 하니, 부처님의 탑묘와 같으니라. 하물며 어떤 사람이 모두 능히 수지하고 독송함이겠느냐! 수보리야! 마땅히 알라, 이 사람은 가장 높고 제일이며 희유한 법을 성취하였느니라. 만일 이 경전이 있는 곳이면 곧 부처님이 계신 것이며, 존중받는 제자가 있는 것과 같으니라.”"], ["제13 여법수지분", "그때 수보리가 부처님께 여쭈었다.\n“세존이시여! 이 경을 무엇이라 이름하여야 하며, 저희가 어떻게 받들어 지녀야 합니까?”\n부처님께서 수보리에게 말씀하셨다.\n“이 경은 이름하여 금강반야바라밀이라 하느니라. 이 이름으로써 너는 마땅히 받들어 지니라. 어찌하여 그러한가? 수보리야! 부처님이 반야바라밀이라 말하는 것은 곧 반야바라밀이 아니므로 이를 반야바라밀이라 이름하느니라.\n수보리야! 네 뜻에 어떠하냐? 여래가 설한 법이 있겠느냐?”\n수보리가 부처님께 여쭈었다.\n“세존이시여! 여래께서는 설하신 바가 없습니다.”\n“수보리야! 네 뜻에 어떠하냐? 삼천대천세계에 있는 모든 미진이 많겠느냐?”\n수보리가 말하였다.\n“매우 많습니다, 세존이시여!”\n“수보리야! 모든 미진은 여래가 미진이 아니라고 말하므로 이를 미진이라 이름하느니라. 여래가 세계라 말하는 것은 세계가 아니므로 이를 세계라 이름하느니라. 수보리야! 네 뜻에 어떠하냐? 삼십이상으로써 여래를 볼 수 있겠느냐?”\n“아닙니다, 세존이시여! 삼십이상으로써 여래를 볼 수 없습니다. 어찌하여 그러한가 하면, 여래께서 삼십이상이라 말씀하신 것은 곧 상이 아니므로 이를 삼십이상이라 이름하기 때문입니다.”\n“수보리야! 만일 선남자와 선여인이 있어 항하 모래만큼의 몸과 목숨으로써 보시하고, 만일 다시 어떤 사람이 이 경 가운데서 나아가 사구게 등을 수지하여 다른 사람을 위하여 설한다면, 그 복이 매우 많으니라.”"], ["제14 이상적멸분", "그때 수보리가 이 경을 설하심을 듣고 깊이 그 뜻과 취지를 이해하여 눈물을 흘리고 슬피 울며 부처님께 여쭈었다.\n“희유하십니다, 세존이시여! 부처님께서 이와 같이 매우 깊은 경전을 설하시니, 저는 옛적부터 얻은 혜안으로 일찍이 이와 같은 경을 들어 본 적이 없습니다. 세존이시여! 만일 다시 어떤 사람이 이 경을 듣고 믿음이 청정하여 곧 실상을 낸다면, 마땅히 알라, 이 사람은 제일 희유한 공덕을 성취한 것입니다. 세존이시여! 이 실상이라는 것은 곧 상이 아니므로 여래께서 이름하여 실상이라 말씀하십니다. 세존이시여! 제가 이제 이와 같은 경전을 듣고 믿고 이해하여 수지하는 것은 어렵다고 할 것이 없습니다. 만일 장래 세상 후 오백 년에 어떤 중생이 이 경을 듣고 믿고 이해하여 수지한다면, 이 사람은 곧 제일 희유한 자가 될 것입니다. 어찌하여 그러한가 하면, 이 사람은 아상·인상·중생상·수자상이 없기 때문입니다. 어찌하여 그러한가 하면, 아상은 곧 상이 아니고, 인상·중생상·수자상도 곧 상이 아니기 때문입니다. 어찌하여 그러한가 하면, 일체 모든 상을 여의면 곧 모든 부처님이라 이름하기 때문입니다.”\n부처님께서 수보리에게 말씀하셨다.\n“그러하다, 그러하다! 만일 다시 어떤 사람이 이 경을 듣고 놀라지 않고 두려워하지 않고 겁내지 않는다면, 마땅히 알라, 이 사람은 매우 희유하니라. 어찌하여 그러한가? 수보리야! 여래가 제일바라밀이라 말하는 것은 곧 제일바라밀이 아니므로 이를 제일바라밀이라 이름하느니라. 수보리야! 인욕바라밀은 여래가 인욕바라밀이 아니라고 말하므로 이를 인욕바라밀이라 이름하느니라. 어찌하여 그러한가? 수보리야! 내가 옛적에 가리왕을 위하여 몸을 베이고 잘릴 때, 나는 그때 아상·인상·중생상·수자상이 없었느니라. 어찌하여 그러한가? 내가 지난 옛적에 마디마디 몸이 잘릴 때 만일 아상·인상·중생상·수자상이 있었다면 마땅히 성냄과 원한을 내었을 것이니라. 수보리야! 또 생각하건대 과거 오백 생 동안 인욕선인이 되었을 때, 그 모든 생에 아상·인상·중생상·수자상이 없었느니라.\n그러므로 수보리야! 보살은 마땅히 일체 상을 여의고 아뇩다라삼먁삼보리심을 내어야 하느니라. 마땅히 색에 머물러 마음을 내지 말아야 하고, 마땅히 소리·향기·맛·닿음·법에 머물러 마음을 내지 말아야 하며, 마땅히 머무는 바 없는 마음을 내어야 하느니라. 만일 마음에 머무는 바가 있으면 곧 머무는 것이 아니니라. 그러므로 부처님께서는 보살의 마음은 마땅히 색에 머물러 보시하지 말아야 한다고 말씀하시느니라. 수보리야! 보살은 일체 중생을 이익되게 하기 위하여 마땅히 이와 같이 보시하여야 하느니라. 여래가 일체 모든 상이라 말하는 것은 곧 상이 아니며, 또 일체 중생이라 말하는 것은 곧 중생이 아니니라.\n수보리야! 여래는 참된 말을 하는 자이며, 실다운 말을 하는 자이며, 여여한 말을 하는 자이며, 속이지 않는 말을 하는 자이며, 다르지 않은 말을 하는 자이니라. 수보리야! 여래가 얻은 법은 이 법에 실도 없고 허도 없느니라. 수보리야! 만일 보살이 마음이 법에 머물러 보시를 행하면, 사람이 어둠에 들어가 아무것도 보지 못하는 것과 같고, 만일 보살이 마음이 법에 머물지 않고 보시를 행하면, 사람이 눈이 있어 햇빛이 밝게 비추어 갖가지 색을 보는 것과 같으니라. 수보리야! 장래 세상에 만일 선남자와 선여인이 있어 능히 이 경을 수지하고 독송한다면, 곧 여래가 부처님의 지혜로써 이 사람을 다 알고 이 사람을 다 보아 모두 한량없고 끝없는 공덕을 성취하게 되리라.”"], ["제15 지경공덕분", "“수보리야! 만일 선남자와 선여인이 있어 처음 낮 동안에 항하 모래만큼의 몸으로써 보시하고, 가운데 낮 동안에 다시 항하 모래만큼의 몸으로써 보시하고, 나중 낮 동안에도 또한 항하 모래만큼의 몸으로써 보시하여, 이와 같이 한량없는 백천만억 겁 동안 몸으로써 보시하더라도, 만일 다시 어떤 사람이 이 경전을 듣고 믿음이 거슬리지 않는다면 그 복은 저보다 뛰어나거늘, 하물며 써서 지니고 수지하고 독송하고 사람을 위하여 해설함이겠느냐.\n수보리야! 요점을 말하자면, 이 경에는 생각할 수 없고 헤아려 일컬을 수 없고 끝없는 공덕이 있느니라. 여래는 대승을 낸 자를 위하여 설하고, 가장 높은 승을 낸 자를 위하여 설하느니라. 만일 어떤 사람이 능히 수지하고 독송하며 널리 사람을 위하여 설한다면, 여래는 이 사람을 다 알고 이 사람을 다 보아 모두 헤아릴 수 없고 일컬을 수 없고 끝이 없고 생각할 수 없는 공덕을 성취하게 되느니라. 이와 같은 사람들은 곧 여래의 아뇩다라삼먁삼보리를 짊어진 자이니라. 어찌하여 그러한가? 수보리야! 만일 작은 법을 즐기는 자는 아견·인견·중생견·수자견에 집착하므로 이 경을 듣고 받아 독송하며 사람을 위하여 해설할 수 없느니라. 수보리야! 있는 곳마다 만일 이 경이 있으면 일체 세간의 하늘과 사람과 아수라가 마땅히 공양하여야 하느니라. 마땅히 알라, 이 자리는 곧 탑이니 모두 마땅히 공경하고 예배하며 둘러싸고, 모든 꽃과 향으로써 그 자리에 흩뿌려야 하느니라.”"], ["제16 능정업장분", "“다시 수보리야! 만일 선남자와 선여인이 이 경을 수지하고 독송하는데 만일 사람들에게 가볍게 여김과 천대를 받는다면, 이 사람은 전생의 죄업으로 마땅히 악도에 떨어져야 하였으나, 지금 세상에 사람들에게 가볍게 여김과 천대를 받으므로 전생의 죄업이 곧 소멸되어 마땅히 아뇩다라삼먁삼보리를 얻게 되리라.\n수보리야! 내가 생각하건대 과거 한량없는 아승기겁에 연등불 앞에서 팔백사천만억 나유타의 모든 부처님을 만나 뵙고 모두 공양하고 받들어 섬겨 헛되이 지나친 일이 없었느니라. 만일 다시 어떤 사람이 후 말세에 능히 이 경을 수지하고 독송하여 얻는 공덕은, 내가 모든 부처님께 공양한 공덕에 비하면 백분에도 하나에 미치지 못하고, 천만억분 나아가 셈과 비유로도 미칠 수 없느니라.\n수보리야! 만일 선남자와 선여인이 후 말세에 이 경을 수지하고 독송하여 얻는 공덕을 내가 만일 갖추어 말한다면, 혹 어떤 사람이 듣고 마음이 곧 미치고 어지러워져 의심하고 믿지 않으리라. 수보리야! 마땅히 알라, 이 경의 뜻은 생각할 수 없고, 그 과보 또한 생각할 수 없느니라.”"], ["제17 구경무아분", "그때 수보리가 부처님께 여쭈었다. “세존이시여, 선남자와 선여인이 아뇩다라삼먁삼보리심을 내면 어떻게 머물러야 하며, 어떻게 그 마음을 항복받아야 합니까?” 부처님께서 수보리에게 말씀하셨다. “선남자와 선여인이 아뇩다라삼먁삼보리심을 낸 이는 마땅히 이와 같은 마음을 내어야 한다. ‘나는 마땅히 일체 중생을 멸도하리라.’ 그러나 일체 중생을 멸도하고 나서는 실로 멸도된 중생이 한 명도 없다. 왜냐하면 수보리야, 만일 보살에게 아상·인상·중생상·수자상이 있으면 곧 보살이 아니기 때문이다. 무슨 까닭인가? 수보리야, 실로 아뇩다라삼먁삼보리심을 내는 법이 없기 때문이다. 수보리야, 그대의 뜻은 어떠한가? 여래가 연등불 계신 곳에서 아뇩다라삼먁삼보리를 얻은 법이 있었겠는가?” “아닙니다, 세존이시여. 제가 부처님께서 말씀하신 뜻을 이해하기로는, 부처님께서 연등불 계신 곳에서 아뇩다라삼먁삼보리를 얻으신 법이 없었습니다.” 부처님께서 말씀하셨다. “그러하다, 그러하다. 수보리야, 실로 여래가 아뇩다라삼먁삼보리를 얻은 법이 없다. 수보리야, 만일 여래가 아뇩다라삼먁삼보리를 얻은 법이 있었다면, 연등불께서는 나에게 ‘그대는 오는 세상에 마땅히 부처가 되리니, 이름이 석가모니이리라’고 수기를 주지 않으셨을 것이다. 실로 아뇩다라삼먁삼보리를 얻은 법이 없기 때문에 연등불께서 나에게 수기를 주시며 이와 같이 말씀하셨다. ‘그대는 오는 세상에 마땅히 부처가 되리니, 이름이 석가모니이리라.’ 왜냐하면 여래란 곧 모든 법이 여여한 뜻이기 때문이다. 만일 어떤 사람이 ‘여래가 아뇩다라삼먁삼보리를 얻었다’고 말한다면, 수보리야, 실로 부처님이 아뇩다라삼먁삼보리를 얻은 법이 없다. 수보리야, 여래가 얻은 아뇩다라삼먁삼보리는 그 가운데 실도 없고 허도 없다. 그러므로 여래는 일체법이 모두 불법이라고 설한다. 수보리야, 일체법이라고 말하는 것은 곧 일체법이 아니므로, 그 이름을 일체법이라고 한다. 수보리야, 비유하면 사람의 몸이 장대한 것과 같다.” 수보리가 말씀드렸다. “세존이시여, 여래께서 사람의 몸이 장대하다고 설하신 것은 곧 큰 몸이 아니므로, 그 이름을 큰 몸이라고 합니다.” “수보리야, 보살도 또한 이와 같다. 만일 ‘나는 마땅히 무량한 중생을 멸도하리라’고 말하면 곧 보살이라고 이름하지 않는다. 왜냐하면 수보리야, 실로 보살이라고 이름하는 법이 없기 때문이다. 그러므로 부처님은 일체법이 무아·무인·무중생·무수자라고 설한다. 수보리야, 만일 보살이 ‘나는 마땅히 불국토를 장엄하리라’고 말하면, 이는 보살이라고 이름하지 않는다. 왜냐하면 여래가 장엄한 불국토라고 설한 것은 곧 장엄이 아니므로, 그 이름을 장엄이라고 하기 때문이다. 수보리야, 만일 보살이 무아의 법에 통달하면 여래는 그 이름을 참으로 보살이라고 설한다.”"], ["제18 일체동관분", "“수보리야, 그대의 뜻은 어떠한가? 여래에게 육안이 있겠는가?” “그러합니다, 세존이시여. 여래에게 육안이 있습니다.” “수보리야, 그대의 뜻은 어떠한가? 여래에게 천안이 있겠는가?” “그러합니다, 세존이시여. 여래에게 천안이 있습니다.” “수보리야, 그대의 뜻은 어떠한가? 여래에게 혜안이 있겠는가?” “그러합니다, 세존이시여. 여래에게 혜안이 있습니다.” “수보리야, 그대의 뜻은 어떠한가? 여래에게 법안이 있겠는가?” “그러합니다, 세존이시여. 여래에게 법안이 있습니다.” “수보리야, 그대의 뜻은 어떠한가? 여래에게 불안이 있겠는가?” “그러합니다, 세존이시여. 여래에게 불안이 있습니다.” “수보리야, 그대의 뜻은 어떠한가? 항하 가운데 있는 모래를 부처님이 모래라고 설하겠는가?” “그러합니다, 세존이시여. 부처님께서 모래라고 설하십니다.” “수보리야, 그대의 뜻은 어떠한가? 한 항하 가운데 있는 모래만큼 많은 항하가 있고, 그 모든 항하의 모래 수만큼 많은 부처님 세계가 있다면, 이와 같음이 많겠는가?” “매우 많습니다, 세존이시여.” 부처님께서 수보리에게 말씀하셨다. “그만큼 많은 국토 가운데 있는 중생들의 갖가지 마음을 여래는 모두 안다. 왜냐하면 여래는 모든 마음이 모두 마음이 아니므로, 그 이름을 마음이라고 설하기 때문이다. 무슨 까닭인가? 수보리야, 과거의 마음은 얻을 수 없고, 현재의 마음도 얻을 수 없으며, 미래의 마음도 얻을 수 없기 때문이다.”"], ["제19 법계통화분", "“수보리야, 그대의 뜻은 어떠한가? 만일 어떤 사람이 삼천대천세계에 가득한 칠보로써 보시를 한다면, 이 사람은 이 인연으로 복을 많이 얻겠는가?” “그러합니다, 세존이시여. 이 사람은 이 인연으로 복을 매우 많이 얻습니다.” “수보리야, 만일 복덕이 실로 있다면 여래는 복덕을 많이 얻는다고 설하지 않을 것이다. 복덕이 없기 때문에 여래는 복덕을 많이 얻는다고 설한다.”"], ["제20 이색이상분", "“수보리야, 그대의 뜻은 어떠한가? 부처님을 구족한 색신으로 볼 수 있겠는가?” “아닙니다, 세존이시여. 여래를 구족한 색신으로 보아서는 안 됩니다. 왜냐하면 여래가 구족한 색신이라고 설한 것은 곧 구족한 색신이 아니므로, 그 이름을 구족한 색신이라고 하기 때문입니다.” “수보리야, 그대의 뜻은 어떠한가? 여래를 구족한 모든 상으로 볼 수 있겠는가?” “아닙니다, 세존이시여. 여래를 구족한 모든 상으로 보아서는 안 됩니다. 왜냐하면 여래가 모든 상이 구족하다고 설한 것은 곧 구족한 것이 아니므로, 그 이름을 모든 상이 구족하다고 하기 때문입니다.”"], ["제21 비설소설분", "“수보리야, 그대는 여래가 ‘나는 마땅히 설할 법이 있다’는 생각을 한다고 여기지 말라. 그런 생각을 하지 말라. 왜냐하면 만일 어떤 사람이 여래에게 설한 법이 있다고 말하면, 이는 곧 부처님을 비방하는 것이니, 내가 설한 뜻을 이해하지 못하기 때문이다. 수보리야, 법을 설하는 이는 설할 법이 없으므로, 그 이름을 설법이라고 한다.” 그때 혜명 수보리가 부처님께 여쭈었다. “세존이시여, 미래 세상에 중생들이 이 법을 설하는 것을 듣고 신심을 내겠습니까?” 부처님께서 말씀하셨다. “수보리야, 그들은 중생도 아니고 중생이 아닌 것도 아니다. 왜냐하면 수보리야, 중생이라고 하는 것은 여래가 중생이 아니라고 설하므로, 그 이름을 중생이라고 하기 때문이다.”"], ["제22 무법가득분", "수보리가 부처님께 여쭈었다. “세존이시여, 부처님께서 아뇩다라삼먁삼보리를 얻으신 것은 얻으신 바가 없는 것입니까?” 부처님께서 말씀하셨다. “그러하다, 그러하다. 수보리야, 나는 아뇩다라삼먁삼보리에 대하여 조금의 법이라도 얻을 것이 없으므로, 그 이름을 아뇩다라삼먁삼보리라고 한다.”"], ["제23 정심행선분", "“다시 수보리야, 이 법은 평등하여 높고 낮음이 없으므로, 그 이름을 아뇩다라삼먁삼보리라고 한다. 무아·무인·무중생·무수자로써 일체의 선법을 닦으면 곧 아뇩다라삼먁삼보리를 얻는다. 수보리야, 선법이라고 말하는 것은 여래가 곧 선법이 아니라고 설하므로, 그 이름을 선법이라고 한다.”"], ["제24 복지무비분", "“수보리야, 만일 삼천대천세계 가운데 있는 모든 수미산왕만큼 많은 칠보의 무더기가 있어 어떤 사람이 그것을 가지고 보시를 하더라도, 만일 어떤 사람이 이 반야바라밀경 내지 사구게 등을 수지하고 독송하여 다른 사람을 위하여 설한다면, 앞의 복덕은 백분의 일에도 미치지 못하고, 백천만억분 내지 산수와 비유로도 미칠 수 없다.”"], ["제25 화무소화분", "“수보리야, 그대의 뜻은 어떠한가? 그대들은 여래가 ‘나는 마땅히 중생을 제도하리라’는 생각을 한다고 여기지 말라. 수보리야, 그런 생각을 하지 말라. 왜냐하면 실로 여래가 제도하는 중생이 없기 때문이다. 만일 여래가 제도하는 중생이 있다면, 여래에게 곧 아상·인상·중생상·수자상이 있게 된다. 수보리야, 여래가 아가 있다고 설한 것은 곧 아가 있는 것이 아니나, 범부인 사람들은 아가 있다고 여긴다. 수보리야, 범부라고 하는 것은 여래가 곧 범부가 아니라고 설하므로, 그 이름을 범부라고 한다.”"], ["제26 법신비상분", "“수보리야, 그대의 뜻은 어떠한가? 삼십이상으로써 여래를 볼 수 있겠는가?” 수보리가 말씀드렸다. “그러합니다, 그러합니다. 삼십이상으로써 여래를 봅니다.” 부처님께서 말씀하셨다. “수보리야, 만일 삼십이상으로써 여래를 본다면 전륜성왕이 곧 여래일 것이다.” 수보리가 부처님께 여쭈었다. “세존이시여, 제가 부처님께서 말씀하신 뜻을 이해하기로는 삼십이상으로써 여래를 보아서는 안 됩니다.” 그때 세존께서 게송으로 말씀하셨다. “만일 색으로써 나를 보거나 음성으로써 나를 구하면, 이 사람은 사도를 행하는 것이니 여래를 볼 수 없느니라.”"], ["제27 무단무멸분", "“수보리야, 그대가 만일 ‘여래는 구족한 상으로써 아뇩다라삼먁삼보리를 얻지 않는다’는 생각을 한다면, 수보리야, 그런 생각을 하지 말라. 여래는 구족한 상으로써 아뇩다라삼먁삼보리를 얻지 않는다. 수보리야, 그대가 만일 ‘아뇩다라삼먁삼보리심을 낸 이는 모든 법이 단멸한다고 설한다’는 생각을 한다면, 그런 생각을 하지 말라. 왜냐하면 아뇩다라삼먁삼보리심을 낸 이는 법에 대하여 단멸의 상을 설하지 않기 때문이다.”"], ["제28 불수불탐분", "“수보리야, 만일 보살이 항하의 모래 수만큼 많은 세계에 가득한 칠보를 가지고 보시를 하더라도, 만일 또 어떤 사람이 일체법이 무아임을 알고 인을 이루어 얻는다면, 이 보살은 앞의 보살이 얻은 공덕보다 뛰어나다. 왜냐하면 수보리야, 모든 보살은 복덕을 받지 않기 때문이다.” 수보리가 부처님께 여쭈었다. “세존이시여, 어떻게 보살이 복덕을 받지 않습니까?” “수보리야, 보살이 지은 복덕은 마땅히 탐착하지 않아야 한다. 그러므로 복덕을 받지 않는다고 설한다.”"], ["제29 위의적정분", "“수보리야, 만일 어떤 사람이 ‘여래는 오기도 하고 가기도 하며 앉기도 하고 눕기도 한다’고 말한다면, 이 사람은 내가 설한 뜻을 이해하지 못하는 것이다. 왜냐하면 여래는 온 바도 없고 간 바도 없으므로, 그 이름을 여래라고 하기 때문이다.”"], ["제30 일합이상분", "“수보리야, 만일 선남자와 선여인이 삼천대천세계를 부수어 미진으로 만든다면, 그대의 뜻은 어떠한가? 이 미진의 무리가 많겠는가?” “매우 많습니다, 세존이시여. 왜냐하면 만일 이 미진의 무리가 실로 있다면 부처님께서 곧 미진의 무리라고 설하지 않으셨을 것이기 때문입니다. 무슨 까닭인가 하면, 부처님께서 미진의 무리라고 설하신 것은 곧 미진의 무리가 아니므로, 그 이름을 미진의 무리라고 합니다. 세존이시여, 여래께서 설하신 삼천대천세계는 곧 세계가 아니므로, 그 이름을 세계라고 합니다. 왜냐하면 만일 세계가 실로 있다면 곧 일합상이기 때문입니다. 여래께서 일합상이라고 설하신 것은 곧 일합상이 아니므로, 그 이름을 일합상이라고 합니다.” “수보리야, 일합상이라고 하는 것은 곧 설할 수 없는 것이나, 다만 범부인 사람들이 그 일에 탐착할 뿐이다.”"], ["제31 지견불생분", "“수보리야, 만일 어떤 사람이 ‘부처님께서 아견·인견·중생견·수자견을 설하셨다’고 말한다면, 수보리야, 그대의 뜻은 어떠한가? 이 사람이 내가 설한 뜻을 이해하겠는가?” “아닙니다, 세존이시여. 이 사람은 여래께서 설하신 뜻을 이해하지 못합니다. 왜냐하면 세존께서 아견·인견·중생견·수자견이라고 설하신 것은 곧 아견·인견·중생견·수자견이 아니므로, 그 이름을 아견·인견·중생견·수자견이라고 하기 때문입니다.” “수보리야, 아뇩다라삼먁삼보리심을 낸 이는 일체법에 대하여 마땅히 이와 같이 알고, 이와 같이 보고, 이와 같이 믿고 이해하여 법상을 내지 않아야 한다. 수보리야, 법상이라고 말하는 것은 여래가 곧 상이 아니라고 설하므로, 그 이름을 법상이라고 한다.”"], ["제32 응화비진분", "“수보리야, 만일 어떤 사람이 무량한 아승기 세계에 가득한 칠보를 가지고 보시를 하더라도, 만일 선남자와 선여인으로서 보살심을 낸 이가 이 경 내지 사구게 등을 수지하고 독송하여 사람들을 위하여 연설한다면, 그 복은 저보다 뛰어나다. 어떻게 사람들을 위하여 연설하는가? 상에 집착하지 않고 여여하여 움직이지 않는 것이다. 왜냐하면 일체의 유위법은 꿈과 같고 환상과 같고 물거품과 같고 그림자와 같으며, 이슬과 같고 또한 번개와 같으니, 마땅히 이와 같이 관하여야 하기 때문이다.” 부처님께서 이 경을 설하여 마치시자, 장로 수보리와 모든 비구·비구니·우바새·우바이와 일체 세간의 하늘과 사람과 아수라가 부처님께서 설하신 것을 듣고 모두 크게 기뻐하며 믿고 받아 봉행하였다."]];
const SG_COLOR_NAMES = { ink:'먹색', gold:'금색', sage:'녹색', blue:'청색', red:'주홍색', plum:'자색' };
const SG_COLOR_HEX = { ink:'#24211d', gold:'#c79a3b', sage:'#4e7a5c', blue:'#35648f', red:'#b23a2e', plum:'#7a3b69' };
let sgPreviewItem = null;
let sgPreviewReq = 0, sgPreviewUrl = '';
function sgStrokePts(st){ return Array.isArray(st) ? st : (st && st.p) || []; }
function sgStrokeColor(st, mode){
  const c = SG_COLORS[(st && !Array.isArray(st) && st.c) || 'ink'] || SG_COLORS.ink;
  return c[mode] || c.light;
}
const sgState = { sutra:'heart', lang:'hangul', chapter:0, idx:0, strokes:{}, pos:{}, drawing:false, cur:null, color:'ink', auto:false, autoTimer:0, vib:false, vibAcc:0, vibAt:0, vibPt:null, vibT:0, vibDir:null };
let sgCtxToksCache = null;
let sgStrokesDirty = true, sgStrokesJson = '', sgPosSaveTimer = 0, sgQuotaWarnAt = 0;
try {
  const _sg = JSON.parse(localStorage.getItem(SG_LS) || '{}');
  if (_sg.sutra) sgState.sutra = _sg.sutra;
  if (_sg.lang) sgState.lang = _sg.lang;
  if (_sg.pos) sgState.pos = _sg.pos;
  if (_sg.strokes) sgState.strokes = _sg.strokes;
  if (_sg.color && SG_COLORS[_sg.color]) sgState.color = _sg.color;
  sgState.auto = _sg.auto === true; /* 기본은 수동(꺼짐) */
  sgState.vib = _sg.vib === true; /* 기본은 진동 꺼짐 */
} catch(e){}
function sgQuotaWarn(){
  const now = Date.now();
  if (now - sgQuotaWarnAt < 15000) return;
  sgQuotaWarnAt = now;
  try { if (typeof toast === 'function') toast('기기 저장 공간이 부족해 이번 사경 기록을 다 저장하지 못했어요. 보관함의 오래된 사경을 정리해 주세요.'); } catch(e){}
}
function sgSaveNow(){
  try {
    if (sgStrokesDirty || !sgStrokesJson){
      /* 빈 획 칸은 빼고 담아 저장 용량을 아끼고, 획이 바뀔 때만 다시 문자열로 만듭니다 */
      const clean = {};
      Object.keys(sgState.strokes).forEach(k => {
        const m = sgState.strokes[k]; if (!m || typeof m !== 'object') return;
        const c = {};
        Object.keys(m).forEach(idx => { if (m[idx] && m[idx].length) c[idx] = m[idx]; });
        if (Object.keys(c).length) clean[k] = c;
      });
      sgStrokesJson = JSON.stringify(clean);
      sgStrokesDirty = false;
    }
    localStorage.setItem(SG_LS, '{"sutra":' + JSON.stringify(sgState.sutra) + ',"lang":' + JSON.stringify(sgState.lang) + ',"pos":' + JSON.stringify(sgState.pos) + ',"strokes":' + sgStrokesJson + ',"color":' + JSON.stringify(sgState.color) + ',"auto":' + (sgState.auto ? 'true' : 'false') + ',"vib":' + (sgState.vib ? 'true' : 'false') + '}');
  } catch(e){ sgQuotaWarn(); }
}
function sgSave(){
  if (sgPosSaveTimer){ clearTimeout(sgPosSaveTimer); sgPosSaveTimer = 0; }
  sgSaveNow();
}
/* 글자 이동만 있을 때는 잠깐 모아 저장합니다(연속 이동 때 큰 문자열을 매번 쓰지 않도록) */
function sgSavePosSoon(){
  if (sgPosSaveTimer) return;
  sgPosSaveTimer = setTimeout(() => { sgPosSaveTimer = 0; sgSaveNow(); }, 160);
}
/* 니까야에서 고른 구절 사경: 선택 구절·경전명을 이 기기에 저장하고 사경 탭에 얹습니다 */
function sgNkTitleOf(d, slot){
  /* 니까야 사경 제목: 앞의 '니까야 · '와 경전명 안의 괄호 한문(예: (梵網經)),
     ' · 1/21회' 표시를 빼고 '경전명-소제목'으로 깔끔하게 표시합니다.
     쉬는 글은 '쉬는글-제목'으로 표시합니다. */
  d = d || {};
  if (slot === 'post' || d.src === 'post') return '쉬는글-' + (String(d.title || '').trim() || '선택한 구절');
  const base = String(d.title || '').trim()
    .replace(/^니까야\s*·\s*/, '')
    .replace(/\s*[（(][^）)]*[）)]/g, '')
    .replace(/\s*·\s*\d+\s*\/\s*\d+\s*회\s*$/, '')
    .trim() || '선택한 구절';
  const sub = String(d.sub || '').trim();
  return sub ? base + '-' + sub : base;
}
function sgSyncNkOption(){
  const sel = $('#sgSutraSel'); if (!sel) return null;
  /* 저장된 니까야·쉬는 글이 있으면 각각 3번·4번 칸으로 복원합니다(둘 다 있으면 1~4 모두) */
  ['nikaya', 'post'].forEach(slot => {
    const d = sgLoadNk(slot);
    let opt = sel.querySelector('option[value="' + slot + '"]');
    if (!d) { if (opt) opt.remove(); return; }
    const label = sgNkTitleOf(d, slot);
    if (!opt) {
      opt = document.createElement('option'); opt.value = slot;
      if (slot === 'post') {
        const nkOpt = sel.querySelector('option[value="nikaya"]');
        if (nkOpt) nkOpt.insertAdjacentElement('afterend', opt); else sel.appendChild(opt);
      } else {
        const postOpt = sel.querySelector('option[value="post"]');
        if (postOpt) postOpt.insertAdjacentElement('beforebegin', opt); else sel.appendChild(opt);
      }
    }
    if (opt.textContent !== label) opt.textContent = label;
  });
  return null;
}
function sgSlotProgress(slot){
  /* 그 칸에 이미 쓴 획·위치를 챕니다(메모리 우선, 없으면 기기 저장분 확인) */
  const key = slot + ':hangul';
  let strokes = sgState.strokes[key], pos = sgState.pos[key] || 0;
  if (!sgWrittenEntries(strokes).length) {
    try {
      const _s = JSON.parse(localStorage.getItem(SG_LS) || '{}');
      const ds = _s && _s.strokes && _s.strokes[key];
      if (sgWrittenEntries(ds).length) {
        strokes = ds; pos = (_s.pos && _s.pos[key]) || 0;
        sgState.strokes[key] = ds; sgState.pos[key] = pos; sgStrokesDirty = true;
      }
    } catch(e){}
  }
  return { key, strokes: strokes || {}, pos };
}
function sgOpenCustom(slot, rawText, title, sub){
  slot = sgCustomSlot(slot); if (!slot) return;
  const text = sgNormalizeNikayaText(rawText);
  if (!text || !sgChars(text).length) return;
  const cleanTitle = String(title || '').trim() || (slot === 'post' ? '오늘의 글' : '선택한 구절');
  const cleanSub = slot === 'post' ? '' : String(sub || '').trim();
  const prev = sgLoadNk(slot);
  const same = !!(prev && prev.text === text && prev.title === cleanTitle && (prev.sub || '') === cleanSub);
  const key = slot + ':hangul';
  let archived = false;
  if (!same) {
    const prog = sgSlotProgress(slot);
    const prevEntries = sgWrittenEntries(prog.strokes);
    if (prev && prevEntries.length) {
      /* 같은 칸에 다른 글이 들어오면 쓰던 것은 보관함에 1건 자동 저장합니다 */
      const now = new Date();
      const strokesCopy = JSON.parse(JSON.stringify(prog.strokes));
      const nkCopy = JSON.parse(JSON.stringify(prev));
      const item = {
        id: now.getTime(),
        sutra: slot,
        lang: 'hangul',
        savedAt: now.toISOString(),
        written: prevEntries.length,
        pos: prog.pos,
        strokes: strokesCopy,
        nk: nkCopy
      };
      const list = sgLoadSaved();
      const itemSig = JSON.stringify(strokesCopy);
      const dup = list.some(x => x && x.sutra === slot && x.lang === 'hangul' && JSON.stringify(x.strokes || {}) === itemSig && x.nk && (x.nk.text || '') === nkCopy.text && (x.nk.title || '') === nkCopy.title);
      if (!dup) {
        while (list.some(x => x.id === item.id)) item.id++;
        list.unshift(item);
        if (!sgStoreSaved(list)) {
          alert('기기 저장 공간이 부족해 쓰던 글을 보관함에 담지 못했습니다. 쓰던 글은 그대로 남아 있습니다.');
          return;
        }
      }
      archived = true;
    }
  }
  const data = { text, title: cleanTitle, sub: cleanSub, at: Date.now() };
  if (!sgSaveNk(data, slot)) {
    alert('기기 저장 공간이 부족해 새 글을 열지 못했습니다. 보관함의 오래된 사경을 정리해 주세요.');
    return;
  }
  sgSyncNkOption();
  if (!same) {
    /* 새 글이므로 이 칸의 진행도만 비웁니다(다른 칸은 그대로) */
    delete sgState.strokes[key];
    delete sgState.pos[key];
    sgStrokesDirty = true;
  }
  sgCancelAuto();
  sgState.sutra = slot; sgState.lang = 'hangul';
  sgState.idx = sgState.pos[key] || 0;
  sgState.drawing = false; sgState.cur = null;
  sgSave();
  showTab('sagyeong');
  sgRender();
  if (archived) { sgRenderSaved(); toast('쓰던 글을 보관함에 담아 두고 새 글을 열었어요'); }
  sgScrollToMenu();
}
function sgOpenFromNikaya(rawText, title, sub){
  sgOpenCustom('nikaya', rawText, title, sub);
}
function sgOpenFromPost(rawText, title){
  /* 쉬는 글은 니까야와 다른 칸(shimteo.sg.post.v1)에 담습니다 */
  sgOpenCustom('post', rawText, String(title || '').trim() || '오늘의 글', '');
}
function sgMigrateLegacyPost(){
  /* 예전에는 쉬는 글도 니까야 칸(shimteo.sg.nikaya.v1)에 담았는데, 이제 post 칸으로 옮깁니다 */
  try {
    const raw = JSON.parse(localStorage.getItem(SG_NK_LS) || 'null');
    if (!raw || raw.src !== 'post' || typeof raw.text !== 'string' || !raw.text.trim()) return;
    if (!localStorage.getItem(SG_POST_LS)) {
      localStorage.setItem(SG_POST_LS, JSON.stringify({ text:raw.text, title:String(raw.title || '').trim(), sub:'', at:raw.at || Date.now() }));
      const kOld = 'nikaya:hangul', kNew = 'post:hangul';
      if (!sgWrittenEntries(sgState.strokes[kNew]).length && sgWrittenEntries(sgState.strokes[kOld]).length) {
        sgState.strokes[kNew] = sgState.strokes[kOld];
        sgState.pos[kNew] = sgState.pos[kOld] || 0;
        delete sgState.strokes[kOld];
        delete sgState.pos[kOld];
      }
      if (sgState.sutra === 'nikaya') sgState.sutra = 'post';
      sgStrokesDirty = true;
      sgSave();
    }
    localStorage.removeItem(SG_NK_LS);
  } catch(e){}
}
sgMigrateLegacyPost();
function sgChapters(sutra, lang, nk){
  sutra = sutra || sgState.sutra; lang = lang || sgState.lang;
  if (sutra === 'heart') return [{ name:'반야심경', text: lang === 'hanja' ? SG_HEART_HANJA : SG_HEART_HANGUL }];
  if (sutra === 'nikaya' || sutra === 'post') {
    const d = nk || sgLoadNk(sutra);
    return [{ name:sgNkTitleOf(d, sutra), text:(d && d.text) || '' }];
  }
  const src = lang === 'hanja' ? SG_DIAMOND_HANJA : SG_DIAMOND_HANGUL;
  return src.map(c => ({ name:c[0], text:c[1] }));
}
function sgTitleOf(sutra, lang, nk){
  if (sutra === 'nikaya' || sutra === 'post') {
    const d = nk || sgLoadNk(sutra);
    return sgNkTitleOf(d, sutra);
  }
  return (sutra === 'heart' ? '반야심경' : '금강경') + ' ' + (lang === 'hanja' ? '한문본' : '한글본');
}
function sgFlatChars(sutra, lang, nk){
  return sgChapters(sutra, lang, nk).reduce((acc, c) => acc.concat(sgChars(c.text)), []);
}
function sgWrittenEntries(strokesMap){
  return Object.keys(strokesMap || {})
    .map(k => [Number(k), strokesMap[k]])
    .filter(e => e[1] && e[1].length)
    .sort((a, b) => a[0] - b[0]);
}
function sgChars(text){
  return Array.from(text).filter(ch => /[가-힣㐀-䶿一-鿿]/.test(ch));
}
function sgKey(){ return sgState.sutra + ':' + sgState.lang; }
function sgTxtHash(s){
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
function sgEscHtml(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}
/* 금강경은 장 단위로 이어 쓰되, 전체 진행도 함께 셉니다. 장별 글자 수·배열은 한 번만 세어 둡니다 */
function sgAllChars(){
  const sutra = sgState.sutra, lang = sgState.lang;
  let key = sutra + ':' + lang;
  if (sgCustomSlot(sutra)) {
    const d = sgLoadNk(sutra);
    const tx = (d && d.text) || '';
    key += ':' + tx.length + ':' + sgTxtHash(tx);
  }
  if (sgAllChars._k === key && sgAllChars._v) return sgAllChars._v;
  const chs = sgChapters(sutra, lang);
  let total = 0; const starts = [], charArrs = [];
  chs.forEach(c => { starts.push(total); const arr = sgChars((c && c.text) || ''); charArrs.push(arr); total += arr.length; });
  const v = { chs, starts, total, charArrs };
  sgAllChars._k = key; sgAllChars._v = v;
  return v;
}
function sgCur(){
  const { chs, starts, total, charArrs } = sgAllChars();
  sgState.idx = Math.max(0, Math.min(sgState.idx, Math.max(0, total - 1)));
  let ci = 0;
  for (let i = 0; i < chs.length; i++) if (sgState.idx >= starts[i]) ci = i;
  sgState.chapter = ci;
  const chars = charArrs[ci] || [];
  return { chs, starts, total, ci, chars, local: sgState.idx - starts[ci] };
}
function sgStrokesFor(idx){
  const k = sgKey();
  if (!sgState.strokes[k]) sgState.strokes[k] = {};
  if (!sgState.strokes[k][idx]) sgState.strokes[k][idx] = [];
  return sgState.strokes[k][idx];
}

/* 붓 스치는 진동: 웹 진동은 세기 조절이 안 돼, 속도에 따라 간격과 길이를 바꿔
   종이에 붓이 스치는 결을 흉내 냅니다. 천천히 쓰면 드문드문 짧게,
   빠르게 그으면 촘촘하고 조금 길게, 방향을 꺾으면 살짝 또렷하게 옵니다. */
function sgVibrate(pat){
  if (!sgState.vib) return;
  try { if (navigator.vibrate) navigator.vibrate(pat); } catch(e){}
}
function sgVibStart(p){
  sgState.vibAcc = 0; sgState.vibAt = performance.now();
  sgState.vibPt = p; sgState.vibT = performance.now(); sgState.vibDir = null;
  sgVibrate(4); /* 붓이 종이에 닿는 느낌 */
}
function sgVibMove(p){
  if (!sgState.vib || !sgState.vibPt) return;
  const now = performance.now();
  const dx = p[0] - sgState.vibPt[0], dy = p[1] - sgState.vibPt[1];
  const dist = Math.hypot(dx, dy);
  const dt = Math.max(1, now - sgState.vibT);
  sgState.vibPt = p; sgState.vibT = now;
  if (!dist) return;
  const speed = dist / dt * 1000; /* 칸 너비/초 */
  sgState.vibAcc += dist;
  /* 빠를수록 촘촘하게: 거리 간격과 시간 간격을 함께 줄입니다 */
  const spacing = Math.max(0.012, Math.min(0.045, 0.05 - speed * 0.02));
  const gap = Math.max(30, Math.min(90, 90 - speed * 35));
  if (sgState.vibAcc < spacing || now - sgState.vibAt < gap) return;
  sgState.vibAcc = 0; sgState.vibAt = now;
  let dur = Math.round(3 + Math.min(1, speed / 1.5) * 6); /* 3~9ms */
  const dir = Math.atan2(dy, dx);
  if (sgState.vibDir !== null) {
    let turn = Math.abs(dir - sgState.vibDir);
    if (turn > Math.PI) turn = Math.PI * 2 - turn;
    if (turn > 1.05) dur += 3; /* 획을 꺾을 때 살짝 또렷하게 */
  }
  sgState.vibDir = dir;
  sgVibrate(dur);
}
function sgVibEnd(){
  sgState.vibPt = null; sgState.vibDir = null; sgState.vibAcc = 0;
  sgVibrate(3); /* 붓을 떼는 느낌 */
}
let sgStageW = 0, sgStageH = 0;
function sgMeasureStage(){
  const stage = $('#sgStage'); if (!stage) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  if (w && h) { sgStageW = w; sgStageH = h; }
}
function sgDrawCanvas(){
  const cv = $('#sgCanvas'); if (!cv) return;
  /* 크기는 사경 탭을 열 때·화면 회전 때만 재고, 손가락으로 그을 때는 다시 읽지 않아
     화면 전체 재배치(리플로우)를 부르지 않습니다 */
  if (!sgStageW || !sgStageH) sgMeasureStage();
  const w = sgStageW, h = sgStageH;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.round(w * dpr), chh = Math.round(h * dpr);
  if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const dark = document.documentElement.dataset.theme === 'dark' ||
    (!getTheme() && window.matchMedia('(prefers-color-scheme: dark)').matches);
  ctx.lineWidth = Math.max(6, w * 0.026);
  const strokes = sgStrokesFor(sgState.idx);
  const all = sgState.cur ? strokes.concat([sgState.cur]) : strokes;
  all.forEach(st => {
    const pts = sgStrokePts(st);
    if (!pts.length) return;
    ctx.strokeStyle = sgStrokeColor(st, dark ? 'dark' : 'light');
    ctx.beginPath();
    pts.forEach((p, i) => { const x = p[0] * w, y = p[1] * h; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    if (pts.length === 1) ctx.lineTo(pts[0][0] * w + 0.1, pts[0][1] * h + 0.1);
    ctx.stroke();
  });
}
/* 자동 넘김 판정: 안내 글자 영역을 사용자 획이 얼마나 덮었는지와 획 길이를 함께 봅니다.
   대충 한 획 긋거나 칸을 문지르는 것만으로는 넘어가지 않게 기준을 잡았습니다. */
function sgGuideMask(ch){
  const N = 48;
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const ctx = cv.getContext('2d');
  const guide = $('#sgGuide'), stage = $('#sgStage');
  let px = 230;
  if (guide && stage && stage.clientWidth) {
    const fs = parseFloat(getComputedStyle(guide).fontSize) || 230;
    px = fs / stage.clientWidth * N;
  }
  ctx.font = px + 'px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000';
  ctx.fillText(ch, N / 2, N / 2 + 1);
  const data = ctx.getImageData(0, 0, N, N).data;
  const mask = new Uint8Array(N * N);
  let count = 0, minX = N, maxX = -1, minY = N, maxY = -1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (data[(y * N + x) * 4 + 3] > 40) {
      mask[y * N + x] = 1; count++;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  /* 손가락 굵기와 조금의 어긋남을 봐주도록 두 칸 넓힌 영역 */
  const near = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!mask[y * N + x]) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < N && ny >= 0 && ny < N) near[ny * N + nx] = 1;
    }
  }
  return { N, mask, near, count, minX, minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}
function sgWellWritten(){
  const { chars, local } = sgCur();
  const ch = chars[local];
  const strokes = sgStrokesFor(sgState.idx);
  if (!ch || !strokes.length) return false;
  const g = sgGuideMask(ch);
  if (!g.count) return false;
  const N = g.N;
  const mine = new Uint8Array(N * N);
  let length = 0, minX = 1, maxX = 0, minY = 1, maxY = 0;
  strokes.forEach(st => {
    const pts = sgStrokePts(st);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
      if (i > 0) {
        const q = pts[i - 1];
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        length += d;
        const steps = Math.max(1, Math.ceil(d * N * 2));
        for (let s = 0; s <= steps; s++) {
          const x = Math.min(N - 1, Math.max(0, Math.floor((q[0] + (p[0] - q[0]) * s / steps) * N)));
          const y = Math.min(N - 1, Math.max(0, Math.floor((q[1] + (p[1] - q[1]) * s / steps) * N)));
          mine[y * N + x] = 1;
        }
      }
    }
  });
  let covered = 0, mineCount = 0, inside = 0;
  /* 글자를 3×3 구역으로 나눠 한쪽만 문지른 경우를 거릅니다 */
  const zoneTotal = new Array(9).fill(0), zoneHit = new Array(9).fill(0);
  for (let i = 0; i < N * N; i++) {
    if (mine[i]) { mineCount++; if (g.near[i]) inside++; }
    if (!g.mask[i]) continue;
    const x = i % N, y = (i / N) | 0;
    const zone = Math.min(2, ((y - g.minY) * 3 / Math.max(1, g.h)) | 0) * 3 +
                 Math.min(2, ((x - g.minX) * 3 / Math.max(1, g.w)) | 0);
    zoneTotal[zone]++;
    let hit = mine[i] ? 1 : 0;
    if (!hit) {
      /* 획 중심이 두 칸 옆을 지나가도 덮은 것으로 봅니다 */
      for (let dy = -2; dy <= 2 && !hit; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < N && ny >= 0 && ny < N && mine[ny * N + nx]) { hit = 1; break; }
      }
    }
    if (hit) { covered++; zoneHit[zone]++; }
  }
  let zones = 0, zonesOk = 0;
  for (let z = 0; z < 9; z++) {
    if (zoneTotal[z] < g.count * 0.02) continue;
    zones++;
    if (zoneHit[z] / zoneTotal[z] >= 0.3) zonesOk++;
  }
  const zoneOk = !zones || zonesOk / zones >= 0.7;
  const coverage = covered / g.count;
  const precision = mineCount ? inside / mineCount : 0;
  const spanOk = (maxX - minX) * N >= g.w * 0.45 && (maxY - minY) * N >= g.h * 0.4;
  /* 복잡한 글자(획 많은 한문·받침 있는 한글)는 기준을 조금 낮춥니다 */
  const density = g.count / Math.max(1, g.w * g.h);
  const needCov = density > 0.34 ? 0.4 : density > 0.24 ? 0.46 : 0.52;
  const main = coverage >= needCov && precision >= 0.42 && length >= 0.55;
  /* 안내 영역 안에 정확히 쓴 경우는 커버리지가 조금 낮아도 인정합니다 */
  const precise = coverage >= needCov - 0.05 && precision >= 0.6 && length >= 0.5;
  return (main || precise) && spanOk && zoneOk;
}
function sgCancelAuto(){
  sgState.autoGen = (sgState.autoGen || 0) + 1;
  if (sgState.autoTimer) { clearTimeout(sgState.autoTimer); sgState.autoTimer = 0; }
}
function sgMaybeAutoNext(){
  sgCancelAuto();
  if (!sgState.auto || sgState.drawing) return;
  const { total } = sgCur();
  if (sgState.idx >= total - 1) return;
  /* 손을 뗀 뒤 1.4초를 기다렸다가 그때 판정합니다.
     그 사이 다시 쓰기 시작하면 pointerdown에서 취소되므로,
     획과 획 사이 잠깐 손을 뗀 것만으로 중간에 넘어가지 않습니다. */
  const atIdx = sgState.idx, atKey = sgKey();
  const atStrokes = sgStrokesFor(atIdx).length;
  const gen = sgState.autoGen;
  sgState.autoTimer = setTimeout(() => {
    sgState.autoTimer = 0;
    if (gen !== sgState.autoGen) return;
    if (!sgState.auto || sgState.drawing || sgState.cur) return;
    if (sgState.idx !== atIdx || sgKey() !== atKey) return;
    if (sgStrokesFor(atIdx).length !== atStrokes) return;
    if ($('#panel-sagyeong').hidden) return;
    const modal = $('#sgPreviewModal');
    if (modal && !modal.hidden) return;
    if (!sgWellWritten()) return;
    sgVibrate([10, 45, 10]);
    sgSetIdx(sgState.idx + 1);
  }, 1400);
}
function sgRender(){
  const panel = $('#panel-sagyeong'); if (!panel || panel.hidden) return;
  const { chs, starts, total, ci, chars, local } = sgCur();
  document.querySelectorAll('[data-sg-color]').forEach(b =>
    b.setAttribute('aria-pressed', b.dataset.sgColor === sgState.color ? 'true' : 'false'));
  const colorBtn = $('#sgColorBtn');
  if (colorBtn) {
    colorBtn.style.setProperty('--c', SG_COLOR_HEX[sgState.color] || SG_COLOR_HEX.ink);
    colorBtn.setAttribute('aria-label', '획 색상 고르기, 지금 ' + (SG_COLOR_NAMES[sgState.color] || '먹색'));
    colorBtn.title = '획 색상 · ' + (SG_COLOR_NAMES[sgState.color] || '먹색');
  }
  sgSyncNkOption();
  if (sgCustomSlot(sgState.sutra) && !sgLoadNk(sgState.sutra)) { sgState.sutra = 'heart'; sgState.lang = 'hangul'; }
  if (sgCustomSlot(sgState.sutra)) sgState.lang = 'hangul';
  $('#sgSutraSel').value = sgState.sutra;
  const langSel = $('#sgLangSel');
  if (langSel) { langSel.value = sgState.lang; langSel.hidden = !!sgCustomSlot(sgState.sutra); }
  const sel = $('#sgChapterSel');
  sel.hidden = sgState.sutra !== 'diamond';
  if (sgState.sutra === 'diamond') {
    if (sel.options.length !== chs.length) {
      sel.innerHTML = chs.map((c, i) => '<option value="' + i + '">' + c.name + '</option>').join('');
    }
    sel.value = String(ci);
  }
  const written = Object.keys(sgState.strokes[sgKey()] || {}).filter(k => (sgState.strokes[sgKey()][k] || []).length).length;
  const viewBtn = $('#sgViewBtn'), saveBtn = $('#sgSaveBtn');
  if (viewBtn) viewBtn.disabled = !written;
  if (saveBtn) saveBtn.disabled = !written;
  const curStrokes = sgStrokesFor(sgState.idx).length;
  const clearBtn = $('#sgClearBtn'), undoBtn = $('#sgUndoBtn');
  if (clearBtn) clearBtn.disabled = !curStrokes;
  if (undoBtn) undoBtn.disabled = !curStrokes;
  const vibBtn = $('#sgVibBtn');
  if (vibBtn) {
    vibBtn.setAttribute('aria-pressed', sgState.vib ? 'true' : 'false');
    vibBtn.textContent = sgState.vib ? '진동 켬' : '진동 끔';
  }
  const autoBtn = $('#sgAutoBtn');
  if (autoBtn) {
    autoBtn.setAttribute('aria-pressed', sgState.auto ? 'true' : 'false');
    autoBtn.textContent = sgState.auto ? '자동 넘김 켬' : '자동 넘김 끔';
  }
  const isEmpty = total <= 0;
  $('#sgProgressTxt').innerHTML = isEmpty ? '따라 쓸 글자가 없습니다' :
    ((sgState.sutra === 'diamond' || sgCustomSlot(sgState.sutra)) ? sgEscHtml(chs[ci].name) + ' · ' : '') +
    '전체 <b>' + total.toLocaleString('ko-KR') + '자</b> 중 <b>' + (sgState.idx + 1).toLocaleString('ko-KR') + '째</b> 글자' +
    (written ? ' · 쓴 글자 ' + written.toLocaleString('ko-KR') + '자' : '');
  $('#sgBarFill').style.width = (total ? ((sgState.idx + 1) / total * 100) : 0) + '%';
  /* 상단 문구는 사경 탭이 보일 때만, 현재 글자 앞뒤 7글자씩(띄어쓰기 포함 최대 15글자 남짓)만
     가볍게 그립니다. 장 전체를 span으로 만들거나 가로 스크롤·재배치를 하지 않습니다. */
  const sgPanel = $('#panel-sagyeong');
  if (sgPanel && !sgPanel.hidden) {
    const ctxBox = $('#sgContext');
    if (ctxBox) {
      const ctxText = String((chs[ci] && chs[ci].text) || '');
      const ctxKey = sgState.sutra + ':' + sgState.lang + ':' + ci + ':' + ctxText.length + ':' + sgTxtHash(ctxText);
      let ctxToks;
      if (sgCtxToksCache && sgCtxToksCache.key === ctxKey) ctxToks = sgCtxToksCache.toks;
      else {
        ctxToks = [];
        let k = 0;
        Array.from(ctxText.replace(/[\r\n]+/g, ' ')).forEach(c => {
          if (sgChars(c).length > 0) ctxToks.push({ ch: c, idx: k++ });
          else if (/\s/.test(c)) ctxToks.push({ sp: true });
        });
        sgCtxToksCache = { key: ctxKey, toks: ctxToks };
      }
      const base = starts[ci] || 0;
      let cp = -1;
      for (let i = 0; i < ctxToks.length; i++) if (!ctxToks[i].sp && ctxToks[i].idx === local) { cp = i; break; }
      if (cp < 0) {
        if (ctxBox.innerHTML) ctxBox.innerHTML = '';
      } else {
        let ca = cp, cb = cp + 1, before = 0, after = 1;
        while (ca > 0 && before < 7) { ca--; if (!ctxToks[ca].sp) before++; }
        while (cb < ctxToks.length && after < 8) { if (!ctxToks[cb].sp) after++; cb++; }
        while (ca < cp && ctxToks[ca].sp) ca++;
        while (cb > cp + 1 && ctxToks[cb - 1].sp) cb--;
        let html = '';
        for (let i = ca; i < cb; i++) {
          const t = ctxToks[i];
          if (t.sp) { html += '<span class="sg-sp"> </span>'; continue; }
          const g = base + t.idx;
          if (t.idx === local) html += '<span class="cur" data-idx="' + g + '">' + t.ch + '</span>';
          else html += '<span class="' + (t.idx < local ? 'done' : '') + '" data-idx="' + g + '">' + t.ch + '</span>';
        }
        ctxBox.innerHTML = html;
      }
    }
  }
  $('#sgGuide').textContent = isEmpty ? '' : (chars[local] || '');
  $('#sgPrevBtn').disabled = isEmpty || sgState.idx <= 0;
  $('#sgNextLbl').textContent = isEmpty ? '다음' : (sgState.idx >= total - 1 ? '마지막' : '다음');
  $('#sgNextBtn').setAttribute('aria-label', isEmpty ? '다음 글자' : (sgState.idx >= total - 1 ? '마지막 글자' : '다음 글자'));
  $('#sgNextBtn').disabled = isEmpty || sgState.idx >= total - 1;
  const done = $('#sgDoneMsg');
  if (!isEmpty && sgState.idx >= total - 1 && sgStrokesFor(sgState.idx).length) {
    done.hidden = false;
    done.textContent = '🪷 마지막 글자까지 쓰셨습니다. 마음을 가다듬고 처음부터 다시 쓰셔도 좋습니다.';
  } else done.hidden = true;
  sgDrawCanvas();
}
function sgSetIdx(idx){
  sgCancelAuto();
  const { total } = sgAllChars();
  idx = Math.max(0, Math.min(Math.floor(Number(idx) || 0), Math.max(0, total - 1)));
  sgState.idx = idx;
  sgState.pos[sgKey()] = idx;
  sgSavePosSoon(); sgRender();
}
function sgSwitch(sutra, lang){
  sgCancelAuto();
  if (sutra) sgState.sutra = sutra;
  if (sgCustomSlot(sgState.sutra)) {
    if (!sgLoadNk(sgState.sutra)) sgState.sutra = 'heart';
    else sgState.lang = 'hangul';
  } else if (lang) sgState.lang = lang;
  sgState.idx = sgState.pos[sgKey()] || 0;
  sgSave(); sgRender();
}
/* 백업 복원 뒤 메모리의 사경 상태를 저장소에서 다시 불러옵니다 */
function sgReloadFromStorage(){
  try {
    const _sg = JSON.parse(localStorage.getItem(SG_LS) || '{}');
    sgState.sutra = (typeof _sg.sutra === 'string') ? _sg.sutra : 'heart';
    sgState.lang = (_sg.lang === 'hanja') ? 'hanja' : 'hangul';
    sgState.pos = (_sg.pos && typeof _sg.pos === 'object' && !Array.isArray(_sg.pos)) ? _sg.pos : {};
    sgState.strokes = (_sg.strokes && typeof _sg.strokes === 'object' && !Array.isArray(_sg.strokes)) ? _sg.strokes : {};
    sgState.color = (_sg.color && SG_COLORS[_sg.color]) ? _sg.color : 'ink';
    sgState.auto = _sg.auto === true;
    sgState.vib = _sg.vib === true;
  } catch(e){}
  sgStrokesDirty = true;
  sgCancelAuto();
  sgState.drawing = false; sgState.cur = null;
  sgSyncNkOption();
  if (['heart', 'diamond', 'nikaya', 'post'].indexOf(sgState.sutra) < 0) sgState.sutra = 'heart';
  if (sgCustomSlot(sgState.sutra) && !sgLoadNk(sgState.sutra)) { sgState.sutra = 'heart'; sgState.lang = 'hangul'; }
  if (sgCustomSlot(sgState.sutra)) sgState.lang = 'hangul';
  sgState.idx = sgState.pos[sgKey()] || 0;
  const cv = $('#sgCanvas');
  if (cv && cv.dataset.sgInit) { sgRenderSaved(); sgRender(); }
}
function sgPad2(n){ return String(n).padStart(2, '0'); }
function sgDateTxt(iso){
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' +
    sgPad2(d.getHours()) + ':' + sgPad2(d.getMinutes()) + ':' + sgPad2(d.getSeconds());
}
function sgStampTxt(iso){
  const d = new Date(iso || Date.now());
  const t = isNaN(d) ? new Date() : d;
  return t.getFullYear() + sgPad2(t.getMonth() + 1) + sgPad2(t.getDate()) + '_' +
    sgPad2(t.getHours()) + sgPad2(t.getMinutes()) + sgPad2(t.getSeconds());
}
/* 쉼터 심볼(상단 연꽃 마크와 같은 모양)을 캔버스에 그립니다 */
function sgDrawMark(ctx, x, y, size){
  const k = size / 40;
  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.arc(20, 20, 19, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(200,155,75,.65)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = 'rgba(76,107,83,.78)';
  ctx.beginPath(); ctx.ellipse(13.2, 24.4, 4.1, 9, -40 * Math.PI / 180, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(26.8, 24.4, 4.1, 9, 40 * Math.PI / 180, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#C4765C';
  ctx.beginPath(); ctx.ellipse(20, 21.6, 4.6, 10.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,155,75,.92)';
  ctx.beginPath(); ctx.arc(20, 29.6, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
/* 사경 표시용 배치: 쓸 때는 글자만 순서대로(기존 sgChars 그대로) 쓰되,
   '쓴 것 보기'·저장 이미지에서는 원문의 띄어쓰기·줄바꿈을 반영해 가로 10칸으로 배치합니다.
   entries에 있는 글자 칸을 채우고, 공백·줄 끝 남은 자리도 빈칸(space)으로 채워
   매 행이 정확히 cols(10)칸이 되게 합니다. 줄바꿈은 새 행으로 둡니다. */
function sgBuildDisplayRows(sutra, lang, nk, entries, cols){
  cols = cols || 10;
  const rows = [];
  let row = [];
  const flush = () => {
    while (row.length && row[row.length - 1].t === 'space') row.pop();
    if (row.length) { while (row.length < cols) row.push({ t:'space' }); rows.push(row); }
    row = [];
  };
  const pushSpace = () => {
    if (!row.length) return;                       /* 줄 맨 앞 공백은 건너뜀 */
    if (row[row.length - 1].t === 'space') return; /* 연속 공백은 1칸 */
    if (row.length >= cols) return;                /* 줄 끝 공백은 건너뜀 */
    row.push({ t:'space' });
  };
  const entryMap = new Map();
  (entries || []).forEach(e => { if (e) entryMap.set(Number(e[0]), e[1] || []); });
  const chs = sgChapters(sutra, lang, nk);
  let base = 0;
  chs.forEach((c, ci) => {
    let local = 0, had = false;
    const text = String((c && c.text) || '').replace(/\r\n?/g, '\n');
    Array.from(text).forEach(ch => {
      if (ch === '\n') { flush(); return; }
      if (/\s/.test(ch)) { pushSpace(); return; }
      if (!/[가-힣㐀-䶿一-鿿]/.test(ch)) return; /* sgChars와 같은 대상 글자만 */
      const idx = base + local;
      local++;
      if (!entryMap.has(idx)) return;
      if (row.length >= cols) flush();
      row.push({ t:'char', idx, ch, st:entryMap.get(idx) });
      had = true;
    });
    base += local;
    if (had && ci < chs.length - 1) flush(); /* 장이 바뀌면 새 줄로 */
  });
  flush();
  return rows;
}
function sgMakeImage(sutra, lang, strokesMap, savedAt, opt){
  opt = opt || {};
  const entries = opt.entries || sgWrittenEntries(strokesMap);
  if (!entries.length) return null;
  const chars = sgFlatChars(sutra, lang, opt.nk);
  const n = entries.length;
  const writtenN = opt.written != null ? opt.written : n;
  const totalN = opt.total != null ? opt.total : chars.length;
  const cols = 10;
  const rowsData = sgBuildDisplayRows(sutra, lang, opt.nk, entries, cols);
  const rows = Math.max(1, rowsData.length);
  const pad = 56, headH = 150, footH = 96;
  /* 가로 10칸: 폭은 칸 124px(약 1240px)까지 또렷하게, 장이 길면 모바일
     캔버스 높이·면적 한도를 넘지 않도록 칸 크기를 줄여 맞춥니다. */
  let cell = Math.max(24, Math.min(124, Math.floor((12000 - headH - footH) / rows)));
  while (cell > 24 && (pad * 2 + cols * cell) * (headH + rows * cell + footH) > 14000000) cell--;
  const cv = document.createElement('canvas');
  cv.width = pad * 2 + cols * cell;
  cv.height = headH + rows * cell + footH;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#faf6ed'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = 'rgba(160,125,70,.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, cv.width - 36, cv.height - 36);
  ctx.fillStyle = '#33302a'; ctx.textAlign = 'center';
  const titleTxt = opt.title || ('사경 · ' + sgTitleOf(sutra, lang, opt.nk));
  let titlePx = 46;
  ctx.font = '700 ' + titlePx + 'px serif';
  while (titlePx > 20 && ctx.measureText(titleTxt).width > cv.width - 64) { titlePx -= 2; ctx.font = '700 ' + titlePx + 'px serif'; }
  ctx.fillText(titleTxt, cv.width / 2, 78);
  const subTxt = sgDateTxt(savedAt || new Date().toISOString()) + ' · 쓴 글자 ' + writtenN.toLocaleString('ko-KR') + '자 / ' + (opt.totalLabel || '전체') + ' ' + totalN.toLocaleString('ko-KR') + '자';
  let subPx = 26;
  ctx.font = subPx + 'px sans-serif'; ctx.fillStyle = '#7a7264';
  while (subPx > 14 && ctx.measureText(subTxt).width > cv.width - 64) { subPx -= 1; ctx.font = subPx + 'px sans-serif'; }
  ctx.fillText(subTxt, cv.width / 2, 122);
  rowsData.forEach((rowData, r) => {
    rowData.forEach((slot, c) => {
      const x = pad + c * cell, y = headH + r * cell;
      ctx.strokeStyle = 'rgba(150,125,85,.28)'; ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cell, cell);
      if (slot.t !== 'char') return; /* 공백 칸은 사각 테두리만: 십자선·가이드 글자·획 없음 */
      ctx.beginPath();
      ctx.moveTo(x + cell / 2, y); ctx.lineTo(x + cell / 2, y + cell);
      ctx.moveTo(x, y + cell / 2); ctx.lineTo(x + cell, y + cell / 2);
      ctx.strokeStyle = 'rgba(196,118,92,.18)'; ctx.stroke();
      const ch = slot.ch || chars[slot.idx] || '';
      if (ch) {
        ctx.fillStyle = 'rgba(76,107,83,.14)';
        ctx.font = Math.floor(cell * 0.78) + 'px serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, x + cell / 2, y + cell / 2 + 2);
        ctx.textBaseline = 'alphabetic';
      }
      ctx.lineWidth = Math.max(3, cell * 0.045);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      (slot.st || []).forEach(st => {
        const pts = sgStrokePts(st);
        if (!pts.length) return;
        ctx.strokeStyle = sgStrokeColor(st, 'paper');
        ctx.beginPath();
        pts.forEach((p, j) => {
          const px = x + p[0] * cell, py = y + p[1] * cell;
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        if (pts.length === 1) ctx.lineTo(x + pts[0][0] * cell + 0.1, y + pts[0][1] * cell + 0.1);
        ctx.stroke();
      });
    });
  });
  /* 하단 가운데 심볼 + 마음쉼터 */
  const footY = headH + rows * cell + 22;
  ctx.font = '700 34px serif'; ctx.fillStyle = '#4c6b53'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const label = '마음쉼터';
  const labelW = ctx.measureText(label).width;
  const markSize = 46, gap = 12;
  const startX = (cv.width - (markSize + gap + labelW)) / 2;
  sgDrawMark(ctx, startX, footY, markSize);
  ctx.fillText(label, startX + markSize + gap, footY + markSize / 2 + 1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  return cv;
}
/* ZIP 묶음: 외부 라이브러리 없이 직접 만듭니다. PNG는 이미 압축돼 있어
   다시 압축하지 않고 담기만 합니다(저장 방식). */
const SG_CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function sgCrc32(bytes){
  let c = -1;
  for (let i = 0; i < bytes.length; i++) c = (c >>> 8) ^ SG_CRC_TABLE[(c ^ bytes[i]) & 0xFF];
  return (c ^ -1) >>> 0;
}
function sgZipStore(files, date){
  const enc = new TextEncoder();
  const d = date && !isNaN(date) ? date : new Date();
  const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
  const dosDate = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const chunks = [], central = [];
  let offset = 0;
  files.forEach(f => {
    const nameBytes = enc.encode(f.name);
    const crc = sgCrc32(f.data);
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true);
    head.setUint16(4, 20, true);            /* 필요한 버전 */
    head.setUint16(6, 0x0800, true);        /* 파일이름 UTF-8 */
    head.setUint16(8, 0, true);             /* 저장(무압축) */
    head.setUint16(10, dosTime, true);
    head.setUint16(12, dosDate, true);
    head.setUint32(14, crc, true);
    head.setUint32(18, f.data.length, true);
    head.setUint32(22, f.data.length, true);
    head.setUint16(26, nameBytes.length, true);
    head.setUint16(28, 0, true);
    chunks.push(new Uint8Array(head.buffer), nameBytes, f.data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, dosTime, true);
    cen.setUint16(14, dosDate, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, f.data.length, true);
    cen.setUint32(24, f.data.length, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);
    offset += 30 + nameBytes.length + f.data.length;
  });
  const cenSize = central.reduce((a, c) => a + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cenSize, true);
  end.setUint32(16, offset, true);
  return new Blob(chunks.concat(central, [new Uint8Array(end.buffer)]), { type:'application/zip' });
}
function sgCanvasPngBytes(cv){
  return new Promise(resolve => {
    const fromDataUrl = () => {
      const b64 = cv.toDataURL('image/png').split(',')[1] || '';
      const bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      resolve(bytes);
    };
    if (!cv.toBlob) { fromDataUrl(); return; }
    cv.toBlob(b => {
      if (!b) { fromDataUrl(); return; }
      b.arrayBuffer().then(buf => resolve(new Uint8Array(buf)), fromDataUrl);
    }, 'image/png');
  });
}
function sgSaveBlob(blob, name){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function sgDownloadImage(sutra, lang, strokesMap, savedAt, nk){
  if (!sgWrittenEntries(strokesMap).length) { alert('아직 쓴 글자가 없습니다.'); return; }
  const stamp = sgStampTxt(savedAt);
  if (sutra !== 'diamond') {
    /* 반야심경·니까야·쉬는 글은 지금처럼 PNG 한 장 */
    const cv = sgMakeImage(sutra, lang, strokesMap, savedAt, { nk });
    if (!cv) { alert('아직 쓴 글자가 없습니다.'); return; }
    sgSaveBlob(new Blob([await sgCanvasPngBytes(cv)], { type:'image/png' }), '사경_' + stamp + '.png');
    return;
  }
  /* 금강경은 쓴 장만 장별 PNG로 내려줍니다. 1장이면 PNG 한 장,
     2장 이상이면 ZIP 하나로 묶습니다. 안 쓴 장은 제외합니다. */
  const chs = sgChapters(sutra, lang);
  const files = [];
  let start = 0;
  for (let i = 0; i < chs.length; i++) {
    const len = sgChars(chs[i].text).length;
    const entries = [], written = { n:0 };
    for (let j = 0; j < len; j++) {
      const st = (strokesMap || {})[start + j] || [];
      if (st.length) written.n++;
      entries.push([start + j, st]);
    }
    if (!written.n) { start += len; continue; }
    const cv = sgMakeImage(sutra, lang, strokesMap, savedAt, {
      entries: entries,
      written: written.n,
      total: len,
      totalLabel: '이 장',
      title: '사경 · ' + sgTitleOf(sutra, lang) + ' · ' + chs[i].name
    });
    if (cv) {
      files.push({
        name: '사경_' + stamp + '_' + sgPad2(i + 1) + '_' + chs[i].name.replace(/\s+/g, '') + '.png',
        data: await sgCanvasPngBytes(cv)
      });
    }
    start += len;
  }
  if (!files.length) { alert('아직 쓴 글자가 없습니다.'); return; }
  if (files.length === 1) {
    sgSaveBlob(new Blob([files[0].data], { type:'image/png' }), files[0].name);
    return;
  }
  const when = savedAt ? new Date(savedAt) : new Date();
  sgSaveBlob(sgZipStore(files, when), '사경_' + stamp + '.zip');
}
const sgThumbCache = new Map();
function sgThumbUrl(cv){
  if (!cv) return '';
  const tw = 480, th = Math.max(1, Math.round(cv.height * tw / cv.width));
  const t = document.createElement('canvas'); t.width = tw; t.height = th;
  const tctx = t.getContext('2d');
  tctx.imageSmoothingEnabled = true; tctx.imageSmoothingQuality = 'high';
  tctx.drawImage(cv, 0, 0, tw, th);
  return t.toDataURL('image/jpeg', 0.82);
}
let sgSwipeCoachTm = null, sgSwipeCoachRmTm = null;
function sgHideSwipeCoach(now){
  const coach = $('#sgSwipeCoach'); if (!coach) return;
  clearTimeout(sgSwipeCoachTm); clearTimeout(sgSwipeCoachRmTm);
  coach.classList.remove('is-show');
  if (now) coach.hidden = true;
  else sgSwipeCoachRmTm = setTimeout(() => { coach.hidden = true; }, 480);
}

let sgZoom = { scale:1, x:0, y:0 };
function sgZoomApply(){ const img = document.querySelector('#sgPreviewImg'); if (img) { img.style.transition = 'none'; img.style.transform = 'translate3d(' + sgZoom.x + 'px,' + sgZoom.y + 'px,0) scale(' + sgZoom.scale + ')'; } const m = document.querySelector('#sgPreviewModal'); if (m) m.classList.toggle('is-zoomed', sgZoom.scale > 1); }
function sgZoomReset(){ sgZoom = { scale:1, x:0, y:0 }; sgZoomApply(); }
function sgInitZoom(){
  const img = document.querySelector('.sg-modal-box'); if (!img || img.dataset.zoomInit) return;
  img.dataset.zoomInit = '1';
  let mode = '', startDist = 0, startScale = 1, sx = 0, sy = 0, ox = 0, oy = 0, lastTap = 0;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  img.addEventListener('touchstart', e => {
    if (e.target.closest('button')) { mode = ''; return; }
    if (e.touches.length === 2) { mode = 'pinch'; startDist = dist(e.touches); startScale = sgZoom.scale; }
    else if (e.touches.length === 1) {
      mode = 'pan'; sx = e.touches[0].clientX; sy = e.touches[0].clientY; ox = sgZoom.x; oy = sgZoom.y;
      const now = Date.now();
      if (now - lastTap < 300) { if (sgZoom.scale > 1) sgZoomReset(); else { sgZoom.scale = 2; sgZoomApply(); }
        const block = ev => { ev.stopPropagation(); ev.preventDefault(); };
        document.addEventListener('click', block, { capture:true, once:true });
        setTimeout(() => document.removeEventListener('click', block, { capture:true }), 500); }
      lastTap = now;
    }
  }, { passive:true });
  img.addEventListener('touchmove', e => {
    if (e.target.closest('button')) return;
    if (mode === 'pinch' && e.touches.length === 2) {
      e.preventDefault();
      sgZoom.scale = Math.min(4, Math.max(1, startScale * dist(e.touches) / (startDist || 1)));
      if (sgZoom.scale === 1) { sgZoom.x = 0; sgZoom.y = 0; }
      sgZoomApply();
    } else if (mode === 'pan' && e.touches.length === 1 && sgZoom.scale > 1) {
      e.preventDefault();
      sgZoom.x = ox + e.touches[0].clientX - sx;
      sgZoom.y = oy + e.touches[0].clientY - sy;
      sgZoomApply();
    }
  }, { passive:false });
  img.addEventListener('touchend', () => { mode = ''; if (sgZoom.scale <= 1) sgZoomReset(); }, { passive:true });
}

function sgOpenPreview(item, knownList){
  sgInitZoom(); sgZoomReset();
  /* item이 있으면 보관본(내려받기·지우기 가능), 없으면 지금 쓴 것 보기만 */
  const modal = $('#sgPreviewModal'); if (!modal) return;
  const sutra = item ? item.sutra : sgState.sutra;
  const lang = item ? item.lang : sgState.lang;
  const strokes = item ? item.strokes : sgState.strokes[sgKey()];
  const nk = sgCustomSlot(sutra) ? (item && item.nk ? item.nk : sgLoadNk(sutra)) : null;
  const cv = sgMakeImage(sutra, lang, strokes, item ? item.savedAt : undefined, { nk });
  if (!cv) { alert('아직 쓴 글자가 없습니다.'); return; }
  sgPreviewItem = item || null;
  const savedList = item ? (knownList || sgLoadSaved()) : [];
  const savedIdx = item ? savedList.findIndex(x => x.id === item.id) : -1;
  $('#sgPreviewTitle').textContent = sgTitleOf(sutra, lang, nk) + (item ? ' · ' + sgDateTxt(item.savedAt) + (savedIdx >= 0 ? ' · ' + (savedIdx + 1) + '/' + savedList.length : '') : ' · 쓴 것');
  const img = $('#sgPreviewImg');
  img.alt = sgTitleOf(sutra, lang, nk) + ' 사경';
  img.style.transition = '';
  img.style.transform = '';
  $('#sgPreviewResume').hidden = !item;
  $('#sgPreviewDl').hidden = !item;
  $('#sgPreviewDel').hidden = !item;
  const writeBtn = $('#sgPreviewWrite'); if (writeBtn) writeBtn.hidden = true;
  const likeBtn = $('#sgPreviewLike'); if (likeBtn) likeBtn.hidden = true;
  sgPublicItem = null;
  const pubBtn = $('#sgPreviewPub');
  if (pubBtn) { pubBtn.hidden = !item; pubBtn.textContent = item && item.publicId ? '공개안함' : '공개하기'; }
  document.querySelector('.sg-modal-btns').style.gridTemplateColumns = item ? 'repeat(3,1fr)' : '1fr';
  const wasHidden = modal.hidden;
  modal.hidden = false;
  /* 니까야 좌우 알림을 창 안에 맞게 작게 띄웁니다. 처음 열 때만 보이고,
     슬라이딩으로 편을 넘길 때는 반복하지 않습니다. */
  const coach = $('#sgSwipeCoach');
  if (coach) {
    clearTimeout(sgSwipeCoachTm); clearTimeout(sgSwipeCoachRmTm);
    let sgCoachOk = false;
    try {
      sgCoachOk = wasHidden && item && savedList.length > 1
        && !localStorage.getItem('shimteo.sagyeong.coach.moved')
        && localStorage.getItem('shimteo.sagyeong.coach.day') !== todayKey();
      if (sgCoachOk) localStorage.setItem('shimteo.sagyeong.coach.day', todayKey());
    } catch(e){ sgCoachOk = false; }
    if (sgCoachOk) {
      coach.hidden = false;
      coach.onclick = () => sgHideSwipeCoach();
      requestAnimationFrame(() => coach.classList.add('is-show'));
      sgSwipeCoachTm = setTimeout(sgHideSwipeCoach, 5000);
    } else if (!wasHidden) {
      sgHideSwipeCoach();
    }
  }
  const scrollEl = modal.querySelector('.sg-modal-scroll');
  if (scrollEl) scrollEl.scrollTop = 0;
  /* 큰 PNG를 toDataURL로 동기 인코딩하면 슬라이딩 직후 메인 스레드가
     막혀 버튼 첫 누름이 먹히지 않습니다. 비동기 toBlob으로 넘기고,
     그 사이 다른 편으로 넘기거나 닫으면 늦게 온 그림은 버립니다. */
  const req = ++sgPreviewReq;
  const applySrc = src => {
    if (req !== sgPreviewReq || modal.hidden) { if (src && src.indexOf('blob:') === 0) URL.revokeObjectURL(src); return; }
    const prevUrl = sgPreviewUrl;
    sgPreviewUrl = (src && src.indexOf('blob:') === 0) ? src : '';
    img.src = src;
    if (scrollEl) scrollEl.scrollTop = 0;
    if (prevUrl && prevUrl !== sgPreviewUrl) URL.revokeObjectURL(prevUrl);
  };
  if (cv.toBlob) {
    cv.toBlob(blob => {
      if (blob) applySrc(URL.createObjectURL(blob));
      else applySrc(cv.toDataURL('image/png'));
    }, 'image/png');
  } else {
    applySrc(cv.toDataURL('image/png'));
  }
}
function sgClosePreview(){
  sgPreviewReq++; /* 인코딩 중인 그림이 닫힌 뒤 되살아나지 않게 */
  const modal = $('#sgPreviewModal');
  if (modal) modal.hidden = true;
  sgHideSwipeCoach(true);
  sgPreviewItem = null;
}
function sgPreviewStep(dir){
  /* 저장본 크게 보기에서 좌우 슬라이딩: 왼쪽으로 밀면 다음 편, 오른쪽으로 밀면 이전 편 */
  if (!sgPreviewItem) return;
  const list = sgLoadSaved();
  const idx = list.findIndex(x => x.id === sgPreviewItem.id);
  if (idx < 0) return;
  const next = idx + dir;
  if (next < 0) { if (typeof toast === 'function') toast('처음 사경입니다'); return; }
  if (next >= list.length) { if (typeof toast === 'function') toast('마지막 사경입니다'); return; }
  try { localStorage.setItem('shimteo.sagyeong.coach.moved', '1'); } catch(e){}
  sgHideSwipeCoach(true);
  sgOpenPreview(list[next], list);
}

/* ---------- 사경 공개(함께 보는 사경) ---------- */
let sgPublicDocs = [];
let sgPublicPage = 0;

function sgEmbedMeta(dataUrl, meta){
  try {
    const b64 = dataUrl.split(',')[1]; const bin = atob(b64);
    const payload = 'SGMETA1:' + btoa(unescape(encodeURIComponent(JSON.stringify(meta))));
    const bytes = new Uint8Array(bin.length + 4 + payload.length);
    bytes[0] = 0xFF; bytes[1] = 0xD8; bytes[2] = 0xFF; bytes[3] = 0xFE;
    const len = payload.length + 2;
    if (len > 65535) return dataUrl;
    // COM segment inserted after SOI; length bytes placed in payload area shift
    const out = new Uint8Array(bin.length + 2 + len);
    out[0]=0xFF; out[1]=0xD8; out[2]=0xFF; out[3]=0xFE; out[4]=(len>>8)&255; out[5]=len&255;
    for (let i=0;i<payload.length;i++) out[6+i]=payload.charCodeAt(i);
    for (let i=2;i<bin.length;i++) out[4+len+i-2]=bin.charCodeAt(i);
    let s=''; const CH=8192;
    for (let i=0;i<out.length;i+=CH) s += String.fromCharCode.apply(null, out.subarray(i,i+CH));
    return 'data:image/jpeg;base64,' + btoa(s);
  } catch(e){ return dataUrl; }
}
function sgExtractMeta(dataUrl){
  try {
    const bin = atob(String(dataUrl||'').split(',')[1] || '');
    if (bin.charCodeAt(0)!==0xFF || bin.charCodeAt(1)!==0xD8 || bin.charCodeAt(2)!==0xFF || bin.charCodeAt(3)!==0xFE) return null;
    const len = (bin.charCodeAt(4)<<8) | bin.charCodeAt(5);
    const payload = bin.slice(6, 4+len);
    if (payload.indexOf('SGMETA1:') !== 0) return null;
    return JSON.parse(decodeURIComponent(escape(atob(payload.slice(8)))));
  } catch(e){ return null; }
}

function sgPublicImg(item){
  const cv = sgMakeImage(item.sutra, item.lang, item.strokes, item.savedAt, { nk: item.nk });
  if (!cv) return '';
  for (const w of [480, 360]) {
    const h = Math.max(1, Math.round(cv.height * w / cv.width));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.fillStyle = '#faf6ed'; x.fillRect(0,0,w,h); x.drawImage(cv,0,0,w,h);
    let url = c.toDataURL('image/jpeg', 0.82);
    if ((item.sutra === 'nikaya' || item.sutra === 'post') && item.nk && item.nk.text) {
      url = sgEmbedMeta(url, { slot: (item.nk.src === 'post' ? 'post' : item.sutra), title: item.nk.title || '', sub: item.nk.sub || '', text: item.nk.text });
    }
    if (url && url.length < 700000) return url;
  }
  return '';
}
async function sgLoadPublic(){
  const wrap = $('#sgPublicWrap'), listEl = $('#sgPublicList');
  if (!wrap || !listEl) return;
  try {
    const f = await ctx.readyFirebase(); if (!f) return;
    const q = f.query(f.collection(f.db, 'sagyeong_public'), f.orderBy('createdAt','desc'), f.limit(30));
    const snap = await f.getDocs(q);
    sgPublicDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e){ sgPublicDocs = []; }
  sgRenderPublic(); sgRenderSaved();
}

function sgApplyPublicFold(){
  let folded = false;
  try { folded = localStorage.getItem('shimteo.sagyeong.publicFold') === '1'; } catch(e){}
  const body = $('#sgPublicBody'), btn = $('#sgPublicFold');
  if (body) body.hidden = folded;
  if (btn) { btn.textContent = folded ? '펴기' : '접기'; btn.setAttribute('aria-expanded', folded ? 'false' : 'true'); }
}

function sgRenderPublic(){
  const wrap = $('#sgPublicWrap'), listEl = $('#sgPublicList');
  if (!wrap || !listEl) return;
  wrap.hidden = !sgPublicDocs.length;
  listEl.innerHTML = '';
  const pages = Math.max(1, Math.ceil(sgPublicDocs.length / 9));
  if (sgPublicPage >= pages) sgPublicPage = pages - 1;
  if (sgPublicPage < 0) sgPublicPage = 0;
  paintPager($('#sgPublicPager'), sgPublicPage, pages,
    () => { sgPublicPage--; sgRenderPublic(); slideDir($('#sgPublicList'), -1); },
    () => { sgPublicPage++; sgRenderPublic(); slideDir($('#sgPublicList'), 1); }, false, 'sgPublic');
  bindSwipePage(listEl,
    () => { if (sgPublicPage > 0){ sgPublicPage--; sgRenderPublic(); slideDir($('#sgPublicList'), -1); } },
    () => { if (sgPublicPage < pages - 1){ sgPublicPage++; sgRenderPublic(); slideDir($('#sgPublicList'), 1); } }, 'sgPublic');
  sgPublicDocs.slice(sgPublicPage * 9, sgPublicPage * 9 + 9).forEach(d => {
    const tile = document.createElement('div'); tile.className = 'sg-public-tile';
    const img = document.createElement('img'); img.src = d.img || ''; img.alt = (d.title || '사경') + ' 공개 사경'; img.loading = 'lazy';
    img.addEventListener('click', () => sgOpenPublic(d));
    const b = document.createElement('b'); b.textContent = d.title || '사경';
    const liked = !!(ctx.getUid() && Array.isArray(d.likedBy) && d.likedBy.includes(ctx.getUid()));
    const btn = document.createElement('span'); btn.className = 'sg-like-badge' + (liked ? ' is-liked' : '');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.3 3.5 6.4 5.7 4.5 8.2 4.5c1.6 0 3 .8 3.8 2.1.8-1.3 2.2-2.1 3.8-2.1 2.5 0 4.7 1.9 4.7 4.8 0 3.9-3.5 7.2-8.5 11.2Z"/></svg><span>' + (d.likes || 0) + '</span>';
    tile.append(img, b, btn);
    listEl.appendChild(tile);
  });
  requestAnimationFrame(sgSavedMarquee);
  sgApplyPublicFold();
}
async function sgToggleLike(d, btn){
  if (!ctx.getUid()) { try { await ctx.readyForWrite(); } catch(e){} }
  if (!ctx.getUid()) return;
  const liked = Array.isArray(d.likedBy) && d.likedBy.includes(ctx.getUid());
  const prevLikedBy = (d.likedBy || []).slice(), prevLikes = d.likes || 0;
  d.likedBy = liked ? d.likedBy.filter(u => u !== ctx.getUid()) : [...(d.likedBy || []), ctx.getUid()];
  d.likes = Math.max(0, prevLikes + (liked ? -1 : 1));
  sgRenderPublic(); sgSyncPreviewLike();
  try {
    const f = await ctx.readyForWrite(); if (!f || !ctx.getUid()) throw new Error('no auth');
    await f.updateDoc(f.doc(f.db, 'sagyeong_public', d.id), {
      likedBy: liked ? f.arrayRemove(ctx.getUid()) : f.arrayUnion(ctx.getUid()),
      likes: f.increment(liked ? -1 : 1)
    });
  } catch(e){
    d.likedBy = prevLikedBy; d.likes = prevLikes;
    sgRenderPublic(); sgSyncPreviewLike();
    if (typeof toast === 'function') toast('좋아요를 남기지 못했어요');
  }
}
async function sgTogglePublish(){
  const item = sgPreviewItem; if (!item) return;
  const btn = $('#sgPreviewPub');
  try {
    const f = await ctx.readyForWrite();
    if (!f || !ctx.getUid()) { alert('연결이 되지 않아 공개할 수 없어요. 잠시 뒤 다시 해 주세요.'); return; }
    if (btn) btn.disabled = true;
    if (item.publicId) {
      const pubDoc = sgPublicDocs.find(x => x.id === item.publicId);
      if (pubDoc && (pubDoc.likes || 0) > 0 && !confirm('공개해제하면 받은 좋아요 ' + pubDoc.likes + '개도 함께 사라집니다. 공개해제할까요?')) { if (btn) btn.disabled = false; return; }
      const delId = item.publicId;
      const list = sgLoadSaved(); const it = list.find(x => x.id === item.id);
      if (it) { delete it.publicId; sgStoreSaved(list); }
      delete item.publicId;
      sgPublicDocs = sgPublicDocs.filter(x => x.id !== delId);
      if (btn) btn.textContent = '공개하기';
      sgRenderPublic(); sgRenderSaved();
      if (typeof toast === 'function') toast('공개하지 않기로 했어요');
      f.deleteDoc(f.doc(f.db, 'sagyeong_public', delId)).catch(() => { if (typeof toast === 'function') toast('공개해제가 서버에 닿지 않았어요'); sgLoadPublic(); });
    } else {
      const img = sgPublicImg(item);
      if (!img) { alert('그림이 너무 커 공개할 수 없어요.'); return; }
      const title = sgTitleOf(item.sutra, item.lang, item.nk);
      const list = sgLoadSaved(); const it = list.find(x => x.id === item.id);
      const linkedIds = new Set(list.map(x => x.publicId).filter(Boolean));
      const candidates = sgPublicDocs.filter(x => x.uid === ctx.getUid() && x.title === title && !linkedIds.has(x.id));
      const relink = candidates.length === 1 ? candidates[0] : null;
      const id = relink ? relink.id : ctx.getUid() + '_' + item.id;
      if (it) { it.publicId = id; sgStoreSaved(list); }
      item.publicId = id;
      sgPublicDocs = [{ id, uid: ctx.getUid(), title, img, likes: relink ? (relink.likes || 0) : 0, likedBy: relink ? (relink.likedBy || []) : [] }, ...sgPublicDocs.filter(x => x.id !== id)];
      sgPublicPage = 0;
      if (btn) btn.textContent = '공개안함';
      sgRenderPublic(); sgRenderSaved();
      if (typeof toast === 'function') toast('공개했어요. 아래 함께 보는 사경에서 볼 수 있어요');
      if (relink) {
        f.updateDoc(f.doc(f.db, 'sagyeong_public', id), { img, title })
          .catch(() => { if (typeof toast === 'function') toast('공개가 서버에 닿지 않았어요'); sgLoadPublic(); });
      } else {
        f.setDoc(f.doc(f.db, 'sagyeong_public', id), {
          uid: ctx.getUid(), title, img, likes: 0, likedBy: [], createdAt: f.serverTimestamp()
        }).catch(() => { if (typeof toast === 'function') toast('공개가 서버에 닿지 않았어요'); sgLoadPublic(); });
      }
    }
  } catch(e){
    alert('공개 설정을 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.');
  } finally { if (btn) btn.disabled = false; }
}


let sgPublicItem = null;
function sgOpenPublic(d){
  const modal = $('#sgPreviewModal'); if (!modal) return;
  sgPreviewItem = null; sgPublicItem = d;
  $('#sgPreviewTitle').textContent = d.title || '사경';
  sgInitZoom(); sgZoomReset();
  const img = $('#sgPreviewImg'); img.src = d.img || ''; img.alt = (d.title || '사경') + ' 공개 사경';
  img.style.transition = ''; img.style.transform = '';
  ['sgPreviewResume','sgPreviewPub','sgPreviewDl','sgPreviewDel'].forEach(id => { const el = $('#'+id); if (el) el.hidden = true; });
  const w = $('#sgPreviewWrite'); if (w) { w.hidden = false; w.textContent = (ctx.getUid() && d.uid === ctx.getUid()) ? '공개해제' : '나도 이 사경 쓰기'; }
  const lk = $('#sgPreviewLike');
  if (lk) { lk.hidden = false; sgSyncPreviewLike(); }
  document.querySelector('.sg-modal-btns').style.gridTemplateColumns = '1.4fr .8fr .8fr';
  const coach = $('#sgSwipeCoach'); if (coach) coach.hidden = true;
  modal.hidden = false;
  const sc = modal.querySelector('.sg-modal-scroll'); if (sc) sc.scrollTop = 0;
}

function sgSyncPreviewLike(){
  const lk = $('#sgPreviewLike'), d = sgPublicItem;
  if (!lk || !d) return;
  const liked = !!(ctx.getUid() && Array.isArray(d.likedBy) && d.likedBy.includes(ctx.getUid()));
  lk.setAttribute('aria-pressed', liked ? 'true' : 'false');
  lk.setAttribute('aria-label', '좋아요');
  lk.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.3 3.5 6.4 5.7 4.5 8.2 4.5c1.6 0 3 .8 3.8 2.1.8-1.3 2.2-2.1 3.8-2.1 2.5 0 4.7 1.9 4.7 4.8 0 3.9-3.5 7.2-8.5 11.2Z"/></svg><span>좋아요 ' + (d.likes || 0) + '</span>';
}

async function sgWritePublic(){
  const d = sgPublicItem; if (!d) return;
  if (ctx.getUid() && d.uid === ctx.getUid()) {
    if ((d.likes || 0) > 0 && !confirm('공개해제하면 받은 좋아요 ' + d.likes + '개도 함께 사라집니다. 공개해제할까요?')) return;
    try {
      const f = await ctx.readyForWrite(); if (!f || !ctx.getUid()) return;
      const delId2 = d.id;
      sgPublicDocs = sgPublicDocs.filter(x => x.id !== d.id);
      f.deleteDoc(f.doc(f.db, 'sagyeong_public', delId2)).catch(() => sgLoadPublic());
      const list = sgLoadSaved();
      list.forEach(it => { if (it.publicId === d.id) delete it.publicId; });
      sgStoreSaved(list);
      sgClosePreview(); sgRenderPublic(); sgRenderSaved();
      if (typeof toast === 'function') toast('공개해제했어요');
    } catch(e){ if (typeof toast === 'function') toast('공개해제하지 못했어요'); }
    return;
  }
  const t = String(d.title || '');
  let sutra = null, lang = 'hangul';
  if (t.indexOf('반야심경') === 0) sutra = 'heart';
  else if (t.indexOf('금강경') === 0) sutra = 'diamond';
  if (t.indexOf('한문본') >= 0) lang = 'hanja';
  if (!sutra) {
    const meta = sgExtractMeta(d.img);
    if (meta && meta.text && (meta.slot === 'nikaya' || meta.slot === 'post')) {
      sgClosePreview();
      sgOpenCustom(meta.slot, meta.text, meta.title, meta.sub);
      sgScrollToMenu();
      if (typeof toast === 'function') toast(meta.slot === 'post' ? '쉬는 글을 가져왔어요' : '니까야 글을 가져왔어요');
      return;
    }
    if (typeof toast === 'function') toast('이 사경은 글 정보를 알 수 없어 바로 쓸 수 없어요'); return;
  }
  sgClosePreview();
  sgSwitch(sutra, lang);
  sgScrollToMenu();
  if (typeof toast === 'function') toast((sutra === 'heart' ? '반야심경' : '금강경') + ' ' + (lang === 'hanja' ? '한문본' : '한글본') + '은 기본으로 들어가 있어요');
}

function sgRenderSaved(){
  const wrap = $('#sgSavedWrap'), listEl = $('#sgSavedList');
  if (!wrap || !listEl) return;
  const list = sgLoadSaved();
  wrap.hidden = !list.length;
  listEl.innerHTML = '';
  const shown = Math.min(Math.max(SG_SAVED_PAGE, sgSavedShown), list.length);
  list.slice(0, shown).forEach(item => {
    const total = sgFlatChars(item.sutra, item.lang, item.nk).length;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'sg-saved-tile' + (item.publicId ? ' is-public' : '');
    tile.setAttribute('aria-label', sgTitleOf(item.sutra, item.lang, item.nk) + ' ' + sgDateTxt(item.savedAt) + ' ' + (item.written || 0) + '자 쓴 사경 크게 보기');
    const img = document.createElement('img');
    img.alt = '';
    const _tk = item.id + '|' + item.savedAt + '|' + (item.written || 0);
    if (!sgThumbCache.has(_tk)) sgThumbCache.set(_tk, sgThumbUrl(sgMakeImage(item.sutra, item.lang, item.strokes, item.savedAt, { nk: item.nk })));
    img.src = sgThumbCache.get(_tk);
    const b = document.createElement('b');
    const isPost = item.sutra === 'post' || (item.sutra === 'nikaya' && item.nk && item.nk.src === 'post');
    if (isPost) b.textContent = sgNkTitleOf(item.nk, 'post');
    else if (item.sutra === 'nikaya') b.textContent = item.nk ? sgNkTitleOf(item.nk, 'nikaya') : '니까야';
    else b.textContent = (item.sutra === 'heart' ? '반야심경' : '금강경') + '·' + (item.lang === 'hanja' ? '한문' : '한글');
    const span = document.createElement('span');
    const sd = new Date(item.savedAt);
    const dateShort = isNaN(sd) ? '' : (sd.getFullYear() === new Date().getFullYear() ? '' : String(sd.getFullYear()).slice(2) + '/') + (sd.getMonth() + 1) + '/' + sd.getDate() + ' ' + sgPad2(sd.getHours()) + ':' + sgPad2(sd.getMinutes());
    const written = item.written || 0;
    span.textContent = dateShort + ' · ' + (total && written >= total ? '다 썼어요' : written.toLocaleString('ko-KR') + '자');
    tile.append(img, b, span);
    const pubDoc = item.publicId ? sgPublicDocs.find(d => d.id === item.publicId) : null;
    if (pubDoc && (pubDoc.likes || 0) > 0) {
      const hb = document.createElement('span'); hb.className = 'sg-like-badge is-liked';
      hb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.3 3.5 6.4 5.7 4.5 8.2 4.5c1.6 0 3 .8 3.8 2.1.8-1.3 2.2-2.1 3.8-2.1 2.5 0 4.7 1.9 4.7 4.8 0 3.9-3.5 7.2-8.5 11.2Z"/></svg><span>' + pubDoc.likes + '</span>';
      tile.appendChild(hb);
    }
    tile.addEventListener('click', () => sgOpenPreview(item));
    listEl.appendChild(tile);
  });
  const moreBtn = $('#sgSavedMoreBtn');
  if (moreBtn) {
    moreBtn.hidden = shown >= list.length;
    moreBtn.textContent = '더 보기 (' + (list.length - shown) + '개 더)';
  }
  requestAnimationFrame(sgSavedMarquee);
}
function sgSavedMarquee(){
  const listEl = $('#sgSavedList'); if (!listEl) return;
  document.querySelectorAll('.sg-saved-tile b, .sg-public-tile b').forEach(b => {
    if (b.dataset.marqDone) return;
    if (!b.clientWidth) return; /* 보관함이 숨겨진 동안엔 재지 않고, 탭을 열 때 다시 잽니다 */
    b.dataset.marqDone = '1';
    if (b.scrollWidth <= b.clientWidth + 1) return;
    const full = b.textContent;
    b.textContent = '';
    const track = document.createElement('span');
    track.className = 'sg-marq';
    track.style.animationDuration = Math.max(7, full.length * 0.5) + 's';
    [0, 1].forEach(() => {
      const part = document.createElement('span');
      part.textContent = full;
      track.appendChild(part);
    });
    b.appendChild(track);
  });
}
function sgSaveWritten(){
  const key = sgKey();
  const entries = sgWrittenEntries(sgState.strokes[key]);
  if (!entries.length) { alert('아직 쓴 글자가 없습니다.'); return; }
  sgCancelAuto();
  const now = new Date();
  const item = {
    id: now.getTime(),
    sutra: sgState.sutra,
    lang: sgState.lang,
    savedAt: now.toISOString(),
    written: entries.length,
    pos: sgState.idx,
    strokes: JSON.parse(JSON.stringify(sgState.strokes[key] || {}))
  };
  if (sgCustomSlot(sgState.sutra)) { const nk = sgLoadNk(sgState.sutra); if (nk) item.nk = JSON.parse(JSON.stringify(nk)); }
  try { const pid = localStorage.getItem('shimteo.sagyeong.resumePublicId'); if (pid) item.publicId = pid; } catch(e){}
  const list = sgLoadSaved();
  list.unshift(item);
  if (!sgStoreSaved(list)) {
    alert('기기 저장 공간이 부족해 저장하지 못했습니다. 쓴 것은 그대로 남아 있습니다.');
    return;
  }
  sgState.strokes[key] = {};
  sgState.pos[key] = 0;
  sgStrokesDirty = true;
  sgState.idx = 0;
  sgSave();
  sgRenderSaved();
  sgRender();
  if (item.publicId) {
    try { localStorage.removeItem('shimteo.sagyeong.resumePublicId'); } catch(e){}
    const img = sgPublicImg(item);
    if (img) ctx.readyForWrite().then(f => { if (f) return f.updateDoc(f.doc(f.db, 'sagyeong_public', item.publicId), { img, title: sgTitleOf(item.sutra, item.lang, item.nk) }); }).then(() => sgLoadPublic()).catch(() => {});
  }
  alert('저장했습니다. 보관 목록에서 볼 수 있고, 새로 쓰기를 시작합니다.');
}

function sgScrollToMenu(){
  requestAnimationFrame(() => setTimeout(() => {
    const tabs = document.querySelector('.tabs');
    const panel = $('#panel-sagyeong');
    if (!panel) return;
    const panelY = panel.getBoundingClientRect().top + window.scrollY;
    const tabsH = tabs ? tabs.getBoundingClientRect().height + 14 : 60;
    window.scrollTo({ top: Math.max(0, panelY - tabsH), behavior:'smooth' });
  }, 60));
}

function sgResumeSaved(item){
  if (!item) return;
  const legacyPost = item.sutra === 'nikaya' && item.nk && item.nk.src === 'post';
  const sutra = item.sutra === 'diamond' ? 'diamond' : item.sutra === 'post' ? 'post' : item.sutra === 'nikaya' ? (legacyPost ? 'post' : 'nikaya') : 'heart';
  const lang = sgCustomSlot(sutra) ? 'hangul' : (item.lang === 'hanja' ? 'hanja' : 'hangul');
  const key = sutra + ':' + lang;
  const total = sgFlatChars(sutra, lang, item.nk).length;
  const entries = sgWrittenEntries(item.strokes);
  if (!entries.length || !total) { alert('이어 쓸 내용이 없습니다.'); return; }
  const prevNk = sgCustomSlot(sutra) ? sgLoadNk(sutra) : null;
  /* 이어 쓸 자리: 저장할 때의 위치, 옛 저장본은 마지막 쓴 글자 다음 */
  let pos = Number.isInteger(item.pos) ? item.pos : entries[entries.length - 1][0] + 1;
  pos = Math.max(0, Math.min(pos, total - 1));
  /* 같은 경전·본으로 지금 쓰던 것이 있으면 잃지 않게 보관함에 넣어 둡니다 */
  const active = sgWrittenEntries(sgState.strokes[key]);
  let archive = null;
  if (active.length) {
    if (!confirm('지금 쓰던 ' + sgTitleOf(sutra, lang, item.nk) + ' ' + active.length.toLocaleString('ko-KR') + '자가 있습니다.\n보관함에 넣어 두고, 저장한 것을 이어 쓸까요?')) return;
    const now = new Date();
    archive = {
      id: now.getTime(),
      sutra: sutra,
      lang: lang,
      savedAt: now.toISOString(),
      written: active.length,
      pos: key === sgKey() ? sgState.idx : (sgState.pos[key] || 0),
      strokes: JSON.parse(JSON.stringify(sgState.strokes[key] || {}))
    };
    if (sgCustomSlot(sutra)) archive.nk = JSON.parse(JSON.stringify(prevNk || item.nk || null));
  }
  /* 보관함에서 꺼내 이어 쓰므로 목록에서는 빼고, 쓰던 것은 그 자리에 보관합니다 */
  const list = sgLoadSaved().filter(x => x.id !== item.id);
  if (archive) list.unshift(archive);
  if (!sgStoreSaved(list)) {
    alert('기기 저장 공간이 부족해 이어 쓰지 못했습니다. 쓴 것은 그대로 남아 있습니다.');
    return;
  }
  sgCancelAuto();
  if (sgCustomSlot(sutra)) {
    if (item.nk && item.nk.text && !sgSaveNk(item.nk, sutra)) {
      const back = sgLoadSaved(); back.unshift(item); sgStoreSaved(back);
      alert('기기 저장 공간이 부족해 이어 쓰지 못했습니다. 쓴 것은 그대로 남아 있습니다.');
      return;
    }
    sgSyncNkOption();
  }
  try { if (item.publicId) localStorage.setItem('shimteo.sagyeong.resumePublicId', item.publicId); else localStorage.removeItem('shimteo.sagyeong.resumePublicId'); } catch(e){}
  sgState.sutra = sutra;
  sgState.lang = lang;
  sgState.strokes[key] = JSON.parse(JSON.stringify(item.strokes || {}));
  sgState.pos[key] = pos;
  sgStrokesDirty = true;
  sgState.idx = pos;
  sgState.drawing = false;
  sgState.cur = null;
  sgSave();
  sgClosePreview();
  sgRenderSaved();
  sgRender();
  sgScrollToMenu();
}
function initSagyeong(){
  const cv = $('#sgCanvas'); if (!cv || cv.dataset.sgInit) return;
  cv.dataset.sgInit = '1';
  sgSyncNkOption();
  if (sgCustomSlot(sgState.sutra) && !sgLoadNk(sgState.sutra)) { sgState.sutra = 'heart'; sgState.lang = 'hangul'; }
  if (sgCustomSlot(sgState.sutra)) sgState.lang = 'hangul';
  sgState.idx = sgState.pos[sgKey()] || 0;
  const colorPop = $('#sgColorPop'), colorBtn = $('#sgColorBtn');
  const setColorPop = open => {
    if (colorPop) colorPop.hidden = !open;
    if (colorBtn) colorBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  if (colorBtn) colorBtn.addEventListener('click', e => {
    e.stopPropagation();
    setColorPop(colorPop && colorPop.hidden);
  });
  document.addEventListener('click', e => {
    if (colorPop && !colorPop.hidden && !e.target.closest('.sg-color-wrap')) setColorPop(false);
  });
  document.querySelectorAll('[data-sg-color]').forEach(b =>
    b.addEventListener('click', () => { sgState.color = b.dataset.sgColor; sgSave(); sgRender(); setColorPop(false); }));
  $('#sgSutraSel').addEventListener('change', e => sgSwitch(e.target.value));
  $('#sgLangSel').addEventListener('change', e => sgSwitch(null, e.target.value));
  $('#sgChapterSel').addEventListener('change', e => {
    const { starts } = sgAllChars();
    sgSetIdx(starts[Number(e.target.value)] || 0);
  });
  /* 사경 상단 문구: 글자를 톡 누르면 그 글자로 이동 */
  (() => {
    const box = $('#sgContext'); if (!box) return;
    box.addEventListener('click', e => {
      const sp = e.target.closest('[data-idx]');
      if (!sp || !box.contains(sp)) return;
      const targetIdx = Number(sp.dataset.idx);
      if (!Number.isFinite(targetIdx) || targetIdx === sgState.idx) return;
      sgSetIdx(targetIdx);
    });
  })();
  /* 사경 이전·다음: 짧게 누르면 1칸, 꾹 누르면 시동 걸듯 천천히 → 점점 빠르게 연속 이동 */
  (() => {
    const bindSgHold = (btn, dir) => {
      if (!btn) return;
      let timer = null, count = 0, holding = false;
      const stop = () => { holding = false; if (timer) { clearTimeout(timer); timer = null; } };
      const step = () => {
        if (btn.disabled) return false;
        const next = sgState.idx + dir;
        if (next < 0 || next >= sgAllChars().total) return false;
        sgSetIdx(next);
        return true;
      };
      const tick = () => {
        timer = null;
        if (!holding || !step()) { stop(); return; }
        count++;
        timer = setTimeout(tick, count < 3 ? 210 : count < 8 ? 115 : 55);
      };
      btn.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        stop();
        if (btn.disabled) return;
        e.preventDefault();
        holding = true; count = 0;
        if (!step()) { stop(); return; }
        timer = setTimeout(tick, 340);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => btn.addEventListener(ev, stop));
      window.addEventListener('blur', stop);
      btn.addEventListener('contextmenu', e => { if (holding) e.preventDefault(); });
      btn.addEventListener('click', e => {
        if (e.detail !== 0) return; /* 마우스·터치 click은 pointerdown에서 이미 한 칸 이동 */
        if (!step()) stop(); /* 키보드 Enter·Space 등은 기존처럼 한 칸 */
      });
    };
    bindSgHold($('#sgPrevBtn'), -1);
    bindSgHold($('#sgNextBtn'), 1);
  })();
  $('#sgClearBtn').addEventListener('click', () => {
    sgCancelAuto();
    if (sgState.strokes[sgKey()]) delete sgState.strokes[sgKey()][sgState.idx];
    sgStrokesDirty = true;
    sgSave(); sgRender();
  });
  $('#sgUndoBtn').addEventListener('click', () => {
    sgCancelAuto();
    const arr = sgStrokesFor(sgState.idx);
    if (arr.length) { arr.pop(); sgStrokesDirty = true; }
    sgSave(); sgRender();
  });
  $('#sgVibBtn').addEventListener('click', () => {
    sgState.vib = !sgState.vib;
    sgSave(); sgRender();
    if (sgState.vib) sgVibrate([6, 28, 4, 22, 8]); /* 켜면 쓱 스치는 견본 진동 */
    else { try { if (navigator.vibrate) navigator.vibrate(0); } catch(e){} }
  });
  $('#sgAutoBtn').addEventListener('click', () => {
    sgState.auto = !sgState.auto;
    if (!sgState.auto) sgCancelAuto();
    sgSave(); sgRender();
    if (sgState.auto) sgMaybeAutoNext();
  });
  $('#sgViewBtn').addEventListener('click', () => sgOpenPreview(null));
  $('#sgPreviewClose').addEventListener('click', sgClosePreview);
  document.querySelectorAll('.sg-modal-btns button').forEach(btn => {
    btn.addEventListener('pointerup', e => {
      e.preventDefault();
      const block = ev => { ev.stopPropagation(); ev.preventDefault(); };
      btn.click();
      document.addEventListener('click', block, { capture:true, once:true });
      setTimeout(() => document.removeEventListener('click', block, { capture:true }), 500);
    });
  });
  $('#sgPreviewModal').addEventListener('click', e => { if (e.target === e.currentTarget) sgClosePreview(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') sgClosePreview(); });
  /* 저장본 크게 보기 좌우 슬라이딩 (니까야와 같은 방향: 왼쪽=다음, 오른쪽=이전).
     세로 스크롤·두 손가락 확대는 그대로 두고, 가로로 분명히 밀 때만 넘깁니다.
     가로로 확정된 뒤에는 preventDefault로 브라우저 스크롤·관성·뒤따라오는
     click을 끊습니다. 안 그러면 슬라이딩 직후 첫 버튼 누름이 관성 스크롤을
     멈추는 데 먹혀 버튼이 안 먹는 것처럼 됩니다. */
  (() => {
    const scrollEl = document.querySelector('.sg-modal-scroll'); if (!scrollEl) return;
    const img = $('#sgPreviewImg');
    let sx = 0, sy = 0, tracking = false, horiz = false, lastDx = 0, pinch = false;
    const THRESH = 58;
    const zoomed = () => sgZoom.scale > 1.01 || !!(window.visualViewport && window.visualViewport.scale > 1.01);
    const resetSwipe = () => {
      tracking = false; horiz = false; lastDx = 0;
      if (img && sgZoom.scale <= 1) { img.style.transition = 'transform .22s ease'; img.style.transform = ''; }
    };
    scrollEl.addEventListener('touchstart', e => {
      if (!sgPreviewItem || zoomed()) { resetSwipe(); return; }
      if (!e.touches || e.touches.length !== 1) { pinch = true; resetSwipe(); return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      tracking = true; horiz = false; lastDx = 0;
      if (img) img.style.transition = 'none';
    }, { passive: true });
    scrollEl.addEventListener('touchmove', e => {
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
      e.preventDefault();
      lastDx = dx;
      const shift = Math.max(-44, Math.min(44, dx * 0.36));
      if (img) img.style.transform = 'translateX(' + shift.toFixed(1) + 'px)';
    }, { passive: false });
    scrollEl.addEventListener('touchend', e => {
      if (zoomed()) { resetSwipe(); return; }
      if (pinch) { if (!e.touches || e.touches.length === 0) pinch = false; resetSwipe(); return; }
      if (!tracking) return;
      const dx = (e.changedTouches && e.changedTouches[0]) ? (e.changedTouches[0].clientX - sx) : lastDx;
      const wasHoriz = horiz;
      resetSwipe();
      if (!wasHoriz) return;
      e.preventDefault(); /* 슬라이딩 뒤 click이 버튼·바닥으로 새지 않게 */
      if (Math.abs(dx) < THRESH) return;
      sgPreviewStep(dx < 0 ? 1 : -1);
    }, { passive: false });
    scrollEl.addEventListener('touchcancel', e => { if (!e.touches || e.touches.length === 0) pinch = false; resetSwipe(); }, { passive: true });
  })();
  $('#sgPreviewResume').addEventListener('click', () => {
    if (sgPreviewItem) sgResumeSaved(sgPreviewItem);
  });
  $('#sgPreviewDl').addEventListener('click', () => {
    if (sgPreviewItem) sgDownloadImage(sgPreviewItem.sutra, sgPreviewItem.lang, sgPreviewItem.strokes, sgPreviewItem.savedAt, sgPreviewItem.nk);
  });
  const sgPubBtn = $('#sgPreviewPub'); if (sgPubBtn) sgPubBtn.addEventListener('click', sgTogglePublish);
  const sgWriteBtn = $('#sgPreviewWrite'); if (sgWriteBtn) sgWriteBtn.addEventListener('click', sgWritePublic);
  const sgFoldBtn = $('#sgPublicFold');
  if (sgFoldBtn) sgFoldBtn.addEventListener('click', () => {
    let folded = false;
    try { folded = localStorage.getItem('shimteo.sagyeong.publicFold') === '1'; localStorage.setItem('shimteo.sagyeong.publicFold', folded ? '0' : '1'); } catch(e){}
    sgApplyPublicFold();
  });
  sgApplyPublicFold();
  const sgPrevBtn = $('#sgPublicPrev'), sgNextBtn = $('#sgPublicNext');
  if (sgPrevBtn) sgPrevBtn.addEventListener('click', () => { sgPublicPage--; sgRenderPublic(); });
  if (sgNextBtn) sgNextBtn.addEventListener('click', () => { sgPublicPage++; sgRenderPublic(); });
  const sgPubList = $('#sgPublicList');
  if (sgPubList) {
    let sx = 0, sy = 0;
    sgPubList.addEventListener('touchstart', e => { const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive:true });
    sgPubList.addEventListener('touchend', e => {
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      const pages = Math.max(1, Math.ceil(sgPublicDocs.length / 9));
      if (dx < 0 && sgPublicPage < pages - 1) { sgPublicPage++; sgRenderPublic(); }
      else if (dx > 0 && sgPublicPage > 0) { sgPublicPage--; sgRenderPublic(); }
    }, { passive:true });
  }
  const sgLikeBtn = $('#sgPreviewLike'); if (sgLikeBtn) sgLikeBtn.addEventListener('click', () => { if (sgPublicItem) sgToggleLike(sgPublicItem, sgLikeBtn); });
  $('#sgPreviewDel').addEventListener('click', () => {
    if (!sgPreviewItem) return;
    const pubDoc = sgPreviewItem.publicId ? sgPublicDocs.find(x => x.id === sgPreviewItem.publicId) : null;
    const msg = sgPreviewItem.publicId
      ? '이 저장한 사경을 지우면 공개한 것도 함께 사라집니다.' + (pubDoc && (pubDoc.likes || 0) > 0 ? ' 받은 좋아요 ' + pubDoc.likes + '개도 함께 사라집니다.' : '') + ' 지울까요?'
      : '이 저장한 사경을 지울까요?';
    if (!confirm(msg)) return;
    if (sgPreviewItem.publicId) { const pid = sgPreviewItem.publicId; ctx.readyForWrite().then(f => { if (f) f.deleteDoc(f.doc(f.db, 'sagyeong_public', pid)).then(() => sgLoadPublic()).catch(()=>{}); }).catch(()=>{}); }
    sgStoreSaved(sgLoadSaved().filter(x => x.id !== sgPreviewItem.id));
    sgClosePreview();
    sgRenderSaved();
  });
  $('#sgSaveBtn').addEventListener('click', sgSaveWritten);
  const sgMoreBtn = $('#sgSavedMoreBtn');
  if (sgMoreBtn) sgMoreBtn.addEventListener('click', () => { sgSavedShown += SG_SAVED_PAGE; sgRenderSaved(); });
  try { sgRenderSaved(); } catch(e){ console.warn('[쉼터] 사경 보관함을 그리지 못했습니다', e); }
  try {
    /* 저장한 사경이 없어도 함께 보는 사경은 열립니다 */
    sgLoadPublic();
  } catch(e){ console.warn('[쉼터] 사경 공개 목록을 불러오지 못했습니다', e); }
  let cvRect = null;
  const pt = e => {
    const r = cvRect || cv.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
            Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  cv.addEventListener('pointerdown', e => {
    cvRect = cv.getBoundingClientRect();
    sgCancelAuto();
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch(err){}
    sgState.drawing = true; sgState.cur = { c:sgState.color, p:[pt(e)] };
    sgVibStart(sgState.cur.p[0]);
    sgDrawCanvas();
  });
  cv.addEventListener('pointermove', e => {
    if (!sgState.drawing || !sgState.cur) return;
    if (sgState.autoTimer) sgCancelAuto();
    e.preventDefault();
    const p = pt(e), last = sgState.cur.p[sgState.cur.p.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.004) return;
    sgState.cur.p.push(p);
    sgVibMove(p);
    const c2 = cv.getContext('2d'), dpr2 = Math.min(window.devicePixelRatio || 1, 2);
    c2.setTransform(dpr2, 0, 0, dpr2, 0, 0);
    c2.lineCap = 'round'; c2.lineJoin = 'round';
    c2.lineWidth = Math.max(6, sgStageW * 0.026);
    const dark2 = document.documentElement.dataset.theme === 'dark' || (!getTheme() && window.matchMedia('(prefers-color-scheme: dark)').matches);
    c2.strokeStyle = sgStrokeColor(sgState.cur, dark2 ? 'dark' : 'light');
    c2.beginPath(); c2.moveTo(last[0] * sgStageW, last[1] * sgStageH); c2.lineTo(p[0] * sgStageW, p[1] * sgStageH); c2.stroke();
  });
  const end = e => {
    if (!sgState.drawing) return;
    sgState.drawing = false;
    if (e && e.type === 'pointerup') sgVibEnd(); else sgState.vibPt = null;
    if (sgState.cur && sgState.cur.p.length) {
      sgStrokesFor(sgState.idx).push({ c:sgState.cur.c, p:sgState.cur.p.map(p => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000]) });
      sgStrokesDirty = true;
      sgSave();
    }
    sgState.cur = null;
    sgRender();
    if (e && e.type === 'pointerup') sgMaybeAutoNext();
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  window.addEventListener('resize', () => { if (!$('#panel-sagyeong').hidden) { sgMeasureStage(); sgDrawCanvas(); } });
  const sgStageEl = $('#sgStage');
  if (sgStageEl && typeof ResizeObserver === 'function') {
    try {
      new ResizeObserver(() => {
        const w = sgStageEl.clientWidth, h = sgStageEl.clientHeight;
        if (w && h) { sgStageW = w; sgStageH = h; if (!$('#panel-sagyeong').hidden) sgDrawCanvas(); }
      }).observe(sgStageEl);
    } catch(e){}
  }
  const sgRedraw = () => { if (!$('#panel-sagyeong').hidden) sgDrawCanvas(); };
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', () => { if (typeof ctx.applyTheme === 'function' && !ctx.getTheme()) ctx.applyTheme(); setTimeout(sgRedraw, 0); });
  const tb = $('#themeBtn'); if (tb) tb.addEventListener('click', () => setTimeout(sgRedraw, 0));
}

  return {
    open(){
      sgOpen = true;
      try { initSagyeong(); } catch(e){
        const cv = $('#sgCanvas'); if (cv) delete cv.dataset.sgInit;
        console.warn('[쉼터] 사경 초기화를 다시 시도합니다', e);
        initSagyeong();
      }
      sgMeasureStage();
      sgRender();
      requestAnimationFrame(sgSavedMarquee);
    },
    close(){
      sgOpen = false;
      sgCancelAuto();
      if (sgPosSaveTimer) { clearTimeout(sgPosSaveTimer); sgPosSaveTimer = 0; }
      const modal = $('#sgPreviewModal'); if (modal) modal.hidden = true;
      sgZoomReset(); sgHideSwipeCoach(true);
      const pop = $('#sgColorPop'); if (pop) pop.hidden = true;
    },
    isOpen(){ return sgOpen; },
    refresh(){ sgReloadFromStorage(); },
    openFromNikaya(text, title, sub){ sgOpenFromNikaya(text, title, sub); },
    openFromPost(body, title){ sgOpenFromPost(body, title); }
  };
}
