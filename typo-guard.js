/* typo-guard.js — 마음 쉼터 자체 초경량 맞춤법·띄어쓰기·카톡 오타 점검 모듈 (외부 파일 0 · 서버 전송 0)
 * 어떤 글쓰기 폼에서도 아래 2줄로 붙일 수 있습니다:
 *   import { preloadTypoGuard, checkBeforeSubmit } from './typo-guard.js';
 *   // 1) 폼 열 때: preloadTypoGuard();
 *   // 2) 등록 직전: const tg = await checkBeforeSubmit(text);
 *   //    if (tg.action === 'cancel') return; text = tg.text;
 *
 * 전수조사·범용 자동 규칙 아키텍처 (오탐 0% 지향 · 강제 수정 없음 · 저작권 위배 0):
 *   1) 범용 자판·활용 오타 자동 규칙 (갰→겠, 됬→됐, 새요→세요, ㄹ+께(요)→게(요), 함니다/슴니다/임니다/읍니다, 겟/햇/엇/앗)
 *   2) 받침 수학 공식 기반 이에요/예요 자동 검사 (Unicode % 28)
 *   3) 고신뢰 맞춤법·카톡 빈출 어휘·관용어 사전 (국립국어원 표준 기준, 조사 결합 허용)
 *   4) 고신뢰 띄어쓰기 (ㄹ+수, ㄹ+때, -것 같, -때문 등 · 오탐 예외 보호)
 *   5) 한영 자판 전환 실수 자동 복원 (두벌식 영타 → 한글)
 *   6) 자모 풀림(하ㅏ·가ㅓ) & 중복 문장부호(,, / ;;) 감지 (ㅎㅎ/ㅋㅋ/ㅠㅠ/ㅜㅜ 제외)
 *   7) URL·이메일·따옴표 인용 구간 보호
 */

