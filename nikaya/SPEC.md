# 니까야 공용 작업 규칙 (도반 · 길벗 · 공용 AI 표준)

이 폴더는 `마음 쉼터`의 초기경전 니까야 순차 연재 서가입니다.
어떤 AI(도반, 길벗, 또는 새 AI)가 들어와도 아래 5가지 규칙만 지키면 100% 호환됩니다.

## 1. 작업 전 1초 확인 (사용량 최소화)
- 시작 전 반드시 `git pull origin main`을 실행한다.
- 기존 본문 묶음 파일 전체를 읽지 말고 **`nikaya/catalog.json` 딱 1개만** 읽는다.
- `lastSeq`가 `N`이면, 다음 작업자는 무조건 **`seq = N + 1`번부터** 이어서 작성한다.

## 2. 순차 번호표 (`nikaya/order.json`)
- `order.json`에 SuttaCentral 공식 경전 순서와 회차(`seq: 1, 2, 3...`)가 미리 고정되어 있다.
- AI가 임의로 경전을 고르지 말고 `order.json`에서 `lastSeq + 1`부터 필요한 편수만 순서대로 꺼낸다.
- `order.json` 끝 번호가 가까워지면 SuttaCentral API(`https://suttacentral.net/api/suttaplex/...`)를 조회해 다음 경전들을 `order.json` 뒤에 이어 붙인다.

## 3. 파일명 및 5편 1묶음 규격
- 파일명은 4자리 5편 단위 고정: `0001-0005.json`, `0006-0010.json`, `0011-0015.json` ...
- 현재 열려 있는 마지막 묶음(예: `0001-0005.json`)에 5편이 다 안 찼으면 그 파일 배열 뒤에 이어 채우고, 5편이 다 차면 다음 묶음 파일(`0006-0010.json`)을 새로 만든다.
- 각 편 필수 필드(JSON 객체):
  - `seq`: 정수 (`1, 2, 3...`, 빠짐·중복 금지)
  - `id`: SuttaCentral ID (예: `"dn1"`)
  - `part`: 현재 회차 / `parts`: 전체 회차 (단편이면 `1 / 1`)
  - `group`: 부 이름 (예: `"디가 니까야"`)
  - `title`: 경전 제목 (예: `"범망경 (梵網經)"`)
  - `sub`: 원전의 장/품 구분과 핵심을 담은 장(章) 제목 (예: `"제1장 · 유행자들과의 대화"` 또는 `"제1장 · 유행자들과의 대화 — 비난과 칭찬을 넘어"`)
  - `body`: 우리말 본문 (모바일에서 읽기 편한 줄바꿈, 약 1,200~2,200자)
  - `by`: `"doban"` 또는 `"gilbeot"`
  - `date`: `"YYYY-MM-DD"`

## 4. 저작권 · 원문 원칙
- 시중 한국어 출판 번역본은 절대 복사하거나 참고하지 않는다.
- 반드시 SuttaCentral CC0 API(`https://suttacentral.net/api/bilarasuttas/{id}/sujato`)의 팔리·영문 원전을 가벼운 스크립트로 추출해 직접 우리말 경전 어투로 풀어 쓴다.

## 5. 저장 후 자동 검증 및 푸시
- 저장 후 반드시 `python3 nikaya/check.py`를 실행해 `CHECK_PASS`가 나오는지 확인한다.
- 통과하면 `catalog.json`을 갱신하고 5편 묶음 단위로 `git push origin main`한다. (`index.html`은 건드리지 않는다.)
