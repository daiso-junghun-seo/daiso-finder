// src/ui/theme.ts — the opt-in theme switch.
//
// The product's canon is OS-following: `prefers-color-scheme` decides light/dark and there is no
// appearance setting (AGENTS.md, and Interface §5's "both light and dark themes"). Neubrutalism is
// therefore an *alternative* that a reviewer asks for explicitly on a URL, not a stored preference:
// nothing here writes to storage, so a shopper who reloads without the parameter is back on the
// system theme. If the owner decides it should be selectable, the picker is the open question, not
// this module.
export const THEMES = ['neobrutalism'] as const;

export type Theme = (typeof THEMES)[number];

const PARAM = 'theme';

function isTheme(value: string | null): value is Theme {
  return value !== null && (THEMES as readonly string[]).includes(value);
}

/** Reads `?theme=` out of a location search string. Unknown values are ignored, not thrown. */
export function themeFromSearch(search: string): Theme | null {
  const value = new URLSearchParams(search).get(PARAM);
  return isTheme(value) ? value : null;
}

/** Sets or clears `data-theme` on the document element; tokens.css and neobrutalism.css key off it. */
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
