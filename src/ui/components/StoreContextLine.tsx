// src/ui/components/StoreContextLine.tsx
// Store-context display (Interface §2 IA: "always present and always correctable").
//
// Owner decision 2026-12-07: the two-tier header read as clutter, so the whole header is one row —
// the store name itself is the chip that opens the D082 store-selection sheet, and three labelled
// icon buttons sit on the right. The owner then split the single settings entry into separate
// purposes with their own icons: appearance (◐-style contrast icon), language (globe) and install
// (download, only when the platform offers it). Each one is a 44px target with a translated
// accessible name; the glyphs are decorative and never announced. Match tokens never translate: the
// store name is data, only the accessible name's verb comes from the locale table (D069).
import type { Ref } from 'react';
import type { StoreContext } from '../../domain/types';
import type { Locale } from '../../i18n/locale';
import { strings } from '../../i18n/strings';

export function StoreContextLine({
  store,
  locale,
  onChangeStore,
  changeButtonRef,
  onBack,
  onOpenTheme,
  themeButtonRef,
  onOpenLanguage,
  languageButtonRef,
  install,
  onInstall,
  installButtonRef,
}: {
  store: StoreContext;
  locale: Locale;
  onChangeStore?: () => void;
  changeButtonRef?: Ref<HTMLButtonElement>;
  // Flow 2 back control (Interface/in-store-navigation.md §2 L4). Optional: Flow 1 surfaces never
  // show it. The glyph is decorative; the accessible name comes from the locale table.
  onBack?: () => void;
  // Appearance entry: opens the four-way theme sheet.
  onOpenTheme?: () => void;
  themeButtonRef?: Ref<HTMLButtonElement>;
  // Language entry: opens the guidance-language sheet.
  onOpenLanguage?: () => void;
  languageButtonRef?: Ref<HTMLButtonElement>;
  // Install entry (§B51, owner exception): only when the platform offers a prompt or the iOS guide.
  install?: 'button' | 'guide';
  onInstall?: () => void;
  installButtonRef?: Ref<HTMLButtonElement>;
}) {
  const S = strings(locale);
  const storeName = S.storeLine(store.strNm);
  return (
    <div className="store-context-line text-caption" id="store-line">
      <span className="store-context-context">
        {onBack && (
          <button
            type="button"
            className="text-label store-context-back"
            aria-label={S.NAV_BACK_LABEL}
            onClick={onBack}
          >
            <span aria-hidden="true">←</span>
          </button>
        )}
        {onChangeStore ? (
          // The visible name is the control: one target instead of "name + 매장 변경" competing
          // for the row. The chevron carries the affordance; the accessible name adds the verb.
          <button
            ref={changeButtonRef}
            type="button"
            className="store-context-store"
            aria-label={`${storeName} — ${S.STORE_CHANGE_BUTTON}`}
            onClick={onChangeStore}
          >
            <span className="store-context-name">{storeName}</span>
            <span className="store-context-chevron" aria-hidden="true">
              ›
            </span>
          </button>
        ) : (
          <span className="store-context-name">{storeName}</span>
        )}
      </span>
      <span className="store-context-utilities">
        {onOpenTheme && (
          <button
            ref={themeButtonRef}
            type="button"
            className="icon-button theme-button"
            aria-label={S.APPEARANCE_LABEL}
            aria-haspopup="dialog"
            title={S.APPEARANCE_LABEL}
            onClick={onOpenTheme}
          >
            <ThemeIcon />
          </button>
        )}
        {onOpenLanguage && (
          <button
            ref={languageButtonRef}
            type="button"
            className="icon-button language-button"
            aria-label={S.LOCALE_GROUP_LABEL}
            aria-haspopup="dialog"
            title={S.LOCALE_GROUP_LABEL}
            onClick={onOpenLanguage}
          >
            <LanguageIcon />
          </button>
        )}
        {install && onInstall && (
          <button
            ref={installButtonRef}
            type="button"
            className="icon-button install-button"
            aria-label={S.INSTALL_BUTTON}
            aria-haspopup={install === 'guide' ? 'dialog' : undefined}
            title={S.INSTALL_BUTTON}
            onClick={onInstall}
          >
            <InstallIcon />
          </button>
        )}
      </span>
    </div>
  );
}

// Inline SVG rather than a sprite or icon package: three glyphs do not justify a dependency, and
// currentColor keeps them on the theme's ink without a per-theme rule.
const iconProps = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  role: 'presentation',
  focusable: false,
};

// Half-filled circle = appearance (brightness/contrast), the convention phones already teach.
function ThemeIcon() {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: decorative glyph; the button's localized aria-label is the name
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Globe = language.
function LanguageIcon() {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: decorative glyph; the button's localized aria-label is the name
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.4 2.6 3.7 5.6 3.7 9s-1.3 6.4-3.7 9c-2.4-2.6-3.7-5.6-3.7-9S9.6 5.6 12 3Z" />
    </svg>
  );
}

// Downward arrow into a tray = install.
function InstallIcon() {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: decorative glyph; the button's localized aria-label is the name
    <svg {...iconProps}>
      <path d="M12 3v11" />
      <path d="M7.5 10.5 12 15l4.5-4.5" />
      <path d="M4 18v3h16v-3" />
    </svg>
  );
}
