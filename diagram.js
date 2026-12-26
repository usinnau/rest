/* ============================================================
   살아있는 연꽃 다이어그램 — 전용 페이지 모듈 (diagram.js)
   · index.html이 버튼을 누를 때만 동적 import('./diagram.js?v=...') 함 (평소 0KB)
   · 인라인 SVG만 사용 (외부 라이브러리·이미지 0KB)
   · 보기 전용 — 아무것도 저장하지 않음 (저장소·요청·전송 없음)
   · 2026-12-26: 누르면 스프링으로 탱글하게 가운데로 오는 꽃잎 별자리
     (감쇠 스프링 카메라·젤리 스쿼시, 연못 물결, 꽃잎 배치, 흐르는 점선,
      흔적 칩, 끌기·핀치 확대, 밤 사찰 다크 팔레트)
   ============================================================ */
const NS = 'http://www.w3.org/2000/svg';
const C = 200, POND_R = 186;
const VB_BASE = 400;       /* 평소 1.0× */
const VB_MIN = 258;        /* 가장 가까이 */
const W_MIN = 140, W_MAX = 480;

/* 감쇠 스프링 상수 (k: 되돌리는 힘, c: 감쇠) */
const SPR = {
  camK: 46, camC: 10.5,     /* 카메라 — 살짝 넘었다가 고요히 멎음 */
  posK: 105, posC: 12,      /* 원의 자리 — 탱글하게 한 번 넘침 */
  scK: 190, scC: 17,        /* 선택된 원의 크기 */
  jK: 330, jC: 11           /* 젤리 — 누를 때 찌그러졌다가 통통 */
};

