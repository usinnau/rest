/* bow.js — 절 배우기(절하는 법) 전용 페이지 (열 때만 불러옵니다)
   약속: mountBow(panelEl, ctx) -> { open, close, isOpen, handlePopState }
   본채와 주고받는 값은 없습니다. 영상은 누르기 전에는 받지 않습니다(preload="none"). */
const BOW_CSS = `  .bow-card{box-sizing:border-box;width:100%;max-width:100%;min-width:0;padding:14px 14px 12px;overflow:hidden}
  .bow-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
  .bow-head h2{margin:0;font-family:var(--serif);font-size:clamp(15px,4.2vw,21px);letter-spacing:.01em;white-space:nowrap}
  .bow-controls{flex:0 0 auto;display:flex;gap:3px;flex-wrap:wrap;justify-content:flex-end}
  .bow-pause{flex:0 0 auto;padding:4px 7px;border:1px solid var(--line);border-radius:999px;background:var(--card-2);color:var(--ink-soft);font:inherit;font-size:11px;white-space:nowrap;cursor:pointer}
  .bow-pause[aria-pressed="true"]{background:var(--sage);border-color:var(--sage);color:#fff}
  .bow-modes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;margin:12px 0 10px}
  .bow-modes button{box-sizing:border-box;width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;min-height:42px;padding:7px 1px;line-height:1.3;border:1px solid var(--line);border-radius:13px;background:var(--card-2);color:var(--ink-soft);font:inherit;font-size:clamp(11px,3.3vw,13px);white-space:nowrap;font-weight:600;cursor:pointer}
  .bow-modes button[aria-pressed="true"]{background:var(--sage);border-color:var(--sage);color:#fff}
  .bow-progress{--p:0%;position:absolute;z-index:3;left:9%;right:9%;bottom:0;width:82%;height:20px;margin:0;padding:0;box-sizing:border-box;-webkit-appearance:none;appearance:none;background:transparent;border:0;border-radius:0;box-shadow:none;cursor:pointer;touch-action:none}
  .bow-progress::-webkit-slider-runnable-track{height:6px;border-radius:999px;background:linear-gradient(90deg,var(--sage) var(--p),rgba(76,107,83,.42) var(--p))}
  .bow-progress::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:18px;margin-top:-6px;border:2px solid #fff;border-radius:50%;background:var(--sage);box-shadow:0 1px 5px rgba(0,0,0,.25)}
  .bow-progress::-moz-range-track{height:6px;border-radius:999px;background:rgba(76,107,83,.42)}
  .bow-progress::-moz-range-progress{height:6px;border-radius:999px;background:var(--sage)}
  .bow-progress::-moz-range-thumb{width:16px;height:16px;border:2px solid #fff;border-radius:50%;background:var(--sage);box-shadow:0 1px 5px rgba(0,0,0,.25)}
  .bow-toggle{position:absolute;left:12px;top:12px;z-index:2;width:54px;height:54px;padding:0;border:1px solid rgba(76,107,83,.28);border-radius:50%;background:rgba(255,255,255,.82);color:var(--sage);cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(76,107,83,.18);-webkit-tap-highlight-color:transparent}
  .bow-toggle svg{width:30px;height:30px;fill:currentColor}
  .bow-toggle:focus,.bow-toggle:focus-visible{outline:none}
  .bow-desc{min-height:66px;margin:10px 2px 0;font-size:15px;line-height:1.55;color:var(--ink-soft);text-align:center;word-break:keep-all;overflow-wrap:break-word}
  @media(max-width:380px){.bow-card{padding:12px 12px 11px}.bow-modes{gap:5px}.bow-toggle{left:10px;top:10px;width:50px;height:50px}.bow-toggle svg{width:27px;height:27px}.bow-desc{font-size:14.5px}}
  .bow-desc b{color:var(--ink)}
  #panel-bow-real{min-width:0;max-width:100%}
  .bow-real-stage{position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:pan-y;user-select:none;width:min(88vw,320px);aspect-ratio:3/4;max-height:56dvh;margin:0 auto;border-radius:18px;overflow:hidden;background:var(--card-2)}
  .bow-real-stage:focus,.bow-real-stage:focus-visible{outline:none}
  .bow-zoom-wrap{position:relative;width:100%;height:100%;transform-origin:50% 50%;transition:transform .78s cubic-bezier(.22,.8,.36,1);will-change:transform}
  .bow-real-stage img,.bow-real-stage video{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:center 32%;transition:opacity .42s ease}
  .bow-real-stage video.is-off{opacity:0;pointer-events:none}
  .bow-real-stage video.is-hapjang{filter:brightness(.81) saturate(1.06)}
  .bow-real-stage [hidden]{display:none}
  .bow-progress-row{position:absolute;left:12px;right:12px;bottom:10px;z-index:3;display:flex;align-items:center;gap:8px}
  .bow-progress-row .bow-progress{position:static;flex:1 1 auto;width:auto;margin:0}
  .bow-full-btn{flex:0 0 auto;width:28px;height:28px;padding:0;border:1px solid rgba(255,255,255,.45);border-radius:8px;background:rgba(28,32,29,.42);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .bow-full-btn svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
  .bow-card.is-full{position:fixed;inset:0;z-index:9999;margin:0;border-radius:0;border:0;background-color:#f4efe6;background-image:radial-gradient(circle at 50% 45%,rgba(255,252,245,.55),rgba(232,223,207,.88)),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64' fill='none' stroke='%239a8b72' stroke-width='.6' stroke-opacity='.18'%3E%3Cpath d='M0 32h64M32 0v64M0 0l64 64M64 0L0 64'/%3E%3Ccircle cx='32' cy='32' r='14'/%3E%3Ccircle cx='32' cy='32' r='26'/%3E%3C/svg%3E");background-size:auto,64px 64px;padding:12px 12px calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;overflow:hidden}
  [data-theme="dark"] .bow-card.is-full{background-color:#181a17;background-image:radial-gradient(circle at 50% 45%,rgba(36,40,35,.6),rgba(18,20,18,.94)),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64' fill='none' stroke='%23b8aa90' stroke-width='.6' stroke-opacity='.13'%3E%3Cpath d='M0 32h64M32 0v64M0 0l64 64M64 0L0 64'/%3E%3Ccircle cx='32' cy='32' r='14'/%3E%3Ccircle cx='32' cy='32' r='26'/%3E%3C/svg%3E")}
  .bow-card.is-full .bow-modes{margin-top:0}
  .bow-card.is-full .bow-head,.bow-card.is-full .bow-modes{flex:0 0 auto}
  .bow-card.is-full .bow-real-stage{flex:1 1 0;min-height:0;width:min(100%,calc((100dvh - 215px) * .75));max-width:100%;max-height:100%;height:auto;aspect-ratio:3/4;margin:auto}
  .bow-card.is-full .bow-desc{flex:0 0 auto;margin:0;min-height:54px;max-height:none;font-size:clamp(13.5px,3.8vw,15.5px);line-height:1.52;padding:2px 2px 0;word-break:keep-all}
  @keyframes bowTogglePop{0%{transform:scale(.68);opacity:0}55%{transform:scale(1.13);opacity:1}100%{transform:scale(1);opacity:1}}
  .bow-real-stage .bow-toggle{opacity:0;transform:scale(1.16);pointer-events:none;transition:opacity .32s ease,transform .32s ease;background:rgba(255,255,255,.32);border-color:rgba(255,255,255,.58);color:rgba(255,255,255,.95);box-shadow:0 2px 12px rgba(0,0,0,.18)}
  .bow-real-stage.is-paused .bow-toggle,.bow-real-stage.is-flash .bow-toggle{opacity:1;transform:scale(1);pointer-events:auto;animation:bowTogglePop .38s cubic-bezier(.34,1.56,.64,1) both}
  @keyframes bowPinPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.7)}60%{box-shadow:0 0 0 8px rgba(255,255,255,0)}}
  .bow-pin{position:absolute;z-index:2;display:flex;align-items:center;pointer-events:none;transform:translate(-5px,-50%);transition:opacity .2s ease}
  .bow-pin.is-fading{opacity:0}
  .bow-pin[hidden]{display:none}
  .bow-pin.is-left{flex-direction:row-reverse;transform:translate(calc(-100% + 5px),-50%)}
  .bow-pin.is-up{flex-direction:column-reverse;align-items:flex-start;transform:translate(-5px,calc(-100% + 5px))}
  .bow-pin.is-up.is-left{flex-direction:column-reverse;align-items:flex-end;transform:translate(calc(-100% + 5px),calc(-100% + 5px))}
  .bow-pin.is-up .bow-pin-line{width:1.5px;height:18px;margin:0 4.25px}
  .bow-pin-dot{width:10px;height:10px;border-radius:50%;background:#fff;border:2px solid var(--sage);flex:0 0 auto;animation:bowPinPulse 1.8s ease-out infinite}
  .bow-pin-line{width:14px;height:1.5px;background:rgba(255,255,255,.85);flex:0 0 auto}
  .bow-pin-tag{font-style:normal;font-size:11.5px;font-weight:600;line-height:1.25;color:#fff;background:rgba(28,32,29,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.28);white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.2)}
  .bow-guide-nudge{position:fixed;z-index:90;width:max-content;max-width:min(260px,calc(100vw - 32px));padding:10px 14px;border-radius:12px;background:#364D3B;color:#fff;box-shadow:0 12px 26px -10px rgba(20,30,22,.55);border:1px solid rgba(255,255,255,.16);font-size:12.5px;line-height:1.45;pointer-events:none;opacity:1;transition:opacity .6s ease}
  .bow-guide-nudge.fade{opacity:0}
  .bow-guide-nudge b{display:block;font-weight:600;margin-bottom:2px}
  .bow-guide-nudge span{display:block;font-size:11.5px;opacity:.92}
  .bow-guide-nudge::after{content:"";position:absolute;left:var(--ax,50%);bottom:-5px;width:10px;height:10px;background:#364D3B;transform:translateX(-50%) rotate(45deg)}
  .bow-guide-nudge.below::after{bottom:auto;top:-5px}
  .bow-pause.is-detail{background:#8b6b3b;border-color:#8b6b3b;color:#fff}
  .bow-real-stage.is-holding .bow-pin-tag{position:relative;overflow:hidden;isolation:isolate;background:rgba(24,22,19,.72);border-color:rgba(255,228,175,.6)}
  @keyframes bowHoldBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
  .bow-real-stage.is-holding .bow-pin-tag::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(168,120,46,.95),rgba(130,90,32,.9));transform-origin:left center;animation:bowHoldBar 3.6s linear forwards}
  #panel-bow-real .bow-modes{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
  #panel-bow-real .bow-modes button{min-height:38px;padding:6px 1px;font-size:clamp(11px,3.1vw,12.5px);border-radius:11px}
  .bow-real-stage .bow-progress{bottom:2px;touch-action:none}
  .bow-real-stage .bow-progress::-webkit-slider-runnable-track{background:linear-gradient(90deg,var(--sage) var(--p),rgba(255,255,255,.55) var(--p))}
  .bow-real-stage .bow-progress::-moz-range-track{background:rgba(255,255,255,.55)}
`;
const BOW_HTML = `    <div class="card bow-card">
      <div class="bow-head"><h2>절하는 법</h2><div class="bow-controls"><button class="bow-pause" id="bowRealPinBtn" type="button" aria-pressed="true" aria-label="영상 위 자세 안내 켜기/끄기">자세안내</button><button class="bow-pause" id="bowRealRateBtn" type="button" aria-pressed="false" aria-label="재생 속도 조절">1배속</button><button class="bow-pause" id="bowRealLoopBtn" type="button" aria-pressed="false">연속재생</button></div></div>
      <div class="bow-modes" role="group" aria-label="실사 절 자세 고르기">
        <button type="button" data-bow-real-mode="chasu" aria-pressed="true">차수</button>
        <button type="button" data-bow-real-mode="hapjang" aria-pressed="false">합장</button>
        <button type="button" data-bow-real-mode="banbae" aria-pressed="false">반배</button>
        <button type="button" data-bow-real-mode="keunjeol" aria-pressed="false">큰절</button>
        <button id="bowRealCourseBtn" type="button" aria-pressed="false" aria-label="차수부터 큰절·차수까지 전체 예절 이어보기">전체예절</button>
      </div>
      <div class="bow-real-stage" id="bowRealStage">
        <div class="bow-zoom-wrap" id="bowRealZoom">
          <video id="bowRealVideo" muted playsinline preload="none" hidden aria-label="수행자가 절하는 실사 영상"></video>
          <video id="bowRealVideo2" class="is-off" muted playsinline preload="none" hidden aria-hidden="true"></video>
          <div class="bow-pin" id="bowRealPin" hidden><i class="bow-pin-dot"></i><span class="bow-pin-line"></span><em class="bow-pin-tag" id="bowRealPinTag"></em></div>
        </div>
        <button class="bow-toggle" id="bowRealToggleBtn" type="button" aria-label="일시정지"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg></button>
        <div class="bow-progress-row">
          <input class="bow-progress" id="bowRealProgress" type="range" min="0" max="1000" step="1" value="0" aria-label="실사 절 동작 진행 위치">
          <button class="bow-full-btn" id="bowRealFullBtn" type="button" aria-pressed="false" aria-label="크게 보기">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          </button>
        </div>
      </div>
      <p class="bow-desc" id="bowRealDesc" aria-live="polite"></p>
    </div>
`;

