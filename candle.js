/* ============================================================
   소원촛불 — 전용 페이지 모듈 (candle.js)
   · index.html 공통 로더 표가 열 때만 import('./candle.js?v=...') 함 (평소 0KB)
   · 연결 약속: mountCandle(panelEl, ctx) -> { open, close, isOpen }
   · ctx: toast, showTab, getToday, addDaysStr, candleStore.load/save
   · 촛불 기록 저장소(shimteo.candle.v1)는 달력·통계도 읽으므로 본채가 소유함
   · 재 페이지와 공유하는 candle-stage/candle-head/bg-scene, 사시마지 공통 CSS·처리는 본채에 남음
   ============================================================ */
const CANDLE_CSS = `  #candleStage::before{content:"";position:absolute;inset:300px 0 0;z-index:0;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='88' height='88' viewBox='0 0 88 88'%3E%3Cg fill='none' stroke='%23FFD684' stroke-opacity='.075' stroke-width='.9'%3E%3Ccircle cx='44' cy='44' r='34'/%3E%3Ccircle cx='44' cy='44' r='22'/%3E%3Ccircle cx='44' cy='44' r='7'/%3E%3Cpath d='M44 10 C49 23 49 31 44 37 C39 31 39 23 44 10ZM44 78 C49 65 49 57 44 51 C39 57 39 65 44 78ZM10 44 C23 39 31 39 37 44 C31 49 23 49 10 44ZM78 44 C65 39 57 39 51 44 C57 49 65 49 78 44Z'/%3E%3C/g%3E%3C/svg%3E");background-size:88px 88px}
  #candleStatusText{writing-mode:vertical-rl;max-height:210px;line-height:1.65;letter-spacing:.09em;font-size:12px}
  .candle-arena{position:relative;width:100%;max-width:300px;height:262px;margin:-58px auto 8px;display:flex;align-items:flex-end;justify-content:center;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;outline:none;touch-action:pan-y}
  .candle-arena:focus,.candle-arena:focus-visible,.candle-arena *{-webkit-tap-highlight-color:transparent;outline:none}
  .candle-halo{
    position:absolute;left:50%;top:42%;width:220px;height:220px;margin:-110px 0 0 -110px;border-radius:50%;
    background:radial-gradient(circle, rgba(255,224,132,.48) 0%, rgba(255,176,62,.24) 36%, rgba(242,120,32,.09) 60%, transparent 76%);
    pointer-events:none;opacity:0;transform:scale(.9);transition:opacity .7s ease
  }
  .candle-halo-core{
    position:absolute;left:50%;top:42%;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;
    background:radial-gradient(circle, rgba(255,248,204,.54) 0%, rgba(255,196,86,.22) 48%, transparent 76%);
    pointer-events:none;opacity:0;transform:scale(.88);transition:opacity .5s ease
  }
  .candle-stage.is-lit .candle-halo{opacity:1;animation:candleHaloPulse 3.8s ease-in-out infinite}
  .candle-stage.is-lit .candle-halo-core{opacity:1;animation:candleCoreFlicker 2.3s ease-in-out infinite}
  .candle-stage.is-lit.is-nudged .candle-halo{animation:candleHaloNudge 1.25s cubic-bezier(.22,1,.36,1)}
  .candle-stage.is-lit.is-nudged .candle-halo-core{animation:candleHaloNudge 1.25s cubic-bezier(.22,1,.36,1)}
  .candle-stage.is-lit.is-pressed .candle-lit-flame{animation:candleFlameSquash .72s cubic-bezier(.22,1,.36,1)}
  .candle-stage.is-lit.is-pressed .candle-halo,
  .candle-stage.is-lit.is-pressed .candle-halo-core{animation:candleHaloSquash .72s cubic-bezier(.22,1,.36,1)}
  @keyframes candleFlameSquash{
    0%{transform:scaleY(1) scaleX(1)}
    26%{transform:scaleY(.84) scaleX(1.09) translateY(1px)}
    64%{transform:scaleY(1.05) scaleX(.97)}
    100%{transform:scaleY(1) scaleX(1)}
  }
  @keyframes candleHaloSquash{
    0%{transform:scale(1);opacity:.9}
    26%{transform:scale(.93);opacity:.78}
    64%{transform:scale(1.04);opacity:.96}
    100%{transform:scale(1);opacity:.9}
  }
  @keyframes candleHaloNudge{
    0%{transform:translate(0,0) scale(1);opacity:.9}
    26%{transform:translate(var(--nudge-x1,6px),-2px) scale(1.06);opacity:.96}
    68%{transform:translate(var(--nudge-x2,-1px),0px) scale(.99);opacity:.88}
    100%{transform:translate(0,0) scale(1);opacity:.9}
  }
  @keyframes candleHaloPulse{
    0%,100%{opacity:.82;transform:scale(.94)}
    50%{opacity:1;transform:scale(1.12)}
  }
  @keyframes candleCoreFlicker{
    0%,100%{opacity:.78;transform:scale(.95)}
    40%{opacity:1;transform:scale(1.10)}
    75%{opacity:.86;transform:scale(1.02)}
  }
  .candle-main-svg{position:relative;z-index:1;width:140px;height:210px;overflow:visible;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .sasi-maji--candle{position:absolute;left:calc(50% + 48px);bottom:4px;width:78px;z-index:2}
  .candle-lit-flame{transform-origin:70px 66px;opacity:0;transform:scale(.4);transition:opacity .45s ease,transform .45s ease}
  .candle-stage.is-lit .candle-lit-flame{opacity:1;transform:scale(1);animation:candleFlameDance 2.8s ease-in-out infinite}
  .candle-stage.is-lit.is-nudged .candle-lit-flame{animation:candleFlameNudge 1.25s cubic-bezier(.22,1,.36,1)}
  @keyframes candleFlameNudge{
    0%{transform:rotate(0deg) scaleY(1)}
    26%{transform:rotate(var(--nudge-r1,12deg)) scaleY(1.06) scaleX(.94)}
    68%{transform:rotate(var(--nudge-r2,-2deg)) scaleY(.99)}
    100%{transform:rotate(0deg) scaleY(1)}
  }
  @keyframes candleFlameDance{
    0%,100%{transform:rotate(-2.2deg) scaleY(1) scaleX(1)}
    35%{transform:rotate(2.4deg) scaleY(1.06) scaleX(.96)}
    70%{transform:rotate(-1.2deg) scaleY(.95) scaleX(1.03)}
  }
  .candle-smoke{opacity:0;transform:translateY(0);pointer-events:none;transform-origin:70px 64px}
  .candle-stage:not(.is-lit).is-stub .candle-smoke.is-smoking{animation:candleSmokeRise 3.8s ease-out var(--smoke-count,2) forwards}
  @keyframes candleSmokeRise{
    0%{opacity:0;transform:translateY(4px) scale(.85)}
    25%{opacity:.36;transform:translateY(-6px) scale(1)}
    100%{opacity:0;transform:translateY(-26px) scale(1.25)}
  }
  .match-zone{
    position:relative;margin:2px auto 8px;max-width:290px;height:68px;border-radius:16px;
    background:rgba(255,232,184,.12);border:1px solid rgba(255,214,132,.44);
    box-shadow:0 8px 20px rgba(0,0,0,.35);
    display:flex;align-items:center;justify-content:center;gap:14px;padding:0 14px;
    touch-action:none;overflow:visible
  }
  .match-box{
    width:58px;height:36px;border-radius:5px;flex:0 0 auto;position:relative;
    background:linear-gradient(180deg,#E6A75F,#BA7434);border:1px solid rgba(255,236,184,.65);
    box-shadow:0 4px 10px rgba(0,0,0,.35), inset 0 -8px 0 repeating-linear-gradient(90deg,#5C331A 0 3px,#7A4424 3px 6px)
  }
  .match-box::after{
    content:"佛";position:absolute;inset:4px 6px auto;font-family:var(--serif);font-size:13px;font-weight:700;
    color:#FFF7DE;text-align:center;line-height:1.3
  }
  .match-track{
    position:relative;display:flex;align-items:center;flex:1;min-width:0;height:34px;
    background:linear-gradient(90deg,rgba(255,222,148,.22),rgba(255,222,148,.04));border-radius:999px;padding-left:6px
  }
  .match-track::after{
    content:"→";position:absolute;right:10px;font-size:16px;font-weight:700;color:rgba(255,236,178,.85);pointer-events:none
  }
  .match-stick{
    position:relative;width:108px;height:28px;display:flex;align-items:center;cursor:grab;
    transform-origin:left center;will-change:transform;touch-action:none
  }
  .match-stick:active{cursor:grabbing}
  .match-wood{width:94px;height:6.5px;border-radius:3px;background:linear-gradient(90deg,#F5DCAC,#DFB478);box-shadow:0 2px 6px rgba(0,0,0,.45)}
  .match-head{width:16px;height:12px;border-radius:6px;margin-left:-2px;background:radial-gradient(circle at 35% 35%,#FF7C5A,#C63520);box-shadow:0 0 8px rgba(255,148,92,.45);position:relative}
  .candle-engraved{
    display:inline-block;margin:2px auto 12px;max-width:280px;padding:8px 16px;
    background:linear-gradient(180deg,#FDF9EE,#F4EAD3);color:#2A1F14;
    border:1px solid rgba(212,175,112,.55);border-radius:4px;
    box-shadow:0 4px 12px rgba(0,0,0,.38);font-family:var(--serif);
    font-size:14.5px;font-weight:600;letter-spacing:.02em;line-height:1.5;word-break:break-word
  }
  .match-spark{
    position:absolute;right:-6px;top:-22px;width:24px;height:28px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;
    background:radial-gradient(circle at 50% 62%,#FFF9D6 0%,#FFB84A 52%,rgba(255,112,32,0) 78%);
    opacity:0;transform:scale(.4);pointer-events:none
  }
  .match-stick.igniting .match-spark{opacity:1;transform:scale(1.1);animation:candleFlameDance 1.1s ease-in-out infinite}
  .match-hint{font-size:12px;color:rgba(255,235,190,.78);margin:0 0 10px}
  .candle-week{display:flex;justify-content:center;gap:6px;margin:10px 0 8px;flex-wrap:wrap}
  .candle-day{
    box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
    width:40px;height:44px;padding:4px 2px;margin:0;border-radius:10px;
    background:rgba(255,255,255,.04);border:1px solid rgba(255,226,154,.14);
    font-family:inherit;font-size:10.5px;line-height:1.15;color:rgba(255,243,214,.62);flex:0 0 auto
  }
  .candle-day span:first-child{font-size:14px;line-height:1.1}
  .candle-day.on{color:rgba(255,234,184,.88)}
  .candle-day.today{background:rgba(255,192,88,.18);border-color:rgba(255,204,112,.58);color:#FFE8AE;font-weight:700;box-shadow:0 0 10px rgba(255,192,88,.18)}
  .candle-demo-bar{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:10px}
  .candle-demo-bar button{
    padding:4px 10px;border-radius:999px;border:1px solid rgba(255,226,154,.24);
    background:rgba(255,255,255,.06);color:rgba(255,243,214,.82);font:inherit;font-size:11.5px;cursor:pointer
  }
  .candle-demo-bar button[aria-pressed="true"]{background:rgba(255,192,88,.22);border-color:rgba(255,204,112,.6);color:#FFF5DE;font-weight:600}
  .candle-wish-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:320px;margin:10px auto 0}
  .candle-wish-row input{order:1}
  .candle-wish-row>button#candleWishSave{order:2;flex:0 0 auto}
  .candle-wish-row>.tg-meta{order:3;flex:0 0 100%;width:100%;margin-top:0}
  .candle-wish-row>.tg-chips{order:4;flex:0 0 100%;width:100%;display:flex;flex-wrap:nowrap;gap:4px;justify-content:center;margin-top:2px}
  .candle-wish-row .tg-chip{padding:4px 8px;border-radius:999px;border:1px solid rgba(255,226,154,.30);background:rgba(255,226,154,.10);color:#F5E6C8;font:inherit;font-size:11px;font-weight:500;cursor:pointer;white-space:nowrap;flex:0 0 auto}
  .candle-wish-row[hidden],#candleWishConfirm[hidden]{display:none!important}
  .candle-wish-row input{
    flex:1;min-width:0;padding:8px 11px;border-radius:10px;border:1px solid rgba(255,226,154,.26);
    background:rgba(14,10,6,.55);color:#FFF5DE;font:inherit;font-size:12.5px
  }
  .candle-wish-row input::placeholder{color:rgba(255,243,214,.45)}
  .candle-wish-row>button#candleWishSave{padding:8px 12px;border-radius:10px;border:0;background:rgba(255,192,88,.88);color:#1E1409;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap}
  button.candle-day.is-past-btn{cursor:pointer;font-family:inherit;font-size:10.5px;line-height:1.15;color:inherit;transition:transform .15s ease}
  button.candle-day.is-past-btn:active{transform:scale(.94)}
  .candle-paper-card{
    width:min(310px,100%);border-radius:8px;padding:18px 18px 16px;
    background:linear-gradient(180deg,#FDF9EE 0%,#F3E7CC 100%);color:#2A1F14;
    border:1.5px solid rgba(212,175,112,.7);box-shadow:0 16px 40px rgba(0,0,0,.62);text-align:center
  }
  .candle-paper-date{font-size:12px;color:#7A5E3E;margin-bottom:8px;letter-spacing:.02em}
  .candle-paper-wish{font-family:var(--serif);font-size:16px;font-weight:600;line-height:1.6;color:#22180E;word-break:break-word;margin:0}
  .candle-paper-foot{margin-top:14px;text-align:center}
  .candle-paper-foot button{padding:6px 16px;border-radius:999px;border:1px solid rgba(122,94,62,.35);background:rgba(122,94,62,.1);color:#4A3722;font:inherit;font-size:12px;font-weight:600;cursor:pointer}
  .candle-slider-box{max-width:300px;margin:12px auto 0;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,226,154,.16);text-align:left}
  .candle-slider-head{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:rgba(255,243,214,.78);margin-bottom:6px}
  .candle-slider-box input[type="range"]{width:100%;accent-color:#FFB84A;cursor:pointer}
  #candleStatusText::after{content:'마음쉼터';display:inline-block;margin-top:2em;padding:3px 2px;background:#a63a2e;color:#fff;font-size:10px;line-height:1.25;letter-spacing:.08em;border-radius:2px;writing-mode:vertical-rl}
`;
const CANDLE_HTML = `    <div class="candle-stage" id="candleStage">
      <div class="candle-bg-scene" aria-hidden="true">
        <img src="images/lantern-bg-shakyamuni.jpg" alt="" loading="lazy" decoding="async">
        <div class="candle-bg-veil"></div>
      </div>
      <div class="candle-head">
        <h2>🕯️ 부처님 앞 소원 촛불</h2>
        <span class="candle-streak" id="candleStreakBadge">소원 촛불 0일째</span>
      </div>
      <p class="candle-sub" id="candleStatusText">부처님 전에 촛불을 켜고 간절한 소원을 올려 보세요.</p>

      <div class="candle-arena" id="candleArena">
        <div class="candle-halo" aria-hidden="true"></div>
        <div class="candle-halo-core" aria-hidden="true"></div>
        <svg class="candle-main-svg" id="candleMainSvg" viewBox="0 0 140 210" aria-hidden="true">
          <defs>
            <linearGradient id="cWaxGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#E7D8BE"/>
              <stop offset="48%" stop-color="#FFF7E8"/>
              <stop offset="100%" stop-color="#C8B493"/>
            </linearGradient>
            <radialGradient id="cFlameOut" cx="50%" cy="62%" r="54%">
              <stop offset="0%" stop-color="#FFFBE4"/>
              <stop offset="48%" stop-color="#FFB643"/>
              <stop offset="100%" stop-color="#E85A1E" stop-opacity="0"/>
            </radialGradient>
            <clipPath id="candleBodyClip">
              <path id="candleClipPath" d="M52 78 L88 78 L88 176 Q70 181 52 176 Z"/>
            </clipPath>
          </defs>
          <ellipse cx="70" cy="194" rx="44" ry="8" fill="#5D4728"/>
          <ellipse cx="70" cy="191" rx="38" ry="6" fill="#9E7940"/>
          <rect x="63" y="177" width="14" height="14" rx="3" fill="#8B6834"/>
          <ellipse cx="70" cy="177" rx="22" ry="5" fill="#B58D4C"/>
          <ellipse id="candlePool" cx="70" cy="176" rx="0" ry="0" fill="#F2E4C8" opacity=".88"/>
          <g id="candleBodyGroup">
            <path id="candleBodyPath" d="M52 78 L88 78 L88 176 Q70 181 52 176 Z" fill="url(#cWaxGrad)"/>
            <text id="candleChar" x="70" y="138" text-anchor="middle" font-family="var(--serif)" font-size="25" font-weight="700" fill="#8F3F24" opacity=".76" clip-path="url(#candleBodyClip)">佛</text>
            <ellipse id="candleTopRim" cx="70" cy="78" rx="18" ry="4.5" fill="#EDE0C8"/>
            <path id="candleDrips" d="" fill="#F7ECD6" opacity=".92"/>
            <path id="candleWick" d="M70 78 Q71 71 70 66" stroke="#2D231B" stroke-width="2.4" stroke-linecap="round" fill="none"/>
            <g id="candleSmokePos">
              <g class="candle-smoke" id="candleSmokeGroup">
                <path d="M70 64 Q66 54 71 45 Q75 37 69 29" stroke="rgba(235,226,210,.55)" stroke-width="2" fill="none" stroke-linecap="round"/>
              </g>
            </g>
            <g id="candleFlamePos">
              <g class="candle-lit-flame" id="candleFlameGroup">
                <ellipse cx="70" cy="52" rx="18" ry="26" fill="url(#cFlameOut)"/>
                <path d="M70 30 C77 42 79 52 75 61 C72 66 68 66 65 61 C61 52 63 42 70 30 Z" fill="#FFAA32"/>
                <path d="M70 39 C74 47 75 54 72 60 C70 63 69 63 68 60 C65 54 66 47 70 39 Z" fill="#FFF7CC"/>
              </g>
            </g>
          </g>
        </svg>
        <button type="button" class="sasi-maji sasi-maji--candle" aria-label="사시마지 공양 (오전 10~11시)"><svg class="sasi-maji-steam" viewBox="0 0 42 28" aria-hidden="true"><path d="M12 24 C10 17, 15 12, 12 4"/><path d="M21 25 C24 18, 18 11, 22 3"/><path d="M30 24 C28 17, 33 12, 30 5"/></svg><img src="images/sasi-maji.webp?v=2" alt="사시마지" loading="lazy" decoding="async"></button>
      </div>

      <div id="candleEngravedWish" class="candle-engraved" hidden></div>
      <div id="candleWishConfirm" hidden style="max-width:300px;margin:8px auto 0;padding:10px 12px;border-radius:10px;background:rgba(255,214,132,.14);border:1px solid rgba(255,214,132,.42);font-size:12.5px;color:#FFF5DE;line-height:1.45">
        <div>한 번 올린 소원은 오늘 고칠 수 없어요.<br>이대로 부처님 전에 올릴까요?</div>
        <div style="display:flex;justify-content:center;gap:8px;margin-top:8px">
          <button id="candleWishNo" type="button" style="padding:6px 14px;border-radius:8px;border:1px solid rgba(255,226,154,.35);background:rgba(255,255,255,.08);color:#FFE7B3;font:inherit;font-size:12px;cursor:pointer">아니오</button>
          <button id="candleWishYes" type="button" style="padding:6px 14px;border-radius:8px;border:0;background:rgba(255,192,88,.92);color:#1E1409;font:inherit;font-size:12px;font-weight:700;cursor:pointer">예</button>
        </div>
      </div>
      <div id="matchAreaWrap">
        <div class="match-zone" id="matchZone">
          <div class="match-box" aria-hidden="true"></div>
          <div class="match-track">
            <div class="match-stick" id="matchStick" role="button" tabindex="0" aria-label="성냥을 그어 촛불 켜기">
              <div class="match-wood"></div>
              <div class="match-head"><div class="match-spark"></div></div>
            </div>
          </div>
        </div>
      </div>

      <div class="candle-wish-row" id="candleWishRow">
        <input id="candleWishInput" type="text" maxlength="40" placeholder="부처님께 올릴 간절한 소원 한 줄" aria-label="부처님께 올릴 소원 한 줄">
        <button id="candleWishSave" type="button">소원 올리기</button>
      </div>

      <div class="candle-week" id="candleWeek"></div>
      <p class="privacy-local-note">🔒 올리신 소원과 촛불 기록은 서버로 가지 않고 내 폰에만 저장됩니다.</p>
    </div>
  <div id="candlePastWishBg" class="jae-help-bg" hidden role="dialog" aria-modal="true" aria-labelledby="candlePastDate">
    <div class="candle-paper-card">
      <div class="candle-paper-date" id="candlePastDate"></div>
      <p class="candle-paper-wish" id="candlePastWish"></p>
      <div class="candle-paper-foot"><button id="candlePastClose" type="button">닫기</button></div>
    </div>
  </div>
`;

