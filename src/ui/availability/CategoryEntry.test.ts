import { categoryEntryAvailable } from './CategoryEntry';

const empty = { state: 'empty' as const, query: 'towel', suggestions: [] };

test('the merge gate is off: the surface ships dark until a device check', () => {
  // Same discipline as NEARBY_LIVE. If this test fails, someone turned the entry on without the
  // post-merge check the plan requires — that is a decision, not a refactor.
  expect(categoryEntryAvailable({ state: empty })).toBe(false);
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
