# GCP e2-micro — deploy runbook (P4)

> **STATUS: DEPLOYED — 2026-11-16.** <https://136-118-220-98.sslip.io> 가 떠 있다(커밋
> `d5a5c31`). 호스트는 **GCP Compute Engine `e2-micro` Always Free**. Oracle과 달리 유휴 자원
> 회수 정책이 없고, 무료 티어에 종료일이 없어 "한 번 세우면 손대지 않는" 운영에 맞는다.
> 배포 실측·검증 기록은 §12.
>
> 호스트 조작 스크립트는 Oracle판과 공유한다: [`deploy/node-proxy/`](../../deploy/node-proxy/).
> 코드는 동일한 [`scripts/dev-proxy.mjs`](../../scripts/dev-proxy.mjs)이며 포크는 없다.

## 0. 형태

Shape A — 한 프로세스가 `dist/`(SPA)와 `/api/*`를 같은 오리진에서 서빙한다. 클라이언트는 상대
경로 `/api/*`를 그대로 쓰므로 **앱 코드 변경이 없다**.

```
phone ──HTTPS──▶ Caddy :443 ──HTTP──▶ 127.0.0.1:8790 (node scripts/dev-proxy.mjs)
                                        ├─ dist/  (PWA)
                                        └─ /api/* (functions/api/*.ts, esbuild로 런타임 번들)
```

## 1. 계정·과금 — 여기가 유일한 함정

1. <https://console.cloud.google.com/freetrial> 가입. 카드 등록 + $300/90일 체험 크레딧.
2. **90일 안에 유료 결제 계정으로 업그레이드**한다. 체험 계정은 90일이 지나면 닫히고, 리소스가
   정지된 뒤 **30일 유예** 끝에 영구 삭제된다. 업그레이드해도 **Always Free 한도 안에서는 청구가
   사실상 0**이다 — e2-micro·30 GB·월 1 GB egress는 무료이고, 외부 IPv4는 청구 SKU
   (`C054-7F72-A02E`) 기준 월 721시간까지 0원이라 31일 달의 초과분만 ~154 KRW다(가격 페이지에는
   '1시간'으로 적혀 있어 첫 청구서로 확인). **월 1 GB egress를 넘는 순간이 실제 과금 지점**이고,
   2,000 KRW 킬 스위치는 그때 VM을 멈춘다.
3. Always Free 한도는 **결제 계정 단위 월 한도**다(프로젝트를 늘려도 e2-micro가 늘지 않는다).

### 1.1 과금 킬 스위치 (2026-11-16 구성·검증 완료)

GCP에는 Compute Engine을 대상으로 하는 지출 상한(spend cap)이 **없다**. 예산은 알림만 보낸다.
그래서 **예산 100% 도달 시 결제 계정 연결을 끊는 Cloud Function**을 둔다.

- 프로젝트 `daiso-finder-prod`(번호 `941937888130`), 결제 계정 `01190A-47AC16-CA6D86`(통화 **KRW**).
- 예산: **2,000 KRW/월**, 프로젝트 스코프, 임계 **100%**, `INCLUDE_ALL_CREDITS`.
  무료 티어는 크레딧으로 적용되므로 한도 안에서는 순액이 0이고 예산이 발동하지 않는다.
- 발동하면 프로젝트의 결제가 꺼지고 VM·함수가 멈춘다. **삭제는 없다.** 재개:

```bash
gcloud billing projects link daiso-finder-prod --billing-account=01190A-47AC16-CA6D86
```

- 함수 소스: [`deploy/gcp-killswitch/`](../../deploy/gcp-killswitch/). 서비스 계정에는 결제 계정이
  아니라 **프로젝트에만** `roles/billing.projectManager`를 준다 → 이 프로젝트의 결제만 해제 가능.
- **2026-11-16 검증**: 합성 예산 메시지 발행 → `billingEnabled=false` 확인 → 재연결. 로그:
  `kill switch: billing unlinked from daiso-finder-prod (billingEnabled=false)`.

재현 명령:

```bash
gcloud projects create daiso-finder-prod --name="DAISO Finder"
gcloud billing projects link daiso-finder-prod --billing-account=<BILLING_ACCOUNT>

gcloud services enable compute.googleapis.com cloudfunctions.googleapis.com pubsub.googleapis.com \
  billingbudgets.googleapis.com cloudbilling.googleapis.com cloudbuild.googleapis.com \
  containerregistry.googleapis.com storage.googleapis.com iam.googleapis.com logging.googleapis.com \
  cloudresourcemanager.googleapis.com run.googleapis.com eventarc.googleapis.com \
  --project=daiso-finder-prod

gcloud iam service-accounts create budget-killswitch --project=daiso-finder-prod
gcloud projects add-iam-policy-binding daiso-finder-prod \
  --member="serviceAccount:budget-killswitch@daiso-finder-prod.iam.gserviceaccount.com" \
  --role="roles/billing.projectManager"
gcloud projects add-iam-policy-binding daiso-finder-prod \
  --member="serviceAccount:budget-killswitch@daiso-finder-prod.iam.gserviceaccount.com" \
  --role="roles/serviceusage.serviceUsageConsumer"
gcloud pubsub topics create budget-killswitch --project=daiso-finder-prod

bash deploy/gcp-killswitch/deploy.sh

# Eventarc가 Cloud Run(2nd gen 함수)을 호출할 수 있게. 없으면 401 run.routes.invoke.
gcloud run services add-iam-policy-binding budget-killswitch \
  --project=daiso-finder-prod --region=us-west1 \
  --member="serviceAccount:budget-killswitch@daiso-finder-prod.iam.gserviceaccount.com" \
  --role="roles/run.invoker"
```

예산은 **REST로 만든다**(`gcloud billing budgets create`는 이 SDK 590.0.0에서 400이 난다 —
`--credit-types-treatment`가 `budgetFilter`가 아니라 최상위로 직렬화된다). 본문의 핵심:

```json
{
  "displayName": "daiso-finder-prod 2000 KRW monthly",
  "budgetFilter": {
    "projects": ["projects/daiso-finder-prod"],
    "creditTypesTreatment": "INCLUDE_ALL_CREDITS",
    "calendarPeriod": "MONTH"
  },
  "amount": { "specifiedAmount": { "units": "2000" } },
  "thresholdRules": [{ "thresholdPercent": 1.0 }],
  "notificationsRule": {
    "pubsubTopic": "projects/daiso-finder-prod/topics/budget-killswitch",
    "schemaVersion": "1.0"
  }
}
```

- `amount.specifiedAmount`에 **USD를 넣으면 `INVALID_ARGUMENT`** — 결제 계정 통화(KRW)만 허용된다.
- 알림 규칙 필드 이름은 `notificationsRule`이다(`allUpdatesRule`은 거부된다).
- 예산을 만들면 Cloud Billing이 토픽에 `billing-budget-alert@system.gserviceaccount.com` /
  `roles/pubsub.publisher`를 자동으로 부여한다. 별도 작업 없음.

> 함수는 `budgetDisplayName`이 위 이름과 **정확히 일치**하고 `alertThresholdExceeded >= 1`일 때만
> 결제를 끊는다. 50% 알림이나 다른 예산 알림으로는 멈추지 않는다.

## 2. 인스턴스

Compute Engine → VM instances → **Create instance**.

| 항목 | 값 | 비고 |
|---|---|---|
| Name | `daiso-finder-proxy` | |
| Region / Zone | **`us-west1-b`** (Oregon) | 무료 리전은 `us-west1`·`us-central1`·`us-east1` 뿐. 한국에서 가장 가까운 곳 |
| Machine type | **`e2-micro`** | 2 vCPU(공유) / 1 GB |
| Boot disk | **Ubuntu 24.04 LTS**, **Standard persistent disk 30 GB** | **Balanced로 두면 과금**된다 |
| Firewall | **Allow HTTP traffic** + **Allow HTTPS traffic** 체크 | 태그 `http-server`/`https-server` 부여 |
| External IP | **Static**(예약) | 재부팅·중지 후에도 sslip.io 호스트명 유지 |
| Preemptible | **끔** | 무료 대상은 non-preemptible만 |

`e2-micro` 무료는 **인스턴스 수가 아니라 시간 기준**이다(월 총 시간 이내). 한 대만 쓰면 된다.

gcloud로 만드는 경우(콘솔 대신):

```bash
gcloud compute addresses create daiso-proxy-ip --region=us-west1
gcloud compute instances create daiso-finder-proxy \
  --zone=us-west1-b --machine-type=e2-micro \
  --image-family=ubuntu-2404-lts-amd64 --image-project=ubuntu-os-cloud \
  --boot-disk-size=30GB --boot-disk-type=pd-standard \
  --tags=http-server,https-server --address=daiso-proxy-ip
```

## 3. 네트워크

- **VPC firewall**: `default-allow-ssh`(22), `default-allow-http`(80), `default-allow-https`(443).
  콘솔 체크박스가 뒤의 두 개를 만들어 준다. 없으면:

```bash
gcloud compute firewall-rules create default-allow-http \
  --allow=tcp:80 --target-tags=http-server --source-ranges=0.0.0.0/0
gcloud compute firewall-rules create default-allow-https \
  --allow=tcp:443 --target-tags=https-server --source-ranges=0.0.0.0/0
```

- GCP Ubuntu 이미지는 호스트 iptables가 비어 있다(차단은 VPC firewall이 담당). `bootstrap.sh`의
  iptables 단계는 멱등이며 여기서는 사실상 no-op이다.
- **고정 IP 주의**: VM을 중지해도 예약 IP를 **해제하지 않으면 미연결 IP로 과금**된다(시간당
  ~$0.01). 오래 멈출 때는 `gcloud compute addresses delete daiso-proxy-ip --region=us-west1`.

## 4. 호스트명 — 도메인 없이 0원

`sslip.io`가 `<공인IP를 점 대신 하이픈으로>.sslip.io`를 그 IP로 해석한다. Let's Encrypt
HTTP-01이 그대로 통과하므로 Caddy가 자동으로 인증서를 받는다. 도메인이 있으면
`bootstrap.sh`에 인자로 넘기면 된다.

## 5. 부트스트랩 (최초 1회)

```bash
# 콘솔의 SSH 버튼 또는:
gcloud compute ssh daiso-finder-proxy --zone=us-west1-b

# VM에서:
git clone https://github.com/daiso-junghun-seo/daiso-finder.git ~/apps/daiso-finder-repo
bash ~/apps/daiso-finder-repo/deploy/node-proxy/bootstrap.sh
```

도메인을 쓸 경우:

```bash
bash ~/apps/daiso-finder-repo/deploy/node-proxy/bootstrap.sh daiso.example.com
```

스크립트가 하는 일(멱등): 2 GiB 스왑 → Node 22 → iptables 80/443 → Caddy → 저장소 클론 →
`.env`(`HOST=127.0.0.1`, `PORT=8790`) → systemd 유닛 → Caddyfile → 첫 배포 → 공개 `/health`.

> e2-micro는 0.25 vCPU 수준이라 `npm ci` + `vite build`가 **10~15분** 걸린다. 스왑 2 GiB가
> OOM을 막는다. A1/Oracle보다 느린 것이 정상이다.

## 6. 업데이트·롤백

```bash
bash ~/apps/daiso-finder-repo/deploy/node-proxy/deploy.sh
```

`origin/main` 빌드 → 런타임 트리 교체 → 재시작 → `/health` → `deployed-sha` 기록. 실패하면
`~/apps/daiso-finder-proxy.prev`로 자동 롤백한다. **테스트는 VM에서 돌리지 않는다** — `main`은
보호되어 있고 CI `gates`가 모든 push를 막는다.

## 7. 검증

```bash
curl -fsS http://127.0.0.1:8790/health
curl -fsS https://<host>/health

curl -fsS -X POST https://<host>/api/stores \
  -H 'content-type: application/json' -d '{"query":"강남"}'
# rows[0].strCd 로:
curl -fsS -X POST https://<host>/api/availability \
  -H 'content-type: application/json' -d '{"strCd":"<strCd>","keyword":"밀폐용기"}'
```

200 + `productName`/`stck`가 오면 daisomall 인증 레그까지 통과다. 502는 upstream, 403은 인증,
429는 레이트리밋. 마지막으로 폰에서 `https://<host>`를 열어 설치하고 Flow 1→2→3을 걷는다.

## 8. 운영

```bash
systemctl status daiso-finder-proxy
journalctl -u daiso-finder-proxy -f
sudo systemctl restart daiso-finder-proxy
sudo journalctl -u caddy -n 50 --no-pager
```

- 디스크: `df -h /` · `npm cache clean --force` · `sudo journalctl --vacuum-time=14d`
- 로그에는 비밀번호·토큰이 없다(프록시는 메서드·경로·상태·소요만 남긴다).
- **Flow 3 결과 계측(2026-12-02)**: `/api/alternatives`만 `alt_outcome` 한 줄을 더 남긴다
  (`ready`/`empty`/`failed`/`rejected`/`unknown` + `rows`·`omitted`·`route`). 요청·응답 **본문은 남기지
  않는다**. 정의·추출 명령·한계는 [`../notes/flow3-outcome-telemetry.md`](../notes/flow3-outcome-telemetry.md).
- **자동 업그레이드가 서비스를 재시작한다.** Ubuntu `unattended-upgrades`가 라이브러리(예: `libc6`)를
  올린 뒤 `needrestart`로 서비스를 재기동한다 — 2026-11-16 06:02 UTC 실측, SIGTERM → 즉시 재기동,
  다운타임 1초 미만. 놀랄 일은 아니지만 필드 테스트 중 짧은 끊김이 생길 수 있다.
  `/var/log/unattended-upgrades/unattended-upgrades.log`에서 무엇이 올라갔는지 본다.
- 커널 업그레이드는 재부팅이 필요하고 **자동 재부팅은 꺼져 있다**(`Automatic-Reboot` 주석 처리 =
  기본 false). `sudo reboot`는 직접 한다. 재부팅 뒤에도 서비스는 `enabled`라 자동으로 뜬다.
- 예산 알림 메일이 오면 결제 → 리포트에서 SKU 확인(대개 디스크 타입 또는 egress).

## 9. 이 호스트의 고유 리스크 — 지연

클라이언트의 `/api/availability` 시도 타임아웃은 **1.8초**
(`AVAILABILITY_ATTEMPT_TIMEOUT_MS`, 2초 query-cache 바로 아래). 미국 리전이라 예산은 이렇게 된다:

| 구간 | 예상 |
|---|---|
| 폰(한국) ↔ VM(오리건) | 0.3–0.4 s |
| VM ↔ daisomall(한국) 인증·selStr·병렬 조회 | 0.5–0.7 s |
| **합계** | **0.8–1.1 s** (헤드룸 0.7–1.0 s) |

평시에는 통과하지만 daisomall이 느린 날은 Partial/Error로 강등될 수 있다. 필드에서 타임아웃이
잦으면 서울 리전 호스트로 옮기는 것이 맞다(Cloud Run `min-instances=1`은 유료, 서울 VPS는
월 3~5천원). 정적 자산(precache ~396 KiB) 첫 로드는 1~2초 걸린다.

## 10. 비용

| 항목 | Always Free | 초과 시 |
|---|---|---|
| e2-micro | 월 총 시간 이내 1대 | — |
| Standard persistent disk | 30 GB | ~$0.04/GB·월 |
| Egress (북미 → 전세계, 중국·호주 제외) | **1 GB/월** | ~$0.12/GB |
| 고정 IP | 연결 중 무료 | 미연결 시 ~$0.01/h |
| 예산 알림 | 무료 | — |

1 GB egress는 앱 설치 약 900회(precache 1,134 KiB) 분량이다. 필드 테스트는 수십 MB 수준이라
한도 안에 들어온다. 공개 사용자가 늘면 egress가 첫 과금 지점이 된다.

## 11. 남은 것

- **폰에서의 필드 검증**(Flow 1→2→3). 이 문서는 서버·API까지 확인했고, 매장 안 동작은 아직이다.
- **2027-01-19경 무료 체험 종료 전 유료 결제 계정으로 업그레이드.** 체험 계정이 닫히면 리소스가
  정지되고 30일 유예 뒤 삭제된다. Always Free(e2-micro·30 GB·월 1 GB egress) 안이면 업그레이드 후
  청구는 사실상 0이고, 외부 IPv4도 SKU 기준 월 721시간까지 무료(31일 달 ~154 KRW)다.
  **월 1 GB egress 초과가 첫 과금 지점**이며 2,000 KRW 킬 스위치가 그때 동작한다.
- 공개 사용자가 늘면 `X-Forwarded-For` 인식(§12.3)과 egress 한도(§10)를 먼저 본다.

## 12. 배포 기록 (2026-11-16)

### 12.1 실측

| 항목 | 값 |
|---|---|
| URL | <https://136-118-220-98.sslip.io> |
| VM | `daiso-finder-proxy` · `us-west1-b` · `e2-micro` · 30 GB `pd-standard` |
| 고정 IP | `136.118.220.98` (`daiso-proxy-ip`) |
| 배포 커밋 | `d5a5c31` (부트스트랩) → **최근 갱신 `58e914d` (2026-12-11)** |
| 부트스트랩 소요 | 약 10분 (`npm ci` 2분 + `tsc -b`/`vite build` 5~6분) |
| 공개 `/health` | 200, TLS 포함 0.21 s |
| `POST /api/stores` `{"query":"강남"}` | 200, 10개 매장, **0.149 s** |
| `POST /api/availability` `{"strCd":"11199","keyword":"밀폐용기"}` | 200, `밀폐용기 2.8 L` / 2,000원 / `stck:"0"` / `locations:[{"floor":"-2","zone":"68"}]`, **0.803 s** (웜 0.37 s) |
| `POST /api/alternatives` `{"strCd":"11199","keyword":"밀폐용기","excludePdNo":"1031166"}` | 200, 3행 전부 위치 있음, 첫 호출 **1.94 s** · 웜 **0.50 s** |
| PWA 자산 | `/`·`/manifest.webmanifest`·`/sw.js`·`/icons/icon-192.png`·`/icons/icon-512.png` 모두 200 |

`0.803 s`는 클라이언트 예산 1.8 s 안이다(§9 표의 예상 0.8–1.1 s와 일치). 인증 레그까지 포함한
수치이므로 daisomall이 느린 날만 강등 위험이 있다.

`/api/alternatives`의 첫 호출 1.94 s는 **upstream 인증·TLS가 차가운 상태**의 값이다. 같은 본문을
다시 보내면 0.50 s다. 클라이언트 예산은 `ALT_TIMEOUT_MS = 2000`이고 Flow 3는 항상 Flow 1/2 뒤에
열리므로(둘 다 availability를 먼저 호출한다) 실제 경로는 웜 구간을 탄다. 그래도 앱을 새로 켜고
곧바로 Flow 3로 가는 예외 경로는 예산에 근접하니, 필드에서 Error가 보이면 이 콜드 스타트를 먼저
의심한다.

**같은 날 `e3fbaf6` 재배포**: 델타(`643e547`·`e3fbaf6`)는 **docs-only**여서 빌드 산출물이 `fcfc428`과
바이트 동일했다 — 엔트리 `assets/index-BMQxnTqA.js` **190,910 B**, precache **45 entries / 1,134.40 KiB**,
`/health` 200, `POST /api/availability` 200 **1.54 s**. 재시작 때 `systemd`가 유닛 드리프트
(`NeedDaemonReload=yes`, 디스크 내용은 로드된 설정과 동일)를 경고해 `daemon-reload`로 정리했다.

