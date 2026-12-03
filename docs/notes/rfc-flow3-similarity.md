# RFC (Draft) — Flow 3 "비슷한 상품"의 근거: 리터럴 재검색 vs 벤더 연관상품 모듈

> **문서 상태**: APP-SIDE DRAFT. Product Bible(`../../../product-bible`)은 **read-only SSOT**이며 이 문서는
> Bible의 어떤 파일도 수정하지 않는다. Bible의 RFC 포맷(`08_Operations/context.md` §3 RFC Process,
> `08_Operations/examples.md` Good Example 1)을 미러링해 owner가 Bible 세션에 그대로 옮길 수 있게 썼다.
>
> **출처**: owner 제보(2026-12-02) — 상품 상세의 `POST /ds/recommend/dtlwith` 호출 캡처. 같은 날 읽기 전용
> 17요청으로 실측했고 원장은 [`store-api-observations.md`](store-api-observations.md) §"`/ds/recommend/dtlwith`
> 라이브 프로브", 앱 기록은 [`open-questions.md`](open-questions.md) `B57-15`다.
>
> **왜 앱이 결정할 수 없나** (`CLAUDE.md` §3): 이 제안은 데이터 계약·매핑·구현이 아니라 **Flow 3이
> "비슷하다"고 판정하는 근거 자체**를 바꾼다. Bible `Engineering/alternative-discovery.md` §9는 그 근거를
> 문장으로 못박아 두었으므로, 바꾸려면 D-번호급 결정이 필요하다. 앱은 여기서 정하지 않는다.

---

## RFC 템플릿 (Bible 포맷 미러 — `08_Operations/examples.md` Good Example 1 형식)

```
RFC-DRAFT: Flow 3 Group A — similarity basis (literal re-search vs vendor related-products module)

Proposed Change:
Decide whether Flow 3 Group A ("similar items at THIS store") may rank by the vendor's own
product -> related-products relation (`/ds/recommend/dtlwith`, keyed by pdNo), instead of — or in
addition to — the current literal keyword re-search (SearchGoods, vendor match order).

Evidence:
- Owner-proposed (2026-12-02) from a captured vendor call. Read-only measurement, same day,
  17 requests: docs/notes/store-api-observations.md.
- The endpoint is deterministic and product-keyed: repeating the body, replacing bluxId,
  REMOVING bluxId, replacing/removing exhCmptmtId all returned the same 45 pdNos in the same
  order; offset is ignored; a different pdNo returns a disjoint list (0/45 overlap).
  No collaborative-filtering signal appeared in the payload (rcmdBase/rcmdPrsCn null,
  oftenBuyCnt 0). Warm latency 52-89 ms, cold 201 ms.
- It returns 44-45 rows from the anchor's OWN L2 category, anchor excluded, and it is NOT what
  the app's existing category path returns: overlap with SearchGoods(exhCtgrNo=that L2, 30 docs)
  was 0/30 and 2/30 on two anchors.
- NOT measured: any field validation (no shopper has used either ranking in a store), the vendor's
  ordering basis (not present in the payload), vendor ToS/robots for this endpoint, and the
  empty/near-miss rate of the CURRENT ranking (telemetry for that started 2026-12-02 and holds
  no accumulated numbers yet — open-questions.md B57-14).

Impacted Documents (if approved; exact scope depends on the option chosen — see §4):
- Engineering/alternative-discovery.md — §4 (query matrix: "similarity is the literal re-search"),
  §9 (dependency clause: "no recommendation service appears among this flow's dependencies"),
  §10 (the only orderings are vendor match order; monitoring), §12 Decision Log
- Experience/alternative-discovery.md — §4 Group A framing ("instead of this one" vs "this kind of
  thing"), §8, and the AI-guard paragraph ("no 'you may prefer this'" — whether a vendor module is
  the same class as a model WE run is the crux, not a detail)
- Interface/alternative-discovery.md — the rows surface copy, if the framing word changes
- Engineering/data-contract.md — a new observed endpoint (currently Evidence Level 2 on two anchors)

Proposed Revision:
None drafted. This RFC frames a DECISION among options (§4); writing the replacement sentence
before the decision would presuppose it.

Review Period / Process: 08_Operations/context.md §3 — Team Mode (7-14 day review) vs Solo Mode
(Decision Log + 48h cooling-off). This app repo cannot determine which applies; left to the Bible.

Reviewers: owner (junghun.seo) — sole Bible author of record for this product's Decision Log entries.
```

