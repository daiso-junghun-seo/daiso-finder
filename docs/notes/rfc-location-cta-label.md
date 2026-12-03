# RFC (Draft) — Flow 1 Success CTA `위치 보기`의 라벨

> **문서 상태**: APP-SIDE DRAFT. Product Bible(`../../../product-bible`)은 **read-only SSOT**이며 이 문서는
> Bible의 어떤 파일도 수정하지 않는다. Bible의 RFC 포맷(`08_Operations/examples.md` Good Example 1)을
> 미러링해 owner가 Bible 세션에 그대로 옮길 수 있게 썼다.
>
> **출처**: owner 제보(2026-12-02) — "결과 화면에서 위치 정보까지 뜨는데 위치보기 버튼이 나온다. 어색하다."
> 대화에서 원인을 **라벨**로 특정했다("라벨이 하는 일을 잘못 말한다"). 앱 기록은
> [`open-questions.md`](open-questions.md) `B57-17`.
>
> **왜 앱이 고치지 않았나** (`CLAUDE.md` §3, `AGENTS.md`): 이 라벨은 앱의 표현이 아니라 Bible
> `Interface/availability-check.md`가 정한 카피이고, 그 문서는 스스로 *"Copy is final"* 이라고 못박는다.
> 12개 로케일이 같은 키를 공유하므로, 앱에서 한 줄 바꾸는 것은 계약을 앱에서 덮어쓰는 일이다.

---

## RFC 템플릿 (Bible 포맷 미러)

```
RFC-DRAFT: Flow 1 Success (in stock) — next-action label `위치 보기` / "View location"

Proposed Change:
Decide whether the single next action on Flow 1's in-stock Success card should keep the label
`위치 보기` ("View location"), or be renamed to name what pressing it actually does.

Evidence:
- Owner report (2026-12-02): the card already prints "₩2,000 · 11F · No. 56", so a button that says
  "view location" reads as if it will show the same string again. Same reading applies in all 12
  locales, because every one of them is a literal "view/see location" (see §2 table).
- What the button does, from the shipped code and from canon: it opens Flow 2's guidance surface —
  location as the L1 element, product identity, a freshness caption that re-checks on entry/app
  resume/pull, an equal-weight choice when several positions exist, the `못 찾겠어` recovery branch,
  and the sold-out exit into Flow 3. It does NOT draw a map or give turn-by-turn directions
  (Interface/in-store-navigation.md: "The flow delivers guidance and stops there"; "There is no
  button. The whitespace around the location line is not emptiness — it is the design").
- Not measured: whether any shopper actually hesitates at this label. No field validation has run;
  the report is one owner's reading, and no A/B test exists or is planned.
- Constraint measured in the app: the CTA shares one key across 12 locales and sits in a 320px-wide
  card; the longest current values (es/fr/ru) already wrap to two lines at 320px.

Impacted Documents (if approved):
- Interface/availability-check.md — §4 copy table row `Success in stock | CTA | 위치 보기` and the
  §6 reading-order mockup that shows the label
- Experience/availability-check.md — only if the framing sentence around the CTA changes; a pure
  label rename should not touch it
- Interface/in-store-navigation.md — only if the new label names the destination differently
- Decision Log row (D-number) recording the old and new string per locale

Proposed Revision:
None drafted. The candidates and their trade-offs are in §5; picking one before the decision would
presuppose it.

Review Period / Process: 08_Operations/context.md §3 — left to the Bible.

Reviewers: owner (junghun.seo) — sole Bible author of record; 10 non-ko locales still need a
native-speaker pass regardless of this decision (standing gap).
```

---

## 1. 제보와 원인 특정

- 카드(성공·재고 있음)는 §6 순서대로 `상태 → 가격 · 층/구역 → 신선도 → CTA`를 그린다. 즉 **위치가 이미
  화면에 있다.**
- 그 아래 주 버튼이 `위치 보기`다. 라벨을 글자 그대로 읽으면 "방금 본 그 위치를 보여주는 버튼"이 되고,
  실제로는 **다른 표면(Flow 2)** 으로 넘어간다. owner는 이 어긋남을 지적했다.
- 앱에서 확인한 것: 이 라벨은 `SUCCESS_IN_STOCK_CTA` 한 키이고, 12개 로케일이 모두 "위치를 보다"의
  직역이다(§2). 구조·배선·상태 전이는 문제가 없다(카드에서 위치 줄이 있을 때만 버튼이 붙는다).

## 2. 지금 12개 로케일이 말하는 것