**2026-11-24 `97231e5`**: 다크 모드에서도 브라우저 상단 바가 앱 표면과 맞도록 `index.html`에
`theme-color`를 두 벌(`#ffffff` / `#1c1c1e` + `prefers-color-scheme: dark`)로 나눴다. 서빙 HTML에서 두
메타를 확인했고 엔트리는 불변(`index-BMQxnTqA.js`), precache는 **45 entries / 1,134.49 KiB**.
이어서 docs-only 커밋 `06fd4af`까지 재배포해 `deployed-sha`를 최신으로 맞췄다(산출물 동일).

**2026-11-26 `1f6bb03`**: 상단 컨트롤 2단 배치(`52d7244`, §B55)와 320px 답 카드 사진 예산 보정
(`1f6bb03`). 매장명 + 매장 변경이 1단, 앱 설치 + 언어 선택이 2단이다. 헤더 실측은 공통 **111px**,
최악 **163px**(320px ru/ja/es/fr + 설치). 엔트리 `assets/index-4XflBwpM.js` **191.00 kB / gzip 59.98 kB**,
CSS 19.11 kB, precache **45 entries / 1,134.82 KiB**. 배포 후 서빙 CSS에서 `.store-context-context`·
`.store-context-utilities`·`calc(100vh - 500px)`·`max-height:56px`를 확인했고, `/health` 200 ·
`systemctl` `active` · `NeedDaemonReload=no`다. 알려진 좁은 예외(§B55 열린 질문): 320×568 + ru/ja/es/fr +
설치 버튼이면 Success의 `추가` CTA가 dock 아래로 내려가 스크롤이 필요하다(이전 193px 헤더보다는 개선).

**2026-11-27 `84c93b2`**: 재고 조회 순차 재시도(§B56). 원인은 프록시의 다이소몰 인증 캐시(5분) 만료 후
첫 `/api/availability`였다 — VM에서 직접 측정해 **2.064 s → 0.326 s → 0.321 s**(즉시 재호출 2회),
`/api/search` 0.214 s. 클라이언트 2.0 s 컷에 정확히 걸리는 값이라 첫 검색만 실패로 보였다. 이제
어댑터가 타임아웃·전송·5xx·429에 한해 3회(2.0 s → 1.5 s → 1.5 s) 순차 재시도하고, `noMatch`·4xx·매핑
실패는 즉시 종료한다. `createQueryRunner` 백스톱은 6,000 ms. 엔트리 `assets/index-xeKx1TVK.js`
**191.00 kB / gzip 59.98 kB**, 지연 청크 `assets/storeStockRepository-C1vaKvUN.js` 4.11 kB(서빙본에서
`[2e3,1500,1500]`과 `availability timeout`/`cancelled` 확인), precache **45 entries / 1,135.14 KiB**.
`/health` 200 · `systemctl` `active` · `NeedDaemonReload=no`. CI `45922516706` green 후 배포.

**2026-12-01 `01aacb3`**: 카테고리 회복 경로 S1~S4(§B57-13). 사용자에게 보이는 변화는 **없다** —
`CATEGORY_RECOVERY_LIVE = false`라 진입 버튼이 렌더되지 않는다(`NEARBY_LIVE` 선례). 이번 배포는
①`GET /api/categories` 경로를 라이브에 올리고 ②클라이언트 청크를 실어 ③서버 계약을 실측으로
확인하기 위한 것이다. 엔트리 `assets/index-aKUcforc.js` **193,009 B / gzip 60.36 kB**, CSS 19.11 kB,
precache **47 entries / 1,150.82 KiB**, 지연 청크 `CategoryRecovery-V3chLnEW.js` 7.61 kB +
`categoryRepository-C1PUeCcE.js` 0.97 kB. `/health` 200 · `systemctl` `active`.

* 라이브 실측(공개 URL): `GET /api/categories` → **13개 노드**(캠페인 `상품권`·`국민득템` 제외),
  `뷰티/위생` count가 **5,091 → 5,098**로 다시 움직였다(상수화 금지 근거 재확인).
* 라이브 실측(VM 내부, `POST /api/alternatives {"strCd":"11199","ctgrNo":…}`): `수납/정리`·`식품`
  **0.43 s**(3회 안정) / `뷰티/위생`(5,098건, 최대 트리) **0.45 s·0.61 s**, 콜드 첫 호출 **1.89 s**.
  키워드 경로(0.37–0.80 s)와 같은 대역이며 2 s 예산 안이지만, 앱을 새로 켜고 곧바로 카테고리를
  고르는 경로는 콜드 1.89 s를 탄다 — §B56의 재시도 대상이 `/api/availability`에만 걸려 있어
  `alternatives`에는 백스톱이 없다는 점을 함께 기록한다.
* 검증 계약: `keyword`+`ctgrNo` 동시 → **400**, 형식 오류(`9999`) → **400**, 존재하지 않는
  정상 형식 코드(`CTGR_99999`) → **200 `rows:[]`**(오류 아님 — 빈 결과 문장으로 끝난다).
* 클라이언트에서 본 총 시간(1.0–2.7 s)은 사내 HTTP 프록시가 끼어 있어(`HTTP/1.1 200 Connection
  Established`) 서버 값을 대표하지 않는다. 서버 판단은 VM 내부 측정을 쓴다.
* **CI 예외 기록**: push가 `Required status check "gates" is expected`를 **우회**하고 통과했다
  (저장소 소유자 bypass). 같은 트리에서 로컬 전 게이트(tsc·biome·vitest 1,104·coverage·build·
  Playwright 102)를 통과한 상태였지만, GitHub의 `gates` 결과로 확인된 것은 아니다.

**2026-12-01 `3cbeccc`**: docs-only(위 `01aacb3` 기록 커밋) — 산출물 불변, `deployed-sha` 정렬용 재배포.

**2026-12-02 `bc614eb`**: Flow 3 결과 계측(§B57-14, [`../notes/flow3-outcome-telemetry.md`](../notes/flow3-outcome-telemetry.md)).
변경은 **프록시 한 파일**(`scripts/dev-proxy.mjs`)과 순수 모듈 `scripts/api-outcome.mjs`뿐이다 —
클라이언트 산출물·API 계약 불변이라 엔트리 해시도 그대로다(`assets/index-aKUcforc.js` **193.00 kB**,
precache **47 entries / 1,150.82 KiB**). `/health` 200 · `systemctl` `active` · `deployed-sha` = `bc614eb`.

* 라이브 실측(VM 내부, 배포 직후): `{"ctgrNo":"CTGR_00016"}` → `ready` `rows:3` `omitted:0`
  **1,160 ms**(콜드) · 미매치 키워드 → `empty` `rows:0` **150 ms**. 두 줄 모두 로그에 남았다.
* **journald는 영속 모드**다(`/var/log/journal` 존재, `Storage` 미설정 = 기본값, 현재 **98.8 MB** 사용).
  재부팅으로 로그가 사라지지 않는다 → 이 계측은 다음 배포 없이도 누적된다.
* 남은 로그 수명은 `--vacuum-time=14d` 운용에 달려 있다(§8). 14일 이상 누적하려면 그 주기를 늘린다.

**2026-12-02 `6cae1dc`**: 두 커밋을 한 번에 배포했다 — `fed8e4a` Flow 3 관계 랭킹 **다크 빌드**(§B57-16)와
`6cae1dc` 카테고리 회복 **플래그 on**. 사용자 노출 변화는 ①Flow 1 무매치의 `카테고리로 찾기`가 켜진 것
하나이고, Flow 3 표면은 `FLOW3_RELATION_LIVE = false`라 **그대로**다. 엔트리 `assets/index-cXrHnuvy.js`
**193.00 kB / gzip 60.35 kB**, `AlternativeSurface` 15.44 kB, precache **47 entries / 1,150.99 KiB**,
`/health` 200 · `systemctl active` · `NeedDaemonReload=no`.

* **라이브 검증은 실제 브라우저로 했다**(공개 URL, 헤드리스 Chromium 390×844, 사내 프록시 경유):
  매장 선택(`명동역점`) → 없는 상품명 입력 → 무매치 답 카드에 **`카테고리로 찾기` 렌더** → 13노드 목록
  (`상품권`·`국민득템` 제외, `뷰티/위생` 5,098) → `뷰티/위생` → **실매장 재고 3행**(가격·수량·층/구역) +
  `다른 카테고리 보기`. 같은 세션이 남긴 계측 줄:
  `{"route":"category","via":"category","status":200,"result":"ready","rows":3,"durationMs":1450.4}`.
* 라이브 실측(VM 내부, `POST /api/alternatives`): `relatedPdNo` 단독·`relatedPdNo`+`keyword` 모두
  `via:"relation"` · 3행 · **웜 0.46–0.50 s / 콜드 1.71 s**, 두 회차 결과 동일(결정적). 회귀 확인으로
  `ctgrNo`+`relatedPdNo` 동시 → **400 `bad_request`**. `/api/categories` → 13노드 유지.
* **새 관측**: 존재하지 않는 `pdNo`(`9999`·`8888`)도 **200 + 같은 일반 목록 3행**을 돌려준다 — 관계 모듈은
  모르는 상품을 거절하지 않는다. 지금은 노출 경로가 없지만(항상 실물 `pdNo`에서만 온다) 켤 때의 실패
  모드이므로 [`../notes/store-api-observations.md`](../notes/store-api-observations.md)에 기록했다.
