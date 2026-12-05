# RFC — 성공 카드의 보조 `대안 보기` (Flow 3 진입 확장)

> **상태**: owner 결정(2026-12-04) 반영해 **구현 완료, Bible D-행 D090 대기**.
> **Bible은 agent에게 read-only다** — 이 문서는 Bible을 고치지 않았다. D-행 초안은
> [`bible-drow-drafts.md`](bible-drow-drafts.md) §7에 있다.
> **한 줄**: 성공(재고 있음) 카드에 **보조** `대안 보기`를 붙여 Flow 3를 열 수 있게 한다.
> 주 CTA(`위치 안내`)·6상태·Flow 3의 3행 상한·같은 상품의 literal 재검색은 그대로다.

## 0. 왜 D-행이 필요한가 (정본과 정면으로 충돌한다)

이 변경은 "버튼 하나 추가"가 아니라 **Flow 3의 전제를 바꾸는 일**이다. Bible은 세 곳에서
성공 답 옆의 대안을 **명시적으로 금지**한다:

| 위치 | 문장 |
|---|---|
| `Interface/availability-check.md` §4 Success (274) | *"availability, price, and location readable in one two-second glance, **zero competing elements**"* |
| 같은 절 (306) | *"Location is always attached to an in-stock answer; **alternatives or nearby stores are always attached to a negative answer**"* |
| `Experience/alternative-discovery.md` (§6, 218) | *"alternatives appear **only after a negative answer or a failed hunt — never beside a positive answer** (product Anti-goal 2)"* |

마지막 문장은 Anti-goal 2를 근거로 든다. 즉 이 RFC는 **Anti-goal 2의 해석을 좁히는 결정**을
요구한다(§3에서 따로 다룬다). 앱이 정본을 어기고 몰래 버튼을 붙이지 않는다 — owner가
2026-12-04에 "성공 카드에 보조 대안 보기 추가"를 택했고, 그 결정을 D090으로 남긴다.

## 1. 제보와 실측 (2026-12-04, 라이브 `553475b`)

owner 제보: "상품이 검색되고 대안 상품 검색 등등 버튼이 바로 없는데 레이아웃도 그래서 별로".

헤드리스 Chromium(390×844, `강남역점` 선택 → `밀폐용기` 검색 → 첫 후보 탭)에서 잰 값:

| 화면 | 실제로 보이는 버튼 |
|---|---|
| 검색 결과 | 후보 3행(행 전체가 버튼) + 하단 `바코드 스캔` |
| 성공 카드 | `위치 안내`(주 CTA) · `담기` · 하단 `바코드 스캔` · 상단 `매장 변경` |

`대안 보기`는 **없다.** 배포 사고가 아니라 정본(§0)대로다: 코드에서도 대안 버튼은
`temporarilyOut`·`discontinued`에만 배선돼 있었다.

**레이아웃은 별개다.** 같은 화면에서 CTA는 화면 밖으로 밀리지 않았다:

| 뷰포트 | `위치 안내` y | 문서 높이 |
|---|---|---|
| 390×844 | 608–657 | 844(스크롤 없음) |
| 360×640 | 404–453 | 640(스크롤 없음) |
| 320×568 | 368–417 | 568(스크롤 없음) |

따라서 이 RFC는 **버튼이 없던 문제만** 다룬다. "레이아웃이 별로"라는 지적은 원인 미특정이며,
이 변경으로 해결되지 않는다 — 별도 항목이다(§8).

## 2. 검토한 대안과 기각 사유

| # | 안 | 판정 | 이유 |
|---|---|---|---|
| A | 성공 카드의 주 CTA를 `대안 보기`로 교체 | **기각** | 성공의 계약은 "그만 찾아도 된다"다. 주 행동이 대안이면 답이 끝난 순간에 새 탐색을 시작하게 만든다 — 6상태의 해소(resolution)가 사라진다 |
| B | 성공 카드에 **보조** `대안 보기` 추가 | **채택** | 답을 읽는 흐름을 방해하지 않고(주 CTA 유지, secondary text), 더 볼 권리를 남긴다. owner 결정 |
| C | 하단 독/전역 진입(모든 상태에 상시 노출) | **기각** | 대안을 상시 탐색 입구로 만든다 — Anti-goal 2가 실제로 금지하는 것. Flow 3의 "부정 답 뒤의 plan B" 정체성도 사라진다 |
| D | 성공에서 **Group B(근처 매장)까지** 발행 | **기각** | 이미 손에 있는 상품의 타 매장 재고는 "대안"이 아니라 이동 결정이다(H5: 결정을 줄인다). 성공 답에는 충족되지 않은 수요가 없다 |

