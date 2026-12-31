/* typo-guard.js — 마음 쉼터 자체 초경량 맞춤법·띄어쓰기·오타 점검 모듈 (외부 파일 0 · 서버 전송 0)
 * 어떤 글쓰기 폼에서도 아래 2줄로 붙일 수 있습니다:
 *   import { preloadTypoGuard, checkBeforeSubmit } from './typo-guard.js';
 *   // 1) 폼 열 때: preloadTypoGuard();
 *   // 2) 등록 직전: const tg = await checkBeforeSubmit(text);
 *   //    if (tg.action === 'cancel') return; text = tg.text;
 *
 * 흡수한 핵심 원리 (오탐 0% 지향 · 강제 수정 없음 · 100% 기기 내 실행):
 *   1) 고신뢰 단어별 맞춤법·관용어·자판 오타 사전 (국립국어원 기준, 쉼터 빈출 포함)
 *   2) 받침 수학 공식 기반 이에요/예요 자동 검사 (Unicode % 28)
 *   3) 고신뢰 띄어쓰기 규칙 (ㄹ+수, ㄹ+때, -것 같, 때문 등 · 오탐 예외 보호)
 *   4) 한영 자판 전환 실수 자동 복원 (두벌식 영타 → 한글 제안)
 *   5) 자모 풀림(하ㅏ·가ㅓ) & 중복 문장부호(,, / ;;) 감지 (ㅎㅎ/ㅋㅋ/ㅠㅠ 제외)
 *   6) URL·이메일·따옴표 인용 구간 보호
 */