---

## 1. Summary

Flow 3 Group A("이 매장의 비슷한 상품")는 유사도 계산을 하지 않는다. 서버는 입력 용어로 **다이소몰 검색을
한 번 더 돌리고**(`SearchGoods`, 1페이지 30건) **벤더 매치 순서를 그대로** 쓴 뒤, 매장 재고가 있는 상위
3건만 보여준다(`functions/api/alternatives.ts`). "비슷하다"의 근거는 두 가지뿐이다 — **벤더가 그 검색어로
30건 안에 넣어줬는가**, 그리고 **이 매장에 재고가 있는가**.

owner가 상품 상세에서 제보한 `dtlwith`는 그 자리에 놓을 수 있는 **다른 종류의 근거**다. 검색어가 아니라
**상품 신원(pdNo)** 하나로, 같은 L2 카테고리 안의 44–45건을 고정된 순서로 돌려준다. 실측상 개인화도
협업필터링도 아니었다(§2). 즉 이 RFC가 묻는 것은 "성능"이 아니라 **어느 쪽을 "비슷함"의 정의로 삼을
것인가**다.

충돌 지점은 명확하다. Bible §9는 *"No similarity model, no embedding ranking, **no recommendation
service** appears among this flow's dependencies. Similarity is the literal re-search of §4"* 라고 적었다.
이 엔드포인트는 이름도 용도도 `/ds/recommend/` 계열이다. **데이터가 쓸 만한 것과 그 데이터를 의존성으로
들이는 것이 허용되는 것은 별개 문제**이고, 후자는 Bible만 답할 수 있다.

## 2. Evidence

### (a) 지금 앱이 하는 일 — 관측된 사실

| 항목 | 값 | 근거 |
|---|---|---|
| 용어 | 타이핑 검색이면 그 키워드, 스캔·후보·Flow 1 성공·Flow 2면 **상품명** | `alternative-entry.ts:89` |
| 조회 | `SearchGoods(keyword, 30)` 1페이지, 자동 페이지 넘김 없음 | `functions/api/alternatives.ts` |
| 정렬 | **벤더 매치 순서 그대로** — 앱은 재정렬하지 않는다 | 〃 |
| 유사도 점수 | **없음.** 앱은 "비슷하다"를 계산하지 않는다(D061/D069/D4) | 〃 |
| 매장 필터 | 온라인 전용(`onlyOnlYn=Y`)·`MASTER_PD_NO` 문서 제외 → `selStrPkupStck` 재고 > 0 | 〃 |
| 표시 | 상위 3건. 위치 없는 행은 빼고 4번째로 채우지 않음 | 〃 |
| 소요 | 웜 0.50 s / 콜드 1.94 s (2 s 클라이언트 예산, 백스톱 없음) | `gcp-e2-micro.md` §12.1 |

### (b) `dtlwith`가 주는 것 — 2026-12-02 실측

| 실험 | 결과 |
|---|---|
| 같은 본문 2회 | 45건 **순서까지 동일** |
| `bluxId` 교체 / **삭제** | 동일 (45/45) |
| `exhCmptmtId` 교체 / 삭제 | 동일 (45/45) |
| `offset: 45` | **무시** — 첫 페이지와 같은 45건 |
| 다른 `pdNo` | 완전히 다른 목록 (겹침 **0/45**) |

- **인증 불필요**(쿠키·Bearer 없이 200). 응답은 `{"message":null,"data":[…]}`.
- 앵커와 **같은 L2** 44–45건, 앵커 제외. 표본 2개 모두 L1 종류 1개·L2 종류 1개.
- **정렬 근거가 페이로드에 없다**: `rcmdBase`·`rcmdPrsCn` `null`, `oftenBuyCnt` 전부 `0`, `sortOrdr`는
  1..N 순번, 리뷰수 단조 아님(1762, 803, 59, **2679**…).
