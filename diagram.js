/* ============================================================
   살아있는 연꽃 다이어그램 — 전용 페이지 모듈 (diagram.js)
   · index.html이 버튼을 누를 때만 동적 import('./diagram.js?v=...') 함 (평소 0KB)
   · 인라인 SVG만 사용 (외부 라이브러리·이미지 0KB)
   · 보기 전용 — 아무것도 저장하지 않음 (저장소·요청·전송 없음)
   · 2026-12-26: 누르면 스프링으로 탱글하게 가운데로 오는 꽃잎 별자리
     (감쇠 스프링 꽃잎 자리·젤리 스쿼시, 연못 물결, 꽃잎 배치, 흐르는 점선,
      흔적 칩, 밤 사찰 다크 팔레트)
   · 2026-12-26 저녁: 손가락 핀치·끌기·휠 확대를 없애고 큰 연못 원은
     viewBox 0 0 400 400에 고정 (연못은 가만히, 꽃잎 원들만 탱글하게 움직임)
   · 2026-12-26 데이터 분리: 노드 64개(법 + 63)·연못 배치는
     diagram-data.json, 니까야 각주 연결은 diagram-links.json 에서 첫 열기 때
     한 번만 읽어 메모리에 둔다(localStorage 저장 없음). 이 파일은 그리는 일만 한다
   · 2026-12-26 저녁: 연못에는 '법'(dhamma) 원 하나만 고요히 떠 있고, 누르면
     사성제·12연기·37조도품·삼학·삼법인 다섯 기둥이 꽃잎처럼 펼쳐진다.
     원 크기는 데이터의 count + 자손 수에서 자동 비례(sqrt 곡선), 법 원에는
     그 아래 가르침 총수(자손 수)를 늘 표시한다. 설명 카드 제목 옆에는 전통
     한자 용어(term, 예: 바른 말 · 정어(正語))를 붙인다
   · 2026-12-26 밤: 상단 '돌아가기·다이어그램 제목' 줄을 빼고 연못·검색을 바로 맨 위에 둔다
     (닫기는 Escape·하단 메뉴로, onClose는 그대로)
   · 2026-12-26 밤: '법'을 보고 누르지 않은 채 다시 오면(새로고침·재방문) '법'의
     2차(일곱 기둥: 사성제·12연기·37조도품·삼학·삼법인·12처·18계)를 저절로 펼쳐
     보여 주는 기기 전용 표시(localStorage 작은 표시만, 서버 전송 없음),
     그리고 열 때마다 원 글씨를 제목 또는 한자 용어(정어(正語)·도제(道諦)·팔정도(八正道)…)로
     무작위로 바꿔 보여 준다(법은 늘 '법')
   · 2026-12-26 저녁: 원을 눌러 본 탐험가가 다시 오면 — 지난 방문에 눌렀으면 한 번 봐주기로
     마지막에 보던 원(dg_last_node)을 그대로 이어 열고, 누르지 않고 나갔거나 그대로 두었으면
     '법' 아닌 가르침 하나를 무작위로 펼쳐 보여 준다(localStorage dg_dhamma_state·dg_moved_in_last_visit·dg_last_node)
   · 2026-12-26 저녁: 아직 노드에 매이지 않은 니까야 각주 낱말
     (diagram-seeds.json, 씨앗 대기함)을 연못 바깥 둘레(r 187~194)에 작고 고요한
     살아 있는 씨앗 점(최대 60개)으로 띄운다 — 천천히 숨 쉬듯 흔들릴 뿐 누를 수 없고,
     파일이 없거나 실패해도 조용히 건너뛴다
   ============================================================ */
const NS = 'http://www.w3.org/2000/svg';
const C = 200, POND_R = 186;
/* 원 크기 자동 비례 — 연못 한가운데 우뚝 선 꼭대기(법)는 R_ROOT,
   나머지 꽃잎은 데이터에서 계산한 무게의 제곱근 곡선으로 R_MIN~R_MAX */
const R_MIN = 21, R_MAX = 42, R_ROOT = 46; const POND_LIMIT = 182;

/* 감쇠 스프링 상수 (k: 되돌리는 힘, c: 감쇠) — 큰 연못 원은 늘 0 0 400 400 고정,
   카메라 확대·이동 없이 원들의 자리와 크기만 탱글하게 움직인다 */
const SPR = {
  posK: 105, posC: 12,      /* 원의 자리 — 탱글하게 한 번 넘침 */
  scK: 190, scC: 17,        /* 선택된 원의 크기 */
  jK: 330, jC: 11           /* 젤리 — 누를 때 찌그러졌다가 통통 */
};

/* 데이터 파일 주소의 ?v= — PAGE_VERS.diagram 과 함께 올린다 */
const DATA_V = 'v261227-0852a';

/* '법' 2차 펼침·탐험가 되돌아옴 기억 — 이 기기의 localStorage에만 남는 작은 표시(서버 전송 없음).
   · dg_dhamma_state
       null    : 처음 → 고요한 연못의 '법' 하나를 보여 주고 'seen'으로 적는다
       'seen'  : '법'을 누르지 않은 채 다시 오면(새로고침·재방문) '법'의 2차(일곱 기둥)를 저절로 펼친다
       'tapped': 원을 한 번이라도 누른 탐험가 — 아래 두 표시로 다음 첫 화면을 고른다
   · dg_moved_in_last_visit ('1'/'0')
       이번 방문에 원을 눌렀거나 검색으로 골랐으면 '1'. 다음 방문에 '1'이면 한 번 봐주기로
       마지막에 보던 원(dg_last_node)을 그대로 이어 열고 곧바로 '0'으로 되돌린다. '0'이면
       (누르지 않고 나갔거나 가만히 두었으면) '법'이 아닌 가르침 하나를 무작위로 펼쳐 보여 준다
   · dg_last_node
       마지막으로 머문 원의 id. 무작위로 고를 때 이 원만은 피한다
   저장이 막힌 기기에서는 읽기가 늘 null이라 그냥 연못만 보여 준다(안전) */
const DHAMMA_STATE_KEY = 'dg_dhamma_state';
const DHAMMA_MOVED_KEY = 'dg_moved_in_last_visit';
const DHAMMA_LAST_KEY = 'dg_last_node';
function lsRead(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsWrite(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
function readDhammaState() { return lsRead(DHAMMA_STATE_KEY); }
function writeDhammaState(v) { lsWrite(DHAMMA_STATE_KEY, v); }
function readMovedLast() { return lsRead(DHAMMA_MOVED_KEY) === '1'; }
function writeMovedLast(v) { lsWrite(DHAMMA_MOVED_KEY, v ? '1' : '0'); }
function readLastNode() { return lsRead(DHAMMA_LAST_KEY) || ''; }
function writeLastNode(id) { lsWrite(DHAMMA_LAST_KEY, id || ''); }

/* 데이터·각주 연결은 첫 열기 때 한 번만 내려받아 세션 메모리에 둔다(저장소 저장 없음).
   실패하면 다음 열기 때 다시 시도할 수 있게 약속을 비운다 */
let diagramDataPromise = null;
function loadDiagramData() {
  if (diagramDataPromise) return diagramDataPromise;
  diagramDataPromise = Promise.all([
    fetch('./diagram-data.json?v=' + encodeURIComponent(DATA_V), { cache: 'no-cache' }),
    fetch('./diagram-links.json?v=' + encodeURIComponent(DATA_V), { cache: 'no-cache' }).catch(function () { return null; }),
    fetch('./diagram-seeds.json?v=' + encodeURIComponent(DATA_V), { cache: 'no-cache' }).catch(function () { return null; })
  ]).then(function (rs) {
    const r1 = rs[0], r2 = rs[1], r3 = rs[2];
    if (!r1 || !r1.ok) { diagramDataPromise = null; throw new Error('diagram-data ' + (r1 ? r1.status : 'failed')); }
    const pData = r1.json();
    const pLinks = (r2 && r2.ok) ? r2.json().catch(function () { return null; }) : Promise.resolve(null);
    const pSeeds = (r3 && r3.ok) ? r3.json().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([pData, pLinks, pSeeds]).then(function (out) {
      return { data: out[0], links: out[1] || { nodes: {} }, seeds: out[2] || null };
    }, function (err) { diagramDataPromise = null; throw err; });
  }, function (err) { diagramDataPromise = null; throw err; });
  return diagramDataPromise;
}

const shortTitle = t => { const i = t.indexOf('('); return i > 0 ? t.slice(0, i) : t; };
const wrapTitle = t => {
  const s = shortTitle(t), sp = s.indexOf(' ');
  return sp > 0 ? [s.slice(0, sp), s.slice(sp + 1)] : [s];
};
/* 글자 폭 단위 — 한글·한자 1칸, 숫자·영문 0.58칸 */
const textUnits = s => { let u = 0; for (const ch of s) u += ch.charCodeAt(0) < 128 ? 0.58 : 1; return u; };

/* 별칭 한자 용어 — 데이터 파일(diagram-data.json)은 그대로 두고 여기서만 덧붙인다.
   도(道)는 도제(道諦)라고도, 팔정도(八正道)라고도 부른다 */
const EXTRA_TERMS = { 'truth-path': ['팔정도(八正道)'] };

/* 원 안 글줄 맞춤 — 줄마다 그 높이의 원 현(chord) 안에 들어가는 가장 큰 글씨를 찾는다.
   count(아래 작은 수)가 있으면 줄 밑에 함께 쌓는다. 반환: { lines, fs, ys, dfs, cy } */
function fitLabel(n, lines) {
  const r = n.baseR, L = lines.length, hasCount = n.shownCount > 0;
  const units = lines.map(textUnits);
  const tryFs = fs => {
    const pitch = fs * (hasCount ? 1.04 : 1.06);
    const dfs = hasCount ? Math.max(9.8, Math.min(12.5, fs * 0.82)) : 0;
    let ys = lines.map((_, i) => (i - (L - 1) / 2) * pitch), cy = 0;
    if (hasCount) {
      const top = -((L - 1) * pitch + fs + 0.12 * fs + dfs) / 2;
      ys = lines.map((_, i) => top + fs * 0.5 + i * pitch);
      cy = ys[L - 1] + fs * 0.5 + 0.12 * fs + dfs * 0.5;
      if (Math.abs(top) > r * 0.98 || Math.abs(cy + dfs * 0.5) > r * 0.98) return null;
    }
    for (let i = 0; i < L; i++) {
      const y = ys[i];
      if (Math.abs(y) >= r) return null;
      if (units[i] * fs > 2 * Math.sqrt(Math.max(1, r * r - y * y)) - 2.5) return null;
    }
    return { lines: lines.slice(), fs: fs, ys: ys, dfs: dfs, cy: cy };
  };
  let fs = Math.min(17.5, r * (hasCount ? 0.47 : (L > 1 ? 0.52 : 0.56)));
  for (let i = 0; i < 90; i++) {
    const out = tryFs(fs);
    if (out) return out;
    fs *= 0.97;
  }
  return { lines: lines.slice(), fs: 6, ys: lines.map((_, i) => (i - (L - 1) / 2) * 6 * 1.04), dfs: hasCount ? 9.8 : 0, cy: hasCount ? 6 * 0.66 : 0 };
}
/* '법'(dhamma) 원 전용 — 늘 '법' 하나, 아래 가르침 총수 */
function rootLabel(n) {
  const fs = Math.min(30, n.baseR * 0.60);
  const has = n.shownCount > 0;
  return { lines: [shortTitle(n.title)], fs: fs, ys: [has ? -fs * 0.32 : 0],
    dfs: has ? Math.max(12, Math.min(15.5, fs * 0.56)) : 0, cy: has ? fs * 0.56 : 0 };
}
/* 한자 용어를 원 안 글줄로 — '정어(正語)'는 ['정어','(正語)'] 두 줄.
   두 줄로 글씨가 너무 작아지면(예: '정사유(正思惟)') 한자 꼬리를 반으로 나눠 세 줄,
   그래도 작으면(예: '제행무상(諸行無常)') 한글 낱말도 반으로 나눠 네 줄로 — 가장 큰 글씨가 되는 줄 나눔을 고른다 */
function termLayout(n, term) {
  const m = String(term).match(/^(.+?)\((.+)\)$/);
  if (!m) return fitLabel(n, [term]);
  const base = m[1], han = m[2];
  const cands = [[base, '(' + han + ')']];
  const h = Math.ceil(han.length / 2);
  if (han.length >= 3) cands.push([base, '(' + han.slice(0, h), han.slice(h) + ')']);
  if (base.length >= 4 && han.length >= 3) {
    const b = Math.ceil(base.length / 2);
    cands.push([base.slice(0, b), base.slice(b), '(' + han.slice(0, h), han.slice(h) + ')']);
  }
  let best = null;
  for (let i = 0; i < cands.length; i++) {
    const lay = fitLabel(n, cands[i]);
    if (lay.fs >= 9.6) return lay;
    if (!best || lay.fs > best.fs + 0.05) best = lay;
  }
  return best;
}
/* 이 원에 무작위로 함께 보여 줄 한자 용어 글줄들 — '법'은 늘 '법',
   제목에 이미 같은 한자가 있으면(무명(無明)) 겹쳐 쓰지 않는다 */
function termChoices(n) {
  const out = [], seen = {};
  const add = t => {
    t = String(t || '');
    if (!t || t === n.title || seen[t]) return;
    const han = (t.match(/\(([^)]+)\)/) || [])[1] || '';
    if (han && n.title.indexOf(han) >= 0) return;
    seen[t] = 1;
    const lay = termLayout(n, t);
    if (lay) out.push(lay);
  };
  if (!n.isRoot) { add(n.term); (EXTRA_TERMS[n.id] || []).forEach(add); }
  return out;
}
/* 노드 원 글씨를 맞춤 정보대로 그린다 (줄·크기·count 위치) */
function applyLabel(n, lay) {
  if (!n.txtEl || !lay) return;
  const txt = n.txtEl;
  txt.setAttribute('font-size', lay.fs.toFixed(1));
  while (txt.firstChild) txt.removeChild(txt.firstChild);
  for (let i = 0; i < lay.lines.length; i++) {
    const ts = document.createElementNS(NS, 'tspan');
    ts.setAttribute('x', '0'); ts.setAttribute('y', lay.ys[i].toFixed(1));
    ts.textContent = lay.lines[i];
    txt.appendChild(ts);
  }
  if (n.cntEl && lay.dfs > 0) {
    n.cntEl.setAttribute('font-size', lay.dfs.toFixed(1));
    n.cntEl.setAttribute('y', lay.cy.toFixed(1));
  }
}
/* 설명 카드 제목 — 전통 한자 용어(term)와 별칭 용어를 제목 옆에 붙인다.
   제목에 이미 한자가 있으면(예: '무명(無明)') 겹쳐 쓰지 않고,
   제목 자체가 한글 음독이면(예: '법' → '법(法)') 용어만 보여 준다 */
function cardTitle(n) {
  const t = n.title || '', term = n.term || '';
  let out = t;
  if (term) {
    const han = (term.match(/\(([^)]+)\)/) || [])[1] || '';
    if (/[\u3400-\u9fff]/.test(t)) out = (han && t.indexOf(han) >= 0) ? t : t + ' · ' + term;
    else {
      const cut = term.indexOf('(');
      const base = cut > 0 ? term.slice(0, cut) : term;
      out = base === t ? term : t + ' · ' + term;
    }
  }
  for (const x of (EXTRA_TERMS[n.id] || [])) if (x && x !== term) out += (out ? ' · ' : '') + x;
  return out;
}