export function mountBow(panelEl, ctx){
  if (!document.getElementById('bow-page-style')){
    const st = document.createElement('style');
    st.id = 'bow-page-style';
    st.textContent = BOW_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = BOW_HTML;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  let bowOpen = false;

/* ---------- 실사 절하는 법 (새 페이지) : 누르기 전에는 영상을 받지 않습니다 ---------- */
/* 차수·합장·반배·큰절 모두 영상입니다. 설명은 벡터 절 페이지의 정밀 단계를
   새 영상 길이(차수 8초·합장 8초·반배 6초·큰절 21초)에 맞춰 나눕니다. */
const BOW_REAL = {
  chasu:{src:'images/bow-chasu.mp4',dur:8},
  hapjang:{src:'images/bow-hapjang.mp4',dur:8},
  banbae:{src:'images/bow-banbae.mp4',dur:6},
  keunjeol:{src:'images/bow-keunjeol.mp4',dur:20}
};
const BOW_REAL_PINS = {
  chasu:[[0,44,93,'발뒤꿈치 모으기'],[.25,58,38,'왼손 위 오른손 · 아랫배(단전)'],[.55,58,38,'아랫배(단전)에 가볍게'],[.80,52,20,'턱 당기고 시선 콧등']],
  hapjang:[[0,48,94,'두 발 가지런히 모으기'],[.24,62,28,'손바닥 틈 없이 모으기'],[.52,64,23,'손끝은 코끝 높이'],[.78,50,35,'겨드랑이 살짝 떼기']],
  banbae:[[0,62,28,'가슴 앞 합장'],[.34,44,45,'허리 45° 숙이기'],[.62,67,43,'합장 위치 흐트러짐 없이'],[.86,62,28,'천천히 허리 펴기']],
  keunjeol:[[0,62,28,'합장 후 반배'],[.12,67,43,'허리 굽혀 반배'],[.27,21,88,'오른발 밑 · 왼발 위 포개기'],[.37,77,84,'오체투지 · 이마와 팔꿈치'],[.48,78,84,'접족례 · 손바닥 위로(귀밑)'],[.61,78,84,'고두례 · 마지막 절 합장'],[.77,75,86,'손·이마 짚고 일어날 준비'],[.86,46,88,'발 세우고 무릎 밀어 기립'],[.93,62,28,'합장 반배로 마무리']]
};
const BOW_REAL_STOPS = {
  chasu:[
    [.06,44,93,'발뒤꿈치 모으기','<b>[정밀] 1. 발 모으기</b> — 차렷 자세에서 두 발뒤꿈치를 가지런히 붙이고 발끝을 살짝 열어 중심을 세웁니다.'],
    [.32,58,38,'단전 차수','<b>[정밀] 2. 차수 손 모양</b> — 왼손 손등을 위로 하여 오른손으로 가볍게 감싸 쥐고 엄지를 교차해 배꼽(단전) 부근에 둡니다.',1.25],
    [.80,52,20,'턱과 시선','<b>[정밀] 3. 턱·시선</b> — 허리와 가슴을 바르게 세우고 턱을 가볍게 당긴 채 시선은 자신의 콧등이나 발 앞을 고요히 봅니다.']
  ],
  hapjang:[
    [.06,48,94,'발 가지런히','<b>[정밀] 1. 서는 자세</b> — 두 발을 모으고 고개를 반듯하게 세워 마음을 가다듬습니다.'],
    [.26,62,28,'손바닥 밀착','<b>[정밀] 2. 손바닥 모으기</b> — 열 손가락과 손바닥 사이에 빈틈이 없도록 가지런히 붙입니다. 나와 부처님이 하나라는 공경의 뜻입니다.',1.24],
    [.54,64,23,'코끝 높이','<b>[정밀] 3. 손끝 높이</b> — 손목은 가슴에서 두 마디쯤 떼고 손끝은 45도 기울여 코끝 높이를 향합니다.',1.24],
    [.80,50,35,'겨드랑이 공간','<b>[정밀] 4. 겨드랑이 여유</b> — 팔꿈치를 너무 들거나 옆구리에 꽉 붙이지 말고, 겨드랑이에 달걀 하나 들어갈 만큼 가볍게 뗍니다.']
  ],
  banbae:[
    [.06,62,28,'가슴 앞 합장','<b>[정밀] 1. 합장 준비</b> — 손바닥을 틈 없이 모으고 손끝을 코끝 방향으로 세워 정중히 섭니다.'],
    [.34,44,45,'허리 45° 숙이기','<b>[정밀] 2. 반배 숙이기</b> — 등은 굽지 않게 펴고 허리만 45도 정도 숙입니다. 고개만 까딱하지 않고 상체가 함께 내려갑니다.'],
    [.60,67,43,'흐트러짐 없는 합장','<b>[정밀] 3. 합장 유지</b> — 숙인 상태에서도 합장한 손이 아래로 축 처지지 않게 가슴 앞 거리를 그대로 지켜 고요히 머뭅니다.',1.2],
    [.85,62,28,'천천히 허리 펴기','<b>[정밀] 4. 돌아오기</b> — 합장을 유지한 채 천천히 허리를 펴고 본래 합장 자세로 돌아옵니다.']
  ],
  keunjeol:[
    [.12,67,43,'시작 반배','<b>[정밀] 1. 합장 반배</b> — 큰절을 시작할 때 먼저 합장하고 허리를 숙여 정중히 반배를 올립니다.'],
    [.25,21,88,'발 포개고 꿇기','<b>[정밀] 2. 무릎 꿇기</b> — 두 무릎을 꿇으면서 오른발을 아래, 왼발을 위에 X자로 포개어 엉덩이를 뒤꿈치에 깊이 붙입니다.',1.26],
    [.38,77,84,'오체투지','<b>[정밀] 3. 오체투지</b> — 손끝을 15도 정도 안으로 오므려 바닥을 짚고, 이마·두 팔꿈치·두 무릎 다섯 곳이 바닥에 닿게 하며 엉덩이는 뒤꿈치에 붙입니다.'],
    [.43,78,84,'접족례','<b>[정밀] 4. 접족례</b> — 팔꿈치를 무릎 바깥쪽 땅에 댄 채 손목만 돌려 손바닥이 하늘을 보게 귀밑 높이까지 올립니다(손끝이 정수리를 넘지 않게).',1.28],
    [.62,78,84,'고두례','<b>[정밀] 5. 고두례(유원반배)</b> — 삼배·108배 중 마지막 절에서 고개를 살짝 들어 코와 바닥 사이에 합장하고 간절히 발원합니다.',1.26],
    [.77,75,86,'일어날 준비','<b>[정밀] 6. 손·이마 내리기</b> — 다시 손바닥을 엎어 바닥을 짚고 일어날 힘을 모읍니다.'],
    [.86,46,88,'발 세워 기립','<b>[정밀] 7. 일어나기</b> — 엉덩이부터 들지 말고 바닥을 짚은 손의 탄력과 발끝을 세워 무릎·허리를 곧게 펴며 일어납니다.'],
    [.94,62,28,'합장 반배 마무리','<b>[정밀] 8. 마무리 반배</b> — 일어선 뒤 다시 한 번 정중히 합장 반배를 올리고 마칩니다.']
  ]
};
const BOW_REAL_DESC = {
  chasu:[[0,'<b>차수</b> — 자연스러운 차렷자세에서 발뒤꿈치를 가지런히 모으고 바르게 섭니다.'],[.25,'<b>차수</b> — 왼손 손등 위를 오른손으로 가볍게 감싸 쥐고, 엄지를 자연스럽게 교차합니다.'],[.55,'<b>차수</b> — 모은 손은 아랫배(단전)에 가볍게 둡니다. 허리와 가슴을 펴고 턱을 당기며 시선은 콧등에 둡니다.'],[.80,'<b>차수</b> — 앉아 있을 때는 무릎 위에 단정히 두고, 이 자세로 고요히 숨을 쉬며 머뭅니다.']],
  hapjang:[[0,'<b>합장</b> — 자연스러운 차렷자세에서 발을 모으고 바르게 섭니다. 고개는 반듯하고 공손하게 둡니다.'],[.24,'<b>합장</b> — 두 손바닥을 틈 없이 모으고 손가락이 어그러지지 않게 나란히 붙입니다.'],[.52,'<b>합장</b> — 손목은 가슴 가운데에서 손가락 두 마디쯤 떨어지게, 손끝은 코끝을 향하게 세우고 팔꿈치는 들지 않습니다.'],[.78,'<b>합장</b> — 두 팔은 겨드랑이에서 약간 떨어지게 두고 숨을 고요히 쉬며 머뭅니다.']],
  banbae:[[0,'<b>반배(합장저두)</b> — 손바닥을 틈 없이 모으고 손끝은 코끝을 향하게 합장합니다.'],[.34,'<b>반배(합장저두)</b> — 합장한 상체 모양을 그대로 유지하며 허리를 45도 정도 굽혀 정중히 인사합니다.'],[.62,'<b>반배(합장저두)</b> — 숙인 자세로 잠시 머물며 숨을 고요히 쉽니다.'],[.86,'<b>반배(합장저두)</b> — 천천히 허리를 펴고 합장으로 돌아옵니다. 큰절 전후에도 이렇게 반배합니다.']],
  keunjeol:[[0,'<b>큰절</b> — 손바닥 틈 없이 합장하고 바르게 서서 마음을 모읍니다.'],[.12,'<b>큰절</b> — 합장한 채 허리를 45도 정도 굽혀 정중히 반배합니다.'],[.27,'<b>큰절</b> — 두 무릎을 꿇고 오른발을 밑에, 왼발을 위에 포개어 엉덩이로 깔고 앉습니다.'],[.37,'<b>오체투지</b> — 손끝을 15도 정도 안으로 오므려 바닥을 짚고, 두 팔꿈치·두 무릎·이마를 바닥에 대며 엉덩이는 발뒤꿈치에 붙입니다.'],[.48,'<b>접족례</b> — 두 팔꿈치를 무릎 바깥쪽에 대고 손바닥을 하늘로 뒤집어 귀밑까지 수평으로 올립니다(손끝이 정수리를 넘지 않게).'],[.61,'<b>고두례(유원반배)</b> — 여러 절을 올릴 때 마지막 절에서 고개를 살짝 들어 코와 바닥 사이에 합장해 머뭅니다.'],[.77,'<b>큰절</b> — 다시 손바닥과 이마를 바닥에 댄 뒤 일어날 준비를 합니다.'],[.86,'<b>큰절</b> — 손으로 바닥을 밀며 발끝과 무릎을 세워 허리를 곧게 펴고 일어납니다.'],[.93,'<b>큰절</b> — 합장 반배로 정중히 마무리합니다.']]
};
const BOW_REAL_RATES=[1,0.7,0.5]; const BOW_REAL_COURSE=[
  {mode:'chasu',from:0,to:0.72},
  {mode:'hapjang',from:0.18,to:0.74},
  {mode:'keunjeol',from:0.02,to:0.99},
  {mode:'banbae',from:0.04,to:0.94},
  {mode:'hapjang',from:0.68,to:0.99},
  {mode:'chasu',from:0.08,to:0.96}
];
const BOW_REAL_COURSE_PINS=[
  [[0,44,93,'① 차수 · 발 모으기'],[.28,58,38,'① 왼손 위 오른손 · 단전']],
  [[.18,62,28,'② 합장 · 손바닥 밀착'],[.46,64,23,'② 손끝은 코끝 높이']],
  [[.06,67,43,'③ 시작 반배'],[.24,21,88,'③ 오른발 밑 · 왼발 위'],[.35,77,84,'③ 오체투지'],[.43,78,84,'③ 접족례 · 손바닥 위로'],[.60,78,84,'③ 고두례 · 마지막 절 합장'],[.85,46,88,'③ 발 세워 일어나기']],
  [[.04,62,28,'④ 답례 반배 · 합장'],[.34,44,45,'④ 허리 45° 숙이기'],[.60,67,43,'④ 합장 유지'],[.82,62,28,'④ 허리 펴기']],
  [[.68,54,48,'⑤ 합장 풀고 천천히 내리기']],
  [[.08,58,38,'⑥ 다시 단전에 차수'],[.68,52,20,'⑥ 턱 당기고 고요히 마무리']]
];
const BOW_REAL_COURSE_STOPS=[
  [[.34,58,38,'① 단전 차수','<b>[전체 1/6 · 차수]</b> — 왼손 손등을 위로 하여 오른손으로 감싸고 아랫배(단전)에 모읍니다.',1.24]],
  [[.38,62,28,'② 합장 밀착','<b>[전체 2/6 · 합장]</b> — 두 손바닥을 빈틈없이 모으고 손끝을 코끝 높이로 세워 마음을 모읍니다.',1.24]],
  [
    [.10,67,43,'③ 시작 반배','<b>[전체 3/6 · 큰절 시작]</b> — 먼저 합장한 채 허리를 숙여 부처님께 입례 반배를 올립니다.'],
    [.25,21,88,'③ 발 포개기','<b>[전체 3/6 · 무릎 꿇기]</b> — 두 무릎을 꿇으면서 오른발 밑·왼발 위 X자로 포개어 앉습니다.',1.26],
    [.36,77,84,'③ 오체투지','<b>[전체 3/6 · 오체투지]</b> — 손끝을 15도 정도 안으로 오므려 바닥을 짚고, 이마·두 팔꿈치·두 무릎 다섯 곳이 바닥에 닿도록 몸을 낮춥니다.'],
    [.43,78,84,'③ 접족례','<b>[전체 3/6 · 접족례]</b> — 팔꿈치를 무릎 옆 바닥에 댄 채 손바닥이 하늘을 보게 귀밑 높이까지 올립니다(손끝이 정수리 위를 넘지 않게).',1.28],
    [.61,78,84,'③ 고두례','<b>[전체 3/6 · 고두례]</b> — 마지막 절에서는 고개를 살짝 들어 코와 바닥 사이에 합장합니다.',1.26],
    [.86,46,88,'③ 발 세워 기립','<b>[전체 3/6 · 일어나기]</b> — 다시 이마·손바닥을 바닥에 댄 뒤, 발끝과 무릎을 세워 허리를 곧게 펴며 일어납니다.']
  ],
  [[.42,44,45,'④ 답례 반배','<b>[전체 4/6 · 반배]</b> — 큰절을 마치고 일어나 허리를 45도 정도 숙여 정중히 답례 반배를 올립니다.',1.2]],
  [[.76,54,48,'⑤ 손 내리기','<b>[전체 5/6 · 합장 풀기]</b> — 합장했던 두 손을 가슴에서 천천히 내려 차렷 자세로 돌아옵니다.']],
  [[.50,58,38,'⑥ 차수 마무리','<b>[전체 6/6 · 차수 마무리]</b> — 내린 손을 다시 아랫배에 가지런히 모으고 고요히 예절을 마칩니다.',1.22]]
];
const BOW_REAL_COURSE_DESC=[
  [[0,'<b>[전체 1/6 · 차수]</b> — 발뒤꿈치를 모으고 왼손 위 오른손을 감싸 아랫배(단전)에 모읍니다.']],
  [[.18,'<b>[전체 2/6 · 합장]</b> — 두 손바닥을 틈 없이 모아 코끝 높이로 세우며 마음을 가다듬습니다.']],
  [
    [.02,'<b>[전체 3/6 · 큰절 시작]</b> — 합장한 채 허리를 45도 정도 숙여 부처님께 먼저 반배를 올립니다.'],
    [.24,'<b>[전체 3/6 · 무릎 꿇기]</b> — 두 무릎을 꿇으면서 오른발 밑·왼발 위로 X자 포개어 깊이 앉습니다.'],
    [.35,'<b>[전체 3/6 · 오체투지]</b> — 손끝을 15도 안으로 오므려 짚고 이마·두 팔꿈치·두 무릎 다섯 곳을 땅에 대어 공경합니다.'],
    [.43,'<b>[전체 3/6 · 접족례]</b> — 손바닥을 하늘로 돌려 귀밑 높이(손끝이 정수리를 넘지 않게)로 받들어 올립니다.'],
    [.60,'<b>[전체 3/6 · 고두례]</b> — 마지막 절에서 고개를 살짝 들어 얼굴 앞 바닥 사이에 합장해 발원합니다.'],
    [.75,'<b>[전체 3/6 · 일어나기]</b> — 다시 이마와 손바닥을 대었다가 발끝과 무릎을 세워 허리를 곧게 펴고 일어납니다.']
  ],
  [[.04,'<b>[전체 4/6 · 답례 반배]</b> — 큰절을 마친 뒤 허리를 45도 정도 숙여 정중히 답례 반배를 올리고 돌아옵니다.']],
  [[.68,'<b>[전체 5/6 · 합장 풀기]</b> — 합장했던 두 손을 가슴에서 천천히 내려 차렷 자세로 이어집니다.']],
  [[.08,'<b>[전체 6/6 · 차수 마무리]</b> — 내린 손을 다시 아랫배에 가지런히 모으고 턱을 당긴 채 고요히 마칩니다.']]
];
let bowRealActiveVid=0;
function bowRealVid(){ return bowRealActiveVid===0 ? $('#bowRealVideo') : $('#bowRealVideo2'); }
function bowRealStandbyVid(){ return bowRealActiveVid===0 ? $('#bowRealVideo2') : $('#bowRealVideo'); } let bowRealMode='chasu', bowRealPlaying=false, bowRealLoop=false, bowRealEnded=false, bowRealRateIdx=0, bowRealGuideMode=0, bowRealStopIdx=-1, bowRealHolding=false, bowRealHoldTimer=0, bowRealCourse=false, bowRealCourseIdx=0;
let bowRealRaf=0, bowRealBase=0, bowRealStart=0, bowRealPendingFrac=null;
let bowRealWakeLock=null, bowRealWakeLockPending=false;
async function acquireBowRealWakeLock(){
  if(!bowRealPlaying || bowRealWakeLock || bowRealWakeLockPending || !('wakeLock' in navigator)) return;
  bowRealWakeLockPending=true;
  try{
    const lock=await navigator.wakeLock.request('screen');
    lock.addEventListener('release',()=>{ if(bowRealWakeLock===lock) bowRealWakeLock=null; });
    const panel=$('#panel-bow-real');
    if(bowRealPlaying && panel && !panel.hidden) bowRealWakeLock=lock;
    else { try{ await lock.release(); }catch(e){} }
  }catch(e){}
  bowRealWakeLockPending=false;
}
function releaseBowRealWakeLock(){
  const lock=bowRealWakeLock; bowRealWakeLock=null;
  if(lock){ try{ lock.release(); }catch(e){} }
}
document.addEventListener('visibilitychange',()=>{
  const panel=$('#panel-bow-real');
  if(document.visibilityState==='visible' && bowRealPlaying && panel && !panel.hidden) acquireBowRealWakeLock();
});
function bowRealDuration(){
  const v=bowRealVid();
  if(v && v.duration && isFinite(v.duration)) return v.duration;
  return BOW_REAL[bowRealMode].dur;
}
function bowRealElapsed(){
  const v=bowRealVid();
  return v ? v.currentTime : 0;
}
function bowRealRender(frac, detailStop){
  frac=Math.min(1,Math.max(0,frac));
  const keys=bowRealCourse?(BOW_REAL_COURSE_DESC[bowRealCourseIdx]||[]):BOW_REAL_DESC[bowRealMode];
  let text=detailStop?detailStop[4]:keys[0][1];
  if(!detailStop) keys.forEach(k=>{ if(k[1] && frac>=k[0]) text=k[1]; });
  const desc=$('#bowRealDesc');
  if(desc && text && desc.innerHTML!==text) desc.innerHTML=text;
  const bar=$('#bowRealProgress');
  if(bar){ bar.value=Math.round(frac*1000); bar.style.setProperty('--p',(frac*100)+'%'); }
  const pin=$('#bowRealPin'), pinTag=$('#bowRealPinTag'), pins=bowRealCourse?(BOW_REAL_COURSE_PINS[bowRealCourseIdx]||[]):BOW_REAL_PINS[bowRealMode];
  if(pin && pinTag && pins && pins.length){
    let activePin=detailStop;
    if(!activePin && bowRealGuideMode===1){
      const stops=bowRealCourse?(BOW_REAL_COURSE_STOPS[bowRealCourseIdx]||[]):(BOW_REAL_STOPS[bowRealMode]||[]);
      if(stops.length){
        let si=0; stops.forEach((p,idx)=>{ if(frac>=p[0]) si=idx; });
        activePin=stops[si];
        if(desc && activePin[4] && desc.innerHTML!==activePin[4]) desc.innerHTML=activePin[4];
      }
    }
    if(bowRealGuideMode===2 || bowRealEnded || (!bowRealPlaying && !bowRealHolding && frac<=0.001)){ pin.hidden=true; }
    else if(activePin){
      pin.hidden=false;
      pin.classList.remove('is-fading');
      pin.style.left=activePin[1]+'%';
      pin.style.top=activePin[2]+'%';
      pin.classList.toggle('is-left',activePin[1]>52);
      pin.classList.toggle('is-up',activePin[2]>72);
      if(pinTag.textContent!==activePin[3]) pinTag.textContent=activePin[3];
    }else{
      let i=0; while(i<pins.length-1 && frac>=pins[i+1][0]) i++;
      const a=pins[i], b=pins[Math.min(i+1,pins.length-1)];
      let x=a[1], y=a[2], label=a[3];
      if(i<pins.length-1 && b[0]>a[0]){
        const u=Math.min(1,Math.max(0,(frac-a[0])/(b[0]-a[0])));
        const move=u>0.72?(u-0.72)/0.28:0;
        x=a[1]+(b[1]-a[1])*move;
        y=a[2]+(b[2]-a[2])*move;
        const dist=Math.hypot(b[1]-a[1],b[2]-a[2]);
        const flip=((a[1]>52)!==(b[1]>52));
        if((dist>18 || flip) && move>0.05) label=b[3];
      }
      pin.hidden=false;
      pin.classList.remove('is-fading');
      pin.style.left=x.toFixed(1)+'%';
      pin.style.top=y.toFixed(1)+'%';
      pin.classList.toggle('is-left',x>52);
      pin.classList.toggle('is-up',y>72);
      if(pinTag.textContent!==label) pinTag.textContent=label;
    }
    const zm=$('#bowRealZoom');
    if(zm){
      const z=(bowRealGuideMode===1 && !bowRealEnded && (bowRealPlaying || bowRealHolding) && activePin && activePin[5])?activePin[5]:1;
      if(z>1){
        zm.style.transformOrigin=activePin[1]+'% '+activePin[2]+'%';
        zm.style.transform='scale('+z+')';
      }else{
        zm.style.transform='scale(1)';
      }
    }
  }
}
let bowRealRampTimer=0;
function bowRealRampRate(from, to, ms, done){
  clearInterval(bowRealRampTimer); bowRealRampTimer=0;
  const v=bowRealVid();
  if(!v){ if(done) done(); return; }
  const steps=5, stepMs=Math.max(20,Math.round(ms/steps));
  let k=0;
  try{ v.playbackRate=Math.max(0.15,from); }catch(e){}
  bowRealRampTimer=setInterval(()=>{
    k++;
    const r=from+(to-from)*(k/steps);
    try{ v.playbackRate=Math.max(0.15,r); }catch(e){}
    if(k>=steps){ clearInterval(bowRealRampTimer); bowRealRampTimer=0; if(done) done(); }
  },stepMs);
}
function bowRealClearHold(){
  clearTimeout(bowRealHoldTimer); bowRealHoldTimer=0;
  clearInterval(bowRealRampTimer); bowRealRampTimer=0;
  bowRealHolding=false;
  const st=$('#bowRealStage'); if(st) st.classList.remove('is-holding');
}
let bowRealFlashTimer=0;
function bowRealFlashToggle(){
  const st=$('#bowRealStage'); if(!st) return;
  st.classList.add('is-flash');
  clearTimeout(bowRealFlashTimer);
  bowRealFlashTimer=setTimeout(()=>st.classList.remove('is-flash'),650);
}
function bowRealSyncBtns(){
  const st=$('#bowRealStage'), pinBtn=$('#bowRealPinBtn'), loop=$('#bowRealLoopBtn'), courseBtn=$('#bowRealCourseBtn'), rate=$('#bowRealRateBtn'), toggle=$('#bowRealToggleBtn');
  if(courseBtn){ courseBtn.setAttribute('aria-pressed',String(bowRealCourse)); courseBtn.textContent=bowRealCourse?('전체 '+(bowRealCourseIdx+1)+'/'+BOW_REAL_COURSE.length):'전체예절'; }
  if(pinBtn){
    const labels=['자세안내','정밀자세','안내끄기'];
    pinBtn.textContent=labels[bowRealGuideMode];
    pinBtn.setAttribute('aria-pressed',String(bowRealGuideMode!==2));
    pinBtn.classList.toggle('is-detail',bowRealGuideMode===1);
  }
  if(st) st.classList.toggle('is-paused',!bowRealPlaying && !bowRealHolding);
  if(loop) loop.setAttribute('aria-pressed',String(bowRealLoop));
  if(rate){
    rate.hidden=(bowRealGuideMode===1);
    const r=BOW_REAL_RATES[bowRealRateIdx]; rate.textContent=(r===1?'1배속':r+'배속'); rate.setAttribute('aria-pressed',String(r!==1)); rate.classList.remove('is-detail');
  }
  if(toggle){
    toggle.innerHTML=bowRealPlaying
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
    toggle.setAttribute('aria-label',bowRealPlaying?'일시정지':'재생');
  }
}
function bowRealFinish(){
  if(bowRealCourse){
    const hasNext=bowRealCourseIdx < BOW_REAL_COURSE.length - 1;
    if(hasNext || bowRealLoop){
      bowRealCourseIdx=hasNext ? bowRealCourseIdx+1 : 0;
      const step=BOW_REAL_COURSE[bowRealCourseIdx];
      bowRealSwapNext(step);
      return;
    }
    bowRealCourse=false; bowRealCourseIdx=0;
  }
  if(bowRealLoop){ bowRealRender(1); bowRealPlaying=false; bowRealSeek(0); bowRealPlay(); return; }
  bowRealPlaying=false; bowRealEnded=true; bowRealStart=0;
  bowRealRender(1);
  const v=bowRealVid(); if(v && !v.paused) v.pause();
  releaseBowRealWakeLock(); bowRealSyncBtns();
}
function bowRealFrame(){
  const panel=$('#panel-bow-real');
  if(!panel || panel.hidden || !bowRealPlaying){ bowRealRaf=0; return; }
  const dur=bowRealDuration(), elapsed=bowRealElapsed(), frac=dur?elapsed/dur:0;
  const courseEnd=bowRealCourse?(BOW_REAL_COURSE[bowRealCourseIdx]?.to??1):1;
  if(elapsed>=dur || (bowRealCourse && frac>=courseEnd)){ bowRealRaf=0; bowRealFinish(); return; }
  if(bowRealGuideMode===1 && !bowRealHolding){
    const stops=bowRealCourse?(BOW_REAL_COURSE_STOPS[bowRealCourseIdx]||[]):(BOW_REAL_STOPS[bowRealMode]||[]);
    const nextIdx=bowRealStopIdx+1;
    if(nextIdx<stops.length && frac>=stops[nextIdx][0]){
      const stp=stops[nextIdx];
      bowRealStopIdx=nextIdx;
      bowRealHolding=true; bowRealPlaying=false; bowRealRaf=0;
      const v=bowRealVid();
      const targetR=(bowRealMode==='keunjeol'?0.48:0.42);
      const stEl=$('#bowRealStage'); if(stEl) stEl.classList.add('is-holding');
      bowRealSyncBtns();
      bowRealRender(frac,stp);
      bowRealRampRate(targetR,0.18,160,()=>{ if(bowRealHolding && v && !v.paused) v.pause(); });
      bowRealHoldTimer=setTimeout(()=>{
        if(!bowRealHolding) return;
        bowRealClearHold();
        bowRealPlay(true);
      },3600);
      return;
    }
  }
  bowRealRender(frac);
  bowRealRaf=requestAnimationFrame(bowRealFrame);
}
function bowRealPlay(silent){
  bowRealClearHold();
  if(bowRealPlaying) return;
  if(bowRealEnded){ bowRealSeek(0); bowRealStopIdx=-1; }
  bowRealEnded=false; bowRealPlaying=true;
  const v=bowRealVid();
  if(v){
    const r=bowRealGuideMode===1?(bowRealMode==='keunjeol'?0.48:0.42):BOW_REAL_RATES[bowRealRateIdx];
    if(silent){
      v.playbackRate=0.25;
      const pr=v.play(); if(pr && pr.catch) pr.catch(()=>{});
      bowRealRampRate(0.22,r,420);
    }else{
      v.playbackRate=r;
      const pr=v.play(); if(pr && pr.catch) pr.catch(()=>{});
    }
  }
  bowRealSyncBtns(); if(!silent) bowRealFlashToggle(); acquireBowRealWakeLock();
  if(!bowRealRaf) bowRealRaf=requestAnimationFrame(bowRealFrame);
}
function bowRealPause(){
  bowRealClearHold();
  bowRealPlaying=false; bowRealStart=0;
  const v=bowRealVid(); if(v && !v.paused) v.pause();
  if(bowRealRaf) cancelAnimationFrame(bowRealRaf); bowRealRaf=0;
  releaseBowRealWakeLock(); bowRealSyncBtns();
}
let bowGuideNudgeShowTimer=0;
function pauseBowReal(){ clearTimeout(bowGuideNudgeShowTimer); hideBowGuideNudge(); bowRealPause(); }
function bowRealSeek(frac){
  frac=Math.min(1,Math.max(0,frac));
  bowRealClearHold(); bowRealEnded=false; bowRealPendingFrac=null;
  const stops=bowRealCourse?(BOW_REAL_COURSE_STOPS[bowRealCourseIdx]||[]):(BOW_REAL_STOPS[bowRealMode]||[]); let si=-1; stops.forEach((p,idx)=>{ if(frac>=p[0]-0.01) si=idx; }); bowRealStopIdx=si;
  const v=bowRealVid();
  if(v){
    if(v.duration && isFinite(v.duration)) v.currentTime=frac*v.duration;
    else bowRealPendingFrac=frac;
  }
  bowRealRender(frac);
}
function bowRealPreloadNext(){
  const sb=bowRealStandbyVid();
  if(!sb) return;
  if(!bowRealCourse){ sb.hidden=true; sb.classList.add('is-off'); sb.pause(); return; }
  const nextIdx=bowRealCourseIdx < BOW_REAL_COURSE.length - 1 ? bowRealCourseIdx + 1 : (bowRealLoop ? 0 : -1);
  if(nextIdx<0){ sb.hidden=true; sb.classList.add('is-off'); return; }
  const nextStep=BOW_REAL_COURSE[nextIdx];
  const nextSrc=BOW_REAL[nextStep.mode].src;
  const t0=(BOW_REAL[nextStep.mode].dur||8)*nextStep.from;
  sb.hidden=false;
  sb.classList.add('is-off');
  sb.pause();
  sb.classList.toggle('is-hapjang',nextStep.mode==='hapjang');
  if(sb.dataset.mode!==nextStep.mode){
    sb.dataset.mode=nextStep.mode;
    sb.preload='auto';
    sb.src=nextSrc;
    sb.addEventListener('loadedmetadata',()=>{ try{ sb.currentTime=t0; }catch(e){} },{once:true});
  }else{
    try{ sb.currentTime=t0; }catch(e){}
  }
}
function bowRealSwapNext(step){
  const cur=bowRealVid(), nxt=bowRealStandbyVid();
  bowRealClearHold();
  bowRealMode=step.mode; bowRealEnded=false; bowRealStopIdx=-1; bowRealPendingFrac=null;
  $$('[data-bow-real-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bowRealMode===step.mode)));
  const r=BOW_REAL_RATES[bowRealRateIdx];
  if(nxt && nxt.dataset.mode===step.mode){
    const t0=(BOW_REAL[step.mode].dur||8)*step.from;
    try{ if(Math.abs((nxt.currentTime||0)-t0)>0.35) nxt.currentTime=t0; }catch(e){}
    nxt.hidden=false;
    nxt.playbackRate=r;
    const p=nxt.play(); if(p&&p.catch) p.catch(()=>{});
    bowRealActiveVid=1-bowRealActiveVid;
    nxt.classList.remove('is-off');
    if(cur){
      cur.classList.add('is-off');
      setTimeout(()=>{ if(cur!==bowRealVid()){ cur.pause(); bowRealPreloadNext(); } },430);
    }else{
      bowRealPreloadNext();
    }
    bowRealPlaying=true;
    bowRealRender(step.from);
    bowRealSyncBtns();
    if(!bowRealRaf) bowRealRaf=requestAnimationFrame(bowRealFrame);
  }else{
    bowRealPlaying=false;
    setBowRealMode(step.mode, true, true, step.from);
  }
}
function setBowRealMode(mode, autoPlay=true, keepCourse=false, startFrac=0){
  if(!keepCourse){ bowRealCourse=false; bowRealCourseIdx=0; }
  if(!BOW_REAL[mode]) mode='chasu';
  bowRealPause();
  bowRealActiveVid=0;
  const v1=$('#bowRealVideo'), v2=$('#bowRealVideo2');
  if(v1){ v1.hidden=false; v1.classList.remove('is-off'); }
  if(v2){ v2.hidden=true; v2.classList.add('is-off'); v2.pause(); }
  bowRealMode=mode; bowRealEnded=false; bowRealStopIdx=-1; bowRealBase=0; bowRealStart=0; bowRealPendingFrac=null;
  $$('[data-bow-real-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bowRealMode===mode)));
  if(v1){
    v1.preload='metadata';
    const t0=(BOW_REAL[mode].dur||8)*startFrac;
    v1.classList.toggle('is-hapjang',mode==='hapjang');
    if(v1.dataset.mode!==mode){
      v1.dataset.mode=mode; v1.src=BOW_REAL[mode].src;
      if(startFrac>0) v1.addEventListener('loadedmetadata',()=>{ try{ v1.currentTime=t0; }catch(e){} },{once:true});
    }
    else { try{ v1.currentTime=t0; }catch(e){} }
    v1.playbackRate=BOW_REAL_RATES[bowRealRateIdx];
  }
  bowRealRender(startFrac);
  bowRealPreloadNext();
  if(autoPlay) bowRealPlay();
}

let bowGuideNudgeTimer=0, bowGuideNudgePlace=null, bowGuideNudgeRaf=0;
function hideBowGuideNudge(){
  clearTimeout(bowGuideNudgeShowTimer);
  if(bowGuideNudgePlace){
    window.removeEventListener('scroll',bowGuideNudgePlace,true);
    window.removeEventListener('resize',bowGuideNudgePlace);
    bowGuideNudgePlace=null;
  }
  cancelAnimationFrame(bowGuideNudgeRaf); bowGuideNudgeRaf=0;
  const el=document.querySelector('.bow-guide-nudge');
  if(!el) return;
  el.classList.add('fade');
  setTimeout(()=>el.remove(),650);
}
function showBowGuideNudge(){
  const btn=$('#bowRealPinBtn'), panel=$('#panel-bow-real');
  if(!btn || !panel || panel.hidden) return;
  const _d=new Date(); const today=`${_d.getFullYear()}-${String(_d.getMonth()+1).padStart(2,'0')}-${String(_d.getDate()).padStart(2,'0')}`;
  try{
    if(localStorage.getItem('shimteo.bow.guideNudge')===today) return;
    localStorage.setItem('shimteo.bow.guideNudge',today);
  }catch(e){}
  document.querySelectorAll('.bow-guide-nudge').forEach(el=>el.remove());
  const el=document.createElement('div');
  el.className='bow-guide-nudge';
  el.innerHTML='<b>이 버튼을 눌러 보세요</b><span>누를 때마다 정밀자세 · 안내끄기로 바뀝니다</span>';
  document.body.appendChild(el);
  let below=null;
  const placeNow=()=>{
    if(!el.isConnected) return;
    const r=btn.getBoundingClientRect();
    const w=el.offsetWidth, h=el.offsetHeight;
    let left=Math.min(Math.max(8,r.left+r.width/2-w/2),window.innerWidth-w-8);
    if(below===null) below=(r.top-h-10<8);
    el.classList.toggle('below',below);
    const top=below?r.bottom+10:r.top-h-10;
    el.style.left=left+'px';
    el.style.top=top+'px';
    el.style.setProperty('--ax',Math.min(Math.max(14,r.left+r.width/2-left),w-14)+'px');
  };
  const place=()=>{
    if(bowGuideNudgeRaf) return;
    bowGuideNudgeRaf=requestAnimationFrame(()=>{ bowGuideNudgeRaf=0; placeNow(); });
  };
  bowGuideNudgePlace=place;
  window.addEventListener('scroll',place,true);
  window.addEventListener('resize',place);
  placeNow();
  requestAnimationFrame(placeNow);
  clearTimeout(bowGuideNudgeTimer);
  bowGuideNudgeTimer=setTimeout(hideBowGuideNudge,6000);
}
function startBowReal(){ setBowRealMode(bowRealMode, false); clearTimeout(bowGuideNudgeShowTimer); bowGuideNudgeShowTimer=setTimeout(showBowGuideNudge,850); }
$$('[data-bow-real-mode]').forEach(b=>b.addEventListener('click',()=>setBowRealMode(b.dataset.bowRealMode)));
const bowRealCourseBtn=$('#bowRealCourseBtn'), bowRealFullBtn=$('#bowRealFullBtn'), bowRealPinBtn=$('#bowRealPinBtn'), bowRealRateBtn=$('#bowRealRateBtn'), bowRealLoopBtn=$('#bowRealLoopBtn'), bowRealToggleBtn=$('#bowRealToggleBtn'), bowRealStage=$('#bowRealStage'), bowRealProgress=$('#bowRealProgress'), bowRealVideo=bowRealVid();
if(bowRealToggleBtn) bowRealToggleBtn.addEventListener('click',e=>{ e.stopPropagation(); if(bowRealPlaying) bowRealPause(); else bowRealPlay(); });
let bowRealDrag={on:false,moved:false,x:0,y:0,frac:0,suppressUntil:0};
if(bowRealStage){
  bowRealStage.addEventListener('pointerdown',e=>{
    if(e.target.closest('#bowRealProgress,#bowRealToggleBtn,#bowRealFullBtn')) return;
    if(e.pointerType==='mouse' && e.button!==0) return;
    const dur=bowRealDuration();
    bowRealDrag={on:true,moved:false,x:e.clientX,y:e.clientY,frac:dur?bowRealElapsed()/dur:0,suppressUntil:bowRealDrag.suppressUntil};
  });
  bowRealStage.addEventListener('pointermove',e=>{
    if(!bowRealDrag.on) return;
    const dx=e.clientX-bowRealDrag.x, dy=e.clientY-bowRealDrag.y;
    if(!bowRealDrag.moved){
      if(Math.abs(dx)>8 && Math.abs(dx)>Math.abs(dy)*1.1){
        bowRealDrag.moved=true;
        try{ bowRealStage.setPointerCapture(e.pointerId); }catch(err){}
      }else if(Math.abs(dy)>12){
        bowRealDrag.on=false;
        return;
      }else return;
    }
    const w=Math.max(120,bowRealStage.clientWidth||300);
    bowRealSeek(bowRealDrag.frac+dx/w);
    bowRealSyncBtns();
  });
  const endBowDrag=()=>{
    if(bowRealDrag.moved) bowRealDrag.suppressUntil=Date.now()+320;
    bowRealDrag.on=false; bowRealDrag.moved=false;
  };
  bowRealStage.addEventListener('pointerup',endBowDrag);
  bowRealStage.addEventListener('pointercancel',endBowDrag);
  let bowRealTapTimer=0, bowRealLastTap=0;
  bowRealStage.addEventListener('click',e=>{
    if(e.target.closest('#bowRealProgress,#bowRealToggleBtn,#bowRealFullBtn')) return;
    if(Date.now()<bowRealDrag.suppressUntil) return;
    const now=Date.now();
    if(now-bowRealLastTap<300){
      clearTimeout(bowRealTapTimer); bowRealTapTimer=0; bowRealLastTap=0;
      const card=$('#panel-bow-real .bow-card');
      if(card) setBowRealFull(!card.classList.contains('is-full'), false);
      return;
    }
    bowRealLastTap=now;
    clearTimeout(bowRealTapTimer);
    bowRealTapTimer=setTimeout(()=>{
      bowRealTapTimer=0;
      if(bowRealHolding){ bowRealPlay(true); return; }
      if(bowRealPlaying) bowRealPause(); else bowRealPlay();
    },230);
  });
}
if(bowRealPinBtn) bowRealPinBtn.addEventListener('click',()=>{
  hideBowGuideNudge();
  bowRealGuideMode=(bowRealGuideMode+1)%3;
  bowRealClearHold();
  if(bowRealGuideMode===1){
    const dur=bowRealDuration(), f=dur?bowRealElapsed()/dur:0;
    const stops=bowRealCourse?(BOW_REAL_COURSE_STOPS[bowRealCourseIdx]||[]):(BOW_REAL_STOPS[bowRealMode]||[]); let si=-1; stops.forEach((p,idx)=>{ if(f>=p[0]) si=idx; }); bowRealStopIdx=si;
    if(bowRealPlaying){ const v=bowRealVid(); if(v) v.playbackRate=((bowRealMode==='keunjeol'?0.48:0.42)); }
  }else if(bowRealPlaying){
    const v=bowRealVid(); if(v) v.playbackRate=BOW_REAL_RATES[bowRealRateIdx];
  }
  bowRealSyncBtns();
  const dur=bowRealDuration();
  bowRealRender(dur?bowRealElapsed()/dur:0);
});
if(bowRealRateBtn) bowRealRateBtn.addEventListener('click',()=>{
  if(bowRealGuideMode===1) return;
  bowRealRateIdx=(bowRealRateIdx+1)%BOW_REAL_RATES.length;
  const v=bowRealVid();
  if(v) v.playbackRate=BOW_REAL_RATES[bowRealRateIdx];
  bowRealSyncBtns();
});
let bowRealPopGuard=false;
function setBowRealFull(full, fromPop){
  const card=$('#panel-bow-real .bow-card'); if(!card) return;
  card.classList.toggle('is-full',full);
  if(bowRealFullBtn){
    bowRealFullBtn.setAttribute('aria-pressed',String(full));
    bowRealFullBtn.setAttribute('aria-label',full?'작게 보기':'크게 보기');
    bowRealFullBtn.innerHTML=full
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
  }
  if(full){
    try{ if(!(history.state && history.state.bowFull)) history.pushState({tab:'bow',bowFull:1},''); }catch(e){}
  }else if(!fromPop){
    try{ if(history.state && history.state.bowFull){ bowRealPopGuard=true; history.back(); } }catch(e){}
  }
}
if(bowRealFullBtn) bowRealFullBtn.addEventListener('click',e=>{
  e.stopPropagation();
  const card=$('#panel-bow-real .bow-card'); if(!card) return;
  setBowRealFull(!card.classList.contains('is-full'), false);
});
if(bowRealCourseBtn) bowRealCourseBtn.addEventListener('click',()=>{
  if(bowRealCourse){
    bowRealCourse=false; bowRealCourseIdx=0; bowRealPause(); bowRealSyncBtns();
    return;
  }
  bowRealCourse=true; bowRealCourseIdx=0;
  setBowRealMode(BOW_REAL_COURSE[0].mode, true, true, BOW_REAL_COURSE[0].from);
});
if(bowRealLoopBtn) bowRealLoopBtn.addEventListener('click',()=>{
  bowRealLoop=!bowRealLoop; bowRealSyncBtns();
  if(bowRealLoop && bowRealEnded) bowRealPlay();
});
if(bowRealProgress) bowRealProgress.addEventListener('input',()=>{
  bowRealSeek(Number(bowRealProgress.value)/1000);
  bowRealSyncBtns();
});
[$('#bowRealVideo'),$('#bowRealVideo2')].forEach(bowRealVideo=>{ if(bowRealVideo){
  bowRealVideo.addEventListener('loadedmetadata',()=>{
    if(bowRealPendingFrac!==null && bowRealVideo.duration){
      bowRealVideo.currentTime=bowRealPendingFrac*bowRealVideo.duration;
      bowRealPendingFrac=null;
    }
  });
  bowRealVideo.addEventListener('ended',()=>{ if(bowRealVideo===bowRealVid() && bowRealPlaying) bowRealFinish(); });
}}); 

  return {
    open(){ bowOpen = true; startBowReal(); },
    close(){ bowOpen = false; pauseBowReal(); },
    isOpen(){ return bowOpen; },
    handlePopState(){
      if (bowRealPopGuard){ bowRealPopGuard = false; return true; }
      const card = $('#panel-bow-real .bow-card');
      if (card && card.classList.contains('is-full')){ setBowRealFull(false, true); return true; }
      return false;
    }
  };
}
