// src/ui/components/StoreContextLine.tsx
// Store-context display (Interface §2 IA: "always present and always correctable").
//
// Owner decision 2026-12-07: the two-tier header (store row + utility row with install, theme and a
// 136px language select) read as clutter, so the whole header is one row — the store name itself is
// the chip that opens the D082 store-selection sheet, and a single ⋯ opens Settings (appearance,
// language, install). The surface passes a ref to each opener so its sheet can restore focus on
// close (Interface §6). Match tokens never translate: the store name is data, only the accessible
// name's verb comes from the locale table (D069).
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
  onOpenSettings,
  settingsButtonRef,
}: {
  store: StoreContext;
  locale: Locale;
  onChangeStore?: () => void;
  changeButtonRef?: Ref<HTMLButtonElement>;
  // Flow 2 back control (Interface/in-store-navigation.md §2 L4). Optional: Flow 1 surfaces never
  // show it. The glyph is decorative; the accessible name comes from the locale table.
  onBack?: () => void;
  // Settings entry (owner decision 2026-12-07): one 44px icon for appearance + language + install.
  onOpenSettings?: () => void;
  settingsButtonRef?: Ref<HTMLButtonElement>;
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
        {onOpenSettings && (
          <button
            ref={settingsButtonRef}
            type="button"
            className="text-label settings-button"
            aria-label={S.SETTINGS_LABEL}
            aria-haspopup="dialog"
            title={S.SETTINGS_LABEL}
            onClick={onOpenSettings}
          >
            <span aria-hidden="true">⋯</span>
          </button>
        )}
      </span>
    </div>
  );
}
