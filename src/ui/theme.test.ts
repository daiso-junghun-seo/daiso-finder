// src/ui/theme.test.ts — appearance resolution, persistence and application.
// Owner decision 2026-12-06 (B57-26/D091): the shopper picks, the choice is stored, and `?theme=`
// still wins for the single load that carries it. The precedence is the whole contract, so it is
// pinned here rather than in the components that read it.
import {
  applyTheme,
  choiceOf,
  clearStoredTheme,
  isTheme,
  isThemeChoice,
  loadTheme,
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

test('resolveTheme prefers the URL, then the stored choice, then the system', () => {
  // URL beats storage for this load only; it never overwrites the stored choice.
  expect(resolveTheme({ search: '?theme=dark', stored: 'light' })).toBe('dark');
  // No URL: the stored pick decides, even when the OS would say otherwise.
  expect(resolveTheme({ search: '', stored: 'neobrutalism' })).toBe('neobrutalism');
  // Nothing chosen: null means "do not paint a theme", i.e. the OS media query decides.
  expect(resolveTheme({ search: '', stored: null })).toBeNull();
  // Corrupt storage degrades to the system default instead of throwing.
  expect(resolveTheme({ search: '', stored: '{not a theme' })).toBeNull();
  // An unknown URL value does not shadow a valid stored choice.
  expect(resolveTheme({ search: '?theme=purple', stored: 'dark' })).toBe('dark');
});

test('loadTheme/saveTheme round-trip through localStorage', () => {
  expect(loadTheme()).toBeNull();
  saveTheme('dark');
  expect(loadTheme()).toBe('dark');
  // A foreign value is "no choice", never an error.
  localStorage.setItem('daiso.theme', 'sepia');
  expect(loadTheme()).toBeNull();
});

test('clearStoredTheme drops the choice so the next load follows the system again', () => {
  saveTheme('neobrutalism');
  clearStoredTheme();
  expect(loadTheme()).toBeNull();
});

test('blocked storage never blocks the surface (G3 pattern)', () => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  const removeItem = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(loadTheme()).toBeNull();
  expect(() => saveTheme('dark')).not.toThrow();
  expect(() => clearStoredTheme()).not.toThrow();
  getItem.mockRestore();
  setItem.mockRestore();
  removeItem.mockRestore();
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
