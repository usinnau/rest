/* 마음 쉼터 — 인터랙티브 인사카드 (greeting.js)
 * 5가지 테마: 새해(newyear) · 크리스마스(xmas) · 생일(birthday) · 명절(holiday) · 감사/안부(lotus)
 * 특징:
 *  - 휴대폰 기울기(자이로) & 터치 3D 시차 + 한지 금박 빛결 반사
 *  - 행사별 맞춤 Web Audio 사운드:
 *      새해 = 맑은 범종 타종 + 해돋이 화음
 *      성탄 = 영롱한 오르골 (퍼블릭 도메인)
 *      생일 = 따뜻한 생일 오르골
 *      명절 = 한국 5음계 맑은 선율
 *      안부 = 풍경(風磬) + 싱잉볼 잔향
 *  - 테마별 전통 붉은 낙관(福·慶·壽·安·蓮) 도장 연출
 *  - 받는 분 답장 인사 남기기 + 등록 시 축하 꽃눈 재폭발
 * 외부 이미지/라이브러리 0개 — 순수 Canvas 2D + CSS 3D + Web Audio
 */
const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects/shimteo-mind/databases/(default)/documents';
const CARD_COLL = 'greeting_cards';

const THEMES = {
  newyear: {
    id: 'newyear',
    label: '새해·신년',
    short: '새해',
    badge: '새해 인사',
    seal: '福',
    sealNote: '새해 첫 종소리에 담아',
    headline: '새해 복 많이 받으세요',
    tapHint: '가운데 연등을 톡 눌러 새해 종을 울려 보세요',
    bgLight: 'linear-gradient(180deg,#1a1224 0%,#381f38 48%,#673335 100%)',
    accent: '#ffd573',
    accent2: '#ff9d7a',
    presets: [
      '2027년 새해가 밝았습니다.\n올 한 해도 건강하고 평안한 날들 가득하시길 바랍니다.',
      '지난 한 해 애쓰신 마음 모두 내려놓으시고,\n새해엔 웃음과 좋은 인연만 가득하시길 두 손 모읍니다.',
      '날마다 좋은 날 되시고,\n뜻하시는 모든 일이 고요하고 순조롭게 이뤄지길 빕니다.'
    ]
  },
  xmas: {
    id: 'xmas',
    label: '크리스마스',
    short: '성탄',
    badge: '크리스마스 인사',
    seal: '慶',
    sealNote: '고요한 밤 별빛에 담아',
    headline: '따뜻하고 빛나는 성탄 보내세요',
    tapHint: '트리 가운데 별을 톡 눌러 보세요',
    bgLight: 'linear-gradient(180deg,#0d1c23 0%,#18323e 55%,#1f3e3b 100%)',
    accent: '#ffd86b',
    accent2: '#ff7a7a',
    presets: [
      '한 해 동안 함께해 주셔서 고맙습니다.\n몸도 마음도 포근한 성탄 보내세요.',
      '반짝이는 별빛처럼\n당신의 겨울에도 따뜻한 기쁨이 가득하길 바랍니다.',
      '차가운 바람 속에서도 마음만큼은\n늘 온기 가득한 연말 되세요.'
    ]
  },
  birthday: {
    id: 'birthday',
    label: '생일',
    short: '생일',
    badge: '생일 축하',
    seal: '壽',
    sealNote: '오래도록 평안하시길',
    headline: '생일을 진심으로 축하합니다',
    tapHint: '케이크 위 촛불을 톡 눌러 보세요',
    bgLight: 'linear-gradient(180deg,#231535 0%,#44204c 52%,#693152 100%)',
    accent: '#ffe07d',
    accent2: '#ff9dc6',
    presets: [
      '오늘 태어나 주셔서 정말 고맙습니다.\n앞날에 건강과 행복한 웃음이 오래오래 함께하시길!',
      '가장 빛나는 하루가 되시길 바랍니다.\n오늘만큼은 오롯이 당신을 위한 따뜻한 날 되세요.',
      '늘 곁에 있어 주는 소중한 분,\n생일 진심으로 축하드리며 좋은 일만 가득하시길 바랍니다.'
    ]
  },
  holiday: {
    id: 'holiday',
    label: '명절',
    short: '명절',
    badge: '명절 인사',
    seal: '安',
    sealNote: '둥근 달빛 아래 전합니다',
    headline: '풍요롭고 평안한 명절 보내세요',
    tapHint: '보름달을 톡 눌러 보세요',
    bgLight: 'linear-gradient(180deg,#111b2c 0%,#1d2e49 54%,#31435f 100%)',
    accent: '#ffe4a1',
    accent2: '#f3b3a6',
    presets: [
      '오랜만에 만나는 얼굴마다 웃음꽃이 피어나길 바랍니다.\n몸 건강히, 마음 편안히 잘 다녀오세요.',
      '보름달처럼 넉넉하고 밝은 마음으로\n가족들과 따뜻한 정 나누시는 명절 되세요.',
      '먼 길 오가시는 발걸음 안전하시고,\n좋은 음식과 좋은 이야기로 마음 채우시길 바랍니다.'
    ]
  },
  lotus: {
    id: 'lotus',
    label: '감사·안부',
    short: '안부',
    badge: '따뜻한 안부',
    seal: '蓮',
    sealNote: '고요한 향기와 함께',
    headline: '날마다 좋은 날 되소서',
    tapHint: '연꽃 봉오리를 톡 눌러 피워 보세요',
    bgLight: 'linear-gradient(180deg,#14231d 0%,#1f3a30 52%,#2c4c3f 100%)',
    accent: '#f7d68d',
    accent2: '#f5b8c7',
    presets: [
      '문득 떠올라 짧은 안부 전합니다.\n요즘 몸과 마음은 어떠신지요. 늘 평안하시길 바랍니다.',
      '그동안 베풀어 주신 따뜻한 마음에 깊이 감사드립니다.\n언제나 건강하시고 고요한 기쁨 함께하시길 바랍니다.',
      '바쁜 하루 중에도 잠시 숨 고르시는 시간 되시길.\n당신의 오늘이 평온하기를 두 손 모아 빕니다.'
    ]
  }
};

const THEME_LIST = ['newyear', 'xmas', 'birthday', 'holiday', 'lotus'];
const HERO_IMGS = {};
function getHeroImg(id, path) {
  if (!HERO_IMGS[id]) {
    const img = new Image();
    img.src = path + '?v=v261228-2046a';
    HERO_IMGS[id] = img;
  }
  return HERO_IMGS[id];
}

let styleInjected = false;
let audioCtx = null;
let musicBus = null;
let musicEndsAt = 0;
let activeNodes = [];
let savedBodyOverflow = '';
let savedHtmlOverflow = '';
let lockCount = 0;

function lockBodyScroll() {
  if (lockCount === 0) {
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  lockCount++;
}
function unlockBodyScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.overflow = savedBodyOverflow;
  }
}

