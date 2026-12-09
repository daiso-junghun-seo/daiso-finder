# Bible D-행 초안 — owner 붙여넣기용 (2026-12-03)

> **문서 상태**: APP-SIDE DRAFT. **Product Bible은 agent에게 read-only다 — 이 문서는 Bible을 고치지
> 않았다.** 아래 표 행을 owner가 `../product-bible/09_Appendix/INDEX.md` §8 Decision Log Archive에
> 붙여넣고, 각 행이 가리키는 Bible 파일을 직접 수정한다. 근거·측정은 앱 저장소의 `docs/notes/`에 있다.
>
> 마지막 D-번호 = **D085**. D086 이후는 비어 있다(2026-12-03 확인). **2026-12-04 추가: D090**
> (D086~D089는 그대로, D090은 성공 카드 보조 `대안 보기`). **2026-12-06 추가: D091 초안**
> (네오 브루털리즘 테마의 지위 — 1차 opt-in 배포 후 owner가 **사용자 선택·저장**을 승인해 본문을
> 그 결정으로 고쳤고, **2026-12-07 owner가 네오를 기본값 + 상단 한 줄 설정 시트로 확정**해 다시
> 고쳤다. 정본 붙여넣기는 owner 대기). **2026-12-09 추가: D092 초안** (품절 카드가 약속한
> "근처 매장 재고"가 `NEARBY_LIVE=false`로 발행되지 않는 문제 — 카피/발행범위 결정).

## 0. 무엇을 붙여넣고, 무엇을 붙여넣지 않는가

| # | D-행 | 상태 | Bible에서 고칠 곳 |
|---|---|---|---|
| D086 | Flow 1 Empty의 카테고리 회복 (B1~B4) | 승인됨(owner 2026-12-01) | Experience/Interface/Engineering `availability-check.md` |
| D087 | 카테고리 라벨 다국어 = D069 확장 (B2) | 승인됨 | Interface `availability-check.md`(새 목록 표면) |
| D088 | 성공 카드 CTA `위치 보기` → `위치 안내` (B57-17) | 승인됨(owner 2026-12-03) | Interface `availability-check.md`, Interface `in-store-navigation.md` |
| D089 | Flow 3 유사도 = 리터럴 재검색 유지, 관계 모듈 미채택 (B57-19) | 승인됨(owner 2026-12-03) | **수정 없음** — 기록만(§4/§9가 이미 그 문장) |
| D090 | 재고 있음 성공 카드의 보조 `대안 보기` (B57-22) | 승인됨(owner 2026-12-04) | Experience/Interface/Engineering `alternative-discovery.md`, Interface `availability-check.md` |
| D091 | 네오 브루털리즘 테마의 지위 (B57-26) | **초안 — owner 붙여넣기 대기(네오 기본값·한 줄 헤더·분리 아이콘 버튼 반영)** | 승인 시 Experience/Interface `availability-check.md` §5(각 1줄) |
| D092 | 품절 카드의 "근처 매장 재고" 약속 vs Group B 미발행 (B50-2 연장) | **초안 — owner 결정 대기(발행범위/카피/표시 중 택1)** | Experience/Interface `availability-check.md` §4, Interface `alternative-discovery.md` §4 |

**붙여넣지 않는 것**: **§9 "no recommendation service" 예외 D-행.** B57-16 시점에는 O1(관계 모듈)을
켤 계획이라 예외가 필요했지만, owner가 A(미채택)를 택해 **예외 자체가 필요 없어졌다**. §4·§9는 지금
문장 그대로가 정본이다.

## 1. 붙여넣을 표 행 (그대로 복사)

`09_Appendix/INDEX.md`의 Decision Log Archive 표에서 **D085 행 다음**에 넣는다.

