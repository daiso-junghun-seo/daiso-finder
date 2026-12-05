# Русский 카피 검수 — `ru`

앱 UI 문구의 원어민 검수용 패킷. **ko = Bible 원문**, **en = 참조 초안**, **ru = 검토 대상**.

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

| key | ko (원문) | en (참조) | ru (검토 대상) | 판정 |
|---|---|---|---|---|
| `ADD_TO_CART_BUTTON` | 담기 | Add | Добавить |  |
| `ALT_BACK_LABEL` | 뒤로 | Back | Назад |  |
| `ALT_EMPTY_BOTH` | 이 매장과 근처 매장 모두에서 찾지 못했어요. | We could not find it in this store or in nearby stores. | Не нашли ни в этом, ни в ближайших магазинах. |  |
| `ALT_EMPTY_MALL` | 다이소몰에서 주문할 수 있어요. | You can order it from Daisomall. | Можно заказать на Daisomall. |  |
| `ALT_EMPTY_RESEARCH` | 다른 이름으로 다시 검색해 보세요. | Try searching with a different name. | Попробуйте другое название. |  |
| `ALT_EMPTY_STAFF` | 직원에게 문의해 주세요. | Please ask a staff member. | Спросите сотрудника. |  |
| `ALT_ERROR_BODY` | 대안을 불러오지 못했어요. | Could not load alternatives. | Не удалось загрузить альтернативы. |  |
| `ALT_ERROR_RETRY` | 다시 시도 | Try again | Ещё раз |  |
| `ALT_ERROR_STAFF` | 직원에게 문의해 주세요. | Please ask a staff member. | Спросите сотрудника. |  |
| `ALT_LOADING_BOTH` | 비슷한 상품과 근처 매장 재고를 확인하고 있어요… | Checking similar items and nearby store stock… | Проверяем похожие товары и наличие в ближайших магазинах… |  |
| `ALT_LOADING_NEARBY` | 근처 매장 재고를 확인하고 있어요… | Checking nearby store stock… | Проверяем наличие в ближайших магазинах… |  |
| `ALT_LOADING_SIMILAR` | 비슷한 상품을 확인하고 있어요… | Checking similar items… | Проверяем похожие товары… |  |
| `ALT_NEARBY_EMPTY` | 근처 매장에는 재고가 없어요. | No nearby store has it in stock. | Ни в одном ближайшем магазине нет этого товара. |  |
| `ALT_NEARBY_FAILED` | 근처 매장 재고는 확인하지 못했어요. 다시 시도해 주세요. | Could not check nearby store stock. Please try again. | Не удалось проверить наличие рядом. Попробуйте ещё раз. |  |
| `ALT_NEARBY_HEADING` | 이 상품이 있는 근처 매장 | Nearby stores that have this item | Ближайшие магазины с этим товаром |  |
| `ALT_REASON_DISCONTINUED` | 판매가 끝난 상품이에요 | This product has been discontinued | Товар снят с производства |  |
| `ALT_REASON_FLOW2` | 선반에서 찾지 못했어요 | Not found on the shelf | Не найдено на полке |  |
| `ALT_REASON_FRANCHISE` | 가맹점이라 재고를 확인할 수 없어요 | This is a franchise store, so stock cannot be checked | Франшиза: наличие проверить нельзя |  |
| `ALT_REASON_IN_STOCK` | 다른 상품을 보고 있어요 | Looking at other products | Смотрим другие товары |  |
| `ALT_REASON_NOT_CARRIED` | 이 매장에서는 팔지 않는 상품이에요 | This store does not carry this product | Магазин не продаёт этот товар |  |
| `ALT_REASON_TEMPORARILY_OUT` | 지금은 품절이에요 | It is out of stock right now | Сейчас нет в наличии |  |
| `ALT_SIMILAR_EMPTY` | 이 매장에는 비슷한 상품이 없어요. | No similar items in this store. | В этом магазине нет похожих товаров. |  |
| `ALT_SIMILAR_FAILED` | 비슷한 상품은 확인하지 못했어요. 다시 시도해 주세요. | Could not check similar items. Please try again. | Не удалось проверить похожие товары. Попробуйте ещё раз. |  |
| `ALT_SIMILAR_HEADING` | 이 매장에 있는 비슷한 상품 | Similar items in this store | Похожие товары в этом магазине |  |
| `ALT_SLOT_RETRY` | 다시 시도 | Try again | Ещё раз |  |
| `ALT_STORE_CARD_CLOSED` | 오늘은 휴무예요 | Closed today | Сегодня закрыто |  |
| `ALT_STORE_CARD_IN_STOCK` | 재고 있어요 | In stock | В наличии |  |
| `CART_ADDED_NOTICE` | 장바구니에 담았어요 | Added to your list | Добавлено в список |  |
| `CART_CLOSE` | 닫기 | Close | Закрыть |  |
| `CART_COPIED` | 복사했어요 | Copied | Скопировано |  |
| `CART_COPY_FAILED` | 복사하지 못했어요. 아래 텍스트를 직접 선택해 주세요. | Could not copy. Select the text below by hand. | Не удалось скопировать. Выделите текст ниже вручную. |  |
| `CART_EMPTY_NOTE` | 아직 담은 상품이 없어요. 답 카드에서 담기를 눌러 보세요. | Nothing here yet. Press Add on an answer card. | Пока пусто. Нажмите «Добавить» на карточке результата. |  |
| `CART_EXPORT_BUTTON` | 내보내기 | Export | Экспорт |  |
| `CART_EXPORT_TEXT_LABEL` | 내보낸 내용 | Exported text | Экспортированный текст |  |
| `CART_IMPORT_BUTTON` | 가져오기 | Import | Импорт |  |
| `CART_IMPORT_CONFIRM` | 불러오기 | Load | Загрузить |  |
| `CART_IMPORT_FAILED` | 가져오지 못했어요. 복사한 내용이 맞는지 확인해 주세요. | Could not load it. Check the copied text. | Не удалось загрузить. Проверьте скопированный текст. |  |
| `CART_IMPORT_LABEL` | 가져올 내용 붙여넣기 | Paste exported text | Вставьте экспортированный текст |  |
| `CART_MATCH_ALREADY_HERE` | 지금 매장에 모든 품목이 있어요. | This store has every item. | В текущем магазине есть все товары. |  |
| `CART_MATCH_BUTTON` | 주변 매장 재고 확인 | Check nearby stock | Проверить наличие рядом |  |
| `CART_MATCH_CURRENT_STORE` | 현재 매장 | Current store | Текущий магазин |  |
| `CART_MATCH_FULL_TITLE` | 모든 품목이 있는 매장 | Store with every item | Магазин со всеми товарами |  |
| `CART_MATCH_HINT` | 이 목록의 품목이 모두 있는 가장 가까운 매장을 찾아드려요. | We will find the nearest store that has every checked item. | Мы найдём ближайший магазин, где есть все отмеченные товары. |  |
| `CART_MATCH_LOADING` | 주변 매장 재고를 확인하고 있어요… | Checking stock at nearby stores… | Проверяем наличие в ближайших магазинах… |  |
| `CART_MATCH_NEARBY_UNAVAILABLE` | 주변 매장을 찾지 못해 현재 매장만 확인했어요. | Could not find nearby stores, so only this store was checked. | Ближайшие магазины не найдены, поэтому проверен только текущий магазин. |  |
| `CART_MATCH_NONE_CHECKED` | 확인할 품목을 하나 이상 체크해 주세요. | Check at least one item to look up. | Отметьте хотя бы один товар для проверки. |  |
| `CART_MATCH_NO_FULL` | 모든 품목이 있는 주변 매장을 찾지 못했어요. 아래 매장에서 일부만 살 수 있어요. | No nearby store has every item. You can buy some of them at the stores below. | Рядом нет магазина со всеми товарами. Часть товаров можно купить в магазинах ниже. |  |
| `CART_MATCH_PARTIAL_TITLE` | 일부만 있는 매장 | Stores with some items | Магазины с частью товаров |  |
| `CART_MATCH_SWITCH` | 여기서 장보기 | Shop here | Купить здесь |  |
| `CART_PURPOSE` | 장바구니는 결제가 아니라, 이 매장에서 살 품목을 적어 두는 목록이에요. | This list is a shopping planner, not a checkout. It records what to buy at the store. | Список — это не оплата, а памятка о том, что купить в магазине. |  |
| `CART_QTY_DECREASE` | 수량 줄이기 | Decrease quantity | Уменьшить количество |  |
| `CART_QTY_INCREASE` | 수량 늘리기 | Increase quantity | Увеличить количество |  |
| `CART_REMOVE_BUTTON` | 삭제 | Remove | Удалить |  |
| `CART_SHARE_BUTTON` | 공유하기 | Share | Поделиться |  |
| `CART_SHARE_TEXT_LABEL` | 공유할 내용 | Text to share | Текст для отправки |  |
| `CART_SNAPSHOT_NOTE` | 담을 당시 정보예요. 오늘 재고는 다시 확인해 주세요. | Saved info from when you added it. Check again for today’s stock. | Данные на момент добавления. Проверьте наличие на сегодня. |  |
| `CART_TITLE` | 장바구니 | Shopping list | Список покупок |  |
| `CART_UNCHECKED_MARK` | (합계 제외) | (excluded) | (не входит в сумму) |  |
| `CATEGORY_ENTRY_BUTTON` | 카테고리로 찾기 | Browse by category | Искать по категориям |  |
| `CATEGORY_LIST_EMPTY` | 지금은 보여드릴 카테고리가 없어요. | No categories to show right now. | Сейчас категорий нет. |  |
| `CATEGORY_LIST_ERROR` | 카테고리를 불러오지 못했어요. | Couldn't load categories. | Не удалось загрузить категории. |  |
| `CATEGORY_LIST_TITLE` | 어떤 종류를 찾으세요? | What kind of item? | Какую категорию ищете? |  |
| `CATEGORY_RESULTS_EMPTY` | 이 카테고리 상품 중 이 매장에 있는 것을 찾지 못했어요. | Nothing in this category is at this store right now. | В этой категории в магазине ничего нет. |  |
| `CATEGORY_RESULTS_OTHER` | 다른 카테고리 보기 | See other categories | Другие категории |  |
| `DEFAULT_HEADLINE` | 이 매장에 있는지 바로 확인해 보세요 | Check if this store has it | Проверьте наличие в этом магазине |  |
| `DEFAULT_SUBHEAD` | 바코드를 스캔하거나 상품명을 입력해 보세요 | Scan a barcode or type a product name. | Отсканируйте штрихкод или введите название товара. |  |
| `ERROR_CACHED_BANNER` | 지금 연결이 원활하지 않아요. 마지막으로 확인된 정보를 보여드릴게요. | Connection is unstable. Showing the last confirmed information. | Нестабильное соединение. Показаны последние подтверждённые данные. |  |
| `ERROR_NO_CACHE_BODY` | 지금 연결이 원활하지 않아요. 다시 시도하거나 매장 직원에게 문의해 주세요. | Connection is unstable. Please try again or ask store staff. | Нестабильное соединение. Повторите попытку или спросите сотрудника. |  |
| `HOW_IT_WORKS_LABEL` | 이렇게 찾아요 | How it works | Как это работает |  |
| `HOW_IT_WORKS_LOCATE` | 층·구역 안내로 매장에서 바로 찾아요 | Follow the floor and zone to find it | Найдите товар по подсказке этажа и зоны |  |
| `HOW_IT_WORKS_SCAN` | 바코드를 스캔하거나 상품명을 검색해요 | Scan a barcode or search by product name | Отсканируйте штрихкод или найдите товар по названию |  |
| `HOW_IT_WORKS_STOCK` | 이 매장과 주변 매장의 재고를 확인해요 | Check stock here and at nearby stores | Проверьте наличие в этом и соседних магазинах |  |
| `INSTALL_BUTTON` | 앱 설치 | Install app | Установить приложение |  |
| `INSTALL_GUIDE_NOTE` | 홈 화면의 DAISO Finder 아이콘으로 바로 열 수 있어요. | Open DAISO Finder from the icon on your Home Screen. | Откройте DAISO Finder с иконки на главном экране. |  |
| `INSTALL_GUIDE_STEP_ADD` | '홈 화면에 추가'를 선택하세요. | Choose 'Add to Home Screen'. | Выберите «Добавить на главный экран». |  |
| `INSTALL_GUIDE_STEP_SHARE` | 공유 버튼을 누르세요. | Tap the Share button. | Нажмите кнопку «Поделиться». |  |
| `INSTALL_GUIDE_TITLE` | 홈 화면에 추가 | Add to Home Screen | Добавить на главный экран |  |
| `LIVE_FRESHNESS_CAPTION` | 방금 확인한 재고예요 | Just checked | Только что проверено |  |
| `LOADING_CARD_COPY` | 이 매장 재고를 확인하고 있어요… | Checking this store’s stock… | Проверяем наличие в этом магазине… |  |
| `LOADING_DELAY_LINE` | 연결이 느려서 확인이 조금 걸리고 있어요. | The connection is slow, taking a little longer. | Соединение медленное, подождите немного. |  |
| `LOCALE_GROUP_LABEL` | 표시 언어 | Display language | Язык интерфейса |  |
| `NAV_BACK_LABEL` | 뒤로 | Back | Назад |  |
| `NAV_LOCATION_LABEL` | 위치 | Location | Место |  |
| `NAV_MISSING_LINK` | 못 찾겠어요 | Can’t find it | Не могу найти |  |
| `NAV_PHOTO_MISSING_NOTE` | 상품 사진이 없어요. 이름과 가격으로 확인해 주세요. | No product photo. Please confirm by name and price. | Нет фото товара. Сверьте название и цену. |  |
| `NAV_RECOVERY_STILL_BODY` | 재고는 아직 있다고 나오는데, 선반에 없다면 직원에게 문의해 주세요. | Our data says it is still in stock. If it is not on the shelf, please ask staff. | По данным, товар есть. Если его нет на полке, спросите сотрудника. |  |
| `NAV_SOLD_OUT_BODY` | 방금 다시 확인해 보니 품절됐어요. | Just checked again — it is now out of stock. | Только что проверили — товар закончился. |  |
| `PARTIAL_FRANCHISE_BODY` | 상품은 취급하지만, 가맹점이라 재고를 확인할 수 없어요. 직원에게 문의해 주세요. | This store carries it, but as a franchise we cannot check stock. Please ask staff. | Товар есть в магазине, но это франшиза — наличие проверить нельзя. Спросите сотрудника. |  |
| `PARTIAL_FRANCHISE_CTA` | 근처 매장 보기 | See nearby stores | Ближайшие магазины |  |
| `PARTIAL_NO_LOCATION_CTA` | 다시 확인 | Retry | Повторить |  |
| `PARTIAL_NO_LOCATION_NOTE` | 위치 정보가 없어요. 직원에게 위치를 문의해 주세요. | No location info. Please ask staff where it is. | Нет данных о месте. Спросите сотрудника. |  |
| `PARTIAL_STALE_CACHE_CTA` | 다시 확인 | Retry | Повторить |  |
| `RECENT_SEARCHES_LABEL` | 최근 검색 | Recent | Недавние запросы |  |
| `RECENT_VIEWS_LABEL` | 최근 본 상품 | Recently viewed | Недавно просмотренные |  |
| `RESULTS_NOTICE` | 검색 결과예요. 바코드를 스캔하면 더 정확해요. | These are search results. Scanning is more accurate. | Это результаты поиска. Сканирование точнее. |  |
| `RETRY_BUTTON` | 다시 확인 | Retry | Повторить |  |
| `SCAN_AIM_GUIDE` | '계산바코드' 표시 옆 사각형 코드를 네모에 꽉 채워 주세요. | Fill the frame with the square code next to '계산바코드'. | Поместите квадратный код рядом с '계산바코드' в рамку. |  |
| `SCAN_AIM_GUIDE_TOKEN` | '계산바코드' | '계산바코드' | '계산바코드' |  |
| `SCAN_BUTTON_LABEL` | 바코드 스캔 | Scan | Сканировать |  |
| `SCAN_FAILED` | 지금은 스캔할 수 없어요. 상품명으로 검색해 보세요. | Cannot scan right now. Please search by product name. | Сейчас сканирование недоступно. Найдите товар по названию. |  |
| `SCAN_HINT` | 바코드가 잘 안 읽히면 상품명으로 검색해 보세요. | If the barcode will not read, please search by product name. | Если штрихкод не читается, найдите товар по названию. |  |
| `SCAN_PERMISSION_DENIED` | 카메라를 사용할 수 없어요. 상품명으로 검색해 보세요. | Camera unavailable. Please search by product name. | Камера недоступна. Найдите товар по названию. |  |
| `SCAN_UNSUPPORTED` | 이 브라우저에서는 바코드 스캔을 쓸 수 없어요. 상품명으로 검색해 보세요. | This browser cannot scan barcodes. Please search by product name. | Этот браузер не сканирует штрихкоды. Найдите товар по названию. |  |
| `SEARCH_INPUT_LABEL` | 상품 검색 | Search products | Поиск товаров |  |
| `SEARCH_PLACEHOLDER` | 상품명 또는 바코드 스캔 | Product name or scan barcode | Название товара или штрихкод |  |
| `STORE_CHANGE_BUTTON` | 매장 변경 | Change store | Сменить магазин |  |
| `STORE_SELECT_CLOSE` | 닫기 | Close | Закрыть |  |
| `STORE_SELECT_NEARBY_HEADER` | 가까운 매장 | Nearby stores | Ближайшие магазины |  |
| `STORE_SELECT_NO_LOCATION_NOTE` | 위치를 사용할 수 없어요. 매장명이나 지역명으로 검색해 주세요. | Location unavailable. Please search by store or area name. | Геопозиция недоступна. Найдите магазин по названию или району. |  |
| `STORE_SELECT_SEARCH_PLACEHOLDER` | 매장명 또는 지역명으로 검색 | Search by store or area name | Поиск по магазину или району |  |
| `STORE_SELECT_TITLE` | 매장 선택 | Select store | Выбор магазина |  |
| `SUCCESS_ENDED_BODY` | 판매가 끝난 상품이에요. 비슷한 상품을 보여드릴게요. | This product has been discontinued. We can show similar items. | Товар снят с производства. Можно посмотреть похожие товары. |  |
| `SUCCESS_ENDED_CTA` | 대안 보기 | See alternatives | Посмотреть альтернативы |  |
| `SUCCESS_IN_STOCK_CTA` | 위치 안내 | Location guidance | Гид по магазину |  |
| `SUCCESS_IN_STOCK_STATUS` | 이 매장에 있어요 | In stock at this store | Есть в этом магазине |  |
| `SUCCESS_NOT_CARRIED_BODY` | 이 매장에서는 팔지 않는 상품이에요. 근처 매장을 보여드릴게요. | This store does not carry this product. We can show nearby stores. | Этот магазин не продаёт этот товар. Можно посмотреть ближайшие магазины. |  |
| `SUCCESS_NOT_CARRIED_CTA` | 근처 매장 보기 | See nearby stores | Ближайшие магазины |  |
| `SUCCESS_OUT_BODY` | 지금은 품절이에요. 근처 매장 재고와 비슷한 상품을 보여드릴게요. | Out of stock for now. We can show nearby stock and similar items. | Сейчас нет в наличии. Можно посмотреть наличие рядом и похожие товары. |  |
| `SUCCESS_OUT_CTA` | 대안 보기 | See alternatives | Посмотреть альтернативы |  |
| `SUCCESS_OUT_SECONDARY_CTA` | 재입고 알림 | Restock alerts | Уведомить о поступлении |  |
| `SUCCESS_RESTOCKING_CTA` | 재입고 알림 | Restock alerts | Уведомить о поступлении |  |

