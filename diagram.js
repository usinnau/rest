/* ============================================================
   살아있는 연꽃 다이어그램 — 전용 페이지 모듈 (diagram.js)
   · index.html이 버튼을 누를 때만 동적 import('./diagram.js?v=...') 함 (평소 0KB)
   · 인라인 SVG만 사용 (외부 라이브러리·이미지 0KB)
   · 보기 전용 — 아무것도 저장하지 않음 (저장소·요청·전송 없음)
   ============================================================ */
const NS = 'http://www.w3.org/2000/svg';
const C = 200, POND_R = 186;
const VB_BASE = 400;       /* 평소 1.0× */
const VB_MIN = 258;        /* 최대 확대 1.55× */
const VB_MAXZOOM = 320;    /* 최소 확대 1.25× */
const VB_DUR = 0.55;       /* 초 — cubic-out 자동 확대·축소 */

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

const CSS = `
#diagramPanel{
  --dg-bg:#FAF7F2;--dg-pond:#F3EDE1;--dg-pond-glow:rgba(200,155,75,.16);
  --dg-node:#FFFDF9;--dg-node-root:#FFFDF9;--dg-sel:#FFF6E4;--dg-node-ink:#24211D;--dg-node-halo:#FFFDF9;--dg-node-count:#9A742F;--dg-sel-ink:#24211D;--dg-sel-count:#9A742F;
  --dg-ink:#24211D;--dg-muted:#5E574E;--dg-halo:#FFFDF9;
  --dg-line:rgba(36,33,29,.14);--dg-sheet:#F2ECE1;--dg-border:rgba(36,33,29,.12);--dg-btn:#F2ECE1;
  --dg-node-stroke:#4C6B53;--dg-node-stroke-2:rgba(76,107,83,.55);--dg-sel-stroke:#C89B4B;
  --dg-link:#C89B4B;--dg-link-parent:#4C6B53;--dg-count:#C89B4B;--dg-gold-soft:rgba(200,155,75,.16);
  --dg-shadow:0 12px 32px rgba(36,33,29,.20);
  forced-color-adjust:none;-webkit-user-select:none;user-select:none;color:var(--dg-ink)
}
html[data-theme="dark"] #diagramPanel{
  --dg-bg:#151814;--dg-pond:#151814;--dg-pond-glow:rgba(210,173,104,.07);
  --dg-node:#E7DFC9;--dg-node-root:#EFE6D2;--dg-sel:#3A3320;--dg-node-ink:#24211D;--dg-node-halo:#E7DFC9;--dg-node-count:#7C5A18;--dg-sel-ink:#FFF8E7;--dg-sel-count:#E3C27A;
  --dg-ink:#FFF8E7;--dg-muted:#D8D0BD;--dg-halo:#232822;
  --dg-line:#3c463b;--dg-sheet:#1e231d;--dg-border:#3a4339;--dg-btn:#262c25;
  --dg-node-stroke:#9DB89A;--dg-node-stroke-2:rgba(147,179,152,.5);--dg-sel-stroke:#d2ad68;
  --dg-link:#6b7a68;--dg-link-parent:#6b7a68;--dg-count:#d2ad68;--dg-gold-soft:rgba(210,173,104,.16);
  --dg-shadow:0 12px 32px rgba(0,0,0,.55)
}
@media (prefers-color-scheme: dark){
  :root:not([data-theme="light"]) #diagramPanel{
    --dg-bg:#151814;--dg-pond:#151814;--dg-pond-glow:rgba(210,173,104,.07);
    --dg-node:#E7DFC9;--dg-node-root:#EFE6D2;--dg-sel:#3A3320;--dg-node-ink:#24211D;--dg-node-halo:#E7DFC9;--dg-node-count:#7C5A18;--dg-sel-ink:#FFF8E7;--dg-sel-count:#E3C27A;
    --dg-ink:#FFF8E7;--dg-muted:#D8D0BD;--dg-halo:#232822;
    --dg-line:#3c463b;--dg-sheet:#1e231d;--dg-border:#3a4339;--dg-btn:#262c25;
    --dg-node-stroke:#9DB89A;--dg-node-stroke-2:rgba(147,179,152,.5);--dg-sel-stroke:#d2ad68;
    --dg-link:#6b7a68;--dg-link-parent:#6b7a68;--dg-count:#d2ad68;--dg-gold-soft:rgba(210,173,104,.16);
    --dg-shadow:0 12px 32px rgba(0,0,0,.55)
  }
}
#diagramPanel[hidden]{display:none!important}
#diagramPanel .dg-page{width:100%;max-width:560px;margin:0 auto;padding:2px 0 26px;color:var(--dg-ink);text-align:left}
.dg-top{display:flex;align-items:center;gap:8px;margin-bottom:2px}
.dg-back{flex:none;display:inline-flex;align-items:center;gap:4px;height:36px;padding:0 14px 0 11px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:13.5px;font-weight:600;line-height:1;cursor:pointer;white-space:nowrap}
.dg-back:active{background:var(--dg-gold-soft)}
.dg-top-mid{flex:1;min-width:0;text-align:center;padding-right:76px}
.dg-page-title{margin:0;font-family:var(--serif);font-size:19px;font-weight:700;letter-spacing:.05em;color:var(--dg-ink);line-height:1.3}
.dg-sub{margin:1px 0 0;font-size:11.5px;color:var(--dg-muted);letter-spacing:.02em}
.dg-search-row{position:relative;display:flex;align-items:center;margin:12px 0 8px}
#dgSearch{flex:1;min-width:0;width:100%;padding:9px 36px 9px 14px;border:1px solid var(--dg-border);border-radius:999px;background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:13.5px;line-height:1.35;outline:none;-webkit-appearance:none}
#dgSearch::placeholder{color:var(--dg-muted);opacity:.85}
#dgSearch:focus{border-color:var(--dg-sel-stroke);box-shadow:0 0 0 2px var(--dg-gold-soft)}
.dg-search-clear{position:absolute;right:5px;width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:var(--dg-muted);font-size:14px;line-height:1;cursor:pointer;display:grid;place-items:center}
.dg-search-clear[hidden]{display:none!important}
.dg-tools{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:2px}
.dg-chip{padding:6px 12px;border-radius:999px;border:1px solid var(--dg-border);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:12.5px;line-height:1.4;cursor:pointer;white-space:nowrap}
.dg-chip:active{background:var(--dg-gold-soft)}
.dg-stage{position:relative;width:100%;max-width:460px;margin:2px auto 0;aspect-ratio:1/1}
.dg-pond{position:absolute;inset:2.5%;border-radius:50%;border:1.5px dashed var(--dg-line);background:radial-gradient(circle at 50% 42%,var(--dg-pond-glow),transparent 68%),var(--dg-pond);pointer-events:none}
.dg-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;touch-action:manipulation;display:block}
.dg-links{pointer-events:none}
.dg-link{fill:none;stroke:var(--dg-link);stroke-width:1.5;stroke-dasharray:1.5 7;stroke-linecap:round;opacity:.85}
.dg-link.is-parent{stroke:var(--dg-link-parent);opacity:.6}
@media (prefers-reduced-motion: no-preference){.dg-link{animation:dgDash 9s linear infinite}}
@keyframes dgDash{to{stroke-dashoffset:-34}}
.dg-node{cursor:pointer;outline:none}
.dg-node:focus-visible .dg-c{stroke:var(--dg-sel-stroke);stroke-width:2.6}
.dg-c{fill:var(--dg-node);stroke:var(--dg-node-stroke);stroke-width:1.7}
.dg-node.depth-0 .dg-c{fill:var(--dg-node-root);stroke:var(--dg-node-stroke)}
.dg-node.depth-2 .dg-c{stroke:var(--dg-node-stroke-2)}
.dg-node.is-sel .dg-c{fill:var(--dg-sel);stroke:var(--dg-sel-stroke);stroke-width:2.6}
.dg-ring{fill:none;stroke:var(--dg-sel-stroke);stroke-width:1.3;opacity:0}
.dg-node.is-sel .dg-ring{opacity:.66}
.dg-node text{fill:var(--dg-node-ink);font-family:var(--sans);font-weight:600;text-anchor:middle;pointer-events:none;paint-order:stroke;stroke:var(--dg-node-halo);stroke-width:2.6px;stroke-linejoin:round;stroke-linecap:round}
.dg-node.depth-0 text{font-weight:700;stroke:var(--dg-node-halo)}
.dg-node.is-sel text{fill:var(--dg-sel-ink);font-weight:700;stroke:var(--dg-sel)}
.dg-node .dg-count{fill:var(--dg-node-count);font-weight:700}
.dg-node.is-sel .dg-count{fill:var(--dg-sel-count)}
.dg-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;font-size:14px;color:var(--dg-muted);line-height:1.6;pointer-events:none}
.dg-empty[hidden]{display:none!important}
.dg-sheet{position:fixed;left:50%;top:12px;transform:translateX(-50%) translateY(8px);width:min(calc(100% - 20px),520px);max-height:40vh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;z-index:40;padding:13px 16px 15px;border-radius:20px;border:1px solid var(--dg-border);background:var(--dg-sheet);color:var(--dg-ink);box-shadow:var(--dg-shadow);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s ease,transform .26s cubic-bezier(.22,.8,.3,1),visibility 0s linear .26s}
.dg-sheet.is-open{opacity:1;visibility:visible;pointer-events:auto;transform:translateX(-50%) translateY(0);transition:opacity .2s ease,transform .26s cubic-bezier(.22,.8,.3,1),visibility 0s}
.dg-sheet[hidden]{display:none!important}
.dg-sheet::after{content:"";position:absolute;left:var(--dg-tail,50%);bottom:-7px;width:12px;height:12px;transform:translateX(-50%) rotate(45deg);background:var(--dg-sheet);border-right:1px solid var(--dg-border);border-bottom:1px solid var(--dg-border)}
.dg-sheet.is-below::after{bottom:auto;top:-7px;border-right:0;border-bottom:0;border-left:1px solid var(--dg-border);border-top:1px solid var(--dg-border)}
.dg-sheet-close{position:absolute;top:6px;right:6px;width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:var(--dg-muted);font:inherit;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center}
.dg-sheet-close:active{background:var(--dg-gold-soft)}
.dg-crumb{font-size:11.5px;letter-spacing:.04em;color:var(--dg-muted);margin-bottom:3px;padding-right:38px}
.dg-sheet h3{margin:0 0 5px;padding-right:38px;font-family:var(--serif);font-size:17.5px;font-weight:700;color:var(--dg-ink);letter-spacing:.02em}
.dg-desc{margin:0;font-size:14.2px;line-height:1.62;color:var(--dg-ink);word-break:keep-all}
.dg-verse{margin:8px 0 0;padding-left:10px;border-left:2px solid var(--dg-sel-stroke);font-size:13.5px;line-height:1.6;color:var(--dg-ink);word-break:keep-all}
.dg-links-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:10px}
.dg-links-row[hidden]{display:none!important}
.dg-links-cap{font-size:11.5px;color:var(--dg-muted);letter-spacing:.03em}
.dg-jump{padding:5px 11px;border-radius:999px;border:1px solid var(--dg-sel-stroke);background:var(--dg-btn);color:var(--dg-ink);font:inherit;font-size:12.5px;line-height:1.45;cursor:pointer;white-space:nowrap}
.dg-jump::after{content:" →";color:var(--dg-count)}
.dg-jump:active{background:var(--dg-gold-soft)}
@media (max-width:344px){.dg-back{padding:0 11px 0 8px;font-size:12.5px}.dg-top-mid{padding-right:64px}.dg-page-title{font-size:17px}.dg-sheet h3{font-size:16px}.dg-desc{font-size:13.5px}}
`;