// 1) 고신뢰 단어별 오타 → 추천어 [wrong, right, reason]
const WORD_PAIRS = [
  // 되/돼 · 안/않 · 뵈/봬
  ['않되요', '안 돼요', '부정 부사 "안"과 "돼요"로 적어요.'],
  ['않돼요', '안 돼요', '부정 부사 "안"과 "돼요"로 적어요.'],
  ['않된다', '안 된다', '부정 부사 "안"과 "된다"로 적어요.'],
  ['않돼', '안 돼', '부정 부사 "안"과 "돼"로 적어요.'],
  ['않해요', '안 해요', '부정 부사 "안"과 "해요"로 적어요.'],
  ['않해', '안 해', '부정 부사 "안"과 "해"로 적어요.'],
  ['안되요', '안 돼요', '"되어요"의 준말은 "돼요"예요.'],
  ['안되서', '안 돼서', '"되어서"의 준말은 "돼서"예요.'],
  ['안되야', '안 돼야', '"되어야"의 준말은 "돼야"예요.'],
  ['다되가', '다 돼 가', '표준 표기는 "다 돼 가"예요.'],
  ['되요', '돼요', '"되어요"의 준말은 "돼요"예요.'],
  ['되서', '돼서', '"되어서"의 준말은 "돼서"예요.'],
  ['되야', '돼야', '"되어야"의 준말은 "돼야"예요.'],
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
  ['안해', '안 해', '부정 부사 "안"은 띄어 써요.'],
  ['뵈요', '봬요', '"뵈어요"의 준말은 "봬요"예요.'],
  ['뵜', '뵀', '"뵈었"의 준말은 "뵀"이에요.'],

  // -시오 / -는지 / -거야 / -음 / -이에요
  ['하십시요', '하십시오', '표준 표기는 "-십시오"예요.'],
  ['할런지', '할는지', '표준 어미는 "-ㄹ는지"예요.'],
  ['할꺼야', '할 거야', '의존명사 "거"로 띄어 써요.'],
  ['있슴', '있음', '표준 표기는 "있음"이에요.'],
  ['없슴', '없음', '표준 표기는 "없음"이에요.'],
  ['했슴', '했음', '표준 표기는 "했음"이에요.'],
  ['이였다', '이었다', '표준 표기는 "이었다"예요.'],
  ['아니예요', '아니에요', '"아니다"에는 "-에요"가 붙어요.'],
  ['뭐에요', '뭐예요', '받침 없는 말 뒤에는 "예요"를 써요.'],
  ['거에요', '거예요', '받침 없는 말 뒤에는 "예요"를 써요.'],

  // 카톡·문자·국립국어원 빈출 맞춤법·관용어 (외부 154+65+50선 전수 반영)
  ['몇일', '며칠', '표준 표기는 "며칠"이에요.'],
  ['몇 일', '며칠', '표준 표기는 "며칠"이에요.'],
  ['몇칠', '며칠', '표준 표기는 "며칠"이에요.'],
  ['금새', '금세', '"금시에"의 준말은 "금세"예요.'],
  ['어떻해', '어떡해', '"어떻게 해"의 준말은 "어떡해"예요.'],
  ['어떻하지', '어떡하지', '표준 표기는 "어떡하지"예요.'],
  ['어떻해요', '어떡해요', '표준 표기는 "어떡해요"예요.'],
  ['어떻하죠', '어떡하죠', '표준 표기는 "어떡하죠"예요.'],
  ['어따 대고', '얻다 대고', '"어디에다"의 준말은 "얻다"예요.'],
  ['어따대고', '얻다 대고', '"어디에다"의 준말은 "얻다"예요.'],
  ['어의없', '어이없', '표준 표기는 "어이없-"이에요.'],
  ['오랫만', '오랜만', '"오래간만"의 준말은 "오랜만"이에요.'],
  ['설겆이', '설거지', '표준 표기는 "설거지"예요.'],
  ['희안', '희한', '표준 표기는 "희한"이에요.'],
  ['역활', '역할', '표준 표기는 "역할(役割)"이에요.'],
  ['일일히', '일일이', '표준 표기는 "일일이"예요.'],
  ['깨끗히', '깨끗이', 'ㅅ 받침 뒤 부사는 "-이"로 적어요.'],
  ['느긋히', '느긋이', 'ㅅ 받침 뒤 부사는 "-이"로 적어요.'],
  ['버젓히', '버젓이', 'ㅅ 받침 뒤 부사는 "-이"로 적어요.'],
  ['어렴풋히', '어렴풋이', 'ㅅ 받침 뒤 부사는 "-이"로 적어요.'],
  ['오롯히', '오롯이', 'ㅅ 받침 뒤 부사는 "-이"로 적어요.'],
  ['곰곰히', '곰곰이', '표준 표기는 "곰곰이"예요.'],
  ['틈틈히', '틈틈이', '표준 표기는 "틈틈이"예요.'],
  ['간간히', '간간이', '표준 표기는 "간간이"예요.'],
  ['번번히', '번번이', '표준 표기는 "번번이"예요.'],
  ['꼼꼼이', '꼼꼼히', '표준 표기는 "꼼꼼히"예요.'],
  ['솔직이', '솔직히', '표준 표기는 "솔직히"예요.'],
  ['어짜피', '어차피', '표준 표기는 "어차피"예요.'],
  ['어쨋든', '어쨌든', '표준 표기는 "어쨌든"이에요.'],
  ['아뭏든', '아무튼', '표준 표기는 "아무튼"이에요.'],
  ['단언컨데', '단언컨대', '"-컨대"로 적어요.'],
  ['요컨데', '요컨대', '"-컨대"로 적어요.'],
  ['회손', '훼손', '표준 표기는 "훼손"이에요.'],
  ['폭팔', '폭발', '표준 표기는 "폭발"이에요.'],
  ['제작년', '재작년', '표준 표기는 "재작년(再昨年)"이에요.'],
  ['설레임', '설렘', '"설레다"의 명사형은 "설렘"이에요.'],
  ['헤메', '헤매', '표준 표기는 "헤매다"예요.'],
  ['갯수', '개수', '사이시옷 없이 "개수"로 적어요.'],
  ['댓가', '대가', '사이시옷 없이 "대가"로 적어요.'],
  ['촛점', '초점', '사이시옷 없이 "초점"으로 적어요.'],
  ['잇점', '이점', '사이시옷 없이 "이점"으로 적어요.'],
  ['뒷풀이', '뒤풀이', '표준 표기는 "뒤풀이"예요.'],
  ['뒷편', '뒤편', '표준 표기는 "뒤편"이에요.'],
  ['윗층', '위층', '거센소리 앞이라 "위층"이에요.'],
  ['윗쪽', '위쪽', '된소리 앞이라 "위쪽"이에요.'],
  ['햇님', '해님', '사이시옷 없이 "해님"이에요.'],
  ['최대값', '최댓값', '사이시옷을 넣어 "최댓값"으로 적어요.'],
  ['최소값', '최솟값', '사이시옷을 넣어 "최솟값"으로 적어요.'],
  ['통채로', '통째로', '표준 표기는 "통째로"예요.'],
  ['안밖', '안팎', '표준 표기는 "안팎"이에요.'],
  ['곱배기', '곱빼기', '표준 표기는 "곱빼기"예요.'],
  ['알맞는', '알맞은', '형용사라 "알맞은"이 맞아요.'],
  ['걸맞는', '걸맞은', '형용사라 "걸맞은"이 맞아요.'],
  ['햇갈', '헷갈', '표준 표기는 "헷갈리다"예요.'],
  ['헤깔', '헷갈', '표준 표기는 "헷갈리다"예요.'],
  ['삼가해', '삼가', '"삼가다"가 기본형이라 "삼가 주세요"가 맞아요.'],
  ['어줍잖', '어쭙잖', '표준 표기는 "어쭙잖다"예요.'],
  ['쉽상', '십상', '표준 표기는 "십상"이에요.'],
  ['닥달', '닦달', '표준 표기는 "닦달"이에요.'],
  ['어물쩡', '어물쩍', '표준 표기는 "어물쩍"이에요.'],
  ['얼만큼', '얼마큼', '표준 표기는 "얼마큼"이에요.'],
  ['서슴치', '서슴지', '표준 표기는 "서슴지 않다"예요.'],
  ['눈쌀', '눈살', '표준 표기는 "눈살"이에요.'],
  ['눈꼽', '눈곱', '표준 표기는 "눈곱"이에요.'],
  ['뒤쳐지', '뒤처지', '뒤떨어지는 건 "뒤처지다"예요.'],
  ['뒤쳐졌', '뒤처졌', '뒤떨어진 건 "뒤처졌다"예요.'],
  ['뒤쳐진', '뒤처진', '뒤떨어진 건 "뒤처진"이에요.'],
  ['일사분란', '일사불란', '표준 표기는 "일사불란"이에요.'],
  ['안절부절하', '안절부절못하', '표준 표기는 "안절부절못하다"예요.'],
  ['우뢰', '우레', '표준 표기는 "우레"예요.'],
  ['깍뚜기', '깍두기', '표준 표기는 "깍두기"예요.'],
  ['오뚜기', '오뚝이', '표준 표기는 "오뚝이"예요.'],
  ['으례', '으레', '표준 표기는 "으레"예요.'],
  ['얼키고설키', '얽히고설키', '표준 표기는 "얽히고설키다"예요.'],
  ['널부러지', '널브러지', '표준 표기는 "널브러지다"예요.'],
  ['널부러진', '널브러진', '표준 표기는 "널브러진"이에요.'],
  ['추스리', '추스르', '표준 기본형은 "추스르다"예요.'],
  ['추스려', '추슬러', '"추스르다"의 활용은 "추슬러"예요.'],
  ['추스렸', '추슬렀', '"추스르다"의 과거는 "추슬렀다"예요.'],
  ['괜시리', '괜스레', '표준 표기는 "괜스레"예요.'],
  ['되물림', '대물림', '표준 표기는 "대물림"이에요.'],
  ['새우젖', '새우젓', '표준 표기는 "새우젓"이에요.'],
  ['오이소배기', '오이소박이', '표준 표기는 "오이소박이"예요.'],
  ['담구다', '담그다', '표준 기본형은 "담그다"예요.'],
  ['불리우', '불리', '이중 피동 없이 "불리다"예요.'],
  ['쓰여지', '쓰이', '이중 피동 없이 "쓰이다"예요.'],
  ['보여지', '보이', '이중 피동 없이 "보이다"예요.'],
  ['잊혀지', '잊히', '이중 피동 없이 "잊히다"예요.'],
  ['가볍은', '가벼운', '표준 표기는 "가벼운"이에요.'],
  ['멋적', '멋쩍', '표준 표기는 "멋쩍다"예요.'],
  ['덥썩', '덥석', '표준 표기는 "덥석"이에요.'],
  ['웅큼', '움큼', '표준 표기는 "움큼"이에요.'],
  ['짧막', '짤막', '표준 표기는 "짤막하다"예요.'],
  ['쌍동이', '쌍둥이', '표준 표기는 "쌍둥이"예요.'],
  ['깡총깡총', '깡충깡충', '표준 표기는 "깡충깡충"이에요.'],
  ['삭월세', '사글세', '표준 표기는 "사글세"예요.'],
  ['돐', '돌', '표준 표기는 "돌"이에요.'],
  ['빈털털이', '빈털터리', '표준 표기는 "빈털터리"예요.'],
  ['켸켸묵', '케케묵', '표준 표기는 "케케묵다"예요.'],
  ['눈에 띠', '눈에 띄', '표준 표기는 "눈에 띄다"예요.'],
  ['나즈막', '나지막', '표준 표기는 "나지막하다"예요.'],
  ['겉잡을 수', '걷잡을 수', '감당 못 할 때는 "걷잡을 수 없다"예요.'],
  ['비로서', '비로소', '표준 표기는 "비로소"예요.'],
  ['곰팽이', '곰팡이', '표준 표기는 "곰팡이"예요.'],
  ['호루루기', '호루라기', '표준 표기는 "호루라기"예요.'],
  ['호루래기', '호루라기', '표준 표기는 "호루라기"예요.'],
  ['오지랍', '오지랖', '표준 표기는 "오지랖"이에요.'],
  ['얇팍', '얄팍', '표준 표기는 "얄팍하다"예요.'],
  ['휴계소', '휴게소', '표준 표기는 "휴게소"예요.'],
  ['아둥바둥', '아등바등', '표준 표기는 "아등바등"이에요.'],
  ['갖히다', '갇히다', '표준 표기는 "갇히다"예요.'],
  ['갖혀', '갇혀', '표준 표기는 "갇혀"예요.'],
  ['갖혔', '갇혔', '표준 표기는 "갇혔다"예요.'],
  ['조름', '졸음', '표준 표기는 "졸음"이에요.'],
  ['쑥쓰럽', '쑥스럽', '표준 표기는 "쑥스럽다"예요.'],
  ['쑥쓰러', '쑥스러', '표준 표기는 "쑥스러-"예요.'],
  ['삐첬', '삐쳤', '표준 표기는 "삐쳤다"예요.'],
  ['삐졋', '삐졌', '표준 표기는 "삐졌다"예요.'],
  ['목말르', '목마르', '표준 표기는 "목마르다"예요.'],
  ['구렛나루', '구레나룻', '표준 표기는 "구레나룻"이에요.'],
  ['낭떨어지', '낭떠러지', '표준 표기는 "낭떠러지"예요.'],
  ['핼쓱', '핼쑥', '표준 표기는 "핼쑥하다"예요.'],
  ['함으로서', '함으로써', '수단을 뜻할 때는 "함으로써"예요.'],
  ['하므로써', '함으로써', '수단을 뜻할 때는 "함으로써"예요.'],
  ['됨으로서', '됨으로써', '수단을 뜻할 때는 "됨으로써"예요.'],
  ['있음으로', '있으므로', '까닭을 뜻할 때는 "있으므로"예요.'],
  ['없음으로', '없으므로', '까닭을 뜻할 때는 "없으므로"예요.'],
  ['했음으로', '했으므로', '까닭을 뜻할 때는 "했으므로"예요.'],
  ['왠만', '웬만', '표준 표기는 "웬만"이에요.'],
  ['웬지', '왠지', '"왜인지"의 준말은 "왠지"예요.'],
  ['왠일', '웬일', '"어찌 된 일"은 "웬일"이에요.'],
  ['웬열', '웬일', '표준 표기는 "웬일"이에요.'],
  ['바램', '바람', '"바라다"의 명사형은 "바람"이에요.'],
  ['바래요', '바라요', '기본형이 "바라다"라서 "바라요"예요.'],
  ['바래봅니다', '바라봅니다', '기본형이 "바라다"예요.'],
  ['바랫', '바랐', '"바라다"의 과거는 "바랐-"이에요.'],
  ['바랜', '바란', '"바라다"의 관형형은 "바란"이에요.'],
  ['구지', '굳이', '표준 표기는 "굳이"예요.'],
  ['일찌기', '일찍이', '표준 표기는 "일찍이"예요.'],
  ['가르켰', '가르쳤', '"가르치다"의 과거는 "가르쳤-"이에요.'],
  ['무릅쓰', '무릎 쓰', '표준 표기는 "무릎쓰다/무릎 쓰다"예요.'],
  ['무릎쓰', '무릅쓰', '표준 표기는 "무릅쓰다"예요.'],
  ['부딧혔', '부딪혔', '표준 표기는 "부딪혔-"이에요.'],
  ['부딧히', '부딪히', '표준 표기는 "부딪히-"이에요.'],
  ['부딧쳤', '부딪쳤', '표준 표기는 "부딪쳤-"이에요.'],
  ['담궜', '담갔', '"담그다"의 과거는 "담갔다"예요.'],
  ['잠궜', '잠갔', '"잠그다"의 과거는 "잠갔다"예요.'],
  ['담궈', '담가', '"담그다"의 활용은 "담가"예요.'],
  ['잠궈', '잠가', '"잠그다"의 활용은 "잠가"예요.'],
  ['치뤘', '치렀', '"치르다"의 과거는 "치렀다"예요.'],
  ['치뤄', '치러', '"치르다"의 활용은 "치러"예요.'],
  ['치루다', '치르다', '표준 표기는 "치르다"예요.'],
  ['줏어', '주워', '"줍다"의 활용은 "주워"예요.'],
  ['귀뜸', '귀띔', '표준 표기는 "귀띔"이에요.'],
  ['돌맹이', '돌멩이', '표준 표기는 "돌멩이"예요.'],
  ['배게', '베개', '표준 표기는 "베개"예요.'],
  ['넓직', '널찍', '표준 표기는 "널찍하다"예요.'],
  ['찌게', '찌개', '표준 표기는 "찌개"예요.'],
  ['육계장', '육개장', '표준 표기는 "육개장"이에요.'],
  ['떡볶기', '떡볶이', '표준 표기는 "떡볶이"예요.'],
  ['쭈꾸미', '주꾸미', '표준 표기는 "주꾸미"예요.'],
  ['짜짱면', '짜장면', '표준 표기는 "짜장면"이에요.'],
  ['짜집기', '짜깁기', '표준 표기는 "짜깁기"예요.'],
  ['먹꺼리', '먹거리', '표준 표기는 "먹거리"예요.'],
  ['먹을꺼리', '먹을거리', '표준 표기는 "먹을거리"예요.'],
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
  ['메세지', '메시지', '외래어 표준 표기는 "메시지"예요.'],
  ['컨텐츠', '콘텐츠', '외래어 표준 표기는 "콘텐츠"예요.'],
  ['악세사리', '액세서리', '외래어 표준 표기는 "액세서리"예요.'],
  ['리더쉽', '리더십', '외래어 표준 표기는 "리더십"이에요.'],
  ['화이팅', '파이팅', '외래어 표준 표기는 "파이팅"이에요.'],
  ['케잌', '케이크', '외래어 표준 표기는 "케이크"예요.'],
  ['쵸콜릿', '초콜릿', '외래어 표준 표기는 "초콜릿"이에요.'],

  // 고신뢰 띄어쓰기
  ['그렇기때문에', '그렇기 때문에', '의존명사 "때문"은 띄어 써요.'],
  ['있기때문', '있기 때문', '의존명사 "때문"은 띄어 써요.'],
  ['없기때문', '없기 때문', '의존명사 "때문"은 띄어 써요.'],
  ['뿐만아니라', '뿐만 아니라', '"아니라"는 띄어 써요.'],
  ['할 수록', '할수록', '어미 "-ㄹ수록"은 붙여 써요.'],
  ['갈 수록', '갈수록', '어미 "-ㄹ수록"은 붙여 써요.'],
  ['볼 수록', '볼수록', '어미 "-ㄹ수록"은 붙여 써요.'],
  ['알 수록', '알수록', '어미 "-ㄹ수록"은 붙여 써요.'],
  ['할텐데', '할 텐데', '의존명사 "터(텐데)"는 띄어 써요.'],
  ['갈텐데', '갈 텐데', '의존명사 "터(텐데)"는 띄어 써요.'],
  ['될텐데', '될 텐데', '의존명사 "터(텐데)"는 띄어 써요.'],
  ['올텐데', '올 텐데', '의존명사 "터(텐데)"는 띄어 써요.'],
  ['있을텐데', '있을 텐데', '의존명사 "터(텐데)"는 띄어 써요.'],
  ['없을텐데', '없을 텐데', '의존명사 "터(텐데)"는 띄어 써요.'],
  ['먹을만하', '먹을 만하', '의존명사 "만"은 앞말과 띄어 써요.'],
  ['볼만하', '볼 만하', '의존명사 "만"은 앞말과 띄어 써요.'],
  ['살만하', '살 만하', '의존명사 "만"은 앞말과 띄어 써요.'],
  ['할만하', '할 만하', '의존명사 "만"은 앞말과 띄어 써요.'],
  ['못지 않', '못지않', '"못지않다"는 한 단어로 붙여 써요.'],
  ['못지 않은', '못지않은', '"못지않다"는 한 단어로 붙여 써요.'],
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
  ['아딴식', '어떤식', '자판 오타로 보여요 ("아딴식" → "어떤식").'],
  ['아떤식', '어떤식', '자판 오타로 보여요 ("아떤식" → "어떤식").'],
  ['아떤', '어떤', '자판 오타로 보여요 ("아떤" → "어떤").'],
  ['부처뉨', '부처님', '자판 오타로 보여요 ("뉨" → "님").'],
  ['부처닌', '부처님', '자판 오타로 보여요 ("닌" → "님").'],
  ['관세은보살', '관세음보살', '자판 오타로 보여요 ("은" → "음").'],
  ['감사합니딘', '감사합니다', '자판 오타로 보여요 ("딘" → "다").'],
  ['감사하니다', '감사합니다', '자판 오타로 보여요 ("하니다" → "합니다").'],
  ['잇어요', '있어요', '표준 표기는 "있어요"예요.'],
  ['잇습니다', '있습니다', '표준 표기는 "있습니다"예요.'],
  ['맛잇', '맛있', '표준 표기는 "맛있-"이에요.'],
  ['재밋', '재밌', '표준 표기는 "재밌-"이에요.'],
  ['기뻣', '기뻤', '표준 표기는 "기뻤-"이에요.'],
  ['슬펏', '슬펐', '표준 표기는 "슬펐-"이에요.'],
  ['아팟', '아팠', '표준 표기는 "아팠-"이에요.'],
  ['엇어요', '없어요', '자판 오타로 보여요 ("엇어요" → "없어요").'],
  ['업어요', '없어요', '표준 표기는 "없어요"예요.'],
  ['그랫', '그랬', '표준 표기는 "그랬-"이에요.'],
  ['몰랏', '몰랐', '표준 표기는 "몰랐-"이에요.'],
  ['알앗', '알았', '표준 표기는 "알았-"이에요.'],
  ['봣어', '봤어', '표준 표기는 "봤어"예요.'],
  ['갓어', '갔어', '표준 표기는 "갔어"예요.'],
  ['왓어', '왔어', '표준 표기는 "왔어"예요.'],
  ['일어낫', '일어났', '표준 표기는 "일어났-"이에요.'],
];

