/* cal.js — 달력·도반방·부처님법·공과격 전용 페이지 (열 때만 불러옵니다)
   약속: mountCal(panelEl, ctx) -> { open, close, isOpen, refresh, openTodayWrite }
   ctx: toast, showTab, renderPills, bumpWithActive, isOffline, getToday, 날짜 헬퍼,
        getState/save/day 계열(기록 본채 소유), Firebase 함수, 도장 함수,
        candleStore, mask, nick, pager, backup, gonggwaStore
   부처님법 신규 신청 시 touchDharmaStamp 호출 순서와 대상은 기존 그대로입니다. */
let _tgModP = null;
function loadTypoGuard(){
  if (_tgModP) return _tgModP;
  _tgModP = import('./typo-guard.js?v=261231-1250a').catch(()=>{ _tgModP = null; return null; });
  return _tgModP;
}
function preloadTypoGuard(){
  setTimeout(async ()=>{
    const tg = await loadTypoGuard();
    if (tg && tg.attachDraftCounter) tg.attachDraftCounter(noteText, { key: 'cal', max: 1000 });
  }, 120);
}
const CAL_CSS = `  /* note */
  .note-card{padding:20px}
  .note-card h3{font-family:var(--serif);font-size:16px;margin:0 0 4px;font-weight:600;letter-spacing:.03em}
  .note-card .hint{font-size:12.5px;color:var(--ink-faint);margin:0 0 14px}
  textarea{
    width:100%;min-height:118px;resize:vertical;padding:14px 15px;border-radius:14px;border:1px solid var(--line);
    background:var(--paper);color:var(--ink);font-family:var(--serif);font-size:15px;line-height:1.85;
    transition:border-color .2s, box-shadow .2s
  }
  textarea::placeholder{color:var(--ink-faint);font-family:var(--sans);font-size:13.5px}
  textarea:focus{outline:none;border-color:var(--sage);box-shadow:0 0 0 3px var(--sage-soft)}
  /* 마음 쓰기 풍선 : 체크 항목은 왼쪽에 세로로, 저장 버튼 줄은 그 아래 오른쪽에 */
  .note-foot{margin-top:12px}
  .note-opts{display:flex;flex-direction:column;align-items:flex-start;gap:9px}
  .note-opts .dharma-row{margin-top:0}
  .note-opts .share-row{margin-top:0;width:100%}
  .note-btns{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:11px;flex-wrap:wrap}
  .chk{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--ink-soft);cursor:pointer;user-select:none}
  .chk input{appearance:none;width:18px;height:18px;border-radius:5px;border:1.4px solid var(--line);background:var(--paper);display:grid;place-items:center;transition:.18s}
  .chk input:checked{background:var(--sage);border-color:var(--sage)}
  .chk input:checked::after{content:"✓";color:#fff;font-size:12px;line-height:1}
  html[data-theme="dark"] .chk input:checked::after{color:#10130F}
  .counter{font-family:var(--mono);font-size:11.5px;color:var(--ink-faint)}
  .msg{font-size:12.5px;color:var(--sage);min-height:18px;margin-top:8px}
  .msg.err{color:var(--coral)}
  .saved-note{
    margin-top:16px;padding:14px 16px;border-radius:14px;background:var(--card-2);border:1px solid var(--line-soft);
    border-left:2px solid var(--gold)
  }
  .saved-note .lb{display:flex;align-items:center;gap:8px;font-size:11px;letter-spacing:.1em;color:var(--ink-faint);margin-bottom:8px}
  .saved-note p{margin:0;font-family:var(--serif);font-size:15px;line-height:1.95;white-space:pre-line;color:var(--ink);word-break:break-word}
  .saved-note .foot{display:flex;gap:7px;flex-wrap:wrap;margin-top:13px}
  .saved-note .foot button{font-size:11px;padding:3px 10px;border-radius:999px;border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);letter-spacing:.02em;transition:.18s ease}
  .saved-note .foot button:hover{border-color:var(--sage);color:var(--sage);background:var(--sage-soft)}
  .saved-note .foot button.del:hover{border-color:var(--coral);color:var(--coral);background:var(--coral-soft)}
  .share-tag{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;
    border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);
    font-family:var(--sans);font-size:10.5px;font-weight:400;letter-spacing:.02em;white-space:nowrap;vertical-align:middle}
  .share-tag[hidden]{display:none}
  .share-tag.on{color:var(--sage);border-color:rgba(76,107,83,.28);background:var(--sage-soft)}

  /* 마음 : 나만의 글 · 도반방 */
  .note-sort{border:0;background:none;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer}
  .note-sort[disabled]{cursor:default}
  .note-sort:not([disabled]):hover{color:var(--sage)}
  .pane-in{animation:paneIn .26s ease}
  @keyframes paneIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  .edit-hint{margin:0 0 10px;font-size:12.5px;color:var(--gold);letter-spacing:.02em}
  .edit-hint[hidden]{display:none}
  .mine-h{margin:26px 0 12px}
  .tl-item .acts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center}
  .tl-item .acts button{font-size:11px;padding:2px 9px;border-radius:999px;border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);letter-spacing:.02em;transition:.18s ease}
  .tl-item .acts button:hover{border-color:var(--sage);color:var(--sage);background:var(--sage-soft)}
  .tl-item .acts button.del:hover{border-color:var(--coral);color:var(--coral);background:var(--coral-soft)}
  .note-item .edit-mini{display:inline-flex;align-items:center;gap:4px;margin:9px 0 0 7px;padding:3px 11px;border-radius:999px;
    border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);font-family:var(--sans);
    font-size:11.5px;letter-spacing:.02em;cursor:pointer;transition:.18s ease}
  .note-item .edit-mini:hover{border-color:var(--sage);color:var(--sage);background:var(--sage-soft)}
  /* 내가 쓴 도반방 글 지우기 : 수정 단추 옆에 같은 모양으로, 눌렀을 때만 붉게 */
  .note-item .del-mini{display:inline-flex;align-items:center;gap:4px;margin:9px 0 0 7px;padding:3px 11px;border-radius:999px;
    border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);font-family:var(--sans);
    font-size:11.5px;letter-spacing:.02em;cursor:pointer;transition:.18s ease}
  .note-item .del-mini:hover{border-color:var(--coral);color:var(--coral);background:var(--coral-soft)}
  .note-item .del-mini:disabled{opacity:.55;cursor:default}
  .pager{display:flex;justify-content:center;align-items:center;gap:5px;margin:16px 0 6px;flex-wrap:wrap}
  .pager[hidden]{display:none}
  .pager button{min-width:30px;height:32px;padding:0 7px;border-radius:10px;border:1px solid var(--line-soft);background:var(--card);
    color:var(--ink-soft);font-family:var(--mono);font-size:12.5px;transition:.18s ease}
  .pager button:hover{background:var(--card-2);color:var(--ink);transform:translateY(-1px)}
  .pager button[aria-current="page"]{background:linear-gradient(180deg,var(--sage),#3F5A45);border-color:transparent;color:#fff;cursor:default}
  html[data-theme="dark"] .pager button[aria-current="page"]{background:linear-gradient(180deg,#7FA287,#5E7F66);color:#10130F}
  .pager .gap{color:var(--ink-faint);font-size:12px;padding:0 2px}

  /* 호흡 탭 아래 안내 */
  .textlink{color:var(--sage);border-bottom:1px solid rgba(76,107,83,.35);padding:0 1px;font-size:12.5px;letter-spacing:.01em}
  .textlink:hover{border-bottom-color:var(--sage)}

  /* 도반방 함께 나누기 : 체크하면 '도반방 함께 나누기' 문구가 잠깐 숨고 그 자리에 '보일 이름' 한 줄이 들어섭니다 */
  .share-row{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;flex-wrap:nowrap}
  .share-row[hidden]{display:none}
  .share-row [hidden]{display:none}
  .share-row .chk{flex:0 0 auto;white-space:nowrap}
  .share-row .chk input{flex:0 0 auto}
  .nick-inline{display:flex;align-items:center;gap:7px;flex:1 1 0;min-width:0}
  .nick-inline[hidden]{display:none}
  .nick-inline label{font-size:12.5px;color:var(--ink-soft);letter-spacing:.01em;white-space:nowrap;flex-shrink:0;cursor:pointer}
  .nick-inline input{flex:1 1 0;min-width:0;width:100%;padding:5px 9px;border-radius:8px;border:1px solid var(--line);
    background:var(--paper);color:var(--ink);font-family:var(--serif);font-size:13px;line-height:1.5}
  .nick-inline input:focus{outline:none;border-color:var(--sage);box-shadow:0 0 0 3px var(--sage-soft)}
  .dd-today-note{margin:0 0 10px;font-size:13px;color:var(--ink-soft);line-height:1.85}
  .dd-today-note b{font-family:var(--serif);color:var(--ink);font-weight:600}

  /* 부처님법 답변받기 : 체크 옆에 작은 셀렉트, 아래에 아주 짧은 안내 한 줄 */
  .dharma-row{margin-top:9px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .dharma-row[hidden]{display:none}
  .dharma-tone{
    appearance:none;-webkit-appearance:none;-moz-appearance:none;
    font-family:var(--sans);font-size:11.5px;letter-spacing:.01em;line-height:1.5;
    color:var(--ink-soft);background-color:var(--card);border:1px solid var(--line-soft);
    border-radius:999px;padding:4px 24px 4px 11px;cursor:pointer;
    background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);
    background-position:calc(100% - 13px) 56%,calc(100% - 9px) 56%;
    background-size:4px 4px,4px 4px;background-repeat:no-repeat
  }
  .dharma-tone[hidden]{display:none}
  .dharma-tone:focus{outline:none;border-color:var(--sage);box-shadow:0 0 0 3px var(--sage-soft)}
  .dharma-tone:disabled{opacity:.5;cursor:default}
  /* 받은 답장 : 내 글 아래 정갈한 구분선과 함께 */
  .dharma-answer{margin-top:13px;padding-top:12px;border-top:1px solid var(--line-soft)}
  .dharma-answer[hidden]{display:none}
  .dharma-answer .da-head{margin:0 0 7px;font-family:var(--serif);font-size:12.5px;font-weight:600;
    letter-spacing:.04em;color:var(--gold)}
  .dharma-answer .da-body{margin:0;font-family:var(--serif);font-size:13.8px;line-height:1.95;
    white-space:pre-line;color:var(--ink-soft);word-break:break-word}
  .dharma-answer .da-src{margin:8px 0 0;font-family:var(--mono);font-size:10.8px;letter-spacing:.02em;color:var(--ink-faint)}
  .dharma-answer .da-src:empty{display:none}
  .dharma-locked{font-size:11px;line-height:1.6;color:var(--ink-faint);letter-spacing:.01em;margin-left:auto}

  /* 하루 한 편 안내 */
  .daily-hint{margin:0 0 12px;font-size:12px;color:var(--gold);letter-spacing:.01em}
  .note-card h3 .h3-note{font-family:var(--sans);font-size:11.5px;font-weight:400;color:var(--ink-faint);letter-spacing:.02em;margin-left:4px}
  .note-compose[hidden],.note-status[hidden]{display:none}
  .note-compose{display:block}
  .note-status{padding:13px 15px;border-radius:14px;background:var(--card-2);border:1px solid var(--line-soft);border-left:2px solid var(--sage)}
  .note-status p{margin:0;font-size:13px;color:var(--ink-soft);line-height:1.85}
  .note-status b{font-family:var(--serif);color:var(--ink);font-weight:600}

  /* ---------- panel: calendar ---------- */
  /* 달력 | 리스트를 바꿔 눌러도 이 줄의 높이와 자리가 흔들리지 않게 합니다 */
  .cal-top{display:flex;align-items:center;gap:10px;margin:6px 0 14px;flex-wrap:wrap;min-height:46px}
  .mon-nav{display:inline-flex;align-items:center;gap:2px;padding:4px;border-radius:999px;border:1px solid var(--line-soft);background:var(--card);box-shadow:var(--shadow)}
  .mon-nav button{width:30px;height:30px;border-radius:50%;color:var(--ink-soft);display:grid;place-items:center;font-size:14px}
  .mon-nav button:hover{background:var(--card-2);color:var(--ink)}
  .mon-wrap{position:relative;display:inline-flex}
  .mon-nav .ym-box{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0 10px;min-width:132px;border-radius:10px;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent}
  .mon-nav .ym{font-family:var(--serif);font-weight:600;font-size:clamp(13px,4.1vw,15.5px);letter-spacing:.04em;text-align:center;line-height:1.3;transition:color .18s}
  /* 달 이름은 지금처럼 글자 그대로 두고, 누르면 연도·달 고르개가 열립니다. */
  .mon-nav .ym-box:hover .ym{color:var(--gold)}
  .mon-nav .ym-box:active .ym{color:var(--gold);opacity:.8}
  .mon-nav .ym-box:focus-visible{outline:2px solid var(--gold);outline-offset:3px}

  /* ---------- 연도·달 고르개 ---------- */
  .ym-picker{position:absolute;top:calc(100% + 9px);left:0;z-index:60;width:272px;padding:11px 11px 12px;border-radius:16px;
    border:1px solid var(--line-soft);background:var(--card);
    box-shadow:0 2px 6px rgba(36,33,29,.06), 0 22px 44px -20px rgba(36,33,29,.45);
    animation:pickIn .16s cubic-bezier(.22,.7,.3,1)}
  .ym-picker[hidden]{display:none}
  @keyframes pickIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
  .yp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}
  /* 연도는 좌우로 부드럽게 넘겨 고릅니다(스냅). 이번 달 버튼은 늘 오른쪽 위에 둡니다. */
  .yp-yearstrip{display:flex;align-items:center;gap:2px;flex:1 1 auto;min-width:0;height:32px;overflow-x:auto;overflow-y:hidden;
    scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x;padding:0 2px;
    -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%);
    mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%)}
  .yp-yearstrip::-webkit-scrollbar{display:none}
  .yp-y{flex:0 0 auto;scroll-snap-align:center;height:30px;padding:0 9px;border-radius:999px;font-family:var(--serif);font-size:13.5px;letter-spacing:.02em;color:var(--ink-faint);white-space:nowrap;background:transparent;transition:color .15s,background .15s}
  .yp-y:hover{color:var(--ink-soft);background:var(--card-2)}
  .yp-y.sel{color:var(--ink);background:var(--gold-soft);font-weight:600}
  .yp-y:focus-visible{outline:2px solid var(--gold);outline-offset:1px}
  .yp-today{font-size:11.5px;line-height:1;padding:6px 9px;border-radius:999px;border:1px solid rgba(200,155,75,.45);background:var(--card);color:var(--gold);white-space:nowrap}
  .yp-today:hover{background:var(--gold-soft)}
  .yp-today:active{transform:translateY(1px)}
  .yp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}
  .yp-m{position:relative;height:36px;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--ink-soft);font-size:13px;letter-spacing:.02em;display:grid;place-items:center}
  .yp-m:hover{background:var(--card-2);color:var(--ink)}
  .yp-m.cur{background:var(--gold-soft);border-color:rgba(200,155,75,.5);color:var(--ink);font-weight:600}
  .yp-m.today{box-shadow:inset 0 0 0 1px rgba(76,107,83,.45);color:var(--sage)}
  .yp-m.today.cur{box-shadow:inset 0 0 0 1px rgba(76,107,83,.6)}
  .yp-m.has::after{content:'';position:absolute;left:50%;bottom:5px;transform:translateX(-50%);width:3px;height:3px;border-radius:50%;background:var(--gold);opacity:.8}
  .ym-picker .yp-m:focus-visible,.ym-picker .yp-arrow:focus-visible,.ym-picker .yp-today:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
  @media (max-width:430px){.ym-picker{width:min(288px, calc(100vw - 48px))}}
  .mon-badge{font-family:var(--sans);font-size:9.5px;font-weight:400;letter-spacing:.16em;color:var(--gold);line-height:1.35;white-space:nowrap}
  .view-toggle{
    margin-left:auto;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:7px 10px;border-radius:999px;
    min-width:108px;border:1px solid var(--line);background:var(--card);color:var(--ink-soft);font-size:12.5px;box-shadow:var(--shadow);
    transition:.2s
  }
  .view-toggle:hover{background:var(--card-2);color:var(--ink);transform:translateY(-1px)}
  .sum-row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}
  .sum{padding:14px 12px;text-align:center;border-radius:14px;background:var(--card);border:1px solid var(--line-soft);box-shadow:var(--shadow)}
  .sum .k{font-size:11.5px;color:var(--ink-faint);letter-spacing:.02em}
  .sum .v{font-family:var(--serif);font-size:22px;font-weight:600;color:var(--ink);line-height:1.3;margin-top:2px}
  .sum .v em{font-family:var(--sans);font-style:normal;font-size:11.5px;color:var(--ink-faint);font-weight:400;margin-left:2px}
  .sum .v.gold{color:var(--gold)}

  .lotus-box{display:flex;align-items:center;gap:18px;padding:16px 18px;margin-bottom:18px;border-radius:16px;
    background:linear-gradient(135deg,var(--card),var(--gold-soft));border:1px solid rgba(200,155,75,.26)}
  .lotus-box svg{width:88px;height:88px;flex:0 0 auto}
  .lotus-box p{margin:0;font-family:var(--serif);font-size:14px;line-height:1.8;color:var(--ink-soft)}
  .lotus-box p b{color:var(--ink);font-weight:600}

  .cal-card{position:relative;padding:14px 12px 8px;container-type:inline-size}
  /* 달을 넘길 때 상단쪽에 크게 떠올랐다 사라지는 월 숫자 */
  .cal-month-flash{
    position:absolute;inset:0;z-index:20;display:flex;align-items:flex-start;justify-content:center;padding-top:.5cqw;
    pointer-events:none;opacity:0;font-family:var(--serif);font-weight:600;line-height:1;
    font-size:clamp(86px,27vw,138px);font-size:26cqw;color:var(--sage);
    text-shadow:0 2px 18px var(--card),0 0 42px var(--card)
  }
  .cal-month-flash.year{font-size:clamp(50px,16vw,82px);font-size:15cqw;padding-top:2cqw}
  .cal-nudge{
    position:absolute;z-index:25;max-width:270px;padding:10px 14px;border-radius:12px;
    background:#364D3B;color:#fff;box-shadow:0 12px 26px -10px rgba(20,30,22,.55);
    border:1px solid rgba(255,255,255,.16);
    font-size:12px;line-height:1.45;cursor:pointer;opacity:1;transition:opacity .6s ease
  }
  .cal-nudge.fade{opacity:0;pointer-events:none}
  .cal-nudge b{display:block;font-weight:600;margin-bottom:2px}
  .cal-nudge span{display:block;font-size:11px;opacity:.92}
  .cal-nudge::after{
    content:"";position:absolute;left:var(--ax,50%);bottom:-5px;width:10px;height:10px;
    background:#364D3B;transform:translateX(-50%) rotate(45deg)
  }
  .cal-nudge.below::after{bottom:auto;top:-5px}
  #calGrid{-webkit-user-select:none;user-select:none}
  #calCard{touch-action:pan-y pinch-zoom}
  .swipe-hint{margin:10px 0 0;text-align:center;font-size:11.5px;color:var(--ink-faint);letter-spacing:.02em}
  .swipe-hint span{opacity:.72}
  .swipe-hint .dot{opacity:.4;margin:0 2px}
  .dow{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-bottom:6px}
  .dow span{text-align:center;font-size:11.5px;color:var(--ink-faint);letter-spacing:.06em;padding:4px 0}
  .dow span:first-child{color:var(--coral)}
  .grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
  .cell{
    position:relative;min-width:0;aspect-ratio:1/1.06;border-radius:12px;border:1px solid transparent;background:transparent;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:4px 2px;
    color:var(--ink-soft);transition:.18s ease
  }
  .cell .n{font-family:var(--mono);font-size:12px;line-height:1}
  .cell .dots{display:flex;gap:3px;height:6px}
  .cell .dots i{width:5px;height:5px;border-radius:50%;background:var(--line);display:block}
  /* 안 한 수행은 회색, 채운 수행은 쉬는 글·호흡·마음 모두 한 가지 세이지색 */
  .cell .dots i.on{background:var(--sage)}
  .cell .ev-ico{font-size:13px;line-height:1;display:block}
  .cell .ev-ico.sub{font-size:9.5px;line-height:1;opacity:.92}
  .cell.has-ev-sub{gap:2px;padding:2px}
  .cell .bloom{position:absolute;top:2px;right:3px;font-size:9px;line-height:1}
  .cell .candle-mark{position:absolute;left:3px;bottom:2px;font-size:9px;line-height:1;pointer-events:none}
  .cell:hover{background:var(--card-2)}
  .cell.other{opacity:.32}
  .cell.future{opacity:.42}
  .cell.future.has-ev{opacity:.72;cursor:pointer}
  .cell.sel{border-color:var(--sage);box-shadow:0 0 0 3px var(--sage-soft)}
  .cell.done3{background:radial-gradient(circle at 50% 40%,var(--gold-soft),transparent 72%);border-color:rgba(200,155,75,.45);color:var(--ink)}
  .cell.done3 .n{color:var(--gold);font-weight:500}
  .cell.today,.cell.today.done3{border:2px solid var(--sage);box-shadow:0 0 0 2px var(--sage-soft)}
  .cell.today{background:var(--sage-soft)}
  .cell.sun .n,.cell.holiday .n{color:var(--coral)}
  .cell:not(.other):not(.future):hover{cursor:pointer}

  /* ---------- 풍선 팝업 : 누른 달력 칸·단추 자리에 꼬리를 두고 뜹니다 ---------- */
  .pop{
    position:absolute;left:0;top:0;z-index:70;width:min(352px, calc(100vw - 24px));
    padding:15px 16px 13px;border-radius:16px;border:1.5px solid var(--pop-border);
    background:var(--card);color:var(--ink);
    /* 그림자는 box-shadow 로만 깝니다. filter:drop-shadow 는 꼬리(clip-path)와 겹치면
       삼성 인터넷 등 일부 안드로이드 GPU 합성에서 꼬리만 검게 그려지는 문제가 있어 쓰지 않습니다. */
    box-shadow:0 1px 3px rgba(36,33,29,.10), 0 16px 26px -8px rgba(36,33,29,.20);
    opacity:0;transform:translateY(-5px);
    transition:opacity .15s ease, transform .15s cubic-bezier(.22,.7,.3,1)
  }
  html[data-theme="dark"] .pop{box-shadow:0 1px 3px rgba(0,0,0,.5), 0 16px 28px -8px rgba(0,0,0,.6)}
  .pop[hidden]{display:none}
  .pop.in{opacity:1;transform:none}
  /* 꼬리 : clip-path 없이 순수 CSS border 이중 삼각형으로만 그립니다.
     바깥 층(tip-line)이 테두리 색 삼각형, 안쪽 층(tip-fill)이 바탕색 삼각형이고,
     두 층 모두 HTML 색상값이라 테마(라이트/다크)가 바뀌어도 본체와 색이 갈리지 않습니다.
     바깥 삼각형의 밑변은 본체 테두리 바깥 모서리에, 안쪽 삼각형의 밑변은 본체 테두리 안쪽까지
     2px 겹치게 두어 본체 1.5px 테두리를 끊김 없이 덮습니다. */
  .pop-tip{
    position:absolute;top:-15.5px;left:50%;width:26px;height:14px;margin-left:-13px;pointer-events:none
  }
  /* width/height 0 + border 로 만드는 삼각형이라 content-box 여야 합니다(전역 border-box 무효화) */
  .pop-tip .tip-line,.pop-tip .tip-fill{
    position:absolute;width:0;height:0;background:transparent;box-sizing:content-box
  }
  /* 위쪽 꼬리(기본) : 꼭짓점이 위, 밑변이 본체 위 테두리 바깥 모서리(= 컨테이너 아래끝)에 닿습니다 */
  .pop-tip .tip-line{
    left:0;bottom:0;
    border-left:13px solid transparent;border-right:13px solid transparent;
    border-bottom:13px solid var(--pop-border)
  }
  /* 안쪽 바탕색 삼각형 : 변이 바깥 삼각형과 같은 45° 라 선 굵기가 꼭짓점부터 밑변까지 1.5px 로 일정합니다 */
  .pop-tip .tip-fill{
    left:.1px;bottom:-2px;
    border-left:12.9px solid transparent;border-right:12.9px solid transparent;
    border-bottom:12.9px solid var(--card)
  }
  .pop-tip[hidden]{display:none}
  /* 본체가 위에 있을 때는 꼬리가 아래를 향합니다 */
  .pop.up .pop-tip{top:auto;bottom:-15.5px}
  /* 아래쪽 꼬리 : 꼭짓점이 아래, 밑변이 본체 아래 테두리 바깥 모서리(= 컨테이너 위끝)에 닿습니다 */
  .pop.up .pop-tip .tip-line{
    left:0;top:0;bottom:auto;border-bottom:0;
    border-top:13px solid var(--pop-border)
  }
  .pop.up .pop-tip .tip-fill{
    left:.1px;top:-2px;bottom:auto;border-bottom:0;
    border-top:12.9px solid var(--card)
  }
  .pop-x{
    position:absolute;top:5px;right:5px;z-index:2;width:28px;height:28px;border-radius:50%;
    display:grid;place-items:center;color:var(--ink-faint);font-size:12.5px;line-height:1;transition:.18s ease
  }
  .pop-x:hover{background:var(--card-2);color:var(--ink)}
  .pop-in{overflow:visible;touch-action:pan-x pan-y pinch-zoom}
  .pop h3{font-family:var(--serif);font-size:15.5px;font-weight:600;margin:0 0 4px;letter-spacing:.03em;padding-right:26px;line-height:1.5}
  .pop h3 .h3-note{font-family:var(--sans);font-size:11.5px;font-weight:400;color:var(--ink-faint);letter-spacing:.02em;margin-left:4px}
  .pop .hint{font-size:12.5px;color:var(--ink-faint);margin:0 0 11px;padding-right:20px}
  .pop textarea{
    min-height:0;resize:none;overflow-y:hidden;padding:11px 13px;font-size:14.5px;line-height:1.8;
    display:block
  }
  .pop .note-foot{margin-top:10px}
  .pop .note-btns{gap:8px;margin-top:10px}
  .pop .btn.mini{padding:6px 13px;font-size:12px;border-radius:999px;gap:5px}
  .pop .btn.ghost{color:var(--ink-faint);border-color:var(--line-soft);background:transparent}
  .pop .btn.ghost:hover{color:var(--sage);border-color:var(--sage);background:var(--sage-soft)}
  .pop .btn.ghost.del:hover{color:var(--coral);border-color:var(--coral);background:var(--coral-soft)}
  .pop .dh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:0 0 9px;padding-right:26px}
  .pop .dh b{font-family:var(--serif);font-size:14.5px;font-weight:600;letter-spacing:.01em}
  .pop .dh .w{font-size:11.5px;color:var(--ink-faint)}
  .pop .dh .w:empty{display:none}
  /* 오늘 상세 : 요일 자리에 (수)↔(오늘)을 번갈아 보여 너비를 고정해 줄이 흔들리지 않게 */
  .pop .dh .dd-alt{display:inline-block;min-width:3.1em;text-align:left}
  .pop .chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}
  .pop .chips:empty{display:none}
  .pop .dd-note-text{font-size:13.5px;line-height:1.85;margin:0}
  .pop .pop-acts{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px}
  .pop .pop-acts:empty{display:none}
  .pop .pop-empty{margin:2px 0 0;font-size:12.5px;color:var(--ink-faint)}
  /* 도반방에 보일 이름 : 함께 나누기 한 줄 안에서 체크 옆에 그대로 이어집니다 */
  .pop .share-row{min-height:30px}
  .pop .nick-inline{gap:6px}
  .pop .nick-inline input{width:100%;max-width:none;min-width:0}
  .pop .msg{margin-top:7px}
  .chip{font-size:12px;padding:4px 10px;border-radius:999px;background:var(--card-2);border:1px solid var(--line-soft);color:var(--ink-faint)}
  .chip.on{background:var(--sage-soft);border-color:rgba(76,107,83,.3);color:var(--sage)}
  .dd-note-text{margin:0 0 10px;padding:11px 13px;border-radius:12px;background:var(--card-2);border-left:2px solid var(--gold);font-family:var(--serif);font-size:14px;line-height:1.9;white-space:pre-line;color:var(--ink-soft)}

  /* list view : 하루 = 군더더기 없는 둥근 직사각형 카드 하나 */
  .tl{display:grid;gap:10px;margin-top:6px}
  .tl-item{
    position:relative;min-width:0;padding:13px 15px;border-radius:16px;
    background:var(--card);border:1px solid var(--line-soft);box-shadow:var(--shadow);
    transition:border-color .18s ease, background .18s ease
  }
  .tl-item.is-today{border-color:rgba(76,107,83,.32);background:linear-gradient(180deg,var(--card),var(--card-2))}
  .tl-item.done3{border-color:rgba(200,155,75,.42)}
  .tl-item.past{cursor:pointer}
  .tl-item.past:hover{border-color:rgba(76,107,83,.28);background:var(--card-2)}
  .tl-item:focus-visible{outline:2px solid var(--sage);outline-offset:3px}
  .tl-row{display:flex;align-items:center;gap:9px;min-width:0}
  .tl-date{flex:0 0 auto;font-family:var(--serif);font-size:13.8px;font-weight:600;color:var(--ink);letter-spacing:.01em;white-space:nowrap}
  .tl-item.is-today .tl-date{font-size:15px}
  .tl-today{flex:0 0 auto;font-size:10.5px;line-height:1.6;letter-spacing:.06em;color:var(--sage);background:var(--sage-soft);border:1px solid rgba(76,107,83,.26);border-radius:999px;padding:0 7px}
  .tl-sum{flex:1 1 auto;min-width:0;font-size:13px;line-height:1.7;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tl-sum.quiet{color:var(--ink-faint)}
  .tl-icons{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px}
  .tl-icons .ti{display:inline-flex;align-items:center;justify-content:center;opacity:.32;transition:opacity .18s ease}
  .tl-icons .ti.on{opacity:1;filter:drop-shadow(0 0 2px rgba(200,155,75,.4))}
  .tl-icons svg{width:15px;height:15px;flex:0 0 auto;overflow:visible}
  .tl-icons .ln{fill:none;stroke:var(--ink-soft);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:stroke .18s ease}
  .tl-icons .fc{fill:transparent;transition:fill .18s ease}
  .tl-icons .ti.on .ln{stroke:var(--sage)}
  .tl-icons .ti.on .fc{fill:var(--sage-soft)}
  .tl-item.is-today .tl-icons{margin-left:auto}
  /* 오늘 글을 아직 안 남겼을 때 : 카드 전체를 누르면 그 자리에 풍선이 열립니다 */
  .tl-item.writable{cursor:pointer}
  .tl-item.writable:hover{border-color:rgba(76,107,83,.3);background:var(--card-2)}
  .tl-item .tl-hint{margin:7px 0 0;font-size:12px;color:var(--gold);letter-spacing:.01em}
  /* 글 바로 뒤에 붙는 작은 표식 : 나만 보기(자물쇠) · 도반방에 나눈 글(나눔) */
  .note-vis{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;
    margin-left:5px;vertical-align:-3px;color:var(--ink-faint);opacity:.85}
  .note-vis.on{color:var(--sage);opacity:1}
  .note-vis svg{width:13px;height:13px;display:block;overflow:visible}
  .note-vis .ln{fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
  .note-vis .fc{fill:currentColor;stroke:none}
  .tl-row > .note-vis{flex:0 0 auto;margin-left:-4px}
  .tl-chev{flex:0 0 auto;display:inline-flex;align-items:center;color:var(--ink-faint);transition:transform .18s ease}
  .tl-chev svg{width:12px;height:12px;display:block}
  .tl-item.open .tl-chev{transform:rotate(180deg)}
  .tl-body{margin:9px 0 0;font-family:var(--serif);font-size:14.5px;line-height:1.9;white-space:pre-line;color:var(--ink-soft);word-break:break-word}
  .tl-more[hidden]{display:none}
  /* 리스트 : 처음엔 최근 7일만 펴 두고, 더 볼 기록이 있을 때만 한 묶음씩 폅니다 */
  .tl-more-row{display:flex;justify-content:center;margin:4px 0 2px}
  .tl-more-btn{display:inline-flex;align-items:center;gap:5px;padding:8px 16px;border-radius:999px;
    border:1px dashed var(--line);background:transparent;color:var(--ink-faint);
    font-family:var(--sans);font-size:12.5px;letter-spacing:.02em;cursor:pointer;transition:.18s ease}
  .tl-more-btn:hover{border-color:rgba(76,107,83,.42);color:var(--sage);background:var(--sage-soft)}
  .tl-more-btn .n{font-family:var(--mono);font-size:11px;color:var(--ink-faint)}
  .tl-more-btn:hover .n{color:var(--sage)}
  .tl-more-btn:focus-visible{outline:2px solid var(--sage);outline-offset:3px}
  .empty{padding:26px 18px;text-align:center;color:var(--ink-faint);font-size:13.5px;line-height:1.9}
  .empty b{display:block;font-family:var(--serif);font-size:15px;color:var(--ink-soft);margin-bottom:4px;font-weight:600}

  .shared{padding:18px}
  .shared .sh{display:flex;align-items:center;gap:10px;margin-bottom:12px}
  .shared .sh h3{font-family:var(--serif);font-size:15.5px;margin:0;font-weight:600;letter-spacing:.03em}
  .shared .sh .r{margin-left:auto;font-size:12px;color:var(--ink-faint)}
  .note-item{padding:12px 14px;border-radius:12px;background:var(--card-2);border:1px solid var(--line-soft);margin-bottom:8px}
  .note-item .nd{font-family:var(--mono);font-size:10.5px;color:var(--ink-faint);letter-spacing:.03em;margin-bottom:4px}
  .note-item p{margin:0;font-family:var(--serif);font-size:14px;line-height:1.9;white-space:pre-line;color:var(--ink-soft);word-break:break-word}
  .note-item .shared-author{font-family:var(--serif);font-size:12.5px;color:var(--ink-faint);letter-spacing:.01em;white-space:nowrap}
  .note-item .like{display:inline-flex;align-items:center;gap:4px;margin-top:9px;padding:3px 11px;border-radius:999px;
    border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);font-family:var(--sans);
    font-size:11.5px;letter-spacing:.02em;cursor:pointer;transition:.18s ease}
  .note-item .like:hover{border-color:var(--coral);color:var(--coral);background:var(--coral-soft)}
  .note-item .like.on{border-color:var(--coral);color:var(--coral);background:var(--coral-soft);cursor:default}

  /* 도반방 : 보기 전환(목록형 ↔ 바둑판형) · 목록 두 줄 · 바둑판 타일 · 더 보기 */
  .note-view{width:24px;height:24px;padding:0;border-radius:7px;border:1px solid var(--line-soft);background:var(--card);
    color:var(--ink-soft);font-size:12.5px;line-height:1;display:inline-grid;place-items:center;cursor:pointer;transition:.18s ease}
  .note-view:hover{border-color:var(--sage);color:var(--sage);background:var(--sage-soft)}
  .note-item .ni-head{display:flex;align-items:center;gap:6px;margin-bottom:5px}
  .note-item .ni-head .nd{margin-bottom:0}
  .note-item .ni-head .dmark{width:14px;height:14px;margin:0 1px 0 0;vertical-align:-2px}
  .note-item .ni-head .shared-author{margin-left:auto}
  .note-item .ni-text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .note-item .ni-text.measuring{display:block;-webkit-line-clamp:unset;overflow:visible}
  .note-item.expanded .ni-text{display:block;-webkit-line-clamp:unset;overflow:visible}
  .note-item .ni-more{float:right;position:relative;z-index:1;margin:-24px 0 0;padding:2px 0 0 18px;border:0;background:linear-gradient(90deg,transparent,var(--card-2) 14px);color:var(--sage);
    font-family:var(--sans);font-size:11.5px;letter-spacing:.02em;cursor:pointer}
  .note-item .ni-more::before{content:'…  ';color:var(--ink-faint)}
  .note-item.expanded .ni-more::before{content:''}
  .note-item.expanded .ni-more{float:right;margin:-24px 0 0;padding:2px 0 0 18px;background:linear-gradient(90deg,transparent,var(--card-2) 14px)}
  .note-item .ni-more:hover{text-decoration:underline}
  .note-item .ni-acts{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}
  .note-item .ni-acts:empty{display:none}
  .note-item .like.ni-like-head{margin:0;padding:1px 9px;font-size:11px}
  .note-item .ni-acts .like,.note-item .ni-acts .edit-mini,.note-item .ni-acts .del-mini{margin:0}
  .shared-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  @media (min-width:560px){.shared-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}}
  @media (min-width:900px){.shared-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}
  .sd-tile{display:flex;flex-direction:column;gap:5px;min-height:92px;padding:9px 9px 8px;border-radius:12px;
    border:1px solid var(--line-soft);background:var(--card-2);text-align:left;cursor:pointer;transition:.18s ease;
    font-family:inherit;color:var(--ink-soft)}
  .sd-tile:hover{border-color:var(--sage);background:var(--sage-soft)}
  .sd-tile:focus-visible{outline:2px solid var(--sage);outline-offset:2px}
  .sd-tile .st-top{display:flex;align-items:center;gap:3px;min-height:14px;font-family:var(--mono);font-size:10px;
    color:var(--ink-faint);letter-spacing:.02em}
  .sd-tile .st-dm{width:auto;height:auto;font-size:10.5px;line-height:1}
  .sd-tile .st-like{margin-left:auto;font-family:var(--sans);font-size:10px;color:var(--coral);letter-spacing:0}
  .sd-tile .st-text{font-family:var(--serif);font-size:12px;line-height:1.6;white-space:pre-line;word-break:break-word;
    display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
  .pager .more-btn{padding:0 16px;border-radius:999px;font-family:var(--sans);font-size:12.5px;letter-spacing:.02em}
  /* 말풍선 속 도반방 글 : 별명 · 공감 */
  .pop .dh .sd-author{font-family:var(--serif);font-size:12px;color:var(--ink-faint);margin-left:auto}
  .pop .like{display:inline-flex;align-items:center;gap:4px;padding:3px 11px;border-radius:999px;
    border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);font-family:var(--sans);
    font-size:11.5px;letter-spacing:.02em;cursor:pointer;transition:.18s ease}
  .pop .like:hover{border-color:var(--coral);color:var(--coral);background:var(--coral-soft)}
  .pop .like.on{border-color:var(--coral);color:var(--coral);background:var(--coral-soft);cursor:default}

  /* 도반방 아래 : 내 기록 백업 · 복원 (작고 단정한 한 줄) */
  .data-tools{margin:20px 0 4px;padding:14px 16px 13px;border-radius:14px;border:1px dashed var(--line);
    background:linear-gradient(180deg,rgba(255,253,249,.7),rgba(255,253,249,0))}
  html[data-theme="dark"] .data-tools{background:linear-gradient(180deg,rgba(38,34,27,.55),rgba(38,34,27,0))}
  .data-tools .dt-row{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap}
  .data-tools .dt-label{font-family:var(--serif);font-size:12.8px;color:var(--ink-soft);letter-spacing:.04em}
  .data-tools .dt-btns{margin-left:auto;display:inline-flex;gap:6px;flex-wrap:wrap}
  .data-tools button{border:1px solid var(--line-soft);background:var(--card);color:var(--ink-faint);
    font-family:var(--sans);font-size:11.5px;letter-spacing:.02em;padding:5px 12px;border-radius:999px;
    cursor:pointer;transition:.18s ease}
  .data-tools button:hover{border-color:rgba(76,107,83,.38);color:var(--sage);background:var(--sage-soft)}
  .data-tools button:focus-visible{outline:2px solid var(--sage);outline-offset:2px}
  .data-tools button:disabled{opacity:.45;cursor:default;color:var(--ink-faint);background:var(--card);border-color:var(--line-soft)}
  .data-tools .dt-note{margin:8px 0 0;font-size:11px;line-height:1.75;color:var(--ink-faint)}
  .data-tools .dt-panel{margin-top:11px;padding-top:11px;border-top:1px dashed var(--line-soft)}
  .data-tools .dt-panel[hidden]{display:none}
  .data-tools .dt-file{margin:0;font-family:var(--mono);font-size:10.8px;color:var(--ink-soft);word-break:break-all}
  .data-tools .dt-sum{margin:4px 0 0;font-size:12px;line-height:1.7;color:var(--ink-soft)}
  .data-tools .dt-q{margin:9px 0 0;font-family:var(--serif);font-size:12.5px;color:var(--ink)}
  .data-tools .dt-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}
  .data-tools .dt-acts button{font-size:11.5px;padding:6px 13px}
  .data-tools .dt-acts button.primary{border-color:transparent;background:linear-gradient(180deg,var(--sage),#3F5A45);color:#fff}
  .data-tools .dt-acts button.primary:hover{border-color:transparent;color:#fff;background:linear-gradient(180deg,var(--sage),#3F5A45)}
  html[data-theme="dark"] .data-tools .dt-acts button.primary{background:linear-gradient(180deg,#7FA287,#5E7F66);color:#10130F}
  .data-tools .dt-acts button.danger{border-color:var(--coral);color:var(--coral);background:transparent}
  .data-tools .dt-acts button.danger:hover{border-color:var(--coral);color:var(--coral);background:var(--coral-soft)}
  .data-tools .dt-warn{margin:8px 0 0;font-size:10.8px;line-height:1.7;color:var(--ink-faint)}

  /* ---------- 부처님법 답장 표시 : 합장(🙏) 아이콘 ----------
     답변을 신청만 하면 흐리고 꺼진 합장(회색), 답장이 오면 원래 색으로 환히 켜집니다. */
  .dmark{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:15px;height:15px;
    font-size:13px;line-height:1;filter:grayscale(1);opacity:.35;transition:filter .25s ease,opacity .25s ease}
  .dmark.on{filter:none;opacity:1}
  /* 달력 칸 : 숫자 왼쪽 위 모서리에 겹쳐 두어 칸 높이를 건드리지 않습니다 */
  .cell .dmark{position:absolute;top:0;left:1px;width:12px;height:12px;font-size:11px}
  /* 리스트 · 도반방 · 말풍선 : 글 바로 앞 */
  .tl-row > .dmark{width:15px;height:15px;margin-left:-2px}
  .tl-body .dmark{width:15px;height:15px;margin-right:4px;vertical-align:-2px}
  .note-item p .dmark{width:15px;height:15px;margin-right:4px;vertical-align:-2px}
  .pop .dd-note-text .dmark{width:17px;height:17px;font-size:16px;margin-right:4px;vertical-align:-3px}


  /* ---------- 달력 탭 : 공과격(功過格 · 하루 돌아보기) ---------- */
  .gg-bar{position:relative;display:flex;align-items:center;gap:7px;padding:13px 15px}
  .gg-hit{position:absolute;inset:0;width:100%;height:100%;border-radius:var(--radius)}
  .gg-t{position:relative;pointer-events:none;font-family:var(--serif);font-weight:600;font-size:14.5px;letter-spacing:.01em;color:var(--ink);white-space:nowrap}
  .gg-help{position:relative;z-index:1;flex:0 0 auto;width:22px;height:22px;border-radius:50%;border:1px solid var(--line);background:var(--card-2);color:var(--ink-faint);font-family:var(--mono);font-size:11px;line-height:1;display:grid;place-items:center;padding:0;touch-action:manipulation}
  .gg-help::after{content:"";position:absolute;inset:-7px;border-radius:50%}
  .gg-help:hover{color:var(--sage);border-color:var(--sage)}
  .gg-bar .chev{position:relative;pointer-events:none;margin-left:auto;width:16px;height:16px;flex:0 0 auto;color:var(--ink-faint);transition:transform .22s ease}
  .gg-body{padding:2px 15px 15px;border-top:1px solid var(--line-soft)}
  .gg-body[hidden]{display:none}
  .gg-sum{margin:11px 0 13px;padding:8px 10px;border-radius:10px;border:1px solid var(--line-soft);background:var(--card-2);text-align:center;font-family:var(--mono);font-size:12px;color:var(--ink-soft);letter-spacing:.01em;white-space:nowrap}
  .gg-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:start}
  .gg-cols .gg-row{min-width:0}
  .gg-cols > .gg-row{padding:8px 7px;border-radius:10px;border:1px solid rgba(95,134,98,.20);background:rgba(95,134,98,.08)}
  .gg-cols > .gg-row.gg-gwa{border-color:rgba(192,92,74,.20);background:rgba(192,92,74,.08)}
  html[data-theme="dark"] .gg-cols > .gg-row{border-color:rgba(147,179,152,.20);background:rgba(147,179,152,.10)}
  html[data-theme="dark"] .gg-cols > .gg-row.gg-gwa{border-color:rgba(218,125,108,.22);background:rgba(218,125,108,.10)}
  .gg-in{display:block;width:100%;height:38px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:var(--serif);font-size:13.5px;line-height:1.4}
  .gg-in::placeholder{color:var(--ink-faint);font-family:var(--sans);font-size:12px}
  .gg-in:focus{outline:none;border-color:var(--sage);box-shadow:0 0 0 3px var(--sage-soft)}
  .gg-gwa .gg-in:focus{border-color:var(--coral);box-shadow:0 0 0 3px var(--coral-soft)}
  .gg-act-row{display:flex;align-items:center;gap:6px;width:100%;margin-top:6px}
  .gg-add-btn{flex:0 0 auto;height:30px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap;line-height:1;border:1px solid transparent;transition:filter .15s ease}
  .gg-add-btn.gong{background:linear-gradient(180deg,var(--sage),#405B47);color:#fff}
  .gg-gwa .gg-add-btn{background:var(--coral-soft);border-color:rgba(196,118,92,.45);color:var(--coral)}
  html[data-theme="dark"] .gg-add-btn.gong{background:linear-gradient(180deg,#7FA287,#5E7F66);color:#10130F}
  .gg-add-btn:active{transform:translateY(1px)}
  /* 얇은 5단계 스냅 슬라이더 (0·1·3·5·10) + 말풍선 */
  .gg-slide{position:relative;flex:1;min-width:0;height:34px;margin-top:0}
  .gg-bub-layer{position:absolute;left:7.5px;right:7.5px;bottom:19px;height:0;pointer-events:none;z-index:2}
  .gg-bubble{position:absolute;bottom:0;left:0;transform:translateX(-50%);display:inline-flex;align-items:center;justify-content:center;padding:1.5px 7px;border-radius:999px;font-family:var(--mono);font-size:10.5px;font-weight:700;line-height:1.3;letter-spacing:.01em;white-space:nowrap;color:#fff;box-shadow:0 2px 6px -2px rgba(36,33,29,.4);pointer-events:none;transition:left .07s linear}
  .gg-bubble[hidden]{display:none}
  .gg-bubble::after{content:"";position:absolute;left:50%;top:100%;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;transform:rotate(45deg);border-radius:1px}
  .gg-bubble[data-edge="start"]::after{left:7.5px}
  .gg-bubble[data-edge="end"]::after{left:calc(100% - 7.5px)}
  .gg-gong .gg-bubble,.gg-gong .gg-bubble::after{background:var(--sage)}
  .gg-gwa .gg-bubble,.gg-gwa .gg-bubble::after{background:var(--coral)}
  html[data-theme="dark"] .gg-gong .gg-bubble,html[data-theme="dark"] .gg-gwa .gg-bubble{color:#10130F}
  .gg-range{position:absolute;left:0;right:0;bottom:0;width:100%;height:22px;margin:0;padding:0;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer}
  .gg-range:focus{outline:none}
  .gg-range:focus-visible{outline:2px solid var(--sage);outline-offset:2px;border-radius:999px}
  .gg-range::-webkit-slider-runnable-track{height:6px;border-radius:999px;background:var(--line)}
  .gg-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:15px;height:15px;margin-top:-4.5px;border-radius:50%;border:2px solid var(--card);background:var(--sage);box-shadow:0 1px 4px rgba(36,33,29,.3)}
  .gg-range.gwa::-webkit-slider-thumb{background:var(--coral)}
  .gg-range::-moz-range-track{height:6px;border-radius:999px;background:var(--line)}
  .gg-range::-moz-range-progress{height:6px;border-radius:999px;background:transparent}
  .gg-range::-moz-range-thumb{width:15px;height:15px;border-radius:50%;border:2px solid var(--card);background:var(--sage);box-shadow:0 1px 4px rgba(36,33,29,.3)}
  .gg-range.gwa::-moz-range-thumb{background:var(--coral)}
  .gg-ticks{position:absolute;left:7.5px;right:7.5px;bottom:6px;height:10px;pointer-events:none}
  .gg-ticks span{position:absolute;top:0;transform:translateX(-50%);font-family:var(--mono);font-size:9px;line-height:10px;color:var(--ink-faint);letter-spacing:0}
  .gg-ticks span:nth-child(1){left:0}
  .gg-ticks span:nth-child(2){left:25%}
  .gg-ticks span:nth-child(3){left:50%}
  .gg-ticks span:nth-child(4){left:75%}
  .gg-ticks span:nth-child(5){left:100%}
  .gg-day-h{display:flex;align-items:baseline;gap:5px;margin:14px 0 4px;font-size:12px;color:var(--ink-faint)}
  .gg-day-h b{font-family:var(--serif);font-size:13.5px;font-weight:600;color:var(--ink-soft)}
  .gg-list{list-style:none;margin:0;padding:0}
  .gg-empty{margin:2px 0 0;font-size:12px;color:var(--ink-faint);padding:6px 0}
  .gg-item{display:flex;align-items:flex-start;gap:7px;padding:7px 0;border-bottom:1px dashed var(--line-soft);font-size:13.5px;line-height:1.6}
  .gg-item:last-child{border-bottom:0}
  .gg-badge{flex:0 0 auto;margin-top:2px;padding:1px 7px;border-radius:999px;font-family:var(--mono);font-size:11.5px;font-weight:700;line-height:1.5}
  .gg-badge.gong{color:var(--sage);background:var(--sage-soft)}
  .gg-badge.gwa{color:var(--coral);background:var(--coral-soft)}
  .gg-txt{flex:1;min-width:0;color:var(--ink);word-break:break-word;font-family:var(--serif)}
  .gg-del{flex:0 0 auto;width:24px;height:24px;border-radius:50%;color:var(--ink-faint);font-size:15px;line-height:1;display:grid;place-items:center;padding:0}
  .gg-del:hover{color:var(--coral);background:var(--coral-soft)}
  .gg-dlg{position:relative;width:100%;max-width:380px;max-height:84vh;overflow:auto;padding:20px 20px 16px;border-radius:18px;background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);text-align:left}
  .gg-dlg h3{margin:0 28px 12px 0;font-family:var(--serif);font-size:15.5px;font-weight:600;color:var(--ink);letter-spacing:.01em;line-height:1.4}
  .gg-dlg-body p{margin:0 0 12px;font-size:13px;line-height:1.85;color:var(--ink-soft);word-break:keep-all}
  .gg-dlg-body p:last-child{margin-bottom:0}
  .gg-dlg-body b{color:var(--ink);font-weight:600}
  .gg-x{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:50%;color:var(--ink-faint);font-size:14px;line-height:1;display:grid;place-items:center}
  .gg-x:hover{background:var(--card-2);color:var(--ink)}
  .gg-dlg-acts{display:flex;justify-content:center;margin-top:14px}
  /* 공과격 체크박스 한 줄 · 글쓰기 폼에 통합 */
  #ggRow{display:flex;align-items:center;gap:4px;width:100%}
  #ggRow[hidden]{display:none}
  #popCompose.gg-only > h3,
  #popCompose.gg-only > .hint,
  #popCompose.gg-only > .daily-hint,
  #popCompose.gg-only > .edit-hint,
  #popCompose.gg-only > .sr,
  #popCompose.gg-only > textarea,
  #popCompose.gg-only .note-opts > :not(#ggRow):not(#popGg),
  #popCompose.gg-only .note-btns{display:none}
  #popCompose.gg-only .note-foot{margin-top:0}
  #popCompose .note-opts > #popGg{width:100%;margin-top:2px}
  .pop .gg-sum{margin:6px 0 11px}
  /* 글 보기 화면 아래 : 그날 공과격 요약 + 공과격 보기 버튼 */
  .pop-view-gg{display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:0;margin-top:10px;padding:7px 10px;border-radius:10px;border:1px solid var(--line-soft);background:var(--card-2)}
  .pop-view-gg[hidden]{display:none}
  .pvg-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
  .pvg-top[hidden]{display:none}
  .pop-view-gg.only-btn .pvg-top{justify-content:flex-end}
  .pop-view-gg .pvg-month{min-width:0;padding-top:6px;border-top:1px dashed var(--line-soft);font-family:var(--mono);font-size:11.5px;font-weight:700;line-height:1.45;color:var(--ink-soft);letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pop-view-gg .pvg-month[hidden]{display:none}
  .pop-view-gg.only-month .pvg-month{padding-top:0;border-top:0}
  .pop-view-gg .pvg-sum[hidden]{display:none}
  .pop-view-gg .pvg-sum{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--mono);font-size:12px;color:var(--ink-soft);letter-spacing:.01em}
  .pop-view-gg .pvg-gong{color:var(--sage);font-weight:700}
  .pop-view-gg .pvg-gwa{color:var(--coral);font-weight:700}
  .pop-view-gg .pvg-gong.zero,.pop-view-gg .pvg-gwa.zero{color:var(--ink-faint);font-weight:400}
  .pop-view-gg .pvg-none{color:var(--ink-faint);font-weight:400}
  .pop-view-gg .pvg-sep{color:var(--ink-faint)}
  .pop-view-gg .pvg-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:28px;padding:0 11px;border-radius:999px;border:1px solid var(--line-soft);background:var(--card);color:var(--sage);font-family:var(--sans);font-size:11.5px;font-weight:600;white-space:nowrap;line-height:1;letter-spacing:.01em;transition:background .16s ease,border-color .16s ease}
  .pop-view-gg .pvg-btn .gg-ico{width:13px;height:13px;flex:0 0 auto}
  .pop-view-gg .pvg-btn:hover{background:var(--sage-soft);border-color:rgba(76,107,83,.4)}
  html[data-theme="dark"] .pop-view-gg .pvg-btn{border-color:rgba(147,179,152,.35)}
  .pop .gg-day-h{margin:12px 0 4px}
  .pop .gg-in{height:36px}
  .pop-gg-foot{display:flex;justify-content:center;margin-top:12px}
  #popCompose:not(.gg-only) .pop-gg-foot{display:none}
  /* 달력 칸 공과격 SVG 벡터 + 절기 아이콘 교대(순수 CSS 3초) */
  .cell .cell-gg{display:inline-flex;align-items:center;justify-content:center;gap:1.5px;font-family:var(--mono);font-size:9px;font-weight:700;line-height:1;letter-spacing:-.03em;white-space:nowrap;pointer-events:none}
  .cell .cell-gg .gg-ico{width:9.5px;height:9.5px;flex:0 0 auto}
  .cell .cell-gg.pos{color:var(--sage)}
  .cell .cell-gg.neg{color:var(--coral)}
  .cell .cell-gg.corner{position:absolute;right:3px;bottom:2px;width:auto;height:auto}
  .cell .cell-alt{display:inline-grid;place-items:center}
  .cell .cell-alt > *{grid-area:1/1}
  .cell .cell-alt .cell-gg{width:auto;height:auto}
  .gg-ico{display:block;width:100%;height:100%}
  @keyframes ggCellSwapA{0%,42%{opacity:1}50%,92%{opacity:0}100%{opacity:1}}
  @keyframes ggCellSwapB{0%,42%{opacity:0}50%,92%{opacity:1}100%{opacity:0}}
  .cell .cell-alt .ev-ico{animation:ggCellSwapA 3s ease-in-out infinite}
  .cell .cell-alt .cell-gg{animation:ggCellSwapB 3s ease-in-out infinite}
  .cell .cell-alt.pair-gg > .cell-gg:first-child{animation:ggCellSwapA 3s ease-in-out infinite}
  .cell .cell-alt.pair-gg > .cell-gg:last-child{animation:ggCellSwapB 3s ease-in-out infinite}
  .cell .cell-gg-total{letter-spacing:-.04em}
  @media (prefers-reduced-motion:reduce){
    .cell .cell-alt .ev-ico{animation:none}
    .cell .cell-alt .cell-gg{animation:none;opacity:0}
    .cell .cell-alt.pair-gg > .cell-gg:first-child{animation:none;opacity:0}
    .cell .cell-alt.pair-gg > .cell-gg:last-child{animation:none;opacity:1}
  }
  /* 리스트 보기 공과격 배지 */
  .tl-gg{flex:0 0 auto;display:inline-flex;align-items:center;gap:3px;font-family:var(--mono);font-size:10.5px;font-weight:700;line-height:1.5;letter-spacing:0;padding:1px 6px;border-radius:999px;white-space:nowrap;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .tl-gg .gg-ico{width:10.5px;height:10.5px;flex:0 0 auto}
  .tl-gg.pos{color:var(--sage);background:var(--sage-soft)}
  .tl-gg.neg{color:var(--coral);background:var(--coral-soft)}
  .tl-gg.empty{color:var(--ink-faint);background:var(--card-2);border:1px solid var(--line-soft);font-weight:600}
  html[data-theme="dark"] .tl-gg.empty{border-color:rgba(240,234,224,.14)}
  /* 리스트 보기 말일 결산 배너 · 공과격 영역 말일 합산 줄 */
  .tl-gg-month{display:flex;align-items:center;justify-content:center;min-width:0;padding:8px 12px;border-radius:12px;border:1px solid rgba(76,107,83,.24);background:var(--sage-soft);color:var(--ink-soft);font-family:var(--mono);font-size:11.5px;font-weight:700;line-height:1.45;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}
  .pop .gg-month{margin:-5px 0 9px;font-family:var(--mono);font-size:11.5px;font-weight:700;line-height:1.45;color:var(--sage);letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pop .gg-month[hidden]{display:none}
  @media (max-width:360px){
    .tl-gg-month{font-size:10.5px;padding:7px 10px}
    .pop-view-gg .pvg-month{font-size:10.5px}
    .pop .gg-month{font-size:10.5px}
  }
  @media (max-width:345px){
    .tl-gg-month{font-size:10px;padding:6px 9px}
    .pop-view-gg .pvg-month{font-size:10px}
    .pop .gg-month{font-size:10px}
  }
  @media (max-width:360px){
    .gg-bar{padding:12px 13px}
    .gg-t{font-size:13px}
    .gg-body{padding:2px 13px 13px}
    .gg-sum{font-size:11px;padding:7px 8px}
    .pop-view-gg{padding:6px 8px;gap:6px}
    .pop-view-gg .pvg-sum{font-size:11px}
    .pop-view-gg .pvg-btn{height:26px;padding:0 9px;font-size:10.5px}
    .gg-cols{gap:6px}
    .gg-cols > .gg-row{padding:6px 5px;border-radius:9px}
    .gg-in{padding:0 9px}
    .gg-act-row{gap:5px;margin-top:5px}
    .gg-add-btn{height:28px;padding:0 6px;font-size:10.5px}
    .gg-ticks span{font-size:8.5px}
    .tl-gg{font-size:9.5px;padding:1px 5px}
    .tl-gg .gg-ico{width:9px;height:9px}
    .cell .cell-gg{font-size:8.5px}
    .cell .cell-gg .gg-ico{width:8.5px;height:8.5px}
  }
  @media (max-width:345px){
    .gg-t{font-size:12.5px}
    .gg-cols{gap:5px}
    .gg-cols > .gg-row{padding:6px 4px}
    .gg-in{padding:0 8px}
    .gg-act-row{gap:4px}
    .gg-add-btn{padding:0 5px;font-size:10px}
    .gg-ticks span{font-size:8px}
    .pop-view-gg .pvg-sum{font-size:10.5px}
    .pop-view-gg .pvg-btn{height:24px;padding:0 8px;font-size:10px}
    .tl-gg{font-size:9px;padding:1px 4px;gap:2px}
    .tl-gg .gg-ico{width:8.5px;height:8.5px}
  }
`;
const CAL_HTML = `    <div class="cal-top">
      <div class="mon-wrap">
        <div class="mon-nav">
          <button type="button" id="prevMon" aria-label="이전 달">‹</button>
          <span class="ym-box" id="ymBox" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" aria-label="2026년 12월"><span class="ym" id="monLabel">2026년 12월</span><span class="mon-badge" id="monBadge">이달의 연꽃</span></span>
          <button type="button" id="nextMon" aria-label="다음 달">›</button>
        </div>
        <div class="ym-picker" id="ymPicker" role="dialog" aria-label="연도와 달 고르기" hidden>
          <div class="yp-head">
            <div class="yp-yearstrip" id="ypYearStrip" role="group" aria-label="연도 고르기" tabindex="0"></div>
            <button type="button" class="yp-today" id="ypToday" title="오늘 날짜의 달로 이동">이번 달</button>
          </div>
          <div class="yp-grid" id="ypGrid" role="group" aria-label="달 고르기"></div>
        </div>
      </div>
      <button class="view-toggle" type="button" id="viewToggle"><span id="viewIcon">📋</span><span id="viewText">리스트로 보기</span></button>
    </div>

    <div class="sum-row">
      <div class="sum"><div class="k">이달 만개한 날</div><div class="v gold"><span id="sumBloom">0</span><em>일</em></div></div>
      <div class="sum"><div class="k">연속</div><div class="v"><span id="sumStreak">0</span><em>일째</em></div></div>
      <div class="sum"><div class="k">총 호흡</div><div class="v"><span id="sumBreath">0</span><em>회</em></div></div>
    </div>

    <div class="lotus-box">
      <svg id="lotus" viewBox="0 0 100 100" aria-hidden="true"></svg>
      <p><b id="lotusMsg">아직 피지 않은 연꽃</b><br><span id="lotusSub">세 가지를 모두 채운 날, 연꽃이 한 장씩 피어납니다.</span></p>
    </div>

    <div id="calView">
      <div class="card cal-card" id="calCard">
        <div class="dow"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div>
        <div class="grid" id="calGrid" role="grid" aria-label="월별 수행 달력"></div>
        <div class="cal-month-flash" id="calMonthFlash" aria-hidden="true"></div>
      </div>
      <p class="swipe-hint">← 밀어 달 바꾸기 · 날짜를 누르면 마음 열기 →</p>
    </div>

    <div id="listView" hidden>
      <div class="sect-h" style="margin-top:22px"><h2>기록한 날들</h2><span class="rule"></span><span class="sub">최근 순</span></div>
      <div class="tl" id="timeline"></div>
    </div>

    <!-- 도반방 : 달력 아래에는 도반방만 깔끔하게 -->
    <div id="noteSect">
      <div class="sect-h mine-h"><h2>도반방</h2><span class="rule"></span>
        <button class="sub note-sort" type="button" id="noteSectSub">최신 순 ⇄</button>
        <button class="note-view" type="button" id="sharedViewBtn" title="바둑판형으로 보기" aria-label="바둑판형으로 보기" aria-pressed="false">⊞</button>
        <button class="sub" type="button" id="sharedRefresh" style="text-decoration:underline">새로고침</button>
      </div>
      <div class="card shared" id="sharedPane">
        <div id="sharedList"><div class="empty">도반들의 마음을 불러오는 중…</div></div>
      </div>
      <div class="pager" id="sharedPager" hidden></div>

      <!-- 내 기록 백업 · 복원 : 이 기기 브라우저에만 있는 마음 기록을 파일로 -->
      <div class="data-tools" id="dataTools">
        <div class="dt-row">
          <span class="dt-label">내 기록 백업 · 복원</span>
          <span class="dt-btns">
            <button type="button" id="backupBtn">내 기록 백업</button>
            <button type="button" id="restoreBtn">내 기록 복원</button>
          </span>
        </div>
        <p class="dt-note" id="dataNote">달력·마음 글·공과격·사경·위패 기록은 이 기기 브라우저에만 저장됩니다. 파일로 백업해 두면 폰을 바꾸거나 지워도 되살릴 수 있고, ‘도반방 함께 나누기’를 고른 글만 도반방에 올라갑니다.</p>
        <div class="dt-panel" id="restorePanel" hidden>
          <p class="dt-file" id="restoreFileName"></p>
          <p class="dt-sum" id="restoreSum"></p>
          <p class="dt-q" id="restoreQ">이 기기의 기록과 어떻게 할까요?</p>
          <div class="dt-acts">
            <button type="button" id="restoreMerge" class="primary">합치기</button>
            <button type="button" id="restoreOverwrite" class="danger">덮어쓰기</button>
            <button type="button" id="restoreCancel">그만두기</button>
          </div>
          <p class="dt-warn" id="restoreWarn">합치기는 이 기기에 없는 기록만 더하고, 덮어쓰기는 이 기기의 마음 기록을 파일의 기록으로 바꿉니다. 복원한 글은 모두 ‘나만 보는 글(🔒)’로 돌아옵니다.</p>
        </div>
        <input type="file" id="restoreFileInput" class="sr" tabindex="-1" accept="application/json,.json" aria-label="백업 파일 고르기">
      </div>
    </div>
`;
const CAL_POP_HTML = `<div class="pop" id="notePop" role="dialog" aria-label="마음 풍선" tabindex="-1" hidden>
  <i class="pop-tip" id="notePopTip" aria-hidden="true"><span class="tip-line"></span><span class="tip-fill"></span></i>
  <button class="pop-x" id="notePopClose" type="button" aria-label="닫기" title="닫기">✕</button>
  <div class="pop-in" id="notePopIn">
    <div id="popCompose">
      <h3><span id="popComposeHead">마음 남기기</span> <span class="h3-note" id="popOnce">(하루에 한 번)</span></h3>
      <p class="hint" id="popComposeHint">한 줄이어도 좋고, 길게 적어도 좋습니다. 정해진 형식은 없습니다.</p>
      <p class="daily-hint" id="dailyHint">🪷 오늘의 마음은 하루 한 편 남길 수 있어요.</p>
      <p class="edit-hint" id="noteEditHint" hidden></p>
      <label class="sr" for="noteText">오늘의 마음</label>
      <textarea id="noteText" rows="2" maxlength="1000" placeholder="지금 마음에 떠오르는 것을 가만히 적어 보세요. 예) 오늘은 서두르지 않아도 괜찮았다."></textarea>
      <div class="note-foot">
        <div class="note-opts">
          <div class="share-row" id="shareRow">
            <label class="chk" for="noteShare"><input type="checkbox" id="noteShare"><span id="shareLabel">도반방 함께 나누기</span></label>
            <div class="nick-inline" id="nickRow" hidden>
              <label for="noteShare">도반방에 보일 이름</label>
              <input id="authorName" type="text" maxlength="20" value="익명도반" placeholder="익명도반" aria-label="도반방에 보일 이름" autocomplete="off" spellcheck="false">
            </div>
          </div>
          <div class="dharma-row" id="dharmaRow">
            <label class="chk"><input type="checkbox" id="noteDharma"><span>부처님법 답변받기</span></label>
            <select class="dharma-tone" id="dharmaTone" hidden aria-label="답변의 결">
              <option value="buddha">부처님 말씀</option>
              <option value="polite">부드러운 존댓말</option>
            </select>
          </div>
          <div class="gg-row" id="ggRow">
            <label class="chk"><input type="checkbox" id="noteGg"><span>공과격</span></label>
            <button type="button" class="gg-help gg-inline-help" id="ggInlineHelp" aria-label="공과격 안내">?</button>
          </div>
          <p class="hint" id="offlineComposeHint" hidden style="color:var(--coral)">📡 인터넷이 연결되어 있지 않아 내 달력에만 저장됩니다.</p>
          <div id="popGg" hidden>
            <h3 id="popGgHead">공과격 · 하루 돌아보기</h3>
            <div class="gg-sum" id="ggSum">이달 공 +0 · 과 -0 · 합계 ±0</div>
            <div class="gg-month" id="popGgMonth" hidden></div>
            <div class="gg-cols">
              <div class="gg-row gg-gong">
                <input type="text" class="gg-in" id="ggGongText" maxlength="90" placeholder="예: 친절, 배려" aria-label="공(잘한 일) 한 줄" autocomplete="off">
                <div class="gg-act-row">
                  <div class="gg-slide" id="ggGongSlide">
                    <div class="gg-bub-layer"><span class="gg-bubble" id="ggGongBubble" hidden>+1</span></div>
                    <div class="gg-ticks" aria-hidden="true"><span>0</span><span>1</span><span>3</span><span>5</span><span>10</span></div>
                    <input type="range" class="gg-range" id="ggGongRange" min="0" max="4" step="1" value="0" aria-label="공 점수 (0·1·3·5·10)">
                  </div>
                  <button type="button" class="gg-add-btn gong" id="ggGongAdd">공 기록</button>
                </div>
              </div>
              <div class="gg-row gg-gwa">
                <input type="text" class="gg-in" id="ggGwaText" maxlength="90" placeholder="예: 화냄, 조급함" aria-label="과(잘못한 일) 한 줄" autocomplete="off">
                <div class="gg-act-row">
                  <div class="gg-slide" id="ggGwaSlide">
                    <div class="gg-bub-layer"><span class="gg-bubble" id="ggGwaBubble" hidden>-1</span></div>
                    <div class="gg-ticks" aria-hidden="true"><span>0</span><span>1</span><span>3</span><span>5</span><span>10</span></div>
                    <input type="range" class="gg-range gwa" id="ggGwaRange" min="0" max="4" step="1" value="0" aria-label="과 점수 (0·1·3·5·10)">
                  </div>
                  <button type="button" class="gg-add-btn gwa" id="ggGwaAdd">과 기록</button>
                </div>
              </div>
            </div>
            <div class="gg-day-h"><b id="ggDayLabel"></b><span>기록</span></div>
            <ul class="gg-list" id="ggList"></ul>
            <div class="pop-gg-foot"><button type="button" class="btn ghost mini" id="ggClose">닫기</button></div>
          </div>
        </div>
        <div class="note-btns">
          <span class="counter"><span id="noteLen">0</span>/1000</span>
          <button class="btn ghost mini" id="noteCancel" type="button" hidden>그만두기</button>
          <button class="btn primary mini" id="noteSave" type="button">마음 담기</button>
        </div>
      </div>
    </div>
    <div id="popShared" hidden>
      <div class="dh"><b id="sdDate"></b><span class="sd-author" id="sdAuthor"></span></div>
      <p class="dd-note-text" id="sdText"></p>
      <div class="pop-acts">
        <button class="like" id="sdLike" type="button"></button>
        <button class="btn ghost mini" id="sdEdit" type="button" hidden>수정</button>
        <button class="btn ghost mini del" id="sdDown" type="button" hidden>내리기</button>
      </div>
    </div>
    <div id="popView" hidden>
      <div class="dh"><b id="ddDate"></b><span class="w" id="ddWeek"></span><span class="share-tag" id="ddShareTag" hidden></span></div>
      <div class="chips" id="ddChips"></div>
      <p class="dd-note-text" id="ddNoteText" hidden></p>
      <p class="pop-empty" id="ddNoNote" hidden></p>
      <div class="dharma-answer" id="ddDharma" hidden>
        <p class="da-head" id="ddDharmaHead"></p>
        <p class="da-body" id="ddDharmaBody"></p>
        <p class="da-src" id="ddDharmaSrc"></p>
      </div>
      <div id="popViewGg" class="pop-view-gg" hidden>
        <div class="pvg-top" id="popViewGgTop">
          <span class="pvg-sum" id="popViewGgSum"><span class="pvg-gong" id="popViewGgGong"></span><span class="pvg-sep"> · </span><span class="pvg-gwa" id="popViewGgGwa"></span></span>
          <button type="button" class="pvg-btn" id="popViewGgBtn"><svg class="gg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M5 7h14M7 7l-3 6a3 3 0 0 0 6 0L7 7Zm10 0l-3 6a3 3 0 0 0 6 0l-3-6ZM8 21h8"/></svg><span>공과격</span></button>
        </div>
        <div class="pvg-month" id="popViewGgMonth" hidden></div>
      </div>
      <div class="pop-acts">
        <button class="btn ghost mini" id="ddGoEdit" type="button" hidden>고쳐 쓰기</button>
        <span class="dharma-locked" id="ddLocked" hidden>답장이 도착한 글은 수정할 수 없습니다</span>
        <button class="btn ghost mini" id="ddShareToggle" type="button" hidden></button>
        <button class="btn ghost mini del" id="ddDelete" type="button" hidden>지우기</button>
      </div>
    </div>
    <div class="msg" id="noteMsg" aria-live="polite"></div>
  </div>
</div>
`;
const CAL_GGHELP_HTML = `<div class="breath-modal" id="ggHelpModal" role="dialog" aria-modal="true" aria-labelledby="ggHelpTitle" hidden>
  <div class="gg-dlg">
    <button type="button" class="gg-x" id="ggHelpClose" aria-label="닫기">✕</button>
    <h3 id="ggHelpTitle">공과격(功過格) · 하루 돌아보기</h3>
    <div class="gg-dlg-body">
      <p><b>공과격이란?</b><br>명나라 원료범 선생이 운곡 선사에게 배워 평생 실천한 수행법(『요범사훈』)으로, 매일 잠들기 전 그날 지은 잘한 일(功)과 잘못한 일(過)을 정직하게 적고 달마다 결산하는 '마음 가계부'입니다.</p>
      <p><b>점수의 뜻과 쓰는 법</b><br>일의 무게에 따라 1·3·5·10점으로 나누어 기록합니다. 점수는 나를 미워하거나 자책하려는 것이 아니라, 올라오는 마음의 습(業)을 또렷이 비춰 보는 거울이자 선한 마음을 쌓아 가는 기쁨을 확인하는 기준입니다. (기록은 내 기기에만 남고 도반방에는 공유되지 않습니다.)</p>
    </div>
    <div class="gg-dlg-acts"><button type="button" class="btn ghost unified" id="ggHelpOk">닫기</button></div>
  </div>
</div>
`;

