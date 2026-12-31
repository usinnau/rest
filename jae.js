/* jae.js — 영가 49재 전용 페이지 (열 때만 불러옵니다)
   약속: mountJae(panelEl, ctx) -> { open, close, isOpen, refresh }
   ctx: toast, showTab, getToday, setTodayKey, parseKey, keyOf, prettyDate, pad, addJaeDaysKey,
        jaeStore(load/save/autoRemove/readOfferingAll/writeOfferingAll),
        reminders(sync/delete/resync), lunar(solarToLunar 등), syncSmartNotifyHint
   저장 키·형식, 음력 변환, jae_reminders 동기화는 본채(index.html)가 소유합니다.
   촛불소원(candle.js)과는 따로이며, 공유 무대·제목·배경 CSS만 본채에 남습니다. */
const JAE_CSS = `  #jaeSubText{writing-mode:vertical-rl;max-height:210px;line-height:1.65;letter-spacing:.09em;font-size:12px}
  #jaeSubText::after{content:'마음쉼터';display:inline-block;margin-top:2em;padding:3px 2px;background:#a63a2e;color:#fff;font-size:10px;line-height:1.25;letter-spacing:.08em;border-radius:2px;writing-mode:vertical-rl}
  #panel-jae .candle-head{flex-wrap:nowrap}
  #panel-jae .candle-head h2{font-size:clamp(15px,4.4vw,18px);white-space:nowrap}
  #jaeStatusBadge{margin-left:auto;white-space:nowrap}
  .jae-offering-bar{position:relative}
  .jae-offering-bar>.jae-offer-btn{position:relative;z-index:2}
  .sasi-maji--jae{position:absolute;left:50%;top:-38px;transform:translateX(-50%);width:72px;z-index:1;pointer-events:auto}
  .jae-altar-zone{position:relative;margin:clamp(42px,calc(28vw - 45px),88px) auto 0;padding-bottom:10px}
  .jae-altar-zone::before{
    content:"";position:absolute;inset:-24px -14px 0;z-index:0;pointer-events:none;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='88' height='88' viewBox='0 0 88 88'%3E%3Cg fill='none' stroke='%23FFD684' stroke-opacity='.075' stroke-width='.9'%3E%3Ccircle cx='44' cy='44' r='34'/%3E%3Ccircle cx='44' cy='44' r='22'/%3E%3Ccircle cx='44' cy='44' r='7'/%3E%3Cpath d='M44 10 C49 23 49 31 44 37 C39 31 39 23 44 10ZM44 78 C49 65 49 57 44 51 C39 57 39 65 44 78ZM10 44 C23 39 31 39 37 44 C31 49 23 49 10 44ZM78 44 C65 39 57 39 51 44 C57 49 65 49 78 44Z'/%3E%3Cpath d='M20 20 C31 25 36 31 39 39 C31 36 25 31 20 20ZM68 20 C57 25 52 31 49 39 C57 36 63 31 68 20ZM20 68 C31 63 36 57 39 49 C31 52 25 57 20 68ZM68 68 C57 63 52 57 49 49 C57 52 63 57 68 68Z'/%3E%3C/g%3E%3C/svg%3E");
    background-size:88px 88px;background-position:center top;
    -webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 12%,#000 86%,transparent 100%);
    mask-image:linear-gradient(180deg,transparent 0%,#000 12%,#000 86%,transparent 100%)
  }
  .jae-altar-zone>*{position:relative;z-index:1}
  .jae-altar-wrap{max-width:356px;margin:0 auto 12px}
  .jae-altar{display:flex;align-items:flex-end;justify-content:center;gap:4px}
  .jae-altar-candle-box{position:relative;width:44px;flex:0 0 auto;z-index:2;display:flex;justify-content:center}
  .jae-altar-candle-img{width:44px;height:auto;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.7))}
  .jae-altar-flame-svg{position:absolute;top:-18px;left:50%;transform:translateX(-26%);width:32px;height:32px;pointer-events:none;overflow:visible}
  .jae-altar-candle-box .jae-c-flame,.jae-altar-candle-box .jae-c-glow{opacity:0;transition:opacity .35s ease}
  .jae-altar.is-lit .jae-altar-candle-box .jae-c-flame{opacity:1}
  .jae-altar.is-lit .jae-altar-candle-box .jae-c-glow{opacity:.9;animation:jaeCandlePulse 3.6s ease-in-out infinite;transform-origin:16px 18px}
  @keyframes jaeCandlePulse{0%,100%{opacity:.72;transform:scale(.96)}50%{opacity:1;transform:scale(1.1)}}
  .jae-altar-shelf{
    height:16px;margin:-6px 4px 0;border-radius:4px 4px 10px 10px;
    background:linear-gradient(180deg,#5C3D21 0%,#3B2512 58%,#211308 100%);
    border-top:1px solid rgba(255,214,132,.34);
    box-shadow:0 8px 18px rgba(0,0,0,.72),inset 0 2px 4px rgba(255,232,178,.14);
    position:relative;z-index:1
  }
  .jae-offering-bar{
    display:flex;flex-direction:row;align-items:flex-end;justify-content:center;gap:5px;
    margin:-22px auto 0;padding:0 2px 4px;position:relative;z-index:3
  }
  .jae-offer-btn{
    position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;
    background:transparent;border:0;padding:0;cursor:pointer;color:rgba(255,236,192,.78);
    font:inherit;font-size:10.5px;transition:transform .15s ease;
    -webkit-tap-highlight-color:transparent;outline:none;user-select:none;-webkit-user-select:none
  }
  .jae-offer-btn:focus,.jae-offer-btn:focus-visible{outline:none;box-shadow:none}
  .jae-offer-btn:active{transform:scale(.96)}
  .jae-ritual-btn{flex:0 0 auto;margin-bottom:4px;position:relative}
  .jae-offering-bar:not(.is-lit) .jae-ritual-btn{display:none}
  .jae-moktak-img{width:56px;height:auto;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.78));transition:filter .2s ease}
  .jae-yoryeong-img{width:40px;height:auto;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.78));transform-origin:50% 18%;transition:filter .2s ease}
  .jae-ritual-btn.is-playing .jae-moktak-img{filter:drop-shadow(0 0 8px rgba(255,204,112,.45)) drop-shadow(0 6px 10px rgba(0,0,0,.8))}
  .jae-ritual-btn.is-playing .jae-yoryeong-img{filter:drop-shadow(0 0 10px rgba(255,204,112,.55)) drop-shadow(0 6px 10px rgba(0,0,0,.8))}
  .jae-ritual-btn.ringing .jae-yoryeong-img{animation:jaeYoryeongRing 1.04s ease-in-out}
  .jae-moktak-mallet{
    position:absolute;top:-16px;right:-4px;width:36px;height:28px;pointer-events:none;
    transform-origin:32px 6px;transform:rotate(28deg) translate(2px,-3px);opacity:0;transition:opacity .25s ease
  }
  .jae-ritual-btn.is-playing .jae-moktak-mallet{opacity:1}
  .jae-ritual-btn.tapping .jae-moktak-mallet{animation:jaeMalletArc .78s cubic-bezier(.38,.05,.45,1)}
  .jae-ritual-btn.tapping-fast .jae-moktak-mallet{animation:jaeMalletFast .19s ease-out}
  .jae-ritual-btn.rolling .jae-moktak-mallet{animation:jaeMalletRoll .105s ease-in-out infinite}
  @keyframes jaeMalletFast{
    0%{transform:rotate(0deg) translate(0,0)}
    35%{transform:rotate(-15deg) translate(-2px,4px)}
    100%{transform:rotate(0deg) translate(0,0)}
  }
  @keyframes jaeMalletRoll{
    0%,100%{transform:rotate(-6deg) translate(-1px,2px)}
    50%{transform:rotate(-16deg) translate(-2px,4px)}
  }
  .jae-moktak-ring{
    position:absolute;top:4px;left:50%;width:24px;height:14px;border-radius:50%;
    border:1.5px solid rgba(255,214,132,.7);transform:translate(-50%,0) scale(.5);opacity:0;pointer-events:none
  }
  .jae-ritual-btn.tapping .jae-moktak-ring{animation:jaeMoktakWave .78s ease-out}
  @keyframes jaeMalletArc{
    0%{transform:rotate(28deg) translate(3px,-4px)}
    16%{transform:rotate(-16deg) translate(-2px,4px)}
    32%{transform:rotate(-8deg) translate(-1px,2px)}
    100%{transform:rotate(28deg) translate(3px,-4px)}
  }
  @keyframes jaeMoktakWave{
    0%,14%{opacity:0;transform:translate(-50%,0) scale(.45)}
    22%{opacity:.78;transform:translate(-50%,-1px) scale(.85)}
    75%{opacity:0;transform:translate(-50%,-4px) scale(1.65)}
    100%{opacity:0}
  }
  @keyframes jaeYoryeongRing{0%{transform:rotate(0deg)}10%{transform:rotate(-11deg)}34%{transform:rotate(11deg)}58%{transform:rotate(-5deg)}82%,100%{transform:rotate(0deg)}}
  .jae-incense-stage{position:relative;width:108px;height:108px;display:flex;align-items:flex-end;justify-content:center}
  .jae-incense-stage::before{content:"";position:absolute;top:-22px;left:50%;transform:translateX(-50%);width:68px;height:66px;pointer-events:auto}
  .jae-incense-img{width:104px;height:auto;display:block;filter:drop-shadow(0 8px 14px rgba(0,0,0,.8))}
  .jae-incense-svg{position:absolute;top:-74px;left:-4px;width:116px;height:116px;pointer-events:none;overflow:visible}
  .jae-tray-stage{position:relative;width:96px;height:52px;display:flex;align-items:center;justify-content:center;margin-bottom:4px}
  .jae-tray-img{width:96px;height:auto;display:block;filter:drop-shadow(0 8px 14px rgba(0,0,0,.75))}
  .jae-cup-wrap{position:absolute;top:-7px;left:50%;transform:translateX(-50%);width:48px;height:39px;display:flex;align-items:center;justify-content:center}
  .jae-cup-img{width:48px;height:auto;display:block;filter:drop-shadow(0 4px 8px rgba(0,0,0,.7))}
  .jae-cup-svg{position:absolute;inset:0;width:48px;height:39px;pointer-events:none;overflow:visible}
  @media (max-width:400px){
    .jae-offering-bar{gap:3px;padding:0 0 4px}
    .jae-moktak-img{width:46px}
    .jae-yoryeong-img{width:34px}
    .jae-incense-stage{width:92px;height:96px}
    .jae-incense-img{width:88px}
    .jae-incense-svg{top:-62px;left:-4px;width:100px;height:100px}
    .jae-tray-stage{width:82px;height:46px}
    .jae-tray-img{width:82px}
    .jae-cup-wrap,.jae-cup-img,.jae-cup-svg{width:42px;height:34px}
  }
  .jae-offer-bubble{
    position:absolute;bottom:-26px;left:50%;transform:translateX(-50%);
    max-width:90vw;width:max-content;padding:6px 13px;border-radius:999px;pointer-events:none;z-index:6;
    background:rgba(28,19,10,.94);border:1px solid rgba(255,214,132,.48);
    color:#FFE9B5;font-size:11.5px;line-height:1.35;text-align:center;word-break:keep-all;
    box-shadow:0 6px 16px rgba(0,0,0,.68);animation:jaeBubbleIn .25s ease
  }
  .jae-offer-bubble[hidden]{display:none!important}
  @keyframes jaeBubbleIn{from{opacity:0;transform:translate(-50%,-4px)}to{opacity:1;transform:translate(-50%,0)}}
  .jae-smoke{opacity:0;transform-origin:center bottom}
  .jae-offering-bar.is-lit .jae-smoke{animation:jaeSmokeRise 3.4s ease-in-out infinite}
  .jae-offering-bar.is-lit .jae-smoke.s2{animation-delay:.9s}
  .jae-offering-bar.is-lit .jae-smoke.s3{animation-delay:1.8s}
  @keyframes jaeSmokeRise{
    0%{opacity:0;transform:translateY(2px) scale(.85)}
    35%{opacity:.52}
    100%{opacity:0;transform:translateY(-16px) scale(1.18)}
  }
  .jae-water-fill{opacity:0;transition:opacity .4s ease}
  .jae-offering-bar.is-lit .jae-water-fill{opacity:.9}
  .jae-water-ripple{opacity:0;transform-origin:27px 14px}
  .jae-offer-btn.rippling .jae-water-ripple{animation:jaeRipple .7s ease-out}
  @keyframes jaeRipple{
    0%{opacity:.9;transform:scale(.45)}
    100%{opacity:0;transform:scale(1.3)}
  }
  .jae-tablet{
    flex:1;min-width:0;max-width:268px;min-height:332px;padding:74px 44px 72px;box-sizing:border-box;
    background:url('images/jae-tablet-frame.webp?v=3') center/100% 100% no-repeat;
    display:flex;flex-direction:column;align-items:stretch;justify-content:center;position:relative;z-index:1
  }
  .jae-date-block{display:flex;flex-direction:column;gap:5px}
  .jae-date-wrap{flex:1;min-width:0;position:relative;display:flex;align-items:center}
  .jae-date-wrap[hidden]{display:none!important}
  .jae-date-wrap input[type="date"]{width:100%;min-width:0}
  .jae-date-wrap.is-empty input[type="date"]{color:transparent}
  .jae-date-hint{
    position:absolute;left:9px;right:30px;top:50%;transform:translateY(-50%);pointer-events:none;
    display:none;font-size:clamp(10px,2.9vw,11.5px);font-weight:600;line-height:1.2;letter-spacing:0;
    color:rgba(255,236,192,.72);white-space:nowrap;overflow:hidden;text-align:left
  }
  .jae-date-wrap.is-empty .jae-date-hint{display:block}
  .jae-lunar-pick{flex:1;min-width:0;display:flex;align-items:center;gap:4px}
  .jae-lunar-pick[hidden]{display:none!important}
  .jae-lunar-pick select{
    flex:1 1 0;min-width:0;box-sizing:border-box;padding:7px 2px;border-radius:8px;
    border:1px solid rgba(255,226,154,.24);background:rgba(14,10,6,.68);color:#FFF5DE;
    font:inherit;font-size:11.5px;line-height:1.3;text-align:center;text-align-last:center
  }
  #jaeLunarYearSel{flex:1.35 1 0}
  .jae-lunar-pick .jae-leap-chk{flex:0 0 auto}
  .jae-lunar-cal-toggle{flex:0 0 auto;width:34px;height:34px;border-radius:9px;border:1px solid rgba(255,226,154,.35);background:rgba(255,192,88,.14);color:#FFE7B3;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}
  .jae-lunar-cal{margin-top:8px;padding:10px;border-radius:14px;border:1px solid rgba(255,226,154,.28);background:linear-gradient(180deg,rgba(255,226,154,.10),rgba(14,10,6,.55));box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
  .jae-lunar-cal[hidden]{display:none!important}
  .jae-lunar-cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
  .jae-lunar-cal-title{font-size:13px;font-weight:700;color:#FFE7B3;letter-spacing:.02em;text-align:center;flex:1}
  .jae-lunar-cal-nav{width:30px;height:30px;border-radius:999px;border:1px solid rgba(255,226,154,.35);background:rgba(255,192,88,.12);color:#FFE7B3;font:inherit;cursor:pointer}
  .jae-lunar-cal-week,.jae-lunar-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
  .jae-lunar-cal-week span{text-align:center;font-size:10.5px;color:rgba(255,236,192,.66);padding:2px 0}
  .jae-lunar-day{min-height:42px;border-radius:10px;border:1px solid rgba(255,226,154,.14);background:rgba(255,255,255,.035);color:#FFF5DE;font:inherit;cursor:pointer;padding:3px 1px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
  .jae-lunar-day b{font-size:13px;line-height:1}
  .jae-lunar-day small{font-size:9.5px;line-height:1;color:rgba(255,236,192,.62)}
  .jae-lunar-day.is-today{border-color:rgba(255,214,132,.75)}
  .jae-lunar-day.is-selected{background:linear-gradient(180deg,#FFE7B3,#FFC058);color:#2A1A08;border-color:#FFE7B3}
  .jae-lunar-day.is-selected small{color:rgba(42,26,8,.72)}
  .jae-lunar-day:disabled{opacity:.28;cursor:default}
  .jae-lunar-cal-foot{margin-top:8px;text-align:center;font-size:11.5px;color:rgba(255,236,192,.82)}
  .jae-more-btn{
    width:100%;padding:6px 10px;border-radius:8px;border:1px dashed rgba(255,226,154,.24);
    background:rgba(255,255,255,.03);color:rgba(255,234,184,.82);font:inherit;font-size:11.5px;cursor:pointer;text-align:center
  }
  .jae-more-box{display:flex;flex-direction:column;gap:8px}
  .jae-more-box[hidden]{display:none!important}
  .jae-manual-bar{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:12px auto 2px;max-width:340px}
  .jae-manual-btn{
    display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 12px;border-radius:999px;
    border:1px solid rgba(255,214,132,.36);background:rgba(255,192,88,.10);
    color:#FFE7B3;font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap
  }
  .jae-manual-card{max-height:78vh;overflow-y:auto}
  .jae-manual-sec{margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,226,154,.14)}
  .jae-manual-sec h4{margin:0 0 5px;font-family:var(--serif);font-size:14px;color:#FFE29A}
  .jae-manual-sec p,.jae-manual-sec li{margin:0;font-size:12.5px;line-height:1.62;color:rgba(255,243,214,.88);word-break:keep-all}
  .jae-manual-sec ul{margin:4px 0 0;padding-left:16px;display:flex;flex-direction:column;gap:4px}
  .jae-tablet-paper{
    position:relative;width:100%;flex:1;padding:12px 10px;border-radius:3px;box-sizing:border-box;
    background:linear-gradient(180deg,#FDF9EE 0%,#F3E7CC 100%);
    border:1px solid rgba(176,138,74,.78);
    box-shadow:inset 0 0 0 2px rgba(253,249,238,.85),inset 0 0 0 3px rgba(176,138,74,.32);
    color:#261A0E;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center
  }
  .jae-tablet-mang{font-family:var(--serif);font-size:20px;font-weight:700;color:#4B3219;line-height:1;margin-bottom:4px}
  .jae-tablet-top{font-size:9.5px;letter-spacing:.04em;color:#7A5934;margin-bottom:5px;font-weight:600;white-space:nowrap}
  .jae-tablet-name{font-family:var(--serif);font-size:15.5px;font-weight:700;color:#1E1308;letter-spacing:.02em;margin-bottom:4px;word-break:keep-all;line-height:1.4}
  .jae-tablet-offer{font-family:var(--serif);font-size:11.5px;font-weight:600;color:#5A3E20;margin-bottom:4px;word-break:keep-all}
  .jae-tablet-date{font-size:10.5px;color:#5A4329;line-height:1.4;word-break:keep-all}
  .jae-tablet-wish{margin-top:7px;padding-top:6px;border-top:1px solid rgba(154,116,58,.32);color:#2A1F14;font-family:var(--serif);font-size:11.5px;font-weight:600;line-height:1.45;word-break:break-word;width:100%}
  .jae-tablet{transition:opacity .9s ease}
  .jae-tablet-finished[hidden]{display:none!important}
  .jae-tablet.is-finished-view .jae-tablet-top,
  .jae-tablet.is-finished-view .jae-tablet-date,
  html[data-theme="dark"] .jae-tablet.is-finished-view .jae-tablet-top,
  html[data-theme="dark"] .jae-tablet.is-finished-view .jae-tablet-date{color:#b9b0a2}
  .jae-tablet.is-finished-view .jae-tablet-wish{border-top-color:rgba(231,225,214,.22)}
  .jae-tablet.is-finished-fade{opacity:0}
  /* 먹빛 띠: 위패 종이 윗변에 바짝 붙어(내려 앉아) 양옆으로 삐져나오되 종이(亡·성함·발원문)는 절대 가리지 않는다.
     font-size 18px = #panel-jae 제목(.candle-head h2) / paper 폭(100%) = 위패폭-88px 이므로 +88px+36px = 위패폭+36px */
  .jae-tablet-finished{
    position:absolute;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);z-index:5;margin:0;
    width:min(calc(100% + 88px + 36px),94vw);box-sizing:border-box;padding:11px 20px;
    border-radius:10px;background:rgba(14,13,11,.96);border:1.5px solid #8a7f6d;color:#f2ece2;
    font-family:var(--sans);font-size:18px;font-weight:700;letter-spacing:.02em;
    line-height:1.35;text-align:center;word-break:keep-all;white-space:pre-line;
    box-shadow:0 6px 18px rgba(0,0,0,.45)
  }
  @media (max-width:360px){.jae-tablet-finished{padding:10px 14px}}
  .candle-stage.is-resting .jae-incense-svg{opacity:0;transition:opacity .4s ease}
  .candle-stage.is-resting .jae-water-fill{opacity:0!important}
  .candle-stage.is-resting .jae-ritual-btn{opacity:0;visibility:hidden;pointer-events:none}
  .jae-form-row1{display:flex;gap:8px;align-items:stretch}
  .jae-form-row2{display:flex;gap:5px;align-items:center}
  .jae-form-row2 select,.jae-form-row2 input{flex:1;min-width:0;padding:8px 7px;border-radius:8px;border:1px solid rgba(255,226,154,.24);background:rgba(14,10,6,.68);color:#FFF5DE;font:inherit;font-size:12px}
  .jae-types button small{display:block;font-size:10px;opacity:.72;font-weight:400;margin-top:2px;line-height:1.2}
  .jae-style-row{display:flex;align-items:center;gap:5px}
  .jae-style-row select{flex:1;min-width:0;padding:7px 8px;border-radius:8px;border:1px solid rgba(255,226,154,.24);background:rgba(14,10,6,.68);color:#FFF5DE;font:inherit;font-size:12px}
  .jae-q-btn{width:26px;height:26px;flex:0 0 26px;border-radius:50%;border:1px solid rgba(255,226,154,.35);background:rgba(255,255,255,.06);color:#FFE7B3;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
  .jae-more-hint{font-size:11px;color:rgba(255,243,214,.62);line-height:1.4;margin:2px 0 0}
  #jaeRelSelect{flex:0 0 92px}
  #jaeGenderSelect,#jaeRoleSelect{flex:0 0 42%;max-width:44%}
  .jae-pick-wrap{position:relative;flex:1 1 100%;width:100%}
  .jae-type-bubble{
    position:absolute;left:50%;bottom:calc(100% + 9px);z-index:20;transform:translateX(-50%);
    background:#FFF7E8;color:#3A2616;border:1px solid rgba(208,154,74,.65);
    border-radius:12px;padding:7px 11px;font-size:11.5px;font-weight:700;white-space:nowrap;
    box-shadow:0 8px 20px rgba(0,0,0,.42);pointer-events:none;
    animation:jaeBubblePopC .2s ease-out
  }
  .jae-type-bubble::after{
    content:'';position:absolute;left:50%;margin-left:-6px;top:100%;
    border:6px solid transparent;border-top-color:#FFF7E8
  }
  .jae-type-bubble[hidden]{display:none!important}
  @keyframes jaeBubblePop{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
  @keyframes jaeBubblePopC{from{opacity:0;transform:translate(-50%,4px)}to{opacity:1;transform:translate(-50%,0)}}
  .jae-pick-btn{
    display:block;width:100%;min-height:44px;padding:10px 12px;border-radius:10px;
    border:1px solid rgba(255,214,132,.48);background:rgba(255,192,88,.16);
    color:#FFE7B3;font:inherit;font-size:15px;font-weight:700;cursor:pointer;white-space:nowrap;letter-spacing:.02em
  }
  .jae-form-row1 input[type="date"]{flex:1;min-width:0}
  .jae-board{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:348px;margin:12px auto 0}
  .jae-mini{
    position:relative;min-height:132px;padding:28px 16px 26px;box-sizing:border-box;
    background:url('images/jae-tablet-frame.webp?v=3') center/100% 100% no-repeat;
    border:0;cursor:pointer;display:flex;align-items:stretch;justify-content:center;min-width:0;
    transition:transform .15s ease,filter .2s ease
  }
  .jae-mini:active{transform:scale(.97)}
  .jae-mini.active{filter:drop-shadow(0 0 8px rgba(255,204,112,.48))}
  .jae-mini-paper{
    width:100%;padding:5px 4px;border-radius:2px;box-sizing:border-box;
    background:linear-gradient(180deg,#FDF9EE 0%,#F3E7CC 100%);
    border:1px solid rgba(176,138,74,.75);color:#261A0E;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center
  }
  .jae-mini-mang{font-family:var(--serif);font-size:10px;font-weight:700;color:#4B3219;line-height:1}
  .jae-mini-opt{font-size:9px;padding:1px 4px;border-radius:999px;background:rgba(154,116,58,.16);color:#6B4A23;font-weight:600;white-space:nowrap}
  .jae-mini-name{font-family:var(--serif);font-size:11px;font-weight:700;color:#1E1308;line-height:1.25;word-break:keep-all;max-width:100%}
  .jae-mini.is-finished .jae-mini-paper,
  html[data-theme="dark"] .jae-mini.is-finished .jae-mini-paper{background:linear-gradient(180deg,#2A2722 0%,#15130F 100%);border-color:#4a443c;color:#cfc7b8}
  .jae-mini.is-finished .jae-mini-mang,
  .jae-mini.is-finished .jae-mini-name,
  html[data-theme="dark"] .jae-mini.is-finished .jae-mini-mang,
  html[data-theme="dark"] .jae-mini.is-finished .jae-mini-name{color:#d8d1c4}
  .jae-mini.is-finished .jae-mini-opt,
  html[data-theme="dark"] .jae-mini.is-finished .jae-mini-opt{background:rgba(231,225,214,.10);color:#b9b0a2}
  .jae-mini.is-finished.viewing{filter:drop-shadow(0 0 8px rgba(231,225,214,.32))}
  .jae-mini-done{font-family:var(--serif);font-size:9px;font-weight:700;letter-spacing:.06em;color:#cfc7b8;padding:0 5px;border:1px solid rgba(231,225,214,.34);border-radius:999px;line-height:1.55;white-space:nowrap}
  .jae-mini.is-upcoming .jae-mini-paper,
  html[data-theme="dark"] .jae-mini.is-upcoming .jae-mini-paper{background:linear-gradient(180deg,#2A2722 0%,#15130F 100%);border-color:#4a443c;color:#cfc7b8}
  .jae-mini.is-upcoming .jae-mini-mang,
  .jae-mini.is-upcoming .jae-mini-name,
  html[data-theme="dark"] .jae-mini.is-upcoming .jae-mini-mang,
  html[data-theme="dark"] .jae-mini.is-upcoming .jae-mini-name{color:#d8d1c4}
  .jae-mini.is-upcoming .jae-mini-opt,
  html[data-theme="dark"] .jae-mini.is-upcoming .jae-mini-opt{background:rgba(231,225,214,.10);color:#b9b0a2}
  .jae-mini.is-upcoming.viewing{filter:drop-shadow(0 0 8px rgba(231,225,214,.32))}
  .jae-mini-done.is-upcoming{color:#b9b0a2;border-color:rgba(231,225,214,.24)}
  .jae-mini-del{
    position:absolute;top:2px;right:2px;height:22px;padding:0 7px;border:1px solid rgba(255,180,162,.45);border-radius:999px;
    background:rgba(40,16,12,.92);color:#FFB4A2;font-size:11px;white-space:nowrap;font-weight:700;line-height:1;cursor:pointer;z-index:2;
    display:none;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.6)
  }
  .jae-board.is-manage .jae-mini-del{display:flex}
  .jae-mini-edit{position:absolute;top:2px;left:2px;height:22px;padding:0 7px;border:1px solid rgba(255,226,154,.45);border-radius:999px;background:rgba(40,32,12,.92);color:#FFE7B3;font-size:11px;white-space:nowrap;font-weight:700;line-height:1;cursor:pointer;z-index:2;display:none;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.6)}
  .jae-board.is-manage .jae-mini-edit{display:flex}
  .jae-board-actions{max-width:348px;margin:6px auto 0;display:flex;justify-content:flex-end}
  .jae-board-actions[hidden]{display:none!important}
  .jae-manage-btn{
    padding:4px 11px;border-radius:999px;border:1px solid rgba(255,226,154,.24);
    background:rgba(255,255,255,.04);color:rgba(255,232,178,.76);font:inherit;font-size:11px;cursor:pointer
  }
  .jae-manage-btn.is-active{background:rgba(255,192,88,.22);border-color:rgba(255,214,132,.65);color:#FFF5DE;font-weight:600}
  .jae-board-actions{align-items:center;gap:8px}
  .jae-auto-wrap{position:relative;display:flex;align-items:center}
  .jae-auto-wrap[hidden]{display:none!important}
  .jae-auto-chk{display:inline-flex;align-items:center;gap:4px;font-size:11px;line-height:1.2;color:rgba(255,232,178,.76);cursor:pointer;white-space:nowrap}
  .jae-auto-chk input{width:13px;height:13px;margin:0;padding:0;flex:0 0 auto;accent-color:#FFB84A}
  .jae-auto-bubble{
    position:absolute;right:-2px;bottom:calc(100% + 9px);z-index:30;
    width:max-content;max-width:min(280px,calc(100vw - 28px));
    padding:7px 11px;border-radius:12px;background:#FFF7E8;color:#3A2616;
    border:1px solid rgba(208,154,74,.65);box-shadow:0 8px 20px rgba(0,0,0,.42);
    font-size:11.5px;font-weight:700;line-height:1.4;white-space:normal;word-break:keep-all;
    pointer-events:auto;animation:jaeBubblePop .2s ease-out
  }
  .jae-auto-bubble::after{content:'';position:absolute;right:22px;top:100%;border:6px solid transparent;border-top-color:#FFF7E8}
  .jae-auto-bubble[hidden]{display:none!important}
  .jae-auto-btns{display:flex;gap:6px;justify-content:flex-end;margin-top:6px}
  .jae-auto-btns button{padding:3px 10px;border-radius:999px;border:1px solid rgba(208,154,74,.55);background:#fff;color:#3A2616;font:inherit;font-size:11px;font-weight:700;cursor:pointer}
  .jae-auto-btns .jae-auto-yes{background:#FFE2A6}
  .jae-cal-row{display:flex;align-items:center;gap:6px;min-height:22px}
  .jae-cal-seg{display:inline-flex;flex:0 0 auto;border:1px solid rgba(255,226,154,.28);border-radius:999px;overflow:hidden}
  .jae-cal-seg button{padding:5px 11px;border:0;background:transparent;color:rgba(255,235,190,.72);font:inherit;font-size:11.5px;font-weight:600;line-height:1.5;cursor:pointer;white-space:nowrap}
  .jae-cal-seg button[aria-pressed="true"]{background:rgba(255,192,88,.26);color:#FFF7E2}
  .jae-form .jae-leap-chk{display:inline-flex;flex-direction:row;align-items:center;gap:4px;font-size:11px;color:#FFE7B3;cursor:pointer;white-space:nowrap}
  .jae-form .jae-leap-chk input{width:13px;height:13px;margin:0;padding:0;flex:0 0 auto;accent-color:#FFB84A}
  .jae-leap-chk[hidden]{display:none!important}
  .jae-mini-date{font-size:8px;line-height:1.2;color:#7A5934;word-break:keep-all}
  .jae-mini-date.is-muted{color:#b9b0a2}
  .jae-mini-done.is-auto-off{font-family:var(--sans);font-size:8px;letter-spacing:0;color:#FFE2A6;border-color:rgba(255,214,132,.48);padding:0 4px}
  .jae-del-btns{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
  .jae-del-btns button{padding:7px 14px;border-radius:9px;border:1px solid rgba(255,226,154,.24);background:rgba(255,255,255,.06);color:#FFF5DE;font:inherit;font-size:12.5px;cursor:pointer}
  .jae-del-btns .jae-del-yes{border-color:rgba(255,140,120,.55);background:rgba(205,68,54,.85);color:#FFF;font-weight:600}
  .jae-types{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:320px;margin:0 auto 10px}
  .jae-types button{padding:8px 4px;border-radius:9px;border:1px solid rgba(255,226,154,.22);background:rgba(255,255,255,.05);color:rgba(255,243,214,.84);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
  .jae-types button[aria-pressed="true"]{background:rgba(255,192,88,.24);border-color:rgba(255,214,132,.78);color:#FFF7E2;font-weight:700}
  .jae-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:6px;max-width:320px;margin:12px auto 0}
  .jae-step{padding:8px 6px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,226,154,.16);text-align:center;font-size:11.5px;color:rgba(255,243,214,.74)}
  .jae-step strong{display:block;font-size:12.5px;color:#FFE7B3;margin-bottom:2px}
  .jae-step.done{background:rgba(255,204,112,.14);border-color:rgba(255,214,132,.34);color:#FFF2CC}
  .jae-step.next{background:rgba(255,192,88,.22);border-color:rgba(255,214,132,.78);box-shadow:0 0 12px rgba(255,196,88,.22);color:#FFF7E2}
  .jae-open-form-btn{display:block;width:min(88%,320px);margin:14px auto 4px;padding:15px 18px;border-radius:999px;border:1px solid rgba(255,214,132,.65);background:linear-gradient(180deg,rgba(255,196,88,.28),rgba(146,84,20,.42));color:#FFEFC4;font:inherit;font-size:16px;font-weight:800;letter-spacing:.04em;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.35)}
  .jae-open-form-btn:active{transform:scale(.98)}
  .jae-open-form-btn[hidden]{display:none}
  .jae-form[hidden]{display:none}
  .jae-form{position:relative;max-width:344px;margin:6px auto 0;padding:10px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,226,154,.18);text-align:left;display:flex;flex-direction:column;gap:8px}
  .jae-focus-tip{
    position:absolute;left:8px;z-index:25;max-width:calc(100% - 16px);
    padding:6px 10px;border-radius:10px;pointer-events:none;
    background:#FFF7E8;color:#3A2616;border:1px solid rgba(208,154,74,.65);
    font-size:11.5px;font-weight:700;line-height:1.35;word-break:keep-all;
    box-shadow:0 6px 18px rgba(0,0,0,.45);animation:jaeBubblePop .18s ease-out
  }
  .jae-focus-tip::after{
    content:'';position:absolute;left:var(--tip-x,24px);top:100%;transform:translateX(-50%);
    border:6px solid transparent;border-top-color:#FFF7E8
  }
  .jae-focus-tip[hidden]{display:none!important}
  @media (max-width:380px){
    .jae-form-row1{gap:6px}
    .jae-form-row2{gap:4px}
    .jae-form-row2 select,.jae-form-row2 input{font-size:11.5px;padding:7px 5px}
    #jaeRelSelect{flex:0 0 84px}
    #jaeGenderSelect,#jaeRoleSelect{flex:0 0 41%}
    .jae-cal-row{gap:4px}
    .jae-cal-seg button{padding:4px 7px;font-size:10.5px}
    .jae-form .jae-leap-chk{gap:3px;font-size:10.5px}
    .jae-date-wrap input[type="date"]{font-size:12px;padding:7px 6px}
    .jae-date-hint{left:7px;right:26px}
    .jae-lunar-pick{gap:3px}
    .jae-lunar-pick select{font-size:10.5px;padding:6px 1px}
  }
  .jae-form label{font-size:11.5px;color:rgba(255,243,214,.78);display:flex;flex-direction:column;gap:4px}
  .jae-form input,.jae-form textarea{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid rgba(255,226,154,.24);background:rgba(0,0,0,.35);color:#FFF5DE;font:inherit;font-size:13px}
  .jae-form-btns{position:relative;display:flex;gap:8px;justify-content:flex-end;margin-top:2px}
  .jae-form-btns > button{padding:7px 12px;border-radius:9px;border:0;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
`;
const JAE_PANEL_HTML = `    <div class="candle-stage" id="jaeStage">
      <div class="candle-bg-scene" aria-hidden="true">
        <img src="images/lantern-bg-amitabha.jpg" alt="" loading="lazy" decoding="async">
        <div class="candle-bg-veil"></div>
      </div>
      <div class="candle-head">
        <h2>🙏 아미타부처님 전 · 영가 모시기</h2>
        <span class="candle-streak" id="jaeStatusBadge">모시기 전</span>
      </div>
      <p class="candle-sub" id="jaeSubText">아미타부처님 품 안에 영가님을 정성껏 모시고 극락왕생을 발원합니다.</p>
      <div class="jae-altar-zone">
      <div class="jae-altar-wrap">
      <div class="jae-altar" id="jaeAltar">
        <div class="jae-altar-candle-box" aria-hidden="true">
          <svg class="jae-altar-flame-svg" viewBox="0 0 32 32">
            <defs><radialGradient id="jcG1" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="#FFF5BA" stop-opacity=".85"/><stop offset="55%" stop-color="#FFAE38" stop-opacity=".5"/><stop offset="100%" stop-color="#FFAE38" stop-opacity="0"/></radialGradient></defs>
            <circle class="jae-c-glow" cx="16" cy="18" r="18" fill="url(#jcG1)"/>
            <g class="jae-c-flame">
              <path d="M16 7 C19 13 20 18 16 23 C12 18 13 13 16 7 Z" fill="#FFD35C"/>
              <path d="M16 12 C17.6 16 17.8 19 16 22 C14.2 19 14.4 16 16 12 Z" fill="#FFF7DA"/>
            </g>
          </svg>
          <img class="jae-altar-candle-img" src="images/jae-candle-stand.webp" alt="" loading="lazy" decoding="async">
        </div>
        <div class="jae-tablet" id="jaeTablet">
          <div class="jae-tablet-paper">
            <div class="jae-tablet-finished" id="jaeTabletFinished" hidden>이 재는 회향하였습니다</div>
            <div class="jae-tablet-mang" id="jaeTabletMang" aria-hidden="true">亡</div>
            <div class="jae-tablet-top" id="jaeTabletTop">極 樂 往 生 · 영가 위패</div>
            <div class="jae-tablet-name" id="jaeTabletName">아래에서 모실 분을 등록해 주세요</div>
            <div class="jae-tablet-offer" id="jaeTabletOffer" hidden></div>
            <div class="jae-tablet-date" id="jaeTabletDate">재 선택 후 성함과 날짜를 입력하면 이 자리에 모셔집니다</div>
            <div class="jae-tablet-wish" id="jaeTabletWish" hidden></div>
          </div>
        </div>
        <div class="jae-altar-candle-box" aria-hidden="true">
          <svg class="jae-altar-flame-svg" viewBox="0 0 32 32">
            <circle class="jae-c-glow" cx="16" cy="18" r="18" fill="url(#jcG1)"/>
            <g class="jae-c-flame">
              <path d="M16 7 C19 13 20 18 16 23 C12 18 13 13 16 7 Z" fill="#FFD35C"/>
              <path d="M16 12 C17.6 16 17.8 19 16 22 C14.2 19 14.4 16 16 12 Z" fill="#FFF7DA"/>
            </g>
          </svg>
          <img class="jae-altar-candle-img" src="images/jae-candle-stand.webp" alt="" loading="lazy" decoding="async">
        </div>
      </div>
      <div class="jae-altar-shelf" aria-hidden="true"></div>
      <div class="jae-offering-bar" id="jaeOfferingBar">
        <button type="button" class="sasi-maji sasi-maji--jae" aria-label="사시마지 공양 (오전 10~11시)"><svg class="sasi-maji-steam" viewBox="0 0 42 28" aria-hidden="true"><path d="M12 24 C10 17, 15 12, 12 4"/><path d="M21 25 C24 18, 18 11, 22 3"/><path d="M30 24 C28 17, 33 12, 30 5"/></svg><img src="images/sasi-maji.webp?v=2" alt="사시마지" loading="lazy" decoding="async"></button>
        <button type="button" class="jae-offer-btn jae-ritual-btn" id="jaeMoktakBtn" title="목탁 소리 (누르면 시작 · 다시 누르면 정지)">
          <span class="jae-moktak-ring" aria-hidden="true"></span>
          <svg class="jae-moktak-mallet" viewBox="0 0 36 28" aria-hidden="true">
            <defs>
              <linearGradient id="moktakWoodGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#8A5634"/>
                <stop offset="55%" stop-color="#6A3C1E"/>
                <stop offset="100%" stop-color="#452410"/>
              </linearGradient>
            </defs>
            <line x1="32" y1="6" x2="10" y2="20" stroke="#683B1E" stroke-width="2.6" stroke-linecap="round"/>
            <ellipse cx="9" cy="20.5" rx="4.2" ry="3.2" transform="rotate(-30 9 20.5)" fill="url(#moktakWoodGrad)" stroke="#381C0B" stroke-width=".75"/>
          </svg>
          <img class="jae-moktak-img" src="images/jae-moktak.webp" alt="목탁" loading="lazy" decoding="async">
        </button>
        <button type="button" class="jae-offer-btn" id="jaeIncenseBtn" title="향 올리기 (최대 3자루 · 1시간 동안 타들어감)">
          <div class="jae-incense-stage">
            <svg class="jae-incense-svg" viewBox="0 0 116 116" aria-hidden="true">
              <g id="jaeIncenseSticks">
                <g data-stick="1" style="opacity:0">
                  <path class="jae-smoke s1" d="M58 8 C55 3 61 -1 58 -6" stroke="rgba(255,245,220,.65)" stroke-width="1.5" fill="none" stroke-linecap="round"/>
                  <line data-line="1" x1="58" y1="94" x2="58" y2="10" stroke="#9C7346" stroke-width="2.1" stroke-linecap="round"/>
                  <circle data-tip="1" cx="58" cy="9.5" r="1.9" fill="#FF6B3D"/>
                </g>
                <g data-stick="2" style="opacity:0">
                  <path class="jae-smoke s2" d="M43 10 C40 5 46 1 43 -4" stroke="rgba(255,245,220,.6)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
                  <line data-line="2" x1="51" y1="94" x2="43" y2="12" stroke="#9C7346" stroke-width="2.1" stroke-linecap="round"/>
                  <circle data-tip="2" cx="43" cy="11.5" r="1.9" fill="#FF6B3D"/>
                </g>
                <g data-stick="3" style="opacity:0">
                  <path class="jae-smoke s3" d="M73 10 C70 5 76 1 73 -4" stroke="rgba(255,245,220,.6)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
                  <line data-line="3" x1="65" y1="94" x2="73" y2="12" stroke="#9C7346" stroke-width="2.1" stroke-linecap="round"/>
                  <circle data-tip="3" cx="73" cy="11.5" r="1.9" fill="#FF6B3D"/>
                </g>
              </g>
            </svg>
            <img class="jae-incense-img" src="images/jae-incense-burner.webp" alt="향로" loading="lazy" decoding="async">
          </div>
        </button>
        <button type="button" class="jae-offer-btn" id="jaeWaterBtn" title="맑은 청수 올리기">
          <div class="jae-tray-stage">
            <img class="jae-tray-img" src="images/jae-tea-tray.webp" alt="" loading="lazy" decoding="async">
            <div class="jae-cup-wrap">
              <img class="jae-cup-img" src="images/jae-water-cup.webp" alt="청수잔" loading="lazy" decoding="async">
              <svg class="jae-cup-svg" viewBox="0 0 54 44" aria-hidden="true">
                <g class="jae-water-fill" id="jaeWaterFillG">
                  <ellipse id="jaeWaterEllipse" cx="27" cy="14" rx="18" ry="5" fill="rgba(162,218,245,.36)" stroke="rgba(218,244,255,.46)" stroke-width=".85"/>
                  <ellipse id="jaeWaterHi" cx="24.5" cy="13.2" rx="9" ry="2" fill="rgba(255,255,255,.24)"/>
                </g>
                <ellipse class="jae-water-ripple" cx="27" cy="14" rx="12" ry="3.2" fill="none" stroke="#E5F7FF" stroke-width="1.1"/>
              </svg>
            </div>
          </div>
        </button>
        <button type="button" class="jae-offer-btn jae-ritual-btn" id="jaeYoryeongBtn" title="요령 소리 (누르면 시작 · 다시 누르면 정지)">
          <img class="jae-yoryeong-img" src="images/jae-yoryeong.webp" alt="요령" loading="lazy" decoding="async">
        </button>
        <div class="jae-offer-bubble" id="jaeOfferBubble" hidden></div>
      </div>
      </div>
      <div class="jae-grid" id="jaeGrid"></div>
      <div class="jae-board" id="jaeBoard" hidden></div>
      <div class="jae-board-actions" id="jaeBoardActions" hidden>
        <button type="button" class="jae-manage-btn" id="jaeManageBtn">위패 정리</button>
        <div class="jae-auto-wrap" id="jaeAutoWrap" hidden>
          <div class="jae-auto-bubble" id="jaeAutoBubble" hidden role="dialog" aria-label="자동내리기 확인"><div>회향한 날 하루 알린 뒤 다음 날 자동으로 내려 드립니다.<br>자동내리기를 켤까요?</div><div class="jae-auto-btns"><button type="button" id="jaeAutoNo">아니오</button><button type="button" class="jae-auto-yes" id="jaeAutoYes">예</button></div></div>
          <label class="jae-auto-chk" for="jaeAutoChk"><input type="checkbox" id="jaeAutoChk"><span>자동내리기</span></label>
        </div>
      </div>
      </div>
      <button type="button" class="jae-open-form-btn" id="jaeOpenFormBtn">🪷 재 정성껏 올리기</button>
      <div class="jae-form" id="jaeFormBox" hidden>
        <div class="jae-focus-tip" id="jaeFocusTip" hidden></div>
        <div class="jae-form-row1">
          <div class="jae-pick-wrap">
            <div class="jae-type-bubble" id="jaeTypeBubble" hidden>먼저 재를 선택해 주세요 🙏</div>
            <button class="jae-pick-btn" id="jaeTypeBtn" type="button" aria-haspopup="dialog">재 선택 ▾</button>
          </div>
        </div>
        <div class="jae-date-block" id="jaeDateBlock">
          <div class="jae-cal-row" id="jaeCalRow">
            <div class="jae-cal-seg" role="group" aria-label="날짜 구분">
              <button type="button" id="jaeCalSolar" aria-pressed="true">양력</button>
              <button type="button" id="jaeCalLunar" aria-pressed="false">음력</button>
            </div>
            <div class="jae-date-wrap is-empty" id="jaeDateWrap">
              <input id="jaeDateInput" type="date" aria-label="날짜"><span class="jae-date-hint" id="jaeDateHint" aria-hidden="true">날짜 (재 선택 후 입력)</span>
            </div>
            <div class="jae-lunar-pick" id="jaeLunarPickRow" hidden>
              <select id="jaeLunarYearSel" aria-label="음력 연"></select>
              <select id="jaeLunarMonthSel" aria-label="음력 월"></select>
              <select id="jaeLunarDaySel" aria-label="음력 일"></select>
              <label class="jae-leap-chk" id="jaeLeapWrap" for="jaeLeapChk" hidden><input type="checkbox" id="jaeLeapChk"><span>윤달</span></label>
              <button type="button" class="jae-lunar-cal-toggle" id="jaeLunarCalToggle" aria-label="음력 달력 펼치기" aria-expanded="true" title="음력 달력"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="14" r="1.15" fill="currentColor"/><circle cx="12" cy="14" r="1.15" fill="currentColor"/><circle cx="16" cy="14" r="1.15" fill="currentColor"/></svg></button>
            </div>
          </div>
          <div class="jae-lunar-cal" id="jaeLunarCal" hidden>
            <div class="jae-lunar-cal-head">
              <button type="button" class="jae-lunar-cal-nav" id="jaeLunarPrev" aria-label="이전 음력 달">‹</button>
              <div class="jae-lunar-cal-title" id="jaeLunarCalTitle">음력 달력</div>
              <button type="button" class="jae-lunar-cal-nav" id="jaeLunarNext" aria-label="다음 음력 달">›</button>
            </div>
            <div class="jae-lunar-cal-week" aria-hidden="true"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div>
            <div class="jae-lunar-cal-grid" id="jaeLunarCalGrid"></div>
            <div class="jae-lunar-cal-foot" id="jaeLunarCalFoot">날짜를 누르시면 양력 날짜도 함께 보여 드립니다.</div>
          </div>
        </div>
        <div class="jae-form-row2" id="jaeMainRow">
          <select id="jaeRelSelect" aria-label="영가와의 관계">
            <option value="">관계 선택</option>
            <option value="아버지(亡嚴父)">아버지</option>
            <option value="어머니(亡慈母)">어머니</option>
            <option value="부모님 함께">부모님 함께 (양위)</option>
            <option value="할아버지(亡祖父)">할아버지</option>
            <option value="할머니(亡祖母)">할머니</option>
            <option value="조부모님 함께">조부모님 함께</option>
            <option value="남편(亡家夫)">남편</option>
            <option value="아내(亡室人)">아내</option>
            <option value="형·오빠(亡兄)">형·오빠</option>
            <option value="누나·언니(亡姉)">누나·언니</option>
            <option value="동생(亡弟)">동생</option>
            <option value="자녀(亡子女)">자녀</option>
            <option value="친지">친지</option>
            <option value="인연 영가">인연 영가</option>
          </select>
          <input id="jaeNameInput" type="text" maxlength="28" aria-label="영가 성함" placeholder="성함 (한 분 또는 두 분: 쉼표 구분)">
        </div>
        <button class="jae-more-btn" id="jaeMoreToggle" type="button" aria-expanded="false">▾ 본관 · 모시는 이 더 적기 (선택)</button>
        <div class="jae-more-box" id="jaeMoreBox" hidden>
          <div class="jae-style-row" id="jaeStyleRow">
            <select id="jaeStyleSelect" aria-label="위패 표기법">
              <option value="temple">표기법 · 절 정식 (한자·기본)</option>
              <option value="plain">표기법 · 쉬운 한글</option>
            </select>
            <button type="button" class="jae-q-btn" id="jaeStyleHelpBtn" title="표기법 안내" aria-label="표기법 안내">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.3"/><path d="M6.4 6.2a1.7 1.7 0 0 1 3.2.6c0 1-1.6 1.3-1.6 2.3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="8" cy="11.6" r=".8" fill="currentColor"/></svg>
            </button>
          </div>
          <div class="jae-form-row2" id="jaeGenderBonRow">
            <select id="jaeGenderSelect" aria-label="성별 (후인·유인)">
              <option value="auto">성별 자동 (관계)</option>
              <option value="M">남성 · 后人(후인)</option>
              <option value="F">여성 · 孺人(유인)</option>
              <option value="">표기 안 함</option>
            </select>
            <input id="jaeBonInput" type="text" maxlength="10" placeholder="본관 (예: 김해)">
            <button type="button" class="jae-q-btn" id="jaeBonHelpBtn" title="성별·본관 안내" aria-label="성별·본관 안내">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.3"/><path d="M6.4 6.2a1.7 1.7 0 0 1 3.2.6c0 1-1.6 1.3-1.6 2.3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="8" cy="11.6" r=".8" fill="currentColor"/></svg>
            </button>
          </div>
          <div class="jae-form-row2">
            <input id="jaeOfferInput" type="text" maxlength="20" placeholder="모시는 분 성함 (예: 홍길동)">
            <select id="jaeRoleSelect" aria-label="올리는 방식">
              <option value="auto">자동 (관계 기준)</option>
              <option value="伏爲">伏爲 (윗분께 올림)</option>
              <option value="記付">記付 (아랫분 추모)</option>
            </select>
            <button type="button" class="jae-q-btn" id="jaeOfferHelpBtn" title="모시는 이·복위/기부 안내" aria-label="모시는 이·복위/기부 안내">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.3"/><path d="M6.4 6.2a1.7 1.7 0 0 1 3.2.6c0 1-1.6 1.3-1.6 2.3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="8" cy="11.6" r=".8" fill="currentColor"/></svg>
            </button>
          </div>
          <p class="jae-more-hint">모르는 항목은 비워 두셔도 관계에 맞춰 자동으로 채워 드립니다.</p>
        </div>
        <textarea id="jaeWishInput" rows="2" maxlength="80" placeholder="예: 아미타부처님 품 안에서 평안히 극락왕생하시옵소서" aria-label="추모 발원"></textarea>
        <div class="jae-form-btns">
          <div class="jae-auto-bubble" id="jaeDateEmptyConfirm" hidden role="dialog" aria-label="날짜 비움 확인">
            <div id="jaeDateEmptyText">날짜를 비워 두셔서 오늘 하루 모시고 내일 회향합니다.<br>이대로 모실까요?</div>
            <div class="jae-auto-btns"><button type="button" id="jaeDateEmptyPick">날짜 고르기</button><button type="button" class="jae-auto-yes" id="jaeDateEmptyToday">오늘로 모시기</button></div>
          </div>
          <div class="jae-auto-bubble" id="jaeLongConfirm" hidden role="dialog" aria-label="모시기 확인">
            <div id="jaeLongConfirmText"></div>
            <div class="jae-auto-btns"><button type="button" id="jaeLongNo">아니오</button><button type="button" class="jae-auto-yes" id="jaeLongYes">예</button></div>
          </div>
          <button id="jaeClearBtn" type="button" style="background:rgba(255,255,255,.10);color:#FFE7B3">입력 비우기</button>
          <button id="jaeSaveBtn" type="button" style="background:rgba(255,192,88,.90);color:#1E1409">영가 모시기</button>
        </div>
      </div>
      <div class="jae-manual-bar">
        <button class="jae-manual-btn" id="jaeInfoBtn" type="button">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 3.2A1.7 1.7 0 0 1 4.2 1.5H13v12H4.2a1.7 1.7 0 0 0-1.7 1.5V3.2Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M2.5 13.5A1.7 1.7 0 0 1 4.2 12H13" stroke="currentColor" stroke-width="1.35"/></svg>
          <span>재 설명</span>
        </button>
        <button class="jae-manual-btn" id="jaeTabletInfoBtn" type="button">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="4" y="2" width="8" height="11" rx="1.2" stroke="currentColor" stroke-width="1.35"/><path d="M3 14h10" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>
          <span>위패 설명</span>
        </button>
      </div>
      <p class="privacy-local-note" id="jaePrivacyNote">🔒 영가 성함과 소원은 내 폰에만 저장됩니다.</p>
    </div>
`;
const JAE_MODAL_HTML = `  <div id="jaeTypePickerBg" class="jae-help-bg" hidden role="dialog" aria-modal="true" aria-label="재 종류 선택">
    <div class="jae-help-card">
      <h3>어떤 재를 모실까요?</h3>
      <div class="jae-types" id="jaeTypes" role="group" aria-label="재 종류 선택" style="margin:8px 0 0">
        <button type="button" data-jae-type="49" aria-pressed="false"><span>49재</span><small>49일 기도</small></button>
        <button type="button" data-jae-type="gijesa" aria-pressed="false"><span>기제사</span><small>모실 기일</small></button>
        <button type="button" data-jae-type="cheondo" aria-pressed="false"><span>천도재</span><small>상시 극락발원</small></button>
        <button type="button" data-jae-type="100" aria-pressed="false"><span>백일재</span><small>100일 회향</small></button>
        <button type="button" data-jae-type="chilil" aria-pressed="false"><span>칠일불공</span><small>영가 7일 기도</small></button>
        <button type="button" data-jae-type="joint" aria-pressed="false"><span>조상 합동</span><small>조상님 함께</small></button>
        <button type="button" data-jae-type="pet" aria-pressed="false"><span>영가천도</span><small>아기·반려동물</small></button>
      </div>
      <div class="jae-help-foot"><button id="jaeTypePickerClose" type="button">닫기</button></div>
    </div>
  </div>
  <div id="jaeStyleHelpBg" class="jae-help-bg" hidden role="dialog" aria-modal="true" aria-labelledby="jaeFieldHelpTitle" style="z-index:245">
    <div class="jae-help-card">
      <h3 id="jaeFieldHelpTitle">위패 표기법 안내</h3>
      <p id="jaeFieldHelpBody" style="font-size:13px;line-height:1.6;margin:8px 0;color:rgba(255,243,214,.86)"></p>
      <div class="jae-help-foot"><button id="jaeStyleHelpClose" type="button">닫기</button></div>
    </div>
  </div>
  <div id="jaeDelConfirmBg" class="jae-help-bg" hidden role="dialog" aria-modal="true" aria-labelledby="jaeDelTitle" style="z-index:240">
    <div class="jae-help-card">
      <h3 id="jaeDelTitle">위패를 내릴까요?</h3>
      <p id="jaeDelDesc">한 번 내린 위패는 이 기기에서 지워집니다.</p>
      <div class="jae-del-btns">
        <button type="button" id="jaeDelNo">아니오</button>
        <button type="button" class="jae-del-yes" id="jaeDelYes">예, 내리기</button>
      </div>
    </div>
  </div>
  <div id="jaeManualBg" class="jae-help-bg" hidden role="dialog" aria-modal="true" aria-labelledby="jaeManualTitle" style="z-index:235">
    <div class="jae-help-card jae-manual-card">
      <h3 id="jaeManualTitle">📖 사찰의 재(齋) 설명</h3>
      <div id="jaeManualBodyJae">
        <p>불교의 ‘재’는 떠난 영가께 부처님의 맑은 말씀을 들려드리고, 살아있는 이가 함께 공덕을 지어 극락왕생을 비는 자리입니다.</p>
        <div class="jae-manual-sec">
          <h4>일곱 가지 재의 뜻</h4>
          <ul>
            <li><b>49재(칠칠재)</b> : 떠나신 날을 첫날로 7일마다 1재~7재, 49일째 막재까지 극락왕생을 빕니다.</li>
            <li><b>기제사</b> : 해마다 돌아오는 기일(1주기 소상·2주기 대상)에 은혜를 기리고 극락왕생을 빕니다.</li>
            <li><b>천도재</b> : 날짜에 매이지 않고 영가가 미련과 아픔을 내려놓고 극락으로 가시길 빕니다.</li>
            <li><b>백일재</b> : 떠나신 지 100일째 되는 날까지 모시고, 다음 날 회향합니다.</li>
            <li><b>칠일불공</b> : 오늘(예약일)부터 7일간 영가님을 모시고 기도한 뒤 다음 날 회향합니다.</li>
            <li><b>조상 합동</b> : 집안의 역대 조상님과 인연 있는 영가님을 한자리에 함께 모십니다.</li>
            <li><b>영가천도</b> : 오래 머물지 못한 아기 영가와 반려동물의 평안한 안식을 빕니다.</li>
          </ul>
        </div>
        <div class="jae-manual-sec">
          <h4>이 화면에서 쓰는 법</h4>
          <p><b>날짜</b> : <b>49재·백일재</b>는 떠나신 날(오늘까지)을 꼭 골라 주셔야 49일째·100일째가 계산되고, <b>칠일불공</b>은 비우시면 오늘부터 7일간 모시고 다음 날 회향하고, <b>기제사·천도재·조상 합동·영가천도</b>는 비우시면 확인을 한 번 여쭌 뒤 오늘 하루 모시고 내일 회향합니다.</p>
          <p><b>양력 · 음력</b> : <b>양력</b>은 달력에서 고르시고, <b>음력</b>은 <b>연·월·일 3칸</b>과 필요하면 <b>윤달</b>을 체크해 고르시면 됩니다. 위패에는 양력 날짜와 함께 <b>(음 MM/DD)</b>가 나란히 적힙니다.</p>
          <p><b>세 단계와 회향</b> : 위패는 <b>예정 → 모시는 중 → 회향</b> 순으로 이어집니다. <b>49재</b>(막재 49일째)·<b>백일재</b>(100일째)·<b>칠일불공</b>(7일째)은 그날까지 모신 뒤 다음 날 회향하고, <b>기제사·천도재·조상 합동·영가천도</b>는 정하신 날 <b>당일 하루</b> 모신 뒤 다음 날 회향합니다. 예정이거나 회향한 작은 위패를 누르면 위패 위 <b>먹빛 띠</b>로 그 상태를 보여 드립니다.</p>
          <p><b>위패 수정</b> : ‘위패 정리’를 누르시면 진행 중·예정 위패에 <b>수정</b> 버튼이 나옵니다. 내용을 고쳐 저장하시면 알림 날짜도 함께 맞춰 드립니다. 회향한 위패는 수정하실 수 없습니다.</p>
          <p><b>자동내리기</b> : ‘위패 정리’를 누르면 옆에 나오는 <b>자동내리기</b>를 켜 두시면, 회향한 위패에 <b>‘내일 자동 내림’</b>을 하루 알린 뒤 그다음 날 자동으로 내려 드립니다. 끄시면 직접 내리실 때까지 보관됩니다.</p>
          <p><b>일정 알림</b> : <span id="jaeSmartNotifyText">알림을 켜 두시면 49재 막재·백일재 백일째·칠일불공 7일째, 그 밖의 재는 모시는 날의 전날 저녁(17:00)·당일 아침(08:00)에 조용히 알려 드립니다.</span></p>
        </div>
      </div>
      <div id="jaeManualBodyTablet" hidden>
        <p>사찰의 영가 위패는 유교식 지방(顯考·故·神位)과 달리 ‘故’를 쓰지 않고, <b>亡</b>(또는 <b>蓮</b>)으로 시작해 <b>靈駕</b>로 맺으며 본관과 호칭으로 예를 갖춥니다.</p>
        <div class="jae-manual-sec">
          <h4>위패에 적히는 것</h4>
          <ul>
            <li><b>머리글</b> : 일반 영가는 <b>亡</b>, 조상 합동과 영가천도(아기·반려동물)는 극락 연화생을 비는 <b>蓮</b>을 씁니다.</li>
            <li><b>관계</b> : 嚴父(아버지)·慈母(어머니)·先考妣(부모님 함께)·祖父·祖母·祖考妣·家夫(남편)·室人(아내)·兄(형·오빠)·姉(누나·언니)·弟(동생)·子女 중에서 고른 관계로 자동으로 적힙니다(친지·인연 영가는 호칭 없이).</li>
            <li><b>后人 · 孺人</b> : 남성은 <b>后人</b>, 여성은 <b>孺人</b>을 성함 앞에 붙입니다(아버지·어머니 등은 관계만 골라도 자동, 나머지는 ‘더 적기’의 성별에서 고름). 절에서 받은 법명으로 모시면 ‘표기 안 함’으로 두시면 됩니다.</li>
            <li><b>본관</b> : 관계 뒤, 성함 앞에 ‘김해 后人’처럼 붙습니다(선택 · 비워 두셔도 됩니다).</li>
            <li><b>성함 끝</b> : 한 분은 <b>靈駕</b>, 두 분은 <b>양위영가</b>, 세 분 이상과 조상 합동은 <b>열위영가</b>로 맺습니다.</li>
            <li><b>모시는 이</b> : 윗분께 올리면 <b>伏爲</b>, 아랫분을 추모하면 <b>記付</b>를 모시는 분 성함 뒤에 붙입니다(관계로 자동).</li>
            <li><b>표기법</b> : <b>절 정식</b>(한자 호칭)과 <b>쉬운 한글</b>(예: 아버지 홍길동 영가 / 아들 홍길동 삼가 올림) 중에서 고르실 수 있습니다.</li>
          </ul>
        </div>
        <div class="jae-manual-sec">
          <h4>이 화면에서 쓰는 법</h4>
          <p><b>재 선택 → 날짜 → 관계·성함</b>을 적으시면 위패가 자동으로 완성됩니다. 두 분은 쉼표(,)로 적으시면 성함 부분이 ‘홍길동 · 김영희 양위영가’로 이어집니다. 부모님 함께·조부모님 함께가 아닌 관계에서는 한 분 호칭이 빠지고, 표기법·성별·본관·모시는 이는 <b>‘▾ 본관 · 모시는 이 더 적기’</b>를 여셔서 채우시면 됩니다(영가천도는 이름·날짜만으로 모십니다). 모르는 항목은 비워 두셔도 관계에 맞춰 채워 드립니다.</p>
        </div>
      </div>
      <div class="jae-help-foot"><button id="jaeManualClose" type="button">닫기</button></div>
    </div>
  </div>

`;

