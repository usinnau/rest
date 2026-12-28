/* 마음 쉼터 — 수묵담채 인사카드 (greeting.js)
 *
 * 우리만의 결:
 *  - 도형·가짜 3D·시끄러운 폭죽 0개!
 *  - 한지 수채 배경 그림 자체를 주인공으로 삼고,
 *    새해 테마는 [먼 해돋이 하늘 → 산 뒤에서 날아오르는 수묵 기러기 → 앞쪽 먹빛 산 능선] 3겹 시차!
 *  - 휴대폰을 살짝 기울이면 산 뒤에 가려진 기러기가 스르르 드러나고,
 *    기러기가 떨어트리는 빛나는 매화 꽃잎을 톡 누르면(또는 닿는 순간)
 *    은은한 금빛 광채와 함께 정갈한 한지 편지와 붉은 낙관(福·慶·壽·安·蓮)이 피어납니다.
 *  - 소리는 절제된 범종·풍경 여운만, X/닫기/음소거 시 즉시 완전 정지.
 */
const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects/shimteo-mind/databases/(default)/documents';
const CARD_COLL = 'greeting_cards';
const ASSET_VER = 'v261228-2106a';

const THEMES = {
  newyear: {
    id: 'newyear',
    label: '새해·신년',
    short: '새해',
    badge: '새해 인사',
    seal: '福',
    sealNote: '새해 첫 빛에 담아',
    headline: '새해 복 많이 받으세요',
    tapHint: '떨어지는 빛을 톡 눌러 인사를 펼쳐 보세요',
    particle: 'blossom',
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
    tapHint: '화면을 톡 눌러 인사를 펼쳐 보세요',
    particle: 'snow',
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
    tapHint: '화면을 톡 눌러 인사를 펼쳐 보세요',
    particle: 'petal',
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
    tapHint: '화면을 톡 눌러 인사를 펼쳐 보세요',
    particle: 'gold',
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
    tapHint: '화면을 톡 눌러 인사를 펼쳐 보세요',
    particle: 'lotus',
    presets: [
      '문득 떠올라 짧은 안부 전합니다.\n요즘 몸과 마음은 어떠신지요. 늘 평안하시길 바랍니다.',
      '그동안 베풀어 주신 따뜻한 마음에 깊이 감사드립니다.\n언제나 건강하시고 고요한 기쁨 함께하시길 바랍니다.',
      '바쁜 하루 중에도 잠시 숨 고르시는 시간 되시길.\n당신의 오늘이 평온하기를 두 손 모아 빕니다.'
    ]
  }
};

const THEME_LIST = ['newyear', 'xmas', 'birthday', 'holiday', 'lotus'];

let styleInjected = false;
let audioCtx = null;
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

function stopMusic() {
  const nodes = activeNodes;
  activeNodes = [];
  nodes.forEach(n => {
    try { n.stop(0); } catch (e) {}
    try { n.disconnect(); } catch (e) {}
  });
}

function ensureAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(ctx, freq, start, dur, vol, type = 'sine') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(ctx.destination);
  activeNodes.push(o);
  o.onended = () => { const i = activeNodes.indexOf(o); if (i >= 0) activeNodes.splice(i, 1); };
  o.start(start); o.stop(start + dur + 0.05);
}