## 3. Anti-goal 2 분석 (이 결정의 핵심)

Anti-goal 2가 막는 것은 **탐색 표면**이다: 홈·첫 화면에서 카테고리/추천을 훑게 하는 것.
이 버튼은 그 형태가 아니다:

1. **트리거는 답 이후, 사용자의 명시적 탭 1회.** 상시 노출이 아니라 답 카드 안의 보조 행동이다.
2. **질문은 여전히 하나다.** Flow 3는 "이 필요에 무엇이 통할까"의 단일 표면이고, 3행 상한과
   같은 상품의 literal 재검색(§4)이 그대로다. 새 탐색 축(카테고리 트리·추천 랭킹)은 없다.
3. **6번째 상태를 만들지 않는다.** 새 상태가 아니라 기존 Success 상태의 보조 액션이다.
4. **그래도 경계는 좁아진다.** "positive answer 옆에는 절대 안 된다"는 문장은 문자 그대로면
   이 변경과 모순된다. 그래서 D090이 그 문장을 **"탐색 표면으로서는 안 된다 / 답 뒤의 보조
   행동으로는 허용된다"**로 바꾼다. 문장을 그대로 두고 코드만 바꾸면 정본이 거짓이 된다.

**남는 위험(정직하게)**: 성공 카드가 "답 + 다음 행동 1개"에서 "답 + 2개"가 된다. 완화책은
계층이다 — 주 CTA는 `cta--primary` 하나뿐이고, `대안 보기`는 `text-label`(secondary)이며,
`담기`와 같은 층에 선다. `zero competing elements`의 의미는 "경쟁하는 **주** 요소가 없다"로
유지된다.

## 4. 구현 (앱)

| 파일 | 변경 |
|---|---|
| `src/domain/types.ts` | `AlternativeReason`에 `'inStock'` 추가 |
| `src/ui/alternative/alternative-entry.ts` | `ENTRY_MATRIX.inStock = { issued: { similar: true, nearby: false }, lead: 'similar' }`; `negativeReasonOf(inStock) → 'inStock'` |
| `src/ui/alternative/alternative-labels.ts` | `inStock` → `ALT_REASON_IN_STOCK` |
| `src/ui/copy.ts` + `src/i18n/{en,ja,zh-CN,zh-TW,th,mn,ru,vi,id,es,fr}.ts` | 새 카피 키 1개(§5) |
| `src/ui/AnswerCard.tsx` | inStock 성공 분기에 `onSeeAlternatives`가 있을 때만 보조 버튼(`text-label`, 라벨 = 기존 `SUCCESS_OUT_CTA`) |
| `src/ui/AvailabilitySurface.tsx` | `seeAlternatives` 조건에 `inStock` 추가. **엔트리는 렌더 중에 만들지 않고 탭 시에만** 빌드(기존 경로 그대로) |
| 테스트 | `alternative-entry.test.ts`(inStock = Group A only), `AnswerCard.test.tsx`(보조 버튼 존재·비-primary·핸들러 / 핸들러 없으면 미렌더), `AvailabilitySurface.test.tsx`(성공 → Flow 3 → 뒤로 포커스 복귀) |

**데이터 계약 불변.** 새 요청·새 엔드포인트·새 캐시가 없다. 성공 답에서 Group A 키워드는
마지막 제출이 입력이면 그 키워드, 아니면 상품명이다(기존 규칙). `pdNo`가 있으면 그대로 실린다.
서버 계측(`/api/alternatives`의 `ready`/`empty`/`failed`)도 그대로 — 새 진입은 `route` 값을
늘리지 않는다.

