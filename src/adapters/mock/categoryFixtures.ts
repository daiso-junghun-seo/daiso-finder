// src/adapters/mock/categoryFixtures.ts
// DEV/E2E fixture for the category recovery list. Mirrors the live /api/categories response
// (2026-12-01: 13 nodes, campaign nodes removed) so the picker, E2E and axe sweeps work without a
// live proxy. Counts are copied observations, not a contract — the real endpoint returns runtime values.
import type { CategoryNode } from '../../domain/types';

export type CategoryScenario =
  | 'default' // the live 13-node list
  | 'empty' // vendor tree changed to nothing → the picker's empty state
  | 'failed'; // the list itself could not be read → the picker's error state

export function parseCategoryScenario(search: string): CategoryScenario | null {
  const value = new URLSearchParams(search).get('cat');
  return value === 'empty' || value === 'failed' || value === 'default' ? value : null;
}

export const mockCategoryNodes: CategoryNode[] = [
  { code: 'CTGR_01050', nameKo: '뷰티/위생', count: 5091 },
  { code: 'CTGR_00002', nameKo: '주방용품', count: 5024 },
  { code: 'CTGR_00015', nameKo: '문구/팬시', count: 4933 },
  { code: 'CTGR_01136', nameKo: '패션/잡화', count: 4013 },
  { code: 'CTGR_00013', nameKo: '스포츠/레저/취미', count: 2348 },
  { code: 'CTGR_00012', nameKo: '청소/욕실', count: 2183 },
  { code: 'CTGR_00019', nameKo: '인테리어/원예', count: 2007 },
  { code: 'CTGR_00016', nameKo: '수납/정리', count: 1687 },
  { code: 'CTGR_00022', nameKo: '식품', count: 1593 },
  { code: 'CTGR_00017', nameKo: '공구/디지털', count: 1573 },
  { code: 'CTGR_00018', nameKo: '반려동물', count: 1278 },
  { code: 'CTGR_00020', nameKo: '유아/완구', count: 1164 },
  { code: 'CTGR_00005', nameKo: '시즌/시리즈', count: 977 },
];
