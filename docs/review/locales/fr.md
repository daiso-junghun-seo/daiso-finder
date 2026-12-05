# Français 카피 검수 — `fr`

앱 UI 문구의 원어민 검수용 패킷. **ko = Bible 원문**, **en = 참조 초안**, **fr = 검토 대상**.

> 생성: `node scripts/export-locale-review.mjs`. 손으로 고치지 않는다 — 원본은
> `src/i18n/*.ts` · `src/ui/copy.ts`이고 이 문서는 그 렌더 결과다.

## 검수 규칙 (Bible D069 + 앱 규칙)

1. **번역하면 안 되는 것(매치 토큰)**: 상품명, 매장명, 상표, 가격, 층·구역(`3F`·`No. 12`)의
   **숫자와 기호**. 조사·어순만 번역한다. 예: `3F · No. 12`의 숫자는 그대로.
2. **화면 문장은 짧고 중립적이어야 한다.** 판촉·감탄·과장 금지(Anti-goal 2). 부정적 답
   (없음/품절)에서 정서적 압박을 만들지 않는다.
3. **해요체/격식체 일관성**: 같은 화면 안에서 말투가 섞이면 지적한다.
4. **플레이스홀더(`{count}` 등) 위치와 개수는 바꿔도 되지만, 토큰 자체는 지우지 않는다.**
   위 "샘플 렌더" 열은 실제 치환 결과다 — 문장이 자연스러운지 이 열로 판단한다.
5. **판정 표기**: 각 항목 옆에 `OK` / `수정: <제안>` / `질문: <내용>` 중 하나를 적는다.

## 이 패킷의 범위와 한계

- 상수 문자열과 **문장 템플릿의 고정 인자 렌더**를 담는다. 인자가 바뀌어도 문장 구조는 같다.
- 숫자·날짜·거리·가격의 **로케일 포맷**은 `src/ui/format.ts`가 담당하며 이 표에는 결과만 보인다.
- 화면 배치·줄바꿈·말줄임은 여기서 판단할 수 없다(실기기/스크린샷 필요).
- 번역을 고치면 `src/i18n/<locale>.ts`의 해당 키를 바꾸고 이 스크립트를 다시 돌린다. Bible
  비준 문구는 앱이 아니라 Bible에서 온다 — 이 패킷은 **초안 검수**용이다.

## 1. 상수 문자열