export function mountCal(panelEl, ctx){
  const WD = ['일','월','화','수','목','금','토'];
  if (!document.getElementById('cal-page-style')){
    const st = document.createElement('style');
    st.id = 'cal-page-style';
    st.textContent = CAL_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = CAL_HTML;
  if (!document.getElementById('notePop')){
    const wrap = document.createElement('div');
    wrap.innerHTML = CAL_POP_HTML + CAL_GGHELP_HTML;
    while (wrap.firstElementChild) document.body.appendChild(wrap.firstElementChild);
  }
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const { toast, showTab, renderPills, bumpWithActive, isOffline, notifyShimteo, maybeTipFirstRecord, isDenied, refreshSharedWhenSignedIn,
          day, dayHas, dayCount, pad, keyOf, parseKey, prettyDate, prettyDateFull } = ctx;
  const NICK_LS = ctx.nickLs;
  const todayKey = () => ctx.getToday();
  let calOpen = false;
  ggDataSync();
  function ggDataSync(){ /* mount 아래 ggData 선언 뒤에서 다시 동기화합니다 */ }

/* ---------- 마음 남기기 ---------- */
const noteText = $('#noteText'), noteLen = $('#noteLen');
noteLen.textContent = (noteText.value||'').length;
noteText.addEventListener('input', ()=> {
  noteLen.textContent = noteText.value.length;
  autoGrow();
});

/* 입력칸은 2줄에서 시작해 글이 길어지면 내부 스크롤 없이 함께 늘이고, 줄면 다시 줄입니다.
   풍선 안 스크롤바가 생겨 너비가 달라져도 글이 잘리지 않게, 높이가 맞을 때까지 두어 번 맞춥니다.
   빈 칸일 때는 안내 문구(placeholder)가 여러 줄이라 높이가 늘어나므로 건드리지 않고 2줄 그대로 둡니다. */
function sizeTextarea(){
  // 숨은 동안에는 높이를 재지 않습니다 (풍선을 열 때 다시 맞춥니다)
  if (notePop.hidden || popCompose.hidden || !noteText.offsetParent) return;
  if (!noteText.value){ noteText.style.height = ''; return; }
  noteText.style.height = 'auto';
  for (let i = 0; i < 3; i++){
    if (noteText.clientHeight >= noteText.scrollHeight - 1) break;
    noteText.style.height = noteText.scrollHeight + (noteText.offsetHeight - noteText.clientHeight) + 'px';
  }
}
function autoGrow(){
  sizeTextarea();
  if (!notePop.hidden){ placePop(); keepCaretInView(); }
}
function keepCaretInView(){
  const br = noteText.getBoundingClientRect(), rr = notePopIn.getBoundingClientRect();
  if (br.bottom > rr.bottom - 4) notePopIn.scrollTop += (br.bottom - rr.bottom + 8);
}

/* ---------- 도반방 별명 (이 기기에 기억) ---------- */
const DEFAULT_NICK = '익명도반';
function nickValue(){
  const v = ($('#authorName').value || '').trim().slice(0, 20);
  return v || DEFAULT_NICK;
}
function loadNickname(){
  let saved = '';
  try { saved = localStorage.getItem(NICK_LS) || ''; } catch(e){}
  $('#authorName').value = (String(saved).trim() || DEFAULT_NICK).slice(0, 20);
}
function syncNickRow(){
  const on = $('#noteShare').checked;
  $('#nickRow').hidden = !on;
  const sl = $('#shareLabel');
  if (sl) sl.hidden = on;
}
$('#noteShare').addEventListener('change', ()=>{
  syncNickRow();
  if ($('#noteShare').checked){
    const el = $('#authorName');
    if (!el.value.trim()) el.value = DEFAULT_NICK;
    setTimeout(()=>{ if (el.offsetParent) el.focus(); }, 40);
  }
});
$('#authorName').addEventListener('input', ()=>{
  ctx.nick.save($('#authorName').value.trim());
});
$('#authorName').addEventListener('blur', ()=>{
  const el = $('#authorName');
  if (!el.value.trim()) el.value = DEFAULT_NICK;
  ctx.nick.save(el.value.trim());
});

function sharedState(rec){
  const t = (rec && rec.note) || '';
  return !!(t.trim() && rec.shared && rec.sharedText === t);
}
function paintShareTag(el, show, on){
  if (!el) return;
  el.hidden = !show;
  if (!show){ el.textContent = ''; return; }
  el.textContent = on ? '🤝 도반방에 나눈 글' : '🔒 나만 보는 글';
  el.classList.toggle('on', !!on);
}

/* 글 바로 뒤에 붙는 작은 표식 : 나만 보기 = 자물쇠, 도반방에 나눈 글 = 나눔(두 사람) */
const VIS_SVG = {
  lock: '<svg viewBox="0 0 14 14" aria-hidden="true"><path class="ln" d="M4.4 6.1V4.5a2.6 2.6 0 0 1 5.2 0v1.6"/><rect class="ln" x="2.9" y="6.1" width="8.2" height="6" rx="1.7"/><circle class="fc" cx="7" cy="9.1" r=".85"/></svg>',
  share: '<svg viewBox="0 0 14 14" aria-hidden="true"><circle class="ln" cx="5.1" cy="5" r="2.1"/><path class="ln" d="M1.7 12.2c0-1.9 1.5-3.3 3.4-3.3s3.4 1.4 3.4 3.3"/><circle class="ln" cx="10.3" cy="6.1" r="1.5"/><path class="ln" d="M9.1 9.1c1.8-.4 3.4.7 3.4 2.5"/></svg>'
};
function noteVisTag(rec){
  const on = sharedState(rec);
  const label = on ? '도반방에 나눈 글' : '나만 보는 글';
  const el = document.createElement('span');
  el.className = 'note-vis' + (on ? ' on' : '');
  el.innerHTML = on ? VIS_SVG.share : VIS_SVG.lock;
  el.title = label;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', label);
  return el;
}

/* ---------- 부처님법 답변받기 (비공개 답장함 dharma_requests) ----------
   ‘나만의 글’이어도 답장을 받으려면 그 날의 글만 서버에 올라갑니다.
   문서 ID 는 `{uid}_{date}` 로 정해 두어 같은 날 두 번 만들어지지 않고,
   서버 규칙은 그 열쇠의 주인에게만 읽기·쓰기를 열어 둡니다. */
const DHARMA_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const dharmaReplied = rec => !!String((rec && rec.dharmaReply) || '').trim();
function dharmaToneValue(){
  const el = $('#dharmaTone');
  return el && el.value === 'polite' ? 'polite' : 'buddha';
}
function dharmaDocIdFor(k){ return ctx.getUid() ? `${ctx.getUid()}_${k}` : ''; }
/* 체크를 켰을 때만 답변의 결을 고르는 셀렉트를 보입니다 */
function syncDharmaRow(){
  const on = $('#noteDharma').checked;
  $('#dharmaTone').hidden = !on;
}
$('#noteDharma').addEventListener('change', syncDharmaRow);

/* 받은 답장 영역 (말풍선·리스트에서 함께 씁니다) */
function paintDharmaAnswer(rec){
  const box = $('#ddDharma'); if (!box) return;
  const rep = String((rec && rec.dharmaReply) || '').trim();
  box.hidden = !rep;
  if (!rep){ $('#ddDharmaHead').textContent = ''; $('#ddDharmaBody').textContent = ''; $('#ddDharmaSrc').textContent = ''; return; }
  $('#ddDharmaHead').textContent = ctx.dharmaToneLabel[ctx.dharmaToneOf(rec)];
  $('#ddDharmaBody').textContent = rep;
  $('#ddDharmaSrc').textContent = String((rec && rec.dharmaSource) || '').trim();
}
function dharmaAnswerNode(rec){
  const rep = String((rec && rec.dharmaReply) || '').trim();
  if (!rep) return null;
  const box = document.createElement('div'); box.className = 'dharma-answer';
  const h = document.createElement('p'); h.className = 'da-head'; h.textContent = ctx.dharmaToneLabel[ctx.dharmaToneOf(rec)];
  const b = document.createElement('p'); b.className = 'da-body'; b.textContent = rep;
  const s = document.createElement('p'); s.className = 'da-src'; s.textContent = String((rec && rec.dharmaSource) || '').trim();
  box.append(h, b, s);
  return box;
}

/* ---------- 부처님법 답변 상태 : 작은 합장(🙏) 아이콘 ----------
   답변을 신청만 하고 답장이 아직 없으면 흐리고 꺼진 회색 합장,
   답장이 도착하면 원래 색 그대로 환하게 켜집니다.
   신청하지 않은 날의 글에는 아무 표시도 하지 않습니다. */
const DHARMA_PALM = '🙏';
function dharmaMarkState(rec){
  if (!rec) return '';
  if (dharmaReplied(rec)) return 'on';
  if (rec.dharmaReq) return 'wait';
  return '';
}
function dharmaMarkLabel(st){
  return st === 'on' ? '부처님법 답장 도착' : '부처님법 답변 기다리는 중';
}
/* 상태값만으로 합장 아이콘을 만듭니다 ('on'·'replied' = 컬러, 'wait'·'waiting' = 흑백) */
function dharmaMarkByState(st, cls){
  const on = st === 'on' || st === 'replied';
  const wait = st === 'wait' || st === 'waiting';
  if (!on && !wait) return null;
  const el = document.createElement('span');
  el.className = 'dmark' + (on ? ' on' : '') + (cls ? ' ' + cls : '');
  el.textContent = DHARMA_PALM;
  el.title = dharmaMarkLabel(on ? 'on' : 'wait');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', dharmaMarkLabel(on ? 'on' : 'wait'));
  return el;
}
function dharmaMark(rec, cls){
  return dharmaMarkByState(dharmaMarkState(rec), cls);
}
/* 서버(shared_notes)에 함께 적어 두는 공개 상태값 : '' | 'waiting' | 'replied'
   답장 본문은 비공개 답장함에만 있고, 도반방 글에는 이 표시만 붙습니다. */
function dharmaStatusValue(rec){
  const st = dharmaMarkState(rec);
  return st === 'on' ? 'replied' : (st === 'wait' ? 'waiting' : '');
}
function dharmaStatusToMark(v){
  return v === 'replied' ? 'on' : (v === 'waiting' ? 'wait' : '');
}
/* 말풍선 : 다른 칩들 옆에 합장 아이콘만 조용히 (보이는 글자 없이) */

/* 답장함에서 이 사람의 답장을 받아 이 기기 기록에 맞춥니다.
   • 나의 달력을 열 때 · boot 에서 열쇠를 받은 뒤 · 답변 신청을 고칠 때 부릅니다
   • 서버에 답장이 채워져 있으면 dharmaReply · dharmaSource · dharmaTone 을 저장합니다
   • 이 기기에서 지운 날의 글은 서버에 남아 있어도 되살리지 않습니다 */
async function syncDharmaReplies(){
  if (!ctx.getUid()){
    const uid = await ctx.ensureUid();
    if (!uid) return false;
  }
  const f = await ctx.readyFirebase();
  if (!f || !f.getDocs || !f.query || !f.where) return false;
  try {
    const snap = await f.getDocs(f.query(f.collection(f.db, 'dharma_requests'), f.where('uid', '==', ctx.getUid()), f.limit(30)));
    let changed = false;
    const markKeys = [];
    const seenIds = new Set();
    let newReplyArrived = false;
    const applyDoc = (docId, x) => {
      seenIds.add(docId);
      const k = String(x.date || '');
      if (!DHARMA_DATE_RE.test(k)) return;
      const rec = ctx.getState().days[k];
      if (!rec) return;                        // 이 기기에서 지운 날은 그대로 둡니다
      if (rec.dharmaDocId !== docId){ rec.dharmaDocId = docId; changed = true; }
      if (!rec.dharmaReq){ rec.dharmaReq = true; changed = true; }
      const rep = String(x.reply || '');
      const src = String(x.source || '');
      const tone = x.tone === 'polite' ? 'polite' : 'buddha';
      if (rec.dharmaReply !== rep){
        if (!String(rec.dharmaReply || '').trim() && rep.trim()) newReplyArrived = true;
        rec.dharmaReply = rep; changed = true;
      }
      if (rec.dharmaSource !== src){ rec.dharmaSource = src; changed = true; }
      if (rec.dharmaTone !== tone){ rec.dharmaTone = tone; changed = true; }
      markKeys.push(k);
    };
    snap.forEach(docSnap => applyDoc(docSnap.id, docSnap.data() || {}));
    const orphanIds = Object.values(ctx.getState().days)
      .map(r => r && r.dharmaDocId)
      .filter(id => id && !seenIds.has(id));
    if (orphanIds.length){
      const extras = await Promise.all(orphanIds.map(id => f.getDoc(f.doc(f.db, 'dharma_requests', id)).catch(()=>null)));
      extras.forEach(ds => { if (ds && ds.exists()) applyDoc(ds.id, ds.data() || {}); });
    }
    if (changed){
      ctx.save(); renderTimeline(); renderCalendar();
      // 도반방은 이미 불러온 글이 있을 때만 다시 그립니다 (아직 비어 있으면 그릴 것이 없습니다)
      if (typeof sharedDocs !== 'undefined' && sharedDocs.length) renderShared();
      if (popOpen()) refreshPopView();
      // 도반방 글에도 합장 표시 상태를 맞춰, 다른 브라우저에서도 보이게 합니다
      markKeys.forEach(k => { syncSharedDharmaStatus(k).catch(()=>{}); });
      // 처음으로 새 답장이 채워졌을 때만 1회 안내 (푸시로 들어온 첫 안내는 notifyShimteo가 건너뜀)
      if (newReplyArrived) notifyShimteo('올려 주신 마음에 부처님법 답장이 도착했어요', 'all');
    }
    return true;
  } catch(e){
    console.warn('[쉼터] 답장함을 확인하지 못했습니다', e);
    return false;
  }
}

/* 서버의 답변 신청 거두기 (지우기 · 체크 해제) */
async function cancelDharmaRequest(docId){
  if (!docId) return true;
  const f = await ctx.readyForWrite();
  if (!f) return false;
  try {
    await f.deleteDoc(f.doc(f.db, 'dharma_requests', docId));
    return true;
  } catch(e){
    console.warn('[쉼터] 부처님법 답변 신청을 거두지 못했습니다', e);
    return false;
  }
}

/* 글을 담을 때 답변 신청을 서버와 맞춥니다. 어긋나면 짧은 안내를 돌려줍니다 */
async function pushDharma(k, text, want, tone, had){
  const d = day(k);
  if (!want){
    const docId = d.dharmaDocId || (had ? dharmaDocIdFor(k) : '');
    delete d.dharmaReq; d.dharmaDocId = ''; d.dharmaTone = '';
    ctx.save();
    syncSharedDharmaStatus(k).catch(()=>{});
    if (docId && !(await cancelDharmaRequest(docId))){
      return '부처님법 답변 신청을 서버에서 거두지 못했습니다. 잠시 뒤 ‘고쳐 쓰기’에서 다시 한 번 풀어 주세요.';
    }
    return '';
  }
  // 답장이 이미 도착한 글은 서버가 고치기를 받지 않습니다
  if (dharmaReplied(d)) return '이미 답장이 도착한 글이라 답변 신청은 그대로 두었습니다.';
  const docId = dharmaDocIdFor(k);
  const body = { text: text.slice(0, 1000), tone };
  const f = await ctx.readyForWrite();
  if (!f){
    d.dharmaReq = true; d.dharmaDocId = docId; d.dharmaTone = tone; ctx.save();
    return '부처님법 답변 신청은 지금 서버로 보내지 못했습니다. 잠시 뒤 ‘고쳐 쓰기’에서 한 번 더 담아 주세요.';
  }
  const ref = f.doc(f.db, 'dharma_requests', docId);
  try {
    if (had) await f.updateDoc(ref, body);
    else {
      await f.setDoc(ref, Object.assign({ uid: ctx.getUid(), date: k, reply: '', source: '', createdAt: f.serverTimestamp() }, body));
      await ctx.touchDharmaStamp(f);
    }
    d.dharmaReq = true; d.dharmaDocId = docId; d.dharmaTone = tone; ctx.save();
    return '';
  } catch(e){
    console.warn('[쉼터] 부처님법 답변 신청 저장 실패', e);
    // 서버에 아직 문서가 없던 경우(연결이 끊겼다 돌아온 때)에는 새로 만듭니다
    try {
      await f.setDoc(ref, Object.assign({ uid: ctx.getUid(), date: k, reply: '', source: '', createdAt: f.serverTimestamp() }, body));
      await ctx.touchDharmaStamp(f);
      d.dharmaReq = true; d.dharmaDocId = docId; d.dharmaTone = tone; ctx.save();
      return '';
    } catch(e2){
      console.warn('[쉼터] 부처님법 답변 신청을 새로 만들지 못했습니다', e2);
      d.dharmaReq = true; d.dharmaDocId = docId; d.dharmaTone = tone; ctx.save();
      return '부처님법 답변 신청을 서버에 보내지 못했습니다. 잠시 뒤 ‘고쳐 쓰기’에서 한 번 더 담아 주세요.';
    }
  }
}

/* 이 기기의 신청·답장 상태를 도반방 글(shared_notes)의 dharmaStatus 에도 맞춥니다.
   그러면 localStorage 가 빈 다른 브라우저에서도 글 앞에 합장 표시가 보입니다.
   내 글(서버가 알아보는 uid)에만 쓰고, 값이 같으면 서버를 건드리지 않습니다. */
async function syncSharedDharmaStatus(k){
  const d = ctx.getState().days[k];
  if (!d || !d.shared || !d.sharedDocId) return;
  const known = sharedDocById(d.sharedDocId);
  if (!known || !ownedByMe(known)) return;
  const val = dharmaStatusValue(d);
  if (String(known.dharmaStatus || '') === val) return;
  const f = await ctx.readyForWrite();
  if (!f) return;
  await f.updateDoc(f.doc(f.db, 'shared_notes', d.sharedDocId), { dharmaStatus: val });
  known.dharmaStatus = val;
  ctx.touchSharedStamp(f);
}

let editKey = null;            // 지금 고쳐 쓰는 날 (null이면 오늘 새로 담기)
const editDate = () => editKey || todayKey();

/* ============================================================
   풍선 팝업 (Popover) — 누른 달력 칸·리스트 단추 자리에 붙어 뜹니다
   ============================================================ */
const notePop = $('#notePop'), notePopIn = $('#notePopIn'), notePopTip = $('#notePopTip');
const popCompose = $('#popCompose'), popView = $('#popView'), popShared = $('#popShared'), popGg = $('#popGg');

let popState = { key:null, mode:'compose', anchor:null, anchorSel:null, ggOnly:false, fromView:false };
/* 오늘 상세 요일 자리 (수)↔(오늘) 교대 타이머 : 상세 풍선이 열려 있을 때만 돕니다 */
let ddAltTimer = null;
function stopDdAlt(){
  if (ddAltTimer){ clearInterval(ddAltTimer); ddAltTimer = null; }
}

const popOpen = () => !notePop.hidden;
function hasNote(k){ const d = ctx.getState().days[k]; return !!(d && (d.note || '').trim()); }

/* 화면을 다시 그려도 같은 날짜 칸을 새로 찾아, 꼬리가 그 자리를 계속 가리킵니다 */
function popAnchorEl(){
  if (popState.anchor && popState.anchor.isConnected) return popState.anchor;
  if (popState.anchorSel && popState.anchorSel.startsWith('shared:')){
    const sid = popState.anchorSel.slice(7);
    const sEl = document.querySelector(`#sharedList [data-sdoc="${sid}"]`)
             || document.querySelector(`#sharedList .edit-mini[data-shared-id="${sid}"]`);
    if (sEl) return sEl;
  }
  const k = popState.key;
  if (!k) return null;
  if (ctx.getState().view === 'calendar'){
    const cell = document.querySelector(`#calGrid .cell[data-k="${k}"]`);
    if (cell) return cell;
  }
  const item = document.querySelector(`#timeline .tl-item[data-k="${k}"]`);
  if (item){
    const inner = popState.anchorSel ? item.querySelector(popState.anchorSel) : null;
    return inner || item;
  }
  return null;
}

/* 누른 자리 위(자리가 모자라면 아래)에, 화면 밖으로 잘리지 않게 붙입니다.
   글이 길어 한쪽 자리에 다 들어가지 않을 때는 자리에 욱여넣어 줄이지 않고,
   풍선을 화면 안쪽으로 옮겨 위·아래 여백 16px만 남기고 화면 높이까지 넉넉히 폅니다.
   그렇게 옮겨 누른 자리를 풍선이 덮게 되면 꼬리만 감춥니다. */
function placePop(){
  const anchor = popAnchorEl();
  if (!anchor){ placePopCenter(); return; }
  const vv = window.visualViewport;
  const zoomed = !!(vv && vv.scale > 1.05);
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = vv ? vv.height : window.innerHeight;
  const vTop = vv ? vv.offsetTop : 0;
  const sx = window.scrollX || window.pageXOffset || 0;
  const sy = window.scrollY || window.pageYOffset || 0;
  const r = anchor.getBoundingClientRect();
  const held = notePop.contains(document.activeElement);
  // 누른 칸이 화면 밖으로 밀려나면 풍선도 닫습니다 (글을 쓰는 중이거나 확대 중에는 닫지 않음)
  if (!held && !zoomed && (r.bottom < vTop + 1 || r.top > vTop + vh - 1)){ closePop(); return; }

  const M = 10, GAP = 16, EDGE = 16;
  const w = notePop.offsetWidth;
  notePopIn.style.maxHeight = 'none';
  const natural = notePop.offsetHeight;
  const spaceBelow = vTop + vh - (r.bottom + GAP) - M;
  const spaceAbove = (r.top - GAP) - vTop - M;
  const below = spaceBelow >= spaceAbove;
  const space = Math.max(120, below ? spaceBelow : spaceAbove);

  // 긴 글도 내부 스크롤로 가두지 않고 페이지 위에 그대로 펼쳐, 확대 후 한 손가락 상하좌우 이동이 되게 합니다
  const tall = natural > space;
  const h = natural;

  let top = below ? (r.bottom + GAP) : (r.top - GAP - h);
  if (tall){
    top = Math.max(vTop + EDGE, Math.min(top, vTop + vh - EDGE - Math.min(h, vh - 2 * EDGE)));
  } else {
    top = Math.max(vTop + M, Math.min(top, vTop + vh - M - h));
  }
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(M, Math.min(left, vw - w - M));
  notePop.style.left = Math.round(left + sx) + 'px';
  notePop.style.top = Math.round(top + sy) + 'px';
  notePop.classList.toggle('up', !below);
  // 꼬리는 누른 칸의 한가운데를 가리키되 풍선 밖으로 나가지 않게
  // (긴 글이라 풍선이 누른 자리를 덮은 경우에는 꼬리 없이 띄웁니다)
  const tipFits = below ? (top + 1 >= r.bottom) : (top + h - 1 <= r.top);
  if (tipFits){
    // 꼬리 끝이 누른 자리 한가운데를 향하게 놓고, 풍선 밖으로 나가지 않게 합니다
    const tipX = Math.max(22, Math.min(w - 22, r.left + r.width / 2 - left));
    notePopTip.style.left = Math.round(tipX) + 'px';
    notePopTip.hidden = false;
  } else {
    notePopTip.hidden = true;
  }
}

/* 가리킬 칸을 찾지 못했을 때 (도반방 목록 등) : 화면 한가운데에 꼬리 없이 띄웁니다 */
function placePopCenter(){
  const vv = window.visualViewport;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = vv ? vv.height : window.innerHeight;
  const vTop = vv ? vv.offsetTop : 0;
  const sx = window.scrollX || window.pageXOffset || 0;
  const sy = window.scrollY || window.pageYOffset || 0;
  const M = 10;
  notePopIn.style.maxHeight = 'none';
  const w = notePop.offsetWidth, h = notePop.offsetHeight;
  notePop.style.left = Math.round(Math.max(M, (vw - w) / 2) + sx) + 'px';
  notePop.style.top = Math.round(Math.max(vTop + M, vTop + Math.max(M, (vh - h) / 2)) + sy) + 'px';
  notePop.classList.remove('up');
  notePopTip.hidden = true;
}

function closePop(){
  if (notePop.hidden) return;
  stopDdAlt();
  notePop.classList.remove('in');
  notePop.hidden = true;
  notePopTip.hidden = true;
  editKey = null;
  popState = { key:null, mode:'compose', anchor:null, anchorSel:null, ggOnly:false, fromView:false };
  popCompose.classList.remove('gg-only');
  { const ng = $('#noteGg'); if (ng) ng.checked = false; }
  if (popGg) popGg.hidden = true;
  selDay = todayKey();
  const grid = $('#calGrid');
  if (grid) grid.querySelectorAll('.cell[data-k]').forEach(c => c.classList.toggle('sel', c.dataset.k === todayKey()));
  if (typeof ggSync === 'function') ggSync();
  syncNickRow();
}

function showPop(){
  notePop.hidden = false;
  notePop.classList.remove('in');
  notePopTip.hidden = true;
  notePopIn.scrollTop = 0;
  sizeTextarea();
  placePop();
  requestAnimationFrame(()=>{
    if (notePop.hidden) return;
    // 글꼴·레이아웃이 앉은 뒤 한 번 더 맞춥니다
    sizeTextarea();
    placePop();
    notePop.classList.add('in');
  });
  // 웹 글꼴이 늦게 앉으면 줄 높이가 달라지므로 한 번 더 맞춥니다
  if (document.fonts && document.fonts.ready){
    document.fonts.ready.then(()=>{ if (!notePop.hidden){ sizeTextarea(); placePop(); } });
  }
}
function syncPopGg(){
  const k = popState.key || todayKey();
  const ok = popState.mode !== 'shared' && k <= todayKey();
  const row = $('#ggRow'); if (row) row.hidden = !ok;
  const ng = $('#noteGg'); if (ng) ng.disabled = !ok;
  if (popGg) popGg.hidden = !(ok && ng && ng.checked);
  if (typeof ggSync === 'function') ggSync();
}
function applyPopMode(){
  const m = popState.mode;
  popShared.hidden = m !== 'shared';
  popCompose.hidden = m !== 'compose';
  popView.hidden = m !== 'view';
  popCompose.classList.toggle('gg-only', m === 'compose' && !!popState.ggOnly);
  if (m === 'view') paintPopViewGg(popState.key || todayKey());
  else { const pvg = $('#popViewGg'); if (pvg) pvg.hidden = true; }
  syncPopGg();
  if (m === 'compose') syncNickRow();
  if (!popCompose.hidden) sizeTextarea();
}
function openPop(key, mode, anchor, anchorSel){
  if (mode !== 'view') stopDdAlt();
  popState = { key, mode, anchor: anchor || null, anchorSel: anchorSel || null, ggOnly:false, fromView:false };
  const ng = $('#noteGg');
  if (ng) ng.checked = !!(mode === 'compose' && key <= todayKey() && typeof ggHasDay === 'function' && ggHasDay(key));
  applyPopMode();
  showPop();
}
function openGgOnly(k, anchor, anchorSel){
  k = k || todayKey();
  if (k > todayKey()) return;
  const replied = k === todayKey() && hasNote(todayKey()) && dharmaReplied(day(todayKey()));
  editKey = (k === todayKey() && hasNote(todayKey()) && !replied) ? todayKey() : null;
  popState = { key:k, mode:'compose', anchor:anchor || null, anchorSel:anchorSel || null, ggOnly: k < todayKey() || replied, fromView:false };
  paintCompose(k);
  const ng = $('#noteGg'); if (ng) ng.checked = true;
  applyPopMode();
  showPop();
}

/* ---------- 풍선 안의 모습 ---------- */
function syncComposeOffline(d){
  const off = isOffline();
  const h = $('#offlineComposeHint');
  if (h) h.hidden = !off;
  if (off){
    $('#noteShare').checked = false;
    $('#noteShare').disabled = true;
    $('#noteDharma').checked = false;
    $('#noteDharma').disabled = true;
    $('#dharmaTone').disabled = true;
  } else {
    $('#noteShare').disabled = false;
    const replied = d ? dharmaReplied(d) : false;
    $('#noteDharma').disabled = replied;
    $('#dharmaTone').disabled = replied;
  }
  syncNickRow();
  syncDharmaRow();
}
function syncOverscrollOffline(notify){
  const off = isOffline();
  document.documentElement.style.overscrollBehaviorY = off ? 'contain' : '';
  if (document.body) document.body.style.overscrollBehaviorY = off ? 'contain' : '';
  if (notify){
    toast(off ? '📡 오프라인 모드입니다 · 호흡과 내 달력은 그대로 쓰실 수 있어요' : '인터넷이 다시 연결되었습니다 🪷');
  }
}
syncOverscrollOffline(false);
let pullStartY = 0, lastOfflinePullToast = 0;
window.addEventListener('touchstart', (e) => {
  if (isOffline() && window.scrollY <= 2 && e.touches && e.touches.length === 1){
    pullStartY = e.touches[0].clientY;
  } else {
    pullStartY = 0;
  }
}, { passive: true });
window.addEventListener('touchmove', (e) => {
  if (!pullStartY || !isOffline() || window.scrollY > 2) return;
  if (e.touches && e.touches.length === 1 && e.touches[0].clientY - pullStartY > 36){
    pullStartY = 0;
    if (Date.now() - lastOfflinePullToast > 4000){
      lastOfflinePullToast = Date.now();
      toast('📡 오프라인 모드입니다 · 호흡과 내 달력은 그대로 쓰실 수 있어요');
    }
  }
}, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncOverscrollOffline(false);
});
window.addEventListener('online', () => {
  syncOverscrollOffline(true);
  if (!notePop.hidden && popState.mode === 'compose') syncComposeOffline(day(popState.key || todayKey()));
});
window.addEventListener('offline', () => {
  syncOverscrollOffline(true);
  if (!notePop.hidden && popState.mode === 'compose') syncComposeOffline(day(popState.key || todayKey()));
});
function paintCompose(k){
  stopDdAlt();
  const d = day(k);
  const ev = calEventFor(k);
  const editing = !!editKey;
  $('#popComposeHead').textContent = (editing ? '오늘의 마음 고쳐 쓰기' : '마음 남기기') + (ev ? ` · ${ev.icon} ${ev.name}` : '');
  $('#popOnce').hidden = editing;
  $('#popComposeHint').hidden = false;
  $('#dailyHint').hidden = editing;
  $('#noteEditHint').hidden = !editing;
  if (editing) $('#noteEditHint').textContent = '고친 뒤 ‘고쳐 담기’를 눌러 주세요.';
  $('#noteSave').textContent = editing ? '고쳐 담기' : '마음 담기';
  $('#noteCancel').hidden = !editing;
  const msg = $('#noteMsg'); msg.className = 'msg'; msg.textContent = '';
  $('#noteShare').checked = !!d.shared;
  $('#authorName').value = ((d.sharedAuthor || '').trim() || ctx.nick.get() || DEFAULT_NICK).slice(0, 20);
  syncNickRow();
  // 부처님법 답변받기 : 답장이 아직 오지 않은 글만 신청·수정할 수 있습니다
  const replied = dharmaReplied(d);
  $('#noteDharma').checked = !replied && !!d.dharmaReq;
  $('#noteDharma').disabled = replied;
  $('#dharmaTone').value = ctx.dharmaToneOf(d);
  $('#dharmaTone').disabled = replied;
  syncDharmaRow();
  syncComposeOffline(d);
  noteText.value = editing ? (d.note || '') : '';
  noteLen.textContent = String(noteText.value.length);
  sizeTextarea();
}

function paintPopView(k){
  const rec = ctx.getState().days[k] || {};
  const isToday = k === todayKey();
  const note = (rec.note || '').trim();
  const _pvYm = k.slice(0,7), _pvLast = lastDayKey(_pvYm);
  const futureMonth = !!(k === _pvLast && k > todayKey() && ggMonthSummary(_pvYm).has);
  // 다른 날짜를 열 때 지난 저장 안내 같은 문구가 남아 있지 않게 비웁니다
  const msg = $('#noteMsg'); msg.className = 'msg'; msg.textContent = '';
  const ev = calEventFor(k);
  stopDdAlt();
  if (isToday){
    /* '오늘'을 따로 붙이면 도반방 표식이 다음 줄로 떨어지므로,
       요일 자리에서 (수)↔(오늘)을 번갈아 보여 한 줄을 지킵니다 */
    const d = parseKey(k);
    const ddDate = $('#ddDate');
    ddDate.textContent = `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 `;
    ddDate.setAttribute('aria-label', `${prettyDateFull(k)} 오늘`);
    const alt = document.createElement('span');
    alt.className = 'dd-alt'; alt.setAttribute('aria-hidden', 'true');
    alt.textContent = `(${WD[d.getDay()]})`;
    ddDate.appendChild(alt);
    let showToday = false;
    ddAltTimer = setInterval(()=>{
      if (notePop.hidden || popView.hidden || popState.mode !== 'view' || popState.key !== todayKey()){
        stopDdAlt(); return;
      }
      showToday = !showToday;
      alt.textContent = showToday ? '(오늘)' : `(${WD[d.getDay()]})`;
    }, 1800);
    $('#ddWeek').textContent = ev ? `${ev.icon} ${ev.name}` : '';
  } else {
    $('#ddDate').textContent = prettyDateFull(k);
    $('#ddDate').removeAttribute('aria-label');
    $('#ddWeek').textContent = ev
      ? `${ev.icon} ${ev.name}`
      : (k > todayKey() ? (futureMonth ? '아직 오지 않은 날 · 이달 결산' : '아직 오지 않은 날') : '');
  }
  const chips = $('#ddChips'); chips.textContent = '';
  // 오늘 날짜에도 다른 날짜와 똑같이 세 가지 수행 칩을 보입니다
  {
    const mk = (label, on) => { const s = document.createElement('span'); s.className = 'chip' + (on ? ' on' : ''); s.textContent = label; chips.appendChild(s); };
    mk(rec.read ? '글 읽기 ✓' : '글 읽기 ·', !!rec.read);
    mk((rec.breath || 0) > 0 ? `호흡 ${rec.breath}회 ✓` : '호흡 ·', (rec.breath || 0) > 0);
    mk(rec.thought ? '마음 ✓' : '마음 ·', !!rec.thought);
  }
  // 부처님법 답변 상태는 칩 줄이 아니라 글 바로 앞에 합장·촛불 아이콘으로만
  const cDays = (typeof ctx.candleStore.load === 'function' ? ctx.candleStore.load().days : {}) || {};
  const hasCandle = !!cDays[k];
  const txt = $('#ddNoteText');
  if (note){
    txt.hidden = false; txt.textContent = note;
    { const dm = dharmaMark(rec); if (dm) txt.insertBefore(dm, txt.firstChild); }
    if (hasCandle){
      const cm = document.createElement('span');
      cm.className = 'dd-candle'; cm.textContent = '🕯️ '; cm.title = '촛불을 밝힌 날';
      txt.insertBefore(cm, txt.firstChild);
    }
  } else if (hasCandle){
    txt.hidden = false; txt.textContent = '🕯️ 소원 촛불을 올린 날';
  } else {
    txt.hidden = true; txt.textContent = '';
  }
  paintShareTag($('#ddShareTag'), !!note, sharedState(rec));
  const rep = String(rec.dharmaReply || '').trim();
  paintDharmaAnswer(rec);
  $('#ddGoEdit').hidden = !(isToday && note) || !!rep;
  $('#ddLocked').hidden = !(!!rep && isToday && note);
  $('#ddDelete').hidden = !note || futureMonth;
  // 지난날 글 : 내용은 고칠 수 없지만 도반방에 올렸다 내렸다 할 수 있습니다
  const tg = $('#ddShareToggle');
  const on = sharedState(rec);
  tg.hidden = !(note && !isToday) || futureMonth;
  if (!tg.hidden){
    tg.textContent = on ? '도반방 내리기' : '도반방 올리기';
    tg.title = on ? '도반방에서 내리고 이 기기에만 나만 보는 글로 남깁니다' : '이 글을 도반방에 올립니다';
    tg.disabled = false;
  }
  const empty = $('#ddNoNote');
  empty.hidden = !!note || isToday || futureMonth;
  empty.textContent = ev
    ? `${ev.icon} ${ev.name} · ${ev.desc}`
    : ((k > todayKey()) ? '아직 오지 않은 날입니다.' : '이 날은 남긴 마음이 없습니다.');
  paintPopViewGg(k);
}

/* 글 보기 화면 아래 : 그날 공과격 요약 줄
   - 오늘·과거 : 기록이 있으면 요약 + 버튼, 없으면 버튼만 오른쪽에 보여 준다
   - 미래·도반방 풍선 : 숨김 */
function paintPopViewGg(k){
  const line = $('#popViewGg'); if (!line) return;
  const top = $('#popViewGgTop'), monEl = $('#popViewGgMonth');
  const kk = k || popState.key || todayKey();
  const _ym = kk.slice(0,7), _isLast = kk === lastDayKey(_ym);
  const _mon = _isLast ? ggMonthSummary(_ym) : { has:false };
  const _showMon = !!(_isLast && _mon.has);
  if (monEl){ monEl.hidden = !_showMon; if (_showMon) monEl.textContent = ggMonthLine(_ym, _mon); }
  line.classList.toggle('only-month', _showMon && kk > todayKey());
  if (top) top.hidden = kk > todayKey();
  if (kk > todayKey()){ line.classList.remove('only-btn'); line.hidden = !_showMon; return; }
  const arr = Array.isArray(ggData[kk]) ? ggData[kk] : [];
  const ge = $('#popViewGgGong'), we = $('#popViewGgGwa');
  const sep = line.querySelector('.pvg-sep');
  const sum = line.querySelector('.pvg-sum');
  if (!arr.length){
    if (sum) sum.hidden = true;
    line.classList.add('only-btn');
    line.hidden = false;
    return;
  }
  if (sum) sum.hidden = false;
  line.classList.remove('only-btn');
  let gong = 0, gwa = 0;
  arr.forEach(it => { const v = Math.abs(Number(it.v) || 0); if (it.sign === 'gwa') gwa += v; else gong += v; });
  if (ge){ ge.textContent = `공 +${gong}`; ge.classList.remove('pvg-none'); ge.classList.toggle('zero', !gong); }
  if (we){ we.hidden = false; we.textContent = gwa ? `과 -${gwa}` : '과 0'; we.classList.toggle('zero', !gwa); }
  if (sep) sep.hidden = false;
  line.hidden = false;
}

/* 오늘 마음 쓰기 풍선 */
function openWrite(k, anchor, anchorSel){
  editKey = null;
  paintCompose(k);
  openPop(k, 'compose', anchor, anchorSel);
  preloadTypoGuard();
  setTimeout(()=>{ if (!notePop.hidden) noteText.focus({ preventScroll:true }); }, 45);
}

/* 그날의 마음 보기 풍선 (오늘은 글 + 고쳐 쓰기·지우기, 지난날은 읽기만) */
function openView(k, anchor, anchorSel){
  editKey = null;
  paintPopView(k);
  openPop(k, 'view', anchor, anchorSel);
  // 답장이 아직 없는 신청이라면, 열어 보는 김에 서버에 답장이 앉았는지 살펴봅니다
  const rec = ctx.getState().days[k];
  if (rec && rec.dharmaReq && !dharmaReplied(rec)) syncDharmaReplies().catch(()=>{});
}

/* 풍선 안에서 바로 고쳐 쓰기 : 화면을 옮기지 않고 같은 풍선이 편집 모습으로 바뀝니다 */
function startEdit(k, seed, anchor, anchorSel){
  k = k || todayKey();
  if (k !== todayKey()){
    toast('오늘의 마음만 고칠 수 있어요. 지난날의 글은 지울 수 있습니다');
    openView(k, anchor || popAnchorEl(), anchorSel);
    return;
  }
  // 답장이 이미 도착한 글은 글과 답장이 어긋나지 않게 고칠 수 없습니다 (지우기만)
  if (dharmaReplied(day(k))){
    toast('답장이 도착한 글은 수정할 수 없습니다');
    openView(k, anchor || popAnchorEl(), anchorSel);
    return;
  }
  preloadTypoGuard();
  const d = day(k);
  // 이 기기에 글이 없는데 도반방 글에서 들어온 경우, 그 글로 채워 둡니다
  if (!(d.note || '').trim() && seed && seed.text){
    d.note = seed.text; d.thought = true; d.shared = true;
    d.sharedText = seed.text;
    if (seed.author) d.sharedAuthor = seed.author;
    if (seed.id) d.sharedDocId = seed.id;
    ctx.save(); renderCalendar(); refreshNotes();
  } else if (seed && seed.id && !d.sharedDocId){
    // 도반방 목록에서 ‘수정’을 누른 그 글을 그대로 고칠 수 있게 기억해 둡니다
    d.sharedDocId = seed.id; ctx.save();
  }
  if (ctx.getState().tab !== 'cal') showTab('cal', { keepScroll: true });
  const fromView = popState.mode === 'view';
  editKey = k;
  paintCompose(k);
  openPop(k, 'compose', anchor || popAnchorEl(), anchorSel);
  popState.fromView = fromView;
  setTimeout(()=>{
    if (notePop.hidden) return;
    noteText.focus({ preventScroll:true });
    noteText.setSelectionRange(noteText.value.length, noteText.value.length);
  }, 45);
}

/* 저장한 뒤 같은 풍선을 ‘오늘 쓴 마음’ 모습으로 바꿉니다 */
function showTodaySaved(){
  if (notePop.hidden) return;
  popState.mode = 'view'; popState.ggOnly = false;
  paintPopView(todayKey());
  popCompose.hidden = true; popView.hidden = false; popShared.hidden = true;
  popCompose.classList.remove('gg-only');
  { const ng = $('#noteGg'); if (ng) ng.checked = false; }
  if (popGg) popGg.hidden = true;
  placePop();
}
function refreshPopView(){
  if (notePop.hidden || popState.mode !== 'view') return;
  const k = popState.key || todayKey();
  if (hasNote(k)) paintPopView(k);
  else if (k === todayKey()){
    editKey = null; paintCompose(todayKey()); popState.mode = 'compose'; popState.ggOnly = false;
    popCompose.hidden = false; popView.hidden = true; popShared.hidden = true;
    popCompose.classList.remove('gg-only');
    { const ng = $('#noteGg'); if (ng) ng.checked = false; }
    if (popGg) popGg.hidden = true;
  }
  placePop();
}

/* 달력에서 날짜를 고르면 그 칸 자리에 풍선이 열립니다 */
let swipedAt = 0;
function pickDay(k, anchor){
  if (Date.now() - swipedAt < 320) return;
  // 같은 칸을 다시 눌렀을 때는 쓰던 글을 잃지 않도록 풍선을 그대로 둡니다
  if (popOpen() && popState.key === k) return;
  selDay = k;
  const grid = $('#calGrid');
  if (grid) grid.querySelectorAll('.cell[data-k]').forEach(c => c.classList.toggle('sel', c.dataset.k === k));
  if (typeof ggSync === 'function') ggSync();
  if (k === todayKey()){
    if (hasNote(todayKey())) openView(todayKey(), anchor); else openWrite(todayKey(), anchor);
    return;
  }
  openView(k, anchor);
}

/* 이 기기에 남긴 마음 지우기 :
   도반방에 함께 나눈 글과 부처님법 답변 신청(받은 답장 포함)도 함께 지워
   지운 글이 도반방이나 답장함에 남아 있지 않게 합니다. */
async function deleteNote(k){
  k = k || todayKey();
  const d = ctx.getState().days[k];
  if (!d || !(d.note || '').trim()) return;
  const dharmaDocId = d.dharmaDocId || (d.dharmaReq ? dharmaDocIdFor(k) : '');
  const hadDharma = !!(d.dharmaReq || dharmaDocId);
  const hadShared = !!(d.shared || d.sharedDocId);
  const prevSharedText = d.sharedText || d.note || '';
  const prevAuthor = d.sharedAuthor || '';
  const prevSharedDocId = d.sharedDocId || '';
  const ask = (k === todayKey() ? '오늘 남긴 마음을 지울까요?' : `${prettyDate(k)}에 남긴 마음을 지울까요?`)
    + (hadShared ? '\n도반방에 나눈 글도 함께 내려갑니다.' : '')
    + (hadDharma ? '\n부처님법 답변 신청(받은 답장 포함)도 함께 사라집니다.' : '');
  if (!confirm(ask)) return;
  if (hadShared){
    try {
      const f = await ctx.readyForWrite();
      const docId = prevSharedDocId || (typeof findSharedDocId === 'function' ? await findSharedDocId(k, prevSharedText, prevAuthor) : '');
      if (f && docId){
        await f.deleteDoc(f.doc(f.db, 'shared_notes', docId));
        ctx.touchSharedStamp(f);
        setLikedIds(likedIds().filter(x => x !== docId));
        sharedDocs = sharedDocs.filter(x => x.id !== docId);
      }
    } catch(e){ console.warn('[쉼터] 달력 삭제 시 도반방 글 내리기 실패', e); }
  }
  delete d.note; delete d.noteAt;
  delete d.shared; delete d.sharedText; delete d.sharedAuthor; delete d.sharedDocId;
  delete d.dharmaReq; delete d.dharmaDocId; delete d.dharmaTone;
  delete d.dharmaReply; delete d.dharmaSource;
  d.thought = false;
  ctx.save();
  editKey = null;
  noteText.value = ''; noteLen.textContent = '0';
  renderPills(); renderCalendar(); refreshNotes();
  loadShared({ silent: true });
  toast('남긴 마음을 지웠습니다');
  if (!notePop.hidden && popState.key === k){
    // 지운 자리에서 바로 다시 쓸 수 있게 풍선을 바꿔 줍니다
    if (k === todayKey()) openWrite(todayKey(), popState.anchor);
    else { paintPopView(k); placePop(); }
  }
  if (dharmaDocId && !(await cancelDharmaRequest(dharmaDocId))){
    toast('부처님법 답변 신청을 서버에서 거두지 못했습니다. 잠시 뒤 다시 지워 주세요');
  }
}
$('#noteCancel').addEventListener('click', ()=>{
  const k = popState.key || todayKey();
  const a = popState.anchor, sel = popState.anchorSel, back = popState.fromView;
  editKey = null;
  if (back && hasNote(k)) openView(k, a, sel); else closePop();
});
$('#notePopClose').addEventListener('click', closePop);
$('#ggClose').addEventListener('click', closePop);
$('#noteGg').addEventListener('change', ()=>{
  const ng = $('#noteGg');
  const k = popState.key || todayKey();
  const ok = popState.mode !== 'shared' && k <= todayKey();
  if (ng.checked && !ok) ng.checked = false;
  if (popGg) popGg.hidden = !(ok && ng.checked);
  if (typeof ggSync === 'function') ggSync();
  notePopIn.scrollTop = 0; placePop();
});
$('#popViewGgBtn').addEventListener('click', ()=>{
  if (popState.mode !== 'view') return;
  const k = popState.key || todayKey();
  if (k > todayKey()) return;
  openGgOnly(k, popState.anchor, popState.anchorSel);
});
$('#ddGoEdit').addEventListener('click', ()=>{
  const k = popState.key || todayKey();
  startEdit(k, null, popState.anchor, popState.anchorSel);
});
$('#ddShareToggle').addEventListener('click', ()=>{
  const k = popState.key || todayKey();
  toggleShareNote(k, $('#ddShareToggle'));
});
$('#ddDelete').addEventListener('click', ()=>{
  const k = popState.key || todayKey();
  deleteNote(k);
});

/* 바깥을 누르거나 Esc를 누르면 닫힙니다 (지금 풍선을 연 그 칸을 다시 누를 때는 그대로) */
document.addEventListener('pointerdown', e=>{
  if (notePop.hidden) return;
  const path = e.composedPath ? e.composedPath() : [];
  if (path.includes(notePop) || (e.target.closest && e.target.closest('#notePop'))) return;
  if (e.target.closest && e.target.closest('#ggHelpModal')) return;
  if (e.target.closest && e.target.closest('.tg-back')) return;
  const anchor = popAnchorEl();
  if (anchor && path.includes(anchor)) return;
  closePop();
}, true);
document.addEventListener('keydown', e=>{
  if (e.key === 'Escape' && !notePop.hidden){
    const gm = document.getElementById('ggHelpModal');
    if (gm && !gm.hidden) return;
    if (document.querySelector('.tg-back')) return;
    closePop();
  }
});

/* 화면을 굴리거나 크기가 바뀌어도 꼬리가 누른 칸을 계속 따라갑니다 */
let popRaf = null;
function followAnchor(){
  if (notePop.hidden) return;
  if (window.visualViewport && window.visualViewport.scale > 1.05) return;
  if (popRaf) cancelAnimationFrame(popRaf);
  popRaf = requestAnimationFrame(()=>{ popRaf = null; if (!notePop.hidden) placePop(); });
}
window.addEventListener('resize', followAnchor);
// 풍선 안의 안내 문구나 별명 칸이 늘어나도 꼬리가 누른 자리를 계속 가리키게 합니다
if (window.ResizeObserver){
  new ResizeObserver(()=> followAnchor()).observe(notePop);
}

/* 호흡 탭에서 ‘나의 달력’의 오늘 마음 풍선으로 건너가기 */

/* ---------- 도반방 글 거르기 (인터넷 주소 · 연락처 · 불편한 표현 · 광고) ---------- */
const RE_URL = /(?:https?:\/\/|www\.|(?:[a-z0-9-]+\.)+(?:com|net|org|kr|io|ly|me|gl|gg|tv|xyz|top|shop|site|click|link|club|biz|info|app|dev|cc)(?![a-z]))/i;
const RE_OPEN = /(open\.kakao|bit\.ly|tinyurl|t\.co\/|goo\.gl|naver\.me|band\.us|linktr)/i;
const RE_PHONE = /(?:^|[^0-9])(?:01[016789]|02|0[3-6][1-9]|070|050[0-9])[-.\s]?\d{3,4}[-.\s]?\d{4}(?![0-9])/;
const RE_TELL = /(?:^|[^0-9])1[5-9]\d{2}[-.\s]?\d{4}(?![0-9])/;
const RE_RAW = /(시발|씨발|씨팔|씹새|씹년|씹놈|병신|빙신|개새끼|개색끼|지랄|존나|좆|미친놈|미친년|섹스|야동|포르노|조건만남|원조교제)/i;
const RE_AD = /(카지노|바카라|홀덤|파워볼|먹튀|안전놀이터|스포츠토토|배팅|베팅|환전|고수익|수익\s*보장|성인\s*사이트|문화상품권|상품권\s*매입|계좌\s*이체|당일\s*입금|24시간\s*상담|무직|저금리\s*대출|대출\s*상담|대출\s*광고|텔레그램|오픈채팅|오픈카톡|카톡\s*주세요|카톡\s*문의)/i;
const RE_SOFT = /(대출|사다리|토토)/i;
const RE_SPAMCTX = /(사이트|주소|추천인|가입\s*코드|가입코드|이벤트|놀이터|배당|입금|계좌|상담|문의|광고|홍보|수익|충전|머니|조작|프로그램|픽스터)/i;
const NOTE_BLOCK = {
  link: '인터넷 주소가 들어 있어 도반방에는 올리지 않았어요. 마음은 이 기기에 조용히 담아 두었습니다.',
  phone: '연락처로 보이는 숫자가 들어 있어 도반방에는 올리지 않았어요. 마음은 이 기기에 조용히 담아 두었습니다.',
  word: '불편한 표현이 들어 있어 도반방에는 올리지 않았어요. 마음은 이 기기에 조용히 담아 두었습니다.',
  ad: '광고나 홍보로 보이는 말이 들어 있어 도반방에는 올리지 않았어요. 마음은 이 기기에 조용히 담아 두었습니다.'
};
function blockedReason(text){
  const t = String(text || '').replace(/[\u200b-\u200d\ufeff]/g, '');
  if (RE_URL.test(t) || RE_OPEN.test(t)) return NOTE_BLOCK.link;
  if (RE_PHONE.test(t) || RE_TELL.test(t)) return NOTE_BLOCK.phone;
  if (RE_RAW.test(t)) return NOTE_BLOCK.word;
  if (RE_AD.test(t)) return NOTE_BLOCK.ad;
  if (RE_SOFT.test(t) && RE_SPAMCTX.test(t)) return NOTE_BLOCK.ad;
  return null;
}

function storageWritable(){
  try { const k = '__shimteo_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; }
  catch(e){ return false; }
}
async function likelyIncognito(){
  try {
    if (navigator.storage && navigator.storage.estimate){
      const est = await navigator.storage.estimate();
      if (est && typeof est.quota === 'number' && est.quota > 0 && est.quota < 350 * 1024 * 1024) return true;
    }
  } catch(e){}
  return false;
}

async function saveNote(){
  const k = editDate();
  const d = day(k);
  const isToday = k === todayKey();
  let text = noteText.value.trim();
  const share = $('#noteShare').checked;
  const msg = $('#noteMsg');
  if (!text){ msg.className = 'msg err'; msg.textContent = '아직 마음이 비어 있습니다. 한 줄이라도 좋아요.'; noteText.focus(); return; }
  const tgMod = await loadTypoGuard();
  if (tgMod && tgMod.checkBeforeSubmit){
    const tg = await tgMod.checkBeforeSubmit(text, { title: '마음 글 맞춤법 확인' });
    if (tg.action === 'cancel'){ noteText.focus(); return; }
    if (tg.action === 'fix'){ text = tg.text; noteText.value = text; noteLen.textContent = String(text.length); }
  }
  if (!storageWritable() || await likelyIncognito()){
    msg.className = 'msg err';
    msg.textContent = '브라우저 시크릿 모드이거나 저장 공간이 제한되어 있어 글을 남길 수 없습니다. 일반 브라우저에서 열어 주세요. (시크릿 모드에서는 창을 닫으면 본인 열쇠와 기록이 사라집니다.)';
    return;
  }

  const wantDharma = $('#noteDharma').checked && !dharmaReplied(d);
  if (share || wantDharma){
    const fCheck = await ctx.readyForWrite();
    if (!fCheck){
      msg.className = 'msg err';
      msg.textContent = '브라우저 시크릿 모드이거나 익명 인증키를 받지 못해 도반방 글쓰기·답변 신청을 할 수 없습니다. 일반 브라우저에서 열어 주세요. (시크릿 모드에서는 창을 닫으면 본인 열쇠가 사라져 내 글 수정이나 답장 확인이 되지 않습니다.)';
      return;
    }
  }
  const tone = dharmaToneValue();
  const hadDharma = !!d.dharmaReq;
  let dharmaWarn = '';
  // 담은 결과 한 줄에, 답변 신청에 문제가 있으면 그 안내를 함께 붙입니다
  const dharmaTail = () => {
    const parts = [];
    if (wantDharma && !dharmaWarn) parts.push('부처님법 답변은 다음 날 새벽에 도착합니다.');
    if (dharmaWarn) parts.push(dharmaWarn);
    return parts.length ? ' ' + parts.join(' ') : '';
  };
  const setMsg = (cls, t) => { msg.className = cls; msg.textContent = t + dharmaTail(); };

  // 도반방에 보일 이름 (비어 있으면 익명도반, 링크·연락처·불편한 표현은 거름)
  let author = DEFAULT_NICK, nickBlocked = null;
  if (share){
    author = nickValue();
    nickBlocked = blockedReason(author);
    $('#authorName').value = author;
    if (!nickBlocked) ctx.nick.save(author);
  }
  const blocked = share ? (nickBlocked || blockedReason(text)) : null;
  const sharedBefore = !!d.shared;
  const prevSharedText = d.sharedText || '';
  const prevAuthor = d.sharedAuthor || '';
  const wasThought = !!d.thought;

  d.note = text; d.thought = true; d.noteAt = new Date().toISOString();
  try { localStorage.removeItem('shimteo.draft.v1.cal'); } catch(e){}
  if (share && !blocked){ d.shared = true; d.sharedAuthor = author; }
  const firstThoughtToday = isToday && !wasThought && !d.thoughtCounted;
  if (firstThoughtToday) d.thoughtCounted = true;
  ctx.save();
  maybeTipFirstRecord();
  if (firstThoughtToday) bumpWithActive(d, 'thoughtCount');
  renderPills(); renderCalendar(); refreshNotes();

  // 부처님법 답변 신청 : 글을 담은 뒤 서버의 비공개 답장함과 맞춥니다
  if (wantDharma || hadDharma){
    dharmaWarn = await pushDharma(k, text, wantDharma, tone, hadDharma);
    renderCalendar(); refreshNotes();
  }

  // 이름이 거름에 걸린 경우 : 마음은 기기에 담고, 적은 글은 그대로 둠
  if (share && nickBlocked){
    editKey = k;
    paintCompose(k);
    placePop();
    setMsg('msg err', '도반방에 보일 이름에 인터넷 주소나 연락처, 불편한 표현이 들어 있어 함께 나누지 못했어요. 이름을 고친 뒤 다시 눌러 주세요. 마음은 이 기기에 담아 두었습니다.');
    $('#authorName').focus();
    toast('이 마음은 내 폰에 담아 두었습니다');
    return;
  }

  editKey = null;
  noteText.value = ''; noteLen.textContent = '0';
  autoGrow();
  if (isToday) showTodaySaved();
  setMsg('msg', isToday
    ? '오늘 마음을 담아 두었어요.'
    : `${prettyDate(k)}의 마음을 담아 두었어요.`);
  if (!blocked) toast(isToday ? '오늘의 마음을 담았습니다 🪷' : `${prettyDate(k)}의 마음을 담았습니다`);

  if (share && blocked){
    setMsg('msg err', blocked);
    toast('이 마음은 내 폰에 담아 두었습니다');
    return;
  }

  // 도반방에 나누지 않은 글 : 이 기기에만 담습니다.
  // 이미 도반방에 나눈 글을 체크 해제하고 저장했다면, 그 글을 도반방(Firestore)에서 실제로 지웁니다.
  if (!share){
    if (!sharedBefore) return;
    const btnU = $('#noteSave'); btnU.disabled = true;
    const f = await ctx.readyForWrite();
    if (!f){
      setMsg('msg err', '지금은 도반방에 연결하지 못해 내리지 못했습니다. 마음은 이 기기에 담아 두었습니다.');
      btnU.disabled = false;
      return;
    }
    try {
      const docId = d.sharedDocId || await findSharedDocId(k, prevSharedText, prevAuthor);
      if (docId){
        await f.deleteDoc(f.doc(f.db, 'shared_notes', docId));
        await ctx.touchSharedStamp(f);
        setLikedIds(likedIds().filter(x => x !== docId));
        sharedDocs = sharedDocs.filter(x => x.id !== docId);
      } else {
        console.warn('[쉼터] 도반방에서 내릴 글을 찾지 못했습니다', k);
      }
      // 이 기기 기록 : 나눔 표시만 걷어 내고 글은 ‘나만 보기’로 남깁니다
      d.shared = false; d.sharedDocId = ''; d.sharedText = ''; d.sharedAuthor = '';
      ctx.save();
      refreshNotes(); refreshPopView();
      loadShared({ silent: true });
      setMsg('msg', '도반방에서 내리고 이 기기에만 나만 보는 글로 남겼어요.');
      toast('도반방에서 내렸습니다. 이 기기에는 나만 보는 글로 남아 있어요');
    } catch(e){
      console.warn('[쉼터] 도반방에서 글 내리기 실패', e);
      setMsg('msg err', isDenied(e)
        ? '이 글은 잠금 전에 올린 글이라 이 기기의 열쇠로는 도반방에서 내릴 수 없어요. 고친 마음은 이 기기에 담아 두었습니다.'
        : '도반방에서 내리지 못했습니다. 잠시 뒤 다시 눌러 주세요. 마음은 이 기기에 담아 두었습니다.');
      if (isDenied(e)){
        d.shared = false; d.sharedDocId = ''; d.sharedText = ''; d.sharedAuthor = '';
        ctx.save();
      }
      refreshNotes();
    }
    btnU.disabled = false;
    return;
  }

  const btn = $('#noteSave'); btn.disabled = true;
  setMsg('msg', sharedBefore ? '도반방의 내 글을 고치는 중…' : '도반방에 올리는 중…');
  const f = await ctx.readyForWrite();
  if (!f){
    setMsg('msg err', '지금은 도반방에 연결하지 못했습니다. 마음은 이 기기에 잘 저장해 두었습니다.');
    btn.disabled = false;
    return;
  }
  try {
    let docId = null;
    if (sharedBefore) docId = d.sharedDocId || await findSharedDocId(k, prevSharedText, prevAuthor);
    const known = docId ? sharedDocById(docId) : null;
    const legacy = !!(docId && known && !ownedByMe(known));   // 잠금 전에 올린 글 : 서버가 고치기를 받지 않습니다
    if (legacy) docId = null;
    if (docId){
      // 이미 나눈 글은 새로 올리지 않고 그 글을 그 자리에서 고칩니다
      await f.updateDoc(f.doc(f.db, 'shared_notes', docId), { text: text.slice(0, 1000), author, dharmaStatus: dharmaStatusValue(d) });
      ctx.touchSharedStamp(f);
      d.sharedDocId = docId; d.shared = true; d.sharedText = text; d.sharedAuthor = author; ctx.save();
      setMsg('msg', '고친 글과 별명을 도반방에도 함께 반영했습니다.');
      toast('도반방의 내 글도 함께 고쳤습니다 🪷');
    } else {
      const ref = await f.addDoc(f.collection(f.db, 'shared_notes'), {
        date: k, text: ctx.mask.text(text).slice(0, 1000), createdAt: f.serverTimestamp(), author: ctx.mask.name(author), uid: ctx.getUid(), dharmaStatus: dharmaStatusValue(d)
      });
      ctx.touchSharedStamp(f);
      d.sharedDocId = ref.id; d.shared = true; d.sharedText = text; d.sharedAuthor = author; ctx.save();
      setMsg('msg', legacy
        ? '잠금 전에 올린 옛 글은 그대로 두고, 고친 마음을 새 글로 나눴습니다.'
        : (sharedBefore
          ? '도반방에서 원래 글을 찾지 못해 고친 글로 다시 나눴습니다.'
          : `${author} 이름으로 도반방에 함께 나눴습니다.`));
    }
    refreshNotes(); refreshPopView();
    loadShared({ silent: true });
  } catch(e){
    console.warn('[쉼터] 도반방 저장 실패', e);
    setMsg('msg err', isDenied(e)
      ? '도반방의 이 글은 잠금 전에 올린 글이라 고칠 수 없어요. 고친 마음은 이 기기에 담아 두었습니다.'
      : '고친 글을 도반방에 반영하지 못했습니다. 마음은 이 기기에 잘 저장해 두었습니다.');
    refreshNotes();
  }
  btn.disabled = false;
}
$('#noteSave').addEventListener('click', saveNote);

/* ============================================================
   Panel 3 — 달력 · 리스트
   ============================================================ */
function monthKeys(ym){
  const [y,m] = ym.split('-').map(Number);
  const first = new Date(y, m-1, 1), last = new Date(y, m, 0);
  const keys = [];
  for (let d=1; d<=last.getDate(); d++) keys.push(`${y}-${pad(m)}-${pad(d)}`);
  return { keys, first, last, y, m };
}

function streak(){
  let n = 0;
  const start = dayHas(todayKey()) ? new Date() : (()=>{ const d = new Date(); d.setDate(d.getDate()-1); return d; })();
  const cur = new Date(start);
  while (dayHas(keyOf(cur))) { n++; cur.setDate(cur.getDate()-1); if (n > 400) break; }
  return n;
}

function renderSummary(){
  const { keys } = monthKeys(ctx.getState().month);
  let bloom = 0, breath = 0;
  keys.forEach(k => {
    if (dayCount(k) === 3) bloom++;
    breath += (ctx.getState().days[k]?.breath || 0);
  });
  $('#sumBloom').textContent = bloom;
  $('#sumStreak').textContent = streak();
  $('#sumBreath').textContent = breath;
  $('#lotusMsg').textContent = bloom > 0 ? `이달 ${bloom}일 만개` : '아직 피지 않은 연꽃';
  $('#lotusSub').textContent = bloom > 0
    ? '세 가지를 모두 채운 날마다 꽃잎이 한 장씩 피어납니다.'
    : '세 가지를 모두 채운 날, 연꽃이 한 장씩 피어납니다.';
  paintLotus(bloom);
}

function paintLotus(bloom){
  const svg = $('#lotus'); svg.textContent = '';
  const NS = 'http://www.w3.org/2000/svg';
  const cx = 50, cy = 52;
  const total = 12;
  const filled = Math.max(0, Math.min(total, bloom));
  for (let i=0; i<total; i++){
    const ang = (360/total) * i - 90;
    const on = i < filled;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `rotate(${ang} ${cx} ${cy})`);
    const petal = document.createElementNS(NS, 'ellipse');
    petal.setAttribute('cx', cx); petal.setAttribute('cy', cy - 16);
    petal.setAttribute('rx', 8); petal.setAttribute('ry', 17);
    petal.setAttribute('fill', on ? 'url(#petalOn)' : 'none');
    petal.setAttribute('stroke', on ? 'rgba(196,118,92,.9)' : 'rgba(140,131,120,.38)');
    petal.setAttribute('stroke-width', on ? '1' : '0.9');
    petal.setAttribute('opacity', on ? '0.96' : '0.5');
    g.appendChild(petal); svg.appendChild(g);
  }
  const defs = document.createElementNS(NS, 'defs');
  const lg = document.createElementNS(NS, 'linearGradient');
  lg.setAttribute('id','petalOn'); lg.setAttribute('x1','0'); lg.setAttribute('y1','0'); lg.setAttribute('x2','0'); lg.setAttribute('y2','1');
  [['0%','#E6A98F'],['60%','#C4765C'],['100%','#C89B4B']].forEach(([o,c])=>{
    const s = document.createElementNS(NS,'stop');
    s.setAttribute('offset',o); s.setAttribute('stop-color',c); lg.appendChild(s);
  });
  defs.appendChild(lg); svg.appendChild(defs);
  const core = document.createElementNS(NS, 'circle');
  core.setAttribute('cx', cx); core.setAttribute('cy', cy); core.setAttribute('r', filled ? 9 : 6);
  core.setAttribute('fill', filled ? '#C89B4B' : 'none');
  core.setAttribute('stroke', 'rgba(200,155,75,.75)'); core.setAttribute('stroke-width','1.1');
  svg.appendChild(core);
  if (filled){
    const t = document.createElementNS(NS,'circle');
    t.setAttribute('cx',cx); t.setAttribute('cy',cy); t.setAttribute('r',3); t.setAttribute('fill','#FAF7F2');
    svg.appendChild(t);
  }
}

let selDay = todayKey();

/* 달이 바뀔 때 달력 최상단쪽에 월 숫자를 크게 띄웠다 사라지게 합니다.
   해가 바뀌면 연도까지 조금 작게 보여줍니다 */
let calMonthFlashAnim = null;
function showCalMonthFlash(prevMonth){
  if (ctx.getState().view === 'list') return;
  const el = $('#calMonthFlash'); if (!el) return;
  const yearChanged = prevMonth && prevMonth.slice(0,4) !== ctx.getState().month.slice(0,4);
  el.classList.toggle('year', !!yearChanged);
  el.textContent = yearChanged
    ? `${ctx.getState().month.slice(0,4)}.${Number(ctx.getState().month.slice(5,7))}`
    : Number(ctx.getState().month.slice(5,7));
  if (calMonthFlashAnim) calMonthFlashAnim.cancel();
  if (!el.animate){ el.style.opacity = '0'; return; }
  calMonthFlashAnim = el.animate([
    { opacity:0, transform:'translateY(16px)' },
    { opacity:.9, transform:'translateY(0)', offset:.28 },
    { opacity:.9, transform:'translateY(-4px)', offset:.65 },
    { opacity:0, transform:'translateY(-10px)' }
  ], { duration:950, easing:'cubic-bezier(.22,.7,.3,1)' });
}

function monthStep(delta){
  const [y,m] = ctx.getState().month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  const next = `${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  if (next === ctx.getState().month) return;
  const prevMonth = ctx.getState().month;
  ctx.getState().month = next; ctx.save();
  if (popOpen()) closePop();
  const grid = $('#calGrid');
  if (grid && grid.animate){
    grid.animate(
      [{ opacity:.25, transform:`translateX(${delta > 0 ? 26 : -26}px)` }, { opacity:1, transform:'none' }],
      { duration:220, easing:'cubic-bezier(.22,.7,.3,1)' }
    );
  }
  renderCalendar();
  showCalMonthFlash(prevMonth);
  if (ctx.getState().view === 'list') renderTimeline();
}

/* 달력 주요 명절·절기 실시간 계산 (음력 평달 + 태양 황경 4절기 + 양력 고정) */
const _calEvCache = new Map();
const _termYearCache = new Map();
const _lunarFmt = (() => {
  try { return new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }); }
  catch (e) { return null; }
})();
function _solarLonKST(jd){
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = (280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * Math.PI / 180;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
          + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
          + 0.000289 * Math.sin(3 * M);
  return ((L0 + C) % 360 + 360) % 360;
}
function _termDay(y, m, approxD, targetLon){
  for (let d = approxD - 2; d <= approxD + 2; d++){
    const jd0 = Date.UTC(y, m - 1, d) / 86400000 + 2440587.5 - 9 / 24;
    const jd1 = jd0 + 1;
    let l0 = _solarLonKST(jd0), l1 = _solarLonKST(jd1);
    if (l1 < l0) l1 += 360;
    const t = (targetLon < l0 && l1 >= 360) ? targetLon + 360 : targetLon;
    if (l0 <= t && t < l1) return d;
  }
  return approxD;
}
function _termsForYear(y){
  if (_termYearCache.has(y)) return _termYearCache.get(y);
  const map = {
    [`2-${_termDay(y,2,4,315)}`]:  { icon:'🌱', name:'입춘', desc:'차가운 땅 아래 새봄의 기운이 고요히 움트는 날' },
    [`6-${_termDay(y,6,21,90)}`]:  { icon:'☀️', name:'하지', desc:'일 년 중 낮이 가장 긴 날, 밝은 볕 아래 숨 고르기' },
    [`9-${_termDay(y,9,23,180)}`]: { icon:'🍂', name:'추분', desc:'낮과 밤이 같아지는 날, 마음의 균형을 살피는 절기' },
    [`12-${_termDay(y,12,22,270)}`]:{ icon:'🥣', name:'동지', desc:'밤이 가장 긴 날, 묵은 해를 보내고 새 빛을 맞는 절기' }
  };
  _termYearCache.set(y, map);
  return map;
}
const LUNAR_EVENTS = {
  '1-1':  { icon:'🎍', name:'설날', desc:'새해 첫아침, 웃어른께 인사드리고 복을 나누는 날', holiday:true },
  '1-15': { icon:'🌕', name:'정월대보름', desc:'한 해 첫 보름달 아래 모두의 평안을 비는 날' },
  '2-8':  { icon:'🚶', name:'출가재일', desc:'부처님이 괴로움의 끝을 찾아 길을 떠나신 날' },
  '2-15': { icon:'🍃', name:'열반재일', desc:'부처님이 모든 집착을 내려놓고 고요히 드신 날' },
  '4-8':  { icon:'🪷', name:'부처님오신날', desc:'지혜와 자비의 등불을 함께 밝히는 날', holiday:true },
  '7-15': { icon:'🙏', name:'백중 (우란분절)', desc:'부모와 조상의 은혜를 기리며 정진 회향하는 날' },
  '8-15': { icon:'🥮', name:'한가위 (추석)', desc:'둥근 보름달 아래 가족과 감사를 나누는 날', holiday:true },
  '12-8': { icon:'✨', name:'성도재일', desc:'부처님이 새벽별을 보며 깨달음을 이루신 날' }
};
const SOLAR_EVENTS = {
  '1-1':  { icon:'🌅', name:'새해 첫날', desc:'묵은 마음을 비우고 고요히 새해를 여는 날', holiday:true },
  '5-5':  { icon:'🎈', name:'어린이날', desc:'아이들의 맑은 웃음처럼 순수한 마음을 돌아보는 날', holiday:true },
  '5-8':  { icon:'🌺', name:'어버이날', desc:'낳아 주고 길러 주신 은혜에 고개 숙여 감사하는 날' },
  '6-6':  { icon:'🕯️', name:'현충일', desc:'나라를 위해 몸 바친 이들을 조용히 기리는 날', holiday:true },
  '8-15': { icon:'🇰🇷', name:'광복절', desc:'빛을 되찾은 날, 오늘의 평화에 감사하는 날', holiday:true },
  '12-25':{ icon:'🎄', name:'성탄절', desc:'서로에게 따뜻한 빛과 온기를 건네는 날', holiday:true }
};
const _holidayYearCache = new Map();
function _ymdStr(dt){
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth()+1).padStart(2,'0')}-${String(dt.getUTCDate()).padStart(2,'0')}`;
}
function _lunarMD(y, m, d){
  if (!_lunarFmt) return null;
  try {
    const parts = _lunarFmt.formatToParts(new Date(Date.UTC(y, m - 1, d, 3, 0, 0)));
    const lm = (parts.find(p => p.type === 'month') || {}).value || '';
    const ld = (parts.find(p => p.type === 'day') || {}).value || '';
    if (/^\d+$/.test(lm) && /^\d+$/.test(ld)) return [Number(lm), Number(ld)];
  } catch (e){}
  return null;
}
function _holidaysForYear(y){
  if (_holidayYearCache.has(y)) return _holidayYearCache.get(y);
  const base = new Set();
  const seenKey = new Map();
  const add = (dt) => { const s = _ymdStr(dt); base.add(s); seenKey.set(s, (seenKey.get(s) || 0) + 1); };
  const fixedNoSub = [[1,1],[6,6]];
  const fixedSub = [[3,1],[5,5],[8,15],[10,3],[10,9],[12,25]];
  fixedNoSub.forEach(([m,d])=> add(new Date(Date.UTC(y, m - 1, d))));
  const subTargets = [];
  fixedSub.forEach(([m,d])=>{
    const dt = new Date(Date.UTC(y, m - 1, d));
    add(dt);
    subTargets.push({ dt, sat: true });
  });
  // 음력 공휴일(설날 전날~다음날, 부처님오신날, 추석 전날~다음날) 스캔
  for (let m = 1; m <= 12; m++){
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let d = 1; d <= days; d++){
      const lm = _lunarMD(y, m, d);
      if (!lm) continue;
      const [lmo, lda] = lm;
      const dt = new Date(Date.UTC(y, m - 1, d));
      if (lmo === 1 && lda === 1){
        const prev = new Date(dt.getTime() - 86400000);
        const next = new Date(dt.getTime() + 86400000);
        [prev, dt, next].forEach(x=>{
          if (x.getUTCFullYear() === y){ add(x); subTargets.push({ dt: x, sat: false }); }
        });
      } else if (lmo === 8 && lda === 15){
        const prev = new Date(dt.getTime() - 86400000);
        const next = new Date(dt.getTime() + 86400000);
        [prev, dt, next].forEach(x=>{
          if (x.getUTCFullYear() === y){ add(x); subTargets.push({ dt: x, sat: false }); }
        });
      } else if (lmo === 4 && lda === 8){
        add(dt);
        subTargets.push({ dt, sat: true });
      }
    }
  }
  const all = new Set(base);
  // 대체공휴일 계산 (토/일 또는 다른 기본 공휴일과 겹칠 때 다음 비공휴일 평일)
  subTargets.sort((a,b)=> a.dt - b.dt).forEach(({ dt, sat })=>{
    const key = _ymdStr(dt);
    const dow = dt.getUTCDay();
    const overlap = (dow === 0) || (sat && dow === 6) || ((seenKey.get(key) || 0) > 1);
    if (!overlap) return;
    let cur = new Date(dt.getTime() + 86400000);
    while (cur.getUTCFullYear() === y){
      const ck = _ymdStr(cur);
      const cdow = cur.getUTCDay();
      if (cdow !== 0 && cdow !== 6 && !all.has(ck)){ all.add(ck); break; }
      cur = new Date(cur.getTime() + 86400000);
    }
  });
  _holidayYearCache.set(y, all);
  return all;
}
function isKoreanHoliday(k){
  const y = Number(k.slice(0, 4));
  return _holidaysForYear(y).has(k);
}
function calEventFor(k){
  if (_calEvCache.has(k)) return _calEvCache.get(k);
  const [y, m, d] = k.split('-').map(Number);
  let ev = null;
  if (_lunarFmt){
    try {
      const parts = _lunarFmt.formatToParts(new Date(Date.UTC(y, m - 1, d, 3, 0, 0)));
      const lm = (parts.find(p => p.type === 'month') || {}).value || '';
      const ld = (parts.find(p => p.type === 'day') || {}).value || '';
      if (/^\d+$/.test(lm) && /^\d+$/.test(ld)) ev = LUNAR_EVENTS[`${Number(lm)}-${Number(ld)}`] || null;
    } catch (e){}
  }
  if (!ev) ev = SOLAR_EVENTS[`${m}-${d}`] || _termsForYear(y)[`${m}-${d}`] || null;
  _calEvCache.set(k, ev);
  return ev;
}