## 2. 문장 템플릿 (고정 인자 샘플 렌더)

> 샘플 인자는 고정이다. 실제 화면에서는 값만 달라지고 문장 구조는 같다.

| key | 샘플 인자 | ko (원문) | en (참조) | ru (검토 대상) | 판정 |
|---|---|---|---|---|---|
| `altClosingLabel` | `('21:30')` | 오후 9시까지 영업 | Open until 9 PM | Открыто до 21:30 |  |
| `altLoadingLine` | `({ similar: true, nearby: true })` | 비슷한 상품과 근처 매장 재고를 확인하고 있어요… | Checking similar items and nearby store stock… | Проверяем похожие товары и наличие в ближайших магазинах… |  |
| `altMapLinkLabel` | `('서울 강남구 강남대로 396')` | 서울 강남구 강남대로 396 — 지도 앱에서 열기 | 서울 강남구 강남대로 396 — open in maps | 서울 강남구 강남대로 396 — открыть на карте |  |
| `altNearbyRowLabel` | `('강남역점', 350, '21:30', false)` | 강남역점 · 350m · 오후 9시까지 영업 · 재고 있어요 | 강남역점 · 350m · Open until 9 PM · In stock | 강남역점 · 350m · Открыто до 21:30 · В наличии |  |
| `altSimilarRowLabel` | `({ productName: '마미케어 바다포도 스킨팩', price: 5000, qtyUpperBound: 2, locations: [{ floor: '3', zone: '12' }] }, { lowQtyCutoff: 3 })` | 마미케어 바다포도 스킨팩 · 5,000원 · 3층 12번 · 재고 2개 이하 · 방금 확인 | 마미케어 바다포도 스킨팩 · ₩5,000 · 3F · No. 12 · 2 or fewer left · just checked | 마미케어 바다포도 스킨팩 · ₩5,000 · 3F · No. 12 · осталось 2 или меньше |  |
| `altStaleBody` | `(rel)` | 오늘 재고는 확인하지 못했어요 — 오늘 오후 1시 기준이에요. | Today's stock could not be checked — as of Today, 1 PM. | Наличие на сегодня проверить не удалось — по состоянию на сегодня 13. |  |
| `altStoreCardHeading` | `('강남역점', 350)` | 강남역점에 있어요 · 350m | 강남역점 has it · 350m | 강남역점: есть в наличии · 350m |  |
| `cachedFreshnessCaption` | `(rel)` | 오늘 오후 1시에 확인한 정보예요 | Checked Today, 1 PM | Проверено сегодня 13 |  |
| `cartCheckLabel` | `('스킨팩')` | 스킨팩 합계에 포함 | Include 스킨팩 in total | Учитывать 스킨팩 в сумме |  |
| `cartImportCrossStoreLabel` | `(1)` | 1개 상품을 불러왔어요. 다른 매장에서 담은 위치는 표시하지 않아요. | Loaded 1 items. Shelf locations from the other store were cleared. | Загружено товаров: 1. Места на полках другого магазина очищены. |  |
| `cartImportDoneLabel` | `(2)` | 2개 상품을 불러왔어요 | Loaded 2 items | Загружено товаров: 2 |  |
| `cartLinkLabel` | `(2, 5000)` | 장바구니 2개 · 5,000원 | List 2 · ₩5,000 | Список 2 · ₩5,000 |  |
| `cartMatchCoverage` | `(2, 3)` | 2/3 | 2/3 | 2/3 |  |
| `cartMatchLimitNote` | `(5)` | 한 번에 5개 품목까지만 확인해요. | Up to 5 items are checked at a time. | За один раз проверяется не более 5 товаров. |  |
| `cartMatchMissingLabel` | `('스킨팩, 휴지')` | 없는 품목: 스킨팩, 휴지 | Missing: 스킨팩, 휴지 | Нет в наличии: 스킨팩, 휴지 |  |
| `cartMatchStoreRow` | `('강남역점', 350)` | 강남역점 · 350m | 강남역점 · 350m | 강남역점 · 350m |  |
| `cartMatchSwitchLabel` | `('강남역점')` | 강남역점에서 장보기 | Shop at 강남역점 | Купить в 강남역점 |  |
| `cartMatchUnknownLabel` | `('휴지')` | 확인하지 못한 품목: 휴지 | Could not check: 휴지 | Не удалось проверить: 휴지 |  |
| `cartOtherStoresLabel` | `(2)` | 다른 매장 리스트 2곳 | Lists in 2 other stores | Списки ещё в 2 магазинах |  |
| `cartQtyText` | `(2)` | 2개 | 2 | 2 |  |
| `cartTotalLabel` | `(5000)` | 합계 5,000원 | Total ₩5,000 | Итого ₩5,000 |  |
| `emptyBody` | `('스킨팩')` | '스킨팩'(으)로 등록된 상품을 찾지 못했어요. 바코드를 스캔하거나 다른 이름으로 검색해 보세요. | No product registered as '스킨팩'. Scan the barcode or try another name. | Товар «스킨팩» не зарегистрирован. Отсканируйте штрихкод или попробуйте другое название. |  |
| `extraPositionsLabel` | `(3)` | 다른 위치 3곳 더 ▾ | 3 more locations ▾ | Ещё 3 мест ▾ |  |
| `factsFor` | `({ kind })` | inStock: 이 매장에 있어요 / 위치 안내 · temporarilyOut: 지금은 품절이에요. 근처 매장 재고와 비슷한 상품을 보여드릴게요. / 대안 보기 · discontinued: 판매가 끝난 상품이에요. 비슷한 상품을 보여드릴게요. / 대안 보기 · notCarried: 이 매장에서는 팔지 않는 상품이에요. 근처 매장을 보여드릴게요. / 근처 매장 보기 · restockArriving: 2026-12-10 전후에 들어올 예정이에요. / 재입고 알림 | inStock: In stock at this store / Location guidance · temporarilyOut: Out of stock for now. We can show nearby stock and similar items. / See alternatives · discontinued: This product has been discontinued. We can show similar items. / See alternatives · notCarried: This store does not carry this product. We can show nearby stores. / See nearby stores · restockArriving: Expected around 2026-12-10. / Restock alerts | inStock: Есть в этом магазине / Гид по магазину · temporarilyOut: Сейчас нет в наличии. Можно посмотреть наличие рядом и похожие товары. / Посмотреть альтернативы · discontinued: Товар снят с производства. Можно посмотреть похожие товары. / Посмотреть альтернативы · notCarried: Этот магазин не продаёт этот товар. Можно посмотреть ближайшие магазины. / Ближайшие магазины · restockArriving: Ожидается около 2026-12-10. / Уведомить о поступлении |  |
| `lowQtyCaption` | `(2)` | 재고 2개 이하 · 방금 확인 | 2 or fewer left · just checked | Осталось 2 или меньше · только что проверено |  |
| `navigationFreshnessCaption` | `(now-180000, now)` | 3분 전에 확인한 재고예요 | Checked 3 min ago | Проверено 3 мин назад |  |
| `navigationMultiHeading` | `(3)` | 3곳에 있어요 | It is in 3 places | Есть в 3 местах |  |
| `navigationRecoveryOther` | `({ floor: '3', zone: '12' })` | 3층 12번에도 있어요. | It is also at 3F · No. 12. | Также в 3F · No. 12. |  |
| `navigationStaleBody` | `(rel)` | 오늘 재고는 확인하지 못했어요 — 오늘 오후 1시에는 있었어요. | Could not check today’s stock — it was in stock Today, 1 PM. | Не удалось проверить наличие на сегодня — было в наличии сегодня 13. |  |
| `nearbyStoreRowLabel` | `('강남역점', 350)` | 강남역점 · 350m | 강남역점 · 350m | 강남역점 · 350m |  |
| `partialLocationMissingConfirmed` | `(1000)` | 이 매장에 있어요 · 1,000원 | In stock here · ₩1,000 | Есть в этом магазине · ₩1,000 |  |
| `partialStaleCacheBody` | `(rel)` | 이 매장에서 판매하는 상품이에요. 오늘 재고는 확인하지 못했어요 — 오늘 오후 1시에는 있었어요. | This store sells it. Could not check today’s stock — it was in stock Today, 1 PM. | Магазин продаёт товар. Наличие на сегодня проверить не удалось — было в наличии сегодня 13. |  |
| `restockBody` | `('2026-12-10')` | 2026-12-10 전후에 들어올 예정이에요. | Expected around 2026-12-10. | Ожидается около 2026-12-10. |  |
| `scanEmptyBody` | `('1998700000001')` | '1998700000001' 바코드로 등록된 상품을 찾지 못했어요. 상품명으로 검색해 보세요. | No product registered for barcode '1998700000001'. Please search by product name. | Штрихкод «1998700000001» не зарегистрирован. Найдите товар по названию. |  |
| `storeLine` | `('강남역점')` | 다이소 강남역점 | DAISO 강남역점 | DAISO 강남역점 |  |

## 3. 카테고리 라벨

13개 라벨은 [`../category-labels.md`](../category-labels.md)에서 함께 검수한다.

## 서명

- 언어: ______  검수자: ______  날짜: ______
- 전체 판정: ☐ 승인  ☐ 수정 후 승인  ☐ 재검토 필요
- 메모:
