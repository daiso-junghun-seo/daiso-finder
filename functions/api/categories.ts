// functions/api/categories.ts — the top-level product categories offered from Flow 1's no-match
// recovery. Read-only, one cookie-only SearchGoods call, no Bearer.
//
// The source is the search facet (groupResult), NOT the storefront menu. The menu under /ds/ctgr is a
// different tree: of its 15 level-1 codes only two match the product tree and three mean something
// else entirely (RFC §2.1, open-questions §B57-6). Reusing a menu code here would send a shopper to
// the wrong shelf.
//
// Codes are never hardcoded in the client: a code that no longer exists returns zero documents with
// no error (§B57-12), so a baked-in list would degrade into a silent empty screen after a vendor
// reshuffle. This endpoint asks the vendor every time it is not cached.
import {
  type UpstreamConfig,
  type UpstreamEnv,
  badGateway,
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

export interface CategoryNode {
  code: string;
  nameKo: string;
  count: number;
}

// Campaign / non-merchandise level-1 nodes. They are not categories a shopper can walk to — they are
// promotions — so they are excluded from the recovery entry (open-questions §B57-7, O1).
// 상품권 CTGR_00847 (6 docs), 국민득템 CTGR_01042 (724 docs). Level-2/3 campaigns (천원의 행복,
// 겨울왕국) never reach this list because only level 1 is returned.
const CAMPAIGN_CODES = new Set(['CTGR_00847', 'CTGR_01042']);

// The tree changes slowly; the product data does not. One hour client / one day edge, and a stale
// copy is still better than an empty list, so stale-while-revalidate keeps serving during a vendor
// hiccup. The value is an observation to be revised, not a vendor guarantee.
const CACHE_HEADERS = {
  'content-type': 'application/json',
  'access-control-allow-origin': '*',
  'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
} as const;

interface FacetGroup {
  ids?: unknown;
  values?: unknown;
}

const CODE_PREFIX = 'CTGR_';

// A facet payload carries several groups of the same shape; brands look like "3M 스카치>00143>3M 스카치"
// and the category groups are the ones whose every id is a CTGR code path. The uncategorised bucket
// arrives as an id with an empty first segment (">"), which is not a code and is dropped here.
function codeIds(group: FacetGroup): string[] {
  const ids = Array.isArray(group?.ids) ? group.ids.map((id) => String(id)) : [];
  return ids.filter((id) => (id.split('>')[0] ?? '') !== '');
}

function isCategoryGroup(group: FacetGroup): boolean {
  const ids = codeIds(group);
  return ids.length > 0 && ids.every((id) => id.startsWith(CODE_PREFIX));
}

// Level 1 = the shortest code path ("CTGR_01050>뷰티/위생"); deeper groups carry 2–3 segments.
function topLevelNodes(groups: FacetGroup[]): CategoryNode[] {
  const categoryGroups = groups.filter(isCategoryGroup);
  if (categoryGroups.length === 0) return [];
  const depth = (g: FacetGroup) =>
    codeIds(g).reduce((max, id) => Math.max(max, id.split('>').length), 0);
  const shallowest = categoryGroups.reduce((a, b) => (depth(b) < depth(a) ? b : a));

  const rawIds = Array.isArray(shallowest.ids) ? shallowest.ids.map((id) => String(id)) : [];
  const values = Array.isArray(shallowest.values) ? shallowest.values : [];
  const nodes: CategoryNode[] = [];
  // Index-aligned with the vendor arrays: values[i] belongs to ids[i], buckets included.
  rawIds.forEach((id, i) => {
    const [code, name] = id.split('>');
    if (typeof code !== 'string' || !code.startsWith(CODE_PREFIX) || !name) return;
    if (CAMPAIGN_CODES.has(code)) return;
    const n = Number(values[i]);
    nodes.push({ code, nameKo: name, count: Number.isFinite(n) ? n : 0 });
  });
  // Vendor order is the facet's own ranking (descending count). Do not re-sort.
  return nodes;
}

function categoriesResponse(nodes: CategoryNode[]): Response {
  return new Response(JSON.stringify({ nodes }), { status: 200, headers: CACHE_HEADERS });
}

type Ctx = { request: Request; env: UpstreamEnv & DiagEnv };

async function handle(context: Ctx, timer: UpstreamTimer): Promise<Response> {
  let cfg: UpstreamConfig;
  try {
    cfg = upstreamConfig(context.env);
  } catch {
    return badGateway();
  }

  try {
    // cntPerPage=1: the facet ships with the envelope, so one document is all the payload needs.
    const res = await timer.leg('search', () =>
      fetch(searchGoodsUrl(cfg.wwwBase, '', { cntPerPage: 1 }), { method: 'GET' }),
    );
    if (!res.ok) return badGateway();
    const payload = (await res.json()) as {
      resultSet?: { result?: Array<{ groupResult?: FacetGroup[] }> };
    };
    const groups = (payload?.resultSet?.result ?? []).flatMap((r) => r?.groupResult ?? []);
    return categoriesResponse(topLevelNodes(groups));
  } catch {
    return badGateway();
  }
}

export async function onRequestGet(context: Ctx): Promise<Response> {
  const timer = createUpstreamTimer(diagTimingEnabled(context.env));
  return withTiming(await handle(context, timer), timer);
}