function injectStyles() {
  if (styleInjected) return;
  styleInjected = true;
  const s = document.createElement('style');
  s.id = 'grStyles';
  s.textContent = `
.gr-overlay{position:fixed;inset:0;z-index:9600;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(10,14,18,.78);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.gr-overlay[hidden]{display:none!important}
.gr-box{position:relative;width:100%;max-width:440px;max-height:92vh;overflow-y:auto;overscroll-behavior:contain;border-radius:24px;background:var(--card,#f9f5ee);color:var(--ink,#24211d);border:1px solid rgba(255,255,255,.16);box-shadow:0 24px 64px rgba(0,0,0,.46);box-sizing:border-box;padding:20px 18px 22px;font-family:var(--sans,sans-serif)}
html[data-theme="dark"] .gr-box{background:#1b201b;color:#ece7dd;border-color:#333c33}
.gr-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(128,128,128,.16);color:inherit;font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center;z-index:10}
.gr-x:active{transform:scale(.94)}
.gr-title{margin:0 36px 4px 0;font-family:var(--serif,serif);font-size:20px;font-weight:700;letter-spacing:-.01em}
.gr-sub{margin:0 0 13px;font-size:13px;opacity:.72;line-height:1.5}
.gr-themes{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:13px}
.gr-tbtn{border:1px solid rgba(128,128,128,.22);background:transparent;color:inherit;border-radius:14px;padding:9px 2px 8px;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform .16s ease,border-color .16s ease,background .16s ease}
.gr-tbtn svg{width:22px;height:22px}
.gr-tbtn.is-on{border-color:#c89a3c;background:rgba(200,154,60,.16);transform:translateY(-1px)}
.gr-comp-preview{position:relative;border-radius:16px;padding:12px 14px;margin-bottom:13px;color:#fff7e8;display:flex;align-items:center;justify-content:space-between;gap:10px;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.gr-comp-preview-txt{min-width:0}
.gr-comp-preview-txt b{display:block;font-family:var(--serif,serif);font-size:14.5px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gr-comp-preview-txt span{font-size:11.8px;opacity:.86}
.gr-seal-mini{flex:none;width:30px;height:30px;border-radius:6px;background:#b33228;color:#fff5e6;font-family:var(--serif,serif);font-size:17px;font-weight:700;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.28);border:1px solid rgba(255,220,180,.45)}
.gr-field{margin-bottom:11px}
.gr-field label{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:600;margin-bottom:5px;opacity:.88}
.gr-field input,.gr-field textarea{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(128,128,128,.26);background:rgba(255,255,255,.72);color:inherit;font:inherit;font-size:14.5px;padding:10px 12px;outline:none}
html[data-theme="dark"] .gr-field input,html[data-theme="dark"] .gr-field textarea{background:rgba(255,255,255,.06);border-color:#3a4339}
.gr-field textarea{min-height:92px;resize:vertical;line-height:1.55}
.gr-field input:focus,.gr-field textarea:focus{border-color:#c89a3c}
.gr-mini-btn{border:1px solid rgba(128,128,128,.28);background:transparent;color:inherit;border-radius:999px;font:inherit;font-size:11.5px;padding:3px 9px;cursor:pointer}
.gr-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gr-actions{display:grid;grid-template-columns:1fr 1.35fr;gap:8px;margin-top:14px}
.gr-btn{border:0;border-radius:14px;padding:12px 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;transition:transform .14s ease,opacity .14s ease}
.gr-btn:active{transform:scale(.97)}
.gr-btn-sub{background:rgba(128,128,128,.16);color:inherit}
.gr-btn-pri{background:linear-gradient(135deg,#c99636,#9e6f1e);color:#fff;box-shadow:0 6px 18px rgba(158,111,30,.28)}
.gr-share{margin-top:14px;padding:13px;border-radius:16px;background:rgba(200,154,60,.11);border:1px solid rgba(200,154,60,.3)}
.gr-share p{margin:0 0 8px;font-size:12.8px;line-height:1.5}
.gr-url{width:100%;box-sizing:border-box;font-size:12px;padding:8px 10px;border-radius:10px;border:1px solid rgba(128,128,128,.25);background:rgba(255,255,255,.75);color:#222;margin-bottom:8px}
.gr-share-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gr-msg-status{margin:8px 0 0;font-size:12.5px;min-height:16px;opacity:.82}

/* === 받는 분 전체 연출 화면 === */
.gr-viewer{padding:0;background:#0a0f14;align-items:flex-start;justify-content:center;overflow-y:auto;overscroll-behavior:contain;background-position:center!important;background-size:cover!important;background-repeat:no-repeat!important}
.gr-stage-wrap{position:relative;width:100%;max-width:480px;min-height:100dvh;display:flex;flex-direction:column;align-items:center;padding:16px 16px 36px;box-sizing:border-box;color:#fff8ec;overflow-x:hidden;perspective:1100px;background:radial-gradient(ellipse at 50% 34%,rgba(12,16,22,.16) 0%,rgba(12,16,22,.56) 100%)}
.gr-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
.gr-top-bar{position:relative;z-index:5;width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
.gr-top-actions{display:flex;align-items:center;gap:6px}
.gr-pill{font-size:11.5px;letter-spacing:.06em;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(6px)}
.gr-icon-btn{width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.11);color:#fff;font-size:17px;cursor:pointer;display:grid;place-items:center;padding:0}
.gr-icon-btn svg{width:17px;height:17px}
.gr-icon-btn.is-muted{opacity:.52}
.gr-scene-btn{position:relative;z-index:4;width:100%;max-width:340px;height:306px;border:0;background:transparent;padding:0;margin:6px auto 0;cursor:pointer;-webkit-tap-highlight-color:transparent;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d;will-change:transform}
.gr-scene-canvas{width:320px;height:300px;display:block;filter:drop-shadow(0 20px 36px rgba(0,0,0,.4));transition:transform .28s ease-out}
.gr-scene-btn.is-pulse .gr-scene-canvas{animation:grFloat 3s ease-in-out infinite}
@keyframes grFloat{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-6px) scale(1.015)}}
.gr-tap-hint{position:relative;z-index:4;margin:2px 0 10px;font-size:13.2px;font-weight:600;letter-spacing:.01em;color:#ffe9a8;text-shadow:0 2px 10px rgba(0,0,0,.48);animation:grHint 1.9s ease-in-out infinite;text-align:center}
@keyframes grHint{0%,100%{opacity:.76;transform:translateY(0)}50%{opacity:1;transform:translateY(-2px)}}

/* === 한지 금박 시차 카드 === */
.gr-card-reveal{position:relative;z-index:4;width:100%;border-radius:22px;padding:24px 20px 20px;box-sizing:border-box;background:linear-gradient(160deg,rgba(22,20,18,.52) 0%,rgba(28,24,20,.38) 100%);border:1px solid rgba(255,232,172,.44);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 18px 46px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,248,225,.28);text-align:center;opacity:0;transform:translateY(22px) rotateX(14deg) scale(.95);transition:opacity .7s ease,transform .45s cubic-bezier(.18,.88,.24,1.08);pointer-events:none;overflow:hidden;will-change:transform}
.gr-card-reveal::before{content:'';position:absolute;inset:-40%;background:linear-gradient(125deg,transparent 35%,rgba(255,236,170,.22) 48%,rgba(255,255,255,.32) 50%,rgba(255,236,170,.16) 52%,transparent 65%);transform:translateX(var(--gr-sheen,-25%)) translateY(var(--gr-sheen-y,0%));pointer-events:none;transition:transform .22s ease-out}
.gr-card-reveal.is-open{opacity:1;transform:translateY(0) rotateX(var(--gr-rx,0deg)) rotateY(var(--gr-ry,0deg)) scale(1);pointer-events:auto}
.gr-from-line{position:relative;font-size:13px;color:#ffe4a1;margin:0 0 6px;letter-spacing:.03em}
.gr-headline{position:relative;font-family:var(--serif,serif);font-size:21.5px;font-weight:700;margin:0 0 13px;line-height:1.35;color:#fffdf6;text-shadow:0 2px 14px rgba(255,212,110,.34)}
.gr-body-text{position:relative;margin:0 0 16px;font-size:15px;line-height:1.75;white-space:pre-wrap;color:rgba(255,250,242,.96)}
.gr-sign-row{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;padding-top:11px;border-top:1px solid rgba(255,232,168,.2)}
.gr-sign{font-family:var(--serif,serif);font-size:14px;color:#ffe4a1;margin:0;text-align:right}
.gr-sign-note{display:block;font-size:11.2px;opacity:.76;margin-top:2px;font-family:var(--sans,sans-serif)}
.gr-seal{flex:none;width:36px;height:36px;border-radius:7px;background:linear-gradient(135deg,#c93e30,#97231a);color:#fff6e8;font-family:var(--serif,serif);font-size:20px;font-weight:700;display:grid;place-items:center;border:1px solid rgba(255,218,176,.52);box-shadow:0 3px 10px rgba(0,0,0,.32);transform:scale(1.6) rotate(-14deg);opacity:0;transition:transform .52s cubic-bezier(.22,1.35,.32,1) .55s,opacity .35s ease .55s}
.gr-card-reveal.is-open .gr-seal{transform:scale(1) rotate(-4deg);opacity:1}

.gr-reply-box{position:relative;z-index:4;width:100%;margin-top:14px;border-radius:18px;padding:15px;box-sizing:border-box;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.16);opacity:0;transform:translateY(14px);transition:opacity .6s ease .25s,transform .6s ease .25s;pointer-events:none}
.gr-reply-box.is-open{opacity:1;transform:translateY(0);pointer-events:auto}
.gr-reply-box h4{margin:0 0 9px;font-size:13.5px;font-weight:700;color:#ffe4a1}
.gr-reply-form{display:grid;gap:7px}
.gr-reply-form input,.gr-reply-form textarea{width:100%;box-sizing:border-box;border-radius:11px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.11);color:#fff;font:inherit;font-size:13.5px;padding:9px 11px;outline:none}
.gr-reply-form input::placeholder,.gr-reply-form textarea::placeholder{color:rgba(255,255,255,.58)}
.gr-reply-form textarea{min-height:58px;resize:vertical}
.gr-reply-list{margin-top:10px;display:grid;gap:7px}
.gr-reply-item{padding:9px 11px;border-radius:11px;background:rgba(255,255,255,.09);font-size:13px;line-height:1.5;text-align:left}
.gr-reply-item b{color:#ffe4a1;margin-right:6px}
.gr-reply-item span{opacity:.94;white-space:pre-wrap}
.gr-bottom-cta{position:relative;z-index:4;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.gr-bottom-cta button{border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.11);color:#fff;border-radius:13px;padding:11px 10px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.gr-bottom-cta button.is-gold{border:0;background:linear-gradient(135deg,#e5b54f,#b68020);color:#1f1606}
@media (max-width:350px){.gr-themes{gap:4px}.gr-tbtn{font-size:10.5px;padding:8px 1px}.gr-headline{font-size:19px}.gr-scene-btn{height:280px}.gr-scene-canvas{width:288px;height:270px}}
`;
  document.head.appendChild(s);
}

