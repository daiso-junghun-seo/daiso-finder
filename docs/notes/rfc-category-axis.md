# RFC (Draft) — 카테고리 축: 외국인 입력 경로 + 카테고리 대안

> **성격**: APP-SIDE DRAFT. Product Bible(`../product-bible`)은 **read-only SSOT**이며 이 문서는 Bible의 어떤 문장도 대체하지 않는다. 이 문서는 Bible의 RFC 형식(`08_Operations/context.md` §3 RFC Process, `08_Operations/examples.md` Good Example 1)을 따르며, owner가 Bible 세션에 그대로 제출할 수 있도록 작성했다.
>
> **출처**: owner 지시(2026-11-27) — "외국인들이 재고를 체크하고 대안 상품도 확인할 수 있고 등등". 같은 날 owner가 가져온 다이소몰 번들 API 목록으로 카테고리 데이터의 존재를 확인했고, 그 위에서 라이브 검증을 수행했다(§2). 앱 쪽 등록 항목은 `docs/notes/open-questions.md` §B57.
>
> **이 RFC가 여는 질문** (`CLAUDE.md` §3): "이것이 제품 철학을 바꾸는가?" — 바꾸지 않는다. 3-flow·6상태·D069·Anti-goal 1·2는 그대로다. 바뀌는 것은 **Flow 3 Group A의 유사도 정의**와 **Flow 1의 회복 경로 하나**이며, 그 둘 다 Bible 결정이 필요하다.
>
> **상태**: 제안. **승인 전 구현 금지.** 이 문서의 어떤 항목도 확정으로 읽지 않는다.

---

## RFC 템플릿 (Bible 형식)

```
RFC-DRAFT: Category Axis (Foreign-Reader Input Path + Category Alternatives)

Proposed Change:
Introduce a product-category axis (the vendor's exhCtgrNo hierarchy) into
two surfaces only:
  (a) Flow 1 recovery — when a query produces no match, offer a
      category selection path that does not require Korean input;
  (b) Flow 3 Group A — define "similar" as "same category, in stock at
      this store" instead of, or in addition to, the literal keyword
      re-search.
Category selection is an INPUT DEVICE to reach an availability answer,
never a browsing surface (see Anti-goal 2 tension in §5).

Evidence:
- Product Bible INDEX.md §6 Language (D068): "The break is on the input
  side, not the display side. A non-Korean query cannot hit a Korean
  catalog... What the data owners must supply is multilingual search
  aliases." That data does not exist today (open).
- Human/INDEX.md B7: for a non-Korean reader, staff avoidance is not a
  preference but an inability — every current recovery path ends at
  Korean-speaking staff (fact about the flow documents).
- Evidence Level 2 (this app's own live observation, 2026-11-27):
  SearchGoods result documents carry exhCtgrNo, exhLargeCtgrNo/Nm,
  exhMiddleCtgrNo/Nm, exhSmallCtgrNo/Nm and GROUP_SMALL_CTGR;
  the SearchGoods endpoint also ACCEPTS exhCtgrNo as a filter.
  Measured: unfiltered 32,384; large CTGR_00016 → 1,682;
  middle CTGR_00074 → 587; small CTGR_00493 → 60;
  keyword+middle (정리함 + CTGR_00074) → 581.
- Evidence Level 2: the vendor also exposes /ds/recommend/* endpoints
  (category, category-like, category-purchased, category-recent-viewed,
  related, pdMtrl). These are recommendation services and are NOT used
  by this RFC — Engineering/alternative-discovery.md §182 excludes them.

Impacted Documents (if approved; exact scope depends on the option):
- INDEX.md §4 Flow 1/Flow 3 (recovery path and Group A definition);
- INDEX.md §5 Anti-goal 2 (browsing vs confirming — needs an explicit
  reading, see §5);
- Experience/alternative-discovery.md (Group A semantics);
- Interface/alternative-discovery.md (states, copy, 3-row bound);
- Engineering/data-contract.md (new observed fields + query parameter);
- Engineering/alternative-discovery.md (query shape, budget);
- Human/INDEX.md (foreign-language context variation — input path);
- INDEX.md §6 Language consequence 2 (the alias gap gains a partial,
  non-AI workaround; the alias question itself stays open).

Open Questions:
- Which taxonomy do shoppers actually see in the store — the online
  exhibition tree (CTGR_00001 menu) or the product tree used by search?
  ANSWERED 2026-11-27: the menu is a different tree and its codes must
  not be reused (§2.1); store position is Flow 2's floor/zone, not a
  category tree.
- Which level (large / middle / small) is "the category" for
  alternatives? Measured node counts exist (15 / 138 / 747); the choice
  is a product decision still open.
- Category membership is not exclusive: some documents carry multiple
  paths separated by "||". Effect on dedupe and 3-row selection UNKNOWN.
- Are app-owned translations of category labels acceptable? No official
  multilingual labels exist (owner, 2026-11-27), so this needs a D069
  extension decision.

Recommendation:
Do not implement yet. Run the measurement list in §7 first, then decide
between §4 options A/B/C. If approved, ship as a staged capability
(smallest honest slice first), not as a browse feature.
```

