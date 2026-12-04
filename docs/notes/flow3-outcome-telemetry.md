# Flow 3 결과 계측 — empty·ready·failed (2026-12-02)

> 목적: Bible [`Engineering/alternative-discovery.md`](../../../product-bible/06_Product/daiso-companion/Engineering/alternative-discovery.md)
> §10 Monitoring이 요구하는 **"empty rate and failure rate per group"** 를 실제로 **측정 가능하게** 만든다.
> 지금까지 이 값은 **측정 불가**였다: 프록시 요청 로그는 `{method, path, status, durationMs}`만 남기고,
> `200`은 `rows: 3`인지 `rows: []`인지 구분하지 못했다. §10이 요구하는 바로 그 숫자를 상태 코드가 지우고
> 있었던 셈이다.

## 1. 왜 클라이언트 변경이 아닌가

- 계측은 **서버가 이미 가진 것**(응답 버퍼)만 읽는다. 클라이언트에 새 호출·새 표면·새 저장소가 없다
  → 사용자에게 보이는 변화 **0**, 요청 예산·6상태·2초 예산에 영향 **0**.
- `both-empty`(양쪽 슬롯 동시 실패)와 사다리 사용률은 **서버가 볼 수 없다**(두 요청을 잇는 세션 식별자가
  없고, 사다리는 클라이언트에서 일어난다). 그 두 항목은 **미측정으로 남는다** — 추정으로 메우지 않는다.

## 2. 무엇을 남기는가

`/api/alternatives` 응답에만, 요청당 한 줄:

```json
{"time":"...","event":"alt_outcome","route":"relation","via":"relation","status":200,"result":"ready","rows":3,"omitted":0,"durationMs":465}
```

| 필드 | 값 | 의미 |
|---|---|---|
| `route` | `keyword` / `category` / `relation` / `unknown` | 어느 파라미터로 물었는가. **본문의 값은 남기지 않는다**(타이핑 검색어·`strCd`·`ctgrNo`·`pdNo` 전부 로그에 없다) |
| `via` | `relation` / `keyword` / `category` / `null` | **어느 랭킹이 실제로 답했는가** (응답 본문의 필드). `route:"relation"`인데 `via:"keyword"`면 관계 모듈이 실패·0건이라 키워드가 대신 답한 것 — 이 둘을 한 숫자로 세면 안 된다. 실패 응답은 `null`(몰랐다) |
| `result` | `ready` / `empty` / `failed` / `rejected` / `unknown` | 아래 §3 |
| `rows` / `omitted` | 정수 또는 `null` | 응답이 실제로 담고 있던 수. **`null`은 "0"이 아니라 "몰랐다"** |

`route`만으로 Flow 3 키워드 경로와 Flow 1 카테고리 회복 경로를 분리해서 볼 수 있다(`/api/alternatives`를
둘이 공유하므로). `via`는 2026-12-02 O1 다크 빌드와 함께 붙었다 — 플래그가 꺼져 있는 동안
`route:"relation"`은 **0건이어야 정상**이다.

### 2.1 관계 요청에는 모양 줄이 하나 더 있다 (2026-12-03, O4)

관계 랭킹은 "어느 랭킹이 답했는가"만으로는 실패를 드러내지 못한다 — 모르는 앵커에도 벤더가 일반 목록을
200으로 주므로 `via:"relation"`이 정상 히트와 같아 보인다. 그래서 `functions/api/alternatives.ts`가 관계
요청마다 **한 줄을 더** 남긴다(응답 본문·계약 불변):

```json
{"time":"...","event":"alt_relation_shape","n":45,"l1":7,"usable":3}
```

| 필드 | 의미 |
|---|---|
| `n` | 관계 모듈이 돌려준 문서 수. `null` = 호출 실패(0이 아니다) |
| `l1` | 문서들이 걸친 최상위 카테고리(`exhLCtgrNo`) 종류 수. **판별자가 아니다** — 실제 앵커도 6/65가 2 이상(최대 8)이었다 |
| `usable` | 앵커 제외·매장 취급 필터를 통과한 후보 수 |

설계 근거·표본·한계는 [`o4-relation-telemetry.md`](o4-relation-telemetry.md). 요청 ID가 없으므로 위
`alt_outcome` 줄과 1:1로 붙이지 않는다 — 분모는 이 줄 수 자체다. **`l1 > 1`을 실패로 세면 안 된다**:
모르는 앵커의 일반 목록과 실제 반려동물 앵커의 정상 목록이 같은 폭(7~8)을 보였다.

## 3. 판정 규칙 (`scripts/api-outcome.mjs`, 테스트 7건)

| 응답 | `result` | 근거 |
|---|---|---|
| 2xx, `rows.length > 0` | `ready` | 행이 있다 |
| 2xx, `rows: []`, `omitted == 0` | `empty` | 후보 0건 또는 재고 0건 → **매장에 대신할 게 없다** |
| 2xx, `rows: []`, `omitted > 0` | `failed` | 뽑힌 후보 전부 위치 조회 실패 → 클라이언트도 실패로 렌더한다. "매장이 비었다"로 세면 empty rate가 오염된다 |
| 5xx | `failed` | 읽기 실패. `badGateway()` |
| 4xx | `rejected` | 잘못된 요청(클라이언트 버그) — 쇼퍼에 대한 답이 아니다 |
| 그 외 / 해석 불가 | `unknown` | 숫자를 지어내지 않는다 |

