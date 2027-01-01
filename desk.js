/* desk.js v270101-1230a — 내 방 (한옥 창가 책상 · 시간대별 창밖 · 등불 · 액자 · 책 3권 · 카세트)
   약속: mountDesk(panelEl, ctx) -> { open, close, isOpen, handlePopState }
   ctx: toast, radio, typoGuardUrl
   다른 탭(쉬는 글·니까야·음성공양) 코드는 건드리지 않고 기존 JSON만 읽기 전용으로 연결합니다.
   보던 위치(책갈피)와 메모장은 기기 localStorage('shimteo.desk.v1')에만 완전 별도 저장됩니다. */

const DESK_KEY = 'shimteo.desk.v1';

function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function loadState(){
  try {
    const raw = localStorage.getItem(DESK_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') return p;
    }
  } catch(e){}
  return { postKey: '', nikayaSeq: 1, memoIdx: 0, memos: [], trackId: '' };
}
function saveState(st){
  try { localStorage.setItem(DESK_KEY, JSON.stringify(st)); } catch(e){}
}

function getKstHour(){
  try {
    const h = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hour: 'numeric', hour12: false }).format(new Date());
    return parseInt(h, 10) % 24;
  } catch(e){
    return new Date().getHours();
  }
}

function getTimePhase(h){
  if (h >= 5 && h < 11) return { id: 'morning', label: '아침 햇살', dark: false };
  if (h >= 11 && h < 17) return { id: 'day',     label: '맑은 낮',   dark: false };
  if (h >= 17 && h < 19) return { id: 'dusk',    label: '저녁 노을', dark: true  };
  return { id: 'night', label: '별빛 밤', dark: true };
}

/* 부드러운 한지 등불 스위치 소리 (Web Audio — 라디오·음성공양과 완전 별개) */
let _ac = null;
function playLanternSound(on){
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_ac) _ac = new AC();
    if (_ac.state === 'suspended') _ac.resume().catch(()=>{});
    const now = _ac.currentTime;

    /* 1) 나무/한지 스위치의 짧은 톡 소리 */
    const clickOsc = _ac.createOscillator();
    const clickGain = _ac.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(on ? 520 : 340, now);
    clickOsc.frequency.exponentialRampToValueAtTime(on ? 210 : 140, now + 0.045);
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(on ? 0.11 : 0.08, now + 0.005);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    clickOsc.connect(clickGain); clickGain.connect(_ac.destination);
    clickOsc.start(now); clickOsc.stop(now + 0.06);

    /* 2) 켜질 때만 아주 잔잔한 따뜻한 울림 */
    if (on) {
      const bell = _ac.createOscillator();
      const bg = _ac.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(659.25, now + 0.015);
      bell.frequency.exponentialRampToValueAtTime(654, now + 0.45);
      bg.gain.setValueAtTime(0.0001, now + 0.015);
      bg.gain.linearRampToValueAtTime(0.04, now + 0.05);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      bell.connect(bg); bg.connect(_ac.destination);
      bell.start(now + 0.015); bell.stop(now + 0.58);
    }
  } catch(e){}
}

