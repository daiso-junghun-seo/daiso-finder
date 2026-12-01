import { mockCategoryNodes, parseCategoryScenario } from './categoryFixtures';
import { createMockCategoryRepository } from './categoryRepository';

test('the DEV double mirrors the live 13-node list, campaigns already removed', async () => {
  const nodes = await createMockCategoryRepository('default').list();
  expect(nodes).toEqual(mockCategoryNodes);
  expect(nodes).toHaveLength(13);
  expect(nodes.map((n) => n.code)).not.toContain('CTGR_01042'); // 국민득템
  expect(nodes.map((n) => n.code)).not.toContain('CTGR_00847'); // 상품권
});

test('?cat= reaches the picker states the E2E sweep needs', async () => {
  await expect(createMockCategoryRepository('empty').list()).resolves.toEqual([]);
  await expect(createMockCategoryRepository('failed').list()).rejects.toThrow();
});

test('only known scenario tokens are parsed', () => {
  expect(parseCategoryScenario('?cat=empty')).toBe('empty');
  expect(parseCategoryScenario('?cat=failed')).toBe('failed');
  expect(parseCategoryScenario('?cat=anything-else')).toBeNull();
  expect(parseCategoryScenario('')).toBeNull();
});

test('the dev default reads the URL, falling back to the full list', async () => {
  window.history.pushState({}, '', '/?cat=empty');
  await expect(createMockCategoryRepository().list()).resolves.toEqual([]);
  window.history.pushState({}, '', '/');
  await expect(createMockCategoryRepository().list()).resolves.toEqual(mockCategoryNodes);
});
