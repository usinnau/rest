/* today.js — 오늘의 글 전용 페이지 (기본 첫 화면이라 부팅 때 바로 불러옵니다)
   약속: mountToday(panelEl, ctx) -> { open, close, isOpen, refresh, boot, loadPosts, applySlot, renderReadState }
   posts.json publishAt 12시·17시 공개 필터와 배지·새 글 알림은 기존 그대로입니다.
   소리 등록은 ctx.sound.register로 본채 공통 세트와 연결합니다. */
const TODAY_CSS = `  /* ---------- panel: today ---------- */
  .panel[hidden]{display:none}
  .hero{overflow:hidden;margin-top:6px}
  .hero-art{position:relative;isolation:isolate;aspect-ratio:16/9;background:var(--card-2);overflow:hidden;border-radius:8px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
  .hero-art img{position:relative;z-index:1;width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.001)}
  .hero-art::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.10),transparent 34%,transparent 62%,rgba(20,17,12,.30))}
  .hero-sash-wrap{position:absolute;inset:0;overflow:hidden;border-radius:8px;pointer-events:none;z-index:3}
  .hero-sash{position:absolute;inset:0;pointer-events:none;will-change:transform;transition:transform 3s cubic-bezier(.22,1,.36,1)}
  .hero-sash img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block;pointer-events:none;transform:none;forced-color-adjust:none;z-index:auto}
  .hero-sash .hero-win-img,.hero-sash .hero-frost-img,.hero-sash .hero-snow-img{transform:scale(1.036)}
  .hero-sash-l{clip-path:inset(0 50% 0 0);transform:translate3d(-52%,0,0)}
  .hero-sash-r{clip-path:inset(0 0 0 50%);transform:translate3d(52%,0,0)}
  .hero-art.is-framed .hero-sash-l{transform:translate3d(0,0,0)}
  .hero-art.is-framed .hero-sash-r{transform:translate3d(0,0,0)}
  .hero-win-img{border-radius:0;overflow:hidden}
  .hero-sash .hero-win-mullion{
    position:absolute;inset:0;width:100%;height:100%;object-fit:fill;
    pointer-events:none;forced-color-adjust:none;z-index:2;
    clip-path:inset(0 47.4% 0 47.4%);
    transform-origin:50% 50%;
    transform:scaleX(1.36) scaleY(1.036);
  }
  /* 쉬는 글 창문: 시간대 빛(img SVG) · 겨울 입김 · 18% 계절 효과 · 창틀 눈 쌓임 */
  .hero-art .hero-light-img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block;pointer-events:none;z-index:2;border-radius:8px;overflow:hidden;transform:none;transition:opacity .85s ease;forced-color-adjust:none;opacity:1}
  .hero-art .hero-frost-img,.hero-art .hero-snow-img{opacity:0;transition:opacity .85s ease}
  .hero-art[data-season="winter"] .hero-frost-img{opacity:1}
  .hero-fx{--fh:260px;position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;opacity:0;transition:opacity 2.6s ease}
  .hero-fx i{position:absolute;top:-10%;left:var(--x);display:block;pointer-events:none;opacity:var(--o)}
  .hero-fx[data-fx="snow"] i{width:var(--s);height:var(--s);border-radius:50%;background:none;border:0;box-shadow:none;animation:hero-snow var(--dur) linear var(--dl) infinite}
  .hero-fx i img{width:100%;height:100%;display:block;object-fit:fill;pointer-events:none;position:relative;z-index:auto;transform:none}
  .hero-fx[data-fx="snow"] i img{border-radius:50%}
  .hero-fx[data-fx="firefly"] i img{position:absolute;left:-70%;top:-70%;width:240%;height:240%}
  .hero-fx[data-fx="petal"] i{width:var(--s);height:calc(var(--s) * .72);background:none;border:0;box-shadow:none;animation:hero-petal var(--dur) linear var(--dl) infinite}
  .hero-fx[data-fx="firefly"] i{top:var(--y);width:var(--s);height:var(--s);background:none;border:0;box-shadow:none;animation:hero-firefly var(--dur) ease-in-out var(--dl) infinite}
  .hero-fx[data-fx="rain"] i{width:1px;height:var(--h);background:none;border:0;box-shadow:none;animation:hero-rain var(--dur) linear var(--dl) infinite}
  .hero-fx[data-fx="leaf"] i{width:var(--s);height:calc(var(--s) * .68);background:none;border:0;box-shadow:none;animation:hero-leaf var(--dur) linear var(--dl) infinite}
  .hero-art:not(.is-framed) .hero-fx i{animation-play-state:paused}
  .hero-art.is-framed .hero-fx{opacity:1}
  .hero-art.is-framed .hero-fx i{animation-play-state:running}
  @keyframes hero-snow{0%{transform:translate3d(0,calc(var(--fh) * -.14),0)}20%{transform:translate3d(9px,calc(var(--fh) * .16),0)}40%{transform:translate3d(-8px,calc(var(--fh) * .42),0)}60%{transform:translate3d(9px,calc(var(--fh) * .66),0)}80%{transform:translate3d(-6px,calc(var(--fh) * .88),0)}100%{transform:translate3d(0,calc(var(--fh) * 1.16),0)}}
  @keyframes hero-petal{0%{transform:translate3d(0,calc(var(--fh) * -.14),0) rotate(0deg)}25%{transform:translate3d(-16px,calc(var(--fh) * .24),0) rotate(120deg)}50%{transform:translate3d(12px,calc(var(--fh) * .52),0) rotate(240deg)}75%{transform:translate3d(-14px,calc(var(--fh) * .78),0) rotate(330deg)}100%{transform:translate3d(9px,calc(var(--fh) * 1.16),0) rotate(440deg)}}
  @keyframes hero-leaf{0%{transform:translate3d(0,calc(var(--fh) * -.14),0) rotate(0deg)}20%{transform:translate3d(15px,calc(var(--fh) * .18),0) rotate(70deg)}45%{transform:translate3d(-11px,calc(var(--fh) * .46),0) rotate(160deg)}70%{transform:translate3d(13px,calc(var(--fh) * .74),0) rotate(245deg)}100%{transform:translate3d(-6px,calc(var(--fh) * 1.16),0) rotate(330deg)}}
  @keyframes hero-rain{0%{transform:translate3d(16px,calc(var(--fh) * -.18),0) rotate(12deg)}100%{transform:translate3d(-10px,calc(var(--fh) * 1.18),0) rotate(12deg)}}
  @keyframes hero-firefly{0%,100%{opacity:.12;transform:translate3d(0,0,0) scale(.85)}50%{opacity:.92;transform:translate3d(5px,-7px,0) scale(1.15)}}
  .hero-art[data-season="winter"] .hero-snow-img{opacity:1}
  @media (prefers-reduced-motion: reduce){
    .hero-art .hero-light-img,.hero-art .hero-frost-img,.hero-sash,.hero-meta{transition:none}
    .hero-fx i{animation:none !important;opacity:0 !important}
  }
  .hero-meta{
    position:absolute;left:16px;top:0;right:auto;transform:translate3d(0, 0, 0);display:flex;flex-direction:column;align-items:center;gap:0;z-index:5;pointer-events:none;opacity:1;transition:transform 2.4s cubic-bezier(.22,1,.36,1);will-change:transform
  }
  .hero-art.is-framed .hero-meta{transform:translate3d(0, -115%, 0);opacity:1}
  .hero-art:not(.has-interacted) .hero-sash,.hero-art:not(.has-interacted) .hero-meta,.hero-art:not(.has-interacted) .hero-fx,.hero-art:not(.has-interacted) .hero-snow-img,.hero-art:not(.has-interacted) .hero-frost-img{transition:none!important}
  .hero-meta .hero-plaque-cord{display:block;width:62px;height:19px;margin-bottom:-2px;pointer-events:none;transform:none;z-index:1;object-fit:contain;forced-color-adjust:none}
  .hero-plaque{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:5px 9px 6px;border-radius:5px;overflow:hidden;box-shadow:0 3px 9px rgba(10,6,3,.42);opacity:.92;forced-color-adjust:none}
  .hero-meta .hero-plaque-bg{position:absolute;top:0;left:0;right:0;bottom:0;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;z-index:0;transform:none;forced-color-adjust:none}
  .seal{
    font-size:11.5px;letter-spacing:.12em;padding:4px 10px;border-radius:999px;background:rgba(255,253,249,.93);
    color:var(--sage);border:1px solid rgba(255,253,249,.6);font-weight:500;backdrop-filter:blur(3px)
  }
  .seal.morning{color:#9B7433}
  .seal.noon{color:#9C5F34}
  .seal.evening{color:#4C5A78}
  .seal.afternoon{color:#5C6F56}
  .hero-meta .seal,.hero-meta .seal.morning,.hero-meta .seal.noon,.hero-meta .seal.afternoon,.hero-meta .seal.evening{position:relative;z-index:1;color:#E8DAC2!important;text-shadow:0 1px 2px rgba(20,12,6,.85);line-height:1.1;white-space:nowrap;forced-color-adjust:none;background:none!important;border:0!important;box-shadow:none!important;padding:0!important;backdrop-filter:none!important;font-size:11.5px;font-weight:600;letter-spacing:.06em}
  .hero-plaque-dot{position:relative;z-index:1;color:#F8F0E0;text-shadow:0 1px 2px rgba(20,12,6,.85);line-height:1.1;white-space:nowrap;forced-color-adjust:none;font-size:11px;opacity:.7}
  .hero-meta .date{position:relative;z-index:1;font-family:var(--mono);font-size:10px;letter-spacing:.04em;color:#EFE5D2;font-weight:500;text-shadow:0 1px 2px rgba(0,0,0,.9);line-height:1.1;white-space:nowrap;forced-color-adjust:none}
  .hero-body{padding:22px 22px 24px}
  .hero-title{
    font-family:var(--serif);font-weight:600;font-size:clamp(22px,4.4vw,30px);line-height:1.42;
    margin:0 0 8px;letter-spacing:-.01em
  }
  .hero-fade-in{animation:heroFadeIn .55s ease both}
@keyframes heroFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.hero-src{font-size:12.5px;color:var(--ink-faint);margin:0 0 14px;display:flex;align-items:center;gap:7px;flex-wrap:nowrap}
  #heroSrc{flex:1;min-width:0;white-space:nowrap;overflow:hidden}
  #heroSrcIn{display:inline-block;white-space:nowrap}
  #heroSrc.marquee #heroSrcIn{animation:heroSrcFlow 9s linear infinite}
  @keyframes heroSrcFlow{0%,18%{transform:translateX(0)}82%,100%{transform:translateX(var(--hero-src-x,0))}}
  @media (prefers-reduced-motion:reduce){#heroSrc.marquee #heroSrcIn{animation:none}}
  .hero-src .tick{width:16px;height:1px;background:var(--coral);display:inline-block}
  .hero-src .alt-toggle{padding:3px 9px;font-size:12px;line-height:1.35;flex:none;opacity:.62}
  .hero-src .alt-toggle.is-on{opacity:1}
  .hero-src .alt-group{margin-left:auto;display:flex;gap:5px;flex:none}
  .story{font-family:var(--serif);font-size:16.5px;line-height:2.02;color:var(--ink);white-space:pre-line;letter-spacing:.005em}
  .story .tts-line{transition:background .3s ease,color .3s ease;border-radius:4px;padding:2px 3px;margin:0 -3px}
  .story .tts-line.active{background:#F6DF78;color:#1A1A1A;border-bottom:2px solid #C89B4B;box-decoration-break:clone;-webkit-box-decoration-break:clone}
  html[data-theme="dark"] .story .tts-line.active{background:rgba(200,155,75,.34);color:#FFF5DE;border-bottom:2px solid #E5B968}
  .story::first-letter{font-size:1.06em}
  .story-share{display:inline-flex;align-items:center;gap:5px;margin-left:10px;padding:4px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card-2);color:var(--ink-soft);font-family:var(--sans);font-size:12.5px;font-weight:600;line-height:1.4;white-space:nowrap;vertical-align:middle;cursor:pointer;transition:.18s ease}
  .story-share:hover{border-color:var(--sage);color:var(--sage);background:var(--sage-soft)}
  .story-share.is-on{border-color:var(--sage);color:var(--sage);background:var(--sage-soft)}
  .story-share svg{width:14px;height:14px;flex:0 0 auto}
  .story-share-row{display:inline-flex;align-items:center;gap:6px;margin-left:10px;vertical-align:middle;white-space:nowrap}
  .story-share-row .story-share{margin-left:0}
  @media (max-width:360px){.story-share-row{gap:5px;margin-left:8px}.story-share-row .story-share{padding:4px 8px;font-size:12px}}
  .read-row{margin-top:24px;display:flex;justify-content:center}
  .read-note{margin-top:10px;text-align:center;font-size:12.5px;color:var(--ink-faint)}

  /* quick breathing */
  .quick{margin-top:18px;padding:18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
  .quick .qi{width:40px;height:40px;border-radius:50%;background:var(--sage-soft);display:grid;place-items:center;flex:0 0 auto}
  .quick h3{font-family:var(--serif);font-size:15.5px;margin:0;font-weight:600;letter-spacing:.03em}
  .quick p{margin:2px 0 0;font-size:12.5px;color:var(--ink-faint)}
  .quick .acts{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
  @media (max-width:640px){
    .quick .acts{flex:1 1 100%;margin-left:0;flex-wrap:nowrap}
    .quick .acts .btn{flex:1 1 0;min-width:0;min-height:44px;padding:12px 8px;font-size:13.5px;white-space:nowrap}
  }
  @media (max-width:345px){
    .quick{padding:16px 14px}
    .quick .acts .btn{padding:12px 4px;font-size:12.5px}
  }

  /* archive */
  .archive{margin-top:10px;display:grid;gap:9px}
  .archive.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
  @media (min-width:640px){.archive.grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}}
  .pager{display:flex;justify-content:center;align-items:center;gap:5px;margin:16px 0 6px;flex-wrap:wrap}
  .pager[hidden]{display:none}
  .pager button{min-width:30px;height:32px;padding:0 7px;border-radius:10px;border:1px solid var(--line-soft);background:var(--card);
    color:var(--ink-soft);font-family:var(--mono);font-size:12.5px;transition:.18s ease}
  .pager button:hover{background:var(--card-2);color:var(--ink);transform:translateY(-1px)}
  .pager button[aria-current="page"]{background:linear-gradient(180deg,var(--sage),#3F5A45);border-color:transparent;color:#fff;cursor:default}
  html[data-theme="dark"] .pager button[aria-current="page"]{background:linear-gradient(180deg,#7FA287,#5E7F66);color:#10130F}
  .pager .gap{color:var(--ink-faint);font-size:12px;padding:0 2px}
  .arc-item{
    display:flex;align-items:center;gap:13px;padding:12px 14px;border-radius:14px;text-align:left;width:100%;
    border:1px solid var(--line-soft);background:var(--card);box-shadow:var(--shadow);transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease
  }
  .archive.grid .arc-item{flex-direction:column;align-items:stretch;gap:6px;padding:8px;border-radius:12px;height:100%}
  .arc-item:hover{transform:translateY(-1px);box-shadow:var(--shadow-lift);border-color:var(--line)}
  .arc-item img{width:52px;height:52px;border-radius:10px;object-fit:cover;flex:0 0 auto;background:var(--card-2)}
  .archive.grid .arc-item img{width:100%;height:auto;aspect-ratio:16/10;border-radius:8px}
  .arc-item .t{font-family:var(--serif);font-size:14.5px;font-weight:600;line-height:1.4;display:block}
  .archive.grid .arc-item .t{font-size:13px;line-height:1.34;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .arc-item .d{font-family:var(--mono);font-size:11px;color:var(--ink-faint);letter-spacing:.02em}
  .archive.grid .arc-item .d{font-size:10px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
  .arc-item.arc-toss{
    pointer-events:none;
    position:relative;z-index:5;
    transform:translateY(-220px) scale(.94)!important;
    opacity:0!important;
    transition:transform .40s cubic-bezier(.16,.86,.32,1),opacity .38s ease!important
  }
  .archive.grid .arc-item.arc-toss{
    transform:translateY(-260px) rotate(-12deg) scale(.84)!important;
    transition:transform .44s cubic-bezier(.16,.86,.32,1),opacity .42s ease!important
  }
  @keyframes heroLand{from{opacity:.35;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
  .hero.hero-land{animation:heroLand .32s cubic-bezier(.22,.8,.36,1)}
  .arc-more-wrap{display:flex;justify-content:center;margin-top:14px}
  .arc-more-wrap[hidden]{display:none}
  .arc-more-btn{
    padding:8px 18px;border-radius:999px;border:1px solid var(--line);background:var(--card);
    color:var(--ink-soft);font-size:12.5px;font-weight:500;cursor:pointer;transition:.15s ease
  }
  .arc-more-btn:hover{border-color:var(--sage);color:var(--ink);background:var(--card-2)}
  .arc-item .go{margin-left:auto;color:var(--ink-faint);font-size:13px;flex:0 0 auto}
  .archive.grid .arc-item .go{display:none}
  .arc-view-btn{
    display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;
    border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink-soft);
    cursor:pointer;transition:.15s ease;flex:0 0 auto;padding:0;-webkit-tap-highlight-color:transparent
  }
  .arc-view-btn:hover{border-color:var(--sage);color:var(--ink);background:var(--card-2)}
  .arc-item[aria-current="true"]{border-color:rgba(76,107,83,.4);background:linear-gradient(180deg,var(--card),var(--sage-soft))}
  .arc-item{-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;touch-action:pan-y}
  .arc-item.arc-pressing{will-change:transform}
  .arc-item.arc-sliding{transition:none;position:relative;z-index:4;will-change:transform;-webkit-backface-visibility:hidden;backface-visibility:hidden}
  .arc-item.arc-slide-return{transition:transform .18s cubic-bezier(.22,.8,.36,1);position:relative;z-index:4;will-change:transform}
  .arc-item.arc-slide-save,.arc-item.arc-slide-save:hover{background:linear-gradient(rgba(227,181,5,.38),rgba(227,181,5,.38)),var(--card)}
  .arc-item.arc-slide-remove,.arc-item.arc-slide-remove:hover{background:linear-gradient(rgba(196,90,60,.20),rgba(196,90,60,.20)),var(--card)}
  .arc-item img{-webkit-user-drag:none;pointer-events:none}
  .arc-item.saved-done,.arc-item.saved-done:hover{background:linear-gradient(rgba(127,162,135,.30),rgba(127,162,135,.30)),var(--card)}
  .arc-item.saved,.arc-item.saved:hover{background:linear-gradient(rgba(227,181,5,.28),rgba(227,181,5,.28)),var(--card)}
  .arc-saved-layer{position:fixed;z-index:90;pointer-events:auto;touch-action:manipulation;min-width:188px;padding:6px;border-radius:16px;background:var(--card);border:1px solid var(--line);box-shadow:0 18px 44px -18px rgba(36,33,29,.45);display:grid;gap:2px}
  .arc-saved-layer[hidden]{display:none}
  .arc-saved-layer button{position:relative;display:flex;align-items:center;gap:9px;width:100%;padding:11px 13px;border-radius:11px;font-size:14px;color:var(--ink);text-align:left;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
  .arc-saved-layer button::before{content:"";position:absolute;inset:-1px -6px}
  .arc-saved-layer button>*{pointer-events:none}
  .arc-saved-layer button:active{background:var(--sage-soft)}
  .arc-saved-layer button:hover,.arc-saved-layer button:focus-visible{background:var(--sage-soft)}
  .arc-saved-layer button.del{color:var(--coral)}
  .arc-saved-layer button svg{width:1.05em;height:1.05em;flex:0 0 auto}
  .arc-saved-layer button.del:hover,.arc-saved-layer button.del:focus-visible{background:var(--coral-soft)}

`;
const TODAY_HTML = `    <article class="card hero" id="hero">
      <div class="hero-art">
        <img id="heroImg" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="오늘의 글 그림" decoding="async" fetchpriority="high">
        <img class="hero-light-img" alt="" aria-hidden="true">
        <div class="hero-sash-wrap" aria-hidden="true">
          <div class="hero-sash hero-sash-l">
            <img class="hero-snow-img" alt="" aria-hidden="true" src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cg%20fill%3D%22%23F7FAFE%22%3E%3Cellipse%20cx%3D%229%22%20cy%3D%2284.1%22%20rx%3D%225%22%20ry%3D%220.9%22%20opacity%3D%220.34%22%2F%3E%3Cellipse%20cx%3D%2218%22%20cy%3D%2283.7%22%20rx%3D%227%22%20ry%3D%221.2%22%20opacity%3D%220.52%22%2F%3E%3Cellipse%20cx%3D%2228%22%20cy%3D%2284.3%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.38%22%2F%3E%3Cellipse%20cx%3D%2236%22%20cy%3D%2283.8%22%20rx%3D%226.5%22%20ry%3D%221.3%22%20opacity%3D%220.61%22%2F%3E%3Cellipse%20cx%3D%2246%22%20cy%3D%2284.4%22%20rx%3D%225%22%20ry%3D%220.6%22%20opacity%3D%220.33%22%2F%3E%3Cellipse%20cx%3D%2254%22%20cy%3D%2284%22%20rx%3D%226%22%20ry%3D%221%22%20opacity%3D%220.47%22%2F%3E%3Cellipse%20cx%3D%2282%22%20cy%3D%2284.3%22%20rx%3D%224%22%20ry%3D%220.8%22%20opacity%3D%220.36%22%2F%3E%3Cellipse%20cx%3D%2292%22%20cy%3D%2283.8%22%20rx%3D%227.5%22%20ry%3D%221.3%22%20opacity%3D%220.58%22%2F%3E%3Cellipse%20cx%3D%22104%22%20cy%3D%2284.4%22%20rx%3D%225%22%20ry%3D%220.6%22%20opacity%3D%220.31%22%2F%3E%3Cellipse%20cx%3D%22113%22%20cy%3D%2283.9%22%20rx%3D%226.5%22%20ry%3D%221.1%22%20opacity%3D%220.49%22%2F%3E%3Cellipse%20cx%3D%22124%22%20cy%3D%2284.5%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.35%22%2F%3E%3Cellipse%20cx%3D%22133%22%20cy%3D%2284%22%20rx%3D%227%22%20ry%3D%221.2%22%20opacity%3D%220.55%22%2F%3E%3Cellipse%20cx%3D%22144%22%20cy%3D%2284.5%22%20rx%3D%224%22%20ry%3D%220.7%22%20opacity%3D%220.32%22%2F%3E%3Cellipse%20cx%3D%22176%22%20cy%3D%2284.5%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.34%22%2F%3E%3Cellipse%20cx%3D%22186%22%20cy%3D%2283.9%22%20rx%3D%227%22%20ry%3D%221.2%22%20opacity%3D%220.56%22%2F%3E%3Cellipse%20cx%3D%22197%22%20cy%3D%2284.4%22%20rx%3D%225%22%20ry%3D%220.7%22%20opacity%3D%220.33%22%2F%3E%3Cellipse%20cx%3D%22207%22%20cy%3D%2283.8%22%20rx%3D%226.5%22%20ry%3D%221.3%22%20opacity%3D%220.63%22%2F%3E%3Cellipse%20cx%3D%22218%22%20cy%3D%2284.4%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.37%22%2F%3E%3Cellipse%20cx%3D%22228%22%20cy%3D%2284%22%20rx%3D%226.5%22%20ry%3D%221%22%20opacity%3D%220.46%22%2F%3E%3Cellipse%20cx%3D%22260%22%20cy%3D%2284.3%22%20rx%3D%224%22%20ry%3D%220.8%22%20opacity%3D%220.35%22%2F%3E%3Cellipse%20cx%3D%22270%22%20cy%3D%2283.9%22%20rx%3D%227.5%22%20ry%3D%221.2%22%20opacity%3D%220.59%22%2F%3E%3Cellipse%20cx%3D%22282%22%20cy%3D%2284.5%22%20rx%3D%225%22%20ry%3D%220.7%22%20opacity%3D%220.32%22%2F%3E%3Cellipse%20cx%3D%22291%22%20cy%3D%2284%22%20rx%3D%226.5%22%20ry%3D%221.1%22%20opacity%3D%220.48%22%2F%3E%3Cellipse%20cx%3D%22301%22%20cy%3D%2284.5%22%20rx%3D%225%22%20ry%3D%220.8%22%20opacity%3D%220.36%22%2F%3E%3Cellipse%20cx%3D%22310%22%20cy%3D%2284.1%22%20rx%3D%225.5%22%20ry%3D%221%22%20opacity%3D%220.51%22%2F%3E%3Cellipse%20cx%3D%228%22%20cy%3D%22164.6%22%20rx%3D%226%22%20ry%3D%221.1%22%20opacity%3D%220.56%22%2F%3E%3Cellipse%20cx%3D%2217%22%20cy%3D%22164.3%22%20rx%3D%229%22%20ry%3D%221.4%22%20opacity%3D%220.6%22%2F%3E%3Cellipse%20cx%3D%2228%22%20cy%3D%22164.9%22%20rx%3D%228%22%20ry%3D%221%22%20opacity%3D%220.46%22%2F%3E%3Cellipse%20cx%3D%2239%22%20cy%3D%22165.2%22%20rx%3D%227%22%20ry%3D%220.9%22%20opacity%3D%220.38%22%2F%3E%3Cellipse%20cx%3D%2249%22%20cy%3D%22165.5%22%20rx%3D%225.5%22%20ry%3D%220.8%22%20opacity%3D%220.3%22%2F%3E%3Cellipse%20cx%3D%2258%22%20cy%3D%22165.8%22%20rx%3D%224%22%20ry%3D%220.7%22%20opacity%3D%220.28%22%2F%3E%3Cellipse%20cx%3D%22312%22%20cy%3D%22164.6%22%20rx%3D%226%22%20ry%3D%221.1%22%20opacity%3D%220.56%22%2F%3E%3Cellipse%20cx%3D%22303%22%20cy%3D%22164.3%22%20rx%3D%229%22%20ry%3D%221.4%22%20opacity%3D%220.6%22%2F%3E%3Cellipse%20cx%3D%22292%22%20cy%3D%22164.9%22%20rx%3D%228%22%20ry%3D%221%22%20opacity%3D%220.46%22%2F%3E%3Cellipse%20cx%3D%22281%22%20cy%3D%22165.2%22%20rx%3D%227%22%20ry%3D%220.9%22%20opacity%3D%220.38%22%2F%3E%3Cellipse%20cx%3D%22271%22%20cy%3D%22165.5%22%20rx%3D%225.5%22%20ry%3D%220.8%22%20opacity%3D%220.3%22%2F%3E%3Cellipse%20cx%3D%22262%22%20cy%3D%22165.8%22%20rx%3D%224%22%20ry%3D%220.7%22%20opacity%3D%220.28%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%22162.9%22%20r%3D%220.9%22%20opacity%3D%220.56%22%2F%3E%3Ccircle%20cx%3D%2224%22%20cy%3D%22162.6%22%20r%3D%220.7%22%20opacity%3D%220.44%22%2F%3E%3Ccircle%20cx%3D%2234%22%20cy%3D%22167%22%20r%3D%221%22%20opacity%3D%220.52%22%2F%3E%3Ccircle%20cx%3D%2245%22%20cy%3D%22163.4%22%20r%3D%220.8%22%20opacity%3D%220.4%22%2F%3E%3Ccircle%20cx%3D%2255%22%20cy%3D%22166.4%22%20r%3D%220.7%22%20opacity%3D%220.34%22%2F%3E%3Ccircle%20cx%3D%22308%22%20cy%3D%22162.9%22%20r%3D%220.9%22%20opacity%3D%220.56%22%2F%3E%3Ccircle%20cx%3D%22296%22%20cy%3D%22162.6%22%20r%3D%220.7%22%20opacity%3D%220.44%22%2F%3E%3Ccircle%20cx%3D%22286%22%20cy%3D%22167%22%20r%3D%221%22%20opacity%3D%220.52%22%2F%3E%3Ccircle%20cx%3D%22275%22%20cy%3D%22163.4%22%20r%3D%220.8%22%20opacity%3D%220.4%22%2F%3E%3Ccircle%20cx%3D%22265%22%20cy%3D%22166.4%22%20r%3D%220.7%22%20opacity%3D%220.34%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E">
            <img class="hero-frost-img" alt="" aria-hidden="true" src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22paneFrost%22%20cx%3D%2250%25%22%20cy%3D%2250%25%22%20r%3D%2272%25%22%20fx%3D%2250%25%22%20fy%3D%2250%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%2236%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.04%22%2F%3E%3Cstop%20offset%3D%2262%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.28%22%2F%3E%3Cstop%20offset%3D%2284%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.58%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.78%22%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%3Crect%20x%3D%2212%22%20y%3D%2214%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3Crect%20x%3D%22164%22%20y%3D%2214%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%2294%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3Crect%20x%3D%22164%22%20y%3D%2294%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3C%2Fsvg%3E">
            <img class="hero-win-img" alt="" aria-hidden="true" decoding="async" loading="lazy" data-src="images/hanok-window-frame.webp">
            <img class="hero-win-mullion" alt="" aria-hidden="true" decoding="async" loading="lazy" data-src="images/hanok-window-frame.webp">
          </div>
          <div class="hero-sash hero-sash-r">
            <img class="hero-snow-img" alt="" aria-hidden="true" src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cg%20fill%3D%22%23F7FAFE%22%3E%3Cellipse%20cx%3D%229%22%20cy%3D%2284.1%22%20rx%3D%225%22%20ry%3D%220.9%22%20opacity%3D%220.34%22%2F%3E%3Cellipse%20cx%3D%2218%22%20cy%3D%2283.7%22%20rx%3D%227%22%20ry%3D%221.2%22%20opacity%3D%220.52%22%2F%3E%3Cellipse%20cx%3D%2228%22%20cy%3D%2284.3%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.38%22%2F%3E%3Cellipse%20cx%3D%2236%22%20cy%3D%2283.8%22%20rx%3D%226.5%22%20ry%3D%221.3%22%20opacity%3D%220.61%22%2F%3E%3Cellipse%20cx%3D%2246%22%20cy%3D%2284.4%22%20rx%3D%225%22%20ry%3D%220.6%22%20opacity%3D%220.33%22%2F%3E%3Cellipse%20cx%3D%2254%22%20cy%3D%2284%22%20rx%3D%226%22%20ry%3D%221%22%20opacity%3D%220.47%22%2F%3E%3Cellipse%20cx%3D%2282%22%20cy%3D%2284.3%22%20rx%3D%224%22%20ry%3D%220.8%22%20opacity%3D%220.36%22%2F%3E%3Cellipse%20cx%3D%2292%22%20cy%3D%2283.8%22%20rx%3D%227.5%22%20ry%3D%221.3%22%20opacity%3D%220.58%22%2F%3E%3Cellipse%20cx%3D%22104%22%20cy%3D%2284.4%22%20rx%3D%225%22%20ry%3D%220.6%22%20opacity%3D%220.31%22%2F%3E%3Cellipse%20cx%3D%22113%22%20cy%3D%2283.9%22%20rx%3D%226.5%22%20ry%3D%221.1%22%20opacity%3D%220.49%22%2F%3E%3Cellipse%20cx%3D%22124%22%20cy%3D%2284.5%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.35%22%2F%3E%3Cellipse%20cx%3D%22133%22%20cy%3D%2284%22%20rx%3D%227%22%20ry%3D%221.2%22%20opacity%3D%220.55%22%2F%3E%3Cellipse%20cx%3D%22144%22%20cy%3D%2284.5%22%20rx%3D%224%22%20ry%3D%220.7%22%20opacity%3D%220.32%22%2F%3E%3Cellipse%20cx%3D%22176%22%20cy%3D%2284.5%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.34%22%2F%3E%3Cellipse%20cx%3D%22186%22%20cy%3D%2283.9%22%20rx%3D%227%22%20ry%3D%221.2%22%20opacity%3D%220.56%22%2F%3E%3Cellipse%20cx%3D%22197%22%20cy%3D%2284.4%22%20rx%3D%225%22%20ry%3D%220.7%22%20opacity%3D%220.33%22%2F%3E%3Cellipse%20cx%3D%22207%22%20cy%3D%2283.8%22%20rx%3D%226.5%22%20ry%3D%221.3%22%20opacity%3D%220.63%22%2F%3E%3Cellipse%20cx%3D%22218%22%20cy%3D%2284.4%22%20rx%3D%224.5%22%20ry%3D%220.8%22%20opacity%3D%220.37%22%2F%3E%3Cellipse%20cx%3D%22228%22%20cy%3D%2284%22%20rx%3D%226.5%22%20ry%3D%221%22%20opacity%3D%220.46%22%2F%3E%3Cellipse%20cx%3D%22260%22%20cy%3D%2284.3%22%20rx%3D%224%22%20ry%3D%220.8%22%20opacity%3D%220.35%22%2F%3E%3Cellipse%20cx%3D%22270%22%20cy%3D%2283.9%22%20rx%3D%227.5%22%20ry%3D%221.2%22%20opacity%3D%220.59%22%2F%3E%3Cellipse%20cx%3D%22282%22%20cy%3D%2284.5%22%20rx%3D%225%22%20ry%3D%220.7%22%20opacity%3D%220.32%22%2F%3E%3Cellipse%20cx%3D%22291%22%20cy%3D%2284%22%20rx%3D%226.5%22%20ry%3D%221.1%22%20opacity%3D%220.48%22%2F%3E%3Cellipse%20cx%3D%22301%22%20cy%3D%2284.5%22%20rx%3D%225%22%20ry%3D%220.8%22%20opacity%3D%220.36%22%2F%3E%3Cellipse%20cx%3D%22310%22%20cy%3D%2284.1%22%20rx%3D%225.5%22%20ry%3D%221%22%20opacity%3D%220.51%22%2F%3E%3Cellipse%20cx%3D%228%22%20cy%3D%22164.6%22%20rx%3D%226%22%20ry%3D%221.1%22%20opacity%3D%220.56%22%2F%3E%3Cellipse%20cx%3D%2217%22%20cy%3D%22164.3%22%20rx%3D%229%22%20ry%3D%221.4%22%20opacity%3D%220.6%22%2F%3E%3Cellipse%20cx%3D%2228%22%20cy%3D%22164.9%22%20rx%3D%228%22%20ry%3D%221%22%20opacity%3D%220.46%22%2F%3E%3Cellipse%20cx%3D%2239%22%20cy%3D%22165.2%22%20rx%3D%227%22%20ry%3D%220.9%22%20opacity%3D%220.38%22%2F%3E%3Cellipse%20cx%3D%2249%22%20cy%3D%22165.5%22%20rx%3D%225.5%22%20ry%3D%220.8%22%20opacity%3D%220.3%22%2F%3E%3Cellipse%20cx%3D%2258%22%20cy%3D%22165.8%22%20rx%3D%224%22%20ry%3D%220.7%22%20opacity%3D%220.28%22%2F%3E%3Cellipse%20cx%3D%22312%22%20cy%3D%22164.6%22%20rx%3D%226%22%20ry%3D%221.1%22%20opacity%3D%220.56%22%2F%3E%3Cellipse%20cx%3D%22303%22%20cy%3D%22164.3%22%20rx%3D%229%22%20ry%3D%221.4%22%20opacity%3D%220.6%22%2F%3E%3Cellipse%20cx%3D%22292%22%20cy%3D%22164.9%22%20rx%3D%228%22%20ry%3D%221%22%20opacity%3D%220.46%22%2F%3E%3Cellipse%20cx%3D%22281%22%20cy%3D%22165.2%22%20rx%3D%227%22%20ry%3D%220.9%22%20opacity%3D%220.38%22%2F%3E%3Cellipse%20cx%3D%22271%22%20cy%3D%22165.5%22%20rx%3D%225.5%22%20ry%3D%220.8%22%20opacity%3D%220.3%22%2F%3E%3Cellipse%20cx%3D%22262%22%20cy%3D%22165.8%22%20rx%3D%224%22%20ry%3D%220.7%22%20opacity%3D%220.28%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%22162.9%22%20r%3D%220.9%22%20opacity%3D%220.56%22%2F%3E%3Ccircle%20cx%3D%2224%22%20cy%3D%22162.6%22%20r%3D%220.7%22%20opacity%3D%220.44%22%2F%3E%3Ccircle%20cx%3D%2234%22%20cy%3D%22167%22%20r%3D%221%22%20opacity%3D%220.52%22%2F%3E%3Ccircle%20cx%3D%2245%22%20cy%3D%22163.4%22%20r%3D%220.8%22%20opacity%3D%220.4%22%2F%3E%3Ccircle%20cx%3D%2255%22%20cy%3D%22166.4%22%20r%3D%220.7%22%20opacity%3D%220.34%22%2F%3E%3Ccircle%20cx%3D%22308%22%20cy%3D%22162.9%22%20r%3D%220.9%22%20opacity%3D%220.56%22%2F%3E%3Ccircle%20cx%3D%22296%22%20cy%3D%22162.6%22%20r%3D%220.7%22%20opacity%3D%220.44%22%2F%3E%3Ccircle%20cx%3D%22286%22%20cy%3D%22167%22%20r%3D%221%22%20opacity%3D%220.52%22%2F%3E%3Ccircle%20cx%3D%22275%22%20cy%3D%22163.4%22%20r%3D%220.8%22%20opacity%3D%220.4%22%2F%3E%3Ccircle%20cx%3D%22265%22%20cy%3D%22166.4%22%20r%3D%220.7%22%20opacity%3D%220.34%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E">
            <img class="hero-frost-img" alt="" aria-hidden="true" src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22paneFrost%22%20cx%3D%2250%25%22%20cy%3D%2250%25%22%20r%3D%2272%25%22%20fx%3D%2250%25%22%20fy%3D%2250%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%2236%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.04%22%2F%3E%3Cstop%20offset%3D%2262%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.28%22%2F%3E%3Cstop%20offset%3D%2284%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.58%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F6FAFF%22%20stop-opacity%3D%220.78%22%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%3Crect%20x%3D%2212%22%20y%3D%2214%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3Crect%20x%3D%22164%22%20y%3D%2214%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%2294%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3Crect%20x%3D%22164%22%20y%3D%2294%22%20width%3D%22144%22%20height%3D%2272%22%20fill%3D%22url%28%23paneFrost%29%22%2F%3E%3C%2Fsvg%3E">
            <img class="hero-win-img" alt="" aria-hidden="true" decoding="async" loading="lazy" data-src="images/hanok-window-frame.webp">
            <img class="hero-win-mullion" alt="" aria-hidden="true" decoding="async" loading="lazy" data-src="images/hanok-window-frame.webp">
          </div>
        </div>
        <div class="hero-meta" aria-live="polite">
          <img class="hero-plaque-cord" alt="" aria-hidden="true" src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2080%2022%22%20width%3D%2280%22%20height%3D%2222%22%3E%3Ccircle%20cx%3D%2240%22%20cy%3D%223.1%22%20r%3D%222.5%22%20fill%3D%22none%22%20stroke%3D%22%232A1D13%22%20stroke-width%3D%222.6%22%20opacity%3D%22.85%22%2F%3E%3Cpath%20d%3D%22M40%205.6%20C40%2012%2C%2030%2016%2C%2012%2022%22%20fill%3D%22none%22%20stroke%3D%22%232A1D13%22%20stroke-width%3D%222.6%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.85%22%2F%3E%3Cpath%20d%3D%22M40%205.6%20C40%2012%2C%2050%2016%2C%2068%2022%22%20fill%3D%22none%22%20stroke%3D%22%232A1D13%22%20stroke-width%3D%222.6%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.85%22%2F%3E%3Cpath%20d%3D%22M40%205.6%20C40%2012%2C%2030%2016%2C%2012%2022%22%20fill%3D%22none%22%20stroke%3D%22%2366513C%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M40%205.6%20C40%2012%2C%2050%2016%2C%2068%2022%22%20fill%3D%22none%22%20stroke%3D%22%2366513C%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20cx%3D%2240%22%20cy%3D%223.1%22%20r%3D%222.5%22%20fill%3D%22none%22%20stroke%3D%22%2366513C%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M36.6%207.6%20Q40%209.8%2043.4%207.6%22%20fill%3D%22none%22%20stroke%3D%22%2366513C%22%20stroke-width%3D%221.6%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E">
          <div class="hero-plaque">
            <img class="hero-plaque-bg" alt="" aria-hidden="true" src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20180%2042%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22wood%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%233D2A1D%22%2F%3E%3Cstop%20offset%3D%220.55%22%20stop-color%3D%22%232C1E14%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2321160E%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20x%3D%221%22%20y%3D%221%22%20width%3D%22178%22%20height%3D%2240%22%20rx%3D%224%22%20fill%3D%22url(%23wood)%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%231C120B%22%20stroke-width%3D%220.7%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M8%209%20C40%207.5%2C%2076%2010%2C%20118%208.6%20C140%208%2C%20160%209.2%2C%20172%208.4%22%20opacity%3D%22.32%22%2F%3E%3Cpath%20d%3D%22M14%2015%20C48%2016.2%2C%2090%2014.4%2C%20132%2015.6%20C150%2016%2C%20162%2015.2%2C%20174%2015.4%22%20opacity%3D%22.38%22%2F%3E%3Cpath%20d%3D%22M6%2021%20C34%2020.2%2C%2062%2022%2C%2096%2021.2%20C120%2020.6%2C%20146%2022%2C%20174%2021%22%20opacity%3D%22.28%22%2F%3E%3Cpath%20d%3D%22M20%2027%20C52%2026.2%2C%2088%2028%2C%20120%2027.2%20C142%2026.6%2C%20158%2027.6%2C%20172%2027.4%22%20opacity%3D%22.38%22%2F%3E%3Cpath%20d%3D%22M10%2033%20C42%2032.4%2C%2080%2034%2C%20112%2033.2%20C138%2032.6%2C%20156%2033.8%2C%20170%2033%22%20opacity%3D%22.3%22%2F%3E%3Cpath%20d%3D%22M46%206.2%20C70%205.2%2C%20100%206.4%2C%20128%205.8%22%20opacity%3D%22.25%22%2F%3E%3Cpath%20d%3D%22M26%2038%20C58%2037.4%2C%2096%2038.6%2C%20140%2038%22%20opacity%3D%22.26%22%2F%3E%3C%2Fg%3E%3Crect%20x%3D%224%22%20y%3D%224%22%20width%3D%22172%22%20height%3D%2234%22%20rx%3D%222.5%22%20fill%3D%22none%22%20stroke%3D%22%235C432F%22%20stroke-width%3D%220.8%22%20opacity%3D%22.35%22%2F%3E%3Crect%20x%3D%221%22%20y%3D%221%22%20width%3D%22178%22%20height%3D%2240%22%20rx%3D%224%22%20fill%3D%22none%22%20stroke%3D%22%231A110B%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%227.5%22%20r%3D%221.6%22%20fill%3D%22%2324160C%22%2F%3E%3Ccircle%20cx%3D%22168%22%20cy%3D%227.5%22%20r%3D%221.6%22%20fill%3D%22%2324160C%22%2F%3E%3C%2Fsvg%3E">
            <span class="seal" id="heroSlot">아침</span>
            <span class="hero-plaque-dot" aria-hidden="true">·</span>
            <span class="date mono" id="heroDate"></span>
          </div>
        </div>
      </div>
      <div class="hero-body">
        <h1 class="hero-title" id="heroTitle">오늘의 글을 불러오는 중…</h1>
        <p class="hero-src"><span class="tick"></span><span id="heroSrc"><span id="heroSrcIn"></span></span><span class="alt-group" id="heroAltGroup" hidden><button class="story-share alt-toggle" id="heroAlt1" type="button"></button><button class="story-share alt-toggle" id="heroAlt2" type="button"></button></span></p>
        <div class="tts-wrap" id="ttsBar" hidden>
          <div class="tts-bar">
            <button class="tts-btn" id="ttsPlayBtn" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" stroke="none"/><path d="M15 9.5a4 4 0 0 1 0 5"/><path d="M17.5 7a7.5 7.5 0 0 1 0 10"/></svg><span>글 듣기</span></button>
            <button class="tts-btn" id="ttsCfgBtn" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg><span>라디오 끄기 ▾</span></button>
            <label class="tts-cont" id="ttsContWrap"><input type="checkbox" id="ttsContChk"><span id="ttsContTxt">오늘 글 이어 듣기</span><span class="tts-rotary tts-rotary-prev" id="ttsRotaryPrev" hidden aria-hidden="true"><span class="tts-rotary-item prev2" id="ttsRotaryPrev2"></span><span class="tts-rotary-item prev1" id="ttsRotaryPrev1"></span></span><span class="tts-rotary tts-rotary-next" id="ttsRotaryNext" hidden aria-hidden="true"><span class="tts-rotary-item next" id="ttsRotaryNextTitle"></span></span></label><button class="tts-cont tts-saved" id="ttsSavedBtn" type="button" hidden>저장된 글 재생</button>
          </div>
          <div class="tts-pop" id="ttsPop" hidden>
            <div class="tts-pop-opts" role="group" aria-label="글 듣기 배경 라디오">
              <button class="tts-opt" type="button" data-tts-bg="off" aria-pressed="true">라디오 끄기</button>
              <button class="tts-opt" type="button" data-tts-bg="meditation" aria-pressed="false">라디오 명상 (글 끝나면 꺼짐)</button>
              <button class="tts-opt" type="button" data-tts-bg="nature" aria-pressed="false">라디오 자연 (글 끝나면 꺼짐)</button>
              <button class="tts-opt" type="button" data-tts-bg="keep" aria-pressed="false">기존 라디오 계속 듣기</button>
            </div>
            <div class="tts-pop-foot">
              <label class="tts-restart"><input type="checkbox" id="ttsResetBtn"><span>처음부터 다시 듣기</span></label>
            </div>
          </div>
        </div>
        <div class="story" id="heroBody"></div>
        <div class="read-row">
          <button class="btn primary" id="readBtn" type="button">오늘의 글 마음으로 읽었습니다 ✓</button>
        </div>
        <div class="read-note" id="readNote">글을 끝까지 읽고 이 버튼을 누르면 오늘의 ‘글 읽기’가 채워집니다.</div>
        <div id="readSentinel" aria-hidden="true" style="height:1px"></div>
      </div>
    </article>

    <div class="card quick">
      <div class="qi" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4C6B53" stroke-width="1.6" stroke-linecap="round"><path d="M4 12c3.2-4.6 6.6-4.6 8 0 1.4-4.6 4.8-4.6 8 0"/><path d="M4 17c3.2-4.6 6.6-4.6 8 0 1.4-4.6 4.8-4.6 8 0" opacity=".55"/></svg>
      </div>
      <div>
        <h3>지금 잠깐, 숨 한 번</h3>
        <p>글을 덮은 뒤 1분이면 충분합니다.</p>
      </div>
      <div class="acts">
        <button class="btn ghost" type="button" data-quick="60">1분 호흡 바로 시작</button>
        <button class="btn primary" type="button" data-quick="180">3분 호흡 바로 시작</button>
      </div>
    </div>

    <div class="sect-h">
      <h2>지난 글 모아보기</h2>
      <span class="rule"></span>
      <span class="sub" id="arcCount"></span>
      <button class="arc-view-btn" type="button" id="arcViewToggle" aria-label="바둑판형으로 보기" title="바둑판형으로 보기"></button>
    </div>
    <div class="archive" id="archive"></div>
    <div class="arc-more-wrap" id="arcMoreWrap" hidden><button class="arc-more-btn" type="button" id="arcMoreBtn">더 보기</button></div>
    <div class="pager" id="arcPager" hidden></div>
`;

