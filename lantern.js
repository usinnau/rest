/* lantern.js — 연등 마당 전용 페이지 (열 때만 불러옵니다)
   약속: mountLantern(panelEl, ctx) -> { open, close, isOpen, refresh }
   ctx: toast, getToday, getUid, readyFirebase, ensureUid, isOffline, addDaysStr, validYmd,
        lanternEnd, bgValues, mask, nick, lanternStore(목록 본채 소유)
   마스킹·종료일·배경 값 규칙은 본채 한곳에만 두고 복제하지 않습니다. */
const LANTERN_CSS = `  .lantern-yard{
    padding:18px 16px 22px;border-radius:var(--radius);border:1px solid var(--line-soft);
    background:radial-gradient(circle at 50% 18%, rgba(235,168,78,.14), transparent 62%),
               linear-gradient(180deg, var(--card), var(--card-2));
    box-shadow:var(--shadow)
  }
  html[data-theme="dark"] .lantern-yard{
    background:radial-gradient(circle at 50% 18%, rgba(235,168,78,.16), transparent 62%),
               linear-gradient(180deg, #1E1A14, #16130E)
  }
  .lantern-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px}
  .lantern-top h2{font-family:var(--serif);font-size:17px;font-weight:600;margin:0}
  .lantern-cnt{font-size:12.5px;color:var(--ink-soft);margin-top:2px}
  .lantern-center{
    display:flex;flex-direction:column;align-items:center;text-align:center;
    padding:18px 14px 16px;margin:6px auto 18px;max-width:300px;
    border-radius:18px;border:1px solid rgba(212,148,62,.32);
    background:radial-gradient(circle at 50% 35%, rgba(255,204,112,.18), transparent 72%);
    cursor:pointer;transition:transform .2s ease;-webkit-tap-highlight-color:transparent;outline:none
  }
  .lantern-center:focus,.lantern-item:focus{outline:none}
  .lantern-center:not(.unlit){transform-origin:50% 18%;will-change:transform;animation:centerLanternSway 12s ease-in-out infinite}
  .lantern-center.unlit:hover{transform:translateY(-2px)}
  @keyframes centerLanternSway{
    0%,100%{transform:rotate(-1.6deg)}
    50%{transform:rotate(1.6deg)}
  }
  .lantern-center.unlit{border-style:dashed;border-color:var(--line);background:transparent}
  .lantern-svg{width:54px;height:66px;display:block;filter:drop-shadow(0 6px 14px rgba(232,145,48,.35));animation:lsway 4.4s ease-in-out infinite}
  .lantern-item .lantern-svg{filter:drop-shadow(0 4px 10px rgba(248,168,58,.44));animation:lanternGlow var(--gdur,4.6s) ease-in-out var(--gd,0s) infinite}
  @keyframes lanternGlow{
    0%,100%{opacity:1}
    50%{opacity:.78}
  }
  .lantern-center:not(.unlit) .lantern-svg{width:86px;height:104px;filter:drop-shadow(0 6px 16px rgba(255,184,76,.62));animation:myLanternBreathe 5.2s ease-in-out infinite}
  @keyframes myLanternBreathe{
    0%,100%{opacity:1;transform:translateY(0)}
    50%{opacity:.76;transform:translateY(-2px)}
  }
  .lantern-item.aged{opacity:.78;will-change:auto}
  .lantern-item.aged .lantern-svg{width:44px;height:54px;filter:none;will-change:auto}
  .lantern-svg.candle-svg{width:62px;height:76px;animation:none!important}
  .lantern-center:not(.unlit) .lantern-svg.candle-svg{width:96px;height:116px;animation:none!important}
  .lantern-item.aged .lantern-svg.candle-svg{width:52px;height:64px}
  .candle-flame{transform-origin:32px 24px;animation:candleFlameFade 3.4s ease-in-out infinite}
  @keyframes candleFlameFade{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.54;transform:scale(.93)}}
  .lantern-center.unlit .lantern-svg{filter:none;opacity:.45;animation:none}
  @keyframes lsway{0%,100%{transform:rotate(-1.8deg) translateY(0)}50%{transform:rotate(1.8deg) translateY(-3px)}}
  @keyframes lanternDrift{
    0%,100%{transform:translateY(var(--ly,0px)) rotate(var(--lr,3deg))}
    50%{transform:translateY(calc(var(--ly,0px) - 7px)) rotate(calc(var(--lr,3deg) * -1))}
  }
  .lantern-wish-1{
    margin-top:8px;font-size:13px;color:var(--ink);font-weight:500;max-width:100%;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.45
  }
  .lantern-author-1{margin-top:2px;font-size:11.5px;color:var(--ink-faint)}
  .lantern-grid{
    display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:14px 10px;
    padding:8px 2px 6px;align-items:start
  }
  @media (min-width:640px){.lantern-grid{grid-template-columns:repeat(4, minmax(0, 1fr));gap:18px 14px}}
  .lantern-item{
    display:flex;flex-direction:column;align-items:center;text-align:center;
    padding:8px 6px;border-radius:14px;cursor:pointer;background:transparent;border:0;color:inherit;
    transform-origin:50% 14%;contain:layout style;
    animation:lanternDrift var(--ldur,7.6s) ease-in-out infinite;
    transition:background .2s ease;-webkit-tap-highlight-color:transparent;outline:none
  }
  .lantern-item.offscreen,.lantern-item.offscreen .lantern-svg,.lantern-item.offscreen .candle-flame{animation-play-state:paused!important}
  .lantern-item:hover{background:rgba(212,148,62,.08)}
  .lantern-item .lantern-wish-1{font-size:12px;width:100%}
  .lantern-empty{text-align:center;padding:24px 10px;font-size:13.5px;color:var(--ink-faint)}
  .lantern-read-acts,.breath-dlg-acts,.ctrl{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  .lantern-read-acts .btn,.breath-dlg-acts .btn,.ctrl .btn{flex:1 1 0;max-width:150px}
  .lantern-yard{position:relative;overflow:hidden;isolation:isolate;contain:layout paint;transition:background .6s ease}
  .lantern-bg-scene{position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.96}
  .lantern-bg-scene svg{width:100%;height:100%;display:block}
  .lantern-bg-scene img{width:100%;height:100%;display:block;object-fit:cover;object-position:center 26%}
  .lantern-bg-veil{position:absolute;inset:0;background:linear-gradient(180deg,rgba(24,18,10,.10),rgba(24,18,10,.16) 55%,rgba(24,18,10,.30))}
  .lantern-yard>*:not(.lantern-bg-scene){position:relative;z-index:1}
  .lantern-yard[data-bg="starry"]{
    background:#060914;border-color:rgba(232,199,102,.32);color:#FFF3D6
  }
  .lantern-yard[data-bg="starry"] .lantern-bg-scene img{
    width:100%;height:100%;object-fit:cover;object-position:right top
  }
  .lantern-yard[data-bg="starry"] .lantern-bg-veil{
    background:linear-gradient(180deg,rgba(8,12,26,.10) 0%,rgba(8,12,26,.22) 55%,rgba(6,9,20,.48) 100%)
  }
  .lantern-yard[data-bg="starry"] .lantern-cnt,
  .lantern-yard[data-bg="starry"] .lantern-author-1,
  .lantern-yard[data-bg="starry"] .lantern-empty{color:rgba(255,243,214,.80)}
  .lantern-yard[data-bg="starry"] .lantern-wish-1{color:#FFF7DF;text-shadow:0 1px 8px rgba(0,0,0,.88)}
  .lantern-yard[data-bg="starry"] .lantern-center:not(.unlit) .lantern-svg,.lantern-yard[data-bg="starry"] .lantern-item:not(.aged) .lantern-svg{filter:drop-shadow(0 2px 14px rgba(255,172,62,.68))}
  .lantern-yard[data-bg="starry"] .lantern-item:hover{background:rgba(255,190,90,.10)}
  .lantern-starry-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden}
  .starry-moon{
    position:absolute;right:3%;top:3.5%;width:78px;height:78px;border-radius:50%;
    background:radial-gradient(circle,rgba(255,232,154,.28) 0%,rgba(255,210,120,.12) 48%,transparent 72%);
    pointer-events:none;
    animation:moonPulse 7.2s ease-in-out infinite
  }
  .starry-star{
    position:absolute;border-radius:50%;background:#FFF7DF;
    pointer-events:none;
    animation:starTwinkle var(--dur,3.8s) ease-in-out infinite
  }
  @keyframes moonPulse{
    0%,100%{opacity:.25;transform:scale(.98)}
    50%{opacity:.75;transform:scale(1.03)}
  }
  @keyframes starTwinkle{
    0%,100%{opacity:.20}
    50%{opacity:.85}
  }
  /* 탱화 배경: 얼굴·후광은 위쪽에 남기고, 아래 마당은 어둡게 분리해 소원글을 살립니다. */
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]){
    background:linear-gradient(180deg,#2A2118 0%,#1D1710 46%,#120E09 100%);
    border-color:rgba(232,199,102,.30);color:#FFF7DF
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-bg-scene{
    background:linear-gradient(180deg,transparent 0%,transparent 34%,rgba(18,13,8,.72) 62%,#120E09 82%)
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-bg-scene img{
    position:absolute;left:0;top:0;width:100%;height:clamp(330px,88vw,470px);
    object-fit:cover;object-position:center 16%;opacity:.80
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"]) .lantern-bg-scene::after{
    content:"";position:absolute;left:48.5%;top:clamp(96px,25vw,124px);width:clamp(240px,64vw,324px);height:clamp(240px,64vw,324px);
    transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;z-index:2;
    background:radial-gradient(ellipse 68% 74% at 50% 60%,transparent 54%,rgba(244,186,44,.82) 59%,rgba(218,148,24,.56) 63%,transparent 68%);
    -webkit-mask-image:linear-gradient(180deg,#000 0%,#000 44%,rgba(0,0,0,.55) 66%,transparent 92%),radial-gradient(ellipse 30% 42% at 50% 94%,transparent 55%,#000 84%);
    -webkit-mask-composite:source-in;
    mask-image:linear-gradient(180deg,#000 0%,#000 44%,rgba(0,0,0,.55) 66%,transparent 92%),radial-gradient(ellipse 30% 42% at 50% 94%,transparent 55%,#000 84%);
    mask-composite:intersect;mix-blend-mode:screen;
    animation:lanternRingBreathe 5.4s ease-in-out infinite
  }
  @keyframes lanternRingBreathe{0%,100%{opacity:.46}50%{opacity:.92}}
  @media (prefers-reduced-motion:reduce){.lantern-yard .lantern-bg-scene::after{animation:none;opacity:.68}}
  @keyframes thangkaBreathe{
    0%,100%{transform:translateY(var(--ty,0px)) scale(var(--s0,1))}
    50%{transform:translateY(var(--ty,0px)) scale(var(--s1,1.055))}
  }
  @media (prefers-reduced-motion:reduce){
    #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-read-scene img{
      animation:none;transform:translateY(var(--ty,0px)) scale(var(--s0,1))
    }
  }
  /* 제석천왕님만 실제로 보이게 18px 올리고, 아래 빈틈이 없게 살짝 키웁니다. */
  .lantern-yard[data-bg="jeseok"] .lantern-bg-scene img{
    transform:translateY(-18px) scale(1.04);transform-origin:center top
  }
  /* 신중탱화: 상단 위엄있는 신중님들이 시원하게 보이도록 배치 */
  .lantern-yard[data-bg="sinjung"] .lantern-bg-scene img{
    transform:translateY(-10px) scale(1.02);transform-origin:center top
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-bg-veil{
    background:linear-gradient(180deg,rgba(20,14,8,.04) 0%,rgba(20,14,8,.08) 30%,rgba(18,13,8,.48) 52%,rgba(15,11,7,.86) 72%,rgba(15,11,7,.94) 100%)
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-top{
    margin-bottom:0;display:block
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-top>div{
    margin:0;padding:0;background:transparent;border:0;box-shadow:none
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-top h2{
    font-size:18px;font-weight:700;color:#FFE7B3;text-shadow:0 1px 6px rgba(0,0,0,.65)
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-cnt{
    position:static;display:block;margin:8px 0 0;color:rgba(255,243,214,.84);
    writing-mode:vertical-rl;max-height:210px;line-height:1.65;letter-spacing:.09em;font-size:12px
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-cnt::after{
    content:'마음쉼터';display:inline-block;margin-top:2em;padding:3px 2px;background:#a63a2e;color:#fff;font-size:10px;line-height:1.25;letter-spacing:.08em;border-radius:2px;writing-mode:vertical-rl
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-center{
    margin-top:clamp(0px,4vw,24px);margin-bottom:10px;padding-top:8px
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-center:not(.unlit) .lantern-svg{
    width:72px;height:88px;filter:drop-shadow(0 4px 14px rgba(255,176,66,.62))
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-center:not(.unlit) .lantern-svg.candle-svg{
    width:84px;height:102px;animation:none!important
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-grid{
    padding:6px 2px 8px;gap:16px 10px;
    background:linear-gradient(180deg,transparent,rgba(10,8,5,.34) 18%,rgba(10,8,5,.42));
    border-radius:18px
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-svg{
    filter:drop-shadow(0 3px 10px rgba(255,176,66,.54))
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-wish-1{
    box-sizing:border-box;padding:4px 8px;border-radius:999px;
    background:rgba(14,10,6,.82);border:1px solid rgba(255,226,154,.24);
    color:#FFF7DF;text-shadow:0 1px 5px rgba(0,0,0,.9);
    box-shadow:0 4px 12px rgba(0,0,0,.24)
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-author-1{
    padding:2px 7px;border-radius:999px;background:rgba(14,10,6,.58);
    color:rgba(255,243,214,.88);text-shadow:0 1px 5px rgba(0,0,0,.9)
  }
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-item:hover{background:rgba(255,190,90,.10)}
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-empty{color:rgba(255,243,214,.78)}
  .lantern-center{border:0!important;background:transparent!important;box-shadow:none!important}
  .lantern-center.unlit{border:0!important;background:transparent!important}
  .lantern-center:focus-visible,.lantern-item:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
  .lantern-item.prayer .lantern-author-1{color:#FFE4A8;font-weight:600}
  .lantern-bg-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--line-soft);background:var(--card-2);margin-bottom:6px}
  .lantern-bg-row label{font-size:13px;color:var(--ink-soft);font-weight:500;white-space:nowrap}
  #lanternWriteBg>div,#lanternReadBg>div{max-height:calc(100dvh - 36px);overflow-y:auto}
  .lantern-bg-row select{max-width:190px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;background:var(--paper);color:var(--ink);font:inherit;font-size:13px}
  .lantern-bg-preview{position:relative;height:94px;border-radius:10px;overflow:hidden;border:1px solid var(--line-soft);background:#070D24;margin-bottom:8px}
  .lantern-bg-preview img,.lantern-bg-preview svg{width:100%;height:100%;display:block;object-fit:cover;object-position:center 18%}
  .lantern-bg-preview span{position:absolute;left:8px;bottom:6px;font-size:11px;color:#FFF5DE;background:rgba(12,9,6,.58);padding:2px 8px;border-radius:999px;pointer-events:none}
  /* 다른 분 연등 팝업: 그분이 고른 배경만 팝업 안에 깔고, 글자는 어두운 베일로 살립니다. */
  #lanternReadCard{position:relative;overflow-x:hidden;overflow-y:auto;isolation:isolate}
  #lanternReadWish{max-height:max(76px,calc(100dvh - 240px));overflow-y:auto}
  #lanternReadCard>*:not(.lantern-read-scene){position:relative;z-index:1}
  .lantern-read-scene{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
  .lantern-read-scene img{width:100%;height:100%;display:block;object-fit:cover;object-position:center 16%}
  .lantern-read-scene .lantern-bg-veil{background:linear-gradient(180deg,rgba(16,12,7,.38) 0%,rgba(16,12,7,.58) 48%,rgba(13,10,6,.82) 100%)}
  #lanternReadCard[data-bg="starry"] .lantern-read-scene img{object-position:right top}
  #lanternReadCard[data-bg="jeseok"] .lantern-read-scene img{--ty:-10px;--s0:1.04;--s1:1.095;transform-origin:center top}
  #lanternReadCard[data-bg="sinjung"] .lantern-read-scene img{--ty:-6px;--s0:1.02;--s1:1.075;transform-origin:center top}
  /* 불보살님·신중탱화 팝업: 얼굴은 위쪽에, 소원글은 중간부터 */
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]){display:flex;flex-direction:column;min-height:min(440px,calc(100dvh - 36px))}
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-read-scene img{height:min(300px,68%);object-position:center 4%;transform-origin:center 22%;--ty:0px;--s0:1;--s1:1.055;animation:thangkaBreathe 7.5s ease-in-out infinite;-webkit-mask-image:linear-gradient(180deg,#000 76%,transparent 100%);mask-image:linear-gradient(180deg,#000 76%,transparent 100%)}
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-read-scene .lantern-bg-veil{background:linear-gradient(180deg,rgba(16,12,7,.10) 0%,rgba(16,12,7,.22) 34%,rgba(14,10,6,.72) 56%,rgba(12,9,5,.94) 100%)}
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) #lanternReadSvg{margin-top:min(168px,38dvh);transform:translateY(20px) scale(.72);margin-bottom:-6px;flex:none}
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) #lanternReadWish{max-height:max(76px,calc(100dvh - 420px))}
  #lanternReadCard:not([data-bg="default"]){background:#17120C!important;color:#FFF7DF!important;border-color:rgba(232,199,102,.42)!important}
  #lanternReadCard:not([data-bg="default"]) #lanternReadAuthor{color:rgba(255,243,214,.88)!important;text-shadow:0 1px 6px rgba(0,0,0,.9)}
  #lanternReadCard:not([data-bg="default"]) #lanternReadWish{padding:10px 12px;border-radius:14px;background:rgba(14,10,6,.68);border:1px solid rgba(255,226,154,.22);text-shadow:0 1px 6px rgba(0,0,0,.9)}
  .lantern-yard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .sasi-maji--lantern{display:flex;flex-direction:column;align-items:center}
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .sasi-maji--read{display:flex;flex-direction:column;align-items:center}
  #lanternMine{position:relative}
  .sasi-maji--lantern{position:absolute;left:calc(50% + 50px);top:64px;width:66px;z-index:2;margin:0}
  .lantern-read-hero{position:relative;display:flex;justify-content:center;align-items:flex-end;margin-bottom:8px}
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) .lantern-read-hero{margin-top:min(168px,38dvh);transform:translateY(20px);margin-bottom:2px}
  #lanternReadCard:is([data-bg="sakyamuni"],[data-bg="amitabha"],[data-bg="bhaisajya"],[data-bg="avalokitesvara"],[data-bg="ksitigarbha"],[data-bg="jeseok"],[data-bg="sinjung"]) #lanternReadSvg{margin-top:0 !important;transform:scale(.72);margin-bottom:-8px !important}
  .sasi-maji--read{position:absolute;left:calc(50% + 44px);bottom:-14px;width:62px;z-index:2}
  #lanternReadCard:not([data-bg="default"]) .btn.ghost{background:rgba(20,15,9,.62);color:#FFF7DF;border-color:rgba(255,226,154,.36)}
  #lanternReadCard:not([data-bg="default"]) #lanternDelConfirm{background:rgba(20,15,9,.72)!important;border-color:rgba(255,226,154,.30)!important}
  #lanternReadCard:not([data-bg="default"]) #lanternDelConfirm p{color:#FFF7DF!important}
  @media (max-width:360px){
    .lantern-read-acts{flex-wrap:nowrap;gap:6px}
    .lantern-read-acts .btn.unified{min-width:0;padding:9px 6px;font-size:12.5px}
    .lantern-bg-row{gap:6px;padding:8px 9px}
    .lantern-bg-row label{font-size:12px}
    .lantern-bg-row select{max-width:152px;min-width:0;padding:6px 6px;font-size:12px}
  }
  @media (max-width:345px){
    .lantern-bg-row select{max-width:138px}
  }
`;
const LANTERN_HTML = `    <div class="lantern-yard" id="lanternYard">
      <div class="lantern-bg-scene" id="lanternBgScene" aria-hidden="true"></div>
      <div class="lantern-top">
        <div>
          <h2>🏮 오늘의 연등 마당</h2>
          <div class="lantern-cnt" id="lanternCount">등불을 살펴보는 중…</div>
        </div>
      </div>
      <div style="position:relative">
        <button type="button" class="sasi-maji sasi-maji--lantern" aria-label="사시마지 공양 (오전 10~11시)"><svg class="sasi-maji-steam" viewBox="0 0 42 28" aria-hidden="true"><path d="M12 24 C10 17, 15 12, 12 4"/><path d="M21 25 C24 18, 18 11, 22 3"/><path d="M30 24 C28 17, 33 12, 30 5"/></svg><img src="images/sasi-maji.webp?v=2" alt="사시마지" loading="lazy" decoding="async"></button>
        <div id="lanternMine"></div>
      </div>
      <div class="lantern-grid" id="lanternOthers"></div>
      <div id="lanternFootCta" style="text-align:center;margin-top:16px">
        <button class="btn primary mini" id="lanternFootBtn" type="button">🏮 내 연등 소원 밝히기</button>
      </div>
    </div>

    <div id="lanternReadBg" hidden style="position:fixed;inset:0;z-index:1200;background:rgba(12,10,7,.74);display:none;align-items:center;justify-content:center;padding:18px">
      <div id="lanternReadCard" data-bg="default" role="dialog" aria-modal="true" style="background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px;max-width:360px;width:100%;padding:20px;box-shadow:0 16px 40px rgba(0,0,0,.24);text-align:center">
        <div class="lantern-read-scene" id="lanternReadScene" aria-hidden="true"></div>
        <div class="lantern-read-hero">
          <div id="lanternReadSvg" style="display:flex;justify-content:center"></div>
          <button type="button" class="sasi-maji sasi-maji--read" aria-label="사시마지 공양 (오전 10~11시)"><svg class="sasi-maji-steam" viewBox="0 0 42 28" aria-hidden="true"><path d="M12 24 C10 17, 15 12, 12 4"/><path d="M21 25 C24 18, 18 11, 22 3"/><path d="M30 24 C28 17, 33 12, 30 5"/></svg><img src="images/sasi-maji.webp?v=2" alt="사시마지" loading="lazy" decoding="async"></button>
        </div>
        <div id="lanternReadAuthor" style="font-size:12.5px;color:var(--ink-faint);margin-bottom:8px"></div>
        <p id="lanternReadWish" style="font-size:15px;line-height:1.7;margin:0 0 16px;white-space:pre-wrap;word-break:break-word"></p>
        <div class="lantern-read-acts" id="lanternReadActs">
          <button class="btn ghost mini unified" id="lanternReadEdit" type="button" hidden>고치기</button>
          <button class="btn ghost mini unified" id="lanternReadDel" type="button" hidden>내리기</button>
          <button class="btn primary mini unified" id="lanternReadClose" type="button">닫기</button>
        </div>
        <div id="lanternDelConfirm" hidden style="margin-top:4px;padding:12px;border-radius:12px;background:var(--paper);border:1px solid var(--line)">
          <p style="margin:0 0 10px;font-size:13.5px;color:var(--ink)">정말 내 연등을 내리시겠어요?</p>
          <div class="lantern-read-acts">
            <button class="btn ghost mini unified" id="lanternDelNo" type="button">아니오</button>
            <button class="btn primary mini unified" id="lanternDelYes" type="button">예</button>
          </div>
        </div>
      </div>
    </div>

    <div id="lanternWriteBg" hidden style="position:fixed;inset:0;z-index:1200;background:rgba(20,18,14,.56);display:none;align-items:center;justify-content:center;padding:18px">
      <div role="dialog" aria-modal="true" style="background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px;max-width:360px;width:100%;padding:20px;box-shadow:0 16px 40px rgba(0,0,0,.24)">
        <h3 style="margin:0 0 6px;font-family:var(--serif);font-size:16px">🏮 오늘의 연등 밝히기</h3>
        <p style="margin:0 0 12px;font-size:13px;color:var(--ink-soft)">절에서도 발원문은 법당에 올리고 등에는 별명만 적습니다. 실명·주소·전화번호는 적지 마세요.</p>
        <label class="sr" for="lanternWishInput">소원 한 줄</label>
        <textarea id="lanternWishInput" rows="3" maxlength="120" placeholder="예) 오늘 하루 모두 평안하고 건강하기를" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font:inherit;font-size:14px;line-height:1.5;min-height:80px;max-height:160px;overflow-y:auto;resize:none;margin-bottom:8px"></textarea>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
          <label class="sr" for="lanternNickInput">법명이나 별명</label>
          <input id="lanternNickInput" type="text" maxlength="20" placeholder="법명이나 별명 (예: 연꽃, 길벗)" style="flex:1;min-width:0;padding:8px 11px;border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font:inherit;font-size:13.5px;margin:0">
          <div id="lanternWishCount" style="flex:0 0 auto;white-space:nowrap;font-size:11.5px;color:var(--ink-faint)">0 / 120자</div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--line-soft);background:var(--card-2);margin-bottom:6px">
          <label for="lanternStartDate" style="font-size:13px;color:var(--ink-soft);font-weight:500">🕯️ 시작 날짜</label>
          <input id="lanternStartDate" type="date" style="border:1px solid var(--line);border-radius:8px;padding:5px 8px;background:var(--paper);color:var(--ink);font:inherit;font-size:13px">
        </div>
        <div class="lantern-bg-row">
          <label for="lanternBgSelect">🌌 배경 선택</label>
          <select id="lanternBgSelect" aria-label="내 연등 배경 선택">
            <option value="default">기본</option>
            <option value="sakyamuni">석가모니부처님</option>
            <option value="amitabha">아미타부처님</option>
            <option value="bhaisajya">약사여래부처님</option>
            <option value="avalokitesvara">관세음보살님</option>
            <option value="ksitigarbha">지장보살님</option>
            <option value="jeseok">제석천왕님</option>
            <option value="sinjung">신중탱화</option>
            <option value="starry">반짝이는 밤하늘</option>
          </select>
        </div>
        <div id="lanternBgPreview" class="lantern-bg-preview" hidden></div>
        <div id="lanternPeriodNote" style="font-size:12px;color:var(--ink-faint);margin-bottom:14px">오늘부터 7일간 마당에 켜집니다. 고른 배경은 내 마당과, 다른 분이 내 연등을 눌렀을 때 뜨는 팝업에 함께 머뭅니다.</div>
        <div class="lantern-read-acts">
          <button class="btn ghost mini unified" id="lanternWriteCancel" type="button">취소</button>
          <button class="btn primary mini unified" id="lanternWriteSave" type="button">등불 밝히기</button>
        </div>
      </div>
    </div>
`;

