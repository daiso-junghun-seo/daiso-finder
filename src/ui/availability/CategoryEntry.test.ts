import { CATEGORY_RECOVERY_LIVE, categoryEntryAvailable } from './CategoryEntry';

const empty = { state: 'empty' as const, query: 'towel', suggestions: [] };

test('the shipped flag is on — flipped 2026-12-02, rollback stays one line', () => {
  // If this test fails, someone changed the shipped flag. That is a decision, not a refactor — record
  // it in the deploy notes (§B57-13/§B57-16).
  expect(CATEGORY_RECOVERY_LIVE).toBe(true);
  expect(categoryEntryAvailable({ state: empty })).toBe(true);
});

test('when live, it is offered on a typed no-match and nowhere else', () => {
  const live = { live: true };
  expect(categoryEntryAvailable({ ...live, state: empty })).toBe(true);
  // A scanned code is a specific product, not a language mismatch — "which category?" is another question.
  expect(categoryEntryAvailable({ ...live, state: { ...empty, origin: 'scan' as const } })).toBe(
    false,
  );
  // Every other state keeps its own single next action.
  expect(categoryEntryAvailable({ ...live, state: { state: 'default' } })).toBe(false);
  expect(
    categoryEntryAvailable({
      ...live,
      state: { state: 'loading', query: 'x', slow: false },
    }),
  ).toBe(false);
});