export function mountToday(panelEl, ctx){
  if (!document.getElementById('today-page-style')){
    const st = document.createElement('style');
    st.id = 'today-page-style';
    st.textContent = TODAY_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = TODAY_HTML;
  /* 첫 화면 뒤 창틀 그림은 조금 늦게 불러옵니다 */
  setTimeout(()=>{ panelEl.querySelectorAll('img[data-src]').forEach(im=>{ im.src = im.dataset.src; delete im.dataset.src; }); }, 900);
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const { toast, showTab, renderPills, bumpWithActive, day, pad, buildPager, pageCount,
          notifyShimteo,
          pauseNikayaTts, hasSpeech, refreshLoadedPage } = ctx;
  const { loadSavedIds, loadSavedCont, persistSavedIds, savedPickerItems, savedPickerRemoveSaved, savedPickerToggleSaved, savedPickerRotateTo, savedPickerResolveStartCont, savedPickerSentenceChunks, savedPickerShortTitle, savedPickerForgetSaved, updateSavedRotaryTitles, createSavedScrollGuard, highlightSavedChunk, speakSavedChunk, createSavedPicker, savedTtsAudioStart, savedTtsAudioStop, savedTtsCancelSpeech } = ctx.saved;
  const PAGE_SIZE = 5;
  const todayKey = () => ctx.getToday();
  let todayOpen = false;
  $$('[data-quick]').forEach(b => b.addEventListener('click', () => ctx.startQuickBreath(Number(b.dataset.quick))));

/* ============================================================
   Panel 1 — 오늘의 글
   ============================================================ */
let posts = [];
let currentPostId = null;
/* 지난 글 글 듣기 저장 : 이 기기 브라우저에만 저장합니다(DB 아님) */
const TTS_SAVED_LS = 'shimteo.tts.saved';
let ttsSavedIds = [];
let ttsSavedDoneIds = new Set(); /* 완료 초록 표시는 메모리에만 둡니다(새로고침하면 사라짐) */
let ttsSavedHistoryIds = []; /* 로터리 표시용: 듣기가 지나간 저장글 순서(메모리만) */
let ttsSavedPickerOrderIds = []; /* 로터리 한 줄 순서: 들은 글과 남은 글을 섞어도 위아래 순차가 흔들리지 않게 따로 유지합니다(메모리만) */
let ttsSavedCont = false;
let arcEntrySavedOrder = null; /* 새로 들어온 시점의 저장 순서: 지난 글 앞에 이 순서대로 보여줍니다(세션 중 저장/해제해도 순서는 그대로) */
/* 이어듣기 체크는 새로고침·재실행해도 기기에 저장된 상태로 복원합니다 */
ttsSavedIds = loadSavedIds(TTS_SAVED_LS, id => typeof id === 'string' && id);
ttsSavedCont = loadSavedCont(TTS_SAVED_LS);
function persistTtsSaved(){ persistSavedIds(TTS_SAVED_LS, ttsSavedIds, ttsSavedCont); }
function reconcileTtsSavedPickerOrder(){
  /* 로터리 목록은 단순히 '들은 글 전체 + 남은 글'로 다시 만들면 안 됩니다.
     들은 글 중 앞의 글을 다시 고르면 뒤에 들었던 글이 그 위로 튀어
     위아래 순차가 틀어집니다. 이미 잡힌 한 줄 순서는 그대로 두고,
     새로 들어온 글만 뒤에 붙이고 빠진 글만 덜어냅니다. */
  ttsSavedPickerOrderIds = savedPickerItems(ttsSavedIds, ttsSavedHistoryIds, ttsSavedPickerOrderIds);
  return [...ttsSavedPickerOrderIds];
}
let ttsSavedMode = false;
let ttsSavedIdx = 0;
let ttsSavedCurrentRemoved = false;
/* 저장글이 남아 있을 때 다른 글을 읽거나 들으면 저장글 이어재생 체크를 해제합니다.
   저장글 자체를 재생·표시할 때는 체크 상태를 건드리지 않습니다. */
function uncheckTtsSavedContForOther(id){
  if (!ttsSavedIds.length) return;
  if (id && ttsSavedIds.includes(id)) return;
  const chk = $('#ttsContChk');
  const changed = ttsSavedCont || !!(chk && chk.checked);
  ttsSavedCont = false;
  if (typeof ttsSavedPicker !== 'undefined' && ttsSavedPicker) ttsSavedPicker.syncCont();
  else if (chk) chk.checked = false;
  if (changed) persistTtsSaved();
}
/* 슬라이딩·길게 누르기·바깥 누름으로 끝난 제스처 뒤에 브라우저가 보내는
   click 한 번만 받아 버리기 위한 상태입니다. 시간으로 재지 않습니다:
   그 click이 오면 소비하고, 오지 않은 채 다음 pointerdown이 오면
   지난 제스처는 click이 없었던 것이므로 그 자리에서 풉니다.
   덕분에 레이어가 뜨자마자 누른 정상 클릭은 막히지 않습니다. */
let arcAwaitingGestureClick = false;
function syncTtsSavedMark(id){
  $$('.arc-item').forEach(b => {
    if (b.dataset.postId !== String(id)) return;
    const on = ttsSavedIds.includes(id);
    b.classList.toggle('saved', on);
    b.classList.toggle('saved-done', !on && ttsSavedDoneIds.has(id));
    b.setAttribute('aria-pressed', String(on));
  });
}
function removeTtsSaved(id, markDone){
  const i = savedPickerRemoveSaved({
    saved:()=>ttsSavedIds, setSaved:v=>{ ttsSavedIds = v; },
    history:()=>ttsSavedHistoryIds, setHistory:v=>{ ttsSavedHistoryIds = v; },
    done:()=>ttsSavedDoneIds
  }, id, markDone);
  if (i < 0) return false;
  if (ttsSavedMode && i < ttsSavedIdx) ttsSavedIdx--;
  else if (ttsSavedMode && i === ttsSavedIdx) ttsSavedCurrentRemoved = true;
  syncTtsSavedMark(id);
  if (!ttsSavedIds.length) {
    hideArcSavedLayer();
    /* 재생 중이면 끝날 때 저장 재생으로 마무리하도록 모드를 유지합니다 */
    if (!ttsPlaying && !ttsPaused) ttsSavedMode = false;
  }
  persistTtsSaved();
  if (typeof updateTtsContLabel === 'function') updateTtsContLabel();
  return true;
}
/* 저장 여부와 상관없이 듣기가 끝나면 초록으로 표시합니다(메모리만, 새로고침하면 사라짐).
   저장 목록에 있던 글은 다 들은 것으로 보고 목록에서 뺍니다. */
function markTtsDone(id){
  if (!id) return;
  if (ttsSavedIds.includes(id)) { removeTtsSaved(id, true); return; }
  ttsSavedDoneIds.add(id);
  syncTtsSavedMark(id);
}
function toggleTtsSaved(id){
  const added = savedPickerToggleSaved({
    saved:()=>ttsSavedIds, setSaved:v=>{ ttsSavedIds = v; },
    history:()=>ttsSavedHistoryIds, setHistory:v=>{ ttsSavedHistoryIds = v; },
    done:()=>ttsSavedDoneIds,
    order:()=>ttsSavedPickerOrderIds, setOrder:v=>{ ttsSavedPickerOrderIds = v; },
    remove:removeTtsSaved,
    onAdd:()=>reconcileTtsSavedPickerOrder()
  }, id);
  if (!added){ toast('글 듣기 저장을 취소했어요'); return false; }
  persistTtsSaved();
  syncTtsSavedMark(id);
  if (typeof updateTtsContLabel === 'function') updateTtsContLabel();
  return true;
}
/* 저장 직후 누른 자리에 띄우는 레이어 : 전체 삭제 / 해당 글 삭제 / 재생 */
let arcSavedLayer = null;
let arcSavedDelAllBtn = null;
let arcSavedPlayBtn = null;
let arcSavedTargetId = null;
let arcSavedLayerScrollY = 0;
function hideArcSavedLayer(){
  if (arcSavedLayer) arcSavedLayer.hidden = true;
  /* 레이어가 닫히면 지난 제스처의 click 대기 상태도 함께 버립니다.
     이 상태가 다음 레이어까지 남아 있으면 메뉴를 눌러도 그 click이
     소비되어 잠시 먹통이 됩니다. 바깥 누름으로 닫는 경우는 아래
     핸들러가 닫은 뒤에 대기 상태를 다시 세우므로 그대로 유지됩니다. */
  arcAwaitingGestureClick = false;
}
/* 제스처 뒤 click 소비와 레이어 바깥 누름 닫기는 레이어가 처음 만들어지기
   전(첫 슬라이딩)에도 동작해야 하므로 여기서 한 번만 등록합니다. */
document.addEventListener('pointerdown', e=>{
  /* 지난 제스처의 click이 있었다면 이 pointerdown보다 먼저 도착했으므로,
     아직 남아 있는 대기 상태는 click이 없었던 제스처의 것입니다.
     새 누름을 막지 않도록 여기서 풉니다. */
  arcAwaitingGestureClick = false;
  if (arcSavedLayer && !arcSavedLayer.hidden && !arcSavedLayer.contains(e.target)){
    hideArcSavedLayer();
    arcAwaitingGestureClick = true;
    /* 지난글 카드 위 누름은 막지 않습니다. 레이어를 닫은 채 바로
       다음 글을 슬라이딩·길게 누를 수 있어야 하고, 그냥 탭한 경우의
       click 한 번은 아래 캡처 핸들러가 소비해 원글이 열리지 않습니다.
       카드 밖 바깥 첫 누름만 닫기로 소비합니다. */
    if (!(e.target.closest && e.target.closest('.arc-item'))) e.stopPropagation();
  }
}, true);
document.addEventListener('click', e=>{
  if (e.detail === 0) return; /* 키보드 Enter/Space는 그대로 */
  /* 레이어 메뉴는 pointerup에서 이미 실행됐으므로, 그 뒤 따라오는 click은
     대기 상태일 때 여기서 소비합니다. 메뉴를 새로 누른 경우는 pointerdown
     캡처가 대기 상태를 먼저 풀므로 정상 실행이 막히지 않습니다. */
  if (arcSavedLayer && arcSavedLayer.contains(e.target) && !arcAwaitingGestureClick) return;
  if (!arcAwaitingGestureClick) return;
  arcAwaitingGestureClick = false;
  e.preventDefault(); e.stopPropagation();
}, true);
function clearTtsSaved(){
  ttsSavedIds = [];
  ttsSavedHistoryIds = [];
  ttsSavedPickerOrderIds = [];
  persistTtsSaved();
  ttsSavedIdx = 0; ttsSavedCurrentRemoved = false;
  $$('.arc-item.saved').forEach(b => { b.classList.remove('saved'); b.setAttribute('aria-pressed', 'false'); });
  hideArcSavedLayer();
  if (ttsSavedMode && typeof stopTts === 'function') stopTts();
  ttsSavedMode = false;
  if (typeof updateTtsContLabel === 'function') updateTtsContLabel();
  toast('저장된 글을 모두 지웠어요');
}
function showArcSavedLayer(x, y, id){
  if (!ttsSavedIds.length) return;
  /* 레이어를 연 제스처의 click 대기는 새 레이어로 넘기지 않습니다.
     그 click이 카드에 닿아도 레이어가 떠 있는 동안은 원글이 열리지
     않으므로(카드 click 핸들러의 가드), 대기를 남길 필요가 없습니다.
     남겨 두면 곧바로 누른 메뉴 click이 소비되어 먹통이 됩니다. */
  arcAwaitingGestureClick = false;
  arcSavedTargetId = id;
  if (!arcSavedLayer) {
    arcSavedLayer = document.createElement('div');
    arcSavedLayer.className = 'arc-saved-layer';
    arcSavedLayer.setAttribute('role', 'menu');
    arcSavedLayer.setAttribute('aria-label', '저장된 글');
    const arcIcon = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
    const delAllBtn = document.createElement('button');
    arcSavedDelAllBtn = delAllBtn;
    delAllBtn.type = 'button'; delAllBtn.className = 'del';
    delAllBtn.innerHTML = arcIcon('<path d="M8 4h9a2 2 0 0 1 2 2v13l-4.5-3L10 19V6"/><path d="M5 7v13l3-2"/>') + '<span>전체 저장 해제</span>';
    delAllBtn.setAttribute('role', 'menuitem');
    const delOneBtn = document.createElement('button');
    delOneBtn.type = 'button'; delOneBtn.className = 'del';
    delOneBtn.innerHTML = arcIcon('<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/><path d="M9.5 9.5h5"/>') + '<span>이 글 저장 해제</span>';
    delOneBtn.setAttribute('role', 'menuitem');
    const playBtn = document.createElement('button');
    arcSavedPlayBtn = playBtn;
    playBtn.type = 'button';
    playBtn.setAttribute('role', 'menuitem');
    /* 메뉴는 레이어 안에서 새로 시작한 누름의 pointerup에서 바로 실행합니다.
       슬라이딩으로 연 제스처의 click이 늦게 도착하거나 브라우저가 첫
       click을 버려도, 뜨자마자 누른 메뉴가 먹통이 되지 않습니다.
       실행 뒤 따라오는 click 한 번은 대기 상태로 소비해 바닥 원글로
       새지 않게 하고, 다음 pointerdown이 오면 대기 상태는 풀립니다. */
    const bindArcSavedBtn = (btn, fn)=>{
      let downId = null;
      btn.addEventListener('pointerdown', e=>{ downId = e.pointerId; });
      btn.addEventListener('pointercancel', ()=>{ downId = null; });
      btn.addEventListener('pointerup', e=>{
        if (downId === null || e.pointerId !== downId) return;
        downId = null;
        const r = btn.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        e.preventDefault(); e.stopPropagation();
        fn();
        arcAwaitingGestureClick = true;
      });
      btn.addEventListener('click', e=>{
        e.preventDefault(); e.stopPropagation();
        if (e.detail === 0) fn(); /* 키보드 Enter/Space */
      });
    };
    bindArcSavedBtn(delAllBtn, clearTtsSaved);
    bindArcSavedBtn(delOneBtn, ()=>{
      hideArcSavedLayer();
      if (arcSavedTargetId && removeTtsSaved(arcSavedTargetId)) toast('해당 글을 저장에서 지웠어요');
      arcSavedTargetId = null;
    });
    bindArcSavedBtn(playBtn, ()=>{ hideArcSavedLayer(); if (typeof startSavedTts === 'function') startSavedTts(); });
    arcSavedLayer.append(delAllBtn, delOneBtn, playBtn);
    document.body.appendChild(arcSavedLayer);
    /* 레이어 안 터치는 바닥 원글로 전파하지 않습니다 */
    ['pointerdown','pointerup','click'].forEach(ev =>
      arcSavedLayer.addEventListener(ev, e=>{ e.stopPropagation(); }));
    document.addEventListener('keydown', e=>{ if (e.key === 'Escape') hideArcSavedLayer(); });
    window.addEventListener('scroll', ()=>{
      if (Math.abs(window.scrollY - arcSavedLayerScrollY) > 24) hideArcSavedLayer();
    }, { passive:true });
    window.addEventListener('resize', hideArcSavedLayer);
  }
  if (arcSavedDelAllBtn) arcSavedDelAllBtn.style.display = ttsSavedIds.length >= 2 ? '' : 'none';
  if (arcSavedPlayBtn) arcSavedPlayBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.6"/><rect x="17" y="14" width="4" height="6" rx="1.6"/></svg><span>' + (ttsSavedIds.length >= 2 ? `저장된 글 ${ttsSavedIds.length}편 듣기` : '저장된 글 듣기') + '</span>';
  arcSavedLayer.hidden = false;
  arcSavedLayerScrollY = window.scrollY;
  const w = arcSavedLayer.offsetWidth, h = arcSavedLayer.offsetHeight;
  const left = Math.min(Math.max(8, x - w / 2), Math.max(8, window.innerWidth - w - 8));
  const fingerGap = 40;
  let top = y - h - fingerGap - 5;
  if (top < 8) top = y + fingerGap;
  if (top + h > window.innerHeight - 8) top = window.innerHeight - h - 8;
  arcSavedLayer.style.left = left + 'px';
  arcSavedLayer.style.top = Math.max(8, top) + 'px';
}
function attachArcLongPress(b, post){
  /* 길게 누르기(350ms) 저장 토글 + 좌우 슬라이딩: 오른쪽=저장, 왼쪽=저장 해제.
     세로 움직임은 touch-action:pan-y 로 스크롤이 그대로 되고,
     가로로 확실히 밀 때만 카드가 손가락을 따라옵니다. */
  let timer = null, sx = 0, sy = 0, dx = 0, rawDx = 0, slideOffset = 0, sliding = false, longFired = false, activeId = null;
  let slideFrame = 0, slideDir = 0, returnTimer = null;
  const SLIDE_ON = 44; /* 이만큼 밀고 놓으면 저장/해제가 확정됩니다 */
  const cancel = ()=>{ if (timer) { clearTimeout(timer); timer = null; } };
  /* 이동은 프레임마다 한 번만 transform 으로 반영합니다(레이아웃·그림자 재계산 없음) */
  const paintSlide = ()=>{
    slideFrame = 0;
    b.style.transform = 'translate3d(' + dx + 'px,0,0)';
  };
  const queueSlide = ()=>{ if (!slideFrame) slideFrame = requestAnimationFrame(paintSlide); };
  const resetSlide = ()=>{
    const returning = sliding && dx !== 0;
    sliding = false; dx = 0; rawDx = 0; slideDir = 0;
    if (slideFrame) { cancelAnimationFrame(slideFrame); slideFrame = 0; }
    b.classList.remove('arc-pressing','arc-sliding','arc-slide-save','arc-slide-remove');
    if (returning) {
      /* 손을 떼면 제자리로 부드럽게 돌아갑니다 */
      b.classList.add('arc-slide-return');
      b.style.transform = '';
      clearTimeout(returnTimer);
      returnTimer = setTimeout(()=>{ returnTimer = null; b.classList.remove('arc-slide-return'); }, 200);
    } else {
      b.style.transform = '';
    }
  };
  b.addEventListener('pointerdown', e=>{
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    sx = e.clientX; sy = e.clientY; dx = 0; rawDx = 0; slideDir = 0; sliding = false; longFired = false; activeId = e.pointerId; cancel();
    /* 누른 카드만 미리 합성 레이어로 올려 첫 움직임의 끊김을 줄입니다 */
    clearTimeout(returnTimer); returnTimer = null;
    b.classList.remove('arc-slide-return');
    b.style.transform = '';
    b.classList.add('arc-pressing');
    timer = setTimeout(()=>{
      timer = null; longFired = true;
      b.classList.remove('arc-pressing');
      const added = toggleTtsSaved(post.id);
      syncTtsSavedMark(post.id);
      if (added && ttsSavedIds.length) showArcSavedLayer(sx, sy, post.id);
      try { if (navigator.vibrate) navigator.vibrate(15); } catch(err){}
    }, 350);
  });
  b.addEventListener('pointermove', e=>{
    if (activeId !== null && e.pointerId !== activeId) return;
    const mx = e.clientX - sx, my = e.clientY - sy;
    if (timer && Math.hypot(mx, my) > 10) cancel();
    if (longFired) return;
    if (!sliding){
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my) * 1.2){
        sliding = true;
        /* 판정에 쓴 거리만큼 빼고 시작해 카드가 툭 튀지 않게 합니다.
           저장/해제 확정 거리는 손가락 전체 이동(rawDx) 기준 그대로입니다 */
        slideOffset = mx;
        b.classList.add('arc-sliding');
        try { b.setPointerCapture(e.pointerId); } catch(err){}
      } else return;
    }
    rawDx = mx;
    dx = Math.max(-72, Math.min(72, mx - slideOffset));
    queueSlide();
    const dir = rawDx > 8 ? 1 : (rawDx < -8 ? -1 : 0);
    if (dir !== slideDir) {
      slideDir = dir;
      b.classList.toggle('arc-slide-save', dir > 0);
      b.classList.toggle('arc-slide-remove', dir < 0);
    }
  }, { passive:true });
  const finish = (apply)=>{
    cancel(); activeId = null;
    if (!sliding) {
      b.classList.remove('arc-pressing');
      /* 길게 눌러 레이어를 연 손가락의 해제는 팝업/원글 클릭이 아닙니다.
         뒤따라오는 click 한 번만 소비합니다. */
      if (longFired && apply) arcAwaitingGestureClick = true;
      return;
    }
    const moved = rawDx;
    resetSlide();
    if (!apply) return;
    if (moved >= SLIDE_ON){
      if (!ttsSavedIds.includes(post.id)){
        toggleTtsSaved(post.id);
        syncTtsSavedMark(post.id);
      }
      /* 이미 저장된 글을 다시 오른쪽으로 밀어도 저장 레이어를 보여줍니다 */
      if (ttsSavedIds.includes(post.id)) showArcSavedLayer(sx, sy, post.id);
      try { if (navigator.vibrate) navigator.vibrate(15); } catch(err){}
    } else if (moved <= -SLIDE_ON){
      if (ttsSavedIds.includes(post.id)){
        removeTtsSaved(post.id);
        toast('글 듣기 저장을 취소했어요');
        try { if (navigator.vibrate) navigator.vibrate(15); } catch(err){}
      }
    }
    /* 슬라이딩 뒤 따라오는 click 한 번만 소비합니다. 레이어를 띄운 뒤에
       세워야 그 click이 메뉴로 처리되지 않고, 메뉴를 새로 누르면
       pointerdown 캡처가 이 상태를 풀어 바로 실행됩니다. */
    arcAwaitingGestureClick = true;
  };
  b.addEventListener('pointerup', ()=>finish(true));
  b.addEventListener('pointercancel', ()=>finish(false));
  b.addEventListener('lostpointercapture', ()=>{ if (sliding) finish(false); });
  b.addEventListener('pointerleave', ()=>{ if (!sliding) { cancel(); activeId = null; b.classList.remove('arc-pressing'); } });
  b.addEventListener('contextmenu', e=>{ if (timer || sliding || longFired) e.preventDefault(); });
}
let arcPage = 1;
let arcImgReadyAt = 0; /* 지난 글 그림 지연은 첫 화면 한 번만 */

