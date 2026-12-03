// functions/api/alternatives.ts
// Flow 3 Group A (similar items at the SAME store). Read-only orchestration:
//   SearchGoods(keyword, 30) → store-carryable base docs → one batched selStrPkupStck call
//   (qty > 0, vendor order preserved) → up to 3 parallel selIntPdStDispInfo calls.
// Rows without a usable display location are omitted, never backfilled (the 3-row bound is a query
// bound, not a display preference — spec §2.1). If every picked candidate's location call fails, the
// answer is 502: "there are none" cannot be claimed from a failed read. If every picked candidate
// merely has no location, rows=[] + omitted>0 tells the client to show a failure, not an empty.
import { type AuthedCall, makeAuthedCall } from '../_lib/authedCall';
import { requestAuth } from '../_lib/daisoAuth';
import {
  PATHS,
  type UpstreamConfig,
  type UpstreamEnv,
  absolutizeImageUrl,
  badGateway,
  isStoreCarryableBaseDoc,
  jsonResponse,
  searchGoodsUrl,
  upstreamConfig,
} from '../_lib/daisoUpstream';
import {
  type DiagEnv,
  type UpstreamTimer,
  createUpstreamTimer,
  diagTimingEnabled,
  withTiming,
} from '../_lib/timing';

// Network contract with the client — mirror of src/adapters/daisomall/rawAlternative.ts
// (keep in sync; the client validator is the enforcement point).
interface RawSimilarRow {
  pdNo: string;
  productName: string;
  price: number;
  imageUrl: string | null;
  qtyUpperBound: number;
  locations: { floor: string; zone: string }[];
}

interface ReqBody {
  strCd?: string;
  keyword?: string;
  // Exactly one of keyword / ctgrNo / relatedPdNo. ctgrNo is the category recovery path (RFC §3a):
  // same pipeline, different term. The code must come from /api/categories, never from the /ds/ctgr
  // menu (RFC §2.1). relatedPdNo is the vendor relation module (RFC §4 O1): it ranks from a product
  // identity instead of a term, and keyword — when also present — is its fallback term.
  ctgrNo?: string;
  relatedPdNo?: string;
  excludePdNo?: string;
}

interface SearchDoc {
  pdNo?: unknown;
  pdNm?: unknown;
  exhPdNm?: unknown;
  pdPrc?: unknown;
  pdImgUrl?: unknown;
  MASTER_PD_NO?: unknown;
  onlyOnlYn?: unknown;
  // Present on relation-module docs (and on SearchGoods docs). Telemetry reads its breadth only.
  exhLCtgrNo?: unknown;
}
interface SearchGoodsPayload {
  resultSet?: { result?: Array<{ resultDocuments?: SearchDoc[] }> };
  // Relation module payload only (bare array).
  data?: SearchDoc[];
}
interface Candidate {
  pdNo: string;
  productName: string;
  price: number;
  imageUrl: string | null;
}

const MAX_ROWS = 3;
const CATEGORY_CODE = /^CTGR_\d{5,6}$/;
// Product numbers are numeric in the observed catalog, with B-prefixed variants. Bounded charset and
// length before the value reaches a vendor URL/body.
const PRODUCT_NO = /^[A-Za-z0-9]{1,32}$/;

async function fetchSearchDocs(
  wwwBase: string,
  keyword: string,
  ctgrNo?: string,
): Promise<SearchGoodsPayload> {
  const res = await fetch(searchGoodsUrl(wwwBase, keyword, { ctgrNo }), { method: 'GET' });
  if (!res.ok) throw new Error(`SearchGoods ${res.status}`);
  return (await res.json()) as SearchGoodsPayload;
}

