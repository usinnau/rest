/* desk.js v270102-2005b — 내 방 (한옥 창가 · 단독 여닫이 창문 2짝 · 꺼진/켜진 등불 · 책상 위 촛불 · 자동 액자 · 펼친 책 3권 · 연재 책 2권 · 선택곡/랜덤 카세트)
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
  return { postKey: '', nikayaSeq: 1, memoIdx: 0, memos: [], trackId: '', winL: 0.45, winR: 0.45, motto: '가화만사성', frameImg: '', candle: { on: false, litAt: 0, usedMs: 0 } };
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

function getSeasonSunInfo(now){
  const d = now || new Date();
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hour12: false, hour: 'numeric', minute: 'numeric' }).formatToParts(d);
  const getP = k => parseInt((parts.find(x => x.type === k) || {}).value || '0', 10);
  const hr = (getP('hour') % 24) + getP('minute') / 60;
  const doy = Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);
  const s = Math.sin(2 * Math.PI * (doy - 80) / 365);
  return { hr, s, sunrise: 6.35 - s * 1.15, sunset: 18.65 + s * 1.25 };
}
function getTimePhase(h){
  const info = getSeasonSunInfo();
  const hr = (typeof h === 'number' && !Number.isInteger(h)) ? h : info.hr;
  if (hr >= info.sunrise - (0.75 + info.s * 0.15) && hr < info.sunrise - 0.3) return { id: 'dawn', label: '새벽빛', dark: true };
  if (hr >= info.sunrise - 0.3 && hr < 11) return { id: 'morning', label: '아침 햇살', dark: false };
  if (hr >= 11 && hr < info.sunset - (1.5 + info.s * 0.5)) return { id: 'day', label: '맑은 낮', dark: false };
  if (hr >= info.sunset - (1.5 + info.s * 0.5) && hr < info.sunset - (0.35 + info.s * 0.1)) return { id: 'afternoon', label: '늦은 오후', dark: false };
  if (hr >= info.sunset - (0.35 + info.s * 0.1) && hr < info.sunset + (0.45 + info.s * 0.1)) return { id: 'dusk', label: '저녁 노을', dark: true };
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

    const note = (freq, offset, dur, vol, type = 'triangle') => {
      const o = _ac.createOscillator();
      const f = _ac.createBiquadFilter();
      const g = _ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now + offset);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(freq * 2.8, now + offset);
      f.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.12), now + offset + dur);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(vol, now + offset + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      o.connect(f); f.connect(g); g.connect(_ac.destination);
      o.start(now + offset); o.stop(now + offset + dur + 0.03);
    };

    if (on) {
      /* 켤 때: 옛스러운 '또-도-롱~' (따뜻한 오음 상승 울림) */
      note(392, 0.00, 0.24, 0.11, 'triangle'); /* 또 */
      note(494, 0.08, 0.28, 0.10, 'triangle'); /* 도 */
      note(659, 0.16, 0.56, 0.12, 'sine');     /* 롱~ */
      note(1318, 0.16, 0.42, 0.03, 'sine');    /* 맑은 배음 */
    } else {
      /* 끌 때: 내려앉는 '도-롱… 툭' (부드러운 하강 + 낮은 나무 여운) */
      note(494, 0.00, 0.20, 0.08, 'triangle'); /* 도 */
      note(330, 0.08, 0.34, 0.07, 'sine');     /* 롱… */
      note(156, 0.19, 0.10, 0.11, 'triangle'); /* 툭 */
    }
  } catch(e){}
}

/* 부드러운 촛불 켜짐/꺼짐 소리 (등불·라디오와 완전 별개) */
function playCandleSound(on){
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_ac) _ac = new AC();
    if (_ac.state === 'suspended') _ac.resume().catch(()=>{});
    const now = _ac.currentTime;
    const len = Math.floor(_ac.sampleRate * (on ? 0.16 : 0.22));
    const buf = _ac.createBuffer(1, len, _ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = _ac.createBufferSource();
    src.buffer = buf;
    const filt = _ac.createBiquadFilter();
    filt.type = on ? 'bandpass' : 'lowpass';
    filt.frequency.setValueAtTime(on ? 1400 : 520, now);
    filt.frequency.exponentialRampToValueAtTime(on ? 2400 : 180, now + (on ? 0.12 : 0.2));
    const gain = _ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(on ? 0.08 : 0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (on ? 0.16 : 0.22));
    src.connect(filt); filt.connect(gain); gain.connect(_ac.destination);
    src.start(now);
  } catch(e){}
}

/* 부드러운 한지 창호지 미닫이 소리 (스르륵) */
function playWindowSound(closing){
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_ac) _ac = new AC();
    if (_ac.state === 'suspended') _ac.resume().catch(()=>{});
    const now = _ac.currentTime;
    const dur = 0.28;
    const len = Math.floor(_ac.sampleRate * dur);
    const buf = _ac.createBuffer(1, len, _ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.5;
    }
    const src = _ac.createBufferSource();
    src.buffer = buf;
    const filt = _ac.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(closing ? 680 : 520, now);
    filt.frequency.linearRampToValueAtTime(closing ? 420 : 760, now + dur);
    filt.Q.value = 1.6;
    const gain = _ac.createGain();
    gain.gain.setValueAtTime(0.09, now);
    src.connect(filt); filt.connect(gain); gain.connect(_ac.destination);
    src.start(now);
  } catch(e){}
}

function getSavedVoiceIds(){
  try {
    const arr = JSON.parse(localStorage.getItem('shimteo.voice.sel') || '[]');
    if (Array.isArray(arr) && arr.length) return arr.map(String);
  } catch(e){}
  return [];
}

function injectStyles(){
  if (document.getElementById('desk-styles')) return;
  const s = document.createElement('style');
  s.id = 'desk-styles';
  s.textContent = `
html.dk-forced-dark body{
  background:
    repeating-linear-gradient(45deg, rgba(212,182,126,.042) 0 1px, transparent 1px 16px),
    repeating-linear-gradient(-45deg, rgba(212,182,126,.042) 0 1px, transparent 1px 16px),
    radial-gradient(ellipse at 50% 10%, #2a241d 0%, #171310 66%, #100d0a 100%) !important}
#panel-desk{padding:8px 0 28px;background:transparent}
.dk-wrap{position:relative;max-width:460px;margin:0 auto;padding:8px 0 16px}
.dk-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;padding:0 2px}
.dk-title{font-family:'Hahmlet',serif;font-size:16px;font-weight:600;color:var(--ink,#2d2720);display:flex;align-items:center;gap:6px}
.dk-phase{font-size:11.5px;color:var(--ink-soft,#7a6e60);background:color-mix(in srgb,var(--card,#fff) 80%,transparent);border:1px solid var(--line,#e2d8ca);border-radius:999px;padding:3px 9px;white-space:nowrap}
.dk-close-btn{border:1px solid var(--line,#e2d8ca);background:var(--card,#fff);color:var(--ink,#2d2720);border-radius:999px;padding:4px 11px;font-size:12px;font-weight:600;cursor:pointer}

/* 방 무대: 비율 고정(760×1013 = 3:4) */
.dk-stage{position:relative;width:100%;aspect-ratio:3/4;border-radius:18px;overflow:hidden;box-shadow:0 12px 32px rgba(28,22,15,.18);background:#1b1815;user-select:none;-webkit-tap-highlight-color:transparent}
.dk-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}

/* 창틀 전체(40.3%..87.2%): 뒤는 기울기에 반응하는 창밖 풍경, 앞은 실제 창짝 2개 독립 드래그 */
.dk-window{position:absolute;left:40.3%;top:20.4%;width:46.9%;height:35.2%;overflow:hidden;z-index:2;border-radius:1px;background:#1c253b}
.dk-outside{position:absolute;inset:-16px;transition:transform .16s ease-out;will-change:transform;z-index:1}
.dk-outside-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;transition:filter .8s ease}
.dk-sky{position:absolute;inset:0;transition:background .8s ease,opacity .8s ease}
.dk-stage[data-phase="morning"] .dk-outside-img{filter:brightness(1.06) sepia(.18) saturate(1.05)}
.dk-stage[data-phase="morning"] .dk-sky{background:linear-gradient(180deg,rgba(255,214,170,.36),rgba(255,244,218,.12) 60%,transparent)}
.dk-stage[data-phase="day"] .dk-outside-img{filter:brightness(1.08) saturate(1.12)}
.dk-stage[data-phase="day"] .dk-sky{background:linear-gradient(180deg,rgba(140,204,248,.22),transparent 65%)}
.dk-stage[data-phase="dawn"] .dk-outside-img{filter:brightness(.62) sepia(.18) hue-rotate(-8deg) saturate(1.05)}
.dk-stage[data-phase="afternoon"] .dk-outside-img{filter:brightness(.92) sepia(.22) saturate(1.1)}
.dk-stage[data-phase="dusk"] .dk-outside-img{filter:brightness(.78) sepia(.28) hue-rotate(-14deg) saturate(1.2)}
.dk-stage[data-phase="dusk"] .dk-sky{background:linear-gradient(180deg,rgba(78,60,118,.40),rgba(235,140,86,.30) 60%,transparent)}
.dk-stage[data-phase="night"] .dk-outside-img{filter:brightness(.36) contrast(1.15) hue-rotate(12deg) saturate(.75)}
.dk-stage[data-phase="night"] .dk-sky{background:linear-gradient(180deg,rgba(8,14,34,.58),rgba(16,24,54,.38) 65%,rgba(12,18,34,.22))}
.dk-hills{position:absolute;left:0;right:0;bottom:0;height:28%;
  background:radial-gradient(ellipse 36% 65% at 18% 95%,rgba(34,48,46,.82),transparent 70%),
             radial-gradient(ellipse 42% 72% at 52% 98%,rgba(28,42,44,.88),transparent 72%),
             radial-gradient(ellipse 38% 60% at 86% 94%,rgba(36,50,46,.82),transparent 70%)}
.dk-stage[data-phase="night"] .dk-hills{opacity:.92;filter:brightness(.55)}
.dk-sun-sky{position:absolute;inset:0;pointer-events:none;z-index:2;clip-path:polygon(0% 0%, 100% 0%, 99.8% 52.3%, 97.3% 51.4%, 94.8% 51.2%, 92.3% 50.1%, 89.8% 51.2%, 87.3% 58.1%, 84.8% 58.1%, 82.3% 55.3%, 79.8% 55.3%, 77.3% 56.8%, 74.8% 56.8%, 72.3% 56.8%, 69.8% 55.8%, 67.3% 55.8%, 64.8% 62.3%, 62.3% 63.0%, 59.8% 63.3%, 57.3% 63.6%, 54.8% 64.3%, 52.3% 64.6%, 50.0% 65.6%, 47.5% 65.6%, 45.0% 64.1%, 42.5% 61.8%, 40.0% 61.2%, 37.5% 61.2%, 35.0% 61.2%, 32.5% 61.5%, 30.0% 61.8%, 27.5% 61.8%, 25.0% 60.2%, 22.5% 58.1%, 20.0% 58.1%, 17.5% 58.9%, 15.0% 58.9%, 12.5% 60.7%, 10.0% 60.7%, 7.5% 60.5%, 5.0% 60.5%, 2.5% 61.0%, 0.0% 67.6%)}
.dk-sun{position:absolute;width:168px;height:168px;transform:translate(-50%,-50%);pointer-events:none;display:none;transition:left .8s ease,top .8s ease,opacity .5s ease;will-change:left,top}
.dk-sun img{width:100%;height:100%;display:block;pointer-events:none}
.dk-sun .sun-low{display:none}
.dk-sun.low .sun-hi{display:none}
.dk-sun.low .sun-low{display:block}
.dk-moon{position:absolute;left:calc(61.5% - 12px);top:calc(25.5% - 12px);width:48px;height:48px;z-index:5;opacity:0;pointer-events:none;transition:opacity .8s ease;filter:drop-shadow(0 0 5px rgba(255,246,216,.95)) drop-shadow(0 0 13px rgba(255,240,200,.55));-webkit-mask-image:radial-gradient(circle at center,#000 52%,rgba(0,0,0,.55) 68%,transparent 78%);mask-image:radial-gradient(circle at center,#000 52%,rgba(0,0,0,.55) 68%,transparent 78%)}
.dk-moon svg{width:24px;height:24px;display:block;margin:12px}
.dk-stage[data-phase="night"] .dk-moon{opacity:1}
.dk-stage[data-phase="dusk"] .dk-moon{opacity:.85}
.dk-stage[data-phase="dawn"] .dk-moon{opacity:.5}
.dk-stage[data-phase="night"].lamp-on .dk-moon,.dk-stage[data-phase="dusk"].lamp-on .dk-moon{opacity:.45}
.dk-stage.has-sun .dk-moon{opacity:0 !important}
.dk-stars{position:absolute;inset:0;opacity:0;transition:opacity .8s ease}
.dk-stage[data-phase="night"] .dk-stars{opacity:1}
.dk-star{position:absolute;border-radius:50%;background:#fff8e1;box-shadow:0 0 4px rgba(255,248,225,.85);animation:dkTwinkle var(--d,3.2s) ease-in-out infinite var(--del,0s)}
@keyframes dkTwinkle{0%,100%{opacity:.28;transform:scale(.85)}50%{opacity:1;transform:scale(1.22)}}
.dk-win-leaf{position:absolute;top:0;height:100%;width:50.2%;object-fit:fill;display:block;z-index:4;
  cursor:grab;touch-action:none;user-select:none;-webkit-user-drag:none;
  box-shadow:0 0 8px rgba(20,14,8,.35)}
.dk-win-leaf:active{cursor:grabbing}
.dk-win-leaf.left{left:0}
.dk-win-leaf.right{right:0}

/* 벽 나무 액자 속 자동 넘김 그림 */
.dk-frame-art{position:absolute;left:9.3%;top:29.9%;width:14.4%;height:14.6%;overflow:visible;border-radius:1px;z-index:2;pointer-events:none;background:#efe7da;box-shadow:inset 0 0 4px rgba(60,42,20,.18)}
.dk-frame-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:none}
.dk-frame-art img.on{opacity:1}
.dk-frame-art::after{content:'';position:absolute;left:-16%;right:-16%;top:-11%;bottom:-11%;z-index:3;pointer-events:none;opacity:0;transition:opacity .6s ease;background:radial-gradient(ellipse 130% 80% at 28% 112%,rgba(255,196,96,.62),rgba(255,176,74,.28) 42%,rgba(255,160,60,.08) 68%,transparent 88%),linear-gradient(112deg,transparent 42%,rgba(255,236,190,.22) 72%,rgba(255,220,160,.08) 88%,transparent 100%)}
.dk-stage.candle-on:not(.lamp-on) .dk-frame-art::after{opacity:1}

/* 방 어둠 덮개 (들어가면 불 꺼진 상태 — 시간대별 자연스러운 어두움) */
.dk-dim{position:absolute;inset:0;pointer-events:none;z-index:3;transition:opacity .7s ease,background .7s ease;opacity:1}
.dk-stage{--dk-b:1;--dk-lb:1;--dk-sb:1;--dk-cb:1}
.dk-stage[data-phase="morning"]:not(.lamp-on){--dk-b:.95;--dk-lb:.96;--dk-sb:.95;--dk-cb:.96}
.dk-stage[data-phase="day"]:not(.lamp-on){--dk-b:1;--dk-lb:1;--dk-sb:1;--dk-cb:1}
.dk-stage[data-phase="dawn"]:not(.lamp-on),.dk-stage[data-phase="afternoon"]:not(.lamp-on){--dk-b:.66;--dk-lb:.78;--dk-sb:.72;--dk-cb:.75}
.dk-stage[data-phase="dusk"]:not(.lamp-on){--dk-b:.52;--dk-lb:.74;--dk-sb:.62;--dk-cb:.70}
.dk-stage[data-phase="night"]:not(.lamp-on){--dk-b:.42;--dk-lb:.64;--dk-sb:.48;--dk-cb:.56}
.dk-stage.lamp-on{--dk-b:1;--dk-lb:1;--dk-sb:1;--dk-cb:1}
.dk-lamp-front{filter:brightness(var(--dk-lb))}
.dk-lamp-cord{filter:brightness(var(--dk-cb))}
.dk-book-img{filter:brightness(var(--dk-b)) drop-shadow(0 3px 5px rgba(18,12,6,.40))}
.dk-scroll-btn{filter:brightness(var(--dk-sb))}
.dk-tape-stack{filter:brightness(var(--dk-b))}
.dk-stage[data-phase="morning"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(28,24,20,.05),rgba(24,20,16,.11));opacity:1}
.dk-stage[data-phase="day"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(26,24,20,.01),rgba(22,19,15,.05));opacity:1}
.dk-stage[data-phase="dawn"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(30,28,48,.42),rgba(22,20,34,.50));opacity:1}
.dk-stage[data-phase="afternoon"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(52,36,24,.38),rgba(38,26,18,.46));opacity:1}
.dk-stage[data-phase="dusk"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(28,22,42,.54),rgba(18,14,24,.66));opacity:1}
.dk-stage[data-phase="night"]:not(.lamp-on) .dk-dim{background:linear-gradient(180deg,rgba(10,12,24,.70),rgba(8,9,18,.80));opacity:1}
.dk-stage.lamp-on .dk-dim{opacity:.12}

/* 등불 켜졌을 때 방 전체에 퍼지는 따뜻한 호박빛 */
.dk-glow{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;opacity:0;transition:opacity .65s ease;display:block}
.dk-stage.lamp-on .dk-glow{opacity:1}
.dk-stage[data-phase="morning"].lamp-on .dk-glow,.dk-stage[data-phase="day"].lamp-on .dk-glow{opacity:.68}

/* 책상 위 구석 독립 소원촛불 (꺼졌을 땐 불꽃을 가리고 검은 심지만 표시) */
.dk-candle-wrap{position:absolute;left:5.8%;top:71.2%;width:11.8%;z-index:6;pointer-events:none;transform-origin:center bottom;filter:drop-shadow(0 3px 4px rgba(16,10,6,.52))}
#dkCandleImg{width:100%;display:block;opacity:.88;transition:opacity .45s,filter .45s}
/* desk-c1~c4.webp 자체에 불꽃 없는 깨끗한 긴 검은 심지 포함 */
.dk-stage.candle-on #dkCandleImg{opacity:1;filter:brightness(1.08)}
.dk-candle-flame{position:absolute;left:50%;top:-4.5%;width:12px;height:26px;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity .45s;display:block}
.dk-stage.candle-on .dk-candle-flame{opacity:1;animation:dkFlicker 1.9s ease-in-out infinite alternate}
@keyframes dkFlicker{0%{transform:translateX(-50%) scale(1,.96) rotate(-2deg)}50%{transform:translateX(-48%) scale(.96,1.06) rotate(2deg)}100%{transform:translateX(-52%) scale(1.04,.94) rotate(-1deg)}}
.dk-candle-glow{position:absolute;left:11.7%;top:71.8%;width:70%;height:auto;transform:translate(-50%,-50%);pointer-events:none;z-index:4;opacity:0;transition:opacity .6s ease;display:block}
.dk-stage.candle-on .dk-candle-glow{opacity:1}
.dk-hot-candle{left:4.8%;top:71.4%;width:13.0%;height:22.8%;border-radius:14px}
.dk-tag-candle{left:18.4%;top:83.0%}

.dk-lamp-front{position:absolute;left:78.2%;top:15.4%;width:12.0%;height:15.2%;z-index:6;pointer-events:none;transition:filter .5s ease}
.dk-lamp-cord{position:absolute;left:83.912%;top:0;width:0.579%;height:16.146%;z-index:9;pointer-events:none;display:block;transition:filter .5s ease}
.dk-stage.lamp-on .dk-lamp-front{filter:brightness(1.22) drop-shadow(0 0 12px rgba(255,212,118,.8))}
/* 등불 자체 은은한 숨결 */
.dk-lamp-halo{position:absolute;left:76.8%;top:14.2%;width:15%;height:auto;pointer-events:none;z-index:5;opacity:0;transition:opacity .6s ease;display:block}
.dk-stage.lamp-on .dk-lamp-halo{opacity:1;animation:dkBreath 3.6s ease-in-out infinite}
@keyframes dkBreath{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.09);opacity:1}}

/* 카세트 릴 회전 */
.dk-reel{position:absolute;width:4.4%;aspect-ratio:1/1;border-radius:50%;pointer-events:none;z-index:5;transform:translate(-50%,-50%);
  border:1.5px dashed rgba(50,40,30,.55);opacity:0;transition:opacity .3s}
.dk-reel.r1{left:78.0%;top:73.8%}
.dk-reel.r2{left:84.8%;top:74.9%}
.dk-stage.playing .dk-reel{opacity:.9;animation:dkSpin 2.6s linear infinite}
@keyframes dkSpin{from{transform:translate(-50%,-50%) rotate(0deg)}to{transform:translate(-50%,-50%) rotate(360deg)}}
/* 카세트 재생 LED (등 켜짐/꺼짐 무관하게 항상 위에 표시) */
.dk-cass-led{position:absolute;left:80.98%;top:78.26%;width:1.4%;aspect-ratio:1/1;border-radius:50%;transform:translate(-50%,-50%);
  pointer-events:none;z-index:9;background:radial-gradient(circle at 38% 35%,#4a3e38,#241c18);box-shadow:inset 0 0 1px rgba(0,0,0,.7);opacity:.62;transition:opacity .3s ease,background .3s ease,box-shadow .3s ease}
.dk-stage.playing .dk-cass-led{background:radial-gradient(circle at 38% 35%,#ffd4c8 0%,#ff5c3d 50%,#c42814 100%);
  box-shadow:0 0 4px #ff5c3d,0 0 9px rgba(255,92,61,.75),0 0 15px rgba(255,120,80,.4);animation:dkLedBlink 2.4s ease-in-out infinite}
@keyframes dkLedBlink{0%,100%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}50%{opacity:.28;transform:translate(-50%,-50%) scale(.94)}}

/* 투명 터치 영역들 */
/* 세워진 연재 책 2권 (촛불 ~ 나무 기둥 사이 책상 위 안착) */
.dk-book-img{position:absolute;height:auto;pointer-events:none;transform-origin:center center;transition:transform .8s cubic-bezier(.22,.8,.28,1),filter .5s ease,opacity .45s ease}
.dk-book-tea{left:21.6%;top:62.4%;width:10.6%;z-index:3;filter:brightness(var(--dk-b)) drop-shadow(0 3px 5px rgba(18,12,6,.45))}
.dk-book-buddha{left:26.8%;top:61.6%;width:9.4%;z-index:3;filter:brightness(var(--dk-b)) drop-shadow(0 3px 5px rgba(18,12,6,.45))}
.dk-book-post{left:22.4%;top:75.2%;width:19.0%;z-index:4;filter:brightness(var(--dk-b)) drop-shadow(0 2px 4px rgba(18,12,6,.38))}
.dk-book-nikaya{left:37.6%;top:74.4%;width:17.4%;z-index:5;filter:brightness(var(--dk-b)) drop-shadow(0 2px 4px rgba(18,12,6,.38))}
.dk-book-memo{left:52.6%;top:75.0%;width:19.2%;z-index:6;filter:brightness(var(--dk-b)) drop-shadow(0 3px 5px rgba(18,12,6,.42))}
.dk-book-memo img{width:100%;height:auto;display:block;pointer-events:none}
.dk-memo-yr{position:absolute;left:51.0%;top:42.5%;transform:translate(-50%,-50%) rotate(-14.2deg) skewX(28deg) scaleY(0.84);font-family:'Hahmlet','Noto Serif KR',serif;font-size:clamp(6.8px,1.75vw,9px);font-weight:600;letter-spacing:.08em;color:rgba(229,202,138,.88);text-shadow:0 1px 1px rgba(40,20,10,.45);pointer-events:none;white-space:nowrap;line-height:1}
.dk-book-img.is-pulling{z-index:18 !important;will-change:transform;filter:brightness(1.06) drop-shadow(0 18px 26px rgba(10,6,3,.68)) !important}
.dk-book-tea.is-pulling{transform:translate3d(68%,-58%,0) scale(1.95) rotate(-4deg)}
.dk-book-buddha.is-pulling{transform:translate3d(40%,-60%,0) scale(1.95) rotate(3deg)}
.dk-book-post.is-pulling{transform:translate3d(52%,-112%,0) scale(1.82) rotate(-4deg)}
.dk-book-nikaya.is-pulling{transform:translate3d(10%,-108%,0) scale(1.88) rotate(2deg)}
.dk-book-memo.is-pulling{transform:translate3d(-40%,-110%,0) scale(1.78) rotate(4deg)}
.dk-hot-series-tea{left:21.8%;top:61.6%;width:5.8%;height:13.2%}
.dk-hot-series-buddha{left:28.4%;top:61.4%;width:7.4%;height:14.2%}

/* 문고판 종이책 속지 (산사 찻자리 · 흙길 위의 붓다) */
.dk-sheet.book-series_tea .dk-sh-body,
.dk-sheet.book-series_buddha .dk-sh-body{font-family:var(--serif,'Hahmlet',serif);padding:20px 22px 34px;line-height:1.92;background-color:#faf4e6;background-image:linear-gradient(90deg,rgba(120,90,48,.07) 0%,transparent 16px,transparent calc(100% - 10px),rgba(120,90,48,.04) 100%)}
body.dark .dk-sheet.book-series_tea .dk-sh-body,
body.dark .dk-sheet.book-series_buddha .dk-sh-body{background-color:#1f1a14;background-image:linear-gradient(90deg,rgba(0,0,0,.22) 0%,transparent 18px)}
.dk-sr-kicker{font-size:11px;letter-spacing:.12em;color:#856846;text-align:center;margin:2px 0 6px}
body.dark .dk-sr-kicker{color:#c9a678}
.dk-sr-title{margin:0;text-align:center;font-size:18px;font-weight:700;letter-spacing:-.02em;line-height:1.4}
.dk-sr-rule{width:42px;height:1px;background:rgba(133,104,70,.42);margin:12px auto 18px;border:0}
.dk-sr-img{display:block;width:100%;max-width:360px;margin:0 auto 20px;border-radius:8px;opacity:.96;box-shadow:0 2px 10px rgba(48,34,18,.08)}
.dk-sr-p{margin:0 0 1.08em;font-size:14.6px;text-indent:.95em;word-break:keep-all}
.dk-sr-p.is-dialog{text-indent:.25em}
.dk-sr-end{text-align:center;font-size:12px;letter-spacing:.4em;color:#9d7f57;margin:28px 0 38px;opacity:.75}
.dk-sr-fn{border-top:1px solid rgba(133,104,70,.24);padding-top:12px;margin-top:8px;font-size:11.8px;line-height:1.68;color:#6f5b44}
body.dark .dk-sr-fn{color:#b7a288;border-top-color:rgba(201,166,120,.22)}
.dk-sr-fn p{margin:0 0 6px}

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
.dk-stage[data-phase="dusk"]:not(.lamp-on):not(.hint-gone) .dk-hint,
.dk-stage[data-phase="night"]:not(.lamp-on):not(.hint-gone) .dk-hint{opacity:1;animation:dkFloat 2.8s ease-in-out infinite}
.dk-stage.hint-gone .dk-hint{display:none !important}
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
.dk-ov{position:fixed;inset:0;z-index:120;background:rgba(16,13,10,.74);display:flex;align-items:center;justify-content:center;padding:14px;overscroll-behavior:contain;touch-action:none}
.dk-ov[hidden]{display:none}
.dk-sheet{position:relative;width:100%;max-width:440px;max-height:79vh;max-height:79dvh;background:#fbf5ea;color:#2b241c;border:1px solid #d9cbb6;border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.38);display:flex;flex-direction:column;overflow:hidden}
body.dark .dk-sheet{background:#231e19;color:#efe7d8;border-color:#44392c}

/* 진짜 펼친 책 느낌 (한지 결 · 제본선 그림자 · 겹친 종이 가장자리) */
.dk-book-sheet{background:#f7efe0;border:2px solid #cbb79a;border-left-width:6px;border-right-width:6px;
  border-radius:10px 14px 14px 10px;
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,.55),
    inset 18px 0 28px -18px rgba(102,76,42,.28),
    inset -12px 0 22px -18px rgba(102,76,42,.18),
    0 20px 52px rgba(0,0,0,.46);
  background-image:
    radial-gradient(rgba(130,104,70,.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(112,84,48,.13) 0%, rgba(255,252,244,0) 6%, rgba(255,252,244,0) 94%, rgba(112,84,48,.09) 100%);
  background-size:18px 18px, 100% 100%}
body.dark .dk-book-sheet{background:#221d17;border-color:#534535;
  background-image:
    radial-gradient(rgba(235,215,175,.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,0,0,.36) 0%, rgba(0,0,0,0) 8%, rgba(0,0,0,0) 92%, rgba(0,0,0,.28) 100%);
  background-size:18px 18px, 100% 100%}
.dk-book-sheet.book-post{border-left-color:#6e8870;border-right-color:#8da38e}
.dk-book-sheet.book-nikaya{border-left-color:#b58e4c;border-right-color:#caa668}
.dk-book-sheet.book-memo{border-left-color:#8c4a3c;border-right-color:#a56252}
.dk-book-sheet .dk-sh-body.turn-next{animation:dkTurnNext .26s ease}
.dk-book-sheet .dk-sh-body.turn-prev{animation:dkTurnPrev .26s ease}
@keyframes dkTurnNext{from{opacity:.45;transform:translateX(14px)}to{opacity:1;transform:translateX(0)}}
@keyframes dkTurnPrev{from{opacity:.45;transform:translateX(-14px)}to{opacity:1;transform:translateX(0)}}
.dk-sh-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border-bottom:1px solid rgba(120,96,65,.2)}
.dk-sh-title{font-family:'Hahmlet',serif;font-size:14.5px;font-weight:600;display:flex;align-items:center;gap:6px}
.dk-sh-x{border:0;background:rgba(120,96,65,.14);color:inherit;border-radius:999px;width:26px;height:26px;font-size:13px;cursor:pointer}
.dk-sh-body{flex:1 1 auto;overflow-y:auto;padding:13px 16px;font-size:14.5px;line-height:1.78;overscroll-behavior:contain;touch-action:none}
.dk-sh-body img{width:100%;max-height:210px;object-fit:cover;border-radius:12px;margin-bottom:10px}
.dk-sh-body h4{font-family:'Hahmlet',serif;font-size:17px;line-height:1.4;margin:0 0 6px}
.dk-sh-meta{font-size:12px;opacity:.7;margin-bottom:10px}
.dk-sh-text{white-space:pre-line;word-break:keep-all}
.dk-sh-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;border-top:1px solid rgba(120,96,65,.2);background:rgba(120,96,65,.05)}
.dk-nav-btn{border:1px solid rgba(120,96,65,.32);background:transparent;color:inherit;border-radius:999px;padding:4px 11px;font-size:12px;font-weight:600;cursor:pointer}
.dk-close-book{border:1px solid rgba(120,96,65,.42);background:rgba(120,96,65,.10);color:inherit;border-radius:999px;padding:4px 14px;font-size:12px;font-weight:700;cursor:pointer}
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


/* 창문 위 가로 족자 (5자 현판) */
.dk-scroll-btn{position:absolute;left:41.2%;top:3.4%;width:45.6%;height:9.8%;z-index:8;
  display:flex;align-items:center;justify-content:center;padding:0 14px;
  background:linear-gradient(180deg,#f7eedb 0%,#efe2c6 55%,#e8d7b3 100%);
  border:1.5px solid #8a6c48;border-left:6px solid #593b21;border-right:6px solid #593b21;
  border-radius:3px;box-shadow:0 3px 9px rgba(24,16,8,.28),inset 0 0 6px rgba(120,90,48,.16);
  color:#2b2116;font-family:var(--serif,'Hahmlet',serif);font-weight:700;font-size:clamp(13px,3.9vw,18px);
  cursor:pointer;white-space:nowrap;overflow:hidden;box-sizing:border-box;transition:filter .5s ease,box-shadow .5s ease}
.dk-scroll-btn::before{content:'';position:absolute;top:-7px;left:50%;width:1px;height:7px;background:#6b4e31;transform:translateX(-50%)}
.dk-scroll-seal{display:inline-block;width:7px;height:7px;background:#a83226;border-radius:1.5px;opacity:.85;flex:0 0 auto;margin-left:2px}
.dk-stage.lamp-on .dk-scroll-btn{box-shadow:0 3px 12px rgba(255,196,105,.38),inset 0 0 8px rgba(255,220,140,.25)}

/* 진짜 나무 액자 (전체 보기) */
.dk-frame-full{max-width:410px;width:100%;padding:14px;
  background:linear-gradient(145deg,#7d5230 0%,#5c3a1e 50%,#4a2c14 100%);
  border-radius:6px;
  box-shadow:0 24px 60px rgba(0,0,0,.68),inset 0 2px 3px rgba(255,222,175,.28),inset 0 -3px 6px rgba(0,0,0,.45)}
.dk-frame-mat{background:#f5efe3;padding:5px;border-radius:2px;box-shadow:inset 0 2px 8px rgba(32,20,8,.34),0 0 0 2px #c8a66c}
.dk-frame-mat img{width:100%;display:block;max-height:60vh;object-fit:contain;background:#1a1612;box-shadow:inset 0 0 6px rgba(0,0,0,.35)}
.dk-frame-cap{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 4px 0;color:#f3e8d6;font-size:12.5px}

/* 책 넘길 때 가운데 큰 쪽수 팝업 */
.dk-pg-pop{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.92);z-index:20;
  font-family:'Hahmlet',serif;font-size:28px;font-weight:700;letter-spacing:.04em;
  color:#fff8ea;background:rgba(38,28,18,.78);border:1px solid rgba(255,228,175,.35);
  border-radius:16px;padding:10px 22px;pointer-events:none;opacity:0;transition:opacity .22s ease,transform .22s ease}
.dk-pg-pop.show{opacity:1;transform:translate(-50%,-50%) scale(1)}

/* 니까야 정돈된 본문 */
.dk-nk-p{margin:0 0 11px;line-height:1.82;word-break:keep-all}
.dk-nk-b{margin:10px 0 12px;padding:9px 12px;border-left:3px solid #b58e4c;background:rgba(181,142,76,.09);border-radius:0 8px 8px 0;font-family:'Hahmlet',serif}
.dk-nk-q{margin:12px 0 8px;padding:6px 10px;border-radius:8px;background:rgba(110,136,112,.12);font-size:14px}
.dk-nk-l{display:inline-block;margin:10px 0 6px;padding:2px 9px;border-radius:999px;background:rgba(181,142,76,.16);border:1px solid rgba(181,142,76,.35);font-size:12px;font-weight:700}
.dk-nk-pali{margin:2px 0 10px;font-size:12.5px;opacity:.68}
.dk-nk-pali summary{cursor:pointer;list-style:none;color:#8c6a32;font-weight:600;display:inline-block}
.dk-nk-pali p{margin:4px 0 0;font-style:italic;line-height:1.6}

.dk-frame-prog{height:2px;background:rgba(255,235,200,.14);border-radius:999px;overflow:hidden;margin-top:8px;opacity:0;transition:opacity .2s}
.dk-frame-prog.run{opacity:1}
.dk-frame-prog>i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#d8a856,#f5cf84);border-radius:999px}
.dk-frame-prog.run>i{animation:dkSlideProg 4s linear infinite}
.dk-frame-btns{display:flex;gap:6px;flex:0 0 auto;align-items:center}
.dk-fr-btn{width:30px;height:30px;padding:0;border-radius:999px;border:1px solid rgba(255,235,200,.32);background:rgba(255,245,225,.06);color:#f3e8d6;font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s}
.dk-fr-btn:active{background:rgba(255,235,200,.22)}
.dk-fr-slide{position:relative}
.dk-fr-ring{position:absolute;inset:-1px;width:calc(100% + 2px);height:calc(100% + 2px);transform:rotate(-90deg);pointer-events:none;opacity:0;transition:opacity .18s}
.dk-fr-ring circle{fill:none;stroke:#f0c66f;stroke-width:2;stroke-linecap:round;stroke-dasharray:91.1;stroke-dashoffset:91.1}
.dk-fr-slide.is-run{border-color:rgba(240,198,111,.22)}
.dk-fr-slide.is-run .dk-fr-ring{opacity:1}
.dk-fr-slide.is-run .dk-fr-ring circle{animation:dkRingProg 4s linear forwards}
@keyframes dkRingProg{from{stroke-dashoffset:91.1}to{stroke-dashoffset:0}}
.dk-fr-ico{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center}
#dkFrameMat,#dkFrameMat img,.dk-crop-box{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.dk-crop-box{position:absolute;box-sizing:border-box;border:1.8px dashed #f5d896;border-radius:2px;box-shadow:0 0 0 999px rgba(10,8,6,.56);cursor:grab;touch-action:none;z-index:5}
.dk-crop-box:active{cursor:grabbing;border-color:#fff0c4}
.dk-frame-btns[hidden]{display:none !important}
.dk-fr-pill{height:30px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,235,200,.34);background:rgba(255,245,225,.08);color:#f3e8d6;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}
.dk-fr-pill.ok{background:#d4a14a;border-color:#e5bd71;color:#1f160c}

@keyframes dkSlideProg{from{width:0%}to{width:100%}}
.dk-frame-tip{text-align:center;font-size:11px;color:rgba(243,232,214,.72);margin-top:5px}
.dk-scroll-txt{display:inline-block;line-height:1;transition:letter-spacing .2s}

.dk-tape-stack{position:absolute;left:82.5%;top:87.0%;width:24%;height:8.5%;z-index:8;
  transform:translate(-50%,-50%);padding:0;background:none;border:none;cursor:pointer;animation:dkTapeIn .35s ease}
.dk-tape-stack[hidden]{display:none}
.dk-mini-tape{position:absolute;width:46%;height:auto;pointer-events:none;
  filter:drop-shadow(1px 3px 3px rgba(14,8,4,.62));transition:transform .2s ease}
.dk-mini-tape.t1{left:4%;top:12%;transform:perspective(220px) rotateX(58deg) rotateZ(-18deg)}
.dk-mini-tape.t2{left:40%;top:18%;transform:perspective(220px) rotateX(58deg) rotateZ(12deg);filter:sepia(.32) brightness(.94) saturate(.85) drop-shadow(1px 3px 3px rgba(14,8,4,.62))}
.dk-mini-tape.t3{left:21%;top:-12%;transform:perspective(220px) rotateX(58deg) rotateZ(3deg);filter:brightness(.98) saturate(.68) contrast(1.04) drop-shadow(1px 4px 4px rgba(14,8,4,.68))}
.dk-tape-stack:active .dk-mini-tape.t3{transform:perspective(220px) rotateX(58deg) rotateZ(3deg) scale(.94)}
#dkBookPg{cursor:pointer;text-decoration:underline dotted rgba(90,68,42,.45);text-underline-offset:3px}
.dk-jump-bar{display:flex;align-items:center;gap:6px;padding:7px 12px;background:#efe4ce;border-bottom:1px solid #d5c3a4;font-size:12px}
.dk-jump-bar[hidden]{display:none}
.dk-jump-bar input{flex:1;min-width:0;padding:6px 8px;border:1px solid #bba480;border-radius:8px;background:#fffaf0;color:#2b2116;font-size:13px;text-align:center}
.dk-jump-bar button{padding:6px 10px;border:1px solid #8a6c48;border-radius:8px;background:#f7eedb;color:#2b2116;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
.dk-jump-bar button.go{background:#5a432b;color:#fff7e8;border-color:#5a432b}
.dk-mfont-sel{padding:4px 8px;border:1px solid #b58e4c;border-radius:8px;background:#f7eedb;color:#2b2116;font-size:12px;font-weight:600;outline:none;cursor:pointer}
@keyframes dkTapeIn{from{opacity:0;transform:translateX(-50%) translateY(6px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}

.dk-hot,.dk-hot:focus,.dk-hot:focus-visible,.dk-tape-stack,.dk-tape-stack:focus,.dk-scroll-btn,.dk-scroll-btn:focus,.dk-win-leaf{outline:none !important;-webkit-tap-highlight-color:transparent !important}

.dk-p2-img{filter:sepia(.48) saturate(.68) brightness(.96) contrast(1.03)}

.dk-sh-body img.dk-post-img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;border-radius:10px;
  background:rgba(165,142,108,.16);opacity:0;transition:opacity .32s ease}
.dk-sh-body img.dk-post-img.is-loaded{opacity:1}
.dk-sh-body.dk-zoomed{touch-action:pan-x pan-y pinch-zoom}
.dk-book-sheet{touch-action:none}
.dk-sh-body.dk-pinch-on{overflow:hidden;touch-action:none}
#dkBookBody > .dk-zoom-inner{transform-origin:center center;will-change:transform;touch-action:none}
/* 창문 밑 빈티지 황동 탁상시계 */
.dk-clock-btn{position:absolute;left:53.2%;top:65.4%;width:12.6%;aspect-ratio:1/1;padding:0;border:0;background:transparent;cursor:pointer;z-index:5;-webkit-tap-highlight-color:transparent;transition:transform .16s ease}
.dk-clock-btn:active{transform:scale(.95)}
.dk-clock-analog-mini > img:first-child{width:100%;height:100%;display:block;pointer-events:none}
.dk-clock-analog-mini{display:block;position:relative;width:100%;height:100%;filter:brightness(var(--dk-b)) drop-shadow(0 3px 5px rgba(18,12,6,.45))}
.dk-clock-btn.is-flip .dk-clock-analog-mini{display:none}
.dk-clock-flip-mini{display:none;position:absolute;left:50%;bottom:8%;transform:translateX(-50%);width:154%;aspect-ratio:2.1378;pointer-events:none;filter:brightness(var(--dk-b)) drop-shadow(0 3px 5px rgba(18,12,6,.45))}
.dk-clock-btn.is-flip .dk-clock-flip-mini{display:block}
.dk-mf-case-img{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.dk-mf-cavity{position:absolute;left:3.5%;top:7.9%;width:92.9%;height:77.8%;display:flex;align-items:center;justify-content:center;gap:2px;padding:1.5px;box-sizing:border-box}
.dk-mf-colon{color:#e6cb99;font-family:'Hahmlet',serif;font-size:12px;font-weight:700;line-height:1;animation:dkColBlink 1.2s ease-in-out infinite;flex:0 0 auto}
.dk-mf-card{box-sizing:content-box;position:relative;flex:1 1 0;height:100%;min-width:0;border-radius:3px;background:#231c15;color:#f7ecda;font-family:'Hahmlet',serif;font-size:15px;font-weight:700;line-height:1;text-align:center;font-variant-numeric:tabular-nums;border:0;box-shadow:0 1px 3px rgba(0,0,0,.45);perspective:140px}
.dk-mf-card::after{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(12,8,4,.85);z-index:6;transform:translateY(-50%)}
.dk-mf-top,.dk-mf-bot,.dk-mf-ft,.dk-mf-fb{box-sizing:content-box;position:absolute;left:0;right:0;height:50%;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.dk-mf-top,.dk-mf-ft{top:0;border-radius:3px 3px 0 0;background:linear-gradient(180deg,#30271e 0%,#241d16 100%);transform-origin:50% 100%}
.dk-mf-bot,.dk-mf-fb{bottom:0;border-radius:0 0 3px 3px;background:linear-gradient(180deg,#1f1812 0%,#282018 100%);transform-origin:50% 0%}
.dk-mf-top span,.dk-mf-ft span{position:absolute;left:0;right:0;top:0;height:200%;display:flex;align-items:center;justify-content:center}
.dk-mf-bot span,.dk-mf-fb span{position:absolute;left:0;right:0;bottom:0;height:200%;display:flex;align-items:center;justify-content:center}
.dk-mf-ft{z-index:4;transform:rotateX(0deg)}
.dk-mf-fb{z-index:3;transform:rotateX(90deg)}
.dk-mf-card:not(.is-flipping) .dk-mf-ft,.dk-mf-card:not(.is-flipping) .dk-mf-fb{visibility:hidden}
.dk-mf-card.is-flipping .dk-mf-ft{animation:dkFlipDown .28s ease-in forwards}
.dk-mf-card.is-flipping .dk-mf-fb{animation:dkFlipOpen .28s .26s ease-out forwards}
.dk-hand{position:absolute;left:50%;top:48.75%;transform-origin:50% 100%;border-radius:999px;pointer-events:none}
.dk-mini-hr{width:2.4px !important;height:18.5% !important;margin-left:-1.2px !important;margin-top:-18.5% !important;display:block;border-radius:999px;filter:brightness(0.55) contrast(1.25)}
.dk-mini-min{width:1.7px !important;height:26.5% !important;margin-left:-0.85px !important;margin-top:-26.5% !important;display:block;border-radius:999px;filter:brightness(0.55) contrast(1.25)}
.dk-mini-pin{position:absolute;left:50%;top:48.75%;width:4px;height:4px;border-radius:50%;background:#b78436;transform:translate(-50%,-50%);pointer-events:none}
.dk-clock-alarm-dot{position:absolute;left:50%;top:12.2%;transform:translate(-50%,-50%);width:5px;height:5px;border-radius:50%;background:#e04832;box-shadow:0 0 4px rgba(224,72,50,.9);opacity:0;transition:opacity .2s;pointer-events:none;z-index:2}
.dk-clock-btn.is-flip .dk-clock-alarm-dot{top:26%}
.dk-clock-btn.alarm-on .dk-clock-alarm-dot{opacity:1}

/* 시계 팝업 */
.dk-clock-sheet{max-width:340px}
.dk-clk-tabs{display:flex;gap:6px;background:rgba(120,96,65,.12);padding:4px;border-radius:999px;margin:2px auto 14px;width:fit-content}
.dk-clk-tab{border:0;background:transparent;color:inherit;padding:5px 14px;border-radius:999px;font-size:12.5px;font-weight:600;cursor:pointer;opacity:.72}
.dk-clk-tab.on{background:#b78436;color:#fff;opacity:1}
.dk-clk-date{text-align:center;font-size:12px;opacity:.72;margin-bottom:10px;font-variant-numeric:tabular-nums}
.dk-clk-big-analog{position:relative;width:196px;height:196px;margin:0 auto 10px}
.dk-clk-big-analog > img:first-child{width:100% !important;height:100% !important;max-height:none !important;margin:0 !important;border-radius:0 !important;object-fit:contain !important;display:block;pointer-events:none}
.dk-clk-big-analog img.dk-big-hr{width:4.8px !important;height:21.5% !important;max-height:none !important;margin:0 0 0 -2.4px !important;margin-top:-21.5% !important;object-fit:fill !important;border-radius:999px !important;display:block;filter:brightness(0.55) contrast(1.25)}
.dk-clk-big-analog img.dk-big-min{width:3.4px !important;height:29.5% !important;max-height:none !important;margin:0 0 0 -1.7px !important;margin-top:-29.5% !important;object-fit:fill !important;border-radius:999px !important;display:block;filter:brightness(0.55) contrast(1.25)}
.dk-big-sec{width:1.6px;height:31%;margin-left:-0.8px;margin-top:-31%;background:#b8432e}
.dk-big-pin{position:absolute;left:50%;top:48.75%;width:9px;height:9px;border-radius:50%;background:#b78436;border:1.5px solid #2b2116;transform:translate(-50%,-50%);pointer-events:none}

/* 진짜 3D 플립 시계 (시·분만) */
.dk-flip-wrap{position:relative;display:flex;align-items:center;justify-content:center;width:100%;max-width:296px;aspect-ratio:2.1378;margin:12px auto 16px}
.dk-flip-wrap[hidden],.dk-clk-big-analog[hidden]{display:none !important}
.dk-fl-case-img{position:absolute !important;inset:0 !important;width:100% !important;height:100% !important;max-height:none !important;margin:0 !important;border-radius:0 !important;object-fit:fill !important;display:block;pointer-events:none}
.dk-fl-cavity{position:absolute;left:3.5%;top:7.9%;width:92.9%;height:77.8%;display:flex;align-items:center;justify-content:center;gap:6px;padding:4px;box-sizing:border-box}
.dk-flip-colon{font-family:'Hahmlet',serif;font-size:38px;font-weight:700;color:#e6cb99;line-height:1;animation:dkColBlink 1.2s ease-in-out infinite;flex:0 0 auto}
@keyframes dkColBlink{0%,100%{opacity:1}50%{opacity:.28}}
.dk-flip-card{box-sizing:content-box;position:relative;flex:1 1 0;height:100%;min-width:0;border-radius:8px;background:#231c15;color:#f7ecda;font-family:'Hahmlet',serif;font-size:58px;font-weight:700;line-height:1;text-align:center;font-variant-numeric:tabular-nums;box-shadow:0 4px 12px rgba(0,0,0,.45);perspective:320px;user-select:none}
.dk-flip-card::after{content:'';position:absolute;left:0;right:0;top:50%;height:2px;background:rgba(12,8,4,.85);z-index:6;pointer-events:none;transform:translateY(-50%)}
.dk-fl-top,.dk-fl-bot,.dk-fl-flip-top,.dk-fl-flip-bot{box-sizing:content-box;position:absolute;left:0;right:0;height:50%;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.dk-fl-top,.dk-fl-flip-top{top:0;border-radius:8px 8px 0 0;background:linear-gradient(180deg,#2f261d 0%,#241d16 100%);transform-origin:50% 100%}
.dk-fl-bot,.dk-fl-flip-bot{bottom:0;border-radius:0 0 8px 8px;background:linear-gradient(180deg,#1f1812 0%,#282018 100%);transform-origin:50% 0%}
.dk-fl-top span,.dk-fl-flip-top span{position:absolute;left:0;right:0;top:0;height:200%;display:flex;align-items:center;justify-content:center}
.dk-fl-bot span,.dk-fl-flip-bot span{position:absolute;left:0;right:0;bottom:0;height:200%;display:flex;align-items:center;justify-content:center}
.dk-fl-flip-top{z-index:4;transform:rotateX(0deg)}
.dk-fl-flip-bot{z-index:3;transform:rotateX(90deg)}
.dk-flip-card.is-flipping .dk-fl-flip-top{animation:dkFlipDown .28s ease-in forwards}
.dk-flip-card.is-flipping .dk-fl-flip-bot{animation:dkFlipOpen .28s .26s ease-out forwards}
.dk-flip-card:not(.is-flipping) .dk-fl-flip-top,.dk-flip-card:not(.is-flipping) .dk-fl-flip-bot{visibility:hidden}
@keyframes dkFlipDown{from{transform:rotateX(0deg)}to{transform:rotateX(-90deg)}}
@keyframes dkFlipOpen{from{transform:rotateX(90deg)}to{transform:rotateX(0deg)}}

/* 알람 설정 */
.dk-alarm-box{border-top:1px solid rgba(120,96,65,.22);padding-top:12px;margin-top:8px;display:flex;flex-direction:column;gap:8px}
.dk-alarm-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}
.dk-alarm-time{padding:5px 9px;border:1px solid rgba(120,96,65,.34);border-radius:9px;background:rgba(255,255,255,.72);color:#2b2116;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
body.dark .dk-alarm-time{background:#1c1712;color:#f3e8d6}
.dk-alarm-snd{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end}
.dk-alarm-chip{border:1px solid rgba(120,96,65,.34);background:transparent;color:inherit;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:600;cursor:pointer}
.dk-alarm-chip.on{background:#b78436;color:#fff;border-color:#b78436}
.dk-alarm-toggle{border:0;border-radius:999px;padding:5px 13px;font-size:12px;font-weight:700;cursor:pointer;background:rgba(120,96,65,.22);color:inherit}
.dk-alarm-toggle.on{background:#b78436;color:#fff}
.dk-alarm-count{display:flex;align-items:center;justify-content:center;gap:5px;padding:2px 0 0}
.dk-alarm-count .dk-ac-label{font-size:12px;font-weight:700;opacity:.75;margin-right:2px}
.dk-alarm-count .dk-flip-card{flex:0 0 46px;height:50px;font-size:28px;border-radius:6px}
.dk-alarm-count .dk-flip-colon{font-size:21px}
.dk-alarm-count[hidden]{display:none !important}
.dk-alarm-note{font-size:11px;opacity:.65;text-align:center;line-height:1.45;margin:2px 0 0}

/* 알람 울림 배너 */
.dk-alarm-ring{position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:10200;background:#2b2116;color:#fff5e0;border:1.5px solid #d4a14a;border-radius:16px;padding:12px 16px;display:flex;align-items:center;gap:12px;box-shadow:0 12px 30px rgba(0,0,0,.55);animation:dkRingShake .9s ease-in-out infinite}
#dkAlarmBody{display:flex;flex-direction:column;gap:11px;margin-top:12px}
#dkAlarmBody .dk-alarm-row{margin:0 !important}
#dkAlarmBody .dk-alarm-count{display:flex;align-items:center;justify-content:center;gap:5px;padding:2px 0 0}
.dk-alarm-count .dk-ac-label{font-size:12px;font-weight:700;opacity:.75;margin-right:2px}
.dk-alarm-count .dk-flip-card{flex:0 0 46px;height:50px;font-size:28px;border-radius:6px}
.dk-alarm-count .dk-flip-colon{font-size:21px}
.dk-alarm-count[hidden]{display:none !important}
.dk-alarm-note{margin:2px 0 0 !important}
.dk-alarm-ring[hidden],#dkAlarmBody[hidden]{display:none !important}
@keyframes dkRingShake{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.03)}}
.dk-alarm-stop{border:0;background:#e04832;color:#fff;border-radius:999px;padding:6px 14px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
.dk-alarm-set{border:1px solid #d4a14a;background:rgba(212,161,74,.18);color:#fff5e0;border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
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
  let candleOn = false;
  let st = loadState();
  if (!Array.isArray(st.memos)) st.memos = [];
  let winL = typeof st.winL === 'number' ? Math.max(0, Math.min(1, st.winL)) : 0.45;
  let winR = typeof st.winR === 'number' ? Math.max(0, Math.min(1, st.winR)) : 0.45;

  /* 데이터 캐시 */
  let posts = null, postsPromise = null;
  let catalog = null, catalogPromise = null;
  const chunkCache = new Map();
  let tracks = null, tracksPromise = null;

  /* 액자 슬라이드 */
  let frameList = [];
  let postFrameImgs = [];
  let voiceFrameImgs = [];
  function rebuildFrameList(){
    const seen = new Set();
    const out = [];
    const curImg = (frameList[frameIdx] && frameList[frameIdx].img) || st.frameImg || '';
    const push = it => {
      if (!it || !it.img || seen.has(it.img)) return;
      seen.add(it.img);
      out.push(it);
    };
    postFrameImgs.forEach(push);
    voiceFrameImgs.forEach(push);
    /* 쉬는 글 + 음성공양 전체를 진짜 랜덤 셔플(Fisher-Yates) */
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    /* 현재 벽에 걸려 있던 그 그림을 0번에 유지해 처음 열 때는 그대로 보여 주고, 다음/이전/슬라이드부터 랜덤 순회 */
    if (curImg) {
      const ni = out.findIndex(it => it.img === curImg);
      if (ni > 0) { const [cur] = out.splice(ni, 1); out.unshift(cur); }
      frameIdx = 0;
    }
    frameList = out;
  }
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

      <div class="dk-stage" id="dkStage" data-phase="day">
        <img class="dk-bg" src="images/desk-room.webp?v=270102z" alt="한옥 창가 내 방" draggable="false">
        <div class="dk-window" id="dkWindow">
          <div class="dk-outside" id="dkOutside" aria-hidden="true">
            <img class="dk-outside-img" src="images/desk-outside-winter.webp?v=270102z" alt="" draggable="false">
            <div class="dk-sky"></div>
            <div class="dk-sun-sky" aria-hidden="true"><div class="dk-sun" id="dkSun" aria-hidden="true"><img class="sun-hi" src="images/desk-sun.webp?v=270102a" alt="" draggable="false"><img class="sun-low" src="images/desk-sun-low.webp?v=270102a" alt="" draggable="false"></div></div>
            <div class="dk-hills"></div>
            <div class="dk-stars">${buildStarsHtml()}</div>
          </div>
          <img class="dk-win-leaf left" id="dkWinL" src="images/desk-win-l.webp?v=270102z" alt="왼쪽 창문 드래그" draggable="false">
          <img class="dk-win-leaf right" id="dkWinR" src="images/desk-win-r.webp?v=270102z" alt="오른쪽 창문 드래그" draggable="false">
        </div>
        <div class="dk-frame-art" aria-hidden="true">
          <img id="dkFrameA" alt="" draggable="false">
          <img id="dkFrameB" alt="" draggable="false">
        </div>
        <div class="dk-dim" aria-hidden="true"></div>
        <img class="dk-glow" src="images/desk-lamp-glow.webp?v=270102a" alt="" draggable="false" aria-hidden="true">
        <div class="dk-moon" aria-hidden="true"></div>
        <img class="dk-candle-glow" src="images/desk-candle-glow.webp?v=270102a" alt="" draggable="false" aria-hidden="true">
        <img class="dk-lamp-front" src="images/desk-lantern.webp?v=270101b" alt="" draggable="false">
        <img class="dk-lamp-cord" src="images/desk-cord.webp?v=270101a" alt="" draggable="false">
        <img class="dk-book-img dk-book-tea" id="dkImgTea" src="images/desk-book-tea.webp?v=270102z" alt="" draggable="false">
        <img class="dk-book-img dk-book-buddha" id="dkImgBuddha" src="images/desk-book-buddha.webp?v=270102z" alt="" draggable="false">
        <button type="button" class="dk-clock-btn" id="dkBtnClock" aria-label="탁상시계 열기">
          <span class="dk-clock-analog-mini">
            <img src="images/desk-clock-face.webp?v=270102z" alt="" draggable="false">
            <img class="dk-hand dk-mini-hr" id="dkMiniHr" src="images/desk-hand-hr.webp?v=270102d" alt="" draggable="false">
            <img class="dk-hand dk-mini-min" id="dkMiniMin" src="images/desk-hand-min.webp?v=270102d" alt="" draggable="false">
            <span class="dk-mini-pin"></span>
          </span>
          <span class="dk-clock-flip-mini" id="dkMiniFlip">
            <img class="dk-mf-case-img" src="images/desk-flip-case.webp?v=270102z" alt="" draggable="false">
            <span class="dk-mf-cavity">
              <span class="dk-mf-card" id="dkMiniFH"><span class="dk-mf-top"><span>00</span></span><span class="dk-mf-bot"><span>00</span></span><span class="dk-mf-ft"><span>00</span></span><span class="dk-mf-fb"><span>00</span></span></span>
              <span class="dk-mf-colon">:</span>
              <span class="dk-mf-card" id="dkMiniFM"><span class="dk-mf-top"><span>00</span></span><span class="dk-mf-bot"><span>00</span></span><span class="dk-mf-ft"><span>00</span></span><span class="dk-mf-fb"><span>00</span></span></span>
            </span>
          </span>
          <span class="dk-clock-alarm-dot" aria-hidden="true"></span>
        </button>
        <img class="dk-book-img dk-book-post" id="dkImgPost" src="images/desk-book-post.webp?v=270102z" alt="" draggable="false">
        <img class="dk-book-img dk-book-nikaya" id="dkImgNikaya" src="images/desk-book-nikaya.webp?v=270102z" alt="" draggable="false">
        <div class="dk-book-img dk-book-memo" id="dkImgMemo"><img src="images/desk-book-memo.webp?v=270102z" alt="" draggable="false"><span class="dk-memo-yr" id="dkMemoYr">2027</span></div>
        <img class="dk-lamp-halo" src="images/desk-lamp-halo.webp?v=270102a" alt="" draggable="false" aria-hidden="true">
        <div class="dk-candle-wrap" aria-hidden="true">
          <img class="dk-candle-flame" src="images/desk-candle-flame.webp?v=270102d" alt="" draggable="false">
          <img id="dkCandleImg" src="images/desk-c1.webp?v=270102z" alt="" draggable="false">
        </div>
        <div class="dk-reel r1" aria-hidden="true"></div>
        <div class="dk-reel r2" aria-hidden="true"></div>
        <span class="dk-cass-led" aria-hidden="true"></span>
        <span class="dk-hint">등불을 눌러 보세요</span>

        <button type="button" class="dk-scroll-btn" id="dkBtnScroll" aria-label="가로 족자 글귀 적기"><span class="dk-scroll-txt" id="dkScrollTxt">가화만사성</span><i class="dk-scroll-seal" aria-hidden="true"></i></button>
        <button type="button" class="dk-hot dk-hot-frame" id="dkBtnFrame" aria-label="벽 액자 크게 보기"></button>
        <button type="button" class="dk-hot dk-hot-lamp" id="dkBtnLamp" aria-label="한지 등불 켜고 끄기"></button>
        <button type="button" class="dk-hot dk-hot-candle" id="dkBtnCandle" aria-label="소원촛불 켜고 끄기"></button>
        <button type="button" class="dk-hot dk-hot-book1" id="dkBtnBookPost" aria-label="쉬는 글 책 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-book2" id="dkBtnBookNikaya" aria-label="니까야 책 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-book3" id="dkBtnBookMemo" aria-label="메모장 일기장 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-series-tea" id="dkBtnSeriesTea" aria-label="산사 찻자리 연재 책 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-series-buddha" id="dkBtnSeriesBuddha" aria-label="흙길 위의 붓다 연재 책 펼치기"></button>
        <button type="button" class="dk-hot dk-hot-cass" id="dkBtnCass" aria-label="카세트 재생 정지"></button>
        <button type="button" class="dk-tape-stack" id="dkBtnTracks" aria-label="선택곡 목록" hidden></button>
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
      <div class="dk-sheet dk-book-sheet" id="dkBookSheet">
        <div class="dk-sh-head">
          <div class="dk-sh-title" id="dkBookTitle">📖 책</div>
          <span class="dk-pg-info" id="dkBookPg"></span>
        </div>
        <div class="dk-jump-bar" id="dkJumpBar" hidden>
          <button type="button" id="dkJumpFirst">처음</button>
          <input type="number" id="dkJumpInput" inputmode="numeric" min="1" placeholder="쪽수">
          <button type="button" class="go" id="dkJumpGo">이동</button>
          <button type="button" id="dkJumpLast">최신</button>
        </div>
        <div class="dk-sh-body" id="dkBookBody"></div>
        <div class="dk-pg-pop" id="dkPgPop" aria-hidden="true"></div>
        <div class="dk-sh-foot">
          <button type="button" class="dk-nav-btn" id="dkBookPrev">‹ 이전</button>
          <button type="button" class="dk-close-book" id="dkBookClose">책 덮기</button>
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

    <div class="dk-ov" id="dkOvMotto" hidden>
      <div class="dk-sheet" style="max-width:340px;padding:16px">
        <div class="dk-sh-title" style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between">
          <span>📜 가로 족자 글귀 (5자 이내)</span>
          <select class="dk-mfont-sel" id="dkMottoSel" aria-label="족자 글꼴 선택">
            <option value="0">단정 명조</option>
            <option value="1">깔끔 고딕</option>
            <option value="2">전통 서예</option>
          </select>
        </div>
        <input type="text" id="dkMottoIn" maxlength="5" placeholder="예: 일체유심조" style="width:100%;box-sizing:border-box;font-family:'Hahmlet',serif;font-size:20px;text-align:center;letter-spacing:.14em;padding:10px;border:1px solid #b58e4c;border-radius:10px;background:rgba(255,255,255,.75);color:inherit">
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
          <button type="button" class="dk-nav-btn" id="dkMottoCancel">취소</button>
          <button type="button" class="dk-btn-gold" id="dkMottoSave">걸기</button>
        </div>
      </div>
    </div>
    <div class="dk-ov" id="dkOvClock" hidden>
      <div class="dk-sheet dk-clock-sheet" role="dialog" aria-label="탁상시계 및 알람">
        <div class="dk-sh-head">
          <div class="dk-sh-title">🕰️ 탁상시계</div>
          <button type="button" class="dk-sh-x" id="dkClockClose" aria-label="닫기">✕</button>
        </div>
        <div class="dk-sh-body" style="padding:14px 16px 16px">
          <div class="dk-clk-tabs">
            <button type="button" class="dk-clk-tab on" id="dkTabAnalog">바늘시계</button>
            <button type="button" class="dk-clk-tab" id="dkTabFlip">플립시계</button>
          </div>
          <div class="dk-clk-date" id="dkClkDate"></div>
          <div id="dkViewAnalog" class="dk-clk-big-analog">
            <img src="images/desk-clock-face.webp?v=270102z" alt="" draggable="false">
            <img class="dk-hand dk-big-hr" id="dkBigHr" src="images/desk-hand-hr.webp?v=270102d" alt="" draggable="false">
            <img class="dk-hand dk-big-min" id="dkBigMin" src="images/desk-hand-min.webp?v=270102d" alt="" draggable="false">
            <span class="dk-hand dk-big-sec" id="dkBigSec"></span>
            <span class="dk-big-pin"></span>
          </div>
          <div id="dkViewFlip" class="dk-flip-wrap" hidden>
            <img class="dk-fl-case-img" src="images/desk-flip-case.webp?v=270102z" alt="" draggable="false">
            <div class="dk-fl-cavity">
            <div class="dk-flip-card" id="dkFlipH">
              <div class="dk-fl-top"><span>00</span></div>
              <div class="dk-fl-bot"><span>00</span></div>
              <div class="dk-fl-flip-top"><span>00</span></div>
              <div class="dk-fl-flip-bot"><span>00</span></div>
            </div>
            <div class="dk-flip-colon">:</div>
            <div class="dk-flip-card" id="dkFlipM">
              <div class="dk-fl-top"><span>00</span></div>
              <div class="dk-fl-bot"><span>00</span></div>
              <div class="dk-fl-flip-top"><span>00</span></div>
              <div class="dk-fl-flip-bot"><span>00</span></div>
            </div>
            </div>
          </div>
          <div class="dk-alarm-box">
            <div class="dk-alarm-row">
              <span><strong>⏰ 알람</strong></span>
              <button type="button" class="dk-alarm-toggle" id="dkAlarmToggle">꺼짐</button>
            </div>
            <div class="dk-alarm-count" id="dkAlarmCount" hidden><span class="dk-ac-label">남은</span><div class="dk-flip-card" id="dkAcH"><div class="dk-fl-top"><span>00</span></div><div class="dk-fl-bot"><span>00</span></div><div class="dk-fl-flip-top"><span>00</span></div><div class="dk-fl-flip-bot"><span>00</span></div></div><div class="dk-flip-colon">:</div><div class="dk-flip-card" id="dkAcM"><div class="dk-fl-top"><span>00</span></div><div class="dk-fl-bot"><span>00</span></div><div class="dk-fl-flip-top"><span>00</span></div><div class="dk-fl-flip-bot"><span>00</span></div></div><div class="dk-flip-colon">:</div><div class="dk-flip-card" id="dkAcS"><div class="dk-fl-top"><span>00</span></div><div class="dk-fl-bot"><span>00</span></div><div class="dk-fl-flip-top"><span>00</span></div><div class="dk-fl-flip-bot"><span>00</span></div></div></div>
            <div id="dkAlarmBody" hidden>
              <div class="dk-alarm-row" style="margin-top:8px">
                <span>울림</span>
                <select id="dkAlarmDur" class="dk-mfont-sel" aria-label="알람 울림 시간">
                  <option value="10">10초</option>
                  <option value="20">20초</option>
                  <option value="30">30초</option>
                  <option value="60">1분</option>
                  <option value="180">3분</option>
                </select>
              </div>
              <div class="dk-alarm-row">
                <span>시간</span>
                <div style="display:flex;align-items:center;gap:6px">
                  <select id="dkAlarmQuick" class="dk-mfont-sel" aria-label="현재 기준 빠른 알람">
                    <option value="" selected>빠른 설정</option>
                    <option value="1">1분후 알람</option>
                    <option value="3">3분후 알람</option>
                    <option value="5">5분후 알람</option>
                    <option value="10">10분후 알람</option>
                    <option value="15">15분후 알람</option>
                    <option value="30">30분후 알람</option>
                    <option value="60">1시간후 알람</option>
                  </select>
                  <input type="time" class="dk-alarm-time" id="dkAlarmTime">
                </div>
              </div>
              <div class="dk-alarm-row">
                <span>알람음</span>
                <div class="dk-alarm-snd">
                  <button type="button" class="dk-alarm-chip on" id="dkSndBeep">기본</button>
                  <button type="button" class="dk-alarm-chip" id="dkSndBox">오르골1</button>
                  <button type="button" class="dk-alarm-chip" id="dkSndBox2">오르골2</button>
                  <button type="button" class="dk-alarm-chip" id="dkSndPrev">미리듣기</button>
                </div>
              </div>
              <p class="dk-alarm-note">※ 다른 메뉴에서도 울리지만, 화면이 꺼지거나 앱을 닫으면 늦거나 울리지 않을 수 있어요. 중요한 알람은 폰 알람을 함께 써 주세요.</p>
            </div>
          </div>
        </div>
        <div class="dk-sh-foot" style="justify-content:center">
          <button type="button" class="dk-close-book" id="dkClockFootClose">닫기</button>
        </div>
      </div>
    </div>
    <div class="dk-alarm-ring" id="dkAlarmRing" hidden>
      <span id="dkAlarmRingTxt">⏰ 알람 시간이에요</span>
      <div style="display:flex;gap:6px;align-items:center">
        <button type="button" class="dk-alarm-stop" id="dkAlarmStop">알람 끄기</button>
        <button type="button" class="dk-alarm-set" id="dkAlarmSet">설정</button>
      </div>
    </div>
    <div class="dk-ov" id="dkOvFrame" hidden>
      <div class="dk-frame-full">
        <div class="dk-frame-mat" id="dkFrameMat" style="cursor:pointer;position:relative;overflow:hidden" title="눌러서 구도 선택">
          <img id="dkFrameFullImg" alt="">
          <div class="dk-crop-box" id="dkCropBox" hidden></div>
        </div>
        <div class="dk-frame-cap">
          <span id="dkFrameFullCap" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>
          <div class="dk-frame-btns" id="dkFrameNormalBtns">
            <button type="button" class="dk-fr-btn" id="dkFramePrev" aria-label="이전 그림">‹</button>
            <button type="button" class="dk-fr-btn dk-fr-slide" id="dkFrameSlide" aria-label="슬라이드 재생"><svg class="dk-fr-ring" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.5"/></svg><span class="dk-fr-ico">▶</span></button>
            <button type="button" class="dk-fr-btn" id="dkFrameNext" aria-label="다음 그림">›</button>
            <button type="button" class="dk-fr-btn" id="dkFrameClose" aria-label="닫기">×</button>
          </div>
          <div class="dk-frame-btns" id="dkFrameCropBtns" hidden>
            <button type="button" class="dk-fr-pill" id="dkCropCancel">취소</button>
            <button type="button" class="dk-fr-pill ok" id="dkCropOk">액자 선택</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const $ = (id) => panelEl.querySelector('#' + id);
  const stage = $('dkStage');

  function syncSun(){
    const sun = $('dkSun');
    if (!sun) return;
    const p = stage.dataset.phase;
    const info = getSeasonSunInfo();
    const { hr, s, sunrise, sunset } = info;
    const sunInSky = (p !== 'night') && (hr >= sunrise - 0.15 && hr <= sunset + 0.15);
    stage.classList.toggle('has-sun', sunInSky);
    // 최적화: 해가 없거나 창문이 완전히 닫혀 있으면 렌더링·연산 0
    const wL = (typeof winL === 'number') ? winL : (st.winL ?? 0.35);
    const wR = (typeof winR === 'number') ? winR : (st.winR ?? 0.35);
    if (!sunInSky || (wL <= 0.01 && wR <= 0.01)) {
      sun.style.display = 'none';
      return;
    }
    const t = Math.max(0, Math.min(1, (hr - sunrise) / (sunset - sunrise)));
    const arc = Math.sin(Math.PI * t);
    const peakTop = 29.5 - s * 14.5;
    const baseTop = 58.0 - s * 8.0;
    const leftPct = 14 + t * 72;
    const topPct = baseTop - arc * (baseTop - peakTop);
    sun.style.display = 'block';
    sun.style.left = leftPct.toFixed(1) + '%';
    sun.style.top = topPct.toFixed(1) + '%';
    sun.classList.toggle('low', t < 0.22 || t > 0.78);
  }
  function applyPhase(){
    const p = getTimePhase(getKstHour());
    stage.dataset.phase = p.id;
    try {
      const m = parseInt(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date()), 10);
      const outSrc = (m >= 3 && m <= 5) ? 'images/desk-outside-spring.webp?v=270102z'
        : (m >= 6 && m <= 8) ? 'images/desk-outside.webp?v=270102z'
        : (m >= 9 && m <= 11) ? 'images/desk-outside-autumn.webp?v=270102z'
        : 'images/desk-outside-winter.webp?v=270102z';
      const outImg = stage.querySelector('.dk-outside-img');
      if (outImg && outImg.getAttribute('src') !== outSrc) outImg.setAttribute('src', outSrc);
    } catch(e){}
    try {
      const lunarDay = parseInt(new Intl.DateTimeFormat('ko-KR-u-ca-chinese', { day: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date()), 10);
      const moon = stage.querySelector('.dk-moon');
      if (moon && lunarDay >= 1 && lunarDay <= 30 && moon.dataset.lunarDay !== String(lunarDay)) { moon.dataset.lunarDay = String(lunarDay);
        const frac = lunarDay / 29.53;
        const k = Math.cos(2 * Math.PI * frac);
        const rx = Math.max(0.1, Math.abs(k) * 10);
        const waxing = lunarDay <= 15;
        const outerSweep = waxing ? 1 : 0;
        const innerSweep = (waxing === (k > 0)) ? 0 : 1;
        const shape = `<path d="M12 2 A10 10 0 0 ${outerSweep} 12 22 A${rx.toFixed(2)} 10 0 0 ${innerSweep} 12 2 Z" fill="#fff6d8"/>`;
        moon.innerHTML = `<svg viewBox="0 0 24 24"><g transform="rotate(-16 12 12)">${shape}</g></svg>`;
      }
    } catch(e){}
    if (typeof syncMoonClip === 'function') syncMoonClip();
    if (typeof syncSun === 'function') { try { syncSun(); } catch(e){} }
    return p;
  }

  /* 손끝 촉각 피드백 (지원 기기에서 짧고 은은하게) */
  const buzz = (ms = 10) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch(e){} };
  panelEl.addEventListener('pointerdown', e => {
    if (e.target.closest('button, .dk-win-leaf, .dk-frame-mat')) buzz(8);
  }, { passive: true });
  function setLamp(on, withSound = false){
    lampOn = !!on;
    stage.classList.toggle('lamp-on', lampOn);
    if (withSound) { buzz(14); playLanternSound(lampOn); }
  }
  const CANDLE_MS = 6 * 3600 * 1000;
  let candleTick = null;
  let candleExpiryTimer = null;
  function getCandleState(){
    if (!st.candle || typeof st.candle !== 'object') st.candle = { on: false, litAt: 0, usedMs: 0 };
    return st.candle;
  }
  function getCandleUsedMs(){
    const c = getCandleState();
    const extra = (c.on && c.litAt) ? Math.max(0, Date.now() - c.litAt) : 0;
    return Math.max(0, Math.min(CANDLE_MS, (Number(c.usedMs) || 0) + extra));
  }
  function renderCandle(){
    const c = getCandleState();
    const used = getCandleUsedMs();
    if (c.on && used >= CANDLE_MS) {
      c.on = false; c.litAt = 0; c.usedMs = CANDLE_MS;
      saveState(st);
    }
    candleOn = !!c.on;
    stage.classList.toggle('candle-on', candleOn);
    const ratio = used / CANDLE_MS;
    const imgIdx = ratio < 0.25 ? 1 : ratio < 0.50 ? 2 : ratio < 0.75 ? 3 : 4;
    const cImg = $('dkCandleImg');
    const cSrc = `images/desk-c${imgIdx}.webp?v=270102a`;
    if (cImg && !cImg.src.endsWith(cSrc)) cImg.src = cSrc;
    if (candleExpiryTimer) { clearTimeout(candleExpiryTimer); candleExpiryTimer = null; }
    if (c.on && openFlag) candleExpiryTimer = setTimeout(renderCandle, Math.max(50, CANDLE_MS - used + 50));
    /* 불꽃 위치도 초 높이에 맞춰 조금씩 내려감 */
    const fl = panelEl.querySelector('.dk-candle-flame');
    if (fl) fl.style.top = (imgIdx === 1 ? -4.5 : imgIdx === 2 ? 14.5 : imgIdx === 3 ? 28.2 : 39.5) + '%';
    const gl = panelEl.querySelector('.dk-candle-glow');
    if (gl) gl.style.top = (imgIdx === 1 ? 71.8 : imgIdx === 2 ? 75.2 : imgIdx === 3 ? 77.6 : 79.6) + '%';
  }
  function setCandle(on, withSound = false){
    const c = getCandleState();
    if (on) {
      c.usedMs = getCandleUsedMs();
      /* 다 탄 초면 새 초로 다시 켜기 */
      if (c.usedMs >= CANDLE_MS) c.usedMs = 0;
      c.on = true; c.litAt = Date.now();
    } else {
      c.usedMs = getCandleUsedMs();
      c.on = false; c.litAt = 0;
    }
    saveState(st);
    renderCandle();
    if (withSound) { buzz(10); playCandleSound(c.on); }
  }
  function startCandleTick(){
    if (candleTick) clearInterval(candleTick);
    candleTick = setInterval(() => { if (openFlag) { renderCandle(); applyPhase(); } }, 30000);
  }
  function stopCandleTick(){ if (candleTick) { clearInterval(candleTick); candleTick = null; } if (candleExpiryTimer) { clearTimeout(candleExpiryTimer); candleExpiryTimer = null; } }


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
          /* 책장 순서(오래된 글 → 최신 글), 같은 날은 아침→점심→저녁, 각 글은 1장→2장 */
          const slotRank = s => (s === '아침' ? 1 : s === '점심' ? 2 : s === '저녁' ? 3 : 4);
          const sorted = vis.slice().sort((a,b) => String(a.date||'').localeCompare(String(b.date||'')) || (slotRank(a.slot) - slotRank(b.slot)));
          posts = [];
          sorted.forEach(it => {
            const hasK = !!(it.kBody && String(it.kBody).trim());
            /* 각 글 안에서 2장 먼저 · 1장 나중 배치 → 맨 끝 최신이 1장, 이전(‹) 누르면 2장 → 이전 글 1장 → 2장 */
            if (hasK) {
              posts.push({
                ...it,
                title: it.kTitle || it.title,
                body: it.kBody,
                source: '쉼터 · 두 번째 이야기',
                _pageNo: 2,
                _hasPair: true
              });
            }
            posts.push({ ...it, _pageNo: 1, _hasPair: hasK });
          });
          postFrameImgs = vis.filter(it => it.img).slice(0, 40); rebuildFrameList();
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
          tracks = items.filter(t => t && !t.hidden && (t.src || t.audio)).map(t => Object.assign({}, t, { audio: t.src || t.audio }));
          voiceFrameImgs = items.filter(t => t && !t.hidden && t.bg).map(t => ({ img: t.bg, title: t.title || '음성공양' }));
          rebuildFrameList();
          if (st.frameImg && frameList.length) { const sv = frameList.findIndex(it => it.img === st.frameImg); if (sv >= 0) frameIdx = sv; }
          return tracks;
        })
        .catch(() => { tracks = []; return tracks; });
    }
    return tracksPromise;
  }

  /* 벽 액자: 고정(저장된 그림) 또는 입장 시 랜덤 1장, 모달에서 슬라이드/손 넘김/탭 고정 저장 */
  let frameSliding = false;
  function paintWallFrameUrl(url, pos){
    if (!url) return;
    const a = $('dkFrameA'), b = $('dkFrameB');
    const nextEl = frameLayer === 0 ? b : a;
    const prevEl = frameLayer === 0 ? a : b;
    frameLayer = 1 - frameLayer;
    nextEl.style.objectPosition = pos || '50% 50%';
    const show = () => { nextEl.classList.add('on'); prevEl.classList.remove('on'); };
    nextEl.onload = show;
    nextEl.src = url;
    if (nextEl.complete && nextEl.naturalWidth > 0) show();
  }
  function paintWallFrame(idx){
    if (!frameList.length) return;
    frameIdx = ((idx % frameList.length) + frameList.length) % frameList.length;
    const it = frameList[frameIdx];
    const pos = (st.frameImg === it.img && st.framePos) ? st.framePos : '50% 50%';
    paintWallFrameUrl(it.img, pos);
  }
  let _slidePreImg = null;
  function cancelSlidePreload(){
    if (_slidePreImg) {
      _slidePreImg.onload = null;
      _slidePreImg.onerror = null;
      _slidePreImg.src = '';
      _slidePreImg = null;
    }
  }
  function scheduleSlidePreload(){
    cancelSlidePreload();
    if (!frameSliding || !openFlag || $('dkOvFrame').hidden || frameList.length < 2) return;
    const imgEl = $('dkFrameFullImg');
    if (!imgEl || !imgEl.complete || !imgEl.naturalWidth) return;
    const nextIt = frameList[(frameIdx + 1) % frameList.length];
    if (!nextIt || !nextIt.img || nextIt.img === imgEl.getAttribute('src')) return;
    const pre = new Image();
    pre.decoding = 'async';
    pre.src = nextIt.img;
    _slidePreImg = pre;
  }
  function showFrame(idx){
    if (!frameList.length) return;
    cancelSlidePreload();
    frameIdx = ((idx % frameList.length) + frameList.length) % frameList.length;
    const it = frameList[frameIdx];
    if (!$('dkOvFrame').hidden) {
      const imgEl = $('dkFrameFullImg');
      imgEl.onload = () => { if (frameSliding) scheduleSlidePreload(); };
      imgEl.src = it.img;
      $('dkFrameFullCap').textContent = it.title || it.date || '';
      if (frameSliding && imgEl.complete && imgEl.naturalWidth > 0) scheduleSlidePreload();
    }
  }
  function initWallFrame(){
    /* 저장된 액자가 있으면 frameList 로딩 전에도 0.0초 즉시 걸고(깜빡임·유실 방지), 없을 때만 랜덤 1장 */
    if (st.frameImg) {
      paintWallFrameUrl(st.frameImg, st.framePos || '50% 50%');
      const saved = frameList.findIndex(it => it.img === st.frameImg);
      if (saved >= 0) frameIdx = saved;
      return;
    }
    if (!frameList.length) return;
    const pick = Math.floor(Math.random() * frameList.length);
    paintWallFrame(pick);
  }
  function restartSlideRing(btn){
    if (!btn) return;
    btn.classList.remove('is-run');
    void btn.offsetWidth;
    btn.classList.add('is-run');
  }
  function startFrameSlide(){
    stopFrameSlide();
    frameSliding = true;
    const btn = $('dkFrameSlide');
    const ico = btn ? btn.querySelector('.dk-fr-ico') : null;
    if (ico) ico.textContent = '❚❚';
    if (btn) btn.setAttribute('aria-label', '슬라이드 멈춤');
    restartSlideRing(btn);
    {
      const curEl = $('dkFrameFullImg');
      if (curEl) {
        curEl.onload = () => { if (frameSliding) scheduleSlidePreload(); };
        if (curEl.complete && curEl.naturalWidth > 0) scheduleSlidePreload();
      }
    }
    frameTimer = setInterval(() => {
      if (!openFlag || $('dkOvFrame').hidden) { stopFrameSlide(); return; }
      showFrame(frameIdx + 1);
      restartSlideRing(btn);
    }, 4000);
  }
  function stopFrameSlide(){
    frameSliding = false;
    cancelSlidePreload();
    if (frameTimer) { clearInterval(frameTimer); frameTimer = null; }
    const btn = $('dkFrameSlide');
    const ico = btn ? btn.querySelector('.dk-fr-ico') : null;
    if (ico) ico.textContent = '▶';
    if (btn) { btn.classList.remove('is-run'); btn.setAttribute('aria-label', '슬라이드 재생'); }
  }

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
      audio.play().then(()=>{ playing = true; syncMini(); updateCassLabel(); }).catch(()=> toast('재생을 시작하지 못했습니다.'));
      return;
    }
    curTrack = tr;
    st.trackId = tr.id;
    saveState(st);
    audio.src = tr.audio;
    audio.play().then(()=>{ playing = true; syncMini(); updateCassLabel(); }).catch(()=> toast('재생을 시작하지 못했습니다.'));
    syncMini(); updateCassLabel();
  }
  function getActivePool(list){
    const saved = getSavedVoiceIds();
    if (saved.length) {
      const matched = saved.map(id => list.find(t => t.id === id)).filter(Boolean);
      if (matched.length) return { pool: matched, selected: true };
    }
    return { pool: list, selected: false };
  }
  let cassetteActivated = false;
  function updateCassLabel(){
    const b = $('dkBtnTracks');
    if (!b) return;
    const saved = getSavedVoiceIds();
    const show = cassetteActivated && saved.length >= 2;
    b.hidden = !show;
    if (show) {
      const cnt = Math.min(3, saved.length);
      b.innerHTML = Array.from({ length: cnt }, (_, i) => `<img class="dk-mini-tape t${i+1}" src="images/desk-tape.webp?v=270101a" alt="" draggable="false">`).join('');
    } else {
      b.innerHTML = '';
    }
  }
  function triggerVoiceMini(ids){
    cassetteActivated = true;
    updateCassLabel();
    if (typeof ctx.playVoice === 'function') {
      ctx.playVoice(ids);
      playing = true;
      stage.classList.add('playing');
      $('dkMini').hidden = true;
      return;
    }
    /* fallback if ctx.playVoice absent */
    loadTracks().then(list => {
      if (!list.length) return;
      const tr = (ids && ids.length) ? list.find(t => t.id === ids[0]) : list[Math.floor(Math.random() * list.length)];
      if (tr) playTrack(tr);
    });
  }
  let reelSyncTimer = null;
  function syncCassetteReel(){
    if (typeof ctx.getVoiceState === 'function') {
      const vs = ctx.getVoiceState();
      playing = !!vs.playing;
      stage.classList.toggle('playing', playing);
    }
  }
  function startReelSync(){
    stopReelSync();
    const loop = () => { if (!openFlag) return; syncCassetteReel(); reelSyncTimer = setTimeout(loop, playing ? 500 : 3000); };
    reelSyncTimer = setTimeout(loop, 500);
  }
  function stopReelSync(){ if (reelSyncTimer) { clearTimeout(reelSyncTimer); reelSyncTimer = null; } }
  function toggleCassette(){
    if (typeof ctx.getVoiceState === 'function' && typeof ctx.toggleVoice === 'function') {
      const vs = ctx.getVoiceState();
      buzz(12);
      if (vs.hasTrack) {
        const nowPlaying = ctx.toggleVoice();
        playing = !!nowPlaying;
        stage.classList.toggle('playing', playing);
        cassetteActivated = true;
        updateCassLabel();
        return;
      }
    }
    const saved = getSavedVoiceIds();
    triggerVoiceMini(saved);
  }
  audio.addEventListener('ended', () => {
    if (!tracks || !tracks.length || !curTrack) { playing = false; syncMini(); updateCassLabel(); return; }
    const { pool, selected } = getActivePool(tracks);
    if (selected && pool.length) {
      const i = pool.findIndex(t => t.id === curTrack.id);
      playTrack(pool[(i + 1) % pool.length]);
    } else {
      const others = pool.length > 1 ? pool.filter(t => t.id !== curTrack.id) : pool;
      playTrack(others[Math.floor(Math.random() * others.length)]);
    }
  });
  audio.addEventListener('pause', () => { playing = false; syncMini(); updateCassLabel(); });
  audio.addEventListener('play',  () => { playing = true; syncMini(); updateCassLabel(); });

  function openTrackList(){
    $('dkOvTracks').hidden = false;
    const body = $('dkTrBody');
    body.innerHTML = '<div style="padding:18px;text-align:center;opacity:.65">불러오는 중…</div>';
    loadTracks().then(list => {
      if (!list.length) { body.innerHTML = '<div style="padding:18px;text-align:center;opacity:.65">등록된 곡이 없습니다.</div>'; return; }
      const { pool, selected } = getActivePool(list);
      const showList = selected ? pool : list;
      const headNote = selected
        ? `<div style="padding:6px 6px 8px;font-size:11.5px;opacity:.72">음성공양에서 담은 선택곡 ${pool.length}곡</div>`
        : `<div style="padding:6px 6px 8px;font-size:11.5px;opacity:.72">담아 둔 선택곡이 없어 랜덤으로 들려 드립니다</div>`;
      body.innerHTML = headNote + showList.map(t => {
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
          if (tr) { triggerVoiceMini([tr.id]); $('dkOvTracks').hidden = true; }
        });
      });
    });
  }

  /* 펼친 책 공통 상태 (swipe 좌우 넘김) */
  let bookMode = null; let memoDateChecked = false; // 'post' | 'nikaya' | 'memo'
  let bookIdx = 0;
  let bookMax = 0;
  let bookSwipeX = null;

  const bookBody = $('dkBookBody');
  const bookPrev = $('dkBookPrev');
  const bookNext = $('dkBookNext');
  const bookPg   = $('dkBookPg');

  function formatNikayaBody(raw){
    const s = Array.isArray(raw)
      ? raw.map(b => typeof b === 'string' ? b : (b.text || b.ko || '')).join('\n\n')
      : String(raw || '');
    const blocks = [];
    const re = /\[(Q|B|P)(?::[^\]]*)?\]([\s\S]*?)\[\/\1\]/g;
    let last = 0, m;
    while ((m = re.exec(s)) !== null) {
      if (m.index > last) blocks.push({ t: 'T', v: s.slice(last, m.index) });
      blocks.push({ t: m[1], v: m[2] });
      last = re.lastIndex;
    }
    if (last < s.length) blocks.push({ t: 'T', v: s.slice(last) });
    return blocks.map(bl => {
      const clean = bl.v.replace(/\[\/?[QBP](?::[^\]]*)?\]/g, '').trim();
      if (!clean) return '';
      if (bl.t === 'P') {
        return `<details class="dk-nk-pali"><summary>원문보기</summary><p>${esc(clean)}</p></details>`;
      }
      return clean.split(/\n+/).map(line => line.trim()).filter(Boolean).map(line => {
        const lm = line.match(/^\[L:(\d+)\/(\d+)\|([^\]]+)\]\s*(.*)$/);
        if (lm) {
          return `<div class="dk-nk-l">${esc(lm[1] + '/' + lm[2] + ' ' + lm[3].trim())}</div>` +
                 (lm[4] ? `<p class="dk-nk-p ${bl.t === 'B' ? 'dk-nk-b' : (bl.t === 'Q' ? 'dk-nk-q' : '')}">${esc(lm[4])}</p>` : '');
        }
        const cls = bl.t === 'B' ? 'dk-nk-p dk-nk-b' : (bl.t === 'Q' ? 'dk-nk-p dk-nk-q' : 'dk-nk-p');
        return `<p class="${cls}">${esc(line.replace(/\[L:[^\]]*\]/g, ''))}</p>`;
      }).join('');
    }).join('');
  }

  let seriesCache = null;
  async function loadSeries(){
    if (seriesCache) return seriesCache;
    try {
      const r = await fetch('series-data.json?v=270101b', { cache: 'no-cache' });
      if (r.ok) seriesCache = await r.json();
    } catch(e){}
    return seriesCache;
  }

  async function renderBook(){
    if (bookMode === 'series_tea' || bookMode === 'series_buddha') {
      const key = bookMode === 'series_tea' ? 'tea' : 'buddha';
      const data = await loadSeries();
      const bk = data && data.books && data.books[key];
      const chs = bk && Array.isArray(bk.chapters) ? bk.chapters : [];
      bookMax = chs.length;
      if (!chs.length) {
        bookBody.innerHTML = '<p style="opacity:.7;text-align:center;padding:24px 0">아직 준비된 장이 없습니다.</p>';
        bookPg.textContent = '0 / 0';
        bookPrev.disabled = bookNext.disabled = true;
        return;
      }
      if (bookIdx < 0) bookIdx = 0;
      if (bookIdx >= chs.length) bookIdx = chs.length - 1;
      const ch = chs[bookIdx];
      if (key === 'tea') st.seriesTeaNo = Number(ch.no);
      else st.seriesBuddhaNo = Number(ch.no);
      saveState(st);
      const pHtml = (ch.paragraphs || []).map(t => {
        const s = String(t || '');
        const isDlg = s.startsWith('“') || s.startsWith('"');
        return `<p class="dk-sr-p${isDlg ? ' is-dialog' : ''}">${esc(s)}</p>`;
      }).join('');
      const fnHtml = (ch.footnotes && ch.footnotes.length)
        ? `<div class="dk-sr-fn">${ch.footnotes.map(f => `<p>${esc(f)}</p>`).join('')}</div>`
        : '';
      bookBody.innerHTML = `
        <div class="dk-sr-kicker">${esc(ch.label || '')}</div>
        <h4 class="dk-sr-title">${esc(ch.title || '')}</h4>
        <hr class="dk-sr-rule">
        ${ch.image ? `<img class="dk-sr-img" src="${esc(ch.image)}?v=270101a" alt="${esc(ch.imageAlt || '')}" loading="lazy" decoding="async" fetchpriority="low">` : ''}
        ${pHtml}
        <div class="dk-sr-end">✦</div>
        ${fnHtml}
      `;
      bookBody.scrollTop = 0;
      bookPg.textContent = `${bookIdx + 1} / ${chs.length}`;
      bookPrev.disabled = bookIdx <= 0;
      bookNext.disabled = bookIdx >= chs.length - 1;
    } else if (bookMode === 'post') {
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
      st.postKey = (p.date || '') + '_' + (p.slot || '') + (p._pageNo === 2 ? '_2' : '');
      saveState(st);
      const pairTag = p._hasPair ? ` · ${p._pageNo}/2장` : '';
      bookBody.innerHTML = `
        ${p.img ? `<img class="dk-post-img${p._pageNo === 2 ? ' dk-p2-img' : ''}" src="${esc(p.img)}" alt="" loading="lazy" decoding="async" fetchpriority="low" onload="this.classList.add('is-loaded')" onerror="this.classList.add('is-loaded')">` : ''}
        <h4>${esc(p.title || '')}</h4>
        <div class="dk-sh-meta">${esc(p.date || '')}${p.source ? ' · ' + esc(p.source) : ''}${pairTag}</div>
        <div class="dk-sh-text">${esc(p.body || '')}</div>
      `;
      const _pImg = bookBody.querySelector('img.dk-post-img');
      if (_pImg && _pImg.complete) _pImg.classList.add('is-loaded');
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
        bookBody.innerHTML = `
          <div class="dk-sh-meta">${esc(it.group || '')} · ${esc(it.id || '')}</div>
          <h4>${esc(it.title || '')}</h4>
          ${it.sub ? `<div class="dk-sh-meta" style="margin-bottom:12px">${esc(it.sub)}</div>` : ''}
          <div class="dk-nk-body">${formatNikayaBody(it.body)}</div>
        `;
        bookBody.scrollTop = 0;
      }
      bookPg.textContent = `${bookIdx} / ${total}`;
      bookPrev.disabled = bookIdx <= 1;
      bookNext.disabled = bookIdx >= total;
    } else if (bookMode === 'memo') {
      {
        const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
        if (!st.memos.length) {
          st.memos.push({ id: 'm-' + Date.now(), date: today, text: '' });
          bookIdx = 0;
        } else if (!memoDateChecked) {
          memoDateChecked = true;
          const last = st.memos[st.memos.length - 1];
          if (!String(last.text || '').trim()) { last.date = today; bookIdx = st.memos.length - 1; }
          else if (last.date && last.date < today) { st.memos.push({ id: 'm-' + Date.now(), date: today, text: '' }); bookIdx = st.memos.length - 1; }
        }
        saveState(st);
      }
      if (bookIdx < 0) bookIdx = 0;
      if (bookIdx >= st.memos.length) bookIdx = st.memos.length - 1;
      st.memoIdx = bookIdx;
      saveState(st);
      const m = st.memos[bookIdx];
      bookBody.innerHTML = `
        <div class="dk-sh-meta" style="display:flex;justify-content:space-between;align-items:center">
          <button type="button" id="dkMemoDate" style="border:0;background:transparent;color:inherit;font:inherit;padding:0;cursor:pointer">${esc(m.date || '')}${(() => { const same = st.memos.filter(x => x.date === m.date); return same.length > 1 ? ' (' + (same.indexOf(m) + 1) + '/' + same.length + ')' : ''; })()} ▾</button>
          <button type="button" class="dk-nav-btn" id="dkMemoNew" style="padding:2px 10px;font-size:11.5px">+ 새 쪽</button>
        </div>
        <div id="dkMemoCal" hidden style="margin:8px 0"></div>
        <textarea class="dk-memo-ta" id="dkMemoTa" placeholder="오늘 마음에 남은 한 줄을 조용히 적어 보세요. (내 폰에만 저장됩니다)">${esc(m.text || '')}</textarea>
        <div class="dk-memo-actions">
          ${st.memos.length > 1 ? '<button type="button" class="dk-btn-del" id="dkMemoDel"' + ((String(m.text || '').trim() || st.memos.filter(x => x.date === m.date).length > 1) ? '' : ' hidden') + '>이 쪽 지우기</button>' : ''}
          <button type="button" class="dk-btn-gold" id="dkMemoSave">저장</button>
        </div>
      `;
      bookPg.textContent = `${bookIdx + 1} / ${st.memos.length}`;
      bookPrev.disabled = bookIdx <= 0;
      bookNext.disabled = bookIdx >= st.memos.length - 1;

      const dateBtn = bookBody.querySelector('#dkMemoDate');
      const calBox = bookBody.querySelector('#dkMemoCal');
      if (dateBtn && calBox) dateBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (!calBox.hidden) { calBox.hidden = true; return; }
        const base = (m.date || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())).split('-').map(Number);
        let cy = base[0], cm = base[1];
        const written = {}; st.memos.forEach(x => { if (String(x.text || '').trim()) written[x.date] = (written[x.date] || 0) + 1; });
        const draw = () => {
          const first = new Date(cy, cm - 1, 1).getDay();
          const days = new Date(cy, cm, 0).getDate();
          let h = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><button type="button" data-cal="-1" style="border:0;background:transparent;color:inherit;font-size:16px;cursor:pointer">‹</button><b>' + cy + '년 ' + cm + '월</b><button type="button" data-cal="1" style="border:0;background:transparent;color:inherit;font-size:16px;cursor:pointer">›</button></div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font-size:13px">';
          for (let i = 0; i < first; i++) h += '<span></span>';
          for (let d = 1; d <= days; d++) {
            const ds = cy + '-' + String(cm).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            const cnt = written[ds] || 0; const dot = cnt ? '<span style="display:block;font-size:8px;line-height:1;color:#c9a24a">●' + (cnt > 1 ? '+' + cnt : '') + '</span>' : '<span style="display:block;font-size:8px;line-height:1">&nbsp;</span>';
            const cur = ds === m.date ? 'background:rgba(201,162,74,.25);border-radius:8px;' : '';
            h += '<button type="button" data-day="' + ds + '" style="border:0;background:transparent;color:' + (st.memos.some(x => x.date === ds) ? 'inherit' : '#9a938a') + ';font:inherit;cursor:pointer;padding:3px 0;' + cur + '">' + d + dot + '</button>';
          }
          calBox.innerHTML = h + '</div>';
          calBox.querySelectorAll('[data-cal]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); cm += Number(b.dataset.cal); if (cm < 1) { cm = 12; cy--; } if (cm > 12) { cm = 1; cy++; } draw(); }));
          calBox.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', ev => {
            ev.stopPropagation();
            const d = b.dataset.day;
            let idx = st.memos.findIndex(x => x.date === d);
            if (idx < 0) {
              let pos = st.memos.findIndex(x => (x.date || '') > d);
              if (pos < 0) pos = st.memos.length;
              st.memos.splice(pos, 0, { id: 'm-' + Date.now(), date: d, text: '' }); idx = pos;
            }
            bookIdx = idx; saveState(st); renderBook();
          }));
        };
        draw(); calBox.hidden = false;
      });
      const ta = bookBody.querySelector('#dkMemoTa');
      let taSx = null, taSy = null;
      ta.addEventListener('touchstart', e => { const t = e.touches[0]; taSx = t.clientX; taSy = t.clientY; }, { passive: true });
      ta.addEventListener('touchmove', e => { if (taSx == null) return; const t = e.touches[0]; const dx = t.clientX - taSx; if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(t.clientY - taSy) * 1.2) { e.preventDefault(); const shift = Math.max(-44, Math.min(44, dx * 0.36)); bookBody.style.transition = 'none'; bookBody.style.transform = 'translateX(' + shift.toFixed(1) + 'px)'; bookBody.style.opacity = String(Math.max(0.72, 1 - Math.abs(dx) / 360)); } }, { passive: false });
      ta.addEventListener('touchend', e => { if (taSx == null) return; const t = e.changedTouches[0]; const dx = t.clientX - taSx, dy = t.clientY - taSy; taSx = taSy = null; bookBody.style.transition = 'transform .22s ease, opacity .2s ease'; bookBody.style.transform = ''; bookBody.style.opacity = ''; if (Math.abs(dx) >= 58 && Math.abs(dx) > Math.abs(dy) * 1.4) stepBook(dx < 0 ? 1 : -1); }, { passive: true });
      ta.addEventListener('input', () => { m.text = ta.value; saveState(st); const db = bookBody.querySelector('#dkMemoDel'); if (db) db.hidden = !(String(ta.value || '').trim() || st.memos.filter(x => x.date === m.date).length > 1); });
      bookBody.querySelector('#dkMemoSave').addEventListener('click', e => { e.stopPropagation();
        m.text = ta.value; saveState(st); toast('내 방 메모장에 저장했습니다.');
      });
      bookBody.querySelector('#dkMemoNew').addEventListener('click', e => { e.stopPropagation();
        const today = m.date || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
        const emptyIdx = st.memos.findIndex(x => x.date === today && !String(x.text || '').trim());
        if (emptyIdx >= 0) { toast('빈 쪽에는 새 쪽을 만들지 않아요.'); bookIdx = emptyIdx; saveState(st); renderBook(); return; }
        if (!String(ta.value || '').trim()) { toast('빈 쪽에는 새 쪽을 만들지 않아요.'); return; }
        let pos = st.memos.length; while (pos > 0 && (st.memos[pos - 1].date || '') > today) pos--; st.memos.splice(pos, 0, { id: 'm-' + Date.now(), date: today, text: '' }); bookIdx = pos;
        saveState(st); renderBook();
      });
      const delBtn = bookBody.querySelector('#dkMemoDel');
      if (delBtn) delBtn.addEventListener('click', e => { e.stopPropagation();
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
    const sheet = $('dkBookSheet');
    sheet.classList.remove('book-post', 'book-nikaya', 'book-memo', 'book-series_tea', 'book-series_buddha');
    sheet.classList.add('book-' + mode);
    const wasHidden = $('dkOvBook').hidden;
    $('dkOvBook').hidden = false;
    if (wasHidden && !_bookHistArmed) { pushOvHist('book'); _bookHistArmed = true; }
    if (mode === 'series_tea' || mode === 'series_buddha') {
      const key = mode === 'series_tea' ? 'tea' : 'buddha';
      $('dkBookTitle').textContent = key === 'tea' ? '📘 산사 찻자리' : '📙 흙길 위의 붓다';
      const data = await loadSeries();
      const chs = (data && data.books && data.books[key] && data.books[key].chapters) || [];
      const savedNo = key === 'tea' ? st.seriesTeaNo : st.seriesBuddhaNo;
      const found = (savedNo != null) ? chs.findIndex(c => Number(c.no) === Number(savedNo)) : -1;
      bookIdx = found >= 0 ? found : 0;
    } else if (mode === 'post') {
      $('dkBookTitle').textContent = '📗 쉬는 글 책';
      const list = await loadPosts();
      const found = st.postKey ? list.findIndex(p => ((p.date || '') + '_' + (p.slot || '') + (p._pageNo === 2 ? '_2' : '')) === st.postKey) : -1;
      /* 저장한 책갈피 없으면 맨 끝(최신 글의 1장)부터 열기 */
      bookIdx = found >= 0 ? found : Math.max(0, list.length - 1);
    } else if (mode === 'nikaya') {
      $('dkBookTitle').textContent = '📙 니까야 책';
      bookIdx = Math.max(1, Number(st.nikayaSeq || 1));
    } else {
      $('dkBookTitle').textContent = '📕 메모장 · 일기장';
      memoDateChecked = false;
      bookIdx = Number(st.memoIdx || 0);
    }
    renderBook();
  }

  let pgPopTimer = null;
  function showPgPop(label){
    const el = $('dkPgPop');
    if (!el) return;
    el.textContent = label;
    el.classList.add('show');
    if (pgPopTimer) clearTimeout(pgPopTimer);
    pgPopTimer = setTimeout(() => el.classList.remove('show'), 650);
  }

  function stepBook(delta){
    buzz(8);
    const cls = delta > 0 ? 'turn-next' : 'turn-prev';
    if (bookMode === 'nikaya') {
      const next = bookIdx + delta;
      if (next >= 1 && next <= bookMax) {
        bookIdx = next;
        bookBody.classList.remove('turn-next', 'turn-prev');
        void bookBody.offsetWidth;
        bookBody.classList.add(cls);
        showPgPop(bookIdx + ' / ' + bookMax);
        renderBook();
      }
    } else {
      const next = bookIdx + delta;
      if (next >= 0 && next < (bookMode === 'memo' ? st.memos.length : bookMax)) {
        bookIdx = next;
        bookBody.classList.remove('turn-next', 'turn-prev');
        void bookBody.offsetWidth;
        bookBody.classList.add(cls);
        showPgPop((bookIdx + 1) + ' / ' + (bookMode === 'memo' ? st.memos.length : bookMax));
        renderBook();
      }
    }
  }

  /* 사경(sagyeong.js) 방식 자체 핀치 확대·이동 (레이어 고정 · 안쪽 글만 확대/이동 · 더블탭 없음) */
  const BOOK_THRESH = 58;
  let bZoom = { scale: 1, x: 0, y: 0 };
  let zMode = '', zStartDist = 0, zStartScale = 1, zSx = 0, zSy = 0, zOx = 0, zOy = 0;
  let bookPinch = false, bookSwipeY = null, bookTracking = false, bookHoriz = false, bookDragDx = 0;
  const dist2 = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const ensureZoomInner = () => {
    let inner = bookBody.firstElementChild;
    if (!inner || !inner.classList.contains('dk-zoom-inner')) {
      inner = document.createElement('div');
      inner.className = 'dk-zoom-inner';
      while (bookBody.firstChild) inner.appendChild(bookBody.firstChild);
      bookBody.appendChild(inner);
    }
    return inner;
  };
  const applyBookZoom = () => {
    const sheet = $('dkBookSheet');
    if (bZoom.scale <= 1.01) {
      bZoom.scale = 1; bZoom.x = 0; bZoom.y = 0;
      bookBody.classList.remove('dk-pinch-on');
      if (sheet) { sheet.style.transition = ''; sheet.style.transform = ''; }
      return;
    }
    bookBody.classList.add('dk-pinch-on');
    const maxX = Math.max(0, (sheet ? sheet.clientWidth : bookBody.clientWidth) * (bZoom.scale - 1) * 0.65);
    const maxY = Math.max(0, (sheet ? sheet.clientHeight : bookBody.clientHeight) * (bZoom.scale - 1) * 0.48);
    bZoom.x = Math.min(maxX + 40, Math.max(-maxX - 40, bZoom.x));
    bZoom.y = Math.min(maxY + 40, Math.max(-maxY - 40, bZoom.y));
    if (sheet) {
      sheet.style.transition = 'none';
      sheet.style.transformOrigin = 'center center';
      sheet.style.willChange = 'transform';
      sheet.style.transform = `translate3d(${bZoom.x.toFixed(1)}px, ${bZoom.y.toFixed(1)}px, 0) scale(${bZoom.scale.toFixed(3)})`;
    }
  };
  const resetBookZoom = () => { bZoom = { scale: 1, x: 0, y: 0 }; zMode = ''; applyBookZoom(); };
  /* renderBook 후 내용이 바뀌면 내부 zoom wrapper 유지/초기화 */
  const _origRenderBook = renderBook;
  renderBook = function(){
    resetBookZoom();
    const r = _origRenderBook.apply(this, arguments);
    if (bookMode !== 'memo') {
      ensureZoomInner();
      if (r && r.then) r.then(() => { if (bookMode !== 'memo') ensureZoomInner(); });
    }
    return r;
  };
  const resetBookSwipe = () => {
    const wasMoving = bookHoriz || bookDragDx !== 0;
    bookTracking = false; bookHoriz = false; bookSwipeX = null; bookSwipeY = null; bookDragDx = 0;
    if (!wasMoving) return;
    bookBody.style.transition = 'transform .22s ease, opacity .2s ease';
    bookBody.style.transform = '';
    bookBody.style.opacity = '';
  };
  let scrollVel = 0, scrollLastY = 0, scrollLastT = 0, scrollMomentumId = 0;
  bookBody.addEventListener('touchstart', e => {
    if (bookMode === 'memo' || (e.target && (e.target.tagName === 'TEXTAREA' || e.target.closest('button')))) { zMode = ''; bookTracking = false; return; }
    if (e.touches && e.touches.length === 2) {
      if (bookMode === 'memo') return;
      bookPinch = true; resetBookSwipe();
      ensureZoomInner();
      zMode = 'pinch';
      zStartDist = dist2(e.touches);
      zStartScale = bZoom.scale;
      return;
    }
    if (e.touches && e.touches.length === 1) {
      if (bZoom.scale > 1.01) {
        resetBookSwipe();
        zMode = 'pan';
        zSx = e.touches[0].clientX; zSy = e.touches[0].clientY;
        zOx = bZoom.x; zOy = bZoom.y;
        return;
      }
      zMode = '';
      if (scrollMomentumId) { cancelAnimationFrame(scrollMomentumId); scrollMomentumId = 0; }
      scrollVel = 0; scrollLastY = e.touches[0].clientY; scrollLastT = performance.now();
      bookSwipeX = e.touches[0].clientX;
      bookSwipeY = e.touches[0].clientY;
      zOy = bookBody.scrollTop;
      bookTracking = true; bookHoriz = false; bookDragDx = 0;
      bookBody.style.transition = 'none';
    }
  }, { passive: true });
  bookBody.addEventListener('touchmove', e => {
    if (bookMode === 'memo') return;
    if (zMode === 'pinch' && e.touches && e.touches.length === 2) {
      e.preventDefault();
      const s = zStartScale * (dist2(e.touches) / Math.max(10, zStartDist));
      bZoom.scale = Math.max(1, Math.min(3, s));
      applyBookZoom();
      return;
    }
    if (zMode === 'pan' && bZoom.scale > 1.01 && e.touches && e.touches.length === 1) {
      e.preventDefault();
      const dx = e.touches[0].clientX - zSx;
      let dy = e.touches[0].clientY - zSy;
      zSx = e.touches[0].clientX; zSy = e.touches[0].clientY;
      bZoom.x += dx;
      const sheet = $('dkBookSheet');
      const maxY = Math.max(0, (sheet ? sheet.clientHeight : bookBody.clientHeight) * (bZoom.scale - 1) * 0.48) + 40;
      if (dy < 0) {
        const room = Math.max(0, bZoom.y + maxY);
        const use = Math.min(room, -dy);
        bZoom.y -= use; dy += use;
        if (dy < 0) bookBody.scrollTop += (-dy) / bZoom.scale;
      } else if (dy > 0) {
        const room = Math.max(0, bookBody.scrollTop * bZoom.scale);
        const use = Math.min(room, dy);
        bookBody.scrollTop -= use / bZoom.scale; dy -= use;
        if (dy > 0) bZoom.y = Math.min(maxY, bZoom.y + dy);
      }
      applyBookZoom();
      return;
    }
    if (e.touches && e.touches.length > 1) { bookPinch = true; resetBookSwipe(); return; }
    if (bookPinch || bZoom.scale > 1.01 || !bookTracking || !e.touches || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - bookSwipeX;
    const dy = e.touches[0].clientY - bookSwipeY;
    if (!bookHoriz) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
        e.preventDefault();
        const now = performance.now();
        const dt = Math.max(1, now - scrollLastT);
        scrollVel = scrollVel * 0.6 + (-(e.touches[0].clientY - scrollLastY) / dt) * 0.4;
        scrollLastY = e.touches[0].clientY; scrollLastT = now;
        bookBody.scrollTop = zOy - dy;
        return;
      }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) bookHoriz = true;
      else return;
    }
    e.preventDefault();
    bookDragDx = dx;
    const shift = Math.max(-44, Math.min(44, dx * 0.36));
    bookBody.style.transform = `translateX(${shift.toFixed(1)}px)`;
    bookBody.style.opacity = String(Math.max(0.72, 1 - Math.abs(dx) / 360));
  }, { passive: false });
  const endBookDrag = e => {
    if (zMode === 'pinch' || zMode === 'pan') {
      if (!e.touches || e.touches.length === 0) {
        zMode = '';
        bookPinch = false;
        if (bZoom.scale <= 1.05) resetBookZoom();
      }
      return;
    }
    if (bookPinch) { if (!e.touches || e.touches.length === 0) bookPinch = false; resetBookSwipe(); return; }
    if (!bookTracking) return;
    const dx = (e.changedTouches && e.changedTouches[0] && bookSwipeX != null) ? (e.changedTouches[0].clientX - bookSwipeX) : bookDragDx;
    const wasHoriz = bookHoriz;
    resetBookSwipe();
    if (wasHoriz && Math.abs(dx) >= BOOK_THRESH) stepBook(dx < 0 ? 1 : -1);
    else if (!wasHoriz && Math.abs(scrollVel) > 0.22) {
      let v = Math.max(-1.7, Math.min(1.7, scrollVel)) * 16;
      const glide = () => {
        bookBody.scrollTop += v;
        v *= 0.94;
        if (Math.abs(v) > 0.4) scrollMomentumId = requestAnimationFrame(glide);
        else scrollMomentumId = 0;
      };
      scrollMomentumId = requestAnimationFrame(glide);
    }
    scrollVel = 0;
  };
  bookBody.addEventListener('touchend', endBookDrag, { passive: true });
  bookBody.addEventListener('touchcancel', e => {
    if (!e.touches || e.touches.length === 0) { zMode = ''; bookPinch = false; }
    resetBookSwipe();
  }, { passive: true });

  /* 이벤트 연결 */
  const MOTTO_FONTS = [
    "'Hahmlet', 'Noto Serif KR', serif",
    "'Noto Sans KR', sans-serif",
    "'Gungsuh', 'Batang', 'Noto Serif KR', Georgia, serif"
  ];
  let tempMottoFont = 0;
  function syncMottoDots(idx){
    const i = (idx >= 0 && idx < MOTTO_FONTS.length) ? idx : 0;
    const inEl = $('dkMottoIn');
    if (inEl) inEl.style.fontFamily = MOTTO_FONTS[i];
    const sel = $('dkMottoSel');
    if (sel) sel.value = String(i);
  }
  const MOTTO_RANDOM = ['일체유심조','제행무상','제법무아','일체개고','회광반조','수처작주','화광동진','이심전심','견성성불','평상심시도'];
  let currentMotto = '';
  function pickRandomMotto(){
    if (st.mottoCustom || (st.motto && st.motto.trim() && st.motto.trim() !== '가화만사성')) { currentMotto = st.motto.trim().slice(0,5); return; }
    currentMotto = MOTTO_RANDOM[Math.floor(Math.random() * MOTTO_RANDOM.length)];
  }
  function syncScrollMotto(){
    const el = $('dkScrollTxt');
    if (!el) return;
    const t = currentMotto || ((st.motto && st.motto.trim()) ? st.motto.trim().slice(0, 5) : '가화만사성');
    const fi = (Number(st.mottoFont) >= 0 && Number(st.mottoFont) < MOTTO_FONTS.length) ? Number(st.mottoFont) : 0;
    el.textContent = t;
    el.style.fontFamily = MOTTO_FONTS[fi];
    const len = Array.from(t).length;
    el.style.letterSpacing = len <= 1 ? '0em' : len === 2 ? '.95em' : len === 3 ? '.55em' : len === 4 ? '.32em' : '.16em';
    el.style.marginRight = len <= 1 ? '0' : el.style.letterSpacing;
  }
  pickRandomMotto(); syncScrollMotto();
  $('dkBtnScroll').addEventListener('click', () => {
    tempMottoFont = Number(st.mottoFont) || 0;
    syncMottoDots(tempMottoFont);
    $('dkMottoIn').value = (currentMotto || st.motto || '').slice(0, 5);
    $('dkOvMotto').hidden = false;
    setTimeout(() => $('dkMottoIn').focus(), 40);
  });
  $('dkMottoCancel').addEventListener('click', () => { $('dkOvMotto').hidden = true; });
  $('dkOvMotto').addEventListener('click', e => { if (e.target === $('dkOvMotto')) $('dkOvMotto').hidden = true; });
  const saveMotto = () => {
    const v = $('dkMottoIn').value.trim().slice(0, 5);
    st.motto = v || '일체유심조'; st.mottoCustom = true; currentMotto = st.motto;
    st.mottoFont = tempMottoFont;
    saveState(st); syncScrollMotto();
    $('dkOvMotto').hidden = true;
    toast(`‘${st.motto}’ 족자를 걸었습니다.`);
  };
  $('dkMottoSel').addEventListener('change', e => {
    tempMottoFont = Number(e.target.value) || 0;
    buzz(8);
    syncMottoDots(tempMottoFont);
  });
  $('dkMottoSave').addEventListener('click', saveMotto);
  $('dkMottoIn').addEventListener('keydown', e => { if (e.key === 'Enter') saveMotto(); });

  if (st.lampHintSeen) stage.classList.add('hint-gone');
  $('dkBtnLamp').addEventListener('click', () => {
    if (!st.lampHintSeen) { st.lampHintSeen = true; saveState(st); stage.classList.add('hint-gone'); }
    setLamp(!lampOn, true);
  });
  $('dkBtnCandle').addEventListener('click', () => setCandle(!candleOn, true));
  /* 실제 창짝 2개 독립 드래그 (열림 0~1 저장) */
  const winBox = $('dkWindow');
  const leafL = $('dkWinL');
  const leafR = $('dkWinR');
  let moonTiltX = 0, moonTiltY = 0, stageW = 0, stageH = 0;
  function syncMoonClip(){
    if (stage.dataset.phase !== 'night' && stage.dataset.phase !== 'dusk' && stage.dataset.phase !== 'dawn') return;
    const moon = stage.querySelector('.dk-moon');
    if (!moon) return;
    if (!stageW) { stageW = stage.clientWidth; stageH = stage.clientHeight; }
    if (!stageW) return;
    const W = stageW, H = stageH;
    const winX = W * 0.403, winW = W * 0.469;
    const winY = H * 0.204, winH = H * 0.352;
    const moonX = W * 0.615 - 12 + moonTiltX;
    const moonY = H * 0.255 - 12 + moonTiltY;
    const leafLEdge = winX + winW * 0.502 * (1 - winL * 0.82);
    const leafREdge = winX + winW * (0.498 + 0.502 * winR * 0.82);
    const top = Math.max(0, winY - moonY);
    const bottom = Math.max(0, moonY + 48 - (winY + winH));
    const left = Math.max(0, Math.min(48, leafLEdge - moonX));
    const right = Math.max(0, Math.min(48, moonX + 48 - leafREdge));
    moon.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px)`;
  }
  function applyWindows(){
    leafL.style.transform = `translateX(${-winL * 82}%)`;
    leafR.style.transform = `translateX(${winR * 82}%)`;
    syncMoonClip();
    syncSun();
  }
  applyWindows();
  function bindWindowDrag(el, isLeft){
    let dragging = false, startX = 0, startVal = 0;
    el.addEventListener('pointerdown', e => {
      dragging = true; startX = e.clientX;
      startVal = isLeft ? winL : winR;
      el._lastStep = Math.round(startVal / 0.08);
      try { el.setPointerCapture(e.pointerId); } catch(_){}
      e.stopPropagation();
    });
    el.addEventListener('pointermove', e => {
      if (!dragging) return;
      const maxPx = Math.max(40, winBox.getBoundingClientRect().width * 0.42);
      const dx = e.clientX - startX;
      const delta = isLeft ? (-dx / maxPx) : (dx / maxPx);
      const next = Math.max(0, Math.min(1, startVal + delta));
      if (isLeft) winL = next; else winR = next;
      applyWindows();
      if (typeof el._lastStep !== 'number') el._lastStep = Math.round(startVal / 0.08);
      const step = Math.round(next / 0.08);
      if (step !== el._lastStep) {
        el._lastStep = step;
        if (next <= 0.001) { buzz(15); playWindowBump('clack'); } /* 두 문짝이 만나 닫힐 때 딱! */
        else if (next >= 0.999) { buzz(15); playWindowBump('thud'); } /* 바깥 문틀에 닿아 다 열릴 때 턱! */
        else buzz(6); /* 나무 문틀 미끄러지는 드르륵 */
      }
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      const val = isLeft ? winL : winR;
      if (Math.abs(val - startVal) > 0.04) { buzz(12); playWindowSound(val < startVal); }
      st.winL = +winL.toFixed(3);
      st.winR = +winR.toFixed(3);
      saveState(st);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  bindWindowDrag(leafL, true);
  bindWindowDrag(leafR, false);

  
/* 나무 창문 부딪힘 소리: '딱!' (닫혀 맞닿을 때) / '턱!' (바깥 문틀에 닿을 때) */
function playWindowBump(kind){
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_ac) _ac = new AC();
    if (_ac.state === 'suspended') _ac.resume().catch(()=>{});
    const now = _ac.currentTime;
    const isClack = (kind === 'clack');
    const dur = isClack ? 0.055 : 0.085;
    const len = Math.floor(_ac.sampleRate * dur);
    const buf = _ac.createBuffer(1, len, _ac.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * (isClack ? 0.16 : 0.24)));
    }
    const src = _ac.createBufferSource(); src.buffer = buf;
    const bp = _ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isClack ? 1180 : 340;
    bp.Q.value = isClack ? 3.8 : 2.2;
    const g = _ac.createGain();
    g.gain.setValueAtTime(isClack ? 0.26 : 0.30, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp); bp.connect(g); g.connect(_ac.destination);
    src.start(now);

    const body = _ac.createOscillator();
    const bg = _ac.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(isClack ? 640 : 185, now);
    body.frequency.exponentialRampToValueAtTime(isClack ? 240 : 78, now + dur);
    bg.gain.setValueAtTime(isClack ? 0.14 : 0.20, now);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    body.connect(bg); bg.connect(_ac.destination);
    body.start(now); body.stop(now + dur + 0.01);
  } catch(e){}
}

  /* 화면 기울기에 따라 창밖 풍경 살짝 움직이기 */
  const outsideEl = $('dkOutside');
  function onTilt(e){
    if (!openFlag || !outsideEl) return;
    const g = typeof e.gamma === 'number' ? e.gamma : 0;
    const b = typeof e.beta === 'number' ? (e.beta - 45) : 0;
    const tx = Math.max(-12, Math.min(12, g * 0.45));
    const ty = Math.max(-8, Math.min(8, b * 0.25));
    outsideEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
    const moonEl = stage.querySelector('.dk-moon');
    if (moonEl) { moonTiltX = tx * 0.6; moonTiltY = ty * 0.6; moonEl.style.transform = `translate3d(${moonTiltX.toFixed(1)}px, ${moonTiltY.toFixed(1)}px, 0)`; syncMoonClip(); }
  }
  window.addEventListener('deviceorientation', onTilt, true);
  $('dkBtnFrame').addEventListener('click', () => {
    if (!tracks) loadTracks();
    if (!frameList.length && !st.frameImg) return;
    /* 처음 열릴 때는 100% 벽에 걸린 '내 액자'(저장본 우선, 없으면 현재 벽 랜덤)를 0번에 고정! */
    const wallCurImg = st.frameImg || (frameList[frameIdx] && frameList[frameIdx].img) || '';
    if (wallCurImg && frameList.length) {
      const idx = frameList.findIndex(x => x.img === wallCurImg);
      if (idx >= 0) {
        frameIdx = idx;
      } else if (st.frameImg) {
        frameList.unshift({ img: st.frameImg, title: '내 액자' });
        frameIdx = 0;
      }
    }
    const it = frameList[frameIdx] || frameList[0] || { img: st.frameImg, title: '내 액자' };
    const wasHidden = $('dkOvFrame').hidden;
    $('dkOvFrame').hidden = false;
    if (wasHidden) pushOvHist('frame');
    $('dkFrameFullImg').src = it.img;
    $('dkFrameFullCap').textContent = it.title || it.date || '';
  });
  const _memoYrEl = $('dkMemoYr'); if (_memoYrEl) _memoYrEl.textContent = String(new Date().getFullYear());
  let _bookPulling = false;
  let _pullTimer = null;
  let _bookHistArmed = false;
  let _activeBookImg = null;
  let _ovHistDepth = 0;
  let _ignorePopOnce = false;
  function pushOvHist(name){
    try { history.pushState({ dkOv: name }, ''); _ovHistDepth++; } catch(e){}
  }
  function popOvHist(){
    if (_ovHistDepth > 0) {
      _ovHistDepth--;
      _ignorePopOnce = true;
      try { history.back(); } catch(e){ _ignorePopOnce = false; }
      setTimeout(() => { _ignorePopOnce = false; }, 120);
    }
  }
  function putDownBook(){
    if (_activeBookImg) {
      _activeBookImg.classList.remove('is-pulling');
      _activeBookImg = null;
    }
    if (_pullTimer) { clearTimeout(_pullTimer); _pullTimer = null; }
    panelEl.querySelectorAll('.dk-book-img.is-pulling').forEach(el => el.classList.remove('is-pulling'));
    _bookPulling = false;
  }
  function closeBookOverlay(fromPop){
    if ($('dkJumpBar')) $('dkJumpBar').hidden = true;
    $('dkOvBook').hidden = true;
    putDownBook();
    _bookHistArmed = false;
    if (!fromPop && _ovHistDepth > 0) popOvHist();
  }
  function closeClockOverlay(fromPop){
    $('dkOvClock').hidden = true;
    if (!fromPop && _ovHistDepth > 0) popOvHist();
  }
  function preloadBook(mode){
    try {
      if (mode === 'post') {
        loadPosts().then(list => {
          if (!list || !list.length) return;
          const found = st.postKey ? list.findIndex(p => ((p.date || '') + '_' + (p.slot || '') + (p._pageNo === 2 ? '_2' : '')) === st.postKey) : -1;
          const p = list[found >= 0 ? found : list.length - 1];
          if (p && p.img) { const im = new Image(); im.fetchPriority = 'low'; im.src = p.img; }
        }).catch(() => {});
      } else if (mode === 'nikaya') {
        loadNikayaBySeq(Math.max(1, Number(st.nikayaSeq || 1))).catch(() => {});
      } else if (mode === 'series_tea' || mode === 'series_buddha') {
        const key = mode === 'series_tea' ? 'tea' : 'buddha';
        loadSeries().then(data => {
          const chs = (data && data.books && data.books[key] && data.books[key].chapters) || [];
          const savedNo = key === 'tea' ? st.seriesTeaNo : st.seriesBuddhaNo;
          const found = (savedNo != null) ? chs.findIndex(c => Number(c.no) === Number(savedNo)) : -1;
          const ch = chs[found >= 0 ? found : 0];
          if (ch && ch.image) { const im = new Image(); im.fetchPriority = 'low'; im.src = ch.image + '?v=270101a'; }
        }).catch(() => {});
      }
    } catch(e){}
  }

  function pullOutBook(imgId, mode){
    if (_bookPulling) return;
    _bookPulling = true;
    buzz(10);
    preloadBook(mode);
    const imgEl = $(imgId);
    if (!imgEl) { _bookPulling = false; openBook(mode); return; }
    _activeBookImg = imgEl;
    imgEl.classList.add('is-pulling');
    if (!_bookHistArmed) { pushOvHist('book'); _bookHistArmed = true; }
    if (_pullTimer) clearTimeout(_pullTimer);
    _pullTimer = setTimeout(() => {
      _pullTimer = null;
      openBook(mode);
      _bookPulling = false;
    }, 760);
  }
  $('dkBtnBookPost').addEventListener('click', () => pullOutBook('dkImgPost', 'post'));
  $('dkBtnBookNikaya').addEventListener('click', () => pullOutBook('dkImgNikaya', 'nikaya'));
  $('dkBtnBookMemo').addEventListener('click', () => pullOutBook('dkImgMemo', 'memo'));
  $('dkBtnSeriesTea').addEventListener('click', () => pullOutBook('dkImgTea', 'series_tea'));
  $('dkBtnSeriesBuddha').addEventListener('click', () => pullOutBook('dkImgBuddha', 'series_buddha'));
  $('dkBtnCass').addEventListener('click', toggleCassette);
  $('dkBtnTracks').addEventListener('click', openTrackList);
  $('dkMiniPlay').addEventListener('click', toggleCassette);
  $('dkMiniList').addEventListener('click', openTrackList);

  $('dkBookClose').addEventListener('click', () => closeBookOverlay(false));
  $('dkBookPrev').addEventListener('click', () => stepBook(-1));
  $('dkBookNext').addEventListener('click', () => stepBook(1));

  /* 오른쪽 위 쪽수(N / 전체)를 누르면 빠른 이동 막대 토글 (기존 디자인 유지) */
  const jumpBar = $('dkJumpBar'), jumpInput = $('dkJumpInput');
  const doJump = (target1Based) => {
    if (!bookMax || bookMax <= 0) return;
    const n = Math.max(1, Math.min(bookMax, Number(target1Based) || 1));
    bookIdx = n - 1;
    jumpBar.hidden = true;
    buzz(10);
    renderBook();
  };
  bookPg.setAttribute('title', '눌러서 쪽수 바로 이동');
  bookPg.addEventListener('click', () => {
    if (!bookMax || bookMax <= 1) return;
    jumpBar.hidden = !jumpBar.hidden;
    if (!jumpBar.hidden) {
      buzz(8);
      jumpInput.max = String(bookMax);
      jumpInput.value = String(bookIdx + 1);
      setTimeout(() => { jumpInput.focus(); jumpInput.select(); }, 30);
    }
  });
  $('dkJumpFirst').addEventListener('click', () => doJump(1));
  $('dkJumpLast').addEventListener('click', () => doJump(bookMax));
  $('dkJumpGo').addEventListener('click', () => doJump(jumpInput.value));
  jumpInput.addEventListener('keydown', e => { if (e.key === 'Enter') doJump(jumpInput.value); });
  $('dkOvBook').addEventListener('click', e => { if (e.target === $('dkOvBook') || !e.target.closest('.dk-sheet')) closeBookOverlay(false); });

  $('dkTrClose').addEventListener('click', () => { $('dkOvTracks').hidden = true; });
  $('dkOvTracks').addEventListener('click', e => { if (e.target === $('dkOvTracks')) $('dkOvTracks').hidden = true; });

  /* 그림 가운데를 누르면 벽 액자 실제 비율 점선 박스가 뜨고, 드래그 후 선택·취소 (0KB 순수 CSS object-position) */
  const frameMat = $('dkFrameMat');
  const cropBox = $('dkCropBox');
  const cropBtns = $('dkFrameCropBtns');
  const normBtns = $('dkFrameNormalBtns');
  let cropMode = false;
  let cropState = null; // { minX, maxX, minY, maxY, x, y, w, h }
  let cropDrag = null;
  function exitCropMode(){
    cropMode = false;
    cropState = null;
    cropDrag = null;
    if (cropBox) cropBox.hidden = true;
    if (cropBtns) cropBtns.hidden = true;
    if (normBtns) normBtns.hidden = false;
  }
  function enterCropMode(){
    const imgEl = $('dkFrameFullImg');
    if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return;
    stopFrameSlide();
    const mr = imgEl.getBoundingClientRect();
    const padR = frameMat.getBoundingClientRect();
    const natR = imgEl.naturalWidth / imgEl.naturalHeight;
    const elR = mr.width / mr.height;
    let dw = mr.width, dh = mr.height;
    if (natR > elR) { dh = mr.width / natR; } else { dw = mr.height * natR; }
    const ox = (mr.left - padR.left) + (mr.width - dw) / 2;
    const oy = (mr.top - padR.top) + (mr.height - dh) / 2;
    const artEl = stage.querySelector('.dk-frame-art');
    const ar = artEl ? artEl.getBoundingClientRect() : null;
    const wallR = (ar && ar.width > 0 && ar.height > 0) ? (ar.width / ar.height) : 1.0;
    let bw = dw, bh = bw / wallR;
    if (bh > dh) { bh = dh; bw = bh * wallR; }
    const minX = ox, minY = oy;
    const maxX = ox + Math.max(0, dw - bw);
    const maxY = oy + Math.max(0, dh - bh);
    let initX = (minX + maxX) / 2, initY = (minY + maxY) / 2;
    const it = frameList[frameIdx];
    if (it && st.frameImg === it.img && st.framePos) {
      const m = String(st.framePos).match(/([\d.]+)%\s+([\d.]+)%/);
      if (m) {
        initX = minX + (maxX - minX) * (Number(m[1]) / 100);
        initY = minY + (maxY - minY) * (Number(m[2]) / 100);
      }
    }
    cropState = { minX, maxX, minY, maxY, x: initX, y: initY, w: bw, h: bh };
    cropBox.style.left = initX.toFixed(1) + 'px';
    cropBox.style.top = initY.toFixed(1) + 'px';
    cropBox.style.width = bw.toFixed(1) + 'px';
    cropBox.style.height = bh.toFixed(1) + 'px';
    cropBox.hidden = false;
    normBtns.hidden = true;
    cropBtns.hidden = false;
    cropMode = true;
    buzz(8);
  }
  frameMat.addEventListener('contextmenu', e => e.preventDefault());
  cropBox.addEventListener('pointerdown', e => {
    if (!cropMode || !cropState) return;
    e.stopPropagation();
    cropBox.setPointerCapture(e.pointerId);
    cropDrag = { px: e.clientX, py: e.clientY, sx: cropState.x, sy: cropState.y };
  });
  cropBox.addEventListener('pointermove', e => {
    if (!cropDrag || !cropState) return;
    e.preventDefault();
    const nx = Math.max(cropState.minX, Math.min(cropState.maxX, cropDrag.sx + (e.clientX - cropDrag.px)));
    const ny = Math.max(cropState.minY, Math.min(cropState.maxY, cropDrag.sy + (e.clientY - cropDrag.py)));
    cropState.x = nx; cropState.y = ny;
    cropBox.style.left = nx.toFixed(1) + 'px';
    cropBox.style.top = ny.toFixed(1) + 'px';
  });
  const endCropDrag = e => {
    if (e && e.pointerId != null) {
      try { if (cropBox.hasPointerCapture(e.pointerId)) cropBox.releasePointerCapture(e.pointerId); } catch(_){}
    }
    cropDrag = null;
  };
  cropBox.addEventListener('pointerup', endCropDrag);
  cropBox.addEventListener('pointercancel', endCropDrag);
  let _cropBtnLock = 0;
  let _cropGhostUntil = 0;
  document.addEventListener('click', e => {
    if (Date.now() < _cropGhostUntil) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  const doCropCancel = e => {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    const now = Date.now(); if (now - _cropBtnLock < 250) return; _cropBtnLock = now;
    _cropGhostUntil = now + 400;
    exitCropMode();
    buzz(6);
  };
  const doCropOk = e => {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    const now = Date.now(); if (now - _cropBtnLock < 250) return; _cropBtnLock = now;
    _cropGhostUntil = now + 400;
    const it = frameList[frameIdx];
    if (!it || !cropState) return;
    const rx = (cropState.maxX - cropState.minX) > 0.5 ? ((cropState.x - cropState.minX) / (cropState.maxX - cropState.minX) * 100) : 50;
    const ry = (cropState.maxY - cropState.minY) > 0.5 ? ((cropState.y - cropState.minY) / (cropState.maxY - cropState.minY) * 100) : 50;
    st.frameImg = it.img;
    st.framePos = rx.toFixed(1) + '% ' + ry.toFixed(1) + '%';
    saveState(st);
    paintWallFrame(frameIdx);
    exitCropMode();
    stopFrameSlide();
    closeFrameOverlay(false);
    $('dkOvClock').hidden = true;
    buzz(14);
    toast('벽 액자에 걸었어요.');
  };
  $('dkCropCancel').addEventListener('pointerup', doCropCancel);
  $('dkCropCancel').addEventListener('click', doCropCancel);
  $('dkCropOk').addEventListener('pointerup', doCropOk);
  $('dkCropOk').addEventListener('click', doCropOk);
  function closeFrameOverlay(fromPop){
    exitCropMode();
    stopFrameSlide();
    $('dkOvFrame').hidden = true;
    if (!fromPop && _ovHistDepth > 0) popOvHist();
  }
  $('dkFrameClose').addEventListener('click', () => closeFrameOverlay(false));
  $('dkFrameSlide').addEventListener('click', () => { if (frameSliding) stopFrameSlide(); else startFrameSlide(); });
  $('dkFramePrev').addEventListener('click', () => { exitCropMode(); showFrame(frameIdx - 1); if (frameSliding) startFrameSlide(); });
  $('dkFrameNext').addEventListener('click', () => { exitCropMode(); showFrame(frameIdx + 1); if (frameSliding) startFrameSlide(); });
  $('dkOvFrame').addEventListener('click', e => { if (e.target === $('dkOvFrame')) closeFrameOverlay(false); });
  let fmX = null, fmY = null, fmMoved = false, _fmTapLock = 0;
  frameMat.addEventListener('touchstart', e => {
    if (cropMode) { fmX = null; fmY = null; return; }
    const t = e.touches && e.touches[0];
    fmX = t ? t.clientX : null;
    fmY = t ? t.clientY : null;
    fmMoved = false;
  }, { passive: true });
  frameMat.addEventListener('touchmove', e => {
    if (cropMode || fmX == null || !e.touches || !e.touches[0]) return;
    const t = e.touches[0];
    if (Math.abs(t.clientX - fmX) > 12 || (fmY != null && Math.abs(t.clientY - fmY) > 12)) fmMoved = true;
  }, { passive: true });
  frameMat.addEventListener('touchend', e => {
    if (cropMode || fmX == null) return;
    const t = e.changedTouches && e.changedTouches[0];
    const dx = (t ? t.clientX : fmX) - fmX;
    const dy = (t && fmY != null ? t.clientY : (fmY || 0)) - (fmY || 0);
    const wasMoved = fmMoved || Math.abs(dx) > 12 || Math.abs(dy) > 12;
    fmX = null; fmY = null; fmMoved = false;
    if (Math.abs(dx) > 42) {
      showFrame(frameIdx + (dx < 0 ? 1 : -1));
      if (frameSliding) startFrameSlide();
    } else if (!wasMoved) {
      const now = Date.now();
      if (now - _fmTapLock < 280) return;
      _fmTapLock = now;
      enterCropMode();
    }
  }, { passive: true });
  frameMat.addEventListener('click', e => {
    if (cropMode || fmMoved || e.target === cropBox) return;
    const now = Date.now();
    if (now - _fmTapLock < 280) return;
    _fmTapLock = now;
    enterCropMode();
  });

  let prevThemeAttr = null;
  function enterDeskTheme(){
    const el = document.documentElement;
    if (prevThemeAttr === null) prevThemeAttr = el.hasAttribute('data-theme') ? el.getAttribute('data-theme') : '';
    el.setAttribute('data-theme', 'dark');
    el.classList.add('dk-forced-dark');
  }
  function exitDeskTheme(){
    const el = document.documentElement;
    el.classList.remove('dk-forced-dark');
    if (prevThemeAttr === null) return;
    if (prevThemeAttr === '') el.removeAttribute('data-theme');
    else el.setAttribute('data-theme', prevThemeAttr);
    prevThemeAttr = null;
  }
  function open(){
    openFlag = true;
    enterDeskTheme();
    applyPhase();
    setLamp(false, false);
    stageW = stage.clientWidth; stageH = stage.clientHeight;
    renderCandle(); applyWindows(); startCandleTick(); startReelSync(); syncCassetteReel();
    syncAlarmUI(); startClockTick();
    loadPosts().then(() => initWallFrame());
    syncMini(); updateCassLabel();
  }
  /* 책·액자·목록 레이어가 떠 있는 동안 뒷배경 스크롤 완전 잠금 */
  /* _bgLocked declared above syncBookZoom */
  function syncBgScrollLock(){ /* 사경 방식 자체 확대·이동으로 고정 팝업 유지 */ }
  /* ── 창문 밑 탁상시계 (바늘 ↔ 3D 플립 + 30초 알람) ── */
  let clockTimer = null;
  let lastFlipH = '', lastFlipM = '', lastMiniFH = '', lastMiniFM = '';
  let lastAlarmFireKey = '';
  let alarmForceExpand = false;
  const ALARM_FILES = {
    beep: 'audio/alarm-beep.mp3?v=270102a',
    musicbox: 'audio/alarm-box1.mp3?v=270102a',
    musicbox2: 'audio/alarm-box2.mp3?v=270102a'
  };
  const alarmAudio = new Audio();
  alarmAudio.preload = 'none';
  alarmAudio.loop = true;
  let alarmLoadedKind = '';
  let alarmAutoStopTimer = null, alarmPrevTimer = null;

  function pad2(n){ return String(n).padStart(2, '0'); }
  function defaultAlarmPlus5(){
    const d = new Date(Date.now() + 5 * 60 * 1000);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function getAlarmState(){
    const hasSaved = typeof st.alarmTime === 'string' && /^\d{2}:\d{2}$/.test(st.alarmTime);
    return {
      mode: st.clockMode === 'flip' ? 'flip' : 'analog',
      on: !!st.alarmOn,
      time: hasSaved ? st.alarmTime : defaultAlarmPlus5(),
      sound: st.alarmSound === 'musicbox2' ? 'musicbox2' : (st.alarmSound === 'musicbox' ? 'musicbox' : 'beep'),
      dur: [10,20,30,60,180].includes(Number(st.alarmDur)) ? Number(st.alarmDur) : 30
    };
  }
  function preloadAlarmAudio(kind){
    const src = ALARM_FILES[kind] || ALARM_FILES.beep;
    if (alarmLoadedKind === kind) return;
    alarmLoadedKind = kind;
    alarmAudio.preload = 'auto';
    alarmAudio.src = src;
    try { alarmAudio.load(); } catch(e){}
  }
  function setFlipCard(el, newVal, prevVal){
    if (!el) return;
    if (prevVal === newVal) return;
    const oldV = prevVal || newVal;
    const top = el.querySelector('.dk-fl-top span');
    const bot = el.querySelector('.dk-fl-bot span');
    const fTop = el.querySelector('.dk-fl-flip-top span');
    const fBot = el.querySelector('.dk-fl-flip-bot span');
    if (!prevVal) {
      top.textContent = bot.textContent = fTop.textContent = fBot.textContent = newVal;
      return;
    }
    fTop.textContent = oldV;
    bot.textContent = oldV;
    top.textContent = newVal;
    fBot.textContent = newVal;
    el.classList.remove('is-flipping');
    void el.offsetWidth;
    el.classList.add('is-flipping');
    setTimeout(() => {
      bot.textContent = newVal;
      el.classList.remove('is-flipping');
    }, 580);
  }
  let lastAcH = '', lastAcM = '', lastAcS = '';
  let flipAudioCtx = null;
  function playFlipTick(){
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!flipAudioCtx) flipAudioCtx = new AC();
      if (flipAudioCtx.state === 'suspended') flipAudioCtx.resume();
      const t = flipAudioCtx.currentTime;
      const dur = 0.045;
      const buf = flipAudioCtx.createBuffer(1, Math.ceil(flipAudioCtx.sampleRate * dur), flipAudioCtx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 2.2);
      const src = flipAudioCtx.createBufferSource(); src.buffer = buf;
      const bp = flipAudioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.1;
      const g = flipAudioCtx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp); bp.connect(g); g.connect(flipAudioCtx.destination);
      src.start(t);
    } catch(e){}
  }
  function syncAlarmCount(){
    const el = $('dkAlarmCount'); if (!el) return;
    const a = getAlarmState();
    if (!a.on) { el.hidden = true; lastAcH = lastAcM = lastAcS = ''; return; }
    const now = new Date();
    let target = st.alarmTargetAt > 0 ? st.alarmTargetAt : 0;
    if (!target) {
      const [h, m] = a.time.split(':').map(Number);
      const d = new Date(now); d.setHours(h, m, 0, 0);
      if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
      target = d.getTime();
    }
    let sec = Math.max(0, Math.ceil((target - now.getTime()) / 1000));
    const hh = Math.floor(sec / 3600), mm = Math.floor(sec % 3600 / 60), ss = sec % 60;
    setFlipCard($('dkAcH'), pad2(hh), lastAcH); lastAcH = pad2(hh);
    setFlipCard($('dkAcM'), pad2(mm), lastAcM); lastAcM = pad2(mm);
    if (lastAcS && lastAcS !== pad2(ss) && el.offsetParent) setTimeout(playFlipTick, 260);
    setFlipCard($('dkAcS'), pad2(ss), lastAcS); lastAcS = pad2(ss);
    el.hidden = false;
  }
  function syncAlarmUI(){
    const a = getAlarmState();
    const clkBtn = $('dkBtnClock');
    if (clkBtn) { clkBtn.classList.toggle('alarm-on', a.on); clkBtn.classList.toggle('is-flip', a.mode === 'flip'); }
    const durSel = $('dkAlarmDur'); if (durSel && Number(durSel.value) !== a.dur) durSel.value = String(a.dur);
    const durTxt = $('dkAlarmDurTxt'); if (durTxt) durTxt.textContent = a.dur >= 60 ? (a.dur / 60) + '분' : a.dur + '초';
    const tg = $('dkAlarmToggle');
    if (tg) { tg.classList.toggle('on', a.on); tg.textContent = a.on ? '켜짐' : '알람 켜기'; }
    const body = $('dkAlarmBody');
    if (body) body.hidden = !(a.on || alarmForceExpand);
    const ti = $('dkAlarmTime');
    if (ti && ti.value !== a.time) ti.value = a.time;
    const sb = $('dkSndBeep'), sx = $('dkSndBox'), sx2 = $('dkSndBox2');
    if (sb) sb.classList.toggle('on', a.sound === 'beep');
    if (sx) sx.classList.toggle('on', a.sound === 'musicbox');
    if (sx2) sx2.classList.toggle('on', a.sound === 'musicbox2');
    const isFlip = a.mode === 'flip';
    $('dkTabAnalog').classList.toggle('on', !isFlip);
    $('dkTabFlip').classList.toggle('on', isFlip);
    $('dkViewAnalog').hidden = isFlip;
    $('dkViewAnalog').style.display = isFlip ? 'none' : '';
    $('dkViewFlip').hidden = !isFlip;
    $('dkViewFlip').style.display = isFlip ? 'flex' : 'none';
    /* 알람 켜져 있을 때만 해당 MP3 1개 미리 받기 (평소 0KB!) */
    if (a.on) preloadAlarmAudio(a.sound);
    syncAlarmCount();
  }
  function stopAlarmSound(){
    if (alarmAutoStopTimer) { clearTimeout(alarmAutoStopTimer); alarmAutoStopTimer = null; }
    if (alarmPrevTimer) { clearTimeout(alarmPrevTimer); alarmPrevTimer = null; }
    try { alarmAudio.pause(); alarmAudio.currentTime = 0; } catch(e){}
    if (ringEl) ringEl.hidden = true;
  }
  function playAlarmBurst(kind){
    stopAlarmSound();
    preloadAlarmAudio(kind);
    alarmAudio.loop = false;
    try {
      alarmAudio.currentTime = 0;
      alarmAudio.play().catch(() => {});
    } catch(e){}
    alarmPrevTimer = setTimeout(() => { try { alarmAudio.pause(); alarmAudio.currentTime = 0; } catch(e){} }, 5600);
  }
  function triggerAlarm(){
    const a = getAlarmState();
    stopAlarmSound();
    preloadAlarmAudio(a.sound);
    alarmAudio.loop = true;
    if (ringEl) {
      if (ringTxt) ringTxt.textContent = `⏰ ${a.time} 알람`;
      ringEl.hidden = false;
    }
    try { alarmAudio.currentTime = 0; alarmAudio.play().catch(() => {}); } catch(e){}
    alarmAutoStopTimer = setTimeout(stopAlarmSound, a.dur * 1000);
    buzz(20);
  }
    function tickClock(){
    const now = new Date();
    const hr = now.getHours(), mn = now.getMinutes(), sc = now.getSeconds();
    const hrDeg = ((hr % 12) + mn / 60) * 30;
    const minDeg = (mn + sc / 60) * 6;
    const secDeg = sc * 6;
    const mHr = $('dkMiniHr'), mMin = $('dkMiniMin');
    if (mHr) mHr.style.transform = `rotate(${hrDeg}deg)`;
    if (mMin) mMin.style.transform = `rotate(${minDeg}deg)`;
    const mhh = pad2(hr), mmm = pad2(mn);
    const mfH = $('dkMiniFH'), mfM = $('dkMiniFM');
    if (mfH && mfM) {
      const doMiniFlip = (el, nv, pv, topS, botS, ftS, fbS) => {
        if (pv === nv) return;
        const t = el.querySelector(topS), b = el.querySelector(botS), ft = el.querySelector(ftS), fb = el.querySelector(fbS);
        if (!pv) { t.textContent = b.textContent = ft.textContent = fb.textContent = nv; return; }
        ft.textContent = pv; b.textContent = pv; t.textContent = nv; fb.textContent = nv;
        el.classList.remove('is-flipping'); void el.offsetWidth; el.classList.add('is-flipping');
        setTimeout(() => { b.textContent = nv; el.classList.remove('is-flipping'); }, 580);
      };
      doMiniFlip(mfH, mhh, lastMiniFH, '.dk-mf-top span', '.dk-mf-bot span', '.dk-mf-ft span', '.dk-mf-fb span'); lastMiniFH = mhh;
      doMiniFlip(mfM, mmm, lastMiniFM, '.dk-mf-top span', '.dk-mf-bot span', '.dk-mf-ft span', '.dk-mf-fb span'); lastMiniFM = mmm;
    }
    const ov = $('dkOvClock');
    if (ov && !ov.hidden) {
      const bHr = $('dkBigHr'), bMin = $('dkBigMin'), bSec = $('dkBigSec');
      if (bHr) bHr.style.transform = `rotate(${hrDeg}deg)`;
      if (bMin) bMin.style.transform = `rotate(${minDeg}deg)`;
      if (bSec) bSec.style.transform = `rotate(${secDeg}deg)`;
      const days = ['일','월','화','수','목','금','토'];
      const dt = $('dkClkDate');
      if (dt) dt.textContent = `${now.getFullYear()}년 ${now.getMonth()+1}월 ${now.getDate()}일 (${days[now.getDay()]})`;
      const hh = pad2(hr), mm = pad2(mn);
      setFlipCard($('dkFlipH'), hh, lastFlipH); lastFlipH = hh;
      setFlipCard($('dkFlipM'), mm, lastFlipM); lastFlipM = mm;
    }
    syncAlarmCount();
    const a = getAlarmState();
    const curHM = `${pad2(hr)}:${pad2(mn)}`;
    const fireKey = `${now.toDateString()}_${curHM}`;
    if (a.on && st.alarmTargetAt > 0) {
      if (now.getTime() >= st.alarmTargetAt) {
        st.alarmTargetAt = 0;
        lastAlarmFireKey = fireKey;
        saveState(st);
        triggerAlarm();
      }
    } else if (a.on && curHM === a.time && sc < 5 && lastAlarmFireKey !== fireKey) {
      lastAlarmFireKey = fireKey;
      triggerAlarm();
    }
  }
  function startClockTick(){
    stopClockTick();
    tickClock();
    clockTimer = setInterval(tickClock, 1000);
  }
  function stopClockTick(){
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
  }
  $('dkBtnClock').addEventListener('click', () => {
    buzz(8);
    lastFlipH = ''; lastFlipM = '';
    alarmForceExpand = false;
    if ($('dkAlarmQuick')) $('dkAlarmQuick').value = '';
    syncAlarmUI();
    const wasCHidden = $('dkOvClock').hidden;
    $('dkOvClock').hidden = false;
    if (wasCHidden) pushOvHist('clock');
    tickClock();
  });
  $('dkClockClose').addEventListener('click', () => closeClockOverlay(false));
  $('dkClockFootClose').addEventListener('click', () => closeClockOverlay(false));
  $('dkTabAnalog').addEventListener('click', () => { st.clockMode = 'analog'; saveState(st); syncAlarmUI(); tickClock(); });
  $('dkTabFlip').addEventListener('click', () => { st.clockMode = 'flip'; lastFlipH = ''; lastFlipM = ''; saveState(st); syncAlarmUI(); tickClock(); });
  $('dkAlarmToggle').addEventListener('click', () => {
    st.alarmOn = !st.alarmOn;
    if (!st.alarmOn) { st.alarmTargetAt = 0; alarmForceExpand = false; }
    if (st.alarmOn && !(typeof st.alarmTime === 'string' && /^\d{2}:\d{2}$/.test(st.alarmTime))) {
      st.alarmTime = defaultAlarmPlus5();
    }
    saveState(st);
    syncAlarmUI();
    buzz(10);
    if (st.alarmOn) { preloadAlarmAudio(getAlarmState().sound); if (!clockTimer) startClockTick(); }
    toast(st.alarmOn ? `알람 켜짐 (${getAlarmState().time})` : '알람 꺼짐');
  });
  $('dkAlarmTime').addEventListener('change', e => {
    if (/^\d{2}:\d{2}$/.test(e.target.value)) {
      st.alarmTime = e.target.value;
      st.alarmTargetAt = 0;
      st.alarmOn = true;
      lastAlarmFireKey = '';
      if ($('dkAlarmQuick')) $('dkAlarmQuick').value = '';
      saveState(st);
      syncAlarmUI();
      preloadAlarmAudio(getAlarmState().sound);
      buzz(10);
      toast(`알람 켜짐 (${st.alarmTime})`);
    }
  });
  $('dkSndBeep').addEventListener('click', () => { st.alarmSound = 'beep'; saveState(st); syncAlarmUI(); if (st.alarmOn) preloadAlarmAudio('beep'); });
  $('dkSndBox').addEventListener('click', () => { st.alarmSound = 'musicbox'; saveState(st); syncAlarmUI(); if (st.alarmOn) preloadAlarmAudio('musicbox'); });
  $('dkSndBox2').addEventListener('click', () => { st.alarmSound = 'musicbox2'; saveState(st); syncAlarmUI(); if (st.alarmOn) preloadAlarmAudio('musicbox2'); });
  $('dkSndPrev').addEventListener('click', () => { playAlarmBurst(getAlarmState().sound); });
  const ringEl = $('dkAlarmRing');
  const ringTxt = $('dkAlarmRingTxt');
  const ringStop = $('dkAlarmStop');
  const ringSet = $('dkAlarmSet');
  if (ringStop) ringStop.addEventListener('click', stopAlarmSound);
  if (ringSet) ringSet.addEventListener('click', () => {
    stopAlarmSound();
    const goDesk = () => {
      lastFlipH = ''; lastFlipM = '';
      alarmForceExpand = true;
      const latest = loadState();
      st.clockMode = latest.clockMode === 'flip' ? 'flip' : 'analog';
      syncAlarmUI();
      $('dkOvClock').hidden = false;
      tickClock();
    };
    if (!openFlag) {
      const tabBtn = document.getElementById('openDeskTabBtn');
      if (tabBtn) tabBtn.click();
      setTimeout(goDesk, 120);
    } else {
      goDesk();
    }
  });
  if (ringEl && ringEl.parentNode !== document.body) document.body.appendChild(ringEl);
  $('dkAlarmDur').addEventListener('change', e => { st.alarmDur = Number(e.target.value) || 30; saveState(st); syncAlarmUI(); });
  $('dkAlarmQuick').addEventListener('change', e => {
    const v = e.target.value;
    if (!v) return;
    const mins = Number(v);
    const targetAt = Date.now() + mins * 60 * 1000;
    const d = new Date(targetAt);
    st.alarmTargetAt = targetAt;
    st.alarmTime = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    st.alarmOn = true;
    lastAlarmFireKey = '';
    saveState(st);
    syncAlarmUI();
    preloadAlarmAudio(getAlarmState().sound);
    if (!clockTimer) startClockTick();
    buzz(10);
    toast((mins >= 60 ? '1시간' : mins + '분') + '후 알람 켜짐 (' + st.alarmTime + ':' + pad2(d.getSeconds()) + ')');
  });

  ['dkOvBook','dkOvTracks','dkOvFrame','dkOvMotto','dkOvClock'].forEach(id => {
    const el = $(id);
    if (el) new MutationObserver(() => {
      syncBgScrollLock();
      if (id === 'dkOvBook' && el.hidden) putDownBook();
    }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
  });
  function close(){
    openFlag = false;
    exitDeskTheme();
    setLamp(false, false);
    stopCandleTick(); if (!getAlarmState().on) { stopClockTick(); stopAlarmSound(); }
    stopReelSync();
    stopFrameSlide();
    $('dkOvBook').hidden = true; putDownBook(); _bookHistArmed = false; _ovHistDepth = 0;
    $('dkOvTracks').hidden = true;
    $('dkOvFrame').hidden = true;
    $('dkOvMotto').hidden = true;
    $('dkOvClock').hidden = true;
    syncBgScrollLock();
  }
  function handlePopState(){
    if (_ignorePopOnce) { _ignorePopOnce = false; return true; }
    if (!$('dkOvClock').hidden)  { if (_ovHistDepth > 0) _ovHistDepth--; closeClockOverlay(true); return true; }
    if (!$('dkOvFrame').hidden)  { if (cropMode) { exitCropMode(); pushOvHist('frame'); return true; } if (_ovHistDepth > 0) _ovHistDepth--; closeFrameOverlay(true); return true; }
    if (!_ovHistDepth && (_pullTimer || _activeBookImg)) { closeBookOverlay(true); return true; }
    if (!$('dkOvBook').hidden || _pullTimer || _activeBookImg) { if (_ovHistDepth > 0) _ovHistDepth--; closeBookOverlay(true); return true; }
    if (!$('dkOvTracks').hidden) { $('dkOvTracks').hidden = true; return true; }
    if (!$('dkOvFrame').hidden)  { stopFrameSlide(); $('dkOvFrame').hidden = true; return true; }
    if (!$('dkOvMotto').hidden)  { $('dkOvMotto').hidden = true; return true; }
    return false;
  }

  /* 어떤 탭·버튼·뒤로가기로 빠져나가도 #panel-desk 가 숨겨지는 순간 즉시 원래 테마로 원복 */
  try {
    const _dkObs = new MutationObserver(() => {
      if (panelEl.hidden) {
        if (openFlag) close();
        else exitDeskTheme();
      }
    });
    _dkObs.observe(panelEl, { attributes: true, attributeFilter: ['hidden'] });
  } catch(e){}
  window.addEventListener('pagehide', exitDeskTheme);
  window.addEventListener('beforeunload', exitDeskTheme);

  return { open, close, isOpen: () => openFlag, handlePopState };
}