| locale | 현재 값 | 읽히는 뜻 |
|---|---|---|
| ko | `위치 보기` | 위치를 보여줌 |
| en | `View location` | 위치를 보여줌 |
| es | `Ver ubicacion` | 위치를 봄 |
| fr | `Voir l'emplacement` | 위치를 봄 |
| id | `Lihat lokasi` | 위치를 봄 |
| ja | `場所を見る` | 위치를 봄 |
| mn | `Байршил харах` | 위치를 봄 |
| ru | `Смотреть место` | 위치를 봄 |
| th | `ดูตำแหน่ง` | 위치를 봄 |
| vi | `Xem vị trí` | 위치를 봄 |
| zh-CN / zh-TW | `查看位置` / `查看位置` | 위치를 봄 |

12개 전부 같은 주장을 한다 — 그래서 이건 한국어만의 문제가 아니라 **계약 문장의 문제**다.

## 3. 버튼이 실제로 하는 일 (계약 기준)

Flow 2 = 안내 표면. 진입하면:

1. 위치를 **L1로 크게** 다시 그린다(걷는 중 팔 길이에서 읽히는 크기).
2. 진입·앱 복귀·당겨서 새로고침마다 **재고를 다시 확인**하고, 실패하면 오류가 아니라 신선도 캡션이
   늙는다.
3. 위치가 여러 곳이면 **동등 가중 선택**으로 갈라진다.
4. `못 찾겠어` → 한 번 재확인 후 분기(여전히 있음 / 품절 → Flow 3).
5. 품절로 바뀌면 `대안 보기`로 나간다.

**없는 것**: 지도, 화살표, 층별 도면, "왼쪽으로 3칸" 같은 동선 지시. Bible도 *"The flow delivers guidance
and stops there"* 라고 못박는다. 즉 이 버튼이 파는 것은 **지도가 아니라 "지금 그 자리에서 한 번 더
확인하는 화면"** 이다.

## 4. 선택지

| # | 안 | 무엇이 바뀌나 | 비용 | 위험 |
|---|---|---|---|---|
| A | 그대로 둔다 | 없음 | 0 | owner가 느낀 어긋남이 남는다. 다만 실측 근거는 없다 |
| B | **라벨만 바꾼다** | 카피 1키 × 12 | 작다(앱 3파일 + Bible 1표 + D-행) | 번역 길이·뉘앙스. 라벨만으로 어색함이 사라진다는 보장 없음 |
| C | 카드에서 위치 줄을 뺀다 | Interface §6 판독 순서 | 중간 | "재고 있음"만 남아 **한 번 더 눌러야 위치를 안다** — 매장에서 왕복이 늘 수 있음 |
| D | B + C | 둘 다 | 크다 | 두 결정을 한 번에 묶으면 어느 쪽이 효과였는지 모른다 |

C·D는 이 RFC의 범위 밖이지만, **B로 해결되지 않을 때의 다음 지렛대**이므로 표에 남긴다.

## 5. 후보 (B의 내용)

라벨이 지켜야 할 조건: ①지도·동선을 약속하지 않는다 ②이미 보이는 위치를 "다시 보여준다"고 말하지 않는다
③320px 카드에서 2줄을 넘지 않는다 ④12개 로케일로 옮겼을 때 같은 뜻이 유지된다.

| 후보 | ko | en | 장점 | 단점 |
|---|---|---|---|---|
| B1 | `위치 안내` | `Location guidance` | Flow 2의 정식 이름(안내)과 일치. 짧다 | 여전히 "위치"로 시작해 중복감이 남을 수 있다 |
| B2 | `층·구역 안내` | `Floor & aisle` | 화면이 실제로 보여주는 데이터를 정확히 말한다 | Flow 2의 재확인·복구를 말하지 않는다. 매장 용어(구역/aisle) 로케일 검수 필요 |
| B3 | `매장에서 확인` | `Check it in store` | 버튼의 목적(그 자리에서 확인)을 말한다. 위치 중복을 끊는다 | "재고 확인"으로 오독될 수 있다 |

**권고: B1.** 이유 — (a) Bible이 이 흐름을 이미 *guidance*로 부르므로 새 어휘를 만들지 않는다, (b) 가장
짧아 12개 로케일 레이아웃 위험이 가장 낮다, (c) B3은 "재고 확인"과 충돌할 여지가 있고, B2는 정확하지만
Flow 2가 하는 일의 절반만 말한다. 다만 B1도 "위치"를 유지하므로 **중복감 자체를 없애지는 못한다** — 그게
남으면 다음 결정은 C다.

## 6. 이 RFC가 주장하지 않는 것

- **라벨을 바꾸면 어색함이 사라진다고 주장하지 않는다.** 측정된 것은 "지금 라벨이 하는 일과 다르다"는
  문장 사실 하나이고, 쇼퍼 반응은 **측정된 적이 없다**.