const fmt = v => String(Math.round(v * 100) / 100);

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
  const pond = mk('div', 'dg-pond');
  pond.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('id', 'dgSvg');
  svg.setAttribute('class', 'dg-svg');
  svg.setAttribute('viewBox', '0 0 400 400');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', '연꽃 연못 위에 떠 있는 가르침 지도');
  const linkLayer = document.createElementNS(NS, 'g');
  linkLayer.setAttribute('id', 'dgLinks');
  linkLayer.setAttribute('class', 'dg-links');
  const nodesLayer = document.createElementNS(NS, 'g');
  nodesLayer.setAttribute('id', 'dgNodes');
  svg.appendChild(linkLayer); svg.appendChild(nodesLayer);
  const emptyEl = mk('p', 'dg-empty', 'dgEmpty', '일치하는 가르침이 없어요');
  emptyEl.hidden = true;
  stage.appendChild(pond); stage.appendChild(svg); stage.appendChild(emptyEl);

  const info = mk('div', 'dg-sheet');
  info.setAttribute('aria-live', 'polite');
  info.setAttribute('aria-hidden', 'true');
  const sheetClose = mk('button', 'dg-sheet-close', 'dgSheetClose', '×');
  sheetClose.type = 'button';
  sheetClose.setAttribute('aria-label', '설명 닫기');
  const crumbEl = mk('div', 'dg-crumb', 'dgCrumb', '');
  const titleEl = mk('h3', '', 'dgTitle', '');
  const descEl = mk('p', 'dg-desc', 'dgDesc', '');
  const verseEl = mk('p', 'dg-verse', 'dgVerse', '');
  const linkRow = mk('div', 'dg-links-row', 'dgLinkRow', '');
  linkRow.hidden = true;
  info.appendChild(sheetClose);
  info.appendChild(crumbEl); info.appendChild(titleEl); info.appendChild(descEl);
  info.appendChild(verseEl); info.appendChild(linkRow);

  root.appendChild(top); root.appendChild(searchRow); root.appendChild(tools);
  root.appendChild(stage); root.appendChild(info);
  panelEl.appendChild(root);

  /* ---------- 노드 데이터 ---------- */
  const NODE = {}, ALL = [];
  for (const d of DEFS) {
    const n = {id:d.id, title:d.title, count:d.count, desc:d.desc, verse:d.verse, children:d.children.slice(), links:d.links.slice(),
               parent:null, depth:0, r:Math.min(48, 22.5 + 3.2 * d.count), x:C, y:C, tx:C, ty:C, visible:false, el:null};
    NODE[d.id] = n; ALL.push(n);
  }
  for (const n of ALL) for (const cid of n.children) { const c = NODE[cid]; if (c) c.parent = n.id; }
  for (const n of ALL) { let p = n.parent; while (p) { n.depth++; p = NODE[p].parent; } }

  const shortTitle = t => { const i = t.indexOf('('); return i > 0 ? t.slice(0, i) : t; };
  const wrapTitle = t => {
    const s = shortTitle(t), sp = s.indexOf(' ');
    return sp > 0 ? [s.slice(0, sp), s.slice(sp + 1)] : [s];
  };
  /* 글자 크기: 큰 원 13.5~15 · 중간 원 12~13 · 작은 잎 원 11~12 (최소 11 보장) */
  const titleFontSize = n => n.depth === 0 ? Math.max(13.5, Math.min(15, n.r * 0.42))
    : n.count > 0 ? Math.max(12, Math.min(13, n.r * 0.4))
    : Math.max(11, Math.min(12, n.r * 0.5));

  for (const n of ALL) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'dg-node depth-' + n.depth);
    g.setAttribute('data-id', n.id);
    g.setAttribute('transform', 'translate(200 200)');
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', n.title);
    g.style.display = 'none';
    const tip = document.createElementNS(NS, 'title');
    tip.textContent = n.title + ' — ' + n.verse;
    g.appendChild(tip);
    const ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('class', 'dg-ring');
    ring.setAttribute('r', (n.r + 5).toFixed(1));
    g.appendChild(ring);
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'dg-c');
    c.setAttribute('r', n.r.toFixed(1));
    g.appendChild(c);
    const fs = titleFontSize(n);
    const lines = wrapTitle(n.title);
    const txt = document.createElementNS(NS, 'text');
    txt.setAttribute('font-size', fs.toFixed(1));
    txt.setAttribute('dominant-baseline', 'central');
    txt.setAttribute('aria-hidden', 'true');
    const y0 = lines.length > 1 ? -fs * 0.55 : (n.count > 0 ? -fs * 0.4 : 0);
    lines.forEach((ln, i) => {
      const ts = document.createElementNS(NS, 'tspan');
      ts.setAttribute('x', '0');
      ts.setAttribute('y', (y0 + i * fs * 1.08).toFixed(1));
      ts.textContent = ln;
      txt.appendChild(ts);
    });
    g.appendChild(txt);
    if (n.count > 0) {
      const dfs = Math.max(11, Math.min(11.5, fs * 0.82));
      const ct = document.createElementNS(NS, 'text');
      ct.setAttribute('class', 'dg-count');
      ct.setAttribute('font-size', dfs.toFixed(1));
      ct.setAttribute('x', '0');
      ct.setAttribute('y', (fs * 0.66).toFixed(1));
      ct.setAttribute('dominant-baseline', 'central');
      ct.setAttribute('aria-hidden', 'true');
      ct.textContent = String(n.count);
      g.appendChild(ct);
    }
    g.addEventListener('click', () => onNodeTap(n.id));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNodeTap(n.id); } });
    nodesLayer.appendChild(g);
    n.el = g;
  }

  const S = {open:false, sheet:false, mode:'pond', sel:null, focus:null, q:'', matches:[], anchor:null, byTap:false, centerId:null, visible:[], links:[], t:0, last:0, raf:0,
             cam:{cx:C, cy:C, w:VB_BASE}, camFrom:null, camTgt:{cx:C, cy:C, w:VB_BASE}, camT:0, camAnim:false};

  function neighborsOf(id) {
    const n = NODE[id], out = [];
    const add = x => { if (x && NODE[x] && x !== id && out.indexOf(x) < 0) out.push(x); };
    if (n.parent) add(n.parent);
    n.children.forEach(add);
    n.links.forEach(add);
    return out;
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
      for (const nb of neighborsOf(m.id)) if (!seen[nb]) { seen[nb] = 1; out.push(NODE[nb]); }
    }
    return out;
  }
  function pickRandom(list, exclude) {
    let pool = list.filter(x => x !== exclude);
    if (!pool.length) pool = list.slice();
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }
  function orbitPos(id) {
    const a = AMB[id];
    const ang = a[0] * Math.PI / 180 + (reduce ? 0 : S.t * a[2]);
    const wob = reduce ? 0 : 6 * Math.sin(S.t * 0.33 + a[0] * 0.07);
    return [C + (a[1] + wob) * Math.cos(ang), C + (a[1] + wob) * Math.sin(ang)];
  }

  /* ---------- 자동 확대·축소 (viewBox 카메라) ---------- */
  function setView(cx, cy, w) {
    S.cam.cx = cx; S.cam.cy = cy; S.cam.w = w;
    svg.setAttribute('viewBox', fmt(cx - w / 2) + ' ' + fmt(cy - w / 2) + ' ' + fmt(w) + ' ' + fmt(w));
  }
  function viewTarget() {
    const base = {cx:C, cy:C, w:VB_BASE};
    if (S.mode === 'pond' || !S.visible.length) return base;
    const c = S.centerId && NODE[S.centerId];
    if (!c) return base;
    /* 검색 결과가 여러 곳에 퍼졌을 때는 전체 둥둥 1.0× */
    if (S.mode === 'search' && !S.byTap && S.visible.length > 8) return base;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of S.visible) {
      x0 = Math.min(x0, n.tx - n.r); y0 = Math.min(y0, n.ty - n.r);
      x1 = Math.max(x1, n.tx + n.r); y1 = Math.max(y1, n.ty + n.r);
    }
    const bw = Math.max(x1 - x0, y1 - y0) + 24;
    const w = Math.max(VB_MIN, Math.min(VB_MAXZOOM, bw));
    const h = w / 2;
    const cx = Math.min(VB_BASE - h, Math.max(h, (x0 + x1) / 2));
    const cy = Math.min(VB_BASE - h, Math.max(h, (y0 + y1) / 2));
    return {cx, cy, w};
  }
  function applyCamera(snap) {
    const tgt = viewTarget();
    S.camTgt = tgt;
    if (snap || reduce) { setView(tgt.cx, tgt.cy, tgt.w); S.camAnim = false; return; }
    S.camFrom = {cx:S.cam.cx, cy:S.cam.cy, w:S.cam.w};
    S.camT = 0; S.camAnim = true;
  }
  function stepCamera(dt) {
    if (!S.camAnim) return;
    S.camT += dt;
    const e = Math.min(1, S.camT / VB_DUR);
    if (e >= 1) { const t = S.camTgt; setView(t.cx, t.cy, t.w); S.camAnim = false; return; }
    const k = 1 - Math.pow(1 - e, 3);   /* cubic-out */
    const f = S.camFrom, t = S.camTgt;
    setView(f.cx + (t.cx - f.cx) * k, f.cy + (t.cy - f.cy) * k, f.w + (t.w - f.w) * k);
  }

  function applyLayout(instant) {
    const prev = {};
    for (const n of S.visible) prev[n.id] = 1;
    const pc = S.centerId && NODE[S.centerId] ? [NODE[S.centerId].x, NODE[S.centerId].y] : [C, C];
    for (const n of ALL) {
      n.visible = false;
      n.el.style.display = 'none';
      n.el.setAttribute('aria-hidden', 'true');
      n.el.setAttribute('tabindex', '-1');
    }
    linkLayer.textContent = '';
    S.links = []; S.visible = []; S.centerId = null;
    emptyEl.hidden = true;
    const placed = [];
    if (S.mode === 'search' && !S.matches.length) {
      emptyEl.hidden = false;
      emptyEl.textContent = '일치하는 가르침이 없어요';
    } else if (S.mode === 'pond') {
      for (const id of AMBIENT_IDS) {
        const n = NODE[id], p = orbitPos(id);
        n.tx = p[0]; n.ty = p[1];
        placed.push({n});
      }
    } else {
      let cid = S.mode === 'focus' ? S.focus : S.anchor;
      if (!cid || !NODE[cid]) cid = S.matches.length ? S.matches[0].id : null;
      if (cid) {
        const cN = NODE[cid];
        cN.tx = C; cN.ty = C;
        placed.push({n:cN});
        let ringIds = [], parentId = null;
        if (S.mode === 'focus') {
          ringIds = cN.children.filter(id => NODE[id]);
          parentId = cN.parent || null;
        } else {
          const ids = S.byTap ? [cid].concat(neighborsOf(cid)) : searchVisible(S.matches).map(x => x.id);
          ringIds = ids.filter(id => id !== cid && NODE[id]);
        }
        S.centerId = cid;
        const cnt = ringIds.length;
        let ringR = cnt <= 1 ? 108 : cnt <= 3 ? 110 : cnt <= 4 ? 120 : cnt <= 5 ? 114 : cnt <= 8 ? 122 : 132;
        const maxR = ringIds.reduce((m, id) => Math.max(m, NODE[id].r), 0);
        ringR = Math.min(ringR, POND_R - maxR - 4);
        ringIds.forEach((id, i) => {
          const n = NODE[id];
          const ang = (-90 + i * (360 / cnt)) * Math.PI / 180;
          n.tx = C + ringR * Math.cos(ang);
          n.ty = C + ringR * Math.sin(ang);
          placed.push({n, link:true});
        });
        if (parentId) {
          const pn = NODE[parentId];
          const pr = Math.min(150, POND_R - pn.r - 5);
          pn.tx = C; pn.ty = C + pr;
          placed.push({n:pn, link:true, parent:true});
        }
      }
    }
    for (const p of placed) {
      const n = p.n;
      n.visible = true;
      n.el.style.display = '';
      n.el.setAttribute('aria-hidden', 'false');
      n.el.setAttribute('tabindex', '0');
      if (instant || reduce) { n.x = n.tx; n.y = n.ty; }
      else if (!prev[n.id]) {
        if (S.mode === 'pond') { n.x = C; n.y = C; }
        else { n.x = pc[0]; n.y = pc[1]; }
      }
      S.visible.push(n);
    }
    if (S.mode !== 'pond') {
      for (const p of placed) if (p.link) {
        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('class', 'dg-link' + (p.parent ? ' is-parent' : ''));
        ln.setAttribute('x1', C); ln.setAttribute('y1', C);
        ln.setAttribute('x2', p.n.tx); ln.setAttribute('y2', p.n.ty);
        linkLayer.appendChild(ln);
        S.links.push({to:p.n.id, el:ln});
      }
    }
    paint(0, !!(instant || reduce));
    applyCamera(!!(instant || reduce));
  }

  function paint(dt, snap) {
    if (S.mode === 'pond') {
      for (const id of AMBIENT_IDS) { const n = NODE[id], p = orbitPos(id); n.tx = p[0]; n.ty = p[1]; }
    }
    const k = snap ? 1 : 1 - Math.exp(-dt * 7);
    for (const n of S.visible) {
      n.x += (n.tx - n.x) * k;
      n.y += (n.ty - n.y) * k;
      n.el.setAttribute('transform', 'translate(' + n.x.toFixed(2) + ' ' + n.y.toFixed(2) + ')');
    }
    const c = S.centerId && NODE[S.centerId];
    for (const L of S.links) {
      const to = NODE[L.to];
      if (!c || !to || !to.visible) { L.el.style.display = 'none'; continue; }
      L.el.style.display = '';
      L.el.setAttribute('x1', c.x.toFixed(1)); L.el.setAttribute('y1', c.y.toFixed(1));
      L.el.setAttribute('x2', to.x.toFixed(1)); L.el.setAttribute('y2', to.y.toFixed(1));
    }
  }

  function loop(ts) {
    if (!S.open || reduce) { S.raf = 0; return; }
    if (!S.last) S.last = ts;
    const dt = Math.min(0.06, (ts - S.last) / 1000);
    S.last = ts; S.t += dt;
    paint(dt, false);
    stepCamera(dt);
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
    S.camAnim = false;
  }

  function showCard(id) {
    for (const n of ALL) n.el.classList.toggle('is-sel', n.id === id);
    const n = id && NODE[id];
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
    crumbEl.textContent = path.length ? ('길 · ' + path.join(' › ')) : '연못 위에 떠 있는 가르침';
    titleEl.textContent = n.title;
    descEl.textContent = n.desc;
    verseEl.textContent = n.verse;
    verseEl.hidden = false;
    linkRow.textContent = '';
    if (n.links && n.links.length) {
      linkRow.hidden = false;
      const cap = document.createElement('span');
      cap.className = 'dg-links-cap';
      cap.textContent = '함께 보는 길';
      linkRow.appendChild(cap);
      for (const lid of n.links) {
        if (!NODE[lid]) continue;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'dg-jump';
        b.textContent = NODE[lid].title;
        b.addEventListener('click', () => jumpTo(lid));
        linkRow.appendChild(b);
      }
    } else linkRow.hidden = true;
  }

  function placeBubble() {
    const r = svg.getBoundingClientRect();
    const n = S.sel && NODE[S.sel];
    const cam = S.camTgt || S.cam;
    const scale = r.width / cam.w;
    const nx = n ? r.left + (n.tx - (cam.cx - cam.w / 2)) * scale : r.left + r.width / 2;
    const ny = n ? r.top + (n.ty - (cam.cy - cam.w / 2)) * scale : r.top + r.height / 2;
    const nr = n ? n.r * scale : 0;
    const bw = info.offsetWidth, bh = info.offsetHeight;
    const left = Math.min(window.innerWidth - bw / 2 - 10, Math.max(bw / 2 + 10, nx));
    let top = ny - nr - 14 - bh;
    let below = false;
    if (top < 8) { top = ny + nr + 14; below = true; }
    if (below && top + bh > window.innerHeight - 8 && ny - nr - 14 - bh >= 8) {
      top = ny - nr - 14 - bh; below = false;
    }
    top = Math.min(window.innerHeight - bh - 8, Math.max(8, top));
    info.classList.toggle('is-below', below);
    info.style.left = left + 'px';
    info.style.top = top + 'px';
    info.style.setProperty('--dg-tail', Math.min(bw - 24, Math.max(24, nx - (left - bw / 2))) + 'px');
  }
  function showSheet() {
    S.sheet = true;
    placeBubble();
    requestAnimationFrame(placeBubble);
    info.classList.add('is-open');
    info.setAttribute('aria-hidden', 'false');
  }
  function hideSheet() {
    S.sheet = false;
    info.classList.remove('is-open');
    info.setAttribute('aria-hidden', 'true');
  }
  function resetSearchFields() {
    S.q = ''; searchInput.value = ''; clearBtn.hidden = true;
    S.matches = []; S.anchor = null; S.byTap = false;
  }
  /* 원 선택 공통 경로: 가운데 (200,200) 고정 + 연결 점선 + 자동 viewBox + 하단 시트 */
  function selectNode(id, instant) {
    if (!NODE[id]) return;
    resetSearchFields();
    S.mode = 'focus'; S.focus = id; S.sel = id;
    applyLayout(!!instant);
    showCard(id);
    showSheet();
    ensureLoop();
  }
  function jumpTo(id) { selectNode(id, false); }
  function backToPond() {
    resetSearchFields();
    S.mode = 'pond'; S.focus = null;
    S.anchor = null;
    if (!S.sel || AMBIENT_IDS.indexOf(S.sel) < 0) S.sel = pickRandom(AMBIENT_IDS, null);
    applyLayout(false); showCard(S.sel); hideSheet(); ensureLoop();
  }
  function runSearch() {
    const q = searchInput.value.trim();
    clearBtn.hidden = q.length === 0;
    if (!q) { backToPond(); return; }
    S.q = q; S.byTap = false; S.focus = null;
    S.matches = searchMatches(q);
    S.anchor = S.matches.length ? S.matches[0].id : null;
    S.mode = 'search';
    applyLayout(false);
    showCard(S.matches.length ? S.anchor : null);
    showSheet();
    ensureLoop();
  }
  function randomOther() {
    const pool = S.mode === 'pond' ? AMBIENT_IDS : ALL.map(n => n.id);
    const id = pickRandom(pool, S.sel);
    if (id) selectNode(id, false);
  }
  function onNodeTap(id) { selectNode(id, false); }

  function open() {
    if (S.open) return;
    S.open = true; S.t = 0; S.last = 0;
    resetSearchFields();
    panelEl.hidden = false;
    S.mode = 'pond'; S.focus = null; S.sel = null;
    applyLayout(true); hideSheet(); ensureLoop();
    try { backBtn.focus({ preventScroll: true }); } catch (e) {}
  }
  function close() {
    if (!S.open) return;
    S.open = false;
    hideSheet();
    stopLoop();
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
    const t = e.target;
    if (t && t.closest && (info.contains(t) || t.closest('.dg-node') || t.closest('button,input,a'))) return;
    hideSheet();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !S.open) return;
    e.preventDefault(); e.stopPropagation();
    if (S.sheet) { hideSheet(); return; }
    requestClose();
  });
  window.addEventListener('resize', () => { if (S.open && S.sheet) placeBubble(); });
  window.addEventListener('scroll', () => { if (S.open && S.sheet) placeBubble(); }, {passive:true});
  pondBtn.addEventListener('click', backToPond);
  randomBtn.addEventListener('click', randomOther);
  searchInput.addEventListener('input', runSearch);
  clearBtn.addEventListener('click', () => { searchInput.value = ''; runSearch(); try { searchInput.focus(); } catch (e) {} });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop(); else if (S.open) ensureLoop();
  });
  if (RM) {
    const onRm = () => {
      reduce = !!RM.matches;
      if (reduce) { stopLoop(); applyCamera(true); paint(0, true); } else if (S.open) ensureLoop();
    };
    if (RM.addEventListener) RM.addEventListener('change', onRm);
    else if (RM.addListener) RM.addListener(onRm);
  }

  return { open, close, isOpen: () => S.open, svg,
           get focusId() { return S.focus; }, get selId() { return S.sel; }, get sheetOpen() { return S.sheet; } };
}
