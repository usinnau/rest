/* voice.js v270101-1342a — 음성공양 전용 페이지 (열 때만 불러옵니다)
   [공용 가사/싱크] 가사 쪼개기·하이라이트 규칙은 voice-cues.js 한 곳만 수정 (senior.html 과 동시 반영)
   약속: mountVoice(panelEl, ctx) -> { open, close, isOpen, refresh, handlePopState }
   ctx: toast, readyForWrite, readyFirebase, getUid, radio, isAdminUrl
   곡 목록은 voice-data.json 에서 읽습니다(곡이 늘어도 index.html 은 그대로).
   voice-data.json : { rev, updated, tracks:[ { id, title, author, mood, lyrics, instrumental, src, date, duration, reqId } ] }
   신청은 Firestore voice_requests 에 익명 열쇠(uid)와 함께 저장합니다(글만, 소리 파일 아님).
   ?lotus 관리자 모드에서만 아래쪽에 작은 '간편 제작' 상자가 보입니다. */
/*
 * [음성공양간(voice.js) 협업 규칙]
 * - 구성: voice.js(화면/로직) · voice-data.json(곡 목록) · audio/voice/(음원, m4a 96kbps 기본)
 * - Firestore: voice_requests(신청 대기함, 공개 읽기·create/update/delete 잠금) · voice_likes(공유 좋아요, 모두 읽기·본인 uid ±1·삭제 금지)
 * - 곡 추가: audio/voice/{YYYY-MM-DD}-{slug}.m4a + voice-data.json(rev +1, 신청곡은 "reqId": "<docId>" 포함, no-cache 자동 반영)
 * - 곡 id 규칙(확정): 앞으로 새로 등록하는 모든 곡은 vc-YYYYMMDD-gemN 하나만 쓴다. 초기 비-gem 5곡(20261226-001~003, 20261227-001~002)은 기존 곡만 유지한다.
 *   gemN은 낭독·노래 구분 없는 전체 누적 번호이며 날짜가 바뀌어도 초기화하지 않는다. 자릿수는 gem01~gem99(2자리), 100부터 gem100(3자리 자연 증가).
 *   날짜는 voice-data.json 등록 당일(한국 시간) 기준이다. 한 번 정한 id는 수정·숨김/복구 시 변경하지 않고, 삭제해도 재사용하지 않는다.
 *   다음 gemN은 최신 origin/main voice-data.json 기준 max(gemN)+1로 단일 부여한다(도반 부여, 길벗이 예외로 등록하면 git pull 후 max(gemN)+1로 맞추고 바로 푸시).
 * - 곡 묶음 공유 코드(?mx=): 새 고유번호 없이 곡 id의 날짜·종류·끝 숫자를 36진수로 압축해 보낸다. 단일 곡 공유도 ?mx=로 맞춘다. 옛 ?voice=, ?mix= 링크는 받지 않는다.
 *   배열 순서는 믿지 않고 id 문자열만으로 압축·복원한다. 규칙 외 예외 id는 긴 예비 코드로 빠진다.
 * - 사용자 가사 수정 금지(도반·길벗 공통): 신청자가 올린 가사는 절대 건드리지 않는다. 오타·띄어쓰기·특수문자·기호까지 원문 그대로 lyrics와 cues에 등록한다.
 *   변환 수정 범위: 음성으로 바꿀 때만 ① 특수문자·기호·이모지 필터 ② 확실한 오타 바로잡기(예: 쏴랑→사랑) ③ 숫자·약어를 읽는 말로 풀기가 허용된다.
 *   변환 수정 금지: 단어 교체·문장 다듬기·표현 바꾸기·줄 추가/삭제·뜻 해석. 애매하면 원문 그대로 읽는다. 본문 표시는 어떤 경우에도 원문이다.
 * - 글 따라 표시(도반·길벗 공통 필수): 낭독이든 노래든 글 있는 곡을 만들 때는 소리에 맞춰 줄마다 시작 초를 재어 cues:[[초,"줄"],...] 시간표를 곡과 함께 등록한다. 노래는 완성 음원을 분석해 가사 줄 시작을 맞춘다. cues 없는 곡은 상세에서 따라 표시가 안 되므로 빠뜨리지 않는다.
 * - track 키: id, title, author(가림/익명), mood(5종), lyrics(원문 그대로), instrumental, src, date, duration(초), likes, hidden, source(user|doban|gilbeot), reqId(신청곡만), kind(narration|song, 신청곡은 신청 종류 그대로 — 상세 글 이름표 구분용), cues([[시작초,"줄"],...] 소리 따라 글 표시 시간표 — 글 있는 곡은 제작 때 반드시 함께 넣음)
 * - 곡 정리: source==='doban'||'gilbeot' → hidden:true 숨기기(파일 보존) / source==='user' → 목록 제거 + 파일 정리
 * - 고정 원칙: 만들어주기 전용(업로드 추가 금지, 종류 셀렉트바·보컬 라디오는 신청 폼 고정) · [제목][법명/이름] 한 행 + ctx.mask 가림 · 임시 배너 유지 · 탭 이동 후 재생 유지 & 라디오 자동 정지
 * - 배포: voice.js 수정 시에만 index.html PAGE_VERS.voice와 머리말 버전 동시 +1 (#siteVer 수동 수정 금지) · python3 check_site.py 통과 필수 · 다른 분리 페이지 및 firestore.rules 임의 수정 금지
 *
 * [음성공양 분업 — "음성공양 해"]
 * 1) 신청 읽기(로그인·?lotus 불필요): GET https://firestore.googleapis.com/v1/projects/shimteo-mind/databases/(default)/documents/voice_requests
 *    → documents[] 의 name 마지막 조각이 docId. fields: title·author·mood·lyrics·kind·vocal(stringValue), instrumental(booleanValue), status, createdAt(timestampValue).
 *    kind: 'narration'(1. 입력하신 글로 낭독) | 'song'(2. 입력하신 글로 노래), vocal: 'female'(여성) | 'male'(남성) | 'duet'(혼성). 종류는 앞으로 추가될 수 있음.
 * 2) 이미 만든 신청은 제외: voice-data.json tracks[].reqId 와 같은 docId.
 * 3) 담당 필터(필수): 길벗은 kind == 'narration' 건만 처리한다(vocal 목소리로 낭독+반주). 글이 비어 있는 신청은 받지 않는다(멜로디 연주곡 지원 없음).
 *    그 밖(kind == 'song' 등 나머지)은 도반 담당이므로 절대 건드리지 말고 건너뛴다. kind 없는 옛 신청도 도반 담당으로 본다.
 * 4) 제작·등록: mood 에 맞춰 60~120초, m4a 96kbps · 5MB 이하 → audio/voice/{YYYY-MM-DD}-{slug}.m4a
 *    voice-data.json: tracks 에 한 곡 추가(rev +1, id 새로, source:'gilbeot', hidden:false, likes:0, "reqId":"<docId>", kind:'narration' 포함) · updated 오늘 날짜
 *    글 따라 표시 필수: 낭독 문장마다 시작 초를 재어 cues:[[초,"줄"],...] 시간표를 곡과 함께 등록한다(상세에서 지금 읽는 줄이 진하게 표시됨).
 * 5) python3 check_site.py → SITE_CHECK_PASS 확인 → voice-data.json·audio/voice/ 만 commit & push (origin main).
 * 6) Firestore 삭제 불필요: 화면이 reqId 로 자동 완료 처리하므로 그대로 두면 대기 목록에서 사라짐.
 * 7) 이 작업 중 voice.js·index.html·#siteVer·voice_likes·voice_requests create/update/delete 규칙·다른 모듈은 건드리지 않음.
 *
 * [노래 cues 싱크 — 도반 담당, 핑퐁 금지]
 * 원칙: 노래를 만든 쪽이 cues까지 완성해 음원과 같은 커밋으로 한 번에 올린다. 싱크만 따로 넘기지 않는다.
 * 다시 만들면 시간·사용량이 누적되므로, 처음 만들 때 맞추기 쉽게 만드는 것이 핵심이다.
 * 1) 구조: 가사는 한 번만 부르게 한다(반복하면 cues도 반복만큼 늘고 싱크가 흐려짐). 줄마다 짧은 쉼을 두어 경계를 분명히 하고, 곡은 60~90초로 짧게 유지한다.
 * 2) 측정: 둥글게 잡은 정수 초(예: 14·22·28)는 금지 — 실제 노래와 어긋난다. 강제 정렬(forced alignment, Whisper 단어 타임스탬프 등)로 단어별 시작 시간을 뽑거나,
 *    파형에서 보컬 시작 지점을 읽는다(보컬은 좌우 중앙에 있으니 중앙 채널만 분리하면 반주와 구분이 쉽다).
 *    각 줄 첫 단어의 첫 소리가 cues 시작 초이며 소수점 둘째 자리까지 적는다(예: 13.72).
 *    상세 형광펜 앞당김(0.5초)·목록/미니 앞당김(0.6초)은 낭독(kind:narration)에만 적용된다. 노래(kind:song)는 앞당김이 없으니 도반이 cues를 실제 소리에 직접 맞춘다.
 *    가사 흐름도 분리: setFlowNarration(길벗 낭독 전용, 글자 수 속도·멈춤 구간) / setFlowSong(도반 노래 전용, cues 구간 전체 흐름·멈춤 없음). 서로의 본을 고칠 때 상대 본은 건드리지 않는다.
 * 3) 검증: 올리기 전 처음·중간·마지막 줄 세 곳을 직접 재생해 형광펜이 소리와 함께 넘어가는지 확인한다.
 *    한 줄이라도 1초 이상 어긋나면 다시 잰다. 음원을 다시 만들 필요는 없고 cues 숫자만 고친다.
 * 4) 등록: cues 없는 노래는 미완성이다. voice-data.json rev +1, kind:'song', source:'doban', reqId 포함, m4a 96kbps · 5MB 이하.
 * 5) 기존 곡 cues가 어긋나면 음원은 다시 만들지 말고 cues만 다시 재어 rev를 올려 반영한다. 반복 구간이 있으면 cues에 반복 줄을 추가한다.
 * 6) cues 형식은 [[초,"줄"],...] 배열만 허용한다. {t,text}·{time,text} 객체로 등록하면 플레이어가 읽지 못해 싱크가 깨진다(2026-12-29 gem21~25 사고). 등록 전 형식과 실측 시간을 반드시 확인한다.
 * 7) 네비게이션 로직은 연꽃님 지시 없이 수정 금지. 아래 playTable 주석이 기준이다.
 * 8) 상세 가사는 원문 줄만 보여준다. 반복 cues를 가사 아래에 덧붙이면 사용자 글을 무단 변경한 것이 된다. 반복 구간에서는 형광펜이 원문 해당 줄로 되돌아 올라간다(도돌이표).
 */