```markdown
| D086 | 2026-12-03 | 06_Product/daiso-companion | Flow 1's Empty state gains a category recovery: when a search or scan matches nothing, the answer offers `카테고리로 찾기`, which opens a Flow 1-owned list of the L1 product categories and then the same in-store three-row result surface used elsewhere. The list is a recovery affordance inside Flow 1, never a home or browse surface (Anti-goal 2) and never Flow 3's surface (B4); it adds no seventh top-level UI state — a category that cannot produce three in-stock rows with locations falls through to the existing Empty ladder unchanged (B3). Category codes are opaque vendor values and are never invented or cached as constants. | A non-Korean shopper cannot type the Korean product name and the packaging stays Korean (D068, D069), so the literal search dead-ends on the input side; the vendor already exposes the category tree and returns in-stock products with locations for it, so the dead end becomes a confirmable path without a similarity model, recommendation service, or AI. | junghun.seo |
| D087 | 2026-12-03 | 06_Product/daiso-companion | Extended D069 to product category labels: an L1 category name is rendered in the shopper's own language, while the vendor category code and the Korean `nameKo` fallback stay untranslated. The app owns the label table because the vendor publishes no multilingual category names; an unknown code degrades to Korean rather than to a blank button or an invented name. | The category recovery exists for a shopper whose query cannot match Korean packaging; showing that recovery list only in Korean would rebuild the same wall one step later. The label is what the shopper must understand, the code is identity — the D069 split applies unchanged. | junghun.seo |
| D088 | 2026-12-03 | 06_Product/daiso-companion | Changed the Success-in-stock CTA copy from `위치 보기` to `위치 안내` (English `Location guidance`) in the Interface copy table and everywhere the hand-off is named, because the card already prints the floor and zone. The button opens Flow 2's guidance surface (enlarged location, freshness re-check, multiple positions, `못 찾겠어` recovery); behaviour and the Flow 2 entry condition are unchanged, and no map or route is promised. The ten non-Korean locales are first drafts pending native-speaker review. | The label promised to reveal the one thing the card already shows, which reads as a second and different location action; the destination is guidance, not a map. | junghun.seo |
| D089 | 2026-12-03 | 06_Product/daiso-companion | Flow 3's similarity remains the literal keyword re-search of §4. The vendor relation module (`/ds/recommend/dtlwith`) is not adopted as a dependency, no §9 exception is made, and the dark implementation stays dark behind a flag. The relation-shape telemetry (`alt_relation_shape`: row count, distinct top-level category count, usable count) is retained as an inert counter and changes nothing in §4 or §9. | The module answers an unknown product number with a generic cross-category list and no error, and a wider sample showed the response's category breadth cannot separate that fallback from a legitimate cross-category list (65 anchors measured, 6 mixed, up to 8 top-level categories versus the fallback's 7), so the planned observability precondition for flipping it is not met. The only shopper problem it was meant to address — a non-Korean zero-result search — is already covered by the category recovery (D086), which needs no contract change. | junghun.seo |
| D090 | 2026-12-04 | 06_Product/daiso-companion | A Success-in-stock answer now carries a secondary `대안 보기` (English `See alternatives`) in addition to its single primary `위치 안내`. The secondary opens Flow 3 in the same way the negative answers do, but issues Group A only (similar in-stock items at this store); Group B (the same product at nearby stores) is never issued from a positive answer. The button is a text-level secondary action, not a second primary. The guard in Experience §6 that alternatives never sit beside a positive answer is narrowed accordingly: alternatives may not become a browse surface or a standing entry on any screen, but an explicit post-answer tap from Success is permitted. | Measured field report: at the live surface a shopper who found the product had no way to see what else might serve the same need, and Flow 3's premise ("the shopper has just heard no") is not the only moment a plan B is useful. The change is deliberately shaped to leave Anti-goal 2 intact — no browse surface, no ranking, no sixth state, the same three-row literal re-search — and the primary answer still ends the search. Field validation of the two-action card is owned by the owner. | junghun.seo |
```

## 2. D086이 요구하는 Bible 수정 (B1~B4)

| 파일 | 무엇을 |
|---|---|
| `Experience/availability-check.md` §4 Empty | Next에 **카테고리로 찾기**를 추가. "목록은 회복 affordance이며 탐색 표면이 아니다"를 명시. 6상태는 그대로(7번째 상태 없음). |
| `Interface/availability-check.md` §Final copy table | Empty 행에 `Button`/`CTA`로 `카테고리로 찾기` 추가 + 새 목록 표면(제목·13노드·`다른 카테고리 보기`)의 상태·목업. **B4**: Flow 3의 두 그룹 행 표면을 재사용하지 않고 **Flow 1 전용 목록 표면**임을 적는다. |
| `Engineering/availability-check.md` §4/§6 | 파이프라인에 `ctgrNo` 조회(카테고리 목록 → 매장 재고 3행)와 실패 모드(502는 오류, 0건은 빈 답)를 추가. `keyword`와 `ctgrNo`는 **동시에 보내지 않는다**. |
| `Engineering/data-contract.md` | 카테고리 목록 엔드포인트(13 L1, 캠페인 `상품권`·`국민득템` 제외, count는 런타임 값)를 관측 사실로 기록. |