| key | ko (원문) | en (참조) | fr (검토 대상) | 판정 |
|---|---|---|---|---|
| `ADD_TO_CART_BUTTON` | 담기 | Add | Ajouter |  |
| `ALT_BACK_LABEL` | 뒤로 | Back | Retour |  |
| `ALT_EMPTY_BOTH` | 이 매장과 근처 매장 모두에서 찾지 못했어요. | We could not find it in this store or in nearby stores. | Introuvable dans ce magasin et à proximité. |  |
| `ALT_EMPTY_MALL` | 다이소몰에서 주문할 수 있어요. | You can order it from Daisomall. | Vous pouvez commander sur Daisomall. |  |
| `ALT_EMPTY_RESEARCH` | 다른 이름으로 다시 검색해 보세요. | Try searching with a different name. | Essayez un autre nom. |  |
| `ALT_EMPTY_STAFF` | 직원에게 문의해 주세요. | Please ask a staff member. | Demandez au personnel. |  |
| `ALT_ERROR_BODY` | 대안을 불러오지 못했어요. | Could not load alternatives. | Impossible de charger les alternatives. |  |
| `ALT_ERROR_RETRY` | 다시 시도 | Try again | Réessayer |  |
| `ALT_ERROR_STAFF` | 직원에게 문의해 주세요. | Please ask a staff member. | Demandez au personnel. |  |
| `ALT_LOADING_BOTH` | 비슷한 상품과 근처 매장 재고를 확인하고 있어요… | Checking similar items and nearby store stock… | Vérification des produits similaires et du stock des magasins à proximité… |  |
| `ALT_LOADING_NEARBY` | 근처 매장 재고를 확인하고 있어요… | Checking nearby store stock… | Vérification du stock des magasins à proximité… |  |
| `ALT_LOADING_SIMILAR` | 비슷한 상품을 확인하고 있어요… | Checking similar items… | Vérification des produits similaires… |  |
| `ALT_NEARBY_EMPTY` | 근처 매장에는 재고가 없어요. | No nearby store has it in stock. | Aucun magasin à proximité ne le propose. |  |
| `ALT_NEARBY_FAILED` | 근처 매장 재고는 확인하지 못했어요. 다시 시도해 주세요. | Could not check nearby store stock. Please try again. | Impossible de vérifier le stock à proximité. Réessayez. |  |
| `ALT_NEARBY_HEADING` | 이 상품이 있는 근처 매장 | Nearby stores that have this item | Magasins à proximité qui l’ont |  |
| `ALT_REASON_DISCONTINUED` | 판매가 끝난 상품이에요 | This product has been discontinued | Produit arrêté |  |
| `ALT_REASON_FLOW2` | 선반에서 찾지 못했어요 | Not found on the shelf | Introuvable en rayon |  |
| `ALT_REASON_FRANCHISE` | 가맹점이라 재고를 확인할 수 없어요 | This is a franchise store, so stock cannot be checked | Franchise : stock non vérifiable |  |
| `ALT_REASON_IN_STOCK` | 다른 상품을 보고 있어요 | Looking at other products | Vous regardez d’autres produits |  |
| `ALT_REASON_NOT_CARRIED` | 이 매장에서는 팔지 않는 상품이에요 | This store does not carry this product | Ce magasin ne le vend pas |  |
| `ALT_REASON_TEMPORARILY_OUT` | 지금은 품절이에요 | It is out of stock right now | Rupture de stock actuelle |  |
| `ALT_SIMILAR_EMPTY` | 이 매장에는 비슷한 상품이 없어요. | No similar items in this store. | Aucun produit similaire dans ce magasin. |  |
| `ALT_SIMILAR_FAILED` | 비슷한 상품은 확인하지 못했어요. 다시 시도해 주세요. | Could not check similar items. Please try again. | Impossible de vérifier les produits similaires. Réessayez. |  |
| `ALT_SIMILAR_HEADING` | 이 매장에 있는 비슷한 상품 | Similar items in this store | Produits similaires dans ce magasin |  |
| `ALT_SLOT_RETRY` | 다시 시도 | Try again | Réessayer |  |
| `ALT_STORE_CARD_CLOSED` | 오늘은 휴무예요 | Closed today | Fermé aujourd'hui |  |
| `ALT_STORE_CARD_IN_STOCK` | 재고 있어요 | In stock | En stock |  |
| `CART_ADDED_NOTICE` | 장바구니에 담았어요 | Added to your list | Ajouté à la liste |  |
| `CART_CLOSE` | 닫기 | Close | Fermer |  |
| `CART_COPIED` | 복사했어요 | Copied | Copié |  |
| `CART_COPY_FAILED` | 복사하지 못했어요. 아래 텍스트를 직접 선택해 주세요. | Could not copy. Select the text below by hand. | Copie impossible. Sélectionnez le texte ci-dessous manuellement. |  |
| `CART_EMPTY_NOTE` | 아직 담은 상품이 없어요. 답 카드에서 담기를 눌러 보세요. | Nothing here yet. Press Add on an answer card. | Rien pour l’instant. Appuyez sur « Ajouter » sur la carte de résultat. |  |
| `CART_EXPORT_BUTTON` | 내보내기 | Export | Exporter |  |
| `CART_EXPORT_TEXT_LABEL` | 내보낸 내용 | Exported text | Texte exporté |  |
| `CART_IMPORT_BUTTON` | 가져오기 | Import | Importer |  |
| `CART_IMPORT_CONFIRM` | 불러오기 | Load | Charger |  |
| `CART_IMPORT_FAILED` | 가져오지 못했어요. 복사한 내용이 맞는지 확인해 주세요. | Could not load it. Check the copied text. | Chargement impossible. Vérifiez le texte copié. |  |
| `CART_IMPORT_LABEL` | 가져올 내용 붙여넣기 | Paste exported text | Collez le texte exporté |  |
| `CART_MATCH_ALREADY_HERE` | 지금 매장에 모든 품목이 있어요. | This store has every item. | Le magasin actuel possède tous les articles. |  |
| `CART_MATCH_BUTTON` | 주변 매장 재고 확인 | Check nearby stock | Vérifier le stock à proximité |  |
| `CART_MATCH_CURRENT_STORE` | 현재 매장 | Current store | Magasin actuel |  |
| `CART_MATCH_FULL_TITLE` | 모든 품목이 있는 매장 | Store with every item | Magasin avec tous les articles |  |
| `CART_MATCH_HINT` | 이 목록의 품목이 모두 있는 가장 가까운 매장을 찾아드려요. | We will find the nearest store that has every checked item. | Nous chercherons le magasin le plus proche qui possède tous les articles cochés. |  |
| `CART_MATCH_LOADING` | 주변 매장 재고를 확인하고 있어요… | Checking stock at nearby stores… | Vérification du stock des magasins proches… |  |
| `CART_MATCH_NEARBY_UNAVAILABLE` | 주변 매장을 찾지 못해 현재 매장만 확인했어요. | Could not find nearby stores, so only this store was checked. | Aucun magasin proche trouvé : seul le magasin actuel a été vérifié. |  |
| `CART_MATCH_NONE_CHECKED` | 확인할 품목을 하나 이상 체크해 주세요. | Check at least one item to look up. | Cochez au moins un article à vérifier. |  |
| `CART_MATCH_NO_FULL` | 모든 품목이 있는 주변 매장을 찾지 못했어요. 아래 매장에서 일부만 살 수 있어요. | No nearby store has every item. You can buy some of them at the stores below. | Aucun magasin proche n’a tous les articles. Vous pouvez en acheter une partie dans les magasins ci-dessous. |  |
| `CART_MATCH_PARTIAL_TITLE` | 일부만 있는 매장 | Stores with some items | Magasins avec une partie des articles |  |
| `CART_MATCH_SWITCH` | 여기서 장보기 | Shop here | Acheter ici |  |
| `CART_PURPOSE` | 장바구니는 결제가 아니라, 이 매장에서 살 품목을 적어 두는 목록이에요. | This list is a shopping planner, not a checkout. It records what to buy at the store. | Cette liste n’est pas un paiement : c’est un mémo des articles à acheter en magasin. |  |
| `CART_QTY_DECREASE` | 수량 줄이기 | Decrease quantity | Diminuer la quantité |  |
| `CART_QTY_INCREASE` | 수량 늘리기 | Increase quantity | Augmenter la quantité |  |
| `CART_REMOVE_BUTTON` | 삭제 | Remove | Retirer |  |
| `CART_SHARE_BUTTON` | 공유하기 | Share | Partager |  |
| `CART_SHARE_TEXT_LABEL` | 공유할 내용 | Text to share | Texte à partager |  |
| `CART_SNAPSHOT_NOTE` | 담을 당시 정보예요. 오늘 재고는 다시 확인해 주세요. | Saved info from when you added it. Check again for today’s stock. | Informations au moment de l’ajout. Vérifiez le stock du jour. |  |
| `CART_TITLE` | 장바구니 | Shopping list | Liste de courses |  |
| `CART_UNCHECKED_MARK` | (합계 제외) | (excluded) | (hors total) |  |
| `CATEGORY_ENTRY_BUTTON` | 카테고리로 찾기 | Browse by category | Parcourir par catégorie |  |
| `CATEGORY_LIST_EMPTY` | 지금은 보여드릴 카테고리가 없어요. | No categories to show right now. | Aucune catégorie à afficher. |  |
| `CATEGORY_LIST_ERROR` | 카테고리를 불러오지 못했어요. | Couldn't load categories. | Impossible de charger les catégories. |  |
| `CATEGORY_LIST_TITLE` | 어떤 종류를 찾으세요? | What kind of item? | Quel type d'article ? |  |
| `CATEGORY_RESULTS_EMPTY` | 이 카테고리 상품 중 이 매장에 있는 것을 찾지 못했어요. | Nothing in this category is at this store right now. | Rien de cette catégorie dans ce magasin. |  |
| `CATEGORY_RESULTS_OTHER` | 다른 카테고리 보기 | See other categories | Voir d'autres catégories |  |
| `DEFAULT_HEADLINE` | 이 매장에 있는지 바로 확인해 보세요 | Check if this store has it | Vérifiez la disponibilité dans ce magasin |  |
| `DEFAULT_SUBHEAD` | 바코드를 스캔하거나 상품명을 입력해 보세요 | Scan a barcode or type a product name. | Scannez le code-barres ou saisissez le nom du produit. |  |
| `ERROR_CACHED_BANNER` | 지금 연결이 원활하지 않아요. 마지막으로 확인된 정보를 보여드릴게요. | Connection is unstable. Showing the last confirmed information. | Connexion instable. Affichage des dernières informations confirmées. |  |
| `ERROR_NO_CACHE_BODY` | 지금 연결이 원활하지 않아요. 다시 시도하거나 매장 직원에게 문의해 주세요. | Connection is unstable. Please try again or ask store staff. | Connexion instable. Réessayez ou demandez au personnel. |  |
| `HOW_IT_WORKS_LABEL` | 이렇게 찾아요 | How it works | Comment ça marche |  |
| `HOW_IT_WORKS_LOCATE` | 층·구역 안내로 매장에서 바로 찾아요 | Follow the floor and zone to find it | Suivez l'indication d'étage et de zone pour le trouver |  |
| `HOW_IT_WORKS_SCAN` | 바코드를 스캔하거나 상품명을 검색해요 | Scan a barcode or search by product name | Scannez le code-barres ou recherchez par nom |  |
| `HOW_IT_WORKS_STOCK` | 이 매장과 주변 매장의 재고를 확인해요 | Check stock here and at nearby stores | Vérifiez le stock ici et dans les magasins proches |  |
| `INSTALL_BUTTON` | 앱 설치 | Install app | Installer l'application |  |
| `INSTALL_GUIDE_NOTE` | 홈 화면의 DAISO Finder 아이콘으로 바로 열 수 있어요. | Open DAISO Finder from the icon on your Home Screen. | Ouvrez DAISO Finder depuis l'icône de l'écran d'accueil. |  |
| `INSTALL_GUIDE_STEP_ADD` | '홈 화면에 추가'를 선택하세요. | Choose 'Add to Home Screen'. | Choisissez « Sur l’écran d’accueil ». |  |
| `INSTALL_GUIDE_STEP_SHARE` | 공유 버튼을 누르세요. | Tap the Share button. | Touchez le bouton Partager. |  |
| `INSTALL_GUIDE_TITLE` | 홈 화면에 추가 | Add to Home Screen | Ajouter à l'écran d'accueil |  |
| `LIVE_FRESHNESS_CAPTION` | 방금 확인한 재고예요 | Just checked | Vérifié à l'instant |  |
| `LOADING_CARD_COPY` | 이 매장 재고를 확인하고 있어요… | Checking this store’s stock… | Vérification du stock de ce magasin… |  |
| `LOADING_DELAY_LINE` | 연결이 느려서 확인이 조금 걸리고 있어요. | The connection is slow, taking a little longer. | La connexion est lente, cela prend un peu plus de temps. |  |
| `LOCALE_GROUP_LABEL` | 표시 언어 | Display language | Langue d'affichage |  |
| `NAV_BACK_LABEL` | 뒤로 | Back | Retour |  |
| `NAV_LOCATION_LABEL` | 위치 | Location | Emplacement |  |
| `NAV_MISSING_LINK` | 못 찾겠어요 | Can’t find it | Je ne le trouve pas |  |
| `NAV_PHOTO_MISSING_NOTE` | 상품 사진이 없어요. 이름과 가격으로 확인해 주세요. | No product photo. Please confirm by name and price. | Pas de photo du produit. Vérifiez par le nom et le prix. |  |
| `NAV_RECOVERY_STILL_BODY` | 재고는 아직 있다고 나오는데, 선반에 없다면 직원에게 문의해 주세요. | Our data says it is still in stock. If it is not on the shelf, please ask staff. | Les données indiquent qu'il est toujours en stock. S'il n'est pas en rayon, demandez au personnel. |  |
| `NAV_SOLD_OUT_BODY` | 방금 다시 확인해 보니 품절됐어요. | Just checked again — it is now out of stock. | Vérification à l’instant : rupture de stock. |  |
| `PARTIAL_FRANCHISE_BODY` | 상품은 취급하지만, 가맹점이라 재고를 확인할 수 없어요. 직원에게 문의해 주세요. | This store carries it, but as a franchise we cannot check stock. Please ask staff. | Le magasin le vend, mais étant une franchise, le stock ne peut pas être vérifié. Demandez au personnel. |  |
| `PARTIAL_FRANCHISE_CTA` | 근처 매장 보기 | See nearby stores | Voir les magasins à proximité |  |
| `PARTIAL_NO_LOCATION_CTA` | 다시 확인 | Retry | Réessayer |  |
| `PARTIAL_NO_LOCATION_NOTE` | 위치 정보가 없어요. 직원에게 위치를 문의해 주세요. | No location info. Please ask staff where it is. | Pas d'information d'emplacement. Demandez au personnel. |  |
| `PARTIAL_STALE_CACHE_CTA` | 다시 확인 | Retry | Réessayer |  |
| `RECENT_SEARCHES_LABEL` | 최근 검색 | Recent | Recherches récentes |  |
| `RECENT_VIEWS_LABEL` | 최근 본 상품 | Recently viewed | Consultés récemment |  |
| `RESULTS_NOTICE` | 검색 결과예요. 바코드를 스캔하면 더 정확해요. | These are search results. Scanning is more accurate. | Ce sont des résultats de recherche. Le scan est plus précis. |  |
| `RETRY_BUTTON` | 다시 확인 | Retry | Réessayer |  |
| `SCAN_AIM_GUIDE` | '계산바코드' 표시 옆 사각형 코드를 네모에 꽉 채워 주세요. | Fill the frame with the square code next to '계산바코드'. | Placez le code carré à côté de '계산바코드' dans le cadre. |  |
| `SCAN_AIM_GUIDE_TOKEN` | '계산바코드' | '계산바코드' | '계산바코드' |  |
| `SCAN_BUTTON_LABEL` | 바코드 스캔 | Scan | Scanner |  |
| `SCAN_FAILED` | 지금은 스캔할 수 없어요. 상품명으로 검색해 보세요. | Cannot scan right now. Please search by product name. | Scan impossible pour le moment. Recherchez par nom de produit. |  |
| `SCAN_HINT` | 바코드가 잘 안 읽히면 상품명으로 검색해 보세요. | If the barcode will not read, please search by product name. | Si le code-barres ne se lit pas, recherchez par nom de produit. |  |
| `SCAN_PERMISSION_DENIED` | 카메라를 사용할 수 없어요. 상품명으로 검색해 보세요. | Camera unavailable. Please search by product name. | Caméra indisponible. Recherchez par nom de produit. |  |
| `SCAN_UNSUPPORTED` | 이 브라우저에서는 바코드 스캔을 쓸 수 없어요. 상품명으로 검색해 보세요. | This browser cannot scan barcodes. Please search by product name. | Ce navigateur ne peut pas scanner de codes-barres. Recherchez par nom de produit. |  |
| `SEARCH_INPUT_LABEL` | 상품 검색 | Search products | Rechercher des produits |  |
| `SEARCH_PLACEHOLDER` | 상품명 또는 바코드 스캔 | Product name or scan barcode | Nom du produit ou scanner le code |  |
| `STORE_CHANGE_BUTTON` | 매장 변경 | Change store | Changer de magasin |  |
| `STORE_SELECT_CLOSE` | 닫기 | Close | Fermer |  |
| `STORE_SELECT_NEARBY_HEADER` | 가까운 매장 | Nearby stores | Magasins à proximité |  |
| `STORE_SELECT_NO_LOCATION_NOTE` | 위치를 사용할 수 없어요. 매장명이나 지역명으로 검색해 주세요. | Location unavailable. Please search by store or area name. | Localisation indisponible. Recherchez par magasin ou quartier. |  |
| `STORE_SELECT_SEARCH_PLACEHOLDER` | 매장명 또는 지역명으로 검색 | Search by store or area name | Rechercher par magasin ou quartier |  |
| `STORE_SELECT_TITLE` | 매장 선택 | Select store | Choisir un magasin |  |
| `SUCCESS_ENDED_BODY` | 판매가 끝난 상품이에요. 비슷한 상품을 보여드릴게요. | This product has been discontinued. We can show similar items. | Ce produit n'est plus fabriqué. Vous pouvez voir des produits similaires. |  |
| `SUCCESS_ENDED_CTA` | 대안 보기 | See alternatives | Voir les alternatives |  |
| `SUCCESS_IN_STOCK_CTA` | 위치 안내 | Location guidance | Guide en magasin |  |
| `SUCCESS_IN_STOCK_STATUS` | 이 매장에 있어요 | In stock at this store | Disponible dans ce magasin |  |
| `SUCCESS_NOT_CARRIED_BODY` | 이 매장에서는 팔지 않는 상품이에요. 근처 매장을 보여드릴게요. | This store does not carry this product. We can show nearby stores. | Ce magasin ne vend pas ce produit. Vous pouvez voir les magasins à proximité. |  |
| `SUCCESS_NOT_CARRIED_CTA` | 근처 매장 보기 | See nearby stores | Voir les magasins à proximité |  |
| `SUCCESS_OUT_BODY` | 지금은 품절이에요. 근처 매장 재고와 비슷한 상품을 보여드릴게요. | Out of stock for now. We can show nearby stock and similar items. | Rupture de stock pour le moment. Vous pouvez voir le stock à proximité et des produits similaires. |  |
| `SUCCESS_OUT_CTA` | 대안 보기 | See alternatives | Voir les alternatives |  |
| `SUCCESS_OUT_SECONDARY_CTA` | 재입고 알림 | Restock alerts | Alerte de réapprovisionnement |  |
| `SUCCESS_RESTOCKING_CTA` | 재입고 알림 | Restock alerts | Alerte de réapprovisionnement |  |

## 2. 문장 템플릿 (고정 인자 샘플 렌더)

> 샘플 인자는 고정이다. 실제 화면에서는 값만 달라지고 문장 구조는 같다.

| key | 샘플 인자 | ko (원문) | en (참조) | fr (검토 대상) | 판정 |
|---|---|---|---|---|---|
| `altClosingLabel` | `('21:30')` | 오후 9시까지 영업 | Open until 9 PM | Ouvert jusqu'à 21:30 |  |
| `altLoadingLine` | `({ similar: true, nearby: true })` | 비슷한 상품과 근처 매장 재고를 확인하고 있어요… | Checking similar items and nearby store stock… | Vérification des produits similaires et du stock des magasins à proximité… |  |
| `altMapLinkLabel` | `('서울 강남구 강남대로 396')` | 서울 강남구 강남대로 396 — 지도 앱에서 열기 | 서울 강남구 강남대로 396 — open in maps | 서울 강남구 강남대로 396 — ouvrir dans la carte |  |
| `altNearbyRowLabel` | `('강남역점', 350, '21:30', false)` | 강남역점 · 350m · 오후 9시까지 영업 · 재고 있어요 | 강남역점 · 350m · Open until 9 PM · In stock | 강남역점 · 350m · Ouvert jusqu'à 21:30 · En stock |  |
| `altSimilarRowLabel` | `({ productName: '마미케어 바다포도 스킨팩', price: 5000, qtyUpperBound: 2, locations: [{ floor: '3', zone: '12' }] }, { lowQtyCutoff: 3 })` | 마미케어 바다포도 스킨팩 · 5,000원 · 3층 12번 · 재고 2개 이하 · 방금 확인 | 마미케어 바다포도 스킨팩 · ₩5,000 · 3F · No. 12 · 2 or fewer left · just checked | 마미케어 바다포도 스킨팩 · ₩5,000 · 3F · No. 12 · il en reste 2 ou moins |  |
| `altStaleBody` | `(rel)` | 오늘 재고는 확인하지 못했어요 — 오늘 오후 1시 기준이에요. | Today's stock could not be checked — as of Today, 1 PM. | Stock du jour non vérifiable — données de aujourd’hui 13 h. |  |
| `altStoreCardHeading` | `('강남역점', 350)` | 강남역점에 있어요 · 350m | 강남역점 has it · 350m | 강남역점 l’a · 350m |  |
| `cachedFreshnessCaption` | `(rel)` | 오늘 오후 1시에 확인한 정보예요 | Checked Today, 1 PM | Vérifié aujourd’hui 13 h |  |
| `cartCheckLabel` | `('스킨팩')` | 스킨팩 합계에 포함 | Include 스킨팩 in total | Inclure 스킨팩 dans le total |  |
| `cartImportCrossStoreLabel` | `(1)` | 1개 상품을 불러왔어요. 다른 매장에서 담은 위치는 표시하지 않아요. | Loaded 1 items. Shelf locations from the other store were cleared. | 1 articles chargés. Les emplacements de l'autre magasin ont été effacés. |  |
| `cartImportDoneLabel` | `(2)` | 2개 상품을 불러왔어요 | Loaded 2 items | 2 articles chargés |  |
| `cartLinkLabel` | `(2, 5000)` | 장바구니 2개 · 5,000원 | List 2 · ₩5,000 | Liste 2 · ₩5,000 |  |
| `cartMatchCoverage` | `(2, 3)` | 2/3 | 2/3 | 2/3 |  |
| `cartMatchLimitNote` | `(5)` | 한 번에 5개 품목까지만 확인해요. | Up to 5 items are checked at a time. | 10 articles maximum sont vérifiés à la fois. |  |
| `cartMatchMissingLabel` | `('스킨팩, 휴지')` | 없는 품목: 스킨팩, 휴지 | Missing: 스킨팩, 휴지 | Manquants : 스킨팩, 휴지 |  |
| `cartMatchStoreRow` | `('강남역점', 350)` | 강남역점 · 350m | 강남역점 · 350m | 강남역점 · 350m |  |
| `cartMatchSwitchLabel` | `('강남역점')` | 강남역점에서 장보기 | Shop at 강남역점 | Acheter à 강남역점 |  |
| `cartMatchUnknownLabel` | `('휴지')` | 확인하지 못한 품목: 휴지 | Could not check: 휴지 | Non vérifiés : 휴지 |  |
| `cartOtherStoresLabel` | `(2)` | 다른 매장 리스트 2곳 | Lists in 2 other stores | Listes dans 2 autres magasins |  |
| `cartQtyText` | `(2)` | 2개 | 2 | 2 |  |
| `cartTotalLabel` | `(5000)` | 합계 5,000원 | Total ₩5,000 | Total ₩5,000 |  |
| `emptyBody` | `('스킨팩')` | '스킨팩'(으)로 등록된 상품을 찾지 못했어요. 바코드를 스캔하거나 다른 이름으로 검색해 보세요. | No product registered as '스킨팩'. Scan the barcode or try another name. | Aucun produit enregistré sous « 스킨팩 ». Scannez le code-barres ou essayez un autre nom. |  |
| `extraPositionsLabel` | `(3)` | 다른 위치 3곳 더 ▾ | 3 more locations ▾ | 3 autres emplacements ▾ |  |
| `factsFor` | `({ kind })` | inStock: 이 매장에 있어요 / 위치 안내 · temporarilyOut: 지금은 품절이에요. 근처 매장 재고와 비슷한 상품을 보여드릴게요. / 대안 보기 · discontinued: 판매가 끝난 상품이에요. 비슷한 상품을 보여드릴게요. / 대안 보기 · notCarried: 이 매장에서는 팔지 않는 상품이에요. 근처 매장을 보여드릴게요. / 근처 매장 보기 · restockArriving: 2026-12-10 전후에 들어올 예정이에요. / 재입고 알림 | inStock: In stock at this store / Location guidance · temporarilyOut: Out of stock for now. We can show nearby stock and similar items. / See alternatives · discontinued: This product has been discontinued. We can show similar items. / See alternatives · notCarried: This store does not carry this product. We can show nearby stores. / See nearby stores · restockArriving: Expected around 2026-12-10. / Restock alerts | inStock: Disponible dans ce magasin / Guide en magasin · temporarilyOut: Rupture de stock pour le moment. Vous pouvez voir le stock à proximité et des produits similaires. / Voir les alternatives · discontinued: Ce produit n'est plus fabriqué. Vous pouvez voir des produits similaires. / Voir les alternatives · notCarried: Ce magasin ne vend pas ce produit. Vous pouvez voir les magasins à proximité. / Voir les magasins à proximité · restockArriving: Prévu vers le 2026-12-10. / Alerte de réapprovisionnement |  |
| `lowQtyCaption` | `(2)` | 재고 2개 이하 · 방금 확인 | 2 or fewer left · just checked | Il en reste 2 ou moins · vérifié à l’instant |  |
| `navigationFreshnessCaption` | `(now-180000, now)` | 3분 전에 확인한 재고예요 | Checked 3 min ago | Vérifié il y a 3 min |  |
| `navigationMultiHeading` | `(3)` | 3곳에 있어요 | It is in 3 places | Il est à 3 endroits |  |
| `navigationRecoveryOther` | `({ floor: '3', zone: '12' })` | 3층 12번에도 있어요. | It is also at 3F · No. 12. | Il est aussi à 3F · No. 12. |  |
| `navigationStaleBody` | `(rel)` | 오늘 재고는 확인하지 못했어요 — 오늘 오후 1시에는 있었어요. | Could not check today’s stock — it was in stock Today, 1 PM. | Stock du jour non vérifiable — disponible aujourd’hui 13 h. |  |
| `nearbyStoreRowLabel` | `('강남역점', 350)` | 강남역점 · 350m | 강남역점 · 350m | 강남역점 · 350m |  |
| `partialLocationMissingConfirmed` | `(1000)` | 이 매장에 있어요 · 1,000원 | In stock here · ₩1,000 | Disponible ici · ₩1,000 |  |
| `partialStaleCacheBody` | `(rel)` | 이 매장에서 판매하는 상품이에요. 오늘 재고는 확인하지 못했어요 — 오늘 오후 1시에는 있었어요. | This store sells it. Could not check today’s stock — it was in stock Today, 1 PM. | Ce magasin le vend. Stock du jour non vérifiable — disponible aujourd’hui 13 h. |  |
| `restockBody` | `('2026-12-10')` | 2026-12-10 전후에 들어올 예정이에요. | Expected around 2026-12-10. | Prévu vers le 2026-12-10. |  |
| `scanEmptyBody` | `('1998700000001')` | '1998700000001' 바코드로 등록된 상품을 찾지 못했어요. 상품명으로 검색해 보세요. | No product registered for barcode '1998700000001'. Please search by product name. | Aucun produit enregistré pour le code-barres « 1998700000001 ». Recherchez par nom de produit. |  |
| `storeLine` | `('강남역점')` | 다이소 강남역점 | DAISO 강남역점 | DAISO 강남역점 |  |

## 3. 카테고리 라벨

13개 라벨은 [`../category-labels.md`](../category-labels.md)에서 함께 검수한다.

## 서명

- 언어: ______  검수자: ______  날짜: ______
- 전체 판정: ☐ 승인  ☐ 수정 후 승인  ☐ 재검토 필요
- 메모:
