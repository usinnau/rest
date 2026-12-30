/* voice-cues.js v261230-2122a — 음성공양·큰글 모드 공용 가사/싱크 규칙 (단일 원본)
 *
 * [중요 · 도반/길벗 공통]
 * 가사 쪼개기(줄바꿈 vs 한 문단 구절)와 현재 하이라이트 위치 계산은
 * 이 파일 한 곳에서만 수정합니다. voice.js · senior.html 에 따로 복사하지 마세요.
 * 수정 시 index.html(voice-cues.js?v= · PAGE_VERS.voice) · senior.html(voice-cues.js?v= · .sr-ver) 버전 함께 갱신.
 */
(function (root) {
  function normCues(cues) {
    if (!Array.isArray(cues)) return [];
    return cues.map(function (c) {
      return Array.isArray(c)
        ? [Number(c[0]) || 0, String(c[1] || '').trim()]
        : [Number(c && c.t) || 0, String((c && c.text) || '').trim()];
    });
  }

  /* 반환: { mode: 'lines' | 'inline' | 'plain' | 'none', cues, items:[{ text, line, t? }] } */
  function buildLyricParts(track) {
    var lyrics = String((track && track.lyrics) || '').replace(/\r\n/g, '\n');
    var cues = normCues(track && track.cues);
    var lines = lyrics.split('\n');
    var nonEmpty = lines.filter(function (x) { return x.trim(); });

    if (cues.length && nonEmpty.length >= 2) {
      /* 줄바꿈 가사: 원문 줄만 유지하고 반복 cues는 pickActiveCue에서 원문 줄로 되돌아감(도돌이표) */
      return {
        mode: 'lines',
        cues: cues,
        items: lines.map(function (ln) {
          return { text: ln, line: ln.trim() };
        })
      };
    }
    if (cues.length) {
      /* 한 문단(줄바꿈 없음) 가사: cues 구절별 인라인 span (순서대로 하이라이트) */
      return {
        mode: 'inline',
        cues: cues,
        items: cues.map(function (c) {
          return { text: c[1], line: c[1], t: c[0] };
        })
      };
    }
    if (lyrics.trim()) {
      return {
        mode: 'plain',
        cues: [],
        items: lines.map(function (ln) { return { text: ln, line: ln.trim() }; })
      };
    }
    return { mode: 'none', cues: [], items: [] };
  }

  /* 반환: { cueIdx, onIdx } — pos < 0 이면 비활성(-1, -1) */
  function pickActiveCue(mode, lineDatas, cues, pos) {
    if (!Array.isArray(cues) || !cues.length || pos < 0) return { cueIdx: -1, onIdx: -1 };
    var idx = -1;
    for (var i = 0; i < cues.length; i++) {
      if (cues[i][0] <= pos) idx = i;
      else break;
    }
    if (idx < 0) return { cueIdx: -1, onIdx: -1 };
    /* 핵심: 한 문단 인라인(inline)은 글자 검색 금지 -> idx 그대로 써서 2회차 반복이 윗줄로 점프하지 않음 */
    if (mode === 'inline') {
      return { cueIdx: idx, onIdx: idx < lineDatas.length ? idx : -1 };
    }
    var txt = String(cues[idx][1] || '').trim();
    var onIdx = -1;
    for (var j = 0; j < lineDatas.length; j++) {
      var ln = lineDatas[j] || '';
      if (ln && txt && (ln === txt || ln.indexOf(txt) >= 0 || txt.indexOf(ln) >= 0)) {
        onIdx = j;
        break;
      }
    }
    if (onIdx < 0 && idx < lineDatas.length) onIdx = idx;
    return { cueIdx: idx, onIdx: onIdx };
  }

  root.VoiceCues = {
    normCues: normCues,
    buildLyricParts: buildLyricParts,
    pickActiveCue: pickActiveCue
  };
})(typeof window !== 'undefined' ? window : globalThis);