**B3 확인**: 카테고리 결과가 3행 미만/0건이면 기존 Empty 사다리(직원·재검색)를 **그대로** 쓴다.
새 top-level `UiState`를 만들지 않는다(앱도 `noMatch` 배열 안에서만 렌더).

## 3. D087이 요구하는 Bible 수정 (B2)

- `Interface/availability-check.md`의 새 목록 표면 절에: 라벨은 로케일 언어, **코드와 `nameKo`는 원문**,
  미지 코드는 `nameKo` 폴백. 13×12 표는 앱이 소유(`src/i18n/category-labels.ts`)하며 Bible은 규칙만 정한다.
- D069 본문은 **고치지 않는다** — "제품 범위" 문장에 카테고리 라벨이 포함된다는 확장만 D-행으로 남긴다.

## 4. D088이 요구하는 Bible 수정 (B57-17)

`위치 보기`를 **전부** `위치 안내`로. 2026-12-03 기준 위치(줄 번호는 편집 후 밀릴 수 있으니 문자열로 검색):

| 파일 | 줄 | 문맥 |
|---|---|---|
| `Interface/availability-check.md` | 46 | Next-action button 표의 L2 목록 |
| `Interface/availability-check.md` | 153 | Final copy table `Success in stock \| CTA` |
| `Interface/availability-check.md` | 286 | 상태 목업의 L2 CTA 주석 |
| `Interface/availability-check.md` | 376 | Label 목록 |
| `Interface/availability-check.md` | 384 | Primary 색 사용처 |
| `Interface/availability-check.md` | 432 | "exactly one L2 next action" 문장 |
| `Interface/in-store-navigation.md` | 39 | "entered from the availability answer's ..." |
| `Interface/in-store-navigation.md` | 82 | Flow 1 Success → Guidance 다이어그램 |
| `Interface/in-store-navigation.md` | 143·156 | Partial에서 CTA가 없는 이유 설명 |

영어 문장은 `View location` → `Location guidance`로 함께 바꾼다(현재 Bible은 한국어 라벨만 인용하므로
영문 표기가 있으면 같이).

## 5. D089 — 수정 없음, 기록만

- `Engineering/alternative-discovery.md` §4(리터럴 재검색)·§9(no recommendation service)는 **그대로가
  정본**이다. D089는 "측정해 보았고 채택하지 않았다"를 남겨, 다음 사람이 같은 조사를 반복하지 않게 한다.
- 측정 정본: [`o4-relation-telemetry.md`](o4-relation-telemetry.md) §2.1·§7,
  [`flow3-relation-flip-decision.md`](flow3-relation-flip-decision.md) §0,
  [`store-api-observations.md`](store-api-observations.md) `dtlwith` 절.

## 6. D090이 요구하는 Bible 수정 (B57-22)

근거·측정·대안 검토 = [`rfc-success-alternatives-cta.md`](rfc-success-alternatives-cta.md).

| 파일 | 무엇을 |
|---|---|
| `Interface/availability-check.md` §4 Final copy table | `Success in stock`에 `CTA / secondary \| 대안 보기` 행 추가. 목업(286–287)에는 주 CTA **아래** text 보조 한 줄. |
| `Interface/availability-check.md` §4 (306) | "alternatives or nearby stores are always attached to a negative answer" → 성공 답에도 **보조**로 붙을 수 있으나 **Group B는 발행하지 않는다**로. |
| `Interface/availability-check.md` §7 (432) | "exactly one L2 next action" → 주 next action은 하나, 성공 답에는 L3 보조 1개 허용. |
| `Interface/availability-check.md` §4 (274) | `zero competing elements` = "경쟁하는 **주** 요소가 없다"(보조 액션은 허용). |
| `Interface/alternative-discovery.md` §2 (39) | 진입 목록에 "재고 있음 답의 보조 `대안 보기`" 추가. §4 카피표/컨텍스트 헤더에 `inStock` 사유 문구. |
| `Experience/alternative-discovery.md` (54·218) | "worst moment / never beside a positive answer"를 좁힌다: **탐색 표면화는 계속 금지**, 답 뒤의 명시적 보조 탭은 허용. Anti-goal 2 문장은 그대로 둔다(해석만 명확히). |
| `Engineering/alternative-discovery.md` §4/§9 | 입력 계약에 성공 답 진입(Group A only) 추가. **§9 "no recommendation service" 불변.** |
| `09_Appendix/INDEX.md` §8 | D090 행(위 §1 블록). |

**바꾸지 않는 것**: 6상태, 3행 상한, literal 재검색(§4), `NEARBY_LIVE=false`, 타임아웃·재시도, 계측 스키마.

## 7. 붙여넣은 뒤 앱에서 할 일

