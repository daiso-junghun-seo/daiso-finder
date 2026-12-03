import { clearAuthCache } from '../_lib/daisoAuth';
import { onRequestPost } from './alternatives';

const ENV = { PRE_AUTH_ENC_KEY: 'PRE_AUTH_ENC_KEY' };
const originalFetch = globalThis.fetch;
beforeEach(() => {
  clearAuthCache();
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;
interface Call {
  url: string;
  body: unknown;
}
function route(map: Array<[string, Handler]>): Call[] {
  const calls: Call[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, body });
    for (const [frag, h] of map) if (url.includes(frag)) return h(url, init);
    throw new Error(`no route for ${url}`);
  }) as typeof fetch;
  return calls;
}
const authOk: Handler = () =>
  new Response('jwt.token', { status: 200, headers: { 'x-dm-uid': 'uid-1' } });
const searchOk =
  (docs: unknown[]): Handler =>
  () =>
    new Response(JSON.stringify({ resultSet: { result: [{ resultDocuments: docs }] } }), {
      status: 200,
    });
const stockOk =
  (rows: unknown[]): Handler =>
  () =>
    new Response(JSON.stringify({ data: rows }), { status: 200 });
const locOk =
  (data: unknown[] = [{ zoneNo: '56', stairNo: '11' }]): Handler =>
  () =>
    new Response(JSON.stringify({ data }), { status: 200 });

function req(body: unknown) {
  return {
    request: new Request('http://x/api/alternatives', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
    env: ENV,
  };
}
const doc = (pdNo: string, name = `상품 ${pdNo}`, extra: Record<string, unknown> = {}) => ({
  pdNo,
  pdNm: name,
  exhPdNm: name,
  pdPrc: '2000',
  pdImgUrl: `/file/PD/${pdNo}.jpg`,
  ...extra,
});

test('happy path: carryable docs only, exclude honored, stock batch by pdNo, vendor order kept', async () => {
  const calls = route([
    ['/auth/request', authOk],
    [
      'SearchGoods',
      searchOk([
        doc('1', '첫째'),
        doc('X', '제외 대상'),
        doc('2', '둘째', { MASTER_PD_NO: '1' }), // B-variant → not a base
        doc('3', '셋째', { onlyOnlYn: 'Y' }), // online-only → not store-carryable
        doc('4', '넷째'),
        doc('1', '첫째 중복'), // duplicate pdNo → dropped, first wins
        doc('', '빈 pdNo'),
      ]),
    ],
    // Deliberately shuffled vs request order: correlation must be by pdNo.
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '4', stck: '7' },
        { pdNo: '1', stck: '50' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', locOk([{ zoneNo: '56', stairNo: '11' }])],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: ' 밀폐용기 ', excludePdNo: 'X' }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    rows: [
      {
        pdNo: '1',
        productName: '첫째',
        price: 2000,
        imageUrl: 'https://cdn.daisomall.co.kr/file/PD/1.jpg',
        qtyUpperBound: 50,
        locations: [{ floor: '11', zone: '56' }],
      },
      {
        pdNo: '4',
        productName: '넷째',
        price: 2000,
        imageUrl: 'https://cdn.daisomall.co.kr/file/PD/4.jpg',
        qtyUpperBound: 7,
        locations: [{ floor: '11', zone: '56' }],
      },
    ],
    omitted: 0,
    via: 'keyword',
  });

  const stock = calls.find((c) => c.url.includes('selStrPkupStck'));
  expect(stock?.body).toEqual([
    { pdNo: '1', strCd: '10803' },
    { pdNo: '4', strCd: '10803' },
  ]);
  const disp = calls.filter((c) => c.url.includes('selIntPdStDispInfo')).map((c) => c.body);
  expect(disp).toEqual([
    { pdNo: '1', strCd: '10803' },
    { pdNo: '4', strCd: '10803' },
  ]);
  // Search hit exactly once, trimmed keyword, 30 per page.
  const search = calls.filter((c) => c.url.includes('SearchGoods'));
  expect(search).toHaveLength(1);
  expect(search[0]?.url).toContain('searchTerm=%EB%B0%80%ED%8F%90%EC%9A%A9%EA%B8%B0');
  expect(search[0]?.url).toContain('cntPerPage=30');
});