**empty의 두 원인은 구분하지 않는다.** 후보 0건과 "후보는 있지만 재고 0"이 서버에서 **같은 응답**
(`{rows:[], omitted:0}`)을 낸다. 이 분리는 **미구현·미측정**이며, 필요해지면 응답 계약을 바꾸는 별도 결정이다.

## 4. 추출 (운영 VM)

```bash
# 시간당 결과 분포
sudo journalctl -u daiso-finder-proxy --since "24 hours ago" --no-pager -o cat \
  | grep '"event":"alt_outcome"' \
  | jq -r '[.route, .result] | @tsv' | sort | uniq -c

# empty rate (route별)
sudo journalctl -u daiso-finder-proxy --since "7 days ago" --no-pager -o cat \
  | grep '"event":"alt_outcome"' \
  | jq -s 'group_by(.route) | map({route: .[0].route, n: length,
      ready: ([.[] | select(.result=="ready")] | length),
      empty: ([.[] | select(.result=="empty")] | length),
      failed: ([.[] | select(.result=="failed")] | length)})'

# 관계 랭킹의 실제 기여도 (플래그 on 후): 히트 vs 키워드 폴백
sudo journalctl -u daiso-finder-proxy --since "7 days ago" --no-pager -o cat \
  | grep '"event":"alt_outcome"' \
  | jq -r 'select(.route=="relation") | .via' | sort | uniq -c

# 관계 랭킹의 모양 (O4): 정상(한 L1) vs 일반 폴백(여러 L1) vs 호출 실패
sudo journalctl -u daiso-finder-proxy --since "7 days ago" --no-pager -o cat \
  | grep '"event":"alt_relation_shape"' \
  | jq -s '{n: length, mixed: ([.[] | select((.l1 // 0) > 1)] | length),
            failed: ([.[] | select(.n == null)] | length)}'
```

`omitted > 0`인 `ready` 행이 섞여 있으므로 "3행을 다 채웠는가"(§10 row count utilization)는 `rows`로 따로 센다.

### 4.1 지금까지 쌓인 값 (2026-12-04 확인)

계측을 켠 2026-12-02부터 VM 저널에 남은 `alt_outcome`은 **총 20줄**이고, **전부 우리가 넣은 검증 트래픽**이다. 실제 쇼퍼 요청은 아직 0건이다(필드 검증 전).

| route | result | 건수 | 비고 |
|---|---|---|---|
| `relation` | `ready` (3행·`omitted` 0) | 9 | O1 다크 검증. `durationMs` 456.9–1710.3 |
| `keyword` | `ready` (1–2행) | 2 | 검증 |
| `keyword` | `empty` (0행) | 4 | 검증. `durationMs` 144.3–576.4 |
| `category` | `ready` (3행) | 3 | 카테고리 회복 라이브 확인 |
| `unknown` | `rejected` (400) | 2 | 입력 거부 경로 확인 |

- 마지막 줄 = `2026-12-03T09:19:00Z`. 그 뒤로 **한 줄도 없다** → 요청 자체가 없었다는 뜻이지, 실패가 아니다.
- **따라서 "empty rate"는 아직 답할 수 없다.** 20건·합성 트래픽으로는 비율이 아니라 우리가 무엇을 시험했는지를 나타낸다. §2.1의 보강안(키워드 0건 → `ctgrNo` 폴백) 판단은 필드 사용 뒤로 미룬다.
- `durationMs`는 위 §5대로 **클라이언트 체감 시간이 아니다**. 20건 범위(144–1710 ms)를 성능 근거로 쓰지 않는다.


## 5. 알려진 한계 (측정하지 못하는 것)

- **both-empty rate** — 두 요청을 잇는 식별자가 없다. 세션 개념을 넣는 것은 개인정보·계약 양쪽에서 새 결정.
- **사다리 사용률**(재입고 알림·몰·재검색·직원) — 클라이언트에서 일어난다.
- **캐시 제공률** — 클라이언트 캐시 계층에 있다.
- **2초 예산 초과로 클라이언트가 끊은 요청** — 프록시는 핸들러를 끝까지 실행하므로 늦게 끝난 응답도
  `ready`로 남을 수 있다. 즉 이 로그의 `durationMs`는 **클라이언트 체감 시간이 아니다**.
- 로그 보존은 journald 설정을 따른다(§운영의 `--vacuum-time`). 디스크가 아니라 정책이 상한이다.
- **관계 모듈이 "모르는 상품번호"를 일반 목록으로 대체한 경우**는 `alt_outcome` 한 줄로는 구분할 수 없다
  (`via:"relation"` 정상 히트와 같다). **2026-12-03 O4부터는** 같은 요청에 `alt_relation_shape` 줄이 함께
  남아 `l1`(최상위 카테고리 종류 수)이 보인다. 다만 **`l1`은 판별자가 아니다** — 모르는 앵커의 폴백은 7,
  실제 반려동물 앵커도 8까지 나왔다(65회 중 6회가 2 이상). 이 줄은 모양의 계수이지 실패 탐지기가 아니다
  ([`o4-relation-telemetry.md`](o4-relation-telemetry.md) §2.1·§7).
- **관계 실패 vs 관계 0건**도 `via`만으로는 구분되지 않는다(둘 다 키워드 폴백 → `via:"keyword"`). 구분이
  필요해지면 응답 계약에 필드를 더하는 별도 결정이다. 지금은 지어내지 않는다.

## 6. 되돌리기

`scripts/dev-proxy.mjs`의 `if (url.pathname === '/api/alternatives')` 블록 하나. 모듈·테스트는 남아도 무해하다.