const VC_CSS = `  .vc-wrap{display:grid;gap:14px;margin-top:4px;min-width:0;max-width:100%}
  .vc-wrap>*{min-width:0;max-width:100%}
  .vc-banner{margin:0;padding:9px 13px;border-radius:12px;border:1px solid var(--line-soft);background:var(--card-2);color:var(--ink-soft);font-size:12.5px;text-align:center;line-height:1.5}
  .vc-mine{margin-top:12px;padding:10px 12px;border-radius:14px;border:1px solid var(--line-soft);background:var(--card-2)}
  .vc-mine-h{margin-bottom:6px;font-family:var(--serif);font-size:12.5px;color:var(--ink-soft)}
  .vc-mine-list{display:grid;gap:5px}
  .vc-mine-item{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--ink-soft)}
  .vc-mine-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vc-wait{flex:none;padding:1px 8px;border-radius:999px;background:var(--gold-soft);color:#8C6A2C;font-size:11px;white-space:nowrap}
  html[data-theme="dark"] .vc-wait{color:var(--gold)}
  .vc-mine-acts{flex:none;display:inline-flex;align-items:center;gap:4px}
  .vc-mine-btn{padding:2px 7px;border-radius:8px;border:1px solid var(--line-soft);background:transparent;color:var(--ink-soft);font-size:11px;line-height:1.4;cursor:pointer;white-space:nowrap}
  .vc-mine-btn.del{color:#B34034;border-color:rgba(179,64,52,.32)}
  .vc-mine-btn.del-yes{color:#fff;background:#B34034;border-color:#B34034}
  .vc-mine-btn:disabled{opacity:.55;cursor:default}
  .vc-head,.vc-card{padding:18px 16px 16px;border-radius:var(--radius);border:1px solid var(--line-soft);background:linear-gradient(180deg,var(--card),var(--card-2));box-shadow:var(--shadow)}
  html[data-theme="dark"] .vc-head,html[data-theme="dark"] .vc-card{background:linear-gradient(180deg,#201d17,#191712)}
  .vc-card{padding:16px 14px 15px}
  .vc-eyebrow{display:inline-flex;align-items:center;gap:6px;font-family:var(--serif);font-size:12px;letter-spacing:.06em;color:var(--sage)}
  .vc-eyebrow svg{width:16px;height:16px}
  .vc-title{margin:5px 0 3px;font-family:var(--serif);font-size:21px;font-weight:700;letter-spacing:.01em;color:var(--ink)}
  .vc-sub{margin:0;font-size:13px;color:var(--ink-soft);line-height:1.65}
  .vc-now{margin-top:10px;padding-top:9px;border-top:1px solid var(--line-soft)}
  .vc-now-row{display:flex;align-items:center;gap:8px;min-width:0}
  .vc-now .vc-wave{display:inline-flex;flex:none}
  .vc-now.paused .vc-wave i{animation-play-state:paused}
  .vc-now-t{cursor:pointer;flex:1;min-width:0;font-family:var(--serif);font-size:15px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden}
  .vc-now-t-in{display:inline-block;white-space:nowrap}
  .vc-now-t.marquee .vc-now-t-in{animation:vcTitleFlow 7s linear infinite}
  .vc-pn{display:flex;flex-direction:column;align-items:flex-end;gap:1px;flex:none;max-width:42%}
  .vc-next{max-width:100%;text-align:right;padding:2px 4px;border:0;background:none;font-family:var(--sans);font-size:11.5px;color:var(--ink-faint);opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
  .vc-cta-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:13px}
  .vc-pick{position:relative;overflow:hidden;display:flex;align-items:center;gap:12px;margin-top:12px;padding:13px 14px 13px 16px;border-radius:14px;border:1px solid rgba(182,138,62,.34);background:linear-gradient(135deg,rgba(255,250,240,.92),rgba(246,238,223,.86));box-shadow:0 2px 10px rgba(72,56,34,.06);cursor:pointer;transition:transform .16s ease,border-color .16s ease}
  .vc-pick::before{content:'';position:absolute;inset:0;background-image:var(--vc-pick-bg,none);background-size:cover;background-position:right center;opacity:.34;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.08) 28%,rgba(0,0,0,1) 76%);mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.08) 28%,rgba(0,0,0,1) 76%)}
  .vc-pick::after{content:'';position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:99px;background:linear-gradient(180deg,#C99C4B,#9E7430);opacity:.9}
  .vc-pick:active{transform:scale(.99)}
  html[data-theme="dark"] .vc-pick{border-color:rgba(205,168,100,.34);background:linear-gradient(135deg,rgba(44,37,29,.92),rgba(34,29,23,.9));box-shadow:0 2px 12px rgba(0,0,0,.22)}
  html[data-theme="dark"] .vc-pick::before{opacity:.24}
  .vc-pick-body{position:relative;z-index:1;min-width:0;flex:1}
  .vc-pick-eye{font-size:11px;font-weight:700;letter-spacing:.04em;color:#9A7029;margin-bottom:3px}
  html[data-theme="dark"] .vc-pick-eye{color:#D8B36C}
  .vc-pick-title{font-family:var(--serif,Georgia,serif);font-size:15px;font-weight:700;color:var(--ink);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .vc-pick-why{margin-top:4px;font-size:12.5px;line-height:1.4;color:var(--ink-soft);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .vc-pick-btn{position:relative;z-index:1;overflow:hidden;flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;padding:8px 13px;border-radius:999px;border:1px solid rgba(182,138,62,.45);background:rgba(182,138,62,.14);color:var(--ink);font-family:var(--sans);font-size:12.5px;font-weight:700;white-space:nowrap;cursor:pointer;transition:border-color .16s ease,color .16s ease}
  .vc-pick-btn svg{width:13px;height:13px;flex:0 0 auto}
  .vc-pick-btn.on{background:linear-gradient(90deg,#B68A3E var(--pick-p,0%),rgba(182,138,62,.34) var(--pick-p,0%));border-color:#B68A3E;color:#2E2212;text-shadow:0 0 6px rgba(255,250,240,.5)}
  html[data-theme="dark"] .vc-pick-btn{background:rgba(214,175,102,.18);border-color:rgba(214,175,102,.46);color:#F6EFE2}
  html[data-theme="dark"] .vc-pick-btn.on{background:linear-gradient(90deg,#C89A4B var(--pick-p,0%),rgba(200,154,75,.28) var(--pick-p,0%));border-color:#C89A4B;color:#FFF8EC;text-shadow:0 1px 3px rgba(0,0,0,.45)}
  .vc-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:9px 16px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink-soft);font-family:var(--sans);font-size:13.5px;font-weight:600;line-height:1.3;cursor:pointer}
  .vc-btn svg{width:16px;height:16px;flex:none}
  .vc-btn.pri{background:linear-gradient(180deg,var(--sage),#405B47);border-color:transparent;color:#fff;box-shadow:0 10px 24px -14px rgba(76,107,83,.9)}
  html[data-theme="dark"] .vc-btn.pri{background:linear-gradient(180deg,#7FA287,#5E7F66);color:#10130F}
  .vc-btn.sm{min-height:34px;padding:5px 11px;font-size:12.5px;font-weight:500}
  .vc-btn[disabled]{opacity:.55;cursor:default}
  .vc-head{position:relative}
  .vc-random{position:absolute;top:16px;right:16px;width:64px;height:64px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:14px;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
  .vc-random.on{border:3px solid transparent;background:linear-gradient(var(--card),var(--card)) padding-box,conic-gradient(#C89A4B var(--rand-p,0%),rgba(182,138,62,.24) 0) border-box}
  html[data-theme="dark"] .vc-random.on{background:linear-gradient(var(--card),var(--card)) padding-box,conic-gradient(#D8B36C var(--rand-p,0%),rgba(216,179,108,.22) 0) border-box}
  .vc-random svg{width:22px;height:22px;transition:opacity .6s ease,transform .6s ease}
  .vc-random .vc-r-txt{font-size:12px;line-height:1.25;letter-spacing:-.02em;transition:opacity .6s ease,transform .6s ease}
  .vc-random.phase-txt svg{opacity:0;transform:translateY(26px) scale(.7);position:absolute}
  .vc-random.phase-play .vc-r-txt{opacity:0;transform:translateY(-26px);position:absolute}
  .vc-random:active{transform:scale(.96)}
  .vc-head-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .vc-sort{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink-soft);font-family:var(--sans);font-size:12.5px;font-weight:600;cursor:pointer;flex:none}
  .vc-sort svg{width:15px;height:15px;flex:none}
  .vc-list{display:grid;gap:18px;min-width:0;max-width:100%}
  .vc-shelf{min-width:0;max-width:100%}
  .vc-shelf-h{display:flex;align-items:center;gap:7px;margin:0 2px 8px;font-family:var(--serif);font-size:16px;font-weight:700;color:var(--ink)}
  .vc-shelf-h span{font-family:var(--sans);font-size:11.5px;font-weight:500;color:var(--ink-faint)}
  .vc-rail{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:none;padding:2px 2px 8px;scrollbar-width:none;min-width:0;max-width:100%;box-sizing:border-box}
  .vc-rail.vc-gliding{scroll-snap-type:none}
  .vc-shelf-all{margin-left:auto;padding:4px 9px;border-radius:999px;border:1px solid var(--line);background:var(--card);font-family:var(--sans);font-size:11px;font-weight:600;color:var(--ink-soft);white-space:nowrap;cursor:pointer;line-height:1.2;transition:border-color .16s ease,color .16s ease}
  .vc-shelf-all.on{border-color:#B68A3E;color:#2E2212;background:linear-gradient(90deg,rgba(182,138,62,.52) var(--shelf-p,0%),rgba(182,138,62,.14) var(--shelf-p,0%))}
  html[data-theme="dark"] .vc-shelf-all.on{border-color:#C89A4B;color:#FFF8EC;background:linear-gradient(90deg,rgba(200,154,75,.56) var(--shelf-p,0%),rgba(200,154,75,.16) var(--shelf-p,0%))}
  .vc-shelf-all:active{transform:scale(.97)}
  .vc-rail::-webkit-scrollbar{display:none}
  .vc-rail .vc-row{flex:0 0 min(62vw,182px);scroll-snap-align:start;box-sizing:border-box}
  .vc-wave{display:none;align-items:flex-end;gap:2px;height:11px}
  .vc-wave i{width:3px;border-radius:2px;background:var(--sage);animation:vcWave 1s ease-in-out infinite}
  .vc-wave i:nth-child(2){animation-delay:.18s}.vc-wave i:nth-child(3){animation-delay:.36s}
  @keyframes vcWave{0%,100%{height:4px}50%{height:11px}}
  .vc-row.playing .vc-wave{display:inline-flex}
  @media (prefers-reduced-motion:reduce){.vc-wave i{animation:none;height:9px}}
  .vc-sel-row{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(64px + env(safe-area-inset-bottom,0px));z-index:65;display:flex;gap:8px;align-items:center;max-width:calc(100vw - 24px)}
  #vcSelClear{position:relative;gap:0;box-shadow:0 10px 24px -12px rgba(0,0,0,.45);white-space:nowrap;overflow:hidden;transition:max-width .7s ease,padding .7s ease}
  #vcSelClear.shrunk{width:42px;height:42px;border-radius:50%;max-width:42px !important;padding-left:0;padding-right:0;text-align:center}
  #vcSelClear .vc-clear-x{display:inline-block;transition:opacity .35s ease}
  #vcSelClear.shrinking .vc-clear-x{opacity:0}
  #vcSelClear.shrunk .vc-clear-x{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);opacity:1;transition:opacity .3s ease .45s;line-height:1}
  #vcSelClear .vc-clear-txt{display:inline-block;max-width:160px;overflow:hidden;vertical-align:bottom;transition:opacity .55s ease,max-width .7s ease}
  #vcSelClear.shrunk .vc-clear-txt{opacity:0;max-width:0}
  #vcQueuePlay{box-shadow:0 10px 24px -12px rgba(0,0,0,.45);white-space:nowrap}
  .vc-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:24px 16px;border-radius:var(--radius);border:1px dashed var(--line);background:var(--card-2);color:var(--ink-soft);font-size:13.5px;line-height:1.8;text-align:center}
  .vc-empty svg{width:32px;height:32px;color:var(--sage);opacity:.85}
  .vc-empty p{margin:0}
  .vc-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:0 8px;padding:6px 9px;border-radius:14px;border:1px solid var(--line-soft);background:var(--card);box-shadow:var(--shadow)}
  .vc-row.on{border-color:rgba(76,107,83,.45);background:linear-gradient(180deg,var(--card),var(--sage-soft))}
  .vc-play{width:30px;height:30px;padding:0;border-radius:50%;border:1px solid var(--line);background:var(--card-2);color:var(--sage);display:grid;place-items:center;flex:none;cursor:pointer}
  .vc-play svg{width:14px;height:14px}
  .vc-row.on .vc-play{border:2.5px solid transparent;background:linear-gradient(var(--sage),var(--sage)) padding-box,conic-gradient(#C89A4B var(--ring-p,0%),rgba(182,138,62,.24) 0) border-box;color:#fff}
  html[data-theme="dark"] .vc-row.on .vc-play{background:linear-gradient(#7FA287,#7FA287) padding-box,conic-gradient(#D8B36C var(--ring-p,0%),rgba(216,179,108,.22) 0) border-box;color:#10130F}
  .vc-main{display:block;width:100%;min-width:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
  .vc-t{display:block;font-family:var(--serif);font-size:14.5px;font-weight:600;line-height:1.3;color:var(--ink);white-space:nowrap;overflow:hidden}
  .vc-t-in{display:inline-block;white-space:nowrap}
  .vc-t.marquee .vc-t-in{animation:vcTitleFlow 7s linear infinite}
  @keyframes vcTitleFlow{0%,18%{transform:translateX(0)}82%,100%{transform:translateX(var(--vc-flow-x,0))}}
  @media (prefers-reduced-motion:reduce){.vc-t.marquee .vc-t-in{animation:none}}
  .vc-m{display:flex;align-items:center;gap:5px;flex-wrap:nowrap;margin-top:1px;font-size:11px;color:var(--ink-faint);min-height:17px;overflow:hidden;white-space:nowrap}
  .vc-tag{padding:0 6px;border-radius:999px;background:var(--gold-soft);color:#8C6A2C;font-size:11px;white-space:nowrap}
  html[data-theme="dark"] .vc-tag{color:var(--gold)}
  .vc-bar-grid{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px}
  .vc-side{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:3px}
  .vc-dur{display:flex;align-items:center;gap:5px;margin-top:1px;font-size:11px;color:var(--ink-faint);min-height:15px}
  .vc-like-empty{flex:0 0 min(62vw,182px);display:grid;place-items:center;min-height:52px;padding:8px 10px;border-radius:14px;border:1px dashed var(--line);background:var(--card-2);color:var(--ink-soft);font-size:12.5px;text-align:center;box-sizing:border-box}
  .vc-sortbtn{margin-left:2px;min-height:24px;padding:2px 9px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink-soft);font-family:var(--sans);font-size:11.5px;font-weight:600;cursor:pointer}
  .vc-more{width:100%;min-height:42px;border-radius:14px;border:1px solid var(--line);background:var(--card-2);color:var(--ink-soft);font-family:var(--sans);font-size:13.5px;font-weight:600;cursor:pointer}
  .vc-time{min-width:32px;text-align:center;font-family:var(--mono);font-size:11px;color:var(--ink-faint);letter-spacing:-.02em}
  .vc-seek{flex:1;min-width:0;height:18px;margin:0;accent-color:var(--sage);cursor:pointer}
  .vc-loop{width:32px;height:32px;padding:0;flex:none;border-radius:50%;border:1px solid var(--line-soft);background:transparent;color:var(--ink-faint);display:grid;place-items:center;cursor:pointer}
  .vc-loop svg{width:16px;height:16px}
  .vc-loop[aria-pressed="true"]{color:var(--sage);border-color:rgba(76,107,83,.45);background:var(--sage-soft)}
  .vc-check{width:20px;height:20px;padding:0;flex:none;border-radius:50%;border:2px solid var(--ink-soft);background:transparent;color:var(--ink-soft);display:grid;place-items:center;cursor:pointer}
  .vc-check svg{width:11px;height:11px}
  .vc-check[aria-pressed="true"]{background:var(--sage);border-color:transparent;color:#fff}
  html[data-theme="dark"] .vc-check[aria-pressed="true"]{background:#7FA287;color:#10130F}
  .vc-row.sel{border-color:rgba(76,107,83,.45)}
  .vc-like{display:inline-flex;align-items:center;gap:2px;min-height:20px;padding:1px 6px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink-soft);font-family:var(--sans);font-size:11px;font-weight:600;line-height:1;cursor:pointer;align-self:center;touch-action:manipulation}
  .vc-like svg{width:11px;height:11px;flex:none}
  .vc-like[aria-pressed="true"]{border-color:#d98a9e;background:#fbeef1;color:#b23a5e}
  .vc-like[aria-pressed="true"] svg path{fill:#d94f70;stroke:#d94f70}
  html[data-theme="dark"] .vc-like[aria-pressed="true"]{background:rgba(217,79,112,.16);border-color:rgba(217,138,158,.55);color:#F2A9BC}
  .vc-dtrow{display:flex;align-items:flex-start;gap:10px}
  .vc-dtrow .vc-dtitle{flex:1;min-width:0}
  .vc-dtrow .vc-like{margin-top:8px;flex:none}
  .vc-rtitle{margin:12px 0 2px;font-family:var(--serif);font-size:18px;font-weight:700;color:var(--ink)}
  .vc-lbl{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin:12px 0 5px;font-size:13px;font-weight:600;color:var(--ink)}
  .vc-lbl span{font-weight:400;font-size:11.5px;color:var(--ink-faint)}
  .vc-in{display:block;width:100%;padding:11px 13px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:var(--sans);font-size:14.5px;line-height:1.6;outline:none}
  .vc-in:focus{border-color:var(--sage);box-shadow:0 0 0 3px var(--sage-soft)}
  .vc-in::placeholder{color:var(--ink-faint);opacity:.85}
  .vc-ta{min-height:132px;resize:vertical;font-family:var(--serif);font-size:15px;line-height:1.95}
  .vc-in-sm{padding:8px 10px;font-size:13px;border-radius:10px}
  .vc-wrap [hidden]{display:none!important}
  .vc-row2{display:flex;gap:8px;flex-wrap:nowrap;align-items:flex-end}
  .vc-row2>div{min-width:0}
  .vc-f1{flex:1.5}
  .vc-f2{flex:1}
  .vc-sel{appearance:none;-webkit-appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--ink-soft) 50%),linear-gradient(135deg,var(--ink-soft) 50%,transparent 50%);background-position:calc(100% - 18px) 55%,calc(100% - 12px) 55%;background-size:6px 6px;background-repeat:no-repeat;padding-right:34px;cursor:pointer}
  .vc-radios{display:flex;gap:8px;flex-wrap:wrap}
  .vc-radio{display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border-radius:999px;border:1px solid var(--line);background:var(--card-2);color:var(--ink-soft);font-size:13px;cursor:pointer}
  .vc-radio input{width:16px;height:16px;margin:0;accent-color:var(--sage);cursor:pointer}
  .vc-radio:has(input:checked){background:var(--sage-soft);border-color:rgba(76,107,83,.45);color:var(--sage);font-weight:600}
  .vc-count{margin:5px 2px 12px;text-align:right;font-family:var(--mono);font-size:11px;color:var(--ink-faint)}
  .vc-msg{margin:0 0 10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(200,155,75,.45);background:var(--gold-soft);color:#7A5A1E;font-size:12.5px;line-height:1.65}
  html[data-theme="dark"] .vc-msg{color:var(--gold)}
  .vc-msg[hidden]{display:none}
  .vc-submit{width:100%}
  .vc-note{margin:11px 0 0;font-size:11.5px;line-height:1.7;color:var(--ink-faint)}
  .vc-confirm-bg{position:fixed;inset:0;z-index:1250;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(20,18,14,.52)}
  .vc-confirm-bg[hidden]{display:none}
  .vc-confirm{width:100%;max-width:360px;max-height:82vh;overflow:auto;padding:22px 20px 18px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--ink);box-shadow:0 16px 40px rgba(0,0,0,.24)}
  .vc-confirm h3{margin:0 0 8px;font-family:var(--serif);font-size:16.5px;line-height:1.5;text-align:center}
  .vc-confirm p{margin:0 0 12px;font-size:13px;line-height:1.7;color:var(--ink-soft);text-align:center}
  .vc-confirm-body{margin:0 0 16px;padding:12px 14px;border-radius:12px;background:var(--card-2);font-size:14px;line-height:1.8;white-space:pre-wrap;word-break:break-word}
  .vc-confirm-acts{display:flex;justify-content:center;gap:10px}
  .vc-confirm-acts .vc-btn{min-width:96px}
  .vc-chips{display:flex;flex-wrap:wrap;gap:6px}
  .vc-chip{padding:7px 12px;border-radius:999px;border:1px solid var(--line);background:var(--card-2);color:var(--ink-soft);font-family:var(--sans);font-size:12.5px;cursor:pointer}
  .vc-chip[aria-pressed="true"]{background:var(--sage-soft);border-color:rgba(76,107,83,.45);color:var(--sage);font-weight:600}
  html[data-theme="dark"] .vc-chip[aria-pressed="true"]{color:#B7D4BC;border-color:rgba(147,179,152,.5)}
  .vc-detail{display:grid;gap:12px}
  .vc-dnav{display:flex;align-items:center;gap:8px}
  .vc-dnav-pn{display:flex;align-items:center;gap:6px;margin-left:auto}
  .vc-dnav .vc-btn[disabled]{opacity:.38;pointer-events:none}
  .vc-dhead{padding:16px 14px 14px;border-radius:var(--radius);border:1px solid var(--line-soft);background:var(--card);box-shadow:var(--shadow)}
  .vc-dtitle{margin:6px 0 4px;font-family:var(--serif);font-size:20px;font-weight:700;line-height:1.4;color:var(--ink);word-break:break-word}
  .vc-dmeta{font-size:12px;color:var(--ink-faint)}
  .vc-lyric-card{padding:18px 16px;border-radius:18px;border:1px solid var(--line-soft);background:linear-gradient(180deg,#FCF8EF,#F6EFE0);box-shadow:var(--shadow)}
  html[data-theme="dark"] .vc-lyric-card{background:linear-gradient(180deg,#23201A,#1B1813);border-color:var(--line)}
  .vc-coach-tip{position:fixed;z-index:9680;padding:4px 8px;border-radius:8px;background:rgba(36,31,24,.92);color:#FFF8EC;border:1px solid #C69A4B;font-size:11.5px;font-weight:700;line-height:1.2;white-space:nowrap;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.28);transform:translate(-50%,-100%);opacity:0;transition:opacity .28s ease}
  .vc-coach-tip.on{opacity:1}
  .vc-coach-tip::after{content:'';position:absolute;left:50%;top:100%;transform:translateX(-50%);border:4px solid transparent;border-top-color:#C69A4B}
  .vc-btn-pop{position:fixed;z-index:9700;padding:8px 15px;border-radius:14px;background:rgba(28,25,21,.95);color:#F7F1E5;border:1.5px solid #B68A3E;font-family:var(--serif,serif);font-size:15px;font-weight:700;letter-spacing:.01em;white-space:nowrap;pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,.38);transform:translate(-50%,-100%) scale(.92);opacity:0;transition:opacity .16s ease,transform .18s cubic-bezier(.2,1.25,.35,1)}
  .vc-btn-pop.on{opacity:1;transform:translate(-50%,-100%) scale(1)}
  html:not([data-theme="dark"]) .vc-btn-pop{background:rgba(42,36,28,.94);color:#FFF9EE;border-color:#C69A4B}
  .vc-lyric-card{position:relative;overflow:hidden}
    html:not([data-theme="dark"]) .vc-lyric{color:#18140F;font-weight:500;text-shadow:0 0 7px rgba(252,248,239,.96),0 0 14px rgba(252,248,239,.88),0 1px 2px rgba(252,248,239,.92)}
  html:not([data-theme="dark"]) .vc-lyric.sync .vc-cue{opacity:.78;color:#211B13}
  html:not([data-theme="dark"]) .vc-lyric.sync .vc-cue.done{opacity:.86;color:#261F17}
  html:not([data-theme="dark"]) .vc-lyric.sync .vc-cue.on{opacity:1;color:#0C0906;font-weight:700}
  html[data-theme="dark"] .vc-lyric{text-shadow:0 1px 5px rgba(14,12,9,.94),0 0 12px rgba(14,12,9,.82)}
  .vc-lyric-card::before{content:'';position:absolute;inset:0;background-image:var(--vc-bg,none);background-size:cover;background-position:right center;background-repeat:no-repeat;opacity:.66;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.08) 18%,rgba(0,0,0,.45) 42%,rgba(0,0,0,1) 70%);mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.08) 18%,rgba(0,0,0,.45) 42%,rgba(0,0,0,1) 70%)}
  html[data-theme="dark"] .vc-lyric-card::before{opacity:.48;filter:brightness(.86) saturate(.94)}
  .vc-lyric-card>*{position:relative;z-index:1}
  .vc-share{display:inline-flex;align-items:center;gap:5px;margin-top:14px;padding:4px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card-2);color:var(--ink-soft);font-family:var(--sans);font-size:12.5px;font-weight:600;line-height:1.4;white-space:nowrap;cursor:pointer;transition:.18s ease}
  .vc-share:hover{border-color:var(--sage);color:var(--sage);background:var(--sage-soft)}
  .vc-share svg{width:14px;height:14px;flex:0 0 auto}
  .vc-mix{margin-left:6px}
  .vc-mix-layer{position:fixed;inset:auto 12px 84px 12px;z-index:90;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;box-shadow:0 12px 32px rgba(0,0,0,.18)}
  .vc-mix-row{display:flex;align-items:center;gap:8px;padding:9px 4px;border-bottom:1px solid var(--line);touch-action:none}
  .vc-mix-row span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vc-mix-foot{display:flex;gap:8px;margin-top:12px}
  .vc-mix-foot button{flex:1;padding:10px;border-radius:999px;border:1px solid var(--line);background:var(--card-2);color:var(--ink);font-weight:700}
  .vc-lyric-lbl{margin:14px 0 10px;font-family:var(--serif);font-size:11.5px;letter-spacing:.08em;color:var(--gold)}
  .vc-lyric{margin:0;font-family:var(--serif);font-size:15.5px;line-height:2.05;color:var(--ink);white-space:pre-wrap;word-break:break-word}
  .vc-lyric.is-none{font-size:13.5px;color:var(--ink-soft)}
  .vc-flow{display:inline-block;white-space:nowrap;will-change:transform}
  @media (prefers-reduced-motion:reduce){.vc-flow{transform:none!important}}
  .vc-cue-inline{display:inline !important}
  .vc-cue{display:block;width:fit-content;max-width:calc(100% + 12px);padding:1px 6px;margin:0 -6px;border-radius:6px;transition:opacity .35s,background-color .35s,background-size .4s ease;background-image:linear-gradient(transparent 55%,rgba(232,197,110,.55) 55%);background-repeat:no-repeat;background-position:0 0;background-size:0% 100%}
  .vc-lyric.sync .vc-cue{opacity:.42}
  .vc-cue.done{opacity:.72}
  .vc-cue.on{opacity:1;font-weight:700;background-size:100% 100%;text-decoration:underline;text-decoration-color:#C49A3F;text-decoration-thickness:2px;text-underline-offset:5px}
  html[data-theme="dark"] .vc-cue{background-image:linear-gradient(transparent 55%,rgba(212,175,55,.38) 55%)}
  html[data-theme="dark"] .vc-cue.on{text-decoration-color:#D4AF37}
  .vc-player{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:2px 12px;padding:12px 14px;border-radius:16px;border:1px solid var(--line-soft);background:var(--card);box-shadow:var(--shadow)}
  .vc-player .vc-play{width:42px;height:42px}
  .vc-player .vc-play svg{width:18px;height:18px}
  .vc-player .vc-bar-grid{grid-column:auto;min-width:0;margin-top:0}
  .vc-done{text-align:center}
  .vc-done-ico{display:inline-flex;color:var(--sage)}
  .vc-done-ico svg{width:42px;height:42px}
  .vc-done h3{margin:6px 0 6px;font-family:var(--serif);font-size:17px;color:var(--ink)}
  .vc-done p{margin:0;font-size:13px;line-height:1.75;color:var(--ink-soft)}
  .vc-adm{padding:10px 12px;border-radius:14px;border:1px dashed var(--line);background:var(--card-2);font-size:12.5px;color:var(--ink-soft)}
  .vc-adm summary{display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;color:var(--ink-soft);list-style:none}
  .vc-adm summary::-webkit-details-marker{display:none}
  .vc-adm summary svg{width:15px;height:15px;color:var(--sage)}
  .vc-adm summary span{font-weight:400;font-size:11px;color:var(--ink-faint)}
  .vc-adm-b{display:grid;gap:6px;margin-top:10px}
  .vc-adm-acts{display:flex;flex-wrap:wrap;gap:6px}
  .vc-adm-pend{display:grid;gap:6px;font-size:12px;line-height:1.6;color:var(--ink-faint)}
  .vc-pend{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:10px;border:1px solid var(--line-soft);background:var(--card)}
  .vc-pend-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-soft)}
  .vc-adm-note{margin:2px 0 0;font-size:11px;color:var(--ink-faint)}
  /* ---------- 맨 하단 미니 플레이어 (재생 중 다른 탭에 있을 때만, body 에 붙어 탭을 따라다님) ---------- */
  .vc-mini{position:fixed;left:50%;bottom:0;transform:translateX(-50%);opacity:1;transition:opacity .32s ease;width:min(100%,520px);z-index:93;display:block;padding:0 0 env(safe-area-inset-bottom,0px);border:1px solid var(--line);border-bottom:0;border-radius:16px 16px 0 0;background:linear-gradient(180deg,var(--card),var(--card-2));box-shadow:0 -10px 28px -18px rgba(36,33,29,.5);color:var(--ink);font-family:var(--sans);forced-color-adjust:none;-webkit-print-color-adjust:exact}
  .vc-mini.leaving{opacity:0}
  .vc-mini-pause-wrap{position:relative;flex:none;display:grid;place-items:center}
  .vc-mini-arrow{position:absolute;bottom:100%;left:50%;width:20px;height:20px;margin-bottom:2px;color:var(--gold);pointer-events:none;animation:vcArrowBounce 1s ease-in-out 3,vcArrowGone .3s ease 3s forwards}
  .vc-mini-arrow svg{width:20px;height:20px;display:block}
  @keyframes vcArrowBounce{0%,100%{transform:translate(-50%,0);opacity:1}50%{transform:translate(-50%,-6px);opacity:1}}
  @keyframes vcArrowGone{from{transform:translate(-50%,0);opacity:1}to{transform:translate(-50%,8px);opacity:0}}
  @media (prefers-reduced-motion:reduce){.vc-mini-arrow{animation:none}}
  html[data-theme="dark"] .vc-mini{background:linear-gradient(180deg,#221F18,#1A1712);border-color:var(--line);box-shadow:0 -10px 28px -16px rgba(0,0,0,.8)}
  .vc-mini[hidden]{display:none!important}
  .vc-mini-row{display:flex;align-items:center;gap:3px;max-width:520px;margin:0 auto;padding:4px 6px 4px 10px;min-height:46px}
  .vc-mini-main{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:8px;min-height:38px;padding:2px 4px 2px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
  .vc-mini-ico{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--sage-soft);color:var(--sage)}
  .vc-mini-ico svg{width:15px;height:15px}
  .vc-mini-t{flex:1;min-width:0;overflow:hidden;white-space:nowrap;font-family:var(--serif);font-size:14px;font-weight:600;line-height:1.35;letter-spacing:.01em;color:var(--ink)}
  .vc-mini-pick{position:fixed;left:12px;right:12px;bottom:84px;z-index:10050;max-width:440px;margin:0 auto;padding:12px 8px 8px;border-radius:16px;border:1.5px solid #B68A3E;background:rgba(28,25,21,.96);color:#F7F1E5;box-shadow:0 14px 34px rgba(0,0,0,.38);overflow:visible}
  html:not([data-theme="dark"]) .vc-mini-pick{background:rgba(255,250,240,.98);color:#2b231c;border-color:#C69A4B}
  .vc-mini-pick[hidden]{display:none}
  .vc-mini-pick-tag{position:absolute;top:-9px;left:16px;padding:0 7px;border-radius:999px;background:rgba(28,25,21,.98);color:#d89b38;font-size:10.5px;font-weight:800;letter-spacing:.12em;line-height:16px;pointer-events:none}
  html:not([data-theme="dark"]) .vc-mini-pick-tag{background:rgba(255,250,240,1);color:#a07020}
  .vc-mini-pick-list{max-height:44vh;overflow-y:auto;display:flex;flex-direction:column;gap:4px}
  .vc-mini-pick button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:11px;background:transparent;color:inherit;font-size:14.5px;font-weight:600;cursor:pointer}
  .vc-mini-pick button.on{background:rgba(216,155,56,.22);color:#d89b38}
  .vc-mini-pick-row{display:flex;align-items:center;gap:2px}
  .vc-mini-pick-row>button:first-child{flex:1 1 auto;min-width:0}
  .vc-mini-pick .vc-mini-x{flex:none;width:36px;justify-content:center;padding:10px 0;opacity:.65;font-size:15px}
  .vc-mini-btn{flex:none;width:36px;height:36px;padding:0;border-radius:50%;border:1px solid transparent;background:transparent;color:var(--ink-soft);display:grid;place-items:center;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
  .vc-mini-btn svg{width:17px;height:17px}
  .vc-mini-btn:active{background:var(--card-2)}
  .vc-mini-btn.vc-mini-pause{color:var(--sage);border-color:var(--line-soft);background:var(--card-2)}
  .vc-mini-btn[aria-pressed="true"]{color:#8C6A2C;background:var(--gold-soft);border-color:rgba(200,155,75,.45)}
  html[data-theme="dark"] .vc-mini-btn[aria-pressed="true"]{color:var(--gold);border-color:rgba(217,183,111,.5)}
  .vc-snd{display:flex;justify-content:center;gap:28px;padding:14px 10px 10px;border-top:1px solid var(--line-soft)}
  .vc-snd[hidden]{display:none}
  .vc-snd-item{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:var(--ink-soft)}
  .vc-dial{width:84px;height:84px;border-radius:50%;border:2px solid var(--gold);background:radial-gradient(circle at 50% 42%,var(--card),var(--card-2));position:relative;touch-action:none;cursor:pointer}
  .vc-dial span{position:absolute;left:50%;top:7px;width:4px;height:20px;margin-left:-2px;border-radius:2px;background:var(--gold);transform-origin:2px 35px}
  #vcMiniVol{position:relative}
  .vc-mini-pause{position:relative}
  .vc-mini-pause.timer-on{box-shadow:inset 0 0 0 3px var(--gold)}
  #vcMiniVol.muted::before{content:'';position:absolute;left:6px;right:6px;top:50%;height:2px;background:#d33;transform:rotate(-35deg);z-index:1;pointer-events:none}
  .vc-dial b{position:absolute;inset:0;display:grid;place-items:center;font-size:20px;color:var(--ink)}
  .vc-snd-loop{width:84px;height:84px;border:1px solid var(--line-soft)}
  .vc-snd-loop svg{width:30px;height:30px}
  .vc-mini-prog{display:block;height:2px;background:var(--line-soft);overflow:hidden;pointer-events:none}
  .vc-mini-prog span{display:block;height:100%;width:0;background:var(--gold);border-radius:0 2px 2px 0;transition:width .25s linear}
  body.vc-mini-on .shell{padding-bottom:calc(72px + 52px + env(safe-area-inset-bottom,0px))}
  @media (max-width:345px){
    .vc-card,.vc-head{padding:15px 12px 13px}
    .vc-title{font-size:19px}
    .vc-dtitle{font-size:18px}
    .vc-lyric{font-size:14.5px}
    .vc-mini-row{padding:4px 4px 4px 8px;gap:1px}
    .vc-mini-btn{width:34px;height:34px}
    .vc-mini-t{font-size:13.5px}
  }`;