const DEFS = [
  {id:'four-noble-truths', title:'사성제', count:4,
   desc:'부처님께서 처음 설하신 네 가지 거룩한 진리. 괴로움을 있는 그대로 알고, 그 원인을 끊고, 소멸을 이루고, 길을 닦아 갑니다. 치우침 없는 중도(中道)의 가르침이 사성제와 팔정도로 펼쳐집니다.',
   verse:'괴로움을 알고, 그 원인을 끊고, 소멸을 이루며, 길을 닦는 네 가지 진리 — 중도의 가르침입니다.',
   children:['truth-dukkha','truth-origin','truth-cessation','truth-path'], links:['three-trainings','three-marks']},
  {id:'truth-dukkha', title:'고(괴로움)', count:5,
   desc:'살아 있음에 따라붙는 불만족과 짐. 나고·늙고·병들고·죽는 것, 좋아하는 것과 헤어지고 싫은 것과 만나는 것이 모두 괴로움입니다. 오온(색·수·상·행·식)을 나라 여겨 집착(취)하면 탐진치(탐욕·성냄·어리석음)와 번뇌가 따라옵니다.',
   verse:'괴로움은 있는 그대로 알아야 할 진리입니다.',
   children:['khandha-form','khandha-feeling','khandha-perception','khandha-formation','khandha-consciousness'], links:['mark-dukkha']},
  {id:'truth-origin', title:'집(원인)', count:3,
   desc:'괴로움이 일어나는 까닭은 갈애(목마른 갈망). 욕애(감각적 욕망), 유애(존재하려는 바람), 무유애(존재하지 않으려는 바람)의 세 갈래입니다. 연기(12연기: 무명·행·식·명색·육입·촉·수·애·취·유·생·노사)의 고리에서 갈애와 집착(취)이 괴로움을 이어 갑니다.',
   verse:'괴로움의 원인은 갈애와 집착(취)이며, 이것을 끊어야 할 진리입니다.',
   children:['craving-sensual','craving-being','craving-nonbeing'], links:['truth-cessation']},
  {id:'truth-cessation', title:'멸(소멸)', count:1,
   desc:'갈애가 남김없이 사라진 고요한 자리, 열반. 거기에는 괴로움도, 그것을 낳던 갈망도, 번뇌의 불길도 함께 꺼져 해탈이라 부릅니다.',
   verse:'괴로움의 소멸인 열반은 이루어야 할 진리입니다.',
   children:['nibbana'], links:['truth-origin','training-mind']},
  {id:'truth-path', title:'도(길)', count:8,
   desc:'열반에 이르는 여덟 갈래의 바른 길, 팔정도. 중도이며, 계율·선정·지혜 삼학(三學)으로 묶어 닦습니다. 여덟 갈래가 서로 받쳐 주어 한 몸처럼 자랍니다.',
   verse:'괴로움의 소멸로 가는 팔정도는 삼학으로 묶어 닦는 진리입니다.',
   children:['path-view','path-thought','path-speech','path-action','path-livelihood','path-effort','path-mindfulness','path-concentration'], links:['three-trainings']},
  {id:'khandha-form', title:'색', count:0,
   desc:'몸과 물질, 그리고 감각 기관에 닿는 모든 형상. 오온 가운데 물질의 무리입니다.',
   verse:'색은 몸과 물질의 무리입니다.', children:[], links:['mark-notself']},
  {id:'khandha-feeling', title:'수', count:0,
   desc:'느낌. 즐겁고, 괴롭고, 즐겁지도 괴롭지도 않은 느낌으로 받아들입니다.',
   verse:'수는 받아들이는 느낌의 무리입니다.', children:[], links:['mark-notself']},
  {id:'khandha-perception', title:'상', count:0,
   desc:'알아차리고 이름 붙이는 것. 보고 들은 것을 빨강, 소리처럼 분별해 냅니다.',
   verse:'상은 알아차려 이름 짓는 무리입니다.', children:[], links:['mark-notself']},
  {id:'khandha-formation', title:'행', count:0,
   desc:'마음이 지어 내는 뜻과 습관. 의지하고 결정하고 쌓아 가는 무리입니다.',
   verse:'행은 마음이 지어 내는 무리입니다.', children:[], links:['mark-notself']},
  {id:'khandha-consciousness', title:'식', count:0,
   desc:'무엇을 알아차리는 마음(알아차림의 바탕). 눈으로 보고 귀로 듣는 그 자리의 앎입니다.',
   verse:'식은 알아차리는 마음의 무리입니다.', children:[], links:['mark-notself']},
  {id:'craving-sensual', title:'감각적 욕망', count:0,
   desc:'눈·귀·코·혀·몸의 감각을 좇는 갈망, 욕애(欲愛). 보고 듣고 맛보고자 하는 가려움입니다.',
   verse:'감각적 욕망은 감각을 좇는 갈애입니다.', children:[], links:['truth-cessation']},
  {id:'craving-being', title:'존재', count:0,
   desc:'있고 싶은 바람, 유애(有愛). 내가 있게 되리라 하며 존재를 붙잡는 갈망입니다.',
   verse:'존재의 갈애는 있고자 하는 바람입니다.', children:[], links:['truth-cessation']},
  {id:'craving-nonbeing', title:'비존재', count:0,
   desc:'없어지고 싶은 바람, 무유애(無有愛). 내가 없게 되리라 하며 사라지려는 갈망입니다.',
   verse:'비존재의 갈애는 없어지고자 하는 바람입니다.', children:[], links:['truth-cessation']},
  {id:'nibbana', title:'열반', count:0,
   desc:'탐·진·치가 완전히 꺼진 고요한 평화, 열반. 나고 죽음의 굴레를 벗어난 해탈의 자리이며, 부처님께서 가리키신 끝자락입니다.',
   verse:'열반은 고요하고 꺼지지 않는 해탈의 평화입니다.', children:[], links:['truth-cessation','training-wisdom']},
  {id:'path-view', title:'바른 견해', count:0,
   desc:'사성제를 있는 그대로 보는 바른 앎(지혜). 괴로움과 그 길을 바르게 봅니다.',
   verse:'바른 견해는 사성제를 바르게 보는 앎입니다.', children:[], links:['training-wisdom']},
  {id:'path-thought', title:'바른 사유', count:0,
   desc:'집착과 악의와 해침을 떠난 생각. 벗어나려는 생각, 자애와 비해(자비)의 생각입니다.',
   verse:'바른 사유는 집착과 해침을 떠난 생각입니다.', children:[], links:['training-wisdom']},
  {id:'path-speech', title:'바른 말', count:0,
   desc:'거짓말·이간질·욕설·쓸데없는 말을 삼가는 바른 말입니다.',
   verse:'바른 말은 네 가지 그릇된 말을 삼가는 것입니다.', children:[], links:['training-virtue']},
  {id:'path-action', title:'바른 행위', count:0,
   desc:'생명을 죽이지 않고, 훔치지 않고, 그릇된 성행위를 하지 않는 바른 몸가짐입니다.',
   verse:'바른 행위는 몸으로 짓는 세 가지 그릇됨을 삼가는 것입니다.', children:[], links:['training-virtue']},
  {id:'path-livelihood', title:'바른 생계', count:0,
   desc:'그릇된 벌이를 떠나 정직하게 목숨을 잇는 바른 생활입니다.',
   verse:'바른 생계는 그릇된 벌이를 떠난 정직한 삶입니다.', children:[], links:['training-virtue']},
  {id:'path-effort', title:'바른 정진', count:0,
   desc:'아직 일어나지 않은 나쁜 것을 막고, 이미 일어난 것을 쉬게 하며, 좋은 것을 일으키고 지키는 힘입니다.',
   verse:'바른 정진은 게으름을 쫓고 선을 키우는 힘입니다.', children:[], links:['training-mind']},
  {id:'path-mindfulness', title:'바른 마음챙김', count:0,
   desc:'몸·느낌·마음·법의 사념처(신·수·심·법)를 지금 여기에서 또렷이 살피는 알아차림, 마음챙김입니다.',
   verse:'바른 마음챙김은 사념처(신·수·심·법)를 또렷이 알아차리는 것입니다.', children:[], links:['training-mind']},
  {id:'path-concentration', title:'바른 삼매', count:0,
   desc:'마음이 한곳에 흔들리지 않고 가라앉아 고요해지는 바른 삼매(선정)입니다.',
   verse:'바른 삼매는 마음이 흔들림 없이 가라앉는 것입니다.', children:[], links:['training-mind']},
  {id:'three-trainings', title:'삼학', count:3,
   desc:'부처님의 길을 이루는 세 가지 배움 — 계율, 선정, 지혜. 팔정도도 이 셋으로 나누어 살펴볼 수 있습니다.',
   verse:'계율과 선정과 지혜, 세 배움이 함께 자라야 합니다.',
   children:['training-virtue','training-mind','training-wisdom'], links:['truth-path']},
  {id:'training-virtue', title:'계율', count:0,
   desc:'몸과 말을 바르게 지키는 계율(지계). 팔정도의 바른 말·바른 행위·바른 생계가 여기에 들며, 보시와 함께 자비를 실천하는 바탕이 됩니다.',
   verse:'계율(지계)은 몸과 말을 바르게 지키고 보시로 베푸는 배움입니다.', children:[], links:['path-speech','path-action','path-livelihood']},
  {id:'training-mind', title:'선정', count:0,
   desc:'마음을 고요히 가라앉히는 선정(삼매)의 배움. 자·비·희·사의 사무량심을 닦는 자리이기도 하며, 팔정도의 바른 정진·바른 마음챙김·바른 삼매가 여기에 듭니다.',
   verse:'선정은 사무량심(자·비·희·사)과 함께 마음을 가라앉히는 배움입니다.', children:[], links:['path-effort','path-mindfulness','path-concentration']},
  {id:'training-wisdom', title:'지혜', count:0,
   desc:'있는 그대로 꿰뚫어 보는 지혜. 팔정도의 바른 견해·바른 사유가 여기에 들며, 번뇌를 끊고 해탈로 이끕니다.',
   verse:'지혜는 있는 그대로 꿰뚫어 보고 해탈로 이끄는 배움입니다.', children:[], links:['path-view','path-thought','nibbana']},
  {id:'three-marks', title:'삼법인', count:3,
   desc:'모든 지어진 것에 함께하는 세 가지 표식 — 무상, 고, 무아. 업과 인과로 지어진 것이므로 변하고, 붙잡으면 괴롭고, 어디에도 변치 않는 내가 없습니다. 이것을 보면 집착이 가벼워집니다.',
   verse:'무상하고, 변하는 것에 기대면 괴롭고, 어디에도 변치 않는 내가 없습니다.',
   children:['mark-impermanence','mark-dukkha','mark-notself'], links:['four-noble-truths']},
  {id:'mark-impermanence', title:'무상', count:0,
   desc:'업과 인과로 지어진 모든 것은 변하고 흘러간다. 머무는 것 같아도 한순간도 그대로인 것이 없습니다.',
   verse:'일체의 지어진 것은 덧없이 변합니다.', children:[], links:['four-noble-truths']},
  {id:'mark-dukkha', title:'고(삼법인)', count:0,
   desc:'변하는 것에 기대면 괴로움이 따른다. 무상한 것을 붙잡으려는 집착의 자리에 괴로움과 번뇌가 있습니다.',
   verse:'변하는 것에 기댄 자리에 괴로움이 있습니다.', children:[], links:['truth-dukkha']},
  {id:'mark-notself', title:'무아', count:0,
   desc:'오온(색·수·상·행·식) 어디에도 변하지 않는 나라 할 만한 것이 없다. 몸도 느낌도 마음도 지어진 무리일 뿐입니다.',
   verse:'모든 법에는 변치 않는 내가 없습니다.', children:[], links:['khandha-consciousness','khandha-form']}
];

