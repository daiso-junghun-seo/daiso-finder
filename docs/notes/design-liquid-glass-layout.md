# 리퀴드 글래스 테마 + Apple HIG 레이아웃 재설계 — 계획 (2026-12-10)

owner 요청: "테마로 리퀴드 글래스 적용해줘. 애플 디자인 스킬 이용해서 전체적인 레이아웃 다시 잡아도 된다. 계획부터 구상해보자."

이 문서는 **계획**이다. 코드·CSS·카피는 아직 바꾸지 않았다. 여기 적힌 수치는 2026-12-10
라이브(`https://136-118-220-98.sslip.io` 배포 `9b84774`)에서 Playwright로 측정한 값이고,
Apple 인용은 `apple-design` 스킬의 HIG 페이지에서 직접 읽은 것이다. Bible(`../product-bible`)은
read-only이므로 테마 지위·기본값·레이아웃 계약 변경은 §8의 D-행 초안으로만 제안한다.

---

## 1. 결론 요약 (권고)

1. **글래스는 "5번째 테마"가 아니라 "밝게/어둡게의 새 렌더링"으로 넣는다.** 기존 4택(시스템
   따름·밝게·어둡게·네오) 구조와 12로케일 키 5개를 그대로 쓴다. 새 카피 키 0개.
2. **기본값을 네오 → 시스템 따름(리퀴드 글래스)으로 바꾼다.** 지금 기본값이 네오라서, 글래스를
   넣어도 새로 온 사용자는 볼 수 없다. 네오는 선택지로 남긴다.
3. **글래스는 기능 크롬(헤더·하단 독·시트)에만.** 답 카드는 콘텐츠 레이어이므로 매트(무광)
   표면으로 간다. HIG가 "콘텐츠 레이어에 리퀴드 글래스를 쓰지 말라"고 명시한다
   (`liquid-glass.md › The two layers`, `materials.md › Liquid Glass`).
4. **키트 도입 전에 격리 스파이크 1회.** 키트는 React 19 + Tailwind v4 + `@/` alias를 요구하고
   대부분 컴포넌트가 `@ui-sdk/*`에 의존한다. 현재 앱은 React 18.3.1, Tailwind 없음, JS
   199,226 B(gzip 61.82 kB). 비용을 재보지 않고 앱을 옮기는 건 무모하다.
5. **레이아웃 재설계는 글래스와 독립적으로 먼저 할 수 있다.** 지금 화면의 문제는 글래스가 아니라
   구조다(§3). React 18 그대로 CSS/JSX만 고치는 작업이다.

---

## 2. 측정한 현재 상태

### 2.1 기본(Default) 화면 — 네오 기본값, 390×844

| 항목 | 값 |
|---|---|
| 상단 한 줄 헤더 | 높이 66px, 매장 칩 122×44, 아이콘 44×44 ×2, 아이콘 사이 간격 **4px** |
| H1 "이 매장에 있는지 바로 확인해 보세요" | 28px / **42px** 행간, 2행 = **84px** |
| "이렇게 찾아요" 패널 | y 262 → **bottom 509** |
| 하단 독 | y **766**, 높이 62px |
| **패널~독 사이 빈 공간** | **257px (뷰포트의 30%)** |
| 문서 높이 | 844 (스크롤 없음) |

### 2.2 320×568 (최소 지원 폭)

| 항목 | 값 |
|---|---|
| "이렇게 찾아요" bottom | **509** |
| 독 top | **490** |
| **겹침** | **19px — 3단계 행이 플로팅 독 뒤로 들어간다** |
| 검색 입력 폭 | **115px**, 플레이스홀더가 "상품명…"으로 잘림 |

### 2.3 답변(Success out) 화면 — 390×844

| 항목 | 네오 | 다크 |
|---|---|---|
| 답 카드 | y 78, h 676, bottom 754 | y 74, h 686, bottom 760 |
| 카드 안 마지막 요소 bottom | 686 | 695 |
| **카드 하단 빈 공간** | **68px** | **65px** |
| 카드 배경 vs 지면 | #fffdf5 / #ffe14d | **#121212 / #000000 = 1.12:1** |
| 카드 테두리 vs 지면 | 3px #101010 | **#3a3a3a / #000 = 1.85:1** |
| 제품 사진 | 312×229, 흰 배경 | 318×253, **화면에서 가장 밝은 물체** |
| 보조 액션 2개 | "재입고 알림" 127×44 + "담기" 68×44, 좌측 정렬 | 동일 |

### 2.4 Flow 3 빈 답 — 390×844 (배포 `9b84774` 실측)

카드 y 78 → bottom 828(750px). 상태 블록 y 172 → bottom 367. **카드 아래 빈 공간 461px.**

---

## 3. Apple HIG 렌즈 감사 (문제 → 근거 → 고칠 것)

### P1. 기본 화면이 화면을 채우지 않는다 (257px 공백)

- 근거: `layout.md › Visual hierarchy` — "Group related items", "Order content by relative
  importance". 화면의 30%가 아무 의미 없는 빈 띠면, 그 위에 뜬 독은 "떠 있는" 게 아니라
  "버려진" 것으로 읽힌다.
- 고칠 것: 기본 상태에서 "이렇게 찾아요" 패널을 `flex: 1`로 자라게 하고 3단계를
  `space-between`으로 분배한다. 257px가 카드 내부 여백이 되고, 동시에 독 뒤에 **글래스가
  굴절할 표면**이 생긴다(키트 문서도 "빈 판 위의 투명 유리는 회색 알약으로 보인다"고 말한다).

### P2. 320px에서 독이 콘텐츠를 19px 덮는다

- 근거: `layout.md › Adaptability` — 작은 화면에서도 레이아웃이 성립해야 한다.
  `accessibility.md › Mobility`.
- 고칠 것: 스크롤 컨테이너에 독 높이만큼 `padding-block-end`를 예약한다. Flow 3에서 이미 쓴
  `.surface-content--no-dock`과 같은 처방. 이건 버그에 가깝고, 테마와 무관하게 먼저 고칠 수 있다.

