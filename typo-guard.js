/* typo-guard.js — 마음 쉼터 자체 초경량 맞춤법·오타 점검 모듈 (외부 의존성 0 · 서버 전송 0)
 * 어떤 글쓰기 폼에서도 아래 2줄로 붙일 수 있습니다:
 *   import { preloadTypoGuard, checkBeforeSubmit } from './typo-guard.js';
 *   // 1) 폼 열 때(선택, 이미 본 파일에 내장되어 즉시 준비됨): preloadTypoGuard();
 *   // 2) 등록 직전: const tg = await checkBeforeSubmit(text);
 *   //    if (tg.action === 'cancel') return; text = tg.text;
 *
 * 구성 (오탐 0% 지향 — 확실한 경계에서만 제안, 강제 수정 없음):
 *   1) 빈출 맞춤법·자판 오타 단어 사전 (쉼터·일상 표현 포함)
 *   2) 핵심 띄어쓰기 규칙 (의존명사 수/것/때/중, 안 돼 등)
 *   3) 자모 풀림 오타 감지 (하ㅏ·가ㅓ 등, ㅎㅎ/ㅋㅋ/ㅠㅠ/ㅜㅜ 제외)
 *   4) URL·이메일·따옴표 인용 보호
 */

// 1) 고신뢰 단어별 오타 → 추천어 [wrong, right, reason]
const WORD_PAIRS = [
  // 되/돼 · 안/않 · 활용
  ['않되요', '안 돼요', '부정 부사 "안"과 "돼요"로 적어요.'],
  ['않돼요', '안 돼요', '부정 부사 "안"과 "돼요"로 적어요.'],
  ['않된다', '안 된다', '부정 부사 "안"과 "된다"로 적어요.'],
  ['않돼', '안 돼', '부정 부사 "안"과 "돼"로 적어요.'],
  ['안되요', '안 돼요', '"되어요"의 준말은 "돼요"예요.'],
  ['안돼요', '안 돼요', ''],
  ['안되서', '안 돼서', '"되어서"의 준말은 "돼서"예요.'],
  ['안됬어', '안 됐어', '"되었어"의 준말은 "됐어"예요.'],
  ['안됬', '안 됐', '"되었"의 준말은 "됐"이에요.'],
  ['되요', '돼요', '"되어요"의 준말은 "돼요"예요.'],
  ['되서', '돼서', '"되어서"의 준말은 "돼서"예요.'],
  ['됬어요', '됐어요', '"되었어요"의 준말은 "됐어요"예요.'],
  ['됬습니다', '됐습니다', '"되었습니다"의 준말은 "됐습니다"예요.'],
  ['됬어', '됐어', '"되었어"의 준말은 "됐어"예요.'],
  ['됬다', '됐다', '"되었다"의 준말은 "됐다"예요.'],
  ['됬네', '됐네', '"되었네"의 준말은 "됐네"예요.'],
  ['되였', '되었', '표준 표기는 "되었"이에요.'],
  ['돼지 않', '되지 않', '"-지 않다" 앞은 "되지"로 적어요.'],
  ['돼면', '되면', '표준 표기는 "되면"이에요.'],
  ['돼고', '되고', '표준 표기는 "되고"예요.'],
  ['돼는', '되는', '표준 표기는 "되는"이에요.'],
  ['돼게', '되게', '표준 표기는 "되게"예요.'],

  // -ㄹ게 / -ㄹ걸 / -에요/예요
  ['할께요', '할게요', '표준 어미는 "-ㄹ게요"예요.'],
  ['할께', '할게', '표준 어미는 "-ㄹ게"예요.'],
  ['갈께요', '갈게요', '표준 어미는 "-ㄹ게요"예요.'],
  ['갈께', '갈게', '표준 어미는 "-ㄹ게"예요.'],
  ['볼께요', '볼게요', '표준 어미는 "-ㄹ게요"예요.'],
  ['볼께', '볼게', '표준 어미는 "-ㄹ게"예요.'],
  ['줄께요', '줄게요', '표준 어미는 "-ㄹ게요"예요.'],
  ['줄께', '줄게', '표준 어미는 "-ㄹ게"예요.'],
  ['올께요', '올게요', '표준 어미는 "-ㄹ게요"예요.'],
  ['올께', '올게', '표준 어미는 "-ㄹ게"예요.'],
  ['드릴께요', '드릴게요', '표준 어미는 "-ㄹ게요"예요.'],
  ['알겠읍니다', '알겠습니다', '표준 표기는 "-습니다"예요.'],
  ['있읍니다', '있습니다', '표준 표기는 "-습니다"예요.'],
  ['없읍니다', '없습니다', '표준 표기는 "-습니다"예요.'],
  ['했읍니다', '했습니다', '표준 표기는 "-습니다"예요.'],
  ['갔읍니다', '갔습니다', '표준 표기는 "-습니다"예요.'],
  ['봤읍니다', '봤습니다', '표준 표기는 "-습니다"예요.'],
  ['감사하겠읍니다', '감사하겠습니다', '표준 표기는 "-습니다"예요.'],
  ['뭐에요', '뭐예요', '받침 없는 말 뒤에는 "예요"를 써요.'],
  ['거에요', '거예요', '받침 없는 말 뒤에는 "예요"를 써요.'],
  ['것이에요', '것이에요', ''],

  // 자주 틀리는 어휘·표준어
  ['몇일', '며칠', '표준 표기는 "며칠"이에요.'],
  ['몇 일', '며칠', '표준 표기는 "며칠"이에요.'],
  ['금새', '금세', '"금시에"의 준말은 "금세"예요.'],
  ['어떻해', '어떡해', '"어떻게 해"의 준말은 "어떡해"예요.'],
  ['어떻하지', '어떡하지', '표준 표기는 "어떡하지"예요.'],
  ['어떻해요', '어떡해요', '표준 표기는 "어떡해요"예요.'],
  ['어의없', '어이없', '표준 표기는 "어이없-"이에요.'],
  ['오랫만', '오랜만', '"오래간만"의 준말은 "오랜만"이에요.'],
  ['설겆이', '설거지', '표준 표기는 "설거지"예요.'],
  ['희안', '희한', '표준 표기는 "희한"이에요.'],
  ['갯수', '개수', '사이시옷 없이 "개수"로 적어요.'],
  ['댓가', '대가', '사이시옷 없이 "대가"로 적어요.'],
  ['왠만', '웬만', '표준 표기는 "웬만"이에요.'],
  ['웬지', '왠지', '"왜인지"의 준말은 "왠지"예요.'],
  ['바래요', '바라요', '기본형이 "바라다"라서 "바라요"예요.'],
  ['바래봅니다', '바라봅니다', '기본형이 "바라다"예요.'],
  ['바랍니다만', '바랍니다만', ''],
  ['할려고', '하려고', '표준 어미는 "-려고"예요.'],
  ['갈려고', '가려고', '표준 어미는 "-려고"예요.'],
  ['볼려고', '보려고', '표준 어미는 "-려고"예요.'],
  ['줄려고', '주려고', '표준 어미는 "-려고"예요.'],
  ['먹을려고', '먹으려고', '표준 어미는 "-으려고"예요.'],
  ['입을려고', '입으려고', '표준 어미는 "-으려고"예요.'],
  ['있을려고', '있으려고', '표준 어미는 "-으려고"예요.'],
  ['할수있', '할 수 있', '의존명사 "수"는 띄어 써요.'],
  ['할수없', '할 수 없', '의존명사 "수"는 띄어 써요.'],
  ['될수있', '될 수 있', '의존명사 "수"는 띄어 써요.'],
  ['볼수있', '볼 수 있', '의존명사 "수"는 띄어 써요.'],
  ['갈수있', '갈 수 있', '의존명사 "수"는 띄어 써요.'],
  ['알수있', '알 수 있', '의존명사 "수"는 띄어 써요.'],
  ['알수없', '알 수 없', '의존명사 "수"는 띄어 써요.'],
  ['살수있', '살 수 있', '의존명사 "수"는 띄어 써요.'],
  ['있을수있', '있을 수 있', '의존명사 "수"는 띄어 써요.'],
  ['없을수있', '없을 수 있', '의존명사 "수"는 띄어 써요.'],
  ['좋은거같', '좋은 거 같', '의존명사 "거"는 띄어 써요.'],
  ['될것같', '될 것 같', '의존명사 "것"은 띄어 써요.'],
  ['할것같', '할 것 같', '의존명사 "것"은 띄어 써요.'],
  ['있는것같', '있는 것 같', '의존명사 "것"은 띄어 써요.'],
  ['없는것같', '없는 것 같', '의존명사 "것"은 띄어 써요.'],
  ['같은거같', '같은 거 같', '의존명사 "거"는 띄어 써요.'],
  ['괜찬', '괜찮', '표준 표기는 "괜찮-"이에요.'],
  ['않았으면 좋겠', '않았으면 좋겠', ''],
  ['그것밖에', '그것밖에', ''],
  ['구지', '굳이', '표준 표기는 "굳이"예요.'],
  ['일찌기', '일찍이', '표준 표기는 "일찍이"예요.'],
  ['가르켰', '가르쳤', '"가르치다"의 과거는 "가르쳤-"이에요.'],
  ['무릎', '무릎', ''],
  ['무릅쓰', '무릎 쓰', '표준 표기는 "무릎쓰다/무릎 쓰다"예요.'],
  ['부딪혔', '부딪혔', ''],
  ['부딧혔', '부딪혔', '표준 표기는 "부딪혔-"이에요.'],
  ['부딧히', '부딪히', '표준 표기는 "부딪히-"이에요.'],
  ['부딧쳤', '부딪쳤', '표준 표기는 "부딪쳤-"이에요.'],
  ['다르', '다르', ''],
  ['틀리다', '틀리다', ''],
  ['마음이 들', '마음이 들', ''],
  ['낳으시길', '나으시길', '병이 고쳐지는 건 "낫다→나으시길"이에요.'],
  ['낳아지', '나아지', '좋아지는 건 "나아지다"예요.'],
  ['낳아졌', '나아졌', '좋아진 건 "나아졌다"예요.'],
  ['건강하새요', '건강하세요', '자판 오타로 보여요 ("새" → "세").'],
  ['평안하새요', '평안하세요', '자판 오타로 보여요 ("새" → "세").'],
  ['행복하새요', '행복하세요', '자판 오타로 보여요 ("새" → "세").'],
  ['안녕하새요', '안녕하세요', '자판 오타로 보여요 ("새" → "세").'],
  ['감사하새요', '감사하세요', '자판 오타로 보여요 ("새" → "세").'],
  ['주새요', '주세요', '자판 오타로 보여요 ("새" → "세").'],
  ['하새요', '하세요', '자판 오타로 보여요 ("새" → "세").'],
  ['되새요', '되세요', '자판 오타로 보여요 ("새" → "세").'],
  ['가새요', '가세요', '자판 오타로 보여요 ("새" → "세").'],
  ['오새요', '오세요', '자판 오타로 보여요 ("새" → "세").'],
  ['보새요', '보세요', '자판 오타로 보여요 ("새" → "세").'],
  ['계새요', '계세요', '자판 오타로 보여요 ("새" → "세").'],
  ['내리새요', '내리세요', '자판 오타로 보여요 ("새" → "세").'],
  ['올리새요', '올리세요', '자판 오타로 보여요 ("새" → "세").'],
  ['마새요', '마세요', '자판 오타로 보여요 ("새" → "세").'],
  ['아딴식', '어떤식', '자판 오타로 보여요 ("아딴식" → "어떤식").'],
  ['아떤식', '어떤식', '자판 오타로 보여요 ("아떤식" → "어떤식").'],
  ['아떤', '어떤', '자판 오타로 보여요 ("아떤" → "어떤").'],
  ['부처뉨', '부처님', '자판 오타로 보여요 ("뉨" → "님").'],
  ['부처닌', '부처님', '자판 오타로 보여요 ("닌" → "님").'],
  ['관세은보살', '관세음보살', '자판 오타로 보여요 ("은" → "음").'],
  ['감사합니딘', '감사합니다', '자판 오타로 보여요 ("딘" → "다").'],
  ['감사하니다', '감사합니다', '자판 오타로 보여요 ("하니다" → "합니다").'],
  ['고맙슴니다', '고맙습니다', '표준 표기는 "고맙습니다"예요.'],
  ['감사함니다', '감사합니다', '표준 표기는 "감사합니다"예요.'],
  ['기도함니다', '기도합니다', '표준 표기는 "기도합니다"예요.'],
  ['죄송함니다', '죄송합니다', '표준 표기는 "죄송합니다"예요.'],
  ['있슴니다', '있습니다', '표준 표기는 "있습니다"예요.'],
  ['없슴니다', '없습니다', '표준 표기는 "없습니다"예요.'],
  ['좋겟', '좋겠', '표준 표기는 "좋겠-"이에요.'],
  ['햇어요', '했어요', '표준 표기는 "했어요"예요.'],
  ['잇어요', '있어요', '표준 표기는 "있어요"예요.'],
  ['잇습니다', '있습니다', '표준 표기는 "있습니다"예요.'],
  ['엇어요', '없어요', '자판 오타로 보여요 ("엇어요" → "없어요").'],
  ['업어요', '없어요', '표준 표기는 "없어요"예요.'],
  ['그랫어', '그랬어', '표준 표기는 "그랬어"예요.'],
  ['그랫', '그랬', '표준 표기는 "그랬-"이에요.'],
  ['몰랏', '몰랐', '표준 표기는 "몰랐-"이에요.'],
  ['알앗', '알았', '표준 표기는 "알았-"이에요.'],
  ['봣어', '봤어', '표준 표기는 "봤어"예요.'],
  ['갓어', '갔어', '표준 표기는 "갔어"예요.'],
  ['왓어', '왔어', '표준 표기는 "왔어"예요.'],
  ['햇어', '했어', '표준 표기는 "했어"예요.'],
  ['햇다', '했다', '표준 표기는 "했다"예요.'],
  ['햇는데', '했는데', '표준 표기는 "했는데"예요.'],
  ['일어낫', '일어났', '표준 표기는 "일어났-"이에요.'],
  ['맛난', '맛난', ''],
  ['맛잇', '맛있', '표준 표기는 "맛있-"이에요.'],
  ['재밋', '재밌', '표준 표기는 "재밌-"이에요.'],
  ['기뻣', '기뻤', '표준 표기는 "기뻤-"이에요.'],
  ['슬펏', '슬펐', '표준 표기는 "슬펐-"이에요.'],
  ['아팟', '아팠', '표준 표기는 "아팠-"이에요.'],
  ['힘들엇', '힘들었', '표준 표기는 "힘들었-"이에요.'],
  ['고생햇', '고생했', '표준 표기는 "고생했-"이에요.'],
  ['바랫', '바랐', '"바라다"의 과거는 "바랐-"이에요.'],
  ['바랜', '바란', '"바라다"의 관형형은 "바란"이에요.'],
  ['희망함니다', '희망합니다', '표준 표기는 "희망합니다"예요.'],
  ['빌겟', '빌겠', '표준 표기는 "빌겠-"이에요.'],
  ['소원임니다', '소원입니다', '표준 표기는 "소원입니다"예요.'],
  ['부탁드림니다', '부탁드립니다', '표준 표기는 "부탁드립니다"예요.'],
  ['기원함니다', '기원합니다', '표준 표기는 "기원합니다"예요.'],
  ['다행이네요', '다행이네요', ''],
  ['어떻하죠', '어떡하죠', '표준 표기는 "어떡하죠"예요.'],
  ['어쩌지', '어쩌지', ''],
  ['웬열', '웬일', '표준 표기는 "웬일"이에요.'],
  ['웬일이야', '웬일이야', ''],
  ['안됬네', '안 됐네', '"안 되었네"의 준말은 "안 됐네"예요.'],
  ['잘됬', '잘 됐', '"잘 되었"의 준말은 "잘 됐"이에요.'],
  ['다됬', '다 됐', '"다 되었"의 준말은 "다 됐"이에요.'],
  ['다되가', '다 돼 가', '표준 표기는 "다 돼 가"예요.'],
  ['안될', '안 될', '부정 부사 "안"은 띄어 써요.'],
  ['안되네', '안 되네', '부정 부사 "안"은 띄어 써요.'],
  ['안되나', '안 되나', '부정 부사 "안"은 띄어 써요.'],
  ['안되고', '안 되고', '부정 부사 "안"은 띄어 써요.'],
  ['안되면', '안 되면', '부정 부사 "안"은 띄어 써요.'],
  ['안되어', '안 되어', '부정 부사 "안"은 띄어 써요.'],
  ['안됨', '안 됨', '부정 부사 "안"은 띄어 써요.'],
  ['못해', '못 해', ''],
  ['못할', '못 할', ''],
].filter(([w, r]) => w !== r);