export function mountCandle(panelEl, ctx) {
  const $ = (s, r = panelEl) => r.querySelector(s);
  const getToday = ctx.getToday;
  const timers = new Set();
  function later(fn, ms) {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
    return t;
  }
  let isOpen = false;

let candleDemoBurn = null;
function candleStreakCount(days){
  let n = 0;
  let cur = days && days[getToday()] ? getToday() : ctx.addDaysStr(getToday(), -1);
  while (days && days[cur]){ n++; cur = ctx.addDaysStr(cur, -1); }
  return n;
}
function playMatchStrikeSound(){
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++){
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45)) * 0.25;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 2600;
    flt.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(flt); flt.connect(gain); gain.connect(ctx.destination);
    src.start();
    later(()=> ctx.close().catch(()=>{}), 350);
  } catch(e){}
}
function paintCandleSvg(burn, isLit){
  const b = Math.max(0, Math.min(1, Number(burn || 0)));
  const ended = b >= 0.96;
  const topY = 78 + Math.round(b * 88); // 78(새 초) -> 166(바닥 몽당초)
  const botY = 176;
  const body = $('#candleBodyPath');
  const clip = $('#candleClipPath');
  const charEl = $('#candleChar');
  const rim = $('#candleTopRim');
  const drips = $('#candleDrips');
  const pool = $('#candlePool');
  const wick = $('#candleWick');
  const flamePos = $('#candleFlamePos');
  const halo = $('.candle-halo');
  const haloCore = $('.candle-halo-core');
  const smokePos = $('#candleSmokePos');
  const smoke = $('#candleSmokeGroup');
  const dBody = `M52 ${topY} L88 ${topY} L88 ${botY} Q70 ${botY + 5} 52 ${botY} Z`;
  if (body) body.setAttribute('d', dBody);
  if (clip) clip.setAttribute('d', dBody);
  if (charEl) charEl.setAttribute('opacity', String(Math.max(0.18, 0.78 - b * 0.52).toFixed(2)));
  if (rim) rim.setAttribute('cy', String(topY));
  const wickH = Math.max(4, Math.round(12 - b * 7));
  const wickTipY = topY - wickH;
  if (wick) wick.setAttribute('d', `M70 ${topY} Q71 ${topY - Math.round(wickH * 0.6)} 70 ${wickTipY}`);
  if (flamePos){
    const fs = Number(Math.max(0.58, 1 - b * 0.34).toFixed(2));
    // 불꽃 밑동(70, 66)이 정확히 심지 끝(70, wickTipY)에 붙도록 기준점 보정
    flamePos.setAttribute('transform', `translate(70, ${wickTipY}) scale(${fs}) translate(-70, -66)`);
  }
  const haloTop = `${Math.round(42 + b * 36)}%`;
  if (halo) halo.style.top = haloTop;
  if (haloCore) haloCore.style.top = haloTop;
  if (smokePos) smokePos.setAttribute('transform', `translate(0, ${wickTipY - 66})`);
  if (pool){
    const prx = b < 0.2 ? 0 : Math.min(26, Math.round(14 + b * 14));
    const pry = b < 0.2 ? 0 : Math.min(5.5, Number((2 + b * 3.5).toFixed(1)));
    pool.setAttribute('rx', String(prx));
    pool.setAttribute('ry', String(pry));
  }
  if (drips){
    if (b < 0.08){
      drips.setAttribute('d', '');
    } else {
      const d1 = Math.min(botY - 3, topY + Math.round(10 + b * 24));
      const d2 = Math.min(botY - 4, topY + Math.round(7 + b * 30));
      const d3 = Math.min(botY - 5, topY + Math.round(6 + b * 18));
      drips.setAttribute('d',
        `M55 ${topY + 1} C53 ${topY + 6} 57 ${d1 - 3} 56 ${d1} C55 ${d1 + 3} 59 ${d1 + 2} 59 ${topY + 2} Z ` +
        `M83 ${topY + 1} C86 ${topY + 8} 81 ${d2 - 4} 83 ${d2} C84 ${d2 + 3} 80 ${d2 + 3} 79 ${topY + 2} Z ` +
        (b > 0.32 ? `M67 ${topY + 2} C66 ${topY + 5} 69 ${d3} 68 ${d3 + 2} C67 ${d3 + 4} 71 ${d3 + 3} 71 ${topY + 2} Z` : '')
      );
    }
  }
  const stage = $('#candleStage');
  if (stage){
    const litNow = !!(isLit && !ended);
    const stubNow = b >= 0.55;
    stage.classList.toggle('is-lit', litNow);
    stage.classList.toggle('is-stub', stubNow);
    if (smoke){
      if (!litNow && stubNow){
        if (!candleSmokePlayed){
          candleSmokePlayed = true;
          smoke.classList.remove('is-smoking');
          void smoke.offsetWidth;
          smoke.style.setProperty('--smoke-count', Math.random() < 0.5 ? '2' : '3');
          smoke.classList.add('is-smoking');
        }
      } else {
        candleSmokePlayed = false;
        smoke.classList.remove('is-smoking');
      }
    }
  }
}
let candleSmokePlayed = false;
function renderCandleTab(){
  const d = ctx.candleStore.load();
  const isLitToday = !!(d.days && d.days[getToday()]);
  const hasPast = Object.keys(d.days || {}).length > 0;
  let burn = 0;
  if (candleDemoBurn !== null){
    burn = candleDemoBurn;
  } else if (isLitToday && d.litAt){
    const hrs = Math.max(0, (Date.now() - d.litAt) / (1000 * 60 * 60));
    burn = Math.min(1, hrs / 6);
  } else if (!isLitToday && hasPast){
    burn = 0.85; // 어제 다 타고 남은 남루한 몽당초
  }
  paintCandleSvg(burn, isLitToday);
  const streak = candleStreakCount(d.days);
  const badge = $('#candleStreakBadge');
  if (badge) badge.textContent = `소원 촛불 ${streak}일째`;
  const st = $('#candleStatusText');
  if (st){
    if (burn >= 0.96){
      st.textContent = '소원 촛불이 바닥까지 다 타서 고요히 꺼졌습니다.';
    } else if (isLitToday){
      st.textContent = burn >= 0.65
        ? '올리신 소원이 촛불과 함께 끝까지 고요히 타오르고 있어요.'
        : '부처님 전에 소원 촛불이 따뜻하게 켜졌습니다.';
    } else if (hasPast){
      st.textContent = '어제 올린 초가 다 탔네요. 새 초를 켜고 오늘의 소원을 올려 보세요.';
    } else {
      st.textContent = '부처님 전에 촛불을 켜고 간절한 소원을 올려 보세요.';
    }
  }
  const matchWrap = $('#matchAreaWrap');
  if (matchWrap) matchWrap.hidden = isLitToday;
  const wishIn = $('#candleWishInput');
  const wishRow = $('#candleWishRow');
  const wishConf = $('#candleWishConfirm');
  const todayWish = ((d.wishes && d.wishes[getToday()]) || ((d.wish && (!d.wishDate || d.wishDate === getToday())) ? d.wish : '')).trim();
  const lockedToday = !!todayWish;
  if (wishIn && !wishIn.value && lockedToday) wishIn.value = todayWish;
  if (wishRow){ wishRow.hidden = lockedToday; wishRow.style.display = lockedToday ? 'none' : ''; }
  if (wishConf && lockedToday) wishConf.hidden = true;
  const eng = $('#candleEngravedWish');
  if (eng){
    eng.hidden = !todayWish;
    eng.textContent = todayWish;
  }
  const wk = $('#candleWeek');
  if (wk){
    const labels = ['6일전','5일전','4일전','3일전','그제','어제','오늘'];
    let html = '';
    for (let i = 6; i >= 0; i--){
      const ymd = ctx.addDaysStr(getToday(), -i);
      const on = !!(d.days && d.days[ymd]);
      const isToday = i === 0;
      const hasPastWish = i > 0 && (on || !!(d.wishes && d.wishes[ymd]));
      if (hasPastWish){
        html += `<button type="button" class="candle-day on is-past-btn" data-past-ymd="${ymd}" title="${ymd} 소원 보기"><span>🕯️</span><span>${labels[6 - i]}</span></button>`;
      } else {
        html += `<div class="candle-day${on ? ' on' : ''}${isToday ? ' today' : ''}"><span>${on ? '🕯️' : '·'}</span><span>${labels[6 - i]}</span></div>`;
      }
    }
    wk.innerHTML = html;
  }
}
let matchBusy = false;
function igniteTodayCandle(){
  if (matchBusy) return;
  matchBusy = true;
  const stick = $('#matchStick');
  playMatchStrikeSound();
  if (stick){
    stick.classList.add('igniting');
    stick.style.transition = 'transform .26s ease-out';
    stick.style.transform = 'translate(-32px, -6px) rotate(-6deg)';
    later(()=>{
      stick.style.transition = 'transform .52s cubic-bezier(.22,1,.36,1)';
      stick.style.transform = 'translate(10px, -118px) rotate(-32deg)';
    }, 240);
  }
  later(()=>{
    const d = ctx.candleStore.load();
    d.days = d.days || {};
    d.days[getToday()] = true;
    d.litAt = Date.now();
    ctx.candleStore.save(d);
    if (stick){
      stick.classList.remove('igniting');
      stick.style.transition = '';
      stick.style.transform = '';
    }
    matchBusy = false;
    renderCandleTab();
    ctx.toast('부처님 전에 소원 촛불을 밝혔습니다 🙏');
  }, 820);
}
function initCandleEvents(){
  const backBtn = $('#candleBackBtn');
  if (backBtn) backBtn.addEventListener('click', ()=>{ ctx.showTab('today'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  const candleArenaEl = $('#candleArena');
  function triggerCandleNudge(dir, power){
    const stg = $('#candleStage');
    if (!stg || !stg.classList.contains('is-lit')) return;
    const p = Math.max(0.85, Math.min(1.4, power || 1));
    const a1 = Math.round(dir * 13 * p);
    const a2 = Math.round(-dir * 2.5);
    stg.style.setProperty('--nudge-r1', a1 + 'deg');
    stg.style.setProperty('--nudge-r2', a2 + 'deg');
    stg.style.setProperty('--nudge-x1', Math.round(a1 * 0.5) + 'px');
    stg.style.setProperty('--nudge-x2', Math.round(a2 * 0.5) + 'px');
    stg.classList.remove('is-pressed', 'is-nudged');
    void stg.offsetWidth;
    stg.classList.add('is-nudged');
    clearTimeout(stg._nudgeTimer);
    stg._nudgeTimer = later(()=> stg.classList.remove('is-nudged'), 1260);
  }
  if (candleArenaEl){
    let sx = 0, swiping = false, lastSwipeAt = 0;
    candleArenaEl.addEventListener('pointerdown', e=>{
      sx = e.clientX; swiping = true;
      if (e.target && e.target.closest && e.target.closest('#candleMainSvg')){
        const stg = $('#candleStage');
        if (stg && stg.classList.contains('is-lit')){
          stg.classList.remove('is-nudged', 'is-pressed');
          void stg.offsetWidth;
          stg.classList.add('is-pressed');
          clearTimeout(stg._nudgeTimer);
          stg._nudgeTimer = later(()=> stg.classList.remove('is-pressed'), 640);
        }
      }
    });
    candleArenaEl.addEventListener('pointermove', e=>{
      if (!swiping) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) >= 16){
        const now = Date.now();
        if (now - lastSwipeAt > 260){
          lastSwipeAt = now;
          triggerCandleNudge(dx > 0 ? 1 : -1, Math.min(1.4, Math.abs(dx) / 26));
        }
        sx = e.clientX;
      }
    });
    const endSwipe = ()=>{ swiping = false; };
    candleArenaEl.addEventListener('pointerup', endSwipe);
    candleArenaEl.addEventListener('pointercancel', endSwipe);
  }
  let _cdTgP = null;
  const loadCdTg = () => (_cdTgP || (_cdTgP = import('./typo-guard.js?v=261231-1334a').catch(()=>{ _cdTgP = null; return null; })));
  const wishBtn = $('#candleWishSave');
  const wishConf = $('#candleWishConfirm');
  const wishRowEl = $('#candleWishRow');
  const engEl = $('#candleEngravedWish');
  if (wishBtn) wishBtn.addEventListener('click', async ()=>{
    let val = ($('#candleWishInput')?.value || '').trim().slice(0, 40);
    if (!val){ ctx.toast('먼저 소원을 적어 주세요'); return; }
    try {
      const tg = await loadCdTg();
      if (tg && tg.confirmIfNeeded){
        const fixed = await tg.confirmIfNeeded(val, { label: '소원 문구를' });
        if (fixed === null) return;
        val = fixed.trim().slice(0, 40);
        const inp = $('#candleWishInput'); if (inp) inp.value = val;
      }
    } catch(e){}
    if (engEl){ engEl.textContent = val; engEl.hidden = false; }
    if (wishRowEl){ wishRowEl.hidden = true; wishRowEl.style.display = 'none'; }
    if (wishConf) wishConf.hidden = false;
  });
  const wishNo = $('#candleWishNo');
  if (wishNo) wishNo.addEventListener('click', ()=>{
    if (wishConf) wishConf.hidden = true;
    if (engEl){ engEl.hidden = true; engEl.textContent = ''; }
    if (wishRowEl){ wishRowEl.hidden = false; wishRowEl.style.display = ''; }
    const inp = $('#candleWishInput'); if (inp) inp.focus();
  });
  const wishYes = $('#candleWishYes');
  if (wishYes) wishYes.addEventListener('click', ()=>{
    const d = ctx.candleStore.load();
    const val = ($('#candleWishInput')?.value || '').trim().slice(0, 40);
    if (!val){ if (wishConf) wishConf.hidden = true; return; }
    d.wish = val;
    try { localStorage.removeItem('shimteo.draft.v1.candle'); } catch(e){}
    d.wishDate = getToday();
    d.wishes = d.wishes || {};
    d.wishes[getToday()] = val;
    ctx.candleStore.save(d);
    if (wishConf) wishConf.hidden = true;
    renderCandleTab();
    ctx.toast('부처님 전에 소원을 올렸습니다 🙏');
  });
  const wkEl = $('#candleWeek'), pastBg = $('#candlePastWishBg');
  const closePastWish = ()=>{ if (pastBg) pastBg.hidden = true; };
  if (wkEl) wkEl.addEventListener('click', e=>{
    const btn = e.target && e.target.closest ? e.target.closest('[data-past-ymd]') : null;
    if (!btn || !pastBg) return;
    const ymd = btn.dataset.pastYmd;
    const d = ctx.candleStore.load();
    const w = (d.wishes && d.wishes[ymd]) ? d.wishes[ymd] : '';
    const dtEl = $('#candlePastDate'), wEl = $('#candlePastWish');
    if (dtEl) dtEl.textContent = `${ctx.prettyDateFull(ymd)} · 올린 소원`;
    if (wEl) wEl.textContent = w || '이날은 조용히 소원 촛불만 밝혔어요.';
    pastBg.hidden = false;
  });
  if ($('#candlePastClose')) $('#candlePastClose').addEventListener('click', closePastWish);
  if (pastBg) pastBg.addEventListener('click', e=>{ if (e.target === pastBg) closePastWish(); });
  const stick = $('#matchStick');
  if (stick){
    let sx = 0, sy = 0, dragging = false, moved = false;
    stick.addEventListener('pointerdown', e=>{
      if (matchBusy) return;
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
      stick.setPointerCapture(e.pointerId);
      stick.style.transition = 'none';
    });
    stick.addEventListener('pointermove', e=>{
      if (!dragging || matchBusy) return;
      const dx = Math.max(-18, Math.min(84, e.clientX - sx));
      const dy = Math.max(-90, Math.min(24, e.clientY - sy));
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (dx > 22) stick.classList.add('igniting');
      stick.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.round(dx * -0.18)}deg)`;
    });
    const endDrag = (e)=>{
      if (!dragging) return;
      dragging = false;
      const dx = e.clientX - sx;
      if (!moved || dx > 28){
        igniteTodayCandle();
      } else {
        stick.classList.remove('igniting');
        stick.style.transition = 'transform .25s ease';
        stick.style.transform = '';
      }
    };
    stick.addEventListener('pointerup', endDrag);
    stick.addEventListener('pointercancel', endDrag);
    stick.addEventListener('keydown', e=>{ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); igniteTodayCandle(); } });
  }
}

  if (!document.getElementById('candle-module-style')) {
    const st = document.createElement('style');
    st.id = 'candle-module-style';
    st.textContent = CANDLE_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = CANDLE_HTML;
  initCandleEvents();

  return {
    open() {
      isOpen = true;
      candleSmokePlayed = false;
      renderCandleTab();
      try { import('./typo-guard.js?v=261231-1334a').then(tg => { if (tg && tg.attachDraftCounter) tg.attachDraftCounter($('#candleWishInput'), { key: 'candle', max: 40, chips: ['가족 모두 건강하길', '마음이 평안하길', '오늘도 무탈하길'] }); }).catch(()=>{}); } catch(e){}
    },
    close() {
      isOpen = false;
      timers.forEach(t => clearTimeout(t));
      timers.clear();
      matchBusy = false;
      const pastBg = $('#candlePastWishBg');
      if (pastBg) pastBg.hidden = true;
      const stage = $('#candleStage');
      if (stage) stage.classList.remove('is-nudged', 'is-pressed');
    },
    isOpen: () => isOpen
  };
}