---

## 1. 문제 정의

두 개의 서로 다른 요구가 **같은 데이터**로 풀린다.

| 요구 | 현재 상태 | 막히는 지점 |
|---|---|---|
| 외국인이 상품을 찾는다 | 12개 로케일 UI는 있지만 검색은 한국어 상품명만 받는다 | 입력측 단절(D068 §Language 2). 다국어 별칭 데이터가 없다 |
| 매칭 실패 시 대안을 찾는다 | Flow 3 Group A = 매칭된 상품 **이름** 키워드 재검색 | 한국어 독자에게만 작동. 외국인에게는 사실상 빈 그룹 |

두 요구의 공통 해법 후보가 **카테고리**다. 카테고리는 코드(`CTGR_00016`)이므로 언어가 없고, 매장 진열과 매칭해야 하는 토큰이 아니므로 D069(매치 토큰 번역 금지)의 적용 대상이 아니다. 즉 **번역해도 안전한 유일한 분류 축**이다.

## 2. 관측 근거 (Evidence Level 2 — 2026-11-27 실측)

측정 방법: 운영 프록시와 무관한 공개 GET(`https://www.daisomall.co.kr/ssn/search/SearchGoods`), `mallId=MALL_MAIN`.

**필드 존재** — `SearchGoods` 응답의 상품 doc:

```
pdNo, pdNm, exhPdNm, pdPrc, ...
exhCtgrNo, exhLargeCtgrNo, exhLargeCtgrNm,
exhMiddleCtgrNo, exhMiddleCtgrNm,
exhSmallCtgrNo, exhSmallCtgrNm,
GROUP_SMALL_CTGR = "CTGR_00016>CTGR_00074>CTGR_00493>정리함/보관용품"
```

**필터 동작** — `exhCtgrNo`를 주면 해당 노드로 좁혀진다(키워드 없이):

| 요청 | totalSize | 확인된 내용 |
|---|---|---|
| (필터 없음) | 32,384 | 전체 |
| `exhCtgrNo=CTGR_00016` (대) | 1,682 | 반환된 doc 경로가 전부 `CTGR_00016>` 하위 |
| `exhCtgrNo=CTGR_00074` (중) | 587 | 전부 `CTGR_00016>CTGR_00074>` 하위 |
| `exhCtgrNo=CTGR_00493` (소) | 60 | 해당 소분류(다중 경로 doc 포함) |
| `searchTerm=정리함` + `exhCtgrNo=CTGR_00074` | 581 | 키워드와 AND 결합됨 |

**부수 관측**
- 검색 응답에 카테고리 facet(`groupResult`, id가 `CTGR_xxxxx>이름`, 건수 포함)이 실려 온다 — 트리 복원의 부분 근거가 되지만 **전체 트리는 아니다**.
- 일부 doc의 `GROUP_SMALL_CTGR`은 `A||B` 형태로 **다중 소속**이다.
- `exhCtgrNo` 외의 후보 파라미터(`exhLargeCtgrNo`, `exhMiddleCtgrNo`, `lclCtgrNo`, `ctgrNo`, `dCatNo`, `largeCtgrNo`)는 **무시됐다**(전체 32,384 반환).
- `/ssn/search/FindStoreGoods`는 **다른 분류 체계**(`D>D8>D801>화장품/…`)를 쓴다. 카테고리 필터 파라미터는 위 후보들로 발견되지 않았다(전체 139,622 반환). 이 엔드포인트는 이 RFC에서 쓰지 않는다.
- `/ds/recommend/*` 계열은 **사용하지 않는다** — 추천/협업필터링이며 Engineering/alternative-discovery.md §182의 배제 대상.

