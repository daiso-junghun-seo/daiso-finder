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
- Which taxonomy do shoppers actually see in the store: the online
  exhibition tree (CTGR_*) or the store-goods tree (D/D8/D801/...,
  returned by /ssn/search/FindStoreGoods)? UNKNOWN.
- Is a full, authoritative category tree available (all levels, codes
  + Korean names)? Current knowledge is fragmentary (facet ids only).
- Are official non-Korean category labels published anywhere? If yes,
  they are the label source; if no, app-owned translations need a rule
  (a D069-style decision for taxonomy labels).
- Which level (large / middle / small) is "the category" for
  alternatives? No data yet — candidate counts are 1,682 / 587 / 60 for
  one sample path.
- Category membership is not exclusive: some documents carry multiple
  paths separated by "||". Effect on dedupe and 3-row selection UNKNOWN.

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

## 5. Bible과의 긴장 (정직하게 기록)

1. **"They are not browsing. They are confirming."** (INDEX §1) — 카테고리 목록은 본질적으로 탐색 표면이다. 완화 조건: 카테고리 진입을 **no-match·회복 지점에만** 두고, 홈/첫 화면에는 절대 두지 않는다. 이 조건이 Interface 문서에 문장으로 박히지 않으면 이 RFC는 Anti-goal 2 위반이다.
2. **Anti-goal 2** "Never lengthen the in-store journey with recommendations" — 카테고리 선택은 클릭 1회를 추가한다. 정당화는 "그 1회가 없으면 외국인은 0% 성공, 있으면 성공 가능"이라는 비대칭이다. 이 비대칭은 측정으로 뒷받침되어야 한다(§7-3).
3. **P5 "한 화면 한 결정"** — 카테고리 목록은 "내 물건인가" 결정을 "어느 분류인가" 결정으로 치환한다. 목록은 1레벨로 시작하고 하위 레벨은 사용자가 명시적으로 내려갈 때만.
4. **D069** — 카테고리명 번역은 매치 토큰이 아니므로 허용 여지가 있으나, **허용된다는 결정은 아직 없다**. §6-D2가 이 결정의 입력이다.

## 6. owner 조사 요청 (이게 없으면 다음 단계가 막힌다)

각 항목은 **"가능/불가능/미정"만 확인해도 착수 가능**한 것과, **산출물 자체가 필요한 것**으로 나뉜다. 예측하지 않고 사실만 받는다.

**D1 — 전체 카테고리 트리 (산출물 필요)**
다이소몰 카테고리 1·2·3레벨의 **코드 + 한국어명 전체**. 지금 확보된 것은 facet 조각과 표본 경로뿐이다.
가져오는 방법(어느 것이든): 카테고리 메뉴가 그려지는 화면의 네트워크 응답 JSON, 또는 카테고리 페이지를 끝까지 펼친 스크린샷 묶음, 또는 크롤링한 목록.
필요한 이유: 목록 UI 구성, 라벨 번역 대상 확정, 레벨별 규모 파악.

**D2 — 공식 다국어 카테고리 표기 존재 여부 (사실 확인)**
다이소몰/다이소 글로벌 사이트·앱·매장 POP에 영어 등 비한국어 카테고리명이 **있는지**. 있으면 캡처, 없으면 "없음"이라고 알려주면 된다.
필요한 이유: 있으면 우리가 번역을 만들지 않는다(권위 있는 라벨). 없으면 앱 소유 번역이 되고, 그것은 새 규칙(D069 확장)이므로 Bible 결정이 필요하다.

**D3 — 매장 분류(D코드) 체계의 정체 (사실 확인 + 사진)**
`FindStoreGoods`가 `D>D8>D801>화장품/…`라는 별도 분류를 쓴다. 이 체계가 ①매장 진열/운영 분류인지, ②매장 사인에 실제로 보이는지, ③다이소몰 어느 화면에 노출되는지.
가져오는 방법: 매장 진열 사인/카테고리 안내 사진 1~2장, 그리고 그 분류가 보이는 화면 캡처.
필요한 이유: **사용자에게 보여줄 분류가 온라인 전시(CTGR)인지 매장(D)인지**가 여기서 갈린다. 잘못 고르면 외국인에게 매장에 없는 분류명을 보여주게 된다.

**D4 — 다국어 상품명/검색어 별칭 데이터 제공 가능성 (사실 확인)**
데이터 오너가 "한국어 상품명 ↔ 영어(또는 타 언어) 별칭"을 제공할 수 있는지. 가능/불가능/미정.
필요한 이유: D068 입력측 단절의 근본 해결. 불가능하다면 카테고리가 **유일한** 비한국어 입력 경로가 되고, 이 RFC의 우선순위가 올라간다.

**D5 — 매장 휴일·영업시간 데이터 (사실 확인)**
Flow 3 Group B가 `hldyDt` 부재로 withheld 상태다. 그 데이터를 얻을 수 있는지.
필요한 이유: 외국인에게 Group B(근처 매장)는 직원 대신 쓸 수 있는 유일한 Plan B다. 이건 이 RFC와 별개 트랙이지만 같은 owner 조사로 묶는다.

## 7. 내가 수행할 측정 (owner 조사와 별개, 승인 후)

측정 없이 A/B/C를 고르지 않는다. 전부 읽기 전용.

1. **매장 커버리지** — 한 매장에서 카테고리(대/중/소) 조회 → `selStrPkupStck` 배치로 그 매장 재고 보유 비율. 카테고리별로 "이 매장에 실제로 있는 상품 수"가 얼마인지.
2. **지연 예산** — `SearchGoods(exhCtgrNo)` + 배치 + 위치 호출의 실측. 기존 예산(Flow 3 = 2s) 안에 들어오는지.
3. **레벨 판정** — 1의 결과로 대/중/소 중 어느 레벨이 "3행 확인"에 맞는지. 후보 수와 실제 재고 보유 수를 함께 본다.
4. **다중 소속 처리** — `A||B` doc이 중복 노출되는지, dedupe 규칙이 필요한지.

## 8. 다음 단계

1. (지금) 이 RFC 등록 — `open-questions.md` §B57. **구현 없음.**
2. (owner) §6 D1~D5 조사 결과 도착.
3. (앱) §7 측정 4종 수행, 숫자로 보고.
4. (Bible 세션) 옵션 결정 + Interface 카피·상태 확정.
5. (앱) 결정된 최소 조각 구현 → 게이트 → 배포.

---

*이 문서는 앱 저장소의 RFC 초안이며, Bible의 어떤 결정도 대신하지 않는다.*
