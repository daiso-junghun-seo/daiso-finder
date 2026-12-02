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
{"time":"...","event":"alt_outcome","route":"category","status":200,"result":"ready","rows":3,"omitted":0,"durationMs":145}
```

| 필드 | 값 | 의미 |
|---|---|---|
| `route` | `keyword` / `category` / `unknown` | 어느 랭킹으로 물었는가. **본문의 값은 남기지 않는다**(타이핑 검색어·`strCd`·`ctgrNo`·`pdNo` 전부 로그에 없다) |
| `result` | `ready` / `empty` / `failed` / `rejected` / `unknown` | 아래 §3 |
| `rows` / `omitted` | 정수 또는 `null` | 응답이 실제로 담고 있던 수. **`null`은 "0"이 아니라 "몰랐다"** |

`route`만으로 Flow 3 키워드 경로와 Flow 1 카테고리 회복 경로를 분리해서 볼 수 있다(`/api/alternatives`를
둘이 공유하므로).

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
```

`omitted > 0`인 `ready` 행이 섞여 있으므로 "3행을 다 채웠는가"(§10 row count utilization)는 `rows`로 따로 센다.

## 5. 알려진 한계 (측정하지 못하는 것)

- **both-empty rate** — 두 요청을 잇는 식별자가 없다. 세션 개념을 넣는 것은 개인정보·계약 양쪽에서 새 결정.
- **사다리 사용률**(재입고 알림·몰·재검색·직원) — 클라이언트에서 일어난다.
- **캐시 제공률** — 클라이언트 캐시 계층에 있다.
- **2초 예산 초과로 클라이언트가 끊은 요청** — 프록시는 핸들러를 끝까지 실행하므로 늦게 끝난 응답도
  `ready`로 남을 수 있다. 즉 이 로그의 `durationMs`는 **클라이언트 체감 시간이 아니다**.
- 로그 보존은 journald 설정을 따른다(§운영의 `--vacuum-time`). 디스크가 아니라 정책이 상한이다.

## 6. 되돌리기

`scripts/dev-proxy.mjs`의 `if (url.pathname === '/api/alternatives')` 블록 하나. 모듈·테스트는 남아도 무해하다.
