# 실행 계획 — 카테고리 회복 경로 (Flow 1 no-match)

상태: **S5까지 완료 — 2026-12-02 `6cae1dc`로 `CATEGORY_RECOVERY_LIVE = true` 배포, 라이브에서 실제 브라우저로 무매치 → 버튼 → 13노드 → 재고 3행까지 확인.** 이 계획은 owner가 RFC §7 권고(C 먼저)를 승인한 2026-11-30 기준이며, 2026-12-01 S1 착수 중 **계획 오류 1건을 발견해 정정**했다(§2.0). B1~B4는 2026-12-01 owner 승인(구현 반영), Bible Decision Log 기록만 남았다. 플래그는 실기기 확인 없이 켰고(owner 지시), 롤백은 상수 1줄이다 — 배포 기록은 [`../deploy/gcp-e2-micro.md`](../deploy/gcp-e2-micro.md) §12.1, 열린 질문은 §B57-16.

근거: [`rfc-category-axis.md`](rfc-category-axis.md) §7 측정 · §B57-12 · `category-taxonomy-2026-11-27.json`.

---

## 0. 범위

**하는 것**: Flow 1 no-match 상태에서 "카테고리로 찾기" → 상품 분류 L1 중 하나 선택 → 그 카테고리의 **이 매장 재고 상품**을 보여준다.

**안 하는 것**:
- 홈·첫 화면·검색 전 화면의 카테고리 탐색 콘텐츠 (INDEX §1 "not browsing, confirming", Anti-goal 2)
- Flow 3 Group A 정의 교체(A 옵션) — 실사용 데이터 후 재판정
- `/ds/ctgr` 전시 메뉴 코드 재사용 (§2.1: 같은 코드가 다른 매대)
- `/ds/recommend/*`, AI, 정렬·필터, 온라인 구매 유도
- 자동 페이지 넘김 (1페이지만)
- 검색어 별칭·번역 사전 (D4 = 불가)

---

## 1. 차단 항목

| # | 결정 | 없으면 | 상태 |
|---|---|---|---|
| B1 | **C 채택**: 카테고리 진입점을 Flow 1 no-match에만 둔다. 홈·Flow 3에는 두지 않는다 | S2 이후 전부 | **owner 승인(2026-11-30) · 구현 완료** / Bible D-행 기록 대기 |
| B2 | **D069 확장**: 카테고리 라벨은 앱 소유 번역이며, 매치 토큰 규칙은 결과 텍스트에 그대로 적용한다. 캠페인 노드는 번역·노출 제외 | S4 카피 | **owner 승인 · 구현 완료** |
| B3 | **빈/얇은 결과**: 0건이거나 3행 미만일 때 기존 `noMatch` 계열 문장을 그대로 쓴다(7번째 top-level UiState를 만들지 않는다) | S4 카피 | **owner 승인 · 구현 완료** |
| B4 | **② Flow 1 전용 결과 표면**을 신설한다. Flow 3 rows 표면("대신 찾은 상품")은 이유 프레임이 달라 재사용하지 않는다 | S4 전체 | **owner 승인 · 구현 완료** |
| O1 | **캠페인 노드 제외 목록**(owner 확인): `상품권`·`국민득템` 제외(구현됨), `시즌/시리즈`는 유지 | — | **owner 확정(2026-12-01)** |

B4가 새로 생긴 이유는 §2.0에 있다.

---

## 2. 계획 정정 (2026-12-01, S1 착수 중 발견)

### 2.0 Flow 1의 답은 단일 상품이다 — 카테고리 결과는 목록이다

S1을 쓰기 전 코드를 확인한 결과, `AvailabilityAnswer`는 **상품 1건**에 대한 6종 판정(`inStock`/`temporarilyOut`/…)이고, 목록(최대 3행)은 **Flow 3의 `SimilarAlternative[]`** 쪽 형태다.

- 처음 계획(S2 = `/api/availability`에 `ctgrNo` 추가)은 **단일 상품만 돌려준다** — 카테고리를 골랐는데 임의의 상품 1개를 "정답"처럼 보여주는 셈이라, A3/D061(확신을 과장하지 않는다)과 충돌한다.
- 목록을 보여주려면 Flow 1에 **새 결과 표면**이 필요하다. 이것은 "기존 6상태 파이프라인 재사용"이 아니며, Interface 결정이다(B4).