- **`위치 보기`가 틀렸다고 단정하지 않는다.** 카드의 한 줄은 요약이고 버튼은 다른 표면으로 가므로, 엄밀히
  거짓은 아니다. 문제는 **오독을 부른다**는 것이지 거짓이라는 것이 아니다.
- **Flow 2의 정보량을 늘리자는 제안이 아니다.** 지도·동선을 추가하면 이 RFC는 무효가 되고, 그건 별개의
  Experience 결정이다.
- 12개 로케일 번역 품질을 보증하지 않는다. ko/en 외 10개는 원어민 검수가 여전히 미완이다(상시 갭).

## 7. 승인 시 앱 쪽 작업(예상)

- `src/ui/copy.ts` + `src/i18n/{en,es,fr,id,ja,mn,ru,th,vi,zh-CN,zh-TW}.ts` — `SUCCESS_IN_STOCK_CTA` 1키.
- `src/ui/AnswerCard.test.tsx`·`src/i18n/strings.test.ts` 등 라벨을 참조하는 테스트, 320px 2줄 가드.
- 배포는 카피 1키라 번들 크기 영향 없음(엔트리 해시만 바뀔 수 있다).

## 8. 결과 — owner 승인 B1 구현·배포 (2026-12-03 `7a63965`)

owner가 "권고대로 진행"으로 **B1(라벨만 변경)** 을 승인했다. C(카드에서 위치 줄 제거)는 채택하지 않았다.

### 8.1 실제로 바꾼 문자열 (12개)

| locale | 변경 전 | 변경 후 | 비고 |
|---|---|---|---|
| ko | `위치 보기` | `위치 안내` | 확정 |
| en | `View location` | `Location guidance` | 확정 |
| es | `Ver ubicación` | `Guía de ubicación` | 초안 |
| fr | `Voir l'emplacement` | `Guide en magasin` | 초안 — 직역(`Guide de l'emplacement`)이 320px에서 길어 의미역 |
| id | `Lihat lokasi` | `Panduan lokasi` | 초안 |
| ja | `場所を見る` | `場所の案内` | 초안 |
| mn | `Байршил харах` | `Байршлын заавар` | 초안 |
| ru | `Где это` | `Гид по магазину` | 초안 — 직역이 길어 의미역 |
| th | `ดูตำแหน่ง` | `แนะนำตำแหน่ง` | 초안 |
| vi | `Xem vị trí` | `Hướng dẫn vị trí` | 초안 |
| zh-CN | `查看位置` | `位置指引` | 초안 |
| zh-TW | `查看位置` | `位置指引` | 초안 |

**ko/en 외 10개는 초안이다** — 원어민 검수는 이 결정으로 닫히지 않는다(§6의 상시 갭).

### 8.2 바뀌지 않은 것

키(`SUCCESS_IN_STOCK_CTA`)·배선·Flow 1→2 전이·Flow 2 진입 조건(위치 데이터 존재)·`exactly one L2
next action`·카드 판독 순서(Interface §6). 즉 **문자열만** 바뀌었다. 롤백은 그 키 하나(×12)다.

### 8.3 실측 (공개 URL, 헤드리스 Chromium, 2026-12-03)

- 명동역점(`strCd 10803`) 선택 → `휴지` 검색 → 후보 1건 → **재고 있음 카드**. 카드 버튼 = `매장 변경`,
  **`위치 안내`**, `담기`, `바코드 스캔`. 구 라벨 `위치 보기` 매치 **0개**.
- `위치 안내` 탭 → Flow 2: `위치 / 11층 56구역` + `못 찾겠어`. 전이·포커스 정상.
- 320px ru: CTA **2줄**(h 48.5px, line-height 22.5), 가로 넘침 없음(`scrollWidth` = `clientWidth` = 262).
- 게이트: tsc/biome clean, vitest **1,128/1,128**, coverage 94.69/88.12/94.15/96.68(불변), Playwright
  **102**, 엔트리 193.00 kB / gzip 60.35 kB, precache 47 entries / 1,151.04 KiB.

### 8.4 남은 것

- **Bible D-행**: `Interface/availability-check.md` §4 카피표(§6 목업 포함)가 아직 `위치 보기`다. 앱은
  승인된 순서를 먼저 반영했다 — Bible은 read-only라 agent가 고치지 않는다.
- 10개 로케일 원어민 검수(§8.1).
- **이 변경이 어색함을 없앴다는 증거는 없다.** 필드 검증은 여전히 하지 않았다. B1로 부족하면 다음
  지렛대는 C다(§4).
