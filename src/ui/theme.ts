// src/ui/theme.ts — appearance: the out-of-box default, the system-following choice, and a stored pick.
//
// Owner decision 2026-12-06 (B57-26, D091): the shopper may choose the appearance. Owner follow-up
// 2026-12-10 (D093): the light/dark pair now renders the new material and the out-of-box default is
// "follow the system" — the OS appearance is what a first-time visitor should see. The header keeps
// only a store chip plus one settings entry. Precedence, in one place:
//
//   `?theme=` (this load only, never written to storage)
//     > stored choice ('system' or a concrete theme)
//       > system (no stored choice)
//
// "system" is stored as an explicit choice; `applyTheme(null)` removes the attribute, which is what
// makes the stylesheets fall back to the media query.
export const THEMES = ['light', 'dark', 'neobrutalism'] as const;

export type Theme = (typeof THEMES)[number];

/** What the picker offers: the three themes plus "follow the system". */
export type ThemeChoice = 'system' | Theme;

/** The appearance a first-time visitor sees (owner decision 2026-12-10, D093). */
export const DEFAULT_THEME: ThemeChoice = 'system';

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

/** A stored value is either a concrete theme, the explicit "system" choice, or nothing. */
export function parseStoredTheme(value: unknown): ThemeChoice | null {
  return isThemeChoice(value) ? value : null; // corrupt/foreign values degrade to "no choice"
}

/**
 * Resolves the theme for this load. `null` means "follow the system" — the caller must not paint a
 * concrete palette in that case, because the OS is the authority.
 */
export function resolveTheme(input: { search: string; stored: unknown }): Theme | null {
  const fromUrl = themeFromSearch(input.search);
  if (fromUrl) return fromUrl;
  const stored = parseStoredTheme(input.stored);
  if (stored === 'system') return null;
  if (stored !== null) return stored;
  // Never chosen: follow the OS (D093). "system" resolves to null, not to a concrete palette.
  return DEFAULT_THEME === 'system' ? null : DEFAULT_THEME;
}

/** Stored choice, or null when the shopper has never chosen (or storage is unusable). */
export function loadTheme(): ThemeChoice | null {
  try {
    return parseStoredTheme(localStorage.getItem(KEY));
  } catch {
    return null; // blocked storage never blocks the surface (same G3 pattern as locale)
  }
}

export function saveTheme(choice: ThemeChoice): void {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // best-effort: the in-memory choice still applies for this session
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
