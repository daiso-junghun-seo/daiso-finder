// src/ui/availability/StoreContextBar.tsx
import type { Ref } from 'react';
import type { StoreContext } from '../../domain/types';
import type { Locale } from '../../i18n/locale';
import { GlassSurface } from '../components/GlassSurface';
import { StoreContextLine } from '../components/StoreContextLine';

// The always-present, always-correctable store line (Interface §2). Shared by all three rendered
// surfaces (Default, candidates, answer) so the sticky glass wrapper cannot drift between them.
// Since 2026-12-07 it is one row: the store chip plus separate icon entries for appearance,
// language and install.
export function StoreContextBar({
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
  onChangeStore: () => void;
  changeButtonRef: Ref<HTMLButtonElement>;
  onBack?: () => void;
  onOpenTheme: () => void;
  themeButtonRef: Ref<HTMLButtonElement>;
  onOpenLanguage: () => void;
  languageButtonRef: Ref<HTMLButtonElement>;
  install?: 'button' | 'guide';
  onInstall: () => void;
  installButtonRef: Ref<HTMLButtonElement>;
}) {
  return (
    <GlassSurface className="store-context-surface">
      <StoreContextLine
        store={store}
        locale={locale}
        onChangeStore={onChangeStore}
        changeButtonRef={changeButtonRef}
        onBack={onBack}
        onOpenTheme={onOpenTheme}
        themeButtonRef={themeButtonRef}
        onOpenLanguage={onOpenLanguage}
        languageButtonRef={languageButtonRef}
        install={install}
        onInstall={onInstall}
        installButtonRef={installButtonRef}
      />
    </GlassSurface>
  );
}
