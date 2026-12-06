import { applyTheme, themeFromSearch } from './theme';

test('?theme=neobrutalism selects the opt-in theme', () => {
  expect(themeFromSearch('?theme=neobrutalism')).toBe('neobrutalism');
  expect(themeFromSearch('?lang=ja&theme=neobrutalism')).toBe('neobrutalism');
});

test('anything else leaves the OS-following default alone', () => {
  // No stored preference exists, so an unknown or absent value must not paint *something*: the
  // shopper stays on the light/dark pair that prefers-color-scheme chooses.
  for (const search of ['', '?theme=', '?theme=dark', '?theme=NEUBRUTALISM', '?lang=en']) {
    expect(themeFromSearch(search)).toBeNull();
  }
});

test('applyTheme writes and clears data-theme, which is what the stylesheets key off', () => {
  const root = document.createElement('div');
  applyTheme('neobrutalism', root);
  expect(root.dataset.theme).toBe('neobrutalism');
  expect(root.getAttribute('data-theme')).toBe('neobrutalism');

  applyTheme(null, root);
  expect(root.hasAttribute('data-theme')).toBe(false);
});