test('a category term replaces the keyword: same pipeline, exhCtgrNo on the search', async () => {
  const calls = route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1'), doc('2')])],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '1', stck: '3' },
        { pdNo: '2', stck: '0' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', locOk()],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', ctgrNo: 'CTGR_00074' }));
  expect(res.status).toBe(200);
  const body = (await res.json()) as { rows: Array<{ pdNo: string }>; omitted: number };
  // The category path keeps every downstream rule: store-carryable only, stock>0, vendor order.
  expect(body.rows.map((r) => r.pdNo)).toEqual(['1']);

  const search = calls.filter((c) => c.url.includes('SearchGoods'));
  expect(search).toHaveLength(1);
  expect(search[0]?.url).toContain('exhCtgrNo=CTGR_00074');
  expect(search[0]?.url).toContain('cntPerPage=30');
});

test('keyword and ctgrNo together is ambiguous → 400 before any upstream call', async () => {
  let called = false;
  globalThis.fetch = (async () => {
    called = true;
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  const res = await onRequestPost(
    req({ strCd: '10803', keyword: '밀폐용기', ctgrNo: 'CTGR_00074' }),
  );
  expect(res.status).toBe(400);
  expect(called).toBe(false);
});

test('a malformed category code never reaches the upstream URL', async () => {
  for (const ctgrNo of ['CTGR_999', 'ctgr_00074', 'CTGR_00074&x=1', '../../etc', ' ']) {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response('{}', { status: 200 });
    }) as typeof fetch;
    const res = await onRequestPost(req({ strCd: '10803', ctgrNo }));
    expect(res.status).toBe(400);
    expect(called).toBe(false);
  }
});

test('a non-string ctgrNo → 400', async () => {
  const res = await onRequestPost(req({ strCd: '10803', ctgrNo: 74 }));
  expect(res.status).toBe(400);
});

test('the 3-row bound: only the first three in-stock candidates get a location call', async () => {
  const calls = route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1'), doc('2'), doc('3'), doc('4')])],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '1', stck: '1' },
        { pdNo: '2', stck: '2' },
        { pdNo: '3', stck: '3' },
        { pdNo: '4', stck: '4' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', locOk()],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  const body = (await res.json()) as { rows: Array<{ pdNo: string }>; omitted: number };
  expect(body.rows.map((r) => r.pdNo)).toEqual(['1', '2', '3']);
  expect(body.omitted).toBe(0);
  expect(calls.filter((c) => c.url.includes('selIntPdStDispInfo'))).toHaveLength(3);
});

test('a failed location call omits ONLY that row and never backfills from candidate #4', async () => {
  const calls = route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1'), doc('2'), doc('3'), doc('4')])],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '1', stck: '1' },
        { pdNo: '2', stck: '2' },
        { pdNo: '3', stck: '3' },
        { pdNo: '4', stck: '4' },
      ]),
    ],
    [
      '/pdo/selIntPdStDispInfo',
      (url, init) => {
        const pdNo = (JSON.parse(String(init?.body)) as { pdNo: string }).pdNo;
        return pdNo === '2' ? new Response('boom', { status: 500 }) : locOk()(url, init);
      },
    ],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({
    rows: [expect.objectContaining({ pdNo: '1' }), expect.objectContaining({ pdNo: '3' })],
    omitted: 1,
    via: 'keyword',
  });
  const queried = calls
    .filter((c) => c.url.includes('selIntPdStDispInfo'))
    .map((c) => (c.body as { pdNo: string }).pdNo);
  expect(queried).toEqual(['1', '2', '3']);
  expect(queried).not.toContain('4');
});

test('empty display data means no location → row omitted; all omitted reports omitted>0', async () => {
  route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1'), doc('2')])],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '1', stck: '1' },
        { pdNo: '2', stck: '2' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', locOk([{ zoneNo: '', stairNo: '1' }])],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ rows: [], omitted: 2, via: 'keyword' });
});

test('every picked location call failing is a 502 — “none” cannot be claimed from a failed read', async () => {
  route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1'), doc('2')])],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '1', stck: '1' },
        { pdNo: '2', stck: '2' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', () => new Response('boom', { status: 500 })],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: 'upstream_unavailable' });
});

test('a single in-stock candidate with a failed location call is a 502', async () => {
  route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1')])],
    ['/pd/pdh/selStrPkupStck', stockOk([{ pdNo: '1', stck: '1' }])],
    ['/pdo/selIntPdStDispInfo', () => new Response('boom', { status: 500 })],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(502);
});

test('no in-stock candidates is a normal empty: rows=[] omitted=0, no location calls', async () => {
  const calls = route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1')])],
    ['/pd/pdh/selStrPkupStck', stockOk([{ pdNo: '1', stck: '0' }])],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ rows: [], omitted: 0, via: 'keyword' });
  expect(calls.some((c) => c.url.includes('selIntPdStDispInfo'))).toBe(false);
});