### 2.1 전시 메뉴 트리 ≠ 상품 분류 트리 (2026-11-27, owner 제공 D1 대조)

owner가 가져온 D1(`exhCnrId=CTGR_00001` 메뉴, 15개 1레벨)과 상품 분류를 코드 단위로 대조했다. **같은 이름, 다른 코드**이며 일부는 **같은 코드, 다른 의미**다.

| 메뉴 코드 (D1) | 메뉴 이름 | 상품 분류에서의 의미 |
|---|---|---|
| `CTGR_01050` | 뷰티/위생 | 뷰티/위생 — 일치 |
| `CTGR_01042` | 국민득템 | 국민득템 — 일치 |
| `CTGR_01111` | 청소/욕실 | **헤어기기/브러시** (`CTGR_01050>CTGR_01060>CTGR_01111`) |
| `CTGR_01140` | 수납/정리 | **잡화** (`CTGR_01136>CTGR_01140`) |
| `CTGR_01157` | 문구/팬시 | **모자** (`CTGR_01136>CTGR_01140>CTGR_01157`) |
| `CTGR_01083` 외 10개 | 주방용품·인테리어 등 | **해당 코드 없음**(조회 시 0건) |

→ **메뉴 코드를 상품 조회에 재사용하면 다른 매대를 반환한다.** 이 RFC는 메뉴 트리를 쓰지 않는다.

**상품 분류 트리는 facet에서 전량 추출됐다** — `docs/notes/category-taxonomy-2026-11-27.json`:

| 레벨 | 노드 수 | 비고 |
|---|---|---|
| 1 | 15 (+미분류 1) | 미분류 버킷 2,134건 = 전체 32,384의 6.6% |
| 2 | 138 (+미분류 1) | 1레벨당 최대 22개 |
| 3 | 747 (+미분류 1) | 최대 566건(`천원의 행복`), 최소 1건 |

- 다중 소속 때문에 노드별 count 합(36,620)이 전체(32,384)보다 크다. dedupe 규칙이 필요하다(§7-4).
- 2·3레벨에 **캠페인/IP 노드가 섞여 있다**(`국민득템`, `천원의 행복`, `시즌/시리즈`, `겨울왕국`, `상품권`). 이들은 상품 카테고리가 아니므로 외국인 경로에서 제외하는 것이 기본값이다.

### 2.2 비한국어 입력 실측 (2026-11-27, D4 조사 중 발견)

`SearchGoods`에 비한국어를 직접 넣어본 결과 — **영어는 상당 부분 작동하고, 나머지는 작동하지 않는다.**

| 입력 | totalSize | 상위 결과 | 판정 |
|---|---|---|---|
| `storage box` | 275 | 보관함·박스 | 관련 |
| `socks` | 466 | 양말 | 관련 |
| `towel` | 439 | 타월 | 관련 |
| `umbrella` | 81 | 우산 | 관련 |
| `pen` | 744 | 펜 | 관련 |
| `toothbrush` | 274 | 칫솔 | 관련 |
| `phone case` | 41 | 케이스 | 관련 |
| `mask` | 490 | 마스크 | 관련 |
| `battery` | 39 | 보조배터리 | 관련 |
| `kitchen` | 1,209 | 키친타월 | 관련 |
| `pet` | 1,428 | 펫 의류 | 관련 |
| `cleaning` | 2 | 렌즈 클리너 | 약함 |
| `airtight container` | 0 | — | 없음 |
| `タオル`·`ハンカチ`·`マスク` (ja) | 0 | — | 없음 |
| `毛巾`·`口罩` (zh) | 3 / 12 | 무관 상품 | 오탐 |
| `笔记本` (zh) | 0 | — | 없음 |
| `khăn` (vi) | 0 | — | 없음 |
| `ผ้าเช็ดตัว` (th) | 0 | — | 없음 |
| `полотенце` (ru) | 0 | — | 없음 |
| `алчуур` (mn) | 0 | — | 없음 |

**성질**: 이 영어 매칭은 우리가 설계한 것이 아니라 벤더 검색엔진의 부수 동작이다. 상품 doc의 `keywdCn`·`relationKeyword`는 순수 한국어이므로(실측), 영어는 엔진 내부 사전에서 온 것이다. **문서화된 계약이 없고, 다어절 구문에서 붕괴하며, 12개 로케일 중 실질적으로 `en` 하나만 덮는다.**