export function mountLantern(panelEl, ctx){
  if (!document.getElementById('lantern-page-style')){
    const st = document.createElement('style');
    st.id = 'lantern-page-style';
    st.textContent = LANTERN_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = LANTERN_HTML;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const { toast, addDaysStr, validYmd, lanternEnd } = ctx;
  const todayKey = () => ctx.getToday();
  const LANTERN_BG_VALUES = ctx.bgValues;
  let lanternOpen = false;

/* ---------- 연등 마당 ---------- */
let lanternList = null;
let activeLantern = null;

const LANTERN_BG_LS = 'shimteo.lantern.bg';
/* 연등 날짜 규칙: 시작일이 오늘 이하이면 이미 개시된 연등이라
   사용자는 날짜를 바꿀 수 없습니다(글·이름·배경은 수정 가능).
   시작일이 내일 이후인 예약 연등만 본인이 날짜를 다시 정할 수 있고,
   그때는 본인 시작일 기준 7일(시작일+6)로 기간을 새로 계산합니다.
   관리자는 개시 여부와 상관없이 시작일~종료일을 바꿀 수 있습니다. */
function lanternStarted(item){
  const start = (item && validYmd(item.date)) ? item.date : todayKey();
  return start <= todayKey();
}
function lanternBgOf(item){
  if (item && LANTERN_BG_VALUES.includes(item.bg)) return item.bg;
  try {
    const saved = JSON.parse(localStorage.getItem(LANTERN_BG_LS) || 'null');
    if (saved && item && saved.uid && item.uid && saved.uid === item.uid && LANTERN_BG_VALUES.includes(saved.bg)) return saved.bg;
  } catch(e){}
  return 'default';
}
function saveLanternBg(uid, bg, date){
  try {
    if (!uid || !LANTERN_BG_VALUES.includes(bg) || bg === 'default') localStorage.removeItem(LANTERN_BG_LS);
    else localStorage.setItem(LANTERN_BG_LS, JSON.stringify({ uid, bg, date: date || todayKey() }));
  } catch(e){}
}
const LANTERN_BG_IMAGES = {
  sakyamuni:'images/lantern-bg-shakyamuni.jpg',
  amitabha:'images/lantern-bg-amitabha.jpg',
  bhaisajya:'images/lantern-bg-bhaisajyaguru.jpg',
  avalokitesvara:'images/lantern-bg-avalokitesvara.jpg',
  ksitigarbha:'images/lantern-bg-ksitigarbha.jpg',
  jeseok:'images/lantern-bg-jeseok.jpg',
  sinjung:'images/lantern-bg-sinjung.jpg',
  starry:'images/lantern-bg-starry.jpg'
};
function lanternBgSceneHtml(bg){
  if (!bg || bg === 'default') return '';
  const src = LANTERN_BG_IMAGES[bg];
  if (!src) return '';
  if (bg === 'starry'){
    const stars = [
      [14,8,2.4,3.2],[34,12,2.0,4.1],[52,7,2.6,3.6],[66,15,2.2,4.5],[24,19,1.8,3.8],
      [44,23,2.0,4.2],[88,22,2.4,3.4],[18,30,1.8,4.8],[58,29,2.2,3.9],[92,34,1.8,4.4],
      [38,37,2.0,3.5],[74,40,1.8,4.6],[26,44,2.2,4.0],[64,46,2.0,3.7]
    ].map(([x,y,sz,dur])=>`<span class="starry-star" style="left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;--dur:${dur}s"></span>`).join('');
    return `<img src="${src}" alt="" loading="lazy" decoding="async">
      <div class="lantern-starry-fx"><div class="starry-moon"></div>${stars}</div>
      <div class="lantern-bg-veil"></div>`;
  }
  return `<img src="${src}" alt="" loading="lazy" decoding="async"><div class="lantern-bg-veil"></div>`;
}
function applyLanternBg(bg){
  const yard = $('#lanternYard');
  const scene = $('#lanternBgScene');
  const value = LANTERN_BG_VALUES.includes(bg) ? bg : 'default';
  if (yard && yard.dataset.bg === value && scene && (value === 'default' ? !scene.innerHTML : scene.innerHTML)) return;
  if (yard) yard.dataset.bg = value;
  if (scene) scene.innerHTML = lanternBgSceneHtml(value);
}
function lanternSvgHtml(lit){
  const body = lit ? '#F39C4F' : '#9C9488';
  const hi = lit ? '#FFE29A' : '#BEB7AC';
  const rim = lit ? '#C86428' : '#736C62';
  return `<svg class="lantern-svg" viewBox="0 0 64 78" aria-hidden="true">
    <line x1="32" y1="2" x2="32" y2="12" stroke="${rim}" stroke-width="2" stroke-linecap="round"/>
    <rect x="23" y="11" width="18" height="5" rx="2.5" fill="${rim}"/>
    <ellipse cx="32" cy="36" rx="20" ry="21" fill="${body}" stroke="${rim}" stroke-width="1.6"/>
    <ellipse cx="32" cy="36" rx="12" ry="20.5" fill="none" stroke="${hi}" stroke-width="1.2" opacity=".72"/>
    ${lit ? `<circle cx="32" cy="36" r="7.5" fill="${hi}" opacity=".85"/><path d="M32 29c3 4 3.5 7.5 0 10.5c-3.5-3-3-6.5 0-10.5z" fill="#FFF7DF"/>` : ''}
    <rect x="24" y="56" width="16" height="4.5" rx="2" fill="${rim}"/>
    <line x1="32" y1="60.5" x2="32" y2="73" stroke="${rim}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="32" cy="74" r="2.2" fill="${rim}"/>
  </svg>`;
}
function candleSvgHtml(){
  return `<svg class="lantern-svg candle-svg" viewBox="0 0 64 78" aria-hidden="true">
    <g class="candle-flame">
      <ellipse cx="32" cy="23" rx="13" ry="13" fill="#FFE29A" opacity=".38"/>
      <path d="M32 13c3.8 5.4 4.4 9.8 0 13.8c-4.4-4-3.8-8.4 0-13.8z" fill="#FFB347"/>
      <path d="M32 17.5c2 3 2.3 5.4 0 7.6c-2.3-2.2-2-4.6 0-7.6z" fill="#FFF7DF"/>
    </g>
    <line x1="32" y1="27" x2="32" y2="30" stroke="#5A4634" stroke-width="1.6" stroke-linecap="round"/>
    <rect x="24" y="30" width="16" height="33" rx="3" fill="#F8EFE0" stroke="#C8A984" stroke-width="1.5"/>
    <path d="M24 34c3 2.5 5 1 8 2.8c3 1.8 5 0 8-1.5" fill="none" stroke="#E8D8BE" stroke-width="1.4"/>
    <ellipse cx="32" cy="65" rx="13" ry="3.2" fill="#B88B5A" opacity=".8"/>
  </svg>`;
}
function lanternIconHtml(item, lit){
  const isLastDay = !!(item && !item.seed && lanternEnd(item) === todayKey());
  if (isLastDay && lit) return candleSvgHtml();
  return lanternSvgHtml(lit);
}
function hashOffset(str){
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  const y = ((Math.abs(h) % 19) - 7); // -7px ~ +11px
  const mag = 2.4 + ((Math.abs(h >> 4) % 7) * 0.4); // 2.4deg ~ 4.8deg
  const sign = ((h >> 3) & 1) ? 1 : -1;
  const r = Number((mag * sign).toFixed(1));
  const dur = (6.4 + ((Math.abs(h >> 7) % 10) * 0.28)).toFixed(2); // 6.4s ~ 8.92s
  const d = ((Math.abs(h >> 11) % 30) * 0.25).toFixed(2);
  const gdur = (3.4 + ((Math.abs(h >> 14) % 11) * 0.26)).toFixed(2); // 3.4s ~ 6.0s
  const gd = ((Math.abs(h >> 18) % 24) * 0.23).toFixed(2);
  return { y, r, dur, d, gdur, gd };
}
const SEED_LANTERN_POOL = [
  { id:'seed-1', seed:true, author:'연화심', wish:'부모님 건강하시고 우리 가족 모두 탈 없이 평안한 한 주 되기를 빕니다.' },
  { id:'seed-2', seed:true, author:'맑은샘', wish:'요즘 생각이 많아 밤잠을 설치는데, 심신이 안정되고 마음이 고요해지기를.' },
  { id:'seed-3', seed:true, author:'쉼터 등불', wish:'작은 친절과 미소 하나가 오늘 누군가의 큰 위로가 되기를 바랍니다.' },
  { id:'seed-4', seed:true, author:'박*수', wish:'딸아이 시험 준비하는 동안 아프지 않고 제 실력 편히 다 발휘하기를.' },
  { id:'seed-5', seed:true, author:'쉼터 등불', wish:'지나간 일에 매이지 않고 지금 이 한 걸음에 온전한 평화가 깃들기를.' },
  { id:'seed-6', seed:true, author:'해인', wish:'하는 일 순조롭게 풀리고, 만나는 인연마다 서로 웃으며 지낼 수 있기를.' },
  { id:'seed-7', seed:true, author:'김*희', wish:'무릎 아프신 어머님 이번 겨울 따뜻하고 가볍게 잘 나시길 발원합니다.' },
  { id:'seed-8', seed:true, author:'보리', wish:'화나는 일이 올라와도 한 번 깊게 숨 고르고 부드럽게 넘길 수 있기를.' },
  { id:'seed-9', seed:true, author:'이*준', wish:'먼 길 오가는 가족들 언제나 안전하고 마음 편히 다녀오기를 빕니다.' },
  { id:'seed-10', seed:true, author:'산책자', wish:'남과 비교하지 않고 오늘 내가 가진 작은 복에 감사할 줄 알기를.' },
  { id:'seed-11', seed:true, author:'정*숙', wish:'손주들 밝고 건강하게 자라고 온 집안에 웃음소리 끊이지 않기를.' },
  { id:'seed-12', seed:true, author:'연꽃길', wish:'어려운 시기 지나는 모든 분들에게도 따뜻한 숨 쉴 틈이 생기기를.' },
  { id:'seed-13', seed:true, author:'최*영', wish:'어깨 뭉친 일들 차근차근 풀리고 오늘 밤 편안히 쉴 수 있기를.' },
  { id:'seed-14', seed:true, author:'송림', wish:'욕심 조금 내려놓고 지금 곁에 있는 사람들과 다정히 지내기를.' },
  { id:'seed-15', seed:true, author:'한*민', wish:'새로운 시작 앞에 떨리는 마음 가라앉고 차분히 한 걸음 내딛기를.' }
];
const SEED_LANTERNS = SEED_LANTERN_POOL.slice().sort(()=> Math.random() - 0.5).slice(0, 9);
const KOREAN_SURNAMES = new Set('김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구신임나민진엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제탁국어은편용'.split(''));
const MASK_NAME_EXCLUSIONS = /(기도|도반|스님|보살|거사|처사|불자|쉼터|등불|연꽃|마음|평안|행복|산책|바다|하늘|달빛|햇살|새벽|저녁|아침|소원|천도|발원|연꽃길|길벗|연화|청풍|송림|자비|무량|공덕|원력|선심|청정|조상|부처|여래|천왕|관세음|아미타불|아미타|석가모니불|석가모니|약사여래불|약사여래|지장|제석천|재석천|제석|재석|신중|문수|보현|미륵|비로자나|대세지|관음|산신|칠성|독성|용왕|조왕|신장|성중|어머님|아버님|할머님|할아버님|어머니|아버지|선생님|선생|고객님|고객|기사님|기사|강사님|강사|원장님|원장|선배님|선배|후배님|후배|하느님|하나님|손주님|손주|은사님|은사|도련님|도련|이웃님|이웃|고모님|이모님|삼촌님|오빠님|누나님|언니님|형님|아우님|작성자)$/;
function saveLanternMineRaw(id, wish, author){
  try {
    if (!id) localStorage.removeItem(ctx.lanternMine.rawLs);
    else localStorage.setItem(ctx.lanternMine.rawLs, JSON.stringify({ id, wish: wish || '', author: author || '' }));
  } catch(e){}
}
function fmtShortMD(ymd){
  const p = (ymd || '').split('-');
  return p.length === 3 ? `${Number(p[1])}/${Number(p[2])}` : ymd;
}
function isLanternVisible(d, uid){
  const start = d.date || todayKey();
  const end = lanternEnd(d);
  if (end < todayKey()) return false;
  if (start > todayKey()) return !!(uid && d.uid === uid);
  return true;
}
function updateLanternPeriodNote(){
  const inp = $('#lanternStartDate');
  const note = $('#lanternPeriodNote');
  if (!inp || !note) return;
  const s = inp.value || todayKey();
  const savedEnd = inp.dataset.endDate;
  if (inp.dataset.locked === '1'){
    const e = (validYmd(savedEnd) && savedEnd >= s) ? savedEnd : addDaysStr(s, 6);
    note.textContent = `이미 시작된 연등이라 날짜는 바꿀 수 없어요. ${fmtShortMD(s)}부터 ${fmtShortMD(e)}까지 마당에 켜집니다. 글과 배경은 고칠 수 있습니다.`;
    return;
  }
  // 예약 연등의 날짜를 그대로 두면 관리자 종료일을 유지하고,
  // 본인이 날짜를 다시 정하면 본인 시작일 기준 7일로 새로 계산합니다.
  const unchanged = inp.dataset.originalDate && s === inp.dataset.originalDate;
  const e = (unchanged && validYmd(savedEnd) && savedEnd >= s) ? savedEnd : addDaysStr(s, 6);
  note.textContent = `${fmtShortMD(s)}부터 ${fmtShortMD(e)}까지 마당에 켜집니다. 고른 배경은 내 마당과, 다른 분이 내 연등을 눌렀을 때 뜨는 팝업에 함께 머뭅니다.`;
}
const LANTERN_VISIT_SEED = String(Math.floor(Math.random() * 1e9));
function lanternMixRank(key){
  let h = 2166136261;
  const s = LANTERN_VISIT_SEED + ':' + String(key || '');
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0);
}
function renderLanterns(){
  ctx.lanternStore.set(lanternList);
  const items = (Array.isArray(lanternList) ? lanternList : []).filter(x => x && (x.seed || isLanternVisible(x, ctx.getUid())));
  const cntEl = $('#lanternCount');
  const mineEl = $('#lanternMine');
  const othersEl = $('#lanternOthers');
  const footCta = $('#lanternFootCta');
  if (!cntEl || !mineEl || !othersEl) return;
  const mine = items.find(x => (ctx.getUid() && x.uid === ctx.getUid()));
  applyLanternBg(mine ? lanternBgOf(mine) : 'default');
  const realOthers = items.filter(x => !(ctx.getUid() && x.uid === ctx.getUid()));
  const end1 = addDaysStr(todayKey(), 1);
  const end3 = addDaysStr(todayKey(), 3);
  const tierOf = (x) => {
    const e = lanternEnd(x);
    if (e <= end1) return 0; // 오늘·내일 종료: 최상단 3칸 중 하나 우선
    if (e <= end3) return 1; // 2~3일 남음: 상단 우선
    return 2;                // 4일 이상 여유
  };
  const mixVisit = (arr) => arr.slice().sort((a, b) => lanternMixRank(a.id || a.uid || '') - lanternMixRank(b.id || b.uid || ''));
  const t0 = mixVisit(realOthers.filter(x => tierOf(x) === 0));
  const t1 = mixVisit(realOthers.filter(x => tierOf(x) === 1));
  const t2 = mixVisit(realOthers.filter(x => tierOf(x) === 2));
  const prioritized = t0.concat(t1, t2);
  const needSeeds = Math.max(0, 9 - realOthers.length);
  const frontPool = prioritized.slice(0, 9).concat(mixVisit(SEED_LANTERNS.slice(0, needSeeds)));
  const topRow = frontPool.length >= 3 ? mixVisit(frontPool.slice(0, 3)) : mixVisit(frontPool);
  const subRows = frontPool.length > 3 ? frontPool.slice(3) : [];
  const front = topRow.concat(subRows);
  const rest = mixVisit(prioritized.slice(9));
  const displayOthers = front.concat(rest);
  cntEl.textContent = '따뜻한 등불들이 마당을 밝히고 있습니다';
  if (footCta) footCta.hidden = !!mine;

  mineEl.innerHTML = '';
  if (mine){
    const scheduled = (mine.date || todayKey()) > todayKey();
    const isLast = lanternEnd(mine) === todayKey();
    const centerCard = document.createElement('button');
    centerCard.type = 'button';
    centerCard.className = 'lantern-center' + (scheduled ? ' unlit' : '');
    centerCard.innerHTML = `${lanternIconHtml(mine, !scheduled)}<div class="lantern-wish-1"></div><div class="lantern-author-1"></div>`;
    centerCard.querySelector('.lantern-wish-1').textContent = mine.wish || '고요한 발원';
    centerCard.querySelector('.lantern-author-1').textContent = scheduled
      ? `내 연등 (${fmtShortMD(mine.date)}부터 ${fmtShortMD(lanternEnd(mine))}까지 켜짐) · ${mine.author || '익명도반'}`
      : `내 ${isLast ? '촛불(마지막 날)' : '연등'} · ${mine.author || '익명도반'} (${fmtShortMD(mine.date || todayKey())}~${fmtShortMD(lanternEnd(mine))})`;
    centerCard.addEventListener('click', ()=> openLanternRead(mine));
    mineEl.appendChild(centerCard);
  }

  othersEl.innerHTML = '';
  const frag = document.createDocumentFragment();
  displayOthers.forEach((item, idx) => {
    const off = hashOffset(item.id || item.uid || '0');
    const aged = idx >= 9;
    const btn = document.createElement('button');
    btn.type = 'button';
    const isPrayer = String(item.author || '').startsWith('🙏');
    btn.className = 'lantern-item' + (aged ? ' aged' : '') + (isPrayer ? ' prayer' : '');
    btn.style.setProperty('--ly', `${off.y}px`);
    btn.style.setProperty('--lr', `${off.r}deg`);
    btn.style.setProperty('--ldur', `${off.dur}s`);
    btn.style.setProperty('--gdur', `${off.gdur}s`);
    btn.style.setProperty('--gd', `-${off.gd}s`);
    btn.style.animationDelay = `-${off.d}s`;
    btn.innerHTML = `${lanternIconHtml(item, true)}<div class="lantern-wish-1"></div><div class="lantern-author-1"></div>`;
    btn.querySelector('.lantern-wish-1').textContent = ctx.mask.text(item.wish || '마음의 평안');
    btn.querySelector('.lantern-author-1').textContent = item.seed ? (item.author || '쉼터 등불') : ctx.mask.name(item.author || '익명도반');
    btn.addEventListener('click', ()=> openLanternRead(item));
    frag.appendChild(btn);
  });
  othersEl.appendChild(frag);
  if (typeof observeLanternItems === 'function') observeLanternItems();
}
let lanternScrollObs = null;
function observeLanternItems(){
  if (!('IntersectionObserver' in window)) return;
  if (lanternScrollObs) lanternScrollObs.disconnect();
  lanternScrollObs = new IntersectionObserver((entries)=>{
    entries.forEach(en => en.target.classList.toggle('offscreen', !en.isIntersecting));
  }, { rootMargin: '80px 0px' });
  $$('#lanternOthers .lantern-item').forEach(el => lanternScrollObs.observe(el));
}
const LANTERN_CACHE_LS = 'shimteo.lantern.cache.v1';
async function loadLanterns(force){
  if (lanternList !== null && !force){ renderLanterns(); return; }
  if (ctx.isOffline()){
    if (lanternList === null){
      try {
        const raw = localStorage.getItem(LANTERN_CACHE_LS);
        const cached = raw ? JSON.parse(raw) : null;
        lanternList = (cached && Array.isArray(cached.items)) ? cached.items : [];
      } catch (e){ lanternList = []; }
    }
    renderLanterns();
    return;
  }
  const f = await ctx.readyFirebase();
  if (!f){ if (lanternList === null) lanternList = []; renderLanterns(); return; }
  await ctx.ensureUid();
  if (lanternList === null){
    try {
      const raw = localStorage.getItem(LANTERN_CACHE_LS);
      if (raw){
        const cached = JSON.parse(raw);
        if (cached && Array.isArray(cached.items) && (Date.now() - (cached.ts || 0) < 30 * 60 * 1000)){
          lanternList = cached.items;
          renderLanterns();
        }
      }
    } catch (e){}
  }
  try {
    const q = f.query(f.collection(f.db, 'lanterns'), f.orderBy('createdAt', 'desc'), f.limit(40));
    const snap = await f.getDocs(q);
    const list = [];
    const expireCut = addDaysStr(todayKey(), -1);
    snap.forEach(docSnap => {
      const d = docSnap.data();
      if (ctx.getUid() && d && d.uid === ctx.getUid() && lanternEnd(d) < expireCut){
        f.deleteDoc(f.doc(f.db, 'lanterns', docSnap.id)).catch(()=>{});
        saveLanternBg(ctx.getUid(), 'default');
        saveLanternMineRaw(null);
        return;
      }
      if (isLanternVisible(d, ctx.getUid())) list.push(Object.assign({ id: docSnap.id }, d));
    });
    const sig = arr => (arr || []).map(x => `${x.id||''}|${x.date||''}|${x.endDate||''}|${x.author||''}|${x.wish||''}|${x.bg||''}`).join('\n');
    const changed = !lanternList || sig(lanternList) !== sig(list);
    lanternList = list;
    try { localStorage.setItem(LANTERN_CACHE_LS, JSON.stringify({ ts: Date.now(), items: list })); } catch (e){}
    if (changed) renderLanterns();
  } catch(e){
    console.warn('[쉼터] 연등 불러오기 실패', e);
    if (lanternList === null) lanternList = [];
    renderLanterns();
  }
}
function openLanternRead(item){
  activeLantern = item;
  const bg = $('#lanternReadBg');
  if (!bg) return;
  if (item && String(item.author || '').startsWith('🙏')) ctx.bell.play(0.32);
  const s = item.date || todayKey();
  const e = lanternEnd(item);
  $('#lanternReadSvg').innerHTML = lanternIconHtml(item, s <= todayKey());
  $('#lanternReadAuthor').textContent = item.seed
    ? `${item.author || '쉼터 등불'}`
    : `${ctx.mask.name(item.author || '익명도반')} · ${fmtShortMD(s)} ~ ${fmtShortMD(e)}`;
  $('#lanternReadWish').textContent = ctx.mask.text(item.wish || '고요한 발원');
  const isMine = !!(ctx.getUid() && item.uid === ctx.getUid());
  // 팝업 배경만 그 연등을 켠 분이 고른 배경으로 바꿉니다. 마당 배경은 내 배경 그대로입니다.
  const readBg = lanternBgOf(item);
  const readCard = $('#lanternReadCard');
  const readScene = $('#lanternReadScene');
  if (readCard) readCard.dataset.bg = readBg;
  if (readScene) readScene.innerHTML = lanternBgSceneHtml(readBg);
  $('#lanternReadEdit').hidden = !isMine;
  $('#lanternReadDel').hidden = !isMine;
  resetLanternDelConfirm();
  bg.hidden = false; bg.style.display = 'flex';
}
function resetLanternDelConfirm(){
  const acts = $('#lanternReadActs');
  const box = $('#lanternDelConfirm');
  const yes = $('#lanternDelYes');
  if (acts) acts.hidden = false;
  if (box) box.hidden = true;
  if (yes) yes.disabled = false;
}
function closeLanternRead(){
  resetLanternDelConfirm();
  const readCard = $('#lanternReadCard');
  const readScene = $('#lanternReadScene');
  if (readCard) readCard.dataset.bg = 'default';
  if (readScene) readScene.innerHTML = '';
  const bg = $('#lanternReadBg');
  if (bg){ bg.hidden = true; bg.style.display = 'none'; }
}
function updateLanternBgPreview(bg){
  const pv = $('#lanternBgPreview'); if (!pv) return;
  const val = LANTERN_BG_VALUES.includes(bg) ? bg : 'default';
  if (val === 'default'){ pv.hidden = true; pv.innerHTML = ''; return; }
  pv.innerHTML = `${lanternBgSceneHtml(val)}<span>선택한 배경 미리보기</span>`;
  pv.hidden = false;
}
function openLanternWrite(){
  if (ctx.isOffline()){ toast('인터넷 연결 후 연등을 밝힐 수 있습니다'); return; }
  const bg = $('#lanternWriteBg');
  if (!bg) return;
  loadLtTg().then(tg => { if (tg && tg.attachDraftCounter) tg.attachDraftCounter($('#lanternWishInput'), { key: mine ? '' : 'lantern', max: 120, counterEl: $('#lanternWishCount'), chips: ['가족 모두 건강하길', '마음이 평안하길', '오늘도 무탈하길'] }); });
  const mine = (lanternList || []).find(x => (ctx.getUid() && x.uid === ctx.getUid()));
  const rawMine = mine ? ctx.lanternMine.loadRaw(mine.id) : null;
  $('#lanternWishInput').value = mine ? ((rawMine && rawMine.wish) || mine.wish || '') : '';
  syncLanternWishBox();
  $('#lanternNickInput').value = mine ? ((rawMine && rawMine.author) || mine.author || '') : (ctx.nick.get() || '');
  const sd = $('#lanternStartDate');
  if (sd){
    const locked = !!(mine && lanternStarted(mine));
    sd.disabled = locked;
    sd.dataset.locked = locked ? '1' : '';
    sd.dataset.originalDate = (mine && validYmd(mine.date)) ? mine.date : '';
    sd.dataset.endDate = mine ? lanternEnd(mine) : '';
    sd.value = (mine && validYmd(mine.date)) ? mine.date : todayKey();
    // 개시된 연등은 지난 시작일을 그대로 보여 주고, 예약·새 연등은 오늘 이전을 고를 수 없게 합니다.
    if (locked) sd.removeAttribute('min'); else sd.min = todayKey();
    sd.title = locked ? '이미 시작된 연등이라 날짜는 바꿀 수 없어요' : '';
    sd.setAttribute('aria-describedby', 'lanternPeriodNote');
  }
  const bgSel = $('#lanternBgSelect');
  const curBg = mine ? lanternBgOf(mine) : 'default';
  if (bgSel) bgSel.value = curBg;
  updateLanternBgPreview(curBg);
  updateLanternPeriodNote();
  bg.hidden = false; bg.style.display = 'flex';
  setTimeout(()=> $('#lanternWishInput').focus(), 40);
}
function syncLanternWishBox(){
  const el = $('#lanternWishInput'), cnt = $('#lanternWishCount');
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.min(Math.max(el.scrollHeight, 80), 160) + 'px';
  if (cnt) cnt.textContent = `${(el.value || '').length} / 120자`;
}
$('#lanternWishInput')?.addEventListener('input', syncLanternWishBox);
$('#lanternStartDate')?.addEventListener('change', updateLanternPeriodNote);
$('#lanternBgSelect')?.addEventListener('change', e=>{
  applyLanternBg(e.target.value);
  updateLanternBgPreview(e.target.value);
});
function closeLanternWrite(){
  const bg = $('#lanternWriteBg');
  if (bg){ bg.hidden = true; bg.style.display = 'none'; }
  const mine = (lanternList || []).find(x => (ctx.getUid() && x.uid === ctx.getUid()));
  applyLanternBg(mine ? lanternBgOf(mine) : 'default');
}
$('#lanternFootBtn')?.addEventListener('click', openLanternWrite);
$('#lanternReadClose')?.addEventListener('click', closeLanternRead);
$('#lanternReadBg')?.addEventListener('click', e=>{ if (e.target.id === 'lanternReadBg') closeLanternRead(); });
$('#lanternWriteCancel')?.addEventListener('click', closeLanternWrite);
$('#lanternWriteBg')?.addEventListener('click', e=>{ if (e.target.id === 'lanternWriteBg') closeLanternWrite(); });
$('#lanternReadEdit')?.addEventListener('click', ()=>{ closeLanternRead(); openLanternWrite(); });
$('#lanternReadDel')?.addEventListener('click', ()=>{
  if (ctx.isOffline()){ toast('인터넷 연결 후 내릴 수 있습니다'); return; }
  if (!activeLantern || !ctx.getUid() || activeLantern.uid !== ctx.getUid()) return;
  const acts = $('#lanternReadActs');
  const box = $('#lanternDelConfirm');
  if (acts) acts.hidden = true;
  if (box) box.hidden = false;
});
$('#lanternDelNo')?.addEventListener('click', resetLanternDelConfirm);
$('#lanternDelYes')?.addEventListener('click', async ()=>{
  if (ctx.isOffline()){ toast('인터넷 연결 후 내릴 수 있습니다'); return; }
  if (!activeLantern || !ctx.getUid() || activeLantern.uid !== ctx.getUid()) return;
  const yes = $('#lanternDelYes');
  if (yes) yes.disabled = true;
  const f = await ctx.readyFirebase();
  if (!f){ if (yes) yes.disabled = false; return; }
  try {
    await f.deleteDoc(f.doc(f.db, 'lanterns', activeLantern.id));
    saveLanternBg(ctx.getUid(), 'default');
    saveLanternMineRaw(null);
    lanternList = (lanternList || []).filter(x => x.id !== activeLantern.id);
    closeLanternRead();
    renderLanterns();
    toast('내 연등을 내렸습니다');
  } catch(e){
    if (yes) yes.disabled = false;
    toast('연등을 내리지 못했습니다');
  }
});
let _ltTgP = null;
const loadLtTg = () => (_ltTgP || (_ltTgP = import('./typo-guard.js?v=261231-1334a').catch(()=>{ _ltTgP = null; return null; })));
$('#lanternWriteSave')?.addEventListener('click', async ()=>{
  if (ctx.isOffline()){ toast('인터넷 연결 후 연등을 밝힐 수 있습니다'); return; }
  let rawWish = ($('#lanternWishInput').value || '').trim().slice(0, 120);
  if (!rawWish){ toast('가벼운 소원 한 줄을 적어 주세요'); return; }
  try {
    const tg = await loadLtTg();
    if (tg && tg.confirmIfNeeded){
      const fixed = await tg.confirmIfNeeded(rawWish, { label: '연등 서원을' });
      if (fixed === null) return;
      rawWish = fixed.trim().slice(0, 120);
      $('#lanternWishInput').value = rawWish;
    }
  } catch(e){}
  const rawAuthor = ($('#lanternNickInput').value || '').trim().slice(0, 20) || '익명도반';
  const wish = ctx.mask.text(rawWish).slice(0, 120);
  const author = ctx.mask.name(rawAuthor).slice(0, 20) || '익명도반';
  const btn = $('#lanternWriteSave');
  if (btn){ btn.disabled = true; btn.textContent = '밝히는 중…'; }
  try {
    const f = await ctx.readyFirebase();
    const uid = await ctx.ensureUid();
    if (!f || !uid){ toast('잠시 후 다시 시도해 주세요'); return; }
    const mine = (lanternList || []).find(x => (ctx.getUid() && x.uid === ctx.getUid()));
    const started = !!(mine && lanternStarted(mine));
    // 개시된 연등은 입력값을 무시하고 기존 시작일을 그대로 저장합니다(우회 방지).
    // 예약 연등은 본인이 다시 정한 시작일을 쓰고, 관리자 종료일 때문에 막지 않습니다.
    const startDate = ($('#lanternStartDate')?.value || todayKey()).slice(0, 16);
    const useDate = started
      ? (validYmd(mine.date) ? mine.date : todayKey())
      : ((validYmd(startDate) && startDate >= todayKey()) ? startDate : todayKey());
    const dateChanged = !!(mine && !started && useDate !== mine.date);
    const docId = (mine && mine.id) ? mine.id : uid;
    const selectedBg = $('#lanternBgSelect')?.value || 'default';
    const bg = LANTERN_BG_VALUES.includes(selectedBg) ? selectedBg : 'default';
    const payload = { uid, date: useDate, wish, author, bg };
    if (!mine) payload.createdAt = f.serverTimestamp();
    if ((dateChanged || !mine) && typeof f.deleteField === 'function'){
      // 본인이 예약 날짜를 다시 정하면 관리자 종료일을 지워
      // 본인 시작일 기준 7일(시작일+6)로 기간이 새로 계산되게 합니다.
      // 기간이 끝나 다시 다는 경우에도 옛 종료일이 남아 연등이 숨지 않게 지웁니다.
      payload.endDate = f.deleteField();
    }
    // merge:true 로 날짜를 바꾸지 않을 때는 관리자 종료일(endDate)을 지우지 않습니다.
    await f.setDoc(f.doc(f.db, 'lanterns', docId), payload, { merge: true });
    try { localStorage.removeItem('shimteo.draft.v1.lantern'); } catch(e){}
    saveLanternMineRaw(docId, rawWish, rawAuthor);
    ctx.nick.save(rawAuthor);
    saveLanternBg(uid, bg, useDate);
    const updated = Object.assign({}, mine || {}, { id: docId }, payload);
    if (dateChanged || !mine) delete updated.endDate;
    lanternList = [updated].concat((lanternList || []).filter(x => x.id !== docId));
    closeLanternWrite();
    renderLanterns();
    toast(useDate > todayKey() ? `${fmtShortMD(useDate)}부터 연등이 켜집니다 🏮` : '연등을 밝혔습니다 🏮');
  } catch(e){
    console.warn('[쉼터] 연등 저장 실패', e);
    toast('연등을 밝히지 못했습니다');
  } finally {
    if (btn){ btn.disabled = false; btn.textContent = '등불 밝히기'; }
  }
});

  try {
    const savedBg = JSON.parse(localStorage.getItem(LANTERN_BG_LS) || 'null');
    const bgSrc = savedBg && LANTERN_BG_IMAGES[savedBg.bg];
    if (bgSrc){ const im = new Image(); im.src = bgSrc; }
  } catch(e){}

  return {
    open(){
      lanternOpen = true;
      lanternList = ctx.lanternStore.get();
      loadLanterns();
    },
    close(){
      lanternOpen = false;
      closeLanternRead();
      closeLanternWrite();
      if (lanternScrollObs) lanternScrollObs.disconnect();
    },
    isOpen(){ return lanternOpen; },
    refresh(){
      lanternList = ctx.lanternStore.get();
      if (lanternList !== null) renderLanterns();
    }
  };
}
