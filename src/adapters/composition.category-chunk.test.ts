// src/adapters/composition.category-chunk.test.ts — the category list rides its own lazy chunk in
// PROD, with the same two contracts as the stock and Flow 3 chunks: the load starts on first use and
// a failed load is not cached. The adapter factory is mocked so no network or parser is involved.
const state = vi.hoisted(() => ({ created: 0, failFirst: 0, calls: 0 }));

vi.mock('./daisomall/categoryRepository', () => ({
  createDaisoCategoryRepository: () => {
    state.created += 1;
    if (state.created <= state.failFirst) throw new Error('chunk down');
    return {
      list: async () => {
        state.calls += 1;
        return [{ code: 'CTGR_00016', nameKo: '수납/정리', count: 1687 }];
      },
    };
  },
}));

import { createCategoryRepository } from './composition';

beforeEach(() => {
  state.created = 0;
  state.failFirst = 0;
  state.calls = 0;
  vi.stubEnv('PROD', true);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test('PROD loads the category chunk on the first list and reuses it afterwards', async () => {
  const port = createCategoryRepository();
  expect(state.created).toBe(0); // creating the port is free

  await expect(port.list()).resolves.toEqual([
    { code: 'CTGR_00016', nameKo: '수납/정리', count: 1687 },
  ]);
  expect(state.created).toBe(1);

  await port.list();
  expect(state.created).toBe(1);
  expect(state.calls).toBe(2); // the port is reused; the adapter's own TTL is separate
});

test('a failed chunk load is not cached: the next list retries and succeeds', async () => {
  state.failFirst = 1;
  const port = createCategoryRepository();

  await expect(port.list()).rejects.toThrow('chunk down');
  await expect(port.list()).resolves.toHaveLength(1);
  expect(state.created).toBe(2);
});