function renderCalendar(){
  const [y,m] = ctx.getState().month.split('-').map(Number);
  $('#monLabel').textContent = `${y}년 ${m}월`;
  const badge = $('#monBadge');
  const cur = todayKey().slice(0,7);
  const note = ctx.getState().month < cur ? '지나간 연꽃' : ctx.getState().month > cur ? '피어날 연꽃' : '이달의 연꽃';
  // 달 이름은 늘 눌러서 연도·달을 고를 수 있습니다.
  const ymBox = $('#ymBox');
  if (ymBox) ymBox.setAttribute('aria-label', `${y}년 ${m}월 · 연도와 달 고르기`);
  if (badge && badge.textContent !== note) badge.textContent = note;
  const { keys, first } = monthKeys(ctx.getState().month);
  const candleDays = (typeof ctx.candleStore.load === 'function' ? ctx.candleStore.load().days : {}) || {};
  const grid = $('#calGrid'); grid.textContent = '';
  const lead = first.getDay();
  for (let i=0; i<lead; i++){
    const c = document.createElement('div'); c.className = 'cell other'; c.setAttribute('aria-hidden','true'); grid.appendChild(c);
  }
  keys.forEach(k=>{
    const d = parseKey(k);
    const cnt = dayCount(k);
    const rec = ctx.getState().days[k] || {};
    const ev = calEventFor(k);
    const dmState = dharmaMarkState(rec);
    const hasCandle = !!candleDays[k];
    const ggNet = (typeof ggDayNet === 'function') ? ggDayNet(k) : null;
    const _ymC = k.slice(0,7), _lkC = lastDayKey(_ymC);
    const _msC = (k === _lkC) ? ggMonthSummary(_ymC) : null;
    const _mtC = (_msC && _msC.has) ? _msC : null;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'cell'; btn.dataset.k = k;
    btn.setAttribute('role','gridcell');
    if (k > todayKey()) btn.classList.add('future');
    if (k === todayKey()) btn.classList.add('today');
    if (cnt === 3) btn.classList.add('done3');
    if (d.getDay() === 0) btn.classList.add('sun');
    if (k === selDay) btn.classList.add('sel');
    if (ev) btn.classList.add('has-ev');
    if ((ev && ev.holiday) || isKoreanHoliday(k)) btn.classList.add('holiday');
    const label = [`${prettyDateFull(k)}`, cnt ? `세 가지 중 ${cnt}가지` : '기록 없음']
      .concat(ev ? [ev.name] : [])
      .concat(hasCandle ? ['촛불 밝힘'] : [])
      .concat(dmState ? [dharmaMarkLabel(dmState)] : [])
      .concat(ggNet !== null ? [`공과격 ${ggDayTxt(ggNet)}`] : [])
      .concat(_mtC ? [`이달 공과격 총 ${ggTotShort(_mtC.net)}`] : []).join(' · ');
    btn.setAttribute('aria-label', label);
    const n = document.createElement('span'); n.className = 'n'; n.textContent = d.getDate();
    const ggEl = ggNet !== null ? (()=>{ const s = document.createElement('span'); s.className = 'cell-gg ' + (ggNet < 0 ? 'neg' : 'pos'); s.setAttribute('aria-hidden','true'); s.innerHTML = GG_ICO_SVG + '<span>' + ggDayTxt(ggNet) + '</span>'; return s; })() : null;
    const altWrap = (ico, altEl) => { const w = document.createElement('span'); w.className = 'cell-alt'; w.append(ico, altEl || ggEl); return w; };
    const altPair = (a, b, extra) => { const w = document.createElement('span'); w.className = 'cell-alt' + (extra ? ' ' + extra : ''); w.append(a, b); return w; };
    const totEl = _mtC ? (()=>{ const s = document.createElement('span'); s.className = 'cell-gg cell-gg-total ' + (_mtC.net < 0 ? 'neg' : 'pos'); s.setAttribute('aria-hidden','true'); s.textContent = '총 ' + ggTotShort(_mtC.net); return s; })() : null;
    const pairGG = !!(_mtC && ggNet !== null && k <= todayKey());
    const iconOnly = !!(ev && k >= todayKey() && cnt === 0);
    if (iconOnly && !pairGG){
      const ico = document.createElement('span'); ico.className = 'ev-ico'; ico.textContent = ev.icon;
      btn.append(n, (ggEl || totEl) ? altWrap(ico, ggEl || totEl) : ico);
    } else {
      const dots = document.createElement('span'); dots.className = 'dots';
      // b·m은 몇 번째 수행인지 표시만 하고, 색은 완료 여부 하나로 통일합니다.
      const d1 = document.createElement('i'); if (rec.read) d1.classList.add('on');
      const d2 = document.createElement('i'); if ((rec.breath||0)>0) d2.classList.add('on','b');
      const d3 = document.createElement('i'); if (rec.thought) d3.classList.add('on','m');
      dots.append(d1,d2,d3);
      btn.append(n, dots);
      if (pairGG){
        btn.classList.add('has-ev-sub');
        btn.appendChild(altPair(ggEl, totEl, 'pair-gg'));
      } else if (_mtC){
        if (ev){
          btn.classList.add('has-ev-sub');
          const icoM = document.createElement('span'); icoM.className = 'ev-ico sub'; icoM.textContent = ev.icon;
          btn.appendChild(altPair(icoM, totEl));
        } else {
          totEl.classList.add('corner'); btn.appendChild(totEl);
        }
      } else if (ev){
        btn.classList.add('has-ev-sub');
        const ico = document.createElement('span'); ico.className = 'ev-ico sub'; ico.textContent = ev.icon;
        btn.appendChild(ggEl ? altWrap(ico) : ico);
      } else if (ggEl){
        ggEl.classList.add('corner'); btn.appendChild(ggEl);
      }
    }
    // 합장 아이콘 : 칸 모서리에 작게 겹쳐 두어 칸 높이와 점 세 개를 건드리지 않습니다
    { const dm = dharmaMark(rec); if (dm) btn.appendChild(dm); }
    if (cnt === 3){ const b = document.createElement('span'); b.className = 'bloom'; b.textContent = '🪷'; btn.appendChild(b); }
    if (hasCandle){ const cm = document.createElement('span'); cm.className = 'candle-mark'; cm.setAttribute('aria-hidden','true'); cm.textContent = '🕯️'; btn.appendChild(cm); }
    btn.addEventListener('click', ()=> pickDay(k, btn));
    grid.appendChild(btn);
  });
  // tail cells to complete the row
  const tail = (7 - ((lead + keys.length) % 7)) % 7;
  for (let i=0; i<tail; i++){ const c = document.createElement('div'); c.className='cell other'; c.setAttribute('aria-hidden','true'); grid.appendChild(c); }
  renderSummary();
  if (popOpen()) placePop();
  if (typeof ggSync === 'function') ggSync();
}