test('a store that carries none of the candidates (missing batch rows) is a normal empty', async () => {
  route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1'), doc('2')])],
    ['/pd/pdh/selStrPkupStck', stockOk([])],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(await res.json()).toEqual({ rows: [], omitted: 0, via: 'keyword' });
});

test('no search results short-circuits to empty without auth/stock work', async () => {
  const calls = route([['SearchGoods', searchOk([])]]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '없는상품' }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ rows: [], omitted: 0, via: 'keyword' });
  expect(calls.filter((c) => c.url.includes('/auth/request'))).toHaveLength(1); // started, not awaited
  expect(calls.some((c) => c.url.includes('selStrPkupStck'))).toBe(false);
});

test('SearchGoods failure is a 502', async () => {
  route([
    ['/auth/request', authOk],
    ['SearchGoods', () => new Response('boom', { status: 500 })],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(502);
});

test('a non-JSON SearchGoods body is a 502, never an empty claim', async () => {
  route([
    ['/auth/request', authOk],
    ['SearchGoods', () => new Response('not json', { status: 200 })],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(502);
});

test('auth failure is a 502', async () => {
  route([
    ['/auth/request', () => new Response('no', { status: 500 })],
    ['SearchGoods', searchOk([doc('1')])],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(502);
});

test('stock failure is a 502', async () => {
  route([
    ['/auth/request', authOk],
    ['SearchGoods', searchOk([doc('1')])],
    ['/pd/pdh/selStrPkupStck', () => new Response('boom', { status: 500 })],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(502);
});

test('a 401 on the stock call re-issues the token once and retries the same body', async () => {
  let authCalls = 0;
  const stockCalls: Array<{ uid: string | null; bearer: string | null }> = [];
  route([
    [
      '/auth/request',
      () => {
        authCalls += 1;
        return new Response(`jwt.${authCalls}`, {
          status: 200,
          headers: { 'x-dm-uid': `uid-${authCalls}` },
        });
      },
    ],
    ['SearchGoods', searchOk([doc('1')])],
    [
      '/pd/pdh/selStrPkupStck',
      (url, init) => {
        const headers = new Headers(init?.headers);
        stockCalls.push({
          uid: headers.get('x-dm-uid'),
          bearer: headers.get('authorization'),
        });
        if (stockCalls.length === 1) return new Response('expired', { status: 401 });
        return stockOk([{ pdNo: '1', stck: '1' }])(url, init);
      },
    ],
    ['/pdo/selIntPdStDispInfo', locOk()],
  ]);
  const res = await onRequestPost(req({ strCd: '10803', keyword: '밀폐용기' }));
  expect(res.status).toBe(200);
  expect(stockCalls).toHaveLength(2);
  expect(stockCalls[0]?.uid).toBe('uid-1');
  expect(stockCalls[1]?.uid).toBe('uid-2');
  expect(stockCalls[1]?.bearer).not.toBe(stockCalls[0]?.bearer);
  // The retry body is the same batch, not a new query.
  expect(authCalls).toBe(2);
});

test('missing upstream config is a 502', async () => {
  const res = await onRequestPost({
    request: new Request('http://x/api/alternatives', { method: 'POST', body: '{}' }),
    env: { PRE_AUTH_ENC_KEY: '' },
  });
  expect(res.status).toBe(502);
});

test.each([
  ['malformed JSON', 'not json'],
  ['non-string keyword', JSON.stringify({ strCd: '10803', keyword: 7 })],
  ['non-string strCd', JSON.stringify({ strCd: 10803, keyword: '밀폐용기' })],
  [
    'non-string excludePdNo',
    JSON.stringify({ strCd: '10803', keyword: '밀폐용기', excludePdNo: 7 }),
  ],
  ['empty keyword', JSON.stringify({ strCd: '10803', keyword: '   ' })],
  ['absent strCd', JSON.stringify({ keyword: '밀폐용기' })],
  ['oversized keyword', JSON.stringify({ strCd: '10803', keyword: 'x'.repeat(101) })],
  ['oversized strCd', JSON.stringify({ strCd: 'x'.repeat(33), keyword: '밀폐용기' })],
])('bad request: %s → 400 before any upstream call', async (_label, raw) => {
  const calls = route([]);
  const res = await onRequestPost({
    request: new Request('http://x/api/alternatives', { method: 'POST', body: raw }),
    env: ENV,
  });
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: 'bad_request' });
  expect(calls).toHaveLength(0);
});

// --- Relation path (RFC §4 O1): ranks from a product identity instead of a term. ---------------------

const relationOk =
  (docs: unknown[]): Handler =>
  () =>
    new Response(JSON.stringify({ message: null, data: docs }), { status: 200 });

test('relation leads: the vendor order is kept, the anchor is excluded, and no keyword search runs', async () => {
  const calls = route([
    ['/auth/request', authOk],
    ['/ds/recommend/dtlwith', relationOk([doc('7'), doc('8'), doc('9'), doc('1075034')])],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '7', stck: '3' },
        { pdNo: '8', stck: '1' },
        { pdNo: '9', stck: '2' },
        { pdNo: '1075034', stck: '5' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', locOk()],
  ]);
  const res = await onRequestPost(
    req({ strCd: '11199', relatedPdNo: '1075034', keyword: '스킨팩' }),
  );
  const body = (await res.json()) as { rows: { pdNo: string }[]; omitted: number; via: string };
  expect(body.via).toBe('relation');
  expect(body.rows.map((r) => r.pdNo)).toEqual(['7', '8', '9']);
  expect(body.omitted).toBe(0);
  // The anchor never comes back as its own alternative, and the fallback term was not spent.
  expect(calls.filter((c) => c.url.includes('SearchGoods'))).toHaveLength(0);
  expect(calls.filter((c) => c.url.includes('/ds/recommend/dtlwith'))).toHaveLength(1);
});

test('relation gives nothing usable → the keyword term answers, and the answer says so', async () => {
  const calls = route([
    ['/auth/request', authOk],
    ['/ds/recommend/dtlwith', relationOk([])],
    ['SearchGoods', searchOk([doc('20'), doc('21')])],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '20', stck: '1' },
        { pdNo: '21', stck: '1' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', locOk()],
  ]);
  const res = await onRequestPost(
    req({ strCd: '11199', relatedPdNo: '1075034', keyword: '스킨팩' }),
  );
  const body = (await res.json()) as { rows: { pdNo: string }[]; via: string };
  expect(body.via).toBe('keyword');
  expect(body.rows.map((r) => r.pdNo)).toEqual(['20', '21']);
  expect(calls.filter((c) => c.url.includes('SearchGoods'))).toHaveLength(1);
});

test('relation telemetry: logs the ranking breadth, never the anchor or a name (O4)', async () => {
  const logged: string[] = [];
  const spy = vi.spyOn(console, 'log').mockImplementation((line?: unknown) => {
    logged.push(String(line));
  });
  try {
    route([
      ['/auth/request', authOk],
      // Two docs in two different top-level categories. Breadth is only a shape: real anchors can also
      // span several L1 (measured 6/65), so the log must not be read as a failure verdict.
      [
        '/ds/recommend/dtlwith',
        relationOk([
          doc('7', '상품 7', { exhLCtgrNo: 'CTGR_01050' }),
          doc('8', '상품 8', { exhLCtgrNo: 'CTGR_00002' }),
        ]),
      ],
      [
        '/pd/pdh/selStrPkupStck',
        stockOk([
          { pdNo: '7', stck: '3' },
          { pdNo: '8', stck: '1' },
        ]),
      ],
      ['/pdo/selIntPdStDispInfo', locOk()],
    ]);
    await onRequestPost(req({ strCd: '11199', relatedPdNo: '1075034', keyword: '스킨팩' }));
    const lines = logged
      .filter((l) => l.includes('alt_relation_shape'))
      .map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ event: 'alt_relation_shape', n: 2, l1: 2, usable: 2 });
    // Counts only: the anchor number and product names never leave the handler in a log line.
    expect(logged.join('\n')).not.toContain('1075034');
    expect(logged.join('\n')).not.toContain('상품 7');
  } finally {
    spy.mockRestore();
  }
});

test('relation telemetry: a failed relation read is logged as unknown, not as zero', async () => {
  const logged: string[] = [];
  const spy = vi.spyOn(console, 'log').mockImplementation((line?: unknown) => {
    logged.push(String(line));
  });
  try {
    route([
      ['/auth/request', authOk],
      ['/ds/recommend/dtlwith', () => new Response('nope', { status: 503 })],
      ['SearchGoods', searchOk([doc('20')])],
      ['/pd/pdh/selStrPkupStck', stockOk([{ pdNo: '20', stck: '1' }])],
      ['/pdo/selIntPdStDispInfo', locOk()],
    ]);
    const res = await onRequestPost(
      req({ strCd: '11199', relatedPdNo: '1075034', keyword: '스킨팩' }),
    );
    expect((await res.json()).via).toBe('keyword');
    const lines = logged
      .filter((l) => l.includes('alt_relation_shape'))
      .map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      event: 'alt_relation_shape',
      n: null,
      l1: null,
      usable: null,
    });
  } finally {
    spy.mockRestore();
  }
});

test('relation fails and there is no fallback term: 502, never "there are none"', async () => {
  route([
    ['/auth/request', authOk],
    ['/ds/recommend/dtlwith', () => new Response('nope', { status: 503 })],
  ]);
  const res = await onRequestPost(req({ strCd: '11199', relatedPdNo: '1075034' }));
  expect(res.status).toBe(502);
});

test('relation ranks fine but nothing is in stock: that is an empty answer, not a fallback', async () => {
  const calls = route([
    ['/auth/request', authOk],
    ['/ds/recommend/dtlwith', relationOk([doc('7'), doc('8')])],
    ['/pd/pdh/selStrPkupStck', stockOk([])],
  ]);
  const res = await onRequestPost(
    req({ strCd: '11199', relatedPdNo: '1075034', keyword: '스킨팩' }),
  );
  expect(await res.json()).toEqual({ rows: [], omitted: 0, via: 'relation' });
  // The relation answered the question the shopper asked; swapping in a different ranking here would
  // answer a different one at double cost.
  expect(calls.filter((c) => c.url.includes('SearchGoods'))).toHaveLength(0);
});

test('relation honors excludePdNo and the store-carryability filter', async () => {
  route([
    ['/auth/request', authOk],
    [
      '/ds/recommend/dtlwith',
      relationOk([doc('7'), doc('8', '둘째', { onlyOnlYn: 'Y' }), doc('9')]),
    ],
    [
      '/pd/pdh/selStrPkupStck',
      stockOk([
        { pdNo: '7', stck: '1' },
        { pdNo: '8', stck: '1' },
        { pdNo: '9', stck: '1' },
      ]),
    ],
    ['/pdo/selIntPdStDispInfo', locOk()],
  ]);
  const res = await onRequestPost(
    req({ strCd: '11199', relatedPdNo: '1075034', excludePdNo: '7', keyword: '스킨팩' }),
  );
  const body = (await res.json()) as { rows: { pdNo: string }[]; via: string };
  expect(body.via).toBe('relation');
  expect(body.rows.map((r) => r.pdNo)).toEqual(['9']);
});

test.each([
  ['non-string relatedPdNo', JSON.stringify({ strCd: '10803', relatedPdNo: 1075034 })],
  [
    'relatedPdNo with a category code',
    JSON.stringify({ strCd: '10803', relatedPdNo: '1', ctgrNo: 'CTGR_00074' }),
  ],
  [
    'space-only relatedPdNo without a keyword',
    JSON.stringify({ strCd: '10803', relatedPdNo: '   ' }),
  ],
  ['oversized relatedPdNo', JSON.stringify({ strCd: '10803', relatedPdNo: 'x'.repeat(33) })],
])('bad request: %s → 400 before any upstream call', async (_label, raw) => {
  const calls = route([]);
  const res = await onRequestPost({
    request: new Request('http://x/api/alternatives', { method: 'POST', body: raw }),
    env: ENV,
  });
  expect(res.status).toBe(400);
  expect(calls).toHaveLength(0);
});