function slotClass(s){
  if (s === '아침') return 'morning'; if (s === '점심') return 'noon';
  if (s === '저녁') return 'evening'; if (s === '오후') return 'afternoon'; return '';
}
function slotKey(s){
  const c = slotClass(s);
  return c ? `seal ${c}` : 'seal';
}

let heroViewKakao = false;
function heroViewPost(p){
  return (heroViewKakao && p && String(p.kBody || '').trim())
    ? Object.assign({}, p, { title: p.kTitle || p.title, body: p.kBody })
    : p;
}
function renderHero(p, opts){
  if (!(opts && opts.keepKakao)) heroViewKakao = false;
  if (!(opts && opts.keepSavedCont)) uncheckTtsSavedContForOther(p.id);
  if (!(opts && opts.keepTts) && typeof stopTts === 'function') stopTts();
  currentPostId = p.id;
  if (!(opts && opts.skipCache)){
    try { localStorage.setItem('shimteo.hero.cache.v1', JSON.stringify(p)); } catch(e){}
  }
  const viewPost = heroViewPost(p);
  const img = $('#heroImg');
  img.src = p.img; img.alt = `${viewPost.title} 그림`;
  const sl = $('#heroSlot'); sl.textContent = p.slot; sl.className = slotKey(p.slot);
  $('#heroDate').textContent = p.date.replace(/-/g,'.').replace(' ', ' · ');
  $('#heroTitle').textContent = viewPost.title;
  { const hs = $('#heroSrc'), hi = $('#heroSrcIn');
    hi.textContent = p.sourceDetail || p.source || '';
    requestAnimationFrame(() => {
      const over = hi.scrollWidth - hs.clientWidth;
      hs.classList.toggle('marquee', over > 4);
      if (over > 4) hs.style.setProperty('--hero-src-x', (-over) + 'px');
    });
  }
  const altGroup = $('#heroAltGroup');
  if (altGroup){
    const hasK = !!(p && String(p.kBody || '').trim());
    altGroup.hidden = !hasK;
    if (hasK){
      const slot = p.slot || '';
      const b1 = $('#heroAlt1'), b2 = $('#heroAlt2');
      b1.textContent = slot + ' 1장'; b2.textContent = slot + ' 2장';
      b1.classList.toggle('is-on', !heroViewKakao); b2.classList.toggle('is-on', heroViewKakao);
      b1.setAttribute('aria-pressed', String(!heroViewKakao)); b2.setAttribute('aria-pressed', String(heroViewKakao));
      b1.setAttribute('aria-label', slot + ' 1장 보기'); b2.setAttribute('aria-label', slot + ' 2장 보기');
      b1.onclick = () => { if (heroViewKakao){ heroViewKakao = false; renderHero(p, { keepKakao: true, keepSavedCont: true, skipCache: true, fade: true }); } };
      b2.onclick = () => { if (!heroViewKakao){ heroViewKakao = true; renderHero(p, { keepKakao: true, keepSavedCont: true, skipCache: true, fade: true }); } };
    }
  }
  if (opts && opts.fade){
    const hb = panelEl.querySelector('.hero-body');
    if (hb){ hb.classList.remove('hero-fade-in'); void hb.offsetWidth; hb.classList.add('hero-fade-in'); }
  }
  if (typeof renderHeroBodyTts === 'function') renderHeroBodyTts(viewPost, p);
  else $('#heroBody').textContent = viewPost.body;
  renderArchive();
  renderReadState();
  if (typeof updateTtsContLabel === 'function') updateTtsContLabel(p);
  if (typeof window.syncHeroTilt === 'function') window.syncHeroTilt();
}