- 웜 **52–89 ms**, 콜드 **201 ms** → 2 s 예산에 여유가 크다.
- 행에 `exhLCtgrNo/exhMCtgrNo/exhSCtgrNo`·`onlyOnlYn`·`pdPrc`·`pdImgUrl` 있음. **매장 재고 필드는 없고
  `MASTER_PD_NO`도 없다** → 매장 판정은 기존 `selStrPkupStck`가 계속 필요하다.

### (c) 우리 카테고리 경로와 **다른** 목록이다

같은 L2로 `SearchGoods?exhCtgrNo=…&cntPerPage=30`과 대조:

| 앵커 | dtlwith | 카테고리 검색 30 | 교집합 | dtlwith에만 |
|---|---|---|---|---|
| 밀폐용기 `1031166` | 44 | 30 | **0** | 44 |
| 마스크팩 `1075034` | 45 | 30 | **2** | 43 |

→ "이미 카테고리 경로가 있으니 중복"이라는 반론은 **성립하지 않는다**. 별개 랭킹이다.

### (d) 측정하지 않은 것 (추정 금지)

- **필드 검증 0건.** 어느 랭킹이 쇼퍼에게 나은지 아무도 매장에서 본 적이 없다.
- **현재 랭킹의 빈도** — 2026-12-02부터 계측을 시작했고 누적이 없다(`B57-14`).
- **정렬 근거** — 벤더가 무엇으로 1번을 정하는지 페이로드로 확인 불가.
- **ToS/robots** — 이 엔드포인트를 서버 의존성으로 삼는 것이 허용되는지 미확인(기존
  `gpu01-node-proxy.md`의 ToS 항목과 같은 성격의 미결).
- 표본 **2개 앵커, 하루**. L2 폭·페이지 상한·실패 형태는 미확인.

## 3. Relation to existing canon

**(a) §4가 근거를 문장으로 고정했다.** *"Similarity is the literal re-search of §4"* — Flow 3의 "비슷함"은
앱이 발명하는 점수가 아니라 **같은 말로 다시 찾은 결과**라는 뜻이다. `dtlwith`는 이 문장을 바꾼다.

**(b) §9가 의존성을 금지한다.** *"No similarity model, no embedding ranking, no recommendation service
appears among this flow's dependencies."* 이 조항의 취지는 두 가지로 읽힌다 — ① 우리가 **모델을 돌리지
않는다**(05_AI 프로세스 밖의 의미 판단 금지), ② **강조를 제조하지 않는다**(A6; Anti-goal 2). 벤더 모듈은
①에는 해당하지 않을 수 있지만(우리가 학습·추론하지 않는다), ②에는 **정면으로 걸린다** — 정렬 기준이
공개되지 않은 목록은 "왜 이게 1번인가"를 우리가 설명할 수 없다. **이 두 읽기 중 어느 쪽이 조항의 본의인지가
이 RFC의 핵심 질문**이며, 앱이 정할 수 없다.

**(c) §10이 정렬을 못박았다.** *"the only orderings are the vendor's match order (Group A) and, for
Group B, open stores before closed-today stores…"* — 채택하면 "match order"가 "relation order"로 바뀐다.

**(d) Experience §218이 같은 경계를 한 번 더 그었다.** *"a future contributor does not add semantic
similarity, an embedding-ranked 'you may prefer this,' or any recommendation model without a documented
human need, a human override, and a complete non-AI fallback (05_AI)."* — 즉 문이 닫힌 게 아니라
**05_AI 프로세스를 통과하면 열린다**는 뜻으로도 읽힌다.

**(e) D076/D078과의 관계.** 두 결정은 "무엇을 보여주는가"(Group A/B, 엔트리 매트릭스, 3행 상한)를
비준했다. 이 RFC는 **그 안의 순위 근거**를 바꾸므로 D076의 재비준이 필요한지, 아니면 §4 문장 수정으로
충분한지도 함께 판단이 필요하다.

## 4. Options