**권고 수정**: 서버는 `/api/alternatives`에 `ctgrNo`를 **키워드 대신** 받게 하는 최소 변경(약 15줄)으로 충분하다 — 이미 "검색 → 매장 판매가능 필터 → 재고 배치 → 재고 있는 것만 → 최대 3행 → 위치 조회"를 하고 있어 카테고리 경로와 파이프라인이 동일하다. 반면 UI는 새 표면이 필요하다. 결과적으로 **C의 비용은 "작은 변경"이 아니었다** — 선택기는 작고, 결과 표면이 크다. 이 사실은 A 옵션의 상대 매력도를 올린다(A는 Flow 3의 "대신 찾은 상품" 프레임을 그대로 재사용한다).

### 2.1 캐시: 공유 캐시가 없다

배포 형태는 Node 프록시(Caddy + 단일 VM)이며 CDN이 없다. 따라서 `s-maxage`는 지금 의미가 없다. **HTTP 헤더는 클라이언트 힌트(`max-age=3600`)로만 두고, 앱은 목록을 세션 메모리에 보관**한다. Pages로 이전할 때 `s-maxage`가 살아난다.

---

## 3. 슬라이스

| # | 슬라이스 | 내용 | 종료 조건 | 상태 |
|---|---|---|---|---|
| **S1** | 서버 — 분류 목록 | `GET /api/categories`. `SearchGoods` 1회(`cntPerPage=1`) facet에서 L1 추출, 캠페인 노드 제외 | 13개 반환 · 벤더 실패는 502(빈 목록 아님) · 테스트 10건 | **완료(2026-12-01)** |
| **S2** | 서버 — 카테고리 행 | `/api/alternatives`에 `ctgrNo` 추가(`keyword`와 택일). 기존 3행·dedupe·위치 규칙 불변 | 기존 alternatives 테스트 불변 · `ctgrNo` 경로 테스트 | **완료(2026-12-01)** — 27/27 |
| **S3** | 클라이언트 — 포트 | `CategoryPort`(목록) + 기존 `AlternativeRepository`에 `ctgrNo` 항(queryByCategory). mock·fixture | 계약 테스트 · 쿼리 캐시 키 분리 | **완료(2026-12-01)** — 1h TTL 세션 캐시, 실패는 캐시 안 함 |
| **S4** | UI — 진입·목록·결과 | no-match에 진입 1개 → L1 목록(뒤로 = no-match) → 결과 표면(B4 = 전용) | axe 0 · 13로케일 패리티 · 라벨 12로케일 | **완료(2026-12-01)** — axe 8/8(4상태×2테마) |
| **S5** | 게이트·발행 | 플래그 on, 전 게이트, 배포, 실기기 1회 | CI green · 커버리지 유지 | **게이트 green · 플래그 on 대기** |

---

## 4. S1 구현 기록 (완료분)

| 파일 | 변경 |
|---|---|
| `functions/_lib/daisoUpstream.ts` | `searchGoodsUrl(base, keyword, opts?)` — `exhCtgrNo`·`pageNum`·`cntPerPage` 옵션. **기본 호출 동작 불변**(기존 테스트 green) |
| `functions/api/categories.ts` (신규) | facet에서 L1 13개. 브랜드 그룹(`3M 스카치>00143>…`)과 분류 그룹을 코드 접두사로 구분, 가장 얕은 그룹이 L1. 캠페인 코드 제외. 실패는 502 |
| `functions/api/categories.test.ts` (신규) | 10건 — 레벨 선택, 브랜드 오인 방지, 캠페인 제외, 미분류 버킷, 비수치 count, 빈 facet vs 장애, 키 부재, 캐시 헤더, 타이밍 |
| `scripts/dev-proxy.mjs` | 핸들러 테이블에 `/api/categories` 추가. **`loadHandler`가 이제 `{GET, POST}`를 반환**하고 `handleApi`가 메서드로 디스패치(GET은 본문을 읽지 않음) |

**라이브 검증(2026-12-01, 로컬 프록시 → 벤더)**: `GET /api/categories` → **13개**, `POST /api/search` 정상(candidates 10). 노드 수는 11-27 캡처와 동일하지만 **count는 움직인다**(뷰티/위생 5,086→5,091, 식품 1,606→1,593). → count를 앱에 상수로 굳히지 않는다.

---

## 4.1 S2~S4 구현 기록 (완료분, 2026-12-01)