/* === 절제된 자연 여운 소리 (범종·풍경) === */
function playSereneSound(themeId, muted, isReveal = false) {
  if (muted) return;
  try {
    const ctx = ensureAudio(); if (!ctx) return;
    stopMusic();
    const now = ctx.currentTime;
    if (themeId === 'newyear' || themeId === 'holiday') {
      // 깊고 은은한 산사 범종 여운 + 맑은 배음
      const base = themeId === 'newyear' ? 174.61 : 196.0;
      [[base, 0.11, 4.8], [base * 1.006, 0.075, 4.6], [base * 2, 0.045, 3.4], [base * 3, 0.022, 2.3]].forEach(([f, v, d]) => {
        tone(ctx, f, now, d, v, 'sine');
      });
      if (isReveal) {
        [523.25, 659.25, 783.99].forEach((f, i) => tone(ctx, f, now + 0.55 + i * 0.28, 2.2, 0.035, 'sine'));
      }
      return;
    }
    // 고요한 처마 풍경(風磬) + 싱잉볼
    const seq = themeId === 'xmas'
      ? [783.99, 987.77, 1174.66, 1567.98]
      : themeId === 'birthday'
        ? [659.25, 783.99, 987.77, 1318.5]
        : [587.33, 880.0, 1174.66];
    seq.forEach((f, i) => tone(ctx, f, now + i * 0.22, 2.8, isReveal ? 0.048 : 0.036, 'sine'));
    tone(ctx, 261.63, now, 3.8, 0.04, 'sine');
  } catch (e) {}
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
.gr-title{margin:0 36px 4px 0;font-family:var(--serif,serif);font-size:20px;font-weight:700;letter-spacing:-.01em}
.gr-sub{margin:0 0 13px;font-size:13px;opacity:.72;line-height:1.5}
.gr-themes{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:13px}
.gr-tbtn{border:1px solid rgba(128,128,128,.22);background:transparent;color:inherit;border-radius:14px;padding:9px 2px 8px;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform .16s ease,border-color .16s ease,background .16s ease}
.gr-tbtn svg{width:22px;height:22px}
.gr-tbtn.is-on{border-color:#c89a3c;background:rgba(200,154,60,.16);transform:translateY(-1px)}
.gr-comp-preview{position:relative;border-radius:16px;padding:18px 14px;margin-bottom:13px;color:#fff8ec;display:flex;align-items:center;justify-content:space-between;gap:10px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.18)}
.gr-comp-preview-txt{position:relative;min-width:0;text-shadow:0 1px 8px rgba(0,0,0,.55)}
.gr-comp-preview-txt b{display:block;font-family:var(--serif,serif);font-size:15.5px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gr-comp-preview-txt span{font-size:12px;opacity:.92}
.gr-seal-mini{position:relative;flex:none;width:32px;height:32px;border-radius:6px;background:#a82f25;color:#fff5e6;font-family:var(--serif,serif);font-size:18px;font-weight:700;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.28);border:1px solid rgba(255,220,180,.45)}
.gr-field{margin-bottom:11px}
.gr-field label{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:600;margin-bottom:5px;opacity:.88}
.gr-field input,.gr-field textarea{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid rgba(128,128,128,.26);background:rgba(255,255,255,.72);color:inherit;font:inherit;font-size:14.5px;padding:10px 12px;outline:none}
html[data-theme="dark"] .gr-field input,html[data-theme="dark"] .gr-field textarea{background:rgba(255,255,255,.06);border-color:#3a4339}
.gr-field textarea{min-height:92px;resize:vertical;line-height:1.55}
.gr-field input:focus,.gr-field textarea:focus{border-color:#c89a3c}
.gr-mini-btn{border:1px solid rgba(128,128,128,.28);background:transparent;color:inherit;border-radius:999px;font:inherit;font-size:11.5px;padding:3px 9px;cursor:pointer}
.gr-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gr-actions{display:grid;grid-template-columns:1fr 1.35fr;gap:8px;margin-top:14px}
.gr-btn{border:0;border-radius:14px;padding:12px 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;transition:transform .14s ease}
.gr-btn:active{transform:scale(.97)}
.gr-btn-sub{background:rgba(128,128,128,.16);color:inherit}
.gr-btn-pri{background:linear-gradient(135deg,#c99636,#9e6f1e);color:#fff;box-shadow:0 6px 18px rgba(158,111,30,.28)}
.gr-share{margin-top:14px;padding:13px;border-radius:16px;background:rgba(200,154,60,.11);border:1px solid rgba(200,154,60,.3)}
.gr-share p{margin:0 0 8px;font-size:12.8px;line-height:1.5}
.gr-url{width:100%;box-sizing:border-box;font-size:12px;padding:8px 10px;border-radius:10px;border:1px solid rgba(128,128,128,.25);background:rgba(255,255,255,.78);color:#222;margin-bottom:8px}
.gr-share-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gr-msg-status{margin:8px 0 0;font-size:12.5px;min-height:16px;opacity:.82}

/* === 받는 분 풀스크린 수묵담채 3겹 시차 무대 === */
.gr-viewer{padding:0;background:#141210;display:block;overflow:hidden;overscroll-behavior:none}
.gr-scene{position:fixed;inset:0;overflow:hidden;touch-action:none}
.gr-layer-sky{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;transform:translate3d(var(--gx-sky,0px),var(--gy-sky,0px),0) scale(1.03);transition:transform .28s ease-out,filter 1.2s ease;will-change:transform}
.gr-viewer.is-open .gr-layer-sky{filter:brightness(.92) saturate(1.05)}
.gr-layer-geese{position:absolute;top:24%;left:0;width:44vw;max-width:210px;min-width:130px;opacity:.92;pointer-events:none;will-change:transform,opacity;filter:drop-shadow(0 2px 6px rgba(40,28,18,.18))}
.gr-layer-ridge{position:absolute;left:-8%;right:-8%;bottom:-4%;width:116%;height:auto;max-height:56%;object-fit:cover;object-position:bottom center;pointer-events:none;transform:translate3d(var(--gx-ridge,0px),var(--gy-ridge,0px),0);transition:transform .28s ease-out;opacity:.92;will-change:transform}
.gr-vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%,rgba(255,244,218,.04) 0%,rgba(16,14,12,.38) 100%);transition:opacity 1s ease}
.gr-bloom{position:absolute;left:50%;top:46%;width:240px;height:240px;border-radius:50%;transform:translate(-50%,-50%) scale(.2);background:radial-gradient(circle,rgba(255,246,210,.78) 0%,rgba(255,216,130,.34) 38%,rgba(255,204,110,0) 72%);opacity:0;pointer-events:none;transition:transform 1.5s cubic-bezier(.16,.84,.24,1),opacity 1.3s ease}
.gr-viewer.is-open .gr-bloom{transform:translate(-50%,-50%) scale(2.8);opacity:1}
.gr-fx-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}

/* 떨어지는 빛나는 꽃잎 (새해의 트리거) */
.gr-drop-btn{position:absolute;z-index:6;left:50%;top:44%;transform:translate(-50%,-50%);width:74px;height:74px;border:0;border-radius:50%;background:radial-gradient(circle,rgba(255,248,220,.88) 0%,rgba(255,212,138,.36) 44%,rgba(255,212,138,0) 74%);cursor:pointer;display:grid;place-items:center;padding:0;-webkit-tap-highlight-color:transparent;animation:grBreath 2.6s ease-in-out infinite;transition:opacity .7s ease,transform .8s ease}
.gr-drop-btn::after{content:'';width:14px;height:14px;border-radius:60% 20% 60% 20%;background:linear-gradient(135deg,#fff8e6,#f3b6be);transform:rotate(-20deg);box-shadow:0 0 18px rgba(255,232,168,.95)}
.gr-viewer.is-open .gr-drop-btn{opacity:0;transform:translate(-50%,-50%) scale(1.9);pointer-events:none}
@keyframes grBreath{0%,100%{transform:translate(-50%,-50%) scale(.92);opacity:.85}50%{transform:translate(-50%,-50%) scale(1.1);opacity:1}}

.gr-ui{position:fixed;inset:0;z-index:5;display:flex;flex-direction:column;justify-content:space-between;padding:16px 18px 26px;box-sizing:border-box;pointer-events:none}
.gr-top-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;pointer-events:auto}
.gr-top-actions{display:flex;align-items:center;gap:7px}
.gr-pill{font-size:11.5px;letter-spacing:.06em;padding:6px 12px;border-radius:999px;background:rgba(20,18,16,.38);color:#fff8ec;border:1px solid rgba(255,244,218,.28);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.gr-icon-btn{width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,244,218,.28);background:rgba(20,18,16,.38);color:#fff8ec;font-size:18px;cursor:pointer;display:grid;place-items:center;padding:0;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.gr-icon-btn svg{width:17px;height:17px}
.gr-icon-btn.is-muted{opacity:.52}

.gr-center-slot{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;max-width:410px;margin:auto;pointer-events:none}
.gr-tap-hint{margin:0;font-size:13.2px;font-weight:500;letter-spacing:.02em;color:#fff8ea;text-shadow:0 2px 12px rgba(0,0,0,.62);padding:8px 16px;border-radius:999px;background:rgba(20,18,16,.28);backdrop-filter:blur(6px);transition:opacity .7s ease;margin-top:120px}
.gr-viewer.is-open .gr-tap-hint{opacity:0;pointer-events:none}

/* 정갈한 한지 편지 카드 */
.gr-letter{width:100%;box-sizing:border-box;border-radius:20px;padding:28px 24px 22px;text-align:center;color:#2e261f;background:linear-gradient(165deg,rgba(252,247,236,.92) 0%,rgba(244,235,216,.88) 100%);border:1px solid rgba(168,132,78,.35);box-shadow:0 22px 58px rgba(0,0,0,.36),inset 0 1px 0 rgba(255,255,255,.8);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;transform:translateY(26px) scale(.96);transition:opacity 1.05s ease .15s,transform 1.15s cubic-bezier(.16,.84,.24,1) .15s;pointer-events:none}
.gr-viewer.is-open .gr-letter{opacity:1;transform:translateY(0) scale(1);pointer-events:auto}
.gr-from-line{margin:0 0 8px;font-size:12.5px;color:#8a6b43;letter-spacing:.04em}
.gr-headline{margin:0 0 16px;font-family:var(--serif,serif);font-size:22px;font-weight:700;line-height:1.38;color:#241c15;letter-spacing:.01em}
.gr-divider{width:34px;height:1px;background:rgba(138,107,67,.42);margin:0 auto 16px}
.gr-body-text{margin:0 0 20px;font-family:var(--serif,serif);font-size:15.2px;line-height:1.86;white-space:pre-wrap;color:#382e25}
.gr-sign-row{display:flex;align-items:center;justify-content:center;gap:12px;padding-top:14px;border-top:1px solid rgba(138,107,67,.22)}
.gr-sign{margin:0;font-family:var(--serif,serif);font-size:14px;color:#4a3c2e;text-align:right;line-height:1.4}
.gr-sign-note{display:block;font-size:11px;color:#8a7256;margin-top:2px;font-family:var(--sans,sans-serif)}
.gr-seal{flex:none;width:36px;height:36px;border-radius:6px;background:linear-gradient(145deg,#b9372c,#8e2118);color:#fff6e8;font-family:var(--serif,serif);font-size:20px;font-weight:700;display:grid;place-items:center;border:1px solid rgba(255,220,180,.5);box-shadow:0 3px 10px rgba(100,20,15,.26);transform:scale(1.5) rotate(-12deg);opacity:0;transition:transform .55s cubic-bezier(.22,1.35,.32,1) .75s,opacity .35s ease .75s}
.gr-viewer.is-open .gr-seal{transform:scale(1) rotate(-4deg);opacity:1}

.gr-bottom-cta{width:100%;max-width:410px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr;gap:8px;pointer-events:auto;opacity:0;transform:translateY(12px);transition:opacity .7s ease .5s,transform .7s ease .5s}
.gr-viewer.is-open .gr-bottom-cta{opacity:1;transform:translateY(0)}
.gr-bottom-cta button{border:1px solid rgba(255,246,226,.38);background:rgba(20,18,16,.44);color:#fff8ec;border-radius:13px;padding:11px 10px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.gr-bottom-cta button.is-gold{border:0;background:linear-gradient(135deg,#e2b969,#b5832d);color:#231808}
@media (max-width:350px){.gr-themes{gap:4px}.gr-tbtn{font-size:10.5px;padding:8px 1px}.gr-headline{font-size:19.5px}.gr-letter{padding:22px 18px 18px}}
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

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* === Base64url 폴백 인코딩 === */
function encodeCardHash(data) {
  const json = JSON.stringify({ t: data.theme, f: data.from, r: data.to, m: data.message, h: data.headline || '' });
  const bytes = new TextEncoder().encode(json);
  let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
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
  let id = ''; const arr = new Uint8Array(8);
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
  });
  return out;
}
async function saveCardToServer(card) {
  const id = makeShortId();
  const payload = { fields: { ...toFsFields({ theme: card.theme, from: card.from, to: card.to, message: card.message, headline: card.headline || '' }), createdAt: { timestampValue: new Date().toISOString() } } };
  const res = await fetch(`${FIRESTORE_BASE}/${CARD_COLL}?documentId=${encodeURIComponent(id)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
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

/* === 은은한 자연 입자 엔진 (매화 꽃잎 · 잔설 · 금가루 · 연꽃잎) === */
function createPoeticFx(canvas, kind) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let w = 0, h = 0, raf = 0, stopFlag = false;
  const cols = {
    blossom: ['rgba(255,232,228,.85)', 'rgba(247,196,204,.82)', 'rgba(255,246,216,.78)'],
    snow: ['rgba(255,255,255,.86)', 'rgba(232,242,255,.72)', 'rgba(255,248,224,.64)'],
    petal: ['rgba(255,222,228,.84)', 'rgba(255,242,216,.78)', 'rgba(244,198,214,.76)'],
    gold: ['rgba(255,232,164,.82)', 'rgba(255,248,220,.72)', 'rgba(242,202,118,.68)'],
    lotus: ['rgba(248,208,218,.82)', 'rgba(255,244,232,.78)', 'rgba(255,230,170,.66)']
  }[kind] || ['rgba(255,238,195,.75)'];

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const items = Array.from({ length: kind === 'snow' ? 42 : 28 }, (_, i) => ({
    x: Math.random() * w, y: Math.random() * h,
    r: kind === 'snow' ? 1.5 + Math.random() * 2.4 : 3.2 + Math.random() * 4.2,
    vy: kind === 'snow' ? 0.45 + Math.random() * 0.75 : 0.35 + Math.random() * 0.55,
    vx: (Math.random() - 0.5) * 0.35,
    ph: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.018,
    col: cols[i % cols.length],
    burst: false
  }));

  function glowBurst(cx, cy) {
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.4;
      items.push({
        x: cx, y: cy, r: 2.5 + Math.random() * 3.8,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 0.4,
        ph: Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.05,
        col: cols[i % cols.length], burst: true, life: 1
      });
    }
  }

  let t = 0;
  function loop() {
    if (stopFlag) return;
    t++;
    ctx.clearRect(0, 0, w, h);
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i];
      p.x += p.vx + Math.sin(t * 0.015 + p.ph) * 0.38;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.burst) {
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.012; p.life -= 0.008;
        if (p.life <= 0) { items.splice(i, 1); continue; }
      } else {
        if (p.y > h + 20) { p.y = -18; p.x = Math.random() * w; }
        if (p.x < -20) p.x = w + 18;
        if (p.x > w + 20) p.x = -18;
      }
      ctx.save();
      ctx.globalAlpha = p.burst ? Math.max(0, p.life) : 0.85;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      if (kind === 'snow' || kind === 'gold') {
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.15, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    raf = requestAnimationFrame(loop);
  }
  loop();

  return {
    glowBurst,
    destroy() { stopFlag = true; cancelAnimationFrame(raf); window.removeEventListener('resize', resize); }
  };
}

/* === 받는 분 풀스크린 수묵담채 카드 뷰어 === */
export async function openGreetingViewer(cardData, onClose) {
  injectStyles();
  const th = THEMES[cardData.theme] || THEMES.newyear;
  const wrap = document.createElement('div');
  wrap.className = 'gr-overlay gr-viewer';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', `${th.label} 인사카드`);

  const toLabel = cardData.to ? `${escapeHtml(cardData.to)}님께` : '소중한 분께';
  const fromLabel = cardData.from ? `${escapeHtml(cardData.from)}님이 보낸 ${th.badge}` : `${th.badge}`;
  const headline = cardData.headline || th.headline;
  const isNewYear = th.id === 'newyear';

  wrap.innerHTML = `
    <div class="gr-scene" id="grScene">
      <img class="gr-layer-sky" src="./images/greeting-${th.id}.jpg?v=${ASSET_VER}" alt="" draggable="false">
      ${isNewYear ? `<img class="gr-layer-geese" id="grGeese" src="./images/greeting-ny-geese.webp?v=${ASSET_VER}" alt="" draggable="false">` : ''}
      ${isNewYear ? `<img class="gr-layer-ridge" src="./images/greeting-ny-ridge.webp?v=${ASSET_VER}" alt="" draggable="false">` : ''}
      <div class="gr-vignette"></div>
      <div class="gr-bloom"></div>
      <canvas class="gr-fx-canvas" id="grFxCanvas"></canvas>
    </div>
    <button type="button" class="gr-drop-btn" id="grDropBtn" aria-label="${escapeHtml(th.tapHint)}"></button>
    <div class="gr-ui">
      <div class="gr-top-bar">
        <span class="gr-pill">🪷 마음 쉼터 · ${escapeHtml(th.badge)}</span>
        <div class="gr-top-actions">
          <button type="button" class="gr-icon-btn" id="grSoundBtn" aria-label="소리 끄기">${SOUND_ON_SVG}</button>
          <button type="button" class="gr-icon-btn" id="grCloseBtn" aria-label="카드 닫기">×</button>
        </div>
      </div>
      <div class="gr-center-slot">
        <p class="gr-tap-hint">${escapeHtml(th.tapHint)}</p>
        <div class="gr-letter" id="grLetter">
          <p class="gr-from-line">${fromLabel}</p>
          <h2 class="gr-headline">${escapeHtml(headline)}</h2>
          <div class="gr-divider"></div>
          <p class="gr-body-text">${escapeHtml(cardData.message || th.presets[0])}</p>
          <div class="gr-sign-row">
            <p class="gr-sign">${toLabel}${cardData.from ? ` · ${escapeHtml(cardData.from)} 드림` : ''}<span class="gr-sign-note">${escapeHtml(th.sealNote)}</span></p>
            <div class="gr-seal" aria-hidden="true">${th.seal}</div>
          </div>
        </div>
      </div>
      <div class="gr-bottom-cta">
        <button type="button" class="is-gold" id="grMakeMineBtn">나도 카드 보내기</button>
        <button type="button" id="grGoHomeBtn">마음 쉼터 둘러보기</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  lockBodyScroll();

  let muted = false, opened = false;
  const fx = createPoeticFx(wrap.querySelector('#grFxCanvas'), th.particle);
  const soundBtn = wrap.querySelector('#grSoundBtn');
  soundBtn.addEventListener('click', e => {
    e.stopPropagation();
    muted = !muted;
    if (muted) stopMusic();
    soundBtn.classList.toggle('is-muted', muted);
    soundBtn.innerHTML = muted ? SOUND_OFF_SVG : SOUND_ON_SVG;
    soundBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  });

  // 부드러운 3겹 시차 (먼 하늘 ↔ 기러기 ↔ 앞산 능선)
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const geeseEl = wrap.querySelector('#grGeese');
  let geeseRaf = 0, geeseT = 0, stopFlag = false;

  const onOrient = e => {
    if (e.gamma == null || e.beta == null) return;
    tilt.tx = Math.max(-1, Math.min(1, e.gamma / 26));
    tilt.ty = Math.max(-1, Math.min(1, (e.beta - 44) / 28));
  };
  const onMouse = e => {
    if (e.pointerType !== 'mouse') return;
    tilt.tx = ((e.clientX / (window.innerWidth || 1)) - 0.5) * 1.4;
    tilt.ty = ((e.clientY / (window.innerHeight || 1)) - 0.5) * 1.4;
  };
  window.addEventListener('deviceorientation', onOrient, true);
  wrap.addEventListener('pointermove', onMouse);

  function askGyroIfIOS() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(() => {});
      }
    } catch (e) {}
  }

  function animateParallax() {
    if (stopFlag) return;
    geeseT++;
    tilt.x += (tilt.tx - tilt.x) * 0.06;
    tilt.y += (tilt.ty - tilt.y) * 0.06;
    wrap.style.setProperty('--gx-sky', `${(-tilt.x * 10).toFixed(2)}px`);
    wrap.style.setProperty('--gy-sky', `${(-tilt.y * 7).toFixed(2)}px`);
    wrap.style.setProperty('--gx-ridge', `${(tilt.x * 18).toFixed(2)}px`);
    wrap.style.setProperty('--gy-ridge', `${(tilt.y * 10).toFixed(2)}px`);
    if (geeseEl) {
      // 산 뒤 왼쪽에서 오른쪽 위로 유유히 날아오르는 기러기 (18초 주기)
      const cycle = ((geeseT * 0.00095) % 1);
      const gx = -18 + cycle * 112; // vw
      const gy = Math.sin(cycle * Math.PI) * -36 + Math.sin(geeseT * 0.03) * 4;
      const op = cycle < 0.1 ? cycle / 0.1 : (cycle > 0.88 ? (1 - cycle) / 0.12 : 0.92);
      geeseEl.style.transform = `translate3d(calc(${gx.toFixed(2)}vw + ${(tilt.x * -24).toFixed(2)}px), calc(${gy.toFixed(2)}px + ${(tilt.y * -14).toFixed(2)}px), 0)`;
      geeseEl.style.opacity = op.toFixed(2);
    }
    geeseRaf = requestAnimationFrame(animateParallax);
  }
  animateParallax();

  function revealLetter() {
    if (opened) return;
    opened = true;
    askGyroIfIOS();
    wrap.classList.add('is-open');
    playSereneSound(th.id, muted, true);
    fx.glowBurst(window.innerWidth / 2, window.innerHeight * 0.45);
  }

  wrap.querySelector('#grDropBtn').addEventListener('click', e => { e.stopPropagation(); revealLetter(); });
  wrap.querySelector('#grScene').addEventListener('click', () => {
    if (!opened) revealLetter();
  });

  function cleanup() {
    stopFlag = true;
    cancelAnimationFrame(geeseRaf);
    window.removeEventListener('deviceorientation', onOrient, true);
    wrap.removeEventListener('pointermove', onMouse);
    stopMusic();
    unlockBodyScroll();
    fx.destroy();
    wrap.remove();
    if (onClose) onClose();
  }
  wrap.querySelector('#grCloseBtn').addEventListener('click', cleanup);
  wrap.querySelector('#grGoHomeBtn').addEventListener('click', () => {
    try {
      const u = new URL(location.href);
      u.searchParams.delete('card');
      if (u.hash.startsWith('#card=')) u.hash = '';
      history.replaceState(null, '', u.toString());
    } catch (e) {}
    cleanup();
  });
  wrap.querySelector('#grMakeMineBtn').addEventListener('click', () => { cleanup(); openGreetingComposer(); });
}

/* === 보내는 분 카드 작성기 === */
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

  const bannerStyle = id => `background:linear-gradient(90deg,rgba(18,16,14,.56),rgba(18,16,14,.2)),url('./images/greeting-${id}.jpg?v=${ASSET_VER}') center/cover no-repeat`;

  wrap.innerHTML = `
    <div class="gr-box">
      <button type="button" class="gr-x" id="grCompX" aria-label="닫기">×</button>
      <h3 class="gr-title">💌 인사카드 보내기</h3>
      <p class="gr-sub">한지 수채 그림 위에 마음을 담아 보내세요. 카톡 링크를 누르면 그림이 살아나며 편지가 펼쳐집니다.</p>
      <div class="gr-themes" id="grThemeGrid">
        ${THEME_LIST.map(id => `<button type="button" class="gr-tbtn${id === selectedTheme ? ' is-on' : ''}" data-theme="${id}">${themeIcon(id)}<span>${THEMES[id].short}</span></button>`).join('')}
      </div>
      <div class="gr-comp-preview" id="grCompPreview" style="${bannerStyle(selectedTheme)}">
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
        <p id="grShareHint"><b>카드가 준비됐어요!</b> 카카오톡이나 문자로 보내 보세요.</p>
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
      prevBox.setAttribute('style', bannerStyle(selectedTheme));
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
    } catch (e) {
      url = `${base}#card=${encodeCardHash(data)}`;
    } finally {
      btn.disabled = false; statusEl.textContent = '';
    }
    shareUrl.value = url;
    shareBox.hidden = false;
  });

  wrap.querySelector('#grCopyBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrl.value);
      statusEl.textContent = '링크를 복사했어요! 카카오톡에 붙여 넣어 보세요.';
    } catch (e) {
      shareUrl.select(); document.execCommand && document.execCommand('copy');
      statusEl.textContent = '링크를 선택해 두었어요. 길게 눌러 복사하세요.';
    }
  });

  wrap.querySelector('#grShareBtn').addEventListener('click', async () => {
    const data = readDraft();
    const th = THEMES[data.theme];
    const title = data.from ? `${data.from}님이 보낸 ${th.badge}` : `마음 쉼터 · ${th.badge}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `${title}\n톡 눌러 인사를 펼쳐 보세요.`, url: shareUrl.value });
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
