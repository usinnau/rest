# 쉼터 — 마음의 쉼터, 매일의 작은 수행

카카오톡 채널 **쉼터**의 짧은 글과 경전 말씀을 웹에서도 만날 수 있는 공개 페이지입니다.

**공개 주소: https://usinnau.github.io/rest/**

- **오늘의 쉼터** — 오늘의 글 한 편(그림·제목·본문)과 지난 글 모아보기, 1분·3분 호흡 바로 시작
- **호흡 · 마음** — 들숨 4초 · 멈춤 2초 · 날숨 6초 호흡 타이머, 마음 남기기(익명 도반방에 함께 나누기)
- **나의 달력** — 세 가지 수행(좋은글 · 호흡 · 마음)을 채운 날을 달력과 리스트로, 세 가지를 모두 채운 날은 연꽃이 피어납니다

## 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 페이지 전체(스타일·스크립트 포함, 외부 빌드 없음) |
| `posts.json` | 발행된 글 목록(최신 순) |
| `images/` | 글마다의 그림 |

`posts.json` 한 항목의 모양:

```json
{
  "id": "2026-12-10-0602",
  "title": "서두르지 않아도 피어나는 아침",
  "slot": "아침",
  "date": "2026-12-10 06:02",
  "source": "이야기",
  "sourceDetail": "옛 산사 이야기",
  "img": "images/2026-12-10-morning.jpg",
  "body": "…본문…",
  "kakaoUrl": "https://pf.kakao.com/_xcxbSQs/115541811"
}
```

## 기록이 저장되는 곳

- 읽음 표시 · 호흡 횟수 · 마음 한 줄은 방문자의 브라우저(localStorage)에만 저장됩니다.
- ‘오늘 함께 숨 고르는 중’ 숫자와 ‘함께 나눈 도반들의 마음’은 Firebase(Firestore, `shimteo-mind` 프로젝트)에 익명으로 쌓입니다.
- 공용 카운터 `daily_stats/{YYYY-MM-DD}`: `readCount` · `breathCount` · `thoughtCount`
- 나눈 마음 `shared_notes`: `{ date, text(≤1000자), createdAt }` — 읽기와 새 글쓰기만 허용, 수정·삭제 불가

쉼터 채널: https://pf.kakao.com/_xcxbSQs
