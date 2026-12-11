// src/ui/components/ThemeSheet.tsx
// Appearance picker (owner decisions 2026-12-06 §B57-26/D091, 2026-12-07 separate entry). Four
// choices: follow the system, light, dark, neubrutalism. Picking applies immediately and keeps the
// sheet open, so the shopper can compare styles in place; 닫기 and Escape dismiss, and the surface
// restores focus to the header's theme button (Interface §6 focus order, same contract as the store
// and install sheets).
//
// Native radios, not a custom listbox: the four options are a real single-choice group, so arrow
// keys, screen-reader grouping and the platform's own affordances come for free.
import { useEffect, useRef } from 'react';
import type { Locale } from '../../i18n/locale';
import { strings } from '../../i18n/strings';
import type { ThemeChoice } from '../theme';
import { GlassSurface } from './GlassSurface';

export function ThemeSheet({
  locale,
  current,
  onSelect,
  onClose,
}: {
  locale: Locale;
  current: ThemeChoice;
  onSelect: (choice: ThemeChoice) => void;
  onClose: () => void;
}) {
  const S = strings(locale);
  const groupRef = useRef<HTMLFieldSetElement>(null);

  // Focus lands on the current choice: the dialog is a single-choice group, and keyboard users
  // then move with the arrow keys. (Other sheets focus their field or 닫기; here the control in
  // hand is the answer to "which theme am I on right now".)
  useEffect(() => {
    groupRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus();
  }, []);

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
      <section role="dialog" aria-modal="true" aria-labelledby="appearance-title">
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="store-selection-sheet__header">
          <h2 id="appearance-title" className="text-heading">
            {S.APPEARANCE_LABEL}
          </h2>
          <button type="button" className="text-label" onClick={onClose}>
            {S.STORE_SELECT_CLOSE}
          </button>
        </div>
        <fieldset ref={groupRef} className="appearance-options">
          <legend className="visually-hidden">{S.APPEARANCE_LABEL}</legend>
          {options.map((option) => (
            <label key={option.value} className="appearance-option text-body">
              <input
                type="radio"
                name="appearance"
                value={option.value}
                checked={current === option.value}
                onChange={() => onSelect(option.value)}
              />
              <span
                className={`appearance-swatch appearance-swatch--${option.value}`}
                aria-hidden="true"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
      </section>
    </GlassSurface>
  );
}