function themeIcon(id) {
  switch (id) {
    case 'xmas': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2l2.4 5h-4.8L12 2z"/><path d="M12 6L6 14h12L12 6z"/><path d="M12 11l-7 8h14l-7-8z"/><path d="M12 19v3"/></svg>';
    case 'newyear': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>';
    case 'birthday': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 12h16v8H4z"/><path d="M4 16c2 1 4-1 6 0s4-1 6 0 4-1 4 0"/><path d="M12 7v5"/><path d="M12 4c1 1.2 1 2.2 0 3-1-.8-1-1.8 0-3z"/></svg>';
    case 'holiday': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M15 6a6 6 0 0 1-7 9" opacity=".65"/></svg>';
    default: return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4c2.4 3.4 2.4 7.5 0 11-2.4-3.5-2.4-7.6 0-11z"/><path d="M12 15c-3.8-.5-6.8-3.4-8-7 3.4.2 6.2 2.4 8 7z"/><path d="M12 15c3.8-.5 6.8-3.4 8-7-3.4.2 6.2 2.4 8 7z"/><path d="M5 18c2.2 1.2 4.5 1.8 7 1.8s4.8-.6 7-1.8"/></svg>';
  }
}

const SOUND_ON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const SOUND_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';

/* === 행사별 맞춤 Web Audio 사운드 엔진 (범종·풍경·오르골·5음계) === */
function ensureAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function stopMusic() {
  const nodes = activeNodes;
  activeNodes = [];
  nodes.forEach(n => {
    try { n.stop(0); } catch (e) {}
    try { n.disconnect(); } catch (e) {}
  });
  if (musicBus) {
    try { musicBus.disconnect(); } catch (e) {}
    musicBus = null;
  }
  musicEndsAt = 0;
}

function newMusicBus(ctx) {
  stopMusic();
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.95, ctx.currentTime);
  g.connect(ctx.destination);
  musicBus = g;
  return g;
}

function playTone(ctx, freq, start, dur, vol, type = 'sine', dest = null) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  // 부드럽고 영롱한 실제 오르골 금속 핀 음색
  g.gain.linearRampToValueAtTime(vol, start + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(dest || ctx.destination);
  activeNodes.push(o);
  o.onended = () => { const i = activeNodes.indexOf(o); if (i >= 0) activeNodes.splice(i, 1); };
  o.start(start); o.stop(start + dur + 0.04);
}

function playCrystalNote(ctx, bus, freq, start, dur, vol = 0.085) {
  playTone(ctx, freq, start, dur + 0.72, vol, 'sine', bus);
  playTone(ctx, freq * 2, start, dur * 0.42, vol * 0.16, 'sine', bus);
  playTone(ctx, freq * 3, start, dur * 0.16, vol * 0.04, 'sine', bus);
}

function playMusicBox(ctx, bus, now, notes, speed = 1.0, octaveMul = 1.5) {
  let maxEnd = 0;
  notes.forEach(([f, st, dur]) => {
    const s = st * speed;
    const d = dur * speed;
    playCrystalNote(ctx, bus, f * octaveMul, now + s, d, 0.085);
    if (s + d > maxEnd) maxEnd = s + d;
  });
  musicEndsAt = now + maxEnd + 0.4;
}

function playTempleBell(ctx, bus, now) {
  [[220, 0.11, 3.8], [221.4, 0.07, 3.6], [440, 0.055, 2.8], [659.25, 0.03, 1.9], [880, 0.018, 1.4]].forEach(([f, v, d]) => {
    playTone(ctx, f, now, d, v, 'sine', bus);
  });
}

function playWindChime(ctx, bus, now) {
  [[1174.66, 0.055, 2.0], [1567.98, 0.045, 1.7], [1760, 0.035, 1.4], [880, 0.04, 2.4]].forEach(([f, v, d], i) => {
    playTone(ctx, f, now + i * 0.13, d, v, 'sine', bus);
  });
}

function playFireworkPop(ctx, now) {
  try {
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(1750, now); flt.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(flt); flt.connect(gain); gain.connect(ctx.destination);
    src.start(now);
  } catch (e) {}
}

function playStartSound(themeId, muted) {
  if (muted) return;
  try {
    const ctx = ensureAudio(); if (!ctx) return;
    const bus = newMusicBus(ctx);
    const now = ctx.currentTime;
    if (themeId === 'newyear') { playTempleBell(ctx, bus, now); return; }
    if (themeId === 'lotus') { playWindChime(ctx, bus, now); return; }
    [783.99, 1046.5, 1318.5].forEach((f, i) => playCrystalNote(ctx, bus, f, now + i * 0.09, 0.4, 0.045));
  } catch (e) {}
}

function playRevealMusic(themeId, muted) {
  if (muted) return;
  try {
    const ctx = ensureAudio(); if (!ctx) return;
    const bus = newMusicBus(ctx);
    const now = ctx.currentTime;
    playFireworkPop(ctx, now);
    [1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => playTone(ctx, f, now + i * 0.032, 0.42, 0.038, 'sine', bus));
    const t0 = now + 0.14;

    // 모두 맑고 경쾌한 하이 레지스터 오르골(퍼블릭 도메인)
    if (themeId === 'newyear') {
      const auld = [
        [261.63, 0.00, 0.42],
        [349.23, 0.44, 0.62], [349.23, 1.08, 0.22], [349.23, 1.32, 0.42], [440.00, 1.76, 0.42],
        [392.00, 2.20, 0.62], [349.23, 2.84, 0.22], [392.00, 3.08, 0.42], [440.00, 3.52, 0.42],
        [349.23, 3.96, 0.42], [349.23, 4.40, 0.42], [440.00, 4.84, 0.42], [523.25, 5.28, 0.42],
        [587.33, 5.72, 0.96],
        [587.33, 6.76, 0.42],
        [523.25, 7.20, 0.62], [440.00, 7.84, 0.22], [440.00, 8.08, 0.42], [349.23, 8.52, 0.42],
        [392.00, 8.96, 0.62], [349.23, 9.60, 0.22], [392.00, 9.84, 0.42], [440.00, 10.28, 0.42],
        [349.23, 10.72, 0.42], [293.66, 11.16, 0.42], [293.66, 11.60, 0.42], [261.63, 12.04, 0.42],
        [349.23, 12.48, 1.2]
      ];
      playMusicBox(ctx, bus, t0, auld, 1.06, 1.5);
      return;
    }
    if (themeId === 'xmas') {
      const xmas = [
        [392.00, 0.00, 0.34],
        [523.25, 0.36, 0.34], [523.25, 0.72, 0.17], [587.33, 0.90, 0.17], [523.25, 1.08, 0.17], [493.88, 1.26, 0.17],
        [440.00, 1.44, 0.34], [440.00, 1.80, 0.34], [440.00, 2.16, 0.34],
        [587.33, 2.52, 0.34], [587.33, 2.88, 0.17], [659.25, 3.06, 0.17], [587.33, 3.24, 0.17], [523.25, 3.42, 0.17],
        [493.88, 3.60, 0.34], [392.00, 3.96, 0.34], [392.00, 4.32, 0.34],
        [659.25, 4.68, 0.34], [659.25, 5.04, 0.17], [698.46, 5.22, 0.17], [659.25, 5.40, 0.17], [587.33, 5.58, 0.17],
        [523.25, 5.76, 0.34], [440.00, 6.12, 0.34], [392.00, 6.48, 0.17], [392.00, 6.66, 0.17],
        [440.00, 6.84, 0.34], [587.33, 7.20, 0.34], [493.88, 7.56, 0.34], [523.25, 7.92, 1.0]
      ];
      playMusicBox(ctx, bus, t0, xmas, 1.04, 1.0);
      return;
    }
    if (themeId === 'birthday') {
      const bday = [
        [392.00, 0.00, 0.30], [392.00, 0.27, 0.20], [440.00, 0.48, 0.44], [392.00, 0.94, 0.44], [523.25, 1.40, 0.44], [493.88, 1.86, 0.84],
        [392.00, 2.54, 0.30], [392.00, 2.81, 0.20], [440.00, 3.02, 0.44], [392.00, 3.48, 0.44], [587.33, 3.94, 0.44], [523.25, 4.40, 0.88],
        [392.00, 5.10, 0.30], [392.00, 5.37, 0.20], [783.99, 5.58, 0.44], [659.25, 6.04, 0.44], [523.25, 6.50, 0.44], [493.88, 6.96, 0.44], [440.00, 7.42, 0.78],
        [698.46, 8.06, 0.30], [698.46, 8.33, 0.20], [659.25, 8.54, 0.44], [523.25, 9.00, 0.44], [587.33, 9.46, 0.44], [523.25, 9.92, 1.15]
      ];
      playMusicBox(ctx, bus, t0, bday, 1.05, 1.0);
      return;
    }
    if (themeId === 'holiday') {
      const hol = [
        [392, 0.0, 0.5], [440, 0.38, 0.44], [523.25, 0.76, 0.55], [587.33, 1.2, 0.7],
        [659.25, 1.72, 0.55], [587.33, 2.15, 0.5], [523.25, 2.58, 0.58], [440, 3.02, 0.54], [392, 3.46, 0.85],
        [523.25, 4.18, 0.48], [587.33, 4.58, 0.5], [659.25, 5.02, 0.62], [783.99, 5.5, 0.75], [659.25, 6.1, 0.58], [587.33, 6.55, 1.1]
      ];
      playMusicBox(ctx, bus, t0, hol, 1.06, 1.0);
      return;
    }
    playWindChime(ctx, bus, t0);
    playMusicBox(ctx, bus, t0 + 0.32, [
      [392, 0.0, 0.58], [440, 0.42, 0.52], [587.33, 0.88, 0.62], [659.25, 1.38, 0.75], [880, 1.95, 1.2]
    ], 1.08, 1.0);
  } catch (e) {}
}

function playStarPop(muted) {
  if (muted) return;
  try {
    const ctx = ensureAudio(); if (!ctx) return;
    const now = ctx.currentTime;
    playFireworkPop(ctx, now);
    [1318.5, 1567.98, 2093].forEach((f, i) => playTone(ctx, f, now + i * 0.035, 0.45, 0.045, 'sine'));
  } catch (e) {}
}

/* === Base64url 폴백 인코딩 === */
function encodeCardHash(data) {
  const json = JSON.stringify({ t: data.theme, f: data.from, r: data.to, m: data.message, h: data.headline || '' });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeCardHash(str) {
  try {
    const pad = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(pad + '==='.slice((pad.length + 3) % 4));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || !THEMES[o.t]) return null;
    return { theme: o.t, from: String(o.f || '').slice(0, 24), to: String(o.r || '').slice(0, 24), message: String(o.m || '').slice(0, 400), headline: String(o.h || '').slice(0, 60) };
  } catch (e) { return null; }
}

function makeShortId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  const arr = new Uint8Array(8);
  (window.crypto || window.msCrypto).getRandomValues(arr);
  for (let i = 0; i < arr.length; i++) id += chars[arr[i] % chars.length];
  return id;
}

/* === Firestore REST helpers === */
function toFsFields(obj) {
  const f = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (typeof v === 'string') f[k] = { stringValue: v };
    else if (typeof v === 'number') f[k] = { integerValue: String(Math.round(v)) };
    else if (typeof v === 'boolean') f[k] = { booleanValue: v };
  });
  return f;
}
function fromFsFields(fields) {
  const out = {};
  Object.entries(fields || {}).forEach(([k, v]) => {
    if (v.stringValue !== undefined) out[k] = v.stringValue;
    else if (v.integerValue !== undefined) out[k] = Number(v.integerValue);
    else if (v.booleanValue !== undefined) out[k] = v.booleanValue;
    else if (v.timestampValue !== undefined) out[k] = v.timestampValue;
  });
  return out;
}