function injectStyles(){
  if (document.getElementById('desk-styles')) return;
  const s = document.createElement('style');
  s.id = 'desk-styles';
  s.textContent = `
#panel-desk{padding:0 0 24px}
.dk-wrap{position:relative;max-width:460px;margin:0 auto;padding:8px 10px 16px}
.dk-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;padding:0 2px}
.dk-title{font-family:'Hahmlet',serif;font-size:16px;font-weight:600;color:var(--ink,#2d2720);display:flex;align-items:center;gap:6px}
.dk-phase{font-size:11.5px;color:var(--ink-soft,#7a6e60);background:color-mix(in srgb,var(--card,#fff) 80%,transparent);border:1px solid var(--line,#e2d8ca);border-radius:999px;padding:3px 9px;white-space:nowrap}
.dk-close-btn{border:1px solid var(--line,#e2d8ca);background:var(--card,#fff);color:var(--ink,#2d2720);border-radius:999px;padding:4px 11px;font-size:12px;font-weight:600;cursor:pointer}

/* 방 무대: 비율 고정(760×1013 = 3:4) */
.dk-stage{position:relative;width:100%;aspect-ratio:3/4;border-radius:18px;overflow:hidden;box-shadow:0 12px 32px rgba(28,22,15,.18);background:#1b1815;user-select:none;-webkit-tap-highlight-color:transparent}
.dk-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}

/* 시간대별 창밖 하늘 + 밤 별빛 */
.dk-window{position:absolute;left:58.3%;top:20.5%;width:11.8%;height:35.3%;overflow:hidden;pointer-events:none;z-index:2;border-radius:1px}
.dk-sky{position:absolute;inset:0;transition:background .8s ease,opacity .8s ease}
.dk-stage[data-phase="morning"] .dk-sky{background:linear-gradient(180deg,rgba(255,216,178,.58) 0%,rgba(255,241,210,.32) 60%,rgba(255,205,160,.16) 100%)}
.dk-stage[data-phase="day"] .dk-sky{background:linear-gradient(180deg,rgba(146,204,244,.52) 0%,rgba(218,240,255,.32) 65%,rgba(255,250,235,.10) 100%)}
.dk-stage[data-phase="dusk"] .dk-sky{background:linear-gradient(180deg,rgba(86,74,126,.60) 0%,rgba(235,142,96,.55) 58%,rgba(255,198,136,.32) 100%)}
.dk-stage[data-phase="night"] .dk-sky{background:linear-gradient(180deg,rgba(10,16,38,.86) 0%,rgba(20,30,62,.74) 55%,rgba(30,36,64,.52) 100%)}
.dk-moon{position:absolute;right:18%;top:11%;width:14px;height:14px;border-radius:50%;box-shadow:-4px 2px 0 0 #fff4cf;opacity:0;transition:opacity .8s ease;filter:drop-shadow(0 0 5px rgba(255,244,207,.8))}
.dk-stage[data-phase="night"] .dk-moon{opacity:.95}
.dk-stars{position:absolute;inset:0;opacity:0;transition:opacity .8s ease}
.dk-stage[data-phase="night"] .dk-stars{opacity:1}
.dk-star{position:absolute;border-radius:50%;background:#fff8e1;box-shadow:0 0 4px rgba(255,248,225,.85);animation:dkTwinkle var(--d,3.2s) ease-in-out infinite var(--del,0s)}
@keyframes dkTwinkle{0%,100%{opacity:.28;transform:scale(.85)}50%{opacity:1;transform:scale(1.22)}}

/* 벽 나무 액자 속 자동 넘김 그림 */
.dk-frame-art{position:absolute;left:9.3%;top:29.9%;width:14.4%;height:14.6%;overflow:hidden;border-radius:1px;z-index:2;pointer-events:none;background:#efe7da;box-shadow:inset 0 0 4px rgba(60,42,20,.18)}
.dk-frame-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.2s ease}
.dk-frame-art img.on{opacity:1}

/* 방 어둠 덮개 (저녁/밤 + 등불 꺼짐 상태) */
.dk-dim{position:absolute;inset:0;pointer-events:none;z-index:3;transition:opacity .7s ease,background .7s ease;opacity:0}
.dk-stage[data-phase="morning"] .dk-dim{background:radial-gradient(ellipse at 65% 25%,rgba(255,232,190,.18),rgba(255,245,220,0) 65%);opacity:1}
.dk-stage[data-phase="dusk"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(28,22,42,.52),rgba(18,14,24,.64));opacity:1}
.dk-stage[data-phase="night"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(10,12,24,.68),rgba(8,9,18,.78));opacity:1}

/* 등불 켜졌을 때 방 전체에 퍼지는 따뜻한 호박빛 */
.dk-glow{position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .65s ease;
  background:radial-gradient(circle at 84.3% 23.0%, rgba(255,232,165,.78) 0%, rgba(255,196,105,.38) 18%, rgba(255,172,78,.14) 44%, rgba(20,14,8,.20) 82%, rgba(12,9,6,.36) 100%)}
.dk-stage.lamp-on .dk-glow{opacity:1}
.dk-stage[data-phase="morning"].lamp-on .dk-glow,
.dk-stage[data-phase="day"].lamp-on .dk-glow{
  background:radial-gradient(circle at 84.3% 23.0%, rgba(255,230,150,.56) 0%, rgba(255,196,105,.20) 20%, rgba(255,180,90,0) 48%)}

/* 등불 자체 은은한 숨결 */
.dk-lamp-halo{position:absolute;left:76.8%;top:14.2%;width:15%;height:17%;border-radius:50%;pointer-events:none;z-index:5;opacity:0;transition:opacity .6s ease;
  background:radial-gradient(circle,rgba(255,244,195,.85) 0%,rgba(255,198,92,.36) 45%,transparent 74%)}
.dk-stage.lamp-on .dk-lamp-halo{opacity:1;animation:dkBreath 3.6s ease-in-out infinite}
@keyframes dkBreath{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.09);opacity:1}}

/* 카세트 릴 회전 */
.dk-reel{position:absolute;width:4.4%;aspect-ratio:1/1;border-radius:50%;pointer-events:none;z-index:5;transform:translate(-50%,-50%);
  border:1.5px dashed rgba(50,40,30,.55);opacity:0;transition:opacity .3s}
.dk-reel.r1{left:78.0%;top:73.8%}
.dk-reel.r2{left:84.8%;top:74.9%}
.dk-stage.playing .dk-reel{opacity:.9;animation:dkSpin 2.6s linear infinite}
@keyframes dkSpin{from{transform:translate(-50%,-50%) rotate(0deg)}to{transform:translate(-50%,-50%) rotate(360deg)}}

/* 투명 터치 영역들 */
.dk-hot{position:absolute;z-index:8;background:transparent;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:10px}
.dk-hot:active{background:rgba(255,242,200,.14)}
.dk-hot-frame{left:5.5%;top:26.6%;width:22.0%;height:21.4%}
.dk-hot-lamp{left:77.5%;top:14.5%;width:13.8%;height:16.5%;border-radius:50%}
.dk-hot-book1{left:20.8%;top:75.0%;width:16.5%;height:14.2%}
.dk-hot-book2{left:36.0%;top:73.8%;width:15.2%;height:13.5%}
.dk-hot-book3{left:49.0%;top:74.8%;width:24.5%;height:15.2%}
.dk-hot-cass{left:72.0%;top:66.8%;width:22.5%;height:15.0%}

/* 등불 안내 칩 (어두울 때만 부드럽게) */
.dk-hint{position:absolute;right:4%;top:32.5%;z-index:9;font-size:11px;font-weight:600;color:#fff4d6;background:rgba(24,18,12,.68);border:1px solid rgba(255,222,155,.35);border-radius:999px;padding:3px 9px;pointer-events:none;opacity:0;transition:opacity .5s;backdrop-filter:blur(4px)}
.dk-stage[data-phase="dusk"]:not(.lamp-on) .dk-hint,
.dk-stage[data-phase="night"]:not(.lamp-on) .dk-hint{opacity:1;animation:dkFloat 2.8s ease-in-out infinite}
@keyframes dkFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}

/* 아주 작은 물건 이름표 (부담 없이 시선만 도와줌) */
.dk-tag{position:absolute;z-index:7;font-size:10px;font-weight:600;letter-spacing:-.02em;color:#f6eee0;background:rgba(34,26,18,.62);border-radius:999px;padding:1.5px 6.5px;pointer-events:none;white-space:nowrap;transform:translateX(-50%);text-shadow:0 1px 2px rgba(0,0,0,.4)}
.dk-tag-b1{left:29.5%;top:88.6%}
.dk-tag-b2{left:43.8%;top:87.0%}
.dk-tag-b3{left:61.2%;top:89.2%}
.dk-tag-frame{left:16.5%;top:49.0%}

/* 카세트 목록 버튼 */
.dk-list-btn{position:absolute;left:83.2%;top:83.0%;transform:translateX(-50%);z-index:9;font-size:11px;font-weight:700;color:#fff5e2;background:rgba(46,35,24,.82);border:1px solid rgba(255,225,175,.38);border-radius:999px;padding:3.5px 10px;cursor:pointer;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.22)}
.dk-list-btn:active{transform:translateX(-50%) scale(.96)}

/* 하단 미니 카세트 바 */
.dk-mini{margin-top:10px;display:flex;align-items:center;gap:10px;background:var(--card,#fff);border:1px solid var(--line,#e2d8ca);border-radius:14px;padding:8px 11px;box-shadow:0 4px 14px rgba(30,22,14,.08)}
.dk-mini[hidden]{display:none}
.dk-mini-play{width:34px;height:34px;border-radius:50%;border:0;background:var(--gold,#b78436);color:#fff;font-size:13px;cursor:pointer;flex:0 0 auto;display:grid;place-items:center}
.dk-mini-info{flex:1 1 auto;min-width:0}
.dk-mini-title{font-size:13px;font-weight:700;color:var(--ink,#2d2720);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-mini-sub{font-size:11px;color:var(--ink-soft,#7a6e60)}
.dk-mini-btn{border:1px solid var(--line,#e2d8ca);background:transparent;color:var(--ink,#2d2720);border-radius:999px;padding:4px 9px;font-size:11.5px;cursor:pointer;flex:0 0 auto}

/* 공통 오버레이 (펼친 책 · 액자 크게 · 카세트 목록) */
.dk-ov{position:fixed;inset:0;z-index:120;background:rgba(16,13,10,.72);display:flex;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(4px)}
.dk-ov[hidden]{display:none}
.dk-sheet{position:relative;width:100%;max-width:440px;max-height:88vh;background:#fbf5ea;color:#2b241c;border:1px solid #d9cbb6;border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.38);display:flex;flex-direction:column;overflow:hidden}
body.dark .dk-sheet{background:#231e19;color:#efe7d8;border-color:#44392c}
.dk-sh-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 14px;border-bottom:1px solid rgba(120,96,65,.2)}
.dk-sh-title{font-family:'Hahmlet',serif;font-size:15px;font-weight:600;display:flex;align-items:center;gap:6px}
.dk-sh-x{border:0;background:rgba(120,96,65,.14);color:inherit;border-radius:999px;width:28px;height:28px;font-size:14px;cursor:pointer}
.dk-sh-body{flex:1 1 auto;overflow-y:auto;padding:16px 18px;font-size:15px;line-height:1.82;touch-action:pan-y}
.dk-sh-body img{width:100%;max-height:240px;object-fit:cover;border-radius:12px;margin-bottom:12px}
.dk-sh-body h4{font-family:'Hahmlet',serif;font-size:18px;line-height:1.4;margin:0 0 6px}
.dk-sh-meta{font-size:12px;opacity:.7;margin-bottom:12px}
.dk-sh-text{white-space:pre-line;word-break:keep-all}
.dk-sh-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-top:1px solid rgba(120,96,65,.2);background:rgba(120,96,65,.05)}
.dk-nav-btn{border:1px solid rgba(120,96,65,.32);background:transparent;color:inherit;border-radius:999px;padding:5px 13px;font-size:12.5px;font-weight:600;cursor:pointer}
.dk-nav-btn:disabled{opacity:.35;cursor:default}
.dk-pg-info{font-size:12px;opacity:.78;font-variant-numeric:tabular-nums}

/* 일기장 입력 */
.dk-memo-ta{width:100%;min-height:220px;border:1px solid rgba(120,96,65,.28);border-radius:12px;background:rgba(255,255,255,.65);color:inherit;font-family:inherit;font-size:15px;line-height:1.75;padding:12px;resize:vertical;box-sizing:border-box}
body.dark .dk-memo-ta{background:rgba(0,0,0,.22)}
.dk-memo-actions{display:flex;gap:8px;margin-top:10px;justify-content:flex-end}
.dk-btn-gold{border:0;background:#b78436;color:#fff;border-radius:999px;padding:6px 14px;font-size:12.5px;font-weight:700;cursor:pointer}
.dk-btn-del{border:1px solid rgba(180,60,50,.45);background:transparent;color:#b43c32;border-radius:999px;padding:6px 12px;font-size:12px;cursor:pointer}

/* 카세트 목록 */
.dk-tr{display:flex;align-items:center;gap:10px;padding:10px 6px;border-bottom:1px solid rgba(120,96,65,.14);cursor:pointer}
.dk-tr:last-child{border-bottom:0}
.dk-tr.cur{color:#b78436;font-weight:700}
.dk-tr-ico{font-size:14px;width:22px;text-align:center;flex:0 0 auto}
.dk-tr-info{flex:1 1 auto;min-width:0}
.dk-tr-name{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-tr-sub{font-size:11.5px;opacity:.68}

/* 액자 전체 보기 */
.dk-frame-full{max-width:420px;width:100%;background:#1e1914;border:6px solid #6b4c2e;border-radius:10px;overflow:hidden;box-shadow:0 20px 56px rgba(0,0,0,.6)}
.dk-frame-full img{width:100%;display:block;max-height:66vh;object-fit:contain;background:#120f0c}
.dk-frame-cap{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;color:#f3e8d6;font-size:13px}
`;
  document.head.appendChild(s);
}