**Bible에 미치는 영향**: INDEX §6 Language 2의 "A non-Korean query cannot hit a Korean catalog"는 **영어에 대해서는 너무 강한 진술**이다. 이 관측은 escalation 대상이며, 앱이 이 동작에 의존할지 여부는 별도 결정이다(의존하면 벤더가 사전을 바꿀 때 조용히 깨진다).

### 2.3 매장 상세 필드 실측 (2026-11-29, D5 조사)

owner가 준 필드 명세는 **"추측 및 분석"**이라고 스스로 표시했으므로 그대로 기록하지 않고 라이브로 대조했다. 결론: **명세는 검색 엔드포인트에 대해서는 맞고, 상세 엔드포인트에 대해서는 틀리다.**

`POST /ms/msg/selStr` (매장 검색) — 실측 응답 필드(강남 매봉역점 `10803`):
`strCd, strNm, strZip, strAddr, strDtlAddr, strTno(1522-4400), parkYn, phstkYn(Y), usimYn, ovrseaUsimYn, hbrdUsimYn, opngTime(10:00), clsngTime(22:00), pkupYn, pntAcmYn, pntUseYn, elecRctwYn, strLitd, strLttd, km, useYn, directYn, nocashYn, hldyDt(빈 값), sccardYn, sccashYn, elvtYn, entrRampYn, taxfYn, hflpYn, bsnSspYn, renewalStDt, renewalEdDt`

`GET /dl/dla-api/selStrInfo?strCd=` (매장 상세) — 실측 응답 필드(강남역점 `11199`):
`strCd, strNm, strZip, strAddr, strDtlAddr, onlStrYn, opngTime(1000), clsngTime(2200), opngDt, clsngDt, strLgctCntrCd, strLitd, strLttd, strHldyDt(null), strHldyDtList([]), closeStrYn(N), todayHldyYn(N), availQty(30), pkupYn(N), renewalStDt, renewalEdDt, bsnSspYn, pkupStTm, pkupEdTm`

**차이(중요)**:
- 상세에는 **전화번호(`strTno`)와 `phstkYn`이 없다.** 검색에만 있다.
- 휴무는 상세에서 `hldyDt`가 아니라 **`strHldyDt` + `strHldyDtList` + `todayHldyYn` + `closeStrYn`**으로 표현된다.
- 영업시간 표기가 다르다(검색 `"10:00"`, 상세 `"1000"`).
- 표본 2곳(로드숍)은 휴무 데이터가 비어 있다 — owner 설명(마트 입점 매장만 제공)과 일치한다.

**Group B 판정**: 로드숍에서 "오늘 휴무인가"를 답할 수단이 없다(`hldyDt` 빈 값, `todayHldyYn=N`). 마트 입점 매장에서 `todayHldyYn`/`strHldyDtList`가 실제로 채워지는지는 **표본 0건이라 미확인** — withheld 유지가 맞다. 확인에는 마트 입점 지점 1곳의 `strCd`가 필요하다.

## 3. 제안 범위 (두 표면, 그 외 없음)

**(a) Flow 1 회복 경로 — 외국인 입력 경로**
no-match 상태에서 "카테고리로 찾기"를 제시하고, 선택한 카테고리의 **이 매장 재고가 있는** 상품만 보여준다. 새 벤더 호출은 없다: `SearchGoods(exhCtgrNo)` 1회 + 기존 `selStrPkupStck` 배치.

**(b) Flow 3 Group A — 카테고리 대안**
매칭된 상품의 카테고리를 기준으로 같은 매장 재고 상품 3행. 기존 Group A(키워드 재검색)와의 관계는 §4에서 결정한다.

**명시적 비범위**: 추천 API, AI 해석, 온라인 구매 유도, 홈 화면 카테고리 탐색 콘텐츠, 정렬·필터 도구(P5 "한 화면 한 결정" 위반).

## 4. 옵션 (택일, 조합 가능)