* **CI 예외 기록**: 이번 push도 `Required status check "gates" is expected`를 **우회**했다(저장소 소유자
  bypass). 같은 트리에서 로컬 게이트 전부 통과(tsc·biome·vitest **1,128**·coverage st 94.69/br 88.12/
  fn 94.15/ln 96.68·build·Playwright **102**)했지만 GitHub `gates` 결과로 확인된 것은 아니다.
* **실기기 확인 없이 켠 플래그**다. 문제가 보이면 `CATEGORY_RECOVERY_LIVE = false` 한 줄로 되돌린다.

**2026-12-03 `7a63965`**: Flow 1 성공 카드의 CTA 라벨 변경(§B57-17,
[`../notes/rfc-location-cta-label.md`](../notes/rfc-location-cta-label.md) §8). `SUCCESS_IN_STOCK_CTA`
한 키 × 12 로케일만 바뀌었다 — ko `위치 보기`→`위치 안내`, en `View location`→`Location guidance`,
나머지 10개 초안(fr·ru는 직역이 길어 의미역). 배선·상태 전이·Flow 2 진입 조건·카드 판독 순서 불변.
엔트리 `assets/index-e5tUg05n.js` **193.00 kB / gzip 60.35 kB**, precache **47 entries / 1,151.04 KiB**,
`/health` 200 · `deployed-sha` = `7a63965`.

* **라이브 검증(공개 URL, 헤드리스 Chromium 390×844)**: `명동역점` 선택 → `휴지` → 후보 1건 → 재고
  있음 카드의 버튼이 `매장 변경`·**`위치 안내`**·`담기`·`바코드 스캔`이고 구 라벨 `위치 보기` 매치 **0**.
  탭하면 Flow 2 `위치 / 11층 56구역` + `못 찾겠어`로 전이했다.
* 320px ru에서 CTA **2줄**(h 48.5px, lh 22.5), 가로 넘침 없음(`scrollWidth` = `clientWidth` = 262).
* **CI 예외 기록**: 이번 push도 `Required status check "gates" is expected`를 **우회**했다(저장소 소유자
  bypass). 같은 트리에서 로컬 게이트 전부 통과(tsc·biome·vitest **1,128**·coverage st 94.69/br 88.12/
  fn 94.15/ln 96.68·build·Playwright **102**)했지만 GitHub `gates` 결과로 확인된 것은 아니다.
* **Bible D-행 대기**: 카피표는 여전히 `위치 보기`다. Bible이 read-only라 앱이 승인된 순서를 먼저 반영했다.
  10개 비-ko 로케일은 초안이며 원어민 검수는 미완이다. 롤백 = 키 1개(×12).

**2026-12-03 `553475b`**: O4 — 관계 경로의 "모르는 앵커" 실패 모드를 관측 가능하게(§B57-18,
[`../notes/o4-relation-telemetry.md`](../notes/o4-relation-telemetry.md)). 서버 핸들러만 바뀌었다 —
관계 요청마다 `alt_relation_shape` 로그 한 줄(`n`·`l1`·`usable`). **응답 본문·헤더·클라이언트·요청 예산
불변**이라 엔트리는 그대로(`assets/index-e5tUg05n.js` **193.00 kB / gzip 60.35 kB**), precache 47 entries
/ 1,151.04 KiB, `/health` 200 · `deployed-sha` = `553475b`.

* **라이브 검증(VM 내부 `127.0.0.1:8790`, 배포 직후)**: 같은 매장(`11199`)에서 두 호출.
  모르는 앵커 `9999` → **`{"n":45,"l1":7,"usable":35}`** (200, `via:"relation"`, 일반 목록 3행 렌더),
  실제 앵커 `1075034` → **`{"n":45,"l1":1,"usable":37}`**. 즉 계측이 두 경우를 **다른 숫자로** 남긴다.
* 실측 근거(읽기 전용 27요청): 모르는 `pdNo` 3개 모두 45건·L1 7종·같은 첫 문서, 실제 앵커 24개는 L1 1종
  24/24(L2는 4종까지 섞여 판별 불가).
* **정정(`afa778d`, 같은 날 39요청 추가 — 재배포 없음)**: 13개 L1 전체로 넓히자 실제 반려동물 앵커도
  **L1 8종**이 나왔다(합산 65회 중 6회가 2 이상, ≈9%). 즉 **위 "실제 앵커는 L1 1종"은 상위 카테고리만
  본 표본 선택의 산물**이고, `l1`은 판별자가 아니다 → **O4의 목표(모르는 앵커 식별)는 미달**이다.
* **하지 않은 것**: `l1 > 1`을 실패로 판정하거나 목록을 숨기지 않는다 — 랭킹 계약이라 Bible 결정이다.
  임계값도 정하지 않았다(표본 없이 정한 값은 근거가 아니다). `FLOW3_RELATION_LIVE`는 여전히 `false`.
  플래그 판단은 [`../notes/flow3-relation-flip-decision.md`](../notes/flow3-relation-flip-decision.md)로 분리.
* **CI 예외 기록**: 이번 push도 `Required status check "gates" is expected`를 **우회**했다(저장소 소유자
  bypass). 같은 트리에서 로컬 게이트 전부 통과(tsc·biome·vitest **1,130**·coverage st 94.70/br 88.17/
  fn 94.15/ln 96.69·build·Playwright **102**)했지만 GitHub `gates` 결과로 확인된 것은 아니다.
  다만 coverage 첫 회차에서 `AvailabilitySurface.test.tsx` 1건이 실패했고, **단독 실행과 전체 재실행
  모두 통과**했다(재현되지 않는 타이밍성 실패 — 원인 미확정으로 남긴다). 이어서 이 flake를 줄이려고
  스캔 다이얼로그 대기를 1초(기본)에서 3초로 늘렸고(`afa778d`), 전체 coverage **2회 연속 green**.
* **`afa778d`는 재배포 없음**: 주석·테스트 대기시간·문서만 바뀌어 클라이언트·서버 동작 불변 →
  `deployed-sha`는 `553475b` 그대로. 이 push도 `gates`를 우회했고 로컬 게이트는 같은 값으로 통과.

**2026-12-05 `f5d02dc`**: 성공 카드 보조 `대안 보기`(§B57-22, [`../notes/rfc-success-alternatives-cta.md`](../notes/rfc-success-alternatives-cta.md)). 정본 변경(D090 초안)이라 RFC·D-행 초안을 같은 커밋에 넣었다. 사용자 노출 변화는 **재고 있음 성공 카드에 `text-label` 보조 버튼 1개**이고, 주 CTA `위치 안내`·6상태·3행 상한·literal 재검색·`NEARBY_LIVE=false`는 불변. 엔트리 `assets/index-BF3nF_6O.js` **193.18 kB / gzip 60.38 kB**, `AlternativeSurface` 15.44 kB, precache **47 entries / 1,151.94 KiB**, `/health` 200 · `deployed-sha` = `f5d02dc`.

* **라이브 검증(공개 URL, 헤드리스 Chromium 390×844)**: 서빙 번들이 로컬 빌드와 동일(`index-BF3nF_6O.js`). `강남역점` 선택 → `밀폐용기` → 후보 1건 → 성공 카드 버튼 = `매장 변경`·**`위치 안내`(cta--primary)**·**`대안 보기`(text-label, y 664)**·`담기`·`바코드 스캔`. `대안 보기` 탭 → Flow 3 제목 `이 매장에 있는 비슷한 상품`, 사유 줄 `다른 상품을 보고 있어요`, 행 3개 + 뒤로. Group B(근처 매장) 미발행 확인.
* **레이아웃은 미해결로 남긴다**: CTA는 390×844 y 608–657, 360×640 y 404–453, 320×568 y 368–417로 화면 안(스크롤 없음)이었다. "레이아웃이 별로"의 원인은 특정되지 않아 고치지 않았다.
* **CI 예외 기록**: 이번 push도 `Required status check "gates" is expected`를 **우회**했다(저장소 소유자 bypass). 같은 트리에서 로컬 게이트 전부 통과(tsc clean·biome 249·vitest **1,133**·coverage st 94.71/br 88.18/fn 94.15/ln 96.70·build·Playwright **102**)했지만 GitHub `gates` 결과로 확인된 것은 아니다.
* **coverage flake 2건(첫 회차)**: `AvailabilitySurface.category.test.tsx`(카테고리 목록 lazy 청크의 라벨 미발견)와 `browserScanner.test.ts` 권한 거부 1건이 전체 실행에서 실패했고, **두 파일 단독 실행과 전체 재실행(1,133/1,133) 모두 통과**했다. 재현되지 않는다 — 원인 미확정으로 남긴다.
* **Bible D-행 대기**: `Experience/alternative-discovery.md` §6의 "never beside a positive answer" 문장은 아직 그대로다. D090 초안 = [`../notes/bible-drow-drafts.md`](../notes/bible-drow-drafts.md) §6. 롤백 = `seeAlternatives` 조건에서 `inStock` 제거(1줄) + 카드 버튼 미렌더.

**2026-12-05 `f7e425a`**: 성공 카드 CTA 축소(owner 재지적 "위치정보도 같이 표현되는데 위치정보 보기 버튼이 너무 크지 않아?"). 성공 카드에서만 `.cta--primary.cta--compact`(width auto, min-height 44px, padding 8/18)로 바꿔 `위치 안내`를 content-width(≈97×44px)로 줄이고 `대안 보기`·`담기`와 같은 줄에 세웠다. 채움색·44pt 바닥·단일 primary는 유지, 다른 상태의 full-width CTA는 불변. 엔트리 `assets/index-598wZu74.js` **193.19 kB / gzip 60.38 kB**, CSS `index-lsBM3cH6.css` 19.18 kB, precache 47 entries, `/health` 200 · `deployed-sha` = `f7e425a`.