| 파일 | 변경 |
|---|---|
| `functions/api/alternatives.ts` | `ctgrNo` XOR `keyword`. 형식은 `^CTGR_\d{5,6}$`, 둘 다 오면 400, 형식 오류 400, 문자열 아님 400. 검색 호출만 `exhCtgrNo`로 바뀌고 매장 필터·재고 배치·3행·위치 규칙은 그대로 |
| `functions/api/alternatives.test.ts` | 4건 추가 → 27/27 |
| `src/domain/ports.ts` · `types.ts` | `CategoryPort`, `CategoryNode`, `AlternativeRepository.queryByCategory` |
| `src/adapters/daisomall/categoryRepository.ts` | `/api/categories` 화이트리스트 파싱, 1h 세션 캐시, 실패는 캐시 안 함 |
| `src/adapters/daisomall/alternativeRepository.ts` | `queryByCategory` — `ctgrNo` 본문으로 같은 경로 |
| `src/adapters/composition.ts` | PROD 지연 청크 2개(`createCategoryRepository`, `queryByCategory`), DEV는 mock |
| `src/adapters/mock/categoryFixtures.ts` · `mock/categoryRepository.ts` | 13노드 고정 + `?cat=default|empty|failed` |
| `src/ui/availability/CategoryEntry.ts` | `CATEGORY_RECOVERY_LIVE = false` + `categoryEntryAvailable`(empty·비스캔만) |
| `src/ui/availability/CategoryRecovery.tsx` | 목록 → 이 매장 행. loading/error/empty, live region, 헤딩 포커스, 뒤로 |
| `src/ui/availability/CategoryStandIns.tsx` | 청크 로딩·임포트 실패 스탠드인(카드 프레임 유지) |
| `src/i18n/category-labels.ts` | 13코드 × 12로케일, 미지 코드는 `nameKo` 폴백 |
| `src/ui/copy.ts`, `en.ts`, 10개 로케일 | 카테고리 카피 6키(총 12로케일 패리티) |
| `src/ui/AnswerCard.tsx` · `availability/AnswerBody.tsx` · `AvailabilitySurface.tsx` | 진입 버튼 + `categoryButtonRef` 포커스 복귀, 표면 상태(`categoryOpen`), 청크 워밍, 헤더 뒤로 |
| `scripts/dev-proxy.mjs` (S1) | GET/POST 메서드 디스패치 — GET은 본문을 읽지 않는다 |

**계획과 달라진 점(사실 기록)**:
- `src/infra/query-cache.test.ts`의 `keyword`/`ctgrNo` 키 분리는 **하지 않았다** — 카테고리 행은 Flow 1 쿼리 러너가 아니라 `/api/alternatives` 어댑터를 직접 타므로 공유 캐시 키 자체가 없다.
- `src/i18n/locale.test.ts` 13로케일 패리티는 기존 키 패리티 테스트가 새 6키를 자동으로 덮고, 라벨은 `category-labels.test.ts`(4건)가 12로케일 전수 확인한다.
- E2E가 머지 상태(`LIVE=false`)로는 표면에 닿을 수 없어 **DEV 전용 `?category=1` 오버라이드**를 넣었다. `import.meta.env.DEV` 게이트 안에만 있고 프로덕션 빌드는 URL을 읽지 않는다. axe 4상태×2테마가 이 경로를 쓴다.

---

## 4.2 게이트 결과 (2026-12-01)

| 게이트 | 결과 |
|---|---|
| `npx tsc -b` | clean |
| `npx biome check` | 246 files clean |
| `npx vitest run` | **1104/1104**, 99 files |
| `npx vitest run --coverage` | 임계값 통과(전역 st 94.69 / br 88.07 / fn 94.11 / ln 96.68) |
| `npm run build` | 엔트리 **193.00 kB / gzip 60.36 kB**(예산 220/72). `CategoryRecovery` 청크 7.61 kB, `categoryRepository` 0.97 kB |
| `npx playwright test` | **102 passed** (axe 카테고리 8건 포함) |

---

## 5. 데이터 규칙 (측정 근거)

| 규칙 | 값 | 근거 |
|---|---|---|
| 노출 레벨 | **L1만** (캠페인 제외 13개) | §7: L2·L3는 진입 목록으로 너무 많고(138/747), 13개가 "한 화면 한 결정"에 맞음 |
| 조회 페이지 | **1페이지, 30건** | §7: 1페이지 294–338ms. 2페이지부터 콜드 829ms와 겹쳐 2s 근접 |
| 3행 미달 시 | 적게 보여주고 "더 좁혀보기" 제안(자동 페이지 넘김 금지) | §7: L3는 재고 4건 — 미달이 실재 |
| 코드 출처 | **런타임 조회**. 하드코딩 금지 | §7-4: 없는 코드는 오류 없이 0건 → 조용한 빈 화면 |
| 빈 결과 | 오류 아님. 화면 표현은 B3 | 동일 |
| dedupe | 기존 규칙(`pdNo`만, 재정렬 없음) | §7-3: 다중 소속 8–12/30을 이미 처리 |
| 캠페인 노드 | `상품권`·`국민득템` 제외 (L2·L3의 `천원의 행복`·`겨울왕국`은 L1 필터로 자연 배제) | 상품 카테고리가 아니라 캠페인 |
| 목록 캐시 | 헤더 1시간 + 앱 세션 메모리 | CDN 없음(§2.1). count가 움직이므로 길게 굳히지 않는다 |

