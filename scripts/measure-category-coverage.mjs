// Read-only measurement backing open-questions §B57 / docs/notes/rfc-category-axis.md §7.
// Answers: for a category node, how many of the vendor's top-N products are store-carryable
// bases, and how many are actually in stock at one store — plus the latency of both legs.
//
// Usage (on the proxy VM, where the vendor key lives):
//   set -a; . ~/apps/daiso-finder-proxy/.env; set +a; node scripts/measure-category-coverage.mjs
//   STORE=10803 node scripts/measure-category-coverage.mjs
//
// Not imported by the app; not a test. Bounded: 6 probes × (1 search + 1 stock batch).
// Recorded run (2026-11-30): store 11199 강남역점, results in rfc §7.
import crypto from 'node:crypto';

const KEY = process.env.PRE_AUTH_ENC_KEY;
if (!KEY) {
  console.error('PRE_AUTH_ENC_KEY missing');
  process.exit(1);
}
const FAPI = 'https://fapi.daisomall.co.kr';
const WWW = 'https://www.daisomall.co.kr';
const STORE = process.env.STORE || '11199';
const PER = 30;

async function authHeaders() {
  const res = await fetch(`${FAPI}/auth/request`);
  if (!res.ok) throw new Error(`auth ${res.status}`);
  const jwt = (await res.text()).trim();
  const uid = res.headers.get('x-dm-uid') || '';
  if (!jwt || !uid) throw new Error('auth: missing jwt/uid');
  const iv = crypto.randomBytes(16);
  const keyBuf = Buffer.from(KEY, 'utf8');
  const algo = keyBuf.length === 16 ? 'aes-128-cbc' : keyBuf.length === 32 ? 'aes-256-cbc' : null;
  if (!algo) throw new Error(`unexpected key length ${keyBuf.length}`);
  const c = crypto.createCipheriv(algo, keyBuf, iv);
  const ct = Buffer.concat([c.update(Buffer.from(jwt, 'utf8')), c.final()]);
  return {
    'content-type': 'application/json',
    authorization: `Bearer ${iv.toString('base64')}${ct.toString('base64')}`,
    'x-dm-uid': uid,
  };
}

const carryable = (d) => String(d?.MASTER_PD_NO ?? '') === '' && String(d?.onlyOnlYn ?? '') !== 'Y';

async function probe(label, ctgr, hdrs) {
  const t0 = Date.now();
  const url = `${WWW}/ssn/search/SearchGoods?searchTerm=&pageNum=1&cntPerPage=${PER}&mallId=MALL_MAIN&exhCtgrNo=${ctgr}`;
  const r = await fetch(url);
  const searchMs = Date.now() - t0;
  if (!r.ok) return { label, ctgr, error: `search ${r.status}` };
  const j = await r.json();
  const docs = (j?.resultSet?.result ?? []).flatMap((g) => g?.resultDocuments ?? []);
  const total =
    (j?.resultSet?.result ?? []).find((g) => g?.resultDocuments?.length)?.totalSize ?? null;
  const seen = new Set();
  const picked = [];
  let multi = 0;
  for (const d of docs) {
    if (String(d?.GROUP_SMALL_CTGR ?? '').includes('||')) multi++;
    if (!carryable(d)) continue;
    const pdNo = String(d?.pdNo ?? '').trim();
    if (!pdNo || seen.has(pdNo)) continue;
    seen.add(pdNo);
    picked.push(pdNo);
  }

  const t1 = Date.now();
  const body = JSON.stringify(picked.map((pdNo) => ({ pdNo, strCd: STORE })));
  const sr = await fetch(`${FAPI}/pd/pdh/selStrPkupStck`, { method: 'POST', headers: hdrs, body });
  const stockMs = Date.now() - t1;
  let inStock = null;
  if (sr.ok) {
    const sj = await sr.json();
    inStock = (sj?.data ?? []).filter((row) => Number(row?.stck) > 0).length;
  }
  return {
    label,
    ctgr,
    totalSize: total,
    docsReturned: docs.length,
    multiPath: multi,
    carryable: picked.length,
    sentToStock: picked.length,
    inStock,
    searchMs,
    stockMs,
    totalMs: Date.now() - t0,
  };
}

const hdrs = await authHeaders();
const probes = [
  ['L1 수납/정리', 'CTGR_00016'],
  ['L1 식품', 'CTGR_00022'],
  ['L1 뷰티/위생', 'CTGR_01050'],
  ['L2 수납정리함', 'CTGR_00074'],
  ['L3 부직포정리함', 'CTGR_00493'],
  ['(0건 확인용) 없는 코드', 'CTGR_99999'],
];
for (const [label, code] of probes) {
  try {
    console.log(JSON.stringify(await probe(label, code, hdrs)));
  } catch (e) {
    console.log(JSON.stringify({ label, code, error: String(e.message || e) }));
  }
}