const CAL_NUDGE_LS = 'shimteo.cal.nudge';
let calNudgeTimer = null;
let calNudgeObs = null;
function dismissCalNudge(){
  if (calNudgeTimer){ clearTimeout(calNudgeTimer); calNudgeTimer = null; }
  if (calNudgeObs){ calNudgeObs.disconnect(); calNudgeObs = null; }
  try { localStorage.setItem(CAL_NUDGE_LS, todayKey()); } catch(e){}
  const el = $('#calNudge');
  if (el) el.remove();
}
function hasRecentReflection(days = 3){
  const base = parseKey(todayKey());
  for (let i = 0; i < days; i++){
    const dt = new Date(base); dt.setDate(dt.getDate() - i);
    const k = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
    const rec = ctx.getState().days && ctx.getState().days[k];
    if (rec && (rec.thought || (rec.note && rec.note.trim()))) return true;
  }
  return false;
}
function showCalNudgeNow(){
  if (ctx.getState().tab !== 'cal' || ctx.getState().view === 'list') return;
  try { if (localStorage.getItem(CAL_NUDGE_LS) === todayKey()) return; } catch(e){}
  if (hasRecentReflection(3)) return;
  const cell = $('#calGrid .cell.today');
  const card = $('#calCard');
  if (!cell || !card || $('#calNudge')) return;
  const el = document.createElement('div');
  el.id = 'calNudge';
  el.className = 'cal-nudge';
  el.setAttribute('role', 'status');
  const b = document.createElement('b'); b.textContent = '여기에 마음을 담아보세요';
  const s = document.createElement('span'); s.textContent = '오늘 날짜를 누르면 짧은 글을 남길 수 있어요';
  el.append(b, s);
  el.addEventListener('click', ()=>{ dismissCalNudge(); pickDay(todayKey(), cell); });
  card.appendChild(el);
  const cr = card.getBoundingClientRect();
  const tr = cell.getBoundingClientRect();
  const bw = el.offsetWidth || 210;
  const bh = el.offsetHeight || 52;
  const cx = tr.left - cr.left + tr.width / 2;
  const left = Math.max(8, Math.min(cr.width - bw - 8, cx - bw / 2));
  const topAbove = tr.top - cr.top - bh - 8;
  const useBelow = topAbove < 6;
  if (useBelow) el.classList.add('below');
  el.style.left = `${left}px`;
  el.style.top = `${useBelow ? (tr.bottom - cr.top + 8) : topAbove}px`;
  el.style.setProperty('--ax', `${Math.max(16, Math.min(bw - 16, cx - left))}px`);
  try { localStorage.setItem(CAL_NUDGE_LS, todayKey()); } catch(e){}
  calNudgeTimer = setTimeout(()=>{
    el.classList.add('fade');
    setTimeout(()=> el.remove(), 650);
  }, 10000);
}
function maybeShowCalNudge(){
  if (ctx.getState().tab !== 'cal' || ctx.getState().view === 'list') return;
  try { if (localStorage.getItem(CAL_NUDGE_LS) === todayKey()) return; } catch(e){}
  if (hasRecentReflection(3)) return;
  const card = $('#calCard');
  if (!card) return;
  if (calNudgeObs){ calNudgeObs.disconnect(); calNudgeObs = null; }
  if ('IntersectionObserver' in window){
    calNudgeObs = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)){
        calNudgeObs.disconnect(); calNudgeObs = null;
        showCalNudgeNow();
      }
    }, { threshold: 0.85 });
    calNudgeObs.observe(card);
  } else {
    showCalNudgeNow();
  }
}