---

## 6. 검증

**단위·계약** (모두 완료)
- `functions/api/categories.test.ts` — 10건
- `functions/api/alternatives.test.ts` — `ctgrNo` 4건 추가, 27/27
- `src/adapters/daisomall/categoryRepository.test.ts` — 화이트리스트 파싱·TTL·실패 비캐시 (7건)
- `src/adapters/daisomall/alternativeRepository.test.ts` — `queryByCategory` 3건(본문 코드, 전량 미게시는 실패, 빈 카테고리는 빈 목록)
- `src/adapters/composition.category-chunk.test.ts` · `mock/categoryRepository.test.ts` — 지연 청크 계약·fixture
- `src/ui/availability/CategoryRecovery.test.tsx`(7) · `CategoryStandIns.test.tsx`(2) · `CategoryEntry.test.ts` — 표면·스탠드인·`LIVE=false` 고정
- `src/i18n/category-labels.test.ts` — 13코드 × 12로케일, 미지 코드 폴백 4건
- `src/ui/AvailabilitySurface.category.test.tsx` — 실제 표면 배선 3건(진입→목록→행→뒤로, 스캔 제외, 새 조회 시 닫힘)

**E2E·접근성**: `?scenario=empty&category=1` → 진입 → 목록 → 결과. axe 카테고리 4상태(목록·행·목록 빈·목록 장애) × light/dark = **8/8 통과**. 0건과 장애가 다른 화면으로 끝나는 것은 단위 테스트가 고정한다.

**게이트**: `tsc` · `biome` · `vitest` · `build` · Playwright 전량 green(§4.2). 커버리지 임계값 유지. 엔트리 193.00 kB/gzip 60.36 kB.

---

## 7. 발행·롤백

- 머지 시 `CATEGORY_RECOVERY_LIVE = false` — 코드·테스트는 들어가고 진입 버튼은 렌더되지 않는다(`NEARBY_LIVE` 선례).
- 실기기 확인 후 true로 올려 재배포. 롤백은 상수 1줄.
- **실제로는(2026-12-02)**: owner가 "둘 다"(O1 다크 빌드 + 플래그 on)를 택해 **실기기 확인 전에 켰다**.
  라이브 검증은 실제 브라우저로 했고(무매치 → 버튼 → 13노드 → 재고 3행), 실기기 확인은 여전히 미완이다.
  이 예외는 §B57-16에 기록했다.

---

## 8. 리스크

| 리스크 | 완화 |
|---|---|
| 콜드 829ms가 첫 조회에 얹힘 | 목록 fetch는 no-match 시점 1회, 재고 조회는 선택 후 1회 — 대기 구간 분리 |
| 라벨 번역 품질(13 × 12) | L1만, 결과 텍스트는 한국어 원문(D069). 원어민 검토는 기존 §B52-① 대기열 |
| 벤더 트리 개편 | 런타임 조회 + 빈 결과 처리 |
| `functions/**` 커버리지 평균 흔들림 | 분기 전량 계약 테스트 |
| 3행 미달이 잦으면 빈약한 화면 | 실사용 계측 후 A 재판정 근거로 |
| **Flow 1에 목록 표면이 생기는 것 자체** | B4로 결정. A(Flow 3 재사용)가 더 싸다는 사실을 함께 놓고 고른다 |

---

## 9. 견적 (정정)

| 슬라이스 | 집중 기준 |
|---|---|
| S1 | 2시간 — **완료** |
| S2 | 2시간 — **완료** |
| S3 | 3시간 — **완료** |
| S4 | **1–2일** (새 결과 표면 + 13×12 라벨 + 카피) — **완료** |
| S5 | 2시간 — 게이트 완료, 플래그 on·배포·실기기 대기 |
| **합계** | **약 2.5–3일** (당초 1.5일 → 결과 표면 발견으로 증가) |

---

## 10. 다음 클릭

1. **B1~B4 Bible Decision Log 기록**(owner 승인은 2026-12-01 완료, 문서 북키핑만 남음).
2. **O1 확인**: `상품권`·`국민득템` 제외, `시즌/시리즈` 유지 — **owner 확정(2026-12-01)**.
3. **S5**: 실기기에서 `?category=1` 대신 실제 no-match로 진입 확인 → `CATEGORY_RECOVERY_LIVE = true` → 배포. 롤백은 상수 1줄.
4. 남은 대기열: 실매장 검증, 12로케일 원어민 검토(카테고리 라벨 13×12 포함).

---

*이 계획은 앱 저장소의 실행 계획이며, 제품 결정을 대신하지 않는다.*