const ARC_VIEW_LS = 'shimteo.arc.view';
let arcViewMode = 'list';
let arcGridLimit = 6;
try { if (localStorage.getItem(ARC_VIEW_LS) === 'grid') arcViewMode = 'grid'; } catch (e){}
function renderArchive(){
  const box = $('#archive'); box.textContent = '';
  let rest = posts.filter(p => p.id !== currentPostId);
  /* 새로 들어올 때 저장글이 있었으면 저장된 순차 먼저, 그 이어 글들을 원래 순서로 보여줍니다 */
  if (arcEntrySavedOrder && arcEntrySavedOrder.length){
    const rank = new Map(arcEntrySavedOrder.map((id, i) => [id, i]));
    rest = [...rest].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : Infinity;
      const rb = rank.has(b.id) ? rank.get(b.id) : Infinity;
      return ra === rb ? 0 : ra - rb;
    });
  }
  $('#arcCount').textContent = `최근 ${posts.length}편`;
  syncArcView();
  let pageItems;
  const moreWrap = $('#arcMoreWrap');
  const moreBtn = $('#arcMoreBtn');
  if (arcViewMode === 'grid'){
    $('#arcPager').hidden = true;
    if (arcGridLimit < 6) arcGridLimit = 6;
    pageItems = rest.slice(0, arcGridLimit);
    const remain = rest.length - pageItems.length;
    if (moreWrap && moreBtn){
      moreWrap.hidden = remain <= 0;
      if (remain > 0) moreBtn.textContent = `더 보기 (${Math.min(6, remain)}편 더 · 남은 ${remain}편)`;
    }
  } else {
    if (moreWrap) moreWrap.hidden = true;
    const pages = pageCount(rest.length);
    if (arcPage > pages) arcPage = pages;
    if (arcPage < 1) arcPage = 1;
    buildPager($('#arcPager'), rest.length, arcPage, p => { arcPage = p; renderArchive(); });
    pageItems = rest.slice((arcPage - 1) * PAGE_SIZE, arcPage * PAGE_SIZE);
  }
  pageItems.forEach(p=>{
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'arc-item' + (ttsSavedIds.includes(p.id) ? ' saved' : (ttsSavedDoneIds.has(p.id) ? ' saved-done' : ''));
    b.dataset.postId = p.id;
    b.setAttribute('aria-pressed', String(ttsSavedIds.includes(p.id)));
    b.title = '길게 누르거나 오른쪽으로 밀면 글 듣기 저장, 왼쪽으로 밀면 저장 해제';
    attachArcLongPress(b, p);
    const im = document.createElement('img'); im.alt = ''; im.decoding = 'async';
    if (!arcImgReadyAt) arcImgReadyAt = Date.now() + 900;
    if (Date.now() >= arcImgReadyAt) { im.src = p.img; im.loading = 'eager'; }
    else { im.dataset.src = p.img; im.loading = 'lazy'; }
    const wrap = document.createElement('span'); wrap.style.minWidth = '0'; wrap.style.flex = '1';
    const t = document.createElement('span'); t.className = 't'; t.textContent = p.title;
    const d = document.createElement('span'); d.className = 'd'; d.textContent = [p.date.replace(/-/g,'.'), p.slot, p.source].filter(Boolean).join(' · ');
    wrap.append(t, d);
    const go = document.createElement('span'); go.className = 'go'; go.textContent = '읽기 →';
    b.append(im, wrap, go);
    b.addEventListener('click', ()=>{
      /* 슬라이딩·길게 누르기·바깥 누름 뒤의 click은 문서 캡처 단계에서
         이미 소비됐습니다. 레이어가 떠 있는 동안의 원글 클릭만 막습니다. */
      if (arcSavedLayer && !arcSavedLayer.hidden) return;
      b.classList.add('arc-toss');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(()=>{
        renderHero(p);
        const h = $('.hero');
        if (h){ h.classList.remove('hero-land'); void h.offsetWidth; h.classList.add('hero-land'); }
        armReadSentinel();
      }, 240);
    });
    box.appendChild(b);
  });
  /* 지난 글 그림은 첫 화면 뒤 한 번만 늦추고, 페이징부터는 바로 보여줍니다 */
  const arcWait = arcImgReadyAt - Date.now();
  if (arcWait > 0) setTimeout(()=>{ box.querySelectorAll('img[data-src]').forEach(im=>{ im.loading = 'eager'; im.src = im.dataset.src; delete im.dataset.src; }); }, arcWait);
}
function syncArcView(){
  const box = $('#archive');
  const btn = $('#arcViewToggle');
  if (box) box.classList.toggle('grid', arcViewMode === 'grid');
  if (!btn) return;
  const isGrid = arcViewMode === 'grid';
  btn.setAttribute('aria-label', isGrid ? '목록형으로 보기' : '바둑판형으로 보기');
  btn.title = isGrid ? '목록형으로 보기' : '바둑판형으로 보기';
  btn.innerHTML = isGrid
    ? '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2.5 4h11M2.5 8h11M2.5 12h11"/></svg>'
    : '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>';
}
$('#arcViewToggle').addEventListener('click', ()=>{
  arcViewMode = (arcViewMode === 'grid') ? 'list' : 'grid';
  if (arcViewMode === 'grid') arcGridLimit = 6;
  try { localStorage.setItem(ARC_VIEW_LS, arcViewMode); } catch (e){}
  renderArchive();
});
if ($('#arcMoreBtn')){
  $('#arcMoreBtn').addEventListener('click', ()=>{
    arcGridLimit += 6;
    renderArchive();
  });
}