export function mountJae(panelEl, ctx){
  if (!document.getElementById('jae-page-style')){
    const st = document.createElement('style');
    st.id = 'jae-page-style';
    st.textContent = JAE_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = JAE_PANEL_HTML;
  const modalRoot = document.createElement('div');
  modalRoot.innerHTML = JAE_MODAL_HTML;
  while (modalRoot.firstChild) document.body.appendChild(modalRoot.firstChild);

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const { toast, showTab, parseKey, keyOf, prettyDate, pad, addJaeDaysKey } = ctx;
  const syncJaeSmartNotifyHint = ctx.syncSmartNotifyHint;
  const todayKey = () => ctx.getToday();
  const setTodayKey = ctx.setTodayKey;
  const loadJaeList = ctx.jaeStore.load;
  const saveJaeList = ctx.jaeStore.save;
  const jaeAutoRemoveOn = ctx.jaeStore.autoRemoveOn;
  const setJaeAutoRemove = ctx.jaeStore.setAutoRemove;
  const getJaeAutoRemoveAt = ctx.jaeStore.getAutoRemoveAt;
  const setJaeAutoRemoveAt = ctx.jaeStore.setAutoRemoveAt;
  const clearJaeAutoRemoveAt = ctx.jaeStore.clearAutoRemoveAt;
  const syncJaeReminder = ctx.reminders.sync;
  const deleteJaeReminder = ctx.reminders.delete;
  const resyncJaeRemindersDaily = ctx.reminders.resync;
  const solarToLunar = ctx.lunar.solarToLunar;
  const lunarToSolar = ctx.lunar.lunarToSolar;
  const getJaeLunarFmt = ctx.lunar.getFmt;
  const jaeLunarDaysInMonth = ctx.lunar.daysInMonth;
  const jaeLunarLeapMonthOfYear = ctx.lunar.leapMonthOfYear;
  const jaeLunarCurYear = ctx.lunar.curYear;
  const jaeLunarMaxYear = ctx.lunar.maxYear;
  const JAE_LUNAR_MIN_YEAR = ctx.lunar.minYear;
  let jaeOpen = false;
  let jaeScrollTipShown = false;
  let jaeOfferingTimer = null;
  let jaeDayTimer = null;
  let jaeDayTimerStart = null;

const JAE_META = {
  '49': {
    label: '49재',
    top: '極 樂 往 生 · 49재 위패',
    sub: '아미타부처님 품 안에 돌아가신 영가님을 모시고 1재부터 막재(49재)까지 정성껏 헤아립니다.',
    defName: '인연 靈駕',
    nameLabel: '영가 성함 또는 법명',
    namePh: '영가 성함 또는 법명 (예: 홍길동)',
    dateLabel: '돌아가신 날 (비우시면 오늘부터 49일 · 다음 날 회향)',
    dateEmpty: '날짜를 비우시면 오늘을 첫날로 1재~막재가 계산됩니다',
    wishPh: '예: 아미타부처님 품 안에서 평안히 극락왕생하시옵소서'
  },
  gijesa: {
    label: '기제사',
    top: '追 遠 報 本 · 기제사 위패',
    sub: '기일(소상·대상)에 하루 모시고 영가의 극락왕생을 발원합니다. 다음 해에는 새로 모셔 주세요.',
    defName: '인연 靈駕',
    nameLabel: '영가 성함 또는 법명',
    namePh: '영가 성함 또는 법명',
    dateLabel: '예약할 기일 (비우시면 오늘 하루 · 내일 회향)',
    dateEmpty: '모실 기일을 고르면 그날 하루 모시고 다음 날 회향합니다',
    wishPh: '예: 그리운 마음 모아 삼가 극락왕생을 발원합니다'
  },
  cheondo: {
    label: '천도재',
    top: '薦 度 極 樂 · 천도 위패',
    sub: '영가가 이승의 미련과 아픔을 모두 내려놓고 부처님 빛 따라 편안히 가시도록 빕니다.',
    defName: '인연 靈駕',
    nameLabel: '영가 성함 또는 법명',
    namePh: '영가 성함 또는 법명',
    dateLabel: '모실 날 예약 (비우시면 오늘 하루 · 내일 회향)',
    dateEmpty: '오늘 하루 정성으로 천도를 발원하고 내일 회향합니다',
    wishPh: '예: 모든 짐 내려놓고 아미타부처님 품으로 편히 가시옵소서'
  },
  '100': {
    label: '백일재',
    top: '百 日 回 向 · 백일재 위패',
    sub: '돌아가신 지 100일째 되는 날까지 정성을 모아 극락왕생을 회향합니다.',
    defName: '인연 靈駕',
    nameLabel: '영가 성함 또는 법명',
    namePh: '영가 성함 또는 법명',
    dateLabel: '돌아가신 날 (비우시면 오늘부터 100일 · 다음 날 회향)',
    dateEmpty: '날짜를 비우시면 오늘을 첫날로 백일째가 계산됩니다',
    wishPh: '예: 백일 정성 회향하오니 극락왕생하시옵소서'
  },
  chilil: {
    label: '영가 7일 기도',
    top: '七 日 佛 供 · 칠일불공 위패',
    sub: '영가님을 모시고 시작하신 날부터 일곱 날 동안 정성껏 기도하며 극락왕생을 발원합니다.',
    defName: '인연 靈駕',
    nameLabel: '영가 성함 또는 법명',
    namePh: '영가 성함 또는 법명',
    dateLabel: '모실 날 예약 (비우시면 오늘부터 7일 · 다음 날 회향)',
    dateEmpty: '오늘부터 7일간 모시고 다음 날 회향합니다',
    wishPh: '예: 일곱 날 정성 모아 극락왕생하시옵소서'
  },
  joint: {
    label: '조상 합동',
    top: '歷 代 先 亡 · 조상 합동 위패',
    sub: '집안의 역대 조상님과 인연 있는 모든 영가님을 함께 모시고 자비를 회향합니다.',
    defName: '역대 선망 조상 열위영가',
    nameLabel: '본관·집안 또는 모실 분들 (선택)',
    namePh: '예: 김해 김씨 역대 조상',
    dateLabel: '모실 날 예약 (비우시면 오늘 하루 · 내일 회향)',
    dateEmpty: '모든 조상님과 인연 영가님을 함께 모십니다',
    wishPh: '예: 집안의 모든 조상님과 인연 영가님 평안하시옵소서'
  },
  pet: {
    label: '영가천도',
    top: '慈 悲 抱 擁 · 영가천도',
    sub: '세상에 오래 머물지 못한 아기 영가나 함께했던 반려동물의 평안한 안식을 빕니다.',
    defName: '사랑하는 작은 인연 靈駕',
    nameLabel: '아기 또는 반려동물 이름',
    namePh: '예: 우리 해피 / 작은 천사',
    dateLabel: '모실 날 예약 (비우시면 오늘 하루 · 내일 회향)',
    dateEmpty: '아픔 없는 곳에서 평안히 쉬기를 발원합니다',
    wishPh: '예: 아픔 없는 곳에서 마음껏 뛰어놀고 평안하길 빕니다'
  }
};
function jaeCreatedDate(t){
  const tp = (t && t.type) || '49';
  return (t && (t.createdAt || t.savedDate)) || ((t && t.date && (tp === '49' || tp === '100')) ? t.date : todayKey());
}
function getJaeStatus(t, todayKeyArg){
  if (!t) return 'active';
  const today = todayKeyArg || todayKey();
  const tp = t.type || '49';
  if (tp === '49' || tp === '100'){
    const rawDt = (t.date || '').trim();
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(rawDt) ? rawDt : (t.createdAt || t.savedDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return 'active';
    const diffDays = Math.floor((parseKey(today) - parseKey(dt)) / 86400000) + 1;
    return diffDays < 1 ? 'upcoming' : diffDays > (tp === '49' ? 49 : 100) ? 'finished' : 'active';
  }
  if (tp === 'chilil'){
    const dt = (t.date || '').trim();
    const d = /^\d{4}-\d{2}-\d{2}$/.test(dt) ? dt : (t.createdAt || t.savedDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return 'finished';
    const diffDays = Math.floor((parseKey(today) - parseKey(d)) / 86400000) + 1;
    return diffDays < 1 ? 'upcoming' : diffDays > 7 ? 'finished' : 'active';
  }
  if (tp === 'gijesa' || tp === 'cheondo' || tp === 'joint' || tp === 'pet'){
    const dt = (t.date || '').trim();
    const d = /^\d{4}-\d{2}-\d{2}$/.test(dt) ? dt : (t.createdAt || t.savedDate || '');
    if (!d) return 'finished';
    return today < d ? 'upcoming' : today === d ? 'active' : 'finished';
  }
  const createdKey = jaeCreatedDate(t);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(createdKey)) return 'active';
  return today < createdKey ? 'upcoming' : today === createdKey ? 'active' : 'finished';
}
function jaeTargetKey(t){
  if (!t) return '';
  const tp = t.type || '49';
  const dt = (t.date || '').trim();
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(dt);
  if (tp === '49' || tp === '100') return ok ? dt : (t.createdAt || t.savedDate || '');
  if (tp === 'chilil' || tp === 'gijesa' || tp === 'cheondo' || tp === 'joint' || tp === 'pet') return ok ? dt : (t.createdAt || t.savedDate || '');
  const createdKey = jaeCreatedDate(t);
  return /^\d{4}-\d{2}-\d{2}$/.test(createdKey) ? createdKey : '';
}
function jaeDdayText(t, todayKeyArg){
  const target = jaeTargetKey(t);
  if (!target) return '';
  const n = Math.round((parseKey(target) - parseKey(todayKeyArg || todayKey())) / 86400000);
  return n > 1 ? `${n}일 뒤` : n === 1 ? '내일' : n === 0 ? '오늘' : `${-n}일 지남`;
}
function jaeUpcomingLine(t){
  const target = jaeTargetKey(t);
  return target ? `${target} 예정 · ${jaeDdayText(t)}` : '예정';
}
let formJaeType = '';
let jaeCalMode = 'solar';
function jaeLunarLeapMsg(y, uncheckNote){
  const lm = jaeLunarLeapMonthOfYear(y);
  const tail = uncheckNote ? ' 윤달 선택을 해제했어요 🙏' : ' 🙏';
  if (lm) return `${y}년에는 윤 ${lm}월만 있어요.${tail}`;
  return `${y}년에는 윤달이 없어요. 윤달이 있는 해에만 체크할 수 있어요.${tail}`;
}
function jaeLunarPickValue(){
  const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel');
  if (!ys || !ms || !ds) return '';
  const y = (ys.value || '').trim(), m = (ms.value || '').trim(), d = (ds.value || '').trim();
  if (!/^\d{4}$/.test(y) || !/^\d{1,2}$/.test(m) || !/^\d{1,2}$/.test(d)) return '';
  const yy = +y, mm = +m, dd = +d;
  if (yy < JAE_LUNAR_MIN_YEAR || mm < 1 || mm > 12 || dd < 1 || dd > 30) return '';
  return `${yy}-${pad(mm)}-${pad(dd)}`;
}
function getJaeDateValue(){
  if (jaeCalMode === 'lunar') return jaeLunarPickValue();
  return ($('#jaeDateInput')?.value || '').trim();
}
function initJaeLunarSelects(){
  const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel'), lc = $('#jaeLeapChk');
  if (!ys || !ms || !ds) return;
  const maxY = jaeLunarMaxYear();
  let yh = '';
  for (let y = JAE_LUNAR_MIN_YEAR; y <= maxY; y++) yh += `<option value="${y}">${y}년</option>`;
  ys.innerHTML = yh;
  ys.value = String(Math.min(maxY, Math.max(JAE_LUNAR_MIN_YEAR, jaeLunarCurYear())));
  let mh = '<option value="">월</option>';
  for (let m = 1; m <= 12; m++) mh += `<option value="${m}">${m}월</option>`;
  ms.innerHTML = mh;
  ms.value = '';
  if (lc) lc.checked = false;
  rebuildJaeLunarDays();
  if (ds) ds.value = '';
}
function jaeLunarSolarAllowed(solar){
  if (!solar || !formJaeType) return true;
  if (formJaeType === '49') return solar <= todayKey() && solar >= addJaeDaysKey(todayKey(), -48);
  if (formJaeType === '100') return solar <= todayKey() && solar >= addJaeDaysKey(todayKey(), -99);
  return solar >= todayKey() && solar <= addJaeDaysKey(todayKey(), 1826);
}
function rebuildJaeLunarDays(targetMonth){
  const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel'), lc = $('#jaeLeapChk');
  if (!ys || !ms || !ds) return;
  let y = parseInt(ys.value, 10) || 0;
  let m = targetMonth || parseInt(ms.value, 10) || 0;
  const isLeap = !!(lc && lc.checked);
  if (formJaeType){
    const minSolar = formJaeType === '49' ? addJaeDaysKey(todayKey(), -48) : formJaeType === '100' ? addJaeDaysKey(todayKey(), -99) : todayKey();
    const maxSolar = (formJaeType === '49' || formJaeType === '100') ? todayKey() : addJaeDaysKey(todayKey(), 1826);
    const minL = solarToLunar(minSolar), maxL = solarToLunar(maxSolar);
    const minY = minL ? minL.year : JAE_LUNAR_MIN_YEAR;
    const maxY = maxL ? maxL.year : jaeLunarMaxYear();
    let yh = '';
    for (let yy = minY; yy <= maxY; yy++) yh += `<option value="${yy}">${yy}년</option>`;
    ys.innerHTML = yh;
    if (y < minY || y > maxY) y = minY;
    ys.value = String(y);
    const minM = (minL && y === minL.year) ? minL.month : 1;
    const maxM = (maxL && y === maxL.year) ? maxL.month : 12;
    let mh = '<option value="">월</option>';
    for (let mm = minM; mm <= maxM; mm++) mh += `<option value="${mm}">${mm}월</option>`;
    ms.innerHTML = mh;
    if (m < minM || m > maxM) m = 0;
    ms.value = m ? String(m) : '';
  }
  let maxDays = 30;
  if (y && m){
    const dim = jaeLunarDaysInMonth(y, m, isLeap);
    maxDays = dim > 0 ? dim : 29;
  }
  const prev = parseInt(ds.value, 10) || 0;
  let dh = '<option value="">일</option>';
  const allowedDays = [];
  for (let d = 1; d <= maxDays; d++){
    if (y && m && formJaeType && !jaeLunarSolarAllowed(lunarToSolar(y, m, d, isLeap))) continue;
    allowedDays.push(d);
    dh += `<option value="${d}">${d}일</option>`;
  }
  ds.innerHTML = dh;
  if (prev && allowedDays.includes(prev)) ds.value = String(prev);
  else ds.value = '';
}
function applyJaeLunarPickFromLunar(year, month, day, isLeap){
  const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel'), lc = $('#jaeLeapChk');
  if (!ys || !ms || !ds) return;
  let hasYear = false;
  for (let i = 0; i < ys.options.length; i++){ if (ys.options[i].value === String(year)){ hasYear = true; break; } }
  if (!hasYear){ resetJaeLunarPick(); return; }
  ys.value = String(year);
  ms.value = String(month);
  if (lc) lc.checked = !!isLeap;
  rebuildJaeLunarDays();
  ds.value = String(day);
  if (ds.value !== String(day)) ds.value = '';
  syncJaeDateHint();
}
function resetJaeLunarPick(){
  const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel'), lc = $('#jaeLeapChk');
  if (ys){
    const curY = String(jaeLunarCurYear());
    let hasYear = false;
    for (let i = 0; i < ys.options.length; i++){ if (ys.options[i].value === curY){ hasYear = true; break; } }
    if (hasYear) ys.value = curY;
  }
  if (lc) lc.checked = false;
  if (ms) ms.value = '';
  rebuildJaeLunarDays();
  if (ds) ds.value = '';
  syncJaeDateHint();
}
function jaeLunarLabel(t){
  if (!t) return '';
  const lt = (t.lunarText || '').trim();
  if (/^윤?음 \d{1,2}\/\d{1,2}$/.test(lt)) return lt;
  const dt = (t.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return '';
  const l = solarToLunar(dt);
  return l ? l.label : '';
}
function jaeDateWithLunar(t){
  const dt = (t && t.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return dt || '';
  const lb = jaeLunarLabel(t);
  return lb ? `${dt} (${lb})` : dt;
}
function jaeAutoEffStart(t, enabledAt){
  const en = enabledAt || getJaeAutoRemoveAt();
  const fin = jaeFinStartKey(t) || (t && t.autoFinSeenAt) || '';
  return (fin && fin > en) ? fin : en;
}
function jaeFinStartKey(t){
  if (!t) return '';
  const tp = t.type || '49';
  const dt = (t.date || '').trim();
  if (tp === '49' || tp === '100'){
    const d = /^\d{4}-\d{2}-\d{2}$/.test(dt) ? dt : (t.createdAt || t.savedDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
    return addJaeDaysKey(d, tp === '49' ? 49 : 100);
  }
  if (tp === 'chilil' || tp === 'gijesa' || tp === 'cheondo' || tp === 'joint' || tp === 'pet'){
    const d = /^\d{4}-\d{2}-\d{2}$/.test(dt) ? dt : (t.createdAt || t.savedDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
    return addJaeDaysKey(d, tp === 'chilil' ? 7 : 1);
  }
  const ck = jaeCreatedDate(t);
  return /^\d{4}-\d{2}-\d{2}$/.test(ck) ? addJaeDaysKey(ck, 1) : '';
}
function purgeJaeOfferingRecord(id){
  if (!id) return;
  try {
    const all = ctx.jaeStore.readOfferingAll();
    if (Object.prototype.hasOwnProperty.call(all, id)){
      delete all[id];
      ctx.jaeStore.writeOfferingAll(all);
    }
  } catch(e){}
}
function applyJaeAutoRemove(){
  if (!jaeAutoRemoveOn()) return false;
  const st = loadJaeList();
  const items = st.items || [];
  if (!items.length) return false;
  let changed = false;
  const enabledAt = getJaeAutoRemoveAt();
  const kept = [], gone = [];
  items.forEach(t => {
    if (getJaeStatus(t) !== 'finished'){ kept.push(t); return; }
    let fin = jaeFinStartKey(t);
    if (!fin){
      if (!t.autoFinSeenAt){ t.autoFinSeenAt = todayKey(); changed = true; }
      fin = t.autoFinSeenAt;
    }
    const effStart = (fin && fin > enabledAt) ? fin : enabledAt;
    if (todayKey() > effStart){ gone.push(t.id); changed = true; return; }
    kept.push(t);
  });
  if (changed){
    const activeId = kept.some(x => x.id === st.activeId) ? st.activeId : (kept[0] ? kept[0].id : '');
    saveJaeList({ activeId, items: kept });
    gone.forEach(id => { deleteJaeReminder(id); purgeJaeOfferingRecord(id); });
    if (gone.length && typeof toast === 'function') toast(`회향한 위패 ${gone.length}건을 자동으로 내려 드렸습니다 🙏`);
  }
  return changed;
}
function jaeAutoNoticeOn(t, autoOn, enabledAt){
  if (!(autoOn !== undefined ? autoOn : jaeAutoRemoveOn()) || !t || getJaeStatus(t) !== 'finished') return false;
  const effStart = jaeAutoEffStart(t, enabledAt);
  return !!effStart && todayKey() <= effStart;
}
/* ---------- 영가 재 : jae_reminders 최소 익명 동기화 (이름·소원·관계 등은 절대 안 올림) ---------- */
window._jaeLunarPickDay = function(btn){
  if (!formJaeType){ if (window._showJaeTypeBubble) window._showJaeTypeBubble('먼저 재를 선택해 주세요 🙏'); return; }
  const ds = $('#jaeLunarDaySel');
  const prevDay = ds ? ds.value : '';
  if (ds) ds.value = btn.dataset.lunarDay;
  window._jaeLunarCalOpen = false;
  const box = $('#jaeLunarCal');
  if (box){ box.hidden = true; box.style.display = 'none'; }
  const _tg = $('#jaeLunarCalToggle'); if (_tg){ _tg.setAttribute('aria-expanded','false'); _tg.setAttribute('aria-label','음력 달력 펼치기'); }
  if (btn.dataset.solar){ const _di = $('#jaeDateInput'); if (_di) _di.value = btn.dataset.solar; }
  syncJaeDateHint();
  (() => {
    const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), lc = $('#jaeLeapChk');
    const solar = btn.dataset.solar || lunarToSolar(parseInt(ys?.value || '0', 10), parseInt(ms?.value || '0', 10), parseInt(btn.dataset.lunarDay, 10), !!(lc && lc.checked));
    let msg = '';
    if (solar){
      const x = parseKey(solar), fmt = `${x.getMonth()+1}월 ${x.getDate()}일`;
      if (formJaeType === '49' || formJaeType === '100'){
        const total = formJaeType === '49' ? 49 : 100;
        const nth = Math.round((parseKey(todayKey()) - parseKey(solar)) / 86400000) + 1;
        const last = parseKey(addJaeDaysKey(solar, total - 1));
        msg = `돌아가신 지 오늘로 ${nth}일째입니다. ${formJaeType === '49' ? '막재(49일째)' : '백일째'}는 ${last.getMonth()+1}월 ${last.getDate()}일이며, 다음 날 회향합니다.`;
      } else if (solar === todayKey()) msg = formJaeType === 'chilil' ? '오늘부터 바로 모십니다. 7일간 모시고 다음 날 회향합니다.' : '오늘부터 바로 모십니다. 오늘 하루 모시고 내일 회향합니다.';
      else msg = `선택하신 ${fmt}부터 모십니다. ${formJaeType === 'chilil' ? '그날부터 7일간 모시고 다음 날 회향합니다.' : '그날 하루 모시고 다음 날 회향합니다.'}`;
    }
    const bubble = $('#jaeFocusTip'), row = $('#jaeLunarPickRow');
    if (msg && bubble && row){
      bubble.dataset.for = 'jaeDateInfo';
      bubble.textContent = msg;
      bubble.hidden = false;
      if (window._positionJaeFocusTip) window._positionJaeFocusTip(row);
      clearTimeout(window._jaeDateInfoBubbleTimer); clearTimeout(window._jaeDateInfoTimer);
      window._jaeDateInfoBubbleTimer = setTimeout(() => { bubble.hidden = true; }, 10000);
    }
  })();
};
function renderJaeLunarCal(){
  const box = $('#jaeLunarCal'), grid = $('#jaeLunarCalGrid'), title = $('#jaeLunarCalTitle'), foot = $('#jaeLunarCalFoot');
  if (!box || !grid) return;
  const lunar = jaeCalMode === 'lunar' && window._jaeLunarCalOpen !== false;
  box.hidden = !lunar;
  box.style.display = lunar ? '' : 'none';
  const _tg = $('#jaeLunarCalToggle');
  if (_tg){ _tg.setAttribute('aria-expanded', String(lunar)); _tg.setAttribute('aria-label', lunar ? '음력 달력 접기' : '음력 달력 펼치기'); }
  if (!lunar) return;
  const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel'), lc = $('#jaeLeapChk');
  let y = parseInt(ys?.value || '0', 10), m = parseInt(ms?.value || '0', 10);
  const selDay = parseInt(ds?.value || '0', 10), isLeap = !!(lc && lc.checked);
  if (!y || !m){
    const baseSolar = formJaeType === '49' ? addJaeDaysKey(todayKey(), -48) : formJaeType === '100' ? addJaeDaysKey(todayKey(), -99) : todayKey();
    const nowL = solarToLunar(baseSolar);
    if (nowL){ y = nowL.year; m = nowL.month; if (ys) ys.value = String(y); rebuildJaeLunarDays(); if (ms) ms.value = String(m); rebuildJaeLunarDays(); }
  }
  if (!y || !m){ grid.innerHTML = ''; return; }
  if (title) title.textContent = `${y}년 ${isLeap ? '윤' : ''}${m}월 음력`;
  const dim = jaeLunarDaysInMonth(y, m, isLeap) || 29;
  const firstSolar = lunarToSolar(y, m, 1, isLeap);
  const firstDow = firstSolar ? parseKey(firstSolar).getDay() : 0;
  let html = '';
  for (let i = 0; i < firstDow; i++) html += '<span></span>';
  for (let d = 1; d <= dim; d++){
    const solar = lunarToSolar(y, m, d, isLeap);
    const sp = solar ? parseKey(solar) : null;
    let disabled = !solar;
    if (solar && (formJaeType === '49' || formJaeType === '100')){
      if (solar > todayKey() || solar < addJaeDaysKey(todayKey(), formJaeType === '49' ? -48 : -99)) disabled = true;
    } else if (solar && formJaeType && solar < todayKey()) disabled = true;
    html += `<button type="button" class="jae-lunar-day${d === selDay ? ' is-selected' : ''}${solar === todayKey() ? ' is-today' : ''}" data-lunar-day="${d}" data-solar="${solar || ''}" onclick="window._jaeLunarPickDay(this)" ${disabled ? 'disabled' : ''} aria-label="음력 ${m}월 ${d}일${solar ? `, 양력 ${sp.getMonth()+1}월 ${sp.getDate()}일` : ''}"><b>${d}</b><small>${sp ? `양 ${sp.getMonth()+1}/${sp.getDate()}` : ''}</small></button>`;
  }
  grid.innerHTML = html;
  if (foot){
    if (selDay){
      const solar = lunarToSolar(y, m, selDay, isLeap);
      const sp = solar ? parseKey(solar) : null;
      foot.textContent = sp ? `음력 ${y}년 ${isLeap ? '윤' : ''}${m}월 ${selDay}일 · 양력 ${sp.getFullYear()}년 ${sp.getMonth()+1}월 ${sp.getDate()}일` : '날짜를 다시 골라 주세요.';
    } else foot.textContent = '날짜를 누르시면 양력 날짜도 함께 보여 드립니다.';
  }
}
function syncJaeCalUI(){
  const sb = $('#jaeCalSolar'), lb = $('#jaeCalLunar'), lw = $('#jaeLeapWrap');
  if (sb) sb.setAttribute('aria-pressed', String(jaeCalMode === 'solar'));
  if (lb) lb.setAttribute('aria-pressed', String(jaeCalMode === 'lunar'));
  const lunar = jaeCalMode === 'lunar';
  if (lw) lw.hidden = !lunar;
  const wrap = $('#jaeDateWrap'), pickRow = $('#jaeLunarPickRow');
  if (wrap) wrap.hidden = lunar;
  if (pickRow) pickRow.hidden = !lunar;
  const inp = $('#jaeDateInput');
  if (inp && formJaeType){
    if (formJaeType === '49' || formJaeType === '100'){
      if (lunar){ inp.removeAttribute('min'); inp.removeAttribute('max'); }
      else { inp.setAttribute('min', addJaeDaysKey(todayKey(), formJaeType === '49' ? -48 : -99)); inp.setAttribute('max', todayKey()); }
    } else {
      inp.removeAttribute('max');
      if (lunar) inp.removeAttribute('min'); else inp.setAttribute('min', todayKey());
    }
  }
  if (lunar){ rebuildJaeLunarDays(); renderJaeLunarCal(); }
  else {
    const _box = $('#jaeLunarCal');
    if (_box){ _box.hidden = true; _box.style.display = 'none'; }
    const _tg = $('#jaeLunarCalToggle');
    if (_tg){ _tg.setAttribute('aria-expanded','false'); _tg.setAttribute('aria-label','음력 달력 펼치기'); }
  }
  syncJaeDateHint();
}
function syncJaeDateHint(){
  const inp = $('#jaeDateInput'), wrap = $('#jaeDateWrap'), hint = $('#jaeDateHint');
  if (!hint) return;
  const hasVal = !!getJaeDateValue();
  if (wrap) wrap.classList.toggle('is-empty', !hasVal);
  const meta = JAE_META[formJaeType];
  hint.textContent = meta ? meta.dateLabel : '날짜 (재 선택 후 입력)';
  hint.style.fontSize = '';
  if (wrap && !wrap.hidden && !hasVal && hint.clientWidth){ let _fs = 11.5; hint.style.fontSize = _fs + 'px'; while (hint.scrollWidth > hint.clientWidth && _fs > 7){ _fs -= 0.5; hint.style.fontSize = _fs + 'px'; } }
  if (jaeCalMode === 'lunar') hint.textContent += ' · 음력';
  if (inp) inp.title = hint.textContent;
  const tip = $('#jaeFocusTip');
  if (hasVal && tip && !tip.hidden){
    const tf = (tip.dataset && tip.dataset.for) || '';
    if (tf === 'jaeDateInput' || tf === 'jaeLunarYearSel' || tf === 'jaeLunarMonthSel' || tf === 'jaeLunarDaySel') tip.hidden = true;
  }
}
function syncJaeMoreToggleLabel(){
  const moreToggle = $('#jaeMoreToggle'), moreBox = $('#jaeMoreBox');
  if (!moreToggle) return;
  const open = moreBox ? !moreBox.hidden : false;
  if (open){
    moreToggle.textContent = '▴ 더 적기 접기';
  } else {
    moreToggle.textContent = formJaeType === 'joint'
      ? '▾ 조상님 모시는 이 더 적기 (선택)'
      : '▾ 본관 · 모시는 이 더 적기 (선택)';
  }
}
function syncJaeFormLabels(){
  syncJaeCalUI();
  $$('#jaeTypes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.jaeType === formJaeType)));
  const meta = JAE_META[formJaeType];
  const pickBtn = $('#jaeTypeBtn');
  const relEl = $('#jaeRelSelect'), gRow = $('#jaeGenderBonRow'), moreBtn = $('#jaeMoreToggle'), moreBox = $('#jaeMoreBox');
  const styleVal = ($('#jaeStyleSelect')?.value || 'temple');
  const isPlain = styleVal === 'plain';
  const isJoint = formJaeType === 'joint', isPet = formJaeType === 'pet';
  if (relEl) relEl.hidden = isJoint || isPet;
  if (gRow) gRow.hidden = isJoint || isPet;
  if ($('#jaeGenderSelect')) $('#jaeGenderSelect').hidden = isPlain;
  if ($('#jaeOfferInput')){
    $('#jaeOfferInput').placeholder = '모시는 분 성함 (예: 홍길동)';
  }
  const roleSel = $('#jaeRoleSelect');
  if (roleSel){
    roleSel.options[0].textContent = '자동 (관계 기준)';
    roleSel.options[1].textContent = isPlain ? '삼가 올림 (윗분께)' : '伏爲 (윗분께 올림)';
    roleSel.options[2].textContent = isPlain ? '추모하며 적음 (아랫분)' : '記付 (아랫분 추모)';
  }
  if (moreBtn) moreBtn.hidden = isPet;
  if (isPet && moreBox) moreBox.hidden = true;
  syncJaeMoreToggleLabel();
  if (!meta){
    if (pickBtn) pickBtn.textContent = '재 선택 ▾';
    if ($('#jaeNameInput')) $('#jaeNameInput').placeholder = '성함 (한 분 또는 두 분: 쉼표 구분)';
    syncJaeDateHint();
    return;
  }
  if (pickBtn) pickBtn.textContent = `${meta.label} ▾`;
  if ($('#jaeDateInput')){
    $('#jaeDateInput').title = meta.dateLabel;
    if (formJaeType === '49' || formJaeType === '100'){
      const _min = addJaeDaysKey(todayKey(), formJaeType === '49' ? -48 : -99);
      $('#jaeDateInput').setAttribute('min', _min);
      $('#jaeDateInput').setAttribute('max', todayKey());
      if (!jaeEditingId && $('#jaeDateInput').value && ($('#jaeDateInput').value > todayKey() || $('#jaeDateInput').value < _min)) $('#jaeDateInput').value = '';
    } else {
      $('#jaeDateInput').removeAttribute('max');
      $('#jaeDateInput').setAttribute('min', todayKey());
      if (!jaeEditingId && $('#jaeDateInput').value && $('#jaeDateInput').value < todayKey()) $('#jaeDateInput').value = '';
    }
  }
  if ($('#jaeNameInput')) $('#jaeNameInput').placeholder = meta.namePh;
  if ($('#jaeWishInput')) $('#jaeWishInput').placeholder = meta.wishPh;
  syncJaeDateHint();
}
function formatJaeTabletLine(item, meta){
  if (!item) return meta.defName;
  const tp = item.type || '49';
  const isPlain = item.style === 'plain';
  const parts = [];
  const relMap = isPlain ? {
    '아버지(亡嚴父)': '아버지',
    '어머니(亡慈母)': '어머니',
    '부모님 함께': '부모님',
    '할아버지(亡祖父)': '할아버지',
    '할머니(亡祖母)': '할머니',
    '조부모님 함께': '조부모님',
    '남편(亡家夫)': '남편',
    '아내(亡室人)': '아내',
    '형·오빠(亡兄)': '형·오빠',
    '누나·언니(亡姉)': '누나·언니',
    '동생(亡弟)': '동생',
    '자녀(亡子女)': '자녀'
  } : {
    '아버지(亡嚴父)': '嚴父',
    '어머니(亡慈母)': '慈母',
    '부모님 함께': '先考妣',
    '할아버지(亡祖父)': '祖父',
    '할머니(亡祖母)': '祖母',
    '조부모님 함께': '祖考妣',
    '남편(亡家夫)': '家夫',
    '아내(亡室人)': '室人',
    '형·오빠(亡兄)': '兄',
    '누나·언니(亡姉)': '姉',
    '동생(亡弟)': '弟',
    '자녀(亡子女)': '子女'
  };
  const _nameCount = (item.name || '').split(',').map(x => x.trim()).filter(Boolean).length;
  const _relIsPair = item.rel === '부모님 함께' || item.rel === '조부모님 함께';
  if (item.rel && relMap[item.rel] && !(_nameCount >= 2 && !_relIsPair)) parts.push(relMap[item.rel]);
  let bon = (item.bon || '').trim();
  if (bon && ((item.name || '').startsWith(bon) || (item.name || '').includes(bon + ' ') || (item.name || '').includes(bon + '씨'))) bon = '';
  let gVal = isPlain ? '' : (item.gender || 'auto');
  if (gVal === 'auto'){
    if (item.rel === '아버지(亡嚴父)' || item.rel === '할아버지(亡祖父)' || item.rel === '남편(亡家夫)' || item.rel === '형·오빠(亡兄)') gVal = 'M';
    else if (item.rel === '어머니(亡慈母)' || item.rel === '할머니(亡祖母)' || item.rel === '아내(亡室人)' || item.rel === '누나·언니(亡姉)') gVal = 'F';
    else gVal = '';
  }
  const gText = gVal === 'M' ? '后人' : gVal === 'F' ? '孺人' : '';
  if (bon && gText) parts.push(`${bon} ${gText}`);
  else if (bon) parts.push(bon);
  else if (gText && tp !== 'pet' && tp !== 'joint') parts.push(gText);
  const nm = (item.name || '').split(',').map(x => x.trim()).filter(Boolean).join(' · ');
  const isMulti = _nameCount === 2 || (_nameCount < 2 && _relIsPair);
  const endSingle = isPlain ? '영가' : '靈駕';
  const endMulti = isPlain ? '양위 영가' : '양위영가';
  const endJoint = isPlain ? '열위 영가' : '열위영가';
  if (nm){
    if (tp === 'joint'){
      parts.push(/(영가|靈駕|일동)/.test(nm) ? nm : `${nm} ${endJoint}`);
    } else if (_nameCount >= 3){
      parts.push(/(영가|靈駕)$/.test(nm) ? nm : `${nm} ${endJoint}`);
    } else if (isMulti){
      parts.push(/(영가|靈駕)$/.test(nm) ? nm : `${nm} ${endMulti}`);
    } else {
      parts.push(/(영가|靈駕)$/.test(nm) ? nm : `${nm} ${endSingle}`);
    }
  } else if (!parts.length){
    return meta.defName;
  } else {
    parts.push(tp === 'joint' ? endJoint : isMulti ? endMulti : endSingle);
  }
  return parts.join(' ');
}
function formatJaeOfferLine(item){
  const offer = (item && item.offer || '').trim();
  if (!offer) return '';
  const isPlain = item && item.style === 'plain';
  if (/(伏爲|복위|記付|기부|올림|추모|기림)$/.test(offer)) return offer;
  let role = item.role || 'auto';
  if (role === 'auto'){
    const isGibu = item.rel === '아내(亡室人)' || item.rel === '동생(亡弟)' || item.rel === '자녀(亡子女)';
    role = isPlain ? (isGibu ? '추모하며 적음' : '삼가 올림') : (isGibu ? '記付' : '伏爲');
  } else if (isPlain){
    role = role === '記付' ? '추모하며 적음' : '삼가 올림';
  }
  return `${offer} ${role}`;
}
const JAE_INCENSE_MS = 60 * 60 * 1000;
const JAE_WATER_MS = 12 * 60 * 60 * 1000;
let jaeBubbleTimer = null;
function showJaeBubble(msg){
  const b = $('#jaeOfferBubble');
  if (!b || !msg) return;
  b.textContent = msg;
  b.hidden = false;
  if (jaeBubbleTimer) clearTimeout(jaeBubbleTimer);
  jaeBubbleTimer = setTimeout(()=>{ b.hidden = true; }, 5000);
}
function getActiveJaeId(){
  const st = loadJaeList();
  const items = st.items || [];
  const cur = items.find(x => x.id === st.activeId && getJaeStatus(x) === 'active') || items.find(x => getJaeStatus(x) === 'active') || null;
  return cur ? cur.id : '';
}
function loadJaeOfferingState(hasItem, jaeId){
  const id = jaeId || getActiveJaeId();
  const now = Date.now();
  if (!hasItem || !id) return { sticks: [], waterAt: now };
  let all = {};
  try { all = ctx.jaeStore.readOfferingAll(); } catch(e){ all = {}; }
  const p = all[id];
  let sticks = [], waterAt = now, autoInit = true;
  if (p && typeof p === 'object'){
    if (Array.isArray(p.sticks)){
      sticks = p.sticks.filter(ts => typeof ts === 'number' && (now - ts) < JAE_INCENSE_MS).slice(0, 3);
    }
    if (typeof p.waterAt === 'number') waterAt = p.waterAt;
    if (p.autoInit === false) autoInit = false;
  }
  if (!p || (autoInit && !sticks.length)){
    sticks = [now];
    if (!p) waterAt = now;
    all[id] = { sticks, waterAt, autoInit: true };
    try { ctx.jaeStore.writeOfferingAll(all); } catch(e){}
  }
  return { sticks, waterAt };
}
function saveJaeOfferingState(sticks, waterAt, jaeId, manualIncense){
  const id = jaeId || getActiveJaeId();
  if (!id) return;
  try {
    const all = ctx.jaeStore.readOfferingAll();
    const prevAuto = !(all[id] && all[id].autoInit === false);
    all[id] = { sticks: sticks.slice(0, 3), waterAt, autoInit: manualIncense ? false : prevAuto };
    ctx.jaeStore.writeOfferingAll(all);
  } catch(e){}
}
let _jaePrevStickCount = -1, _jaePrevStickId = '';
function syncJaeOfferingUI(hasItem, activeId){
  const altar = $('#jaeAltar'), bar = $('#jaeOfferingBar');
  if (altar) altar.classList.toggle('is-lit', !!hasItem);
  if (bar) bar.classList.toggle('is-lit', !!hasItem);
  if (!hasItem && window.haltJaeRitual) window.haltJaeRitual();
  const st = hasItem ? loadJaeOfferingState(true, activeId) : { sticks: [], waterAt: Date.now() };
  const sticks = st.sticks;
  const _curOfferId = hasItem ? (activeId !== undefined ? activeId : getActiveJaeId()) : '';
  if (hasItem && _curOfferId && _curOfferId === _jaePrevStickId && _jaePrevStickCount > 0 && sticks.length === 0){
    const pJae = $('#panel-jae');
    if (pJae && pJae.classList.contains('active')) showJaeBubble('향이 다 탔습니다. 향로를 눌러 새 향을 올려 보세요 🙏');
  }
  _jaePrevStickCount = hasItem ? sticks.length : -1;
  _jaePrevStickId = _curOfferId;
  const now = Date.now();
  const baseCoords = [
    { x1: 58, y1: 76, x2: 58, y2: 10 },
    { x1: 51, y1: 76, x2: 43, y2: 12 },
    { x1: 65, y1: 76, x2: 73, y2: 12 }
  ];
  for (let idx = 1; idx <= 3; idx++){
    const g = $(`#jaeIncenseSticks [data-stick="${idx}"]`);
    const ln = $(`#jaeIncenseSticks [data-line="${idx}"]`);
    const tip = $(`#jaeIncenseSticks [data-tip="${idx}"]`);
    const smk = g ? g.querySelector('.jae-smoke') : null;
    const ts = sticks[idx - 1];
    if (!g || !hasItem || !ts){
      if (g) g.style.opacity = '0';
      continue;
    }
    const rem = Math.min(1, Math.max(0.06, 1 - (now - ts) / JAE_INCENSE_MS));
    const c = baseCoords[idx - 1];
    const cx = c.x1 + (c.x2 - c.x1) * rem;
    const cy = c.y1 + (c.y2 - c.y1) * rem;
    g.style.opacity = '1';
    if (ln){ ln.setAttribute('x2', cx.toFixed(1)); ln.setAttribute('y2', cy.toFixed(1)); }
    if (tip){ tip.setAttribute('cx', cx.toFixed(1)); tip.setAttribute('cy', (cy - 0.5).toFixed(1)); }
    if (smk){ smk.style.transform = `translate(${(cx - c.x2).toFixed(1)}px, ${(cy - c.y2).toFixed(1)}px)`; }
  }
  const wEll = $('#jaeWaterEllipse'), wHi = $('#jaeWaterHi'), wG = $('#jaeWaterFillG');
  if (wEll && wHi && wG){
    if (!hasItem){
      wG.style.opacity = '0';
    } else {
      const wRem = Math.min(1, Math.max(0.36, 1 - (now - st.waterAt) / JAE_WATER_MS));
      const cy = 14 + (1 - wRem) * 10;
      const rx = 14.5 + wRem * 3.5;
      wEll.setAttribute('cy', cy.toFixed(1));
      wEll.setAttribute('rx', rx.toFixed(1));
      wHi.setAttribute('cy', (cy - 0.8).toFixed(1));
      wG.style.opacity = (0.55 + wRem * 0.38).toFixed(2);
    }
  }
}
function startJaeOfferingTimer(){
  if (jaeOfferingTimer) return;
  jaeOfferingTimer = setInterval(()=>{
    const pJae = $('#panel-jae');
    if (pJae && pJae.classList.contains('active')){
      const st = loadJaeList();
      const _act = st.items && st.items.find(x => getJaeStatus(x) === 'active');
      if (_act) syncJaeOfferingUI(true, _act.id);
    }
  }, 30000);
}
function stopJaeOfferingTimer(){ if (jaeOfferingTimer){ clearInterval(jaeOfferingTimer); jaeOfferingTimer = null; } }
let jaeManageMode = false, jaePendingDelId = '', jaeEditingId = '';
let jaeFinishedViewId = '';
function jaeNoticePick(items){
  const hasActive = items.some(x => getJaeStatus(x) === 'active');
  if (hasActive && !jaeFinishedViewId) return null;
  if (jaeFinishedViewId){ const v = items.find(x => x.id === jaeFinishedViewId && getJaeStatus(x) !== 'active'); if (v) return v; }
  const up = items.filter(x => getJaeStatus(x) === 'upcoming').sort((a,b)=> (jaeTargetKey(a) || '9999-99-99').localeCompare(jaeTargetKey(b) || '9999-99-99'));
  return up[0] || items.find(x => getJaeStatus(x) === 'finished') || null;
}
function showJaeFinishedNotice(){
  const items = (loadJaeList().items || []);
  const p = jaeNoticePick(items);
  if (!p) return false;
  jaeFinishedViewId = p.id;
  const tb = $('#jaeTablet');
  if (tb) tb.classList.remove('is-finished-fade');
  renderJaeTab();
  return true;
}
function renderJaeTab(){
  syncJaeFormLabels();
  applyJaeAutoRemove();
  const st = loadJaeList();
  const autoChkEl = $('#jaeAutoChk');
  if (autoChkEl) autoChkEl.checked = jaeAutoRemoveOn();
  const items = st.items || [];
  resyncJaeRemindersDaily(items);
  if (!items.length) jaeManageMode = false;
  const finishedIds = {};
  items.forEach(x => { finishedIds[x.id] = getJaeStatus(x); });
  let cur = items.find(x => x.id === st.activeId && finishedIds[x.id] === 'active') || items.find(x => finishedIds[x.id] === 'active') || null;
  if (cur && st.activeId !== cur.id){ st.activeId = cur.id; saveJaeList(st); }
  let viewFin = jaeFinishedViewId ? items.find(x => x.id === jaeFinishedViewId && finishedIds[x.id] !== 'active') : null;
  if (jaeFinishedViewId && !viewFin) jaeFinishedViewId = '';
  const finView = !!viewFin;
  const stageEl = $('#jaeStage'), tabletEl = $('#jaeTablet');
  if (stageEl){
    stageEl.classList.toggle('is-finished-view', finView);
    stageEl.classList.toggle('is-temp-notice-view', finView);
    stageEl.classList.toggle('is-resting', !cur || finView);
    stageEl.classList.toggle('is-lit', !!(cur && !finView));
  }
  if (tabletEl){
    tabletEl.classList.toggle('is-temp-notice-view', finView);
    tabletEl.classList.remove('is-finished-view');
    tabletEl.classList.remove('is-finished-fade');
  }
  if ((finView || !cur) && typeof window.haltJaeRitual === 'function') window.haltJaeRitual();
  syncJaeOfferingUI(items.length > 0, cur ? cur.id : '');
  const tTop = $('#jaeTabletTop'), tName = $('#jaeTabletName'), tOffer = $('#jaeTabletOffer'), tDate = $('#jaeTabletDate'), tWish = $('#jaeTabletWish'), tFin = $('#jaeTabletFinished');
  const badge = $('#jaeStatusBadge'), grid = $('#jaeGrid'), board = $('#jaeBoard'), subEl = $('#jaeSubText');
  const boardActions = $('#jaeBoardActions'), manageBtn = $('#jaeManageBtn'), autoWrapEl = $('#jaeAutoWrap'), autoBubbleEl = $('#jaeAutoBubble');
  if (grid) grid.textContent = '';
  if (boardActions) boardActions.hidden = items.length === 0;
  if (autoWrapEl) autoWrapEl.hidden = !jaeManageMode;
  if (!jaeManageMode && autoBubbleEl && !autoBubbleEl.hidden && typeof window.cancelJaeAutoConfirm === 'function') window.cancelJaeAutoConfirm();
  if (manageBtn){
    manageBtn.classList.toggle('is-active', jaeManageMode);
    manageBtn.textContent = jaeManageMode ? '완료' : '위패 정리';
  }
  const _jaeAutoOn = jaeAutoRemoveOn();
  const _jaeAutoAt = _jaeAutoOn ? getJaeAutoRemoveAt() : '';
  if (board){
    board.textContent = '';
    board.hidden = items.length === 0;
    board.classList.toggle('is-manage', jaeManageMode);
    items.forEach(item => {
      const m = JAE_META[item.type] || JAE_META['49'];
      const itemSt = finishedIds[item.id];
      const finItem = itemSt === 'finished', upItem = itemSt === 'upcoming';
      const card = document.createElement('div');
      card.className = 'jae-mini' + (cur && cur.id === item.id ? ' active' : '') + (finItem ? ' is-finished' : '') + (upItem ? ' is-upcoming' : '') + (viewFin && viewFin.id === item.id ? ' viewing' : '');
      card.setAttribute('role', 'button'); card.tabIndex = 0;
      const paper = document.createElement('div'); paper.className = 'jae-mini-paper';
      const mang = document.createElement('span'); mang.className = 'jae-mini-mang'; mang.textContent = (item.type === 'joint' || item.type === 'pet') ? '蓮' : '亡';
      const opt = document.createElement('span'); opt.className = 'jae-mini-opt'; opt.textContent = m.label;
      const nm = document.createElement('span'); nm.className = 'jae-mini-name';
      const endUnit = item.style === 'plain' ? '영가' : '靈駕';
      const dispName = item.name ? ((/(영가|靈駕|일동)$/.test(item.name)) ? item.name : `${item.name} ${endUnit}`) : m.defName;
      nm.textContent = dispName;
      const autoFinNotice = finItem && jaeAutoNoticeOn(item, _jaeAutoOn, _jaeAutoAt);
      const doneTag = (finItem || upItem) ? document.createElement('span') : null;
      if (doneTag){ doneTag.className = 'jae-mini-done' + (upItem ? ' is-upcoming' : ''); doneTag.textContent = finItem ? '회향' : '예정'; }
      if (doneTag && autoFinNotice){ doneTag.classList.add('is-auto-off'); doneTag.textContent = '내일 자동 내림'; }
      if (upItem) card.title = jaeUpcomingLine(item);
      const del = document.createElement('button'); del.type = 'button'; del.className = 'jae-mini-del'; del.textContent = '× 내리기'; del.title = '모신 위패 내리기'; del.setAttribute('aria-label', '모신 위패 내리기');
      del.addEventListener('click', e=>{
        e.stopPropagation();
        jaePendingDelId = item.id;
        const dBg = $('#jaeDelConfirmBg'), dT = $('#jaeDelTitle'), dD = $('#jaeDelDesc');
        if (dT) dT.textContent = `${dispName} 위패를 내릴까요?`;
        if (dD) dD.textContent = '내린 위패와 올렸던 향·청수 기록이 이 기기에서 지워지고, 알림도 함께 꺼집니다.';
        if (dBg) dBg.hidden = false;
      });
      card.addEventListener('keydown', e=>{
        if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); card.click(); }
      });
      card.addEventListener('click', ()=>{
        if (finItem || upItem){
          jaeFinishedViewId = item.id;
          renderJaeTab();
          if (window._jaeScrollToMenu) window._jaeScrollToMenu();
          return;
        }
        jaeFinishedViewId = '';
        saveJaeList({ activeId: item.id, items });
        renderJaeTab();
        if (window._jaeScrollToMenu) window._jaeScrollToMenu();
      });
      paper.append(mang, opt, nm);
      const miniDt = (item.date || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(miniDt)){
        const miniLb = jaeLunarLabel(item);
        const miniDate = document.createElement('span');
        miniDate.className = 'jae-mini-date' + ((finItem || upItem) ? ' is-muted' : '');
        miniDate.textContent = (miniDt.slice(0, 4) !== todayKey().slice(0, 4) ? miniDt.slice(0, 4) + '/' : '') + `${miniDt.slice(5, 7)}/${miniDt.slice(8, 10)}` + (miniLb ? ` (${miniLb})` : '');
        paper.append(miniDate);
      }
      if (doneTag) paper.append(doneTag);
      const editBtn = document.createElement('button'); editBtn.type = 'button'; editBtn.className = 'jae-mini-edit'; editBtn.textContent = '수정'; editBtn.setAttribute('aria-label', '모신 위패 수정');
      editBtn.addEventListener('click', e=>{ e.stopPropagation(); if (window.startJaeEdit) window.startJaeEdit(item.id); });
      if (finItem) card.append(del, paper); else card.append(editBtn, del, paper);
      board.appendChild(card);
    });
  }
  const mangEl = $('.jae-tablet-mang');
  if (!cur && !viewFin){
    const noneYet = items.length === 0;
    const hasUpcoming = items.some(x => finishedIds[x.id] === 'upcoming');
    if (mangEl) mangEl.textContent = '亡';
    if (tTop) tTop.textContent = '極 樂 往 生 · 영가 위패';
    if (tName) tName.textContent = noneYet ? '아직 모신 분이 없습니다' : (hasUpcoming ? '아직 시작 전입니다' : '모시던 재가 모두 회향하였습니다');
    if (tOffer) tOffer.hidden = true;
    if (tDate){ tDate.hidden = false; tDate.textContent = noneYet ? '아래에서 종류를 고르고 영가님을 모셔 주세요' : (hasUpcoming ? '예정된 날이 되면 이 자리에 모셔집니다 · 아래 작은 위패를 누르면 잠시 뵐 수 있습니다' : '아래 작은 위패를 누르면 회향한 위패를 잠시 뵐 수 있습니다'); }
    if (tWish) tWish.hidden = true;
    if (tFin) tFin.hidden = true;
    if (badge) badge.textContent = noneYet ? '모시기 전' : (hasUpcoming ? '예정' : '회향 완료');
    if (subEl) subEl.textContent = '아미타부처님 품 안에 영가님을 정성껏 모시고 극락왕생을 발원합니다.';
    return;
  }
  const shown = viewFin || cur;
  const tp = JAE_META[shown.type] ? shown.type : '49';
  const meta = JAE_META[tp];
  if (mangEl) mangEl.textContent = (tp === 'joint' || tp === 'pet') ? '蓮' : '亡';
  if (tTop) tTop.textContent = meta.top;
  if (subEl) subEl.textContent = meta.sub;
  if (tName) tName.textContent = formatJaeTabletLine(shown, meta);
  const offerLine = formatJaeOfferLine(shown);
  if (tOffer){ tOffer.hidden = !offerLine; tOffer.textContent = offerLine; }
  if (tWish){ tWish.hidden = !shown.wish; tWish.textContent = shown.wish || ''; }
  if (viewFin){
    const vUp = finishedIds[viewFin.id] === 'upcoming';
    if (tDate){
      tDate.hidden = false;
      const vdt = (viewFin.date || '').trim();
      tDate.textContent = /^\d{4}-\d{2}-\d{2}$/.test(vdt) ? `${vUp ? (tp === 'chilil' ? '시작 예정 ' : '모실 예정 ') : (tp === '49' || tp === '100' ? '입적 ' : tp === 'chilil' ? '시작 ' : '모신 날 ')}${jaeDateWithLunar(viewFin)}` : meta.dateEmpty;
    }
    if (tFin){
      tFin.hidden = false;
      const vTarget = vUp ? jaeTargetKey(viewFin) : '';
      tFin.textContent = vUp ? `아직 시작 전입니다${vTarget ? ' · ' + vTarget + ' 예정' : ''}` : '이 재는 회향하였습니다';
    }
    if (badge) badge.textContent = vUp ? '예정' : '회향';
    return;
  }
  if (tDate) tDate.hidden = false;
  if (tFin) tFin.hidden = true;
  const dt = (cur.date || '').trim();
  if (!dt || !/^\d{4}-\d{2}-\d{2}$/.test(dt)){
    if (tDate) tDate.textContent = meta.dateEmpty;
    if (badge) badge.textContent = `${meta.label} 모심`;
    return;
  }
  const base = parseKey(dt), todayDt = parseKey(todayKey());
  const diffDays = Math.round((todayDt - base) / 86400000) + 1;
  const addStep = (label, val, cls='')=>{
    if (!grid) return;
    const cell = document.createElement('div');
    cell.className = 'jae-step' + (cls ? ' ' + cls : '');
    const s1 = document.createElement('strong'); s1.textContent = label;
    const s2 = document.createElement('span'); s2.textContent = val;
    cell.append(s1, s2);
    grid.appendChild(cell);
  };
  if (tp === '49'){
    if (tDate) tDate.textContent = `${dt} 입적 · 오늘 ${diffDays >= 1 ? diffDays + '일째' : '예정'}`;
    let nextLabel = '49재 회향 완료', foundNext = false, curStepName = '';
    for (let i = 1; i <= 7; i++){
      const stepDt = new Date(base.getTime()); stepDt.setDate(stepDt.getDate() + (i * 7 - 1));
      const k = keyOf(stepDt), label = i === 7 ? '막재 (49재)' : `${i}재`;
      const isDone = k < todayKey(), isToday = k === todayKey(), isNext = !foundNext && k >= todayKey();
      if (isNext){
        foundNext = true;
        curStepName = i === 7 ? '막재' : `${i}재`;
        const rem = Math.round((stepDt - todayDt) / 86400000);
        nextLabel = rem === 0 ? `오늘 ${label}` : rem === 1 ? `내일 ${label}` : `${label} ${rem}일 뒤`;
      }
      addStep(label + (isDone ? ' ✓' : ''), `${stepDt.getFullYear() !== todayDt.getFullYear() ? stepDt.getFullYear() + '/' : ''}${stepDt.getMonth()+1}/${stepDt.getDate()}` + (isToday ? ' (오늘)' : ''), (isDone ? 'done' : '') + (isNext ? ' next' : ''));
    }
    if (tTop) tTop.textContent = foundNext ? `極 樂 往 生 · 49재 중 ${curStepName}` : '極 樂 往 生 · 49재 회향';
    if (badge) badge.textContent = nextLabel;
  } else if (tp === 'gijesa'){
    const rem = Math.round((base - todayDt) / 86400000);
    if (tDate) tDate.textContent = `${dt} · 기제사 지낼 날`;
    if (badge) badge.textContent = rem === 0 ? '오늘 기제사' : rem === 1 ? '내일 기제사' : `기제사 ${rem}일 뒤`;
    addStep('기제사 지낼 날', `${base.getMonth()+1}/${base.getDate()}`, 'next');
    addStep(rem === 0 ? '오늘 기제사' : '남은 날', rem === 0 ? '합장 공양' : rem === 1 ? '내일' : `${rem}일 뒤`, rem === 0 ? 'done' : '');
  } else if (tp === '100'){
    const d100 = new Date(base.getTime()); d100.setDate(d100.getDate() + 99);
    const k100 = keyOf(d100), rem = Math.round((d100 - todayDt) / 86400000);
    if (tDate) tDate.textContent = `${dt} 입적 · 오늘 ${diffDays >= 1 ? diffDays + '일째' : '예정'}`;
    if (badge) badge.textContent = rem < 0 ? '백일 회향 완료' : rem === 0 ? '오늘 백일재' : rem === 1 ? '내일 백일재' : `백일재 ${rem}일 뒤`;
    addStep('백일재 (100일)', `${d100.getFullYear()}.${d100.getMonth()+1}.${d100.getDate()}`, k100 < todayKey() ? 'done' : 'next');
    addStep('상태', rem < 0 ? '회향 완료 ✓' : rem === 0 ? '오늘 백일재' : rem === 1 ? '내일' : `${rem}일 뒤`, rem < 0 ? 'done' : 'next');
  } else if (tp === 'chilil'){
    const d7 = new Date(base.getTime()); d7.setDate(d7.getDate() + 6);
    if (tDate) tDate.textContent = `${dt} 시작 · 오늘 ${diffDays >= 1 ? diffDays + '일째' : '예정'} (7일 기도)`;
    if (badge) badge.textContent = diffDays >= 1 && diffDays <= 7 ? `칠일불공 ${diffDays}/7일` : '칠일불공 예정';
    addStep('시작일', `${base.getFullYear() !== todayDt.getFullYear() ? base.getFullYear() + '/' : ''}${base.getMonth()+1}/${base.getDate()}`, diffDays === 1 ? 'next' : '');
    addStep('7일째', `${d7.getFullYear() !== todayDt.getFullYear() ? d7.getFullYear() + '/' : ''}${d7.getMonth()+1}/${d7.getDate()}`, diffDays === 7 ? 'next' : '');
  } else if (tp === 'pet'){
    if (tDate) tDate.textContent = `${dt} · 영가천도 발원일`;
    if (badge) badge.textContent = '평안 발원';
  } else if (tp === 'joint'){
    if (tDate) tDate.textContent = `${dt} · 합동 기도일`;
    if (badge) badge.textContent = '자비 회향';
  } else {
    if (tDate) tDate.textContent = `${dt} · 천도 발원일`;
    if (badge) badge.textContent = '천도 발원';
  }
  if (tDate && dt && tDate.textContent.indexOf(dt) >= 0){
    const lb = jaeLunarLabel(cur);
    if (lb) tDate.textContent = tDate.textContent.replace(dt, `${dt} (${lb})`);
  }
}
(function initJaeEvents(){
  jaeScrollTipShown = false;
  initJaeLunarSelects();
  const jaeDateEmptyEl = $('#jaeDateEmptyConfirm');
  const hideJaeDateEmptyConfirm = () => { if (jaeDateEmptyEl) jaeDateEmptyEl.hidden = true; };
  const showJaeDateEmptyConfirm = () => {
    if (!jaeDateEmptyEl) return;
    if ($('#jaeTypeBubble')) $('#jaeTypeBubble').hidden = true;
    const tx = $('#jaeDateEmptyText');
    if (tx) tx.innerHTML = (formJaeType === '49' || formJaeType === '100')
      ? '날짜를 비워 두셔서 오늘을 첫날로 삼아 모십니다.<br>이대로 모실까요?'
      : formJaeType === 'chilil'
      ? '날짜를 비워 두셔서 오늘부터 7일간 모시고 다음 날 회향합니다.<br>이대로 모실까요?'
      : '날짜를 비워 두셔서 오늘 하루 모시고 내일 회향합니다.<br>이대로 모실까요?';
    jaeDateEmptyEl.hidden = false;
  };
  const hideJaeLongConfirm = () => { const b = $('#jaeLongConfirm'); if (b) b.hidden = true; };
  window._hideJaeLongConfirm = hideJaeLongConfirm;
  ['jaeNameInput','jaeBonInput','jaeOfferInput','jaeWishInput','jaeRelSelect','jaeGenderSelect','jaeStyleSelect','jaeRoleSelect','jaeDateInput','jaeLunarYearSel','jaeLunarMonthSel','jaeLunarDaySel','jaeLeapChk'].forEach(fid => {
    const el = document.getElementById(fid);
    if (el){ el.addEventListener('input', () => { hideJaeLongConfirm(); hideJaeDateEmptyConfirm(); }); el.addEventListener('change', () => { hideJaeLongConfirm(); hideJaeDateEmptyConfirm(); }); }
  });
  document.addEventListener('click', e=>{
    if (!jaeDateEmptyEl || jaeDateEmptyEl.hidden) return;
    const t = e.target;
    if (t && t.closest && (t.closest('#jaeDateEmptyConfirm') || t.closest('#jaeSaveBtn'))) return;
    hideJaeDateEmptyConfirm();
  });
  /* 아래 메뉴 버튼은 본채 공통 로더 표가 연결합니다 */
  const jaeOpenFormBtn = $('#jaeOpenFormBtn');
  window._showJaeForm = () => { const f = $('#jaeFormBox'); if (f) f.hidden = false; if (jaeOpenFormBtn) jaeOpenFormBtn.hidden = true; };
  window._hideJaeForm = () => { const f = $('#jaeFormBox'); if (f) f.hidden = true; if (jaeOpenFormBtn) jaeOpenFormBtn.hidden = false; };
  window._jaeScrollToMenu = () => { requestAnimationFrame(() => setTimeout(() => { const panel = $('#panel-jae'), tabs = document.querySelector('.tabs'); if (!panel) return; const y = panel.getBoundingClientRect().top + window.scrollY - (tabs ? tabs.getBoundingClientRect().height + 14 : 60); window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }, 60)); };
  if (jaeOpenFormBtn) jaeOpenFormBtn.addEventListener('click', () => { window._showJaeForm(); const f = $('#jaeFormBox'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  const offerBar = $('#jaeOfferingBar');
  if (offerBar && 'IntersectionObserver' in window){
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting && !jaeScrollTipShown){
          const p = $('#panel-jae');
          if (!p || !p.classList.contains('active')) return;
          const st = loadJaeList();
          if (st.items && st.items.some(x => getJaeStatus(x) === 'active')){
            jaeScrollTipShown = true;
            showJaeBubble('향로(최대 3자루)나 청수잔을 눌러 정성을 올려 보세요 🙏');
          }
        }
      });
    }, { threshold: 0.45 });
    io.observe(offerBar);
  }
  const pickerBg = $('#jaeTypePickerBg');
  const typeBtn = $('#jaeTypeBtn');
  if (typeBtn && pickerBg) typeBtn.addEventListener('click', ()=>{ window._jaeLunarCalOpen = false; const _b = $('#jaeLunarCal'); if (_b){ _b.hidden = true; _b.style.display = 'none'; } pickerBg.hidden = false; });
  if ($('#jaeTypePickerClose') && pickerBg) $('#jaeTypePickerClose').addEventListener('click', ()=>{ pickerBg.hidden = true; });
  if (pickerBg) pickerBg.addEventListener('click', e=>{ if (e.target === pickerBg) pickerBg.hidden = true; });
  $$('#jaeTypes button').forEach(btn => btn.addEventListener('click', ()=>{
    formJaeType = btn.dataset.jaeType || '';
    hideJaeDateEmptyConfirm();
    if (window._hideJaeLongConfirm) window._hideJaeLongConfirm();
    syncJaeFormLabels();
    const _tip0 = $('#jaeFocusTip'); if (_tip0) _tip0.hidden = true;
    if (window._jaeEditingId && window._showJaeTypeBubble) window._showJaeTypeBubble('날짜가 새 재의 범위에 맞는지 확인해 주세요 🙏');
    if (!window._jaeEditingId){
      const _di = $('#jaeDateInput'); if (_di) _di.value = '';
      const _todayL = solarToLunar(todayKey());
      if (_todayL){ applyJaeLunarPickFromLunar(_todayL.year, _todayL.month, _todayL.day, !!_todayL.isLeap); const _ds = $('#jaeLunarDaySel'); if (_ds) _ds.value = ''; const _ys = $('#jaeLunarYearSel'), _ms = $('#jaeLunarMonthSel'); if (_ys) _ys.value = ''; if (_ms) _ms.value = ''; rebuildJaeLunarDays(); }
      window._jaeLunarCalOpen = false;
      const _box = $('#jaeLunarCal'); if (_box){ _box.hidden = true; _box.style.display = 'none'; }
    }
    if (pickerBg) pickerBg.hidden = true;
  }));
  if ($('#jaeIncenseBtn')) $('#jaeIncenseBtn').addEventListener('click', ()=>{
    if (showJaeFinishedNotice()) return;
    const list = loadJaeList();
    if (!list.items || !list.items.length){
      showJaeBubble('먼저 아래에서 영가님을 모시면 향을 올릴 수 있어요 🙏');
      return;
    }
    const off = loadJaeOfferingState(true);
    const now = Date.now();
    const oldestIdx = off.sticks.reduce((mi, ts, idx, a) => ts < a[mi] ? idx : mi, 0);
    if (off.sticks.length < 3){
      off.sticks.push(now);
      saveJaeOfferingState(off.sticks, off.waterAt, '', true);
      syncJaeOfferingUI(true);
      showJaeBubble(off.sticks.length === 3 ? '향 세 자루(삼주향)를 정성껏 올렸습니다 🙏' : `향 ${off.sticks.length}자루를 올렸습니다 🙏`);
    } else if ((now - off.sticks[oldestIdx]) >= JAE_INCENSE_MS * (2 / 3)){
      off.sticks[oldestIdx] = now;
      saveJaeOfferingState(off.sticks, off.waterAt, '', true);
      syncJaeOfferingUI(true);
      showJaeBubble('가장 먼저 올린 향을 새 향으로 갈아 올렸습니다 🙏');
    } else {
      showJaeBubble('이미 삼주향(세 자루)이 피어오르고 있습니다 🙏');
    }
  });
  if ($('#jaeWaterBtn')) $('#jaeWaterBtn').addEventListener('click', ()=>{
    if (showJaeFinishedNotice()) return;
    const list = loadJaeList();
    if (!list.items || !list.items.length){
      showJaeBubble('먼저 아래에서 영가님을 모시면 청수를 올릴 수 있어요 💧');
      return;
    }
    const off = loadJaeOfferingState(true);
    saveJaeOfferingState(off.sticks, Date.now());
    syncJaeOfferingUI(true);
    const btn = $('#jaeWaterBtn');
    btn.classList.remove('rippling');
    void btn.offsetWidth;
    btn.classList.add('rippling');
    showJaeBubble('맑은 청수를 새로 가득 올렸습니다 💧');
  });
  let jaeCtx = null, jaeMaster = null, jaeNoiseBuf = null;
  let moktakTimer = null, yoryeongTimer = null, jaeFadeTimer = null;
  function ensureJaeAudio(){
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!jaeCtx) jaeCtx = new AC();
    if (jaeCtx.state === 'suspended') jaeCtx.resume().catch(()=>{});
    if (!jaeMaster){
      jaeMaster = jaeCtx.createGain();
      jaeMaster.gain.value = 1;
      jaeMaster.connect(jaeCtx.destination);
    }
    if (!jaeNoiseBuf){
      const len = Math.floor(jaeCtx.sampleRate * 0.08);
      jaeNoiseBuf = jaeCtx.createBuffer(1, len, jaeCtx.sampleRate);
      const ch = jaeNoiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    return jaeCtx;
  }
  function playMoktakHit(amp){
    const ctx = ensureJaeAudio();
    if (!ctx || !jaeMaster) return;
    const a = amp || 1;
    const t = ctx.currentTime;
    // Hollow rosewood cavity modes + wooden mallet transient
    const modes = [
      { f1: 445, f2: 418, g: 0.28 * a, d: 0.17 },
      { f1: 715, f2: 690, g: 0.16 * a, d: 0.12 },
      { f1: 1120, f2: 1085, g: 0.08 * a, d: 0.075 }
    ];
    modes.forEach(m => {
      const osc = ctx.createOscillator(), gn = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(m.f1, t);
      osc.frequency.exponentialRampToValueAtTime(m.f2, t + 0.045);
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.linearRampToValueAtTime(m.g, t + 0.003);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + m.d);
      osc.connect(gn); gn.connect(jaeMaster);
      osc.start(t); osc.stop(t + m.d + 0.01);
    });
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    src.buffer = jaeNoiseBuf;
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(1350, t); bp.Q.setValueAtTime(3.2, t);
    ng.gain.setValueAtTime(0.18 * a, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    src.connect(bp); bp.connect(ng); ng.connect(jaeMaster);
    src.start(t); src.stop(t + 0.04);
  }
  let moktakActive = false, moktakLocked = false, moktakSeqTimers = [];
  function clearMoktakSeq(){ moktakSeqTimers.forEach(clearTimeout); moktakSeqTimers = []; }
  function tapMoktakAnim(fast){
    const btn = $('#jaeMoktakBtn');
    if (!btn) return;
    btn.classList.remove('tapping', 'tapping-fast');
    void btn.offsetWidth;
    btn.classList.add(fast ? 'tapping-fast' : 'tapping');
  }
  function playMoktakOutro(keepSeq){
    if (!keepSeq) clearMoktakSeq();
    const btn = $('#jaeMoktakBtn');
    if (btn){ btn.classList.remove('tapping', 'tapping-fast'); btn.classList.add('rolling'); }
    const hits = [
      { ms: 0, amp: 0.95 },
      { ms: 105, amp: 0.72 },
      { ms: 205, amp: 0.50 }
    ];
    hits.forEach(h => {
      moktakSeqTimers.push(setTimeout(()=>{
        playMoktakHit(h.amp);
      }, h.ms));
    });
    moktakSeqTimers.push(setTimeout(()=>{
      if (btn) btn.classList.remove('rolling');
    }, 310));
  }
  function playYoryeongRing(isFinale){
    const ctx = ensureJaeAudio();
    if (!ctx || !jaeMaster) return;
    const strike = (offset, amp, durMul) => {
      const t = ctx.currentTime + offset;
      const dm = durMul || 1;
      const partials = [
        { f: 1860, g: 0.075 * amp, d: 1.05 * dm },
        { f: 2945, g: 0.055 * amp, d: 0.88 * dm },
        { f: 4210, g: 0.042 * amp, d: 0.70 * dm },
        { f: 5680, g: 0.026 * amp, d: 0.52 * dm },
        { f: 7240, g: 0.014 * amp, d: 0.36 * dm }
      ];
      partials.forEach(p => {
        const osc = ctx.createOscillator(), gn = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.f, t);
        gn.gain.setValueAtTime(0.0001, t);
        gn.gain.linearRampToValueAtTime(p.g, t + 0.006);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + p.d);
        osc.connect(gn); gn.connect(jaeMaster);
        osc.start(t); osc.stop(t + p.d + 0.02);
      });
    };
    if (isFinale){
      strike(0, 0.72, 0.85);
      strike(0.11, 0.92, 0.95);
      strike(0.24, 1.15, 1.35);
    } else {
      strike(0, 1.0, 1);
      strike(0.24, 0.58, 1);
    }
  }
  function stopJaeRitual(kind){
    if (!kind || kind === 'moktak'){
      moktakActive = false;
      moktakLocked = false;
      clearMoktakSeq();
      if (moktakTimer){ clearInterval(moktakTimer); moktakTimer = null; }
      if ($('#jaeMoktakBtn')){ $('#jaeMoktakBtn').classList.remove('is-playing'); $('#jaeMoktakBtn').classList.remove('rolling'); }
    }
    if (!kind || kind === 'yoryeong'){
      if (yoryeongTimer){ clearInterval(yoryeongTimer); yoryeongTimer = null; }
      if ($('#jaeYoryeongBtn')) $('#jaeYoryeongBtn').classList.remove('is-playing');
    }
  }
  let jaeFadeEndTimer = null;
  window.fadeOutJaeRitual = function(sec){
    if (!moktakActive && !moktakTimer && !yoryeongTimer) return;
    if (jaeFadeTimer){ clearTimeout(jaeFadeTimer); jaeFadeTimer = null; }
    if (jaeFadeEndTimer){ clearTimeout(jaeFadeEndTimer); jaeFadeEndTimer = null; }
    const hadMoktak = !!(moktakActive || moktakTimer), hadYoryeong = !!yoryeongTimer;
    const totalMs = Math.max(1800, (sec || 5) * 1000);
    const finAtMs = Math.max(800, totalMs - 1050);
    if (jaeCtx && jaeMaster){
      const now = jaeCtx.currentTime;
      jaeMaster.gain.cancelScheduledValues(now);
      jaeMaster.gain.setValueAtTime(jaeMaster.gain.value, now);
      jaeMaster.gain.linearRampToValueAtTime(0.08, now + finAtMs / 1000);
    }
    jaeFadeTimer = setTimeout(()=>{
      moktakActive = false;
      moktakLocked = false;
      clearMoktakSeq();
      if (moktakTimer){ clearInterval(moktakTimer); moktakTimer = null; }
      if (yoryeongTimer){ clearInterval(yoryeongTimer); yoryeongTimer = null; }
      if (jaeCtx && jaeMaster){
        const now = jaeCtx.currentTime;
        jaeMaster.gain.cancelScheduledValues(now);
        jaeMaster.gain.setValueAtTime(0.42, now);
        jaeMaster.gain.linearRampToValueAtTime(0.42, now + 0.36);
        jaeMaster.gain.linearRampToValueAtTime(0.0001, now + 1.05);
      }
      if (hadMoktak){
        playMoktakOutro();
      }
      if (hadYoryeong){
        playYoryeongRing(true);
      }
      jaeFadeTimer = null;
      jaeFadeEndTimer = setTimeout(()=>{
        stopJaeRitual();
        if ($('#jaeMoktakBtn')) $('#jaeMoktakBtn').classList.remove('tapping');
        if ($('#jaeYoryeongBtn')) $('#jaeYoryeongBtn').classList.remove('ringing');
        if (jaeCtx && jaeMaster){
          jaeMaster.gain.cancelScheduledValues(jaeCtx.currentTime);
          jaeMaster.gain.setValueAtTime(1, jaeCtx.currentTime);
        }
        jaeFadeEndTimer = null;
      }, 1080);
    }, finAtMs);
  };
  window.haltJaeRitual = function(){ stopJaeRitual(); restoreJaeGain(); };
  function restoreJaeGain(){
    if (jaeFadeTimer){ clearTimeout(jaeFadeTimer); jaeFadeTimer = null; }
    if (jaeFadeEndTimer){ clearTimeout(jaeFadeEndTimer); jaeFadeEndTimer = null; }
    if (jaeCtx && jaeMaster){
      jaeMaster.gain.cancelScheduledValues(jaeCtx.currentTime);
      jaeMaster.gain.setValueAtTime(1, jaeCtx.currentTime);
    }
  }
  function triggerMoktakBeat(){
    tapMoktakAnim();
    setTimeout(()=>{ if (moktakActive) playMoktakHit(1); }, 110);
  }
  if ($('#jaeMoktakBtn')) $('#jaeMoktakBtn').addEventListener('click', ()=>{
    if (showJaeFinishedNotice()) return;
    if (moktakLocked){
      showJaeBubble('내림목탁 진행 중이에요 🙏');
      return;
    }
    if (moktakActive || moktakTimer){
      stopJaeRitual('moktak');
      restoreJaeGain();
      moktakLocked = true;
      playMoktakOutro();
      moktakSeqTimers.push(setTimeout(()=>{
        moktakLocked = false;
        if ($('#jaeMoktakBtn')) $('#jaeMoktakBtn').classList.remove('tapping');
      }, 520));
      showJaeBubble('목탁 소리를 마칩니다 🙏');
      return;
    }
    restoreJaeGain();
    ensureJaeAudio();
    moktakActive = true;
    moktakLocked = true;
    clearMoktakSeq();
    $('#jaeMoktakBtn').classList.add('is-playing');
    // 내림목탁: 첫 '딱~' -> '딱~' 4번 -> 공이 바닥에 바운딩하듯 빨라지며 소리가 약해져 안착
    const intro = [
      { ms: 90, amp: 1.28, fast: false },
      { ms: 1385, amp: 1.06, fast: false },
      { ms: 2365, amp: 0.98, fast: false },
      { ms: 3140, amp: 0.94, fast: false },
      { ms: 3760, amp: 0.90, fast: false },
      { ms: 4240, amp: 0.84, fast: false },
      { ms: 4625, amp: 0.78, fast: false },
      { ms: 4975, amp: 0.72, fast: true },
      { ms: 5290, amp: 0.64, fast: true },
      { ms: 5555, amp: 0.56, fast: true },
      { ms: 5790, amp: 0.48, fast: true },
      { ms: 5995, amp: 0.40, fast: true },
      { ms: 6165, amp: 0.33, fast: true },
      { ms: 6305, amp: 0.27, fast: true },
      { ms: 6420, amp: 0.21, fast: true },
      { ms: 6515, amp: 0.16, fast: true }
    ];
    const btn = $('#jaeMoktakBtn');
    if (btn) btn.classList.remove('rolling');
    intro.forEach(h => {
      moktakSeqTimers.push(setTimeout(()=>{
        if (!moktakActive) return;
        tapMoktakAnim(h.fast);
        setTimeout(()=>{ if (moktakActive) playMoktakHit(h.amp); }, h.fast ? 55 : 110);
      }, h.ms));
    });
    moktakSeqTimers.push(setTimeout(()=>{
      if (!moktakActive) return;
      playMoktakOutro(true);
    }, 7165));
    moktakSeqTimers.push(setTimeout(()=>{
      if (!moktakActive) return;
      moktakLocked = false;
      triggerMoktakBeat();
      moktakTimer = setInterval(triggerMoktakBeat, 820);
    }, 8120));
    showJaeBubble('내림목탁이 끝나면 다시 눌러 마칠 수 있어요 🙏');
  });
  function triggerYoryeongBeat(){
    const btn = $('#jaeYoryeongBtn');
    if (btn){
      btn.classList.remove('ringing');
      void btn.offsetWidth;
      btn.classList.add('ringing');
    }
    setTimeout(()=>{ if (yoryeongTimer) playYoryeongRing(false); }, 100);
  }
  if ($('#jaeYoryeongBtn')) $('#jaeYoryeongBtn').addEventListener('click', ()=>{
    if (showJaeFinishedNotice()) return;
    if (yoryeongTimer){
      stopJaeRitual('yoryeong');
      const btn = $('#jaeYoryeongBtn');
      btn.classList.remove('ringing');
      void btn.offsetWidth;
      btn.classList.add('ringing');
      restoreJaeGain();
      playYoryeongRing(true);
      setTimeout(()=>{ btn.classList.remove('ringing'); }, 1050);
      showJaeBubble('요령 소리를 마칩니다 🔔');
      return;
    }
    restoreJaeGain();
    ensureJaeAudio();
    $('#jaeYoryeongBtn').classList.add('is-playing');
    yoryeongTimer = setInterval(triggerYoryeongBeat, 1120);
    triggerYoryeongBeat();
    showJaeBubble('요령을 울립니다 · 다시 누르면 마칩니다 🔔');
  });
  document.addEventListener('visibilitychange', ()=>{
    if (document.hidden && (moktakActive || moktakTimer || yoryeongTimer)) window.fadeOutJaeRitual(5);
  });
  if ($('#jaeManageBtn')) $('#jaeManageBtn').addEventListener('click', ()=>{
    jaeManageMode = !jaeManageMode;
    renderJaeTab();
  });
  const delBg = $('#jaeDelConfirmBg');
  if ($('#jaeDelNo') && delBg) $('#jaeDelNo').addEventListener('click', ()=>{ jaePendingDelId = ''; delBg.hidden = true; });
  if (delBg) delBg.addEventListener('click', e=>{ if (e.target === delBg){ jaePendingDelId = ''; delBg.hidden = true; } });
  if ($('#jaeDelYes') && delBg) $('#jaeDelYes').addEventListener('click', ()=>{
    if (!jaePendingDelId){ delBg.hidden = true; return; }
    const st = loadJaeList();
    const nextItems = (st.items || []).filter(x => x.id !== jaePendingDelId);
    saveJaeList({ activeId: (st.activeId === jaePendingDelId ? (nextItems[0]?.id || '') : st.activeId), items: nextItems });
    try {
      const all = ctx.jaeStore.readOfferingAll();
      delete all[jaePendingDelId];
      ctx.jaeStore.writeOfferingAll(all);
    } catch(e){}
    deleteJaeReminder(jaePendingDelId);
    if (jaeEditingId === jaePendingDelId && window.cancelJaeEdit) window.cancelJaeEdit();
    jaePendingDelId = '';
    delBg.hidden = true;
    jaeFinishedViewId = '';
    renderJaeTab();
    toast('모신 위패를 내렸습니다');
  });
  const manualBg = $('#jaeManualBg'), mTitle = $('#jaeManualTitle'), mJae = $('#jaeManualBodyJae'), mTab = $('#jaeManualBodyTablet');
  const openManual = (kind)=>{
    if (!manualBg) return;
    syncJaeSmartNotifyHint();
    const isTab = kind === 'tablet';
    if (mTitle) mTitle.textContent = isTab ? '🪷 절 위패 읽고 쓰는 법' : '📖 사찰의 재(齋) 설명';
    if (mJae) mJae.hidden = isTab;
    if (mTab) mTab.hidden = !isTab;
    manualBg.hidden = false;
  };
  if ($('#jaeInfoBtn')) $('#jaeInfoBtn').addEventListener('click', ()=> openManual('jae'));
  if ($('#jaeTabletInfoBtn')) $('#jaeTabletInfoBtn').addEventListener('click', ()=> openManual('tablet'));
  if ($('#jaeManualClose') && manualBg) $('#jaeManualClose').addEventListener('click', ()=>{ manualBg.hidden = true; });
  if (manualBg) manualBg.addEventListener('click', e=>{ if (e.target === manualBg) manualBg.hidden = true; });
  let jaeTypeBubbleTimer = null;
  const showJaeTypeBubble = msg => {
    const b = $('#jaeTypeBubble');
    if (!b) return;
    if (msg) b.textContent = msg;
    b.hidden = false;
    clearTimeout(jaeTypeBubbleTimer);
    jaeTypeBubbleTimer = setTimeout(()=>{ b.hidden = true; }, 3200);
  };
  window._showJaeTypeBubble = showJaeTypeBubble;
  const guardDate = e => {
    if (!formJaeType){
      e.preventDefault();
      if (e.target.blur) e.target.blur();
      showJaeTypeBubble('먼저 재를 선택해 주세요 🙏');
    }
  };
  ['jaeDateInput','jaeLunarYearSel','jaeLunarMonthSel','jaeLunarDaySel'].forEach(fid => {
    const fel = $('#' + fid);
    if (!fel) return;
    fel.addEventListener('click', guardDate);
    fel.addEventListener('focus', guardDate);
    if (fel.tagName === 'SELECT') fel.addEventListener('pointerdown', guardDate);
  });
  if ($('#jaeDateInput')){
    $('#jaeDateInput').addEventListener('change', ()=>{ hideJaeDateEmptyConfirm(); syncJaeDateHint(); if (getJaeDateValue()) hideJaeFocusTip(); });
    $('#jaeDateInput').addEventListener('input', ()=>{ hideJaeDateEmptyConfirm(); syncJaeDateHint(); if (getJaeDateValue()) hideJaeFocusTip(); });
  }
  const jaeLunarYearSel = $('#jaeLunarYearSel'), jaeLunarMonthSel = $('#jaeLunarMonthSel'), jaeLunarDaySel = $('#jaeLunarDaySel'), jaeLeapChkEl = $('#jaeLeapChk');
  if (jaeLunarYearSel && jaeLunarMonthSel && jaeLunarDaySel){
    const syncLunarLeapGuard = () => {
      const y = parseInt(jaeLunarYearSel.value, 10) || 0;
      const m = parseInt(jaeLunarMonthSel.value, 10) || 0;
      if (jaeLeapChkEl && jaeLeapChkEl.checked){
        const okLeap = m ? !!lunarToSolar(y, m, 1, true) : !!jaeLunarLeapMonthOfYear(y);
        if (!okLeap){
          jaeLeapChkEl.checked = false;
          toast(jaeLunarLeapMsg(y, true));
        }
      }
    };
    jaeLunarYearSel.addEventListener('change', ()=>{
      syncLunarLeapGuard();
      rebuildJaeLunarDays();
      hideJaeDateEmptyConfirm(); syncJaeDateHint(); renderJaeLunarCal();
      if (getJaeDateValue()) hideJaeFocusTip();
    });
    jaeLunarMonthSel.addEventListener('change', ()=>{
      syncLunarLeapGuard();
      rebuildJaeLunarDays();
      hideJaeDateEmptyConfirm(); syncJaeDateHint(); renderJaeLunarCal();
      if (getJaeDateValue()) hideJaeFocusTip();
    });
    jaeLunarDaySel.addEventListener('change', ()=>{
      window._jaeLunarCalOpen = false;
      hideJaeDateEmptyConfirm(); syncJaeDateHint(); renderJaeLunarCal();
      if (getJaeDateValue()) hideJaeFocusTip();
    });
  }
  if (jaeLeapChkEl) jaeLeapChkEl.addEventListener('change', ()=>{
    const y = parseInt(jaeLunarYearSel?.value || '0', 10) || 0;
    const m = parseInt(jaeLunarMonthSel?.value || '0', 10) || 0;
    if (jaeLeapChkEl.checked){
      const okLeap = m ? !!lunarToSolar(y, m, 1, true) : !!jaeLunarLeapMonthOfYear(y);
      if (!okLeap){
        jaeLeapChkEl.checked = false;
        toast(jaeLunarLeapMsg(y, false));
        return;
      }
    }
    rebuildJaeLunarDays();
    hideJaeDateEmptyConfirm(); syncJaeDateHint(); renderJaeLunarCal();
  });
  const jaeCalSolarBtn = $('#jaeCalSolar'), jaeCalLunarBtn = $('#jaeCalLunar');
  if (jaeCalSolarBtn) jaeCalSolarBtn.addEventListener('click', ()=>{
    if (jaeCalMode === 'lunar'){
      const y = parseInt($('#jaeLunarYearSel')?.value || '0', 10);
      const m = parseInt($('#jaeLunarMonthSel')?.value || '0', 10);
      const d = parseInt($('#jaeLunarDaySel')?.value || '0', 10);
      const isLeap = !!($('#jaeLeapChk') && $('#jaeLeapChk').checked);
      let convVal = (y && m && d) ? lunarToSolar(y, m, d, isLeap) : '';
      if (convVal && (formJaeType === '49' || formJaeType === '100') && convVal > todayKey()){
        convVal = '';
        toast('돌아가신 날은 오늘 이전 날짜로 선택해 주세요 🙏');
      } else if (convVal && (formJaeType === '49' || formJaeType === '100') && convVal < addJaeDaysKey(todayKey(), formJaeType === '49' ? -48 : -99)){
        convVal = '';
        toast(formJaeType === '49' ? '49재는 막재가 남은 날까지만 고를 수 있어요 🙏' : '백일재는 백일째가 남은 날까지만 고를 수 있어요 🙏');
      } else if (convVal && formJaeType && formJaeType !== '49' && formJaeType !== '100' && convVal < todayKey()){
        convVal = '';
        toast('모실 날은 오늘 이후 날짜로 선택해 주세요 🙏');
      }
      if ($('#jaeDateInput')) $('#jaeDateInput').value = convVal || '';
    }
    hideJaeDateEmptyConfirm();
    jaeCalMode = 'solar'; syncJaeCalUI();
  });
  if (jaeCalLunarBtn) jaeCalLunarBtn.addEventListener('click', ()=>{
    if (!formJaeType){ showJaeTypeBubble('먼저 재를 선택해 주세요 🙏'); return; }
    if (!getJaeLunarFmt()){
      toast('이 브라우저에서는 음력 변환을 지원하지 않아요. 양력으로 날짜를 골라 주세요 🙏');
      return;
    }
    if (jaeCalMode === 'lunar'){ window._jaeLunarCalOpen = window._jaeLunarCalOpen === false; syncJaeCalUI(); return; }
    window._jaeLunarCalOpen = true;
    if (jaeCalMode !== 'lunar'){
      const sv = ($('#jaeDateInput')?.value || '').trim();
      const l = sv ? solarToLunar(sv) : null;
      if (l) applyJaeLunarPickFromLunar(l.year, l.month, l.day, l.isLeap);
      else resetJaeLunarPick();
    }
    hideJaeDateEmptyConfirm();
    jaeCalMode = 'lunar'; syncJaeCalUI();
  });
  const moveJaeLunarMonth = dir => {
    if (!formJaeType){ showJaeTypeBubble('먼저 재를 선택해 주세요 🙏'); return; }
    const ys = $('#jaeLunarYearSel'), ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel'), lc = $('#jaeLeapChk');
    let y = parseInt(ys?.value || '0', 10), m = parseInt(ms?.value || '0', 10);
    const _oldY = y, _oldM = m;
    if (!y || !m) return;
    m += dir;
    if (m < 1){ m = 12; y--; }
    if (m > 12){ m = 1; y++; }
    if (y < JAE_LUNAR_MIN_YEAR || y > jaeLunarMaxYear()) return;
    let _okMonth = false;
    for (let dd = 1; dd <= 30; dd++){ if (jaeLunarSolarAllowed(lunarToSolar(y, m, dd, false))){ _okMonth = true; break; } }
    if (!_okMonth) return;
    if (ys) ys.value = String(y);
    if (lc) lc.checked = false;
    if (ds) ds.value = '';
    rebuildJaeLunarDays(m);
    if (!ms || ms.value !== String(m)){
      if (ys) ys.value = String(_oldY);
      rebuildJaeLunarDays(_oldM);
      renderJaeLunarCal();
      return;
    }
    hideJaeDateEmptyConfirm(); syncJaeDateHint(); renderJaeLunarCal();
  };
  if ($('#jaeLunarCalToggle')) $('#jaeLunarCalToggle').addEventListener('click', () => {
    if (!formJaeType){ showJaeTypeBubble('먼저 재를 선택해 주세요 🙏'); return; }
    window._jaeLunarCalOpen = window._jaeLunarCalOpen === false;
    syncJaeCalUI();
  });
  window.addEventListener('scroll', () => { const _t = $('#jaeFocusTip'), _r = $('#jaeLunarPickRow'); if (_t && !_t.hidden && _t.dataset.for === 'jaeDateInfo' && _r && window._positionJaeFocusTip) window._positionJaeFocusTip(_r); }, { passive: true });
  document.addEventListener('focusout', e => {
    const block = $('#jaeDateBlock');
    if (block && e.relatedTarget && !block.contains(e.relatedTarget)){
      window._jaeLunarCalOpen = false;
      const box = $('#jaeLunarCal'); if (box){ box.hidden = true; box.style.display = 'none'; }
      const tip = $('#jaeFocusTip'); if (tip && tip.dataset.for === 'jaeDateInfo') tip.hidden = true;
    }
  });
  document.addEventListener('click', e => {
    const _tip = $('#jaeFocusTip');
    if (_tip && !_tip.hidden && _tip.dataset.for === 'jaeDateInfo' && !(e.target && e.target.closest && e.target.closest('#jaeFocusTip, #jaeDateBlock'))) _tip.hidden = true;
    if (jaeCalMode !== 'lunar' || window._jaeLunarCalOpen === false) return;
    if (e.target && e.target.closest && e.target.closest('#jaeLunarCal, #jaeLunarCalToggle, #jaeCalLunar, #jaeLunarPickRow')) return;
    window._jaeLunarCalOpen = false;
    renderJaeLunarCal();
  });
  const lunarCalBox = $('#jaeLunarCal');
  if (lunarCalBox){
    let _lcX = 0, _lcY = 0;
    lunarCalBox.addEventListener('touchstart', e => { const t = e.touches[0]; _lcX = t.clientX; _lcY = t.clientY; }, { passive: true });
    lunarCalBox.addEventListener('touchend', e => {
      const t = e.changedTouches[0], dx = t.clientX - _lcX, dy = t.clientY - _lcY;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) moveJaeLunarMonth(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  if ($('#jaeLunarPrev')) $('#jaeLunarPrev').addEventListener('click', () => moveJaeLunarMonth(-1));
  if ($('#jaeLunarNext')) $('#jaeLunarNext').addEventListener('click', () => moveJaeLunarMonth(1));
  const jaeAutoChk = $('#jaeAutoChk'), jaeAutoBubble = $('#jaeAutoBubble');
  const jaeAutoYes = $('#jaeAutoYes'), jaeAutoNo = $('#jaeAutoNo');
  let jaeAutoPending = false;
  const hideJaeAutoBubble = ()=>{ jaeAutoPending = false; if (jaeAutoBubble) jaeAutoBubble.hidden = true; };
  const cancelJaeAutoConfirm = ()=>{ if (jaeAutoChk) jaeAutoChk.checked = false; hideJaeAutoBubble(); };
  window.cancelJaeAutoConfirm = cancelJaeAutoConfirm;
  if (jaeAutoChk) jaeAutoChk.addEventListener('change', ()=>{
    const on = !!jaeAutoChk.checked;
    if (on && !jaeAutoRemoveOn()){
      jaeAutoPending = true;
      if (jaeAutoBubble) jaeAutoBubble.hidden = false;
      return;
    }
    hideJaeAutoBubble();
    setJaeAutoRemove(on);
    if (on){ setJaeAutoRemoveAt(todayKey()); applyJaeAutoRemove(); renderJaeTab(); }
    else { clearJaeAutoRemoveAt(); renderJaeTab(); }
  });
  if (jaeAutoYes) jaeAutoYes.addEventListener('click', ()=>{
    if (!jaeAutoPending) return;
    if (jaeAutoChk) jaeAutoChk.checked = true;
    hideJaeAutoBubble();
    setJaeAutoRemove(true);
    setJaeAutoRemoveAt(todayKey());
    applyJaeAutoRemove();
    renderJaeTab();
  });
  if (jaeAutoNo) jaeAutoNo.addEventListener('click', cancelJaeAutoConfirm);
  document.addEventListener('click', e=>{
    if (!jaeAutoPending || !jaeAutoBubble || jaeAutoBubble.hidden) return;
    if (e.target && e.target.closest && e.target.closest('.jae-auto-wrap')) return;
    cancelJaeAutoConfirm();
  });
  if ($('#jaeTypeBtn')) $('#jaeTypeBtn').addEventListener('click', ()=>{
    const b = $('#jaeTypeBubble'); if (b) b.hidden = true;
  });
  const moreToggle = $('#jaeMoreToggle'), moreBox = $('#jaeMoreBox');
  if (moreToggle && moreBox) moreToggle.addEventListener('click', ()=>{
    const open = moreBox.hidden;
    moreBox.hidden = !open;
    moreToggle.setAttribute('aria-expanded', String(open));
    syncJaeMoreToggleLabel();
  });
  if ($('#jaeStyleSelect')) $('#jaeStyleSelect').addEventListener('change', syncJaeFormLabels);
  const shBg = $('#jaeStyleHelpBg'), shT = $('#jaeFieldHelpTitle'), shB = $('#jaeFieldHelpBody');
  const openJaeFieldHelp = (title, html) => {
    if (!shBg) return;
    if (shT) shT.textContent = title;
    if (shB) shB.innerHTML = html;
    shBg.hidden = false;
  };
  if ($('#jaeStyleHelpBtn')) $('#jaeStyleHelpBtn').addEventListener('click', ()=>{
    openJaeFieldHelp('위패 표기법 안내',
      '<strong>· 절 정식 (기본)</strong><br>우리나라 사찰 예법 그대로 한자 호칭(후인·유인, 伏爲·記付, 행효자·행효녀)을 함께 적어 정갈하게 모십니다.<br><br><strong>· 쉬운 한글</strong><br>한자 호칭이 낯선 분을 위해 위패에도 쉬운 한글로만 깔끔하게 적어 올립니다. (예: 아버지 홍길동 영가 / 아들 홍길동 삼가 올림)');
  });
  if ($('#jaeBonHelpBtn')) $('#jaeBonHelpBtn').addEventListener('click', ()=>{
    openJaeFieldHelp('성별 · 본관 안내',
      '<strong>· 성별 (后人·孺人)</strong><br>절 정식 위패에서 남자분 성함 앞에는 <strong>后人(후인)</strong>, 여자분 앞에는 <strong>孺人(유인)</strong>을 붙입니다. 관계를 고르시면 자동으로 맞춰 드려요.<br><br><strong>· 본관</strong><br>김해 김씨, 경주 이씨처럼 시조의 고향인 본관(예: 김해)을 적는 칸입니다. 모르시면 비워 두셔도 됩니다.');
  });
  if ($('#jaeOfferHelpBtn')) $('#jaeOfferHelpBtn').addEventListener('click', ()=>{
    openJaeFieldHelp('모시는 이 · 올리는 방식 안내',
      '<strong>· 모시는 이</strong><br>위패 아래쪽에 재를 올리는 분의 이름이나 호칭을 적습니다. (예: 홍길동)<br><br><strong>· 伏爲(복위) · 記付(기부)</strong><br>부모님·조부모님·남편 등 <strong>윗분</strong>을 모실 때는 삼가 아뢴다는 뜻의 <strong>伏爲(복위)</strong>를, 아내·동생·자녀 등 <strong>아랫분</strong>을 추모할 때는 <strong>記付(기부)</strong>를 적습니다.');
  });
  if ($('#jaeStyleHelpClose') && shBg) $('#jaeStyleHelpClose').addEventListener('click', ()=>{ shBg.hidden = true; });
  if (shBg) shBg.addEventListener('click', e=>{ if (e.target === shBg) shBg.hidden = true; });
  const formBox = $('#jaeFormBox'), focusTip = $('#jaeFocusTip');
  const getJaeFocusTipMsg = (id) => {
    const isPlain = ($('#jaeStyleSelect')?.value || 'temple') === 'plain';
    const isJoint = formJaeType === 'joint', isPet = formJaeType === 'pet';
    if (id === 'jaeDateInput'){
      if (!formJaeType) return '';
      if (formJaeType === '49') return '돌아가신 날을 골라 주세요 · 막재(49일째)까지 모신 뒤 회향합니다';
      if (formJaeType === '100') return '돌아가신 날을 골라 주세요 · 100일째까지 모신 뒤 회향합니다';
      if (formJaeType === 'chilil') return '모실 날을 골라 주세요 (비우시면 오늘) · 그날부터 7일간 모신 뒤 다음 날 회향합니다';
      if (formJaeType === 'gijesa') return '모실 기일을 골라 주세요 (비우시면 오늘) · 당일 하루 모신 뒤 다음 날 회향합니다';
      return '기도일을 골라 주세요 (비우시면 오늘) · 당일 하루 모신 뒤 다음 날 회향합니다';
    }
    if (id === 'jaeRelSelect') return '모시는 분과의 관계를 골라 주세요';
    if (id === 'jaeNameInput'){
      if (isJoint) return '집안이나 모실 조상님을 적어 주세요';
      if (isPet) return '아기 또는 반려동물 이름을 적어 주세요';
      return '성함이나 법명을 적어 주세요 (두 분은 쉼표 구분)';
    }
    if (id === 'jaeStyleSelect') return '절 정식(한자)과 쉬운 한글 중 고르세요';
    if (id === 'jaeGenderSelect') return '성별에 따라 후인·유인이 자동으로 붙습니다';
    if (id === 'jaeBonInput') return '시조의 고향(예: 김해)을 적는 칸입니다 (선택)';
    if (id === 'jaeOfferInput') return '재를 올리는 분 성함 (예: 홍길동)';
    if (id === 'jaeRoleSelect') return isPlain ? '윗분은 삼가 올림, 아랫분 추모는 추모하며 적음' : '윗분은 伏爲(복위), 아랫분 추모는 記付(기부)';
    if (id === 'jaeWishInput') return '부처님 전에 올릴 짧은 발원을 적어 주세요 (선택)';
    return '';
  };
  const positionJaeFocusTip = (el) => {
    if (!formBox || !focusTip || !el || focusTip.hidden) return;
    focusTip.style.left = '8px';
    focusTip.style.top = '0px';
    const boxRect = formBox.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const tipW = focusTip.offsetWidth || 180;
    const tipH = focusTip.offsetHeight || 28;
    const rawLeft = (elRect.left - boxRect.left) + (elRect.width / 2) - (tipW / 2);
    const left = Math.max(8, Math.min(boxRect.width - tipW - 8, rawLeft));
    const top = Math.max(-tipH - 6, (elRect.top - boxRect.top) - tipH - 7);
    const arrowX = Math.max(14, Math.min(tipW - 14, (elRect.left - boxRect.left) + (elRect.width / 2) - left));
    focusTip.style.left = `${left.toFixed(1)}px`;
    focusTip.style.top = `${top.toFixed(1)}px`;
    focusTip.style.setProperty('--tip-x', `${arrowX.toFixed(1)}px`);
  };
  let jaeFocusRealignTimer = null;
  const showJaeFocusTip = (el) => {
    if (!formBox || !focusTip || !el) return;
    if (el.id === 'jaeDateInput' && getJaeDateValue()){ focusTip.hidden = true; return; }
    const msg = getJaeFocusTipMsg(el.id);
    if (!msg){ focusTip.hidden = true; return; }
    if ($('#jaeTypeBubble')) $('#jaeTypeBubble').hidden = true;
    focusTip.dataset.for = el.id || '';
    focusTip.textContent = msg;
    focusTip.hidden = false;
    positionJaeFocusTip(el);
    requestAnimationFrame(() => { if (document.activeElement === el) positionJaeFocusTip(el); });
    if (jaeFocusRealignTimer) clearTimeout(jaeFocusRealignTimer);
    jaeFocusRealignTimer = setTimeout(() => { if (document.activeElement === el) positionJaeFocusTip(el); }, 200);
  };
  let jaeDateInfoTimer = null;
  const hideJaeFocusTip = (force) => {
    if (!force && focusTip && focusTip.dataset.for === 'jaeDateInfo') return;
    if (jaeFocusRealignTimer) clearTimeout(jaeFocusRealignTimer);
    if (jaeDateInfoTimer) clearTimeout(jaeDateInfoTimer);
    if (focusTip) focusTip.hidden = true;
  };
  const jaeDateInfoMsg = () => {
    if (!formJaeType) return '';
    let d = getJaeDateValue();
    if (!d) return '';
    if (jaeCalMode === 'lunar'){
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
      if (!m) return '';
      d = lunarToSolar(+m[1], +m[2], +m[3], !!($('#jaeLeapChk') && $('#jaeLeapChk').checked));
      if (!d) return '';
    }
    const fmt = k => { const x = parseKey(k); return `${x.getMonth()+1}월 ${x.getDate()}일`; };
    if (formJaeType === '49' || formJaeType === '100'){
      const total = formJaeType === '49' ? 49 : 100;
      const nth = Math.round((parseKey(todayKey()) - parseKey(d)) / 86400000) + 1;
      const last = addJaeDaysKey(d, total - 1);
      const name = formJaeType === '49' ? '막재(49일째)' : '백일째';
      if (nth < 1) return '돌아가신 날은 오늘 이후로 고를 수 없습니다. 오늘 이전 날짜로 골라 주세요.';
      if (nth > total) return `돌아가신 지 오늘로 ${nth}일째라 ${name}가 이미 지났습니다. ${name}가 남은 날로 골라 주세요.`;
      if (nth === total) return `돌아가신 지 오늘로 ${nth}일째입니다. 오늘이 ${name}이며, 내일 회향합니다.`;
      return `돌아가신 지 오늘로 ${nth}일째입니다. ${name}는 ${fmt(last)}이며, 다음 날 회향합니다.`;
    }
    const span = formJaeType === 'chilil' ? '그날부터 7일간 모시고 다음 날 회향합니다.' : '그날 하루 모시고 다음 날 회향합니다.';
    if (d === todayKey()) return formJaeType === 'chilil' ? '오늘부터 바로 모십니다. 7일간 모시고 다음 날 회향합니다.' : '오늘부터 바로 모십니다. 오늘 하루 모시고 내일 회향합니다.';
    if (d > todayKey()) return `선택하신 ${fmt(d)}부터 모십니다. ${span}`;
    if (d < todayKey()) return '오늘 이전 날짜는 고를 수 없습니다. 오늘이나 이후 날짜로 골라 주세요.';
    return '';
  };
  const showJaeDateInfo = () => {
    const msg = jaeDateInfoMsg();
    if (!msg || !focusTip || !formBox) return;
    const el = jaeCalMode === 'lunar' ? $('#jaeLunarPickRow') : $('#jaeDateInput');
    if (!el) return;
    if ($('#jaeTypeBubble')) $('#jaeTypeBubble').hidden = true;
    focusTip.dataset.for = 'jaeDateInfo';
    focusTip.textContent = msg;
    focusTip.hidden = false;
    positionJaeFocusTip(el);
    requestAnimationFrame(() => positionJaeFocusTip(el));
    if (jaeDateInfoTimer) clearTimeout(jaeDateInfoTimer);
    clearTimeout(window._jaeDateInfoBubbleTimer); window._jaeDateInfoTimer = jaeDateInfoTimer = setTimeout(() => hideJaeFocusTip(true), 10000);
  };
  window._positionJaeFocusTip = positionJaeFocusTip;
  ['jaeDateInput','jaeLunarYearSel','jaeLunarMonthSel','jaeLunarDaySel','jaeLeapChk'].forEach(fid => {
    const fel = $('#' + fid);
    if (fel) fel.addEventListener('change', showJaeDateInfo);
  });
  ['jaeDateInput','jaeRelSelect','jaeNameInput','jaeStyleSelect','jaeGenderSelect','jaeBonInput','jaeOfferInput','jaeRoleSelect','jaeWishInput'].forEach(fid => {
    const fel = $('#' + fid);
    if (!fel) return;
    fel.addEventListener('focus', () => showJaeFocusTip(fel));
    fel.addEventListener('blur', hideJaeFocusTip);
  });
  const saveBtn = $('#jaeSaveBtn');
  const resetJaeForm = (keepType) => {
    jaeEditingId = '';
    if (saveBtn) saveBtn.textContent = '영가 모시기';
    if ($('#jaeClearBtn')) $('#jaeClearBtn').textContent = '입력 비우기';
    if (!keepType) formJaeType = '';
    if ($('#jaeStyleSelect')) $('#jaeStyleSelect').value = 'temple';
    if ($('#jaeRelSelect')) $('#jaeRelSelect').value = '';
    if ($('#jaeGenderSelect')) $('#jaeGenderSelect').value = 'auto';
    if ($('#jaeBonInput')) $('#jaeBonInput').value = '';
    if ($('#jaeNameInput')) $('#jaeNameInput').value = '';
    if ($('#jaeOfferInput')) $('#jaeOfferInput').value = '';
    if ($('#jaeRoleSelect')) $('#jaeRoleSelect').value = 'auto';
    if ($('#jaeDateInput')) $('#jaeDateInput').value = '';
    if ($('#jaeDateInput')){ $('#jaeDateInput').removeAttribute('max'); $('#jaeDateInput').removeAttribute('min'); }
    if ($('#jaeWishInput')) $('#jaeWishInput').value = '';
    if (moreBox) moreBox.hidden = true;
    if (moreToggle) moreToggle.setAttribute('aria-expanded', 'false');
    jaeCalMode = 'solar';
    hideJaeDateEmptyConfirm();
    resetJaeLunarPick();
    hideJaeFocusTip(true);
    if ($('#jaeLongConfirm')) $('#jaeLongConfirm').hidden = true;
    syncJaeFormLabels();
  };
  const focusJaeDateField = () => {
    if (jaeCalMode === 'lunar'){
      const ms = $('#jaeLunarMonthSel'), ds = $('#jaeLunarDaySel');
      if (ms && !ms.value){ ms.focus(); return; }
      if (ds && !ds.value){ ds.focus(); return; }
      if (ms) ms.focus();
      return;
    }
    if ($('#jaeDateInput')) $('#jaeDateInput').focus();
  };
  window.cancelJaeEdit = () => { resetJaeForm(); };
  window.startJaeEdit = (id) => {
    const item = (loadJaeList().items || []).find(x => x.id === id);
    if (!item) return;
    jaeEditingId = id;
    formJaeType = item.type || '49';
    jaeCalMode = 'solar';
    if ($('#jaeStyleSelect')) $('#jaeStyleSelect').value = item.style || 'temple';
    if ($('#jaeRelSelect')) $('#jaeRelSelect').value = item.rel === '친지·인연' ? '친지' : (item.rel || '');
    if ($('#jaeGenderSelect')) $('#jaeGenderSelect').value = item.gender || 'auto';
    if ($('#jaeBonInput')) $('#jaeBonInput').value = item.bon || '';
    if ($('#jaeNameInput')) $('#jaeNameInput').value = item.name || '';
    if ($('#jaeOfferInput')) $('#jaeOfferInput').value = item.offer || '';
    if ($('#jaeRoleSelect')) $('#jaeRoleSelect').value = item.role || 'auto';
    if ($('#jaeDateInput')) $('#jaeDateInput').value = item.date || '';
    if ($('#jaeWishInput')) $('#jaeWishInput').value = item.wish || '';
    if (moreBox) moreBox.hidden = !(item.bon || item.offer);
    if (saveBtn) saveBtn.textContent = '수정 저장';
    if ($('#jaeClearBtn')) $('#jaeClearBtn').textContent = '수정 취소';
    jaeManageMode = false; renderJaeTab(); if (window._showJaeForm) window._showJaeForm();
    syncJaeFormLabels();
    const formEl = $('#jaeNameInput');
    if (formEl){ formEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(()=>formEl.focus(), 350); }
    toast('위패 내용을 불러왔습니다. 고치신 뒤 수정 저장을 눌러 주세요 🙏');
  };
  let _jaeLastCommitAt = 0, _jaeLastCommitSig = '';
  const commitJaeForm = (opts = {}) => {
    if (!formJaeType){
      if (window._showJaeTypeBubble) window._showJaeTypeBubble('먼저 재를 선택해 주세요 🙏');
      return;
    }
    const isJoint = formJaeType === 'joint', isPet = formJaeType === 'pet';
    const needDate = formJaeType === '49' || formJaeType === '100';
    const styleVal = isPet ? 'temple' : ($('#jaeStyleSelect')?.value || 'temple');
    const relVal = (isJoint || isPet) ? '' : ($('#jaeRelSelect')?.value || '').trim();
    const genderVal = (isJoint || isPet || styleVal === 'plain') ? 'auto' : ($('#jaeGenderSelect')?.value || '').trim();
    const bonVal = (isPet || isJoint) ? '' : ($('#jaeBonInput')?.value || '').trim().slice(0, 10);
    const nameVal = ($('#jaeNameInput')?.value || '').trim().slice(0, 28);
    const offerVal = isPet ? '' : ($('#jaeOfferInput')?.value || '').trim().slice(0, 20);
    const roleVal = isPet ? 'auto' : ($('#jaeRoleSelect')?.value || 'auto').trim();
    const dateVal = getJaeDateValue();
    if (jaeCalMode === 'lunar' && !dateVal && (($('#jaeLunarMonthSel')?.value || '') || ($('#jaeLunarDaySel')?.value || ''))){
      toast('음력 월과 일을 모두 골라 주세요 🙏');
      focusJaeDateField();
      return;
    }
    const wishVal = ($('#jaeWishInput')?.value || '').trim().slice(0, 80);
    let jaeCalVal = 'solar', jaeLunarTxt = '', jaeFinalDate = dateVal;
    if (dateVal && jaeCalMode === 'lunar'){
      const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateVal);
      if (!dm){
        toast('음력 날짜를 다시 골라 주세요 🙏');
        focusJaeDateField();
        return;
      }
      const ly = +dm[1], lm = +dm[2], ld = +dm[3];
      const isLeap = !!($('#jaeLeapChk') && $('#jaeLeapChk').checked);
      const conv = lunarToSolar(ly, lm, ld, isLeap);
      if (!conv){
        toast(`음력 ${ly}년 ${lm}월 ${ld}일${isLeap ? ' (윤달)' : ''}을 양력으로 바꾸지 못했어요. 날짜${isLeap ? '와 윤달' : ''}을 다시 확인해 주세요 🙏`);
        focusJaeDateField();
        return;
      }
      jaeFinalDate = conv;
      jaeCalVal = 'lunar';
      jaeLunarTxt = `${isLeap ? '윤음' : '음'} ${pad(lm)}/${pad(ld)}`;
      if (needDate && jaeFinalDate > todayKey()){
        toast('돌아가신 날은 오늘 이전 날짜로 선택해 주세요 🙏');
        focusJaeDateField();
        return;
      }
    }
    if (!dateVal && opts.todayConfirmed){
      jaeFinalDate = todayKey();
      jaeCalVal = 'solar';
      jaeLunarTxt = '';
    }
    if (needDate && jaeFinalDate > todayKey()){
      toast('돌아가신 날은 오늘 이전 날짜로 선택해 주세요 🙏');
      focusJaeDateField();
      return;
    }
    if (needDate && jaeFinalDate && jaeFinalDate < addJaeDaysKey(todayKey(), formJaeType === '49' ? -48 : -99)){
      toast(formJaeType === '49' ? '49재는 막재가 남은 날까지만 고를 수 있어요 🙏' : '백일재는 백일째가 남은 날까지만 고를 수 있어요 🙏');
      focusJaeDateField();
      return;
    }
    const _editingItem = jaeEditingId ? (loadJaeList().items || []).find(x => x.id === jaeEditingId) : null;
    const _sameDate = !!(_editingItem && jaeFinalDate && _editingItem.date === jaeFinalDate && _editingItem.type === formJaeType);
    if (!needDate && jaeFinalDate && jaeFinalDate > addJaeDaysKey(todayKey(), 365 * 5)){
      toast('모실 날은 5년 안의 날짜로 선택해 주세요 🙏');
      focusJaeDateField();
      return;
    }
    if (!needDate && jaeFinalDate && jaeFinalDate < todayKey() && !_sameDate){
      toast('모실 날은 오늘 이후 날짜로 선택해 주세요 🙏');
      focusJaeDateField();
      return;
    }
    if (!isJoint && !nameVal){
      toast(isPet ? '아기 또는 반려동물 이름을 입력해 주세요 🙏' : '영가 성함(또는 법명)을 입력해 주세요 🙏');
      if ($('#jaeNameInput')) $('#jaeNameInput').focus();
      return;
    }
    if (!dateVal && !opts.todayConfirmed){
      showJaeDateEmptyConfirm();
      return;
    }
    if (needDate && !opts.longConfirmed){
      const total = formJaeType === '49' ? 49 : 100;
      const nth = Math.round((parseKey(todayKey()) - parseKey(jaeFinalDate)) / 86400000) + 1;
      const last = addJaeDaysKey(jaeFinalDate, total - 1);
      const lx = parseKey(last);
      const label = formJaeType === '49' ? '49재' : '백일재';
      const lastName = formJaeType === '49' ? '막재(49일째)' : '백일째';
      const txt = $('#jaeLongConfirmText'), box = $('#jaeLongConfirm');
      if (txt && box){
        txt.innerHTML = `${label}로 모시겠습니다.<br>돌아가신 지 오늘로 ${nth}일째이며, ${lastName}는 ${lx.getMonth()+1}월 ${lx.getDate()}일입니다.<br>이렇게 모시겠습니까?`;
        hideJaeDateEmptyConfirm();
        box.hidden = false;
        return;
      }
    }
    const sig = [formJaeType, nameVal, jaeFinalDate, wishVal].join('|');
    if (sig === _jaeLastCommitSig && Date.now() - _jaeLastCommitAt < 3000) return;
    const jaeDateLunar = jaeLunarTxt || (jaeFinalDate ? ((solarToLunar(jaeFinalDate) || {}).label || '') : '');
    const st = loadJaeList();
    const editing = jaeEditingId ? (st.items || []).find(x => x.id === jaeEditingId) : null;
    const id = editing ? editing.id : 'j' + Date.now() + Math.random().toString(36).slice(2, 7);
    const items = (st.items || []).slice();
    const newItem = { id, type: formJaeType, style: styleVal, rel: relVal, gender: genderVal, bon: bonVal, name: nameVal, offer: offerVal, role: roleVal, date: jaeFinalDate, wish: wishVal, createdAt: editing ? (editing.createdAt || todayKey()) : todayKey() };
    if (editing){ const ix = items.findIndex(x => x.id === id); if (ix >= 0) items[ix] = newItem; else items.push(newItem); }
    else items.push(newItem);
    newItem.cal = jaeCalVal;
    newItem.lunarText = jaeDateLunar;
    const keepActiveId = getJaeStatus(newItem) === 'active' ? id : (items.find(x => x.id === st.activeId && getJaeStatus(x) === 'active')?.id || items.find(x => getJaeStatus(x) === 'active')?.id || st.activeId || id);
    if (!saveJaeList({ activeId: keepActiveId, items })){
      toast('저장되지 않았습니다. 저장 공간을 비운 뒤 다시 모셔 주세요 🙏');
      return;
    }
    _jaeLastCommitAt = Date.now(); _jaeLastCommitSig = sig;
    try { localStorage.removeItem('shimteo.draft.v1.jae_wish'); } catch(e){}
    resetJaeForm();
    jaeFinishedViewId = '';
    renderJaeTab();
    if (window._hideJaeForm) window._hideJaeForm();
    if (window._jaeScrollToMenu) window._jaeScrollToMenu();
    syncJaeReminder(newItem);
    toast(getJaeStatus(newItem) === 'upcoming'
      ? `${prettyDate(jaeFinalDate)}부터 모시겠습니다. 예정된 날이 되면 위패가 이 자리에 모셔집니다 🙏`
      : (editing ? '위패 내용을 고쳤습니다 🙏' : '아미타부처님 전에 영가님을 모셨습니다 🙏'));
  };
  let _jaeTgP = null;
  const loadJaeTg = () => (_jaeTgP || (_jaeTgP = import('./typo-guard.js?v=261231-1334a').catch(()=>{ _jaeTgP = null; return null; })));
  if (saveBtn) saveBtn.addEventListener('click', async ()=>{
    const wEl = $('#jaeWishInput');
    const wVal = (wEl?.value || '').trim().slice(0, 80);
    if (wVal){
      try {
        const tg = await loadJaeTg();
        if (tg && tg.confirmIfNeeded){
          const fixed = await tg.confirmIfNeeded(wVal, { label: '추모 발원을' });
          if (fixed === null) return;
          if (wEl) wEl.value = fixed.trim().slice(0, 80);
        }
      } catch(e){}
    }
    commitJaeForm();
  });
  jaeDayTimerStart = () => {
    if (jaeDayTimer) return;
    jaeDayTimer = setInterval(() => {
      const nowKey = keyOf();
      if (nowKey !== todayKey()){
        setTodayKey(nowKey);
        hideJaeDateEmptyConfirm(); hideJaeLongConfirm();
        if (typeof renderJaeTab === 'function') renderJaeTab();
      }
    }, 30000);
  };
  jaeDayTimerStart();
  if ($('#jaeDateEmptyPick')) $('#jaeDateEmptyPick').addEventListener('click', ()=>{
    hideJaeDateEmptyConfirm();
    focusJaeDateField();
  });
  if ($('#jaeDateEmptyToday')) $('#jaeDateEmptyToday').addEventListener('click', ()=>{
    hideJaeDateEmptyConfirm();
    commitJaeForm({ todayConfirmed: true });
  });
  if ($('#jaeLongNo')) $('#jaeLongNo').addEventListener('click', ()=>{ if ($('#jaeLongConfirm')) $('#jaeLongConfirm').hidden = true; });
  if ($('#jaeLongYes')) $('#jaeLongYes').addEventListener('click', ()=>{ if ($('#jaeLongConfirm')) $('#jaeLongConfirm').hidden = true; commitJaeForm({ longConfirmed: true, todayConfirmed: true }); });
  const clearBtn = $('#jaeClearBtn');
  if (clearBtn) clearBtn.addEventListener('click', ()=>{
    resetJaeForm(true);
    if ($('#jaeWishInput')) $('#jaeWishInput').value = '';
    syncJaeFormLabels();
    toast('입력 칸을 비웠습니다');
  });
})();

  const jaeModalIds = ['jaeTypePickerBg','jaeStyleHelpBg','jaeDelConfirmBg','jaeManualBg'];
  return {
    open(){
      jaeOpen = true;
      jaeScrollTipShown = false;
      startJaeOfferingTimer();
      if (jaeDayTimerStart) jaeDayTimerStart();
      renderJaeTab();
      ctx.syncSmartNotifyHint();
      try { import('./typo-guard.js?v=261231-1334a').then(tg => { if (tg && tg.attachDraftCounter) tg.attachDraftCounter($('#jaeWishInput'), { key: 'jae_wish', max: 80, chips: ['아미타부처님 품 안에서 평안히 극락왕생하시옵소서', '삼가 고인의 명복을 빕니다'] }); }).catch(()=>{}); } catch(e){}
    },
    close(){
      jaeOpen = false;
      stopJaeOfferingTimer();
      if (jaeDayTimer){ clearInterval(jaeDayTimer); jaeDayTimer = null; }
      if (typeof window.fadeOutJaeRitual === 'function') window.fadeOutJaeRitual(5);
      if (jaeBubbleTimer) clearTimeout(jaeBubbleTimer);
      jaeModalIds.forEach(id => { const el = document.getElementById(id); if (el) el.hidden = true; });
    },
    isOpen(){ return jaeOpen; },
    refresh(){ if (jaeOpen) renderJaeTab(); ctx.syncSmartNotifyHint(); }
  };
}