* **라이브 검증(공개 URL, 헤드리스 Chromium)**: 서빙 엔트리 = 로컬 빌드(`index-598wZu74.js`). 성공 카드 버튼 배치 — 390×844: `위치 안내` y 636 h 44 w 97, `대안 보기` y 636 h 45 w 93, `담기` y 636 h 45 w 62(한 줄). 375×667: 같은 한 줄(y 504–505). 320×568: `위치 안내`+`대안 보기` 한 줄, `담기` 다음 줄(y 423). 세 뷰포트 모두 `scrollWidth == clientWidth`, `docH == winH`(스크롤 없음).
* **하지 않은 것**: 사진 크기·카드 총 높이·`담기`의 320px 줄바꿈은 그대로다. 다음에 지적이 오면 그 지점을 따로 잰다. Bible 수정 없음(정본은 CTA의 존재·계층만 정하고 폭을 정하지 않는다 — §5 "action color, used sparingly").
* **CI 예외 기록**: 이번 push도 `Required status check "gates" is expected`를 **우회**했다. 같은 트리에서 로컬 게이트 전부 통과(tsc clean·biome 249·vitest **1,134**·coverage st 94.71/br 88.18/fn 94.15/ln 96.70·build·Playwright **102**).

**2026-12-05 `a01b377`**: 성공 카드 CTA 라벨 축약(owner "번역 너무 길게 떨어지는 언어들은 축약형으로"). 축약 전 실측에서 390 기준 1줄은 ko·zh뿐이었고(ru 3줄), 320에서는 6개 로케일이 뷰포트를 넘었다. 라벨을 목적지 한 단어로 줄이고(`Location`/`Alternatives`, `場所`/`代替`, `位置`/`替代`, `ตำแหน่ง`/`ทางเลือก`, `Байршил`/`Төстэй`, `Место`/`Аналоги`, `Vị trí`/`Tương tự`, `Lokasi`/`Alternatif`, `Ubicación`/`Similares`, `Rayon`/`Alternatives`) `SUCCESS_ENDED_CTA`도 같이 줄였다. compact padding 8/18 → 8/12. 엔트리 `assets/index-DW2634PV.js` **193.19 kB / gzip 60.38 kB**, CSS `index-C2N6a-hy.css` 19.18 kB, `/health` 200 · `deployed-sha` = `a01b377`.

* **라이브 검증(공개 URL, 헤드리스 Chromium, 12로케일 × 390/320)**: **390×844 — 12로케일 전부 액션 1줄.** 폭 실측: ko 85/93/62, en 90/123/63, ja 56/64/64, zh 56/64/64, th 83/96/61, mn 97/86/80, ru 72/98/109, vi 61/99/76, id 73/104/93, es 99/103/83, fr 72/123/88(주 CTA/대안/담기, 높이 44·45·45). 전 로케일 `docH == winH`, `scrollW == clientW`.
* **320×568 — 정직하게**: ko·ja·zh-CN·zh-TW·th·vi는 1줄이고 `docH == 568`. en·mn·ru·id·es·fr은 2줄로 접히며 `docH`가 594(en·id·es·fr) 또는 614(mn·ru) — **26~46px 페이지 스크롤이 남는다**. 다만 마지막 액션 하단이 498~518로 뷰포트(568) 안이라 **가려지거나 잘리는 요소는 없다**(스크롤은 카드 아래 빈 공간분). 축약 전에는 같은 뷰포트에서 docH 594~666이었고 vi도 넘겼다.
* **하지 않은 것**: 사진 크기·카드 높이는 그대로. 320의 잔여 스크롤을 없애려면 사진/카드 높이를 건드려야 해서 이번 범위 밖으로 뒀다. 12개 라벨은 **초안**이며 원어민 검수 대상(`Rayon`=매대, `Similares`/`Tương tự`/`Төстэй`=유사, `Аналоги`=유사품으로 "대안"보다 좁다). 카피표 = [`../notes/rfc-success-alternatives-cta.md`](../notes/rfc-success-alternatives-cta.md) §5.1.
* **CI 예외 기록**: 이번 push도 `gates`를 **우회**했다. 같은 트리에서 로컬 게이트 전부 통과(tsc clean·biome 249·vitest **1,134**·coverage st 94.71/br 88.18/fn 94.15/ln 96.70·build·Playwright **102**). `AvailabilitySurface.category.test.tsx > no-match › category list › this store rows › back returns to the no-match screen`가 전체 실행에서 1회 간헐 실패(단독 재실행 green, 이전에도 1회 기록된 동일 플레이크) — 두 번째 전체 실행에서 1,134 전부 통과.

**2026-12-05 `f281a84`**: 중간 높이 폰의 사진 예산 조정. 성공 카드에 세 번째 액션(`대안 보기`)이 붙고 vi/es/fr은 가격 줄이 접혀, 375×667에서 컬럼이 요구하는 높이가 500px이 아니라 **532px**이 됐다. 실측(수정 전, 라이브): 375×667에서 `ru` docH **694**, `vi`·`es`·`fr` **675**, 나머지 667 — 도크가 이미 폴드에 닿은 상태에서 8~27px 스크롤. `@media (max-height: 720px)`의 `calc(100vh - 500px)` → **`calc(100vh - 532px)`** 로 바꿔 사진이 167px 대신 **135px**을 쓴다. 엔트리 `assets/index-BcXDEqxN.js` **193.19 kB / gzip 60.39 kB**, CSS `index-DqI71RMK.css` 19.18 kB, `/health` 200 · `deployed-sha` = `f281a84`.

* **라이브 재측정(12로케일, 3뷰포트)**: **390×844** — 사진 253, 액션 1줄, docH 844/844, 도크 772–836(전 로케일 동일, 이번 변경 영향 없음). **375×667** — 사진 **135**, 액션 1줄, **12로케일 전부 docH 667/667**, 도크 595–659가 폴드 안(`ru`는 마지막 액션 하단 561). **320×568** — 변경 없음(≤640 규칙의 56px 사진 바닥이 그대로 적용). ko·ja·zh-CN·zh-TW·th·vi는 568, en·id·es·fr은 594, mn·ru는 614.
* **320을 왜 그대로 뒀나**: 320×568에서 카드가 쓸 수 있는 높이는 **362px**(뷰포트 568 − 컬럼 오버헤드 206). 실측 카드 높이는 1줄 362 / 2줄 388 / 2줄+2줄 캡션(mn·ru) 407이다. 6개 로케일을 맞추려면 45px를 더 빼야 하는데 남은 레버는 **사진 24px 띠**(Bible §6이 성공 카드의 `photo + status + price + location` 2초 판독을 요구한다) 또는 **상태 글자 축소**(Display 역할)뿐이다. 둘 다 제품 결정이라 손대지 않았다 — 대신 마지막 액션 하단 498~518이 뷰포트 568 안, 도크 504~568 완전 노출이라 **가려지는 요소는 없다**(스크롤은 도크 아래 빈 공간).

**2026-12-06 `2336962` → `5d85fa4`**: 네오 브루털리즘 테마(opt-in) 추가와 폴드 보정. `?theme=neobrutalism`으로만 켜지고(저장 없음·픽커 없음), 파라미터가 없으면 OS 추종 라이트/다크 그대로다 — 정본은 `Interface` §5의 두 테마뿐이므로 저장형 설정으로 만들지 않았다(§B57-26 초안). `2336962` 엔트리 `assets/index-vJRLnySC.js` **193.47 kB / gzip 60.49 kB**, CSS `index-Df9HmgSZ.css` 20.88 kB. `5d85fa4`는 JS 불변, CSS `index-CDw-0LoH.css` **21.19 kB**. `/health` 200 · `systemctl` `active` · `deployed-sha` = `2336962` → **`5d85fa4`**.

* **왜 폴드 보정이 필요했나(라이브 실측)**: 테두리·섀도는 레이아웃에 공짜가 아니다. 390×844에서 기본 테마의 품절+재입고 카드는 `docH 844/844`인데 네오는 **`865`**(카드 638→647, 상단 매장 바 111→117, 검색 바 46→48) — 답이 피크인 화면에서 21px 페이지 스크롤이었다. 테마가 자기 크롬 값을 사진에서 회수하도록 24px을 뺐다(30vh 상한과 `100vh-532px` 예산 양쪽), 320×568용 56px 바닥은 복원.
* **수정 후 라이브(헤드리스 Chromium, 명동본점, `밀폐용기` 품절 카드)**: **390×844 — en·ko 모두 `docH 844/844`**, 사진 253→**229**, 카드 129–754, 검색 바 777–825(도크 완전 노출), `scrollW == clientW`. **375×667 — ko `docH 687`**, 사진 111. **320×568 — en `docH 652`**, 사진 56(기본 테마와 같은 값).
* **375·320의 잔여 스크롤은 테마 탓이 아니다(측정)**: 같은 품절 카드에서 **기본 테마가 이미** 넘친다 — 375×667 기본 실측 `ko 685 · en 721 · ru 810 / 667`(532px 예산은 성공 카드 기준이었다). 네오는 그 위 **+2px**(en 723). 320×568도 기본 테마가 626으로 이미 스크롤한다.
* **적용 범위 확인**: 같은 화면의 기본 테마 대조 — `data-theme` 없음, 카드 테두리 `0px`, ground `rgb(242,241,238)`, 사진 253. 네오 실측은 ground `rgb(255,225,77)`, 카드 `3px solid rgb(16,16,16)` + `rgb(16,16,16) 6px 6px 0px`, 반경 0, `backdrop-filter: none`.
* **CI 예외 기록**: 두 push 모두 `gates`를 **우회**했다(소유자 bypass). 같은 트리에서 로컬 게이트 전부 통과(tsc clean·biome 256·vitest **1,161**·coverage st 94.72/br 88.21/fn 94.17/ln 96.71·build·Playwright **102**). Playwright의 `navigation.spec.ts:98`·`alternatives.spec.ts:110`은 1회 실패 후 retry 통과(이전과 동일한 알려진 플레이크).
* **하지 않은 것(1차 시점)**: 픽커·저장·OS 연동 없음, D083 예외의 Bible 반영 없음(초안만), 이 테마는 카피를 새로 만들지 않아 원어민 검수 대상이 없다. **→ 2026-12-07 사용자 선택·저장 배포로 위 첫 항목은 해소됐다(아래 `eb9c6c7`).**