function renderReadState(){
  const d = day(todayKey());
  const btn = $('#readBtn'), note = $('#readNote');
  if (d.read){
    btn.classList.remove('primary'); btn.classList.add('done');
    btn.textContent = '✓ 오늘의 글을 마음으로 읽었습니다';
    btn.setAttribute('aria-disabled','true');
    note.textContent = '지난 글도 언제든 다시 보실 수 있어요 🪷';
    btn.disabled = false;
  } else {
    btn.classList.add('primary'); btn.classList.remove('done');
    btn.textContent = '오늘의 글 마음으로 읽었습니다 ✓';
    note.textContent = '글을 끝까지 읽고 이 버튼을 누르면 오늘의 ‘글 읽기’가 채워집니다.';
  }
  renderPills();
}

function markRead(silent){
  uncheckTtsSavedContForOther(currentPostId);
  const d = day(todayKey());
  if (d.read) { menuBadgePostSeen(); renderPills(); return; }
  d.read = true; ctx.save();
  menuBadgePostSeen();
  renderReadState(); refreshLoadedPage('cal');
  bumpWithActive(d, 'readCount');
  if (!silent) toast('오늘의 글을 마음에 담았습니다 🪷');
}
$('#readBtn').addEventListener('click', ()=> {
  if (day(todayKey()).read) { menuBadgePostSeen(); toast('오늘의 글은 이미 마음에 담았습니다'); return; }
  markRead();
});

/* 스크롤로 글을 끝까지 읽으면 자동으로 채움 */
let readTimer = null, readObserver = null;
function armReadSentinel(){
  if (readObserver) readObserver.disconnect();
  /* 아침에 이미 읽었어도, 새 글 new 배지가 남아 있으면 끝까지 스크롤했을 때 배지만 조용히 해제합니다 */
  const pBadge = $('#postMenuBadge');
  const badgeOn = !!(pBadge && !pBadge.hidden);
  if (day(todayKey()).read && !badgeOn) return;
  const target = $('#readSentinel');
  if (!target || !('IntersectionObserver' in window)) return;
  readObserver = new IntersectionObserver(entries=>{
    entries.forEach(en=>{
      if (en.isIntersecting && !day(todayKey()).read){
        clearTimeout(readTimer);
        readTimer = setTimeout(()=>{ if (!day(todayKey()).read) markRead(true); }, 2500);
      } else if (en.isIntersecting && day(todayKey()).read && badgeOn){
        clearTimeout(readTimer);
        readTimer = setTimeout(()=>{ const b = $('#postMenuBadge'); if (b && !b.hidden) menuBadgePostSeen(); }, 2500);
      } else { clearTimeout(readTimer); }
    });
  }, { threshold: 0.9 });
  readObserver.observe(target);
}