| # | 옵션 | 내용 | 장점 | 위험 |
|---|---|---|---|---|
| A | Group A 정의 교체 | "유사 = 같은 카테고리" | 대안 품질이 키워드 재검색보다 예측 가능. 외국인에게도 작동 | C6(리터럴 유사도 품질)이 검증 전 폐기됨. 대분류 1,682건처럼 과도하게 넓은 그룹이 생길 수 있음 |
| B | Group A에 카테고리 그룹 추가 | 키워드 그룹 + 카테고리 그룹 | 기존 계약 보존, 실패 시 폴백 명확 | 그룹이 3개가 되면 Interface·예산·3행 상한 재설계 필요 |
| C | 회복 경로에만 도입 | Flow 1 no-match + 외국인 한정 | 가장 작은 변경. Anti-goal 2와 충돌 없음 | 대안 품질 개선 효과는 없음 |
| D | 도입 안 함 | 현상 유지 | 변경 0 | 외국인 입력 단절이 그대로 남는다(D068 미이행) |

**권고**: **C를 먼저, 그다음 A를 측정 결과로 결정.** C는 새 그룹·새 카피를 최소로 요구하고 Anti-goal 2와 충돌하지 않는다. A는 §7의 측정 없이는 어느 레벨이 옳은지 알 수 없으므로 C의 데이터로 판단한다. B는 그룹이 3개가 되는 순간 Interface 재설계가 필요해 후순위.

**§7 측정 후 권고 갱신(2026-11-30)**: C는 그대로 1순위지만, A의 전제(**"같은 카테고리 = 예측 가능한 대안"**)는 **레벨을 노드 크기에 맞추지 않으면 성립하지 않는다** — L1 `뷰티/위생`(5,087)은 첫 30건에서 3건만 후보였다. 반대로 L2 `수납정리함`은 20건 중 14건이 재고였다. 즉 A로 갈 경우 "어느 레벨인가"가 아니라 **"노드가 작을 때 어떻게 3행을 채우는가"**가 실제 문제다. 이 결정은 데이터가 아니라 Bible 소관이므로 여기서 확정하지 않는다.

## 5. Bible과의 긴장 (정직하게 기록)

1. **"They are not browsing. They are confirming."** (INDEX §1) — 카테고리 목록은 본질적으로 탐색 표면이다. 완화 조건: 카테고리 진입을 **no-match·회복 지점에만** 두고, 홈/첫 화면에는 절대 두지 않는다. 이 조건이 Interface 문서에 문장으로 박히지 않으면 이 RFC는 Anti-goal 2 위반이다.
2. **Anti-goal 2** "Never lengthen the in-store journey with recommendations" — 카테고리 선택은 클릭 1회를 추가한다. 정당화는 "그 1회가 없으면 외국인은 0% 성공, 있으면 성공 가능"이라는 비대칭이다. 이 비대칭은 측정으로 뒷받침되어야 한다(§7-3).
3. **P5 "한 화면 한 결정"** — 카테고리 목록은 "내 물건인가" 결정을 "어느 분류인가" 결정으로 치환한다. 목록은 1레벨로 시작하고 하위 레벨은 사용자가 명시적으로 내려갈 때만.
4. **D069** — 카테고리명 번역은 매치 토큰이 아니므로 허용 여지가 있으나, **허용된다는 결정은 아직 없다**. §6-D2가 이 결정의 입력이다.

## 6. owner 조사 요청 (상태: 5건 전건 회신 완료)

각 항목은 **"가능/불가능/미정"만 확인해도 착수 가능**한 것과, **산출물 자체가 필요한 것**으로 나뉜다. 예측하지 않고 사실만 받는다.

**D1 — 전체 카테고리 트리 · 회신 완료(2026-11-27) → 결론: 재사용 불가**
회신은 `/ds/ctgr` 전시 메뉴(`CTGR_00001` 하위 15개)였다. 상품 분류와 코드가 일치하지 않아(§2.1) **이 RFC의 데이터 소스로 쓰지 않는다.** 초기 요청("다이소몰 카테고리 트리")이 모호했다 — 상품 분류는 상품 doc의 `exhLargeCtgrNo` 계열과 검색 facet이 정본이며, **facet에서 전량(15/138/747) 추출해 파일로 보존했다.** 추가 조사 불필요.