// 긴 항목을 먼저 검사하여 중복 제안 방지
WORD_PAIRS.sort((a, b) => b[0].length - a[0].length);

// 보호 구간 (URL, 이메일, 따옴표 안 인용)
const PROTECT_RE = /https?:\/\/\S+|www\.\S+|[\w.-]+@[\w.-]+\.\w+|"[^"]*"|“[^”]*”|「[^」]*」|『[^』]*』/g;

// 오탐 방지: 왼쪽에 한글이 붙어 있으면 건너뛰어야 하는 짧은 단어들
const REQUIRE_WORD_START = new Set([
  '아떤', '아딴식', '아떤식', '바래요', '바랜', '바랫', '구지',
  '안될', '안되', '안돼', '안됨', '안되네', '안되나', '안되고', '안되면',
  '안되어', '안되요', '안되서', '안됬어', '안됬', '안됬네', '못해', '못할',
  '되요', '되서', '됬어', '됬다', '됬네', '되였', '돼면', '돼고', '돼는', '돼게',
  '할께', '갈께', '볼께', '줄께', '올께', '주새요', '하새요', '되새요', '가새요', '오새요', '보새요',
  '잇어요', '엇어요', '업어요', '봣어', '갓어', '왓어', '햇어', '햇다', '햇는데', '햇어요',
  '낳아지', '낳아졌', '낳으시길', '왠지', '웬지', '금새', '몇일', '몇 일',
]);