/* ---------- 글 듣기 (브라우저 기본 TTS + 화면 꺼짐 방지 + 자동 읽음/이어 듣기) ---------- */
const TTS_CONT_LS = 'shimteo.tts.cont', TTS_BG_LS = 'shimteo.tts.bg';
const TTS_BG_SRCS = {
  meditation: ['audio/radio/meditation1.mp3','audio/radio/meditation2.mp3','audio/radio/meditation3.mp3','audio/radio/meditation4.mp3','audio/radio/meditation5.mp3','audio/radio/meditation6.mp3','audio/radio/meditation7.mp3','audio/radio/meditation8.mp3','audio/radio/meditation9.mp3','audio/radio/meditation10.mp3','audio/radio/meditation11.mp3','audio/radio/meditation12.mp3','audio/radio/meditation13.mp3','audio/radio/meditation14.mp3','audio/radio/meditation15.mp3'],
  nature: ['audio/radio/nature1.mp3','audio/radio/nature2.mp3','audio/radio/nature3.mp3','audio/radio/nature4.mp3','audio/radio/nature5.mp3','audio/radio/nature6.mp3','audio/radio/nature7.mp3','audio/radio/nature8.mp3','audio/radio/nature9.mp3','audio/radio/nature10.mp3','audio/radio/nature11.mp3','audio/radio/nature12.mp3','audio/radio/nature13.mp3','audio/radio/nature14.mp3']
};
let ttsBgLastSrc = '';
function pickTtsBgSrc(mode){
  const list = TTS_BG_SRCS[mode];
  if (!Array.isArray(list) || !list.length) return '';
  const pool = list.length > 1 ? list.filter(u => u !== ttsBgLastSrc) : list;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  ttsBgLastSrc = pick;
  return pick;
}
const TTS_BG_LABELS = { off: '라디오 끄기', meditation: '라디오 명상 (글 끝나면 꺼짐)', nature: '라디오 자연 (글 끝나면 꺼짐)', keep: '기존 라디오 계속 듣기' };
const TTS_BG_SHORT = { off: '끄기', meditation: '명상', nature: '자연', keep: '계속' };
let ttsPlaying = false, ttsPaused = false, ttsQueue = [], ttsIdx = 0, ttsGen = 0, ttsWakeLock = null, ttsNextTimer = null, ttsHeardIds = new Set(), ttsLineEls = [], ttsBgMode = 'off';
let ttsScrollGuard = null; /* 공통 스크롤 5초 대기(아래에서 만듭니다) */
let ttsRadioDucked = false, ttsRadioOrigVol = 1, ttsRadioFadeTimer = null;
function duckExistingRadioForTts(){
  /* 복원 페이드 도중 다시 덕킹하면(처음부터 다시 듣기 등) 현재 낮아진 볼륨을
     원래 볼륨으로 덮어쓰지 않습니다. 페이드가 향하던 원래 볼륨을 그대로 둡니다. */
  const restoring = !!ttsRadioFadeTimer;
  clearInterval(ttsRadioFadeTimer); ttsRadioFadeTimer = null;
  if (!ctx.radio.audio() || ctx.radio.audio().paused || !ctx.radio.playBtn() || ctx.radio.playBtn().dataset.state !== 'playing') return;
  if (!ttsRadioDucked && !restoring) ttsRadioOrigVol = typeof ctx.radio.audio().volume === 'number' ? ctx.radio.audio().volume : 1;
  ttsRadioDucked = true;
  const target = Math.max(0, Math.min(1, ttsRadioOrigVol * 0.15));
  try { ctx.radio.audio().volume = target; } catch(e){}
  if (Math.abs(ctx.radio.audio().volume - target) > 0.05) {
    ttsRadioDucked = false;
    if (typeof ctx.radio.stop === 'function') ctx.radio.stop({ keep: true });
    toast('이 기기는 볼륨 조절이 제한되어 상단 라디오를 멈추었어요');
  }
}
function restoreExistingRadioForTts(){
  clearInterval(ttsRadioFadeTimer); ttsRadioFadeTimer = null;
  if (!ttsRadioDucked) return;
  ttsRadioDucked = false;
  const start = typeof ctx.radio.audio().volume === 'number' ? ctx.radio.audio().volume : 0.15;
  const end = ttsRadioOrigVol;
  let step = 0; const steps = 50;
  ttsRadioFadeTimer = setInterval(()=>{
    step++;
    if (!ctx.radio.audio() || ctx.radio.audio().paused || ttsPlaying) { clearInterval(ttsRadioFadeTimer); ttsRadioFadeTimer = null; return; }
    const v = start + (end - start) * (step / steps);
    try { ctx.radio.audio().volume = Math.max(0, Math.min(1, v)); } catch(e){}
    if (step >= steps) { clearInterval(ttsRadioFadeTimer); ttsRadioFadeTimer = null; }
  }, 100);
}
function stopRadioForTts(){
  if (ttsBgMode === 'keep') {
    duckExistingRadioForTts();
    return;
  }
  if (typeof ctx.radio.playBtn() !== 'undefined' && ctx.radio.playBtn() && (ctx.radio.playBtn().dataset.state === 'playing' || ctx.radio.playBtn().dataset.state === 'loading')) {
    if (typeof ctx.radio.stop === 'function') ctx.radio.stop({ keep: true });
    if (ttsBgMode === 'meditation') toast('라디오를 멈추고 명상 배경음으로 바꿔 들려드려요', 4000);
    else if (ttsBgMode === 'nature') toast('라디오를 멈추고 자연 배경음으로 바꿔 들려드려요', 4000);
    else toast('글 듣기를 위해 라디오를 멈추었습니다', 4000);
  }
}
ttsScrollGuard = createSavedScrollGuard({
  isPlaying:()=>ttsPlaying,
  getLayer:()=>(typeof ttsSavedPicker !== 'undefined' && ttsSavedPicker) ? ttsSavedPicker.layer : null
});
function renderHeroBodyTts(post, basePost){
  const box = $('#heroBody');
  if (!box) return;
  const orig = basePost || post;
  const hasK = !!(orig && String(orig.kBody || '').trim());
  box.textContent = '';
  ttsLineEls = [];
  if (post && post.title) ttsLineEls.push($('#heroTitle'));
  const lines = String((post && post.body) || '').split('\n');
  lines.forEach((line, li) => {
    if (li > 0) box.appendChild(document.createTextNode('\n'));
    const t = line.trim();
    if (!t) return;
    const parts = t.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [t];
    parts.forEach((s, pi) => {
      const x = s.trim();
      if (!x) return;
      if (pi > 0) box.appendChild(document.createTextNode(' '));
      const sp = document.createElement('span');
      sp.className = 'tts-line';
      sp.textContent = x;
      box.appendChild(sp);
      ttsLineEls.push(sp);
    });
  });
  while (box.lastChild && box.lastChild.nodeType === 3 && !box.lastChild.textContent.trim()) box.removeChild(box.lastChild);
  const shareRow = document.createElement('span');
  shareRow.className = 'story-share-row';
  const shareBtn = document.createElement('button');
  shareBtn.className = 'story-share'; shareBtn.id = 'heroShareBtn'; shareBtn.type = 'button';
  shareBtn.setAttribute('aria-label', '이 글 공유');
  shareBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.8 15.2 6.7M8.3 13.2l6.9 4.1"/></svg><span>공유</span>';
  const sgBtn = document.createElement('button');
  sgBtn.className = 'story-share'; sgBtn.id = 'heroSgBtn'; sgBtn.type = 'button';
  sgBtn.setAttribute('aria-label', '이 글 사경하기');
  sgBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/><path d="M14.5 5.5l3 3"/></svg><span>사경하기</span>';
  shareRow.append(shareBtn, sgBtn);
  box.appendChild(shareRow);
}
function highlightTtsChunk(idx){
  highlightSavedChunk({
    clearSelector:'#heroBody .tts-line.active', idx,
    element:ttsLineEls[idx],
    canScroll:()=>ctx.getState().tab === 'today' && ttsScrollGuard.canScroll()
  });
}
const ttsBar = $('#ttsBar'), ttsPlayBtn = $('#ttsPlayBtn'), ttsCfgBtn = $('#ttsCfgBtn'), ttsPop = $('#ttsPop'), ttsResetBtn = $('#ttsResetBtn'), ttsContChk = $('#ttsContChk'), ttsContWrap = $('#ttsContWrap'), ttsContTxt = $('#ttsContTxt'), ttsRotaryPrev = $('#ttsRotaryPrev'), ttsRotaryPrev1 = $('#ttsRotaryPrev1'), ttsRotaryPrev2 = $('#ttsRotaryPrev2'), ttsRotaryNext = $('#ttsRotaryNext'), ttsRotaryNextTitle = $('#ttsRotaryNextTitle'), ttsSavedBtn = $('#ttsSavedBtn'), ttsBgAudio = $('#ttsBgAudio');
function startTtsBg(){
  if (!ttsBgAudio) return;
  const src = pickTtsBgSrc(ttsBgMode);
  if (!src) { stopTtsBg(); return; }
  try {
    ttsBgAudio.volume = 0.15;
    if (Math.abs(ttsBgAudio.volume - 0.15) > 0.05) {
      stopTtsBg();
      toast('이 기기에서는 배경음 볼륨 조절이 제한되어 목소리만 들려드려요');
      return;
    }
    ttsBgAudio.loop = false;
    ttsBgAudio.onended = () => {
      if (!ttsPlaying || ttsPaused) return;
      const nxt = pickTtsBgSrc(ttsBgMode);
      if (nxt){ ttsBgAudio.src = nxt; ttsBgAudio.play().catch(()=>{}); }
    };
    if (ttsBgAudio.getAttribute('src') !== src) ttsBgAudio.src = src;
    ttsBgAudio.play().catch(()=>{});
  } catch(e){}
}
function stopTtsBg(){
  if (!ttsBgAudio) return;
  try { ttsBgAudio.pause(); ttsBgAudio.removeAttribute('src'); ttsBgAudio.load(); } catch(e){}
}
function syncTtsBgUi(){
  /* 쉬는 글·니까야 배경음 선택은 같은 상태를 공유해 양쪽 표기를 함께 맞춥니다 */
  $$('#ttsCfgBtn, #nikayaTtsCfgBtn').forEach(btn => {
    if (btn) btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg><span>' + (TTS_BG_SHORT[ttsBgMode] || '끄기') + ' ▾</span>';
  });
  $$('#ttsPop [data-tts-bg], #nikayaTtsPop [data-tts-bg]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ttsBg === ttsBgMode)));
}
function postDayKey(p){ return String((p && p.date) || '').slice(0, 10); }
function shortTtsTitle(id, maxLen){
  const post = posts.find(x => x.id === id);
  return savedPickerShortTitle(post && post.title, maxLen);
}
function updateTtsRotary(){
  updateSavedRotaryTitles({
    prevWrap:()=>ttsRotaryPrev, nextWrap:()=>ttsRotaryNext,
    prev1:()=>ttsRotaryPrev1, prev2:()=>ttsRotaryPrev2, nextTitle:()=>ttsRotaryNextTitle,
    saved:()=>ttsSavedIds, history:()=>ttsSavedHistoryIds,
    done:()=>ttsSavedDoneIds, current:()=>currentPostId,
    shortTitle:shortTtsTitle,
    baseLabel:()=>ttsSavedIds.length >= 2 ? `저장된 ${ttsSavedIds.length}편 이어듣기` : '저장된 글 듣기',
    nextId:()=>{
      const curIdx = ttsSavedIds.indexOf(currentPostId);
      if (curIdx >= 0) return ttsSavedIds[curIdx + 1] || null;
      if (ttsSavedMode && ttsSavedCurrentRemoved) return ttsSavedIds[ttsSavedIdx] || ttsSavedIds[0] || null;
      return ttsSavedIds[0] || null;
    }
  });
}
function updateTtsContLabel(post){
  if (typeof syncTtsSavedPicker === 'function') syncTtsSavedPicker();
  if (!ttsContWrap || !ttsContTxt) return;
  if (ttsSavedIds.length) {
    if (ttsSavedBtn) ttsSavedBtn.hidden = true;
    ttsContWrap.hidden = false;
    ttsContTxt.textContent = ttsSavedIds.length >= 2 ? `저장된 ${ttsSavedIds.length}편 이어듣기` : '저장된 글 듣기';
    updateTtsRotary();
    if (typeof ttsSavedPicker !== 'undefined' && ttsSavedPicker) ttsSavedPicker.maybeShowNudge();
    return;
  }
  if (typeof ttsSavedPicker !== 'undefined' && ttsSavedPicker) ttsSavedPicker.dismissNudge();
  if (ttsSavedBtn) ttsSavedBtn.hidden = true;
  updateTtsRotary();
  /* 오늘 글 이어 듣기 체크도 기기에 저장된 상태를 그대로 보여줍니다 */
  const cur = post || posts.find(x => x.id === currentPostId);
  if (!cur) return;
  const dk = postDayKey(cur);
  const cnt = posts.filter(x => postDayKey(x) === dk).length;
  if (cnt <= 1) { ttsContWrap.hidden = true; return; }
  ttsContWrap.hidden = false;
  if ((ttsPlaying || ttsPaused) && ttsContChk && ttsContChk.checked) {
    const step = Math.min(cnt, ttsHeardIds.size + 1);
    ttsContTxt.textContent = `${step}/${cnt} 이어 듣기`;
  } else {
    ttsContTxt.textContent = (dk === todayKey()) ? `오늘 ${cnt}편 이어 듣기` : `이날 ${cnt}편 이어 듣기`;
  }
}
if (ttsBar && hasSpeech) {
  ttsBar.hidden = false;
  ttsContChk.checked = false;
  try { const m = localStorage.getItem(TTS_BG_LS); if (m && TTS_BG_LABELS[m]) ttsBgMode = m; } catch(e){}
  syncTtsBgUi();
  /* 이어듣기 체크 연결은 아래 createSavedPicker 세트가 함께 붙입니다 */
  /* 저장글이 남아 있는데 저장글 재생 중이 아니면, 체크 영역을 누르는 것만으로
     체크와 함께 첫 저장 글 재생을 시작합니다(다른 글 듣기 중이면 전환). */
  if (ttsContWrap) ttsContWrap.addEventListener('click', (e)=>{
    if (e.target === ttsContChk) return; /* 체크박스는 체크만, 글 표기를 누르면 재생 */
    if (typeof ttsSavedPicker !== 'undefined' && ttsSavedPicker && Date.now() < ttsSavedPicker.suppressUntil) { e.preventDefault(); return; }
    if (!ttsSavedIds.length) return;
    if (ttsSavedMode && (ttsPlaying || ttsPaused)) return;
    e.preventDefault();
    ttsSavedCont = true;
    persistTtsSaved();
    if (typeof ttsSavedPicker !== 'undefined' && ttsSavedPicker) ttsSavedPicker.syncCont();
    startSavedTts();
  });
  /* 길게 눌러 로터리 열기는 아래 createSavedPicker 세트가 함께 붙입니다 */
  /* 쉬는 글·니까야 배경음 선택: 같은 상태를 공유하고, 어느 쪽에서 골라도
     지금 듣는 글(쉬는 글·니까야)에 바로 같은 규칙으로 적용합니다 */
  /* 니까야 화면은 나중에 탑재되므로, 단추를 그때그때 찾아 처리합니다 */
  const closeTtsBgPops = ()=>$$('#ttsPop, #nikayaTtsPop').forEach(pop=>{ pop.hidden = true; });
  document.addEventListener('click', (e)=>{
    const cfgBtn = e.target.closest('#ttsCfgBtn, #nikayaTtsCfgBtn');
    if (cfgBtn){
      e.stopPropagation();
      const pop = cfgBtn.id === 'ttsCfgBtn' ? $('#ttsPop') : $('#nikayaTtsPop');
      if (!pop) return;
      const open = !pop.hidden;
      closeTtsBgPops();
      syncTtsBgUi();
      if (!open && pop.id === 'ttsPop') pop.style.left = Math.max(0, cfgBtn.offsetLeft) + 'px';
      pop.hidden = open;
      cfgBtn.setAttribute('aria-expanded', String(!open));
      return;
    }
    const optBtn = e.target.closest('#ttsPop [data-tts-bg], #nikayaTtsPop [data-tts-bg]');
    if (optBtn){
      ttsBgMode = optBtn.dataset.ttsBg;
      try { localStorage.setItem(TTS_BG_LS, ttsBgMode); } catch(e){}
      syncTtsBgUi();
      if (ttsPlaying || ctx.sound.nikayaTtsOn()) {
        if (ttsBgMode === 'keep') { stopTtsBg(); duckExistingRadioForTts(); }
        else if (ttsBgMode === 'off') { restoreExistingRadioForTts(); stopTtsBg(); stopRadioForTts(); }
        else { restoreExistingRadioForTts(); stopRadioForTts(); startTtsBg(); }
      }
      closeTtsBgPops();
      return;
    }
    if (!e.target.closest('#ttsPop, #nikayaTtsPop')) closeTtsBgPops();
  });
}
async function acquireTtsWakeLock(){
  try {
    if ('wakeLock' in navigator && !ttsWakeLock) {
      ttsWakeLock = await navigator.wakeLock.request('screen');
      ttsWakeLock.addEventListener('release', ()=>{ ttsWakeLock = null; });
    }
  } catch(e){}
}
function releaseTtsWakeLock(){
  try { if (ttsWakeLock) { ttsWakeLock.release(); ttsWakeLock = null; } } catch(e){}
}
document.addEventListener('visibilitychange', ()=>{
  if (document.visibilityState === 'hidden' && ttsPlaying) { pauseTts(); return; }
  if (document.visibilityState === 'visible' && ttsPlaying) acquireTtsWakeLock();
});
function splitTtsChunks(post){
  /* 니까야와 같은 문장 나누기·읽기 함수: 시작 지점은 제목입니다 */
  return savedPickerSentenceChunks(post.title ? post.title + '.' : '', post.body,
    { startMarker:null, skipDuplicateHanja:true });
}
function updateTtsBtn(){
  if (!ttsPlayBtn) return;
  ttsPlayBtn.classList.toggle('playing', ttsPlaying);
  ttsPlayBtn.setAttribute('aria-pressed', String(ttsPlaying));
  ttsPlayBtn.innerHTML = ttsPlaying ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg><span>잠깐 멈춤</span>' : (ttsPaused ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><span>이어 읽기</span>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" stroke="none"/><path d="M15 9.5a4 4 0 0 1 0 5"/><path d="M17.5 7a7.5 7.5 0 0 1 0 10"/></svg><span>글 듣기</span>');
  updateTtsContLabel();
}
function pauseTts(){
  ttsGen++;
  clearTimeout(ttsNextTimer); ttsNextTimer = null;
  ttsPlaying = false; ttsPaused = true;
  savedTtsCancelSpeech();
  savedTtsAudioStop();
  updateTtsBtn();
}
function stopTts(){
  ttsGen++;
  clearTimeout(ttsNextTimer); ttsNextTimer = null;
  ttsPlaying = false; ttsPaused = false; ttsQueue = []; ttsIdx = 0; ttsHeardIds.clear(); ttsSavedMode = false;
  $$('#heroBody .tts-line.active').forEach(el => el.classList.remove('active'));
  savedTtsCancelSpeech();
  savedTtsAudioStop();
  updateTtsBtn();
}
function nextTtsPost(){
  if (!posts.length || !currentPostId) return null;
  const cur = posts.find(x => x.id === currentPostId);
  if (!cur) return null;
  const dk = postDayKey(cur);
  const sameDay = posts.filter(x => postDayKey(x) === dk);
  const list = (cur.slot === '아침' || sameDay[sameDay.length - 1]?.id === cur.id)
    ? sameDay.slice().reverse()
    : sameDay;
  return list.find(x => x.id !== cur.id && !ttsHeardIds.has(x.id)) || null;
}
function scrollToQuickAfterTts(){
  const quickEl = document.querySelector('.card.quick');
  if (ctx.getState().tab === 'today' && quickEl){
    setTimeout(()=>{
      const y = quickEl.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }, 160);
  }
}
function finishTtsQueue(){
    const hadSaved = ttsSavedIds.length > 0;
    if (currentPostId) { ttsHeardIds.add(currentPostId); markTtsDone(currentPostId); }
    if (!day(todayKey()).read) markRead();
    if (ttsSavedMode) {
      /* 다 들은 글은 위에서 저장 목록에서 빼고 초록으로 표시했습니다 */
      ttsSavedCurrentRemoved = false;
      if (!ttsContChk || !ttsContChk.checked) {
        toast('저장된 글을 들었습니다 🪷');
        const nextSaved = posts.find(x => x.id === ttsSavedIds[ttsSavedIdx]);
        stopTts();
        if (nextSaved) {
          renderHero(nextSaved, { keepTts: true });
          updateTtsContLabel();
        }
        scrollToQuickAfterTts();
        return;
      }
      const nxtSaved = posts.find(x => x.id === ttsSavedIds[ttsSavedIdx]);
      if (nxtSaved) {
        updateTtsContLabel();
        if (ctx.getState().tab === 'today') window.scrollTo({ top: 0, behavior: 'smooth' });
        ttsNextTimer = setTimeout(()=>{
          if (!ttsPlaying) return;
          renderHero(nxtSaved, { keepTts: true, keepScroll: true });
          ttsNextTimer = setTimeout(()=>{ if (ttsPlaying) startTtsForCurrent(); }, 720);
        }, 380);
        return;
      }
      toast('저장된 글을 모두 들었습니다 🪷');
      stopTts();
      scrollToQuickAfterTts();
      return;
    }
    if (!hadSaved && ttsContChk && ttsContChk.checked) {
      const nxt = nextTtsPost();
      if (nxt) {
        if (ctx.getState().tab === 'today') window.scrollTo({ top: 0, behavior: 'smooth' });
        ttsNextTimer = setTimeout(()=>{
          if (!ttsPlaying) return;
          renderHero(nxt, { keepTts: true, keepScroll: true });
          ttsNextTimer = setTimeout(()=>{ if (ttsPlaying) startTtsForCurrent(); }, 720);
        }, 380);
        return;
      }
      toast('선택한 날의 글을 모두 들었습니다 🪷');
    } else {
      toast('글 듣기를 마쳤습니다 🪷');
    }
    stopTts();
    scrollToQuickAfterTts();
}
function speakNextChunk(){
  speakSavedChunk({
    chunks:()=>ttsQueue,
    getIndex:()=>ttsIdx, setIndex:v=>{ ttsIdx = v; },
    isActive:()=>ttsPlaying,
    begin:()=>++ttsGen, isCurrent:t=>t === ttsGen,
    highlight:highlightTtsChunk,
    onFinish:finishTtsQueue,
    onError:()=>pauseTts(),
    onCatch:()=>stopTts()
  });
}
function startTtsForCurrent(){
  uncheckTtsSavedContForOther(currentPostId);
  const curRaw = posts.find(x => x.id === currentPostId);
  if (!curRaw) { stopTts(); return; }
  const cur = heroViewPost(curRaw);
  ttsQueue = splitTtsChunks(cur); ttsIdx = 0;
  if (!ttsQueue.length) { stopTts(); return; }
  savedTtsCancelSpeech();
  /* cancel 직후 바로 speak하면 일부 브라우저가 다음 글을 버려, 잠깐 쉬고 시작합니다 */
  clearTimeout(ttsNextTimer);
  ttsNextTimer = setTimeout(()=>{ if (ttsPlaying) speakNextChunk(); }, 80);
}
/* 쉬는 글 로터리: 공통 함수에 쉬는 글 데이터·재생만 옵션으로 넘깁니다.
배경 그림 있음, 읽기 시작은 제목, 저장 키는 쉬는 글용으로 분리. */
var ttsSavedPicker = createSavedPicker({
    storageKey: TTS_SAVED_LS,
    readStart: '제목',
    skipDuplicateHanja: true,
    className: '',
    ariaLabel: '저장된 글 고르기',
    ringGradId: 'ttsRingGrad',
    datasetKey: 'postId',
    parseId: v => v,
    anchor: ()=>ttsContWrap,
    nudge: {
      id: 'ttsSavedNudge',
      lsKey: 'shimteo.tts.savedNudge',
      container: () => ttsBar
    },
    canShow: ()=>!!(ttsSavedIds.length || ttsSavedHistoryIds.length),
    items: ()=>reconcileTtsSavedPickerOrder(),
    contControl: {
      checkbox:()=>ttsContChk,
      get:()=>ttsSavedCont, set:v=>{ ttsSavedCont = v; },
      syncWhenEmpty:true,
      onChange:()=>updateTtsContLabel()
    },
    longPress: {
      canOpen:()=>hasSpeech && !!(ttsSavedIds.length || ttsSavedHistoryIds.length),
      contextMenuWhen:()=>hasSpeech && !!(ttsSavedIds.length || ttsSavedHistoryIds.length)
    },
    saved: ()=>ttsSavedIds,
    setSaved: v => { ttsSavedIds = v;},
    done: ()=>ttsSavedDoneIds,
    setOrder: v => { ttsSavedPickerOrderIds = v;},
    persist: persistTtsSaved,
    current: ()=>currentPostId,
    isPlaying: ()=>ttsPlaying,
    savedMode: ()=>ttsSavedMode,
    titleOf: id => String(((posts.find(x => x.id === id) || {}).title) || '').trim(),
    shortTitle: (id, limit) => shortTtsTitle(id, limit),
    bgOf: id => String(((posts.find(x => x.id === id) || {}).img) || '').trim(),
    play: (id, chooseOpts) => startSavedTts(ttsSavedIds.indexOf(id), chooseOpts),
    onDropped: (dropped, addedId) => {
      if (addedId) syncTtsSavedMark(addedId);
      dropped.forEach(x => syncTtsSavedMark(x));
    },
    rightSlideOpts: { preserveDeleteQueue:true, single:true},
    openingHoldDefault: true,
    escapeWhenHidden: true,
    onShow: ()=>{ ttsScrollGuard.reset(); },
    canResume: ()=>ttsPaused && ttsQueue.length && ttsIdx < ttsQueue.length,
    onPause: pauseTts,
    onResume: ()=>{
      savedTtsAudioStart(
        ()=>{ ttsPlaying = true; ttsPaused = false; updateTtsBtn(); },
        ()=>speakNextChunk());
    },
    deleteItems: ids => {
      /* 뒤쪽 글부터 지워야 재생 위치(ttsSavedIdx)가 어긋나지 않습니다 */
      ids.sort((a, b) => ttsSavedIds.indexOf(b) - ttsSavedIds.indexOf(a));
      let removed = 0;
      ids.forEach(id=>{
          savedPickerForgetSaved({
            saved:()=>ttsSavedIds, setSaved:v=>{ ttsSavedIds = v; },
            history:()=>ttsSavedHistoryIds, setHistory:v=>{ ttsSavedHistoryIds = v; },
            order:()=>ttsSavedPickerOrderIds, setOrder:v=>{ ttsSavedPickerOrderIds = v; },
            done:()=>ttsSavedDoneIds, keepSaved:true
          }, id);
          /* 저장 목록 제거와 재생 위치 맞춤은 removeTtsSaved가 맡습니다 */
          if (removeTtsSaved(id)) removed++;
          syncTtsSavedMark(id);
        });
      if (removed === 1) toast('해당 글을 저장에서 지웠어요');
      else if (removed > 1) toast('선택한 ' + removed + '편을 저장에서 지웠어요');
    }
  });
