// src/ui/AvailabilitySurface.category.test.tsx
// End-to-end wiring of the category recovery entry over the REAL surface: the flag lives in
// CategoryEntry, so this file mocks only that gate to observe what the shipped flag keeps hidden.
// The DEV composition root supplies the mock category list and mock rows, so no network is involved.
import 'fake-indexeddb/auto';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AvailabilitySurface } from './AvailabilitySurface';
import { CATEGORY_ENTRY_BUTTON, NAV_BACK_LABEL } from './copy';
import { useAvailabilityStore } from './store';

vi.mock('./availability/CategoryEntry', () => ({
  CATEGORY_RECOVERY_LIVE: true,
  categoryEntryAvailable: (input: { state: { state: string; origin?: string } }) =>
    input.state.state === 'empty' && input.state.origin !== 'scan',
}));

beforeEach(() => {
  localStorage.clear();
  useAvailabilityStore.setState({
    ui: { state: 'empty', query: 'towel', suggestions: [] },
    store: { strCd: '001', strNm: '명동역점' },
    sheetOpen: false,
    scannerOpen: false,
    locale: 'ko',
    carts: {},
    cartOpen: false,
    recentViews: [],
    recentSearches: [],
  });
});

test('no-match → category list → this store rows → back returns to the no-match screen', async () => {
  const user = userEvent.setup();
  render(<AvailabilitySurface />);

  await user.click(await screen.findByRole('button', { name: CATEGORY_ENTRY_BUTTON }));

  // Level-1 categories from the DEV list (13 live nodes, campaigns already excluded).
  expect(await screen.findByRole('heading', { name: '어떤 종류를 찾으세요?' })).toBeInTheDocument();
  const storage = await screen.findByRole('button', { name: '수납/정리' });
  await user.click(storage);

  // The DEV rows are the same fixture Flow 3 uses: proof the category path reaches the rows surface.
  expect(await screen.findByText('리빙 밀폐용기 1.4L')).toBeInTheDocument();
  expect(screen.getAllByText(/명동역점/).length).toBeGreaterThan(0);

  // The header back control leaves the recovery and lands on the same dead end it started from.
  await user.click(screen.getByRole('button', { name: NAV_BACK_LABEL }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: CATEGORY_ENTRY_BUTTON })).toBeInTheDocument(),
  );
});

test('a scanned dead end offers no category entry — the shopper holds a specific product', async () => {
  useAvailabilityStore.setState({
    ui: { state: 'empty', query: '4901234567890', suggestions: [], origin: 'scan' },
  });
  render(<AvailabilitySurface />);
  await screen.findByText(/명동역점/);
  expect(screen.queryByRole('button', { name: CATEGORY_ENTRY_BUTTON })).not.toBeInTheDocument();
});

test('a new lookup closes the recovery instead of stacking it over another question', async () => {
  const user = userEvent.setup();
  render(<AvailabilitySurface />);
  await user.click(await screen.findByRole('button', { name: CATEGORY_ENTRY_BUTTON }));
  await screen.findByRole('heading', { name: '어떤 종류를 찾으세요?' });

  useAvailabilityStore.setState({ ui: { state: 'default' } });
  await waitFor(() =>
    expect(
      screen.queryByRole('heading', { name: '어떤 종류를 찾으세요?' }),
    ).not.toBeInTheDocument(),
  );
});