/* ---------- 마음 목록 : 나만의 글 · 도반방 ---------- */
const PAGE_SIZE = 5;
/* 리스트 모드에서 한 번에 펴 두는 날 수 (그 달을 처음 볼 땐 최근 7일, 누를 때마다 7일씩) */
const TL_STEP = 7;
const tlLimitByMonth = Object.create(null);
function tlLimitNow(){ return tlLimitByMonth[ctx.getState().month] || TL_STEP; }

function pageCount(n){ return Math.max(1, Math.ceil(n / PAGE_SIZE)); }

function buildPager(el, total, page, go){
  el.textContent = '';
  const pages = pageCount(total);
  if (pages <= 1){ el.hidden = true; return; }
  el.hidden = false;
  const nums = [];
  if (pages <= 8){ for (let i=1; i<=pages; i++) nums.push(i); }
  else {
    let start = Math.max(2, page - 2);
    let end = Math.min(pages - 1, start + 4);
    start = Math.max(2, end - 4);
    nums.push(1);
    if (start > 2) nums.push('…');
    for (let i=start; i<=end; i++) nums.push(i);
    if (end < pages - 1) nums.push('…');
    nums.push(pages);
  }
  nums.forEach(n=>{
    if (n === '…'){ const s = document.createElement('span'); s.className = 'gap'; s.textContent = '…'; el.appendChild(s); return; }
    const b = document.createElement('button'); b.type = 'button'; b.textContent = String(n);
    b.setAttribute('aria-label', `${n}페이지`);
    if (n === page) b.setAttribute('aria-current', 'page');
    else b.addEventListener('click', ()=> go(n));
    el.appendChild(b);
  });
}