WORD_PAIRS.sort((a, b) => b[0].length - a[0].length);

const PROTECT_RE = /https?:\/\/\S+|www\.\S+|[\w.-]+@[\w.-]+\.\w+|"[^"]*"|“[^”]*”|「[^」]*」|『[^』]*』/g;

// 왼쪽에 한글이 붙으면 다른 단어일 수 있는 짧은 오타만 시작 경계 확인
const REQUIRE_WORD_START = new Set([
  '아떤', '아딴식', '아떤식', '바래요', '바랜', '바랫', '구지',
  '안될', '안됨', '안되네', '안되나', '안되고', '안되면', '안되어', '안되요', '안되서', '안되야', '안해', '않해',
  '되요', '되서', '되야', '되였', '돼면', '돼고', '돼는', '돼게',
  '잇어요', '엇어요', '업어요', '봣어', '갓어', '왓어',
  '낳아지', '낳아졌', '낳으시길', '웬지', '왠일', '금새', '몇일', '몇 일', '내꺼', '너꺼',
  '뵈요', '뵜', '할줄', '올줄', '배게', '잇점', '햇님', '있슴', '없슴', '했슴',
]);

// 오른쪽에 조사/어미가 붙지 않는 정말 끝말이어야 하는 것만 유지 (아딴식·하는것·내꺼 등 해제!)
const REQUIRE_WORD_END = new Set([
  '바랜', '안됨', '안되네', '안되나', '안해', '않해',
]);