**O0 — 아무것도 바꾸지 않는다.**
- 변경: 없음. §4·§9·§10 그대로.
- 비용: 0. 되돌릴 것도 없음.
- 대가: 상품 신원이 있는 경로(스캔·Flow 1 성공·Flow 2)에서 "같은 종류인데 검색어로는 안 잡히는 상품"은
  계속 안 보인다. 실측상 그 목록은 우리 카테고리 경로와 **겹치지 않는다**(§2c).

**O1 — `pdNo`가 있을 때만 Group A를 `dtlwith`로, 키워드 재검색은 유지·폴백.**
- 모양: 스캔·후보 선택·Flow 1 성공·Flow 2 → `dtlwith(pdNo)`; 타이핑 키워드 진입 → 지금처럼
  `SearchGoods`. `dtlwith`가 실패하거나 0건이면 키워드 재검색으로 폴백.
- 변경: §4(두 근거 규칙), §9(의존성 예외 문장), §10(정렬), §12(D-행). Experience §4 프레이밍.
- 비용: 작다 — 이미 있는 매장 필터(`selStrPkupStck`)·3행 상한·6상태를 그대로 쓴다. 새 저장소·새 표면 없음.
- 대가: **화면 문장이 바뀐다.** 지금은 "이 상품 **대신**"이고, 이 목록은 "이 **종류** 중에서"다. 같은 L2
  45건에서 3건을 고르므로 "대신"이라고 말하면 과장이 된다.

**O2 — 카테고리 사다리(키워드 0건 → `ctgrNo` 폴백)만 한다.**
- 모양: `dtlwith` 없이, 이미 배포된 카테고리 경로를 0건일 때 자동으로 잇는다.
- 변경: §4 파이프라인 문장 1개. §9는 건드리지 않는다 — 카테고리는 이미 캐논이다.
- 비용: 가장 작다. **단, 외국인 영어 0건 문제에만 듣고, 상품 신원 경로의 품질은 그대로다.**
- 대가: 폴백이 발동한 화면도 "왜 이게 나왔는지"가 키워드가 아니라 카테고리다 → 문장 조정 필요.
- 전제: **계측 숫자**(§2d). 0건이 드물면 넣을 이유가 없다.

**O3 — `dtlwith`를 Group A의 기본으로, 키워드는 보조.**
- 모양: O1에서 순서를 뒤집은 것. 상품 신원이 없으면 카테고리로 유추, 그것도 안 되면 키워드.
- 변경: O1 + 카테고리 경로까지 기본값이 되어 §4 재작성 폭이 커진다.
- 비용: 큼. 대가: "이 상품 대신"이라는 Flow 3의 정서적 전제(부정적 답을 받은 직후)와 가장 멀어진다.

**O4 — 지금은 결정하지 않고, 계측·표본을 먼저 늘린다.**
- 변경: 없음(= O0의 운영판). `B57-14` 계측이 쌓이는 동안 앵커 표본을 늘려 L2 폭·실패 형태를 본다.
- 대가: 결정이 늦어진다. 대신 **근거 없이 계약을 바꾸지 않는다.**

## 5. Open sub-questions

- **정렬 근거의 투명성.** A6·Anti-goal 2는 "설명 가능한 강조"를 요구한다. 정렬 기준이 공개되지 않은
  목록을 "대신 찾은 상품"으로 제시하는 것이 허용되는가? (우리 앱은 여전히 재정렬하지 않는다 — 금지는
  유지된다.)
- **L2 폭.** 표본 2개는 모두 L2 하나에 44–45건이 있었다. L2가 매우 좁거나 매우 넓은 앵커에서 3행이
  여전히 의미 있는가? **표본 2개로는 답할 수 없다.**
- **매장 취급 정합.** 마스크팩 표본은 **9/45가 온라인 전용**이었다. 매장 필터를 통과한 뒤 3행이 남지
  않는 빈도가 키워드 경로보다 높은지 낮은지 **미측정**.
- **페이지 상한.** `offset`이 무시되어 1회 45건이 전부다. 45건 안에 매장 재고가 하나도 없으면 그대로
  빈 답이 된다 — 지금보다 나아진다는 보장이 없다.