/* 평소 '전체 둥둥 보기' 연못에 뜨는 노드: [시작 각도(°), 궤도 반지름, 각속도(rad/s)] */
const AMB = {
  'four-noble-truths': [240, 58, 0.012],
  'truth-dukkha': [155, 124, -0.017],
  'truth-origin': [192, 134, 0.019],
  'truth-cessation': [228, 118, -0.021],
  'truth-path': [120, 126, 0.015],
  'three-trainings': [62, 100, -0.013],
  'training-virtue': [22, 142, 0.018],
  'training-mind': [56, 150, -0.016],
  'training-wisdom': [96, 142, 0.020],
  'three-marks': [300, 100, 0.014],
  'mark-impermanence': [265, 142, -0.019],
  'mark-dukkha': [300, 144, 0.017],
  'mark-notself': [336, 142, -0.018]
};
const AMBIENT_IDS = Object.keys(AMB);

/* 평소 '전체 둥둥 보기' 연꽃 별자리 — 서로 겹치지 않는 세 겹 배치
   (가운데 사성제 · 안쪽 꽃잎 6 · 바깥 꽃잎 6, 온 별자리가 아주 느리게 함께 돈다) */
const POND_CENTER = 'four-noble-truths';
const POND_LAYERS = [
  { r: 110, a0: -90, ids: ['truth-dukkha', 'truth-origin', 'truth-cessation', 'truth-path', 'three-trainings', 'three-marks'] },
  { r: 158, a0: -60, ids: ['training-virtue', 'training-mind', 'training-wisdom', 'mark-impermanence', 'mark-dukkha', 'mark-notself'] }
];
const POND_SLOT = {};
POND_LAYERS.forEach((L, li) => L.ids.forEach((id, i) => {
  POND_SLOT[id] = { r: L.r, a0: L.a0 + i * 60, ph: i * 1.7 + li * 0.9 };
}));
POND_SLOT[POND_CENTER] = { r: 0, a0: 0, ph: 0 };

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
  --dg-sheet:#F7F1E6;--dg-border:rgba(36,33,29,.13);--dg-btn:#F3EDE2;--dg-trail:#F3EDE2;
  --dg-sheet-shadow:0 -12px 34px rgba(36,33,29,.18);--dg-shadow:0 12px 32px rgba(36,33,29,.20);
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
  --dg-sheet:#1d211c;--dg-border:#3a4339;--dg-btn:#262c25;--dg-trail:#262c25;
  --dg-sheet-shadow:0 -14px 38px rgba(0,0,0,.58);--dg-shadow:0 12px 32px rgba(0,0,0,.55)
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
    --dg-sheet:#1d211c;--dg-border:#3a4339;--dg-btn:#262c25;--dg-trail:#262c25;
    --dg-sheet-shadow:0 -14px 38px rgba(0,0,0,.58);--dg-shadow:0 12px 32px rgba(0,0,0,.55)
  }
}
#diagramPanel[hidden]{display:none!important}
/* 삼성 인터넷 강제 다크모드 호환 : 테마에 맞는 색을 이미 쓰고 있으니 브라우저가 색을 뒤집지 않게 한다 */
#diagramPanel{color-scheme:light}
html[data-theme="dark"] #diagramPanel{color-scheme:dark}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) #diagramPanel{color-scheme:dark}}
.dg-svg,.dg-sheet,.dg-node{forced-color-adjust:none}
#diagramPanel .dg-page{width:100%;max-width:560px;margin:0 auto;padding:2px 0 26px;color:var(--dg-ink);text-align:left}
.dg-top{display:flex;align-items:center;gap:8px;margin-bottom:2px}
.dg-back{flex:none;display:inline-flex;align-items:center;gap:4px;height:36px;padding:0 14px 0 11px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:13.5px;font-weight:600;line-height:1;cursor:pointer;white-space:nowrap;transition:transform .12s ease,background .15s ease}
.dg-back:active{background:var(--dg-gold-soft);transform:scale(.96)}
.dg-top-mid{flex:1;min-width:0;text-align:center;padding-right:76px}
.dg-page-title{margin:0;font-family:var(--serif);font-size:19px;font-weight:700;letter-spacing:.05em;color:var(--dg-ink);line-height:1.3}
.dg-sub{margin:1px 0 0;font-size:11.5px;color:var(--dg-muted);letter-spacing:.02em}
.dg-trail{display:flex;align-items:center;gap:3px;margin:6px 0 0;padding:2px 2px 4px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;white-space:nowrap}
.dg-trail::-webkit-scrollbar{display:none}
.dg-trail[hidden]{display:none!important}
.dg-trail-chip{flex:none;padding:4px 10px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-trail);color:var(--dg-ink);font:inherit;font-size:11.5px;font-weight:600;line-height:1.5;letter-spacing:.01em;cursor:pointer;white-space:nowrap;transition:transform .12s ease,background .15s ease}
.dg-trail-chip:active{transform:scale(.95);background:var(--dg-gold-soft)}
.dg-trail-chip.dg-trail-home{color:var(--dg-count)}
.dg-trail-chip.is-cur{border-color:var(--dg-sel-stroke);background:var(--dg-gold-soft);color:var(--dg-ink);cursor:default}
.dg-trail-sep{flex:none;color:var(--dg-muted);font-size:11px;opacity:.7;padding:0 1px}
.dg-search-row{position:relative;display:flex;align-items:center;margin:10px 0 8px}
#dgSearch{flex:1;min-width:0;width:100%;padding:10px 38px 10px 15px;border:1px solid var(--dg-border);border-radius:999px;background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:13.5px;line-height:1.35;outline:none;-webkit-appearance:none;appearance:none;caret-color:var(--dg-sel-stroke)}
#dgSearch::placeholder{color:var(--dg-muted);opacity:.9}
#dgSearch:focus{border-color:var(--dg-sel-stroke);box-shadow:0 0 0 2px var(--dg-gold-soft)}
.dg-search-clear{position:absolute;right:5px;width:30px;height:30px;border:0;border-radius:50%;background:transparent;color:var(--dg-muted);font-size:14px;line-height:1;cursor:pointer;display:grid;place-items:center}
.dg-search-clear[hidden]{display:none!important}
.dg-tools{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:2px}
.dg-chip{padding:7px 13px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:12.5px;line-height:1.4;cursor:pointer;white-space:nowrap;transition:transform .12s ease,background .15s ease}
.dg-chip:active{background:var(--dg-gold-soft);transform:scale(.96)}
.dg-stage{position:relative;width:100%;max-width:460px;margin:2px auto 0;aspect-ratio:1/1}
.dg-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block;touch-action:pan-y pinch-zoom;cursor:grab;-webkit-user-drag:none}
.dg-svg.is-dragging{cursor:grabbing}
.dg-pond-edge{fill:none;stroke:var(--dg-line);stroke-width:1.4;stroke-dasharray:1.5 7;stroke-linecap:round}
.dg-pond-orbit{fill:none;stroke:var(--dg-pond-orbit);stroke-width:1;stroke-dasharray:1 7;stroke-linecap:round}
.dg-petal{fill:none;stroke:var(--dg-pond-line);stroke-width:.8;stroke-linejoin:round}
.dg-petal.is-alt{fill:var(--dg-petal-fill)}
.dg-star{fill:var(--dg-star)}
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
.dg-node.depth-0 .dg-c{stroke-width:2}
.dg-node.depth-2 .dg-c{stroke:var(--dg-node-stroke-2)}
.dg-node.is-sel .dg-c{fill:var(--dg-sel);stroke:var(--dg-sel-stroke);stroke-width:2.6}
.dg-ring{fill:none;stroke:var(--dg-sel-stroke);stroke-width:1.3;opacity:0}
.dg-node.is-match .dg-ring{opacity:.85;stroke-dasharray:3 5}
.dg-node.is-sel .dg-ring{opacity:.72;stroke-dasharray:none}
.dg-node text{fill:var(--dg-node-ink);font-family:var(--sans);font-weight:700;text-anchor:middle;pointer-events:none;stroke:none;text-rendering:geometricPrecision}
.dg-node.depth-0 text{font-weight:700}
.dg-node.is-sel text{fill:var(--dg-sel-ink);stroke:none}
.dg-node .dg-count{fill:var(--dg-node-count);font-weight:700}
.dg-node.is-sel .dg-count{fill:var(--dg-sel-count)}
.dg-pond-bg{fill:var(--dg-pond-b)}
.dg-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;font-size:14px;color:var(--dg-muted);line-height:1.6;pointer-events:none}
.dg-empty[hidden]{display:none!important}
.dg-sheet{position:fixed;left:50%;bottom:0;width:min(calc(100% - 16px),520px);max-height:40vh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;z-index:45;padding:18px 17px calc(16px + env(safe-area-inset-bottom,0px));border-radius:22px 22px 0 0;border:1px solid var(--dg-border);border-bottom:0;background:var(--dg-sheet);color:var(--dg-ink);box-shadow:var(--dg-sheet-shadow);opacity:0;visibility:hidden;pointer-events:none;transform:translate(-50%,106%);transition:transform .34s cubic-bezier(.22,.9,.28,1),opacity .24s ease,visibility 0s linear .34s}
.dg-sheet.is-open{opacity:1;visibility:visible;pointer-events:auto;transform:translate(-50%,0);transition:transform .34s cubic-bezier(.22,.9,.28,1),opacity .24s ease,visibility 0s}
.dg-sheet[hidden]{display:none!important}
.dg-grab{width:38px;height:4px;border-radius:999px;background:var(--dg-border);margin:-8px auto 8px}
.dg-sheet-close{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--dg-muted);font:inherit;font-size:21px;line-height:1;cursor:pointer;display:grid;place-items:center}
.dg-sheet-close:active{background:var(--dg-gold-soft)}
.dg-crumb{font-size:11.5px;letter-spacing:.04em;color:var(--dg-muted);margin-bottom:3px;padding-right:40px}
.dg-sheet h3{margin:0 0 6px;padding-right:40px;font-family:var(--serif);font-size:18px;font-weight:700;color:var(--dg-ink);letter-spacing:.02em}
.dg-desc{margin:0;font-size:14.4px;line-height:1.64;color:var(--dg-ink);word-break:keep-all}
.dg-verse{margin:9px 0 0;padding-left:11px;border-left:2px solid var(--dg-sel-stroke);font-size:13.5px;line-height:1.62;color:var(--dg-ink);word-break:keep-all}
.dg-links-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:11px}
.dg-links-row[hidden]{display:none!important}
.dg-links-cap{width:100%;font-size:11.5px;color:var(--dg-muted);letter-spacing:.03em;margin-bottom:-1px}
.dg-jump{padding:6px 12px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:12.8px;line-height:1.45;cursor:pointer;white-space:nowrap;transition:transform .12s ease,background .15s ease}
.dg-jump::after{content:" →";color:var(--dg-count)}
.dg-jump.is-link{border-color:var(--dg-sel-stroke)}
.dg-jump:active{background:var(--dg-gold-soft);transform:scale(.96)}
@media (max-width:344px){.dg-back{padding:0 11px 0 8px;font-size:12.5px}.dg-top-mid{padding-right:64px}.dg-page-title{font-size:17px}.dg-sheet h3{font-size:16.5px}.dg-desc{font-size:13.6px}.dg-chip{font-size:12px;padding:6px 11px}}
@media (prefers-reduced-motion: reduce){
  .dg-sheet{transition:opacity .12s linear,visibility 0s}
  .dg-sheet.is-open{transition:opacity .12s linear,visibility 0s}
}
`;

const fmt = v => String(Math.round(v * 100) / 100);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rubber(v, lo, hi) {
  const soft = e => 48 * Math.tanh(e * 0.32 / 48);
  if (v < lo) return lo - soft(lo - v);
  if (v > hi) return hi + soft(v - hi);
  return v;
}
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

  const top = mk('div', 'dg-top');
  const backBtn = mk('button', 'dg-back', 'dgBack', '← 돌아가기');
  backBtn.type = 'button';
  backBtn.setAttribute('aria-label', '다이어그램 닫고 이전 화면으로 돌아가기');
  const topMid = mk('div', 'dg-top-mid');
  const headTitle = mk('h2', 'dg-page-title', 'dgHeadTitle', '다이어그램');
  const subEl = mk('p', 'dg-sub', '', '연꽃 연못 위에 떠 있는 가르침 지도');
  topMid.appendChild(headTitle); topMid.appendChild(subEl);
  top.appendChild(backBtn); top.appendChild(topMid);

  const trailEl = mk('div', 'dg-trail', 'dgTrail');
  trailEl.setAttribute('aria-label', '살펴본 길');
  trailEl.hidden = true;

  const searchRow = mk('div', 'dg-search-row');
  const searchInput = mk('input', '', 'dgSearch');
  searchInput.type = 'text';
  searchInput.value = '';
  searchInput.setAttribute('inputmode', 'search');
  searchInput.setAttribute('enterkeyhint', 'search');
  searchInput.setAttribute('autocomplete', 'off');
  searchInput.setAttribute('spellcheck', 'false');
  searchInput.setAttribute('placeholder', '키워드 검색 (예: 갈애, 팔정도)');
  searchInput.setAttribute('aria-label', '다이어그램에서 가르침 빠른 검색');
  const clearBtn = mk('button', 'dg-search-clear', 'dgSearchClear', '✕');
  clearBtn.type = 'button';
  clearBtn.hidden = true;
  clearBtn.setAttribute('aria-label', '검색어 지우기');
  searchRow.appendChild(searchInput); searchRow.appendChild(clearBtn);

  const tools = mk('div', 'dg-tools');
  const pondBtn = mk('button', 'dg-chip', 'dgPondBtn', '전체 둥둥 보기');
  pondBtn.type = 'button';
  const randomBtn = mk('button', 'dg-chip', 'dgRandomBtn', '다른 곳 랜덤');
  randomBtn.type = 'button';
  tools.appendChild(pondBtn); tools.appendChild(randomBtn);

  const stage = mk('div', 'dg-stage');
  const svg = svgEl('svg', {
    id: 'dgSvg', 'class': 'dg-svg', viewBox: '0 0 400 400',
    role: 'group', 'aria-label': '연꽃 연못 위에 떠 있는 가르침 지도'
  });
  const defs = svgEl('defs');
  const pondLayer = svgEl('g', { 'class': 'dg-pond-layer', 'aria-hidden': 'true' });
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
  svg.appendChild(defs); svg.appendChild(pondLayer); svg.appendChild(ghostLayer);
  svg.appendChild(rippleLayer); svg.appendChild(linkLayer); svg.appendChild(haloLayer); svg.appendChild(nodesLayer);

  const emptyEl = mk('p', 'dg-empty', 'dgEmpty', '일치하는 가르침이 없어요');
  emptyEl.hidden = true;
  stage.appendChild(svg); stage.appendChild(emptyEl);

  const info = mk('div', 'dg-sheet', 'dgSheet');
  info.setAttribute('role', 'region');
  info.setAttribute('aria-live', 'polite');
  info.setAttribute('aria-hidden', 'true');
  const grab = mk('div', 'dg-grab');
  grab.setAttribute('aria-hidden', 'true');
  const sheetClose = mk('button', 'dg-sheet-close', 'dgSheetClose', '×');
  sheetClose.type = 'button';
  sheetClose.setAttribute('aria-label', '설명 닫기');
  const crumbEl = mk('div', 'dg-crumb', 'dgCrumb', '');
  const titleEl = mk('h3', '', 'dgTitle', '');
  const descEl = mk('p', 'dg-desc', 'dgDesc', '');
  const verseEl = mk('p', 'dg-verse', 'dgVerse', '');
  const linkRow = mk('div', 'dg-links-row', 'dgLinkRow', '');
  linkRow.hidden = true;
  info.appendChild(grab);
  info.appendChild(sheetClose);
  info.appendChild(crumbEl); info.appendChild(titleEl); info.appendChild(descEl);
  info.appendChild(verseEl); info.appendChild(linkRow);

  root.appendChild(top); root.appendChild(trailEl); root.appendChild(searchRow); root.appendChild(tools);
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

  /* ---------- 노드 데이터 ---------- */
  const NODE = {}, ALL = [];
  for (const d of DEFS) {
    const n = {
      id: d.id, title: d.title, count: d.count, desc: d.desc, verse: d.verse,
      children: d.children.slice(), links: d.links.slice(),
      parent: null, depth: 0, baseR: Math.min(48, 24 + 3 * d.count),
      x: C, y: C, vx: 0, vy: 0, tx: C, ty: C,
      sc: 1, scv: 0, scT: 1, js: 0, jv: 0,
      visible: false, el: null, gEl: null
    };
    NODE[d.id] = n; ALL.push(n);
  }
  for (const n of ALL) for (const cid of n.children) { const c = NODE[cid]; if (c) c.parent = n.id; }
  for (const n of ALL) { let p = n.parent; while (p) { n.depth++; p = NODE[p].parent; } }
  for (const n of ALL) {
    const h = hashStr(n.id);
    n.ghost = {
      ang: (h % 360) * Math.PI / 180,
      rad: 164 + (h % 15),
      sp: (h % 2 ? 1 : -1) * (0.005 + (h % 4) * 0.0015),
      size: n.count > 0 ? 4.2 : 3.0
    };
    const ge = svgEl('circle', { r: n.ghost.size.toFixed(1), 'class': 'dg-ghost' });
    ge.style.display = 'none';
    ghostLayer.appendChild(ge);
    n.gEl = ge;
  }

  const shortTitle = t => { const i = t.indexOf('('); return i > 0 ? t.slice(0, i) : t; };
  const wrapTitle = t => {
    const s = shortTitle(t), sp = s.indexOf(' ');
    return sp > 0 ? [s.slice(0, sp), s.slice(sp + 1)] : [s];
  };
  const titleFontSize = n => n.depth === 0 ? Math.max(14.5, Math.min(16, n.baseR * 0.44))
    : n.count > 0 ? Math.max(12.5, Math.min(13.5, n.baseR * 0.41))
    : Math.max(11.8, Math.min(12.6, n.baseR * 0.505));

  for (const n of ALL) {
    const g = svgEl('g', { 'class': 'dg-node depth-' + n.depth, 'data-id': n.id, transform: 'translate(200 200)', tabindex: '0', role: 'button' });
    g.setAttribute('aria-label', n.title + (n.count > 0 ? ' · ' + n.count + '개 연결' : ''));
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
    const fs = titleFontSize(n);
    const lines = wrapTitle(n.title);
    const txt = svgEl('text', { 'font-size': fs.toFixed(1), 'dominant-baseline': 'central', 'aria-hidden': 'true' });
    const y0 = lines.length > 1 ? -fs * 0.55 : (n.count > 0 ? -fs * 0.4 : 0);
    lines.forEach((ln, i) => {
      const ts = svgEl('tspan', { x: '0', y: (y0 + i * fs * 1.08).toFixed(1) });
      ts.textContent = ln;
      txt.appendChild(ts);
    });
    g.appendChild(txt);
    let cnt = null;
    if (n.count > 0) {
      const dfs = Math.max(11.2, Math.min(12, fs * 0.84));
      cnt = svgEl('text', { 'class': 'dg-count', 'font-size': dfs.toFixed(1), x: '0', y: (fs * 0.66).toFixed(1), 'dominant-baseline': 'central', 'aria-hidden': 'true' });
      cnt.textContent = String(n.count);
      g.appendChild(cnt);
    }
    g.addEventListener('click', ev => {
      ev.stopPropagation();
      if (performance.now() < suppressClickUntil) return;
      onNodeTap(n.id);
    });
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (performance.now() < suppressClickUntil) return;
        onNodeTap(n.id);
      }
    });
    nodesLayer.appendChild(g);
    n.el = g;
  }

  /* ---------- 상태 ---------- */
  const S = {
    open: false, sheet: false, mode: 'pond', focus: null, sel: null, anchor: null,
    q: '', matches: [], visible: [], ghostIds: [], links: [], ripples: [], trail: [],
    centerId: null, t: 0, last: 0, raf: 0,
    autoCam: { w: VB_BASE }, camTgt: { cx: C, cy: C, w: VB_BASE },
    mag: 1, panX: 0, panY: 0
  };
  const cam = { cx: C, cy: C, w: VB_BASE, vx: 0, vy: 0, vw: 0 };
  let suppressClickUntil = 0;
  const ptrs = new Map();
  let dragging = false, dragAnchor = null, pinch = null;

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
    return ALL.filter(n => (n.title + ' ' + n.desc + ' ' + n.verse).toLowerCase().indexOf(s) >= 0);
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
    const rO = Math.min(130, POND_R - maxO - 5);
    let rI = Math.max(rO * 0.67, center.baseR + maxI + 14);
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

  function layoutTargets() {
    for (const n of ALL) {
      n.visible = false;
      n.el.style.display = 'none';
      n.el.setAttribute('aria-hidden', 'true');
      n.el.setAttribute('tabindex', '-1');
      n.el.classList.remove('is-sel', 'is-match');
      if (n.gEl) n.gEl.style.display = 'none';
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
        } else {
          const seen = {}; seen[cid] = 1; nb = [];
          for (const m of S.matches) if (!seen[m.id]) { seen[m.id] = 1; nb.push(m.id); }
          for (const x of searchVisible(S.matches)) if (!seen[x.id]) { seen[x.id] = 1; nb.push(x.id); }
          if (nb.length > 16) nb = nb.slice(0, 16);
        }
        placeRing(cid, nb, placed);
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

  /* ---------- 카메라 ---------- */
  function setView(cx, cy, w) {
    svg.setAttribute('viewBox', fmt(cx - w / 2) + ' ' + fmt(cy - w / 2) + ' ' + fmt(w) + ' ' + fmt(w));
  }
  function computeAutoCam() {
    if (S.mode === 'pond' || !S.visible.length) { S.autoCam = { w: VB_BASE }; return; }
    let R = 0;
    for (const n of S.visible) {
      const d = Math.hypot(n.tx - C, n.ty - C) + n.baseR;
      if (d > R) R = d;
    }
    S.autoCam = { w: Math.max(VB_MIN, Math.min(VB_BASE, 2 * R + 34)) };
  }
  function panBounds(w) {
    const h = w / 2, m = 26;
    let lo = h - m, hi = 400 - h + m;
    if (lo > hi) { lo = hi = C; }
    return { x0: lo - C, x1: hi - C, y0: lo - C, y1: hi - C };
  }
  function updateCamTarget() {
    const w = clamp(S.autoCam.w / S.mag, W_MIN, W_MAX);
    S.camTgt.cx = C + S.panX;
    S.camTgt.cy = C + S.panY;
    S.camTgt.w = w;
  }
  function snapCamToTarget() {
    cam.cx = S.camTgt.cx; cam.cy = S.camTgt.cy; cam.w = S.camTgt.w;
    cam.vx = 0; cam.vy = 0; cam.vw = 0;
    setView(cam.cx, cam.cy, cam.w);
  }
  function syncTransformToCam() {
    S.mag = S.autoCam.w / cam.w;
    S.panX = cam.cx - C; S.panY = cam.cy - C;
  }
  function stepCam(dt) {
    const t = S.camTgt;
    const n = Math.min(3, Math.max(1, Math.ceil(dt / 0.0166)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      cam.vx += ((t.cx - cam.cx) * SPR.camK - cam.vx * SPR.camC) * h; cam.cx += cam.vx * h;
      cam.vy += ((t.cy - cam.cy) * SPR.camK - cam.vy * SPR.camC) * h; cam.cy += cam.vy * h;
      cam.vw += ((t.w - cam.w) * SPR.camK - cam.vw * SPR.camC) * h; cam.w += cam.vw * h;
    }
    if (Math.abs(t.cx - cam.cx) < 0.03 && Math.abs(t.cy - cam.cy) < 0.03 && Math.abs(t.w - cam.w) < 0.05 &&
        Math.abs(cam.vx) + Math.abs(cam.vy) + Math.abs(cam.vw) < 0.12) {
      cam.cx = t.cx; cam.cy = t.cy; cam.w = t.w; cam.vx = 0; cam.vy = 0; cam.vw = 0;
    }
    setView(cam.cx, cam.cy, cam.w);
  }

  /* ---------- 물결 ---------- */
  function spawnRipple(n, strength) {
    if (reduce) return;
    const x = (n && n.visible) ? n.x : C;
    const y = (n && n.visible) ? n.y : C;
    const r0 = (n ? n.baseR : 30) * 0.9;
    const count = strength >= 1 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const el = svgEl('circle', { 'class': 'dg-ripple', cx: fmt(x), cy: fmt(y), r: fmt(r0 + i * 2), opacity: '0' });
      rippleLayer.appendChild(el);
      S.ripples.push({ el: el, r0: r0 + i * 2, grow: 72 + i * 46, delay: i * 0.09, age: 0, dur: 0.82 + i * 0.26 });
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
      rp.el.setAttribute('opacity', (0.85 * Math.pow(1 - p, 1.5)).toFixed(3));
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
    computeAutoCam();
    updateCamTarget();
    if (snapNow) { snapCamToTarget(); paint(0, true); }
    else paint(0, false);
  }

  function paint(dt, snap) {
    if (S.mode === 'pond') {
      for (const n of S.visible) { const p = orbitPos(n.id); n.tx = p[0]; n.ty = p[1]; }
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
    if (!snap && !reduce) stepRipples(dt);
  }

  function loop(ts) {
    if (!S.open || reduce) { S.raf = 0; return; }
    if (!S.last) S.last = ts;
    let dt = (ts - S.last) / 1000;
    S.last = ts;
    if (dt < 0) dt = 0; if (dt > 0.08) dt = 0.08;
    S.t += dt;
    paint(dt, false);
    stepCam(dt);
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
    updateCamTarget(); snapCamToTarget(); paint(0, true);
  }

  /* ---------- 아래 설명 시트 ---------- */
  function showCard(id) {
    const n = id && NODE[id];
    for (const x of ALL) x.el.classList.toggle('is-sel', S.mode !== 'pond' && x.id === id);
    if (!n) {
      crumbEl.textContent = '';
      titleEl.textContent = '찾는 가르침이 없어요';
      descEl.textContent = '다른 낱말로 한 번 더 찾아보세요. 예: 갈애, 팔정도, 오온';
      verseEl.textContent = '';
      verseEl.hidden = true;
      linkRow.textContent = '';
      linkRow.hidden = true;
      return;
    }
    S.sel = id;
    const path = [];
    let p = n.parent;
    while (p) { path.unshift(NODE[p].title); p = NODE[p].parent; }
    let crumb = path.length ? ('길 · ' + path.join(' › ')) : '연못 위에 떠 있는 가르침';
    if (S.mode === 'search' && S.matches.length > 1) crumb = '검색 결과 ' + S.matches.length + '곳 · ' + crumb;
    crumbEl.textContent = crumb;
    titleEl.textContent = n.title;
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
    info.scrollTop = 0;
  }
  function keepFocusAboveSheet() {
    if (!S.open || !S.sheet) return;
    if (typeof window.scrollBy !== 'function') return;
    const sh = info.offsetHeight || 0;
    const avail = (window.innerHeight || 800) - sh;
    if (avail < 220) return;
    const r = stage.getBoundingClientRect();
    const cy = r.top + r.height / 2;
    const target = avail * 0.5 + 12;
    const d = cy - target;
    if (d > 24) {
      try { window.scrollBy({ top: d, behavior: reduce ? 'auto' : 'smooth' }); }
      catch (e) { try { window.scrollBy(0, d); } catch (e2) {} }
    }
  }
  function showSheet() {
    S.sheet = true;
    info.classList.add('is-open');
    info.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(keepFocusAboveSheet);
  }
  function hideSheet() {
    S.sheet = false;
    info.classList.remove('is-open');
    info.setAttribute('aria-hidden', 'true');
  }

  /* ---------- 상단 흔적 칩 ---------- */
  function renderTrail() {
    const show = S.mode === 'focus' && S.trail.length > 0;
    trailEl.hidden = !show;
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
  function selectNode(id, instant, keepTrail) {
    const n = NODE[id];
    if (!n) return;
    if (!reduce) spawnRipple(n, 1);
    if (!keepTrail) {
      if (S.trail[S.trail.length - 1] !== id) {
        S.trail.push(id);
        if (S.trail.length > 6) S.trail.shift();
      }
    }
    resetSearchFields();
    S.mode = 'focus'; S.focus = id; S.sel = id;
    S.mag = 1; S.panX = 0; S.panY = 0;
    applyLayout(!!instant);
    showCard(id);
    showSheet();
    popNode(id, 0.21);
    renderTrail();
    ensureLoop();
  }
  function jumpTo(id) { selectNode(id, false); }
  function backToPond() {
    resetSearchFields();
    S.mode = 'pond'; S.focus = null; S.sel = null; S.anchor = null;
    S.trail = [];
    S.mag = 1; S.panX = 0; S.panY = 0;
    applyLayout(false);
    hideSheet();
    renderTrail();
    ensureLoop();
  }
  function runSearch() {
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
    S.mag = 1; S.panX = 0; S.panY = 0;
    applyLayout(false);
    showCard(S.anchor);
    showSheet();
    renderTrail();
    ensureLoop();
  }
  function randomOther() {
    const cur = S.mode === 'focus' ? S.focus : S.sel;
    const id = pickRandom(ALL.map(n => n.id), cur);
    if (id) selectNode(id, false);
  }
  function onNodeTap(id) {
    if (performance.now() < suppressClickUntil) return;
    if (S.mode === 'focus' && S.focus === id) {
      popNode(id, 0.2);
      if (!reduce) spawnRipple(NODE[id], 1);
      if (!S.sheet) showSheet();
      return;
    }
    selectNode(id, false);
  }

  /* ---------- 끌기·핀치 확대·휠 ---------- */
  function endGesture() {
    const w = clamp(S.autoCam.w / S.mag, W_MIN, W_MAX);
    const b = panBounds(w);
    S.panX = clamp(S.panX, b.x0, b.x1);
    S.panY = clamp(S.panY, b.y0, b.y1);
    updateCamTarget();
    if (reduce) renderSnap();
  }
  svg.addEventListener('pointerdown', e => {
    if (!S.open) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    /* 터치는 한 손가락으로 화면을 끌지 않는다 — 손가락이 연못 원 위에 있어도 페이지 세로 스크롤이 그대로 살아 있게.
       탭은 클릭으로 노드를 고르고, 두 손가락 핀치만 확대·축소로 받는다 */
    const isTouch = e.pointerType === 'touch';
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, touch: isTouch });
    if (ptrs.size === 1) {
      dragging = false; pinch = null;
      dragAnchor = isTouch ? null : { x: e.clientX, y: e.clientY };
    } else if (ptrs.size === 2) {
      const arr = Array.from(ptrs.values());
      syncTransformToCam();
      const r = svg.getBoundingClientRect();
      const mx = (arr[0].x + arr[1].x) / 2, my = (arr[0].y + arr[1].y) / 2;
      const wx = cam.cx + (mx - r.left - r.width / 2) * cam.w / Math.max(1, r.width);
      const wy = cam.cy + (my - r.top - r.height / 2) * cam.w / Math.max(1, r.height);
      pinch = { d0: Math.max(10, Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y)), wx: wx, wy: wy };
      dragging = true; dragAnchor = null;
      suppressClickUntil = performance.now() + 420;
      svg.classList.add('is-dragging');
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });
  svg.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size >= 2 && pinch) {
      const arr = Array.from(ptrs.values()).slice(0, 2);
      const d = Math.max(10, Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y));
      const mx = (arr[0].x + arr[1].x) / 2, my = (arr[0].y + arr[1].y) / 2;
      const r = svg.getBoundingClientRect();
      const w = clamp(S.autoCam.w / (S.mag * (d / pinch.d0)), W_MIN, W_MAX);
      const cx = pinch.wx - (mx - r.left - r.width / 2) * w / Math.max(1, r.width);
      const cy = pinch.wy - (my - r.top - r.height / 2) * w / Math.max(1, r.height);
      const b = panBounds(w);
      S.mag = S.autoCam.w / w;
      S.panX = rubber(cx - C, b.x0, b.x1);
      S.panY = rubber(cy - C, b.y0, b.y1);
      updateCamTarget(); snapCamToTarget();
      if (reduce) paint(0, true);
      e.preventDefault();
      return;
    }
    if (ptrs.size === 1 && dragAnchor) {
      const dx = e.clientX - dragAnchor.x, dy = e.clientY - dragAnchor.y;
      if (!dragging) {
        if (Math.hypot(dx, dy) < 6) return;
        dragging = true;
        suppressClickUntil = performance.now() + 420;
        svg.classList.add('is-dragging');
        try { svg.setPointerCapture(e.pointerId); } catch (err) {}
        syncTransformToCam();
        dragAnchor = { x: e.clientX, y: e.clientY, panX: S.panX, panY: S.panY, w: cam.w };
        return;
      }
      const r = svg.getBoundingClientRect();
      const sc = dragAnchor.w / Math.max(1, r.width);
      const b = panBounds(dragAnchor.w);
      S.panX = rubber(dragAnchor.panX - dx * sc, b.x0, b.x1);
      S.panY = rubber(dragAnchor.panY - dy * sc, b.y0, b.y1);
      updateCamTarget(); snapCamToTarget();
      if (reduce) paint(0, true);
      e.preventDefault();
    }
  });
  function endPointer(e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0) {
      const was = dragging || !!pinch;
      dragging = false; dragAnchor = null; pinch = null;
      svg.classList.remove('is-dragging');
      if (was) endGesture();
    } else if (ptrs.size === 1) {
      const rest = Array.from(ptrs.values())[0];
      pinch = null; dragging = false;
      dragAnchor = rest.touch ? null : { x: rest.x, y: rest.y };
      svg.classList.remove('is-dragging');
      // 한 손가락이 남았으니 탄성 복귀를 한 번 정리
      endGesture();
    }
  }
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  svg.addEventListener('wheel', e => {
    if (!S.open) return;
    e.preventDefault();
    syncTransformToCam();
    const r = svg.getBoundingClientRect();
    const wx = cam.cx + (e.clientX - r.left - r.width / 2) * cam.w / Math.max(1, r.width);
    const wy = cam.cy + (e.clientY - r.top - r.height / 2) * cam.w / Math.max(1, r.height);
    const factor = Math.exp(-e.deltaY * 0.0012);
    const w = clamp(S.autoCam.w / (S.mag * factor), W_MIN, W_MAX);
    const cx = wx - (e.clientX - r.left - r.width / 2) * w / Math.max(1, r.width);
    const cy = wy - (e.clientY - r.top - r.height / 2) * w / Math.max(1, r.height);
    const b = panBounds(w);
    S.mag = S.autoCam.w / w;
    S.panX = clamp(cx - C, b.x0, b.x1);
    S.panY = clamp(cy - C, b.y0, b.y1);
    updateCamTarget();
    if (reduce) renderSnap();
  }, { passive: false });

  /* ---------- 열기·닫기 ---------- */
  function open() {
    if (S.open) return;
    S.open = true; S.t = 0; S.last = 0;
    syncGradColors();
    resetSearchFields();
    S.trail = []; S.mode = 'pond'; S.focus = null; S.sel = null; S.anchor = null;
    S.mag = 1; S.panX = 0; S.panY = 0;
    panelEl.hidden = false;
    applyLayout(true);
    hideSheet();
    renderTrail();
    ensureLoop();
    try { backBtn.focus({ preventScroll: true }); } catch (e) {}
  }
  function close() {
    if (!S.open) return;
    S.open = false;
    hideSheet();
    stopLoop();
    clearRipples();
    ptrs.clear(); dragging = false; dragAnchor = null; pinch = null;
    svg.classList.remove('is-dragging');
    panelEl.hidden = true;
    const opener = document.getElementById('openDiagramBtn');
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }
  function requestClose() {
    if (!S.open) return;
    close();
    onClose();
  }

  backBtn.addEventListener('click', requestClose);
  sheetClose.addEventListener('click', hideSheet);
  document.addEventListener('click', e => {
    if (!S.open || !S.sheet) return;
    if (performance.now() < suppressClickUntil) return;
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
  pondBtn.addEventListener('click', backToPond);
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
