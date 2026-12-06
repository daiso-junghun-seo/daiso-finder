// src/ui/theme.ts — appearance: the OS-following default plus a stored user choice.
//
// Owner decision 2026-12-06 (B57-26, D091): the shopper may choose the appearance, so this module
// owns three concrete themes and the "follow the system" state. Precedence, in one place:
//
//   `?theme=` (this load only, never written to storage)
//     > stored choice
//       > system (`prefers-color-scheme`), i.e. no `data-theme` attribute at all
//
// `applyTheme(null)` removes the attribute, which is what makes the stylesheets fall back to the
// media query. A deep link that a reviewer shares keeps working on reload because it is not
// persisted; picking in the sheet writes the choice and strips the parameter (see store.setTheme).
export const THEMES = ['light', 'dark', 'neobrutalism'] as const;

export type Theme = (typeof THEMES)[number];

/** What the picker offers: the three themes plus "follow the system". */
export type ThemeChoice = 'system' | Theme;

const KEY = 'daiso.theme';
const PARAM = 'theme';

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'system' || isTheme(value);
}

/** Reads `?theme=` out of a location search string. Unknown values are ignored, not thrown. */
export function themeFromSearch(search: string): Theme | null {
  const value = new URLSearchParams(search).get(PARAM);
  return isTheme(value) ? value : null;
}

/**
 * Resolves the theme for this load. `null` means "follow the system" — the caller must not paint a
 * concrete palette in that case, because the OS is the authority.
 */
export function resolveTheme(input: { search: string; stored: unknown }): Theme | null {
  const fromUrl = themeFromSearch(input.search);
  if (fromUrl) return fromUrl;
  return isTheme(input.stored) ? input.stored : null;
}

/** Stored choice, or null when the shopper has never chosen (or storage is unusable). */
export function loadTheme(): Theme | null {
  try {
    const raw = localStorage.getItem(KEY);
    return isTheme(raw) ? raw : null; // corrupt/foreign values degrade to "no choice"
  } catch {
    return null; // blocked storage never blocks the surface (same G3 pattern as locale)
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // best-effort: the in-memory choice still applies for this session
  }
}

/** Drops the stored choice so the next load follows the system again. */
export function clearStoredTheme(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // best-effort, as above
  }
}

/** `?theme=` removal for the in-app pick: the pick wins over the deep link for later reloads. */
export function stripThemeParam(search: string): string {
  const params = new URLSearchParams(search);
  if (!params.has(PARAM)) return search;
  params.delete(PARAM);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/** Sets or clears `data-theme` on the document element; the stylesheets key off it. */
export function applyTheme(
  theme: Theme | null,
  root: HTMLElement = document.documentElement,
): void {
  if (theme === null) {
    delete root.dataset.theme;
    return;
  }
  root.dataset.theme = theme;
}

/** The choice to show as selected in the picker for an applied theme. */
export function choiceOf(theme: Theme | null): ThemeChoice {
  return theme ?? 'system';
}