- **실패 형태.** `/api/alternatives`에는 재시도 백스톱이 없다. `dtlwith`를 1차 의존성으로 삼으면 새
  실패 지점이 하나 늘어난다(폴백이 있으면 완화).
- **ToS/robots.** 이 엔드포인트를 서버 의존성으로 쓰는 것이 허용되는지 미확인.
- **05_AI 경로 여부.** §9·§218이 말하는 "05_AI 프로세스"를 이 안건이 통과해야 하는지, 아니면
  "우리가 모델을 돌리지 않는다"는 이유로 예외인지 — **프로세스 판단도 Bible 몫**이다.

## 6. Recommendation

**결정은 owner/Bible의 것이다.** 앱은 Flow 3이 "비슷함"을 판정하는 근거를 스스로 바꾸지 않는다.

그 위에서 제 판단은 **O4(지금은 결정 보류) → 그다음 O1**이다. 이유:

- **순서가 중요하다.** 지금 키워드 경로가 0건으로 끝나는 빈도가 **아직 0이다(측정 시작점)**. 그 숫자 없이
  랭킹을 바꾸면, 문제가 있는지도 모른 채 계약부터 고치는 셈이다. `B57-14`가 며칠 쌓이면 이 RFC의
  §2(d)가 채워진다.
- **그래도 O1이 O3보다 낫다.** `dtlwith`는 `pdNo`가 없으면 **아예 쓸 수 없다**(§2b). 그러니 "기본값"이 될
  수 없고, 상품 신원이 있는 경로의 보강으로만 성립한다. O3는 외국인 영어 0건 문제를 풀지 못하면서
  Flow 3의 서사만 흔든다.
- **O2는 O1과 경쟁하지 않는다.** O2는 "검색어가 안 먹힐 때"를, O1은 "상품은 아는데 대안이 없을 때"를
  다룬다. 축이 다르므로 **둘 다 가능**하고, O2가 먼저다(계약 변경 없이 지금 배포된 경로로 된다).
- **문장 문제를 가볍게 보면 안 된다.** O1을 택하면 "이 상품 대신"이라는 Flow 3의 핵심 프레이밍이
  "이 종류 중에서"로 바뀐다. 부정적 답 직후의 정서적 전제가 달라지므로 Experience 문서 수정이 필수다.

## 6.1 구현 상태와 이 문서에서 틀렸던 것 (2026-12-02)

owner가 "둘 다"를 택해 **O1을 다크 플래그로 구현·배포했고, 카테고리 회복은 켰다**(`fed8e4a` + `6cae1dc`,
라이브 `6cae1dc`). 즉 위 권고(O4→O1)는 owner 판단으로 대체됐다. 구현하며 확인된 사실과, 이 문서가 적은 것
중 **틀린 것**을 기록한다:

