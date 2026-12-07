// src/ui/components/SettingsSheet.tsx
// Owner decision 2026-12-07: the header keeps one store chip plus one ⋯ entry, and everything that
// used to crowd the utility row lives here — appearance, guidance language, and the one-time install
// entry. Same modal contract as the store and install sheets: 닫기 takes focus on open, Escape
// dismisses (IME-safe), and the surface restores focus to the opener on close (Interface §6).
//
// Appearance is a real single-choice group of native radios, so arrow keys and screen-reader
// grouping come for free. Picking applies immediately and keeps the sheet open, so the shopper can
// compare styles in place. Language stays a native select (each option names itself); changing it
// keeps the sheet open and re-renders the labels in the new language.
import { useEffect, useRef } from 'react';
import type { Locale } from '../../i18n/locale';
import { strings } from '../../i18n/strings';
import type { ThemeChoice } from '../theme';
import { GlassSurface } from './GlassSurface';
import { LocaleSelect } from './LocaleSelect';

export function SettingsSheet({
  locale,
  theme,
  onSelectTheme,
  onSelectLocale,
  install,
  onInstall,
  onClose,
}: {
  locale: Locale;
  theme: ThemeChoice;
  onSelectTheme: (choice: ThemeChoice) => void;
  onSelectLocale: (locale: Locale) => void;
  // 'button' prompts natively (Chromium), 'guide' opens the iOS share-sheet sheet. Absent when the
  // app is already installed or the browser offers nothing.
  install?: 'button' | 'guide';
  onInstall?: () => void;
  onClose: () => void;
}) {
  const S = strings(locale);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Modal dialogs must receive focus on open — the sheet pattern: 닫기 takes it. (Unlike the old
  // theme-only sheet, this one carries three groups, so the close button is the stable landing.)
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // Escape dismisses like 닫기 (IME-safe, document-level so drifted focus still works).
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return; // IME composition Escape cancels the composition, not the sheet
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const options: Array<{ value: ThemeChoice; label: string }> = [
    { value: 'system', label: S.APPEARANCE_SYSTEM },
    { value: 'light', label: S.APPEARANCE_LIGHT },
    { value: 'dark', label: S.APPEARANCE_DARK },
    { value: 'neobrutalism', label: S.APPEARANCE_NEOBRUTALISM },
  ];

  return (
    <GlassSurface className="store-selection-sheet">
      <section role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="store-selection-sheet__header">
          <h2 id="settings-title" className="text-heading">
            {S.SETTINGS_LABEL}
          </h2>
          <button ref={closeRef} type="button" className="text-label" onClick={onClose}>
            {S.STORE_SELECT_CLOSE}
          </button>
        </div>

        <div className="settings-section">
          <h3 className="text-label">{S.APPEARANCE_LABEL}</h3>
          <fieldset className="appearance-options">
            <legend className="visually-hidden">{S.APPEARANCE_LABEL}</legend>
            {options.map((option) => (
              <label key={option.value} className="appearance-option text-body">
                <input
                  type="radio"
                  name="appearance"
                  value={option.value}
                  checked={theme === option.value}
                  onChange={() => onSelectTheme(option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="settings-section">
          <h3 className="text-label">{S.LOCALE_GROUP_LABEL}</h3>
          <LocaleSelect locale={locale} onSelect={onSelectLocale} />
        </div>

        {install && (
          <button
            type="button"
            className="text-label settings-install"
            aria-haspopup={install === 'guide' ? 'dialog' : undefined}
            onClick={onInstall}
          >
            {S.INSTALL_BUTTON}
          </button>
        )}
      </section>
    </GlassSurface>
  );
}