1. `docs/notes/open-questions.md` B57-16·B57-17·B57-19의 "Bible D-행 대기"를 **D086~D089로 닫는다**.
2. `docs/HANDOFF.md`의 "Bible D-행 대기" 문구를 실제 D-번호로 바꾼다.
3. D088의 10개 로케일 초안은 [`review/README.md`](../review/README.md) 패킷으로 원어민 검수에 넘긴다.

## 8. D091 초안 — 네오 브루털리즘 테마의 지위 (2026-12-06~07, owner 붙여넣기 대기)

owner 요청("테마추가 네오 브루털리즘")으로 앱이 **opt-in 테마**를 배포한 뒤, 같은 날 owner가
"사용자 선택 나머지 권고로 승인"해 **앱 안에서 고르고 기억하는 설정**을 붙였다(2026-12-06
`eb9c6c7`). 이어 2026-12-07 owner가 "**네오브루털이 기본값으로**, 상단의 매장정보·테마·언어
영역이 정신없어 디자이너의 터치가 필요하다"고 요청해, **네오를 기본 외형**으로 두고 상단을
**매장 칩 한 줄**로 접었다(`713b7da`). 같은 날 후속 요청("언어와 테마 설정 각각 버튼으로 각각 처리
하자. 아이콘을 넣어서 알 수 있게 해줘")으로 통합 설정 시트를 폐기하고, **외형(반 채운 원)·
언어(지구본)·설치(아래 화살표) 세 아이콘 버튼**으로 분리했다(`d3c823a`). 정본에는 아직 테마가 라이트·다크
둘뿐이고(D083 Liquid Glass) 외형 설정 자체가 없으므로, 아래 행이 그 지위를 정본에 남긴다.
**owner 승인·붙여넣기 전에는 Bible을 고치지 않는다.**

```markdown
| D091 | 2026-12-07 | 06_Product/daiso-companion | Neubrutalism is the out-of-box appearance, and the appearance is shopper-selectable and remembered. In the one-line store header a store chip on the left is joined by three labelled icon buttons on the right — appearance, language and install (the last only when the platform offers it) — each opening its own sheet or, for install, the native prompt or the iOS guide; the appearance sheet holds the four-way choice — follow the system, light, dark, neubrutalism — and the language sheet holds the picker. A pick is stored locally so the next load opens in it; the first visit with no stored choice opens in neubrutalism regardless of the operating system, and choosing "follow the system" is stored as an explicit answer (not an absent key) so it still overrides that default. The `?theme=` parameter remains as a single-load override for review links and never overwrites the stored choice. Neubrutalism replaces D083's glass treatment rather than recolouring it — opaque tints, ink outlines, hard offset shadows, square corners, no blur — and pays for that added chrome out of the answer photo, so the answer screen keeps its above-the-fold contract. Dark is also expressible explicitly, so the system media query is scoped to the explicit-system case and an explicit dark restates the same palette. The six states, the copy, the three-row limit, the data contract, and every flow stay identical; it is a surface treatment plus one setting, not a product variant. | The owner asked for the style, then approved a shopper-facing choice rather than a developer-only opt-in, then asked for it as the default and for the crowded header to be folded into one row: an appearance control that is remembered is ordinary for a phone app, and the canon's "no settings surface" sentence was written before the owner asked for one. The shape stays minimal — one store chip, three icon entries, one storage key, no account, no sync — and the stored value still wins over the neubrutalism default. Whether the default appearance itself belongs in the product remains the owner's call; this row records the behaviour the app now ships. | junghun.seo |
```

**Bible에서 함께 고칠 곳**(승인 시): `Interface/availability-check.md` §5(테마 문장을 "**네오가 기본
외형**, 저장값·`?theme=`가 이기고, 상단 한 줄의 아이콘 버튼(외형 4지선다·언어·설치)에서 고르며
localStorage에 저장, '시스템 설정 따름'은 명시 저장값"으로), `Experience/availability-check.md`
§5(글래스 서술에 "네오 브루털리즘 테마에서는 대체됨" 1줄). 6상태·카피·플로우 문서는 **수정 없음**.

## 9. D092 초안 — 품절 카드가 약속한 "근처 매장 재고"와 Group B 미발행 (2026-12-09)

**제보**: owner가 "대안 보기가 여전히 이상하다"고 재지적. 라이브(390×844, 강남역점,
`세로형 밀폐용기 2.8 L`)에서 확인한 사실:
- Flow 1 품절 카드 본문은 Bible 그대로 **"지금은 품절이에요. 근처 매장 재고와 비슷한 상품을
  보여드릴게요."** 이고 `대안 보기`를 연다.
- Flow 3은 Group A(비슷한 상품)만 발행하고 **Group B(근처 매장)는 `NEARBY_LIVE = false`로
  미발행**(B50-2). 이 상품은 Group A도 비어 결과가 **"이 매장에는 비슷한 상품이 없어요"** 하나뿐.
- Group B가 "빈 그룹"이 아니라 **미발행**이라 `bothEmpty`가 성립하지 않아, Bible §4 Empty 목업의
  **"다이소몰에서 주문할 수 있어요." 행이 나오지 않는다**(Partial(a)로 렌더됨).
- 즉 사용자는 **약속을 보고 눌렀는데, 약속의 절반(근처 매장)은 애초에 발행되지 않는다.**

**앱에서 이미 고친 것(D-행 아님, 이 초안과 무관)**: Flow 3 본문 상단 정렬 + 하단 16px 거터,
빈 상태 "다른 이름으로 다시 검색"이 죽은 상품명 대신 입력창을 비우도록, 네오 테마에서 텍스트
링크가 버튼처럼 보이던 보더/그림자 제거. **카피와 발행범위는 그대로**다.

**owner가 고를 세 가지**:
- **A. Group B를 켠다**: B50-2의 데이터 질문(`hldyDt` 단일 샘플, A7 판매종료 scope, nearby
  임계값)이 닫히면 발행하고 **카피는 그대로** 둔다. 가장 정본에 가깝지만 선행조건이 남는다.
- **B. 카피를 좁힌다**: 품절 본문을 판매종료 본문처럼 **"비슷한 상품을 보여드릴게요."** 로
  바꾼다(근처 매장 약속 삭제). 가장 빠르고 약속-결과가 일치하지만, "근처 매장"은 Flow 3의
  정본 절반이라 Bible §2/Experience와 충돌하므로 **D-행으로 정본을 좁혀야** 한다.
- **C. 미발행을 숨기지 않는다**: Group B를 "아직 확인하지 않았어요" 같은 **명시적 미확인
  슬롯**으로 그리고, 둘 다 답이 없을 때 **다이소몰 행을 노출**한다. 약속을 유지하면서 거짓
  "없음"을 피하지만, 새 카피 키·상태가 필요하다(6상태 불변, 슬롯 문구만).

**권고**: A가 선행조건 때문에 늦어지면 **C** — "없다"고 단정하지 않고 "확인하지 못했다"고
말하는 것이 현재 데이터 현실과 가장 정직하다. 어느 쪽이든 앱은 owner 결정 전까지 Bible
문자열을 그대로 유지하고 이 초안만 남긴다.

```markdown
| D092 | 2026-12-09 | 06_Product/daiso-companion | The Success-out answer's promise of "nearby store stock and similar products" is narrowed to what the flow can actually issue. Production issues Group A (similar in-store items) only; Group B (the same product at nearby stores) stays withheld behind `NEARBY_LIVE = false` until its data questions close (B50-2), and a literal re-search of an exact product name can return no rows at all. The surface therefore never shows the nearby branch the sold-out card names, and because an unissued group is not an empty group, the both-empty mall row is suppressed too. Owner picks one: (A) turn Group B on when the data questions close and keep the copy; (B) change the out-of-stock body to promise only similar products, as the ended-sale body already does; (C) keep the copy but render the withheld nearby group as an explicit "not checked yet" line and show the mall row when no group answers. The six states, the three-row limit, the data contract and the flows are unchanged; this is a copy/scope decision, not a new surface. | Measured live 2026-12-09 at 390×844 (강남역점, `세로형 밀폐용기 2.8 L`): Flow 1 prints the nearby promise, the tap opens Flow 3, Group A is empty, Group B is withheld, and the empty ladder lists only the re-search. A promise the surface cannot keep reads as a broken screen; the honest fix is either to keep the promise (A/C) or to narrow it (B), and that choice belongs to the product, not the app. | junghun.seo |
```

**Bible에서 함께 고칠 곳**(owner 선택 후): `Experience/availability-check.md` §4와 `Interface/
availability-check.md` §4 Final copy table의 `Success out | Body` 행, `Interface/
alternative-discovery.md` §4 `Empty`(둘 다 답이 없을 때의 사다리)와 `Partial (a) one group empty`
(다른 그룹이 "미발행"일 때 무엇을 그리는지). 6상태·3행 상한·`NEARBY_LIVE` 기본값은 **이 행이
정하기 전까지 그대로**.