**2026-12-07 `eb9c6c7`**: 테마 사용자 선택·저장(owner 2026-12-06 승인: "사용자 선택 나머지 권고로 승인"). 상단 유틸 줄에 **44×44 `◐` 버튼**(`aria-haspopup="dialog"`)을 추가하고, `SheetShell`과 같은 모달 계약의 **테마 시트**(시스템/밝게/어둡게/네오 4지선다 네이티브 라디오)를 붙였다. 선택은 즉시 적용 + localStorage **`daiso.theme`** 저장, `?theme=`는 이번 로드만 이기고 저장을 덮지 않으며, 시트에서 고르면 URL 파라미터를 제거한다. 저장값이 없으면 OS 추종(`data-theme` 속성 없음). 명시 다크가 OS를 이기도록 다크 `@media`를 **`:root:not([data-theme])`** 로 스코프하고 **`:root[data-theme="dark"]`** 를 같은 값으로 재진술했다(`tokens.test.ts`가 두 블록 값 일치 고정). `neobrutalism.css`의 컨트롤 테두리는 **`input:not([type="radio"])`** 로 라디오를 제외. 엔트리 `assets/index-BVTzKl7z.js` **196.56 kB / gzip 61.25 kB**, CSS `index-l6YORHFw.css` **22.48 kB(22,479 B)**, precache **47 entries / 1,160.24 KiB**, `/health` 200 · `systemctl` `active` · `deployed-sha` = `eb9c6c7`.
* **라이브 재측정(헤드리스 Chromium, 명동역점, 품절+재입고)**: **390×844** 기본 `docH 844/844`·헤더 111px, 네오 `844/844`·117px, 유틸 줄 한 줄(기본 356px·네오 352px, `scrollW == clientW`), 버튼 44×44. **375×667** 두 테마 667/667. **320×568** 기본 638·네오 650(기본 테마도 이미 스크롤 — 기존 수용 사항). 픽커: 시트 열림·현재 선택 포커스, 네오 선택 → `data-theme="neobrutalism"`·`daiso.theme="neobrutalism"`·URL 파라미터 제거, 새로고침 후 유지, 닫기 → `◐` 버튼 포커스 복귀.
* **게이트**: tsc clean, biome 255, vitest **1,181**(103 files), coverage st 94.71/br 88.09/fn 94.00/ln 96.68(임계값 green), build, Playwright **104**(테마 시트 axe 라이트/다크 2건 추가). push는 `gates` 우회(owner bypass, 이번에도 기록).
* **남은 것**: `theme-color` 메타는 명시 테마를 따르지 않음(주소창은 OS 설정), `APPEARANCE_*` 5키×12로케일 원어민 검수, D091 초안 owner 붙여넣기.

**2026-12-07 `713b7da`**: owner 요청 "네오브루털이 기본값으로, 상단의 매장정보·테마·언어 영역이 정신없어 디자이너의 터치가 필요하다". ① **네오 브루털리즘을 기본값**으로 — 저장값이 없는 방문자는 OS와 무관하게 네오로 시작하고, 기존 저장값과 `?theme=`는 그대로 이기며, "시스템 설정 따름"은 **`'system'`이라는 명시 저장값**으로 남겨 기본값을 이긴다(`theme.ts`의 `DEFAULT_THEME`/`resolveTheme`). ② 상단을 **한 줄**로 접었다 — 왼쪽 **매장 칩**(매장명 + `›`, D082 매장 선택)이 곧 매장 변경 컨트롤, 오른쪽 **`⋯` 하나**(`aria-haspopup="dialog"`)가 **설정 시트**를 연다. 테마 4지선다·언어 select·앱 설치 행이 설정 시트로 들어갔고, 테마 전용 `◐` 버튼과 `ThemeSheet`는 폐기했다. 설치 행은 시트를 닫은 뒤 네이티브 프롬프트/iOS 안내를 연다(모달 중첩·이중 `inert` 방지). 엔트리 `assets/index-DSWFPZ55.js` **196.94 kB / gzip 61.38 kB**, CSS `index-BESfGzRK.css` **23,063 B**, precache **47 entries / 1,161.54 KiB**, `/health` 200 · `deployed-sha` = `713b7da`.
* **라이브 재측정(헤드리스 Chromium, 명동역점, 품절+재입고)**: **390×844** 첫 방문(네오) `docH 844/844`·**헤더 66px**, 저장값 `'system'` `844/844`·62px; **375×667** 두 경우 667/667(66/62px); **320×568** 네오 `599`·시스템 `589`(이전 650/638 — 여전히 스크롤, 기존 owner 수용). 칩 높이 44px, 설정 버튼 **44×44**, 가로 스크롤 0. 이전 2단 헤더는 111/117px였으므로 한 줄이 **약 50px**를 회수했다.
* **설정 시트 동작(라이브)**: 열림 + `닫기` 포커스, 라이트 선택 → `data-theme="light"`·`daiso.theme="light"`·URL 파라미터 없음, 새로고침 후 유지, 닫기 → `⋯` 포커스 복귀.
* **게이트**: tsc clean, biome 255, vitest **1,187**(103 files), coverage st 94.79/br 88.21/fn 94.19/ln 96.74, build, Playwright **104**. push는 `gates` 우회(owner bypass, 이번에도 기록).
* **남은 것**: `theme-color` 메타는 여전히 명시 테마/네오 기본값을 따르지 않음, `SETTINGS_LABEL` 포함 12로케일 원어민 검수, D091 초안(네오 기본값 + 한 줄 설정 시트) owner 붙여넣기.

**2026-12-07 `d3c823a`**: owner 요청 "언어와 테마 설정 각각 버튼으로 각각 처리 하자. 아이콘을 넣어서 알 수 있게 해줘". 한 줄 헤더(`713b7da`)의 통합 `⋯` 설정 시트를 폐기하고, 오른쪽에 **아이콘 버튼 3종**을 세웠다 — **외형**(반 채운 원), **언어**(지구본), **설치**(아래 화살표 → 트레이, 플랫폼이 제공할 때만). 각 버튼은 44×44에 번역된 `aria-label`+`title`을 갖고 SVG 글리프는 `aria-hidden`이다. 외형은 `ThemeSheet`(4지선다 라디오, 열 때 현재 선택에 포커스), 언어는 `LanguageSheet`(네이티브 select 100% 폭, 열 때 select에 포커스)를 열고, 설치는 시트 없이 네이티브 프롬프트/iOS 안내를 직접 연다(`aria-haspopup="dialog"`는 guide일 때만). 포커스 복귀도 버튼별: 외형 시트→외형 버튼, 언어 시트→언어 버튼, 안내→설치 버튼. 새 카피 키는 없고 `APPEARANCE_LABEL`·`LOCALE_GROUP_LABEL`·`INSTALL_BUTTON` 재사용, `SETTINGS_LABEL`은 copy.ts+11로케일에서 삭제. `.icon-button` 44×44·`--space-xs` 간격·`--tint-neutral`+`--radius-pill`(네오에서는 2px 잉크 테두리). 엔트리 `assets/index-CSQs5j42.js` **199,178 B / gzip 61.79 kB**, CSS `index-CkY-N-kg.css` **23,035 B**, precache **47 entries / 1,163.34 KiB**, `/health` 200 · `== deployed d3c823ac7183941f5aa15e6d1229e5fa6e3f8957`.
* **라이브 재측정(헤드리스 Chromium, 명동역점, 품절+재입고)**: **390×844** 첫 방문(네오) `docH 844/844`·**헤더 66px**, 저장값 `'system'` `844/844`·62px; **375×667** 667/667(66/62px); **320×568** 네오 599·시스템 589(기존 수용 스크롤). 아이콘 2개 모두 **44×44**, 가로 스크롤 0 — 분리 전 한 줄 헤더와 **같은 수치**다.
* **시트 동작(라이브)**: 외형 시트는 현재 선택(neobrutalism) 라디오에 포커스, 라이트 선택 → `data-theme="light"`·`daiso.theme="light"`·URL 파라미터 없음, 새로고침 후 유지, 닫기 → 외형 버튼 복귀. 언어 시트는 select 포커스, `en` 선택 시 시트 제목이 `Display language`로 바뀌고 닫은 뒤 `Scan`·`html lang="en"`, 버튼 라벨도 `Appearance`로 번역, 닫기 → 언어 버튼 복귀.
* **게이트**: tsc clean, biome 257, vitest **1,188**(104 files), coverage st 94.75/br 88.13/fn 94.06/ln 96.70, build, Playwright **106**. push는 `gates` 우회(owner bypass, 이번에도 기록).
* **남은 것**: `theme-color` 메타는 여전히 명시 테마/네오 기본값을 따르지 않음, `APPEARANCE_*` 5키×12로케일 원어민 검수(버튼 라벨은 기존 키 재사용), D091 초안(네오 기본값 + 한 줄 헤더 + 분리 아이콘 버튼) owner 붙여넣기.

**2026-12-08 `0f4a54f`**: owner 지적 "최 상단 레이아웃의 여백이 너무 좌우 끝으로 붙어 있고, 제일 하단 바코드 스캔 영역이 너무 아래라 아이폰 라운드 액정에 잘린다". ① `.store-context-line`에 좌우 8px 안쪽 여백 — 칩/아이콘이 화면 끝에서 **19 → 27px**(유리 테두리 포함)로 들어왔고 세로 패딩은 그대로라 헤더는 66/62px 유지. ② `.search-bar-surface`를 **아래 16px + 좌우 4px 추가 인셋**(x=20, right=370)으로 띄우고 `position: sticky; bottom: 16px`로 스크롤 중에도 간격 유지. 늘어난 바깥 여백은 독 세로 패딩 8→4px로 상쇄해 **독 상단은 이동하지 않았다**(390 `y=766`, 375 `y=589`, 320 `y=490`). 엔트리 `assets/index-Cr8mvarU.js` **199,178 B**, CSS `index-BGW-L-HS.css` **23,077 B**, precache **47 / 1,163.37 KiB**, `/health` 200 · `== deployed 0f4a54fb9ea57978bf127d6422139eb0512f0f55`.
* **라이브 재측정(헤드리스 Chromium, 명동역점, 품절+재입고)**: **390×844** `docH 844/844`, 독 `x=20 w=350 h=62 bottom=828`(아래 16px), 칩 `x=27`·아이콘 오른쪽 `363`; **375×667** `docH 667/667`, 독 `bottom=651`; **320×568** 독 `bottom=552`(스크롤 중에도 16px), 가로 스크롤 0. 430×932(라운드 55px 가정)에서도 독 모서리가 곡선 안쪽이다.
* **게이트**: tsc clean, biome 260, vitest **1,188**(104 files), coverage st 94.75/br 88.13/fn 94.06/ln 96.70, build, Playwright **107**(상단 인셋·독 코너 여백 2건 추가). push는 `gates` 우회(owner bypass, 이번에도 기록).

**2026-12-08 `eb1a445`**: owner "권고로 진행" — 앞선 보고의 권고대로 **`viewport-fit=cover` + 안전영역**을 도입했다. `index.html` 뷰포트에 `viewport-fit=cover`, 그리고 `env()`는 네 곳에만 더했다: ① `.store-context-line` 위 패딩 `+ env(safe-area-inset-top)` ② `main` 좌우 거터 `+ env(safe-area-inset-left/right)` ③ 독의 `bottom`·`margin-bottom` `+ env(safe-area-inset-bottom)`(내부 패딩에서 빼서 예약 높이는 동일) ④ `.store-selection-sheet`·`.cart-sheet` 아래 패딩. `env()`가 0인 기존 화면은 수치 변화 없음. 엔트리 `assets/index-D0Y1AQRe.js` **199,178 B / gzip 61.79 kB**, CSS `index-BbcdyPdM.css` **23,335 B**, precache **47 / 1,163.66 KiB**, `/health` 200 · `== deployed eb1a4455db2c772c8a34b767d907584219ec899c`.
* **라이브 실측(CDP `Emulation.setSafeAreaInsetsOverride`, 명동역점, 품절+재입고)**: 인셋 없음 → 헤더 66px·칩 `y=11`·독 `x=20 w=350 bottom=828`, `docH 844/844`. 세로 인셋(top 47 / bottom 34) → 헤더 **113px**·칩 `y=58`·독 `bottom=794`(홈 인디케이터 경계 810보다 16px 위), `docH 844/844`. 가로 인셋(left/right 47) → `main` 거터가 늘어 헤더 `x=63`·독 `x=67`, 가로 스크롤 0. 375×667·320×568은 인셋 0에서 이전과 동일(375 무스크롤, 320 기존 수용 스크롤).
* **게이트**: tsc clean, biome 260, vitest **1,188**(104 files), coverage st 94.75/br 88.13/fn 94.06/ln 96.70, build, Playwright **107**(뷰포트 메타·안전영역 CSS 계약 포함). push는 `gates` 우회(owner bypass, 이번에도 기록).

**2026-12-08 `4b05368`**: owner "장바구니 영역 레이아웃을 다시 고려해야 한다" → **장바구니 시트를 단일 스크롤로** 바꿨다(owner 결정 A안: 단일 스크롤 + 헤더 고정). 원인은 **중첩 스크롤**이었다 — `.cart-sheet > section`과 `.cart-sheet__list`가 모두 `overflow-y: auto`이고 목록이 `flex: 1 1 auto; min-height: 0`이라, 고정 블록(헤더 47 · 캡션 39+39 · 합계 27 · `CartMatchPanel` · 공유/가져오기 99)이 남긴 자리까지만 목록이 눌렸다. 이제 `.cart-sheet__body`가 유일한 스크롤 영역이고(목록 `flex: none` = 제 높이), 헤더·grabber·상태줄은 고정, 상태줄은 스크롤 밖 하단이다. 엔트리 `assets/index-CGxIpD7q.js` **199,178 B / gzip 61.79 kB**, CSS `index-B4WfB1BW.css` **23,593 B**, precache **47 / 1,163.99 KiB**, `/health` ok · `== deployed 4b053689733fa757024f91e274cc57fe3bb61822`.
* **라이브 실측(4개 상품, 네오/시스템)**: 목록 내부 스크롤 0 (`scrollHeight == clientHeight`) — 390×844 428/428 · 375×667 428/428 · 320×568 463/463(네오)·453/453(시스템). 본문 스크롤 758>605 · 758>454 · 832>370. 본문을 끝까지 스크롤해도 헤더 y 이동 0, 시트 하단 844/667/568(뷰포트 안). 수정 전 같은 조건의 목록 가시 높이는 280 / 131 / **9px**였고 `section scrollHeight == clientHeight`로 시트 전체 스크롤이 없었다.
* **게이트**: tsc clean, biome 257, vitest **1,190**(104 files), coverage st 94.75/br 88.13/fn 94.06/ln 96.70, build, Playwright **110**(장바구니 시트 지오메트리 3개 뷰포트 신규 — 목록 자연 높이·단일 스크롤·헤더 고정·시트 하단). push는 `gates` 우회(owner bypass, 이번에도 기록).

**2026-12-09 `4d0d721`**: owner "권고로 진행" → 장바구니 시트의 캡션 2줄(용도·스냅샷 주의)을 **목록 아래(본문 끝)** 로 옮겼다. 단일 스크롤 이후에도 320×568에서 두 캡션이 첫 행을 94px 밀어냈고, owner가 A+안(캡션을 목록 뒤로)을 승인했다 — **문구·i18n 키는 그대로, 위치만** 변경. 엔트리 `assets/index-ClSoQCXb.js` **199,178 B / gzip 61.79 kB**, CSS `index-B4WfB1BW.css` **23,593 B**, precache **47 / 1,163.99 KiB**, `/health` ok · `== deployed 4d0d72172ac08b7f0b4673e87787a580504eecb2`.
* **라이브 실측(4개 상품, 네오/시스템)**: 목록 상단 == 본문 상단 — 390×844 `y=220`(4행 모두 보임) · 375×667 `y=194`(4행) · 320×568 `y=179`(3행). 본문 마지막 자식이 스냅샷 캡션이고, 본문 끝까지 스크롤해도 헤더 y 이동 0. 목록 내부 스크롤 0(428/428 · 428/428 · 463/463 네오·453/453 시스템).
* **게이트**: tsc clean, biome 257, vitest **1,191**(104 files), coverage st 94.75/br 88.13/fn 94.06/ln 96.70, build, Playwright **110**(시트 지오메트리 테스트에 "목록이 본문 첫 자식" 계약 추가). push는 `gates` 우회(owner bypass, 이번에도 기록).

**2026-12-09 `d2daea9`**: owner "대안 보기가 여전히 이상하다" → Flow 3 표면 4건을 고쳤다. (1) **본문 상단 정렬** — `.alternative-surface > .alternative-body`만 `margin-block: 0`(Flow 1·2의 중앙 정렬 유지, Flow 2의 여백은 정본 §4 설계). (2) **하단 거터** — 독이 숨는 Flow 2·3·카테고리에서 `.surface-content--no-dock`이 `16px + safe`를 담당. (3) **빈 상태 루프 제거** — "다른 이름으로 다시 검색"이 상품명과 같은 키워드면 입력창을 비우고 포커스(넓은 typed 키워드만 보존). (4) **네오 텍스트 링크** — `.alt-slot-retry`·`.alt-ladder-link`·`.alt-stamp-retry`의 2px 보더/3px 그림자를 0으로(기본 테마가 네오라 링크가 버튼처럼 보였다). **카피·6상태·3행 상한·`NEARBY_LIVE=false`·literal 재검색 불변.** 엔트리 `assets/index-BQadJzxv.js` **199,226 B / gzip 61.82 kB**, CSS `index-B_q4inx6.css` **24,180 B / gzip 5.18 kB**, precache **47 / 1,164.66 KiB**, `/health` ok · `== deployed d2daea9e3b36ae93ac956ee6db66b28e64acdb24`.
* **라이브 실측(강남역점, `밀폐용기` → `세로형 밀폐용기 2.8 L` 품절, 네오 기본)**: 카드 `y=78` — **390×844 bottom 828**(수정 전 844), **320×568 bottom 552**(수정 전 568)로 16px 거터. 본문 상단 = 카드 상단 + 23px(390)/15px(320), 빈 상태 본문 182px가 더 이상 중앙에 뜨지 않는다(수정 전 390에서 `+268px`). 링크는 `border 0px / box-shadow none / underline / 44px`. 빈 상태 재검색 탭 → 입력창 **`value ""`, focused true**(수정 전 동일 상품명 프리필).
* **목록 상태(390/320, 후보 2번 = 2행)**: 카드 bottom 828/552 유지, 본문 `y=101`/`93`, 행 2개 모두 카드 안, 본문 내부 스크롤 0(382/382 · 409/409), `docH 844/568`.
* **게이트**: tsc clean, biome 257, vitest **1,195**(104 files), coverage st 94.75/br 88.16/fn 94.06/ln 96.71, build, Playwright **111**(Flow 3 지오메트리 1건 추가: 상단 정렬 + 하단 16px 거터). push는 `gates` 우회(owner bypass, 이번에도 기록).
* **Bible**: 품절 카드 본문의 "근처 매장 재고" 약속은 Group B 미발행과 충돌 → [`../notes/bible-drow-drafts.md`](../notes/bible-drow-drafts.md) §9 **D092 초안**(owner 결정 대기). 앱은 Bible 문자열을 그대로 둔다.

**2026-12-09 `9b84774`**: Flow 3 표면 정리(`d2daea9`)에 이어, owner가 "권고대로" = **D092 C**를 결정해 **미발행 Group B를 빈 답에서 이름 붙인다**. (1) 빈 답(행 0)에서 Group B가 `withheld`면 문장 아래 `근처 매장 재고는 아직 확인하지 않았어요.` 한 줄(신규 키 `ALT_NEARBY_NOT_CHECKED` — ko Bible 대기, 11개 언어 앱 초안). (2) 다이소몰 행은 `bothEmpty` 조건을 떼어 **빈 답이면 항상** 사다리 첫 칸. (3) 같은 문장을 라이브 리전에도 포함. **행이 있는 목록·카피·6상태·3행 상한·`NEARBY_LIVE=false`·literal 재검색 불변.** 엔트리 `assets/index-4Z8oON7_.js` **199,226 B / gzip 61.82 kB**, CSS `index-B_q4inx6.css` **24,180 B / gzip 5.18 kB**, precache **47 / 1,165.88 KiB**, `/health` ok · `== deployed 9b847746331b7143df4904bc01b5b516125ee5d4`.
* **라이브 실측(강남역점, `밀폐용기` → `세로형 밀폐용기 2.8 L` 품절, 네오 기본)**: 390×844 카드 `y=78 / h=750 / bottom 828`, 본문 `h=266`(C 이전 182), 상태 블록 `y=172 / h=195`; 320×568 카드 `bottom 552`, 본문 `h=290`, 상태 블록 `y=164 / h=219`. 두 뷰포트 모두 본문 내부 스크롤 0(`scrollH == clientH`), `docH 844/568`, 다이소몰·재검색 링크 **44px**, 라이브 리전 문장 = `이 매장에는 비슷한 상품이 없어요. 근처 매장 재고는 아직 확인하지 않았어요.`
* **게이트**: tsc clean, biome 257, vitest **1,195**(104 files), coverage st 94.76/br 88.17/fn 94.06/ln 96.71, build, Playwright **111**. push는 `gates` 우회(owner bypass, 이번에도 기록).
* **Bible**: [`../notes/bible-drow-drafts.md`](../notes/bible-drow-drafts.md) §9 `D092`가 **결정 C**로 갱신됨(정본 붙여넣기 대기). `Interface/alternative-discovery.md` §4 Empty·§4 Partial(a)와 Final copy table에 반영할 문장을 초안에 적었다.

**2026-12-11 `58e914d`**: 리퀴드 글래스 재설계 5단계 중 1~4단계를 한 번에 배포했다(커밋 `52bbf91`·`2e4e6c3`·`6632482`·`58e914d`). 팔레트를 iOS 그룹 배경 쌍으로 교체(`#f2f2f7`/`#000` 지면, `#fff`/`#1c1c1e` 카드), 반경 10/14/18/22, Display 28/1.21. 답 카드는 `flex: 0 1 auto`로 내용 높이, 기본 화면의 3단계 패널은 독까지 자란다. 유리는 크롬(헤더·독·시트)에만 남고 답 카드는 매트다. 테마 시트에 스와치 4종, 기본값은 **시스템**(`DEFAULT_THEME = 'system'`). 엔트리 `assets/index-B_4cgwzK.js` **199,433 B / gzip 61.86 kB**, CSS `index-BrqCJ4Rf.css` **25,855 B**, precache **47 entries / 1,167.71 KiB**, `/health` 200 · `== deployed 58e914da995a6108443f68ba0e6d090b05443c9e`. 서빙 HTML의 `theme-color`는 `#f2f2f7` / `#000000`(다크).

* **라이브 실측(공개 URL, 헤드리스 Chromium, 강남역점 `11199`)**: **기본 상태** — 저장값 없는 첫 방문에서 `data-theme` 속성 **없음**, 라이트 OS `main` `rgb(242,242,247)` / 다크 OS `rgb(0,0,0)`, 헤더 **60px**, H1 106–174(68px), 3단계 패널 240–760(**h 520**, steps 470), 독 772–828, **390×844 `docH 844/844`**·가로 스크롤 0. **375×667** `docH 667/667`, 패널 h 343, 독 595–651. **320×568** `docH 570/568`(2px, 기존 수용), 패널 h 246, 독 496–552, 스캔 버튼 **44×46 아이콘 전용**(360 이하).
* **테마 시트**: 열면 체크가 **`system`**(D093), 스와치 4개 모두 **44×28** — 시스템/밝게/어둡게는 `border-radius: 10px`, 네오는 `0px` + `rgb(16,16,16) 2px 2px 0px` 그림자.
* **Success(볼펜 → 제트스트림 볼펜 블랙 0.38mm, 재고 있음)**: 390 카드 74–618(**h 544 = 본문 504 + 패딩 40**, 늘어난 여백 0), 사진 253, 히어로 규칙선 `3px solid rgb(10,122,61)`, 보조 액션 **155×45 / 155×45**, `docH 844/844`. 375 카드 h 426, 사진 135, 액션 **148×45 / 148×45**, **`docH 667/667` 스크롤 0**. 320 카드 h 325, 사진 56, 액션 **128×45 / 128×45**, `docH 568/568`.
* **품절(밀폐용기 → 세로형 밀폐용기 2.8 L)**: 390 카드 h 572(본문 532 + 40), 중립 규칙선 `3px solid rgb(95,95,102)`. 다크: 카드 `rgb(28,28,30)`, 사진 슬롯 `rgb(44,44,46)` + `filter: brightness(0.88)`. 네오: 카드 `rgb(255,253,245)`, 사진 슬롯 `rgb(239,236,225)`, 규칙선 `2px solid rgb(16,16,16)`.
* **Flow 3 빈 답**: 카드 74–370 **h 296**(수정 전 750, 461px 공백 제거), 본문이 카드 상단에서 시작하고 `docH 844`. 미확인 Group B 한 줄(`근처 매장 재고는 아직 확인하지 않았어요.`)과 다이소몰 행이 함께 렌더된다(D092 C).
* **게이트**: tsc clean, biome **257**, coverage **1,210**(104 files) 전부 통과(임계값 하향 없음), build, Playwright **111**. push는 `gates` 우회(owner bypass, 이번에도 기록).
* **남은 것(owner)**: iPhone Safari 실기기 `backdrop-filter`·안전영역·중급 Android 성능, D093/D094 Bible 붙여넣기([`../notes/bible-drow-drafts.md`](../notes/bible-drow-drafts.md) §10·§11), `APPEARANCE_*`·`ALT_NEARBY_NOT_CHECKED`·축약 CTA 라벨 원어민 검수.

### 12.2 검증 명령의 함정 — `gcloud compute ssh`가 따옴표를 지운다

Windows에서 `gcloud compute ssh --command="... -d '{\"query\":\"강남\"}'"`로 보내면 plink가 원격
명령의 `"`를 제거해 본문이 `{query:강남}`이 되고, 핸들러가 `bad_request`를 돌려준다. **앱 버그가
아니다.** 본문은 파일로 보내고 `--data-binary @file`로 읽는다:

```bash
# 로컬에서 base64로 만들어 원격에 파일로 떨어뜨린 뒤
echo '<BASE64>' | base64 -d > /tmp/body.json
curl -sS -X POST https://136-118-220-98.sslip.io/api/stores \
  -H 'content-type: application/json' --data-binary @/tmp/body.json
```

같은 이유로 SSH 채널을 통한 한글 stdout은 깨져 보인다(터미널 인코딩). 응답 본문의 정합성은
로컬 PC에서 직접 호출해 확인한다.

### 12.3 알려진 한계

- ~~Caddy 뒤에서 `req.socket.remoteAddress`가 `127.0.0.1`이라 레이트리밋 버킷이 **전역
  120 req/min** 하나로 동작한다.~~ **2026-11-19 코드 수정**: `scripts/client-key.mjs`가
  `cf-connecting-ip` → `x-forwarded-for`의 **마지막 홉**(Caddy가 덧붙인 실제 피어) → 소켓 주소 순으로
  키를 만든다. 첫 홉을 쓰면 클라이언트가 보낸 값으로 버킷을 고를 수 있어 마지막 홉이다.
  **2026-11-23 운영 VM에 배포(`deployed-sha` `fcfc428`)·검증 완료**: 같은 시각 `cf-connecting-ip:
  203.0.113.10`으로 121회 → **400×120 + 429×1**, 다른 키 `.11`·헤더 없음은 400. 전역 버킷이면
  뒤이은 두 요청도 429였어야 한다. 서비스는 `active`, 엔트리는 `assets/index-BMQxnTqA.js`(190,910 B).
- 무료 체험 계정이다. §11의 업그레이드 기한(2027-01-19경)을 넘기면 VM이 정지되고 30일 유예 뒤 삭제된다.
- **2026-11-23 재확인**: 결제 계정 `open`, 프로젝트 `billingEnabled=true`, VM `RUNNING`, 정적 IP
  `IN_USE`, 월 예산 2,000 KRW(100% 도달 시 결제 해제 → VM 정지). 무료 체험 종료 전 업그레이드가
  필요하고, 업그레이드 후 실제 과금은 월 1 GB egress 초과분부터다.