const VC_ICO = {
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.4v13.2L19 12z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="5" width="3.6" height="14" rx="1.3" fill="currentColor"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.3" fill="currentColor"/></svg>',
  loop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2.5 20.5 6 17 9.5"/><path d="M3.5 12V9.5A3.5 3.5 0 0 1 7 6h13.5"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20.5 12v2.5A3.5 3.5 0 0 1 17 18H3.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3l4 4L9 19l-5 1 1-5Z"/><path d="M14.5 5.5l4 4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h9"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16 9.5"/></svg>',
  like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.3 3.5 6.4 5.7 4.5 8.2 4.5c1.6 0 3 .8 3.8 2.1.8-1.3 2.2-2.1 3.8-2.1 2.5 0 4.7 1.9 4.7 4.8 0 3.9-3.5 7.2-8.5 11.2Z"/></svg>',
  checkMark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  sortNew: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v13"/><path d="m6.5 12.5 5.5 5.5 5.5-5.5"/><path d="M5 20.5h14"/></svg>',
  sortRand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h4l8 12h4"/><path d="m17 15 3 3-3 3"/><path d="M4 18h4l2.5-3.8"/><path d="M13.5 9.8 16 6h4"/><path d="m17 3 3 3-3 3"/></svg>',
  sortToday: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/></svg>',
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path class="vc-volwave" d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/><path class="vc-volwave" d="M17.8 7.2a7 7 0 0 1 0 9.6"/><path class="vc-volwave" d="M20.1 4.9a10.5 10.5 0 0 1 0 14.2"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/></svg>'
};
const VC_HTML = `
  <div class="vc-wrap">
    <div class="vc-head">
      <span class="vc-eyebrow">${VC_ICO.note} 음성공양 · 音聲供養</span><button type="button" class="vc-random phase-txt" id="vcRandom" aria-label="오늘의 마음 한 곡 재생"><span class="vc-r-txt">오늘의<br>마음</span><svg id="vcRandomIco" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.6 5.2v13.6L19.2 12z"/></svg></button>
      <h2 class="vc-title">새벽에 빚은 노래</h2>
      <p class="vc-sub">글로 올린 마음을 새벽에 노래로 빚어 함께 듣습니다</p>
      <div class="vc-now" id="vcNow" hidden>
        <div class="vc-now-row"><span class="vc-wave" aria-hidden="true"><i></i><i></i><i></i></span><span class="vc-now-t" id="vcNowT"><span class="vc-now-t-in" id="vcNowTIn"></span></span><span class="vc-pn"><button type="button" class="vc-next" id="vcPrev" hidden></button><button type="button" class="vc-next" id="vcNext" hidden></button></span></div>
      </div>
    </div>

    <div id="vcListWrap">
      <div class="vc-list" id="vcList"><div class="vc-empty">음성공양을 불러오는 중…</div></div>
      <div class="vc-mine" id="vcMine" hidden>
        <div class="vc-mine-h">나의 대기 중인 음성공양</div>
        <div class="vc-mine-list" id="vcMineList"></div>
      </div>
      <div id="vcPickSlot" hidden></div>
      <div class="vc-cta-row" style="justify-content:space-between">
        <span class="vc-sel-row"><button type="button" class="vc-btn" id="vcQueuePlay" hidden>선택곡 연속 듣기</button><button type="button" class="vc-btn" id="vcSelClear" hidden aria-label="선택곡 모두 해제"><span class="vc-clear-x">×</span><span class="vc-clear-txt"> 선택곡 모두 해제</span></button></span>
        <button type="button" class="vc-btn pri" id="vcOpenReq" style="margin-left:auto">${VC_ICO.pen} 음성공양 신청하기</button>
      </div>
    </div>

    <div id="vcDetail" hidden></div>

    <div id="vcReq" hidden>
      <div class="vc-card">
        <button type="button" class="vc-btn sm" id="vcReqBack">${VC_ICO.back} 목록</button>
        <h3 class="vc-rtitle">음성공양 신청</h3>
        <p class="vc-sub">마음을 글로 남기시면 새벽에 노래로 빚어 드려요.</p>
        <label class="vc-lbl" for="vcKind">종류</label>
        <select class="vc-in vc-sel" id="vcKind">
          <option value="narration" selected>1. 입력하신 글로 낭독</option>
          <option value="song">2. 입력하신 글로 노래</option>
        </select>
        <div class="vc-row2">
          <div class="vc-f1"><label class="vc-lbl" for="vcInTitle">제목</label><input class="vc-in" id="vcInTitle" type="text" maxlength="40" autocomplete="off" placeholder="예) 새벽의 고요"></div>
          <div class="vc-f2"><label class="vc-lbl" for="vcInAuthor">이름</label><input class="vc-in" id="vcInAuthor" type="text" maxlength="20" autocomplete="off" placeholder="법명/이름"></div>
        </div>
        <div class="vc-lbl" id="vcVocalLbl">보컬</div>
        <div class="vc-radios" role="radiogroup" aria-labelledby="vcVocalLbl">
          <label class="vc-radio"><input type="radio" name="vcVocal" value="female" checked> 여성</label>
          <label class="vc-radio"><input type="radio" name="vcVocal" value="male"> 남성</label>
          <label class="vc-radio"><input type="radio" name="vcVocal" value="duet"> 혼성</label>
        </div>
        <label class="vc-lbl" id="vcMoodLbl" for="vcMoods">분위기 <span>안 고르시면 글에 어울리게 빚어 드려요</span></label>
        <select class="vc-in" id="vcMoods" aria-labelledby="vcMoodLbl"></select>
        <textarea class="vc-in vc-ta" id="vcInLyrics" rows="6" maxlength="500" style="margin-top:12px" aria-label="글 적는 칸" placeholder="마음에 담긴 시나 기도문을 적어 주세요. 잔잔한 반주 위에 낭독으로 읽어 드립니다."></textarea>
        <div class="vc-count" id="vcCount">0 / 500자</div>
        <div class="vc-msg" id="vcReqMsg" role="status" aria-live="polite" hidden></div>
        <button type="button" class="vc-btn pri vc-submit" id="vcSubmit">신청하기</button>
        <p class="vc-note">글 500자 · 이름을 비워 두시면 익명으로 남고, 이름은 가려서 저장해요. 신청하신 글은 새벽에 노래로 빚어져 <b>음성공양</b> 목록에 올라갑니다.</p>
        <p class="vc-note">본인이 쓴 글이거나 사용 허락을 받은 글만 올려 주세요.</p>
        <p class="vc-note">신청은 한 분이 대기 중 최대 3건까지 올릴 수 있습니다. 사용자 신청은 하루 10건씩 차례로 빚어 드리며, 넘는 신청은 다음 날 차례로 넘어갑니다.</p>
        <p class="vc-note">마음쉼터의 뜻과 맞지 않는 글은 조용히 정리될 수 있습니다.</p>
      </div>
    </div>

    <div id="vcDone" hidden>
      <div class="vc-card vc-done">
        <span class="vc-done-ico">${VC_ICO.check}</span>
        <h3>마음을 올려 주셔서 고맙습니다</h3>
        <p id="vcDoneMsg">새벽에 조용히 노래로 빚어 <b>음성공양</b>에 한 곡으로 올려 드리겠습니다.</p>
        <div class="vc-cta-row" style="justify-content:center">
          <button type="button" class="vc-btn" id="vcDoneBack">목록으로 돌아가기</button>
        </div>
      </div>
    </div>

    <div id="vcAdmSlot"></div>
  </div>


  <div class="vc-confirm-bg" id="vcConfirmBg" hidden>
    <div class="vc-confirm" role="dialog" aria-modal="true" aria-labelledby="vcConfirmTitle">
      <h3 id="vcConfirmTitle">이렇게 신청할까요?</h3>
      <p>음원으로 빚어지기 전까지는 수정·삭제할 수 있어요.<br>오타가 없는지 한 번 더 살펴봐 주세요.</p>
      <div class="vc-confirm-body" id="vcConfirmBody"></div>
      <div class="vc-confirm-acts">
        <button type="button" class="vc-btn pri" id="vcConfirmYes">예</button>
        <button type="button" class="vc-btn" id="vcConfirmNo">아니오</button>
      </div>
    </div>
  </div>

  <audio id="vcAudio" preload="metadata" playsinline></audio>
`;
const VC_ADM_HTML = `
  <details class="vc-adm" id="vcAdm">
    <summary>${VC_ICO.pen} 간편 제작 <span>관리자</span></summary>
    <div class="vc-adm-b">
      <select class="vc-in vc-in-sm" id="vcAdKind" aria-label="종류">
        <option value="narration" selected>1. 입력하신 글로 낭독</option>
        <option value="song">2. 입력하신 글로 노래</option>
      </select>
      <input class="vc-in vc-in-sm" id="vcAdTitle" type="text" maxlength="40" placeholder="제목" aria-label="제목">
      <div class="vc-radios" role="radiogroup" aria-label="보컬" style="margin:2px 0">
        <label class="vc-radio"><input type="radio" name="vcAdVocal" value="female" checked> 여성</label>
        <label class="vc-radio"><input type="radio" name="vcAdVocal" value="male"> 남성</label>
        <label class="vc-radio"><input type="radio" name="vcAdVocal" value="duet"> 혼성</label>
      </div>
      <select class="vc-in vc-in-sm" id="vcAdMood" aria-label="분위기"></select>
      <textarea class="vc-in vc-in-sm" id="vcAdLyrics" rows="3" maxlength="500" placeholder="글 500자 (비우면 연주곡)" aria-label="글 적는 칸"></textarea>
      <div class="vc-adm-acts">
        <button type="button" class="vc-btn pri sm" id="vcAdCopy">${VC_ICO.copy} 제작 지시문 복사</button>
        <button type="button" class="vc-btn sm" id="vcAdList">신청함 새로고침</button>
      </div>
      <div class="vc-adm-pend" id="vcAdPend">신청함을 불러오려면 ‘신청함 새로고침’을 눌러 주세요.</div>
      <div class="vc-adm-pend" id="vcAdTracks"></div>
      <p class="vc-adm-note">음악 파일은 m4a 96kbps(5MB 이하)를 기본으로 해요.</p>
    </div>
  </details>
`;
const VC_MINI_HTML = `
  <div id="vcMiniPlayer" class="vc-mini" hidden role="region" aria-label="음성공양 미니 플레이어">
    <div class="vc-snd" id="vcSnd" hidden>
      <div class="vc-snd-item"><div class="vc-dial" id="vcDialVol" role="slider" aria-label="볼륨" tabindex="0"><span></span><b id="vcVolNum">100</b></div><small>볼륨</small></div>
      <div class="vc-snd-item"><div class="vc-dial" id="vcDialTimer" role="slider" aria-label="취침 타이머" tabindex="0"><span></span><b id="vcTimerNum">0</b></div><small id="vcTimerLabel">타이머 끔</small></div>
      <div class="vc-snd-item"><button type="button" class="vc-mini-btn vc-snd-loop" id="vcMiniLoop" aria-pressed="false" aria-label="반복 재생">${VC_ICO.loop}</button><small>반복</small></div>
    </div>
    <div class="vc-mini-row">
      <button type="button" class="vc-mini-main" id="vcMiniMain" aria-label="음성공양으로 돌아가기"><span class="vc-mini-ico">${VC_ICO.note}</span><span class="vc-mini-t" id="vcMiniTitle"></span></button>
      <button type="button" class="vc-mini-btn" id="vcMiniVol" aria-pressed="false" aria-label="소리 조절">${VC_ICO.vol}</button>
      <span class="vc-mini-pause-wrap"><span class="vc-mini-arrow" id="vcMiniArrow" hidden aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v13"/><path d="m6 11 6 6 6-6"/></svg></span><button type="button" class="vc-mini-btn vc-mini-pause" id="vcMiniPause" aria-label="일시정지">${VC_ICO.pause}</button></span>
      <button type="button" class="vc-mini-btn" id="vcMiniStop" aria-label="미니 플레이어 닫기">${VC_ICO.stop}</button>
    </div>
    <span class="vc-mini-prog" aria-hidden="true"><span id="vcMiniProg"></span></span>
  </div>
`;
const VC_MOOD_AUTO = '글에 맞춰 알아서';
const VC_MOODS = ['고요한 사찰', '잔잔한 피아노', '목탁·염불', '은은한 국악', '어쿠스틱', '피아노·첼로', '따뜻한 현악', '비 오는 창가', '싱잉볼·명상', '새벽 산사·바람'];
const VC_MAX = { title: 40, author: 20, lyrics: 500 };

export function mountVoice(panelEl, ctx){
  if (!document.getElementById('voice-page-style')){
    const st = document.createElement('style'); st.id = 'voice-page-style'; st.textContent = VC_CSS;
    document.head.appendChild(st);
  }
  panelEl.innerHTML = VC_HTML;
  const $ = s => panelEl.querySelector(s);
  const { toast } = ctx;
  const audio = $('#vcAudio');
  const lyrEl = $('#vcInLyrics'), cntEl = $('#vcCount'), msgEl = $('#vcReqMsg');
  let shelfSort = { '낭독':'random', '노래':'random' };
  let tracks = [], pickData = null, loadP = null, loaded = false, view = 'list', curId = '', detailId = '', busy = false, vcOpen = false, loop = false, moodSel = VC_MOOD_AUTO, listShown = 7, sortMode = 'new', randSeed = Math.random();
  try { loop = localStorage.getItem('shimteo.voice.loop') === '1'; } catch(e){}
  /* ===== 네비게이션 로직 (연꽃님 지시 없이 수정 금지) =====
     playTable은 선택 목록이 아니라 지금 도는 재생 순서(로테이션)다. 현재 곡 앞이 이전, 뒤가 다음이며 끝에서는 처음으로 돌아온다.
     어떤 곡을 눌러 재생하든(개별·선택곡·이전·다음·미니 목록) 그 곡의 기존 자리를 지우고 현재 곡 뒤로 옮겨 재생한다.
     그래서 방금 듣던 곡이 항상 이전 곡이 된다. 선택곡 듣는 중 선택 밖 곡을 누르면 그 곡도 테이블에 들어와 함께 돈다.
     queueOn은 곡이 끝났을 때 자동으로 넘어갈지만 정한다. 개별 재생은 queueOn을 끄고, 선택곡·줄 이어듣기는 켠다.
     테이블을 새로 까는 것은 시작점뿐이다: 큰 원 선택곡 듣기(선택 순서), 줄 이어듣기(그 줄 순서), 오늘의 마음·추천곡(한 곡).
     미니플레이어 음표 목록은 이 테이블을 그대로 보여주며 라벨은 'LIST · 재생 순서'다. */
  let playTable = [], tableIdx = -1, todayMindId = '', deepLinkDone = false, bundleEntry = false, ringIds = [], lastRingCurId = ''; /* 테두리 진행 순서: 로테이션이 돌아도 순서는 고정, 새 곡만 현재 뒤에 끼움 */
  let selSet = new Set(), queueOn = false, queueStartId = '', miniLeaving = false, resumeRestored = false, shelfRunName = '', shelfRunIds = [], pickRunActive = false;
  try { selSet = new Set(JSON.parse(localStorage.getItem('shimteo.voice.sel') || '[]')); } catch(e){}
  const saveSel = () => { try { localStorage.setItem('shimteo.voice.sel', JSON.stringify([...selSet])); } catch(e){} };
  audio.loop = loop;

  /* ---------- 맨 하단 미니 플레이어 (document.body 에 붙어 모든 탭 위에 남습니다) ---------- */
  const oldMini = document.getElementById('vcMiniPlayer');
  if (oldMini) oldMini.remove();
  const miniHost = document.createElement('div');
  miniHost.innerHTML = VC_MINI_HTML;
  const mini = miniHost.firstElementChild;
  document.body.appendChild(mini);
  const miniMain = mini.querySelector('#vcMiniMain'), miniTitle = mini.querySelector('#vcMiniTitle'),
    miniLoop = mini.querySelector('#vcMiniLoop'), miniVol = mini.querySelector('#vcMiniVol'), sndEl = mini.querySelector('#vcSnd'), miniPause = mini.querySelector('#vcMiniPause'),
    miniStop = mini.querySelector('#vcMiniStop'), miniProg = mini.querySelector('#vcMiniProg');

  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  /* 이름·글 가림은 본채(maskAddressInText·maskPersonName) 규칙을 그대로 씁니다 */
  const maskText = v => { try { return ctx.mask ? ctx.mask.text(v) : v; } catch(e){ return v; } };
  const maskName = v => { try { return ctx.mask ? ctx.mask.name(v) : v; } catch(e){ return v; } };

  /* ---------- 좋아요 (사경과 같은 하트·토글. 기기에 먼저 남기고, 서버 voice_likes 가 열려 있으면 함께 셉니다) ---------- */
  const LIKE_LS = 'shimteo.voice.likes.v1';
  let likeStore = {}, likeDoc = {};
  try { const o = JSON.parse(localStorage.getItem(LIKE_LS) || 'null'); if (o && typeof o === 'object') likeStore = o; } catch(e){}
  const saveLikes = () => { try { localStorage.setItem(LIKE_LS, JSON.stringify(likeStore)); } catch(e){} };
  const uidNow = () => (ctx.getUid ? ctx.getUid() : '');
  const serverLiked = id => { const d = likeDoc[id]; const u = uidNow(); return !!(d && u && Array.isArray(d.likedBy) && d.likedBy.includes(u)); };
  const likeOn = id => serverLiked(id) || !!likeStore[id];
  const likeCount = id => {
    const t = tracks.find(x => x.id === id) || {};
    const d = likeDoc[id];
    const base = (d && typeof d.likes === 'number') ? d.likes : (t.likes || 0);
    return Math.max(0, base + ((likeStore[id] && !serverLiked(id)) ? 1 : 0));
  };
  function paintLikes(){
    panelEl.querySelectorAll('.vc-like').forEach(b => {
      const id = b.dataset.id, on = likeOn(id), n = likeCount(id);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', (on ? '좋아요 취소, 지금 ' : '좋아요, 지금 ') + n + '개');
      b.innerHTML = VC_ICO.like + '<span>' + n + '</span>';
    });
  }
  function makeLike(id){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vc-like'; b.dataset.id = id;
    b.addEventListener('click', () => toggleLike(id));
    return b;
  }
  async function toggleLike(id){
    const wasOn = likeOn(id);
    if (wasOn) delete likeStore[id]; else likeStore[id] = 1;
    saveLikes(); paintLikes();
    try {
      if (!uidNow()) await ctx.readyForWrite();
      const uid = uidNow();
      const f = await ctx.readyForWrite();
      if (!f || !uid) throw new Error('no auth');
      const cur = likeDoc[id] || { likes: (tracks.find(x => x.id === id) || {}).likes || 0, likedBy: [] };
      if (wasOn){
        await f.setDoc(f.doc(f.db, 'voice_likes', id), { likedBy: f.arrayRemove(uid), likes: f.increment(-1) }, { merge: true });
        likeDoc[id] = { likes: Math.max(0, (cur.likes || 0) - 1), likedBy: (cur.likedBy || []).filter(u => u !== uid), updatedAt: Date.now() };
      } else {
        await f.setDoc(f.doc(f.db, 'voice_likes', id), { likedBy: f.arrayUnion(uid), likes: f.increment(1) }, { merge: true });
        likeDoc[id] = { likes: (cur.likes || 0) + 1, likedBy: (cur.likedBy || []).concat([uid]), updatedAt: Date.now() };
        delete likeStore[id]; saveLikes();
      }
    } catch(e){ /* 서버 규칙·연결이 없으면 기기에만 남기고 조용히 넘어갑니다 */ }
    if (view === 'list') renderList(); else paintLikes();
  }
  async function loadLikes(){
    try {
      const f = await ctx.readyFirebase();
      if (!f) return;
      const snap = await f.getDocs(f.collection(f.db, 'voice_likes'));
      let dirty = false;
      const u = uidNow();
      snap.forEach(d => {
        const data = d.data() || {};
        likeDoc[d.id] = data;
        if (u && typeof likeStore[d.id] === 'string'){
          delete likeStore[d.id]; dirty = true;
        }
      });
      if (dirty) saveLikes();
      if (view === 'list' && tracks.length) renderList();
      if (view === 'detail'){ const dt = tracks.find(x => x.id === detailId); if (dt && dt._effect) startFx(null, dt._effect); } else paintLikes();
    } catch(e){}
  }

  /* ---------- 분위기 칩 ----------
     1. 낭독(길벗 담당)은 자신 있는 3개만, 2. 노래(도반 담당)는 5개 모두 보여줍니다. */
  const moodWrap = $('#vcMoods');
  function paintMoods(){
    const list = VC_MOODS;
    const opts = [VC_MOOD_AUTO, ...list];
    if (!opts.includes(moodSel)) moodSel = VC_MOOD_AUTO;
    moodWrap.textContent = '';
    opts.forEach(m => {
      const o = document.createElement('option');
      o.value = m; o.textContent = m;
      moodWrap.appendChild(o);
    });
    moodWrap.value = moodSel;
    if (!moodWrap._bound){
      moodWrap._bound = true;
      moodWrap.addEventListener('change', () => { moodSel = moodWrap.value || VC_MOOD_AUTO; });
    }
  }
  function paintKindText(){
    const kind = ($('#vcKind') && $('#vcKind').value === 'narration') ? 'narration' : 'song';
    lyrEl.placeholder = kind === 'narration'
      ? '마음에 담긴 시나 기도문을 적어 주세요. 잔잔한 반주 위에 낭독으로 읽어 드립니다.'
      : '직접 쓰신 글을 적어 주세요. 쓰신 글 그대로 노래에 음성을 입혀 드립니다.';
  }
  paintMoods(); paintKindText();
  if ($('#vcKind')) $('#vcKind').addEventListener('change', () => { paintMoods(); paintKindText(); });
  const paintCount = () => { cntEl.textContent = lyrEl.value.length.toLocaleString('ko-KR') + ' / 500자'; };
  lyrEl.addEventListener('input', paintCount);

  /* ---------- 보기 전환 ---------- */
  function showView(){
    $('#vcListWrap').hidden = view !== 'list';
    $('#vcDetail').hidden = view !== 'detail';
    $('#vcReq').hidden = view !== 'request';
    $('#vcDone').hidden = view !== 'done';
  }
  /* 폰 뒤로 가기: 상세·신청으로 들어갈 때 기록을 쌓아, 뒤로 가면 목록으로 돌아옵니다 */
  function navView(v, replace){
    if (view === v){ showView(); return; }
    view = v; showView();
    try {
      if (replace) history.replaceState({ tab:'voice', voiceView:v }, '');
      else history.pushState({ tab:'voice', voiceView:v }, '');
    } catch(e){}
  }
  function backToList(){ document.querySelectorAll('.vc-fx').forEach(c=>c.remove());
    if (history.state && history.state.tab === 'voice' && history.state.voiceView && history.state.voiceView !== 'list') history.back();
    else { view = 'list'; showView(); renderList(); syncUI(); scrollTop(); }
  }
  function scrollTop(){
    const y = panelEl.getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }


  const reqMeta = {};
  async function loadReqMeta(){
    try {
      const f = await ctx.readyFirebase(); if (!f) return;
      const snap = await f.getDocs(f.collection(f.db, 'voice_requests'));
      snap.forEach(d => { const x = d.data() || {}; reqMeta[d.id] = { uid: x.uid || '', effect: x.effect || '', hiddenByAuthor: !!x.hiddenByAuthor }; });
      tracks.forEach(t => { const m = t.reqId && reqMeta[t.reqId]; if (m){ t._effect = m.effect; if (m.hiddenByAuthor) t.hidden = true; } });
      if (view === 'list' && tracks.length) renderList();
      if (view === 'detail'){ const dt = tracks.find(x => x.id === detailId); if (dt && dt._effect) startFx(null, dt._effect); }
    } catch(e){}
  }
  let fxRaf = 0;
  function stopFx(){ if (fxRaf) cancelAnimationFrame(fxRaf); fxRaf = 0; document.querySelectorAll('.vc-fx').forEach(c=>c.remove()); }
  function startFx(card, kind){
    stopFx();
    if (!kind || kind === 'none') return;
    const cv = document.createElement('canvas'); cv.className='vc-fx';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
    document.body.appendChild(cv);
    const g = cv.getContext('2d');
    const resize = () => { cv.width = innerWidth; cv.height = innerHeight; };
    resize();
    const N = kind === 'rain' ? 42 : 26;
    const ps = Array.from({length:N}, () => ({ x:Math.random(), y:Math.random(), r:.5+Math.random(), s:.4+Math.random(), a:Math.random()*6.28, o:.35+Math.random()*.5 }));
    const colors = { snow:'255,255,255', rain:'170,195,220', petal:'246,183,200', leaf:'205,140,70', star:'255,240,190', firefly:'190,240,150', lotus:'240,170,195', fog:'220,225,230', sun:'255,215,140' };
    const col = colors[kind] || colors.snow;
    let last = performance.now();
    const tick = now => {
      if (!cv.isConnected || document.hidden){ stopFx(); return; }
      const dt = Math.min(50, now-last); last = now;
      g.clearRect(0,0,cv.width,cv.height);
      ps.forEach(q => {
        q.y += (kind==='firefly'||kind==='star') ? Math.sin(now*.0007+q.a)*.000012 : q.s * dt * (kind==='rain' ? .00055 : kind==='lotus' ? .00007 : (kind==='snow'||kind==='petal') ? .00008 : .00016);
        q.x += Math.sin(now*.001+q.a) * (kind==='firefly' ? .00018 : kind==='leaf' && q.r>.9 ? .0008 : .00035);
        if (q.y > 1.05){ q.y = -.05; q.x = Math.random(); }
        const x = q.x*cv.width, y = q.y*cv.height;
        g.fillStyle = kind==='leaf' ? 'rgba(' + ['205,90,50','165,95,45','190,60,40','140,85,50'][Math.floor(q.a*10)%4] + ',' + q.o + ')' : 'rgba(' + col + ',' + q.o + ')';
        g.strokeStyle = 'rgba(' + col + ',' + q.o + ')';
        if (kind === 'rain'){ g.beginPath(); g.moveTo(x,y); g.lineTo(x-2,y+11*q.r); g.lineWidth = 1; g.stroke(); }
        else if (kind === 'snow'){ g.beginPath(); g.arc(x,y,2.6*q.r,0,6.29); g.fill(); }
        else if (kind === 'star' || kind === 'firefly'){ const tw=.35+.65*Math.abs(Math.sin(now*.002+q.a)); g.fillStyle='rgba(' + col + ',' + (q.o*tw) + ')'; g.beginPath(); g.arc(x,y,(kind==='firefly'?3.2:2.2)*q.r,0,6.29); g.fill();
          if (kind==='star' && tw>.82){ const R=9*q.r*tw; g.strokeStyle='rgba(' + col + ',' + (q.o*(tw-.82)*4) + ')'; g.lineWidth=1; g.beginPath(); g.moveTo(x-R,y); g.lineTo(x+R,y); g.moveTo(x,y-R); g.lineTo(x,y+R); g.stroke(); } }
        else if (kind === 'fog' || kind === 'sun'){ const gr=g.createRadialGradient(x,y,0,x,y,90*q.r); gr.addColorStop(0,'rgba(' + col + ',' + (q.o*.16) + ')'); gr.addColorStop(1,'rgba(' + col + ',0)'); g.fillStyle=gr; g.beginPath(); g.arc(x,y,90*q.r,0,6.29); g.fill(); }
        else if (kind === 'lotus'){ g.save(); g.translate(x,y); g.rotate(Math.sin(now*.0009+q.a)*.7); const L=11*q.r,Wd=6*q.r; g.beginPath(); g.moveTo(0,-L); g.quadraticCurveTo(Wd,-L*.2,0,L); g.quadraticCurveTo(-Wd,-L*.2,0,-L); g.fill(); g.restore(); }
        else { g.save(); g.translate(x,y); g.rotate(q.a + now*.0006); g.beginPath(); g.ellipse(0,0,5*q.r,3*q.r,0,0,6.29); g.fill(); g.restore(); }
      });
      if (kind==='star'){ if(!cv._nextShoot) cv._nextShoot=now+20000+Math.random()*30000; if(now>=cv._nextShoot && !cv._shoot) cv._shoot={t0:now,ang:(25+Math.random()*10)*Math.PI/180,x0:.65+Math.random()*.25,y0:.05+Math.random()*.15};
        if(cv._shoot){ const pr=(now-cv._shoot.t0)/700; if(pr>=1){cv._shoot=null;cv._nextShoot=now+20000+Math.random()*30000;} else { const dist=pr*cv.width*.55, sx=cv.width*cv._shoot.x0-Math.cos(cv._shoot.ang)*dist, sy=cv.height*cv._shoot.y0+Math.sin(cv._shoot.ang)*dist, tx=sx+Math.cos(cv._shoot.ang)*90, ty=sy-Math.sin(cv._shoot.ang)*90; const gr=g.createLinearGradient(sx,sy,tx,ty); gr.addColorStop(0,'rgba(255,244,200,.9)'); gr.addColorStop(1,'rgba(255,244,200,0)'); g.strokeStyle=gr; g.lineWidth=2; g.beginPath(); g.moveTo(sx,sy); g.lineTo(tx,ty); g.stroke(); } } }
      fxRaf = requestAnimationFrame(tick);
    };
    fxRaf = requestAnimationFrame(tick);
  }

  /* ---------- 곡 목록 ---------- */
  function loadTracks(){
    if (loadP) return loadP;
    loadP = fetch('./voice-data.json', { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(d => {
        tracks = (Array.isArray(d && d.tracks) ? d.tracks : []).filter(t => t && t.src).map((t, i) => Object.assign({}, t, {
          id: String(t.id || ('t' + (i + 1))),
          /* cues가 {t,text} 객체로 잘못 등록돼도 싱크가 깨지지 않게 배열로 바꿔 읽습니다. */
          cues: Array.isArray(t.cues) ? t.cues.map(c => Array.isArray(c) ? c : [+(c && (c.t != null ? c.t : c.time)) || 0, String((c && c.text) || '')]).filter(c => c[1]) : t.cues
        }));
        pickData = (d && typeof d.pick === 'string' && d.pick) ? { id: d.pick, reason: '' } : ((d && d.pick && d.pick.id) ? { id: String(d.pick.id), reason: String(d.pick.reason || '') } : null);
      })
      .catch(() => { tracks = []; pickData = null; loadP = null; })
      .then(() => { loadReqMeta(); renderPick(); if (view === 'list') { renderList(); syncUI(); } if (ctx.isAdminUrl) renderAdmTracks(); });
    return loadP;
  }
  function showVcPop(el, label){
    if (typeof window.showTapTip === 'function') window.showTapTip(el, label, 950);
  }
    function todayKey(){
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  let coachNodes = [], coachPairs = [], coachTimer = null;
  function syncCoachPos(){
    coachPairs.forEach(({ el, tip }) => {
      if (!el || !el.isConnected){ tip.style.opacity = '0'; return; }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > window.innerHeight){ tip.style.visibility = 'hidden'; return; }
      tip.style.visibility = 'visible';
      tip.style.left = Math.max(32, Math.min(window.innerWidth - 32, r.left + r.width / 2)) + 'px';
      tip.style.top = (r.top - 7) + 'px';
    });
  }
  function clearCoachTips(){
    clearTimeout(coachTimer); coachTimer = null;
    window.removeEventListener('scroll', syncCoachPos, true);
    window.removeEventListener('resize', syncCoachPos);
    coachNodes.forEach(n => { try { n.remove(); } catch(e){} });
    coachNodes = []; coachPairs = [];
  }
  function coachDone(scope){
    try { localStorage.setItem('vc_coach_' + scope, '1'); } catch(e){}
    clearCoachTips();
  }
  function showDailyCoach(scope, pairs){
    try { if (localStorage.getItem('vc_coach_' + scope) === '1') return; } catch(e){}
    clearCoachTips();
    setTimeout(() => {
      if (!pairs || !pairs.length) return;
      pairs.forEach(([el, text]) => {
        if (!el || !el.isConnected) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        const tip = document.createElement('div');
        tip.className = 'vc-coach-tip';
        tip.textContent = text;
        document.body.appendChild(tip);
        coachNodes.push(tip);
        coachPairs.push({ el, tip });
      });
      if (coachNodes.length){
        syncCoachPos();
        coachNodes.forEach(tip => requestAnimationFrame(() => tip.classList.add('on')));
        window.addEventListener('scroll', syncCoachPos, true);
        window.addEventListener('resize', syncCoachPos);
        try { localStorage.setItem('vc_coach_' + scope, '1'); } catch(e){}
        coachTimer = setTimeout(() => {
          coachNodes.forEach(n => n.classList.remove('on'));
          setTimeout(clearCoachTips, 300);
        }, 7000);
      }
    }, 320);
  }
    function makeCard(t){
    const row = document.createElement('div'); row.className = 'vc-row'; row.dataset.id = t.id;
    const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'vc-play'; pb.innerHTML = VC_ICO.play;
    pb.setAttribute('aria-label', (t.title || '무제') + ' 재생');
    pb.addEventListener('click', () => { const willPause = (curId === t.id && !audio.paused); playTrack(t.id); coachDone('list'); coachDone('detail'); showVcPop(pb, willPause ? '일시정지' : '재생'); });
    const main = document.createElement('button'); main.type = 'button'; main.className = 'vc-main';
    main.setAttribute('aria-label', (t.title || '무제') + ' 가사 보기');
    const tt = document.createElement('span'); tt.className = 'vc-t'; const tin = document.createElement('span'); tin.className = 'vc-t-in'; tin.textContent = t.title || '무제'; tt.appendChild(tin);
    const mm = document.createElement('span'); mm.className = 'vc-dur';
    const dur = document.createElement('span'); dur.className = 'vc-time'; dur.style.textAlign = 'left'; dur.textContent = t.duration ? fmt(t.duration) : '';
    const wave = document.createElement('span'); wave.className = 'vc-wave'; wave.innerHTML = '<i></i><i></i><i></i>';
    mm.append(dur, wave);
    main.append(tt, mm);
    main.addEventListener('click', () => openDetail(t.id));
    const ck = document.createElement('button'); ck.type = 'button'; ck.className = 'vc-check';
    ck.setAttribute('aria-pressed', String(selSet.has(t.id))); ck.setAttribute('aria-label', (t.title || '무제') + ' 선택곡에 넣기');
    ck.innerHTML = VC_ICO.checkMark;
    ck.addEventListener('click', () => {
      const added = !selSet.has(t.id);
      if (!added){ selSet.delete(t.id); if (t.id === curId){ queueOn = false; queueStartId = ''; } }
      else { selSet.add(t.id); if (t.id === curId){ queueOn = true; queueStartId = t.id; } }
      saveSel(); paintSel(); applyLoop(); saveResume(true); coachDone('list'); showVcPop(ck, added ? '선택곡 담음' : '선택곡 뺌');
    });
    const side = document.createElement('div'); side.className = 'vc-side';
    side.append(ck, makeLike(t.id));
    row.append(pb, main, side);
    return row;
  }
  const railHoldUntil = new WeakMap();
  const railDir = new WeakMap();
  const railPos = new WeakMap();
  let playingShelf = '';
  let glideRaf = 0, glideStarted = false;
  function markRailHold(rail){
    if (!rail) return;
    rail.classList.remove('vc-gliding');
    railPos.set(rail, rail.scrollLeft);
    railHoldUntil.set(rail, Date.now() + 5000);
  }
  function bindRailGlide(rail){
    if (!rail || rail._glideBound) return;
    rail._glideBound = true;
    rail.addEventListener('click', (e) => {
      if (e.target.closest('.vc-play')){ playingShelf = rail.dataset.shelf || ''; shelfRunName = ''; shelfRunIds = []; pickRunActive = false; }
    }, true);
    ['pointerdown','touchstart','wheel','touchmove'].forEach(ev => {
      rail.addEventListener(ev, () => markRailHold(rail), { passive: true });
    });
    let scrollLock = false;
    rail.addEventListener('scroll', () => {
      if (scrollLock) return;
      if (!rail.classList.contains('vc-gliding')) markRailHold(rail);
    }, { passive: true });
  }
  function tickGlide(){
    glideRaf = requestAnimationFrame(tickGlide);
    if (view !== 'list' || document.hidden) return;
    const rails = [...document.querySelectorAll('#vcList .vc-rail')];
    if (!rails.length) return;
    const midY = window.innerHeight * 0.5;
    let best = null, bestDist = Infinity;
    rails.forEach(r => {
      if (r.scrollWidth <= r.clientWidth + 12) { r.classList.remove('vc-gliding'); return; }
      const rect = r.getBoundingClientRect();
      if (rect.bottom < 40 || rect.top > window.innerHeight - 40) { r.classList.remove('vc-gliding'); return; }
      const d = Math.abs((rect.top + rect.bottom) * 0.5 - midY);
      if (d < bestDist){ bestDist = d; best = r; }
    });
    rails.forEach(r => { if (r !== best) r.classList.remove('vc-gliding'); });
    if (!best) return;
    // 재생 버튼을 직접 누른 바로 그 줄(칸) 또는 '이 줄 이어듣기' 중인 그 줄만 자동 흘러가기 멈춤
    if (curId && !audio.paused && ((playingShelf && best.dataset.shelf === playingShelf) || (shelfRunName && best.dataset.shelf === shelfRunName))){
      best.classList.remove('vc-gliding');
      return;
    }
    if (Date.now() < (railHoldUntil.get(best) || 0)){
      best.classList.remove('vc-gliding'); return;
    }
    best.classList.add('vc-gliding');
    const maxS = best.scrollWidth - best.clientWidth;
    let dir = railDir.get(best) || 1;
    let cur = railPos.has(best) ? railPos.get(best) : best.scrollLeft;
    if (Math.abs(best.scrollLeft - cur) > 3) cur = best.scrollLeft;
    cur = Math.max(0, Math.min(maxS, cur + 0.42 * dir));
    railPos.set(best, cur);
    best.scrollLeft = cur;
    if (cur >= maxS - 1){
      railDir.set(best, -1);
      railHoldUntil.set(best, Date.now() + 1200);
    } else if (best.scrollLeft <= 1 && dir === -1){
      railDir.set(best, 1);
      railHoldUntil.set(best, Date.now() + 1200);
    }
  }
  function ensureGlideLoop(){
    if (glideStarted) return;
    glideStarted = true;
    glideRaf = requestAnimationFrame(tickGlide);
  }
    function renderList(){
    const box = $('#vcList'); box.textContent = '';
    const all = tracks.filter(t => !t.hidden).map((t, i) => ({ t, i }));
    if (!all.length){
      const e = document.createElement('div'); e.className = 'vc-empty';
      e.innerHTML = VC_ICO.note;
      const p = document.createElement('p'); p.textContent = '아직 첫 음성공양이 기다리고 있어요. 여러분의 마음을 글로 올려 주시면 새벽에 노래로 빚어 드릴게요.';
      e.appendChild(p); box.appendChild(e); return;
    }
    const byNew = (a, b) => String(b.t.date || '').localeCompare(String(a.t.date || '')) || b.i - a.i;
    const isNarr = x => x.t.kind === 'narration';
    const isSong = x => x.t.kind !== 'narration' && String(x.t.lyrics || '').trim() && !x.t.instrumental;
    const seeded = arr => arr.map(x => [Math.sin(randSeed * 10000 + x.i * 127.1) * 43758.5453 % 1, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const sorted = (name, arr) => shelfSort[name] === 'new' ? [...arr].sort(byNew) : shelfSort[name] === 'old' ? [...arr].sort((a, b) => -byNew(a, b)) : seeded(arr);
    const shelves = [
      ['좋아요 많은 곡', all.filter(x => likeCount(x.t.id) > 0).sort((a, b) => likeCount(b.t.id) - likeCount(a.t.id) || ((likeDoc[b.t.id] || {}).updatedAt || 0) - ((likeDoc[a.t.id] || {}).updatedAt || 0) || byNew(a, b)).slice(0, 6)],
      ['최신 곡', [...all].sort(byNew)],
      ['낭독', sorted('낭독', all.filter(isNarr))],
      ['노래', sorted('노래', all.filter(isSong))],
    ];
    shelves.forEach(([name, items]) => {
      if (!items.length && name !== '좋아요 많은 곡') return;
      const sec = document.createElement('section'); sec.className = 'vc-shelf';
      const h = document.createElement('h3'); h.className = 'vc-shelf-h';
      h.textContent = name;
      const cnt = document.createElement('span'); cnt.textContent = items.length + '곡'; h.appendChild(cnt);
      if (name === '낭독' || name === '노래'){
        const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'vc-sortbtn';
        sb.textContent = { random:'랜덤', new:'최신', old:'옛순' }[shelfSort[name]];
        sb.setAttribute('aria-label', name + ' 정렬 바꾸기, 지금 ' + sb.textContent);
        sb.addEventListener('click', () => { shelfSort[name] = shelfSort[name] === 'random' ? 'new' : shelfSort[name] === 'new' ? 'old' : 'random'; renderList(); syncUI(); });
        h.insertBefore(sb, cnt);
      }
      const rail = document.createElement('div'); rail.className = 'vc-rail'; rail.dataset.shelf = name; bindRailGlide(rail);
      if (!items.length){
        const e = document.createElement('div'); e.className = 'vc-like-empty';
        e.textContent = '마음에 드는 곡에 좋아요를 눌러 보세요';
        rail.appendChild(e);
      }
      items.forEach(x => rail.appendChild(makeCard(x.t)));
      sec.append(h, rail); box.appendChild(sec);
    });
    paintLikes(); paintSel(); paintTitles();
    const firstRow = box.querySelector('.vc-row');
    if (firstRow) showDailyCoach('list', [[firstRow.querySelector('.vc-play'), '재생'], [firstRow.querySelector('.vc-check'), '연속선택']]);
    setTimeout(() => {
      box.querySelectorAll('.vc-shelf').forEach(sec => {
        const rail = sec.querySelector('.vc-rail');
        const sh = sec.querySelector('.vc-shelf-h');
        const ids = rail ? [...rail.querySelectorAll('.vc-row[data-id]')].map(el => el.dataset.id).filter(Boolean) : [];
        if (sh && ids.length >= 2 && !sh.querySelector('.vc-shelf-all')){
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'vc-shelf-all';
          btn.dataset.shelf = rail.dataset.shelf || '';
          btn.textContent = '이 줄 이어듣기';
          btn.setAttribute('aria-label', (rail.dataset.shelf || '이 줄') + ' ' + ids.length + '곡 연속 듣기');
          btn.addEventListener('click', () => {
            playingShelf = '';
            pickRunActive = false;
            shelfRunName = btn.dataset.shelf;
            shelfRunIds = ids.slice();
            playTable = ids.slice();
            tableIdx = 0;
            queueOn = playTable.length >= 2;
            queueStartId = playTable[0];
            if (curId === playTable[0]){
              applyLoop();
              saveResume(true);
              if (audio.paused){ stopOtherSound(); const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
              syncUI();
            } else {
              playTrack(playTable[0], true);
            }
            centerShelfCard(shelfRunName, playTable[0]);
            showVcPop(btn, '이 줄 ' + playTable.length + '곡 재생');
          });
          sh.appendChild(btn);
        }
      });
    }, 80);
    ensureGlideLoop();
  }
  function paintTitles(){
    panelEl.querySelectorAll('.vc-t').forEach(el => {
      const inner = el.firstElementChild; if (!inner) return;
      const over = inner.scrollWidth - el.clientWidth;
      el.classList.toggle('marquee', over > 4);
      if (over > 4) el.style.setProperty('--vc-flow-x', (-over) + 'px');
    });
  }
  function paintSel(){
    panelEl.querySelectorAll('.vc-row').forEach(row => {
      const on = selSet.has(row.dataset.id);
      row.classList.toggle('sel', on);
      const ck = row.querySelector('.vc-check'); if (ck) ck.setAttribute('aria-pressed', String(on));
    });
    const qb = $('#vcQueuePlay');
    const n = [...selSet].filter(id => tracks.some(t => t.id === id && !t.hidden)).length;
    qb.hidden = !n; qb.textContent = '선택곡 연속 듣기 (' + n + ')';
    const cb = $('#vcSelClear');
    if (cb){
      cb.hidden = !n;
      const selKey = [...selSet].sort().join(',');
      try { vcRandomLabel(); } catch(e){}
      if (n && cb._selKey !== selKey){
        cb._selKey = selKey;
        /* 선택이 바뀔 때마다 커졌다가 3초 뒤 ×만 남게 작아집니다 */
        cb.classList.remove('shrunk','shrinking'); cb.style.maxWidth = '220px';
        clearTimeout(cb._t);
        cb._t = setTimeout(() => { cb.classList.add('shrinking'); setTimeout(() => { cb.classList.remove('shrinking'); cb.classList.add('shrunk'); }, 380); }, 3000);
      }
    }
  }

  /* ---------- 상세(가사) 보기 ---------- */
  function renderPick(){
    const slot = $('#vcPickSlot');
    if (!slot) return;
    if (!pickData || !pickData.id){ slot.hidden = true; slot.textContent = ''; return; }
    const t = tracks.find(x => x.id === pickData.id && !x.hidden);
    if (!t){ slot.hidden = true; slot.textContent = ''; return; }
    slot.hidden = false;
    slot.textContent = '';
    const card = document.createElement('div'); card.className = 'vc-pick'; card.id = 'vcPickCard'; card.dataset.id = t.id;
    if (t.bg) card.style.setProperty('--vc-pick-bg', `url("./${t.bg}")`);
    card.addEventListener('click', () => openDetail(t.id));
    const body = document.createElement('div'); body.className = 'vc-pick-body';
    const eye = document.createElement('div'); eye.className = 'vc-pick-eye'; eye.textContent = '도반이 추천하는 오늘의 음성공양';
    const tt = document.createElement('div'); tt.className = 'vc-pick-title'; tt.textContent = t.title || '무제';
    body.append(eye, tt);
    if (pickData.reason){
      const why = document.createElement('div'); why.className = 'vc-pick-why'; why.textContent = pickData.reason;
      body.appendChild(why);
    }
    const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'vc-pick-btn'; pb.id = 'vcPickBtn'; pb.dataset.id = t.id;
    pb.innerHTML = VC_ICO.play + '<span>듣기</span>';
    pb.setAttribute('aria-label', (t.title || '무제') + ' 듣기');
    pb.addEventListener('click', e => {
      e.stopPropagation();
      const wasPickSame = pickRunActive && curId === t.id;
      playingShelf = '';
      shelfRunName = '';
      shelfRunIds = [];
      pickRunActive = true;
      queueOn = false;
      queueStartId = '';
      playTable = [t.id];
      tableIdx = 0;
      if (wasPickSame){
        applyLoop();
        saveResume(true);
        if (!audio.paused){ audio.pause(); return; }
        stopOtherSound();
        const p = audio.play(); if (p && p.catch) p.catch(() => {});
        syncUI(); return;
      }
      if (curId === t.id){
        applyLoop();
        saveResume(true);
        if (audio.paused){ stopOtherSound(); const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
        syncUI(); return;
      }
      playTrack(t.id, true);
    });
    card.append(body, pb);
    slot.appendChild(card);
    syncPickBtn();
  }
  function centerShelfCard(shelfName, trackId){
    if (!shelfName || !trackId) return;
    const rail = [...panelEl.querySelectorAll('.vc-rail')].find(r => r.dataset.shelf === shelfName);
    if (!rail) return;
    const card = rail.querySelector(`.vc-row[data-id="${trackId}"]`);
    if (!card) return;
    const target = Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2));
    railPos.set(rail, target);
    rail.scrollTo({ left: target, behavior: 'smooth' });
  }
  function syncShelfAllBar(){
    const btns = panelEl.querySelectorAll('.vc-shelf-all');
    if (!btns.length) return;
    const active = !!(shelfRunName && shelfRunIds.length && curId && tableIdx >= 0 && playTable.length === shelfRunIds.length && playTable[tableIdx] === curId && !audio.ended);
    let pct = 0;
    if (active){
      const durOf = id => { const x = tracks.find(k => k.id === id); return (x && x.duration > 0) ? x.duration : 0; };
      let total = 0, done = 0;
      for (let i = 0; i < shelfRunIds.length; i++){
        const d = (i === tableIdx && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : durOf(shelfRunIds[i]);
        total += d;
        if (i < tableIdx) done += d;
      }
      done += Math.max(0, audio.currentTime || 0);
      pct = total > 0 ? Math.max(0, Math.min(100, done / total * 100)) : 0;
    }
    btns.forEach(b => {
      const on = active && b.dataset.shelf === shelfRunName;
      b.classList.toggle('on', on);
      b.style.setProperty('--shelf-p', on ? pct.toFixed(1) + '%' : '0%');
    });
  }
  function syncPickBtn(){
    const pb = $('#vcPickBtn');
    if (!pb) return;
    const isCur = pickRunActive && pb.dataset.id === curId;
    const on = isCur && !audio.paused && !audio.ended;
    pb.classList.toggle('on', on);
    pb.innerHTML = (on ? VC_ICO.pause : VC_ICO.play) + '<span>' + (on ? '정지' : '듣기') + '</span>';
    if (on){
      const t = tracks.find(x => x.id === curId);
      const dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (t && t.duration || 0);
      const pct = dur > 0 ? Math.max(0, Math.min(100, (audio.currentTime || 0) / dur * 100)) : 0;
      pb.style.setProperty('--pick-p', pct.toFixed(1) + '%');
    } else {
      pb.style.setProperty('--pick-p', '0%');
    }
  }
  function syncDetailNav(){
    const dPrev = $('#vcDPrev'), dNext = $('#vcDNext');
    if (!dPrev && !dNext) return;
    const visList = tracks.filter(x => !x.hidden).slice().reverse();
    const navIdx = visList.findIndex(x => x.id === detailId);
    const prevT = (navIdx >= 0 && visList.length >= 2) ? (visList[navIdx - 1] || null) : null;
    const nextT = (navIdx >= 0 && visList.length >= 2) ? (visList[navIdx + 1] || null) : null;
    if (dPrev){
      dPrev.disabled = !prevT;
      dPrev.dataset.id = prevT ? prevT.id : '';
      dPrev.setAttribute('aria-label', prevT ? ('이전 곡 ' + (prevT.title || '무제')) : '이전 곡 없음');
    }
    if (dNext){
      dNext.disabled = !nextT;
      dNext.dataset.id = nextT ? nextT.id : '';
      dNext.setAttribute('aria-label', nextT ? ('다음 곡 ' + (nextT.title || '무제')) : '다음 곡 없음');
    }
  }
  function openDetail(id, keepScroll){
    const t = tracks.find(x => x.id === id); if (!t) return;
    detailId = id; navView('detail');
    const d = $('#vcDetail'); d.textContent = '';
    const wrap = document.createElement('div'); wrap.className = 'vc-detail';
    const nav = document.createElement('div'); nav.className = 'vc-dnav';
    const back = document.createElement('button'); back.type = 'button'; back.className = 'vc-btn sm';
    back.innerHTML = VC_ICO.back + ' 목록'; back.addEventListener('click', backToList);
    const pnWrap = document.createElement('div'); pnWrap.className = 'vc-dnav-pn';
    const goNav = (btn) => {
      const targetId = btn && btn.dataset.id;
      if (!targetId) return;
      /* 내용 이전·다음은 글만 넘겨 봅니다. 재생과 재생 목록은 건드리지 않습니다. */
      openDetail(targetId);
    };
    const dPrev = document.createElement('button'); dPrev.type = 'button'; dPrev.className = 'vc-btn sm'; dPrev.id = 'vcDPrev';
    dPrev.innerHTML = VC_ICO.back + ' 이전';
    dPrev.addEventListener('click', () => { syncDetailNav(); goNav(dPrev); });
    const dNext = document.createElement('button'); dNext.type = 'button'; dNext.className = 'vc-btn sm'; dNext.id = 'vcDNext';
    dNext.innerHTML = '다음 ' + '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(180deg)"><path d="m15 18-6-6 6-6"/></svg>';
    dNext.addEventListener('click', () => { syncDetailNav(); goNav(dNext); });
    pnWrap.append(dPrev, dNext);
    nav.append(back, pnWrap);
    const lc = document.createElement('div'); lc.className = 'vc-lyric-card'; if (t && t.bg) lc.style.setProperty('--vc-bg', `url("./${t.bg}")`);
    const trow = document.createElement('div'); trow.className = 'vc-dtrow';
    const h = document.createElement('h3'); h.className = 'vc-dtitle'; h.textContent = t.title || '무제'; trow.appendChild(h);
    trow.appendChild(makeLike(t.id)); lc.appendChild(trow);
    const meta = document.createElement('div'); meta.className = 'vc-dmeta';
    meta.textContent = (t.author || '익명') + (t.date ? ' · ' + t.date : ''); lc.appendChild(meta);
    const ll = document.createElement('p'); ll.className = 'vc-lyric-lbl';
    ll.textContent = t.kind === 'narration' ? '쓴 글 · 낭독' : '쓴 글 · 가사';
    if (t.vocal === 'female' || t.vocal === 'male' || t.vocal === 'duet'){ const v = document.createElement('span'); v.className = 'vc-tag'; v.style.marginLeft = '8px'; v.style.letterSpacing = '0'; v.textContent = t.vocal === 'male' ? '남성' : (t.vocal === 'duet' ? '혼성' : '여성'); ll.appendChild(v); }
    if (t.mood){ const g = document.createElement('span'); g.className = 'vc-tag'; g.style.marginLeft = '8px'; g.style.letterSpacing = '0'; g.textContent = t.mood; ll.appendChild(g); }
    lc.appendChild(ll);
    const ly = document.createElement('p'); ly.className = 'vc-lyric'; ly.id = 'vcLyric';
    const _vp = window.VoiceCues ? window.VoiceCues.buildLyricParts(t) : null;
    if (_vp && _vp.mode === 'lines'){
      ly.dataset.cueMode = 'lines';
      _vp.items.forEach(it => { const sp = document.createElement('span'); sp.className = 'vc-cue'; sp.dataset.line = it.line; sp.textContent = it.line ? it.text : '\u00a0'; ly.appendChild(sp); });
    }
    else if (_vp && _vp.mode === 'inline'){
      ly.dataset.cueMode = 'inline';
      _vp.items.forEach(it => { const sp = document.createElement('span'); sp.className = 'vc-cue vc-cue-inline'; sp.dataset.t = it.t || 0; sp.dataset.line = it.line; sp.textContent = it.text + ' '; ly.appendChild(sp); });
    }
    else if (String(t.lyrics || '').trim()) ly.textContent = t.lyrics;
    else { ly.classList.add('is-none'); ly.textContent = '가사 없이 조용한 멜로디로 빚은 곡입니다.'; }
    lc.appendChild(ly);
    const shb = document.createElement('button'); shb.type = 'button'; shb.className = 'vc-share';
    shb.setAttribute('aria-label', '이 곡 공유');
    shb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.8 15.2 6.7M8.3 13.2l6.9 4.1"/></svg><span>공유</span>';
    shb.addEventListener('click', async () => {
      const url = 'https://usinnau.github.io/rest/?mx=' + mixCodeOf(t);
      const text = '음성공양 - ' + (t.title || '무제') + '\n마음쉼터 ' + url;
      if (navigator.share){ try { await navigator.share({ text }); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast('공유 문구를 복사했습니다'); } catch(e){ toast(url); }
    });
    lc.appendChild(shb);
    const mxb = document.createElement('button'); mxb.type = 'button'; mxb.className = 'vc-share vc-mix';
    const inMix = (()=>{ try { return JSON.parse(localStorage.getItem('shimteo.voice.mix')||'[]').includes(t.id); } catch(e){ return false; } })();
    mxb.innerHTML = inMix ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg><span>곡 묶음</span>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h13M4 12h13M4 17h9"/><path d="m17 15 4 2-4 2z" fill="currentColor" stroke="none"/></svg><span>곡 묶음</span>';
    mxb.addEventListener('click', () => { openMix(t.id); mxb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg><span>곡 묶음</span>'; });
    lc.appendChild(mxb);
    startFx(lc, t._effect || '');
    if (t.reqId){
      (async () => {
        try {
          const f = await ctx.readyFirebase(); if (!f) return;
          const snap = await f.getDoc(f.doc(f.db, 'voice_requests', t.reqId));
          if (!snap.exists()) return;
          const x = snap.data() || {};
          if (x.effect && x.effect !== t._effect){ t._effect = x.effect; startFx(lc, x.effect); }
          if (!uidNow() || x.uid !== uidNow()) return;
          const row = document.createElement('div');
          row.style.cssText = 'display:inline-flex;gap:6px;align-items:center;margin-top:14px;margin-left:6px;vertical-align:top';
          const selWrap=document.createElement('span'); selWrap.className='vc-share'; selWrap.style.marginTop='0'; selWrap.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg>'; const sel = document.createElement('select'); sel.style.cssText='border:0;background:transparent;color:inherit;font:inherit;cursor:pointer'; sel.setAttribute('aria-label','화면 효과');
          [['none','효과 없음'],['snow','눈'],['rain','비'],['petal','벚꽃'],['leaf','낙엽'],['star','별빛'],['firefly','반딧불'],['lotus','연꽃잎'],['fog','안개'],['sun','햇살']].forEach(([v,name]) => { const o=document.createElement('option'); o.value=v; o.textContent=name; sel.appendChild(o); });
          sel.value = t._effect || 'none';
          sel.addEventListener('change', async () => {
            const v = sel.value;
            try { const ff = await ctx.readyForWrite(); await ff.updateDoc(ff.doc(ff.db,'voice_requests',t.reqId), { effect:v }); t._effect=v; startFx(lc,v); toast('화면 효과를 바꿨어요'); }
            catch(e){ sel.value = t._effect || 'none'; toast('아직 서버에서 허용되지 않았어요'); }
          });
          const del = document.createElement('button'); del.type='button'; del.className='vc-share'; del.style.marginTop='0'; del.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg><span>곡 삭제</span>'; del.style.color='#B34034';
          del.addEventListener('click', () => {
            const ov=document.createElement('div'); ov.style.cssText='position:fixed;inset:0;z-index:200;background:rgba(16,13,10,.55);display:flex;align-items:center;justify-content:center;padding:20px';
            const box=document.createElement('div'); box.style.cssText='background:var(--card);color:var(--ink);border-radius:16px;padding:20px;text-align:center;max-width:320px;width:100%';
            box.innerHTML='<p style="margin:0 0 16px;font-weight:700">정말 삭제하겠습니까?</p>';
            const yes=document.createElement('button'); yes.type='button'; yes.className='vc-share'; yes.style.margin='0 14px'; yes.style.color='#B34034'; yes.textContent='예';
            const no=document.createElement('button'); no.type='button'; no.className='vc-share'; no.style.margin='0 14px'; no.textContent='아니오';
            no.addEventListener('click',()=>ov.remove());
            yes.addEventListener('click', async () => {
              try { const ff = await ctx.readyForWrite(); await ff.updateDoc(ff.doc(ff.db,'voice_requests',t.reqId), { hiddenByAuthor:true }); t.hidden=true; ov.remove(); toast('삭제했어요'); backToList(); }
              catch(e){ ov.remove(); toast('아직 서버에서 허용되지 않았어요'); }
            });
            box.append(yes,no); ov.appendChild(box); document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
          });
          selWrap.appendChild(sel); row.append(selWrap, del);
          lc.appendChild(row);
        } catch(e){}
      })();
    }

    const pl = document.createElement('div'); pl.className = 'vc-player';
    const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'vc-play'; pb.id = 'vcDPlay'; pb.innerHTML = VC_ICO.play;
    pb.setAttribute('aria-label', (t.title || '무제') + ' 재생'); pb.addEventListener('click', () => { const willPause = (curId === detailId && !audio.paused); playTrack(detailId); coachDone('list'); coachDone('detail'); showVcPop(pb, willPause ? '일시정지' : '재생'); if (bundleEntry && !willPause){ bundleEntry = false; setTimeout(showMiniPick, 400); } });
    const bg = document.createElement('div'); bg.className = 'vc-bar-grid';
    const cur = document.createElement('span'); cur.className = 'vc-time'; cur.id = 'vcDCur'; cur.textContent = '0:00';
    const ds = document.createElement('input'); ds.type = 'range'; ds.className = 'vc-seek'; ds.id = 'vcDSeek'; ds.min = 0; ds.max = t.duration || 1; ds.step = 0.1; ds.value = 0;
    const showSeekTip = (sticky) => {
      if (typeof window.showTapTip !== 'function') return;
      const maxV = Number(ds.max) || 1;
      const val = Math.max(0, Math.min(maxV, Number(ds.value) || 0));
      const r = ds.getBoundingClientRect();
      const ratio = maxV > 0 ? (val / maxV) : 0;
      const x = Math.max(44, Math.min(window.innerWidth - 44, r.left + ratio * r.width));
      const y = Math.max(40, r.top - 10);
      window.showTapTip(ds, fmt(val), 450, { x, y, sticky: !!sticky, progress: ratio });
    };
    ds.addEventListener('pointerdown', () => showSeekTip(true), { passive: true });
    ds.addEventListener('input', () => showSeekTip(true));
    ds.addEventListener('pointerup', () => { if (window.showTapTip && window.showTapTip.hide) window.showTapTip.hide(420); }, { passive: true });
    ds.addEventListener('pointercancel', () => { if (window.showTapTip && window.showTapTip.hide) window.showTapTip.hide(200); }, { passive: true });
    ds.addEventListener('change', () => showSeekTip(false));
    ds.setAttribute('aria-label', '재생 위치');
    ds.addEventListener('input', () => { if (curId === detailId) audio.currentTime = +ds.value || 0; else ds.value = 0; });
    const tot = document.createElement('span'); tot.className = 'vc-time'; tot.id = 'vcDTot'; tot.textContent = t.duration ? fmt(t.duration) : '0:00';
    const lp = document.createElement('button'); lp.type = 'button'; lp.className = 'vc-loop'; lp.id = 'vcDLoop'; lp.setAttribute('aria-pressed', String(loop)); lp.setAttribute('aria-label', '반복 재생'); lp.innerHTML = VC_ICO.loop;
    lp.addEventListener('click', () => { toggleLoop(); coachDone('detail'); showVcPop(lp, loop ? '반복 켬' : '반복 끔'); });
    const dck = document.createElement('button'); dck.type = 'button'; dck.className = 'vc-check'; dck.id = 'vcDCheck';
    dck.style.width = '32px'; dck.style.height = '32px';
    dck.setAttribute('aria-pressed', String(selSet.has(t.id))); dck.setAttribute('aria-label', (t.title || '무제') + ' 선택곡에 넣기');
    dck.innerHTML = VC_ICO.checkMark;
    dck.addEventListener('click', () => {
      const added = !selSet.has(t.id);
      if (!added){ selSet.delete(t.id); if (t.id === curId){ queueOn = false; queueStartId = ''; } }
      else { selSet.add(t.id); if (t.id === curId){ queueOn = true; queueStartId = t.id; } }
      saveSel(); paintSel(); applyLoop(); saveResume(true); syncUI(); coachDone('detail'); showVcPop(dck, added ? '선택곡 담음' : '선택곡 뺌');
    });
    bg.append(cur, ds, tot, lp, dck);
    pl.append(pb, bg);
    wrap.append(nav, lc, pl);
    d.appendChild(wrap);
    showView(); syncUI(); paintLikes(); if (!keepScroll) scrollTop();
    showDailyCoach('detail', [[pb, '재생'], [lp, '반복'], [dck, '선택']]);
  }

  /* ---------- 소리 재생 (한 개의 <audio> 를 함께 씁니다) ---------- */
  function stopOtherSound(){
    try { ctx.radio.stop(); } catch(e){}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch(e){}
    try { document.querySelectorAll('audio').forEach(a => { if (a !== audio && !a.paused) a.pause(); }); } catch(e){}
  }
  const selQueue = () => [...selSet].map(id => tracks.find(t => t.id === id && !t.hidden)).filter(Boolean);
  /* 반복 듣기: 선택곡 1곡이면 그 곡만 계속, 2곡 이상이면 마지막 곡 뒤 처음 곡부터 다시 */
  function applyLoop(){ audio.loop = loop && playTable.length < 2; } /* 반복은 테이블이 한 곡일 때만 그 곡 반복, 두 곡 이상이면 로테이션 전체 반복 */
  function playQueue(fromId){
    if (!playTable.length && selSet.size) playTable = [...selSet];
    if (!playTable.length) return false;
    let ni = tableIdx + 1;
    if (ni >= playTable.length){ if (!loop && fromId) return false; ni = 0; }
    playTrack(playTable[ni], true, true); return true;
  }
  function playTrack(id, fromQueue, nav){
    if (!fromQueue && curId !== id){
      /* 개별 재생: 자동 이어듣기는 켜지 않되, 듣던 곡은 이전 곡으로 남깁니다(네비게이션 기록 분리). */
      shelfRunName = ''; shelfRunIds = []; pickRunActive = false;
      queueOn = false; queueStartId = '';
      if (!curId || tableIdx < 0 || !playTable.length){ playTable = [id]; tableIdx = 0; }
      else {
        const oldIdx = playTable.indexOf(id);
        if (oldIdx >= 0) playTable.splice(oldIdx, 1);
        let insertAt = tableIdx + 1;
        if (oldIdx >= 0 && oldIdx < insertAt) insertAt--;
        playTable.splice(insertAt, 0, id); tableIdx = insertAt;
      }
    }
    const t = tracks.find(x => x.id === id); if (!t) return;
    if (curId === id){
      if (audio.paused){ stopOtherSound(); const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
      else audio.pause();
      return;
    }
    if (fromQueue && curId !== id){
      if (!playTable.length && selSet.size) playTable = [...selSet];
      if (nav && curId && tableIdx >= 0){
        /* 이전·다음·자동 넘어가기도 같은 규칙: 기존 자리를 지우고 현재 곡 뒤로 옮깁니다. */
        const oldIdx = playTable.indexOf(id);
        if (oldIdx >= 0) playTable.splice(oldIdx, 1);
        let insertAt = tableIdx + 1;
        if (oldIdx >= 0 && oldIdx < insertAt) insertAt--;
        playTable.splice(insertAt, 0, id); tableIdx = insertAt;
      } else {
        const ti = playTable.indexOf(id);
        if (ti >= 0) tableIdx = ti;
        else { playTable.splice(tableIdx + 1, 0, id); tableIdx++; }
      }
      queueOn = nav ? queueOn : (!pickRunActive && playTable.length >= 2);
    }
    curId = id; miniClosed = false; stopOtherSound(); preFailId = '';
    const usePre = (preId === id && preUrl) ? preUrl : '';
    audio.src = usePre || t.src; applyLoop();
    if (curBlobUrl && curBlobUrl !== usePre){ try { URL.revokeObjectURL(curBlobUrl); } catch(e){} }
    curBlobUrl = usePre; if (usePre){ preId = ''; preUrl = ''; }
    updateMediaSession(t);
    try { audio.currentTime = 0; } catch(e){}
    const p = audio.play(); if (p && p.catch) p.catch(() => { syncUI(); });
    if (queueOn || loop){
      const watchId = id, startPos = audio.currentTime || 0;
      setTimeout(() => {
        if (curId !== watchId || (!queueOn && !loop)) return;
        if ((audio.currentTime || 0) <= startPos + 0.1){
          const p2 = audio.play(); if (p2 && p2.catch) p2.catch(() => {});
        }
      }, 2500);
    }
    syncUI();
  }
  function toggleLoop(){
    loop = !loop; applyLoop();
    try { localStorage.setItem('shimteo.voice.loop', loop ? '1' : '0'); } catch(e){}
    syncUI();
  }
  /* ---------- 화면 꺼짐 이어듣기: 미디어 세션 + 다음 곡 미리 받기 + 깨어날 때 복구 ---------- */
  let preId = '', preUrl = '', curBlobUrl = '', expectPlay = false, preFailId = '', interruptedBySystem = false;
  function nextQueueId(){
    if (playTable.length < 2) return '';
    const ni = (tableIdx + 1) % playTable.length;
    return playTable[ni] || '';
  }
  function preloadNext(){
    const nid = nextQueueId();
    if (!nid || nid === curId || nid === preId || nid === preFailId) return;
    const t = tracks.find(x => x.id === nid && !x.hidden); if (!t) return;
    if (preUrl){ try { URL.revokeObjectURL(preUrl); } catch(e){} preUrl = ''; }
    preId = nid;
    fetch(t.src, { cache: 'force-cache' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
      .then(b => { if (preId !== nid) return; if (preUrl){ try { URL.revokeObjectURL(preUrl); } catch(e){} } preUrl = URL.createObjectURL(b); })
      .catch(() => { if (preId === nid){ preId = ''; setTimeout(preloadNext, 3000); } });
  }
  function updateMediaSession(t){
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title || '무제', artist: t.author || '마음쉼터', album: '마음쉼터 음성공양', artwork: [{ src: './images/icon-192.png', sizes: '192x192', type: 'image/png' }] });
      navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
      navigator.mediaSession.setActionHandler('play', () => { expectPlay = true; const p = audio.play(); if (p && p.catch) p.catch(() => {}); });
      navigator.mediaSession.setActionHandler('pause', () => { expectPlay = false; audio.pause(); });
      navigator.mediaSession.setActionHandler('nexttrack', () => { if (playTable.length >= 2){ const ni = (tableIdx + 1) % playTable.length; playTrack(playTable[ni], true, true); } });
      navigator.mediaSession.setActionHandler('seekbackward', d => { try { audio.currentTime = Math.max(0, audio.currentTime - ((d && d.seekOffset) || 10)); } catch(e){} });
      navigator.mediaSession.setActionHandler('seekforward', d => { try { audio.currentTime = Math.min(audio.duration || audio.currentTime + 10, audio.currentTime + ((d && d.seekOffset) || 10)); } catch(e){} });
      navigator.mediaSession.setActionHandler('seekto', d => { if (d && isFinite(d.seekTime)){ try { audio.currentTime = d.seekTime; } catch(e){} } });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (playTable.length < 2) return;
        let pi = tableIdx - 1; if (pi < 0) pi = playTable.length - 1;
        playTrack(playTable[pi], true, true);
      });
    } catch(e){}
  }
  function updatePositionState(){
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    try { navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate || 1, position: Math.min(audio.currentTime || 0, audio.duration) }); } catch(e){}
  }
  /* 지원하는 브라우저에서는 음악 재생 세션임을 선언합니다. 통화 같은 외부 중단 뒤 복귀 신호를 받으면 이어 재생합니다. */
  try {
    if ('audioSession' in navigator){
      navigator.audioSession.type = 'playback';
      navigator.audioSession.addEventListener('statechange', () => {
        if (navigator.audioSession.state === 'interrupted'){ if (!audio.paused || expectPlay) interruptedBySystem = true; return; }
        if (navigator.audioSession.state === 'active' && interruptedBySystem){
          interruptedBySystem = false;
          if (expectPlay && audio.paused){ const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
        }
      });
    }
  } catch(e){}
  audio.addEventListener('play', () => { expectPlay = true; const t = tracks.find(x => x.id === curId); if (t) updateMediaSession(t); updatePositionState(); });
  audio.addEventListener('pause', () => { if (!audio.ended && !interruptedBySystem) expectPlay = false; if ('mediaSession' in navigator){ try { navigator.mediaSession.playbackState = 'paused'; } catch(e){} } updatePositionState(); });
  audio.addEventListener('loadedmetadata', updatePositionState);
  audio.addEventListener('seeked', updatePositionState);
  audio.addEventListener('ratechange', updatePositionState);
  setInterval(() => { if (playTable.length >= 2 && !audio.paused && isFinite(audio.duration) && audio.duration && audio.duration - audio.currentTime <= 20) preloadNext(); }, 5000);
  audio.addEventListener('timeupdate', () => {
    if (playTable.length < 2 || audio.paused || !isFinite(audio.duration) || !audio.duration) return;
    if (audio.duration - audio.currentTime <= 20) preloadNext();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden'){ if (!audio.paused && !audio.ended) expectPlay = true; return; }
    if ((!queueOn && !loop) || !curId) return;
    if (audio.ended){ playQueue(curId); return; }
    if (expectPlay && audio.paused){ const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
  });
  // [낭독 전용] 긴 줄은 그 줄이 나오는 시간(시작~다음 줄)에 맞춰 흘립니다. 일시정지하면 함께 멈춥니다.
  function setFlowNarration(el, text, start, end, flowOut){
    if (!el) return;
    const key = text + '|' + start + '|' + end + '|' + (flowOut ? 1 : 0);
    /* 지난 대목이 뒤늦게 다시 들어오면 무시합니다 (되감은 경우만 허용) */
    if (text && el._flowStart != null && start < el._flowStart && (audio.currentTime || 0) >= el._flowStart - 1) return;
    if (text) el._flowStart = start;
    if (el.dataset.flowKey !== key){
      el.dataset.flowKey = key;
      if (el._flowAnim){ try { el._flowAnim.cancel(); } catch(e){} el._flowAnim = null; }
      if (!text){ el.textContent = ''; el._flowSpan = null; return; }
      /* 글자 상자를 재사용해 전 대목이 잔상으로 다시 뜨지 않게 합니다 */
      let sp = el._flowSpan;
      if (!sp || sp.parentNode !== el){
        el.textContent = '';
        sp = document.createElement('span'); sp.className = 'vc-flow';
        el.appendChild(sp); el._flowSpan = sp;
      }
      sp.textContent = text;
      sp.style.transform = 'translateX(24px)';
      /* 다음 프레임까지 기다리지 않고 바로 재어 붙입니다. 대목이 바뀔 때 떨림이 생기지 않습니다 */
      const dist = Math.round(sp.getBoundingClientRect().width) - el.clientWidth;
      const span = Math.max(0.5, (end || 0) - (start || 0));
      /* 긴 대목일수록 조금 빨리 지나가고, 뒷부분이 가운데 쪽으로 오도록 더 밀어 줍니다 */
      const perChar = text.length > 34 ? 0.16 : 0.20;
      /* 마지막 대목은 멈추지 않고 끝까지 흘러 사라집니다 */
      const dur = flowOut ? Math.max(span, text.length * perChar + 1.2)
                          : Math.min(span * 0.88, Math.max(1.6, text.length * perChar));
      /* 오른쪽 버튼에 조그만 닿아도(24px 시작 여백 포함) 바로 길다고 판단해 부드럽게 흘립니다 */
      if ((dist > -24 || flowOut) && sp.animate){
        const endX = flowOut ? (-Math.round(sp.getBoundingClientRect().width) - 24)
                             : (-Math.max(12, dist) - Math.min(90, Math.round(Math.max(0, dist) * 0.3) + 16));
        /* 대목이 바뀌면 잠깐 가만히 있다가, 가사가 맞을 때부터 흘러갑니다 */
        el._flowAnim = sp.animate(
          [{ transform:'translateX(24px)', offset:0 },
           { transform:'translateX(24px)', offset:0.12 },
           { transform:'translateX(' + endX + 'px)', offset:1 }],
          { duration: dur * 1000, fill:'both', easing:'linear' });
      } else if (dist < -24){
        sp.style.transform = 'translateX(' + Math.round(-dist / 2) + 'px)';
      }
      return;
    }
    syncFlow(el, start);
  }
  // [노래 전용] 낭독 흐름을 복사한 본. 노래는 음을 길게 끌고 속도가 일정하지 않아 글자 수 계산이 어긋나므로, cues 구간 전체에 맞춰 처음부터 천천히 흘립니다. 앞당김·멈춤 구간 없음.
  function setFlowSong(el, text, start, end, flowOut){
    if (!el) return;
    const key = text + '|' + start + '|' + end + '|' + (flowOut ? 1 : 0);
    /* 지난 대목이 뒤늦게 다시 들어오면 무시합니다 (되감은 경우만 허용) */
    if (text && el._flowStart != null && start < el._flowStart && (audio.currentTime || 0) >= el._flowStart - 1) return;
    if (text) el._flowStart = start;
    if (el.dataset.flowKey !== key){
      el.dataset.flowKey = key;
      if (el._flowAnim){ try { el._flowAnim.cancel(); } catch(e){} el._flowAnim = null; }
      if (!text){ el.textContent = ''; el._flowSpan = null; return; }
      /* 글자 상자를 재사용해 전 대목이 잔상으로 다시 뜨지 않게 합니다 */
      let sp = el._flowSpan;
      if (!sp || sp.parentNode !== el){
        el.textContent = '';
        sp = document.createElement('span'); sp.className = 'vc-flow';
        el.appendChild(sp); el._flowSpan = sp;
      }
      sp.textContent = text;
      sp.style.transform = 'translateX(24px)';
      /* 다음 프레임까지 기다리지 않고 바로 재어 붙입니다. 대목이 바뀔 때 떨림이 생기지 않습니다 */
      const dist = Math.round(sp.getBoundingClientRect().width) - el.clientWidth;
      const span = Math.max(0.5, (end || 0) - (start || 0));
      /* 노래는 cues 구간 전체를 흐름 시간으로 씁니다 */
      const dur = Math.max(0.5, span);
      /* 오른쪽 버튼에 조그만 닿아도(24px 시작 여백 포함) 바로 길다고 판단해 부드럽게 흘립니다 */
      if ((dist > -24 || flowOut) && sp.animate){
        const endX = flowOut ? (-Math.round(sp.getBoundingClientRect().width) - 24)
                             : (-Math.max(12, dist) - 16);
        el._flowAnim = sp.animate(
          [{ transform:'translateX(24px)', offset:0 },
           { transform:'translateX(' + endX + 'px)', offset:1 }],
          { duration: dur * 1000, fill:'both', easing:'linear' });
      } else if (dist < -24){
        sp.style.transform = 'translateX(' + Math.round(-dist / 2) + 'px)';
      }
      return;
    }
    syncFlow(el, start);
  }
  function syncFlow(el, start){
    const anim = el._flowAnim; if (!anim) return;
    if (audio.paused || audio.ended){ try { anim.pause(); } catch(e){} }
    else if (anim.playState === 'paused'){ try { anim.play(); } catch(e){} } /* 끝난 흐름을 다시 재생하지 않습니다 */
  }
  let cueGuard = { id:'', idx:-1, pos:0 };
  function cueAt(t){
    if (!t || !Array.isArray(t.cues) || !t.cues.length || audio.ended) return null;
    const pos = (audio.currentTime || 0) + (t.kind === 'narration' ? 0.6 : 0); let idx = -1; /* 낭독만 다음 대목을 소리보다 살짝 먼저, 노래는 도반이 직접 맞춘 cues 그대로 */
    t.cues.forEach((c, i) => { if (pos >= (+c[0] || 0)) idx = i; });
    /* 경계에서 지난 대목이 한 번 더 뜨지 않게, 되감기가 아니면 대목은 앞으로만 갑니다 */
    if (cueGuard.id === t.id && pos >= cueGuard.pos - 0.5 && idx < cueGuard.idx) idx = cueGuard.idx;
    cueGuard = { id:t.id, idx:idx, pos:pos };
    if (idx < 0) return null;
    const start = +t.cues[idx][0] || 0;
    const end = idx + 1 < t.cues.length ? (+t.cues[idx + 1][0] || start + 4) : (t.duration || start + 6);
    return { line: t.cues[idx][1] || '', start: start, end: Math.max(end, start + 0.5), last: idx === t.cues.length - 1 };
  }
  let cueIdx = -1;
  function paintCues(){
    // 가사는 미니 플레이어와 상세에서만 표시합니다. 제목 카드는 리모콘 역할만 합니다.
    const ly = $('#vcLyric'); if (!ly) return;
    const spans = ly.querySelectorAll('.vc-cue'); if (!spans.length) return;
    const dt = tracks.find(x => x.id === detailId);
    const pos = (view === 'detail' && detailId === curId && audio.readyState >= 1) ? (audio.currentTime || 0) + (dt && dt.kind === 'narration' ? 0.5 : 0) : -1; /* 형광펜 앞당김은 낭독만 0.5초, 노래는 없음 */
    ly.classList.toggle('sync', pos >= 0);
    const cues = (dt && Array.isArray(dt.cues)) ? dt.cues : [];
    const _cueMode = ly.dataset.cueMode || (spans[0] && spans[0].classList.contains('vc-cue-inline') ? 'inline' : 'lines');
    const _picked = window.VoiceCues
      ? window.VoiceCues.pickActiveCue(_cueMode, Array.from(spans, sp => sp.dataset.line || ''), window.VoiceCues.normCues(cues), pos)
      : { cueIdx: -1, onIdx: -1 };
    const idx = _picked.cueIdx;
    const onIdx = _picked.onIdx;
    spans.forEach((sp, i) => {
      sp.classList.toggle('on', i === onIdx); sp.classList.toggle('done', onIdx > i);

    });
    if (idx !== cueIdx){ cueIdx = idx; if (onIdx >= 0 && !audio.paused) spans[onIdx].scrollIntoView({ block:'nearest', behavior:'smooth' }); }
  }
  const RESUME_LS = 'shimteo.voice.resume';
  let resumeSavedPos = -10;
  function saveResume(force){
    if (!curId) return;
    const pos = audio.currentTime || 0;
    if (!force && Math.abs(pos - resumeSavedPos) < 2) return;
    resumeSavedPos = pos;
    let mode = 'single', list = [], shelfName = '';
    if (shelfRunName && shelfRunIds.length){ mode = 'shelf'; shelfName = shelfRunName; list = [...shelfRunIds]; }
    else if (pickRunActive){ mode = 'pick'; list = [curId]; }
    else if (queueOn && selSet.size){ mode = 'sel'; list = [...selSet]; }
    else if (playTable.length >= 2){ mode = 'hist'; list = [...playTable]; }
    try { localStorage.setItem(RESUME_LS, JSON.stringify({ id: curId, pos, ts: Date.now(), mode, shelfName, list, queueStart: queueStartId, todayMind: todayMindId, playing: !audio.paused })); } catch(e){}
  }
  function clearResume(){ try { localStorage.removeItem(RESUME_LS); } catch(e){} }
  function restoreResume(){
    let r = null;
    try { r = JSON.parse(localStorage.getItem(RESUME_LS) || 'null'); } catch(e){}
    if (!r || !r.id || Date.now() - (r.ts || 0) > 24 * 3600 * 1000){ if (r) clearResume(); return; }
    return loadTracks().then(() => {
      if (curId) return;
      const t = tracks.find(x => x.id === r.id && !x.hidden); if (!t){ clearResume(); return; }
      curId = t.id; miniClosed = false; resumeRestored = true;
      const mode = r.mode || (Array.isArray(r.queue) && r.queue.length ? 'sel' : 'single');
      const liveIds = (arr) => Array.isArray(arr) ? arr.filter(id => tracks.some(x => x.id === id && !x.hidden)) : [];
      if (mode === 'shelf' && r.shelfName){
        const ids = liveIds(r.list);
        if (ids.length){
          shelfRunName = r.shelfName; shelfRunIds = ids; playTable = [...ids];
          tableIdx = Math.max(0, ids.indexOf(t.id));
          queueOn = ids.length >= 2; queueStartId = ''; pickRunActive = false;
        }
      } else if (mode === 'pick'){
        shelfRunName = ''; shelfRunIds = []; pickRunActive = true;
        playTable = [t.id]; tableIdx = 0; queueOn = false; queueStartId = '';
      } else if (mode === 'sel'){
        const ids = liveIds(r.list && r.list.length ? r.list : r.queue);
        if (ids.length){
          shelfRunName = ''; shelfRunIds = []; pickRunActive = false;
          selSet = new Set(ids); saveSel();
          playTable = [...ids]; tableIdx = Math.max(0, ids.indexOf(t.id));
          queueOn = true; queueStartId = r.queueStart || '';
        }
      } else if (mode === 'hist'){
        const ids = liveIds(r.list);
        shelfRunName = ''; shelfRunIds = []; pickRunActive = false;
        playTable = ids.length ? [...ids] : [t.id];
        tableIdx = Math.max(0, playTable.indexOf(t.id));
        queueOn = false; queueStartId = '';
      } else {
        shelfRunName = ''; shelfRunIds = []; pickRunActive = false;
        playTable = [t.id]; tableIdx = 0; queueOn = false; queueStartId = '';
        if (r.todayMind === t.id) todayMindId = t.id;
      }
      audio.preload = 'metadata'; audio.src = t.src; applyLoop();
      const seek = () => { try { audio.currentTime = Math.min(r.pos || 0, Math.max(0, (audio.duration || t.duration || 0) - 1)); } catch(e){} syncUI(); updateMini(); };
      if (audio.readyState >= 1) seek();
      else audio.addEventListener('loadedmetadata', seek, { once: true });
      renderList(); syncUI(); updateMini();
    });
  }
  function syncTime(){
    const t = tracks.find(x => x.id === curId); if (!t) return;
    const dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (t.duration || 0);
    const pos = audio.currentTime || 0;
    const pkBtn = $('#vcPickBtn');
    if (pkBtn && pickRunActive && pkBtn.dataset.id === curId && !audio.paused && !audio.ended){
      pkBtn.style.setProperty('--pick-p', (dur > 0 ? Math.max(0, Math.min(100, pos / dur * 100)) : 0).toFixed(1) + '%');
    }
    syncShelfAllBar();
    const rPct = dur > 0 ? Math.max(0, Math.min(100, pos / dur * 100)) : 0;
    panelEl.querySelectorAll('.vc-row.on .vc-play').forEach(el => el.style.setProperty('--ring-p', rPct.toFixed(1) + '%'));
    syncRandomRing();
    if (view === 'detail' && detailId === curId){
      const s = $('#vcDSeek'); if (s){ s.max = dur || 1; s.value = pos; }
      const c = $('#vcDCur'); if (c) c.textContent = fmt(pos);
      const o = $('#vcDTot'); if (o) o.textContent = fmt(dur);
    }
    paintMiniProgress(); paintCues(); saveResume(false); if (!mini.hidden) updateMini();
  }
  function paintNow(){
    const box = $('#vcNow'); if (!box) return;
    const t = tracks.find(x => x.id === curId);
    if (!t || audio.ended){ box.hidden = true; return; }
    box.hidden = false;
    box.classList.toggle('paused', audio.paused);
    const tin = $('#vcNowTIn'), tt = $('#vcNowT');
    if (!tt._bound){ tt._bound = true; tt.addEventListener('click', () => { if (curId) openDetail(curId); }); }
    if (tin.textContent !== (t.title || '무제')) tin.textContent = t.title || '무제';
    const over = tin.scrollWidth - tt.clientWidth;
    tt.classList.toggle('marquee', over > 4);
    if (over > 4) tt.style.setProperty('--vc-flow-x', (-over) + 'px');
    const pv = $('#vcPrev');
    /* 기준 목록 하나로 이전·다음을 정합니다: 선택곡 연속이면 선택 순서, 아니면 최신 순서 */
    const basis = playTable.map(id => tracks.find(x => x.id === id && !x.hidden)).filter(Boolean);
    const bi = tableIdx;
    let prev = null, next = null;
    if (bi >= 0 && basis.length >= 2){
      prev = basis[bi - 1] || basis[basis.length - 1];
      next = basis[bi + 1] || basis[0];
      if (prev && prev.id === curId) prev = null;
      if (next && next.id === curId) next = null;
    }
    pv.hidden = !prev;
    pv.dataset.id = prev ? prev.id : '';
    if (prev){ pv.textContent = '이전 · ' + (prev.title || '무제'); pv.setAttribute('aria-label', '이전 곡 ' + (prev.title || '무제') + ' 재생'); }
    if (!pv._bound){ pv._bound = true; pv.addEventListener('click', () => { const id = pv.dataset.id; if (id){ playTrack(id, true, true); if (view === 'detail') openDetail(id); } }); }
    const nx = $('#vcNext');
    nx.hidden = !next;
    nx.dataset.id = next ? next.id : '';
    if (next){ nx.textContent = '다음 · ' + (next.title || '무제'); nx.setAttribute('aria-label', '다음 곡 ' + (next.title || '무제') + ' 재생'); }
    if (!nx._bound){ nx._bound = true; nx.addEventListener('click', () => { const id = nx.dataset.id; if (id){ playTrack(id, true, true); if (view === 'detail') openDetail(id); } }); }
  }
  function syncUI(){
    const playing = !audio.paused && !audio.ended;
    paintNow();
    panelEl.querySelectorAll('.vc-row').forEach(r => {
      const on = r.dataset.id === curId;
      r.classList.toggle('on', on);
      r.classList.toggle('playing', on && playing);
      const t = tracks.find(x => x.id === r.dataset.id) || {};
      const pb = r.querySelector('.vc-play');
      pb.innerHTML = (on && playing) ? VC_ICO.pause : VC_ICO.play;
      pb.setAttribute('aria-label', (t.title || '무제') + ((on && playing) ? ' 일시정지' : ' 재생'));
    });
    const dp = $('#vcDPlay');
    if (dp){
      const p2 = curId === detailId && playing;
      dp.innerHTML = p2 ? VC_ICO.pause : VC_ICO.play;
      const dt = tracks.find(x => x.id === detailId) || {};
      dp.setAttribute('aria-label', (dt.title || '무제') + (p2 ? ' 일시정지' : ' 재생'));
    }
    const dl = $('#vcDLoop'); if (dl) dl.setAttribute('aria-pressed', String(loop));
    const dc = $('#vcDCheck'); if (dc) dc.setAttribute('aria-pressed', String(selSet.has(detailId)));
    syncPickBtn();
    syncShelfAllBar();
    const ringPct = (!audio.ended && curId) ? (() => {
      const x = tracks.find(k => k.id === curId);
      const d = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (x && x.duration || 0);
      return d > 0 ? Math.max(0, Math.min(100, (audio.currentTime || 0) / d * 100)) : 0;
    })() : 0;
    panelEl.querySelectorAll('.vc-row.on .vc-play').forEach(el => el.style.setProperty('--ring-p', ringPct.toFixed(1) + '%'));
    syncRandomRing();
    if (miniPickEl && !miniPickEl.hidden) paintMiniPick();
    syncDetailNav();
    miniLoop.setAttribute('aria-pressed', String(loop));
    syncTime(); paintCues(); updateMini();
  }
  /* 미니 플레이어: 재생 중이고 ‘음성공양간’ 밖에 있을 때만 보입니다.
     탭을 옮기면 index.html 이 그 탭을 먼저 숨기고 close() 를 부르지만,
     혹시 close() 를 거치지 않고 패널이 여닫혀도 hidden 속성 변화를 지켜 바로 따라갑니다. */
  function paintMiniProgress(){
    if (mini.hidden) return;
    const t = tracks.find(x => x.id === curId);
    const dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (t && t.duration ? t.duration : 0);
    const pos = audio.currentTime || 0;
    const pct = dur > 0 ? Math.max(0, Math.min(100, pos / dur * 100)) : 0;
    miniProg.style.width = pct.toFixed(2) + '%';
  }
  let miniClosed = false, miniShown = false;
  function updateMini(){
    if (miniLeaving) return;
    const t = tracks.find(x => x.id === curId);
    const playing = !!t && !audio.paused && !audio.ended;
    /* 뜨는 조건은 재생 중(또는 이어듣기), 음성공양 안 글쓰기 중에도 보이며 한 번 뜨면 일시정지해도 남아 있습니다 */
    const show = !!t && !miniClosed && (playing || resumeRestored || miniShown);
    if (show) miniShown = true;
    if (show){
      const title = t.title || '무제';
      const cue = cueAt(t);
      const label = (cue && cue.line) || title;
      if (mini.hidden){ mini.classList.add('leaving'); mini.hidden = false; document.body.classList.add('vc-mini-on'); requestAnimationFrame(() => requestAnimationFrame(() => mini.classList.remove('leaving'))); }
      (t.kind === 'narration' ? setFlowNarration : setFlowSong)(miniTitle, label, cue ? cue.start : 0, cue ? cue.end : 0, !!(cue && cue.last));
      miniMain.setAttribute('aria-label', title + ' · 음성공양으로 돌아가기');
      miniPause.innerHTML = playing ? VC_ICO.pause : VC_ICO.play;
      const ar = mini.querySelector('#vcMiniArrow'); if (ar) ar.hidden = !(resumeRestored && !playing);
      miniPause.setAttribute('aria-label', playing ? '일시정지' : '재생');
      miniLoop.setAttribute('aria-pressed', String(loop));
      if (mini.hidden){ mini.classList.add('leaving'); mini.hidden = false; document.body.classList.add('vc-mini-on'); requestAnimationFrame(() => requestAnimationFrame(() => mini.classList.remove('leaving'))); }
      paintMiniProgress();
    } else if (!mini.hidden){
      mini.hidden = true;
      document.body.classList.remove('vc-mini-on');
    }
  }
  const scrubEl = mini.querySelector('#vcMiniTitle') || miniMain;
  let mmStartX = 0, mmStartT = 0, mmTargetT = 0, mmDragging = false, mmSuppressClick = false;
  scrubEl.style.touchAction = 'none';
  scrubEl.addEventListener('pointerdown', (e) => {
    if (!curId || !audio.duration) return;
    mmStartX = e.clientX;
    mmStartT = audio.currentTime || 0;
    mmTargetT = mmStartT;
    mmDragging = false;
    mmSuppressClick = false;
  });
  scrubEl.addEventListener('pointermove', (e) => {
    if (!curId || !audio.duration || !mmStartX) return;
    const dx = e.clientX - mmStartX;
    if (!mmDragging && Math.abs(dx) >= 8){
      mmDragging = true;
      mmSuppressClick = true;
      try { scrubEl.setPointerCapture(e.pointerId); } catch(err){}
    }
    if (!mmDragging) return;
    const r = scrubEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    mmTargetT = ratio * audio.duration;
    if (typeof window.showTapTip === 'function'){
      const x = Math.max(52, Math.min(window.innerWidth - 52, e.clientX));
      const y = Math.max(40, r.top - 12);
      window.showTapTip(scrubEl, fmt(mmTargetT) + ' / ' + fmt(audio.duration), 0, { x, y, sticky: true, progress: ratio });
    }
  });
  const mmEnd = () => {
    mmStartX = 0;
    if (mmDragging){
      mmDragging = false;
      try { audio.currentTime = mmTargetT; } catch(err){}
      if (window.showTapTip && window.showTapTip.hide) window.showTapTip.hide(360);
      syncUI(); updateMini();
    }
  };
  scrubEl.addEventListener('pointerup', mmEnd);
  scrubEl.addEventListener('pointercancel', mmEnd);
  let miniPickEl = null;
  function closeMiniPick(){ if (miniPickEl) miniPickEl.hidden = true; }
  function miniPickData(){
    const curTr = curId ? tracks.find(x => x.id === curId) : null;
    const q = playTable.map(id => tracks.find(x => x.id === id && !x.hidden)).filter(Boolean);
    return { q: q.length ? q : (curTr ? [curTr] : []), tagTxt: 'LIST · 재생 순서' };
  }
  function removeFromTable(id){
    const i = playTable.indexOf(id);
    if (i < 0) return;
    const wasCur = id === curId;
    const wasPlaying = !audio.paused && !audio.ended;
    playTable.splice(i, 1);
    ringIds = ringIds.filter(x => x !== id);
    if (preId === id){ preId = ''; if (preUrl){ try { URL.revokeObjectURL(preUrl); } catch(e){} preUrl = ''; } }
    if (!playTable.length){
      queueOn = false; tableIdx = -1;
      audio.pause(); curId = ''; clearResume();
      applyLoop(); syncUI(); updateMini(); return;
    }
    if (i < tableIdx) tableIdx--;
    if (wasCur){
      tableIdx = Math.min(i, playTable.length - 1);
      const nid = playTable[tableIdx];
      curId = '';
      playTrack(nid, true, true);
      if (!wasPlaying) audio.pause();
    } else {
      tableIdx = playTable.indexOf(curId);
      applyLoop(); saveResume(true); syncUI(); updateMini();
    }
  }
  function paintMiniPick(){
    if (!miniPickEl) return;
    const { q, tagTxt } = miniPickData();
    if (!q.length){ closeMiniPick(); return; }
    miniPickEl.textContent = '';
    const tag = document.createElement('span');
    tag.className = 'vc-mini-pick-tag';
    tag.textContent = tagTxt;
    const listBox = document.createElement('div');
    listBox.className = 'vc-mini-pick-list';
    let onBtn = null;
    q.forEach((tr, idx) => {
      const row = document.createElement('div');
      row.className = 'vc-mini-pick-row';
      const btn = document.createElement('button');
      btn.type = 'button';
      if (tr.id === curId){ btn.className = 'on'; onBtn = btn; }
      btn.textContent = (idx + 1) + '. ' + (tr.title || '무제');
      btn.addEventListener('click', () => {
        playTrack(tr.id, true, true);
        if (vcOpen && view === 'detail') openDetail(tr.id);
        closeMiniPick();
      });
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'vc-mini-x';
      x.textContent = '×';
      x.setAttribute('aria-label', (tr.title || '무제') + ' 재생 목록에서 빼기');
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        removeFromTable(tr.id);
        paintMiniPick();
      });
      row.append(btn, x);
      listBox.appendChild(row);
    });
    miniPickEl.append(tag, listBox);
    if (onBtn) try { onBtn.scrollIntoView({ block: 'nearest' }); } catch(e){}
  }
  function toggleMiniPick(){
    const { q } = miniPickData();
    if (!q.length){ closeMiniPick(); return; }
    if (!miniPickEl){
      miniPickEl = document.createElement('div');
      miniPickEl.className = 'vc-mini-pick';
      miniPickEl.hidden = true;
      miniPickEl.setAttribute('role', 'menu');
      miniPickEl.setAttribute('aria-label', '선택곡 고르기');
      document.body.appendChild(miniPickEl);
      document.addEventListener('click', (ev) => {
        if (!miniPickEl || miniPickEl.hidden) return;
        if (miniPickEl.contains(ev.target) || (ev.target.closest && ev.target.closest('.vc-mini-ico'))) return;
        closeMiniPick();
      });
    }
    if (!miniPickEl.hidden){ closeMiniPick(); return; }
    const mr = mini.getBoundingClientRect();
    document.body.appendChild(miniPickEl);
    miniPickEl.style.bottom = Math.max(52, window.innerHeight - mr.top + 2) + 'px';
    miniPickEl.hidden = false;
    paintMiniPick();
  }
  function showMiniPick(){ if (!miniPickEl || miniPickEl.hidden) toggleMiniPick(); }
  const miniIcoEl = mini.querySelector('.vc-mini-ico');
  if (miniIcoEl){
    miniIcoEl.style.pointerEvents = 'auto';
    miniIcoEl.style.cursor = 'pointer';
    miniIcoEl.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      toggleMiniPick();
    });
  }
    miniMain.addEventListener('click', (e) => {
    if (mmSuppressClick){ mmSuppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
    const openBtn = document.getElementById('openVoiceTabBtn');
    if (openBtn) openBtn.click();
    if (curId && tracks.some(x => x.id === curId)) openDetail(curId);
    updateMini();
  });
  miniLoop.addEventListener('click', () => { toggleLoop(); showVcPop(miniLoop, loop ? '반복 켬' : '반복 끔'); });
  let vcVol = 1, vcMuted = false, vcTimerMin = 0, vcTimerId = 0;
  function vcPaintDial(el, frac){ const sp = el.querySelector('span'); if (sp) sp.style.transform = 'rotate(' + (180 + frac * 360) + 'deg)'; el.style.borderColor = 'hsl(' + Math.round(38 + frac * 82) + ' 55% 48%)'; }
  const dialVol = mini.querySelector('#vcDialVol'), dialTimer = mini.querySelector('#vcDialTimer'), timerLabel = mini.querySelector('#vcTimerLabel');
  vcPaintDial(dialVol, 1); vcPaintDial(dialTimer, 0);
  function vcDialDrag(el, get, set){
    const center = () => { const r = el.getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; };
    let lastA = 0, sx = 0, sy = 0, moved = false, raw = 0;
    const ang = e => { const [cx, cy] = center(); return Math.atan2(e.clientY - cy, e.clientX - cx); };
    el.addEventListener('pointerdown', e => { lastA = ang(e); sx = e.clientX; sy = e.clientY; moved = false; raw = get(); el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      if (!e.buttons) return;
      if (!moved && Math.hypot(e.clientX-sx, e.clientY-sy) < 8) return; moved = true;
      let d = ang(e) - lastA; lastA = ang(e);
      if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      raw = Math.max(0, Math.min(1, raw + d / (Math.PI * 2))); set(raw);
    });
  }
  function vcPaintVolIcon(v){
    const waves = miniVol.querySelectorAll('.vc-volwave');
    waves.forEach((w,i)=>{ w.style.opacity = v >= (i+1)*0.3 ? '1' : '.15'; });
    miniVol.classList.toggle('muted', v===0 || vcMuted);
  }
  vcDialDrag(dialVol, () => vcMuted?0:(vcVol===0?0:1/12+vcVol*11/12), v => { const rawV=v; v = v < 1/12 ? 0 : Math.round((v-1/12)/(11/12)*100)/100; vcVol = v; vcMuted = false; audio.volume = v; audio.muted = false; miniVol.setAttribute('aria-pressed','false'); vcPaintDial(dialVol, rawV); dialVol.dataset.raw=rawV; vcPaintVolIcon(v); miniVol.classList.toggle('muted', v===0); mini.querySelector('#vcVolNum').textContent = Math.round(v*100); });
  let vcDownT = 0, vcDownX = 0, vcDownY = 0;
  dialVol.addEventListener('pointerdown', e => { vcDownT = Date.now(); vcDownX = e.clientX; vcDownY = e.clientY; });
  dialVol.addEventListener('pointerup', e => {
    if (vcVol===0 && dialVol.dataset.raw && +dialVol.dataset.raw>0) setTimeout(() => { if (vcVol===0) vcPaintDial(dialVol, 0); }, 3000); if (Date.now() - vcDownT < 300 && Math.hypot(e.clientX-vcDownX, e.clientY-vcDownY) < 6){ if (vcVol===0){ vcVol=1; vcMuted=false; audio.volume=1; audio.muted=false; vcPaintDial(dialVol,1); vcPaintVolIcon(1); mini.querySelector('#vcVolNum').textContent='100'; } else { vcMuted = !vcMuted; audio.muted = vcMuted; vcPaintVolIcon(vcMuted?0:vcVol); vcPaintDial(dialVol, vcMuted?0:vcVol); dialVol.querySelector('span').style.transform='rotate('+(180+(vcMuted?0:vcVol)*360)+'deg)'; mini.querySelector('#vcVolNum').textContent = vcMuted ? '0' : Math.round(vcVol*100); } } });
  const timerNum = mini.querySelector('#vcTimerNum');
  let vcTimerEnd = 0, vcTimerTick = 0, vcTimerTotal = 0;
  const timerFrac = (m) => { m = m===undefined ? vcTimerMin : m; return m <= 0 ? 0 : m <= 60 ? 1/12 + m/60*0.75*11/12 : m <= 120 ? 1/12 + (0.75+(m-60)/60/12)*11/12 : 1/12 + (0.75+1/12+(m-120)/60/12)*11/12; };
  vcDialDrag(dialTimer, timerFrac, v => {
    vcTimerMin = v < 1/12 ? 0 : Math.max(1, Math.round((v-1/12)/(11/12) <= 0.75 ? (v-1/12)/(11/12)/0.75*60 : (v-1/12)/(11/12) <= 0.75+1/12 ? 60+((v-1/12)/(11/12)-0.75)*12*60 : 120+((v-1/12)/(11/12)-0.75-1/12)*12*60));
    vcTimerMin = Math.min(180, vcTimerMin);
    vcPaintDial(dialTimer, v); dialTimer.dataset.raw=v;
    timerNum.textContent = Math.round(vcTimerMin);
    timerLabel.textContent = vcTimerMin === 0 ? '타이머 끔' : Math.round(vcTimerMin) + '분 뒤 끔';
    clearTimeout(vcTimerId); clearInterval(vcTimerTick); vcTimerEnd = 0; if (vcTimerMin===0){ miniPause.classList.remove('timer-on'); miniPause.style.background=''; }
  });
  let vcTimerPaused = false, vcTimerLeft = 0, vcTDown = 0, vcTX = 0, vcTY = 0;
  dialTimer.addEventListener('pointerdown', e => { vcTDown = Date.now(); vcTX = e.clientX; vcTY = e.clientY; });
  dialTimer.addEventListener('pointerup', e => {
    if (vcTimerMin===0 && dialTimer.dataset.raw && +dialTimer.dataset.raw>0) setTimeout(() => { if (vcTimerMin===0) vcPaintDial(dialTimer, 0); }, 3000);
    if (Date.now() - vcTDown < 300 && Math.hypot(e.clientX-vcTX, e.clientY-vcTY) < 6){
      if (!vcTimerEnd && !vcTimerPaused){
        if (!vcTimerMin) vcTimerMin = 15; vcPaintDial(dialTimer, timerFrac());
        timerNum.textContent = vcTimerMin + ':00'; timerLabel.textContent = vcTimerMin + '분 뒤 끔';
        vcTimerEnd = Date.now() + vcTimerMin*60000; vcTimerTotal = vcTimerMin*60000; miniPause.classList.add('timer-on'); miniPause.style.background='conic-gradient(var(--gold) 360deg, transparent 0deg)';
        clearTimeout(vcTimerId); clearInterval(vcTimerTick);
        vcTimerId = setTimeout(() => { audio.pause(); syncUI(); updateMini(); }, vcTimerMin*60000);
        vcTimerTick = setInterval(() => { const left = Math.max(0, vcTimerEnd - Date.now()); timerNum.textContent = Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0'); vcPaintDial(dialTimer, timerFrac(left/60000)); miniPause.style.background='conic-gradient(var(--gold) '+(vcTimerTotal?left/vcTimerTotal*360:0)+'deg, transparent 0deg)'; if (left<=5000) audio.volume = vcVol*left/5000; if (!left){ clearInterval(vcTimerTick); audio.volume=vcVol; } }, 1000);
      } else if (vcTimerEnd && !vcTimerPaused){
        vcTimerPaused = true; vcTimerLeft = Math.max(0, vcTimerEnd - Date.now());
        clearTimeout(vcTimerId); clearInterval(vcTimerTick); timerLabel.textContent = '타이머 일시정지';
      } else if (vcTimerPaused){
        vcTimerPaused = false; vcTimerEnd = Date.now() + vcTimerLeft; if (!vcTimerTotal) vcTimerTotal = vcTimerLeft;
        timerLabel.textContent = Math.ceil(vcTimerLeft/60000) + '분 뒤 끔';
        vcTimerId = setTimeout(() => { audio.pause(); syncUI(); updateMini(); }, vcTimerLeft);
        vcTimerTick = setInterval(() => { const left = Math.max(0, vcTimerEnd - Date.now()); timerNum.textContent = Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0'); vcPaintDial(dialTimer, timerFrac(left/60000)); miniPause.style.background='conic-gradient(var(--gold) '+(vcTimerTotal?left/vcTimerTotal*360:0)+'deg, transparent 0deg)'; if (!left) clearInterval(vcTimerTick); }, 1000);
      }
      return;
    }
    if (vcTimerMin > 0){
      vcTimerPaused = false;
      vcTimerEnd = Date.now() + vcTimerMin*60000; vcTimerTotal = vcTimerMin*60000; miniPause.style.background='conic-gradient(var(--gold) 360deg, transparent 0deg)';
      timerNum.textContent = vcTimerMin + ':00'; timerLabel.textContent = vcTimerMin + '분 뒤 끔';
      miniPause.classList.add('timer-on');
      clearTimeout(vcTimerId); clearInterval(vcTimerTick);
      vcTimerId = setTimeout(() => { audio.pause(); syncUI(); updateMini(); }, vcTimerMin*60000);
      vcTimerTick = setInterval(() => { const left = Math.max(0, vcTimerEnd - Date.now()); timerNum.textContent = Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0'); vcPaintDial(dialTimer, timerFrac(left/60000)); miniPause.style.background='conic-gradient(var(--gold) '+(vcTimerTotal?left/vcTimerTotal*360:0)+'deg, transparent 0deg)'; if (left<=5000) audio.volume = vcVol*left/5000; if (!left){ clearInterval(vcTimerTick); audio.volume=vcVol; } }, 1000);
    }
  });
  document.addEventListener('click', e => { if (!sndEl.hidden && !mini.contains(e.target)) sndEl.hidden = true; });
  miniVol.addEventListener('click', () => { sndEl.hidden = !sndEl.hidden; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && vcCtx && vcCtx.state === 'suspended') vcCtx.resume().catch(()=>{}); });
  miniPause.addEventListener('click', () => {
    const willPause = !audio.paused;
    try {
      if (audio.paused){ stopOtherSound(); const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
      else audio.pause();
    } catch(e){}
    syncUI(); updateMini();
    showVcPop(miniPause, willPause ? '일시정지' : '재생');
  });
  miniStop.addEventListener('click', () => {
    miniClosed = true; clearResume();
    try { audio.pause(); audio.currentTime = 0; } catch(e){}
    curId = ''; syncUI(); updateMini();
  });
  if (window.MutationObserver) new MutationObserver(updateMini).observe(panelEl, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('click', e => {
    const el = e.target && e.target.closest ? e.target.closest('[role="tab"], #openVoiceTabBtn, #vcMiniPlayer') : null;
    if (el) setTimeout(updateMini, 0);
  }, true);
  audio.addEventListener('timeupdate', syncTime);
  audio.addEventListener('loadedmetadata', syncTime);
  audio.addEventListener('durationchange', syncTime);
  audio.addEventListener('play', () => { resumeRestored = false; saveResume(true); syncUI(); });
  audio.addEventListener('pause', () => { saveResume(true); syncUI(); });
  audio.addEventListener('ended', () => {
    if ((queueOn || loop) && playTable.length >= 2 && playQueue(curId)){
      if (shelfRunName && curId) centerShelfCard(shelfRunName, curId);
      /* 내용보기 중이면 새 곡 내용으로만 옮기고, 화면 위치는 움직이지 않습니다 */
      if (view === 'detail' && vcOpen) openDetail(curId, true);
      syncUI(); return;
    }
    if (!loop) clearResume();
    if (!mini.hidden && !vcOpen && panelEl.hidden){
      miniLeaving = true; mini.classList.add('leaving');
      setTimeout(() => {
        miniLeaving = false; mini.classList.remove('leaving');
        miniClosed = true; curId = ''; syncUI();
      }, 480);
    }
    syncUI();
  });
  audio.addEventListener('error', () => { if (curId && audio.error && playTable.length >= 2){ const ni = (tableIdx + 1) % playTable.length; playTrack(playTable[ni], true, true); } });
  /* 라디오·글 듣기 같은 다른 소리가 시작되면 음성공양은 조용히 멈춥니다 */
  document.addEventListener('play', e => { if (e.target !== audio && curId && !audio.paused){ try { audio.pause(); } catch(_){} } }, true);
  /* 쉬는글·오늘의 발원·니까야 듣기(TTS)가 시작되면 음성공양은 멈추되 미니 플레이어 창은 그대로 둡니다 */
  document.addEventListener('shimteo-tts-start', () => { if (curId && !audio.paused){ try { audio.pause(); } catch(_){} } });

  /* ---------- 신청(만들어주기) — 하루 10건 정원 · 자동 이월 · 이틀치 초과 시 잠시 쉼 ---------- */
  const VC_DAILY_CAP = 10;
  const VC_MAX_WAIT = 30; /* 오늘 10(0..9) + 내일 10(10..19) + 모레 10(20..29), 30건 이상이면 잠시 쉼 */
  const VC_USER_LIMIT = 3;
  const VC_DOBAN_UID = 'OPUM9VmL14OwbeehftgnjnYSTrh2';
  const vcIsDoban = it => !!(it && it.uid === VC_DOBAN_UID);
  const vcSlotLabel = pos => (pos < VC_DAILY_CAP ? '오늘 차례' : pos < VC_DAILY_CAP * 2 ? '내일 차례' : '모레 차례');
  async function fetchWaitingQueue(f){
    const doneIds = new Set(tracks.map(t => t.reqId).filter(Boolean));
    const snap = await f.getDocs(f.query(f.collection(f.db, 'voice_requests'), f.orderBy('createdAt', 'asc'), f.limit(80)));
    const allWaiting = [];
    snap.forEach(d => {
      if (doneIds.has(d.id)) return;
      allWaiting.push(Object.assign({ id: d.id }, d.data()));
    });
    const userWaiting = allWaiting.filter(it => !vcIsDoban(it));
    const slotMap = new Map();
    userWaiting.forEach((it, idx) => slotMap.set(it.id, vcSlotLabel(idx)));
    return { allWaiting, userWaiting, slotMap };
  }
  function say(text){ msgEl.textContent = text; msgEl.hidden = false; }
  const titleFromLyrics = v => clip(String(v || '').split('\n').map(x => x.trim()).find(Boolean) || '무제', VC_MAX.title);
  async function checkReqBeforeOpen(){
    const subBtn = $('#vcSubmit');
    if (subBtn){ subBtn.disabled = false; subBtn.textContent = '신청하기'; }
    try {
      const f = await ctx.readyForWrite();
      const uid = ctx.getUid ? ctx.getUid() : '';
      if (!f || !uid) return;
      const q = await fetchWaitingQueue(f);
      const myWaiting = q.allWaiting.filter(it => it.uid === uid).length;
      if (q.userWaiting.length >= VC_MAX_WAIT){
        say('대기가 많아 잠시 접수를 쉬어요. 앞선 신청이 빚어지면 다시 열려요.');
        if (subBtn){ subBtn.disabled = true; subBtn.textContent = '잠시 접수 쉬는 중'; }
      } else if (myWaiting >= VC_USER_LIMIT){
        say('이미 대기 중인 신청이 3건이에요. 한 건이 완성되면 다시 올리실 수 있어요.');
        if (subBtn){ subBtn.disabled = true; subBtn.textContent = '대기 3건 가득 참'; }
      } else if (q.userWaiting.length >= VC_DAILY_CAP){
        const nextSlot = vcSlotLabel(q.userWaiting.length);
        say(`오늘 차례가 차서 지금 올리시면 "${nextSlot}"로 접수돼요.`);
      }
    } catch(e){}
  }
  let editingReqId = '';
  let _doneSlot = '오늘 차례';
  function resetReqMode(){
    editingReqId = '';
    const ht = panelEl.querySelector('#vcReq .vc-rtitle');
    if (ht) ht.textContent = '음성공양 신청';
    const sb = $('#vcSubmit');
    if (sb){ sb.textContent = '신청하기'; sb.disabled = false; }
  }
  function openReq(editItem){
    navView('request'); msgEl.hidden = true;
    loadVcTg().then(tg => { if (tg && tg.attachDraftCounter) tg.attachDraftCounter($('#vcInLyrics'), { key: 'voice_lyrics', max: 500, counterEl: $('#vcCount') }); });
    if (editItem && editItem.id){
      editingReqId = editItem.id;
      const ht = panelEl.querySelector('#vcReq .vc-rtitle');
      if (ht) ht.textContent = '음성공양 수정';
      $('#vcInTitle').value = editItem.title || '';
      $('#vcInAuthor').value = editItem.author || '';
      if ($('#vcKind')) $('#vcKind').value = editItem.kind === 'narration' ? 'narration' : 'song';
      const vVal = (editItem.vocal === 'male' || editItem.vocal === 'duet') ? editItem.vocal : 'female';
      const vr = panelEl.querySelector(`input[name="vcVocal"][value="${vVal}"]`);
      if (vr) vr.checked = true;
      moodSel = editItem.mood || VC_MOOD_AUTO;
      paintMoods();
      lyrEl.value = editItem.lyrics || '';
      paintCount();
      const sb = $('#vcSubmit');
      if (sb){ sb.textContent = '수정 내용 저장'; sb.disabled = false; }
      say('수정 중인 신청이에요. 저장하면 원래 차례가 그대로 유지돼요.');
    } else {
      resetReqMode();
      try { const n = $('#vcInAuthor'); if (!n.value && ctx.nick) n.value = clip(ctx.nick.get(), VC_MAX.author); } catch(e){}
      checkReqBeforeOpen();
    }
    try { $('#vcInTitle').focus({ preventScroll: true }); } catch(e){}
    /* 목록 버튼까지 보이게: 폼 맨 위(목록 버튼)가 상단 바 아래에 오도록 맞춥니다 */
    const toFormTop = () => {
      const b = $('#vcReqBack'); if (!b) return;
      const y = b.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, y), behavior: 'auto' });
    };
    requestAnimationFrame(toFormTop);
    setTimeout(toFormTop, 350); /* 키보드가 올라온 뒤 한 번 더 맞춥니다 */
  }
  async function doSubmit(){
    if (busy) return;
    busy = true;
    const btn = $('#vcSubmit'), old = btn.textContent;
    btn.disabled = true; btn.textContent = '마음을 올리는 중…';
    msgEl.hidden = true;
    const titleIn = clip(maskText($('#vcInTitle').value), VC_MAX.title);
    const rawAuthor = clip($('#vcInAuthor').value, VC_MAX.author);
    const authorIn = clip(maskName(rawAuthor), VC_MAX.author);
    const lyrics = clip(maskText(lyrEl.value), VC_MAX.lyrics);
    const title = titleIn || titleFromLyrics(lyrics);
    const author = authorIn || '익명';
    try {
      const f = await ctx.readyForWrite();
      const uid = ctx.getUid ? ctx.getUid() : '';
      if (!f || !uid){ say('지금은 잠시 연결이 닿지 않았어요. 조금 뒤에 다시 올려 주세요.'); return; }
      /* 수정 모드: 기존 차례(createdAt) 유지한 채 본인 대기 글 업데이트 */
      const kindIn = ($('#vcKind') && $('#vcKind').value === 'narration') ? 'narration' : 'song';
      const vocalEl = panelEl.querySelector('input[name="vcVocal"]:checked');
      const vRaw = vocalEl ? vocalEl.value : 'female';
      const vocalIn = (vRaw === 'male' || vRaw === 'duet') ? vRaw : 'female';
      const finalMood = moodSel || VC_MOOD_AUTO;
      if (editingReqId){
        await f.updateDoc(f.doc(f.db, 'voice_requests', editingReqId), {
          title: title, author: author, mood: finalMood, lyrics: lyrics,
          kind: kindIn, vocal: vocalIn
        });
        resetReqMode();
        $('#vcInTitle').value = ''; $('#vcInAuthor').value = ''; lyrEl.value = ''; moodSel = VC_MOOD_AUTO; paintMoods(); paintCount();
        try { localStorage.removeItem('shimteo.draft.v1.voice_lyrics'); } catch(e){}
        toast('신청 내용을 수정했어요');
        backToList(); loadMine();
        return;
      }
      /* 대기 중 최대 3건 · 하루 10건 정원(오버 시 내일/모레 자동 이월 · 30건 이상 시 잠시 쉼) */
      const q = await fetchWaitingQueue(f);
      const waitingCount = q.allWaiting.filter(it => it.uid === uid).length;
      if (waitingCount >= VC_USER_LIMIT){ say('이미 대기 중인 신청이 3건이에요. 한 건이 완성되면 다시 올리실 수 있어요.'); return; }
      if (q.userWaiting.length >= VC_MAX_WAIT){ say('대기가 많아 잠시 접수를 쉬어요. 앞선 신청이 빚어지면 다시 열려요.'); return; }
      const assignedSlot = (uid === VC_DOBAN_UID) ? '오늘 차례' : vcSlotLabel(q.userWaiting.length);
      _doneSlot = assignedSlot;
      await f.addDoc(f.collection(f.db, 'voice_requests'), {
        uid: uid, title: title, author: author, mood: finalMood, lyrics: lyrics,
        kind: kindIn, vocal: vocalIn,
        instrumental: false, status: 'waiting', createdAt: f.serverTimestamp()
      });
      if (rawAuthor && ctx.nick){ try { ctx.nick.save(rawAuthor); } catch(e){} }
      $('#vcInTitle').value = ''; $('#vcInAuthor').value = ''; lyrEl.value = ''; moodSel = VC_MOOD_AUTO; paintMoods(); paintCount();
      try { localStorage.removeItem('shimteo.draft.v1.voice_lyrics'); } catch(e){}
      const doneMsg = $('#vcDoneMsg');
      if (doneMsg){
        if (assignedSlot === '내일 차례') doneMsg.innerHTML = '<b>오늘 차례가 차서 내일 차례로 접수됐어요.</b><br>차례대로 정성껏 빚어 <b>음성공양</b>에 올려 드리겠습니다.';
        else if (assignedSlot === '모레 차례') doneMsg.innerHTML = '<b>오늘·내일 차례가 차서 모레 차례로 접수됐어요.</b><br>차례대로 정성껏 빚어 <b>음성공양</b>에 올려 드리겠습니다.';
        else doneMsg.innerHTML = '새벽에 조용히 노래로 빚어 <b>음성공양</b>에 한 곡으로 올려 드리겠습니다.';
      }
      navView('done', true); scrollTop(); loadMine();
    } catch (e) {
      const s = String((e && e.code) || '') + ' ' + String((e && e.message) || '');
      if (/permission-denied|unauthenticated|permission/i.test(s)){
        if (editingReqId) say('수정 권한 규칙을 반영 중이에요. 잠시 후 다시 시도해 주세요.');
        else say('아직 신청을 받아 두는 곳이 준비 중이어서 글이 저장되지 않았어요. 조금 뒤에 다시 올려 주세요.');
      }
      else say('연결이 잠시 흔들렸어요. 인터넷을 살펴보고 다시 한 번 눌러 주세요.');
    } finally {
      busy = false; btn.disabled = false; btn.textContent = old;
    }
  }
  $('#vcQueuePlay').addEventListener('click', () => {
    /* 하단 선택곡 듣기는 독립 시작: 듣던 것을 모두 멈추고 선택곡만 처음부터 재생합니다 */
    const ids = selQueue().map(t => t.id);
    if (!ids.length) return;
    playingShelf = '';
    shelfRunName = '';
    shelfRunIds = [];
    pickRunActive = false;
    audio.pause();
    curId = '';
    playTable = ids;
    ringIds = [...ids];
    tableIdx = 0;
    queueOn = ids.length >= 2;
    queueStartId = ids[0];
    playTrack(ids[0], true);
  });
  $('#vcSelClear').addEventListener('click', () => {
    selSet.clear(); saveSel();
    if (!shelfRunName){ queueOn = false; queueStartId = ''; playTable = []; tableIdx = -1; }
    paintSel(); syncUI();
  });
  const vcRandomBtn = $('#vcRandom');
  let vcRandomTimer = 0;
  function vcRandomLabel(){
    const txt = vcRandomBtn.querySelector('.vc-r-txt');
    const inRotation = !!(curId && playTable.length);
    if (txt) txt.innerHTML = inRotation ? (playTable.length + '곡<br>재생중') : (selSet.size ? '선택곡<br>듣기' : '오늘의<br>마음');
    vcRandomBtn.setAttribute('aria-label', inRotation ? (playTable.length + '곡 재생중 일시정지·재생') : (selSet.size ? '선택곡 순차 재생' : '오늘의 마음 한 곡 재생'));
  }
  function vcRandomCycle(){
    vcRandomBtn.classList.remove('phase-play'); vcRandomBtn.classList.add('phase-txt');
    clearTimeout(vcRandomTimer);
    vcRandomTimer = setTimeout(() => { vcRandomBtn.classList.remove('phase-txt'); vcRandomBtn.classList.add('phase-play'); }, 5000);
  }
  function syncRandomRing(){
    const rb = $('#vcRandom');
    if (!rb) return;
    /* 큰 원은 로테이션 중심: 어떤 곡이 재생 중이든 테이블 전체 시간으로 테두리가 찹니다 */
    const on = !audio.ended && curId && playTable.includes(curId);
    let pct = 0;
    if (on){
      ringIds = ringIds.filter(id => playTable.includes(id));
      const newIds = playTable.filter(id => !ringIds.includes(id));
      if (newIds.length > 1 || !ringIds.length) ringIds = [...playTable];
      else if (newIds.length === 1){
        const at = ringIds.indexOf(lastRingCurId);
        if (at >= 0) ringIds.splice(at + 1, 0, newIds[0]); else ringIds.push(newIds[0]);
      }
      lastRingCurId = curId;
      const ci = ringIds.indexOf(curId);
      let total = 0, done = 0;
      ringIds.forEach((id, i) => {
        const x = tracks.find(k => k.id === id);
        const d = (id === curId && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (x && x.duration || 0);
        total += d;
        if (i < ci) done += d;
      });
      done += Math.max(0, audio.currentTime || 0);
      pct = total > 0 ? Math.max(0, Math.min(100, done / total * 100)) : 0;
    }
    vcRandomLabel();
    rb.classList.toggle('on', !!on);
    rb.style.setProperty('--rand-p', on ? pct.toFixed(1) + '%' : '0%');
  }
  function vcRandomIcon(){
    const playing = !audio.paused && !!curId;
    $('#vcRandomIco').innerHTML = playing ? '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>' : '<path d="M8.6 5.2v13.6L19.2 12z"/>';
    syncRandomRing();
  }
  vcRandomCycle();
  audio.addEventListener('play', () => { if (curId !== todayMindId) vcRandomCycle(); vcRandomIcon(); });
  audio.addEventListener('pause', vcRandomIcon);
  vcRandomBtn.addEventListener('click', () => {
    /* 재생 로테이션이 있으면 큰 원은 일시정지·이어재생만 합니다. 시작은 아무것도 재생하지 않을 때만 합니다. */
    if (curId && playTable.length){
      if (!audio.paused){ audio.pause(); return; }
      stopOtherSound(); const p = audio.play(); if (p && p.catch) p.catch(() => {});
      syncUI(); return;
    }
    if (selSet.size){
      const q = selQueue(); if (!q.length) return;
      const wasSelSame = !pickRunActive && !shelfRunName && queueOn && selSet.has(curId);
      playingShelf = '';
      shelfRunName = '';
      shelfRunIds = [];
      pickRunActive = false;
      playTable = q.map(t => t.id);
      queueOn = playTable.length >= 2;
      if (wasSelSame){
        tableIdx = Math.max(0, playTable.indexOf(curId));
        applyLoop();
        saveResume(true);
        if (!audio.paused){ audio.pause(); return; }
        stopOtherSound();
        const p = audio.play(); if (p && p.catch) p.catch(() => {});
        syncUI(); return;
      }
      tableIdx = 0; queueStartId = playTable[0];
      if (curId === playTable[0]){
        applyLoop();
        saveResume(true);
        if (audio.paused){ stopOtherSound(); const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
        syncUI(); return;
      }
      playTrack(playTable[0], true); return;
    }
    /* 오늘의 마음: 새로 들어올 때 한 곡을 정해 두고, 탭을 오가도 그 곡 그대로 딱 1곡만 재생 */
    if (!todayMindId || !tracks.some(t => t.id === todayMindId && !t.hidden)){
      const pool = tracks.filter(t => !t.hidden);
      if (!pool.length) return;
      todayMindId = pool[Math.floor(Math.random() * pool.length)].id;
    }
    playingShelf = '';
    shelfRunName = '';
    shelfRunIds = [];
    pickRunActive = false;
    queueOn = false;
    queueStartId = '';
    if (curId === todayMindId && !audio.paused){ audio.pause(); return; }
    if (curId === todayMindId && audio.paused){ audio.play().catch(() => {}); return; }
    playTable = [todayMindId];
    tableIdx = 0;
    playTrack(todayMindId, true);
  });
  $('#vcOpenReq').addEventListener('click', () => openReq(null));
  $('#vcReqBack').addEventListener('click', () => { resetReqMode(); backToList(); });
  $('#vcDoneBack').addEventListener('click', backToList);
  let _vcTgP = null;
  const loadVcTg = () => (_vcTgP || (_vcTgP = import('./typo-guard.js?v=261231-1334a').catch(()=>{ _vcTgP = null; return null; })));
  $('#vcSubmit').addEventListener('click', async () => {
    if (busy) return;
    if (lyrEl.value.replace(/\s/g, '').length < 20){
      say('글을 20자 이상 적어 주세요.');
      try { lyrEl.focus(); lyrEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch(e){}
      return;
    }
    try {
      const tg = await loadVcTg();
      if (tg && tg.confirmIfNeeded){
        const titleEl = $('#vcInTitle');
        const tVal = (titleEl?.value || '').trim();
        if (tVal){
          const tFixed = await tg.confirmIfNeeded(tVal, { label: '제목을' });
          if (tFixed === null) return;
          if (titleEl) titleEl.value = tFixed.trim().slice(0, VC_MAX.title);
        }
        const fixed = await tg.confirmIfNeeded(lyrEl.value, { label: '가사·낭독 글을' });
        if (fixed === null) return;
        lyrEl.value = fixed.slice(0, VC_MAX.lyrics);
        if (cntEl) cntEl.textContent = lyrEl.value.length + ' / ' + VC_MAX.lyrics + '자';
      }
    } catch(e){}
    const kindLbl2 = ($('#vcKind') && $('#vcKind').value === 'narration') ? '낭독' : '노래';
    const vSel = (panelEl.querySelector('input[name="vcVocal"]:checked') || {}).value;
    const vocalLbl = vSel === 'male' ? '남성' : (vSel === 'duet' ? '혼성' : '여성');
    const title2 = clip(maskText($('#vcInTitle').value), VC_MAX.title) || titleFromLyrics(clip(maskText(lyrEl.value), VC_MAX.lyrics));
    const author2 = clip(maskName(clip($('#vcInAuthor').value, VC_MAX.author)), VC_MAX.author) || '익명';
    $('#vcConfirmBody').textContent = title2 + ' · ' + author2 + '\n' + kindLbl2 + ' · ' + vocalLbl + ' · ' + moodSel + '\n\n' + clip(maskText(lyrEl.value), VC_MAX.lyrics);
    $('#vcConfirmBg').hidden = false;
  });
  $('#vcConfirmYes').addEventListener('click', () => { $('#vcConfirmBg').hidden = true; doSubmit(); });
  $('#vcConfirmNo').addEventListener('click', () => {
    $('#vcConfirmBg').hidden = true;
    try { lyrEl.focus(); } catch(e){}
  });

  /* ---------- ?lotus 관리자 전용 : 간편 제작 ---------- */
  const copyText = t => new Promise(res => {
    const fb = () => { let ok = false; try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch(e){} res(ok); };
    try { if (navigator.clipboard && window.isSecureContext){ navigator.clipboard.writeText(t).then(() => res(true), fb); return; } } catch(e){}
    fb();
  });
  const vocalKo = v => v === 'male' ? '남성' : (v === 'duet' ? '혼성' : '여성');
  const kindLbl = it => (it.kind === 'narration' ? '낭독' : '노래') + ' · ' + vocalKo(it.vocal);
  const promptFor = o => {
    const inst = !!(o.instrumental || !String(o.lyrics || '').trim());
    const L = ['[음성공양 제작 요청]', '제목: ' + (o.title || '고요한 멜로디')];
    if (o.author) L.push('올린 이: ' + o.author);
    L.push('분위기: ' + (o.mood || VC_MOOD_AUTO));
    L.push('종류: ' + (o.kind === 'narration' ? '입력하신 글로 낭독' : '입력하신 글로 노래') + ' · 보컬: ' + vocalKo(o.vocal));
    if (inst) L.push('가사: 없음 — 가사 없는 조용한 연주곡으로');
    else L.push('가사 (쓴 그대로 노래로):', String(o.lyrics).trim());
    const rid = o.id ? ' ("reqId": "' + o.id + '" 포함)' : '';
    L.push('→ 위 분위기와 글을 살려 한국어 찬불가·게송 노래 한 곡을 빚어 주세요. ' + (inst ? '가사 없이 ' : '가사는 고치지 말고 쓴 그대로 부르며, ') + '빠르게 결을 읽어 어울리는 리듬·박자로 60~120초, 음악 파일은 m4a 96kbps(5MB 이하)로 audio/voice/ 에 저장하고 voice-data.json 에 한 곡' + rid + ' 추가해 주세요.');
    return L.join('\n');
  };
  /* ---------- 나의 대기 중인 음성공양 (신청한 본인만) ---------- */
  const vcMs = v => (v && typeof v.toMillis === 'function') ? v.toMillis() : (typeof v === 'number' ? v : 0);
  async function loadMine(){
    const host = $('#vcMine'), box = $('#vcMineList');
    if (ctx.isAdminUrl){ host.hidden = true; return; }
    try {
      if (loadP) { try { await loadP; } catch(e){} }
      const f = await ctx.readyForWrite();
      const uid = ctx.getUid ? ctx.getUid() : '';
      if (!f || !uid){ host.hidden = true; return; }
      const q = await fetchWaitingQueue(f);
      const waiting = q.allWaiting.filter(it => it.uid === uid);
      waiting.sort((a, b) => vcMs(b.createdAt) - vcMs(a.createdAt));
      box.textContent = '';
      if (!waiting.length){ host.hidden = true; return; }
      waiting.slice(0, 5).forEach(it => {
        const row = document.createElement('div'); row.className = 'vc-mine-item';
        const tx = document.createElement('span'); tx.className = 'vc-mine-t';
        tx.textContent = (it.title || '고요한 멜로디') + ' · ' + (it.mood || '') + ' · ' + kindLbl(it) + ((it.instrumental || !String(it.lyrics || '').trim()) ? ' · 연주곡' : '');
        const acts = document.createElement('span'); acts.className = 'vc-mine-acts';
        const bd = document.createElement('span'); bd.className = 'vc-wait';
        bd.textContent = q.slotMap.get(it.id) || '오늘 차례';
        const editB = document.createElement('button'); editB.type = 'button'; editB.className = 'vc-mine-btn'; editB.textContent = '수정';
        editB.addEventListener('click', () => openReq(it));
        const delB = document.createElement('button'); delB.type = 'button'; delB.className = 'vc-mine-btn del'; delB.textContent = '삭제';
        const delYes = document.createElement('button'); delYes.type = 'button'; delYes.className = 'vc-mine-btn del-yes'; delYes.textContent = '정말 삭제'; delYes.hidden = true;
        const delNo = document.createElement('button'); delNo.type = 'button'; delNo.className = 'vc-mine-btn'; delNo.textContent = '취소'; delNo.hidden = true;
        delB.addEventListener('click', () => {
          editB.hidden = true; delB.hidden = true; delYes.hidden = false; delNo.hidden = false;
        });
        delNo.addEventListener('click', () => {
          editB.hidden = false; delB.hidden = false; delYes.hidden = true; delNo.hidden = true;
        });
        delYes.addEventListener('click', async () => {
          delYes.disabled = true; delNo.disabled = true;
          try {
            await f.deleteDoc(f.doc(f.db, 'voice_requests', it.id));
            toast('신청을 삭제했어요');
            loadMine();
          } catch(e){
            toast('삭제하지 못했어요. 잠시 후 다시 시도해 주세요');
            delYes.disabled = false; delNo.disabled = false;
          }
        });
        acts.append(bd, editB, delB, delYes, delNo);
        row.append(tx, acts); box.appendChild(row);
      });
      host.hidden = false;
    } catch (e) { host.hidden = true; }
  }

  /* ---------- 관리자 : 올라간 곡 정리(빚은 곡은 숨기기, 올린 곡은 삭제) ---------- */
  function renderAdmTracks(){
    const box = $('#vcAdTracks'); if (!box) return;
    box.textContent = '';
    if (!tracks.length){ box.textContent = '목록에 올라간 곡이 아직 없어요.'; return; }
    tracks.forEach(t => {
      const ai = t.source === 'doban' || t.source === 'gilbeot';
      const row = document.createElement('div'); row.className = 'vc-pend';
      const tx = document.createElement('div'); tx.className = 'vc-pend-t';
      tx.textContent = (t.title || '무제') + ' · ' + (t.author || '익명') + (ai ? ' · 빚은 곡' : ' · 올린 곡') + (t.hidden ? ' · 숨김' : '');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'vc-btn sm';
      b.textContent = ai ? (t.hidden ? '다시 보이기' : '숨기기') : '삭제';
      b.addEventListener('click', async () => {
        const what = '"' + (t.title || '무제') + '" (id: ' + t.id + ')';
        const msg = ai
          ? '[음성공양 정리] ' + what + ' — voice-data.json 에서 ' + (t.hidden ? 'hidden 표시를 지워 다시 목록에 보이게 해 주세요.' : 'hidden: true 로 숨겨 주세요. 소리 파일은 그대로 보존합니다.')
          : '[음성공양 정리] ' + what + ' — voice-data.json 목록에서 빼고 ' + (t.src || '') + ' 소리 파일도 함께 정리해 주세요.';
        const ok = await copyText(msg);
        toast(ok ? '정리 지시문을 복사했어요' : '복사가 잘 안 되었어요');
      });
      row.append(tx, b); box.appendChild(row);
    });
  }

  if (ctx.isAdminUrl){
    $('#vcAdmSlot').innerHTML = VC_ADM_HTML;
    const adKind = $('#vcAdKind'), adMood = $('#vcAdMood');
    const syncAdMoods = () => {
      const list = VC_MOODS;
      const prev = adMood.value;
      adMood.textContent = '';
      list.forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m; adMood.appendChild(o); });
      adMood.value = list.includes(prev) ? prev : list[0];
    };
    adKind.addEventListener('change', syncAdMoods);
    syncAdMoods();
    renderAdmTracks();
    const loadPend = async () => {
      const box = $('#vcAdPend'); box.textContent = '신청함을 살펴보는 중…';
      try {
        if (loadP) { try { await loadP; } catch(e){} }
        const f = await ctx.readyFirebase();
        const snap = await f.getDocs(f.query(f.collection(f.db, 'voice_requests'), f.orderBy('createdAt', 'desc'), f.limit(20)));
        const all = []; snap.forEach(d => all.push(Object.assign({ id: d.id }, d.data())));
        const doneReqIds = new Set(tracks.map(t => t.reqId).filter(Boolean));
        const items = all.filter(it => !doneReqIds.has(it.id));
        if (!items.length){ box.textContent = '아직 새 신청이 없어요.'; return; }
        box.textContent = '';
        items.forEach(it => {
          const row = document.createElement('div'); row.className = 'vc-pend';
          const t = document.createElement('div'); t.className = 'vc-pend-t';
          t.textContent = (it.title || '고요한 멜로디') + ' · ' + (it.author || '익명') + ' · ' + (it.mood || '') + ' · ' + kindLbl(it) + ((it.instrumental || !String(it.lyrics || '').trim()) ? ' · 연주곡' : '');
          const b = document.createElement('button'); b.type = 'button'; b.className = 'vc-btn sm'; b.textContent = '복사';
          b.addEventListener('click', async () => { const ok = await copyText(promptFor(it)); toast(ok ? '제작 지시문을 복사했어요' : '복사가 잘 안 되었어요'); });
          row.append(t, b); box.appendChild(row);
        });
      } catch (e) { box.textContent = '신청함은 아직 읽을 수 없어요. (voice_requests 규칙이 게시되면 여기에 보입니다)'; }
    };
    $('#vcAdCopy').addEventListener('click', async () => {
      const lyr = clip($('#vcAdLyrics').value, VC_MAX.lyrics);
      const kind = adKind.value === 'narration' ? 'narration' : 'song';
      const adV = ($('#vcAdmSlot').querySelector('input[name="vcAdVocal"]:checked') || {}).value;
      const vocal = (adV === 'male' || adV === 'duet') ? adV : 'female';
      const ok = await copyText(promptFor({ title: clip($('#vcAdTitle').value, VC_MAX.title), mood: adMood.value, kind, vocal, lyrics: lyr, instrumental: !lyr }));
      toast(ok ? '제작 지시문을 복사했어요' : '복사가 잘 안 되었어요');
    });
    $('#vcAdList').addEventListener('click', loadPend);
    $('#vcAdm').addEventListener('toggle', () => { if ($('#vcAdm').open) loadPend(); });
  }

  /* 음성공양 페이지에 있는 채로 새로고침하거나 앱을 나가면 X를 누른 것처럼 이어듣기를 비웁니다 */
  window.addEventListener('pagehide', () => { if (vcOpen) clearResume(); });
  /* ?mx= 코드: 곡 id의 날짜·종류·끝 숫자를 겹침 없는 한 숫자로 합쳐 36진수로 줄입니다. 새 고유번호를 만들지 않습니다. */
  function mixCodeOf(t){ const id = String((t && t.id) || ''); const m = id.match(/^vc-(\d{4})(\d{2})(\d{2})-(gem)?0*(\d+)$/);
    if (m){ const days = Math.round((Date.UTC(+m[1], +m[2]-1, +m[3]) - Date.UTC(2026,11,26)) / 86400000);
      if (days >= 0){ const a = days*2 + (m[4]?1:0), b = +m[5]; return ((a+b)*(a+b+1)/2 + b).toString(36).padStart(2,'0'); } }
    return 'x-' + Array.from(new TextEncoder().encode(id)).map(b => b.toString(16).padStart(2,'0')).join(''); }
  function mixTrackOf(code){ const c = String(code || '').toLowerCase(); return tracks.find(t => mixCodeOf(t) === c) || null; }
  function mixIds(){ try { return JSON.parse(localStorage.getItem('shimteo.voice.mix') || '[]'); } catch(e){ return []; } }
  function saveMix(ids){ try { localStorage.setItem('shimteo.voice.mix', JSON.stringify(ids)); } catch(e){} }
  function openMix(addId){
    let ids = mixIds();
    if (addId && !ids.includes(addId)){ ids.push(addId); saveMix(ids); }
    document.querySelector('.vc-mix-layer')?.remove();
    const layer = document.createElement('div'); layer.className = 'vc-mix-layer';
    const render = () => {
      layer.innerHTML = '<b>곡 묶음</b> <small style="color:var(--ink-soft);margin-left:10px">끌어서 순서를 바꿀 수 있어요</small>' + ids.map((id,i) => { const tr = tracks.find(x=>x.id===id); return '<div class="vc-mix-row" data-i="'+i+'"><span>'+(tr?tr.title:id)+'</span><button type="button" data-x="'+i+'" aria-label="삭제">×</button></div>'; }).join('') + '<div class="vc-mix-foot"><button type="button" data-send>곡 묶음 보내기</button><button type="button" data-clear>전체 지우기</button></div>';
      layer.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => { const removedId = ids[+b.dataset.x]; ids.splice(+b.dataset.x,1); saveMix(ids); if (!ids.length) layer.remove(); else render(); if (removedId === detailId) document.querySelectorAll('.vc-mix').forEach(el=>{ el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h13M4 12h13M4 17h9"/><path d="m17 15 4 2-4 2z" fill="currentColor" stroke="none"/></svg><span>곡 묶음</span>'; }); }));
      layer.querySelector('[data-clear]').addEventListener('click', () => { ids=[]; saveMix(ids); layer.remove(); document.querySelectorAll('.vc-mix').forEach(el=>{ el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h13M4 12h13M4 17h9"/><path d="m17 15 4 2-4 2z" fill="currentColor" stroke="none"/></svg><span>곡 묶음</span>'; }); });
      layer.querySelector('[data-send]').addEventListener('click', async () => {
        const code = ids.map(id => { const tr = tracks.find(x=>x.id===id); return tr ? mixCodeOf(tr) : null; }).filter(Boolean).join('.');
        const url = 'https://usinnau.github.io/rest/?mx=' + code;
        const text = '음성공양 곡 묶음\n마음쉼터 ' + url;
        if (navigator.share){ try { await navigator.share({ text }); return; } catch(e){ if (e && e.name==='AbortError') return; } }
        try { await navigator.clipboard.writeText(text); toast('곡 묶음 링크를 복사했습니다'); } catch(e){ toast(url); }
      });
      layer.querySelectorAll('.vc-mix-row').forEach(row => {
        row.addEventListener('pointerdown', e => {
          if (e.target.closest('button')) return;
          const from = +row.dataset.i; let to = from; const y0 = e.clientY;
          row.style.background='var(--gold)'; row.style.color='#fff'; row.style.borderRadius='10px'; const move = ev => { to = Math.max(0, Math.min(ids.length-1, from + Math.round((ev.clientY-y0)/38))); layer.querySelectorAll('.vc-mix-row').forEach((r,i)=>{ if (i!==from) r.style.background = i===to ? 'var(--sage)' : ''; }); };
          const up = () => { row.style.background=''; row.style.color=''; document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); if (to!==from){ const [it]=ids.splice(from,1); ids.splice(to,0,it); saveMix(ids); render(); } };
          document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
        });
      });
    };
    render(); layer.addEventListener('click', e => e.stopPropagation()); document.body.appendChild(layer);
    setTimeout(() => document.addEventListener('click', function h(e){ if (!layer.contains(e.target)){ layer.remove(); document.removeEventListener('click', h); } }), 0);
  }
  restoreResume();
  return {
    open(){
      vcOpen = true; showView();
      if (!loaded) loaded = true;
      renderList(); loadTracks(); syncUI(); loadMine(); loadLikes();
      if (!deepLinkDone){
        deepLinkDone = true;
        const mx = new URLSearchParams(location.search).get('mx');
        if (mx){ loadTracks().then(() => {
          if (!tracks.length){ toast('음성공양을 불러오지 못했습니다. 새로고침해 주세요.'); return; }
          try { const u = new URL(location.href); u.searchParams.delete('mx'); history.replaceState(null, '', u); } catch(e){}
          const wanted = mx.split('.').filter(Boolean);
          const ids = wanted.map(c => mixTrackOf(c)).filter(t => t && !t.hidden).map(t => t.id);
          if (!ids.length) toast('내려가거나 찾을 수 없는 음성공양입니다.');
          else if (ids.length < wanted.length) toast('일부 곡은 내려가서 남은 곡만 열었습니다.');
          if (ids.length){ bundleEntry = ids.length >= 2; playTable = ids.slice(); tableIdx = 0; ringIds = ids.slice(); queueOn = ids.length >= 2; openDetail(ids[0]); playTrack(ids[0], true, true); setTimeout(() => { const pb = document.querySelector('#vcDPlay'); if (!pb) return; const nav = document.querySelector('.vc-dnav'); if (nav) window.scrollTo({ top: Math.max(0, nav.getBoundingClientRect().top + window.scrollY - 76) }); pb.style.transition='transform .35s ease, box-shadow .35s ease'; let blink=0; const blinkFn=()=>{ const on=blink%2===0; pb.style.boxShadow=on?'0 0 0 4px var(--gold)':''; pb.style.transform=on?'scale(1.12)':'scale(1)'; blink++; if(blink<10) setTimeout(blinkFn,380); }; blinkFn(); const tip = document.createElement('div'); tip.innerHTML = '들려주고픈 음성공양이에요.<br>↓ 재생 버튼을 눌러 주세요'; tip.style.cssText = 'position:absolute;z-index:95;width:260px;text-align:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;box-shadow:0 10px 28px rgba(0,0,0,.18);font-weight:700;pointer-events:none'; document.body.appendChild(tip); const place = () => { const r = pb.getBoundingClientRect(); tip.style.left = Math.max(12, r.left + r.width/2 - 130 + window.scrollX) + 'px'; tip.style.top = (r.top + window.scrollY - tip.offsetHeight - 14) + 'px'; }; place(); window.addEventListener('scroll', place, { passive:true }); setTimeout(() => { tip.remove(); window.removeEventListener('scroll', place); }, 6000); pb.addEventListener('click', () => tip.remove(), { once:true }); }, 600); }
        }); }
      }
    },
    /* 다른 메뉴로 옮겨도 노래는 조용히 이어집니다. 라디오·글 듣기가 시작될 때만 멈춥니다. */
    close(){ stopFx(); vcOpen = false; const cb = $('#vcConfirmBg'); if (cb) cb.hidden = true; updateMini(); },
    isOpen(){ return vcOpen; },
    handlePopState(){
      if (!vcOpen || view === 'list') return false;
      const st = history.state;
      view = (st && st.tab === 'voice' && st.voiceView) ? st.voiceView : 'list';
      showView(); if (view === 'list') renderList(); syncUI(); scrollTop();
      return true;
    },
    refresh(){ loadP = null; loadTracks(); },
    async resumePlay(){
      if (!curId) await restoreResume();
      if (curId && audio.paused){ stopOtherSound(); const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
      syncUI(); updateMini();
    },
    playFromDesk(ids){
      return loadTracks().then(() => {
        const live = tracks.filter(t => t && !t.hidden).map(t => t.id);
        const list = (Array.isArray(ids) && ids.length ? ids.filter(id => live.includes(id)) : []);
        const pool = list.length ? list : (live.length ? [live[Math.floor(Math.random() * live.length)]] : []);
        if (!pool.length) return false;
        playTable = pool.slice(); tableIdx = 0; ringIds = pool.slice(); queueOn = pool.length >= 2;
        playTrack(pool[0], true, false);
        updateMini();
        return true;
      });
    },
    toggleFromDesk(){
      if (!curId) return false;
      if (audio.paused) { stopOtherSound(); audio.play().catch(()=>{}); syncUI(); updateMini(); return true; }
      audio.pause(); syncUI(); updateMini(); return false;
    },
    getDeskState(){ return { hasTrack: !!curId, playing: !!curId && !audio.paused }; }
  };
}