**D2 — 공식 다국어 카테고리 표기 · 회신 완료: 없음**
공식 다국어 라벨은 존재하지 않는다 → 라벨은 **앱 소유 번역**이 된다. 이것은 D069의 확장 규칙(SW: 매치 토큰이 아닌 분류 라벨의 번역 소유)을 요구하므로 Bible 결정 사항이다. 설계상 함의:
- 라벨은 사용자가 **고르는** 값이므로 번역해도 안전하고, 결과 화면의 상품명·카테고리명은 계속 한국어 원문 + 주석(D069).
- 캠페인 노드(`국민득템` 등)는 번역 대상에서 제외 — 의미 번역이 불가능한 고유 캠페인명이다.
- 번역 대상 규모는 1레벨 15개에서 시작할 수 있다(2·3레벨은 진입 시점에만).

**D3 — 매장 분류(D코드) 체계의 정체 · 회신 완료: 매장과 다름**
`FindStoreGoods`의 D코드 분류는 실제 매장과 다르고, **매장 내 위치의 정본은 우리가 이미 쓰는 위치 데이터(층·존)**라는 것이 owner 확인이다. 따라서 이 RFC는 D코드를 쓰지 않고, 물리적 안내는 Flow 2의 층·존을 그대로 신뢰한다. 카테고리는 "무엇을 찾을지"를 좁히는 입력이고, "어디 있는지"는 Flow 2가 답한다 — 두 축이 분리되어 충돌하지 않는다.

**D4 — 다국어 상품명/검색어 별칭 제공 가능성 · 회신 완료(2026-11-29): 불가**
외국어 서비스가 전혀 없고 검색어 별칭도 없다. 다만 **영어 입력은 벤더 엔진에서 부분적으로 통과한다**(§2.2 실측: `socks` 466, `towel` 439, `umbrella` 81 … ja/zh/vi/th/ru/mn은 0 또는 오탐). owner가 제시한 우회 — "메인 서치로 상품을 받아 상품코드/상품명 몇 개를 파싱해 선택 매장 재고를 보여준다" — 는 **이미 Flow 1의 파이프라인 그대로**이며 새 데이터가 필요 없다. 따라서:
- `en`: 키워드 경로가 오늘도부분 작동한다(계약 아님, 벤더 부수 동작).
- 나머지 11개 로케일: 키워드 경로가 없다 → **카테고리 경로가 유일**하다.
- 이 발견은 INDEX §6 Language 2의 "non-Korean query cannot hit" 진술을 영어에 대해 약화하므로 escalation 항목이다.

**D5 — 매장 휴일·영업시간 데이터 · 회신 완료(2026-11-29): 일부 존재, Group B는 계속 withheld**
필드 실측은 §2.3. 휴무 데이터는 마트 입점 매장에만 있는 구조로 보이며 로드숍 표본 2곳은 비어 있었다. **미확인 1건**: 마트 입점 지점의 `todayHldyYn`/`strHldyDtList`가 실제로 채워지는지 — 지점 1곳의 `strCd`만 있으면 5분 안에 확인된다. 그때까지 Group B는 withheld 유지.

## 7. 측정 결과 (2026-11-30, 읽기 전용, 매장 `11199` 강남역점)

재현: `scripts/measure-category-coverage.mjs` (프록시 VM에서 실행, `PRE_AUTH_ENC_KEY` 필요). 카테고리 1회 조회(`SearchGoods(exhCtgrNo)`, 30건) → 매장 필터(`isStoreCarryableBaseDoc`) → 남은 상품만 `selStrPkupStck` 1배치. 6개 프로브, 총 6검색 + 6배치.

| 프로브 | 노드 전체 | 반환 | 매장 판매가능 | 재고 있음 | 지연(검색/재고/합) |
|---|---|---|---|---|---|
| L1 수납/정리 `CTGR_00016` | 1,682 | 30 | 17 | **11** | 669 / 146 / 829 ms |
| L1 식품 `CTGR_00022` | 1,606 | 30 | 6 | **5** | 146 / 160 / 311 ms |
| L1 뷰티/위생 `CTGR_01050` | 5,087 | 30 | 3 | **3** | 180 / 149 / 338 ms |
| L2 수납정리함 `CTGR_00074` | 587 | 30 | 20 | **14** | 142 / 147 / 294 ms |
| L3 부직포정리함 `CTGR_00493` | 60 | 30 | 13 | **4** | 140 / 150 / 294 ms |
| 존재하지 않는 코드 `CTGR_99999` | — | 0 | 0 | 0 | 132 / 125 / 257 ms |

**1. 매장 커버리지 — 레벨마다 성질이 다르다.**

