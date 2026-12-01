import { describe, expect, test, vi } from 'vitest';
import type { CategoryNode } from '../../domain/types';
import { createDaisoCategoryRepository, parseCategories } from './categoryRepository';

const NODES = [
  { code: 'CTGR_01050', nameKo: '뷰티/위생', count: 5091 },
  { code: 'CTGR_00002', nameKo: '주방용품', count: 5024 },
];

function json(value: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => value };
}

describe('parseCategories', () => {
  test('keeps well-formed nodes and drops unreadable ones', () => {
    expect(
      parseCategories({
        nodes: [
          ...NODES,
          { code: 'CTGR_9999', nameKo: '', count: 1 }, // empty name
          { code: 'NOT_A_CODE', nameKo: 'x', count: 1 },
          { code: 'CTGR_1', nameKo: 'x', count: 'many' },
          { code: 'CTGR_2', nameKo: 'x', count: -1 },
          null,
        ],
      }),
    ).toEqual(NODES);
  });

  test('duplicate codes keep the first (server order is vendor order)', () => {
    expect(
      parseCategories({
        nodes: [NODES[0], { ...NODES[0], nameKo: '중복', count: 1 }, NODES[1]],
      }).map((n) => n.nameKo),
    ).toEqual(['뷰티/위생', '주방용품']);
  });

  test('an empty node list is a valid answer — the tree may legitimately change', () => {
    expect(parseCategories({ nodes: [] })).toEqual([]);
  });

  test('a payload that is not an object, or lacks nodes, throws', () => {
    for (const value of [null, 'x', 42, {}, { nodes: 'no' }]) {
      expect(() => parseCategories(value)).toThrow();
    }
  });

  test('supplied nodes that are ALL unreadable is corruption, not an empty tree', () => {
    expect(() => parseCategories({ nodes: [{ code: 'nope' }, null] })).toThrow();
  });
});

describe('createDaisoCategoryRepository', () => {
  test('reads /api/categories once and serves the session cache afterwards', async () => {
    let calls = 0;
    const fetchImpl = vi.fn(async () => {
      calls += 1;
      return json({ nodes: NODES });
    });
    let now = 1_000;
    const repo = createDaisoCategoryRepository({ fetchImpl, now: () => now });

    expect(await repo.list()).toEqual(NODES);
    now += 59 * 60 * 1000; // still inside the hour
    expect(await repo.list()).toEqual(NODES);
    expect(calls).toBe(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/categories',
      expect.objectContaining({ method: 'GET' }),
    );

    now += 2 * 60 * 1000; // past the TTL
    await repo.list();
    expect(calls).toBe(2);
  });

  test('a failed read is not cached: the next visit retries', async () => {
    let attempt = 0;
    const fetchImpl = vi.fn(async () => {
      attempt += 1;
      return attempt === 1 ? json({ error: 'upstream_unavailable' }, 502) : json({ nodes: NODES });
    });
    const repo = createDaisoCategoryRepository({ fetchImpl });

    await expect(repo.list()).rejects.toThrow('categories 502');
    const nodes: CategoryNode[] = await repo.list();
    expect(nodes).toEqual(NODES);
  });

  test('an unreadable payload rejects instead of silently rendering an empty list', async () => {
    const repo = createDaisoCategoryRepository({
      fetchImpl: async () => json({ nodes: [{ code: 'x' }] }),
    });
    await expect(repo.list()).rejects.toThrow();
  });
});
