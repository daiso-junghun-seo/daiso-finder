// src/adapters/daisomall/categoryRepository.ts
// CategoryPort over the internal /api/categories proxy. JSON is never trusted: a malformed node is
// dropped, a malformed payload throws (an unusable list is a failure, not "no categories").
//
// The list is small (13 nodes) and changes slowly, so one successful read is kept for the session.
// This is not a freshness claim about the products inside a category — only about the tree itself,
// whose counts move day to day (measured 2026-11-27 → 12-01), which is why the cache is time-boxed.
import type { CategoryPort } from '../../domain/ports';
import type { CategoryNode } from '../../domain/types';

export type CategoryFetch = (
  url: string,
  init: { method: string; headers: Record<string, string>; signal?: AbortSignal },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export interface DaisoCategoryDeps {
  fetchImpl?: CategoryFetch;
  now?: () => number;
}

// One hour, matching the response header. Short enough that a vendor reshuffle surfaces the same
// day; long enough that the no-match screen never re-fetches on a back-and-forth.
const TTL_MS = 60 * 60 * 1000;
const CODE = /^CTGR_\d+$/;

function parseNode(v: unknown): CategoryNode | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as Record<string, unknown>;
  const code = typeof r.code === 'string' ? r.code.trim() : '';
  const nameKo = typeof r.nameKo === 'string' ? r.nameKo.trim() : '';
  const count = r.count;
  if (!CODE.test(code) || !nameKo || typeof count !== 'number' || !Number.isFinite(count)) {
    return null;
  }
  if (count < 0) return null;
  return { code, nameKo, count };
}

export function parseCategories(value: unknown): CategoryNode[] {
  if (!value || typeof value !== 'object') throw new Error('categories: not an object');
  const o = value as Record<string, unknown>;
  if (!Array.isArray(o.nodes)) throw new Error('categories: nodes not array');
  const nodes: CategoryNode[] = [];
  const seen = new Set<string>();
  for (const raw of o.nodes) {
    const node = parseNode(raw);
    if (!node) continue;
    if (seen.has(node.code)) continue; // first wins; the server keeps vendor order
    seen.add(node.code);
    nodes.push(node);
  }
  // Every supplied node unreadable is payload corruption, not an empty tree.
  if (o.nodes.length > 0 && nodes.length === 0) throw new Error('categories: no readable nodes');
  return nodes;
}

export function createDaisoCategoryRepository(deps: DaisoCategoryDeps = {}): CategoryPort {
  const fetchImpl: CategoryFetch =
    deps.fetchImpl ?? ((url, init) => fetch(url, init) as Promise<Response>);
  const now = deps.now ?? (() => Date.now());
  let cached: { nodes: CategoryNode[]; at: number } | null = null;

  return {
    async list(): Promise<CategoryNode[]> {
      if (cached && now() - cached.at < TTL_MS) return cached.nodes;
      const res = await fetchImpl('/api/categories', {
        method: 'GET',
        headers: { accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`categories ${res.status}`);
      const nodes = parseCategories(await res.json());
      // A failure is not cached: the next visit retries instead of showing an empty tree for an hour.
      cached = { nodes, at: now() };
      return nodes;
    },
  };
}