function buildStarsHtml(){
  const pts = [
    [18,9,2.2,2.6,0.0],[66,14,1.8,3.4,0.6],[32,22,2.6,2.9,1.1],[80,26,1.6,4.0,0.3],
    [22,34,1.8,3.2,1.5],[58,38,2.2,2.7,0.8],[42,12,1.5,3.8,1.9],[74,44,1.7,3.1,0.4],
    [16,49,2.0,3.5,1.2],[48,54,1.5,2.8,0.2],[30,62,1.7,3.6,1.7],[68,61,2.0,3.0,0.9],
    [24,70,1.4,4.2,0.5],[56,26,1.6,3.3,1.4]
  ];
  return pts.map(([x,y,sz,d,del]) =>
    `<span class="dk-star" style="left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;--d:${d}s;--del:${del}s"></span>`
  ).join('');
}

export function mountDesk(panelEl, ctx = {}){
  injectStyles();
  const toast = ctx.toast || (()=>{});
  const radio = ctx.radio || { stop: ()=>{} };
  const typoGuardUrl = ctx.typoGuardUrl || './typo-guard.js';

  let openFlag = false;
  let lampOn = false;
  let st = loadState();
  if (!Array.isArray(st.memos)) st.memos = [];

  /* 데이터 캐시 */
  let posts = null, postsPromise = null;
  let catalog = null, catalogPromise = null;
  const chunkCache = new Map();
  let tracks = null, tracksPromise = null;

  /* 액자 슬라이드 */
  let frameList = [];
  let frameIdx = 0;
  let frameTimer = null;
  let frameLayer = 0;

  /* 카세트 오디오 (독립 요소) */
  const audio = new Audio();
  audio.preload = 'none';
  let curTrack = null;
  let playing = false;

  /* DOM 렌더 */
  panelEl.innerHTML = `
    <div class="dk-wrap">
      <div class="dk-bar">
        <div class="dk-title">🏮 내 방 <span class="dk-phase" id="dkPhase"></span></div>
        <button type="button" class="dk-close-btn" id="dkCloseBtn">나가기</button>
      </div>
      <div class="dk-stage" id="dkStage" data-phase="day">
        <img class="dk-bg" src="images/desk-room.webp?v=270101a" alt="한옥 창가 내 방" draggable="false">
        <div class="dk-window" aria-hidden="true">
          <div class="dk-sky"></div>
          <div class="dk-moon"></div>
          <div class="dk-stars">${buildStarsHtml()}</div>
        </div>
        <div class="dk-frame-art" aria-hidden="true">
          <img id="dkFrameA" alt="" draggable="false">
          <img id="dkFrameB" alt="" draggable="false">
        </div>
        <div class="dk-dim" aria-hidden="true"></div>
        <div class="dk-glow" aria-hidden="true"></div>
        <div class="dk-lamp-halo" aria-hidden="true"></div>
        <div class="dk-reel r1" aria-hidden="true"></div>
        <div class="dk-reel r2" aria-hidden="true"></div>
        <span class="dk-hint">등불을 눌러 보세요</span>

        <button type="button" class="dk-hot dk-hot-frame" id="dkBtnFrame" aria-label="벽 액자 크게 보기"></button>
        <button type="button" class="dk-hot dk-hot-lamp" id="dkBtnLamp" aria-label="한지 등불 켜고 끄기"></button>
        <button type="button" class="dk-hot dk-hot-book1" id="dkBtnBookPost" aria-label="쉬는 글 책 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-book2" id="dkBtnBookNikaya" aria-label="니까야 책 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-book3" id="dkBtnBookMemo" aria-label="메모장 일기장 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-cass" id="dkBtnCass" aria-label="카세트 재생 정지"></button>
        <button type="button" class="dk-list-btn" id="dkBtnTracks">♪ 목록</button>

        <span class="dk-tag dk-tag-frame">액자</span>
        <span class="dk-tag dk-tag-b1">쉬는 글</span>
        <span class="dk-tag dk-tag-b2">니까야</span>
        <span class="dk-tag dk-tag-b3">메모장</span>
      </div>

      <div class="dk-mini" id="dkMini" hidden>
        <button type="button" class="dk-mini-play" id="dkMiniPlay" aria-label="재생 또는 정지">▶</button>
        <div class="dk-mini-info">
          <div class="dk-mini-title" id="dkMiniTitle">—</div>
          <div class="dk-mini-sub" id="dkMiniSub">카세트</div>
        </div>
        <button type="button" class="dk-mini-btn" id="dkMiniList">목록</button>
      </div>
    </div>

    <div class="dk-ov" id="dkOvBook" hidden>
      <div class="dk-sheet" id="dkBookSheet">
        <div class="dk-sh-head">
          <div class="dk-sh-title" id="dkBookTitle">📖 책</div>
          <button type="button" class="dk-sh-x" id="dkBookClose" aria-label="닫기">✕</button>
        </div>
        <div class="dk-sh-body" id="dkBookBody"></div>
        <div class="dk-sh-foot">
          <button type="button" class="dk-nav-btn" id="dkBookPrev">‹ 이전</button>
          <span class="dk-pg-info" id="dkBookPg"></span>
          <button type="button" class="dk-nav-btn" id="dkBookNext">다음 ›</button>
        </div>
      </div>
    </div>

    <div class="dk-ov" id="dkOvTracks" hidden>
      <div class="dk-sheet">
        <div class="dk-sh-head">
          <div class="dk-sh-title">📼 카세트 목록</div>
          <button type="button" class="dk-sh-x" id="dkTrClose" aria-label="닫기">✕</button>
        </div>
        <div class="dk-sh-body" id="dkTrBody" style="padding:6px 14px"></div>
      </div>
    </div>

    <div class="dk-ov" id="dkOvFrame" hidden>
      <div class="dk-frame-full">
        <img id="dkFrameFullImg" alt="">
        <div class="dk-frame-cap">
          <span id="dkFrameFullCap" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>
          <div style="display:flex;gap:6px;flex:0 0 auto">
            <button type="button" class="dk-nav-btn" id="dkFramePrev" style="color:#f3e8d6;border-color:rgba(255,235,200,.4)">‹</button>
            <button type="button" class="dk-nav-btn" id="dkFrameNext" style="color:#f3e8d6;border-color:rgba(255,235,200,.4)">›</button>
            <button type="button" class="dk-nav-btn" id="dkFrameClose" style="color:#f3e8d6;border-color:rgba(255,235,200,.4)">닫기</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const $ = (id) => panelEl.querySelector('#' + id);
  const stage = $('dkStage');
  const phaseEl = $('dkPhase');

  function applyPhase(){
    const p = getTimePhase(getKstHour());
    stage.dataset.phase = p.id;
    phaseEl.textContent = p.label;
    return p;
  }

  function setLamp(on, withSound = false){
    lampOn = !!on;
    stage.classList.toggle('lamp-on', lampOn);
    if (withSound) playLanternSound(lampOn);
  }

  /* 데이터 로더 */
  function loadPosts(){
    if (posts) return Promise.resolve(posts);
    if (!postsPromise) {
      postsPromise = fetch('posts.json?t=' + Math.floor(Date.now()/300000))
        .then(r => r.json())
        .then(list => {
          const now = Date.now();
          const vis = (Array.isArray(list) ? list : []).filter(it => {
            if (!it.publishAt) return true;
            const t = Date.parse(it.publishAt);
            return isNaN(t) || t <= now;
          });
          /* 오래된 글부터 1쪽으로 두면 책장처럼 넘기기 자연스러움 */
          posts = vis.slice().sort((a,b) => String(a.date||'').localeCompare(String(b.date||'')) || String(a.slot||'').localeCompare(String(b.slot||'')));
          frameList = vis.filter(it => it.img).slice(0, 40);
          return posts;
        })
        .catch(() => { posts = []; frameList = []; return posts; });
    }
    return postsPromise;
  }

  function loadCatalog(){
    if (catalog) return Promise.resolve(catalog);
    if (!catalogPromise) {
      catalogPromise = fetch('nikaya/catalog.json?t=' + Math.floor(Date.now()/300000))
        .then(r => r.json())
        .then(d => { catalog = d; return d; })
        .catch(() => null);
    }
    return catalogPromise;
  }

  async function loadNikayaBySeq(seq){
    const cat = await loadCatalog();
    if (!cat || !Array.isArray(cat.chunks) || !cat.chunks.length) return null;
    const ch = cat.chunks.find(c => seq >= c.from && seq <= c.to);
    if (!ch) return null;
    if (!chunkCache.has(ch.file)) {
      try {
        const res = await fetch('nikaya/' + ch.file + (ch.rev ? '?v=' + ch.rev : ''));
        const data = await res.json();
        chunkCache.set(ch.file, Array.isArray(data) ? data : (data.items || []));
      } catch(e){
        return null;
      }
    }
    const arr = chunkCache.get(ch.file) || [];
    return arr.find(it => Number(it.seq) === Number(seq)) || null;
  }

  function loadTracks(){
    if (tracks) return Promise.resolve(tracks);
    if (!tracksPromise) {
      tracksPromise = fetch('voice-data.json?t=' + Math.floor(Date.now()/300000))
        .then(r => r.json())
        .then(d => {
          const items = Array.isArray(d) ? d : (d.items || d.tracks || []);
          tracks = items.filter(t => t && !t.hidden && t.audio);
          return tracks;
        })
        .catch(() => { tracks = []; return tracks; });
    }
    return tracksPromise;
  }

  /* 벽 액자 자동 넘김 */
  function showFrame(idx){
    if (!frameList.length) return;
    frameIdx = ((idx % frameList.length) + frameList.length) % frameList.length;
    const it = frameList[frameIdx];
    const a = $('dkFrameA'), b = $('dkFrameB');
    const nextEl = frameLayer === 0 ? b : a;
    const prevEl = frameLayer === 0 ? a : b;
    frameLayer = 1 - frameLayer;
    nextEl.onload = () => { nextEl.classList.add('on'); prevEl.classList.remove('on'); };
    nextEl.src = it.img;
    if (!$('dkOvFrame').hidden) {
      $('dkFrameFullImg').src = it.img;
      $('dkFrameFullCap').textContent = it.title || it.date || '';
    }
  }
  function startFrameLoop(){
    stopFrameLoop();
    if (!frameList.length) return;
    if (!$('dkFrameA').getAttribute('src') && !$('dkFrameB').getAttribute('src')) showFrame(0);
    frameTimer = setInterval(() => { if (openFlag) showFrame(frameIdx + 1); }, 7000);
  }
  function stopFrameLoop(){ if (frameTimer) { clearInterval(frameTimer); frameTimer = null; } }

  /* 카세트 재생기 */
  function syncMini(){
    const mini = $('dkMini');
    stage.classList.toggle('playing', playing);
    if (!curTrack) { mini.hidden = true; return; }
    mini.hidden = false;
    $('dkMiniTitle').textContent = curTrack.title || '음성공양';
    $('dkMiniSub').textContent = (playing ? '재생 중 · ' : '멈춤 · ') + (curTrack.author || '마음 쉼터');
    $('dkMiniPlay').textContent = playing ? '❚❚' : '▶';
  }
  function playTrack(tr){
    if (!tr) return;
    try { if (radio && typeof radio.stop === 'function') radio.stop(); } catch(e){}
    if (curTrack && curTrack.id === tr.id && audio.src) {
      audio.play().then(()=>{ playing = true; syncMini(); }).catch(()=> toast('재생을 시작하지 못했습니다.'));
      return;
    }
    curTrack = tr;
    st.trackId = tr.id;
    saveState(st);
    audio.src = tr.audio;
    audio.play().then(()=>{ playing = true; syncMini(); }).catch(()=> toast('재생을 시작하지 못했습니다.'));
    syncMini();
  }
  function toggleCassette(){
    if (playing) { audio.pause(); playing = false; syncMini(); return; }
    loadTracks().then(list => {
      if (!list.length) { toast('재생할 음성공양이 없습니다.'); return; }
      const chosen = curTrack || list.find(t => t.id === st.trackId) || list[0];
      playTrack(chosen);
    });
  }
  audio.addEventListener('ended', () => {
    if (!tracks || !tracks.length || !curTrack) { playing = false; syncMini(); return; }
    const i = tracks.findIndex(t => t.id === curTrack.id);
    const next = tracks[(i + 1) % tracks.length];
    playTrack(next);
  });
  audio.addEventListener('pause', () => { playing = false; syncMini(); });
  audio.addEventListener('play',  () => { playing = true; syncMini(); });

  function openTrackList(){
    $('dkOvTracks').hidden = false;
    const body = $('dkTrBody');
    body.innerHTML = '<div style="padding:18px;text-align:center;opacity:.65">불러오는 중…</div>';
    loadTracks().then(list => {
      if (!list.length) { body.innerHTML = '<div style="padding:18px;text-align:center;opacity:.65">등록된 곡이 없습니다.</div>'; return; }
      body.innerHTML = list.map(t => {
        const cur = curTrack && curTrack.id === t.id;
        return `<div class="dk-tr ${cur ? 'cur' : ''}" data-tid="${esc(t.id)}">
          <span class="dk-tr-ico">${cur && playing ? '🔊' : (t.kind === 'narration' ? '📖' : '🎵')}</span>
          <div class="dk-tr-info">
            <div class="dk-tr-name">${esc(t.title)}</div>
            <div class="dk-tr-sub">${esc(t.author || '')}${t.kind === 'narration' ? ' · 낭독' : ' · 노래'}</div>
          </div>
        </div>`;
      }).join('');
      body.querySelectorAll('.dk-tr').forEach(row => {
        row.addEventListener('click', () => {
          const tr = list.find(x => x.id === row.dataset.tid);
          if (tr) { playTrack(tr); $('dkOvTracks').hidden = true; }
        });
      });
    });
  }

  /* 펼친 책 공통 상태 (swipe 좌우 넘김) */
  let bookMode = null; // 'post' | 'nikaya' | 'memo'
  let bookIdx = 0;
  let bookMax = 0;
  let bookSwipeX = null;

  const bookBody = $('dkBookBody');
  const bookPrev = $('dkBookPrev');
  const bookNext = $('dkBookNext');
  const bookPg   = $('dkBookPg');

  async function renderBook(){
    if (bookMode === 'post') {
      const list = await loadPosts();
      bookMax = list.length;
      if (!list.length) {
        bookBody.innerHTML = '<p style="opacity:.7">아직 펼쳐 볼 글이 없습니다.</p>';
        bookPg.textContent = '0 / 0';
        bookPrev.disabled = bookNext.disabled = true;
        return;
      }
      if (bookIdx < 0) bookIdx = 0;
      if (bookIdx >= list.length) bookIdx = list.length - 1;
      const p = list[bookIdx];
      st.postKey = (p.date || '') + '_' + (p.slot || '');
      saveState(st);
      bookBody.innerHTML = `
        ${p.img ? `<img src="${esc(p.img)}" alt="">` : ''}
        <h4>${esc(p.title || '')}</h4>
        <div class="dk-sh-meta">${esc(p.date || '')}${p.source ? ' · ' + esc(p.source) : ''}</div>
        <div class="dk-sh-text">${esc(p.body || '')}</div>
      `;
      bookBody.scrollTop = 0;
      bookPg.textContent = `${bookIdx + 1} / ${list.length}`;
      bookPrev.disabled = bookIdx <= 0;
      bookNext.disabled = bookIdx >= list.length - 1;
    } else if (bookMode === 'nikaya') {
      const cat = await loadCatalog();
      const total = cat ? Number(cat.lastSeq || 0) : 0;
      bookMax = total;
      if (!total) {
        bookBody.innerHTML = '<p style="opacity:.7">니까야 목록을 불러오지 못했습니다.</p>';
        bookPg.textContent = '0 / 0';
        bookPrev.disabled = bookNext.disabled = true;
        return;
      }
      if (bookIdx < 1) bookIdx = 1;
      if (bookIdx > total) bookIdx = total;
      bookBody.innerHTML = '<p style="opacity:.65;text-align:center;padding:24px 0">펼치는 중…</p>';
      const it = await loadNikayaBySeq(bookIdx);
      if (!it) {
        bookBody.innerHTML = '<p style="opacity:.7">이 편을 불러오지 못했습니다.</p>';
      } else {
        st.nikayaSeq = Number(it.seq);
        saveState(st);
        const bodyTxt = Array.isArray(it.body)
          ? it.body.map(b => typeof b === 'string' ? b : (b.text || b.ko || '')).join('\n\n')
          : String(it.body || '');
        bookBody.innerHTML = `
          <div class="dk-sh-meta">${esc(it.group || '')} · ${esc(it.id || '')}</div>
          <h4>${esc(it.title || '')}</h4>
          ${it.sub ? `<div class="dk-sh-meta" style="margin-bottom:14px">${esc(it.sub)}</div>` : ''}
          <div class="dk-sh-text">${esc(bodyTxt)}</div>
        `;
        bookBody.scrollTop = 0;
      }
      bookPg.textContent = `${bookIdx} / ${total}`;
      bookPrev.disabled = bookIdx <= 1;
      bookNext.disabled = bookIdx >= total;
    } else if (bookMode === 'memo') {
      if (!st.memos.length) {
        const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
        st.memos.push({ id: 'm-' + Date.now(), date: today, text: '' });
        bookIdx = 0;
        saveState(st);
      }
      if (bookIdx < 0) bookIdx = 0;
      if (bookIdx >= st.memos.length) bookIdx = st.memos.length - 1;
      st.memoIdx = bookIdx;
      saveState(st);
      const m = st.memos[bookIdx];
      bookBody.innerHTML = `
        <div class="dk-sh-meta" style="display:flex;justify-content:space-between;align-items:center">
          <span>${esc(m.date || '')}</span>
          <button type="button" class="dk-nav-btn" id="dkMemoNew" style="padding:2px 10px;font-size:11.5px">+ 새 쪽</button>
        </div>
        <textarea class="dk-memo-ta" id="dkMemoTa" placeholder="오늘 마음에 남은 한 줄을 조용히 적어 보세요. (내 폰에만 저장됩니다)">${esc(m.text || '')}</textarea>
        <div class="dk-memo-actions">
          ${st.memos.length > 1 ? '<button type="button" class="dk-btn-del" id="dkMemoDel">이 쪽 지우기</button>' : ''}
          <button type="button" class="dk-btn-gold" id="dkMemoSave">저장</button>
        </div>
      `;
      bookPg.textContent = `${bookIdx + 1} / ${st.memos.length}`;
      bookPrev.disabled = bookIdx <= 0;
      bookNext.disabled = bookIdx >= st.memos.length - 1;

      const ta = bookBody.querySelector('#dkMemoTa');
      ta.addEventListener('input', () => { m.text = ta.value; saveState(st); });
      bookBody.querySelector('#dkMemoSave').addEventListener('click', () => {
        m.text = ta.value; saveState(st); toast('내 방 메모장에 저장했습니다.');
      });
      bookBody.querySelector('#dkMemoNew').addEventListener('click', () => {
        const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
        st.memos.push({ id: 'm-' + Date.now(), date: today, text: '' });
        bookIdx = st.memos.length - 1;
        saveState(st); renderBook();
      });
      const delBtn = bookBody.querySelector('#dkMemoDel');
      if (delBtn) delBtn.addEventListener('click', () => {
        if (!confirm('이 메모 쪽을 지울까요?')) return;
        st.memos.splice(bookIdx, 1);
        bookIdx = Math.max(0, bookIdx - 1);
        saveState(st); renderBook();
      });
      /* 기존 맞춤법 검사기 있으면 가볍게 연결 */
      import(typoGuardUrl).then(mod => {
        if (mod && typeof mod.attachTypoGuard === 'function') {
          mod.attachTypoGuard(ta, { label: '내 방 메모장' });
        }
      }).catch(()=>{});
    }
  }

  async function openBook(mode){
    bookMode = mode;
    $('dkOvBook').hidden = false;
    if (mode === 'post') {
      $('dkBookTitle').textContent = '📗 쉬는 글 책';
      const list = await loadPosts();
      const found = st.postKey ? list.findIndex(p => (p.date + '_' + p.slot) === st.postKey) : -1;
      bookIdx = found >= 0 ? found : Math.max(0, list.length - 1);
    } else if (mode === 'nikaya') {
      $('dkBookTitle').textContent = '📙 니까야 책';
      bookIdx = Math.max(1, Number(st.nikayaSeq || 1));
    } else {
      $('dkBookTitle').textContent = '📕 메모장 · 일기장';
      bookIdx = Number(st.memoIdx || 0);
    }
    renderBook();
  }

  function stepBook(delta){
    if (bookMode === 'nikaya') {
      const next = bookIdx + delta;
      if (next >= 1 && next <= bookMax) { bookIdx = next; renderBook(); }
    } else {
      const next = bookIdx + delta;
      if (next >= 0 && next < (bookMode === 'memo' ? st.memos.length : bookMax)) { bookIdx = next; renderBook(); }
    }
  }

  /* 좌우 스와이프 */
  bookBody.addEventListener('touchstart', e => {
    if (e.target && e.target.tagName === 'TEXTAREA') { bookSwipeX = null; return; }
    bookSwipeX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
  }, { passive: true });
  bookBody.addEventListener('touchend', e => {
    if (bookSwipeX == null) return;
    const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : bookSwipeX;
    const dx = endX - bookSwipeX;
    bookSwipeX = null;
    if (Math.abs(dx) > 54) stepBook(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* 이벤트 연결 */
  $('dkBtnLamp').addEventListener('click', () => setLamp(!lampOn, true));
  $('dkBtnFrame').addEventListener('click', () => {
    if (!frameList.length) return;
    showFrame(frameIdx);
    $('dkOvFrame').hidden = false;
  });
  $('dkBtnBookPost').addEventListener('click', () => openBook('post'));
  $('dkBtnBookNikaya').addEventListener('click', () => openBook('nikaya'));
  $('dkBtnBookMemo').addEventListener('click', () => openBook('memo'));
  $('dkBtnCass').addEventListener('click', toggleCassette);
  $('dkBtnTracks').addEventListener('click', openTrackList);
  $('dkMiniPlay').addEventListener('click', toggleCassette);
  $('dkMiniList').addEventListener('click', openTrackList);
  $('dkCloseBtn').addEventListener('click', () => {
    if (typeof ctx.onClose === 'function') ctx.onClose();
    else { close(); history.back(); }
  });

  $('dkBookClose').addEventListener('click', () => { $('dkOvBook').hidden = true; });
  $('dkBookPrev').addEventListener('click', () => stepBook(-1));
  $('dkBookNext').addEventListener('click', () => stepBook(1));
  $('dkOvBook').addEventListener('click', e => { if (e.target === $('dkOvBook')) $('dkOvBook').hidden = true; });

  $('dkTrClose').addEventListener('click', () => { $('dkOvTracks').hidden = true; });
  $('dkOvTracks').addEventListener('click', e => { if (e.target === $('dkOvTracks')) $('dkOvTracks').hidden = true; });

  $('dkFrameClose').addEventListener('click', () => { $('dkOvFrame').hidden = true; });
  $('dkFramePrev').addEventListener('click', () => showFrame(frameIdx - 1));
  $('dkFrameNext').addEventListener('click', () => showFrame(frameIdx + 1));
  $('dkOvFrame').addEventListener('click', e => { if (e.target === $('dkOvFrame')) $('dkOvFrame').hidden = true; });

  function open(){
    openFlag = true;
    applyPhase();
    /* 저녁·밤에 들어오면 어두운 상태로 맞이 → 직접 등불 켜기! */
    setLamp(false, false);
    loadPosts().then(() => startFrameLoop());
    syncMini();
  }
  function close(){
    openFlag = false;
    setLamp(false, false); /* 나갈 때 등불 자동 끄기 */
    stopFrameLoop();
    $('dkOvBook').hidden = true;
    $('dkOvTracks').hidden = true;
    $('dkOvFrame').hidden = true;
  }
  function handlePopState(){
    if (!$('dkOvBook').hidden)   { $('dkOvBook').hidden = true; return true; }
    if (!$('dkOvTracks').hidden) { $('dkOvTracks').hidden = true; return true; }
    if (!$('dkOvFrame').hidden)  { $('dkOvFrame').hidden = true; return true; }
    return false;
  }

  return { open, close, isOpen: () => openFlag, handlePopState };
}