function animatePane(el){
  if (!el) return;
  el.classList.remove('pane-in'); void el.offsetWidth; el.classList.add('pane-in');
}

/* 상단 : 그달에 기록한 날들 (달력 대신 리스트로 볼 때) — 하루에 둥근 카드 하나 */
const TL_ICON_SVG = {
  '글 읽기': '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ln fc" d="M12 6.6c-1.9-1.4-4.2-2-7-1.8v11.6c2.8-.2 5.1.4 7 1.8 1.9-1.4 4.2-2 7-1.8V4.8c-2.8-.2-5.1.4-7 1.8z"/><path class="ln" d="M12 6.6v11.6"/></svg>',
  '호흡': '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ln" d="M3.4 8.9h8.9a3 3 0 1 0-3-3"/><path class="ln" d="M3.4 15.5h5.3a3 3 0 1 1-3 3"/></svg>',
  '마음': '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ln fc" d="M20.6 5.1a5.3 5.3 0 0 0-7.5 0l-1.1 1.1-1.1-1.1a5.3 5.3 0 0 0-7.5 7.5l1.1 1.1L12 21l7.5-7.3 1.1-1.1a5.3 5.3 0 0 0 0-7.5z"/></svg>'
};
function tlIcons(rec){
  const b = rec.breath || 0;
  const wrap = document.createElement('span');
  wrap.className = 'tl-icons';
  [['글 읽기', !!rec.read], ['호흡', b > 0], ['마음', !!rec.thought]].forEach(([label, on])=>{
    const t = document.createElement('span');
    t.className = 'ti' + (on ? ' on' : '');
    t.innerHTML = TL_ICON_SVG[label];
    t.title = label + (on ? ' · 했어요' : ' · 아직');
    wrap.appendChild(t);
  });
  const marks = [];
  if (rec.read) marks.push('글 읽기');
  if (b > 0) marks.push(`호흡 ${b}회`);
  if (rec.thought) marks.push('마음');
  wrap.setAttribute('role','img');
  wrap.setAttribute('aria-label', marks.length ? `오늘의 수행: ${marks.join(', ')}` : '기록한 수행 없음');
  return wrap;
}
function tlSummary(rec){
  const parts = [];
  if (rec.read) parts.push('글 읽기');
  if ((rec.breath||0) > 0) parts.push(`호흡 ${rec.breath}회`);
  if (rec.thought) parts.push('마음');
  return parts.join(' · ') || '기록';
}
function renderTimeline(){
  const box = $('#timeline'); if (!box) return;
  box.textContent = '';
  const keySet = new Set(Object.keys(ctx.getState().days).filter(k => k.startsWith(ctx.getState().month) && dayHas(k)));
  Object.keys(ggData).forEach(k => { if (k.startsWith(ctx.getState().month) && Array.isArray(ggData[k]) && ggData[k].length) keySet.add(k); });
  const keys = Array.from(keySet).sort().reverse();
  // 이번 달을 보고 있을 때는 오늘 칸을 늘 맨 위에 둔다 (오늘 마음을 남기는 자리)
  if (ctx.getState().month === todayKey().slice(0,7) && !keys.includes(todayKey())) keys.unshift(todayKey());
  if (!keys.length){
    const e = document.createElement('div'); e.className = 'empty';
    const b = document.createElement('b'); b.textContent = '이 달에는 아직 기록이 없습니다';
    e.append(b, document.createTextNode('오늘의 글을 읽거나 1분 호흡을 해 보세요.'));
    box.appendChild(e); return;
  }
  /* 처음에는 오늘 포함 최근 7일만 펴 두고, 그 위의 기록은 버튼으로 한 묶음씩 더 봅니다 */
  const _lastLk = lastDayKey(ctx.getState().month);
  const _monSm = ggMonthSummary(ctx.getState().month);
  if (todayKey() >= _lastLk && _monSm.has){
    const bn = document.createElement('div');
    bn.className = 'tl-gg-month';
    bn.textContent = ggMonthLine(ctx.getState().month, _monSm);
    box.appendChild(bn);
  }
  const shown = keys.slice(0, tlLimitNow());
  const rest = keys.length - shown.length;
  shown.forEach(k=>{
    const rec = ctx.getState().days[k] || {};
    const cnt = dayCount(k);
    const isToday = k === todayKey();
    const note = (rec.note || '').trim();
    const ggNet = ggDayNet(k);
    const item = document.createElement('div');
    item.className = 'tl-item' + (isToday ? ' is-today' : (note ? ' past' : '')) + (cnt === 3 ? ' done3' : '');
    item.dataset.k = k;

    /* 첫 줄 : [날짜 · 오늘] [글 한 줄 …] [수행 아이콘] */
    const row = document.createElement('div'); row.className = 'tl-row';
    const date = document.createElement('span'); date.className = 'tl-date';
    date.textContent = `${prettyDate(k)} (${WD[parseKey(k).getDay()]})`;
    row.appendChild(date);
    if (isToday){
      const tag = document.createElement('span'); tag.className = 'tl-today'; tag.textContent = '오늘';
      row.appendChild(tag);
    } else {
      const sum = document.createElement('span');
      sum.className = 'tl-sum' + (note ? '' : ' quiet');
      sum.textContent = note ? note.replace(/\s*\n+\s*/g, ' ') : (dayHas(k) ? tlSummary(rec) : '공과격 기록');
      // 글 앞에 부처님법 답변 상태(합장)를 작게
      if (note){ const dm = dharmaMark(rec); if (dm) row.appendChild(dm); }
      row.appendChild(sum);
      /* 접힌 한 줄 끝에도 나만 보기/도반방 표식을 붙입니다 */
      if (note) row.appendChild(noteVisTag(rec));
    }
    row.appendChild(tlIcons(rec));
    if (k <= todayKey()){
      const gb = document.createElement('button');
      gb.type = 'button';
      if (ggNet !== null){
        gb.className = 'tl-gg ' + (ggNet < 0 ? 'neg' : 'pos');
        gb.innerHTML = GG_ICO_SVG + `<span>공과격 ${ggDayTxt(ggNet)}</span>`;
        gb.setAttribute('aria-label', `${prettyDate(k)} 공과격 ${ggDayTxt(ggNet)} · 누르면 공과격이 열립니다`);
      } else {
        gb.className = 'tl-gg empty';
        gb.innerHTML = GG_ICO_SVG + '<span>공과격</span>';
        gb.setAttribute('aria-label', `${prettyDate(k)} 공과격 · 누르면 공과격이 열립니다`);
      }
      gb.addEventListener('click', ev=>{ ev.stopPropagation(); if (popOpen() && popState.key === k && popState.mode === 'compose' && $('#noteGg').checked) return; openGgOnly(k, gb); });
      gb.addEventListener('keydown', ev=>{ if (ev.key === 'Enter' || ev.key === ' ') ev.stopPropagation(); });
      row.appendChild(gb);
    }
    item.appendChild(row);

    if (isToday){
      /* 오늘 : 본문 전체 + 고쳐 쓰기 · 지우기. 누른 자리에서 풍선으로 고칩니다 */
      if (note){
        const p = document.createElement('p'); p.className = 'tl-body'; p.textContent = rec.note;
        { const dm = dharmaMark(rec); if (dm) p.insertBefore(dm, p.firstChild); }
        p.appendChild(noteVisTag(rec));
        item.appendChild(p);
        const ans = dharmaAnswerNode(rec); if (ans) item.appendChild(ans);
        const acts = document.createElement('div'); acts.className = 'acts';
        const replied = dharmaReplied(rec);
        if (!replied){
          const ed = document.createElement('button'); ed.type = 'button'; ed.textContent = '고쳐 쓰기';
          ed.addEventListener('click', ev=>{ ev.stopPropagation(); startEdit(todayKey(), null, ed, 'button'); });
          acts.appendChild(ed);
        }
        const del = document.createElement('button'); del.type = 'button'; del.className = 'del'; del.textContent = '지우기';
        del.addEventListener('click', ev=>{ ev.stopPropagation(); deleteNote(todayKey()); });
        acts.appendChild(del);
        if (replied){
          const lk = document.createElement('span'); lk.className = 'dharma-locked';
          lk.textContent = '답장이 도착한 글은 수정할 수 없습니다';
          acts.appendChild(lk);
        }
        const st = sharedState(rec);
        if (st){
          const tg = document.createElement('span'); tg.className = 'share-tag on'; tg.textContent = '🤝 도반방에 나눈 글';
          tg.style.marginLeft = 'auto';
          acts.appendChild(tg);
        }
        item.appendChild(acts);
      } else {
        /* 오늘 글 없음 : 카드 어느 곳을 눌러도 그 자리에 마음 남기기 풍선이 열립니다 */
        item.classList.add('writable');
        item.setAttribute('role','button');
        item.setAttribute('tabindex','0');
        item.setAttribute('aria-label', '오늘의 마음 남기기 · 누르면 쓰기 풍선이 열립니다');
        const hint = document.createElement('p');
        hint.className = 'tl-hint';
        hint.textContent = '오늘의 마음을 아직 남기지 않았어요 · 누르면 마음 남기기가 열립니다';
        item.appendChild(hint);
        item.addEventListener('click', ev=>{ if (ev.target.closest('button')) return; if (popOpen() && popState.key === todayKey()) return; openWrite(todayKey(), item); });
        item.addEventListener('keydown', ev=>{
          if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); if (popOpen() && popState.key === todayKey()) return; openWrite(todayKey(), item); }
        });
      }
    } else if (note){
      /* 지난날 : 한 줄 → 누르면 전체 글 + 지우기 */
      const chev = document.createElement('span'); chev.className = 'tl-chev';
      chev.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.6 4.4 6 7.8l3.4-3.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      row.appendChild(chev);
      const more = document.createElement('div'); more.className = 'tl-more'; more.hidden = true;
      const p = document.createElement('p'); p.className = 'tl-body'; p.textContent = rec.note;
      p.appendChild(noteVisTag(rec));
      const acts = document.createElement('div'); acts.className = 'acts';
      // 지난날 글 : 내용은 고칠 수 없지만 도반방에 올렸다 내렸다 할 수 있습니다
      const shareOn = sharedState(rec);
      const tg = document.createElement('button'); tg.type = 'button';
      tg.textContent = shareOn ? '도반방 내리기' : '도반방 올리기';
      tg.title = shareOn ? '도반방에서 내리고 이 기기에만 나만 보는 글로 남깁니다' : '이 글을 도반방에 올립니다';
      tg.addEventListener('click', ev=>{ ev.stopPropagation(); toggleShareNote(k, tg); });
      const del = document.createElement('button'); del.type = 'button'; del.className = 'del'; del.textContent = '지우기';
      del.addEventListener('click', ev=>{ ev.stopPropagation(); deleteNote(k); });
      acts.append(tg, del);
      more.append(p);
      const ans = dharmaAnswerNode(rec); if (ans) more.append(ans);
      more.append(acts);
      item.appendChild(more);
      item.setAttribute('role','button');
      item.setAttribute('tabindex','0');
      item.setAttribute('aria-expanded','false');
      const toggle = ()=>{
        const open = item.classList.toggle('open');
        more.hidden = !open;
        item.setAttribute('aria-expanded', String(open));
      };
      item.addEventListener('click', ev=>{ if (ev.target.closest('button')) return; toggle(); });
      item.addEventListener('keydown', ev=>{
        if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); toggle(); }
      });
    } else if (ggNet !== null){
      /* 공과격 기록만 있는 날 : 누르면 그날 공과격 탭으로 엽니다 */
      item.style.cursor = 'pointer';
      item.setAttribute('role','button');
      item.setAttribute('tabindex','0');
      item.setAttribute('aria-label', `${prettyDate(k)} 공과격 ${ggDayTxt(ggNet)} · 누르면 공과격이 열립니다`);
      item.addEventListener('click', ev=>{ ev.stopPropagation(); if (popOpen() && popState.key === k && popState.mode === 'compose' && $('#noteGg').checked) return; openGgOnly(k, item); });
      item.addEventListener('keydown', ev=>{ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); openGgOnly(k, item); } });
    }
    box.appendChild(item);
  });

  /* 이전 기록 더 보기 : 누를 때마다 7일씩 더 펴고, 남은 기록이 없으면 단추를 감춥니다 */
  if (rest > 0){
    const row = document.createElement('div'); row.className = 'tl-more-row';
    const more = document.createElement('button'); more.type = 'button'; more.className = 'tl-more-btn';
    more.textContent = '이전 기록 더 보기 ';
    const cnt = document.createElement('span'); cnt.className = 'n'; cnt.textContent = `(${rest}일 남음)`;
    more.appendChild(cnt);
    more.setAttribute('aria-label', `이전 기록 더 보기 · ${rest}일 남음`);
    more.addEventListener('click', ()=>{
      const limitBefore = tlLimitNow();
      const firstNewKey = keys[limitBefore];
      tlLimitByMonth[ctx.getState().month] = limitBefore + TL_STEP;
      renderTimeline();
      const t = firstNewKey ? document.querySelector(`#timeline .tl-item[data-k="${firstNewKey}"]`) : null;
      if (t && t.scrollIntoView){
        try { t.scrollIntoView({ block:'center', behavior:'smooth' }); } catch(e){}
      }
    });
    row.appendChild(more);
    box.appendChild(row);
  }
}

/* 위 목록과 열려 있는 풍선을 함께 새로 그립니다 */
function refreshNotes(){
  renderTimeline();
  if (popOpen()) placePop();
}
/* 새로 그린 지난날 항목을 다시 펼쳐 둘니다 (올리기·내리기 뒤 결과를 그 자리에서 보게) */
function reopenTimelineItem(k){
  const it = document.querySelector(`#timeline .tl-item[data-k="${k}"]`);
  if (!it) return;
  const more = it.querySelector('.tl-more');
  if (!more) return;
  it.classList.add('open');
  more.hidden = false;
  it.setAttribute('aria-expanded','true');
}
function gotoDay(k){
  ctx.getState().month = k.slice(0,7); ctx.save();
  setView('calendar', { silent: true });
  renderCalendar();
  const cell = document.querySelector(`#calGrid .cell[data-k="${k}"]`);
  if (cell) cell.scrollIntoView({ block:'center' });
  openView(k, cell);
}

$('#noteSectSub').addEventListener('click', ()=>{
  sharedSort = SORT_NEXT[sharedSort] || 'new';
  sharedShown = { list: SHARED_STEP.list, grid: SHARED_STEP.grid };
  paintNoteSort();
  loadShared();
  animatePane($('#sharedPane'));
  toast(sharedSort === 'likes' ? '공감이 많은 글부터 보여 드립니다'
      : sharedSort === 'today' ? '오늘 나눈 글만 보여 드립니다'
      : sharedSort === 'mine' ? '내가 도반방에 올린 글만 보여 드립니다'
      : '최신 글부터 보여 드립니다');
});

/* 목록형 ↔ 바둑판형 */
$('#sharedViewBtn').addEventListener('click', ()=>{
  setSharedView(sharedView === 'grid' ? 'list' : 'grid');
});

function setView(v, opts={}){
  ctx.getState().view = v === 'list' ? 'list' : 'calendar';
  ctx.save();
  const list = ctx.getState().view === 'list';
  // 보는 방식을 바꾸면 풍선은 닫습니다 (가리키던 칸이 사라집니다)
  if (popOpen()) closePop();
  $('#calView').hidden = list;
  $('#listView').hidden = !list;
  if (list) renderTimeline();
  $('#viewIcon').textContent = list ? '📅' : '📋';
  $('#viewText').textContent = list ? '달력으로 보기' : '리스트로 보기';
  if (!list) renderCalendar();
}
$('#viewToggle').addEventListener('click', ()=>{
  // 누르면 화면을 끌어 올리지 않고 그 자리에서 달력 ↔ 리스트만 바꿉니다
  setView(ctx.getState().view !== 'list' ? 'list' : 'calendar');
});

/* 달 이름을 누르면 연도·달 고르개가 열립니다 (1~2년 전 달도 한 번에) */
let ypYear = null;
const ymPicker = $('#ymPicker');

function paintYmPicker(){
  const cur = todayKey().slice(0,7);
  const grid = $('#ypGrid'); grid.textContent = '';
  const monthsWithNotes = new Set(Object.keys(ctx.getState().days).filter(k=>dayHas(k)).map(k=>k.slice(0,7)));
  for (let m=1; m<=12; m++){
    const key = `${ypYear}-${pad(m)}`;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'yp-m'; b.dataset.k = key;
    b.textContent = `${m}월`;
    const isCur = key === ctx.getState().month, isToday = key === cur;
    if (isCur) b.classList.add('cur');
    if (isToday) b.classList.add('today');
    if (monthsWithNotes.has(key)) b.classList.add('has');
    const marks = [isCur ? '보고 있는 달' : '', isToday ? '이번 달' : '', monthsWithNotes.has(key) ? '기록 있음' : ''].filter(Boolean);
    b.setAttribute('aria-label', `${ypYear}년 ${m}월${marks.length ? ' · ' + marks.join(' · ') : ''}`);
    if (isCur) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', ()=> pickMonth(ypYear, m));
    grid.appendChild(b);
  }
}