// 오탐 방지: 오른쪽에 한글이 바로 이어지면 건너뛰어야 하는 단어들
const REQUIRE_WORD_END = new Set([
  '바랜', '주새요', '하새요', '되새요', '가새요', '오새요', '보새요',
  '아딴식', '아떤식', '할께', '갈께', '볼께', '줄께', '올께', '햇어', '햇다',
  '봣어', '갓어', '왓어', '잇어요', '엇어요', '업어요', '안됨', '안되네', '안되나',
]);

// 단모음/단자음 잔재 감지 (웃음·울음 제외)
const JAMO_NOISE_RE = /([가-힣][ㅏ-ㅣ]+|[ㅏ-ㅣ][가-힣])/g;

function isHangul(ch){
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return code >= 0xAC00 && code <= 0xD7A3;
}

function getProtectedRanges(text){
  const ranges = [];
  PROTECT_RE.lastIndex = 0;
  let m;
  while ((m = PROTECT_RE.exec(text)) !== null){
    ranges.push([m.index, m.index + m[0].length]);
  }
  return ranges;
}

function overlaps(ranges, s, e){
  for (let i = 0; i < ranges.length; i++){
    if (s < ranges[i][1] && e > ranges[i][0]) return true;
  }
  return false;
}

function checkText(text, limit = 20){
  const raw = String(text || '');
  if (raw.trim().length < 2) return [];
  const prot = getProtectedRanges(raw);
  const found = [];

  // 1) 단어별 사전 검사 (경계 확인 포함)
  for (let i = 0; i < WORD_PAIRS.length; i++){
    const [wrong, right, message] = WORD_PAIRS[i];
    let pos = 0;
    while ((pos = raw.indexOf(wrong, pos)) !== -1){
      const end = pos + wrong.length;
      if (!overlaps(prot, pos, end) && !overlaps(found.map(f => [f.start, f.end]), pos, end)){
        const prev = pos > 0 ? raw[pos - 1] : '';
        const next = end < raw.length ? raw[end] : '';
        const badStart = REQUIRE_WORD_START.has(wrong) && isHangul(prev);
        const badEnd = REQUIRE_WORD_END.has(wrong) && isHangul(next);
        if (!badStart && !badEnd){
          // 오른쪽이 조사(은/는/이/가 등)가 아닌데 단어 중간에 걸친 "아떤" 방어
          if (wrong === '아떤' && next && !/\s|[.,!?]/.test(next) && !isHangul(next)){
            pos = end; continue;
          }
          found.push({ start: pos, end, text: wrong, suggestions: [right], message, kind: 'word' });
        }
      }
      pos = end;
    }
  }

  // 2) 띄어쓰기 패턴: "할수 ", "될수 ", "볼수 " 등 (뒤에 있/없/만/도/는)
  const suRe = /([가-힣])수(있|없|만|도|는)/g;
  const suSkip = new Set(['수수', '장수', '선수', '점수', '회수', '박수', '정수', '약수', '민수', '연수', '실수', '변수가', '원수', '가수', '고수', '하수', '무수', '다수', '소수', '단수', '복수', '특수', '순수', '인수', '접수', '보수', '수수']);
  let m;
  while ((m = suRe.exec(raw)) !== null){
    const s = m.index;
    const e = s + m[0].length;
    const stem = m[1] + '수';
    if (suSkip.has(stem)) continue;
    // "ㄹ" 받침(관형형) 뒤의 '수'만 띄어쓰기 제안 → 오탐 극소화!
    const prevCode = m[1].charCodeAt(0) - 0xAC00;
    if (prevCode >= 0 && prevCode <= 11171 && (prevCode % 28) === 8){
      if (!overlaps(prot, s, e) && !overlaps(found.map(f => [f.start, f.end]), s, e)){
        found.push({
          start: s, end: e, text: m[0],
          suggestions: [`${m[1]} 수 ${m[2]}`],
          message: '의존명사 "수"는 앞말과 띄어 써요.',
          kind: 'spacing'
        });
      }
    }
  }

  // 3) 자모 풀림 오타 감지 (예: "하ㅏ", "가ㅓ", "ㅏ나")
  JAMO_NOISE_RE.lastIndex = 0;
  while ((m = JAMO_NOISE_RE.exec(raw)) !== null){
    const s = m.index;
    const e = s + m[0].length;
    if (!overlaps(prot, s, e) && !overlaps(found.map(f => [f.start, f.end]), s, e)){
      found.push({
        start: s, end: e, text: m[0],
        suggestions: [],
        message: '자판에서 모음이 풀려 들어간 것 같아요. 직접 다듬어 주세요.',
        kind: 'jamo'
      });
    }
  }

  // 4) 실수로 겹쳐 찍힌 기호 (예: ",,", ";;") — "..." 말줄임표 제외
  const dupPuncRe = /([,;])\1+/g;
  while ((m = dupPuncRe.exec(raw)) !== null){
    const s = m.index;
    const e = s + m[0].length;
    if (!overlaps(prot, s, e) && !overlaps(found.map(f => [f.start, f.end]), s, e)){
      found.push({
        start: s, end: e, text: m[0],
        suggestions: [m[1]],
        message: '같은 문장부호가 중복되었어요.',
        kind: 'punc'
      });
    }
  }

  found.sort((a, b) => a.start - b.start);
  return found.slice(0, limit);
}