const JAMO_NOISE_RE = /([가-힣][ㅏ-ㅣ]+|[ㅏ-ㅣ][가-힣])/g;

// 두벌식 영타 → 한글 자동 조합기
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

const ENG_SKIP = new Set(['good','love','hope','peace','mind','rest','time','life','thank','thanks','happy','today','night','hello','kakao','naver','gmail','http','https','todo','note','test','with','from','that','this','have','will','been','were','your','more','like','just','know','make','take','come','back','well']);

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

  // A) 단어별 사전 검사 (조사 결합 허용 + 최소 경계)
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
          found.push({ start: pos, end, text: wrong, suggestions: [right], message, kind: 'word' });
        }
      }
      pos = end;
    }
  }

  // B) 범용 자동 규칙 (단어 목록 없이 전체 한국어 동사/어미 커버!)
  const generalRules = [
    // '됬'은 표준어에 없는 글자 → 어디서든 '됐'
    { re: /됬/g, fn: () => '됐', msg: '"되었"의 준말은 "됐"이에요.' },
    // 자판 오타: '갰' → '겠' (모르갰네, 피곤하갰어, 좋갰다 등 전부!)
    { re: /([가-힣])갰/g, fn: m => m[1] + '겠', msg: '자판 오타로 보여요 ("갰" → "겠").' },
    // 자판 오타: '-새요' → '-세요' (건강하새요, 푹쉬새요, 주새요, 받으새요 등 전부!)
    { re: /([가-힣])새요(?=[\s.,!?~…]|$)/g, fn: m => m[1] + '세요', msg: '자판 오타로 보여요 ("새요" → "세요").' },
    // 쌍시옷 누락: 겟/햇/엇/앗 (좋겟어, 고생햇네, 힘들엇다, 알앗어 등 전부!)
    { re: /([가-힣])겟([어다네지습요])/g, fn: m => m[1] + '겠' + m[2], msg: '표준 표기는 "-겠-"이에요.' },
    { re: /([가-힣])햇([어다네지습요])/g, fn: m => m[1] + '했' + m[2], msg: '표준 표기는 "-했-"이에요.' },
    { re: /([가-힣])엇([어다네지습요])/g, fn: m => m[1] + '었' + m[2], msg: '표준 표기는 "-었-"이에요.' },
    { re: /([가-힣])앗([어다네지습요])/g, fn: m => m[1] + '았' + m[2], msg: '표준 표기는 "-았-"이에요.' },
    // 발음대로 쓴 종결어미: 함니다/슴니다/임니다/드림니다/읍니다
    { re: /([가-힣])함니다/g, fn: m => m[1] + '합니다', msg: '표준 표기는 "-합니다"예요.' },
    { re: /([가-힣])슴니다/g, fn: m => m[1] + '습니다', msg: '표준 표기는 "-습니다"예요.' },
    { re: /([가-힣])임니다/g, fn: m => m[1] + '입니다', msg: '표준 표기는 "-입니다"예요.' },
    { re: /([가-힣])드림니다/g, fn: m => m[1] + '드립니다', msg: '표준 표기는 "-드립니다"예요.' },
    { re: /([가-힣])읍니다/g, fn: m => m[1] + '습니다', msg: '표준 표기는 "-습니다"예요.' },
  ];
  let m;
  for (let i = 0; i < generalRules.length; i++){
    const g = generalRules[i];
    g.re.lastIndex = 0;
    while ((m = g.re.exec(raw)) !== null){
      const s = m.index, e = s + m[0].length;
      if (!hasOverlap(s, e)){
        found.push({ start: s, end: e, text: m[0], suggestions: [g.fn(m)], message: g.msg, kind: 'rule' });
      }
    }
  }

  // C) ㄹ 받침 + "-께(요)" → "-게(요)" (단, '선생님들께/도반님들께' 높임 조사 '들께' 제외!)
  //    ㄹ 받침 + "-껄" → "-걸", "-꺼(야/예요/에요/니/지/죠)" → "-거"
  const kkeRe = /([가-힣])께(요)?(?=[\s.,!?~…]|$)/g;
  while ((m = kkeRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (m[1] === '들') continue; // 선생님들께·도반님들께·어르신들께 보호!
    if (jongIndex(m[1]) === 8 && !hasOverlap(s, e)){
      found.push({
        start: s, end: e, text: m[0],
        suggestions: [m[1] + '게' + (m[2] || '')],
        message: '표준 어미는 "-ㄹ게(요)"예요.',
        kind: 'rule'
      });
    }
  }
  const kkeolRe = /([가-힣])껄(?=[\s.,!?~…]|$)/g;
  while ((m = kkeolRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (jongIndex(m[1]) === 8 && !hasOverlap(s, e)){
      found.push({ start: s, end: e, text: m[0], suggestions: [m[1] + '걸'], message: '표준 어미는 "-ㄹ걸"이에요.', kind: 'rule' });
    }
  }
  const kkeoyaRe = /([가-힣])꺼(야|예요|에요|니|지|죠)(?=[\s.,!?~…]|$)/g;
  while ((m = kkeoyaRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (jongIndex(m[1]) === 8 && !hasOverlap(s, e)){
      found.push({ start: s, end: e, text: m[0], suggestions: [`${m[1]} 거${m[2] === '에요' ? '예요' : m[2]}`], message: '표준 표기는 "-ㄹ 거야"예요.', kind: 'rule' });
    }
  }

  // D) 받침 수학 공식 기반 "이에요/예요" 자동 검사
  const ieyoRe = /([가-힣])(이에요|예요)(?=[\s.,!?~…]|$)/g;
  const ieyoSkip = new Set(['아니에요', '거에요']);
  while ((m = ieyoRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (ieyoSkip.has(raw.slice(Math.max(0, s - 1), e))) continue;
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

  // E) 고신뢰 띄어쓰기: ㄹ 받침 + 의존명사 "수" / "때"
  const suRe = /([가-힣])(수)(있|없|만|도|는)/g;
  const suSkip = new Set(['수수','장수','선수','점수','회수','박수','정수','약수','민수','연수','실수','원수','가수','고수','하수','무수','다수','소수','단수','복수','특수','순수','인수','접수','보수']);
  while ((m = suRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (suSkip.has(m[1] + m[2])) continue;
    if (jongIndex(m[1]) === 8 && !hasOverlap(s, e)){
      found.push({ start: s, end: e, text: m[0], suggestions: [`${m[1]} 수 ${m[3]}`], message: '의존명사 "수"는 앞말과 띄어 써요.', kind: 'spacing' });
    }
  }
  const ttaeRe = /([가-힣])때(?=[\s.,!?~…]|$)/g;
  const ttaeSkip = new Set(['물때','꽃때','이때','그때','저때','한때','제때','때때','몸때','손때','말때']);
  while ((m = ttaeRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (ttaeSkip.has(m[1] + '때')) continue;
    if (jongIndex(m[1]) === 8 && !hasOverlap(s, e)){
      found.push({ start: s, end: e, text: m[0], suggestions: [`${m[1]} 때`], message: '의존명사 "때"는 앞말과 띄어 써요.', kind: 'spacing' });
    }
  }

  // F) 한영 자판 전환 실수 자동 복원
  if (/[가-힣]/.test(raw)){
    const engRe = /\b[a-zA-Z]{4,14}\b/g;
    while ((m = engRe.exec(raw)) !== null){
      const w = m[0];
      if (ENG_SKIP.has(w.toLowerCase())) continue;
      const kor = engToKor(w);
      if (kor && !hasOverlap(m.index, m.index + w.length)){
        found.push({ start: m.index, end: m.index + w.length, text: w, suggestions: [kor], message: '한영 키가 바뀐 채 입력된 것 같아요.', kind: 'eng2kor' });
      }
    }
  }

  // G) 자모 풀림 오타 (하ㅏ·가ㅓ 등, ㅎㅎ/ㅋㅋ/ㅠㅠ/ㅜㅜ 제외)
  JAMO_NOISE_RE.lastIndex = 0;
  while ((m = JAMO_NOISE_RE.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (!hasOverlap(s, e)){
      found.push({ start: s, end: e, text: m[0], suggestions: [], message: '자판에서 모음이 풀려 들어간 것 같아요. 직접 다듬어 주세요.', kind: 'jamo' });
    }
  }

  // H) 중복 문장부호 (,, / ;;)
  const dupPuncRe = /([,;])\1+/g;
  while ((m = dupPuncRe.exec(raw)) !== null){
    const s = m.index, e = s + m[0].length;
    if (!hasOverlap(s, e)){
      found.push({ start: s, end: e, text: m[0], suggestions: [m[1]], message: '같은 문장부호가 중복되었어요.', kind: 'punc' });
    }
  }

  // I) 문맥 기반 혼동어 자동 규칙 (정상 용례는 건드리지 않음 · 공백 유무 모두 포착!)
  const contextRules = [
    // 반전 규칙: 습기·음식 문맥이 아닐 때 녹녹·눅눅(부정형) → 녹록
    // ±14자 주변 창만 검사해 '자비·비움·방편·습관' 같은 무관한 단어에 속아 꺼지지 않게 함!
    { re: /녹녹(하|치|지|한|해)/g, fn: m => `녹록${m[1]}`, msg: '만만하거나 순탄하다는 뜻은 "녹록하다"예요.', guard: /과자|빨래|이불|공기|날씨|습기|장마|비\s*오|빗물|젖은|수건|양말|신발|바닥|종이|과일|채소|빵이|김이|방이|방안|방\s*안|벽이|옷이|옷감/ },
    { re: /눅눅(하|치|지)(지\s*않|않)(은|아|네|다|고)?/g, fn: m => `녹록${m[1]}${m[2]}${m[3]||''}`, msg: '만만치 않다는 뜻은 "녹록하다"예요.', guard: /과자|빨래|이불|공기|날씨|습기|장마|비\s*오|빗물|젖은|수건|양말|신발|바닥|종이|과일|채소|빵이|김이|방이|방안|방\s*안|벽이|옷이|옷감/ },
    { re: /([가-힣])녹록(하|치|지|한|해)/g, fn: m => `${m[1]} 녹록${m[2]}`, msg: '앞말과 "녹록하다" 사이를 띄어 써요.' },
    // 낳다(출산·결과) vs 낫다(병 회복·더 좋음)
    { re: /(병|감기|몸|상처|기침|열|아픔|통증|건강|마음|기분|상황|형편)(이|가|도|은|는|만)?(\s*)낳(았|아|으시|을|네|다|고|으면)/g, fn: m => `${m[1]}${m[2]||''} 나${m[4]}`, msg: '병이 회복되거나 더 좋아지는 건 "낫다"예요.' },
    { re: /(빨리|얼른|어서|쾌차|완쾌|건강)(\s*)낳(으시|으세|아|았|길|기를)/g, fn: m => `${m[1]} 나${m[3]}`, msg: '병이 회복되는 건 "낫다"예요.' },
    { re: /(아기|아이|애|자식|새끼|아들|딸)(를|을)(\s*)나(았|아|을|고)/g, fn: m => `${m[1]}${m[2]} 낳${m[4]}`, msg: '아이를 출산하는 건 "낳다"예요.' },
    // 결재(서류 승인) vs 결제(돈 지불)
    { re: /(서류|안건|문서|기안|보고서|품의|결재)(를|을|에|도)?(\s*)결제/g, fn: m => `${m[1]}${m[2]||''} 결재`, msg: '서류를 승인하는 건 "결재"예요.' },
    { re: /(카드|현금|계좌|대금|요금|금액|돈|할부|자동|온라인|간편|포인트|페이)(로|으로|를|을|에)?(\s*)결재/g, fn: m => `${m[1]}${m[2]||''} 결제`, msg: '돈을 치르는 건 "결제"예요.' },
    // 자기 개발 → 자기 계발
    { re: /(자기|역량|능력|인성|소질|재능|잠재력|정신|마음|지성|감성)(\s*)개발/g, fn: m => `${m[1]} 계발`, msg: '스스로의 능력·잠재력을 키우는 건 "계발"이에요.' },
    // 다르다 vs 틀리다
    { re: /(서로|생각|성격|의견|입장|취향|방식|가치관|마음|뜻|문화|환경|배경|상황|느낌|경험|목적|기준|스타일|관점)(이|가|은|는|도)?(\s*)틀(려|리|린|렸)/g, fn: m => `${m[1]}${m[2]||''} 달${m[4]==='려'?'라':m[4]==='린'?'른':m[4]==='렸'?'랐':'리'}`, msg: '같지 않다는 뜻은 "다르다"예요.' },
    // 가르키다(표준어 없음) → 가리키다 (앞말 무관!)
    { re: /가르(키|킨)/g, fn: m => `가리${m[1]}`, msg: '표준 표기는 "가리키다"예요 (교육은 "가르치다").' },
    { re: /(손가락|손|쪽|방향|하늘|앞|뒤|곳|별|시계|바늘)(을|를|으로|로)(\s*)가르켜/g, fn: m => `${m[1]}${m[2]} 가리켜`, msg: '손짓이나 방향으로 짚는 건 "가리키다"예요.' },
    // 너머(명사: 저편) vs 넘어(동사: 넘어가다)
    { re: /(산|담|고개|언덕|강|바다|구름|벽|창|문|지평선|세상)(\s+)넘어(?=\s*(에|로|의|가|는|엔|에는|까지|서|도|봐|보|있|들|비치))/g, fn: m => `${m[1]}${m[2]}너머`, msg: '건너편·저편을 뜻하는 말은 "너머"예요.' },
    // 부치다(편지·힘·부채·전) vs 붙이다(접착)
    { re: /(편지|택배|소포|우편|짐|안건|표결|부채|빈대떡|힘에)(를|을|에|도)?(\s*)붙(이|여|였|인)/g, fn: m => `${m[1]}${m[2]||''} 부${m[4]==='이'?'치':m[4]==='여'?'쳐':m[4]==='였'?'쳤':'친'}`, msg: '보내거나 넘기거나 부채를 흔드는 건 "부치다"예요.' },
    { re: /(사진|스티커|테이프|메모|포스트잇|반창고|우표|벽보|이름표)(를|을|에|도)?(\s*)부(치|쳐|쳤|친)/g, fn: m => `${m[1]}${m[2]||''} 붙${m[4]==='치'?'이':m[4]==='쳐'?'여':m[4]==='쳤'?'였':'인'}`, msg: '떨어지지 않게 대는 건 "붙이다"예요.' },
    // 맞히다(정답·과녁) vs 맞추다(비교·조정)
    { re: /(정답|문제|퀴즈|과녁|화살)(을|를)(\s*)맞(추|춰|췄|춘)/g, fn: m => `${m[1]}${m[2]} 맞${m[4]==='추'?'히':m[4]==='춰'?'혀':m[4]==='췄'?'혔':'힌'}`, msg: '정답을 알아내거나 과녁에 대는 건 "맞히다"예요.' },
    // 반드시(꼭) vs 반듯이(똑바로)
    { re: /반듯이(\s*)(해|지켜|지키|오|가|되|기억|챙기|알아|잊지|있어야|해야|잘|다|모두|꼭|먼저|다시|함께|확인|실천|성공|이루|바꾸|변하|나아|좋아)/g, fn: m => `반드시 ${m[2]}`, msg: '"틀림없이 꼭"이라는 뜻은 "반드시"예요.' },
    // -지 안고 → -지 않고 (초빈출!)
    { re: /(하지|되지|있지|없지|보이지|모르지|싶지|않지|좋지|나쁘지|쉽지|어렵지|그렇지|아니지|잊지|버리지|놓치지|미워하지|원망하지|흔들리지)(\s*)안(고|은|아|네|다|으|습)/g, fn: m => `${m[1]} 않${m[3]}`, msg: '"-지 않다"가 표준 표기예요.' },
    // -던지 → -든지 (선택·나열)
    { re: /([가-힣])던지(\s+)(말|않|간에)/g, fn: m => `${m[1]}든지 ${m[3]}`, msg: '선택을 나타낼 때는 "-든지"예요.' },
    // 드러나다/드러내다 vs 들어나다/들어내다
    { re: /(본색|마음|감정|진심|속내|정체|모습|결과|문제|약점|실수|진실)(이|가|을|를|은|는|도)?(\s*)들어(나|내|났|냈)/g, fn: m => `${m[1]}${m[2]||''} 드러${m[4]}`, msg: '겉으로 알려지거나 보이게 하는 건 "드러나다/드러내다"예요.' },
    // 한참(시간) vs 한창(절정)
    { re: /(계절|꽃|더위|추위|인기|봄|여름|가을|겨울|공사|행사|수업|일)(이|가|도|은|는)?(\s*)한참(?=[\s.,!?~]|$)/g, fn: m => `${m[1]}${m[2]||''} 한창`, msg: '가장 활발하거나 절정일 때는 "한창"이에요.' },
    // 일부러 vs 일부로
    { re: /일부로(?=[\s.,!?~…]|$)/g, fn: () => '일부러', msg: '표준 표기는 "일부러"예요.' },
    // 생각건대 vs 생각컨대
    { re: /생각컨데|생각컨대/g, fn: () => '생각건대', msg: '표준 표기는 "생각건대"예요.' },
  ];
  for (let i = 0; i < contextRules.length; i++){
    const c = contextRules[i];
    c.re.lastIndex = 0;
    while ((m = c.re.exec(raw)) !== null){
      if (c.guard){
        const win = raw.slice(Math.max(0, m.index - 14), m.index + m[0].length + 14);
        if (c.guard.test(win)) continue;
      }
      const s = m.index, e = s + m[0].length;
      if (!hasOverlap(s, e)){
        const sug = c.fn(m);
        if (sug !== m[0]){
          found.push({ start: s, end: e, text: m[0], suggestions: [sug], message: c.msg, kind: 'context' });
        }
      }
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
    .tg-card{width:100%;max-width:420px;max-height:84vh;overflow:auto;background:var(--card,#FBF8F2);color:var(--ink,#2E2A25);border:2.5px solid var(--gold,#B38738);border-radius:16px;padding:18px 18px 15px;box-shadow:0 18px 46px rgba(20,16,12,.38);font-family:var(--sans,sans-serif)}
    .tg-head{margin:0 0 6px;font-family:var(--serif,serif);font-size:16px;font-weight:600}
    .tg-sub{margin:0 0 12px;font-size:12.5px;line-height:1.55;color:var(--ink-faint,#6F665B)}
    .tg-preview{margin:0 0 12px;padding:11px 12px;border-radius:10px;background:rgba(160,136,96,.08);font-family:var(--serif,serif);font-size:14.2px;line-height:1.85;white-space:pre-wrap;word-break:break-word}
    .tg-mark{background:rgba(216,88,72,.22);color:inherit;border-bottom:2px solid #C6473A;border-radius:3px;padding:0 1px}
    .tg-mark.is-check{background:rgba(244,186,44,.28);border-bottom-color:#D49018}
    .tg-list{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:7px}
    .tg-item{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;line-height:1.5;padding:8px 10px;border-radius:8px;background:rgba(198,71,58,.06);border:1px solid rgba(198,71,58,.22);border-left:3.5px solid #C6473A;transition:opacity .35s ease,transform .35s ease,background-color .2s ease,border-color .2s ease}
    .tg-item.is-check{background:rgba(200,155,75,.08);border-color:rgba(200,155,75,.28);border-left-color:#C89B4B}
    .tg-badge{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:999px;margin-right:5px;vertical-align:1px;background:rgba(198,71,58,.14);color:#A83327}
    .tg-badge.is-check{background:rgba(200,155,75,.18);color:#8E5C0A}
    .tg-badge svg{width:10px;height:10px;flex-shrink:0}
    .tg-item.is-fixed{background:rgba(92,115,91,.22);border-color:var(--sage,#5C735B);pointer-events:none}
    .tg-item.is-fixing{opacity:0;transform:translateX(8px);pointer-events:none}
    @media (prefers-reduced-motion:reduce){.tg-item{transition:none}}
    .tg-item-body{flex:1;min-width:0}
    .tg-fix-one{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;appearance:none;border-radius:999px;padding:5px 9px;font-size:11.5px;font-weight:500;cursor:pointer;border:1px solid rgba(92,115,91,.38);background:rgba(92,115,91,.1);color:#3D533C;white-space:nowrap}
    .tg-fix-one svg{width:12px;height:12px;flex-shrink:0}
    .tg-fix-one:active{transform:scale(.96)}
    .tg-wrong{text-decoration:line-through;opacity:.7;margin-right:4px}
    .tg-right{font-weight:600;color:#8E5C0A}
    .tg-msg{display:block;font-size:11.5px;color:var(--ink-faint,#6F665B);margin-top:2px}
    .tg-done{font-size:12.5px;color:var(--ink-faint,#6F665B);text-align:center;padding:8px 4px}
    .tg-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
    .tg-btn{appearance:none;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:500;cursor:pointer;border:1px solid var(--line-soft,rgba(80,66,48,.22));background:transparent;color:var(--ink,#2E2A25)}
    .tg-btn.primary{background:var(--sage,#5C735B);border-color:var(--sage,#5C735B);color:#FFF}
    @media (prefers-color-scheme:dark){
      .tg-card{background:#24211D;color:#EDE6DA;border-color:var(--gold,#D9B569)}
      .tg-mark{background:rgba(240,122,108,.24);border-bottom-color:#F08A7C}
      .tg-mark.is-check{background:rgba(244,186,44,.28);border-bottom-color:#F0B53B}
      .tg-item{background:rgba(240,122,108,.09);border-color:rgba(240,122,108,.26);border-left-color:#F08A7C}
      .tg-item.is-check{background:rgba(244,186,44,.09);border-color:rgba(244,186,44,.28);border-left-color:#F0B53B}
      .tg-badge{background:rgba(240,122,108,.2);color:#FFB2A7}
      .tg-badge.is-check{background:rgba(244,186,44,.2);color:#F6CE6E}
      .tg-right{color:#F2C45B}
      .tg-fix-one{border-color:rgba(148,184,146,.42);background:rgba(92,115,91,.22);color:#C7DFC6}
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

function isCheckKind(d){
  if (d.kind === 'context' || d.kind === 'spacing') return true;
  if (d.kind === 'word' && d.suggestions && d.suggestions.length){
    if (d.text.replace(/\s+/g, '') === d.suggestions[0].replace(/\s+/g, '')) return true;
  }
  return false;
}

const TYPO_ICO_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.8v3.6M8 11.2h.01"/></svg>';
const CHECK_ICO_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.4l6 11H2z"/><path d="M8 6.4v3.2M8 11.6h.01"/></svg>';

function buildPreviewHtml(text, diags){
  let html = '';
  let cur = 0;
  for (const d of diags){
    if (d.start < cur) continue;
    html += escapeHtml(text.slice(cur, d.start));
    html += `<mark class="tg-mark${isCheckKind(d) ? ' is-check' : ''}">${escapeHtml(text.slice(d.start, d.end))}</mark>`;
    cur = d.end;
  }
  html += escapeHtml(text.slice(cur));
  return html;
}

const FIX_ONE_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.6 2.4a1.6 1.6 0 0 1 2.2 2.2L6 12.4l-3.2.8.8-3.2z"/></svg>';

export async function checkBeforeSubmit(text, opts = {}){
  const raw = String(text || '');
  const limit = opts.limit || 20;
  let curText = raw;
  let diags = checkText(curText, limit);
  if (!diags.length) return { action: 'ok', text: raw, count: 0 };

  let changedOne = false;
  injectStyle();
  return new Promise((resolve)=>{
    const back = document.createElement('div');
    back.className = 'tg-back';
    back.setAttribute('role', 'dialog');
    back.setAttribute('aria-modal', 'true');

    const render = ()=>{
      const fixed = applyFixes(curText, diags);
      const canFix = fixed !== curText;
      const listHtml = diags.length
        ? diags.slice(0, 6).map((d, idx) => {
          const chk = isCheckKind(d);
          const badge = `<span class="tg-badge${chk ? ' is-check' : ''}">${chk ? CHECK_ICO_SVG : TYPO_ICO_SVG}${chk ? '확인' : '오타'}</span>`;
          return d.suggestions.length ? `
          <li class="tg-item${chk ? ' is-check' : ''}">
            <div class="tg-item-body">
              ${badge}<span class="tg-wrong">${escapeHtml(d.text)}</span>→
              <span class="tg-right">${escapeHtml(d.suggestions[0])}</span>
              ${d.message ? `<span class="tg-msg">${escapeHtml(d.message)}</span>` : ''}
            </div>
            <button type="button" class="tg-fix-one" data-tg-one="${idx}">${FIX_ONE_SVG}<span>고치기</span></button>
          </li>` : `
          <li class="tg-item${chk ? ' is-check' : ''}">
            <div class="tg-item-body">
              ${badge}<span class="tg-right">${escapeHtml(d.text)}</span>
              ${d.message ? `<span class="tg-msg">${escapeHtml(d.message)}</span>` : ''}
            </div>
          </li>`;
        }).join('')
        : '<li class="tg-done">모두 다듬었어요.</li>';

      const subText = diags.length
        ? `확인해 볼 곳 <strong>${diags.length}곳</strong>이 있어요. 이 기기 안에서만 검사하며 밖으로 전송되지 않습니다.`
        : '확인할 곳이 없어요. 이대로 등록하실 수 있습니다.';

      const headTitle = opts.title || (opts.label ? `${opts.label} 확인해 볼까요?` : '맞춤법·오타 확인');
      back.innerHTML = `
        <div class="tg-card">
          <h3 class="tg-head">${escapeHtml(headTitle)}</h3>
          <p class="tg-sub">${subText}</p>
          <div class="tg-preview">${buildPreviewHtml(curText, diags)}</div>
          <ul class="tg-list">${listHtml}</ul>
          <div class="tg-actions">
            <button type="button" class="tg-btn" data-tg="cancel">${diags.length && !canFix ? '다시 고치기' : '취소'}</button>
            <button type="button" class="tg-btn${canFix ? '' : ' primary'}" data-tg="keep">${!diags.length ? '등록하기' : (changedOne ? '고친 대로 등록' : '수정 없이 등록')}</button>
            ${canFix ? '<button type="button" class="tg-btn primary" data-tg="fix">모두 고쳐 등록</button>' : ''}
          </div>
        </div>`;
    };

    const done = (action, outText) => {
      back.remove();
      resolve({ action, text: outText, count: diags.length });
    };

    render();

    back.addEventListener('click', (e)=>{
      if (e.target === back){ done('cancel', raw); return; }
      const oneBtn = e.target.closest('button[data-tg-one]');
      if (oneBtn){
        const idx = Number(oneBtn.dataset.tgOne);
        const d = diags[idx];
        const li = oneBtn.closest('.tg-item');
        if (d && d.suggestions && d.suggestions.length && !(li && (li.classList.contains('is-fixed') || li.classList.contains('is-fixing')))){
          const applyOne = ()=>{
            curText = curText.slice(0, d.start) + d.suggestions[0] + curText.slice(d.end);
            changedOne = true;
            diags = checkText(curText, limit);
            render();
          };
          const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (!li || reduced){ applyOne(); return; }
          oneBtn.innerHTML = '<span>✓ 고침</span>';
          li.classList.add('is-fixed');
          setTimeout(()=>{
            li.classList.add('is-fixing');
            setTimeout(applyOne, 350);
          }, 800);
        }
        return;
      }
      const b = e.target.closest('button[data-tg]');
      if (!b) return;
      const act = b.dataset.tg;
      if (act === 'fix') done('fix', applyFixes(curText, diags));
      else if (act === 'keep') done(changedOne ? 'fix' : 'ok', curText);
      else done('cancel', raw);
    });
    document.body.appendChild(back);
  });
}

export async function confirmIfNeeded(text, opts = {}){
  const res = await checkBeforeSubmit(text, opts);
  if (!res || res.action === 'cancel') return null;
  return res.text;
}

if (typeof window !== 'undefined'){
  window.TypoGuard = { preload: preloadTypoGuard, checkBeforeSubmit, confirmIfNeeded, checkText, applyFixes };
}