/* 연도 고르개 : 1~2년 전 달도 몇 번 넘겨 바로 닿도록, 해를 좌우로 넘겨 고릅니다 */
const YEAR_MIN = 1990, YEAR_MAX = 2060;
function buildYearStrip(){
  const strip = $('#ypYearStrip'); strip.textContent = '';
  for (let y = YEAR_MIN; y <= YEAR_MAX; y++){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'yp-y'; b.dataset.y = y;
    b.textContent = `${y}년`;
    if (y === ypYear){ b.classList.add('sel'); b.setAttribute('aria-current','true'); }
    b.addEventListener('click', ()=> selectYear(y));
    strip.appendChild(b);
  }
}
/* 해를 골라도 띠는 다시 깔지 않고 표시만 옮깁니다 (누른 버튼이 사라지지 않도록) */
function selectYear(y){
  if (y < YEAR_MIN || y > YEAR_MAX) return;
  ypYear = y;
  $$('#ypYearStrip .yp-y').forEach(el=>{
    const on = Number(el.dataset.y) === y;
    el.classList.toggle('sel', on);
    if (on) el.setAttribute('aria-current','true'); else el.removeAttribute('aria-current');
  });
  paintYmPicker();
  const btn = $('#ypYearStrip .yp-y.sel');
  if (btn && btn.scrollIntoView) btn.scrollIntoView({ inline:'center', block:'nearest', behavior:'smooth' });
}

function openYmPicker(){
  ypYear = Number(ctx.getState().month.slice(0,4));
  buildYearStrip();
  paintYmPicker();
  ymPicker.hidden = false;
  $('#ymBox').setAttribute('aria-expanded','true');
  const selYear = $('#ypYearStrip .yp-y.sel');
  if (selYear && selYear.scrollIntoView) selYear.scrollIntoView({ inline:'center', block:'nearest' });
  const curBtn = ymPicker.querySelector('.yp-m.cur') || ymPicker.querySelector('.yp-m');
  if (curBtn) curBtn.focus({ preventScroll:true });
}
function closeYmPickerReal(){
  if (ymPicker.hidden) return;
  ymPicker.hidden = true;
  $('#ymBox').setAttribute('aria-expanded','false');
}

function toggleYmPicker(){
  if (ymPicker.hidden) openYmPicker(); else closeYmPickerReal();
}

function pickMonth(y, m){
  const next = `${y}-${pad(m)}`;
  const prevMonth = ctx.getState().month;
  const changed = next !== ctx.getState().month;
  ctx.getState().month = next; ctx.save();
  if (ctx.getState().month === todayKey().slice(0,7)) selDay = todayKey();
  closeYmPickerReal();
  if (popOpen()) closePop();
  renderCalendar();
  if (changed) showCalMonthFlash(prevMonth);
  if (ctx.getState().view === 'list') renderTimeline();
}

/* 고르개 안쪽을 누른 것은 바깥 누름으로 세지 않습니다 (해를 골라도 닫히지 않게) */
ymPicker.addEventListener('click', e=>{ e.stopPropagation(); });

$('#ymBox').addEventListener('click', toggleYmPicker);
$('#ymBox').addEventListener('keydown', e=>{
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'){ e.preventDefault(); toggleYmPicker(); }
});
$('#ypToday').addEventListener('click', ()=>{
  const y = Number(todayKey().slice(0,4)), m = Number(todayKey().slice(5,7));
  pickMonth(y, m);
  $('#ymBox').focus({ preventScroll:true });
});
/* 연도 띠에서 좌우 방향키로도 해를 옮길 수 있게 */
$('#ypYearStrip').addEventListener('keydown', e=>{
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const next = ypYear + (e.key === 'ArrowRight' ? 1 : -1);
  if ($(`#ypYearStrip .yp-y[data-y="${next}"]`)) selectYear(next);
});

/* 바깥을 누르거나 Esc를 누르면 닫힙니다 */
document.addEventListener('click', e=>{
  if (ymPicker.hidden) return;
  // 해를 고를 때 띠를 새로 깔면 누른 버튼이 문서에서 떨어져 나가므로,
  // 누른 자리(composedPath)로 안쪽인지 판단합니다.
  const path = e.composedPath ? e.composedPath() : [];
  if (path.includes(ymPicker) || path.includes($('#ymBox'))) return;
  if (e.target.closest && (e.target.closest('#ymPicker') || e.target.closest('#ymBox'))) return;
  closeYmPickerReal();
});
document.addEventListener('keydown', e=>{
  if (e.key === 'Escape' && !ymPicker.hidden){
    closeYmPickerReal();
    $('#ymBox').focus({ preventScroll:true });
  }
});

$('#prevMon').addEventListener('click', ()=> monthStep(-1));
$('#nextMon').addEventListener('click', ()=> monthStep(1));

/* 좌우로 밀어서 달 바꾸기 (달력 영역) */
let sw = null;
const calView = $('#calCard');
calView.addEventListener('pointerdown', e=>{
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (window.visualViewport && window.visualViewport.scale > 1.05) return;
  sw = { x:e.clientX, y:e.clientY, id:e.pointerId, horiz:false };
});
calView.addEventListener('pointermove', e=>{
  if (!sw || e.pointerId !== sw.id) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (!sw.horiz && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) sw.horiz = true;
  if (sw.horiz && e.cancelable) e.preventDefault();
});
calView.addEventListener('pointerup', e=>{
  if (!sw || e.pointerId !== sw.id) { sw = null; return; }
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  sw = null;
  if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4){
    // 밀어서 달을 바꿀 때는 누름으로 치지 않아 풍선이 열리지 않게 합니다
    swipedAt = Date.now();
    monthStep(dx < 0 ? 1 : -1);
  }
});
calView.addEventListener('pointercancel', ()=>{ sw = null; });

/* ---------- 도반방 글 ---------- */
let sharedDocs = [];

function mapSharedDoc(d){
  return {
    id: (d.name || '').split('/').pop(),
    text: (d.fields && d.fields.text && d.fields.text.stringValue) || '',
    date: (d.fields && d.fields.date && d.fields.date.stringValue) || '',
    author: (d.fields && d.fields.author && d.fields.author.stringValue) || '',
    likes: Number((d.fields && d.fields.likes && (d.fields.likes.integerValue || d.fields.likes.doubleValue)) || 0),
    at: (d.fields && d.fields.createdAt && d.fields.createdAt.timestampValue) || d.createTime || '',
    uid: (d.fields && d.fields.uid && d.fields.uid.stringValue) || '',
    dharmaStatus: (d.fields && d.fields.dharmaStatus && d.fields.dharmaStatus.stringValue) || ''
  };
}

/* 이 브라우저의 열쇠로 고치거나 내릴 수 있는 도반방 글인가.
   잠금 전에 올린 글(uid 없음)과 남의 글은 서버가 막으므로 여기서도 막습니다. */
function ownedByMe(doc){
  const u = String((doc && doc.uid) || '');
  return !!(u && ctx.getUid() && u === ctx.getUid());
}
function sharedDocById(id){
  return (sharedDocs || []).find(x => x.id === id) || null;
}

/* 바둑판형은 공지 포함 전체 15칸씩 보여주므로 한 번에 15개씩 가져옵니다 */
const SHARED_FETCH_SIZE = 15;
const SHARED_STAMP_LS = 'shimteo_shared_stamp_v3';
let sharedCache = { new: null, likes: null, today: null, mine: null };
let sharedHasMore = false;
let sharedTotal = null;   /* 도반방 전체 글 수 (더 보기 괄호 개수용, 공지 제외) */
let sharedCursorAt = '';
let sharedLoadingMore = false;

function clearSharedCache(){
  sharedCache = { new: null, likes: null, today: null, mine: null };
  try { localStorage.removeItem(SHARED_STAMP_LS); } catch(e){}
}

const FS_BASE = `https://firestore.googleapis.com/v1/projects/${ctx.firebaseConfig.projectId}/databases/(default)/documents`;
async function fetchSharedStamp(){
  try {
    const r = await fetch(`${FS_BASE}/meta/shared_stamp`, { cache: 'no-store' });
    if (!r.ok) return '';
    const j = await r.json();
    return (j.fields && j.fields.updatedAt && j.fields.updatedAt.timestampValue) || j.updateTime || '';
  } catch(e){ return ''; }
}
function readStampCache(stamp){
  if (!stamp) return null;
  try {
    const raw = localStorage.getItem(SHARED_STAMP_LS);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (obj && obj.stamp === stamp && Array.isArray(obj.docs)) return obj;
  } catch(e){}
  return null;
}
function writeStampCache(stamp, res){
  if (!stamp || !res || !Array.isArray(res.docs)) return;
  try {
    localStorage.setItem(SHARED_STAMP_LS, JSON.stringify({
      stamp, docs: res.docs, hasMore: !!res.hasMore, cursorAt: res.cursorAt || '',
      total: (typeof res.total === 'number' ? res.total : sharedTotal)
    }));
  } catch(e){}
}

async function runSharedQuery(structuredQuery){
  const url = `https://firestore.googleapis.com/v1/projects/${ctx.firebaseConfig.projectId}/databases/(default)/documents:runQuery?key=${encodeURIComponent(ctx.firebaseConfig.apiKey)}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery })
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const rows = await r.json();
  return (Array.isArray(rows) ? rows : [])
    .filter(x => x && x.document)
    .map(x => mapSharedDoc(x.document))
    .filter(d => d.text && d.id);
}

/* 전체 글 수만 세는 가벼운 집계 조회 (글 본문은 가져오지 않음).
   도장 캐시가 맞으면 이 조회도 하지 않습니다. */
async function fetchSharedTotal(){
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${ctx.firebaseConfig.projectId}/databases/(default)/documents:runAggregationQuery?key=${encodeURIComponent(ctx.firebaseConfig.apiKey)}`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredAggregationQuery: {
        structuredQuery: { from: [{ collectionId: 'shared_notes' }] },
        aggregations: [{ alias: 'total', count: {} }]
      } })
    });
    if (!r.ok) return null;
    const rows = await r.json();
    const f = rows && rows[0] && rows[0].result && rows[0].result.aggregateFields && rows[0].result.aggregateFields.total;
    const n = f ? Number(f.integerValue ?? f.doubleValue) : NaN;
    return Number.isFinite(n) ? n : null;
  } catch(e){ return null; }
}

async function fetchSharedDocs(sortMode = 'new', afterAt = ''){
  if (sortMode === 'today'){
    const docs = await runSharedQuery({
      from: [{ collectionId: 'shared_notes' }],
      where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'EQUAL', value: { stringValue: todayKey() } } },
      limit: 50
    });
    docs.sort((a,b) => (new Date(b.at || 0).getTime() || 0) - (new Date(a.at || 0).getTime() || 0));
    return { docs, hasMore: false, cursorAt: '' };
  }
  if (sortMode === 'mine'){
    if (!ctx.getUid()) return { docs: [], hasMore: false, cursorAt: '' };
    const docs = await runSharedQuery({
      from: [{ collectionId: 'shared_notes' }],
      where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: ctx.getUid() } } },
      limit: 50
    });
    docs.sort((a,b) => (new Date(b.at || 0).getTime() || 0) - (new Date(a.at || 0).getTime() || 0));
    return { docs, hasMore: false, cursorAt: '' };
  }
  if (sortMode === 'likes'){
    const docs = await runSharedQuery({
      from: [{ collectionId: 'shared_notes' }],
      orderBy: [{ field: { fieldPath: 'likes' }, direction: 'DESCENDING' }],
      limit: SHARED_FETCH_SIZE
    });
    if (docs.length < SHARED_FETCH_SIZE && sharedCache.new && sharedCache.new.docs){
      const have = new Set(docs.map(d => d.id));
      for (const d of sharedCache.new.docs){
        if (!have.has(d.id) && docs.length < SHARED_FETCH_SIZE) docs.push(d);
      }
    }
    docs.sort((a,b) => (b.likes - a.likes) || ((new Date(b.at || 0).getTime() || 0) - (new Date(a.at || 0).getTime() || 0)));
    return { docs, hasMore: false, cursorAt: '' };
  }
  const q = {
    from: [{ collectionId: 'shared_notes' }],
    orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
    limit: SHARED_FETCH_SIZE
  };
  if (afterAt){
    q.startAt = { values: [{ timestampValue: afterAt }], before: false };
  }
  const [docs, total] = await Promise.all([
    runSharedQuery(q),
    afterAt ? Promise.resolve(null) : fetchSharedTotal()
  ]);
  const last = docs[docs.length - 1];
  return { docs, hasMore: docs.length === SHARED_FETCH_SIZE, cursorAt: last ? last.at : '', total };
}

