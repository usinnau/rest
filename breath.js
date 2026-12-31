/* breath.js — 호흡·오늘의 발원 전용 페이지 (열 때만 불러옵니다)
   약속: mountBreath(panelEl, ctx) -> { open, close, isOpen, refresh, startQuick }
   ctx: toast, breathStore(기록 본채 소유), radio, bell, openTodayNote
   탭을 나가면 일시정지해 이어하기를 남기고, 자연의 소리는 끄지 않습니다. */
const BREATH_CSS = `  .breath-wrap{display:grid;gap:18px;margin-top:6px}
  .breath-card{padding:24px 20px 26px;text-align:center;position:relative;overflow:hidden}
  .breath-top{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:24px}
  .dur-row{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:var(--card-2);border:1px solid var(--line-soft)}
  .dur-row button{padding:7px 18px;border-radius:999px;font-size:13px;color:var(--ink-soft);letter-spacing:.02em}
  .dur-row button[aria-pressed="true"]{background:var(--card);color:var(--ink);box-shadow:var(--shadow);font-weight:500}
  .breath-audio-sel{height:38px;padding:0 26px 0 12px;border-radius:999px;border:1px solid var(--line-soft);background:var(--card-2);color:var(--ink-soft);font-family:inherit;font-size:12.5px;cursor:pointer;appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23888' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center}
  .breath-custom{display:inline-flex;align-items:center;gap:4px;height:38px;padding:0 12px;border-radius:999px;border:1px solid var(--line-soft);background:var(--card-2);color:var(--ink-soft);font-size:12.5px;cursor:pointer}
  .breath-custom[hidden]{display:none}
  .breath-dur-wrap{position:relative;display:inline-block}
  .breath-dur-menu{position:absolute;top:calc(100% + 6px);left:0;min-width:154px;padding:6px;border-radius:14px;background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);z-index:25;display:grid;gap:2px;text-align:left}
  .breath-dur-menu[hidden]{display:none}
  .breath-dur-menu button{padding:8px 12px;border-radius:10px;font-size:13px;color:var(--ink-soft);text-align:left;width:100%}
  .breath-dur-menu button:hover,.breath-dur-menu button[aria-current="true"]{background:var(--sage-soft);color:var(--sage);font-weight:600}
  .breath-dlg{width:100%;max-width:340px;padding:20px 20px 18px;border-radius:18px;background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);text-align:center}
  .breath-dlg h4{margin:0 0 4px;font-family:var(--serif);font-size:15.5px;color:var(--ink)}
  .breath-dlg-val{font-family:var(--mono);font-size:32px;font-weight:700;color:var(--sage);margin:10px 0 12px}
  .breath-dlg-slide{display:flex;align-items:center;gap:10px;margin:0 0 14px}
  .breath-dlg-slide button{width:34px;height:34px;border-radius:50%;border:1px solid var(--line-soft);background:var(--card-2);color:var(--ink);font-size:18px;line-height:1;flex:0 0 auto}
  .breath-dlg-slide input[type="range"]{flex:1;accent-color:var(--sage);height:6px;cursor:pointer}
  .breath-dlg-chips{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:16px}
  .breath-dlg-chips button{padding:5px 11px;border-radius:999px;border:1px solid var(--line-soft);background:var(--card-2);color:var(--ink-soft);font-size:12px}
  .breath-dlg-chips button[aria-pressed="true"]{background:var(--sage-soft);color:var(--sage);border-color:rgba(76,107,83,.4);font-weight:600}
  .breath-dlg-acts{display:flex;gap:8px;justify-content:center}
  .circle-stage{position:relative;height:280px;display:grid;place-items:center;margin:4px 0 6px}
  .halo{position:absolute;width:250px;height:250px;border-radius:50%;background:radial-gradient(circle,rgba(76,107,83,.16),rgba(76,107,83,0) 68%);transition:transform 1s ease}
  .ring{position:absolute;border-radius:50%;border:1px solid var(--line);width:228px;height:228px}
  .ring.r2{width:254px;height:254px;border-style:dashed;opacity:.55}
  .orb{
    position:relative;width:190px;height:190px;border-radius:50%;
    background:radial-gradient(circle at 34% 30%, rgba(255,255,255,.55), rgba(255,255,255,0) 58%), linear-gradient(160deg,#6E8F75,#3F5A47);
    box-shadow:0 18px 40px -18px rgba(63,90,71,.85), inset 0 0 0 1px rgba(255,255,255,.18);
    display:grid;place-items:center;color:#fff;transition:transform 4s cubic-bezier(.4,0,.6,1), box-shadow .6s ease;
    transform:scale(.82);cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none
  }
  .orb:focus{outline:none}
  .orb:focus-visible{outline:2px solid rgba(255,255,255,.55);outline-offset:4px}
  html[data-theme="dark"] .orb{background:radial-gradient(circle at 34% 30%, rgba(255,255,255,.32), rgba(255,255,255,0) 58%), linear-gradient(160deg,#8FAE93,#4E6B55);color:#0F120F}
  .orb .ph{font-family:var(--serif);font-size:23px;letter-spacing:.18em;text-indent:.18em;font-weight:600;opacity:.98}
  .orb .cnt{font-family:var(--mono);font-size:14.5px;letter-spacing:.04em;opacity:.9;margin-top:6px;white-space:nowrap;font-weight:500}
  .breath-cap{font-size:12.5px;color:var(--ink-faint);margin:0 0 18px;min-height:19px}
  .progress{height:3px;border-radius:999px;background:var(--line-soft);overflow:hidden;margin:0 auto 20px;max-width:420px}
  .progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--sage),var(--gold));transition:width .3s linear}
  .ctrl{display:flex;gap:9px;justify-content:center;flex-wrap:wrap}
  .breath-stat{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:20px;font-size:12.5px;color:var(--ink-faint)}
  .breath-stat span{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:var(--card-2);border:1px solid var(--line-soft)}
  .breath-stat b{font-family:var(--mono);color:var(--sage);font-size:13px}
  .breath-aside{margin:0;text-align:center;font-size:12.5px;color:var(--ink-faint);line-height:1.9}
  .breath-wake-row{display:grid;justify-items:center;gap:5px;margin:2px 0 14px}
  .breath-wake-row .chk{padding:8px 12px;border-radius:999px;background:var(--card-2);border:1px solid var(--line-soft);font-size:13px}
  .breath-wake-note{margin:0;color:var(--ink-faint);font-size:11.5px;line-height:1.55}
  .pray-card{border-radius:var(--radius);border:1px solid var(--line-soft);background:var(--card);box-shadow:var(--shadow);overflow:hidden}
  .pray-head{display:flex;align-items:center;gap:9px;width:100%;padding:13px 15px;text-align:left;color:var(--ink);font-family:var(--serif);font-size:14.5px;font-weight:600;letter-spacing:.01em;line-height:1.35;white-space:nowrap}
  .pray-head .pray-ico{width:20px;height:20px;flex:0 0 auto;color:var(--gold)}
  .pray-head .pray-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
  .pray-head .pray-sub{font-family:var(--sans);font-weight:400;font-size:11.5px;color:var(--ink-faint);letter-spacing:0}
  .pray-head .chev{width:16px;height:16px;flex:0 0 auto;color:var(--ink-faint);transition:transform .22s ease}
  .pray-card.open .pray-head .chev{transform:rotate(180deg)}
  .pray-body{padding:0 15px 16px;border-top:1px solid var(--line-soft)}
  .pray-body[hidden]{display:none}
  .pray-bar{display:flex;align-items:center;gap:6px;margin:11px 0}
  .pray-tabs{display:inline-flex;gap:3px;padding:3px;border-radius:999px;background:var(--card-2);border:1px solid var(--line-soft);min-width:0;flex:0 1 auto}
  .pray-tabs button{padding:6px 11px;border-radius:999px;font-size:12px;color:var(--ink-soft);white-space:nowrap;line-height:1.3;letter-spacing:.01em}
  .pray-tabs button[aria-selected="true"]{background:var(--card);color:var(--ink);font-weight:600;box-shadow:var(--shadow)}
  .pray-listen{margin-left:auto;display:inline-flex;align-items:center;gap:4px;padding:6px 11px;border-radius:999px;border:1px solid var(--line-soft);background:var(--card-2);color:var(--ink-soft);font-size:12px;white-space:nowrap;flex:0 0 auto;line-height:1.3}
  .pray-listen svg{width:14px;height:14px;flex:0 0 auto}
  .pray-listen.playing{color:var(--sage);border-color:rgba(76,107,83,.42);background:var(--sage-soft);font-weight:600}
  html[data-theme="dark"] .pray-listen.playing{color:var(--sage)}
  .pray-text{font-family:var(--serif);font-size:14.5px;line-height:1.95;color:var(--ink);letter-spacing:.005em}
  .pray-text .pray-lead{margin:0 0 8px;font-family:var(--sans);font-size:12px;color:var(--ink-faint);letter-spacing:.01em}
  .pray-text ol{margin:0;padding-left:1.4em;display:grid;gap:8px}
  .pray-text ol li{padding-left:2px}
  .pray-text ol li::marker{font-family:var(--mono);font-size:12.5px;color:var(--gold)}
  .pray-text p{margin:0 0 10px}
  .pray-text p:last-child{margin-bottom:0}
  @media (max-width:380px){
    .circle-stage{height:256px}
    .orb{width:172px;height:172px}
  }
  @media (max-width:360px){
    .breath-stat{flex-wrap:nowrap;gap:6px;font-size:11.5px}
    .breath-stat span{padding:5px 8px;gap:4px;white-space:nowrap}
    .breath-dlg-chips{flex-wrap:nowrap;gap:4px}
    .breath-dlg-chips button{padding:6px 8px;font-size:11.5px;white-space:nowrap;min-height:34px}
  }
  @media (max-width:345px){
    .breath-stat{font-size:11px}
    .breath-stat span{padding:5px 7px}
    .breath-dlg-chips button{padding:6px 7px;font-size:11px}
  }
`;
const BREATH_HTML = `    <div class="breath-wrap">
      <div class="card breath-card">
        <div class="breath-top">
          <div class="breath-dur-wrap">
            <button type="button" id="breathDurBtn" class="breath-audio-sel" aria-haspopup="true" aria-expanded="false">1분 호흡하기</button>
            <div class="breath-dur-menu" id="breathDurMenu" role="menu" hidden>
              <button type="button" role="menuitem" data-val="60" aria-current="true">1분 호흡하기</button>
              <button type="button" role="menuitem" data-val="180">3분 호흡하기</button>
              <button type="button" role="menuitem" data-val="custom" id="breathDurOptCustom">내 설정</button>
            </div>
          </div>
          <select id="breathAudioMode" class="breath-audio-sel" aria-label="호흡 중 소리 설정">
            <option value="stop">라디오 멈춤</option>
            <option value="meditation">명상음악</option>
            <option value="nature">자연의 소리</option>
            <option value="keep">라디오 유지</option>
          </select>
        </div>
        <div class="circle-stage">
          <div class="halo" id="halo"></div>
          <div class="ring"></div>
          <div class="ring r2"></div>
          <div class="orb" id="orb" role="button" tabindex="0" aria-label="호흡 시작 또는 일시정지">
            <div style="text-align:center">
              <div class="ph" id="orbPhase">준비</div>
              <div class="cnt" id="orbCount">4초 · 2초 · 6초</div>
            </div>
          </div>
        </div>
        <p class="breath-cap" id="breathCap" aria-live="polite">버튼을 누르면 들숨 4초 · 멈춤 2초 · 날숨 6초로 안내합니다.</p>
        <div class="progress"><i id="progressBar"></i></div>
        <div class="ctrl">
          <button class="btn primary unified" id="breathStart" type="button">호흡 시작</button>
          <button class="btn ghost unified" id="breathReset" type="button">다시</button>
        </div>
        <div class="breath-stat">
          <span>오늘 내 호흡 <b id="myBreath">0</b>회</span>
          <span>오늘 함께 <b id="allBreath">–</b>회</span>
        </div>
      </div>

      <!-- 오늘의 발원 : 달라이라마 매일 기도문 2편 -->
      <div class="pray-card" id="prayCard">
        <button type="button" class="pray-head" id="prayToggle" aria-expanded="false" aria-controls="prayBody">
          <svg class="pray-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5c-4.1 0-7.5-2.3-8.6-5.6 2.6.1 5 1.1 6.8 2.9"/><path d="M12 20.5c4.1 0 7.5-2.3 8.6-5.6-2.6.1-5 1.1-6.8 2.9"/><path d="M12 20.5c-2.1-1.8-3.4-4.2-3.4-6.9 0-1.9.8-3.8 2.1-5.5.5 1.2.9 2.1 1.3 3.1.4-1 .8-1.9 1.3-3.1 1.3 1.7 2.1 3.6 2.1 5.5 0 2.7-1.3 5.1-3.4 6.9z"/></svg>
          <span class="pray-t">오늘의 발원 <span class="pray-sub">· 달라이라마 매일 기도문 2편</span></span>
          <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </button>
        <div class="pray-body" id="prayBody" hidden>
          <div class="pray-bar">
            <div class="pray-tabs" role="tablist" aria-label="기도문 고르기">
              <button type="button" role="tab" data-pray="lojong" aria-selected="true">수심팔훈 (여덟 게송)</button>
              <button type="button" role="tab" data-pray="bodhi" aria-selected="false">보리심 발원문</button>
            </div>
            <button type="button" class="pray-listen" id="prayListen" aria-pressed="false" aria-label="기도문 듣기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z"/><path d="M15.5 9a4.2 4.2 0 010 6"/><path d="M18 6.5a7.5 7.5 0 010 11"/></svg><span id="prayListenTxt">듣기</span></button>
          </div>
          <div class="pray-text" id="prayText" role="tabpanel"></div>
        </div>
      </div>

      <p class="breath-aside">숨을 고른 뒤 마음에 남은 한 줄은 <button type="button" class="textlink" id="goWrite">‘달력’ 탭</button>에서 적어 두실 수 있습니다.</p>
    </div>
`;
const BREATH_MODAL_HTML = `<div class="breath-modal" id="breathModal" role="dialog" aria-modal="true" aria-label="호흡 시간 내 설정" hidden>
  <div class="breath-dlg">
    <h4>호흡 시간 정하기</h4>
    <div class="breath-dlg-val" id="breathDlgVal">5분</div>
    <div class="breath-dlg-slide">
      <button type="button" id="breathDlgMinus" aria-label="1분 줄이기">−</button>
      <input type="range" id="breathDlgRange" min="5" max="60" step="1" value="5" aria-label="5분에서 60분 사이 고르기">
      <button type="button" id="breathDlgPlus" aria-label="1분 늘리기">+</button>
    </div>
    <div class="breath-dlg-chips" id="breathDlgChips">
      <button type="button" data-m="5">5분</button>
      <button type="button" data-m="10">10분</button>
      <button type="button" data-m="15">15분</button>
      <button type="button" data-m="20">20분</button>
      <button type="button" data-m="30">30분</button>
    </div>
    <div class="breath-wake-row">
      <label class="chk"><input type="checkbox" id="breathScreenOffCheck" checked><span>화면 꺼짐</span></label>
      <p class="breath-wake-note">화면이 꺼지지 않길 원하시면 체크를 꺼 주세요.</p>
    </div>
    <div class="breath-dlg-acts">
      <button type="button" class="btn ghost unified" id="breathDlgCancel">닫기</button>
      <button type="button" class="btn primary unified" id="breathDlgOk">확인</button>
    </div>
  </div>
</div>
`;