const CSS = `
#diagramPanel{
  --dg-pond-a:#F9F4E9;--dg-pond-b:#F2EADA;--dg-pond-c:#E9DFCB;
  --dg-node:#FFFEFC;--dg-node-2:#F7F0E2;--dg-sel:#FFF4DC;--dg-sel-2:#F8E3B6;
  --dg-node-ink:#24211D;--dg-text-halo:#FFFDF9;--dg-node-count:#8A6526;--dg-sel-ink:#2A2010;--dg-sel-count:#8A6526;
  --dg-ink:#24211D;--dg-muted:#5E574E;
  --dg-line:rgba(36,33,29,.16);--dg-pond-line:rgba(120,96,54,.17);--dg-pond-orbit:rgba(120,96,54,.14);--dg-petal-fill:rgba(200,155,75,.04);
  --dg-node-stroke:#5B7C62;--dg-node-stroke-2:rgba(76,107,83,.55);--dg-sel-stroke:#C0913F;
  --dg-link:#B98A3A;--dg-link-parent:#5B7C62;--dg-link-glow:rgba(192,145,63,.20);--dg-link-parent-glow:rgba(76,107,83,.18);
  --dg-count:#B98A3A;--dg-gold-soft:rgba(200,155,75,.16);
  --dg-halo:rgba(214,167,84,.46);--dg-halo-0:rgba(214,167,84,0);
  --dg-ripple:rgba(192,145,63,.55);--dg-ghost:rgba(76,107,83,.22);--dg-star:rgba(192,145,63,.55);
  --dg-seed-a:rgb(200,155,75);--dg-seed-b:rgb(91,124,98);
  --dg-sheet:#F7F1E6;--dg-border:rgba(36,33,29,.13);--dg-btn:#F3EDE2;--dg-trail:#F3EDE2;
  --dg-sheet-shadow:0 8px 24px rgba(36,33,29,.10);--dg-shadow:0 12px 32px rgba(36,33,29,.20);
  forced-color-adjust:none;-webkit-user-select:none;user-select:none;color:var(--dg-ink);
  -webkit-tap-highlight-color:transparent
}
html[data-theme="dark"] #diagramPanel{
  --dg-pond-a:#1c211b;--dg-pond-b:#151814;--dg-pond-c:#0f1210;
  --dg-node:#1e231d;--dg-node-2:#181c17;--dg-sel:#342d1a;--dg-sel-2:#2a2414;
  --dg-node-ink:#f4efe4;--dg-text-halo:#1e231d;--dg-node-count:#e8c273;--dg-sel-ink:#fff4d4;--dg-sel-count:#f5d88f;
  --dg-ink:#f4efe4;--dg-muted:#c2bba9;
  --dg-line:#3a4339;--dg-pond-line:rgba(210,173,104,.11);--dg-pond-orbit:rgba(210,173,104,.10);--dg-petal-fill:rgba(210,173,104,.03);
  --dg-node-stroke:#8fa98f;--dg-node-stroke-2:rgba(143,169,143,.45);--dg-sel-stroke:#d2ad68;
  --dg-link:#d2ad68;--dg-link-parent:#8aa88c;--dg-link-glow:rgba(210,173,104,.22);--dg-link-parent-glow:rgba(143,169,143,.16);
  --dg-count:#d2ad68;--dg-gold-soft:rgba(210,173,104,.14);
  --dg-halo:rgba(210,173,104,.32);--dg-halo-0:rgba(210,173,104,0);
  --dg-ripple:rgba(210,173,104,.46);--dg-ghost:rgba(143,169,143,.24);--dg-star:rgba(210,173,104,.42);
  --dg-seed-a:rgb(210,173,104);--dg-seed-b:rgb(143,169,143);
  --dg-sheet:#1d211c;--dg-border:#3a4339;--dg-btn:#262c25;--dg-trail:#262c25;
  --dg-sheet-shadow:0 10px 28px rgba(0,0,0,.42);--dg-shadow:0 12px 32px rgba(0,0,0,.55)
}
@media (prefers-color-scheme: dark){
  :root:not([data-theme="light"]) #diagramPanel{
    --dg-pond-a:#1c211b;--dg-pond-b:#151814;--dg-pond-c:#0f1210;
    --dg-node:#1e231d;--dg-node-2:#181c17;--dg-sel:#342d1a;--dg-sel-2:#2a2414;
    --dg-node-ink:#f4efe4;--dg-text-halo:#1e231d;--dg-node-count:#e8c273;--dg-sel-ink:#fff4d4;--dg-sel-count:#f5d88f;
    --dg-ink:#f4efe4;--dg-muted:#c2bba9;
    --dg-line:#3a4339;--dg-pond-line:rgba(210,173,104,.11);--dg-pond-orbit:rgba(210,173,104,.10);--dg-petal-fill:rgba(210,173,104,.03);
    --dg-node-stroke:#8fa98f;--dg-node-stroke-2:rgba(143,169,143,.45);--dg-sel-stroke:#d2ad68;
    --dg-link:#d2ad68;--dg-link-parent:#8aa88c;--dg-link-glow:rgba(210,173,104,.22);--dg-link-parent-glow:rgba(143,169,143,.16);
    --dg-count:#d2ad68;--dg-gold-soft:rgba(210,173,104,.14);
    --dg-halo:rgba(210,173,104,.32);--dg-halo-0:rgba(210,173,104,0);
    --dg-ripple:rgba(210,173,104,.46);--dg-ghost:rgba(143,169,143,.24);--dg-star:rgba(210,173,104,.42);
    --dg-seed-a:rgb(210,173,104);--dg-seed-b:rgb(143,169,143);
    --dg-sheet:#1d211c;--dg-border:#3a4339;--dg-btn:#262c25;--dg-trail:#262c25;
    --dg-sheet-shadow:0 10px 28px rgba(0,0,0,.42);--dg-shadow:0 12px 32px rgba(0,0,0,.55)
  }
}
#diagramPanel[hidden]{display:none!important}
/* 삼성 인터넷 강제 다크모드 호환 : 테마에 맞는 색을 이미 쓰고 있으니 브라우저가 색을 뒤집지 않게 한다 */
#diagramPanel{color-scheme:light}
html[data-theme="dark"] #diagramPanel{color-scheme:dark}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) #diagramPanel{color-scheme:dark}}
.dg-svg,.dg-sheet,.dg-node{forced-color-adjust:none}
#diagramPanel .dg-page{width:100%;max-width:560px;margin:0 auto;padding:2px 0 26px;color:var(--dg-ink);text-align:left}
.dg-trail{display:flex;align-items:center;gap:3px;margin:4px 0 0;padding:0 2px;height:34px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;white-space:nowrap}
.dg-trail::-webkit-scrollbar{display:none}
.dg-trail.is-empty{visibility:hidden}
.dg-trail-chip{flex:none;padding:4px 10px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-trail);color:var(--dg-ink);font:inherit;font-size:11.5px;font-weight:600;line-height:1.5;letter-spacing:.01em;cursor:pointer;white-space:nowrap;transition:transform .12s ease,background .15s ease}
.dg-trail-chip:active{transform:scale(.95);background:var(--dg-gold-soft)}
.dg-trail-chip.dg-trail-home{color:var(--dg-count)}
.dg-trail-chip.is-cur{border-color:var(--dg-sel-stroke);background:var(--dg-gold-soft);color:var(--dg-ink);cursor:default}
.dg-trail-sep{flex:none;color:var(--dg-muted);font-size:11px;opacity:.7;padding:0 1px}
.dg-search-row{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;margin:10px 0 0}
.dg-search-box{position:relative;flex:1 1 auto;min-width:0;display:flex;align-items:center}
#dgSearch{flex:1 1 auto;min-width:0;width:100%;height:38px;padding:0 34px 0 13px;border:1px solid var(--dg-border);border-radius:999px;background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:13.5px;line-height:1.35;outline:none;-webkit-appearance:none;appearance:none;caret-color:var(--dg-sel-stroke)}
#dgSearch::placeholder{color:var(--dg-muted);opacity:.9}
#dgSearch:focus{border-color:var(--dg-sel-stroke);box-shadow:0 0 0 2px var(--dg-gold-soft)}
.dg-search-clear{position:absolute;top:50%;right:3px;transform:translateY(-50%);width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:var(--dg-muted);font-size:13px;line-height:1;cursor:pointer;display:grid;place-items:center}
.dg-search-clear[hidden]{display:none!important}
.dg-tools{display:flex;flex-wrap:nowrap;gap:6px;flex:none}
.dg-chip{flex:none;min-width:0;display:inline-flex;align-items:center;justify-content:center;height:38px;padding:0 12px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:12.5px;line-height:1;cursor:pointer;white-space:nowrap;transition:transform .12s ease,background .15s ease}
.dg-chip:active{background:var(--dg-gold-soft);transform:scale(.96)}
.dg-stage{position:relative;width:100%;max-width:460px;margin:14px auto 0;aspect-ratio:1/1;overflow:hidden;border-radius:24px}
.dg-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block;touch-action:pan-y;-webkit-user-drag:none}
.dg-pond-edge{fill:none;stroke:var(--dg-line);stroke-width:1.4;stroke-dasharray:1.5 7;stroke-linecap:round}
.dg-pond-orbit{fill:none;stroke:var(--dg-pond-orbit);stroke-width:1;stroke-dasharray:1 7;stroke-linecap:round}
.dg-petal{fill:none;stroke:var(--dg-pond-line);stroke-width:.8;stroke-linejoin:round}
.dg-petal.is-alt{fill:var(--dg-petal-fill)}
.dg-star{fill:var(--dg-star)}
.dg-seeds{pointer-events:none}
.dg-seed{fill:var(--dg-seed-a)}
.dg-seed.is-sage{fill:var(--dg-seed-b)}
.dg-ghost{fill:var(--dg-ghost);pointer-events:none}
.dg-ripple{fill:none;stroke:var(--dg-ripple);stroke-width:1.8;stroke-linecap:round}
.dg-links{pointer-events:none}
.dg-link,.dg-link-glow{fill:none;stroke-linecap:round}
.dg-link-glow{stroke:var(--dg-link-glow);stroke-width:6}
.dg-link-glow.is-parent{stroke:var(--dg-link-parent-glow)}
.dg-link{stroke:var(--dg-link);stroke-width:1.7;stroke-dasharray:1.5 7;opacity:.88}
.dg-link.is-parent{stroke:var(--dg-link-parent);opacity:.8}
.dg-link.is-child{opacity:.82}
.dg-link.is-link{stroke-width:2;opacity:.96}
.dg-halo-spin{fill:none;stroke:var(--dg-sel-stroke);stroke-width:1.1;stroke-dasharray:2 9;stroke-linecap:round;opacity:.5;transform-box:fill-box;transform-origin:center}
.dg-halo-soft{pointer-events:none}
@media (prefers-reduced-motion: no-preference){
  .dg-link{animation:dgFlow 2.4s linear infinite}
  .dg-link.is-link{animation-duration:1.55s}
  .dg-link.is-parent{animation-duration:3.1s}
  .dg-halo-spin{animation:dgSpin 26s linear infinite}
}
@keyframes dgFlow{to{stroke-dashoffset:-34}}
@keyframes dgSpin{to{transform:rotate(360deg)}}
.dg-node{cursor:pointer;outline:none}
.dg-node:focus-visible .dg-c{stroke:var(--dg-sel-stroke);stroke-width:2.8}
.dg-hit{fill:transparent;pointer-events:all}
.dg-c{fill:var(--dg-node);stroke:var(--dg-node-stroke);stroke-width:1.7}
.dg-node.depth-0 .dg-c{stroke-width:2.4}
.dg-node.depth-1 .dg-c{stroke-width:2}
.dg-node.depth-2 .dg-c,.dg-node.depth-3 .dg-c{stroke:var(--dg-node-stroke-2)}
.dg-node.is-sel .dg-c{fill:var(--dg-sel);stroke:var(--dg-sel-stroke);stroke-width:2.6}
.dg-ring{fill:none;stroke:var(--dg-sel-stroke);stroke-width:1.3;opacity:0}
.dg-node.is-match .dg-ring{opacity:.85;stroke-dasharray:3 5}
.dg-node.is-sel .dg-ring{opacity:.72;stroke-dasharray:none}
.dg-node text{fill:var(--dg-node-ink);font-family:var(--sans);font-weight:700;text-anchor:middle;pointer-events:none;stroke:none;text-rendering:geometricPrecision}
.dg-node.depth-0 text{font-weight:700}
.dg-node.is-root text{font-family:var(--serif)}
.dg-node .dg-open-hint{fill:var(--dg-muted);font-weight:600;letter-spacing:.05em;opacity:.86}
.dg-node.is-sel text{fill:var(--dg-sel-ink);stroke:none}
.dg-node .dg-count{fill:var(--dg-node-count);font-weight:700}
.dg-node.is-sel .dg-count{fill:var(--dg-sel-count)}
.dg-pond-bg{fill:var(--dg-pond-b)}
.dg-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;font-size:14px;color:var(--dg-muted);line-height:1.6;pointer-events:none}
.dg-empty[hidden]{display:none!important}
.dg-sheet{position:relative;width:100%;max-width:520px;margin:12px auto 0;padding:18px 17px 16px;border-radius:18px;border:1px solid var(--dg-border);background:var(--dg-sheet);color:var(--dg-ink);box-shadow:var(--dg-sheet-shadow);opacity:0;transform:translateY(8px);transition:opacity .24s ease,transform .3s cubic-bezier(.22,.9,.28,1)}
.dg-sheet.is-open{opacity:1;transform:translateY(0)}
.dg-sheet[hidden]{display:none!important}
/* 법(法) 설명 카드에만 석가모니부처님 배경 — 글은 언제나 가장 위에 또렷하게. 부처님은 오른쪽 끝으로: 너비 112%·왼쪽 아래 기준이라 몸 오른쪽 끝(가로 86.7%)이 카드 오른쪽 2.9% 안쪽에 닿고, 오른쪽 빈 여백(13.3%)은 잘려 나간다 */
.dg-sheet.is-dhamma{position:relative;overflow:hidden;background-color:var(--dg-sheet)}
.dg-sheet.is-dhamma::before{content:'';position:absolute;top:0;right:0;left:0;height:205px;background:url('./images/dhamma-buddha-bg.jpg') right -18px top 4px / auto 195px no-repeat;pointer-events:none;z-index:0;opacity:.48;-webkit-mask-image:linear-gradient(180deg,#000 72%,transparent 100%);mask-image:linear-gradient(180deg,#000 72%,transparent 100%)}
.dg-sheet.is-dhamma::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:0;background:linear-gradient(90deg,rgba(252,250,245,.88) 0%,rgba(252,250,245,.66) 54%,rgba(252,250,245,.28) 100%)}
.dg-sheet.is-dhamma>*{position:relative;z-index:1}
.dg-sheet.is-dhamma>.dg-sheet-close{position:absolute;z-index:2}
html[data-theme="dark"] .dg-sheet.is-dhamma::before{opacity:.26;filter:brightness(.78) saturate(.82)}
html[data-theme="dark"] .dg-sheet.is-dhamma::after{background:linear-gradient(90deg,rgba(29,33,28,.88) 0%,rgba(29,33,28,.66) 56%,rgba(29,33,28,.38) 100%)}
@media (prefers-color-scheme: dark){
  :root:not([data-theme="light"]) .dg-sheet.is-dhamma::before{opacity:.26;filter:brightness(.78) saturate(.82)}
  :root:not([data-theme="light"]) .dg-sheet.is-dhamma::after{background:linear-gradient(90deg,rgba(29,33,28,.88) 0%,rgba(29,33,28,.66) 56%,rgba(29,33,28,.38) 100%)}
}
.dg-sheet-close{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--dg-muted);font:inherit;font-size:21px;line-height:1;cursor:pointer;display:grid;place-items:center}
.dg-sheet-close:active{background:var(--dg-gold-soft)}
.dg-crumb{font-size:11.5px;letter-spacing:.04em;color:var(--dg-muted);margin-bottom:3px;padding-right:40px}
.dg-sheet h3{margin:0 0 6px;padding-right:40px;font-family:var(--serif);font-size:18px;font-weight:700;color:var(--dg-ink);letter-spacing:.02em}
.dg-sheet h3 .dg-term{font-weight:600;font-size:.82em;color:var(--dg-muted);letter-spacing:.01em}
.dg-desc{margin:0;font-size:14.4px;line-height:1.64;color:var(--dg-ink);word-break:keep-all}
.dg-verse{margin:9px 0 0;padding-left:11px;border-left:2px solid var(--dg-sel-stroke);font-size:13.5px;line-height:1.62;color:var(--dg-ink);word-break:keep-all}
.dg-backhint{margin:8px 0 0;font-size:11.5px;line-height:1.45;letter-spacing:.02em;color:var(--dg-muted);opacity:.88}
.dg-backhint[hidden]{display:none!important}
.dg-links-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:11px}
.dg-links-row[hidden]{display:none!important}
.dg-links-cap{width:100%;font-size:11.5px;color:var(--dg-muted);letter-spacing:.03em;margin-bottom:-1px}
.dg-jump{padding:6px 12px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:12.8px;line-height:1.45;cursor:pointer;white-space:nowrap;transition:transform .12s ease,background .15s ease}
.dg-jump::after{content:" →";color:var(--dg-count)}
.dg-jump.is-link{border-color:var(--dg-sel-stroke)}
.dg-jump:active{background:var(--dg-gold-soft);transform:scale(.96)}
.dg-notes{margin-top:12px;padding-top:11px;border-top:1px solid var(--dg-border)}
.dg-notes[hidden]{display:none!important}
.dg-notes-cap{font-size:11.5px;letter-spacing:.03em;color:var(--dg-muted);margin-bottom:6px}
.dg-note{padding:8px 10px;border-radius:10px;border:1px solid var(--dg-border);background:var(--dg-btn)}
.dg-note+.dg-note{margin-top:6px}
.dg-note-head{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:3px}
.dg-note-word{font-size:12.8px;font-weight:700;line-height:1.4;color:var(--dg-ink);letter-spacing:.01em}
.dg-note-seq{font-size:11px;font-weight:600;line-height:1.45;padding:0 7px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-sheet);color:var(--dg-muted);letter-spacing:.02em;white-space:nowrap}
.dg-note-text{margin:0;font-size:13.2px;line-height:1.62;color:var(--dg-ink);word-break:keep-all}
@media (max-width:344px){.dg-sheet h3{font-size:16.5px}.dg-desc{font-size:13.6px}.dg-search-row{gap:5px}.dg-tools{gap:5px}.dg-chip{font-size:12px;padding:0 9px}#dgSearch{font-size:13px;padding-left:12px;padding-right:32px}.dg-note-text{font-size:12.6px}}
@media (prefers-reduced-motion: reduce){
  .dg-sheet{transition:none}
}
`;