- **문장 변경은 필요 없었다(위 마지막 글머리 정정).** Flow 3 표면의 헤딩은 이미
  `ALT_SIMILAR_HEADING = 'Similar items in this store'`이고 12개 로케일 모두 중립이다. "이 상품 대신"은
  **Flow 1 답 카드의 카피**이지 Flow 3 표면의 카피가 아니었다. 결과: 카피 키 추가 0개, Experience 문서 수정
  요구 없음. (표면이 다른 말을 한다는 지적 자체는 유효하다 — 카피를 바꾸지 않은 이유는 "바뀔 필요가
  없었다"는 것이지 "검증했다"는 뜻이 아니다.)
- **폴백 경계가 문서보다 좁다.** 구현은 관계 모듈이 **쓸 수 있는 후보를 내지 못했을 때**(실패 또는 0건)만
  키워드 재검색으로 넘어가고, **"후보는 나왔는데 이 매장 재고가 0"은 폴백하지 않는다.** 그건 이 매장에 대한
  진짜 답이고, 다른 질문을 두 배 비용으로 답하는 것이 더 부정직하다.
- **모르는 `pdNo`를 거절하지 않는다(라이브 실측).** 존재하지 않는 코드(9999·8888)로 호출하면 200 +
  **같은 일반 목록 3행**이 온다. 지금은 `relatedPdNo`가 항상 Flow 1 응답의 실물 `pdNo`라 노출 경로가 없지만,
  조회와 탭 사이에 상품이 내려가면 무관한 목록이 "이 매장의 비슷한 상품"으로 렌더될 수 있다. 이 위험이
  O4(계측)를 건너뛰지 않는 이유다.
- **웜 0.46–0.50 s / 콜드 1.71 s**(VM 내부, 라이브). §2b의 52–89 ms는 벤더 직접 호출이고, 우리 경로는
  재고(`selStrPkupStck`)·위치(`selIntPdStDispInfo`)를 더한다. 2 s 예산 안이지만 여유는 크지 않다.
- 텔레메트리는 응답에 `via:"relation"|"keyword"|"category"`를 남겨 **관계 히트와 관계→키워드 폴백을 다른
  숫자로** 셀 수 있다(`route`만으로는 둘이 구분되지 않았다).

## 6.2 O4 착수 — 모르는 앵커의 일반 목록을 관측 가능하게 (2026-12-03)

`FLOW3_RELATION_LIVE`를 켜기 전의 문서화된 선행 조건이었던 O4를 설계·구현했다(텔레메트리만, 랭킹·응답
계약 불변). 정본은 [`o4-relation-telemetry.md`](o4-relation-telemetry.md).

- **실측(읽기 전용 27요청)**: 모르는 `pdNo` 3개는 모두 **45건·L1 7종·같은 첫 문서**를 돌려줬고, 실제 앵커
  24개(상위 6개 카테고리)는 **전부 L1 1종**이었다(L2는 4종까지 섞여 판별 불가).
- **정정(같은 날 39요청 추가)**: 13개 L1 전체로 넓히자 **실제 반려동물 앵커도 L1 8종**이 나왔다(합산 65회
  중 6회가 2 이상, ≈9%). 즉 **카테고리 폭으로 모르는 앵커를 식별할 수 없다** — O4의 원래 목표는 미달이다.
- **구현**: 관계 요청마다 `alt_relation_shape` 로그 한 줄(`n`, `l1`, `usable`). `l1`은 **모양의 계수**이고
  판정에 쓰지 않는다. 혼합 목록을 폴백·차단하는 것은 이 RFC §4/§9의 랭킹 계약 문제라 Bible 결정이다.
- **여전히 미해결**: 앵커가 조회와 탭 사이에 사라지는 **빈도**는 사용자 노출 없이 잴 수 없다. 플래그 판단은
  [`flow3-relation-flip-decision.md`](flow3-relation-flip-decision.md)로 분리했다.

## 6.3 최종 결정 — O1 미채택 (2026-12-03)

owner가 **A(다크 유지·미채택)** 를 선택했다. `FLOW3_RELATION_LIVE = false`는 당분간 확정이고
`dtlwith`(O1)는 제품 의존성으로 채택하지 않는다. 카논 변경 0, 사용자 노출 변화 0. O1 코드와
`alt_relation_shape` 계측은 **다크로 남긴다**(재검토 비용 0). 결정 근거·재논의 조건은
[`flow3-relation-flip-decision.md`](flow3-relation-flip-decision.md) §0. **이 RFC의 O1은 "구현했으나 미채택"**
으로 종결한다.

## 7. What this RFC does NOT claim

- `dtlwith`가 **더 좋은 대안**을 준다고 주장하지 않는다. 좋아 보인다는 것과 매장에서 쇼퍼에게 나은 것은
  다르고, 후자는 **측정된 적이 없다**.
- 협업필터링이 아니라고 **단정하지 않는다**. 관측된 것은 "우리가 받은 페이로드에 CF 신호가 없고 결과가
  결정적"이라는 사실뿐이다. 내부 구현은 알 수 없다.
- 이 엔드포인트가 **영구적**이라고 가정하지 않는다. 관측 엔드포인트는 예고 없이 바뀔 수 있고, 그래서
  코드에 상수로 박지 않는다(카테고리 코드 선례).