function showTtsSavedPicker(cx, cy){ ttsSavedPicker.show(cx, cy);}
function hideTtsSavedPicker(){ if (typeof ttsSavedPicker!== 'undefined' && ttsSavedPicker) ttsSavedPicker.hide();}
function syncTtsSavedPicker(){ if (typeof ttsSavedPicker!== 'undefined' && ttsSavedPicker) ttsSavedPicker.sync();}
function startSavedTts(startIdx, opts){
  if (typeof pauseNikayaTts === 'function') pauseNikayaTts();
  if (!hasSpeech) { toast('이 기기에서는 글 듣기를 지원하지 않아요'); return; }
  let idx = Math.min(Math.max(0, startIdx || 0), Math.max(0, ttsSavedIds.length - 1));
  const first = posts.find(x => x.id === ttsSavedIds[idx]);
  if (!first) return;
  if (idx > 0) {
    /* 고른 글이 기준이 되도록 저장 순서를 그 글부터로 돌립니다.
       앞쪽에 있던 아직 안 들은 글은 뒤로 가서, 고른 글 다음 순서대로 이어집니다.
       로터리 표시도 들은 글은 위에 두고 남은 글만 새 순차로 맞춥니다 */
    const pickerOrderBefore = reconcileTtsSavedPickerOrder();
    ttsSavedIds = savedPickerRotateTo(ttsSavedIds, ttsSavedIds[idx]);
    ttsSavedPickerOrderIds = [
      ...pickerOrderBefore.filter(x => !ttsSavedIds.includes(x)),
      ...ttsSavedIds
    ];
    idx = 0;
    persistTtsSaved();
  }
  stopTts();
  ttsSavedCont = savedPickerResolveStartCont(opts && opts.single, ttsContChk && ttsContChk.checked);
  persistTtsSaved();
  if (typeof ttsSavedPicker !== 'undefined' && ttsSavedPicker) ttsSavedPicker.syncCont();
  ttsSavedMode = true; ttsSavedIdx = idx; ttsSavedCurrentRemoved = false;
  ttsScrollGuard.reset();
  savedTtsAudioStart(()=>{
    renderHero(first, { keepTts: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    ttsPlaying = true; ttsPaused = false;
    updateTtsBtn();
  });
  ttsNextTimer = setTimeout(()=>{ if (ttsPlaying) startTtsForCurrent(); }, 380);
}
if (ttsSavedBtn) {
  ttsSavedBtn.addEventListener('click', ()=>{
    if (ttsSavedMode && ttsPlaying) { pauseTts(); return; }
    if (ttsSavedMode && ttsPaused && ttsQueue.length && ttsIdx < ttsQueue.length) {
      savedTtsAudioStart(
        ()=>{ ttsPlaying = true; ttsPaused = false; updateTtsBtn(); },
        ()=>speakNextChunk());
      return;
    }
    startSavedTts();
  });
}
if (ttsPlayBtn) {
  ttsPlayBtn.addEventListener('click', ()=>{
    if (!hasSpeech) { toast('이 기기에서는 글 듣기를 지원하지 않아요'); return; }
    if (ttsPlaying) { pauseTts(); return; }
    if (typeof pauseNikayaTts === 'function') pauseNikayaTts();
    ttsScrollGuard.reset();
    const resume = ttsPaused && ttsQueue.length && ttsIdx <= ttsQueue.length;
    savedTtsAudioStart(()=>{
      if (resume) uncheckTtsSavedContForOther(currentPostId);
      ttsPlaying = true; ttsPaused = false;
      updateTtsBtn();
    }, ()=>{ if (resume) speakNextChunk(); else startTtsForCurrent(); });
  });
}
if (ttsResetBtn) {
  ttsResetBtn.addEventListener('change', ()=>{
    if (!ttsResetBtn.checked) return;
    ttsResetBtn.checked = false;
    if (ttsPop) { ttsPop.hidden = true; if (ttsCfgBtn) ttsCfgBtn.setAttribute('aria-expanded', 'false'); }
    const keepSavedMode = ttsSavedMode, keepSavedIdx = ttsSavedIdx;
    stopTts();
    ttsSavedMode = keepSavedMode; ttsSavedIdx = keepSavedIdx;
    savedTtsAudioStart(()=>{ ttsPlaying = true; updateTtsBtn(); });
    ttsNextTimer = setTimeout(()=>{ if (ttsPlaying) startTtsForCurrent(); }, 120);
  });
}

/* ============================================================
   boot
   ============================================================ */
let lastPostsCheck = 0;
const LAST_LATEST_POST_LS = 'shimteo.lastLatestPost';
function storedLatestPostId(){ try { return localStorage.getItem(LAST_LATEST_POST_LS) || ''; } catch(e){ return ''; } }
function rememberLatestPostId(id){ try { if (id) localStorage.setItem(LAST_LATEST_POST_LS, id); } catch(e){} }
function expectedLatestPostId(){
  const k = new Date(Date.now() + 9 * 3600000);
  const y = k.getUTCFullYear();
  const m = String(k.getUTCMonth() + 1).padStart(2, '0');
  const d = String(k.getUTCDate()).padStart(2, '0');
  const hm = k.getUTCHours() * 60 + k.getUTCMinutes();
  const dayStr = `${y}-${m}-${d}`;
  if (hm >= 17 * 60 + 5) return `${dayStr}-evening`;
  if (hm >= 12 * 60 + 5) return `${dayStr}-lunch`;
  if (hm >= 6 * 60 + 5) return `${dayStr}-morning`;
  return null;
}
function filterVisiblePosts(list){
  const now = Date.now();
  const slotEn = { '아침':'morning', '점심':'lunch', '저녁':'evening' };
  return list.filter(p => !p.publishAt || new Date(p.publishAt).getTime() <= now)
    .map(p => p.id ? p : Object.assign({}, p, { id: p.date + '-' + (slotEn[p.slot] || p.slot || '') }));
}
/* ---------- 메뉴 바로 위 new +N 자동 배지 (쉬는 글 · 니까야) ----------
   posts.json · nikaya/catalog.json 만 보고 스스로 셉니다. 탭/메뉴를 누르면 본 것으로 저장해 숨김. */
function menuBadgeSet(id, n){
  const el = document.getElementById(id); if (!el) return;
  if (n > 0) { el.textContent = 'new +' + n; el.hidden = false; }
  else el.hidden = true;
}
const SEEN_POST_DAY_LS = 'shimteo.seenPostDay';
function postsTodayCount(){
  const now = Date.now();
  return posts.filter(p => String(p.date || '').slice(0,10) === todayKey() && (!p.publishAt || new Date(p.publishAt).getTime() <= now)).length;
}
function menuBadgePost(){
  const cnt = postsTodayCount();
  let savedDate = '', savedCount = 0;
  try {
    const raw = localStorage.getItem(SEEN_POST_DAY_LS) || '';
    const i = raw.lastIndexOf(':');
    if (i > 0){ savedDate = raw.slice(0, i); savedCount = Number(raw.slice(i + 1)) || 0; }
  } catch(e){}
  menuBadgeSet('postMenuBadge', savedDate === todayKey() ? Math.max(0, cnt - savedCount) : cnt);
}
function menuBadgePostSeen(){
  try { localStorage.setItem(SEEN_POST_DAY_LS, todayKey() + ':' + postsTodayCount()); } catch(e){}
  menuBadgeSet('postMenuBadge', 0);
}
let nikayaMenuLastSeq = 0;
async function menuBadgeNikaya(lastSeq, seenNow, cat){
  lastSeq = Number(lastSeq) || 0; if (!lastSeq) return;
  nikayaMenuLastSeq = lastSeq;
  /* 본문 new +N 과 같은 기준(newBase)으로 메뉴 배지도 보여줍니다.
     미리 읽어오는 것만으로는 지우지 않고, 니까야를 눌러 들어갈 때 사라집니다. */
  let baseDiff = null;
  try {
    const rec = JSON.parse(localStorage.getItem('shimteo.nikaya.newBase') || 'null');
    if (rec && typeof rec.base === 'number')
      baseDiff = Math.max(0, lastSeq - (rec.date === todayKey() ? rec.base : (typeof rec.total === 'number' ? rec.total : rec.base)));
  } catch(e){}
  if (seenNow){
    try { localStorage.setItem('shimteo.seenNikayaSeq', String(lastSeq)); } catch(e){}
    menuBadgeSet('nikayaMenuBadge', 0);
    return;
  }
  let seen = null;
  try { seen = localStorage.getItem('shimteo.seenNikayaSeq'); } catch(e){}
  if (seen !== null && seen !== '' && !isNaN(Number(seen))){
    /* 눌러 들어가 본 뒤에는 새로고침해도 다시 뜨지 않고,
       그 뒤 새로 늘어난 만큼만 다시 뜹니다. */
    const unseen = Math.max(0, lastSeq - Number(seen));
    menuBadgeSet('nikayaMenuBadge', baseDiff === null ? unseen : Math.min(baseDiff, unseen));
    return;
  }
  if (baseDiff !== null){ menuBadgeSet('nikayaMenuBadge', baseDiff); return; }
  if (seen === null || seen === '' || isNaN(Number(seen))){
    /* 첫 방문 : 본문 #nikayaNew 와 같은 계산(computeNikayaNewBase)을 그대로 써서 숫자를 맞춥니다.
       니까야를 누르기 전까지는 seenNikayaSeq 를 저장하지 않아 newBase 기준을 계속 같이 씁니다. */
    let base = lastSeq;
    if (cat && Number(cat.lastSeq) === lastSeq){
      base = await ctx.nikayaNewBase(lastSeq, cat);
      try { seen = localStorage.getItem('shimteo.seenNikayaSeq'); } catch(e){}
    }
    if (seen === null || seen === '' || isNaN(Number(seen))) seen = Math.min(lastSeq, Math.max(0, base));
  }
  menuBadgeSet('nikayaMenuBadge', Math.max(0, lastSeq - Number(seen)));
}
function pruneTtsSavedToPosts(){
  const valid = new Set(posts.map(x => x.id));
  const before = ttsSavedIds.length;
  ttsSavedIds = ttsSavedIds.filter(id => valid.has(id));
  ttsSavedDoneIds = new Set([...ttsSavedDoneIds].filter(id => valid.has(id)));
  ttsSavedHistoryIds = ttsSavedHistoryIds.filter(id => valid.has(id));
  reconcileTtsSavedPickerOrder();
  if (ttsSavedIds.length !== before) persistTtsSaved();
}
function renderInitialHero(){
  pruneTtsSavedToPosts();
  arcEntrySavedOrder = [...ttsSavedIds];
  const firstSaved = posts.find(x => x.id === ttsSavedIds[0]);
  if (firstSaved) {
    /* 저장된 글이 있으면 본래 쉼터 글 대신 저장 글 재생 대기로 엽니다 */
    if (currentPostId === firstSaved.id) {
      renderArchive();
      renderReadState();
    } else {
      renderHero(firstSaved, { keepTts: true });
    }
    ttsSavedMode = true; ttsSavedIdx = 0; ttsSavedCurrentRemoved = false;
    if (ttsContChk) ttsContChk.checked = ttsSavedCont;
    updateTtsContLabel();
    return;
  }
  ttsSavedMode = false;
  if (currentPostId === posts[0].id) {
    renderArchive();
    renderReadState();
    if (typeof updateTtsContLabel === 'function') updateTtsContLabel(posts[0]);
  } else {
    renderHero(posts[0], { keepSavedCont: true });
  }
}
async function refreshPostsIfStale(){
  const exp = expectedLatestPostId();
  if (!exp) return;
  if (posts.length && posts[0].id === exp) return;
  if (Date.now() - lastPostsCheck < 60000) return;
  lastPostsCheck = Date.now();
  try {
    const r = await fetch(`posts.json?v=${Math.floor(Date.now()/60000)}`, { cache: 'no-store' });
    if (!r.ok) return;
    const raw = await r.json();
    if (!Array.isArray(raw) || !raw.length) return;
    const list = filterVisiblePosts(raw);
    if (!list.length) return;
    if (!posts.length || posts[0].id !== list[0].id || posts.length !== list.length || String(posts[0].kBody || '') !== String(list[0].kBody || '')){
      /* 새 글 안내는 기기에 기억한 최신 글 id와 현재 최신 글 id가 실제로
         달라졌을 때만 띄웁니다. 목록 개수 변화나 빈 목록만으로는 띄우지 않습니다.
         그 경우에도 다른 탭에 있거나, 쉼터 글에 그 새 글과 다른 글이 떠 있을
         때만 띄우고, 이미 그 새 글을 보고 있으면 띄우지 않습니다 */
      const prevLatestId = storedLatestPostId();
      const showNewPostToast = !!prevLatestId && prevLatestId !== list[0].id &&
        ctx.getState().tab !== 'today';
      posts = list;
      menuBadgePost();
      if (ttsSavedMode && ttsSavedIds.length) {
        pruneTtsSavedToPosts();
        const curSaved = posts.find(x => x.id === currentPostId) || posts.find(x => x.id === ttsSavedIds[0]);
        if (curSaved) {
          renderHero(curSaved, { keepTts: true });
          ttsSavedMode = true;
          ttsSavedIdx = Math.max(0, ttsSavedIds.indexOf(curSaved.id));
          if (ttsContChk) ttsContChk.checked = ttsSavedCont;
          updateTtsContLabel();
        } else {
          ttsSavedMode = false;
          renderHero(posts[0], { keepSavedCont: true });
        }
      } else {
        renderHero(posts[0], { keepSavedCont: true });
      }
      renderArchive();
      renderReadState();
      armReadSentinel();
      rememberLatestPostId(list[0].id);
      if (showNewPostToast) notifyShimteo('새 쉼터 소식이 도착했습니다 🪷', 'all');
    }
  } catch(e){}
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshPostsIfStale();
});
window.addEventListener('pageshow', () => {
  refreshPostsIfStale();
});
async function loadPosts(){
  try {
    const tag = (expectedLatestPostId() || Math.floor(Date.now()/600000)) + '-k1';
    const r = await fetch(`posts.json?v=${tag}`, { cache: 'no-store' });
    lastPostsCheck = Date.now();
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const raw = await r.json();
    if (!Array.isArray(raw) || !raw.length) throw new Error('empty');
    const list = filterVisiblePosts(raw);
    if (!list.length) throw new Error('empty');
    posts = list;
    menuBadgePost();
    renderInitialHero();
    delete document.documentElement.dataset.bootHero;
    /* 첫 입장에도 새 글을 알립니다: 기기에 기억한 마지막 최신 글과 달라졌고,
       다른 탭에 있거나 쉼터에 그 글과 다른 글이 떠 있을 때만 띄웁니다.
       처음 방문(기록 없음)이거나 이미 그 새 글을 보고 있으면 띄우지 않습니다 */
    const prevLatestId = storedLatestPostId();
    const showNewPostToast = !!prevLatestId && prevLatestId !== posts[0].id &&
      ctx.getState().tab !== 'today';
    rememberLatestPostId(posts[0].id);
    armReadSentinel();
    if (showNewPostToast) notifyShimteo('새 쉼터 소식이 도착했습니다 🪷', 'all');
  } catch(e){
    delete document.documentElement.dataset.bootHero;
    console.warn('[쉼터] posts.json을 읽지 못했습니다', e);
    $('#heroTitle').textContent = '글을 불러오지 못했습니다';
    $('#heroBody').textContent = '잠시 뒤 새로 고쳐 주세요.';
  }
}

/* ---------- 알림 딥링크: 쉼터 슬롯 글 / 니까야 편으로 바로 이동 ---------- */
function slotPostFor(slot){
  if (!Array.isArray(posts) || !posts.length) return null;
  const hit = posts.find(p => typeof p.id === 'string' && p.id.slice(-(slot.length + 1)) === '-' + slot);
  return hit || posts[0];
}
async function applySlotDeepLink(slot){
  if (!posts.length) { try { await loadPosts(); } catch(e){} }
  const p = slotPostFor(slot);
  if (!p) return false;
  if (ctx.getState().tab !== 'today') showTab('today', { keepScroll: true, skipHistory: true });
  ttsSavedMode = false;
  renderHero(p, { keepSavedCont: true });
  armReadSentinel();
  window.scrollTo({ top: 0, behavior: 'auto' });
  return true;
}
async function applyNikayaDeepLink(seq){
  if (ctx.getState().tab !== 'nikaya') showTab('nikaya', { keepScroll: true, skipHistory: true });
  return ctx.openNikayaSeq(seq);
}
async function applyPushLink(link){
  if (!link) return false;
  if (link.slot) return applySlotDeepLink(link.slot);
  if (link.tab === 'nikaya') return applyNikayaDeepLink(link.seq);
  if (link.tab === 'jae'){ if (ctx.getState().tab !== 'jae') showTab('jae', { keepScroll: true, skipHistory: true }); window.scrollTo({ top: 0, behavior: 'auto' }); return true; }
  return false;
}
/* ---------- 쉬는 글 대표 그림: 톡 누르면 십자 창틀 토글 (0KB CSS) ---------- */
(function(){
  const art = document.querySelector('.hero-art');
  if (!art) return;
  const KEY = 'shimteo.heroFrame';
  try { if (localStorage.getItem(KEY) === '1') art.classList.add('is-framed'); } catch(e){}
  art.addEventListener('click', e => {
    if (e.target && e.target.closest && e.target.closest('button, a')) return;
    art.classList.add('has-interacted'); void art.offsetWidth;
    const on = art.classList.toggle('is-framed');
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch(e){}
  });
})();

/* ---------- 쉬는 글 대표 그림: 시간대 빛·18% 계절 효과·창틀 눈 쌓임 (순수 CSS + 초경량 JS, 0KB) ---------- */
(function(){
  const art = document.querySelector('.hero-art');
  if (!art) return;
  const P = 0.18;
  const SNOW_SRC = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2010%2010%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22f%22%20cx%3D%2235%25%22%20cy%3D%2235%25%22%20r%3D%2265%25%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFFFF%22%2F%3E%3Cstop%20offset%3D%22.55%22%20stop-color%3D%22%23F8FBFF%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23E4EEFA%22%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%225%22%20cy%3D%225%22%20r%3D%224.7%22%20fill%3D%22url%28%23f%29%22%2F%3E%3C%2Fsvg%3E";
  const PETAL_SRC = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2010%2010%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22p%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFE8F0%22%2F%3E%3Cstop%20offset%3D%220.55%22%20stop-color%3D%22%23FFD8E2%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F4B6C7%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M5%209.5%20C2.5%208.1%201%206%201%204%20C1%202.2%202.3%200.9%204%200.9%20c0.5%200%200.8%200.3%201%200.8%20c0.2%20-0.5%200.5%20-0.8%201%20-0.8%20c1.7%200%203%201.3%203%203%20c0%202%20-1.5%204.1%20-4%205.6%20Z%22%20fill%3D%22url%28%23p%29%22%2F%3E%3C%2Fsvg%3E";
  const LEAF_SRC = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2012%2012%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22l%22%20x1%3D%220.1%22%20y1%3D%220.1%22%20x2%3D%220.9%22%20y2%3D%220.9%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23E09A43%22%2F%3E%3Cstop%20offset%3D%220.5%22%20stop-color%3D%22%23D97834%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23C85A2B%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M11%201%20C7.2%200.8%203.5%202.2%201.9%205.2%20C0.7%207.5%201.5%209.8%203.3%2010.4%20c1.9%200.6%204%20-0.2%205.4%20-2.1%20C10.1%206.3%2010.9%203.6%2011%201%20Z%22%20fill%3D%22url%28%23l%29%22%2F%3E%3Cpath%20d%3D%22M10.5%201.5%203%209.4%201.6%2010.9%22%20stroke%3D%22%23F2C077%22%20stroke-width%3D%220.5%22%20stroke-linecap%3D%22round%22%20fill%3D%22none%22%20opacity%3D%220.8%22%2F%3E%3Cpath%20d%3D%22M6.5%205.5%204.5%203.2%20M6.5%205.5%208%207%22%20stroke%3D%22%23F2C077%22%20stroke-width%3D%220.4%22%20stroke-linecap%3D%22round%22%20fill%3D%22none%22%20opacity%3D%220.7%22%2F%3E%3C%2Fsvg%3E";
  const RAIN_SRC = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%202%2020%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22r%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23DCEAF8%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%220.35%22%20stop-color%3D%22%23DCEAF8%22%20stop-opacity%3D%220.45%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23DCEAF8%22%20stop-opacity%3D%220.6%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%222%22%20height%3D%2220%22%20rx%3D%221%22%20fill%3D%22url%28%23r%29%22%2F%3E%3C%2Fsvg%3E";
  const FIREFLY_SRC = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22f%22%20cx%3D%220.5%22%20cy%3D%220.5%22%20r%3D%220.5%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFCD6%22%20stop-opacity%3D%221%22%2F%3E%3Cstop%20offset%3D%220.25%22%20stop-color%3D%22%23F5EB8C%22%20stop-opacity%3D%220.85%22%2F%3E%3Cstop%20offset%3D%220.5%22%20stop-color%3D%22%23F5EB8C%22%20stop-opacity%3D%220.4%22%2F%3E%3Cstop%20offset%3D%220.75%22%20stop-color%3D%22%23F5EB8C%22%20stop-opacity%3D%220.12%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23F5EB8C%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2210%22%20cy%3D%2210%22%20r%3D%2210%22%20fill%3D%22url%28%23f%29%22%2F%3E%3C%2Fsvg%3E";
  const FX_SRC = { snow: SNOW_SRC, petal: PETAL_SRC, leaf: LEAF_SRC, rain: RAIN_SRC, firefly: FIREFLY_SRC };
  const LIGHT_SRC = {
    morning: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22mg%22%20gradientUnits%3D%22userSpaceOnUse%22%20cx%3D%22275%22%20cy%3D%2211%22%20r%3D%22272%22%20gradientTransform%3D%22translate%28275%2C11%29%20scale%281%2C0.53%29%20translate%28-275%2C-11%29%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFCA66%22%20stop-opacity%3D%220.38%22%2F%3E%3Cstop%20offset%3D%220.38%22%20stop-color%3D%22%23FFBE58%22%20stop-opacity%3D%220.18%22%2F%3E%3Cstop%20offset%3D%220.72%22%20stop-color%3D%22%23FFBE58%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22ms%22%20gradientUnits%3D%22userSpaceOnUse%22%20x1%3D%220%22%20y1%3D%22180%22%20x2%3D%22180%22%20y2%3D%2260%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%232E3E5C%22%20stop-opacity%3D%220.14%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%232E3E5C%22%20stop-opacity%3D%220%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22320%22%20height%3D%22180%22%20fill%3D%22url%28%23mg%29%22%2F%3E%3Crect%20width%3D%22320%22%20height%3D%22180%22%20fill%3D%22url%28%23ms%29%22%2F%3E%3C%2Fsvg%3E",
    noon: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22ng%22%20gradientUnits%3D%22userSpaceOnUse%22%20cx%3D%22160%22%20cy%3D%22-7%22%20r%3D%22288%22%20gradientTransform%3D%22translate%28160%2C-7%29%20scale%281%2C0.406%29%20translate%28-160%2C7%29%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFFFFF%22%20stop-opacity%3D%220.16%22%2F%3E%3Cstop%20offset%3D%220.65%22%20stop-color%3D%22%23FFFFFF%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22320%22%20height%3D%22180%22%20fill%3D%22url%28%23ng%29%22%2F%3E%3C%2Fsvg%3E",
    evening: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22eg%22%20gradientUnits%3D%22userSpaceOnUse%22%20cx%3D%2245%22%20cy%3D%2229%22%20r%3D%22256%22%20gradientTransform%3D%22translate%2845%2C29%29%20scale%281%2C0.548%29%20translate%28-45%2C-29%29%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23FFB067%22%20stop-opacity%3D%220.26%22%2F%3E%3Cstop%20offset%3D%220.40%22%20stop-color%3D%22%23FFB067%22%20stop-opacity%3D%220.11%22%2F%3E%3Cstop%20offset%3D%220.74%22%20stop-color%3D%22%23FFB067%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22el%22%20gradientUnits%3D%22userSpaceOnUse%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%22320%22%20y2%3D%22180%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23D99352%22%20stop-opacity%3D%220.10%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%233F3448%22%20stop-opacity%3D%220.18%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22320%22%20height%3D%22180%22%20fill%3D%22url%28%23el%29%22%2F%3E%3Crect%20width%3D%22320%22%20height%3D%22180%22%20fill%3D%22url%28%23eg%29%22%2F%3E%3C%2Fsvg%3E",
    night: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%20180%22%20preserveAspectRatio%3D%22none%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22nm%22%20gradientUnits%3D%22userSpaceOnUse%22%20cx%3D%22256%22%20cy%3D%2218%22%20r%3D%22218%22%20gradientTransform%3D%22translate%28256%2C18%29%20scale%281%2C0.545%29%20translate%28-256%2C-18%29%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23C4DCFF%22%20stop-opacity%3D%220.32%22%2F%3E%3Cstop%20offset%3D%220.38%22%20stop-color%3D%22%239BBCF0%22%20stop-opacity%3D%220.14%22%2F%3E%3Cstop%20offset%3D%220.70%22%20stop-color%3D%22%239BBCF0%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22nb%22%20gradientUnits%3D%22userSpaceOnUse%22%20x1%3D%22160%22%20y1%3D%220%22%20x2%3D%22160%22%20y2%3D%22180%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23101C3A%22%20stop-opacity%3D%220.46%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2318284C%22%20stop-opacity%3D%220.36%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22320%22%20height%3D%22180%22%20fill%3D%22url%28%23nb%29%22%2F%3E%3Crect%20width%3D%22320%22%20height%3D%22180%22%20fill%3D%22url%28%23nm%29%22%2F%3E%3C%2Fsvg%3E",
  };
  const lightOf = h => (h >= 5 && h <= 9) ? 'morning' : (h >= 10 && h <= 15) ? 'noon' : (h >= 16 && h <= 18) ? 'evening' : 'night';
  const seasonOf = m => (m === 12 || m === 1 || m === 2) ? 'winter' : (m >= 3 && m <= 5) ? 'spring' : (m >= 6 && m <= 8) ? 'summer' : 'autumn';
  const kindOf = (season, light) => season === 'winter' ? 'snow' : season === 'spring' ? 'petal' : season === 'summer' ? (light === 'night' ? 'firefly' : 'rain') : 'leaf';
  const NUM = { snow: 9, petal: 7, firefly: 6, rain: 10, leaf: 7 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const buildFx = kind => {
    const n = NUM[kind];
    const fx = document.createElement('div');
    fx.className = 'hero-fx';
    fx.setAttribute('data-fx', kind);
    fx.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++){
      const p = document.createElement('i'), s = p.style;
      const x = kind === 'firefly' ? rnd(8, 90) : (i + rnd(0.2, 0.8)) * (100 / n);
      s.setProperty('--x', x.toFixed(1) + '%');
      if (kind === 'firefly'){ s.setProperty('--y', rnd(18, 82).toFixed(1) + '%'); s.setProperty('--s', rnd(3, 5.5).toFixed(1) + 'px'); s.setProperty('--dur', rnd(3.2, 6.2).toFixed(2) + 's'); s.setProperty('--dl', '-' + rnd(0, 6.2).toFixed(2) + 's'); }
      else if (kind === 'rain'){ s.setProperty('--h', rnd(11, 22).toFixed(1) + 'px'); s.setProperty('--o', rnd(.22, .42).toFixed(2)); s.setProperty('--dur', rnd(.85, 1.5).toFixed(2) + 's'); s.setProperty('--dl', '-' + rnd(0, 1.5).toFixed(2) + 's'); }
      else if (kind === 'snow'){ s.setProperty('--s', rnd(2.5, 5.5).toFixed(1) + 'px'); s.setProperty('--o', rnd(.55, .88).toFixed(2)); s.setProperty('--dur', rnd(7, 13).toFixed(2) + 's'); s.setProperty('--dl', '-' + rnd(0, 13).toFixed(2) + 's'); }
      else if (kind === 'petal'){ s.setProperty('--s', rnd(4.5, 7.5).toFixed(1) + 'px'); s.setProperty('--o', rnd(.62, .86).toFixed(2)); s.setProperty('--dur', rnd(8, 13).toFixed(2) + 's'); s.setProperty('--dl', '-' + rnd(0, 13).toFixed(2) + 's'); }
      else { s.setProperty('--s', rnd(5, 8.5).toFixed(1) + 'px'); s.setProperty('--o', rnd(.62, .86).toFixed(2)); s.setProperty('--dur', rnd(9, 14).toFixed(2) + 's'); s.setProperty('--dl', '-' + rnd(0, 14).toFixed(2) + 's'); }
      const fl = document.createElement('img'); fl.className = 'flake'; fl.alt = ''; fl.setAttribute('aria-hidden', 'true'); fl.src = FX_SRC[kind]; p.appendChild(fl);
      fx.appendChild(p);
    }
    const setH = () => fx.style.setProperty('--fh', (art.clientHeight || 220) + 'px');
    setH();
    if (window.addEventListener) window.addEventListener('resize', setH, { passive: true });
    return fx;
  };
  const lightImg = art.querySelector('.hero-light-img');
  const apply = (hour, month, rand) => {
    const light = lightOf(hour), season = seasonOf(month);
    art.setAttribute('data-light', light);
    if (lightImg) lightImg.src = LIGHT_SRC[light];
    let kind = null;
    if (rand < P){
      kind = kindOf(season, light);
      art.setAttribute('data-season', season);
      const fx = buildFx(kind);
      const sashWrap = art.querySelector('.hero-sash-wrap');
      if (sashWrap) art.insertBefore(fx, sashWrap); else art.appendChild(fx);
    }
    return { light, season, kind };
  };
  window.__heroAtmos = { P, lightOf, seasonOf, kindOf, NUM, apply };
  let h = 0, mo = 1;
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', hour12: false, month: 'numeric' }).formatToParts(new Date());
    for (const p of parts){ if (p.type === 'hour') h = parseInt(p.value, 10) % 24; else if (p.type === 'month') mo = parseInt(p.value, 10); }
  } catch(e){ const d = new Date(); h = d.getHours(); mo = d.getMonth() + 1; }
  apply(h, mo, Math.random());
})();