const fmt = v => String(Math.round(v * 100) / 100);
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

export function mountDiagram(panelEl, opts) {
  if (!panelEl) throw new Error('diagramPanel 이(가) 없습니다');
  const onClose = (opts && typeof opts.onClose === 'function') ? opts.onClose : function(){};
  const RM = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduce = !!(RM && RM.matches);

  /* ---------- 스타일 1회 주입 ---------- */
  if (!document.getElementById('dgStyle')) {
    const st = document.createElement('style');
    st.id = 'dgStyle';
    st.textContent = CSS;
    (document.head || document.body || document.documentElement).appendChild(st);
  }

  /* ---------- 전용 페이지 DOM ---------- */
  const mk = (tag, cls, id, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (id) e.id = id;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const svgEl = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  panelEl.textContent = '';
  const root = mk('div', 'dg-page');

  /* 살펴본 길(흔적) 칸은 늘 자리를 차지한다 — 원을 눌러도 연못이 아래로 밀리지 않게 */
  const trailEl = mk('div', 'dg-trail is-empty', 'dgTrail');
  trailEl.setAttribute('aria-label', '살펴본 길');

  const searchRow = mk('div', 'dg-search-row');
  const searchBox = mk('div', 'dg-search-box');
  const searchInput = mk('input', '', 'dgSearch');
  searchInput.type = 'text';
  searchInput.value = '';
  searchInput.setAttribute('inputmode', 'search');
  searchInput.setAttribute('enterkeyhint', 'search');
  searchInput.setAttribute('autocomplete', 'off');
  searchInput.setAttribute('spellcheck', 'false');
  searchInput.setAttribute('placeholder', '검색 (예: 갈애, 팔정도)');
  searchInput.setAttribute('aria-label', '다이어그램에서 가르침 빠른 검색');
  const clearBtn = mk('button', 'dg-search-clear', 'dgSearchClear', '✕');
  clearBtn.type = 'button';
  clearBtn.hidden = true;
  clearBtn.setAttribute('aria-label', '검색어 지우기');
  searchBox.appendChild(searchInput); searchBox.appendChild(clearBtn);
  searchRow.appendChild(searchBox);

  const tools = mk('div', 'dg-tools');
  const pondBtn = mk('button', 'dg-chip', 'dgPondBtn', '전체');
  pondBtn.type = 'button';
  pondBtn.setAttribute('aria-label', '전체 둥둥 보기');
  const randomBtn = mk('button', 'dg-chip', 'dgRandomBtn', '랜덤');
  randomBtn.type = 'button';
  randomBtn.setAttribute('aria-label', '다른 곳 랜덤');
  tools.appendChild(pondBtn); tools.appendChild(randomBtn);
  searchRow.appendChild(tools);

  const stage = mk('div', 'dg-stage');
  const svg = svgEl('svg', {
    id: 'dgSvg', 'class': 'dg-svg', viewBox: '0 0 400 400',
    role: 'group', 'aria-label': '연꽃 연못 위에 떠 있는 가르침 지도'
  });
  const defs = svgEl('defs');
  const pondLayer = svgEl('g', { 'class': 'dg-pond-layer', 'aria-hidden': 'true' });
  const seedLayer = svgEl('g', { id: 'dgSeeds', 'class': 'dg-seeds' });
  const ghostLayer = svgEl('g', { 'class': 'dg-ghost-layer', 'aria-hidden': 'true' });
  const rippleLayer = svgEl('g', { 'class': 'dg-ripple-layer', 'aria-hidden': 'true' });
  const linkLayer = svgEl('g', { id: 'dgLinks', 'class': 'dg-links', 'aria-hidden': 'true' });
  const haloLayer = svgEl('g', { 'aria-hidden': 'true' });
  const haloG = svgEl('g', {});
  haloG.style.display = 'none';
  const haloSoft = svgEl('circle', { cx: '0', cy: '0', r: '100', fill: 'url(#dgHaloGrad)', 'class': 'dg-halo-soft' });
  const haloSpin = svgEl('circle', { cx: '0', cy: '0', r: '60', 'class': 'dg-halo-spin' });
  haloG.appendChild(haloSoft); haloG.appendChild(haloSpin); haloLayer.appendChild(haloG);
  const nodesLayer = svgEl('g', { id: 'dgNodes' });
  svg.appendChild(defs); svg.appendChild(pondLayer); svg.appendChild(seedLayer); svg.appendChild(ghostLayer);
  svg.appendChild(rippleLayer); svg.appendChild(linkLayer); svg.appendChild(haloLayer); svg.appendChild(nodesLayer);

  const emptyEl = mk('p', 'dg-empty', 'dgEmpty', '일치하는 가르침이 없어요');
  emptyEl.hidden = true;
  stage.appendChild(svg); stage.appendChild(emptyEl);

  const info = mk('div', 'dg-sheet', 'dgSheet');
  info.setAttribute('role', 'region');
  info.setAttribute('aria-live', 'polite');
  info.setAttribute('aria-hidden', 'true');
  info.hidden = true;
  const sheetClose = mk('button', 'dg-sheet-close', 'dgSheetClose', '×');
  sheetClose.type = 'button';
  sheetClose.setAttribute('aria-label', '설명 닫기');
  const crumbEl = mk('div', 'dg-crumb', 'dgCrumb', '');
  const titleEl = mk('h3', '', 'dgTitle', '');
  const descEl = mk('p', 'dg-desc', 'dgDesc', '');
  const verseEl = mk('p', 'dg-verse', 'dgVerse', '');
  const backHintEl = mk('p', 'dg-backhint', 'dgBackHint', '가운데 원 · 한 번 누르면 이전으로, 두 번 누르면 처음으로');
  backHintEl.hidden = true;
  const linkRow = mk('div', 'dg-links-row', 'dgLinkRow', '');
  linkRow.hidden = true;
  const notesEl = mk('div', 'dg-notes', 'dgNotes', '');
  notesEl.hidden = true;
  info.appendChild(sheetClose);
  info.appendChild(crumbEl); info.appendChild(titleEl); info.appendChild(descEl);
  info.appendChild(verseEl); info.appendChild(backHintEl); info.appendChild(linkRow); info.appendChild(notesEl);

  /* 위에서 아래로: 검색창+버튼 둘 한 줄 → 살펴본 길(흔적) → (14px) → 연못 → 설명 카드 */
  root.appendChild(searchRow); root.appendChild(trailEl);
  root.appendChild(stage); root.appendChild(info);
  panelEl.appendChild(root);

  /* ---------- 그라디언트·연못 ----------
     삼성 인터넷 강제 다크모드는 SVG <stop> 안 CSS 변수 var(--...)를 읽지 못해
     원이 하얗게 뒤집힌다. 원 채우기는 단색 var(--dg-node)로 하고,
     연못·후광 그라디언트는 실제 색값(stop-color 속성)을 테마에 맞춰 직접 넣는다 */
  const DG_COLOR = {
    light: { pondA: '#F9F4E9', pondB: '#F2EADA', pondC: '#E9DFCB', halo: '#D6A754', haloOp: [0.46, 0.19, 0] },
    dark:  { pondA: '#1c211b', pondB: '#151814', pondC: '#0f1210', halo: '#D2AD68', haloOp: [0.32, 0.134, 0] }
  };
  const addGrad = (id, attrs, stops) => {
    const g = svgEl('radialGradient', attrs);
    g.setAttribute('id', id);
    for (const s of stops) g.appendChild(svgEl('stop', { offset: s[0], 'data-k': s[1], 'data-i': String(s[2] || 0) }));
    defs.appendChild(g);
  };
  addGrad('dgPondGrad', { cx: '50%', cy: '42%', r: '64%' }, [['0%', 'pondA'], ['58%', 'pondB'], ['100%', 'pondC']]);
  addGrad('dgHaloGrad', { cx: '50%', cy: '50%', r: '50%' }, [['0%', 'halo', 0], ['42%', 'halo', 1], ['100%', 'halo', 2]]);
  function syncGradColors() {
    const t = document.documentElement.getAttribute('data-theme');
    const dm = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
    const dark = t === 'dark' || (t !== 'light' && dm);
    const c = dark ? DG_COLOR.dark : DG_COLOR.light;
    const stops = defs.querySelectorAll('stop');
    for (const st of stops) {
      const k = st.getAttribute('data-k');
      st.setAttribute('stop-color', c[k]);
      if (k === 'halo') st.setAttribute('stop-opacity', String(c.haloOp[+st.getAttribute('data-i')] || 0));
    }
  }
  syncGradColors();
  const themeMO = (typeof MutationObserver !== 'undefined') ? new MutationObserver(syncGradColors) : null;
  if (themeMO) themeMO.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const DM = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (DM) { if (DM.addEventListener) DM.addEventListener('change', syncGradColors); else if (DM.addListener) DM.addListener(syncGradColors); }

  pondLayer.appendChild(svgEl('circle', { cx: C, cy: C, r: '189', 'class': 'dg-pond-bg' }));
  pondLayer.appendChild(svgEl('circle', { cx: C, cy: C, r: '189', fill: 'url(#dgPondGrad)' }));
  for (let i = 0; i < 12; i++) {
    pondLayer.appendChild(svgEl('path', {
      d: 'M200 158 C 180 130 178 100 200 62 C 222 100 220 130 200 158 Z',
      'class': 'dg-petal' + (i % 2 ? ' is-alt' : ''),
      transform: 'rotate(' + (i * 30) + ' 200 200)'
    }));
  }
  pondLayer.appendChild(svgEl('circle', { cx: C, cy: C, r: '188', 'class': 'dg-pond-edge' }));
  pondLayer.appendChild(svgEl('circle', { cx: C, cy: C, r: '150', 'class': 'dg-pond-orbit' }));
  pondLayer.appendChild(svgEl('circle', { cx: C, cy: C, r: '104', 'class': 'dg-pond-orbit' }));

  const stars = [];
  let sd = 20261226;
  const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
  for (let i = 0; i < 18; i++) {
    const ang = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * 172 + 8;
    const x = C + rad * Math.cos(ang), y = C + rad * Math.sin(ang);
    const rr = 0.6 + rnd() * 1.25;
    const el = svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: rr.toFixed(2), 'class': 'dg-star', opacity: '0.3' });
    pondLayer.appendChild(el);
    stars.push({ el: el, ph: rnd() * 6.28, sp: 0.5 + rnd() * 1.3, baseOp: 0.55 + rnd() * 0.45 });
  }

  /* ---------- 살아 있는 씨앗 점 (diagram-seeds.json) ----------
     아직 노드에 매이지 않은 각주 낱말들을 연못 바깥 둘레(r 187~194)에 고른 간격으로
     최대 60개만 작게 띄운다. 많이 나오는 낱말일수록 점이 조금 크고 밝다.
     누를 수 없고, 파일이 없거나 실패하면 조용히 아무것도 그리지 않는다 */
  let SEED_DOTS = [];
  function buildSeedDots(seedsDoc) {
    for (const d of SEED_DOTS) if (d.el && d.el.parentNode) d.el.parentNode.removeChild(d.el);
    SEED_DOTS = [];
    const list = (seedsDoc && Array.isArray(seedsDoc.seeds)) ? seedsDoc.seeds : [];
    if (!list.length) return;
    const N = Math.min(60, list.length);
    seedLayer.setAttribute('role', 'img');
    seedLayer.setAttribute('aria-label', '니까야 각주 씨앗 ' + list.length + '개 대기 중');
    let maxCount = 1;
    for (let i = 0; i < N; i++) maxCount = Math.max(maxCount, +list[i].count || 0);
    for (let i = 0; i < N; i++) {
      const s = list[i];
      const ang = (-Math.PI / 2) + (i / N) * Math.PI * 2;
      const rad = (i % 2 === 0) ? 187.4 : 192.6;
      const w = Math.min(1, Math.max(0, (+s.count || 1) / maxCount));
      const rr = 1.2 + w * 1.0;
      const peak = 0.36 + w * 0.19;
      const el = svgEl('circle', {
        cx: (C + rad * Math.cos(ang)).toFixed(1),
        cy: (C + rad * Math.sin(ang)).toFixed(1),
        r: rr.toFixed(2),
        'class': 'dg-seed' + (i % 3 === 2 ? ' is-sage' : ''),
        opacity: (0.28 + (peak - 0.28) * 0.7).toFixed(3)
      });
      seedLayer.appendChild(el);
      const h = hashStr(String(s.word || i));
      SEED_DOTS.push({ el: el, peak: peak, ph: (h % 628) / 100, sp: 0.45 + (h % 7) * 0.07 });
    }
  }

  /* ---------- 노드 데이터 ----------
     diagram-data.json 을 첫 열기 때 한 번만 읽어 메모리에 둔다(localStorage 저장 없음).
     nodes 64개(법 + 63), 연못 배치는 pond.{center,ambient,slots} */
  let NODE = {}, ALL = [], POND_CENTER = '', POND_SLOT = {}, AMB = {}, AMBIENT_IDS = [], NOTES = {};
  let dataReady = false, loadingPromise = null;

  function buildNodes(data) {
    const POND = (data && data.pond) || {};
    POND_CENTER = POND.center || 'dhamma';
    POND_SLOT = POND.slots || {};
    AMB = POND.ambient || {};
    AMBIENT_IDS = Object.keys(AMB);
    NODE = {}; ALL.length = 0;
    for (const d of ((data && data.nodes) || [])) {
      const n = {
        id: d.id, title: d.title, count: d.count, term: d.term || '', desc: d.desc, verse: d.verse,
        children: (d.children || []).slice(), links: (d.links || []).slice(), aliases: (d.aliases || []).slice(),
        countDescendants: !!d.countDescendants,
        parent: null, depth: 0, baseR: R_MIN, weight: 0, descTotal: 0, shownCount: 0, isRoot: false,
        x: C, y: C, vx: 0, vy: 0, tx: C, ty: C,
        sc: 1, scv: 0, scT: 1, js: 0, jv: 0,
        visible: false, el: null, gEl: null, hintEl: null
      };
      NODE[d.id] = n; ALL.push(n);
    }
    for (const n of ALL) for (const cid of n.children) { const c = NODE[cid]; if (c) c.parent = n.id; }
    for (const n of ALL) { let p = n.parent; while (p) { n.depth++; p = NODE[p].parent; } }
    /* 자손 수는 데이터에 적지 않고 children 나무에서 그때그때 꺼내 센다 —
       노드가 늘면 '법' 아래 총수(60…)도 저절로 늘어난다 */
    const descCount = n => {
      let c = 0;
      for (const cid of n.children) { const ch = NODE[cid]; if (ch) c += 1 + descCount(ch); }
      return c;
    };
    for (const n of ALL) n.descTotal = descCount(n);
    const roots = ALL.filter(n => !n.parent);
    const rootId = roots.length === 1 ? roots[0].id : null;
    let wMax = 1;
    for (const n of ALL) {
      n.isRoot = n.id === rootId;
      n.shownCount = n.countDescendants ? n.descTotal : Math.max(0, +n.count || 0);
      /* 원 크기 비례 무게 = 스스로 헤아린 수(count) + 자손 수의 절반
         (자손은 count 안에 이미 들어 있는 경우가 많아 두 번 세지 않도록 반 몫만 더한다) */
      n.weight = n.isRoot ? 0 : Math.max(0, +n.count || 0) + 0.5 * n.descTotal;
      if (!n.isRoot && n.weight > wMax) wMax = n.weight;
    }
    for (const n of ALL) {
      n.baseR = n.isRoot ? R_ROOT
        : Math.round((R_MIN + (R_MAX - R_MIN) * Math.sqrt(n.weight / wMax)) * 10) / 10;
    }
    for (const n of ALL) {
      const h = hashStr(n.id);
      n.ghost = {
        ang: (h % 360) * Math.PI / 180,
        rad: 164 + (h % 15),
        sp: (h % 2 ? 1 : -1) * (0.005 + (h % 4) * 0.0015),
        size: n.shownCount > 0 ? 4.2 : 3.0
      };
      const ge = svgEl('circle', { r: n.ghost.size.toFixed(1), 'class': 'dg-ghost' });
      ge.style.display = 'none';
      ghostLayer.appendChild(ge);
      n.gEl = ge;
    }
    for (const n of ALL) {
      const g = svgEl('g', { 'class': 'dg-node depth-' + n.depth + (n.isRoot ? ' is-root' : ''), 'data-id': n.id, transform: 'translate(200 200)', tabindex: '0', role: 'button' });
      g.setAttribute('aria-label', n.title + (n.shownCount > 0 ? ' · ' + n.shownCount + '개 연결' : ''));
      g.style.display = 'none';
      const tip = svgEl('title');
      tip.textContent = n.title + ' — ' + n.verse;
      g.appendChild(tip);
      const hit = svgEl('circle', { 'class': 'dg-hit', r: (n.baseR + 11).toFixed(1) });
      g.appendChild(hit);
      const ring = svgEl('circle', { 'class': 'dg-ring', r: (n.baseR + 5).toFixed(1) });
      g.appendChild(ring);
      const c = svgEl('circle', { 'class': 'dg-c', r: n.baseR.toFixed(1) });
      g.appendChild(c);
      n.titleLay = n.isRoot ? rootLabel(n) : fitLabel(n, wrapTitle(n.title));
      n.labelChoices = [n.titleLay].concat(termChoices(n));
      n.lay = n.titleLay;
      const txt = svgEl('text', { 'dominant-baseline': 'central', 'aria-hidden': 'true' });
      g.appendChild(txt);
      n.txtEl = txt;
      if (n.shownCount > 0) {
        const cnt = svgEl('text', { 'class': 'dg-count', x: '0', 'dominant-baseline': 'central', 'aria-hidden': 'true' });
        cnt.textContent = String(n.shownCount);
        g.appendChild(cnt);
        n.cntEl = cnt;
      }
      applyLabel(n, n.titleLay);
      if (n.isRoot) {
        /* 고요한 연못의 '법' 원 안, 맨 아래 작은 안내 한 줄 (펼쳐지면 숨긴다) */
        const hfs = Math.max(8.2, Math.min(9.4, n.baseR * 0.19));
        const hint = svgEl('text', { 'class': 'dg-open-hint', 'font-size': hfs.toFixed(1), 'dominant-baseline': 'central', x: '0', y: (n.titleLay.fs * 1.06).toFixed(1), 'aria-hidden': 'true' });
        hint.textContent = '눌러서 펼치기';
        g.appendChild(hint);
        n.hintEl = hint;
      }
      /* 가운데 원 한 번 탭(click) = 이전 연결점으로, 두 번 탭(dblclick) = 처음(연못)으로.
         두 탭이 겹칠 때 한 번 탭이 먼저 되돌리지 않도록 한 번 탭만 240ms 뒤에 움직인다 */
      g.addEventListener('click', ev => {
        ev.stopPropagation();
        onNodeTap(n.id);
      });
      g.addEventListener('dblclick', ev => {
        ev.preventDefault(); ev.stopPropagation();
        onNodeDblTap(n.id);
      });
      g.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onNodeTap(n.id);
        }
      });
      nodesLayer.appendChild(g);
      n.el = g;
    }
    dataReady = true;
  }

  /* ---------- 상태 ---------- */
  const S = {
    open: false, sheet: false, mode: 'pond', focus: null, sel: null, anchor: null,
    q: '', matches: [], visible: [], ghostIds: [], links: [], ripples: [], trail: [],
    centerId: null, t: 0, last: 0, raf: 0, nextRipple: 0
  };
  /* 이번 방문이 시작될 때 보여 준 원(연못이면 ''). 사용자가 다른 원을 누를 때만 lastNode로 적는다 */
  let visitStartId = '';

  /* ---------- 관계·검색 ---------- */
  function neighborsOrdered(id) {
    const c = NODE[id], out = [];
    const add = x => { if (x && NODE[x] && x !== id && out.indexOf(x) < 0) out.push(x); };
    c.children.forEach(add);
    c.links.forEach(x => { if (x !== c.parent) add(x); });
    if (c.parent) add(c.parent);
    return out;
  }
  function neighborsForSheet(id) {
    const c = NODE[id], out = [], seen = {}; seen[id] = 1;
    const add = (x, kind) => { if (x && NODE[x] && !seen[x]) { seen[x] = 1; out.push({ id: x, kind: kind }); } };
    if (c.parent) add(c.parent, 'parent');
    c.children.forEach(x => add(x, 'child'));
    c.links.forEach(x => add(x, 'link'));
    return out;
  }
  function linkKind(cid, nid) {
    const c = NODE[cid];
    if (!c) return 'is-link';
    if (nid === c.parent) return 'is-parent';
    if (c.children.indexOf(nid) >= 0) return 'is-child';
    return 'is-link';
  }
  function searchMatches(q) {
    const s = String(q || '').trim().toLowerCase();
    if (!s) return [];
    return ALL.filter(n => (n.title + ' ' + n.term + ' ' + (EXTRA_TERMS[n.id] || []).join(' ') + ' ' + n.desc + ' ' + n.verse + ' ' + n.aliases.join(' ')).toLowerCase().indexOf(s) >= 0);
  }
  function searchVisible(matches) {
    const out = [], seen = {};
    for (const m of matches) {
      if (!seen[m.id]) { seen[m.id] = 1; out.push(m); }
      for (const nb of neighborsOrdered(m.id)) if (!seen[nb]) { seen[nb] = 1; out.push(NODE[nb]); }
    }
    return out;
  }
  function pickRandom(list, exclude) {
    let pool = list.filter(x => x !== exclude);
    if (!pool.length) pool = list.slice();
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }
  function orbitPos(id) {
    if (id === POND_CENTER) {
      const w = reduce ? 0 : 1;
      return [C + w * 1.8 * Math.cos(S.t * 0.24), C + w * 1.8 * Math.sin(S.t * 0.24)];
    }
    const sl = POND_SLOT[id];
    if (!sl) {
      const a = AMB[id];
      if (!a) return [C, C];
      const ang = a[0] * Math.PI / 180 + (reduce ? 0 : S.t * a[2]);
      return [C + a[1] * Math.cos(ang), C + a[1] * Math.sin(ang)];
    }
    const drift = reduce ? 0 : S.t * 0.011;                       /* 약 9~10분에 한 바퀴 */
    const wobA = reduce ? 0 : (1.0 * Math.PI / 180) * Math.sin(S.t * 0.31 + sl.ph * 1.9);
    const wobR = reduce ? 0 : 1.5 * Math.sin(S.t * 0.43 + sl.ph);
    const ang = sl.a0 * Math.PI / 180 + drift + wobA;
    const rr = sl.r + wobR;
    return [C + rr * Math.cos(ang), C + rr * Math.sin(ang)];
  }

  /* ---------- 꽃잎 배치 ---------- */
  function placeRing(cid, nbIds, placed) {
    const center = NODE[cid], cnt = nbIds.length;
    if (!cnt) return;
    const parentId = center.parent;
    const iP = nbIds.indexOf(parentId);
    if (cnt <= 8) {
      let maxR = 0;
      for (const id of nbIds) maxR = Math.max(maxR, NODE[id].baseR);
      let baseR = cnt <= 1 ? 108 : cnt <= 3 ? 112 : cnt <= 4 ? 120 : cnt <= 5 ? 114 : cnt === 6 ? 118 : 122;
      baseR = Math.min(baseR, POND_R - maxR - 6);
      const step = 360 / cnt;
      const start = iP >= 0 ? (90 - iP * step) : -90;
      for (let i = 0; i < cnt; i++) {
        const n = NODE[nbIds[i]];
        const deg = start + i * step;
        let rr = baseR;
        if (cnt >= 5) rr += (i % 2 ? -3.5 : 3.5);
        const rad = deg * Math.PI / 180;
        n.tx = C + rr * Math.cos(rad); n.ty = C + rr * Math.sin(rad);
        placed.push({ n: n, link: true, kind: linkKind(cid, n.id) });
      }
      return;
    }
    /* 9개 이상이면 바깥·안쪽 두 겹 꽃잎 */
    let maxO = 0, maxI = 0;
    for (let i = 0; i < cnt; i++) {
      const r = NODE[nbIds[i]].baseR;
      if (i % 2 === 0) maxO = Math.max(maxO, r); else maxI = Math.max(maxI, r);
    }
    const rO = Math.min(cnt >= 10 ? 140 : 130, POND_LIMIT - maxO - 0.5);
    /* 안쪽 고리는 가운데 원(선택되면 1.12배)을 감싸고도 비켜선다 */
    let rI = Math.max(rO * 0.67, center.baseR * 1.12 + maxI + 14);
    rI = Math.min(rI, rO - 14);
    const step = 360 / cnt;
    const start = iP >= 0 ? (90 - iP * step) : -90;
    for (let i = 0; i < cnt; i++) {
      const n = NODE[nbIds[i]];
      const deg = start + i * step;
      const rr = (i % 2 === 0) ? rO : rI;
      const rad = deg * Math.PI / 180;
      n.tx = C + rr * Math.cos(rad); n.ty = C + rr * Math.sin(rad);
      placed.push({ n: n, link: true, kind: linkKind(cid, n.id) });
    }
  }

  /* 꽃잎 밀어내기 — 원이 서로 겹치면 겹친 만큼만 조용히 밀어 놓는다(우연성 없음).
     보통 초점 배치는 넉넉해서 거의 제자리이고, 검색 결과가 빽빽할 때만 꽃잎이 비켜 선다 */
  function settlePetals(centerId, placed) {
    const items = placed.filter(p => p.n.id !== centerId).map(p => p.n);
    if (!items.length) return;
    const centerR = NODE[centerId].baseR * 1.12;
    const GAP = 1.2, M = POND_LIMIT - 0.4;
    for (let it = 0; it < 160; it++) {
      let moved = 0;
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i], b = items[j];
          let dx = b.tx - a.tx, dy = b.ty - a.ty, d = Math.sqrt(dx * dx + dy * dy);
          const need = a.baseR + b.baseR + GAP;
          if (d < need) {
            if (d < 1e-6) { const ang = i * 2.399963; dx = Math.cos(ang); dy = Math.sin(ang); d = 1; }
            const push = (need - d) * 0.5, ux = dx / d, uy = dy / d;
            a.tx -= ux * push; a.ty -= uy * push;
            b.tx += ux * push; b.ty += uy * push;
            if (push > moved) moved = push;
          }
        }
      }
      for (const a of items) {
        let dx = a.tx - C, dy = a.ty - C, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
        const needC = centerR + a.baseR + GAP;
        if (d < needC) {
          const push = needC - d;
          a.tx += dx / d * push; a.ty += dy / d * push;
          if (push > moved) moved = push;
          dx = a.tx - C; dy = a.ty - C; d += push;
        }
        const maxD = M - a.baseR;
        if (d > maxD) {
          const push = d - maxD;
          a.tx -= dx / d * push; a.ty -= dy / d * push;
          if (push > moved) moved = push;
        }
      }
      if (moved < 0.01) break;
    }
  }

  function layoutTargets() {
    for (const n of ALL) {
      n.visible = false;
      n.el.style.display = 'none';
      n.el.setAttribute('aria-hidden', 'true');
      n.el.setAttribute('tabindex', '-1');
      n.el.classList.remove('is-sel', 'is-match');
      n.el.setAttribute('aria-label', n.title + (n.shownCount > 0 ? ' · ' + n.shownCount + '개 연결' : ''));
      if (n.gEl) n.gEl.style.display = 'none';
      n.bloomAt = 0;
    }
    linkLayer.textContent = '';
    S.links = []; S.visible = []; S.ghostIds = []; S.centerId = null;
    emptyEl.hidden = true;
    const placed = [], matchIds = {};

    if (S.mode === 'pond') {
      for (const id of AMBIENT_IDS) placed.push({ n: NODE[id] });
    } else if (S.mode === 'search' && !S.matches.length) {
      emptyEl.hidden = false;
      emptyEl.textContent = '일치하는 가르침이 없어요';
    } else {
      let cid = S.mode === 'focus' ? S.focus : S.anchor;
      if (!cid || !NODE[cid]) cid = S.matches.length ? S.matches[0].id : null;
      if (cid) {
        S.centerId = cid;
        if (S.mode === 'search') for (const m of S.matches) matchIds[m.id] = 1;
        const cN = NODE[cid];
        cN.tx = C; cN.ty = C;
        placed.push({ n: cN });
        let nb;
        if (S.mode === 'focus') {
          nb = neighborsOrdered(cid);
          /* 꽃잎이 12개를 넘으면('12연기'처럼 사슬 자식이 많은 노드) 아이들·부모만 고리에 앉히고
             곁가지 연결은 아래 카드의 '이어진 가르침' 칩으로 남긴다 — 꽃잎이 겹치지 않게.
             '12연기'는 자식 12 + 부모 '법' = 13개까지 고리에 앉힌다 */
          if (nb.length > 12) {
            const hier = nb.filter(x => x === NODE[cid].parent || NODE[cid].children.indexOf(x) >= 0);
            if (hier.length && hier.length <= 13) nb = hier;
          }
        } else {
          const seen = {}; seen[cid] = 1; nb = [];
          for (const m of S.matches) if (!seen[m.id]) { seen[m.id] = 1; nb.push(m.id); }
          for (const x of searchVisible(S.matches)) if (!seen[x.id]) { seen[x.id] = 1; nb.push(x.id); }
          if (nb.length > 16) nb = nb.slice(0, 16);
        }
        placeRing(cid, nb, placed);
        settlePetals(cid, placed);
      }
    }
    const placedSet = {};
    for (const p of placed) placedSet[p.n.id] = 1;
    if (S.mode !== 'pond') {
      for (const n of ALL) if (!placedSet[n.id]) {
        n.gEl.style.display = '';
        S.ghostIds.push(n.id);
      }
    }
    return { placed: placed, matchIds: matchIds };
  }

  /* ---------- 큰 연못 원 고정 ----------
     카메라 확대·이동 없음 — viewBox는 처음부터 끝까지 0 0 400 400 그대로다.
     큰 원(연못)은 가만히 있고, 그 안의 꽃잎 원들만 스프링으로 자리를 옮긴다 */
  const Z = { s: 1, x: 0, y: 0 };
  const Z_MIN = 1, Z_MAX = 3.2;
  function clampZoom() {
    Z.s = Math.max(Z_MIN, Math.min(Z_MAX, Z.s));
    const w = 400 / Z.s;
    const maxOff = (400 - w) / 2;
    Z.x = Math.max(-maxOff, Math.min(maxOff, Z.x));
    Z.y = Math.max(-maxOff, Math.min(maxOff, Z.y));
  }
  function applyView() {
    clampZoom();
    const w = 400 / Z.s;
    const x0 = 200 + Z.x - w / 2;
    const y0 = 200 + Z.y - w / 2;
    svg.setAttribute('viewBox', x0.toFixed(2) + ' ' + y0.toFixed(2) + ' ' + w.toFixed(2) + ' ' + w.toFixed(2));
    svg.style.touchAction = Z.s > 1.01 ? 'none' : 'pan-y';
  }
  function resetView() { Z.s = 1; Z.x = 0; Z.y = 0; applyView(); }
  function lockView() { applyView(); }

  /* ---------- 물결 ---------- */
  function spawnRipple(n, strength) {
    if (reduce) return;
    const x = (n && n.visible) ? n.x : C;
    const y = (n && n.visible) ? n.y : C;
    const r0 = (n ? n.baseR : 30) * 0.9;
    const soft = strength < 1;                    /* 고요한 연못의 잔물결 — 작고 엷게 */
    const count = strength >= 1 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const el = svgEl('circle', { 'class': 'dg-ripple', cx: fmt(x), cy: fmt(y), r: fmt(r0 + i * 2), opacity: '0' });
      rippleLayer.appendChild(el);
      S.ripples.push({ el: el, r0: r0 + i * 2, grow: soft ? 34 + i * 30 : 72 + i * 46, delay: i * 0.09, age: 0,
        dur: soft ? 1.5 + i * 0.35 : 0.82 + i * 0.26, op: soft ? 0.42 : 0.85 });
    }
  }
  function stepRipples(dt) {
    for (let i = S.ripples.length - 1; i >= 0; i--) {
      const rp = S.ripples[i];
      rp.age += dt;
      const t = rp.age - rp.delay;
      if (t < 0) continue;
      const p = t / rp.dur;
      if (p >= 1) { if (rp.el.parentNode) rp.el.parentNode.removeChild(rp.el); S.ripples.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - p, 2.2);
      rp.el.setAttribute('r', fmt(rp.r0 + rp.grow * e));
      rp.el.setAttribute('opacity', (rp.op * Math.pow(1 - p, 1.5)).toFixed(3));
    }
  }
  function clearRipples() {
    for (const rp of S.ripples) if (rp.el.parentNode) rp.el.parentNode.removeChild(rp.el);
    S.ripples = [];
  }

  /* ---------- 배치 반영 ---------- */
  function applyLayout(instant) {
    const snapNow = !!instant || reduce;
    const prev = {};
    for (const n of S.visible) prev[n.id] = { x: n.x, y: n.y };
    const res = layoutTargets(), placed = res.placed, matchIds = res.matchIds;

    if (S.mode !== 'pond' && S.centerId) {
      for (const p of placed) {
        if (!p.link) continue;
        const gl = svgEl('line', { 'class': 'dg-link-glow ' + p.kind });
        const ln = svgEl('line', { 'class': 'dg-link ' + p.kind });
        linkLayer.appendChild(gl); linkLayer.appendChild(ln);
        S.links.push({ to: p.n.id, glow: gl, el: ln, kind: p.kind });
      }
    }

    for (const p of placed) {
      const n = p.n;
      n.visible = true;
      n.el.style.display = '';
      n.el.setAttribute('aria-hidden', 'false');
      n.el.setAttribute('tabindex', '0');
      const isSel = S.mode !== 'pond' && S.sel === n.id;
      if (isSel) n.el.classList.add('is-sel');
      if (matchIds[n.id]) n.el.classList.add('is-match');
      if (n.hintEl) n.hintEl.style.display = (S.mode === 'pond') ? '' : 'none';
      n.scT = isSel ? 1.12 : 1;
      if (snapNow) {
        n.x = n.tx; n.y = n.ty; n.vx = 0; n.vy = 0;
        n.sc = n.scT; n.scv = 0; n.js = 0; n.jv = 0;
      } else {
        const w = prev[n.id];
        if (w) { n.x = w.x; n.y = w.y; }
        else {
          const cs = S.centerId && NODE[S.centerId];
          n.x = cs ? cs.x : C; n.y = cs ? cs.y : C;
          n.vx = 0; n.vy = 0; n.sc = 0.62; n.scv = 0; n.js = 0; n.jv = 0;
        }
      }
      S.visible.push(n);
    }
    if (S.mode === 'pond') {
      for (const n of S.visible) {
        const pp = orbitPos(n.id);
        n.tx = pp[0]; n.ty = pp[1];
        if (snapNow) { n.x = n.tx; n.y = n.ty; }
      }
    }
    lockView();
    paint(0, !!snapNow);
  }

  function paint(dt, snap) {
    if (S.mode === 'pond') {
      for (const n of S.visible) {
        /* 꽃피우기: 차례가 되기 전에는 모여 있던 자리에 작게 머문다 */
        if (n.bloomAt) {
          if (S.t < n.bloomAt) { n.tx = n.x; n.ty = n.y; n.sc = 0.45; n.scv = 0; n.scT = 0.45; continue; }
          n.scT = 1;
          if (S.t > n.bloomAt + 1.4) n.bloomAt = 0;
        }
        const p = orbitPos(n.id); n.tx = p[0]; n.ty = p[1];
      }
    }
    if (snap) {
      for (const n of S.visible) {
        n.x = n.tx; n.y = n.ty; n.vx = 0; n.vy = 0;
        n.js = 0; n.jv = 0; n.sc = n.scT; n.scv = 0;
        n.el.setAttribute('transform', 'translate(' + n.x.toFixed(2) + ' ' + n.y.toFixed(2) + ') scale(' + n.sc.toFixed(3) + ' ' + n.sc.toFixed(3) + ')');
      }
    } else {
      const steps = Math.min(3, Math.max(1, Math.ceil(dt / 0.0166)));
      const h = dt / steps;
      for (let s = 0; s < steps; s++) {
        for (const n of S.visible) {
          n.vx += ((n.tx - n.x) * SPR.posK - n.vx * SPR.posC) * h; n.x += n.vx * h;
          n.vy += ((n.ty - n.y) * SPR.posK - n.vy * SPR.posC) * h; n.y += n.vy * h;
          n.scv += ((n.scT - n.sc) * SPR.scK - n.scv * SPR.scC) * h; n.sc += n.scv * h;
          n.jv += (-n.js * SPR.jK - n.jv * SPR.jC) * h; n.js += n.jv * h;
        }
      }
      for (const n of S.visible) {
        const js = Math.max(-0.28, Math.min(0.28, n.js));
        const sx = n.sc * (1 + js), sy = n.sc * (1 - js * 0.84);
        n.el.setAttribute('transform', 'translate(' + n.x.toFixed(2) + ' ' + n.y.toFixed(2) + ') scale(' + sx.toFixed(3) + ' ' + sy.toFixed(3) + ')');
      }
    }
    const c = S.centerId && NODE[S.centerId];
    for (const L of S.links) {
      const to = NODE[L.to];
      if (!c || !to || !to.visible) { L.el.style.display = 'none'; L.glow.style.display = 'none'; continue; }
      L.el.style.display = ''; L.glow.style.display = '';
      const x1 = c.x.toFixed(1), y1 = c.y.toFixed(1), x2 = to.x.toFixed(1), y2 = to.y.toFixed(1);
      L.glow.setAttribute('x1', x1); L.glow.setAttribute('y1', y1); L.glow.setAttribute('x2', x2); L.glow.setAttribute('y2', y2);
      L.el.setAttribute('x1', x1); L.el.setAttribute('y1', y1); L.el.setAttribute('x2', x2); L.el.setAttribute('y2', y2);
    }
    const hi = S.centerId || (S.mode === 'pond' ? POND_CENTER : null);
    const hc = hi && NODE[hi];
    if (hc && hc.visible) {
      haloG.style.display = '';
      haloG.setAttribute('transform', 'translate(' + hc.x.toFixed(2) + ' ' + hc.y.toFixed(2) + ')');
      const pulse = reduce ? 0 : Math.sin(S.t * 2.0);
      const breathe = reduce ? 0 : Math.sin(S.t * 1.15);
      haloSoft.setAttribute('r', (hc.baseR * 2.1 + 24 + 5 * breathe).toFixed(1));
      haloSoft.setAttribute('opacity', (S.mode === 'pond' ? 0.62 + 0.12 * pulse : 0.82 + 0.14 * pulse).toFixed(3));
      haloSpin.setAttribute('r', (hc.baseR + 13 + 2.2 * pulse).toFixed(1));
    } else haloG.style.display = 'none';
    for (const id of S.ghostIds) {
      const n = NODE[id];
      const ang = n.ghost.ang + (reduce ? 0 : S.t * n.ghost.sp);
      n.gEl.setAttribute('cx', (C + n.ghost.rad * Math.cos(ang)).toFixed(1));
      n.gEl.setAttribute('cy', (C + n.ghost.rad * Math.sin(ang)).toFixed(1));
    }
    for (const st of stars) {
      const tw = reduce ? 0.6 : 0.45 + 0.35 * Math.sin(S.t * st.sp + st.ph);
      st.el.setAttribute('opacity', (st.baseOp * tw).toFixed(3));
    }
    for (const sd of SEED_DOTS) {
      const sh = reduce ? 0.7 : 0.7 + 0.3 * Math.sin(S.t * sd.sp + sd.ph);
      sd.el.setAttribute('opacity', (0.28 + (sd.peak - 0.28) * sh).toFixed(3));
    }
    if (!snap && !reduce) stepRipples(dt);
  }

  function loop(ts) {
    if (!S.open || reduce) { S.raf = 0; return; }
    if (!S.last) S.last = ts;
    let dt = (ts - S.last) / 1000;
    S.last = ts;
    if (dt < 0) dt = 0; if (dt > 0.08) dt = 0.08;
    S.t += dt;
    /* 고요한 연못에만 이는 잔물결 — 몇 초에 한 번 '법' 원 둘레로 엷게 퍼진다 */
    if (S.mode === 'pond' && S.t >= S.nextRipple) {
      const pc = NODE[POND_CENTER];
      if (pc && pc.visible) spawnRipple(pc, 0.5);
      S.nextRipple = S.t + 4.8;
    }
    paint(dt, false);
    S.raf = requestAnimationFrame(loop);
  }
  function ensureLoop() {
    if (reduce || S.raf || !S.open || document.hidden) return;
    S.last = 0;
    S.raf = requestAnimationFrame(loop);
  }
  function stopLoop() {
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    S.last = 0;
  }
  function renderSnap() {
    lockView(); paint(0, true);
  }

  /* ---------- 아래 설명 시트 ---------- */
  function showCard(id) {
    const n = id && NODE[id];
    info.classList.toggle('is-dhamma', id === 'dhamma');
    for (const x of ALL) {
      const sel = S.mode !== 'pond' && x.id === id;
      x.el.classList.toggle('is-sel', sel);
      const base = x.title + (x.shownCount > 0 ? ' · ' + x.shownCount + '개 연결' : '');
      x.el.setAttribute('aria-label', sel && S.mode === 'focus' ? base + ' · 한 번 누르면 이전으로, 두 번 누르면 처음으로' : base);
    }
    backHintEl.hidden = !(n && S.mode === 'focus');
    if (!n) {
      crumbEl.textContent = '';
      titleEl.textContent = '찾는 가르침이 없어요';
      descEl.textContent = '다른 낱말로 한 번 더 찾아보세요. 예: 갈애, 팔정도, 오온';
      verseEl.textContent = '';
      verseEl.hidden = true;
      linkRow.textContent = '';
      linkRow.hidden = true;
      renderNotes(null);
      return;
    }
    S.sel = id;
    const path = [];
    let p = n.parent;
    while (p) { path.unshift(NODE[p].title); p = NODE[p].parent; }
    let crumb = path.length ? ('길 · ' + path.join(' › ')) : '연못 위에 떠 있는 가르침';
    if (S.mode === 'search' && S.matches.length > 1) crumb = '검색 결과 ' + S.matches.length + '곳 · ' + crumb;
    crumbEl.textContent = crumb;
    titleEl.textContent = cardTitle(n);
    descEl.textContent = n.desc;
    verseEl.textContent = n.verse;
    verseEl.hidden = false;
    linkRow.textContent = '';
    const nbs = neighborsForSheet(n.id);
    if (nbs.length) {
      linkRow.hidden = false;
      const cap = document.createElement('span');
      cap.className = 'dg-links-cap';
      cap.textContent = '이어진 가르침';
      linkRow.appendChild(cap);
      for (const item of nbs) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dg-jump' + (item.kind === 'link' ? ' is-link' : '');
        b.textContent = NODE[item.id].title;
        b.setAttribute('aria-label', NODE[item.id].title + ' — 눌러서 이동');
        b.addEventListener('click', () => jumpTo(item.id));
        linkRow.appendChild(b);
      }
    } else linkRow.hidden = true;
    renderNotes(NOTES[n.id] || null);
  }
  /* 니까야 각주 연결 — diagram-links.json 에서 맞은 각주만 조용히 보여 준다.
     편수(seq)는 글자 배지로만 두고 니까야로 가는 링크는 아직 달지 않는다 */
  function renderNotes(rows) {
    notesEl.textContent = '';
    if (!rows || !rows.length) { notesEl.hidden = true; return; }
    notesEl.hidden = false;
    const cap = document.createElement('div');
    cap.className = 'dg-notes-cap';
    cap.textContent = '니까야 각주 연결';
    notesEl.appendChild(cap);
    for (const r of rows) {
      const box = document.createElement('div');
      box.className = 'dg-note';
      const head = document.createElement('div');
      head.className = 'dg-note-head';
      const w = document.createElement('span');
      w.className = 'dg-note-word';
      w.textContent = r.word;
      const sq = document.createElement('span');
      sq.className = 'dg-note-seq';
      sq.textContent = r.seq + '편';
      head.appendChild(w); head.appendChild(sq);
      const p = document.createElement('p');
      p.className = 'dg-note-text';
      p.textContent = r.text;
      box.appendChild(head); box.appendChild(p);
      notesEl.appendChild(box);
    }
  }
  /* 설명 카드는 연못 원 바로 아래 보통 흐름에 놓인다.
     페이지 스크롤을 저절로 움직이지 않는다(위쪽 머리글이 제자리에 있게) */
  let sheetHideTimer = 0;
  function showSheet() {
    if (sheetHideTimer) { clearTimeout(sheetHideTimer); sheetHideTimer = 0; }
    info.setAttribute('aria-hidden', 'false');
    if (S.sheet) return;
    S.sheet = true;
    if (info.hidden) {
      info.hidden = false;
      if (!reduce) void info.offsetWidth;
    }
    info.classList.add('is-open');
  }
  function hideSheet() {
    S.sheet = false;
    info.setAttribute('aria-hidden', 'true');
    info.classList.remove('is-open');
    if (sheetHideTimer) { clearTimeout(sheetHideTimer); sheetHideTimer = 0; }
    if (info.hidden) return;
    if (reduce) { info.hidden = true; return; }
    sheetHideTimer = setTimeout(() => {
      sheetHideTimer = 0;
      if (!S.sheet) info.hidden = true;
    }, 240);
  }

  /* ---------- 상단 흔적 칩 ---------- */
  function renderTrail() {
    const show = S.mode === 'focus' && S.trail.length > 0;
    trailEl.classList.toggle('is-empty', !show);
    trailEl.textContent = '';
    if (!show) return;
    const home = mk('button', 'dg-trail-chip dg-trail-home', '', '연못');
    home.type = 'button';
    home.setAttribute('aria-label', '연못 전체 보기로 돌아가기');
    home.addEventListener('click', backToPond);
    trailEl.appendChild(home);
    S.trail.forEach((id, i) => {
      const sep = mk('span', 'dg-trail-sep', '', '›');
      sep.setAttribute('aria-hidden', 'true');
      trailEl.appendChild(sep);
      const cur = i === S.trail.length - 1;
      const b = mk('button', 'dg-trail-chip' + (cur ? ' is-cur' : ''), '', shortTitle(NODE[id].title));
      b.type = 'button';
      if (cur) { b.setAttribute('aria-current', 'true'); b.disabled = true; }
      else b.addEventListener('click', () => {
        S.trail = S.trail.slice(0, i + 1);
        selectNode(id, false, true);
      });
      trailEl.appendChild(b);
    });
    requestAnimationFrame(() => { try { trailEl.scrollLeft = trailEl.scrollWidth; } catch (e) {} });
  }

  /* ---------- 선택·이동 ---------- */
  function resetSearchFields() {
    S.q = ''; searchInput.value = ''; clearBtn.hidden = true;
    S.matches = []; S.anchor = null;
  }
  function popNode(id, amt) {
    if (reduce) return;
    const n = NODE[id];
    if (!n) return;
    n.js = -amt; n.jv = 0;
  }
  function selectNode(id, instant, keepTrail, fromAuto) {
    const n = NODE[id];
    if (!n) return;
    if (!fromAuto) markNodeVisitedByUser(id);
    cancelPendingBack();
    if (!reduce) spawnRipple(n, 1);
    if (!keepTrail) {
      if (S.trail[S.trail.length - 1] !== id) {
        S.trail.push(id);
        if (S.trail.length > 6) S.trail.shift();
      }
    }
    resetSearchFields();
    S.mode = 'focus'; S.focus = id; S.sel = id;
    applyLayout(!!instant);
    showCard(id);
    showSheet();
    popNode(id, 0.21);
    renderTrail();
    ensureLoop();
  }
  function jumpTo(id) { selectNode(id, false); }
  function backToPond() {
    if (!dataReady) return;
    cancelPendingBack();
    resetSearchFields();
    S.mode = 'pond'; S.focus = null; S.sel = null; S.anchor = null;
    S.trail = [];
    S.nextRipple = S.t + 1.6;
    applyLayout(false);
    hideSheet();
    renderTrail();
    ensureLoop();
  }
  function runSearch() {
    if (!dataReady) return;
    const q = searchInput.value.trim();
    clearBtn.hidden = q.length === 0;
    if (!q) {
      if (S.mode === 'search') { backToPond(); return; }
      return;
    }
    S.q = q; S.mode = 'search'; S.focus = null;
    S.matches = searchMatches(q);
    S.anchor = S.matches.length ? S.matches[0].id : null;
    S.sel = S.anchor;
    applyLayout(false);
    showCard(S.anchor);
    showSheet();
    renderTrail();
    ensureLoop();
  }
  function randomOther() {
    if (!dataReady) return;
    const cur = S.mode === 'focus' ? S.focus : S.sel;
    const id = pickRandom(ALL.map(n => n.id), cur);
    if (id) selectNode(id, false);
  }
  /* 가운데 원 한 번 탭(click) = 한 단계 이전 연결점으로 (trail에 이전 원이 없으면 연못으로).
     두 번 탭(dblclick) = 처음(연못 전체 보기)으로.
     두 탭이 겹칠 때 한 번 탭이 먼저 되돌리지 않도록, 가운데 원 한 번 탭만 240ms 쉬었다 움직이고
     그 안에 dblclick이 오면 예약을 취소하고 곧바로 연못으로 돌아간다.
     다른 원을 누를 때는 기다림 없이 바로 열린다 */
  const SINGLE_TAP_MS = 240, BACK_GUARD_MS = 280;
  let lastBackId = '', lastBackAt = 0, lastOpenId = '', lastOpenAt = 0;
  let pendingBackTimer = 0;
  function nowMs() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function cancelPendingBack() {
    if (pendingBackTimer) { clearTimeout(pendingBackTimer); pendingBackTimer = 0; }
  }
  function doStepBackFromCenter(id) {
    const now = nowMs();
    if (id === lastBackId && now - lastBackAt < BACK_GUARD_MS) return;
    lastBackId = id; lastBackAt = now;
    if (S.trail.length >= 2) {
      const prevId = S.trail[S.trail.length - 2];
      S.trail = S.trail.slice(0, S.trail.length - 1);
      selectNode(prevId, false, true);
    } else {
      backToPond();
    }
  }
  function onNodeTap(id) {
    if (id === POND_CENTER) markDhammaTapped();
    const now = nowMs();
    if (id === lastBackId && now - lastBackAt < BACK_GUARD_MS) return;
    if (S.mode === 'focus' && S.focus === id) {
      if (pendingBackTimer) return;                 /* 두 번째 탭 — dblclick이 오면 예약을 취소하고 처음으로 */
      if (id === lastOpenId && now - lastOpenAt < BACK_GUARD_MS) return;  /* 방금 연 원을 가운데로 여는 두 번째 탭 */
      pendingBackTimer = setTimeout(() => {
        pendingBackTimer = 0;
        if (S.mode === 'focus' && S.focus === id) doStepBackFromCenter(id);
      }, SINGLE_TAP_MS);
      return;
    }
    cancelPendingBack();
    lastOpenId = id; lastOpenAt = now;
    selectNode(id, false);
  }
  function onNodeDblTap(id) {
    if (!(S.mode === 'focus' && S.focus === id)) return;
    const now = nowMs();
    if (id === lastOpenId && now - lastOpenAt < BACK_GUARD_MS) return;   /* 다른 원을 두 번 빠르게 눌러 연 경우 */
    cancelPendingBack();
    lastBackId = id; lastBackAt = now;
    backToPond();
  }

  /* ---------- 끌기·핀치·휠 없음 ----------
     손가락 확대·끌기·휠 확대를 두지 않는다. 연못 위에서는 페이지 세로 스크롤과
     원 탭(click)만 받는다 — 확대가 없으니 큰 원과 작은 원들이 함께 확 커지지 않는다 */

  /* ---------- 열 때마다 원 글씨 고르기 ----------
     노드마다 '제목' 또는 '한자 용어(정어(正語) 등)'를 무작위로 고른다.
     '법'은 고를 것이 '법' 하나뿐이라 늘 '법' 그대로다 */
  function rollLabels() {
    for (const n of ALL) {
      const ch = n.labelChoices || [n.titleLay];
      const lay = ch.length > 1 ? ch[Math.floor(Math.random() * ch.length)] : ch[0];
      n.lay = lay;
      applyLabel(n, lay);
    }
  }
  /* 사용자가 실제로 원을 눌렀거나 검색으로 골랐을 때 — 이제 탐험가다.
     state='tapped', 이번 방문에 눌렀음='1', 마지막 원=누른 원(처음 보여 준 원과 다를 때만) */
  function markNodeVisitedByUser(id) {
    if (readDhammaState() !== 'tapped') writeDhammaState('tapped');
    writeMovedLast(true);
    if (id && id !== visitStartId) writeLastNode(id);
  }
  /* '법'을 직접 눌렀을 때(가운데 원 한 번 탭 = 이전/연못으로)도 누른 것으로 적는다 */
  function markDhammaTapped() {
    markNodeVisitedByUser(POND_CENTER);
  }
  /* 첫 화면 결정 — 기기 전용 localStorage 표시만 보고 고른다.
     ① 처음: 고요한 연못의 '법' 하나(→ 'seen')
     ② '법'만 보고 나갔던 사람('seen'): '법'의 2차(일곱 기둥)를 저절로 펼친다('seen' 유지)
     ③ 탐험가('tapped'):
        · 지난 방문에 눌렀으면('1') 한 번 봐주기 — 마지막에 보던 원(dg_last_node)을 그대로
          이어 열고 곧바로 '0'으로 되돌린다(그 원이 없으면 고요한 연못)
        · 지난 방문에 누르지 않고 나갔거나 그대로 두었으면('0') '법'이 아닌 가르침 하나를
          무작위로(가능하면 지난 마지막 원과 다른 곳) 펼쳐 보여 준다 */
  function showInitial() {
    const st = readDhammaState();
    if (st === 'tapped') {
      const movedLast = readMovedLast();
      writeMovedLast(false);
      visitStartId = '';
      if (movedLast) {
        const lastId = readLastNode();
        if (lastId && NODE[lastId]) {
          visitStartId = lastId;
          selectNode(lastId, true, false, true);
          return;
        }
      } else {
        const randId = pickRandom(ALL.filter(n => n.id !== POND_CENTER).map(n => n.id), readLastNode());
        if (randId) {
          visitStartId = randId;
          writeLastNode(randId);
          selectNode(randId, false, false, true);
          return;
        }
      }
      startPondBloom();
      hideSheet();
      return;
    }
    if (st === 'seen' && NODE[POND_CENTER]) {
      visitStartId = POND_CENTER;
      selectNode(POND_CENTER, false, false, true);
      return;
    }
    writeDhammaState('seen');
    writeMovedLast(false);
    visitStartId = '';
    startPondBloom();
    hideSheet();
  }

  /* ---------- 첫 열기 데이터 읽기 ---------- */
  function ensureData() {
    if (dataReady || loadingPromise) return;
    emptyEl.hidden = false;
    emptyEl.textContent = '가르침 지도를 불러오는 중…';
    loadingPromise = loadDiagramData().then(function (res) {
      loadingPromise = null;
      if (!res || !res.data || !res.data.nodes) throw new Error('empty diagram data');
      NOTES = (res.links && res.links.nodes) || {};
      buildSeedDots(res.seeds);
      buildNodes(res.data);
      emptyEl.hidden = true;
      if (!S.open) return;
      resetSearchFields();
      S.trail = []; S.mode = 'pond'; S.focus = null; S.sel = null; S.anchor = null;
    resetView();
      rollLabels();
      showInitial();
      renderTrail();
      ensureLoop();
    }).catch(function () {
      loadingPromise = null;
      if (!S.open) return;
      emptyEl.hidden = false;
      emptyEl.textContent = '가르침 지도를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요';
    });
  }

  /* ---------- 처음 열 때 꽃피듯 퍼지기 ----------
     연못의 원들을 가운데 (200,200) 둘레에 살짝 흩어 모아 두었다가
     안쪽 고리부터 조금씩 늦춰 제자리로 스프링처럼 피어나게 한다.
     모션 줄이기(prefers-reduced-motion)면 곧바로 제자리에 둔다 */
  function startPondBloom() {
    if (reduce) { applyLayout(true); return; }
    applyLayout(false);
    S.nextRipple = S.t + 1.6;
    const order = S.visible.slice().sort(function (a, b) {
      const ra = (POND_SLOT[a.id] && POND_SLOT[a.id].r) || 0;
      const rb = (POND_SLOT[b.id] && POND_SLOT[b.id].r) || 0;
      return ra - rb;
    });
    let k = 0;
    for (const n of order) {
      const a = Math.random() * Math.PI * 2;
      const rad = 4 + Math.random() * 22;
      n.x = C + rad * Math.cos(a); n.y = C + rad * Math.sin(a);
      n.vx = 0; n.vy = 0; n.sc = 0.45; n.scv = 0; n.scT = 0.45; n.js = 0; n.jv = 0;
      n.bloomAt = S.t + 0.08 + k * 0.035 + Math.random() * 0.03;
      k++;
    }
    paint(0, false);
  }

  /* ---------- 열기·닫기 ---------- */
  function open() {
    if (S.open) return;
    cancelPendingBack();
    S.open = true; S.t = 0; S.last = 0;
    syncGradColors();
    resetSearchFields();
    S.trail = []; S.mode = 'pond'; S.focus = null; S.sel = null; S.anchor = null;
    panelEl.hidden = false;
    if (!dataReady) {
      ensureData();
      return;
    }
    rollLabels();
    showInitial();
    renderTrail();
    ensureLoop();
  }
  function close() {
    if (!S.open) return;
    cancelPendingBack();
    S.open = false;
    hideSheet();
    stopLoop();
    clearRipples();
    panelEl.hidden = true;
    const opener = document.getElementById('openDiagramBtn');
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }
  function requestClose() {
    if (!S.open) return;
    close();
    onClose();
  }

  sheetClose.addEventListener('click', hideSheet);
  document.addEventListener('click', e => {
    if (!S.open || !S.sheet) return;
    const t = e.target;
    if (t && t.closest && (t.closest('.dg-sheet') || t.closest('.dg-node') || t.closest('button,input,a'))) return;
    hideSheet();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !S.open) return;
    e.preventDefault(); e.stopPropagation();
    if (S.sheet) { hideSheet(); return; }
    requestClose();
  });
  /* ---------- 연못 손가락 확대·축소·끌기 ---------- */
  (function initPondZoom() {
    let gesture = null;
    let moved = false;
    let suppressClick = false;
    let lastTap = 0;
    const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const mid = (a, b) => ({ x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
    const clientToSvg = (cx, cy) => {
      const r = svg.getBoundingClientRect();
      const w = 400 / Z.s;
      const x0 = 200 + Z.x - w / 2;
      const y0 = 200 + Z.y - w / 2;
      return {
        x: x0 + (cx - r.left) / (r.width || 1) * w,
        y: y0 + (cy - r.top) / (r.height || 1) * w
      };
    };
    const zoomAt = (newScale, cx, cy) => {
      const before = clientToSvg(cx, cy);
      const r = svg.getBoundingClientRect();
      Z.s = Math.max(Z_MIN, Math.min(Z_MAX, newScale));
      const w = 400 / Z.s;
      const fx = (cx - r.left) / (r.width || 1);
      const fy = (cy - r.top) / (r.height || 1);
      Z.x = before.x - fx * w + w / 2 - 200;
      Z.y = before.y - fy * w + w / 2 - 200;
      applyView();
    };
    stage.addEventListener('touchstart', e => {
      if (!S.open) return;
      if (e.touches.length === 2) {
        moved = true;
        const m = mid(e.touches[0], e.touches[1]);
        gesture = {
          mode: 'pinch',
          d0: dist(e.touches[0], e.touches[1]) || 1,
          s0: Z.s,
          m0: m,
          x0: Z.x,
          y0: Z.y
        };
        e.preventDefault();
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        moved = false;
        gesture = {
          mode: Z.s > 1.01 ? 'pan' : 'tap',
          cx: t.clientX,
          cy: t.clientY,
          x0: Z.x,
          y0: Z.y
        };
      }
    }, { passive: false });
    stage.addEventListener('touchmove', e => {
      if (!S.open || !gesture) return;
      if (e.touches.length === 2 && gesture.mode === 'pinch') {
        const d = dist(e.touches[0], e.touches[1]) || 1;
        const m = mid(e.touches[0], e.touches[1]);
        const r = svg.getBoundingClientRect();
        const prevW = 400 / gesture.s0;
        const nextS = Math.max(Z_MIN, Math.min(Z_MAX, gesture.s0 * (d / gesture.d0)));
        const nextW = 400 / nextS;
        const fx0 = (gesture.m0.x - r.left) / (r.width || 1);
        const fy0 = (gesture.m0.y - r.top) / (r.height || 1);
        const anchorX = (200 + gesture.x0 - prevW / 2) + fx0 * prevW;
        const anchorY = (200 + gesture.y0 - prevW / 2) + fy0 * prevW;
        const fx1 = (m.x - r.left) / (r.width || 1);
        const fy1 = (m.y - r.top) / (r.height || 1);
        Z.s = nextS;
        Z.x = anchorX - fx1 * nextW + nextW / 2 - 200;
        Z.y = anchorY - fy1 * nextW + nextW / 2 - 200;
        moved = true;
        applyView();
        e.preventDefault();
      } else if (e.touches.length === 1 && gesture.mode === 'pan') {
        const t = e.touches[0];
        const dx = t.clientX - gesture.cx;
        const dy = t.clientY - gesture.cy;
        if (Math.hypot(dx, dy) > 6) moved = true;
        const r = svg.getBoundingClientRect();
        const w = 400 / Z.s;
        Z.x = gesture.x0 - dx / (r.width || 1) * w;
        Z.y = gesture.y0 - dy / (r.height || 1) * w;
        applyView();
        e.preventDefault();
      }
    }, { passive: false });
    stage.addEventListener('touchend', e => {
      if (!gesture) return;
      if (e.touches.length === 0) {
        if (moved) {
          suppressClick = true;
          setTimeout(() => { suppressClick = false; }, 120);
        } else if (gesture.mode === 'tap' || gesture.mode === 'pan') {
          const target = e.target;
          const onNode = target && target.closest && target.closest('.dg-node');
          const now = Date.now();
          if (!onNode && now - lastTap < 280) {
            if (Z.s > 1.2) resetView();
            else zoomAt(2.1, gesture.cx, gesture.cy);
            suppressClick = true;
            setTimeout(() => { suppressClick = false; }, 120);
            lastTap = 0;
          } else if (!onNode) {
            lastTap = now;
          }
        }
        gesture = null;
      } else if (e.touches.length === 1 && gesture.mode === 'pinch') {
        const t = e.touches[0];
        gesture = {
          mode: Z.s > 1.01 ? 'pan' : 'tap',
          cx: t.clientX,
          cy: t.clientY,
          x0: Z.x,
          y0: Z.y
        };
      }
    }, { passive: true });
    stage.addEventListener('touchcancel', () => { gesture = null; }, { passive: true });
    stage.addEventListener('click', e => {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
        suppressClick = false;
      }
    }, true);
    stage.addEventListener('wheel', e => {
      if (!S.open) return;
      if (!e.ctrlKey && Z.s <= 1.01 && e.deltaY > 0) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      zoomAt(Z.s * factor, e.clientX, e.clientY);
    }, { passive: false });
  })();
  pondBtn.addEventListener('click', () => { resetView(); backToPond(); });
  randomBtn.addEventListener('click', randomOther);
  searchInput.addEventListener('input', runSearch);
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (S.mode === 'search' && S.matches.length) selectNode(S.anchor || S.matches[0].id, false);
    }
  });
  clearBtn.addEventListener('click', () => { searchInput.value = ''; runSearch(); try { searchInput.focus(); } catch (e) {} });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop(); else if (S.open) ensureLoop();
  });
  if (RM) {
    const onRm = () => {
      reduce = !!RM.matches;
      if (reduce) { stopLoop(); clearRipples(); renderSnap(); }
      else if (S.open) ensureLoop();
    };
    if (RM.addEventListener) RM.addEventListener('change', onRm);
    else if (RM.addListener) RM.addListener(onRm);
  }

  return { open, close, isOpen: () => S.open, svg,
           get focusId() { return S.focus; }, get selId() { return S.sel; }, get sheetOpen() { return S.sheet; } };
}