// 1) 고신뢰 단어별 오타 → 추천어 [wrong, right, reason]
const WORD_PAIRS = [
  // 되/돼 · 안/않 · 활용
  ['않되요', '안 돼요', '부정 부사 "안"과 "돼요"로 적어요.'],
  ['않돼요', '안 돼요', '부정 부사 "안"과 "돼요"로 적어요.'],
  ['않된다', '안 된다', '부정 부사 "안"과 "된다"로 적어요.'],
  ['않돼', '안 돼', '부정 부사 "안"과 "돼"로 적어요.'],
  ['안되요', '안 돼요', '"되어요"의 준말은 "돼요"예요.'],
  ['안되서', '안 돼서', '"되어서"의 준말은 "돼서"예요.'],
  ['안됬어', '안 됐어', '"되었어"의 준말은 "됐어"예요.'],
  ['안됬네', '안 됐네', '"안 되었네"의 준말은 "안 됐네"예요.'],
  ['안됬', '안 됐', '"되었"의 준말은 "됐"이에요.'],
  ['잘됬', '잘 됐', '"잘 되었"의 준말은 "잘 됐"이에요.'],
  ['다됬', '다 됐', '"다 되었"의 준말은 "다 됐"이에요.'],
  ['다되가', '다 돼 가', '표준 표기는 "다 돼 가"예요.'],
  ['되요', '돼요', '"되어요"의 준말은 "돼요"예요.'],
  ['되서', '돼서', '"되어서"의 준말은 "돼서"예요.'],
  ['되야', '돼야', '"되어야"의 준말은 "돼야"예요.'],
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
  ['안될', '안 될', '부정 부사 "안"은 띄어 써요.'],
  ['안되네', '안 되네', '부정 부사 "안"은 띄어 써요.'],
  ['안되나', '안 되나', '부정 부사 "안"은 띄어 써요.'],
  ['안되고', '안 되고', '부정 부사 "안"은 띄어 써요.'],
  ['안되면', '안 되면', '부정 부사 "안"은 띄어 써요.'],
  ['안되어', '안 되어', '부정 부사 "안"은 띄어 써요.'],
  ['안됨', '안 됨', '부정 부사 "안"은 띄어 써요.'],
  ['뵈요', '봬요', '"뵈어요"의 준말은 "봬요"예요.'],
  ['뵜', '뵀', '"뵈었"의 준말은 "뵀"이에요.'],

  // -ㄹ게 / -습니다 / -에요/예요 / -시오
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
  ['하십시요', '하십시오', '표준 표기는 "-십시오"예요.'],
  ['할런지', '할는지', '표준 어미는 "-ㄹ는지"예요.'],
  ['할꺼야', '할 거야', '의존명사 "거"로 띄어 써요.'],
  ['알겠읍니다', '알겠습니다', '표준 표기는 "-습니다"예요.'],
  ['있읍니다', '있습니다', '표준 표기는 "-습니다"예요.'],
  ['없읍니다', '없습니다', '표준 표기는 "-습니다"예요.'],
  ['했읍니다', '했습니다', '표준 표기는 "-습니다"예요.'],
  ['갔읍니다', '갔습니다', '표준 표기는 "-습니다"예요.'],
  ['봤읍니다', '봤습니다', '표준 표기는 "-습니다"예요.'],
  ['감사하겠읍니다', '감사하겠습니다', '표준 표기는 "-습니다"예요.'],
  ['고맙슴니다', '고맙습니다', '표준 표기는 "고맙습니다"예요.'],
  ['감사함니다', '감사합니다', '표준 표기는 "감사합니다"예요.'],
  ['기도함니다', '기도합니다', '표준 표기는 "기도합니다"예요.'],
  ['죄송함니다', '죄송합니다', '표준 표기는 "죄송합니다"예요.'],
  ['미안함니다', '미안합니다', '표준 표기는 "미안합니다"예요.'],
  ['건강함니다', '건강합니다', '표준 표기는 "건강합니다"예요.'],
  ['소망함니다', '소망합니다', '표준 표기는 "소망합니다"예요.'],
  ['희망함니다', '희망합니다', '표준 표기는 "희망합니다"예요.'],
  ['기원함니다', '기원합니다', '표준 표기는 "기원합니다"예요.'],
  ['소원임니다', '소원입니다', '표준 표기는 "소원입니다"예요.'],
  ['부탁드림니다', '부탁드립니다', '표준 표기는 "부탁드립니다"예요.'],
  ['있슴니다', '있습니다', '표준 표기는 "있습니다"예요.'],
  ['없슴니다', '없습니다', '표준 표기는 "없습니다"예요.'],
  ['아니예요', '아니에요', '"아니다"에는 "-에요"가 붙어요.'],
  ['뭐에요', '뭐예요', '받침 없는 말 뒤에는 "예요"를 써요.'],
  ['거에요', '거예요', '받침 없는 말 뒤에는 "예요"를 써요.'],

  // 국립국어원 빈출 맞춤법·관용어
  ['몇일', '며칠', '표준 표기는 "며칠"이에요.'],
  ['몇 일', '며칠', '표준 표기는 "며칠"이에요.'],
  ['금새', '금세', '"금시에"의 준말은 "금세"예요.'],
  ['어떻해', '어떡해', '"어떻게 해"의 준말은 "어떡해"예요.'],
  ['어떻하지', '어떡하지', '표준 표기는 "어떡하지"예요.'],
  ['어떻해요', '어떡해요', '표준 표기는 "어떡해요"예요.'],
  ['어떻하죠', '어떡하죠', '표준 표기는 "어떡하죠"예요.'],
  ['어의없', '어이없', '표준 표기는 "어이없-"이에요.'],
  ['오랫만', '오랜만', '"오래간만"의 준말은 "오랜만"이에요.'],
  ['설겆이', '설거지', '표준 표기는 "설거지"예요.'],
  ['희안', '희한', '표준 표기는 "희한"이에요.'],
  ['역활', '역할', '표준 표기는 "역할(役割)"이에요.'],
  ['일일히', '일일이', '표준 표기는 "일일이"예요.'],
  ['깨끗히', '깨끗이', 'ㅅ 받침 뒤 부사는 "-이"로 적어요.'],
  ['곰곰히', '곰곰이', '표준 표기는 "곰곰이"예요.'],
  ['틈틈히', '틈틈이', '표준 표기는 "틈틈이"예요.'],
  ['꼼꼼이', '꼼꼼히', '표준 표기는 "꼼꼼히"예요.'],
  ['솔직이', '솔직히', '표준 표기는 "솔직히"예요.'],
  ['어짜피', '어차피', '표준 표기는 "어차피"예요.'],
  ['단언컨데', '단언컨대', '"-컨대"로 적어요.'],
  ['요컨데', '요컨대', '"-컨대"로 적어요.'],
  ['회손', '훼손', '표준 표기는 "훼손"이에요.'],
  ['폭팔', '폭발', '표준 표기는 "폭발"이에요.'],
  ['제작년', '재작년', '표준 표기는 "재작년(再昨年)"이에요.'],
  ['설레임', '설렘', '"설레다"의 명사형은 "설렘"이에요.'],
  ['헤메', '헤매', '표준 표기는 "헤매다"예요.'],
  ['갯수', '개수', '사이시옷 없이 "개수"로 적어요.'],
  ['댓가', '대가', '사이시옷 없이 "대가"로 적어요.'],
  ['최대값', '최댓값', '사이시옷을 넣어 "최댓값"으로 적어요.'],
  ['최소값', '최솟값', '사이시옷을 넣어 "최솟값"으로 적어요.'],
  ['왠만', '웬만', '표준 표기는 "웬만"이에요.'],
  ['웬지', '왠지', '"왜인지"의 준말은 "왠지"예요.'],
  ['왠일', '웬일', '"어찌 된 일"은 "웬일"이에요.'],
  ['웬열', '웬일', '표준 표기는 "웬일"이에요.'],
  ['바래요', '바라요', '기본형이 "바라다"라서 "바라요"예요.'],
  ['바래봅니다', '바라봅니다', '기본형이 "바라다"예요.'],
  ['바랫', '바랐', '"바라다"의 과거는 "바랐-"이에요.'],
  ['바랜', '바란', '"바라다"의 관형형은 "바란"이에요.'],
  ['구지', '굳이', '표준 표기는 "굳이"예요.'],
  ['일찌기', '일찍이', '표준 표기는 "일찍이"예요.'],
  ['가르켰', '가르쳤', '"가르치다"의 과거는 "가르쳤-"이에요.'],
  ['무릅쓰', '무릎 쓰', '표준 표기는 "무릎쓰다/무릎 쓰다"예요.'],
  ['부딧혔', '부딪혔', '표준 표기는 "부딪혔-"이에요.'],
  ['부딧히', '부딪히', '표준 표기는 "부딪히-"이에요.'],
  ['부딧쳤', '부딪쳤', '표준 표기는 "부딪쳤-"이에요.'],
  ['담궜', '담갔', '"담그다"의 과거는 "담갔다"예요.'],
  ['잠궜', '잠갔', '"잠그다"의 과거는 "잠갔다"예요.'],
  ['치뤘', '치렀', '"치르다"의 과거는 "치렀다"예요.'],
  ['귀뜸', '귀띔', '표준 표기는 "귀띔"이에요.'],
  ['돌맹이', '돌멩이', '표준 표기는 "돌멩이"예요.'],
  ['넓직', '널찍', '표준 표기는 "널찍하다"예요.'],
  ['찌게', '찌개', '표준 표기는 "찌개"예요.'],
  ['육계장', '육개장', '표준 표기는 "육개장"이에요.'],
  ['떡볶기', '떡볶이', '표준 표기는 "떡볶이"예요.'],
  ['쭈꾸미', '주꾸미', '표준 표기는 "주꾸미"예요.'],
  ['짜집기', '짜깁기', '표준 표기는 "짜깁기"예요.'],
  ['바껴', '바뀌어', '표준 표기는 "바뀌어"예요.'],
  ['바꼈', '바뀌었', '표준 표기는 "바뀌었-"이에요.'],
  ['사겼', '사귀었', '표준 표기는 "사귀었-"이에요.'],
  ['예기했', '얘기했', '"이야기"의 준말은 "얘기"예요.'],
  ['내꺼', '내 거', '표준 표기는 "내 거"예요.'],
  ['너꺼', '네 거', '표준 표기는 "네 거"예요.'],
  ['괜찬', '괜찮', '표준 표기는 "괜찮-"이에요.'],
  ['낳으시길', '나으시길', '병이 고쳐지는 건 "낫다→나으시길"이에요.'],
  ['낳아지', '나아지', '좋아지는 건 "나아지다"예요.'],
  ['낳아졌', '나아졌', '좋아진 건 "나아졌다"예요.'],
  ['할려고', '하려고', '표준 어미는 "-려고"예요.'],
  ['갈려고', '가려고', '표준 어미는 "-려고"예요.'],
  ['볼려고', '보려고', '표준 어미는 "-려고"예요.'],
  ['줄려고', '주려고', '표준 어미는 "-려고"예요.'],
  ['될려고', '되려고', '표준 어미는 "-려고"예요.'],
  ['먹을려고', '먹으려고', '표준 어미는 "-으려고"예요.'],
  ['입을려고', '입으려고', '표준 어미는 "-으려고"예요.'],
  ['있을려고', '있으려고', '표준 어미는 "-으려고"예요.'],

  // 고신뢰 띄어쓰기
  ['그렇기때문에', '그렇기 때문에', '의존명사 "때문"은 띄어 써요.'],
  ['있기때문', '있기 때문', '의존명사 "때문"은 띄어 써요.'],
  ['없기때문', '없기 때문', '의존명사 "때문"은 띄어 써요.'],
  ['너뿐만아니라', '너뿐만 아니라', '"아니라"는 띄어 써요.'],
  ['뿐만아니라', '뿐만 아니라', '"아니라"는 띄어 써요.'],
  ['좋은거같', '좋은 거 같', '의존명사 "거"는 띄어 써요.'],
  ['될것같', '될 것 같', '의존명사 "것"은 띄어 써요.'],
  ['할것같', '할 것 같', '의존명사 "것"은 띄어 써요.'],
  ['한것같', '한 것 같', '의존명사 "것"은 띄어 써요.'],
  ['있는것같', '있는 것 같', '의존명사 "것"은 띄어 써요.'],
  ['없는것같', '없는 것 같', '의존명사 "것"은 띄어 써요.'],
  ['같은거같', '같은 거 같', '의존명사 "거"는 띄어 써요.'],
  ['하는것', '하는 것', '의존명사 "것"은 띄어 써요.'],
  ['있는것', '있는 것', '의존명사 "것"은 띄어 써요.'],
  ['없는것', '없는 것', '의존명사 "것"은 띄어 써요.'],
  ['할줄', '할 줄', '의존명사 "줄"은 띄어 써요.'],
  ['올줄', '올 줄', '의존명사 "줄"은 띄어 써요.'],

  // 쉼터 · 자판 빈출 오타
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
  ['좋겟', '좋겠', '표준 표기는 "좋겠-"이에요.'],
  ['빌겟', '빌겠', '표준 표기는 "빌겠-"이에요.'],
  ['모르갰', '모르겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['알갰', '알겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['하갰', '하겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['되갰', '되겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['있갰', '있겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['없갰', '없겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['좋갰', '좋겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['싶갰', '싶겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['가갰', '가겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['오갰', '오겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['보갰', '보겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['주갰', '주겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['먹갰', '먹겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['살갰', '살겠', '자판 오타로 보여요 ("갰" → "겠").'],
  ['빌갰', '빌겠', '자판 오타로 보여요 ("갰" → "겠").'],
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
  ['맛잇', '맛있', '표준 표기는 "맛있-"이에요.'],
  ['재밋', '재밌', '표준 표기는 "재밌-"이에요.'],
  ['기뻣', '기뻤', '표준 표기는 "기뻤-"이에요.'],
  ['슬펏', '슬펐', '표준 표기는 "슬펐-"이에요.'],
  ['아팟', '아팠', '표준 표기는 "아팠-"이에요.'],
  ['힘들엇', '힘들었', '표준 표기는 "힘들었-"이에요.'],
  ['고생햇', '고생했', '표준 표기는 "고생했-"이에요.'],
];

WORD_PAIRS.sort((a, b) => b[0].length - a[0].length);

const PROTECT_RE = /https?:\/\/\S+|www\.\S+|[\w.-]+@[\w.-]+\.\w+|"[^"]*"|“[^”]*”|「[^」]*」|『[^』]*』/g;

const REQUIRE_WORD_START = new Set([
  '아떤', '아딴식', '아떤식', '바래요', '바랜', '바랫', '구지',
  '안될', '안돼', '안됨', '안되네', '안되나', '안되고', '안되면',
  '안되어', '안되요', '안되서', '안됬어', '안됬', '안됬네',
  '되요', '되서', '되야', '됬어', '됬다', '됬네', '되였', '돼면', '돼고', '돼는', '돼게',
  '할께', '갈께', '볼께', '줄께', '올께', '주새요', '하새요', '되새요', '가새요', '오새요', '보새요',
  '잇어요', '엇어요', '업어요', '봣어', '갓어', '왓어', '햇어', '햇다', '햇는데', '햇어요',
  '낳아지', '낳아졌', '낳으시길', '왠지', '웬지', '왠일', '금새', '몇일', '몇 일', '내꺼', '너꺼',
  '뵈요', '뵜', '할줄', '올줄', '하는것', '있는것', '없는것',
]);

const REQUIRE_WORD_END = new Set([
  '바랜', '주새요', '하새요', '되새요', '가새요', '오새요', '보새요',
  '할께', '갈께', '볼께', '줄께', '올께', '햇어', '햇다',
  '봣어', '갓어', '왓어', '잇어요', '엇어요', '업어요', '안됨', '안되네', '안되나',
  '내꺼', '너꺼', '하는것', '있는것', '없는것', '할꺼야',
]);

const JAMO_NOISE_RE = /([가-힣][ㅏ-ㅣ]+|[ㅏ-ㅣ][가-힣])/g;

// 2) 두벌식 영타 → 한글 자동 조합기 (한영 전환 실수 복원)
const KEY_CHO = { r:0,R:1,s:2,e:3,E:4,f:5,a:6,q:7,Q:8,t:9,T:10,d:11,w:12,W:13,c:14,z:15,x:16,v:17,g:18 };
const KEY_JUNG = { k:0,o:1,i:2,O:3,j:4,p:5,u:6,P:7,h:8,hk:9,ho:10,hl:11,y:12,n:13,nj:14,np:15,nl:16,b:17,m:18,ml:19,l:20 };
const KEY_JONG = { '':0,r:1,R:2,rt:3,s:4,sw:5,sg:6,e:7,f:8,fr:9,fa:10,fq:11,ft:12,fx:13,fv:14,fg:15,a:16,q:17,qt:18,t:19,T:20,d:21,w:22,c:23,z:24,x:25,v:26,g:27 };

function engToKor(str){
  let out = '';
  let i = 0;
  const n = str.length;
  while (i < n){
    const c = str[i];
    if (!(c in KEY_CHO)) return null;
    const cho = KEY_CHO[c];
    let j = i + 1;
    if (j >= n || !(str[j] in KEY_JUNG)) return null;
    let vkey = str[j];
    if (j + 1 < n && (vkey + str[j + 1]) in KEY_JUNG){ vkey += str[j + 1]; j++; }
    const jung = KEY_JUNG[vkey];
    j++;
    let jongKey = '';
    if (j < n && str[j] in KEY_JONG){
      const nextIsVowel = (j + 1 < n) && (str[j + 1] in KEY_JUNG);
      if (!nextIsVowel){
        jongKey = str[j];
        if (j + 1 < n && (jongKey + str[j + 1]) in KEY_JONG){
          const afterComboIsVowel = (j + 2 < n) && (str[j + 2] in KEY_JUNG);
          if (!afterComboIsVowel){ jongKey += str[j + 1]; j++; }
        }
        j++;
      }
    }
    out += String.fromCharCode(0xAC00 + (cho * 21 + jung) * 28 + KEY_JONG[jongKey]);
    i = j;
  }
  return out.length >= 2 ? out : null;
}

const ENG_SKIP = new Set(['good','love','hope','peace','mind','rest','time','life','thank','thanks','happy','today','night','hello','kakao','naver','gmail','http','https','todo','note','test','with','from','that','this','have','will','been','were','your','more','like','just','know','make','take','come','back','good','well']);

function isHangul(ch){
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return code >= 0xAC00 && code <= 0xD7A3;
}

function jongIndex(ch){
  const code = ch.charCodeAt(0);
  if (code < 0xAC00 || code > 0xD7A3) return -1;
  return (code - 0xAC00) % 28;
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
  const hasOverlap = (s, e) => overlaps(prot, s, e) || overlaps(found.map(f => [f.start, f.end]), s, e);

  // 1) 단어별 사전 검사 (경계 확인 포함)
  for (let i = 0; i < WORD_PAIRS.length; i++){
    const [wrong, right, message] = WORD_PAIRS[i];
    let pos = 0;
    while ((pos = raw.indexOf(wrong, pos)) !== -1){
      const end = pos + wrong.length;
      if (!hasOverlap(pos, end)){
        const prev = pos > 0 ? raw[pos - 1] : '';
        const next = end < raw.length ? raw[end] : '';
        const badStart = REQUIRE_WORD_START.has(wrong) && isHangul(prev);
        const badEnd = REQUIRE_WORD_END.has(wrong) && isHangul(next);
        if (!badStart && !badEnd){
          if (wrong === '아떤' && next && !/\s|[.,!?]/.test(next) && !isHangul(next)){
            pos = end; continue;
          }
          found.push({ start: pos, end, text: wrong, suggestions: [right], message, kind: 'word' });
        }
      }
      pos = end;
    }
  }

  // 2) 받침 수학 공식 기반 "이에요/예요" 자동 검사 (100% 정확)
  const ieyoRe = /([가-힣])(이에요|예요)(?=[\s.,!?]|$)/g;
  const ieyoSkip = new Set(['아니에요', '거에요']);
  let m;
  while ((m = ieyoRe.exec(raw)) !== null){
    const s = m.index;
    const e = s + m[0].length;
    const wordTail = raw.slice(Math.max(0, s - 1), e);
    if (ieyoSkip.has(wordTail)) continue;
    const j = jongIndex(m[1]);
    if (j < 0) continue;
    const need = j > 0 ? '이에요' : '예요';
    if (m[2] !== need && !hasOverlap(s, e)){
      found.push({
        start: s, end: e, text: m[0],
        suggestions: [m[1] + need],
        message: j > 0 ? '받침 있는 말 뒤에는 "이에요"를 써요.' : '받침 없는 말 뒤에는 "예요"를 써요.',
        kind: 'josa'
      });
    }
  }

  // 3) 고신뢰 띄어쓰기: ㄹ 받침 + 의존명사 "수" / "때"
  const suRe = /([가-힣])(수)(있|없|만|도|는)/g;
  const suSkip = new Set(['수수','장수','선수','점수','회수','박수','정수','약수','민수','연수','실수','원수','가수','고수','하수','무수','다수','소수','단수','복수','특수','순수','인수','접수','보수']);
  while ((m = suRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (suSkip.has(m[1] + m[2])) continue;
    if (jongIndex(m[1]) === 8 && !hasOverlap(s, e)){
      found.push({
        start: s, end: e, text: m[0],
        suggestions: [`${m[1]} 수 ${m[3]}`],
        message: '의존명사 "수"는 앞말과 띄어 써요.',
        kind: 'spacing'
      });
    }
  }
  const ttaeRe = /([가-힣])때(?=[\s.,!?]|$)/g;
  const ttaeSkip = new Set(['물때','꽃때','이때','그때','저때','한때','제때','때때','몸때','손때','말때']);
  while ((m = ttaeRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (ttaeSkip.has(m[1] + '때')) continue;
    if (jongIndex(m[1]) === 8 && !hasOverlap(s, e)){
      found.push({
        start: s, end: e, text: m[0],
        suggestions: [`${m[1]} 때`],
        message: '의존명사 "때"는 앞말과 띄어 써요.',
        kind: 'spacing'
      });
    }
  }

  // 4) 한영 자판 전환 실수 자동 복원 (한글이 있는 문장 속 4자 이상 영타만)
  if (/[가-힣]/.test(raw)){
    const engRe = /\b[a-zA-Z]{4,14}\b/g;
    while ((m = engRe.exec(raw)) !== null){
      const w = m[0];
      if (ENG_SKIP.has(w.toLowerCase())) continue;
      const kor = engToKor(w);
      if (kor && !hasOverlap(m.index, m.index + w.length)){
        found.push({
          start: m.index, end: m.index + w.length, text: w,
          suggestions: [kor],
          message: '한영 키가 바뀐 채 입력된 것 같아요.',
          kind: 'eng2kor'
        });
      }
    }
  }

  // 5) 자모 풀림 오타 감지 (하ㅏ·가ㅓ 등)
  JAMO_NOISE_RE.lastIndex = 0;
  while ((m = JAMO_NOISE_RE.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (!hasOverlap(s, e)){
      found.push({
        start: s, end: e, text: m[0],
        suggestions: [],
        message: '자판에서 모음이 풀려 들어간 것 같아요. 직접 다듬어 주세요.',
        kind: 'jamo'
      });
    }
  }

  // 6) 실수로 겹쳐 찍힌 기호 (,, / ;;)
  const dupPuncRe = /([,;])\1+/g;
  while ((m = dupPuncRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (!hasOverlap(s, e)){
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

if (typeof window !== 'undefined'){
  window.TypoGuard = { preload: preloadTypoGuard, checkBeforeSubmit, checkText, applyFixes };
}