// Vendor relation module. No auth, no keyword: one pdNo in, up to RELATED_LIMIT docs out, in the
// vendor's own order (never re-sorted). A non-ok read is a failure, not an empty list.
const RELATED_LIMIT = 45;
async function fetchRelatedDocs(fapiBase: string, pdNo: string): Promise<SearchGoodsPayload> {
  const res = await fetch(`${fapiBase}${PATHS.related}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pdNo, limit: RELATED_LIMIT, offset: 0 }),
  });
  if (!res.ok) throw new Error(`relation ${res.status}`);
  // Shape differs from SearchGoods: a `{message, data}` envelope whose `data` is the document array.
  const j = (await res.json()) as { data?: unknown };
  return { data: Array.isArray(j?.data) ? (j.data as SearchDoc[]) : [] };
}

// Vendor order is the ranking. Dedupe by pdNo only (the same product can appear in more than one
// result group); never re-sort.
function candidatesFrom(payload: SearchGoodsPayload, excluded: readonly string[]): Candidate[] {
  const out: Candidate[] = [];
  const seen = new Set<string>(excluded);
  for (const group of payload?.resultSet?.result ?? []) {
    for (const doc of group?.resultDocuments ?? []) {
      if (!doc || !isStoreCarryableBaseDoc(doc)) continue;
      const pdNo = String(doc.pdNo ?? '').trim();
      const productName = String(doc.exhPdNm ?? doc.pdNm ?? '').trim();
      if (!pdNo || !productName || seen.has(pdNo)) continue;
      seen.add(pdNo);
      const price = Number(doc.pdPrc);
      out.push({
        pdNo,
        productName,
        price: Number.isFinite(price) ? price : 0,
        imageUrl: absolutizeImageUrl(doc.pdImgUrl),
      });
    }
  }
  return out;
}

// Same rules as the search path — the relation module's rows are the same kind of catalog document
// (no MASTER_PD_NO, but onlyOnlYn is present), so the carryability filter applies unchanged.
function candidatesFromRelation(
  payload: SearchGoodsPayload,
  excluded: readonly string[],
): Candidate[] {
  return candidatesFrom({ resultSet: { result: [{ resultDocuments: payload.data }] } }, excluded);
}

// Telemetry only (docs/notes/o4-relation-telemetry.md). The vendor relation module answers an unknown
// pdNo with a generic, cross-category list instead of an error (2026-12-03: three made-up codes
// returned the same 45 docs spanning 7 L1 categories, no error signal). Breadth alone does NOT prove
// the anchor was missing, though: real anchors also span several L1 (measured 6/65, up to 8, stable
// across repeats), so this is a shape counter, not a failure detector. It never acts on the number —
// suppressing or re-ranking a mixed list is a Flow 3 contract decision, not an app one. Only counts
// leave this line: no pdNo, name, keyword, store code, or category code.
function logRelationShape(docs: SearchDoc[] | undefined, usable: number | null): void {
  let l1 = 0;
  if (docs !== undefined) {
    const codes = new Set<string>();
    for (const doc of docs) {
      const code = String(doc?.exhLCtgrNo ?? '').trim();
      if (code !== '') codes.add(code);
    }
    l1 = codes.size;
  }
  console.log(
    JSON.stringify({
      time: new Date().toISOString(),
      event: 'alt_relation_shape',
      n: docs === undefined ? null : docs.length,
      l1: docs === undefined ? null : l1,
      usable,
    }),
  );
}

interface StckRow {
  pdNo?: unknown;
  stck?: unknown;
}
// One batched call for every candidate (store-api-observations §③: the response contains only the
// (pdNo, strCd) pairs the store carries, and a missing pair means not carried). Rows are keyed back by
// pdNo rather than by array position — the vendor is not documented to preserve request order.
async function fetchStockBatch(
  fapiBase: string,
  pdNos: string[],
  strCd: string,
  call: AuthedCall,
): Promise<Map<string, number>> {
  const res = await call(
    `${fapiBase}${PATHS.pkupStck}`,
    JSON.stringify(pdNos.map((pdNo) => ({ pdNo, strCd }))),
  );
  if (!res.ok) throw new Error(`pkupStck ${res.status}`);
  const j = (await res.json()) as { data?: StckRow[] };
  const qty = new Map<string, number>();
  for (const row of j?.data ?? []) {
    const pdNo = String(row?.pdNo ?? '').trim();
    if (!pdNo) continue;
    const n = Number(row?.stck);
    qty.set(pdNo, Number.isFinite(n) ? n : 0);
  }
  return qty;
}

interface DispRow {
  stairNo?: unknown;
  zoneNo?: unknown;
}
// Same usable-location rule as Flow 1: a row without a display zone is not a location.
async function fetchLocations(
  fapiBase: string,
  pdNo: string,
  strCd: string,
  call: AuthedCall,
): Promise<{ floor: string; zone: string }[]> {
  const res = await call(`${fapiBase}${PATHS.dispInfo}`, JSON.stringify({ pdNo, strCd }));
  if (!res.ok) throw new Error(`dispInfo ${res.status}`);
  const j = (await res.json()) as { data?: DispRow[] };
  return (j?.data ?? [])
    .filter((r) => String(r?.zoneNo ?? '').trim() !== '')
    .map((r) => ({ floor: String(r?.stairNo ?? ''), zone: String(r?.zoneNo) }));
}

type Ctx = { request: Request; env: UpstreamEnv & DiagEnv };

async function handle(context: Ctx, timer: UpstreamTimer): Promise<Response> {
  let cfg: UpstreamConfig;
  try {
    cfg = upstreamConfig(context.env);
  } catch {
    return badGateway();
  }
  let body: ReqBody;
  try {
    body = JSON.parse(await context.request.text()) as ReqBody;
  } catch {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  const { strCd, keyword } = body;
  // Shape and bound checks before any value reaches an upstream URL or body.
  if (typeof strCd !== 'string') {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  if (body.excludePdNo !== undefined && typeof body.excludePdNo !== 'string') {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  const rawCtgrNo = body.ctgrNo;
  if (rawCtgrNo !== undefined && typeof rawCtgrNo !== 'string') {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  // One ranking per request. relatedPdNo may carry keyword alongside it, but only as its fallback
  // term — a category code has no defined fallback relationship with either, so any mix is ambiguous.
  if (rawCtgrNo !== undefined && (keyword !== undefined || body.relatedPdNo !== undefined)) {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  const ctgrNo = rawCtgrNo?.trim();
  if (ctgrNo !== undefined && !CATEGORY_CODE.test(ctgrNo)) {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  if (keyword !== undefined && typeof keyword !== 'string') {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  const rawRelated = body.relatedPdNo;
  if (rawRelated !== undefined && typeof rawRelated !== 'string') {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  const relatedPdNo = rawRelated?.trim() || undefined;
  if (relatedPdNo !== undefined && !PRODUCT_NO.test(relatedPdNo)) {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  const trimmedKeyword = (keyword ?? '').trim();
  const excludePdNo = body.excludePdNo?.trim() || undefined;
  if (!strCd || strCd.length > 32) {
    return jsonResponse({ error: 'bad_request' }, 400);
  }
  // A category or product identity needs no keyword; a bare keyword search still does.
  if (ctgrNo === undefined && relatedPdNo === undefined) {
    if (!trimmedKeyword || trimmedKeyword.length > 100) {
      return jsonResponse({ error: 'bad_request' }, 400);
    }
  }

  // Product lookup and the auth handshake are independent — start both now.
  const searchP =
    ctgrNo !== undefined || relatedPdNo === undefined
      ? timer.leg('search', () => fetchSearchDocs(cfg.wwwBase, trimmedKeyword, ctgrNo))
      : null;
  const authP = timer.leg('auth', () =>
    requestAuth({ fapiBase: cfg.fapiBase, encKey: cfg.encKey }),
  );
  authP.catch(() => {}); // guarded until we know the lookup produced candidates

  // Two rankings can answer a product identity: the vendor relation module (same-L2, product-keyed)
  // and the literal keyword re-search. Relation leads; keyword stays as the fallback term for the one
  // case the relation module cannot answer — it failed, or it ranked nothing this store can carry.
  // It is NOT a fallback for "ranked fine, none in stock": that is a real answer about this shelf
  // (answering a different question at double cost would be the dishonest fix).
  let via: 'relation' | 'keyword' | 'category' = ctgrNo !== undefined ? 'category' : 'keyword';
  let candidates: Candidate[] = [];
  if (relatedPdNo !== undefined) {
    const excluded = excludePdNo ? [relatedPdNo, excludePdNo] : [relatedPdNo];
    const related = await timer
      .leg('related', () => fetchRelatedDocs(cfg.fapiBase, relatedPdNo))
      .catch(() => undefined);
    if (related !== undefined) {
      candidates = candidatesFromRelation(related, excluded);
      if (candidates.length > 0) via = 'relation';
    }
    // O4: distinguish a same-kind ranking from the vendor's generic fallback. Logged before any
    // fallback so the line always describes the relation read itself.
    logRelationShape(related?.data, related === undefined ? null : candidates.length);
    if (candidates.length === 0 && trimmedKeyword === '') {
      // No fallback term exists, so a failed read cannot become "there are none".
      if (related === undefined) return badGateway();
      return jsonResponse({ rows: [], omitted: 0, via: 'relation' });
    }
  }
  if (candidates.length === 0) {
    // The keyword lookup was deliberately not started when a relation term was leading; it starts here,
    // on the fallback path only.
    const lookup =
      searchP ?? timer.leg('search', () => fetchSearchDocs(cfg.wwwBase, trimmedKeyword, ctgrNo));
    const docs = await lookup.catch(() => undefined);
    if (docs === undefined) return badGateway(); // search unreachable/non-ok/non-JSON
    candidates = candidatesFrom(docs, excludePdNo ? [excludePdNo] : []);
    via = ctgrNo !== undefined ? 'category' : 'keyword';
  }
  if (candidates.length === 0) return jsonResponse({ rows: [], omitted: 0, via });

  try {
    const auth = await authP;
    const call = makeAuthedCall(cfg, auth);
    const qtyByPdNo = await timer.leg('stck', () =>
      fetchStockBatch(
        cfg.fapiBase,
        candidates.map((c) => c.pdNo),
        strCd,
        call,
      ),
    );
    // stck > 0 wins over sleStsCd, exactly as in Flow 1: a positive on-hand count is stock.
    const inStock = candidates.filter((c) => (qtyByPdNo.get(c.pdNo) ?? 0) > 0);
    if (inStock.length === 0) return jsonResponse({ rows: [], omitted: 0, via });

    const picked = inStock.slice(0, MAX_ROWS);
    const settled = await Promise.allSettled(
      picked.map((c) => timer.leg('disp', () => fetchLocations(cfg.fapiBase, c.pdNo, strCd, call))),
    );

    const rows: RawSimilarRow[] = [];
    let failed = 0;
    settled.forEach((result, i) => {
      const candidate = picked[i];
      if (candidate === undefined) return; // unreachable: settled mirrors picked
      if (result.status === 'rejected') {
        failed += 1; // this row only — do not backfill from candidate #4
        return;
      }
      if (result.value.length === 0) return; // no display location → omit
      rows.push({
        ...candidate,
        qtyUpperBound: qtyByPdNo.get(candidate.pdNo) ?? 0,
        locations: result.value,
      });
    });
    // Every location read failed: the slot cannot honestly say "none" or show rows.
    if (failed === picked.length) return badGateway();
    return jsonResponse({ rows, omitted: picked.length - rows.length, via });
  } catch {
    return badGateway();
  }
}

export async function onRequestPost(context: Ctx): Promise<Response> {
  const timer = createUpstreamTimer(diagTimingEnabled(context.env));
  return withTiming(await handle(context, timer), timer);
}