### P3. 다크에서 카드의 경계가 없다 (1.12:1 / 1.85:1)

- 근거: WCAG 2.2 SC 1.4.11(비텍스트 3:1) — Apple 문서가 아니라 표준이다. Apple 쪽 근거는
  `dark-mode.md › Dark Mode colors` — "Aim for sufficient color contrast in all appearances".
- 고칠 것: 다크에서 카드를 "테두리로 구분하는 상자"로 만들지 않는다. 지면을 #000이 아닌
  표면(#1c1c1e)으로 올리고, 카드는 안쪽 하이라이트(`inset 0 1px 0 rgba(255,255,255,.06)`)로
  층만 암시한다. 3:1을 못 넘는 1px 보더를 새로 넣는 것은 금지.

### P4. 다크에서 흰 배경 제품 사진이 화면을 지배한다

- 근거: `dark-mode.md › Dark Mode colors` — "Soften the color of white backgrounds …
  prevent the background from glowing."
- 고칠 것: 사진 슬롯에 항상 같은 표면(중성 틴트)을 깔고, 다크에서 사진 컨테이너에
  `filter: brightness(.88)` 또는 반투명 오버레이를 준다. 원본 이미지는 건드리지 않는다.

### P5. 답 카드가 내용보다 68px 길다

- 근거: `layout.md › Visual hierarchy` — 컨테이너는 관계를 표현해야 한다. 내용이 끝난 뒤
  남는 68px는 관계가 아니라 관성이다.
- 고칠 것: 답변 상태에서 카드를 `flex: 1`로 늘리지 않고 내용 높이에 맞춘다(`flex: 0 1 auto`).
  대신 지면이 아래를 받치고, 독은 지면 위에 뜬다. Flow 3 빈 답(461px 공백)도 같은 규칙으로
  해소된다 — 다만 Bible §4 Empty 목업이 상단 정렬 풀 카드이므로 **Bible 확인이 필요하다**(§8 D094).

### P6. 타입 위계가 HIG 스케일과 어긋난다

- 근거: `typography.md › Specifications`(tokens.md 경유): Title 1 = 28/34, Title 2 = 22/28,
  Headline = 17/22. 현재 H1은 28/**42**(1.5), `.text-heading`은 18/27.
- 고칠 것: Display 28/34 `letter-spacing: -0.02em`, Heading 17/22 semibold, Body는 Bible
  하한(16px/1.5)이라 **그대로 둔다**(`Interface/availability-check.md › Typography mapping`).
  2행 H1이 84 → 68px, 16px 회수.

### P7. 보조 액션 두 개가 크기가 다르다 (127 vs 68)

- 근거: `buttons.md › Style` — "Use style — not size — to visually distinguish". 같은 층위의
  선택지가 폭이 다르면 서로 다른 종류로 읽힌다. `buttons.md › Style`: prominent는 한 화면 1~2개.
- 고칠 것: 보조 액션은 2열 그리드(각 1fr, 8px 간격)로 같은 폭·같은 높이. 주 액션(대안 보기)만
  채운 버튼.

### P8. 헤더 아이콘 간격 4px

- 근거: 키트 레이아웃 규칙 "8px between the controls of a row"는 키트 기준이고, Apple은
  `buttons.md › Best practices`에서 44×44 hit region을 요구한다. 44px 타깃은 지켜지지만
  시각적으로 두 버튼이 한 덩어리로 붙는다.
- 고칠 것: 8px. 44×2 + 8 = 96px, 320px에서도 매장명이 ~100px 남는다.

### P9. 검색 플레이스홀더가 320에서 잘린다

- 근거: `search-fields.md › Best practices` — "Use placeholder text to help people know what
  they can search for". 잘린 플레이스홀더는 범위를 알려주지 못한다.
- 고칠 것: 320에서 입력 최소 폭 150px 확보(스캔 버튼을 아이콘+짧은 라벨로 고정폭화). 카피
  자체를 줄이는 안은 Bible 카피라 D-행 대상이므로 **하지 않는다**.

### P10. 같은 컴포넌트가 테마마다 다른 문법 (히어로 박스)

- 지금 "지금은 품절이에요" 블록은 네오에서 0px 각진 상자, 다크에서 999px 알약이다. 재설계안은
  채운 알약/박스를 없애고 **왼쪽 3px 규칙선 + 라벨**로 바꾼다. 색이 아니라 구조로 강조한다
  (`color.md › Liquid Glass color`의 "Apply color sparingly" 정신과 같은 방향).

### P11. 시트가 "무엇을 고르는지" 보여주지 않는다

- 근거: `sheets.md › Best practices`는 시트를 단일 목적에 쓴다고 본다. 지금 테마 시트는 4행
  텍스트 + 회색 라디오뿐이라 "네오 브루털리즘"이 어떤 모습인지 알 수 없다. 5번째 테마를
  추가하면 더 나빠진다.
- 고칠 것: 선택지마다 작은 미리보기 스와치(2~3색 + 모서리 모양). 이건 T1(테마 4택 유지)이면
  4개만 그리면 되고, T2(5택)면 5개다.

---

## 4. 테마 모델 — 두 안

### T1 (권고) — 리퀴드 글래스 = 밝게/어둡게의 새 렌더링

- `THEMES = ['light', 'dark', 'neobrutalism']` 유지. `light`/`dark`가 지금의 D083 글래스 대신
  새 리퀴드 글래스 머티리얼로 렌더된다.
- 기본값 `DEFAULT_THEME`을 `'neobrutalism'` → `'system'`으로. (D091의 "네오가 기본" 문장을
  고치는 D-행 필요.)
- 장점: 새 카피 키 0개, 12로케일 패리티 작업 0, 시트 4택 유지, `?theme=` 계약 불변.
- 단점: "리퀴드 글래스"라는 이름이 UI에 드러나지 않는다(원하면 시트 부제로만 노출).

### T2 — 리퀴드 글래스 = 5번째 테마

- `THEMES`에 `'liquidglass'` 추가, 시트 5행, `APPEARANCE_LIQUIDGLASS` 키 × 12로케일, 대비
  테스트에 5번째 팔레트 추가.
- 장점: 네오와 공존하며 명시적으로 고를 수 있다.
- 단점: light-글래스 / dark-글래스 / light-네오 / dark-네오 / 시스템 = 조합이 2배. HIG도
  `dark-mode.md › Best practices`에서 "Avoid offering an app-specific appearance setting"이라고
  하는데, D091이 이미 그 조언을 owner 결정으로 넘겼다. 더 늘리는 건 그 예외를 두 배로 키우는 일.

**권고: T1.** 이유는 취향이 아니라 표면 수다. 글래스는 크롬 색·투명도 문제이고, 그건 이미
light/dark 팔레트가 담당한다. 별도 테마로 두면 같은 글래스를 두 팔레트에 또 정의해야 한다.

---

## 5. 글래스 구현 방식 — 세 안

### G1 — 키트 그대로 (`liquid-glass` 스킬)

- 전제: React 19, Tailwind CSS v4, `@/` alias, `shadcn@4.24.1`, `@ui-sdk/core`+`@ui-sdk/react`
  (대부분 컴포넌트), WebGL2.
- 현재: React **18.3.1**, Tailwind 없음, 수제 CSS 5파일, `@/` alias 없음.
- 비용: React 19 업그레이드(@testing-library/react·타입·플러그인), Tailwind v4 도입(preflight가
  기존 CSS와 충돌), registry 파일은 **수정 금지**, 컴포넌트 높이 32/40/48 고정.
- 리스크: ① 번들 증가량 **미측정**(레지스트리 fetch가 이 환경에서 막혀 확인 못 함).
  ② WebGL2 캔버스를 컨트롤마다 띄우는 비용 — 매장 중급 Android가 필드 검증 항목(G3).
  ③ 캔버스로 그린 컨트롤은 axe·우리 `contrast.test.ts`가 검증할 수 없다.
  ④ 네이티브 라디오/셀렉트(12로케일 언어 선택)를 키트 컨트롤로 바꾸면 포커스·그룹 의미가 깨질 수 있다.
- 얻는 것: 진짜 굴절(refraction). 16px 블러 뒤에서는 정지 상태에서 육안 차이가 크지 않다.

### G2 — CSS 머티리얼 테마 (키트 미도입)

- `backdrop-filter: blur() saturate()`, 위쪽 1px 스페큘러 하이라이트, 이중 그라디언트,
  `prefers-reduced-transparency` 불투명 폴백. D083 계열의 연장.
- 비용: 작다. `src/styles/` 새 파일 1개 + 토큰 블록 + 테스트.
- 리스크: **굴절 없음**. 스킬의 "직접 셰이더/유리를 흉내 내지 말라"는 하드 룰과는 다른 길이다
  — 즉 이건 `liquid-glass` 스킬을 쓰는 게 아니라 "프로스트 유리 테마"다. 이름을 속이지 않는다.
- 얻는 것: 스택 불변, 번들 증가 수 KB, 대비 게이트 그대로, iOS Safari `backdrop-filter` 안정.

### G3 (권고) — 격리 스파이크 후 결정

1. `%TEMP%`에 React 19 + Vite + Tailwind v4 + `vite-plugin-pwa` 최소 앱을 만들고 키트
   `glass-button`/`glass-card`/`glass-search`를 설치한다. **본 저장소는 건드리지 않는다.**
2. 측정: (a) 번들 증가(B / gzip), (b) Playwright Chromium + Android 에뮬레이션에서 스크롤
   FPS, (c) WebGL2 없는 환경 폴백, (d) axe 결과, (e) 실제 스크린샷.
3. 판정 기준: gzip 증가 ≤ 40 kB, 60fps 스크롤 유지, 폴백이 읽을 만함, axe serious 0.
4. 통과 → G1로 본 작업. 불통 → G2.

이 스파이크가 **G1의 유일한 정직한 견적**이다. 숫자 없이 "비쌀 것 같다"고 말하지 않겠다.

---

## 6. 레이아웃 재설계안

### 6.1 시각 세계 (Improvement 모드 1단계)

- 제품: 다이소 매장 안에서, 한 손에 상품을 들고, 형광등 아래에서, 팔 길이로 보는 PWA.
- 화면의 단 하나의 일: **"이 매장에 이 상품이 있나"에 3초 안에 답한다.**
- 소재 언어: 다이소의 진열대·가격표(셀프 라벨). 크롬은 iOS 유리, 콘텐츠는 종이 라벨.
  이 대비가 리퀴드 글래스의 존재 이유가 된다(유리가 굴절할 것이 생긴다).
- 시그니처: **"가격표 탭"** — 답 카드의 좌상단 모서리에 8×28px 노치(진열대 클립이 집는 자리)를
  두고, 그 옆에 상태 라벨(품절/재고 있음)을 붙인다. 브랜드 레드(#e60012, 흰 배경 4.80:1)는
  **이 탭에만** 쓴다. 액션 색으로는 계속 쓰지 않는다(현행 유지).

### 6.2 토큰 (제안값 + 계산된 대비)

| 역할 | Light | Dark | 검증 |
|---|---|---|---|
| ground (지면) | `#f2f2f7` | `#000000` | — |
| content surface (카드) | `#ffffff` | `#1c1c1e` | — |
| ink primary | `#1c1c1e` | `#f2f2f2` | light 17.01:1 on card / 15.25:1 on ground; dark 15.20:1 on card |
| ink secondary | `#5f5f66` | `#a1a1a6` | light 6.33:1 on card / 5.68:1 on ground; dark 6.61:1 on card |
| brand (탭 전용) | `#e60012` | `#ff453a` | 4.80:1 on white / 4.99:1 on #1c1c1e |
| glass tint | `rgba(255,255,255,.72)` | `rgba(28,28,30,.72)` | 본문은 틴트 위 4.5:1 이상 재계산 |

- `--action-bg`(잉크 프라이머리)는 유지. 레드는 액션에서 계속 제외.
- 타입: Display 28/34, Heading 17/22 semibold, Body **16/24 불변**(Bible 하한), Caption 13/18.
- 간격: 4/8/12/16/24/32 유지. 반경: `--radius-sm 10 / md 14 / lg 18 / xl 22 / pill 999`
  (현행 8/12/16/20보다 한 단계 둥글게 — iOS 유리 문법).
- 모션: 카드 진입 220ms 유지 + 독이 스크롤에 따라 틴트가 짙어지는 120ms(1개).

### 6.3 화면별 변경

**기본 (compact 320–430)**

```text
┌──────────────────────────────────┐
│ 다이소 강남역점 ›      [◐] [文]  │  헤더 = 글래스, 60px, 아이콘 8px 간격
├──────────────────────────────────┤
│                                  │
│  이 매장에 있는지                │  Title 1 28/34
│  바로 확인해 보세요              │
│                                  │
│  바코드를 스캔하거나 …           │  Caption 13/18
│  ┌────────────────────────────┐  │
│  │ 이렇게 찾아요               │  │  종이 라벨 카드 (flex:1)
│  │                            │  │  3단계는 space-between으로
│  │ ① 바코드 스캔 / 상품명 검색 │  │  257px 공백을 카드 안 여백으로
│  │                            │  │
│  │ ② 이 매장·주변 매장 재고     │  │
│  │                            │  │
│  │ ③ 층·구역 안내              │  │
│  └────────────────────────────┘  │  ← 독이 이 카드 위에 뜬다
├──────────────────────────────────┤
│ [🔍 상품명 또는 바코드]  [스캔]  │  독 = 글래스, 16px 부유
└──────────────────────────────────┘
```

**답변 (Success out)**

```text
┌──────────────────────────────────┐
│ ←  세로형 밀폐용기 2.8 L         │  컨텍스트 헤더가 카드 밖으로 (L2)
├──────────────────────────────────┤
│ ╭──────────────────────────────╮ │
│ │▏[사진 4:3, 중성 배경]        │ │  카드 = 종이 라벨, 내용 높이
│ │ 세로형 밀폐용기 2.8 L         │ │  좌상단 가격표 노치 + 레드 탭
│ │ ▏지금은 품절이에요.           │ │  히어로 = 왼쪽 3px 규칙선
│ │ ▏근처 매장 재고와 비슷한 …    │ │  (채운 알약/박스 제거)
│ │ 방금 확인한 재고예요           │ │  Caption
│ │ [      대안 보기      ]        │ │  유일한 채운 버튼 (L2)
│ │ [  재입고 알림 ][    담기   ] │ │  2열 그리드, 같은 폭
│ ╰──────────────────────────────╯ │
├──────────────────────────────────┤
│ [🔍 세로형 밀폐용기]    [스캔]   │  독 = 글래스, L4(색·무게 모두 강등)
└──────────────────────────────────┘
```

**Flow 2 / Flow 3** — 구조는 유지(가이드 숫자·층/구역, 대안 그룹·사다리). 바뀌는 것은
카드 높이(내용 기준), 히어로 문법, 보조 액션 정렬, 하단 거터 예약. 카피·그룹·3행 상한 불변.

**시트** — 글래스 시트 + 선택지별 미리보기 스와치. 라디오는 네이티브 유지(포커스/그룹 의미).

### 6.4 계획 비판 (Improvement 모드 3단계)

같은 계획을 다른 다이소류 앱에 그대로 쓸 수 있는가? "유리 크롬 + 종이 카드"는 흔한 iOS
레시피다. **달라지는 지점은 가격표 탭 하나뿐**이므로, 그 탭이 실제로 답의 상태(품절/재고/층)를
운반하도록 붙였다. 만약 owner가 레드 탭을 브랜드 남용으로 보면 시그니처가 사라지고 계획은
평범해진다 — 그 판단은 owner 몫이다(§9 Q4).

### 6.5 품질 바닥 (Improvement 모드 6단계)

- 320×568에서 겹침 0, 플레이스홀더 판독 가능, 페이지 스크롤 시 독이 콘텐츠를 덮지 않음.
- 키보드 포커스 가시(데스크톱 480px 컬럼), 200% 텍스트 스케일에서 잘림 0.
- `prefers-reduced-motion`: 전환 즉시 컷. `prefers-reduced-transparency`: 유리 → 불투명 폴백.
- 44px 타깃 불변. 상단 한 줄 헤더 불변.

---

## 7. 범위와 불변 조건

바꾼다: `src/styles/tokens.css`(팔레트·타입·반경), `src/styles/glass.css`(머티리얼),
`src/styles/layout.css`(카드 높이·독 거터·헤더 간격·2열 액션), `AlternativeSurface.tsx`/
`AnswerBody.tsx`(히어로 문법·클래스), `ThemeSheet.tsx`(스와치), 필요 시 `theme.ts` 기본값.

바꾸지 않는다: 3플로우, 6상태, 전 카피(Bible 문자열), 3행 상한, DataMatrix/ZXing 스캔 로직,
읽기 전용 어댑터·데이터 계약, D082 매장 소유, 44px 타깃, 상단 한 줄 헤더, `NEARBY_LIVE=false`,
12로케일 키 패리티, 매치 토큰(D069).

---

## 8. Bible 에스컬레이션 초안 (승인 후 `bible-drow-drafts.md`로 이동)

### D093 — 외형 지위: 리퀴드 글래스가 기본, 네오는 선택

```markdown
| D093 | 2026-12-10 | 06_Product/daiso-companion | Liquid Glass becomes the out-of-box appearance and neubrutalism becomes a remembered alternative. The four-way picker from D091 (follow the system, light, dark, neubrutalism) is unchanged, and no fifth theme is added: the light and dark choices now render the Liquid Glass material instead of D083's bounded glass, so the picker needs no new label in any of the twelve locales. The material is confined to the functional layer ? the one-line store header, the bottom search/scan dock, and the sheets ? while answer cards, list rows and the page ground stay on an opaque content surface, because Liquid Glass over content containers blurs the hierarchy it exists to create. Neubrutalism keeps its own grammar (ink outlines, hard offset shadows, square corners, no blur) and is selected exactly as today. The stored choice, the `?theme=` single-load override, and the precedence rule are untouched; only the default and the rendering of light/dark change. The six states, the copy, the three-row limit, the data contract and every flow stay identical. | The owner asked for the new material as a theme and for the layout to be reconsidered against Apple's guidance. Apple's own rule is that Liquid Glass belongs to floating controls and navigation, not to content. Making it a fifth theme would double the palette matrix (glass and neubrutalism, each in light and dark) without adding a choice a shopper can meaningfully evaluate. Rendering it as light/dark keeps four options, keeps every locale's copy unchanged, and lets the default carry the material. | junghun.seo |
```

### D094 — 답 카드 높이와 하단 거터

```markdown
| D094 | 2026-12-10 | 06_Product/daiso-companion | The answer card sizes to its content in every answer state and stops stretching to the bottom of the viewport, and every scrolling state reserves the floating dock's height so the dock never covers content at rest. Measured 2026-12-10 at 390×844: the Success-out card ran 68px past its last element, and the Flow 3 empty answer ran 461px past its state block; at 320×568 the dock covered 19px of the Default screen's third step. The card keeps its role as the single dominant element (L1) and keeps its top alignment; it simply ends where its content ends, with the page ground carrying the remainder. The dock still floats 16px above the safe area in every state. The six states, the copy, the three-row limit and the flows are unchanged. | A container that continues past its content reads as an accident, not as structure. The Default screen also left a 257px band with nothing in it at 390×844, which the "how it works" panel can absorb by growing to meet the dock. The 320px overlap is a defect: the last walkthrough step sat behind the floating bar. | junghun.seo |
```

---

## 9. 단계·게이트·롤백

| 단계 | 내용 | 게이트 |
|---|---|---|
| 0 | (G3 선택 시) `%TEMP%` 격리 스파이크, 번들·FPS·폴백·axe 측정. 본 저장소 무변경 | 측정표 제시, 앱 커밋 0 |
| 1 | P2(독 겹침)·P6(타입)·P8(아이콘 간격) — 테마 무관 수정 | tsc·biome·vitest·Playwright·320/390 실측 |
| 2 | 팔레트·반경·타입 토큰 + P1(기본 화면 채우기)·P5(카드 높이) + P7(2열 액션) + P10(히어로 문법) | `contrast.test.ts`·`tokens.test.ts`·`layout.test.ts` 갱신, 스냅샷 실측 |
| 3 | 글래스 머티리얼(헤더·독·시트) + P3·P4 다크 보정 + reduced-transparency 폴백 | 다크/라이트 실측, axe serious 0, iPhone Safari 실기기(owner) |
| 4 | 시트 스와치(P11), 기본값 전환(D093) | 4택 동작·localStorage·`?theme=` 회귀 |
| 5 | 문서(`HANDOFF`, `deploy §12.1`, D-행), 배포 | 전 게이트 green + 라이브 실측 |

- 각 단계는 독립 커밋. 1~2단계는 글래스 결정과 무관하게 진행 가능.
- 롤백: 테마는 `data-theme`·토큰 블록 단위라 3단계를 되돌리면 이전 D083 표면으로 복귀한다.
  레이아웃 변경은 레이아웃 커밋 revert로 끝난다. 데이터·카피 마이그레이션 없음.
- 커버리지 임계값은 내리지 않는다. 새 CSS 규칙은 `*.test.ts`의 `?raw` 계약 테스트에 반영한다.

---

## 10. owner 결정 요청

1. **글래스 방식**: G3(격리 스파이크 후 결정, 권고) / G1(키트 바로 도입) / G2(CSS 유리)
2. **테마 모델**: T1(밝게·어둡게를 글래스로, 기본 = 시스템 따름, 권고) / T2(5번째 테마 추가)
3. **재설계 범위**: 전체(헤더·카드·독·시트·Flow2/3, 권고) / 크롬만(헤더·독·시트) / 콘텐츠만
4. **시그니처**: 가격표 레드 탭 유지(권고) / 레드 없이 중성 탭 / 시그니처 없음

**owner 결정(2026-12-10)**: 1=G3, 2=T1, 3=전체, 4=가격표 레드 탭. 네 항목 모두 권고 채택.

---

## 11. 0단계 스파이크 결과 (2026-12-10 실행)

**환경**: 본 저장소 무변경. `%TEMP%\lg-spike`에 React 19.2 + Vite 8.4 + Tailwind 4.3 +
`@ui-sdk/*` 0.1.0-beta.13을 설치하고, 스킬이 허용한 GitHub 원본에서
`src/components/liquid-glass/` 38파일(소스 909,440 B)을 그대로 복사했다. 레지스트리 호스트
(`liquidglass.onemorethink.dev`)는 이 네트워크에서 TLS 핸드셰이크가 실패해(ECONNRESET /
schannel 35) `npx shadcn add`를 쓸 수 없었다. GitHub raw는 정상.

### 11.1 번들 (vite build, gzip)

| 구성 | JS | JS gzip | CSS gzip |
|---|---|---|---|
| 대조군: React 19 + Tailwind, 유리 없음 | 220.87 kB | **69.33 kB** | 12.62 kB |
| 글래스 카드 + 버튼 2개 | 353.43 kB | **118.60 kB** | 12.62 kB |
| 위 + GlassSearch | 416.79 kB | **141.14 kB** | 12.62 kB |

- **증분: 카드+버튼 = +49.27 kB gzip, 검색까지 = +71.81 kB gzip.**
- 계획서가 정한 통과 기준(gzip +40 kB 이하)을 **최소 구성에서도 9.3 kB 초과**한다.
- 현재 앱은 JS 61.82 kB gzip이다. 키트를 넣으면 **111 kB(+80%)**가 되고, 여기에 앱 자체
  코드 증가분이 더해진다.
- CSS는 Tailwind가 이미 들어가 있어 증분이 사실상 0인데, 이는 "Tailwind preflight를 앱에
  새로 들인다"는 전제와 함께 봐야 한다(현재 앱 CSS는 5.18 kB gzip).

### 11.2 런타임 (Playwright Chromium, 390×844, DPR 2)

- WebGL2 사용 가능, 캔버스 **7개** 생성, 콘솔 에러 0, axe(wcag2a/aa, 21a/aa) 위반 **0**.
- 스크롤 1.2초 측정: 평균 프레임 16.67 ms(60 fps), p95 16.8 ms.
  **단, 이는 헤드리스 Chromium의 SwiftShader이고 실제 중급 Android GPU가 아니다.** 성능
  판정의 근거로 쓸 수 없다.
- 첫 렌더에서 `GlassSearch`에 `layers`/`label`을 안 주면 즉시 크래시한다(`layers.find`).
  키트 API는 우리 도크(단일 입력 + 스캔 버튼)와 다르다 — GlassSearch는 **레이어/커맨드
  팔레트**다. 앱에서는 `GlassCard` + 네이티브 input 조합이 맞다.

### 11.3 시각

- 유리는 잘 그려진다. 다만 **평평한 흰/회색 지면 위에서는 그냥 흰 둥근 카드**로 보인다
  (스킬 문서의 "빈 판 위의 투명 유리는 회색 알약" 그대로). 색·그라디언트 위에서만 유리가
  유리로 읽혔다. → HIG의 "콘텐츠 레이어에 유리 금지"와 같은 결론: 유리는 크롬에만, 뒤에
  내용이 있어야 한다.

### 11.4 판정

**G2(CSS 머티리얼)로 간다.** 사전 기준(번들 +40 kB 이하)을 최소 구성에서 초과했고, React 19
이행 비용은 별도이며, 성능 이득/손실은 실기기 없이 판정할 수 없다. 키트의 진짜 굴절을
포기하는 대신 스택·번들·대비 게이트를 그대로 유지한다.

이 결정은 "리퀴드 글래스 스킬의 키트를 쓰지 않는다"는 뜻이다. 결과물은 키트가 아니라
`backdrop-filter` 기반 프로스트 머티리얼이며, 문서·커밋 메시지에서 그렇게 부른다. owner가
키트의 굴절이 꼭 필요하다고 판단하면 G1로 되돌릴 수 있고, 그 비용은 위 표가 전부다.


---

## 12. 1단계 실행 기록 — 테마 무관 결함 (2026-12-10/11)

커밋 대상: `src/styles/layout.css`, `src/styles/layout.test.ts`, `src/ui/availability/SearchBar.tsx`.

### 12.1 P6 — H1 행간

`main h1`에 `line-height: 1.21`(28/33.88)을 추가했다. 상속 1.5는 28/42였고, 한국어 2행에서
**84 → 68px**(16px 회수)로 측정됐다. 단위 없는 값이라 200% 텍스트 배율에서도 클리핑되지 않는다.

### 12.2 P8 — 헤더 아이콘 간격

`.store-context-utilities`의 `gap`을 `--space-xs`(4px) → `--space-sm`(8px). 390px 실측에서 두
아이콘의 x 좌표 차가 **48 → 52px**, 유틸 클러스터 폭이 92 → 96px가 됐다. 320px에서도 매장 칩
122px + 간격 8 + 유틸 96 = 226px로 한 줄이 유지된다(헤더 안쪽 폭 272px).

### 12.3 P9 — 좁은 폭 검색 입력 (계획 변경 있음)

실측이 계획보다 나빴다. 320px에서 입력 폭은 로케일별로 **115px(ko) / 88px(ru) / 121px(es) /
128px(ja, fr) / 138px(mn) / 149px(th)**였고, 스캔 버튼은 라벨이 고정 Bible 카피라
135px(ko) / 163px(ru)까지 커졌다.

계획서는 "스캔 버튼을 아이콘+짧은 라벨로 고정폭화"라고 적었지만, 라벨을 줄이려면 12로케일
카피를 새로 써야 한다(D-행 대상). 대신 **≤360px에서 스캔 버튼을 44×44 아이콘 전용**으로
바꿨다. `aria-label`은 그대로 `SCAN_BUTTON_LABEL`이라 접근 이름·카피는 불변이다. 라벨은
`<span class="scan-button__label">`으로 감싸 그 폭에서만 `display: none`.

| 폭 | 입력 폭 (전 로케일 동일) | 독 높이 | 3단계 bottom vs 독 top | 문서 높이 |
|---|---|---|---|---|
| 320 | **206px** (이전 88~158) | 62px (불변) | 481 vs 490 → **겹침 0** | 583 (스크롤 15px) |
| 360 | 246px | 62px | 481 vs 490 → 겹침 0 | 583 |
| 390 | 185px (변경 없음) | 62px | — | 844 (스크롤 0) |

- 375×667 e2e 계약(스크롤 0)은 그대로다: 375 > 360이라 한 줄·라벨 유지.
- 200% 텍스트 배율용 `@media (max-width: 300px)` 스택 규칙은 유지했다(그 폭에서는 아이콘
  전용으로도 한 줄이 빠듯하다).
- 390px의 185px 입력은 여전히 플레이스홀더가 끝에서 잘린다. 이번 단계 범위 밖이며, 2단계에서
  독 구조를 다시 잡을 때 함께 본다.

### 12.4 P2 — 320px 독 겹침은 "영구 가림"이 아니다

측정: 320×568에서 문서 높이 583, 최대 스크롤 15px. 스크롤 끝에서 3단계 bottom 412 < 독 top
436으로 **전부 읽힌다**. 즉 첫 화면에서 하단 3단계가 독 뒤로 지나가는 것은 플로팅 독 위로
콘텐츠가 스크롤되는 정상 동작이고, Bible IA의 "독은 항상 보인다"와 충돌하지 않는다.
계획서 P2가 제안한 `padding-block-end` 예약은 375×667의 "스크롤 0" e2e 계약을 깨므로
**하지 않았다**. 근거: 그 계약은 독 높이를 독 자신의 패딩에서 지불한다는 D083 계열 결정이다.
2단계에서 카드가 내용 높이로 끝나면(D094) 이 상호작용을 다시 측정한다.

### 12.5 게이트

tsc clean, biome 257 files, vitest **1,195**(104 files) — 전체 실행에서 `browserScanner`의
`getUserMedia` 5s 타임아웃 1건이 부하에 따라 간헐 실패했고 단독 실행에서는 60/60 통과했다
(환경 jsdom 생성 104회, 1,800s). coverage 실행에서는 1,195 전부 통과, Playwright **111**
통과, build 통과.

---

## 13. 2단계 실행 기록 — 토큰·레이아웃 구조 (2026-12-11)

### 13.1 토큰

`tokens.css`의 라이트/다크/네오 3테마를 iOS 그룹 배경 팔레트로 교체했다.

| 역할 | Light | Dark | Neo |
|---|---|---|---|
| 앱 지면 `--surface-app` | `#f2f2f7` | `#000000` | `#fffdf5` |
| 카드/종이 `--surface-solid` | `#ffffff` | `#1c1c1e` | `#fffdf5` |
| 본문 잉크 | `#1c1c1e` | `#f2f2f2` | `#101010` |
| 보조 텍스트 | `#5f5f66` | `#a1a1a6` | `#3d3d3d` |
| 중립 틴트 | `#ececf0` | `#2c2c2e` | `#efece1` |
| 액션 | `#1c1c1e` / `#fff` | `#f2f2f2` / `#1c1c1e` | `#101010` / `#fff` |

- 반경 `10/14/18/22`(기존 `8/12/16/20`), 타입 Display `28/1.21`, Heading `17/1.294`,
  Caption `13/1.385`, Body `16/24`(Bible 하한 불변). 값은 모두 단위 없는 행간이라 200% 배율에서
  클리핑되지 않는다.
- `main`은 `--surface-solid`(카드색) 대신 `--surface-app`(지면색)을 칠한다. 이제 카드가 지면보다
  한 단계 밝은 객체로 보인다. 네오는 지면이 노랑(`#ffe14d`)이고 앱 컬럼만 종이색이다.
- `index.html`의 `theme-color`는 `#f2f2f7` / `#000000`(다크). `pwa-assets.test.ts`가 새 값을
  고정한다.
- `contrast.test.ts`에 지면 위 `--text-primary`·`--text-secondary` 4.5:1, 그리고
  카드≠지면(1.08:1 초과, 네오 제외) 계약을 추가했다. `tokens.test.ts`는 `--surface-app`이
  라이트 블록에 있는지 검사한다.

실측(390×844, `vite dev`, localStorage 시드):

| | main 배경 | how-it-works 배경 | 독 배경 | H1 |
|---|---|---|---|---|
| Light | `rgb(242,242,247)` | `rgb(236,236,240)` | `rgba(255,255,255,.92)` | `28/33.88` |
| Dark | `rgb(0,0,0)` | `rgb(44,44,46)` | `rgba(28,28,30,.92)` | `28/33.88` |
| Neo | `rgb(255,253,245)` | `rgb(239,236,225)` | `#fffdf5` | `28/33.88` |

### 13.2 P1 — 기본 화면이 독까지 채우기

`.surface-content > .how-it-works:nth-last-child(2)`에 `flex: 1 1 auto` + 세로 flex,
그 안의 `.how-it-works__steps`에 `flex: 1` / `space-between`을 걸었다. 독이
`.surface-content`의 마지막 자식이라 `:last-child`가 아니라 `nth-last-child(2)`다. 최근 검색·최근
본 상품이 있으면 그 행들이 카드와 독 사이에 들어오므로 카드는 이 조건에 해당하지 않아 늘어나지
않고 내용 높이를 지킨다(그 행들을 화면 밖으로 밀지 않기 위함).

390×844: 카드 top 240 → bottom **760**(h 520, 이전 246), steps h **470**, 독 top 772, 문서 844
(스크롤 0). 320×568: 카드 h 246 그대로(자유 공간이 없음), 독 top 496, 문서 570(스크롤 2px).

### 13.3 P5 — 답 카드는 내용 높이

`.answer-card`의 `flex: 1`을 `flex: 0 1 auto`로 바꿨다. 카드는 종이 라벨이므로 내용에서 끝나고,
남는 지면은 카드 아래에 놓인다.

- Success(inStock) 390: 카드 h **283**(top 74 → bottom 357). 375×667: h 283, 문서 667 → **스크롤 0**
  (기존 e2e 계약 유지).
- Flow 3 빈 답 390: 카드 h **296**(이전 766, 본문 185px가 카드 중앙에 떠 있던 461px 공백 제거).
  Flow 3 목록: h 320.

### 13.4 P7 — 보조 액션 2열

Success의 `대안 보기` + `담기`를 `.answer-actions` 래퍼로 묶고
`.answer-card .answer-actions > button { flex: 1 1 0; margin: 0 }` + 컨테이너 `gap`.
같은 폭·같은 높이가 됐다.

| 폭 | 대안 보기 | 담기 |
|---|---|---|
| 390 | 155×45 | 155×45 |
| 375 | 148×45 | 148×45 |

이전에는 127px vs 68px로 높이부터 달라 tertiary 두 개가 위계처럼 읽혔다. `addButton`이 없으면
(`onAdd` 미주입) 래퍼는 한 버튼만 렌더한다.

### 13.5 P10 — 히어로는 왼쪽 규칙선

`.status-pill`에서 채운 알약(`background` + `border-radius: pill`)을 제거하고
`border-inline-start: 3px solid` + 왼쪽 10px 들여쓰기로 바꿨다. 톤은 규칙선 색이 운반한다:
success `--color-success`, neutral `--text-secondary`. 아이콘 + 문장은 그대로다.
네오는 예외로 상자를 유지한다(`2px solid` + `padding: 6px 12px` — 검정 테두리·오프셋 그림자가
그 테마의 문법).

실측: Success 히어로 배경 `rgba(0,0,0,0)`, 규칙선 `3px solid rgb(10,122,61)`(라이트 success) /
`rgb(95,95,102)`(neutral). 다크 success는 `--color-success`가 밝은 초록으로 바뀐다.

### 13.6 게이트

tsc clean, biome **257** files, vitest **1,206**(104 files), coverage 1,206 전부 통과(임계값
하향 없음), Playwright **111**, build 통과.

---

## 14. 3단계 실행 기록 — 글래스는 크롬에만 (2026-12-11)

### 14.1 답 카드는 매트

`glass.css`의 `@supports` 블록 안에 `.glass-surface.answer-card`(hover/focus-within 포함) 규칙을
추가해 카드만 `background: var(--surface-solid)`, `backdrop-filter: none`,
`text-shadow: none`으로 고정했다. HIG `liquid-glass.md › The two layers`의 구분 — 유리는 기능
크롬(헤더·독·시트), 내용은 불투명 표면 — 을 그대로 옮긴 것이다. 헤더(`store-context-surface`),
독(`search-bar-surface`), 시트 3종(`store-selection-sheet`/`cart-sheet`/`theme-sheet`)은 계속
`GlassSurface`의 틴트 + 블러를 쓴다. D083의 "스크롤 목록에는 블러 금지"도 그대로다.

실측(390×844, `vite dev`, Success):

| | 카드 배경 | backdrop-filter | text-shadow |
|---|---|---|---|
| Light | `rgb(255,255,255)` | `none` | `none` |
| Dark | `rgb(28,28,30)` | `none` | `none` |
| Neo | `rgb(255,253,245)` | `none` | `none` |

`prefers-reduced-transparency` 폴백은 기존 `!important` 규칙이 카드에도 그대로 적용된다.
`glass.test.ts`에 "카드는 `@supports` 안에서도 매트" 계약을 추가했다.

### 14.2 P4 — 다크에서 흰 제품 사진

`.answer-card .product-photo`에 항상 `background: var(--tint-neutral)`(사진 슬롯의 중성 바탕)을
깔고, 다크에서만 `filter: brightness(0.88)`을 준다. 명시적 다크(`data-theme="dark"`)와 OS 따름
(`:root:not([data-theme])` + `prefers-color-scheme: dark`) 두 경로 모두에 규칙이 있고, 네오의
종이 지면은 제외했다. 원본 비트맵은 바꾸지 않는다. mock 픽스처의 사진 URL은 404로 언마운트되어
스크린샷으로는 확인할 수 없었고, CSS 계약(`layout.test.ts`)으로 고정했다.

### 14.3 P3 — 다크 카드 경계

지면 `#000` / 카드 `#1c1c1e` + 카드의 `inset 0 1px 0 rgba(255,255,255,.25)` 하이라이트로 층을
암시한다. 3:1을 넘지 못하는 1px 보더를 새로 넣지 않는다는 계획 §5 P3의 금지 조건을 지켰고,
`contrast.test.ts`의 "카드≠지면" 계약(1.08:1 초과)이 이를 고정한다.

### 14.4 게이트

tsc clean, biome **257** files, coverage **1,208**(104 files) 전부 통과(임계값 하향 없음),
Playwright **111**, build 통과. 일반 `vitest run`에서는 부하에 따라 `browserScanner`·
`ScannerOverlayLoader`·`AvailabilitySurface.category`의 타이밍 테스트가 회차마다 1~3건
간헐 실패했고(단독 실행 전부 통과), coverage 실행에서는 1,208 전부 통과했다(1단계와 같은 환경
현상, 코드 회귀 아님).

---

## 15. 4단계 실행 기록 — 시트 스와치·기본값 (2026-12-11)

### 15.1 P11 — 선택지마다 미리보기 스와치

`ThemeSheet`의 각 라벨에 `aria-hidden="true"` 스와치(44×28)를 넣었다. 라디오의 접근 이름은
라벨 텍스트 그대로라 12로케일 카피는 한 글자도 늘지 않았다.

| 선택지 | 스와치 |
|---|---|
| 시스템 설정 따름 | 왼쪽 `#f2f2f7` / 오른쪽 `#1c1c1e` 세로 분할 |
| 밝게 | 위 `#ffffff` / 아래 `#f2f2f7` |
| 어둡게 | 위 `#1c1c1e` / 아래 `#000000` |
| 네오 브루털리즘 | 위 `#fffdf5` / 아래 `#ffe14d` + 2px 검정 테두리 + 2px 오프셋 그림자, 반경 0 |

실측(390×844): 옵션 4행 모두 **44px** 유지, 현재 선택(`system`/`neobrutalism`)이 체크·포커스.
스와치는 장식이므로 `ThemeSheet.test.tsx`가 4개·클래스·`aria-hidden`을 고정한다.

### 15.2 D093 — 기본값은 시스템

`DEFAULT_THEME`를 `'neobrutalism'` → `'system'`으로 바꾸고 `resolveTheme`가 미선택 시 `null`
(OS 따름)을 돌려주게 했다. 저장된 선택·`?theme=` 단일 로드 우선순위는 그대로다.

실측: 저장값이 없는 첫 방문에서 `data-theme` 속성이 **없음**(라이트 OS = 새 라이트 렌더,
다크 OS = 새 다크 렌더), 시트의 체크는 `system`. `theme.test.ts`·`store.test.ts`의 기본값
계약도 함께 갱신했다.

### 15.3 게이트

tsc clean, biome **257** files, coverage **1,210**(104 files) 전부 통과(임계값 하향 없음),
Playwright **111**, build 통과.