- **L2가 근거 있는 최적점이다.** `수납정리함`은 노드 587건 중 **첫 30건에서 20건이 이 매장 판매가능, 14건이 재고 있음** — 3행을 채우고도 여유가 있다.
- **L1은 노드 크기에 따라 갈린다.** `수납/정리`(1,682)는 17→11로 충분하지만, `뷰티/위생`(5,087)은 30건 중 3건만 판매가능하고 그 3건이 전부 재고였다. 5,087건짜리 노드의 첫 페이지는 그 카테고리를 대표하지 않는다 — 큰 L1은 첫 페이지가 특정 하위 브랜드/시즌에 몰린다.
- **L3는 얇다.** `부직포정리함`(60)은 13건 판매가능이지만 재고는 **4건** — 3행이 겨우 찬다. 노드가 더 작으면 3행을 못 채운다.

→ 레벨은 "L2 고정"이 아니라 **노드 크기 조건**으로 다뤄야 한다(§4 A의 전제 판정). 후보가 적은 노드에서 3행을 보장하려면 페이지를 넘겨야 하고, 그건 별도 결정이다.

**2. 지연 예산 — 충분히 들어온다. 단 콜드 스타트가 있다.**

- 워밍 후 검색 140–180ms, 재고 배치 147–160ms, **합계 257–338ms**.
- 첫 호출(콜드)만 검색 669ms → 합계 829ms. 여전히 Flow 3 예산 **2s** 안이며 여유는 약 1.2s.
- 6개 프로브 전부 1s 미만. 별도 캐시·스트리밍 장치 없이 기존 예산을 만족한다. 단 이 수치는 **프록시 VM에서 벤더까지의 지연**이며, 사용자 단말→프록시 왕복은 포함되지 않는다.

**3. 다중 소속(`A||B`) — 실재하고, 이미 처리된다.**

표본 30건 중 다중 경로 문서가 8/30, 12/30, 12/30, 0/30, 8/30이었다. Flow 3의 기존 규칙(**`pdNo`로만 dedupe, 재정렬 없음**)이 그대로 유효하다 — 중복 제거 후 판매가능 집합이 만들어졌고 재고 배치에 중복 `pdNo`가 나가지 않았다. 새 규칙 불필요.

**4. 없는 코드는 오류가 아니라 빈 결과다.**

`CTGR_99999` → `totalSize` 없음, 문서 0건, HTTP 오류 없음, 257ms. **오래된/틀린 코드가 조용히 "결과 없음"으로 보인다** — 카테고리 코드를 앱에 상수로 박으면 벤더 개편 시 조용히 빈 화면이 된다. 코드는 조회 시점에 트리에서 받아 쓰는 쪽이 안전하고, 빈 결과는 empty 상태로 처리해야 한다(오류 아님).

**측정의 한계 (그대로 남긴다)**

- **매장 1곳·시점 1회·각 노드의 첫 30건만.** 노드 전량 커버리지는 측정하지 않았다 — `뷰티/위생` 5,087건은 170페이지, `수납/정리` 1,682건은 57페이지가 필요해 벤더 부하가 크다.
- 따라서 위 표는 "이 매장에 카테고리 상품이 몇 개 있는가"의 하한이지 전량이 아니다.
- 재고는 `selStrPkupStck`가 답하는 값 그대로이며, 매장 진열 위치와는 무관하다(§2.1, D3).

## 8. 다음 단계

1. (지금) 이 RFC 등록 — `open-questions.md` §B57. **구현 없음.** ✅
2. (owner) §6 조사 — D1~D5 전건 회신 완료. D5의 마트 입점 지점 1곳만 추가 표본 필요.
3. (앱) §7 측정 4종 — **완료(2026-11-30)**, 결과는 §7 표. 매장 1곳·첫 30건 한계 명시. ✅
4. (Bible 세션) 옵션 결정 + Interface 카피·상태 확정. 여기서 결정할 것: ① C/A 선택, ② A로 갈 경우 노드가 작을 때의 3행 처리, ③ 카테고리 라벨 번역 소유 규칙(D069 확장), ④ 카테고리 진입점을 no-match에만 두는 조건의 문서화.
5. (앱) 결정된 최소 조각 구현 → 게이트 → 배포.

---

*이 문서는 앱 저장소의 RFC 초안이며, Bible의 어떤 결정도 대신하지 않는다.*