**접근성.** 포커스는 Flow 3에서 돌아올 때 `alternativesButtonRef`(이 버튼)로 복귀한다.
성공 카드에서 보조 버튼은 주 CTA **뒤** DOM 순서라 탭 순서가 "답 → 주 행동 → 더 보기"로 읽힌다.

**왜 `inStock`을 `negativeReasonOf`에 넣었나**: Flow 3의 헤더는 "왜 여기 있나" 한 줄을
`reason`으로 렌더한다. 성공 진입에는 부정 사유가 없으므로, 문제가 아니라 **선택**을 말하는
문구를 쓴다(§5). 이름은 `inStock`이지만 표시 문구는 부정이 아니다.

## 5. 카피 (12 로케일, 전부 **제안값**)

ko `다른 상품을 보고 있어요` / en `Looking at other products`. 나머지는 아래 초안이며,
D088 때와 같이 **원어민 검수 대상**이다.

| 로케일 | `ALT_REASON_IN_STOCK` |
|---|---|
| ko | 다른 상품을 보고 있어요 |
| en | Looking at other products |
| ja | ほかの商品を見ています |
| zh-CN | 正在查看其他商品 |
| zh-TW | 正在查看其他商品 |
| th | กำลังดูสินค้าอื่น |
| mn | Өөр бүтээгдэхүүн үзэж байна |
| ru | Смотрим другие товары |
| vi | Đang xem sản phẩm khác |
| id | Melihat produk lain |
| es | Viendo otros productos |
| fr | Vous regardez d’autres produits |

버튼 라벨은 새로 만들지 않고 **기존 `SUCCESS_OUT_CTA`(ko `대안 보기`)** 를 쓴다. 부정 상태에서
같은 목적지로 가는 버튼과 이름이 같아야, 사용자가 "대안 보기"를 한 가지 뜻으로 배운다.

### 5.1 CTA 라벨 축약 (2026-12-05, owner "번역 너무 길게 떨어지는 언어들은 축약형으로")

원인은 길이가 아니라 **문장형 라벨**이었다. 성공 카드 액션 3개가 한 줄에 서는데, 라벨이 목적지를
서술형으로 이름 붙여("Location guidance", "Посмотреть альтернативы", "Хөлөг сонголт харах")
ko를 뺀 11개 로케일이 390에서 2~3줄로 접혔다.

축약 원칙: **목적지를 한 단어로**. ko(`위치 안내`/`대안 보기`)가 이미 그렇게 하고 있었으므로
그 밀도에 맞춘다. `SUCCESS_ENDED_CTA`는 `SUCCESS_OUT_CTA`를 따른다(둘은 같은 목적지다).

| 로케일 | `SUCCESS_IN_STOCK_CTA` | `SUCCESS_OUT_CTA` / `SUCCESS_ENDED_CTA` |
|---|---|---|
| ko | 위치 안내 | 대안 보기 |
| en | Location | Alternatives |
| ja | 場所 | 代替 |
| zh-CN | 位置 | 替代 |
| zh-TW | 位置 | 替代 |
| th | ตำแหน่ง | ทางเลือก |
| mn | Байршил | Төстэй |
| ru | Место | Аналоги |
| vi | Vị trí | Tương tự |
| id | Lokasi | Alternatif |
| es | Ubicación | Similares |
| fr | Rayon | Alternatives |

**검수 대상 의미역(정직하게)**: 이건 번역이 아니라 **의미 선택**이다.
- fr `Rayon`은 "매장 안내"가 아니라 **매대/코너**를 말한다(Flow 2가 실제로 말하는 것).
- es `Similares`·vi `Tương tự`·mn `Төстэй`은 "대안"이 아니라 **"비슷한 것"** 이다(Flow 3의 Group A).
- ru `Аналоги`는 "유사품"으로, 대안보다 좁다.
- th `ตำแหน่ง`은 "위치"라는 명사라 동작이 드러나지 않는다(ko `위치 안내`보다 한 단계 더 건조하다).

12개 전부 **초안**이며 원어민 검수가 필요하다(검수 패킷 `docs/review/locales/*.md`에 축약값 반영).
`SUCCESS_OUT_CTA`는 품절/판매종료 상태의 **주 CTA**로도 쓰이므로, 그 상태의 라벨도 함께 짧아진다
(문장형 본문이 이미 문맥을 설명하므로 손실은 라벨 길이뿐이다).

## 6. D090이 요구하는 Bible 수정

줄 번호는 2026-12-04 기준이며 편집 후 밀릴 수 있으니 문자열로 검색한다. 전체 표 행은
[`bible-drow-drafts.md`](bible-drow-drafts.md) §7.

| 파일 | 줄 | 무엇을 |
|---|---|---|
| `Interface/availability-check.md` | 153 | Final copy table `Success in stock`에 `CTA / secondary` 행 추가 (`대안 보기`) |
| `Interface/availability-check.md` | 286–287 | 상태 목업에 보조 액션 한 줄(primary 아래, text) |
| `Interface/availability-check.md` | 306 | "alternatives … always attached to a negative answer" → 성공 답에도 **보조**로 붙을 수 있음을 명시 |
| `Interface/availability-check.md` | 432 | "exactly one L2 next action" → 주 행동은 하나, 성공에는 보조 1개 허용 |
| `Interface/availability-check.md` | 274 | "zero competing elements"의 뜻을 "경쟁하는 **주** 요소 없음"으로 못박기(선택이지만 권장) |
| `Interface/alternative-discovery.md` | 39 | 진입 목록에 "재고 있음 답의 보조 `대안 보기`" 추가 |
| `Interface/alternative-discovery.md` | 108–139 | 최종 카피표/컨텍스트 헤더에 `inStock` 사유 문구 추가 |
| `Experience/alternative-discovery.md` | 54 · 218 | "worst moment / never beside a positive answer" 문장을 좁혀, 성공 답의 **명시적 보조 탭**은 허용하되 **탐색 표면화는 계속 금지**로 |
| `Engineering/alternative-discovery.md` | §4 (99) · §9 (183·224) | 입력 계약에 성공 답 진입 추가(Group A only, Group B 미발행). §9의 "no recommendation service"는 **불변** |
| `09_Appendix/INDEX.md` §8 | D085 다음 | D090 행 |

## 7. 검증

- 단위/통합: `alternative-entry.test.ts`(inStock = `{similar:true, nearby:false}`, `lead:'similar'`,
  `restockArriving`은 여전히 null), `AnswerCard.test.tsx`, `AvailabilitySurface.test.tsx`.
- 12로케일 키 패리티·매치 토큰 가드(D069)는 기존 테스트가 그대로 덮는다 — 새 키는 문장형이고
  상품명·가격·층/구역을 포함하지 않는다.
- 전체 `test:coverage`·build·Playwright는 커밋 전 게이트에서 기록한다(HANDOFF).

## 8. 이 RFC가 다루지 않는 것

- **"레이아웃이 별로"**: 성공 카드 사진이 390폭에서 세로를 크게 쓰고, 결과 목록은 3행 뒤가
  비어 보인다. 어느 쪽이 불편인지 owner 확인이 필요하고, 확인 전에는 고치지 않는다.
  소유 범위: CTA **폭**은 이미 `f7e425a`에서 content-width로 줄였고(B57-23), 라벨 **길이**는
  `a01b377`에서 축약했고(§5.1), 375×667의 사진 예산은 `f281a84`에서 532px로 다시 잡았다
  (B57-25: 12로케일 전부 `docH == 667`). 남은 것은 **사진 크기(390에서 253px)** 와
  **320×568의 26~46px 스크롤**이다. 후자는 카드 예산 362px 대비 실측 362/388/407이라
  사진을 24px 띠로 줄이거나 상태 글자(Display)를 낮춰야 없어진다 — Bible §6의 2초 판독
  (photo + status + price + location)과 typography 매핑을 건드리는 **제품 결정**이다.
- **재고 있음 답의 나머지 부정 상태**: `notCarried`·`franchise`는 여전히 비활성 스텁이다
  (§B50-2, D5 — 매장 내 `strCd`로 휴무 데이터 확인 필요).
- **Group B 활성화**: `NEARBY_LIVE = false` 유지.
- **필드 검증**: owner 담당(실매장·설치된 PWA·SW 갱신).
