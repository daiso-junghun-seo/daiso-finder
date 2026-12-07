// src/ui/theme.test.ts — appearance resolution, persistence and application.
// Owner decision 2026-12-06 (B57-26/D091): the shopper picks, the choice is stored, and `?theme=`
// still wins for the single load that carries it. Owner follow-up 2026-12-07 made neubrutalism the
// out-of-box appearance, which makes "no stored choice" and "follow the system" two different
// answers — the precedence is the whole contract, so it is pinned here.
import {
  DEFAULT_THEME,
  applyTheme,
  choiceOf,
  isTheme,
  isThemeChoice,
  loadTheme,
  parseStoredTheme,
  resolveTheme,
  saveTheme,
  stripThemeParam,
  themeFromSearch,
} from './theme';

beforeEach(() => localStorage.clear());

test('isTheme accepts exactly the three concrete themes', () => {
  expect(isTheme('light')).toBe(true);
  expect(isTheme('dark')).toBe(true);
  expect(isTheme('neobrutalism')).toBe(true);
  for (const value of ['system', '', null, undefined, 1, 'NEUBRUTALISM', 'auto']) {
    expect(isTheme(value)).toBe(false);
  }
});

test('isThemeChoice additionally accepts "follow the system"', () => {
  expect(isThemeChoice('system')).toBe(true);
  expect(isThemeChoice('dark')).toBe(true);
  expect(isThemeChoice('auto')).toBe(false);
});

test('themeFromSearch reads ?theme= and ignores unknown values', () => {
  expect(themeFromSearch('?theme=neobrutalism')).toBe('neobrutalism');
  expect(themeFromSearch('?lang=ja&theme=dark')).toBe('dark');
  for (const search of ['', '?theme=', '?theme=NEUBRUTALISM', '?lang=en']) {
    expect(themeFromSearch(search)).toBeNull();
  }
});

test('neubrutalism is the out-of-box appearance (owner decision 2026-12-07)', () => {
  expect(DEFAULT_THEME).toBe('neobrutalism');
  // A first-time visitor does not get the OS palette …
  expect(resolveTheme({ search: '', stored: null })).toBe('neobrutalism');
  // … not even when storage holds garbage.
  expect(resolveTheme({ search: '', stored: '{not a theme' })).toBe('neobrutalism');
});

test('resolveTheme prefers the URL, then the stored choice, then the neubrutalism default', () => {
  // URL beats storage for this load only; it never overwrites the stored choice.
  expect(resolveTheme({ search: '?theme=dark', stored: 'light' })).toBe('dark');
  // No URL: the stored pick decides, even when the OS would say otherwise.
  expect(resolveTheme({ search: '', stored: 'neobrutalism' })).toBe('neobrutalism');
  expect(resolveTheme({ search: '', stored: 'light' })).toBe('light');
  // "system" is an explicit stored answer, and it survives the neubrutalism default.
  expect(resolveTheme({ search: '', stored: 'system' })).toBeNull();
  // An unknown URL value does not shadow a valid stored choice.
  expect(resolveTheme({ search: '?theme=purple', stored: 'dark' })).toBe('dark');
});

test('parseStoredTheme keeps the explicit "system" answer', () => {
  expect(parseStoredTheme('system')).toBe('system');
  expect(parseStoredTheme('dark')).toBe('dark');
  expect(parseStoredTheme('sepia')).toBeNull();
  expect(parseStoredTheme(null)).toBeNull();
});

test('loadTheme/saveTheme round-trip through localStorage', () => {
  expect(loadTheme()).toBeNull();
  saveTheme('dark');
  expect(loadTheme()).toBe('dark');
  // "follow the system" is stored as a value, not as an absent key: absent means "never chose",
  // which now falls through to neubrutalism.
  saveTheme('system');
  expect(loadTheme()).toBe('system');
  expect(localStorage.getItem('daiso.theme')).toBe('system');
  // A foreign value is "no choice", never an error.
  localStorage.setItem('daiso.theme', 'sepia');
  expect(loadTheme()).toBeNull();
});

test('blocked storage never blocks the surface (G3 pattern)', () => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(loadTheme()).toBeNull();
  expect(() => saveTheme('dark')).not.toThrow();
  getItem.mockRestore();
  setItem.mockRestore();
});

test('stripThemeParam removes only ?theme= and keeps the rest of the URL', () => {
  expect(stripThemeParam('?theme=dark')).toBe('');
  expect(stripThemeParam('?theme=dark&lang=ja')).toBe('?lang=ja');
  expect(stripThemeParam('?lang=ja&theme=dark')).toBe('?lang=ja');
  // No parameter, same string back — callers use identity to decide whether to rewrite history.
  expect(stripThemeParam('?lang=ja')).toBe('?lang=ja');
  expect(stripThemeParam('')).toBe('');
});

test('applyTheme writes and clears data-theme, which is what the stylesheets key off', () => {
  const root = document.createElement('div');
  applyTheme('neobrutalism', root);
  expect(root.dataset.theme).toBe('neobrutalism');
  expect(root.getAttribute('data-theme')).toBe('neobrutalism');

  applyTheme('light', root);
  expect(root.dataset.theme).toBe('light');

  // null = follow the system: the attribute must be absent, not set to a sentinel value.
  applyTheme(null, root);
  expect(root.hasAttribute('data-theme')).toBe(false);
});

test('choiceOf maps the applied theme back to the option that should be checked', () => {
  expect(choiceOf(null)).toBe('system');
  expect(choiceOf('light')).toBe('light');
  expect(choiceOf('dark')).toBe('dark');
  expect(choiceOf('neobrutalism')).toBe('neobrutalism');
});