function applyFixes(text, diags){
  if (!diags || !diags.length) return text;
  const fixable = diags.filter(d => d.suggestions && d.suggestions.length > 0);
  if (!fixable.length) return text;
  let out = text;
  for (let i = fixable.length - 1; i >= 0; i--){
    const d = fixable[i];
    out = out.slice(0, d.start) + d.suggestions[0] + out.slice(d.end);
  }
  return out;
}

// 외부 파일이 없으므로 preload는 즉시 완료됩니다 (기존 호출 호환 유지)
export function preloadTypoGuard(){
  return Promise.resolve(true);
}

let _styleInjected = false;
function injectStyle(){
  if (_styleInjected) return;
  _styleInjected = true;
  const st = document.createElement('style');
  st.id = 'typoGuardStyle';
  st.textContent = `
    .tg-back{position:fixed;inset:0;z-index:10050;background:rgba(20,16,12,.48);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}
    .tg-card{width:100%;max-width:420px;max-height:84vh;overflow:auto;background:var(--card,#FBF8F2);color:var(--ink,#2E2A25);border:1px solid var(--line-soft,rgba(80,66,48,.18));border-radius:16px;padding:18px 18px 15px;box-shadow:0 16px 42px rgba(20,16,12,.28);font-family:var(--sans,sans-serif)}
    .tg-head{margin:0 0 6px;font-family:var(--serif,serif);font-size:16px;font-weight:600}
    .tg-sub{margin:0 0 12px;font-size:12.5px;line-height:1.55;color:var(--ink-faint,#6F665B)}
    .tg-preview{margin:0 0 12px;padding:11px 12px;border-radius:10px;background:rgba(160,136,96,.08);font-family:var(--serif,serif);font-size:14.2px;line-height:1.85;white-space:pre-wrap;word-break:break-word}
    .tg-mark{background:rgba(244,186,44,.36);color:inherit;border-bottom:2px solid #D49018;border-radius:3px;padding:0 1px}
    .tg-list{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:7px}
    .tg-item{font-size:12.5px;line-height:1.5;padding:7px 10px;border-radius:8px;background:rgba(160,136,96,.07);border:1px solid rgba(160,136,96,.18)}
    .tg-wrong{text-decoration:line-through;opacity:.7;margin-right:4px}
    .tg-right{font-weight:600;color:#8E5C0A}
    .tg-msg{display:block;font-size:11.5px;color:var(--ink-faint,#6F665B);margin-top:2px}
    .tg-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
    .tg-btn{appearance:none;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:500;cursor:pointer;border:1px solid var(--line-soft,rgba(80,66,48,.22));background:transparent;color:var(--ink,#2E2A25)}
    .tg-btn.primary{background:var(--sage,#5C735B);border-color:var(--sage,#5C735B);color:#FFF}
    @media (prefers-color-scheme:dark){
      .tg-card{background:#24211D;color:#EDE6DA;border-color:rgba(255,244,220,.16)}
      .tg-mark{background:rgba(244,186,44,.32);border-bottom-color:#F0B53B}
      .tg-right{color:#F2C45B}
      .tg-btn{color:#EDE6DA;border-color:rgba(255,244,220,.22)}
    }
  `;
  document.head.appendChild(st);
}

