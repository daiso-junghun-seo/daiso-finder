// src/adapters/mock/categoryRepository.ts
// DEV/E2E double for CategoryPort. The ?cat= scenario decides the outcome so the picker's three
// non-default states are reachable by URL, the same way ?alt= drives Flow 3.
import type { CategoryPort } from '../../domain/ports';
import type { CategoryNode } from '../../domain/types';
import {
  type CategoryScenario,
  mockCategoryNodes,
  parseCategoryScenario,
} from './categoryFixtures';

export function createMockCategoryRepository(
  scenario: CategoryScenario = currentScenario(),
): CategoryPort {
  return {
    async list(): Promise<CategoryNode[]> {
      if (scenario === 'failed') throw new Error('categories unavailable (mock)');
      if (scenario === 'empty') return [];
      return mockCategoryNodes;
    },
  };
}

function currentScenario(): CategoryScenario {
  if (typeof window === 'undefined') return 'default';
  return parseCategoryScenario(window.location.search) ?? 'default';
}
