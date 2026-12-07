// src/ui/components/LanguageSheet.tsx
// Guidance-language sheet (owner decision 2026-12-07: language and appearance are separate
// buttons, each with its own icon). One control, so the select itself takes focus on open — there
// is nothing else to choose between. 닫기 and Escape dismiss (IME-safe), and the surface restores
// focus to the header's language button.
//
// The native select stays: each option names its own language, so the control is usable even when
// the current UI language is unreadable.
import { useEffect, useRef } from 'react';
import type { Locale } from '../../i18n/locale';
import { strings } from '../../i18n/strings';
import { GlassSurface } from './GlassSurface';
import { LocaleSelect } from './LocaleSelect';

export function LanguageSheet({
  locale,
  onSelect,
  onClose,
}: {
  locale: Locale;
  onSelect: (locale: Locale) => void;
  onClose: () => void;
}) {
  const S = strings(locale);
  const selectWrapperRef = useRef<HTMLDivElement>(null);

  // The sheet has exactly one control, so focus it rather than 닫기: a keyboard shopper lands on
  // the thing the sheet exists for.
  useEffect(() => {
    selectWrapperRef.current?.querySelector('select')?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return; // IME composition Escape cancels the composition, not the sheet
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <GlassSurface className="store-selection-sheet">
      <section role="dialog" aria-modal="true" aria-labelledby="language-title">
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="store-selection-sheet__header">
          <h2 id="language-title" className="text-heading">
            {S.LOCALE_GROUP_LABEL}
          </h2>
          <button type="button" className="text-label" onClick={onClose}>
            {S.STORE_SELECT_CLOSE}
          </button>
        </div>
        <div ref={selectWrapperRef} className="sheet-locale-row">
          <LocaleSelect locale={locale} onSelect={onSelect} className="sheet-locale" />
        </div>
      </section>
    </GlassSurface>
  );
}