async function saveCardToServer(card) {
  const id = makeShortId();
  const payload = {
    fields: {
      ...toFsFields({ theme: card.theme, from: card.from, to: card.to, message: card.message, headline: card.headline || '' }),
      createdAt: { timestampValue: new Date().toISOString() }
    }
  };
  const res = await fetch(`${FIRESTORE_BASE}/${CARD_COLL}?documentId=${encodeURIComponent(id)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('fs-' + res.status);
  return id;
}

async function loadCardFromServer(id) {
  const res = await fetch(`${FIRESTORE_BASE}/${CARD_COLL}/${encodeURIComponent(id)}`);
  if (!res.ok) return null;
  const doc = await res.json();
  const d = fromFsFields(doc.fields);
  if (!THEMES[d.theme]) return null;
  return { id, theme: d.theme, from: d.from || '', to: d.to || '', message: d.message || '', headline: d.headline || '' };
}

async function loadReplies(cardId) {
  if (!cardId) return [];
  try {
    const res = await fetch(`${FIRESTORE_BASE}/${CARD_COLL}/${encodeURIComponent(cardId)}/replies?pageSize=40`);
    if (!res.ok) return [];
    const json = await res.json();
    return (json.documents || [])
      .map(doc => fromFsFields(doc.fields))
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  } catch (e) { return []; }
}

async function saveReply(cardId, name, text) {
  const payload = { fields: { ...toFsFields({ name, text }), createdAt: { timestampValue: new Date().toISOString() } } };
  const res = await fetch(`${FIRESTORE_BASE}/${CARD_COLL}/${encodeURIComponent(cardId)}/replies`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('reply-' + res.status);
  return true;
}

/* === 별 그리기 === */
function drawStar(ctx, cx, cy, spikes, outerR, innerR, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / spikes;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/* === 종이 꽃눈 & 폭죽 입자 엔진 === */
function createConfetti(canvas, themeId) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let w = 0, h = 0, raf = 0, alive = false;
  const parts = [];
  const palettes = {
    xmas: ['#ffe27a', '#ff6e6e', '#7ef2c2', '#ffffff', '#ffb86c'],
    newyear: ['#ffe07a', '#ff9f6e', '#fff4cc', '#ff6b9d', '#e6c25b'],
    birthday: ['#ff8ac4', '#ffe17d', '#7ee8fa', '#b892ff', '#ffffff'],
    holiday: ['#ffe7aa', '#ffbab2', '#fff9eb', '#d8e3ff', '#f3c669'],
    lotus: ['#f7c6d0', '#ffe7a3', '#fff6f0', '#b7e4c7', '#e9c46a']
  };
  const colors = palettes[themeId] || palettes.lotus;

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function burst(ox, oy, count = 95) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 6.8;
      parts.push({
        x: ox, y: oy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 2.6,
        g: 0.09 + Math.random() * 0.07, s: 5 + Math.random() * 6,
        r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.2,
        c: colors[i % colors.length],
        shape: i % 3 === 0 ? 'petal' : (i % 3 === 1 ? 'rect' : 'dot'),
        life: 1, decay: 0.004 + Math.random() * 0.004
      });
    }
    if (!alive) { alive = true; loop(); }
  }

  function snow(count = 28) {
    for (let i = 0; i < count; i++) {
      parts.push({
        x: Math.random() * w, y: -15 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 1.1, vy: 1.0 + Math.random() * 1.7,
        g: 0.003, s: 4 + Math.random() * 5, r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.08,
        c: colors[i % colors.length],
        shape: themeId === 'xmas' && i % 2 === 0 ? 'dot' : 'petal',
        life: 1, decay: 0.0022
      });
    }
    if (!alive) { alive = true; loop(); }
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vx *= 0.992; p.vy += p.g; p.x += p.vx + Math.sin(p.r) * 0.35; p.y += p.vy; p.r += p.vr; p.life -= p.decay;
      if (p.life <= 0 || p.y > h + 30) { parts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      if (p.shape === 'rect') ctx.fillRect(-p.s * 0.6, -p.s * 0.32, p.s * 1.2, p.s * 0.64);
      else if (p.shape === 'petal') { ctx.beginPath(); ctx.ellipse(0, 0, p.s * 0.72, p.s * 0.38, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(0, 0, p.s * 0.42, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    if (parts.length > 0) raf = requestAnimationFrame(loop);
    else alive = false;
  }

  return { burst, snow, destroy() { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); } };
}

/* === 5개 테마 3D 느낌 Canvas 렌더러 (기울기 시차 연동) === */
function createSceneRenderer(canvas, themeId, onReveal, getTilt, isMuted) {
  const ctx = canvas.getContext('2d');
  const W = 320, H = 300;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let t = 0, raf = 0, progress = 0, started = false, popped = false, stopFlag = false;

  function drawBgGlow(cx, cy, r, col) {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawXmas(tx) {
    const cx = 160 + tx * 3.5, baseY = 258, topY = 54, height = baseY - topY;
    drawBgGlow(cx, 155, 132, `rgba(255,214,110,${0.12 + progress * 0.28})`);

    ctx.fillStyle = 'rgba(0,0,0,.32)';
    ctx.beginPath(); ctx.ellipse(160, baseY + 14, 88, 13, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#5c3820';
    ctx.fillRect(cx - 12, baseY - 6, 24, 22);

    const tiers = [
      { y: 248, w: 96, h: 66 }, { y: 204, w: 80, h: 62 }, { y: 158, w: 62, h: 58 }, { y: 114, w: 44, h: 54 }
    ];
    tiers.forEach(tr => {
      const topX = cx + tx * 4;
      const gradL = ctx.createLinearGradient(cx - tr.w, tr.y, topX, tr.y - tr.h);
      gradL.addColorStop(0, '#0f3d2e'); gradL.addColorStop(1, '#206348');
      ctx.fillStyle = gradL;
      ctx.beginPath(); ctx.moveTo(topX, tr.y - tr.h); ctx.lineTo(cx - tr.w, tr.y);
      ctx.quadraticCurveTo(cx - tr.w * 0.5, tr.y + 12, cx, tr.y + 6); ctx.closePath(); ctx.fill();

      const gradR = ctx.createLinearGradient(topX, tr.y - tr.h, cx + tr.w, tr.y);
      gradR.addColorStop(0, '#2a7554'); gradR.addColorStop(1, '#0b2d22');
      ctx.fillStyle = gradR;
      ctx.beginPath(); ctx.moveTo(topX, tr.y - tr.h); ctx.lineTo(cx + tr.w, tr.y);
      ctx.quadraticCurveTo(cx + tr.w * 0.5, tr.y + 12, cx, tr.y + 6); ctx.closePath(); ctx.fill();
    });

    const totalBulbs = 68, turns = 4.6;
    const activeBulbs = Math.floor(totalBulbs * Math.min(1, progress * 1.15));
    const bulbColors = ['#ffe57f', '#ff9980', '#fff7d1', '#8ef5c8', '#ffd166'];
    const phase = t * 0.012 + tx * 0.9;

    if (activeBulbs > 1) {
      ctx.strokeStyle = 'rgba(255,226,130,.38)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= activeBulbs; i++) {
        const u = i / totalBulbs, y = baseY - 12 - u * (height - 16), rad = (1 - u * 0.88) * 86, ang = u * turns * Math.PI * 2 + phase;
        const x = cx + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < totalBulbs; i++) {
      const u = i / totalBulbs, y = baseY - 12 - u * (height - 16), rad = (1 - u * 0.88) * 86, ang = u * turns * Math.PI * 2 + phase;
      const front = Math.cos(ang) >= -0.15, x = cx + Math.sin(ang) * rad, on = i <= activeBulbs;
      if (!front && !on) continue;
      if (on) {
        const tw = 0.72 + 0.28 * Math.sin(t * 0.14 + i * 0.9);
        drawBgGlow(x, y, front ? 12 : 7, `rgba(255,230,140,${(front ? 0.55 : 0.2) * tw})`);
        ctx.fillStyle = bulbColors[i % bulbColors.length]; ctx.globalAlpha = front ? tw : tw * 0.45;
        ctx.beginPath(); ctx.arc(x, y, front ? 3.8 : 2.3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (!started) {
      const p = 1 + 0.1 * Math.sin(t * 0.09);
      drawBgGlow(cx, 162, 42 * p, 'rgba(255,222,120,.48)');
      ctx.save(); ctx.translate(cx, 162); ctx.scale(p, p);
      drawStar(ctx, 0, 0, 5, 22, 9.5); ctx.fillStyle = '#ffe582'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff9df'; ctx.stroke(); ctx.restore();
    }
    const topX = cx + tx * 5;
    const topGlow = progress >= 0.86 ? 1.35 + 0.2 * Math.sin(t * 0.16) : 0.92;
    drawBgGlow(topX, topY - 4, 24 * topGlow + (popped ? 28 : 0), `rgba(255,232,128,${0.32 + progress * 0.52})`);
    ctx.save(); ctx.translate(topX, topY - 4); ctx.scale(topGlow, topGlow);
    drawStar(ctx, 0, 0, 5, 19, 8.2); ctx.fillStyle = progress >= 0.86 ? '#fff6bd' : '#e8c45e'; ctx.fill(); ctx.restore();
  }

  const nyEmbers = Array.from({ length: 22 }, (_, i) => ({
    x: 70 + (i * 17) % 180,
    y: 40 + (i * 37) % 240,
    r: 1.0 + (i % 3) * 0.75,
    spd: 0.18 + (i % 5) * 0.08,
    ph: i * 1.1
  }));

  function drawNewYear(tx, ty) {
    const cx = 160 + tx * 4, cy = 148 + ty * 2.5;
    const rise = progress * 22;
    const breath = 0.92 + 0.08 * Math.sin(t * 0.045);

    // 1. 겹겹이 번지는 은은한 한지 금빛 안개 광배 (동심원 선 0개!)
    drawBgGlow(cx, cy - rise + 8, (148 + progress * 34) * breath, `rgba(255,214,132,${0.22 + progress * 0.34})`);
    drawBgGlow(cx, cy - rise + 6, (98 + progress * 24) * breath, `rgba(255,238,186,${0.24 + progress * 0.36})`);
    drawBgGlow(cx, cy - rise + 4, (56 + progress * 16) * breath, `rgba(255,248,220,${0.22 + progress * 0.3})`);

    // 2. 위로 천천히 떠오르는 금가루·반딧불
    nyEmbers.forEach(e => {
      const y = ((e.y - t * e.spd) % 250 + 250) % 250 + 25;
      const x = e.x + Math.sin(t * 0.025 + e.ph) * 8 + tx * 3;
      const a = (0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * 0.07 + e.ph))) * (0.45 + progress * 0.55);
      ctx.fillStyle = `rgba(255,234,168,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, e.r, 0, Math.PI * 2); ctx.fill();
    });

    // 3. 실제 한지 수채 연등 그림 (부드러운 숨결·미세한 흔들림)
    const img = getHeroImg('newyear', './images/greeting-newyear-lantern.webp');
    if (img.complete && img.naturalWidth) {
      const ih = 258 + progress * 18;
      const iw = ih * (img.naturalWidth / img.naturalHeight);
      ctx.save();
      ctx.translate(cx, cy - rise + 10);
      ctx.rotate(Math.sin(t * 0.028) * 0.022 + tx * 0.025);
      ctx.shadowColor = `rgba(255,210,120,${0.32 + progress * 0.45})`;
      ctx.shadowBlur = 24 + progress * 22;
      ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
    }

    // 4. 터진 뒤 은은하게 빛나는 2027 금빛 글씨
    if (progress > 0.35) {
      const ga = Math.min(1, (progress - 0.35) / 0.55);
      ctx.save();
      ctx.globalAlpha = ga * 0.94;
      ctx.fillStyle = '#fff3cf';
      ctx.shadowColor = 'rgba(255,204,102,.8)';
      ctx.shadowBlur = 14;
      ctx.font = '700 18px serif';
      ctx.textAlign = 'center';
      ctx.fillText('·  2 0 2 7  ·', cx, 276);
      ctx.restore();
    }
  }

  function drawBirthday(tx, ty) {
    const cx = 160 + tx * 3.5;
    drawBgGlow(cx, 130, 128, `rgba(255,190,150,${0.18 + progress * 0.28})`);
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(160, 250, 96, 16, 0, 0, Math.PI * 2); ctx.fill();
    const g1 = ctx.createLinearGradient(cx - 80, 0, cx + 80, 0);
    g1.addColorStop(0, '#c26b8c'); g1.addColorStop(0.45 + tx * 0.15, '#ff9ec2'); g1.addColorStop(1, '#9e476b');
    ctx.fillStyle = g1; ctx.fillRect(cx - 78, 186, 156, 62);
    ctx.beginPath(); ctx.ellipse(cx, 248, 78, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6f0'; ctx.beginPath(); ctx.ellipse(cx, 186, 78, 14, 0, 0, Math.PI * 2); ctx.fill();
    const g2 = ctx.createLinearGradient(cx - 52, 0, cx + 52, 0);
    g2.addColorStop(0, '#d88c48'); g2.addColorStop(0.45 + tx * 0.15, '#ffd485'); g2.addColorStop(1, '#b56e31');
    ctx.fillStyle = g2; ctx.fillRect(cx - 52, 134, 104, 52);
    ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.ellipse(cx, 134, 52, 11, 0, 0, Math.PI * 2); ctx.fill();
    [-26, 0, 26].forEach((dx, i) => {
      const x = cx + dx, y = 96 + ty * 3;
      ctx.fillStyle = i === 1 ? '#ffe07d' : '#ff9dc6'; ctx.fillRect(x - 4, y, 8, 36);
      const flick = Math.sin(t * 0.22 + i * 2) * 2 - tx * 3;
      const flameS = popped ? 0.25 : 1 + progress * 0.35;
      drawBgGlow(x, y - 10, 22 * flameS, `rgba(255,214,98,${popped ? 0.2 : 0.65})`);
      ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.ellipse(x + flick * 0.35, y - 9, 5 * flameS, 10 * flameS, 0, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawHoliday(tx, ty) {
    const cx = 160 + tx * 4, cy = 128 + ty * 2.5;
    drawBgGlow(cx, cy, 136, `rgba(255,230,150,${0.22 + progress * 0.35})`);
    const mg = ctx.createRadialGradient(cx - 18 + tx * 12, cy - 18, 10, cx, cy, 66);
    mg.addColorStop(0, '#fffdf0'); mg.addColorStop(0.75, '#ffe399'); mg.addColorStop(1, '#e8b658');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(cx, cy, 64 + progress * 6, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.fillStyle = 'rgba(178,48,38,.88)'; ctx.fillRect(cx - 18, cy - 18, 36, 36);
    ctx.fillStyle = '#fff5e6'; ctx.font = '700 22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('福', cx, cy + 1); ctx.restore();
    const hx = 160 - tx * 6;
    ctx.fillStyle = '#121826';
    ctx.beginPath(); ctx.moveTo(hx - 118, 232); ctx.quadraticCurveTo(hx - 60, 224, hx, 198);
    ctx.quadraticCurveTo(hx + 60, 224, hx + 118, 232); ctx.lineTo(hx + 96, 244); ctx.lineTo(hx - 96, 244); ctx.closePath(); ctx.fill();
    ctx.fillRect(hx - 72, 244, 144, 22);
    ctx.fillStyle = `rgba(255,214,126,${0.45 + progress * 0.5})`; ctx.fillRect(hx - 18, 248, 36, 16);
  }

  function drawLotus(tx, ty) {
    const cx = 160 + tx * 3.5, cy = 190 + ty * 2, bloom = 0.25 + progress * 0.85;
    drawBgGlow(cx, cy - 28, 132, `rgba(247,208,150,${0.16 + progress * 0.36})`);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(255,232,185,${0.25 - i * 0.06})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(160, 238, 70 + i * 26 + progress * 16 + Math.sin(t * 0.05 + i) * 3, 12 + i * 4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const layers = [
      { n: 7, len: 84, wid: 26, spread: 1.05 * bloom, col: '#d88ca4' },
      { n: 5, len: 74, wid: 24, spread: 0.72 * bloom, col: '#f2b8c6' },
      { n: 3, len: 62, wid: 22, spread: 0.38 * bloom, col: '#ffe8ed' }
    ];
    layers.forEach(ly => {
      for (let i = 0; i < ly.n; i++) {
        const u = ly.n === 1 ? 0 : (i / (ly.n - 1)) * 2 - 1;
        ctx.save(); ctx.translate(cx, cy + 28); ctx.rotate(u * ly.spread + tx * 0.08);
        const pg = ctx.createLinearGradient(0, 0, 0, -ly.len);
        pg.addColorStop(0, '#c86f8c'); pg.addColorStop(0.55, ly.col); pg.addColorStop(1, '#fffaf5');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-ly.wid, -ly.len * 0.35, -ly.wid * 0.7, -ly.len * 0.85, 0, -ly.len);
        ctx.bezierCurveTo(ly.wid * 0.7, -ly.len * 0.85, ly.wid, -ly.len * 0.35, 0, 0);
        ctx.fill(); ctx.restore();
      }
    });
    if (progress > 0.2) {
      drawBgGlow(cx, cy - 18, 34 * progress, 'rgba(255,224,132,.55)');
      ctx.fillStyle = '#ffd56b'; ctx.beginPath(); ctx.arc(cx, cy - 12, 10 * progress, 0, Math.PI * 2); ctx.fill();
    }
  }

  function loop() {
    if (stopFlag) return;
    t++;
    if (started && progress < 1) {
      progress = Math.min(1, progress + (themeId === 'xmas' ? 0.011 : 0.017));
      if (progress >= 0.96 && !popped) { popped = true; onReveal && onReveal(); }
    }
    const tilt = getTilt();
    ctx.clearRect(0, 0, W, H);
    if (themeId === 'xmas') drawXmas(tilt.x, tilt.y);
    else if (themeId === 'newyear') drawNewYear(tilt.x, tilt.y);
    else if (themeId === 'birthday') drawBirthday(tilt.x, tilt.y);
    else if (themeId === 'holiday') drawHoliday(tilt.x, tilt.y);
    else drawLotus(tilt.x, tilt.y);
    raf = requestAnimationFrame(loop);
  }
  loop();

  return {
    trigger() {
      if (started) {
        if (popped) {
          const busy = audioCtx && audioCtx.currentTime < musicEndsAt;
          if (!busy) playRevealMusic(themeId, isMuted());
          else playStarPop(isMuted());
          onReveal && onReveal(true);
        }
        return;
      }
      started = true;
      playStartSound(themeId, isMuted());
    },
    destroy() { stopFlag = true; cancelAnimationFrame(raf); }
  };
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* === 받는 분 전체 카드 뷰어 (기울기 시차 + 음소거 + 낙관 + 답장 꽃눈) === */
export async function openGreetingViewer(cardData, onClose) {
  injectStyles();
  const th = THEMES[cardData.theme] || THEMES.lotus;
  const wrap = document.createElement('div');
  wrap.className = 'gr-overlay gr-viewer';
  wrap.style.background = `linear-gradient(180deg,rgba(12,15,20,.18),rgba(12,15,20,.42)), url('./images/greeting-${th.id}.jpg?v=v261228-2038a') center / cover no-repeat`;
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', `${th.label} 인사카드`);

  const confCanvas = document.createElement('canvas');
  confCanvas.className = 'gr-canvas';
  wrap.appendChild(confCanvas);

  const inner = document.createElement('div');
  inner.className = 'gr-stage-wrap';
  const toLabel = cardData.to ? `${escapeHtml(cardData.to)}님께` : '소중한 분께';
  const fromLabel = cardData.from ? `${escapeHtml(cardData.from)}님이 보낸 ${th.badge}` : `${th.badge}`;
  const headline = cardData.headline || th.headline;

  inner.innerHTML = `
    <div class="gr-top-bar">
      <span class="gr-pill">🪷 마음 쉼터 · ${escapeHtml(th.badge)}</span>
      <div class="gr-top-actions">
        <button type="button" class="gr-icon-btn" id="grSoundBtn" aria-label="소리 끄기">${SOUND_ON_SVG}</button>
        <button type="button" class="gr-icon-btn" id="grCloseBtn" aria-label="카드 닫기">×</button>
      </div>
    </div>
    <button type="button" class="gr-scene-btn is-pulse" id="grSceneBtn" aria-label="${escapeHtml(th.tapHint)}">
      <canvas class="gr-scene-canvas" id="grSceneCanvas"></canvas>
    </button>
    <p class="gr-tap-hint" id="grTapHint">${escapeHtml(th.tapHint)}</p>
    <div class="gr-card-reveal" id="grRevealCard">
      <p class="gr-from-line">${fromLabel}</p>
      <h2 class="gr-headline">${escapeHtml(headline)}</h2>
      <p class="gr-body-text">${escapeHtml(cardData.message || th.presets[0])}</p>
      <div class="gr-sign-row">
        <p class="gr-sign">${toLabel}${cardData.from ? ` · ${escapeHtml(cardData.from)} 드림` : ''}<span class="gr-sign-note">${escapeHtml(th.sealNote)}</span></p>
        <div class="gr-seal" aria-hidden="true">${th.seal}</div>
      </div>
    </div>
    <div class="gr-reply-box" id="grReplyBox">
      <h4>💌 답장 인사 남기기</h4>
      <form class="gr-reply-form" id="grReplyForm">
        <input type="text" id="grReplyName" maxlength="20" placeholder="이름 (예: 홍길동)" required>
        <textarea id="grReplyText" maxlength="160" placeholder="따뜻한 답장 인사를 남겨 보세요" required></textarea>
        <button type="submit" class="gr-btn gr-btn-pri" id="grReplySubmit">인사 남기기</button>
      </form>
      <p class="gr-msg-status" id="grReplyStatus"></p>
      <div class="gr-reply-list" id="grReplyList"></div>
    </div>
    <div class="gr-bottom-cta">
      <button type="button" class="is-gold" id="grMakeMineBtn">나도 카드 보내기</button>
      <button type="button" id="grGoHomeBtn">마음 쉼터 둘러보기</button>
    </div>
  `;
  wrap.appendChild(inner);
  document.body.appendChild(wrap);
  lockBodyScroll();

  let muted = false;
  const tilt = { x: 0, y: 0 };
  const soundBtn = inner.querySelector('#grSoundBtn');
  soundBtn.addEventListener('click', () => {
    muted = !muted;
    if (muted) stopMusic();
    soundBtn.classList.toggle('is-muted', muted);
    soundBtn.innerHTML = muted ? SOUND_OFF_SVG : SOUND_ON_SVG;
    soundBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  });

  const confetti = createConfetti(confCanvas, th.id);
  const sceneBtn = inner.querySelector('#grSceneBtn');
  const tapHint = inner.querySelector('#grTapHint');
  const revealCard = inner.querySelector('#grRevealCard');
  const replyBox = inner.querySelector('#grReplyBox');
  const replyList = inner.querySelector('#grReplyList');
  const replyStatus = inner.querySelector('#grReplyStatus');

  function applyTilt(nx, ny) {
    const tx = Math.max(-1, Math.min(1, nx));
    const ty = Math.max(-1, Math.min(1, ny));
    tilt.x += (tx - tilt.x) * 0.12;
    tilt.y += (ty - tilt.y) * 0.12;
    revealCard.style.setProperty('--gr-ry', `${(tilt.x * 6.5).toFixed(2)}deg`);
    revealCard.style.setProperty('--gr-rx', `${(-tilt.y * 5.0).toFixed(2)}deg`);
    revealCard.style.setProperty('--gr-sheen', `${(-25 + tilt.x * 42).toFixed(1)}%`);
    revealCard.style.setProperty('--gr-sheen-y', `${(tilt.y * 16).toFixed(1)}%`);
  }

  const onOrient = e => {
    if (e.gamma == null || e.beta == null) return;
    applyTilt(e.gamma / 28, (e.beta - 42) / 30);
  };
  const onPointerMove = e => {
    if (e.pointerType !== 'mouse') return;
    const r = wrap.getBoundingClientRect();
    applyTilt(((e.clientX - r.left) / (r.width || 1) - 0.5) * 1.4, ((e.clientY - r.top) / (r.height || 1) - 0.5) * 1.4);
  };
  window.addEventListener('deviceorientation', onOrient, true);
  wrap.addEventListener('pointermove', onPointerMove);

  function askGyroIfIOS() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(() => {});
      }
    } catch (e) {}
  }

  let snowTimer = null;
  const scene = createSceneRenderer(inner.querySelector('#grSceneCanvas'), th.id, (again) => {
    if (!again) playRevealMusic(th.id, muted);
    const r = sceneBtn.getBoundingClientRect();
    confetti.burst(r.left + r.width / 2, r.top + r.height * 0.28, again ? 55 : 108);
    if (!again) {
      sceneBtn.classList.remove('is-pulse');
      tapHint.textContent = '기울여 보시거나 한 번 더 톡 누르면 소리와 꽃눈이 또 펼쳐져요';
      revealCard.classList.add('is-open');
      replyBox.style.display = 'none';
      confetti.snow(36);
      snowTimer = setInterval(() => confetti.snow(14), 1900);
    }
  }, () => tilt, () => muted);

  sceneBtn.addEventListener('click', () => { askGyroIfIOS(); scene.trigger(); });

  async function refreshReplies() {
    if (!cardData.id) return;
    const rows = await loadReplies(cardData.id);
    replyList.innerHTML = rows.map(r => `<div class="gr-reply-item"><b>${escapeHtml(r.name)}</b><span>${escapeHtml(r.text)}</span></div>`).join('');
  }
  replyBox.style.display = 'none';

  inner.querySelector('#grReplyForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (!cardData.id) return;
    const name = inner.querySelector('#grReplyName').value.trim();
    const text = inner.querySelector('#grReplyText').value.trim();
    if (!name || !text) return;
    const btn = inner.querySelector('#grReplySubmit');
    btn.disabled = true; replyStatus.textContent = '남기는 중…';
    try {
      await saveReply(cardData.id, name, text);
      inner.querySelector('#grReplyText').value = '';
      replyStatus.textContent = '따뜻한 답장을 남겼어요!';
      playStarPop(muted);
      confetti.burst(window.innerWidth / 2, window.innerHeight * 0.62, 46);
      await refreshReplies();
    } catch (err) {
      replyStatus.textContent = '지금은 저장이 잠시 안 됩니다. 조금 뒤 다시 눌러 주세요.';
    } finally {
      btn.disabled = false;
    }
  });

  function cleanup() {
    stopMusic();
    unlockBodyScroll();
    if (snowTimer) clearInterval(snowTimer);
    window.removeEventListener('deviceorientation', onOrient, true);
    wrap.removeEventListener('pointermove', onPointerMove);
    scene.destroy();
    confetti.destroy();
    wrap.remove();
    if (onClose) onClose();
  }
  inner.querySelector('#grCloseBtn').addEventListener('click', cleanup);
  inner.querySelector('#grGoHomeBtn').addEventListener('click', () => {
    try {
      const u = new URL(location.href);
      u.searchParams.delete('card');
      if (u.hash.startsWith('#card=')) u.hash = '';
      history.replaceState(null, '', u.toString());
    } catch (e) {}
    cleanup();
  });
  inner.querySelector('#grMakeMineBtn').addEventListener('click', () => { cleanup(); openGreetingComposer(); });
}

/* === 보내는 분 카드 작성기 (테마별 실시간 배너 + 낙관 미리보기) === */
export function openGreetingComposer() {
  injectStyles();
  const prev = document.getElementById('grComposer');
  if (prev) prev.remove();

  let selectedTheme = 'newyear';
  let presetIdx = 0;

  const wrap = document.createElement('div');
  wrap.id = 'grComposer';
  wrap.className = 'gr-overlay';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', '인사카드 보내기');

  wrap.innerHTML = `
    <div class="gr-box">
      <button type="button" class="gr-x" id="grCompX" aria-label="닫기">×</button>
      <h3 class="gr-title">💌 인사카드 보내기</h3>
      <p class="gr-sub">테마마다 <b>소리·빛·낙관</b>이 달라져요. 카톡 링크를 누르면 3D 느낌 시차 카드와 꽃눈이 펼쳐집니다.</p>
      <div class="gr-themes" id="grThemeGrid">
        ${THEME_LIST.map(id => `<button type="button" class="gr-tbtn${id === selectedTheme ? ' is-on' : ''}" data-theme="${id}">${themeIcon(id)}<span>${THEMES[id].short}</span></button>`).join('')}
      </div>
      <div class="gr-comp-preview" id="grCompPreview" style="background:linear-gradient(90deg,rgba(16,18,22,.62),rgba(16,18,22,.28)),url('./images/greeting-${selectedTheme}.jpg?v=v261228-2038a') center/cover no-repeat">
        <div class="gr-comp-preview-txt">
          <b id="grPrevHead">${THEMES[selectedTheme].headline}</b>
          <span id="grPrevNote">${THEMES[selectedTheme].sealNote}</span>
        </div>
        <div class="gr-seal-mini" id="grPrevSeal">${THEMES[selectedTheme].seal}</div>
      </div>
      <div class="gr-row">
        <div class="gr-field">
          <label for="grTo">받는 분</label>
          <input id="grTo" type="text" maxlength="24" placeholder="예: 소중한 도반님">
        </div>
        <div class="gr-field">
          <label for="grFrom">보내는 분</label>
          <input id="grFrom" type="text" maxlength="24" placeholder="예: 연꽃">
        </div>
      </div>
      <div class="gr-field">
        <label for="grMsg"><span>인사 말씀</span><button type="button" class="gr-mini-btn" id="grPresetBtn">문구 추천</button></label>
        <textarea id="grMsg" maxlength="400">${escapeHtml(THEMES[selectedTheme].presets[0])}</textarea>
      </div>
      <div class="gr-actions">
        <button type="button" class="gr-btn gr-btn-sub" id="grPreviewBtn">미리보기</button>
        <button type="button" class="gr-btn gr-btn-pri" id="grCreateBtn">카드 링크 만들기</button>
      </div>
      <p class="gr-msg-status" id="grCompStatus"></p>
      <div class="gr-share" id="grShareBox" hidden>
        <p id="grShareHint"><b>카드가 준비됐어요!</b> 아래 링크를 카카오톡이나 문자로 보내 보세요.</p>
        <input class="gr-url" id="grShareUrl" readonly>
        <div class="gr-share-btns">
          <button type="button" class="gr-btn gr-btn-sub" id="grCopyBtn">링크 복사</button>
          <button type="button" class="gr-btn gr-btn-pri" id="grShareBtn">카톡·공유하기</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  lockBodyScroll();

  const msgEl = wrap.querySelector('#grMsg');
  const statusEl = wrap.querySelector('#grCompStatus');
  const shareBox = wrap.querySelector('#grShareBox');
  const shareUrl = wrap.querySelector('#grShareUrl');
  const shareHint = wrap.querySelector('#grShareHint');
  const prevBox = wrap.querySelector('#grCompPreview');
  const prevHead = wrap.querySelector('#grPrevHead');
  const prevNote = wrap.querySelector('#grPrevNote');
  const prevSeal = wrap.querySelector('#grPrevSeal');

  wrap.querySelectorAll('.gr-tbtn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedTheme = btn.dataset.theme;
      presetIdx = 0;
      const th = THEMES[selectedTheme];
      wrap.querySelectorAll('.gr-tbtn').forEach(b => b.classList.toggle('is-on', b === btn));
      prevBox.style.background = `linear-gradient(90deg,rgba(16,18,22,.62),rgba(16,18,22,.28)),url('./images/greeting-${th.id}.jpg?v=v261228-2038a') center/cover no-repeat`;
      prevHead.textContent = th.headline;
      prevNote.textContent = th.sealNote;
      prevSeal.textContent = th.seal;
      msgEl.value = th.presets[0];
      shareBox.hidden = true;
    });
  });

  wrap.querySelector('#grPresetBtn').addEventListener('click', () => {
    const arr = THEMES[selectedTheme].presets;
    presetIdx = (presetIdx + 1) % arr.length;
    msgEl.value = arr[presetIdx];
  });

  function readDraft() {
    return {
      theme: selectedTheme,
      to: wrap.querySelector('#grTo').value.trim(),
      from: wrap.querySelector('#grFrom').value.trim(),
      message: msgEl.value.trim() || THEMES[selectedTheme].presets[0],
      headline: THEMES[selectedTheme].headline
    };
  }

  wrap.querySelector('#grPreviewBtn').addEventListener('click', () => openGreetingViewer(readDraft()));

  wrap.querySelector('#grCreateBtn').addEventListener('click', async () => {
    const data = readDraft();
    const btn = wrap.querySelector('#grCreateBtn');
    btn.disabled = true; statusEl.textContent = '카드 링크 만드는 중…';
    const base = location.origin + location.pathname;
    let url = '';
    try {
      const id = await saveCardToServer(data);
      url = `${base}?card=${id}`;
      shareHint.innerHTML = '<b>짧은 카드 링크가 준비됐어요!</b> 카카오톡이나 문자로 바로 보내 보세요.';
      statusEl.textContent = '';
    } catch (e) {
      url = `${base}#card=${encodeCardHash(data)}`;
      shareHint.innerHTML = '<b>카드 링크가 준비됐어요!</b> 카카오톡이나 문자로 바로 보내 보세요.';
      statusEl.textContent = '';
    } finally {
      btn.disabled = false;
    }
    shareUrl.value = url;
    shareBox.hidden = false;
  });

  wrap.querySelector('#grCopyBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrl.value);
      statusEl.textContent = '링크를 복사했어요! 카카오톡에 붙여 넣어 보세요.';
    } catch (e) {
      shareUrl.select();
      document.execCommand && document.execCommand('copy');
      statusEl.textContent = '링크를 선택해 두었어요. 길게 눌러 복사하세요.';
    }
  });

  wrap.querySelector('#grShareBtn').addEventListener('click', async () => {
    const data = readDraft();
    const th = THEMES[data.theme];
    const title = data.from ? `${data.from}님이 보낸 ${th.badge}` : `마음 쉼터 · ${th.badge}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `${title}\n톡 눌러 빛과 소리, 꽃눈을 열어 보세요.`, url: shareUrl.value });
        return;
      } catch (e) {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl.value);
      statusEl.textContent = '링크를 복사했어요! 카카오톡에 붙여 넣어 보세요.';
    } catch (e) {}
  });

  const closeComp = () => { stopMusic(); unlockBodyScroll(); wrap.remove(); };
  wrap.querySelector('#grCompX').addEventListener('click', closeComp);
  wrap.addEventListener('click', e => { if (e.target === wrap) closeComp(); });
}

/* === URL에 ?card=... 또는 #card=... 있으면 바로 열기 === */
export async function checkGreetingFromUrl() {
  try {
    const u = new URL(location.href);
    const qId = u.searchParams.get('card');
    if (qId && /^[a-z0-9]{6,20}$/i.test(qId)) {
      const card = await loadCardFromServer(qId);
      if (card) { openGreetingViewer(card); return true; }
    }
    if (location.hash && location.hash.startsWith('#card=')) {
      const data = decodeCardHash(location.hash.slice(6));
      if (data) { openGreetingViewer(data); return true; }
    }
  } catch (e) {}
  return false;
}
