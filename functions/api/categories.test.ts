import { onRequestGet } from './categories';

const ENV = { PRE_AUTH_ENC_KEY: 'k' };
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});
function req(env: Record<string, string> = ENV) {
  return { request: new Request('http://x/api/categories', { method: 'GET' }), env };
}

// The live payload (2026-11-27) puts several same-shaped groups in groupResult: brands look like
// "3M 스카치>00143>3M 스카치", and the three category levels are the ones whose every id is a
// CTGR code path. This fixture mirrors that, including the empty uncategorised bucket.
function payload(groups: unknown[]) {
  return new Response(JSON.stringify({ resultSet: { result: [{ groupResult: groups }] } }), {
    status: 200,
  });
}

const BRAND_GROUP = {
  type: 65,
  ids: ['3M 스카치>00143>3M 스카치', '글라스락>00179>글라스락'],
  values: [77, 17],
};
const L1_GROUP = {
  type: 65,
  ids: [
    'CTGR_01050>뷰티/위생',
    'CTGR_00002>주방용품',
    'CTGR_01042>국민득템',
    'CTGR_00016>수납/정리',
    'CTGR_00847>상품권',
    '>',
  ],
  values: [5086, 5023, 724, 1682, 6, 2134],
};
const L2_GROUP = {
  type: 65,
  ids: ['CTGR_00016>CTGR_00074>수납정리함', 'CTGR_01042>CTGR_01047>천원의 행복'],
  values: [587, 566],
};

test('returns level-1 nodes only, in vendor order, with the uncategorised bucket dropped', async () => {
  let url = '';
  globalThis.fetch = (async (u: RequestInfo | URL) => {
    url = String(u);
    return payload([BRAND_GROUP, L1_GROUP, L2_GROUP]);
  }) as typeof fetch;

  const res = await onRequestGet(req());
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    nodes: [
      { code: 'CTGR_01050', nameKo: '뷰티/위생', count: 5086 },
      { code: 'CTGR_00002', nameKo: '주방용품', count: 5023 },
      { code: 'CTGR_00016', nameKo: '수납/정리', count: 1682 },
    ],
  });
  // One document is enough: the facet rides on the envelope.
  expect(url).toContain('cntPerPage=1');
  expect(url).toContain('searchTerm=');
});

test('drops campaign nodes — they are promotions, not a shelf a shopper can walk to', async () => {
  globalThis.fetch = (async () => payload([L1_GROUP])) as typeof fetch;
  const body = (await (await onRequestGet(req())).json()) as {
    nodes: Array<{ code: string }>;
  };
  expect(body.nodes.map((n) => n.code)).not.toContain('CTGR_01042'); // 국민득템
  expect(body.nodes.map((n) => n.code)).not.toContain('CTGR_00847'); // 상품권
});

test('picks the shallowest category group when a deeper one arrives first', async () => {
  globalThis.fetch = (async () => payload([L2_GROUP, L1_GROUP])) as typeof fetch;
  const body = (await (await onRequestGet(req())).json()) as { nodes: Array<{ code: string }> };
  expect(body.nodes[0].code).toBe('CTGR_01050');
});

test('a non-CTGR group that happens to be first is not mistaken for the category tree', async () => {
  globalThis.fetch = (async () => payload([BRAND_GROUP, L1_GROUP])) as typeof fetch;
  const body = (await (await onRequestGet(req())).json()) as {
    nodes: Array<{ nameKo: string }>;
  };
  expect(body.nodes.some((n) => n.nameKo === '3M 스카치')).toBe(false);
});

test('counts that are not numbers fall back to 0 instead of NaN in the JSON', async () => {
  globalThis.fetch = (async () =>
    payload([{ ids: ['CTGR_01050>뷰티/위생'], values: ['not-a-number'] }])) as typeof fetch;
  expect(await (await onRequestGet(req())).json()).toEqual({
    nodes: [{ code: 'CTGR_01050', nameKo: '뷰티/위생', count: 0 }],
  });
});

test('no facet at all → an empty list, not a 502 (a tree change is not an upstream outage)', async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ resultSet: { result: [{ resultDocuments: [] }] } }), {
      status: 200,
    })) as typeof fetch;
  const res = await onRequestGet(req());
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ nodes: [] });
});

test('an upstream failure → 502 upstream_unavailable, never an empty list', async () => {
  globalThis.fetch = (async () => new Response('', { status: 500 })) as typeof fetch;
  const res = await onRequestGet(req());
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: 'upstream_unavailable' });
});

test('a missing enc key → 502 before any upstream call', async () => {
  let called = false;
  globalThis.fetch = (async () => {
    called = true;
    return payload([L1_GROUP]);
  }) as typeof fetch;
  const res = await onRequestGet({ request: new Request('http://x/api/categories'), env: {} });
  expect(res.status).toBe(502);
  expect(called).toBe(false);
});

test('the category tree is cacheable: no no-store, and a stale copy is allowed', async () => {
  globalThis.fetch = (async () => payload([L1_GROUP])) as typeof fetch;
  const res = await onRequestGet(req());
  const cache = res.headers.get('cache-control') ?? '';
  expect(cache).not.toContain('no-store');
  expect(cache).toContain('s-maxage=');
  expect(cache).toContain('stale-while-revalidate=');
});

test('emits Server-Timing with the search leg when DIAG_TIMING=1', async () => {
  globalThis.fetch = (async () => payload([L1_GROUP])) as typeof fetch;
  const res = await onRequestGet(req({ PRE_AUTH_ENC_KEY: 'k', DIAG_TIMING: '1' }));
  expect(res.headers.get('server-timing')).toMatch(/(^|, )search;dur=\d+/);
});