export function mountBreath(panelEl, ctx){
  if (!document.getElementById('breath-page-style')){
    const st = document.createElement('style');
    st.id = 'breath-page-style';
    st.textContent = BREATH_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = BREATH_HTML;
  if (!document.getElementById('breathModal')){
    const wrap = document.createElement('div');
    wrap.innerHTML = BREATH_MODAL_HTML;
    document.body.appendChild(wrap.firstElementChild);
  }
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const { toast } = ctx;
  let breathOpen = false;

/* ============================================================
   Panel 2 — 호흡
   ============================================================ */
const PHASES = [
  { name:'들숨', ms:4000, scale:1.24 },
  { name:'멈춤', ms:2000, scale:1.24 },
  { name:'날숨', ms:6000, scale:0.82 }
];
const CYCLE = PHASES.reduce((a,p)=>a+p.ms,0); // 12000

let duration = 60;
let bRun = false, bRaf = null, bPhase = -1;
let bAcc = 0;        // 지금까지 흐른 시간(ms)
let bStartAt = 0;    // 이번 구간을 시작한 시각(Date.now)
const bElapsed = () => bAcc + (bRun ? Date.now() - bStartAt : 0);

function phaseAt(ms){
  let t = ms % CYCLE, i = 0;
  while (t >= PHASES[i].ms) { t -= PHASES[i].ms; i++; }
  return { i, within: t };
}
function paintPhase(i){
  const p = PHASES[i];
  const orb = $('#orb');
  orb.style.transitionDuration = `${p.ms}ms`;
  orb.style.transform = `scale(${p.scale})`;
  $('#halo').style.transform = `scale(${i===0?1.12:(i===1?1.12:0.92)})`;
  $('#orbPhase').textContent = p.name;
}
function paintCountdown(){
  const el = bElapsed();
  const total = duration * 1000;
  const left = Math.max(0, Math.ceil((total - el)/1000));
  $('#orbCount').textContent = bRun ? `${left}초` : '4초 · 2초 · 6초';
  $('#progressBar').style.width = `${Math.min(100, (el/total)*100)}%`;
}
function tick(){
  if (!bRun) return;
  const el = bElapsed();
  const ph = phaseAt(el);
  if (ph.i !== bPhase){ bPhase = ph.i; paintPhase(ph.i); }
  paintCountdown();
  if (el >= duration * 1000){ finishBreath(); return; }
  bRaf = requestAnimationFrame(tick);
}
let breathWakeLock = null;
const BREATH_SCREEN_OFF_LS = 'shimteo.breath.screenOffCustom';
function breathKeepScreenOn(){
  // 1분·3분은 현재처럼 화면이 꺼지지 않게 유지합니다.
  if (typeof breathModeVal !== 'undefined' && breathModeVal !== 'custom') return true;
  // 긴 내 설정은 ‘화면 꺼짐’ 체크가 기본 on이라 Wake Lock을 걸지 않습니다.
  // 방문자가 체크를 끄면 화면이 꺼지지 않게 유지합니다.
  const chk = $('#breathScreenOffCheck');
  return chk ? !chk.checked : false;
}
let breathStartedCh = '';
const BREATH_AUDIO_LS = 'shimteo.breath.audio';
const breathAudioSel = $('#breathAudioMode');
if (breathAudioSel){
  try {
    const savedMode = localStorage.getItem(BREATH_AUDIO_LS);
    if (savedMode === 'keep' || savedMode === 'stop' || savedMode === 'meditation' || savedMode === 'nature') breathAudioSel.value = savedMode;
  } catch(e){}
  breathAudioSel.addEventListener('change', ()=>{
    try { localStorage.setItem(BREATH_AUDIO_LS, breathAudioSel.value); } catch(e){}
  });
}
function applyBreathAudioStart(){
  const mode = breathAudioSel ? breathAudioSel.value : 'stop';
  const prevStarted = breathStartedCh;
  breathStartedCh = '';
  if (mode === 'stop'){
    if (ctx.radio.getCurrentName()) ctx.radio.stopKeep();
  } else if (mode === 'meditation' || mode === 'nature'){
    const targetName = mode === 'meditation' ? '명상 음악' : '자연의 소리';
    const ch = ctx.radio.hasChannel(targetName);
    if (ch && ctx.radio.getCurrentName() === targetName){
      breathStartedCh = prevStarted === targetName ? targetName : '';   // 이미 같은 소리가 재생 중이면 끊거나 다시 로드하지 않습니다
    } else if (ch){
      breathStartedCh = targetName;
      ctx.radio.startByName(targetName);
    }
  }
}
function applyBreathAudioStop(){
  if (breathStartedCh){
    const started = breathStartedCh;
    breathStartedCh = '';
    if (ctx.radio.getCurrentName() === started) ctx.radio.stopKeep();
  }
}
async function keepScreenOn(){
  try {
    if ('wakeLock' in navigator && !breathWakeLock) {
      breathWakeLock = await navigator.wakeLock.request('screen');
      breathWakeLock.addEventListener('release', ()=>{ breathWakeLock = null; });
    }
  } catch(e){}
}
function releaseScreenLock(){
  try { if (breathWakeLock) { breathWakeLock.release(); breathWakeLock = null; } } catch(e){}
}
const BREATH_CAPS = [
  '어깨의 힘을 빼고, 들이쉬는 숨에 마음을 두세요.',
  '미간을 부드럽게 풀고, 지금 이 한 숨만 느껴 보세요.',
  '지나간 생각은 잠시 내려두고, 숨이 나가는 자리로 돌아오세요.',
  '서두를 것 없습니다. 내쉬는 숨마다 마음의 짐도 함께 놓아 보세요.',
  '고요히, 들어오고 나가는 숨을 있는 그대로 지켜보세요.'
];
const BREATH_START_CAP = BREATH_CAPS[Math.floor(Math.random() * BREATH_CAPS.length)];
function startBreath(){
  if (bRun) { pauseBreath(); return; }
  if (bElapsed() >= duration * 1000) { bAcc = 0; }
  if (bAcc === 0){
    ctx.bell.play();
    if (navigator.vibrate) { try { navigator.vibrate(140); } catch(e){} }
  }
  bRun = true; bStartAt = Date.now(); bPhase = -1;
  if (breathKeepScreenOn()) keepScreenOn(); else releaseScreenLock();
  applyBreathAudioStart();
  $('#breathStart').textContent = '잠시 멈춤';
  $('#breathCap').textContent = BREATH_START_CAP;
  bRaf = requestAnimationFrame(tick);
}
function pauseBreath(opts){
  if (bRun) bAcc = bElapsed();
  bRun = false; if (bRaf) cancelAnimationFrame(bRaf); bRaf = null;
  releaseScreenLock();
  $('#breathStart').textContent = bAcc > 0 ? '이어서 하기' : '호흡 시작';
  $('#breathCap').textContent = '잠시 멈췄습니다. 준비되면 이어서 하세요.';
}
function resetBreath(opts){
  bRun = false; if (bRaf) cancelAnimationFrame(bRaf); bRaf = null;
  releaseScreenLock();
  if (!(opts && opts.keepAudio)) applyBreathAudioStop();
  bAcc = 0; bPhase = -1; bStartAt = 0;
  $('#breathStart').textContent = '호흡 시작';
  $('#progressBar').style.width = '0';
  $('#orb').style.transitionDuration = '600ms';
  $('#orb').style.transform = 'scale(0.82)';
  $('#orbPhase').textContent = '준비';
  $('#orbCount').textContent = '4초 · 2초 · 6초';
  $('#halo').style.transform = 'scale(1)';
  $('#breathCap').textContent = '버튼을 누르면 들숨 4초 · 멈춤 2초 · 날숨 6초로 안내합니다.';
  paintCountdown();
}
function finishBreath(){
  bRun = false; if (bRaf) cancelAnimationFrame(bRaf); bRaf = null;
  bAcc = 0;
  ctx.bell.play();
  const n = ctx.breathStore.complete();
  renderBreathStats();
  resetBreath({ keepAudio: true });
  const mins = Math.round(duration/60);
  $('#breathCap').textContent = `${mins}분 호흡을 마치셨습니다. 오늘 ${n}번째 숨이었습니다. 다시 시작해도 좋아요.`;
  toast(`숨을 고르셨습니다 · 오늘 ${n}회 🪷`);
  if (navigator.vibrate) { try { navigator.vibrate([220, 80, 260]); } catch(e){} }
}
const BREATH_DUR_LS = 'shimteo.breath.dur';
const BREATH_MIN_LS = 'shimteo.breath.customMin';
const breathDurBtn = $('#breathDurBtn');
const breathDurMenu = $('#breathDurMenu');
const breathDurOptCustom = $('#breathDurOptCustom');
const breathModal = $('#breathModal');
const breathDlgVal = $('#breathDlgVal');
const breathDlgRange = $('#breathDlgRange');
let breathCustomMinVal = 5;
let breathModeVal = '60';
function clampBreathMin(v){
  const n = Math.round(Number(v) || 5);
  return Math.max(5, Math.min(60, n));
}
function paintBreathDurUI(){
  if (breathDurOptCustom) breathDurOptCustom.textContent = `내 설정 (${breathCustomMinVal}분)`;
  if (breathDurBtn){
    breathDurBtn.textContent = breathModeVal === 'custom'
      ? `내 설정 (${breathCustomMinVal}분)`
      : (breathModeVal === '180' ? '3분 호흡하기' : '1분 호흡하기');
  }
  if (breathDurMenu){
    $$('#breathDurMenu button').forEach(b => b.setAttribute('aria-current', b.dataset.val === breathModeVal ? 'true' : 'false'));
  }
}
function closeBreathDurMenu(){
  if (breathDurMenu) breathDurMenu.hidden = true;
  if (breathDurBtn) breathDurBtn.setAttribute('aria-expanded', 'false');
}
function paintBreathDlg(m){
  const v = clampBreathMin(m);
  if (breathDlgVal) breathDlgVal.textContent = `${v}분`;
  if (breathDlgRange) breathDlgRange.value = String(v);
  $$('#breathDlgChips button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.m) === v)));
}
function openBreathModal(){
  if (!breathModal) return;
  const screenOffChk = $('#breathScreenOffCheck');
  if (screenOffChk){ try { screenOffChk.checked = localStorage.getItem(BREATH_SCREEN_OFF_LS) !== '0'; } catch(e){ screenOffChk.checked = true; } }
  paintBreathDlg(breathCustomMinVal);
  breathModal.hidden = false;
}
function closeBreathModal(){
  if (breathModal) breathModal.hidden = true;
}
try {
  const savedMin = localStorage.getItem(BREATH_MIN_LS);
  if (savedMin) breathCustomMinVal = clampBreathMin(savedMin);
  const savedMode = localStorage.getItem(BREATH_DUR_LS);
  if (savedMode === 'custom'){
    breathModeVal = 'custom';
    duration = breathCustomMinVal * 60;
  } else if (savedMode === '180' || savedMode === '60'){
    breathModeVal = savedMode;
    duration = Number(savedMode);
  }
} catch(e){}
paintBreathDurUI();
if (breathDurBtn && breathDurMenu){
  breathDurBtn.addEventListener('click', e => {
    e.stopPropagation();
    const next = breathDurMenu.hidden;
    breathDurMenu.hidden = !next;
    breathDurBtn.setAttribute('aria-expanded', String(next));
  });
  $$('#breathDurMenu button').forEach(b => b.addEventListener('click', () => {
    closeBreathDurMenu();
    if (b.dataset.val === 'custom') openBreathModal();
    else setDuration(Number(b.dataset.val));
  }));
  document.addEventListener('click', e => {
    if (!breathDurMenu.hidden && !breathDurMenu.contains(e.target) && e.target !== breathDurBtn) closeBreathDurMenu();
  });
}
if (breathDlgRange) breathDlgRange.addEventListener('input', ()=> paintBreathDlg(breathDlgRange.value));
if ($('#breathDlgMinus')) $('#breathDlgMinus').addEventListener('click', ()=> paintBreathDlg(Number(breathDlgRange.value) - 1));
if ($('#breathDlgPlus')) $('#breathDlgPlus').addEventListener('click', ()=> paintBreathDlg(Number(breathDlgRange.value) + 1));
$$('#breathDlgChips button').forEach(b => b.addEventListener('click', ()=> paintBreathDlg(b.dataset.m)));
if ($('#breathDlgCancel')) $('#breathDlgCancel').addEventListener('click', closeBreathModal);
if (breathModal) breathModal.addEventListener('click', e => { if (e.target === breathModal) closeBreathModal(); });
if ($('#breathDlgOk')) $('#breathDlgOk').addEventListener('click', ()=>{
  breathCustomMinVal = clampBreathMin(breathDlgRange.value);
  breathModeVal = 'custom';
  paintBreathDurUI();
  try { localStorage.setItem(BREATH_DUR_LS, 'custom'); localStorage.setItem(BREATH_MIN_LS, String(breathCustomMinVal)); localStorage.setItem(BREATH_SCREEN_OFF_LS, $('#breathScreenOffCheck')?.checked ? '1' : '0'); } catch(e){}
  duration = breathCustomMinVal * 60;
  closeBreathModal();
  resetBreath();
});
function setDuration(sec){
  releaseScreenLock(); // 시간을 바꾸는 동안 잠시 풀고, 1분·3분 시작 시 다시 화면 유지
  duration = sec === 180 ? 180 : 60;
  breathModeVal = String(duration);
  paintBreathDurUI();
  try { localStorage.setItem(BREATH_DUR_LS, breathModeVal); } catch(e){}
  resetBreath();
}
$('#breathStart').addEventListener('click', ()=>{ ctx.bell.warm(); startBreath(); });
$('#orb').addEventListener('click', ()=>{ ctx.bell.warm(); startBreath(); });
$('#orb').addEventListener('keydown', e=>{ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); ctx.bell.warm(); startBreath(); }});
$('#breathReset').addEventListener('click', ()=>resetBreath({ keepAudio: true }));   // ‘다시’를 눌러도 자연의 소리는 끊기지 않고 계속 재생됩니다
// 다른 앱으로 넘어가거나 화면을 끄면 호흡을 잠시 멈춥니다
document.addEventListener('visibilitychange', ()=>{
  if (document.hidden && bRun) pauseBreath();
  else if (!document.hidden && bRun && breathKeepScreenOn()) keepScreenOn();
});
function renderBreathStats(){
  $('#myBreath').textContent = ctx.breathStore.getCount();
  const all = ctx.breathStore.getAllCount();
  const ab = $('#allBreath');
  if (ab && typeof all === 'number') ab.textContent = all.toLocaleString('ko-KR');
}

/* ============================================================
   호흡 탭 : 오늘의 발원 — 달라이라마 매일 기도문 2편
   ============================================================ */
/* 고전 원전(퍼블릭 도메인)을 바탕으로 마음 쉼터가 직접 옮긴 자체 한글본
   · 수심팔훈: 랑리 탕파(11세기) 『마음 닦는 여덟 게송』
   · 보리심 발원문: 전통 귀의·보리심 발원 및 산티데바(8세기) 발원 게송 */
const PRAY_TEXTS = {
  lojong: {
    title: '수심팔훈 (마음 닦는 여덟 게송)',
    source: '랑리 탕파(11세기) 원전 기준 · 마음 쉼터 자체 옮김',
    verses: [
      '숨 쉬는 모든 생명이 더없이 높은 뜻을 이루는 데 소원 구슬보다 더 귀한 벗임을 깨달아, 언제나 그들을 소중히 품게 하소서.',
      '누구와 함께 자리하더라도 스스로를 가장 낮은 자리에 두고, 마음 깊은 곳에서부터 남을 귀하게 받들게 하소서.',
      '매 순간 마음을 살펴 나와 남을 해치려는 번뇌가 고개를 드는 즉시, 물러서지 않고 바로 알아차려 가라앉히게 하소서.',
      '모진 성정과 깊은 허물에 시달리는 이를 만날 때마다, 귀한 보물을 찾은 듯 깊이 아끼고 연민하게 하소서.',
      '남이 시샘하여 나를 헐뜯고 부당하게 나무랄지라도, 짐을 기꺼이 내 몫으로 지고 이김을 그에게 돌리게 하소서.',
      '마음을 다해 돕고 믿었던 이가 도리어 내게 큰 상처를 안기더라도, 그를 내 마음을 깨우는 귀한 스승으로 보게 하소서.',
      '드러내거나 감추거나 모든 이로움과 평안을 이웃에게 건네고, 그들의 고단함과 아픔은 조용히 내 안으로 거두게 하소서.',
      '이 모든 수행이 세상의 여덟 가지 바람에 흔들리지 않게 하시고, 모든 일이 환상임을 보아 집착에서 풀려나게 하소서.'
    ]
  },
  bodhi: {
    title: '보리심 발원문 (깨달음을 향한 다짐)',
    source: '전통 귀의·보리심 발원(산티데바 8세기 게송 포함) · 마음 쉼터 자체 옮김',
    paras: [
      '온전한 깨달음에 닿는 그날까지 부처님과 가르침과 맑은 공동체에 기대어 살아가며, 나눔과 자비의 공덕으로 모든 이가 괴로움에서 풀려나기를 발원합니다.',
      '지혜와 자비의 빛 아래 오늘 이 자리에서 모든 생명의 이익을 위하여 맑고 큰 보리심을 일으켜 세우겠습니다.',
      '저 하늘이 머무는 동안, 숨 쉬는 생명들이 있는 동안, 저 또한 이 자리에 남아 세상의 아픔을 덜어 가는 사람이 되겠습니다.'
    ]
  }
};
let prayTab = 'lojong';
let praySpeaking = false;
function prayPaint(){
  const box = $('#prayText'); if (!box) return;
  const t = PRAY_TEXTS[prayTab] || PRAY_TEXTS.lojong;
  box.textContent = '';
  const lead = document.createElement('p'); lead.className = 'pray-lead'; lead.textContent = t.title; box.appendChild(lead);
  if (t.source){ const src = document.createElement('p'); src.style.cssText = 'margin:2px 0 10px;font-size:11px;line-height:1.4;opacity:.62'; src.textContent = t.source; box.appendChild(src); }
  if (t.verses){
    const ol = document.createElement('ol');
    t.verses.forEach(v => { const li = document.createElement('li'); li.textContent = v; ol.appendChild(li); });
    box.appendChild(ol);
  } else {
    t.paras.forEach(v => { const p = document.createElement('p'); p.textContent = v; box.appendChild(p); });
  }
  $$('#prayBody .pray-tabs [role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.pray === prayTab)));
}
function prayStopListen(){
  const b = $('#prayListen'); if (!b) return;
  const was = praySpeaking;
  praySpeaking = false;
  if (was){ try { window.speechSynthesis.cancel(); } catch(e){} }
  b.classList.remove('playing'); b.setAttribute('aria-pressed','false');
  const tx = $('#prayListenTxt'); if (tx) tx.textContent = '듣기';
}
function prayToggleListen(){
  const has = (('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window));
  if (!has){ toast('이 브라우저에서는 듣기를 지원하지 않습니다'); return; }
  const b = $('#prayListen'); if (!b) return;
  if (praySpeaking){ prayStopListen(); return; }
  const t = PRAY_TEXTS[prayTab] || PRAY_TEXTS.lojong;
  const body = t.verses ? t.verses.join(' ') : t.paras.join(' ');
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.title + '. ' + body);
    u.lang = 'ko-KR'; u.rate = 0.92; u.pitch = 1;
    const done = ()=>{ praySpeaking = false; b.classList.remove('playing'); b.setAttribute('aria-pressed','false'); const tx = $('#prayListenTxt'); if (tx) tx.textContent = '듣기'; };
    u.onend = done; u.onerror = done;
    praySpeaking = true;
    b.classList.add('playing'); b.setAttribute('aria-pressed','true');
    const tx = $('#prayListenTxt'); if (tx) tx.textContent = '중지';
    try { document.dispatchEvent(new CustomEvent('shimteo-tts-start')); } catch(e){}
    window.speechSynthesis.speak(u);
  } catch(e){
    praySpeaking = false; b.classList.remove('playing'); b.setAttribute('aria-pressed','false');
    const tx = $('#prayListenTxt'); if (tx) tx.textContent = '듣기';
    toast('듣기를 시작하지 못했습니다');
  }
}
(function(){
  const card = $('#prayCard'); if (!card) return;
  const body = $('#prayBody'), toggle = $('#prayToggle');
  prayPaint();
  toggle.addEventListener('click', ()=>{
    const open = body.hidden;
    body.hidden = !open;
    card.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) prayStopListen();
  });
  $$('#prayBody .pray-tabs [role="tab"]').forEach(b => b.addEventListener('click', ()=>{
    if (prayTab === b.dataset.pray) return;
    prayTab = b.dataset.pray;
    if (praySpeaking) prayStopListen();
    prayPaint();
  }));
  $('#prayListen').addEventListener('click', prayToggleListen);
})();

  const goWriteBtn = $('#goWrite');
  if (goWriteBtn) goWriteBtn.addEventListener('click', () => ctx.openTodayNote());
  return {
    open(){
      breathOpen = true;
      renderBreathStats();
    },
    close(){
      breathOpen = false;
      if (bRun) pauseBreath({ keepAudio: true });
      prayStopListen();
      closeBreathDurMenu();
      closeBreathModal();
    },
    isOpen(){ return breathOpen; },
    refresh(){ renderBreathStats(); },
    startQuick(sec){
      setDuration(sec);
      setTimeout(() => { if (!bRun) startBreath(); }, 420);
      toast((sec / 60) + '분 호흡을 시작합니다');
    }
  };
}