/* 그날(date)의 도반방 글을 바로 찾습니다 (목록 50편 밖으로 밀렸을 때) */
async function fetchSharedByDate(dateKey){
  const url = `https://firestore.googleapis.com/v1/projects/${ctx.firebaseConfig.projectId}/databases/(default)/documents:runQuery?key=${encodeURIComponent(ctx.firebaseConfig.apiKey)}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'shared_notes' }],
        where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'EQUAL', value: { stringValue: dateKey } } },
        limit: 50
      }
    })
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const rows = await r.json();
  return (Array.isArray(rows) ? rows : []).filter(x => x && x.document).map(x => mapSharedDoc(x.document));
}

/* 이 기기에서 나눈 글과 같은 도반방 글 찾기 */
function pickSharedDoc(docs, dateKey, prevText, prevAuthor){
  const t = String(prevText || '').trim();
  const a = String(prevAuthor || '').trim();
  const sameText = x => !!t && String(x.text || '').trim() === t;
  const sameAuthor = x => !!a && String(x.author || '').trim() === a;
  return docs.find(x => x.date === dateKey && sameText(x) && sameAuthor(x))
      || docs.find(x => x.date === dateKey && sameText(x))
      || (a && a !== DEFAULT_NICK ? docs.find(x => x.date === dateKey && sameAuthor(x)) : null)
      || null;
}

async function findSharedDocId(dateKey, prevText, prevAuthor){
  let hit = pickSharedDoc(sharedDocs, dateKey, prevText, prevAuthor);
  if (hit) return hit.id;
  try {
    const dated = await fetchSharedByDate(dateKey);
    hit = pickSharedDoc(dated, dateKey, prevText, prevAuthor);
    if (hit) return hit.id;
  } catch(e){
    console.warn('[쉼터] 도반방의 내 글을 찾지 못했습니다', e);
  }
  return null;
}

function myNoteOf(doc){
  for (const k of Object.keys(ctx.getState().days)){
    const n = ctx.getState().days[k] || {};
    if (n.sharedDocId === doc.id) return { k, rec:n };
    if (n.shared && k === doc.date && String(n.sharedText || '').trim() === String(doc.text || '').trim()) return { k, rec:n };
  }
  /* 이 기기의 기록이 지워졌어도, 글에 적힌 열쇠가 이 브라우저의 열쇠와 같으면 내 글입니다 */
  if (ownedByMe(doc) && doc.date) return { k: doc.date, rec: ctx.getState().days[doc.date] || null };
  return null;
}

/* 도반방에서 내가 쓴 글 내리기 : 도반방(Firestore)의 그 글을 실제로 지우고,
   이 기기 기록은 ‘나만 보기’로 되돌려 달력·리스트 표식(🔒)까지 함께 맞춥니다.
   기기에 남은 글 자체는 지우지 않습니다(도반방에서만 걷어 냅니다). */
async function deleteSharedNote(doc, mine, btn){
  if (!doc || !doc.id) return;
  if (isOffline()){ toast('인터넷이 연결되면 도반방에서 내릴 수 있어요'); return; }
  const k = (mine && mine.k) || '';
  const when = k ? prettyDateFull(k) : (doc.date ? prettyDateFull(doc.date) : '');
  // 잠금 전에 올린 글(서버에 열쇠가 없는 글)은 이 기기에서 내릴 수 없습니다
  if (!ownedByMe(doc)){
    toast('이 글은 잠금 전에 올린 글이라 도반방에서 내릴 수 없어요. 도반에게 말씀해 주시면 정리해 드릴게요.');
    return;
  }
  const ask = `도반방에 나눈 ${when ? when + ' ' : ''}마음을 내릴까요?\n내리면 도반방에서 사라지고, 이 기기에만 나만 보는 글로 남습니다.`;
  if (!confirm(ask)) return;
  if (btn) btn.disabled = true;
  const f = await ctx.readyForWrite();
  if (!f){
    if (btn) btn.disabled = false;
    toast('지금은 내리지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    return;
  }
  try {
    await f.deleteDoc(f.doc(f.db, 'shared_notes', doc.id));
    ctx.touchSharedStamp(f);
  } catch(e){
    console.warn('[쉼터] 도반방 글 지우기 실패', e);
    if (btn) btn.disabled = false;
    toast(isDenied(e)
      ? '이 글은 잠금 전에 올린 글이라 도반방에서 내릴 수 없어요. 도반에게 말씀해 주시면 정리해 드릴게요.'
      : '도반방 글을 내리지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    return;
  }
  // 이 기기 기록 : 나눔 표시만 걷어 내고 글은 ‘나만 보기’로 남깁니다
  if (k && ctx.getState().days[k]){
    const rec = ctx.getState().days[k];
    rec.shared = false; rec.sharedDocId = ''; rec.sharedText = '';
    ctx.save();
  }
  setLikedIds(likedIds().filter(x => x !== doc.id));
  sharedDocs = sharedDocs.filter(x => x.id !== doc.id);
  if (typeof sharedTotal === 'number' && sharedTotal > 0) sharedTotal -= 1;
  renderShared();
  if (typeof renderCalendar === 'function') renderCalendar();
  if (typeof renderTimeline === 'function') renderTimeline();
  if (typeof refreshNotes === 'function') refreshNotes();
  if (!notePop.hidden && popState.mode === 'view') refreshPopView();
  // 말풍선으로 열어 보던 그 글을 내렸다면 말풍선도 함께 닫습니다
  if (!notePop.hidden && popState.mode === 'shared') closePop();
  toast('도반방에서 내렸습니다. 이 기기에는 나만 보는 글로 남아 있어요');
}

/* 지난날 마음의 도반방 올리기 ↔ 내리기 : 글 내용은 그대로 두고 나눔 상태만 바꿉니다.
   • 올리기 : 별명·날짜·기존 글 그대로 shared_notes 에 새로 올립니다(걸리는 말은 거름)
   • 내리기 : shared_notes 의 그 글을 지우고 이 기기에만 나만 보는 글로 남깁니다 */
function myShareAuthor(rec){
  const prev = String((rec && rec.sharedAuthor) || '').trim();
  return (prev || ctx.nick.get() || ($('#authorName') && $('#authorName').value) || DEFAULT_NICK).trim().slice(0, 20) || DEFAULT_NICK;
}
function shareMsg(k, text, err){
  if (!popOpen() || popState.mode !== 'view' || popState.key !== k) return;
  const m = $('#noteMsg'); if (!m) return;
  m.className = err ? 'msg err' : 'msg';
  m.textContent = text;
  placePop();
}
async function toggleShareNote(k, btn){
  k = k || todayKey();
  const rec = ctx.getState().days[k];
  const text = String((rec && rec.note) || '').trim();
  if (!rec || !text) return;
  const on = sharedState(rec);
  if (btn) btn.disabled = true;

  /* ---------- 내리기 ---------- */
  if (on){
    const f = await ctx.readyForWrite();
    if (!f){
      if (btn) btn.disabled = false;
      toast('지금은 도반방에 연결하지 못해 내리지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
      return;
    }
    try {
      const docId = rec.sharedDocId || await findSharedDocId(k, text, rec.sharedAuthor || '');
      const known = docId ? sharedDocById(docId) : null;
      if (docId && known && !ownedByMe(known)){
        // 잠금 전에 올린 글 : 서버가 내리기를 받지 않으므로 이 기기에서만 나만 보기로 바꿉니다
        rec.shared = false; rec.sharedDocId = ''; rec.sharedText = ''; rec.sharedAuthor = '';
        ctx.save();
        refreshNotes(); refreshPopView(); reopenTimelineItem(k);
        shareMsg(k, '이 글은 잠금 전에 올린 글이어서 이 기기에서만 나만 보기로 바꾸었어요. 도반방에 남아 있는 옛 글은 도반에게 말씀해 주시면 정리해 드릴게요.');
        toast('이 기기에서만 나만 보기로 바꾸었습니다');
        if (btn) btn.disabled = false;
        return;
      }
      if (docId){
        await f.deleteDoc(f.doc(f.db, 'shared_notes', docId));
        await ctx.touchSharedStamp(f);
        setLikedIds(likedIds().filter(x => x !== docId));
        sharedDocs = sharedDocs.filter(x => x.id !== docId);
      } else {
        console.warn('[쉼터] 도반방에서 내릴 글을 찾지 못했습니다', k);
      }
      rec.shared = false; rec.sharedDocId = ''; rec.sharedText = ''; rec.sharedAuthor = '';
      ctx.save();
      refreshNotes(); refreshPopView(); reopenTimelineItem(k);
      loadShared({ silent: true });
      shareMsg(k, '도반방에서 내리고 이 기기에만 나만 보는 글로 남겼어요.');
      toast('도반방에서 내렸습니다. 이 기기에는 나만 보는 글로 남아 있어요');
    } catch(e){
      console.warn('[쉼터] 도반방에서 글 내리기 실패', e);
      toast('도반방에서 내리지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    }
    if (btn) btn.disabled = false;
    return;
  }

  /* ---------- 올리기 ---------- */
  const author = myShareAuthor(rec);
  const nickBlocked = blockedReason(author);
  if (nickBlocked){
    toast('도반방에 보일 별명에 인터넷 주소나 연락처, 불편한 표현이 들어 있어 올리지 못했어요. 별명을 고친 뒤 다시 눌러 주세요.');
    if (btn) btn.disabled = false;
    return;
  }
  const blocked = blockedReason(text);
  if (blocked){
    shareMsg(k, blocked, true);
    toast('이 글은 그대로 도반방에 올리지 못했습니다');
    if (btn) btn.disabled = false;
    return;
  }
  const f = await ctx.readyForWrite();
  if (!f){
    if (btn) btn.disabled = false;
    toast('브라우저 시크릿 모드이거나 익명 인증키를 받지 못해 도반방에 올릴 수 없습니다. 일반 브라우저에서 열어 주세요.');
    return;
  }
  try {
    const ref = await f.addDoc(f.collection(f.db, 'shared_notes'), {
      date: k, text: ctx.mask.text(text).slice(0, 1000), createdAt: f.serverTimestamp(), author: ctx.mask.name(author), uid: ctx.getUid(), dharmaStatus: dharmaStatusValue(rec)
    });
    ctx.touchSharedStamp(f);
    rec.shared = true; rec.sharedDocId = ref.id; rec.sharedText = text; rec.sharedAuthor = author;
    ctx.nick.save(author);
    ctx.save();
    refreshNotes(); refreshPopView(); reopenTimelineItem(k);
    loadShared({ silent: true });
    shareMsg(k, `${author} 이름으로 도반방에 함께 나눴습니다.`);
    toast('도반방에 함께 나눴습니다 🪷');
  } catch(e){
    console.warn('[쉼터] 도반방에 올리지 못했습니다', e);
    toast('도반방에 올리지 못했습니다. 잠시 뒤 다시 눌러 주세요. 이 기기에는 그대로 남아 있어요.');
  }
  if (btn) btn.disabled = false;
}

async function loadShared(opts={}){
  const box = $('#sharedList');
  if (!box) return;
  const mode = sharedSort || 'new';
  if (opts.force || opts.silent) clearSharedCache();
  if (!opts.force && !opts.silent && sharedCache[mode]){
    const c = sharedCache[mode];
    sharedDocs = c.docs;
    sharedHasMore = c.hasMore;
    if (typeof c.total === 'number') sharedTotal = c.total;
    sharedCursorAt = c.cursorAt;
    renderShared();
    return;
  }
  if (!opts.silent){
    box.textContent = '';
    const loading = document.createElement('div'); loading.className = 'empty';
    loading.textContent = '도반들의 마음을 불러오는 중…'; box.appendChild(loading);
  }
  if (isOffline()){
    const cached = sharedCache[mode] || (mode === 'new' ? readStampCache('') : null);
    if (cached && cached.docs && cached.docs.length){
      sharedDocs = cached.docs; sharedHasMore = cached.hasMore; sharedCursorAt = cached.cursorAt;
      if (typeof cached.total === 'number') sharedTotal = cached.total;
      renderShared();
      if (opts.force) toast('오프라인이라 저장된 도반방 글을 보여드려요');
    } else {
      box.textContent = '';
      const em = document.createElement('div'); em.className = 'empty';
      em.textContent = '인터넷이 연결되면 도반방 글을 볼 수 있어요.'; box.appendChild(em);
    }
    return;
  }
  try {
    let stamp = '';
    if (mode === 'new' && !opts.force){
      await fetchNoticeDoc();
      stamp = await fetchSharedStamp();
      const hit = readStampCache(stamp);
      if (hit){
        sharedTotal = (typeof hit.total === 'number') ? hit.total : await fetchSharedTotal();
        if (typeof hit.total !== 'number' && sharedTotal !== null) writeStampCache(stamp, hit);
        sharedCache.new = { docs: hit.docs, hasMore: hit.hasMore, cursorAt: hit.cursorAt, total: sharedTotal };
        sharedDocs = hit.docs;
        sharedHasMore = hit.hasMore;
        sharedCursorAt = hit.cursorAt;
        renderShared();
        if (!ctx.getUid()) refreshSharedWhenSignedIn();
        return;
      }
    }
    const res = await fetchSharedDocs(mode);
    if (!(mode === 'mine' && !ctx.getUid())) sharedCache[mode] = res;
    if (mode === 'new'){
      if (!stamp) stamp = await fetchSharedStamp();
      writeStampCache(stamp, res);
    }
    sharedDocs = res.docs;
    sharedHasMore = res.hasMore;
    if (mode === 'new') sharedTotal = (typeof res.total === 'number') ? res.total : null;
    sharedCursorAt = res.cursorAt;
    renderShared();
    /* 열쇠를 아직 받기 전이면, 받는 대로 최신 열쇠로 다시 그려
       내 글의 ‘수정·내리기’ 버튼이 바로 보이게 합니다 */
    if (!ctx.getUid()) refreshSharedWhenSignedIn();
  } catch(e){
    console.warn('[쉼터] 도반방 불러오기 실패', e);
    if (opts.silent) return;
    box.textContent = '';
    const el = document.createElement('div'); el.className = 'empty';
    const b = document.createElement('b'); b.textContent = '도반방을 읽지 못했습니다';
    el.append(b, document.createTextNode('잠시 뒤 새로고침을 눌러 주세요.'));
    box.appendChild(el);
  }
}

async function loadMoreShared(view, target){
  if (sharedLoadingMore || !sharedHasMore || sharedSort !== 'new' || !sharedCursorAt) return;
  view = view || sharedView;   /* 가져오는 동안 보기를 바꿔도 누른 보기에만 반영 */
  sharedLoadingMore = true;
  try {
    const res = await fetchSharedDocs('new', sharedCursorAt);
    const seen = new Set(sharedDocs.map(d => d.id));
    const added = res.docs.filter(d => !seen.has(d.id));
    sharedDocs = [...sharedDocs, ...added];
    sharedHasMore = res.hasMore && added.length > 0;
    sharedCursorAt = res.cursorAt || sharedCursorAt;
    sharedCache.new = { docs: sharedDocs, hasMore: sharedHasMore, cursorAt: sharedCursorAt, total: sharedTotal };
    /* 누른 보기의 목표 칸까지만 펼치고, 가져온 글 수를 넘지 않게 눌러 둡니다.
       다른 보기의 펼친 개수는 건드리지 않습니다 */
    const noticeCells = (view === 'grid' && liveNotice.active !== false) ? 1 : 0;
    const goal = target || (Math.floor(sharedShown[view] / SHARED_STEP[view]) + 1) * SHARED_STEP[view];
    sharedShown[view] = Math.min(goal, sharedDocs.length + noticeCells);
    renderShared();
    animatePane($('#sharedPane'));
  } catch(e){
    console.warn('[쉼터] 도반방 더 불러오기 실패', e);
    toast('글을 더 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
  } finally {
    sharedLoadingMore = false;
  }
}

let sharedSort = 'new';   // 'new' 최신 순 · 'likes' 공감 순 · 'today' 오늘만 · 'mine' 내 글만
const SORT_LABEL = { new: '최신 순', likes: '공감 순', today: '오늘만', mine: '내 글만' };
const SORT_NEXT = { new: 'likes', likes: 'today', today: 'mine', mine: 'new' };

/* 보기 방식(목록형 ↔ 바둑판형)은 이 기기에 기억해 두어 새로고침해도 그대로 이어집니다 */
const SHARED_VIEW_LS = 'shimteo_shared_view';
const SHARED_STEP = { list: 5, grid: 12 };
let sharedPage = { list: 0, grid: 0 };
function savedSharedView(){
  try { return localStorage.getItem(SHARED_VIEW_LS) === 'grid' ? 'grid' : 'list'; } catch(e){ return 'list'; }
}
let sharedView = savedSharedView();
/* 펼친 개수는 보기별로 따로 기억합니다 (목록에서 펼친 만큼이
   바둑판에 영향을 주지 않고, 전환해 돌아오면 각자 그대로) */
let sharedShown = { list: SHARED_STEP.list, grid: SHARED_STEP.grid };

function paintSharedViewBtn(){
  const el = $('#sharedViewBtn'); if (!el) return;
  const grid = sharedView === 'grid';
  el.textContent = grid ? '☰' : '⊞';
  el.title = grid ? '목록형으로 보기' : '바둑판형으로 보기';
  el.setAttribute('aria-label', el.title);
  el.setAttribute('aria-pressed', String(grid));
}
function setSharedView(v){
  const next = v === 'grid' ? 'grid' : 'list';
  if (next === sharedView) return;
  sharedView = next;
  try { localStorage.setItem(SHARED_VIEW_LS, sharedView); } catch(e){}
  /* 펼친 개수는 보기별로 따로 기억하므로 전환해도 각자 그대로입니다 */
  paintSharedViewBtn();
  renderShared();
  animatePane($('#sharedPane'));
  toast(sharedView === 'grid' ? '바둑판형으로 봅니다' : '목록형으로 봅니다');
}

/* 날짜 : 오늘이면 ‘오늘’, 지난 날은 날짜 그대로 (바둑판은 짧게 M/D) */
function sharedDateLabel(k){
  if (!k) return '';
  return k === todayKey() ? '오늘' : prettyDateFull(k);
}
/* 부처님법 답변 상태(합장) : 서버에 적힌 상태를 먼저 보고, 없으면 이 기기 기록으로 */
function dharmaStateOf(doc, mine){
  return doc.dharmaStatus
    ? dharmaStatusToMark(doc.dharmaStatus)
    : (mine && mine.rec ? dharmaMarkState(mine.rec) : '');
}
function dharmaMarkOf(doc, mine){ return dharmaMarkByState(dharmaStateOf(doc, mine)); }

function sortedSharedDocs(){
  const when = x => new Date(x.at || 0).getTime() || 0;
  let list = sharedDocs.slice();
  if (sharedSort === 'today') list = list.filter(d => d.date === todayKey());
  if (sharedSort === 'mine') list = list.filter(d => !!myNoteOf(d));
  if (sharedSort === 'likes') list.sort((a,b) => (b.likes - a.likes) || (when(b) - when(a)));
  else list.sort((a,b) => when(b) - when(a));
  return list;
}

function paintNoteSort(){
  const el = $('#noteSectSub'); if (!el) return;
  el.disabled = false;
  el.textContent = `${SORT_LABEL[sharedSort] || '최신 순'} ⇄`;
}

function sharedEmpty(box){
  const e = document.createElement('div'); e.className = 'empty';
  const b = document.createElement('b');
  const tail = t => e.append(b, document.createTextNode(t));
  if (!sharedDocs.length){
    b.textContent = '아직 나눈 마음이 없습니다';
    tail('‘도반방 함께 나누기’를 고르면 이곳에 올라갑니다.');
  } else if (sharedSort === 'today'){
    b.textContent = '오늘 나눈 마음이 아직 없습니다';
    tail('왼쪽 위 글자를 다시 누르면 지난 마음도 볼 수 있어요.');
  } else if (sharedSort === 'mine'){
    b.textContent = '아직 도반방에 올린 내 글이 없습니다';
    tail('마음을 남길 때 ‘도반방 함께 나누기’를 고르면 이곳에 함께 섭니다.');
  } else {
    b.textContent = '아직 나눈 마음이 없습니다';
    tail('‘도반방 함께 나누기’를 고르면 이곳에 올라갑니다.');
  }
  box.appendChild(e);
}

/* ---------- 공지 카드(서버 meta/notice 우선, 없으면 기본 사구게) ---------- */
const SHARED_NOTICE = {
  id: '__notice__',
  notice: true,
  active: true,
  author: '금강경 사구게(四句偈)',
  text: '1. 범소유상 개시허망 약견제상비상 즉견여래\n凡所有相 皆是虛妄 若見諸相非相 即見如來\n(형상이 있는 것은 다 허망하니, 모든 모양이 모양 아님을 보면 곧 여래를 보리라)\n\n2. 불응주색생심 불응주성향미촉법생심 응무소주 이생기심\n不應住色生心 不應住聲香味觸法生心 應無所住 而生其心\n(색·성·향·미·촉·법에 머물러 마음 내지 말고, 머무는 바 없이 그 마음을 내라)\n\n3. 약이색견아 이음성구아 시인행사도 불능견여래\n若以色見我 以音聲求我 是人行邪道 不能見如來\n(모양이나 목소리로 나를 구하면 어긋난 길이라 여래를 보지 못하리라)\n\n4. 일체유위법 여몽환포영 여로역여전 응작여시관\n一切有爲法 如夢幻泡影 如露亦如電 應作如是觀\n(세상의 모든 유위법은 꿈·환상·물거품·그림자·이슬·번개 같으니 마땅히 이와 같이 볼지니라)\n\n부처님께서 말씀하셨습니다. “이 경전의 사구게만이라도 받아 지녀 읽고 외우며 다른 이에게 일러 주면, 그 공덕은 온 세계를 가득 채운 칠보로 보시한 것보다 뛰어나다.” — 『금강경』'
};
let liveNotice = { ...SHARED_NOTICE };
async function fetchNoticeDoc(){
  try {
    const r = await fetch(`${FS_BASE}/meta/notice`, { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json();
    const fl = j.fields || {};
    liveNotice = {
      id: '__notice__',
      notice: true,
      active: fl.active ? (fl.active.booleanValue !== false) : true,
      author: (fl.title && fl.title.stringValue) || SHARED_NOTICE.author,
      text: (fl.text && fl.text.stringValue) || SHARED_NOTICE.text
    };
  } catch(e){}
}
function noticeIconEl(){
  const s = document.createElement('span');
  s.setAttribute('aria-label', '알림');
  s.style.cssText = 'display:inline-flex;align-items:center;vertical-align:middle;color:var(--gold)';
  s.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
  return s;
}

/* ---------- 목록형 : 날짜·별명 한 줄 + 본문 두 줄, 넘치면 그 자리에서 더 보기 ---------- */
function sharedItem(doc, liked){
  const isNotice = !!doc.notice;
  const mine = isNotice ? null : myNoteOf(doc);
  const who = (doc.author || '').trim() || '익명도반';
  const item = document.createElement('div'); item.className = 'note-item';
  item.dataset.sdoc = doc.id;

  const head = document.createElement('div'); head.className = 'ni-head';
  if (isNotice){
    const nd = document.createElement('div'); nd.className = 'nd'; nd.appendChild(noticeIconEl());
    const sig = document.createElement('span'); sig.className = 'shared-author'; sig.textContent = who;
    head.append(nd, sig);
  } else {
    const dm = dharmaMarkOf(doc, mine); if (dm) head.appendChild(dm);
    const nd = document.createElement('div'); nd.className = 'nd'; nd.textContent = sharedDateLabel(doc.date);
    const sig = document.createElement('span'); sig.className = 'shared-author'; sig.textContent = who;
    head.append(nd, sig);
  }

  const p = document.createElement('p'); p.className = 'ni-text';
  p.textContent = String(doc.text || '').replace(/\s+$/, '').slice(0, 1000);

  const more = document.createElement('button');
  more.type = 'button'; more.className = 'ni-more'; more.textContent = '더 보기';
  more.hidden = true; more.setAttribute('aria-expanded', 'false');
  more.addEventListener('click', ()=>{
    const open = item.classList.toggle('expanded');
    more.textContent = open ? '접기' : '더 보기';
    more.setAttribute('aria-expanded', String(open));
  });

  if (isNotice){
    item.append(head, p, more);
    return item;
  }

  const acts = document.createElement('div'); acts.className = 'ni-acts';
  const like = document.createElement('button'); like.type = 'button'; like.className = 'like ni-like-head';
  like.dataset.id = doc.id; like.dataset.likes = String(doc.likes);
  paintLike(like, Number(doc.likes || 0), liked.includes(doc.id));
  like.addEventListener('click', () => likeNote(doc.id, like));
  head.insertBefore(like, head.querySelector('.shared-author'));

  const canManage = !!mine && ownedByMe(doc);      // 서버가 내 글임을 알아보는 글에만 수정·내리기
  if (canManage && mine.k === todayKey()){
    const ed = document.createElement('button');
    ed.type = 'button'; ed.className = 'edit-mini'; ed.textContent = '수정';
    ed.dataset.sharedId = doc.id;
    ed.addEventListener('click', ()=> startEdit(mine.k, { id: doc.id, text: doc.text, author: doc.author }, ed, 'shared:' + doc.id));
    acts.appendChild(ed);
  }
  if (canManage){
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'del-mini'; del.textContent = '내리기';
    del.title = '도반방에서 내리고 이 기기에만 나만 보는 글로 남깁니다';
    del.addEventListener('click', ()=> deleteSharedNote(doc, mine, del));
    acts.appendChild(del);
  } else if (mine && !String(doc.uid || '')){
    /* 잠금 전에 올린 글 : 읽기만 되고, 이 기기에서는 나만 보기로 남길 수 있습니다 */
    const lock = document.createElement('span');
    lock.className = 'edit-mini';
    lock.textContent = '잠금 전 글';
    lock.title = '도반방을 잠그기 전에 올린 글이라 고치거나 내릴 수 없습니다';
    lock.style.cursor = 'default';
    acts.appendChild(lock);
  }
  item.append(head, p, more, acts);
  return item;
}
/* 두 줄을 넘는 글에만 ‘더 보기’를 둡니다 (짧은 글에는 붙이지 않습니다) */
function fitSharedItem(item){
  const p = item.querySelector('.ni-text'), more = item.querySelector('.ni-more');
  if (!p || !more) return;
  p.classList.add('measuring');
  const full = p.scrollHeight;
  p.classList.remove('measuring');
  if (full - p.clientHeight > 2) more.hidden = false;
  else more.remove();
}

/* ---------- 바둑판형 : 작은 타일, 누르면 그 자리에 말풍선 ---------- */
function sharedTile(doc, liked){
  const isNotice = !!doc.notice;
  const mine = isNotice ? null : myNoteOf(doc);
  const t = document.createElement('button');
  t.type = 'button'; t.className = 'sd-tile'; t.dataset.sdoc = doc.id;
  t.setAttribute('aria-label', isNotice ? '알림 열기' : `${sharedDateLabel(doc.date)} 마음 열기`);
  const top = document.createElement('span'); top.className = 'st-top';
  const dt = document.createElement('span'); dt.className = 'st-date';
  if (isNotice){
    dt.appendChild(noticeIconEl());
    top.appendChild(dt);
  } else {
    dt.textContent = ctx.sharedTileDate(doc.date);
    top.appendChild(dt);
    const dm = dharmaMarkOf(doc, mine);
    if (dm){ dm.classList.add('st-dm'); top.appendChild(dm); }
    const n = Number(doc.likes || 0);
    if (n > 0){
      const lk = document.createElement('span'); lk.className = 'st-like'; lk.textContent = `♥ ${n}`; top.appendChild(lk);
    }
  }
  const tx = document.createElement('span'); tx.className = 'st-text';
  tx.textContent = String(doc.text || '').replace(/\s+$/, '').slice(0, 1000);
  t.append(top, tx);
  t.addEventListener('click', ()=> openSharedView(doc, t));
  return t;
}

function renderShared(){
  const box = $('#sharedList'); if (!box) return;
  box.textContent = '';
  paintSharedViewBtn();
  const grid = sharedView === 'grid';
  const list = sortedSharedDocs();
  const pager = $('#sharedPager');
  if (!list.length && sharedSort !== 'new'){
    if (pager){ pager.textContent = ''; pager.hidden = true; }
    sharedEmpty(box);
    return;
  }
  const noticeOn = sharedSort === 'new' && liveNotice.active !== false;
  /* 바둑판형은 공지 포함 전체가 15·30·45…칸이 되게 글 개수를 재계산합니다
     (공지 있으면 글 14·29…개+공지, 없으면 글 15·30…개) */
  const _step0 = SHARED_STEP[sharedView];
  const _firstPer = Math.max(1, _step0 - (noticeOn ? 1 : 0));
  const _perPage = _step0;
  const _totalKnown = (sharedSort === 'new' && sharedHasMore && typeof sharedTotal === 'number') ? Math.max(sharedTotal, list.length) : list.length;
  const _pages = Math.max(1, _totalKnown <= _firstPer ? 1 : 1 + Math.ceil((_totalKnown - _firstPer) / _perPage));
  if (sharedPage[sharedView] >= _pages) sharedPage[sharedView] = _pages - 1;
  const _pg = sharedPage[sharedView];
  const _start = _pg === 0 ? 0 : _firstPer + (_pg - 1) * _perPage;
  const _count = _pg === 0 ? _firstPer : _perPage;
  const shown = list.slice(_start, _start + _count);
  if (sharedSort === 'new' && sharedHasMore && list.length < _start + _count && !window._sharedFillBusy){
    window._sharedFillBusy = true;
    loadMoreShared(sharedView, _start + _count).finally(()=>{ window._sharedFillBusy = false; renderShared(); });
  }
  const rest = Math.max(0, list.length - (_start + shown.length));
  /* 전체 수를 알면 아직 안 가져온 글까지 세어 처음부터 괄호 개수를 보여줍니다
     (공지는 shown에 넣기 전이라 개수에서 빠집니다) */
  const knownRest = (sharedSort === 'new' && typeof sharedTotal === 'number')
    ? Math.max(0, sharedTotal - (_start + shown.length)) : rest;
  /* 펼친 개수가 실제로 표시된 글 수를 넘으면 표시된 만큼으로 눌러 둡니다.
     그래야 다른 보기에서 글을 더 가져와도 이 보기에 자동으로 딸려 나오지 않고,
     남아 있던 '더 보기 (1개 더)'가 그대로 남습니다 */
  if (noticeOn && sharedPage[sharedView] === 0) shown.unshift(liveNotice);
  const wrap = document.createElement('div');
  wrap.className = grid ? 'shared-grid' : 'shared-list';
  box.appendChild(wrap);
  const liked = likedIds();
  shown.forEach(d => {
    if (grid){ wrap.appendChild(sharedTile(d, liked)); return; }
    const it = sharedItem(d, liked);
    wrap.appendChild(it);
    fitSharedItem(it);
  });
  if (!pager) return;
  const canMoreServer = sharedSort === 'new' && sharedHasMore && knownRest > 0;
  const goPrev = () => { if (sharedPage[sharedView] > 0){ sharedPage[sharedView]--; renderShared(); ctx.pager.slideDir($('#sharedList'), -1); } };
  const goNext = async () => {
    const view = sharedView;
    const targetStart = _start + _count;
    let guard = 0;
    while (sortedSharedDocs().length <= targetStart && sharedHasMore && guard++ < 4){
      await loadMoreShared(view, targetStart + _perPage);
    }
    if (sortedSharedDocs().length > targetStart){ sharedPage[view]++; renderShared(); ctx.pager.slideDir($('#sharedList'), 1); }
    else renderShared();
  };
  ctx.pager.paintPager(pager, sharedPage[sharedView], _pages, goPrev, goNext, canMoreServer, 'shared');
  ctx.pager.bindSwipePage(wrap, goPrev, goNext, 'shared');
}

/* ---------- 타일을 누르면 열리는 말풍선 : 전체 글 · 날짜 · 별명 · 공감 · 수정/내리기 ---------- */
let popSharedDoc = null;
function paintPopShared(doc){
  popSharedDoc = doc;
  const isNotice = !!doc.notice;
  const mine = isNotice ? null : myNoteOf(doc);
  const canManage = !isNotice && !!mine && ownedByMe(doc);
  const sdDate = $('#sdDate');
  sdDate.textContent = '';
  if (isNotice) sdDate.appendChild(noticeIconEl());
  else sdDate.textContent = sharedDateLabel(doc.date);
  $('#sdAuthor').textContent = (doc.author || '').trim() || '익명도반';
  const txt = $('#sdText');
  txt.textContent = String(doc.text || '').replace(/\s+$/, '').slice(0, 1000);
  const dm = isNotice ? null : dharmaMarkOf(doc, mine); if (dm) txt.insertBefore(dm, txt.firstChild);
  const like = $('#sdLike');
  like.hidden = isNotice;
  if (!isNotice){
    paintLike(like, Number(doc.likes || 0), likedIds().includes(doc.id));
    like.disabled = false;
  }
  $('#sdEdit').hidden = !(canManage && mine.k === todayKey());
  $('#sdDown').hidden = !canManage;
  $('#sdDown').disabled = false;
  const msg = $('#noteMsg'); msg.className = 'msg'; msg.textContent = '';
}
function openSharedView(doc, anchor){
  if (!doc) return;
  editKey = null;
  paintPopShared(doc);
  openPop(doc.date || todayKey(), 'shared', anchor || null, 'shared:' + doc.id);
}
$('#sdLike').addEventListener('click', async ()=>{
  const doc = popSharedDoc; if (!doc) return;
  await likeNote(doc.id, $('#sdLike'));
  const fresh = sharedDocs.find(x => x.id === doc.id) || doc;
  if (popOpen() && popState.mode === 'shared') paintPopShared(fresh);
  renderShared();
  if (popOpen()) placePop();
});
$('#sdEdit').addEventListener('click', ()=>{
  const doc = popSharedDoc; if (!doc) return;
  const mine = myNoteOf(doc);
  startEdit((mine && mine.k) || doc.date, { id: doc.id, text: doc.text, author: doc.author }, popAnchorEl(), 'shared:' + doc.id);
});
$('#sdDown').addEventListener('click', ()=>{
  const doc = popSharedDoc; if (!doc) return;
  deleteSharedNote(doc, myNoteOf(doc), $('#sdDown'));
});
paintSharedViewBtn();

$('#sharedRefresh').addEventListener('click', ()=>{ loadShared({ force: true }); toast('도반들의 마음을 다시 불러옵니다'); });

/* ---------- 공감(하트) ---------- */
const LIKED_LS = 'shimteo_liked_notes';
function likedIds(){
  try { const a = JSON.parse(localStorage.getItem(LIKED_LS) || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; }
}
function setLikedIds(a){
  try { localStorage.setItem(LIKED_LS, JSON.stringify(a)); } catch(e){}
}
function paintLike(btn, n, on){
  btn.dataset.likes = String(n);
  btn.textContent = `${on ? '❤️' : '🤍'} 공감 ${n}`;
  btn.classList.toggle('on', !!on);
  btn.setAttribute('aria-pressed', String(!!on));
}
async function likeNote(id, btn){
  if (!id || !btn) return;
  if (isOffline()){ toast('인터넷이 연결되면 공감을 남길 수 있어요'); return; }
  const before = likedIds();
  const on = before.includes(id);            // 지금 이 기기에서 공감한 상태인가
  const prev = Number(btn.dataset.likes || 0);
  const next = on ? Math.max(0, prev - 1) : prev + 1;
  /* 목록 밖(바둑판 타일·말풍선)도 같은 수를 보게, 불러온 글의 공감 수도 함께 맞춥니다 */
  const doc = sharedDocs.find(x => x.id === id);
  const bump = n => { if (doc) doc.likes = n; };

  // 내 기기에 이미 공감이 남아 있는데 글이 0이라면 서버에 보낼 것이 없습니다
  if (on && prev === 0){
    setLikedIds(before.filter(x => x !== id));
    paintLike(btn, 0, false);
    bump(0);
    toast('공감을 거두었습니다');
    return;
  }

  setLikedIds(on ? before.filter(x => x !== id) : [...before, id]);
  paintLike(btn, next, !on);
  bump(next);
  btn.disabled = true;
  const f = await ctx.readyForWrite();
  if (!f){
    setLikedIds(before); paintLike(btn, prev, on); bump(prev); btn.disabled = false;
    toast('지금은 공감을 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    return;
  }
  try {
    await f.updateDoc(f.doc(f.db, 'shared_notes', id), { likes: f.increment(on ? -1 : 1) });
    ctx.touchSharedStamp(f);
    toast(on ? '공감을 거두었습니다' : '마음에 공감을 보냈습니다');
  } catch(e){
    console.warn('[쉼터] 공감 보내기 실패', e);
    setLikedIds(before); paintLike(btn, prev, on); bump(prev);
    toast('공감을 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
  } finally {
    btn.disabled = false;
  }
}

/* ============================================================
   달력 탭 : 공과격(功過格 · 하루 돌아보기) — 이 기기 전용
   localStorage 'shimteo.gonggwa.v1' · 서버/Firestore 호출 없음
   ============================================================ */
const GG_LS = 'shimteo.gonggwa.v1';
let ggData = {};
function ggSave(){ ctx.gonggwaStore.set(ggData); try { localStorage.setItem(GG_LS, JSON.stringify(ggData)); } catch(e){} }
function ggDate(){
  if (popState && popState.key) return popState.key;
  if (selDay && selDay.startsWith(ctx.getState().month)) return selDay;
  if (todayKey().startsWith(ctx.getState().month)) return todayKey();
  return ctx.getState().month + '-01';
}
function ggMonTotals(){
  let gong = 0, gwa = 0;
  Object.keys(ggData).forEach(k => {
    if (!k.startsWith(ctx.getState().month)) return;
    const arr = Array.isArray(ggData[k]) ? ggData[k] : [];
    arr.forEach(it => { const v = Math.abs(Number(it.v) || 0); if (it.sign === 'gwa') gwa += v; else gong += v; });
  });
  return { gong, gwa, total: gong - gwa };
}
function ggTotTxt(n){ return n > 0 ? `+${n}` : n < 0 ? `-${Math.abs(n)}` : '±0'; }
function ggTotShort(n){ return n > 0 ? `+${n}` : n < 0 ? `-${Math.abs(n)}` : '0'; }
function lastDayKey(ym){ const [y,m] = ym.split('-').map(Number); return `${ym}-${pad(new Date(y, m, 0).getDate())}`; }
function ggMonthSummary(ym){
  let count = 0, gong = 0, gwa = 0;
  const pre = ym + '-';
  Object.keys(ggData).forEach(k => {
    if (!k.startsWith(pre)) return;
    const arr = Array.isArray(ggData[k]) ? ggData[k] : [];
    arr.forEach(it => { const v = Math.abs(Number(it.v) || 0); if (it.sign === 'gwa') gwa += v; else gong += v; count++; });
  });
  return { has: count > 0, count, gong, gwa, net: gong - gwa };
}
function ggMonthLine(ym, s){ return `${Number(ym.slice(5,7))}월 공과격 총 ${ggTotShort(s.net)} (공 +${s.gong} · 과 -${s.gwa})`; }
function ggDayNet(k){
  const arr = Array.isArray(ggData[k]) ? ggData[k] : [];
  if (!arr.length) return null;
  let net = 0;
  arr.forEach(it => { const v = Math.abs(Number(it.v) || 0); net += (it.sign === 'gwa' ? -v : v); });
  return net;
}
function ggDayTxt(n){ return n >= 0 ? `+${n}` : `-${Math.abs(n)}`; }
const GG_ICO_SVG = '<svg class="gg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M5 7h14M7 7l-3 6a3 3 0 0 0 6 0L7 7Zm10 0l-3 6a3 3 0 0 0 6 0l-3-6ZM8 21h8"/></svg>';
function ggHasDay(k){ const a = ggData[k]; return !!(Array.isArray(a) && a.length); }
const GG_STEPS = [0, 1, 3, 5, 10];
function ggRangeEls(sign){
  const gwa = sign === 'gwa';
  return { range: $(gwa ? '#ggGwaRange' : '#ggGongRange'), bubble: $(gwa ? '#ggGwaBubble' : '#ggGongBubble') };
}
function ggPaintRange(sign, idx){
  const { range, bubble } = ggRangeEls(sign);
  if (!range) return;
  idx = Math.max(0, Math.min(4, Math.round(Number(idx) || 0)));
  range.value = String(idx);
  const pts = GG_STEPS[idx];
  if (bubble){
    if (!pts){ bubble.hidden = true; }
    else {
      bubble.hidden = false;
      if (idx <= 0){ bubble.style.left = '-7.5px'; bubble.style.transform = 'none'; bubble.dataset.edge = 'start'; }
      else if (idx >= 4){ bubble.style.left = 'calc(100% + 7.5px)'; bubble.style.transform = 'translateX(-100%)'; bubble.dataset.edge = 'end'; }
      else { bubble.style.left = (idx * 25) + '%'; bubble.style.transform = 'translateX(-50%)'; delete bubble.dataset.edge; }
      bubble.textContent = (sign === 'gwa' ? '-' : '+') + pts;
    }
  }
  range.setAttribute('aria-valuetext', pts ? `${sign === 'gwa' ? '과 -' : '공 +'}${pts}점` : '점수 선택 안 함');
}
function ggScore(sign){
  const { range } = ggRangeEls(sign);
  const idx = range ? Math.max(0, Math.min(4, Math.round(Number(range.value) || 0))) : 0;
  return GG_STEPS[idx] || 0;
}
function ggSync(){
  const { gong, gwa, total } = ggMonTotals();
  const totTxt = ggTotTxt(total);
  const sumEl = $('#ggSum');
  if (sumEl) sumEl.textContent = `이달 공 +${gong} · 과 -${gwa} · 합계 ${totTxt}`;
  { const mk = ggDate(), mym = mk.slice(0,7), mel = $('#popGgMonth');
    const mm = (mk === lastDayKey(mym)) ? ggMonthSummary(mym) : { has:false };
    if (mel){ mel.hidden = !mm.has; if (mm.has) mel.textContent = ggMonthLine(mym, mm); } }
  const k = ggDate();
  const lbl = $('#ggDayLabel'); if (lbl) lbl.textContent = `${prettyDate(k)} (${WD[parseKey(k).getDay()]})`;
  const list = $('#ggList'); if (!list) return;
  list.textContent = '';
  const items = Array.isArray(ggData[k]) ? ggData[k] : [];
  if (!items.length){
    const li = document.createElement('li'); li.className = 'gg-empty'; li.textContent = '이 날의 기록이 아직 없습니다.'; list.appendChild(li);
    return;
  }
  items.forEach(it => {
    const li = document.createElement('li'); li.className = 'gg-item';
    const b = document.createElement('span'); b.className = 'gg-badge ' + (it.sign === 'gwa' ? 'gwa' : 'gong');
    b.textContent = (it.sign === 'gwa' ? '-' : '+') + Math.abs(Number(it.v) || 1);
    const tx = document.createElement('span'); tx.className = 'gg-txt'; tx.textContent = it.text || '';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'gg-del'; x.setAttribute('aria-label','이 기록 지우기'); x.textContent = '×';
    x.addEventListener('click', ()=> ggDelete(k, it.id));
    li.append(b, tx, x); list.appendChild(li);
  });
}
function ggAdd(sign){
  const inp = sign === 'g' ? $('#ggGongText') : $('#ggGwaText');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text){ toast('내용을 적어 주세요'); inp.focus(); return; }
  const v = ggScore(sign);
  if (!v){ toast('점수를 먼저 골라 주세요 (1·3·5·10)'); return; }
  const k = ggDate();
  if (!Array.isArray(ggData[k])) ggData[k] = [];
  ggData[k].push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), sign: sign === 'gwa' ? 'gwa' : 'g', v, text, at: Date.now() });
  ggSave();
  inp.value = '';
  ggPaintRange(sign, 0);
  ggSyncViews();
  toast(sign === 'gwa' ? `과 -${v}를 기록했습니다` : `공 +${v}를 기록했습니다`);
}
function ggSyncViews(){
  if (typeof renderCalendar === 'function') renderCalendar();
  if (ctx.getState().view === 'list' && typeof renderTimeline === 'function') renderTimeline();
  ggSync();
  if (!notePop.hidden) placePop();
}
function ggDelete(k, id){
  if (!Array.isArray(ggData[k])) return;
  ggData[k] = ggData[k].filter(it => it.id !== id);
  if (!ggData[k].length) delete ggData[k];
  ggSave(); ggSyncViews();
  toast('기록을 지웠습니다');
}
(function(){
  [['g', '#ggGongRange'], ['gwa', '#ggGwaRange']].forEach(([sign, id]) => {
    const r = $(id); if (!r) return;
    const onMove = ()=> ggPaintRange(sign, r.value);
    r.addEventListener('input', onMove);
    r.addEventListener('change', onMove);
    const sl = r.closest('.gg-slide');
    if (sl) sl.addEventListener('click', e => {
      if (e.detail === 0) return;
      const rc = r.getBoundingClientRect(); if (!rc.width) return;
      const ratio = Math.max(0, Math.min(1, (e.clientX - rc.left - 7.5) / Math.max(1, rc.width - 15)));
      ggPaintRange(sign, Math.round(ratio * 4));
    });
    ggPaintRange(sign, 0);
  });
  if ($('#ggGongAdd')) $('#ggGongAdd').addEventListener('click', ()=> ggAdd('g'));
  if ($('#ggGwaAdd')) $('#ggGwaAdd').addEventListener('click', ()=> ggAdd('gwa'));
  [['#ggGongText','g'],['#ggGwaText','gwa']].forEach(([id, sign]) => {
    const i = $(id); if (!i) return;
    i.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); ggAdd(sign); } });
  });
  const modal = $('#ggHelpModal');
  if (modal){
    const openHelp = ()=>{ modal.hidden = false; const x = $('#ggHelpClose'); if (x) x.focus({ preventScroll:true }); };
    const closeHelp = ()=>{ modal.hidden = true; };
    const hb = $('#ggInlineHelp');
    if (hb) hb.addEventListener('click', e => { e.stopPropagation(); openHelp(); });
    if ($('#ggHelpClose')) $('#ggHelpClose').addEventListener('click', closeHelp);
    if ($('#ggHelpOk')) $('#ggHelpOk').addEventListener('click', closeHelp);
    modal.addEventListener('click', e => { if (e.target === modal) closeHelp(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeHelp(); });
  }
  ggSync();
})();


  ctx.backup.bind();
  return {
    open(){
      calOpen = true;
      ggData = ctx.gonggwaStore.get();
      loadNickname(); syncNickRow();
      renderCalendar(); refreshNotes(); loadShared();
      syncDharmaReplies().catch(()=>{});
      maybeShowCalNudge();
    },
    close(){
      calOpen = false;
      if (ddAltTimer){ clearInterval(ddAltTimer); ddAltTimer = null; }
      if (!notePop.hidden) closePop();
      const gm = document.getElementById('ggHelpModal');
      if (gm && !gm.hidden) gm.hidden = true;
    },
    isOpen(){ return calOpen; },
    refresh(){
      ggData = ctx.gonggwaStore.get();
      loadNickname(); syncNickRow();
      renderCalendar(); renderTimeline(); loadShared({ silent: true });
      if (popOpen()) closePop();
    },
    noticeDefaults(){ return { author: SHARED_NOTICE.author, text: SHARED_NOTICE.text }; },
    async noticeLoad(){ await fetchNoticeDoc(); return { active: liveNotice.active !== false, author: liveNotice.author || '', text: liveNotice.text || '' }; },
    noticeSet(active, title, text){ liveNotice = { id: '__notice__', notice: true, active, author: title, text }; clearSharedCache(); },
    openTodayWrite(){
      const st = ctx.getState();
      const anchor = st.view === 'calendar'
        ? document.querySelector('#calGrid .cell[data-k="' + todayKey() + '"]')
        : document.querySelector('#timeline .tl-item[data-k="' + todayKey() + '"]');
      if (anchor) anchor.scrollIntoView({ block:'center' });
      if (hasNote(todayKey())) openView(todayKey(), anchor); else openWrite(todayKey(), anchor);
    }
  };
}
