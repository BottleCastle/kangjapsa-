# 강잡사 — 1분 생활·AI 꿀팁 모음

`@BottleCastle`의 공개 웹사이트입니다. GitHub Pages로 무료 배포되며, 매일 `data/tips.json`에
새 항목 하나만 추가해 `git push` 하면 사이트에 바로 반영됩니다.

## 파일 구조

```
gangjapsa-site/
├── index.html        # 화면 뼈대 (상단 대가성 고지 포함)
├── style.css         # 모바일·PC 반응형 카드 디자인
├── app.js            # data/tips.json을 읽어 카드와 필터를 그리는 스크립트
├── scripts/
│   └── build_static.py  # tips.json을 index.html 정적 카드 영역에 그대로 렌더
├── favicon.svg       # 사이트 아이콘
├── data/
│   └── tips.json     # ★ 꿀팁·추천템 데이터 (매일 여기만 수정)
├── .nojekyll         # GitHub Pages가 파일을 그대로 서빙하도록 함
└── README.md
```

## 매일 꿀팁 1건 추가하는 법 (자동 업데이트)

`data/tips.json`의 `tips` 배열 맨 끝에 아래 모양의 객체 하나를 추가하고 `updated_at`을 오늘 날짜로
바꾼 뒤 `python3 scripts/build_static.py`를 실행해 `index.html`의 정적 카드 영역을 갱신하고,
`data/tips.json`과 `index.html`을 함께 `git push` 하면 됩니다. (사이트는 매번 새로 열 때 `tips.json`을 캐시 없이 받아옵니다. `index.html`의 `STATIC_CARDS` 영역 덕분에 JavaScript를 실행하지 않는 검색·광고 크롤러도 꿀팁 제목·날짜·요약 3줄과 추천템 링크·대가성 고지를 그대로 읽을 수 있습니다.)

```json
{
  "id": "영문-소문자-고유id",
  "category": "스마트폰·보안",
  "icon": "📰",
  "title": "카드 제목",
  "date": "2026-12-22",
  "source": "출처: 강잡사 숏츠 · 파일명",
  "summary": [
    { "label": "핵심 한 줄", "text": "설명 한두 문장" },
    { "label": "핵심 한 줄", "text": "설명 한두 문장" },
    { "label": "핵심 한 줄", "text": "설명 한두 문장" }
  ]
}
```

- `category`는 `스마트폰·보안`, `AI·부업`, `추천템` 중 하나(필터에 자동 집계됨).
- 새 카테고리를 쓰려면 `categories` 배열에도 추가합니다.
- 추천템(`products` 배열)에는 **이미 발급받아 검증된 쿠팡 파트너스 단축 링크만** 넣고, 임의로 링크를
  만들지 않습니다. 가격은 기준일을 함께 적고 "쿠팡에서 현재가 확인" 버튼으로 연결합니다.

```json
{
  "id": "상품-고유id",
  "category": "추천템",
  "icon": "🎁",
  "title": "상품명",
  "description": "한 줄 설명",
  "price": "0,000원",
  "date": "2026-12-22",
  "note": "12/22 기준가 · 가격 변동 가능",
  "url": "https://link.coupang.com/a/검증된링크"
}
```

## 필수 고지 (수정 금지)

쿠팡 파트너스·네이버 쇼핑 커넥트 규정에 따라 페이지 최상단(접히지 않는 위치)과 푸터에 아래 문구가 항상 보여야 합니다.

> 이 게시물은 쿠팡 파트너스 및 네이버 쇼핑 커넥트 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.

문구는 `index.html`의 상단 고지 영역과 `data/tips.json`의 `site.disclosure`에 들어 있습니다.

- 버튼 문구는 상품의 `cta_label`이 있으면 그 값을 쓰고, 없으면 URL에 `naver.me`·`naver.com`이 들어 있을 때
  "네이버에서 현재가 확인", 그 외에는 "쿠팡에서 현재가 확인"으로 표시됩니다.
- 네이버 쇼핑 커넥트 상품은 `url`에 발급받은 제휴 링크(예: `https://naver.me/...`)와 `"cta_label": "네이버에서 현재가 확인"`을 넣습니다.

## 배포

- 저장소: `BottleCastle/kangjapsa-` (public)
- GitHub Pages: `main` 브랜치 루트(`/`) → https://bottlecastle.github.io/kangjapsa-/

### 초기 배포 (저장소를 만든 뒤 한 번)

```bash
cd gangjapsa-site
git init -b main
git add .
git commit -m "강잡사 꿀팁 사이트 첫 배포"
git remote add origin https://github.com/BottleCastle/kangjapsa-.git
git push -u origin main
gh api -X POST repos/BottleCastle/kangjapsa-/pages -f "source[branch]=main" -f "source[path]=/"
```

### 매일 업데이트

```bash
python3 scripts/build_static.py
git add data/tips.json index.html && git commit -m "오늘의 꿀팁 추가" && git push
```

푸시 후 1~2분 안에 GitHub Pages가 자동으로 다시 배포합니다.