/* ---------- 쉬는 글 대표 그림: 폰 기울기 시차 창문 (120% · ±9.6% · tanh 감질곡선) ---------- */
(function(){
  const img = $('#heroImg');
  if (!img || !img.closest('.hero-art') || !('DeviceOrientationEvent' in window)) return;
  /* 아이폰(requestPermission 존재)은 팝업·버튼 없이 조용히 패스 — 기존 동작 보호 */
  if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function') return;
  const rm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (rm && rm.matches) return;
  const LIM = 9.6, TK = 18;   /* scale(1.20) 양옆 여백 10% 중 9.6%까지(안전 여유 0.4% → 빈칸 0%). tanh(d/18): 중앙은 바로 반응, 끝으로 갈수록 감질나게 조금씩 더 열림 */
  let on = false, raf = 0, base = null, curX = 0, curY = 0, tgtX = 0, tgtY = 0;
  const clamp = v => v < -LIM ? -LIM : v > LIM ? LIM : v;
  const apply = () => { img.style.transform = `translate3d(${curX.toFixed(2)}%,${curY.toFixed(2)}%,0) scale(1.20)`; };
  const tick = () => {
    raf = 0;
    curX += (tgtX - curX) * 0.065; curY += (tgtY - curY) * 0.065;
    if (Math.abs(tgtX - curX) < 0.015 && Math.abs(tgtY - curY) < 0.015){ curX = tgtX; curY = tgtY; apply(); return; }
    apply(); raf = requestAnimationFrame(tick);
  };
  const onOrient = e => {
    if (e.beta == null || e.gamma == null) return;
    if (!base){ base = { b: e.beta, g: e.gamma }; curX = curY = tgtX = tgtY = 0; apply(); return; }
    tgtX = clamp(-LIM * Math.tanh((e.gamma - base.g) / TK));
    tgtY = clamp(-LIM * Math.tanh((e.beta - base.b) / TK));
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const can = () => ctx.getState().tab === 'today' && document.visibilityState === 'visible'
    && !(rm && rm.matches) && !!img.getAttribute('src') && !img.src.startsWith('data:');
  const stop = () => {
    if (!on) return;
    on = false; base = null; curX = curY = tgtX = tgtY = 0;
    if (raf){ cancelAnimationFrame(raf); raf = 0; }
    window.removeEventListener('deviceorientation', onOrient);
    img.style.transform = '';
  };
  const start = () => {
    if (on || !can()) return;
    on = true; base = null; curX = curY = tgtX = tgtY = 0;
    window.addEventListener('deviceorientation', onOrient, { passive: true });
    apply();
  };
  window.syncHeroTilt = () => { if (can()) start(); else stop(); };
  document.addEventListener('visibilitychange', () => window.syncHeroTilt());
  if (rm && rm.addEventListener) rm.addEventListener('change', () => window.syncHeroTilt());
  window.syncHeroTilt();
})();

document.addEventListener('click', async e => {
  const sgBtn = e.target && e.target.closest ? e.target.closest('#heroSgBtn') : null;
  if (sgBtn){
    const sgRaw = posts.find(x => x.id === currentPostId);
    if (sgRaw) { const sgPost = heroViewPost(sgRaw); ctx.openSagyeong(sgPost.body, sgPost.title); }
    return;
  }
  const btn = e.target && e.target.closest ? e.target.closest('#heroShareBtn') : null;
  if (!btn) return;
  const rawPost = posts.find(x => x.id === currentPostId);
  if (!rawPost) return;
  const post = heroViewPost(rawPost);
  const url = 'https://usinnau.github.io/rest/';
  const text = `${String(post.title || '').trim()}\n\n${String(post.body || '').trim()}\n\n- 마음 쉼터\n${url}`;
  if (navigator.share){
    try { await navigator.share({ text }); return; }
    catch(err){ if (err && err.name === 'AbortError') return; }
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(text);
      toast('글과 마음 쉼터 주소를 복사했습니다');
      return;
    }
  } catch(err){}
  toast(url);
});

  ctx.sound.register({ stopRadioForTts, startTtsBg, stopTtsBg, acquireTtsWakeLock, releaseTtsWakeLock,
    duckExistingRadioForTts, restoreExistingRadioForTts, pauseTts, menuBadgeNikaya, syncTtsBgUi, isPlaying: () => ttsPlaying });
  return {
    open(){
      todayOpen = true;
      const hi = $('#heroImg'); if (hi) hi.loading = 'eager';
      if (!posts.length) loadPosts(); else refreshPostsIfStale();
      if (typeof window.syncHeroTilt === 'function') window.syncHeroTilt();
    },
    close(){
      todayOpen = false;
      if (ttsPlaying) pauseTts();
      if (typeof window.syncHeroTilt === 'function') window.syncHeroTilt();
    },
    isOpen(){ return todayOpen; },
    refresh(){ refreshPostsIfStale(); },
    applyPushLink,
    boot(cachedHero){
      if (!cachedHero || !cachedHero.id) return;
      const wantsSaved = Array.isArray(ttsSavedIds) && ttsSavedIds.length > 0;
      if (wantsSaved && cachedHero.id !== ttsSavedIds[0]) return;
      renderHero(cachedHero, { keepTts: true, keepSavedCont: true, skipCache: true });
      delete document.documentElement.dataset.bootHero;
      if (wantsSaved){
        ttsSavedMode = true; ttsSavedIdx = 0; ttsSavedCurrentRemoved = false;
        if (ttsContChk) ttsContChk.checked = ttsSavedCont;
        updateTtsContLabel();
      }
    },
    loadPosts, applySlot: applySlotDeepLink, renderReadState
  };
}
