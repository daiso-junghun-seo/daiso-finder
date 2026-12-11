# Bible D-행 초안 — owner 붙여넣기용 (2026-12-03)

> **문서 상태**: APP-SIDE DRAFT. **Product Bible은 agent에게 read-only다 — 이 문서는 Bible을 고치지
> 않았다.** 아래 표 행을 owner가 `../product-bible/09_Appendix/INDEX.md` §8 Decision Log Archive에
> 붙여넣고, 각 행이 가리키는 Bible 파일을 직접 수정한다. 근거·측정은 앱 저장소의 `docs/notes/`에 있다.
>
> 마지막 D-번호 = **D085**. D086 이후는 비어 있다(2026-12-03 확인). **2026-12-04 추가: D090**
> (D086~D089는 그대로, D090은 성공 카드 보조 `대안 보기`). **2026-12-06 추가: D091 초안**
> (네오 브루털리즘 테마의 지위 — 1차 opt-in 배포 후 owner가 **사용자 선택·저장**을 승인해 본문을
> 그 결정으로 고쳤고, **2026-12-07 owner가 네오를 기본값 + 상단 한 줄 설정 시트로 확정**해 다시
> 고쳤다. 정본 붙여넣기는 owner 대기). **2026-12-09 추가: D092** (품절 카드가 약속한
> "근처 매장 재고"가 `NEARBY_LIVE=false`로 발행되지 않는 문제 — owner가 **C(미발행 그룹을 이름
> 붙이고, 답이 없으면 다이소몰 행)** 로 결정. 앱 구현 완료, 정본 붙여넣기 대기).

## 0. 무엇을 붙여넣고, 무엇을 붙여넣지 않는가

| # | D-행 | 상태 | Bible에서 고칠 곳 |
|---|---|---|---|
| D086 | Flow 1 Empty의 카테고리 회복 (B1~B4) | 승인됨(owner 2026-12-01) | Experience/Interface/Engineering `availability-check.md` |
| D087 | 카테고리 라벨 다국어 = D069 확장 (B2) | 승인됨 | Interface `availability-check.md`(새 목록 표면) |
| D088 | 성공 카드 CTA `위치 보기` → `위치 안내` (B57-17) | 승인됨(owner 2026-12-03) | Interface `availability-check.md`, Interface `in-store-navigation.md` |
| D089 | Flow 3 유사도 = 리터럴 재검색 유지, 관계 모듈 미채택 (B57-19) | 승인됨(owner 2026-12-03) | **수정 없음** — 기록만(§4/§9가 이미 그 문장) |
| D090 | 재고 있음 성공 카드의 보조 `대안 보기` (B57-22) | 승인됨(owner 2026-12-04) | Experience/Interface/Engineering `alternative-discovery.md`, Interface `availability-check.md` |
| D091 | 네오 브루털리즘 테마의 지위 (B57-26) | **초안 — owner 붙여넣기 대기(네오 기본값·한 줄 헤더·분리 아이콘 버튼 반영)** | 승인 시 Experience/Interface `availability-check.md` §5(각 1줄) |
| D092 | 품절 카드의 "근처 매장 재고" 약속 vs Group B 미발행 (B50-2 연장) | 승인됨(owner 2026-12-09, **C**: 미발행 그룹 이름 + 빈 답에서 다이소몰 행) | Experience/Interface `availability-check.md` §4, Interface `alternative-discovery.md` §4 |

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

## 9. D092 — 품절 카드가 약속한 "근처 매장 재고"와 Group B 미발행 (owner 결정 C, 2026-12-09)

**제보**: owner가 "대안 보기가 여전히 이상하다"고 재지적. 라이브(390×844, 강남역점,
`세로형 밀폐용기 2.8 L`)에서 확인한 사실:
- Flow 1 품절 카드 본문은 Bible 그대로 **"지금은 품절이에요. 근처 매장 재고와 비슷한 상품을
  보여드릴게요."** 이고 `대안 보기`를 연다.
- Flow 3은 Group A(비슷한 상품)만 발행하고 **Group B(근처 매장)는 `NEARBY_LIVE = false`로
  미발행**(B50-2). 이 상품은 Group A도 비어 결과가 **"이 매장에는 비슷한 상품이 없어요"** 하나뿐.
- Group B가 "빈 그룹"이 아니라 **미발행**이라 `bothEmpty`가 성립하지 않아, Bible §4 Empty 목업의
  **"다이소몰에서 주문할 수 있어요." 행이 나오지 않는다**(Partial(a)로 렌더됨).
- 즉 사용자는 **약속을 보고 눌렀는데, 약속의 절반(근처 매장)은 애초에 발행되지 않는다.**

**owner 결정(2026-12-09)**: "권고대로" → **C. 미발행을 숨기지 않는다.** 품절 카드 카피는 그대로
두고(약속 유지), Flow 3이 묻지 않은 그룹을 **명시적으로 이름 붙이며**, 답이 하나도 없을 때
**다이소몰 행을 노출**한다. 6상태·3행 상한·`NEARBY_LIVE=false`·데이터 계약은 불변 — 슬롯 문구와
사다리 조건만 바뀐다.

**앱 구현(2026-12-09 `9b84774`)**: 빈 답(행 0)에서 Group B가 `withheld`면 문장 아래에
**`근처 매장 재고는 아직 확인하지 않았어요.`** 를 한 줄로 그리고(`p.alt-slot-status`), 사다리의
다이소몰 행은 `bothEmpty` 조건을 떼어 **빈 답이면 항상** 첫 칸에 둔다. 같은 문장을 라이브
리전에도 넣어 화면 낭독기가 "없음"만 듣지 않게 했다. **행이 있는 목록은 그대로** — 미발행
그룹은 목록에서 이름을 얻지 않는다(3행 상한·그룹 구조 유지, owner가 확장을 원하면 별도 결정).

**새 카피 키**: `ALT_NEARBY_NOT_CHECKED` (ko Bible 대기, 12로케일 앱 초안).
- ko: `근처 매장 재고는 아직 확인하지 않았어요.`
- en: `Nearby store stock has not been checked yet.`
- 나머지 10개 언어는 앱 초안이며 원어민 검수 대기(§D091 `APPEARANCE_*`와 같은 취급). 매치
  토큰 없음(D069 무관).

```markdown
| D092 | 2026-12-09 | 06_Product/daiso-companion | The Success-out answer keeps its promise of "nearby store stock and similar products", and the flow names the branch it did not ask instead of implying it found nothing. Production issues Group A (similar in-store items) only; Group B (the same product at nearby stores) stays withheld behind `NEARBY_LIVE = false` until its data questions close (B50-2). Because an unissued group is not an empty group, the empty answer adds one line — `근처 매장 재고는 아직 확인하지 않았어요.` — and the mall row appears whenever no issued group answers, not only when both groups came back empty. A list that already carries rows keeps its group anatomy: the withheld branch is not named there. The six states, the three-row limit, the data contract and the flows are unchanged; this is a copy/scope decision, not a new surface. | Measured live 2026-12-09 at 390×844 (강남역점, `세로형 밀폐용기 2.8 L`): Flow 1 prints the nearby promise, the tap opens Flow 3, Group A is empty, Group B is withheld, and the empty ladder listed only the re-search. A promise the surface cannot keep reads as a broken screen; naming the unasked branch and offering the mall keeps the promise without claiming a search that never ran. Owner chose C on 2026-12-09. | junghun.seo |
```

**Bible에서 함께 고칠 곳**: `Interface/alternative-discovery.md` §4 `Empty` 목업·문장에 미확인
슬롯 한 줄과 "답이 하나도 없으면 다이소몰 행"을 추가, `§4 Partial (a)`에 "미발행 그룹은 빈 그룹이
아니다 — 빈 답에서만 이름을 얻고, 행이 있는 목록에서는 이름을 얻지 않는다"를 명시. Final copy
table에 `Empty | Not-checked slot | 근처 매장 재고는 아직 확인하지 않았어요.` 행 추가.
`Interface/availability-check.md` §4의 `Success out | Body`는 **그대로**(약속 유지). 6상태·3행
상한·`NEARBY_LIVE` 기본값은 불변.

## 10. D093 — 외형 기본값 = 시스템, 라이트/다크는 새 머티리얼 (owner 결정, 2026-12-10)

**요청**: owner가 "리퀴드 글래스 테마를 적용하고 Apple HIG 기준으로 레이아웃을 다시 보라"고
지시했고, 2026-12-10에 4건을 결정했다 — G3(격리 스파이크 후 결정), T1(밝게/어둡게를 새
머티리얼로 렌더, 기본값은 시스템 따름), 범위 전체, 시그니처(가격표 레드 탭) 유지.

**정본과의 충돌**: D091은 네오 브루털리즘을 기본값으로 못박았다(`DEFAULT_THEME =
'neobrutalism'`, 2026-12-07). T1은 그 기본값을 **시스템 따름**으로 되돌리고, 라이트/다크가
D083의 경계 있는 유리가 아니라 새 머티리얼로 렌더된다고 정한다.

**앱 구현(2026-12-10~11)**: `DEFAULT_THEME = 'system'`, `resolveTheme`가 미선택 시 `null`
(→ `data-theme` 속성 없음 → `prefers-color-scheme`). 시트 4택·저장값·`?theme=` 단일 로드
우선순위는 그대로. 유리는 한 줄 헤더·하단 독·시트에만 남고 답 카드는 매트 콘텐츠 표면이다
(`liquid-glass.md › The two layers`).

```markdown
| D093 | 2026-12-10 | 06_Product/daiso-companion | The out-of-box appearance becomes "follow the system" instead of neubrutalism, superseding the default clause of D091; the four-way picker (follow the system, light, dark, neubrutalism) is unchanged and no fifth theme is added. The light and dark choices now render the new material instead of D083's bounded glass, so the picker needs no new label in any of the twelve locales and no copy key is added. The material is confined to the functional layer ? the one-line store header, the bottom search/scan dock, and the sheets ? while answer cards, list rows and the page ground stay on an opaque content surface, because glass over a content container blurs the hierarchy it exists to create. Neubrutalism keeps its own grammar (ink outlines, hard offset shadows, square corners, no blur) and is reached only by a stored pick or the picker. The stored choice, the `?theme=` single-load override and the precedence rule are untouched; only the default and the rendering of light/dark change. The six states, the copy, the three-row limit, the data contract and every flow stay identical. | Apple's own rule is that the material belongs to floating controls and navigation, not to content containers. Making it a fifth theme would double the palette matrix (new material and neubrutalism, each in light and dark) without adding a choice a shopper can meaningfully evaluate, and an app-specific appearance picker beyond light/dark runs against `dark-mode.md › Best practices`. Rendering it as the light/dark pair keeps four options, keeps every locale's copy unchanged, and lets the out-of-box state be the OS?which is what a first-time visitor expects. | junghun.seo |
```

**Bible에서 함께 고칠 곳**: `Interface/availability-check.md` §5(외형)와
`Interface/alternative-discovery.md` §5의 "OS 추종 라이트/다크 둘뿐" 서술에 **"앱 내 4택
(시스템·밝게·어둡게·네오 브루털리즘), 기본값 = 시스템"** 을 추가. `shared/`의 D083 글래스
서술에 "유리는 기능 크롬에만, 답 카드는 불투명 표면" 1줄. 6상태·카피·플로우 문서는 **수정 없음**.

## 11. D094 — 답 카드는 내용 높이, 기본 화면은 독까지 (owner 결정, 2026-12-10)

**제보·실측**: 배포 `9b84774`에서 390×844 기준 Success 카드가 마지막 요소보다 **68px** 길고,
Flow 3 빈 답 카드가 상태 블록보다 **461px** 길었다(카드 750px, 블록 185px). 기본 화면은
390×844에서 **257px** 띠가 비어 있었다.

**앱 구현(2026-12-11)**: `.answer-card`가 `flex: 0 1 auto`로 내용에서 끝난다. 기본 화면은
`.surface-content > .how-it-works:nth-last-child(2)`가 독까지 자라고 3단계를 `space-between`으로
분배한다(최근 검색·최근 본 행이 끼면 늘어나지 않는다). 독은 모든 상태에서 안전영역 위 16px에
계속 떠 있다. **계획 §3 P2의 "320px에서 독이 3단계를 19px 덮는다"는 재측정 결과 결함이
아니었다** — 최대 스크롤에서 3단계 bottom이 독 top 위에 있고(320×568: 486 < 496),
`padding-block-end` 예약은 375×667의 "스크롤 0" e2e 계약을 깨므로 넣지 않았다.

```markdown
| D094 | 2026-12-10 | 06_Product/daiso-companion | The answer card sizes to its content in every answer state and stops stretching to the bottom of the viewport, and the Default screen's walkthrough panel grows to meet the floating dock so the entry screen carries no unexplained band. Measured before the change at 390×844: the Success-out card ran 68px past its last element, the Flow 3 empty answer ran 461px past its state block, and the Default screen left a 257px empty band. The card keeps its role as the single dominant element (L1) and keeps its top alignment; it simply ends where its content ends, with the page ground carrying the remainder. The walkthrough grows only while it sits directly above the dock, so recent-search and recently-viewed rows never get pushed past the fold. The dock still floats 16px above the safe area in every state, and no scroll container reserves extra bottom padding for it (the 320px measurement that suggested an overlap did not reproduce at maximum scroll). The six states, the copy, the three-row limit and the flows are unchanged. | A container that continues past its content reads as an accident, not as structure, and a screen whose bottom third is empty makes the floating dock read as abandoned rather than as chrome. Growing the panel only in the one position where nothing follows it keeps the fix from becoming a CLS source on screens that do have recent rows. | junghun.seo |
```

**Bible에서 함께 고칠 곳**: `Interface/availability-check.md` §2 IA 표 또는 §5 레이아웃
문단에 "답 카드 높이 = 내용 높이(뷰포트를 채우지 않는다)", "기본 상태의 3단계 패널은 독까지
자란다"를 명시. 6상태·카피·3행 상한은 불변.