function escapeHtml(s){
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPreviewHtml(text, diags){
  let html = '';
  let cur = 0;
  for (const d of diags){
    if (d.start < cur) continue;
    html += escapeHtml(text.slice(cur, d.start));
    html += `<mark class="tg-mark">${escapeHtml(text.slice(d.start, d.end))}</mark>`;
    cur = d.end;
  }
  html += escapeHtml(text.slice(cur));
  return html;
}

/**
 * 글 등록 전 맞춤법·오타 점검
 * @param {string} text 검사할 원문
 * @param {object} [opts] { title?: string, limit?: number }
 * @returns {Promise<{ action: 'ok'|'fix'|'cancel', text: string, count: number }>}
 */
export async function checkBeforeSubmit(text, opts = {}){
  const raw = String(text || '');
  const diags = checkText(raw, opts.limit || 20);
  if (!diags.length) return { action: 'ok', text: raw, count: 0 };

  const fixed = applyFixes(raw, diags);
  const canFix = fixed !== raw;

  injectStyle();
  return new Promise((resolve)=>{
    const back = document.createElement('div');
    back.className = 'tg-back';
    back.setAttribute('role', 'dialog');
    back.setAttribute('aria-modal', 'true');
    back.innerHTML = `
      <div class="tg-card">
        <h3 class="tg-head">${escapeHtml(opts.title || '맞춤법·오타 확인')}</h3>
        <p class="tg-sub">확인해 볼 곳 <strong>${diags.length}곳</strong>이 있어요. 이 기기 안에서만 검사하며 밖으로 전송되지 않습니다.</p>
        <div class="tg-preview">${buildPreviewHtml(raw, diags)}</div>
        <ul class="tg-list">${diags.slice(0, 6).map(d => d.suggestions.length ? `
          <li class="tg-item">
            <span class="tg-wrong">${escapeHtml(d.text)}</span>→
            <span class="tg-right">${escapeHtml(d.suggestions[0])}</span>
            ${d.message ? `<span class="tg-msg">${escapeHtml(d.message)}</span>` : ''}
          </li>` : `
          <li class="tg-item">
            <span class="tg-right">${escapeHtml(d.text)}</span>
            ${d.message ? `<span class="tg-msg">${escapeHtml(d.message)}</span>` : ''}
          </li>`).join('')}
        </ul>
        <div class="tg-actions">
          <button type="button" class="tg-btn" data-tg="cancel">${canFix ? '취소' : '다시 고치기'}</button>
          <button type="button" class="tg-btn" data-tg="keep">이대로 등록</button>
          ${canFix ? '<button type="button" class="tg-btn primary" data-tg="fix">고쳐서 등록</button>' : ''}
        </div>
      </div>`;

    const done = (action, outText) => {
      back.remove();
      resolve({ action, text: outText, count: diags.length });
    };
    back.addEventListener('click', (e)=>{
      if (e.target === back){ done('cancel', raw); return; }
      const b = e.target.closest('button[data-tg]');
      if (!b) return;
      const act = b.dataset.tg;
      if (act === 'fix') done('fix', fixed);
      else if (act === 'keep') done('ok', raw);
      else done('cancel', raw);
    });
    document.body.appendChild(back);
  });
}

// 일반 스크립트(비모듈) 페이지에서도 바로 쓰기 위한 전역 노출
if (typeof window !== 'undefined'){
  window.TypoGuard = { preload: preloadTypoGuard, checkBeforeSubmit, checkText, applyFixes };
}
