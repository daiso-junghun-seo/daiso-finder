// src/ui/AvailabilitySurface.tsx
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactNode, Ref } from 'react';
import {
  createGeolocation,
  createScanner,
  createStoreDirectory,
  currentDevAltScenario,
} from '../adapters/composition';
import { defaultPolicy } from '../domain/policy';
import type { ProductCandidate, StoreContext } from '../domain/types';
import type { Locale } from '../i18n/locale';
import { announcementForLocale, strings } from '../i18n/strings';
import type { RecentView } from '../infra/recent-views';
import { useInstallEntry } from '../pwa/useInstallEntry';
import { LiveRegion } from './a11y/LiveRegion';
import type { AlternativeSurfaceProps } from './alternative/AlternativeSurface';
import { clearAlternativeCache } from './alternative/alternative-cache-signal';
import { altReasonLabel } from './alternative/alternative-labels';
import type { AlternativeEntry } from './alternative/alternative-types';
import { AnswerBody } from './availability/AnswerBody';
import { CandidatesBody } from './availability/CandidatesBody';
import { CATEGORY_RECOVERY_LIVE, categoryEntryAvailable } from './availability/CategoryEntry';
import type { CategoryRecoveryProps } from './availability/CategoryRecovery';
import { CategoryLoading, CategoryUnavailable } from './availability/CategoryStandIns';
import { DefaultBody } from './availability/DefaultBody';
import { SearchBar } from './availability/SearchBar';
import { StoreContextBar } from './availability/StoreContextBar';
import { SurfaceModals } from './availability/SurfaceModals';
import {
  type SubmittedQuery,
  planStoreSwitch,
  pricedAnswerOf,
  runByPdNo,
  runByScan,
  runQuery,
} from './availability/pipelines';
import { runScenario } from './availability/scenario';
import { useCartController } from './availability/useCart';
import type { CartMatchResult } from './cart-match';
import { GlassSurface } from './components/GlassSurface';
import { StoreSelectionSheet } from './components/StoreSelectionSheet';
import { altLoadingLine, announcementFor } from './copy';
import { NavigationSurface } from './navigation/NavigationSurface';
import { navigationEntryOf, parseDevAgeMinutes } from './navigation/navigation-entry';
import type { NavigationEntry } from './navigation/navigation-refresh';
import { useAvailabilityStore } from './store';

// Flow 3 is a cold path (spec §1, §B50-11 budget exception): the surface and its query, cache and
// DEV fixtures travel in a lazily imported chunk so the entry bundle keeps room for the flows every
// shopper uses. A wired CTA warms the same module graph below, so the tap renders without a network
// round trip in practice while the entry chunk stays inside budget.
//
// The rejection path mirrors main.tsx's diagnostics rule: this Suspense has no error boundary above
// it, so a rejected chunk import must never throw during render and unmount the root. The catch
// swaps in a stand-in that says, truthfully, that alternatives could not be loaded.
const loadAlternativeSurface = () => import('./alternative/AlternativeSurface');
// The entry matrix is pure and fetch-free, but it is only needed when the shopper taps an alternative
// CTA — keep it with the Flow 3 chunk instead of paying for it on every load. The warm-up below runs
// when that CTA is on screen, so the tap's import normally resolves in a microtask.
const loadAlternativeEntry = () => import('./alternative/alternative-entry');
const AlternativeSurface = lazy<ComponentType<AlternativeSurfaceProps>>(() =>
  loadAlternativeSurface()
    .then((module) => ({ default: module.AlternativeSurface }))
    .catch(() => ({ default: AlternativeUnavailable })),
);

// Category recovery (B1/B4) is the same cold-path treatment: labels, the picker and the results
// surface only exist for a shopper who hit a dead end, so they travel in their own chunk. A failed
// import must not unmount the root — the stand-in keeps the answer card's frame and says the list
// could not be loaded.
const loadCategoryRecovery = () => import('./availability/CategoryRecovery');
const CategoryRecovery = lazy<ComponentType<CategoryRecoveryProps>>(() =>
  loadCategoryRecovery()
    .then((module) => ({ default: module.CategoryRecovery }))
    .catch(() => ({ default: CategoryUnavailable })),
);

// Store directory + geolocation for the D082 sheet: the composition root selects the live /api adapters
// in prod builds and the mocks in dev/test. GPS only recommends nearby stores (A9) — it never sets the store.
const storeDirectory = createStoreDirectory();
const browserGeolocation = createGeolocation();
// Barcode scanner for the 바코드 스캔 entry: the composition root selects the real camera adapter in
// prod, the no-camera mock in dev/test. Module scope keeps its identity stable across renders — the
// overlay's scan effect depends on it, so a per-render instance would restart the camera.
const scanner = createScanner();

export function AvailabilitySurface() {
  const ui = useAvailabilityStore((s) => s.ui);
  const dispatch = useAvailabilityStore((s) => s.dispatch);
  const store = useAvailabilityStore((s) => s.store);
  const sheetOpen = useAvailabilityStore((s) => s.sheetOpen);
  const openSheet = useAvailabilityStore((s) => s.openSheet);
  const closeSheet = useAvailabilityStore((s) => s.closeSheet);
  const selectStore = useAvailabilityStore((s) => s.selectStore);
  const recentSearches = useAvailabilityStore((s) => s.recentSearches);
  const recordSearch = useAvailabilityStore((s) => s.recordSearch);
  const recentViews = useAvailabilityStore((s) => s.recentViews);
  const scannerOpen = useAvailabilityStore((s) => s.scannerOpen);
  const openScanner = useAvailabilityStore((s) => s.openScanner);
  const closeScanner = useAvailabilityStore((s) => s.closeScanner);
  const locale = useAvailabilityStore((s) => s.locale);
  const setLocale = useAvailabilityStore((s) => s.setLocale);
  const theme = useAvailabilityStore((s) => s.theme);
  const setTheme = useAvailabilityStore((s) => s.setTheme);
  const S = strings(locale);
  const [input, setInput] = useState('');
  const changeStoreRef = useRef<HTMLButtonElement>(null);
  const cartButtonRef = useRef<HTMLButtonElement>(null);
  const answerCardRef = useRef<HTMLDivElement>(null);
  const scanButtonRef = useRef<HTMLButtonElement>(null);
  // Flow 2 is UI-shell state over the answer (not a seventh UiState): the guidance card is built
  // from data in hand at tap time, so a store switch or any new lookup simply drops it.
  const [navigation, setNavigation] = useState<NavigationEntry | null>(null);
  const navigateButtonRef = useRef<HTMLButtonElement>(null);
  const wasNavigating = useRef(false);
  // Flow 3 is UI-shell state stacked over Flow 2 / the answer (D076, §B50-1). It owns its own
  // overlays internally; the parent routes the header back by depth and hides Flow 2 underneath
  // instead of unmounting it, so back returns to the exact guidance state (and exit CTA) it left.
  const [alternative, setAlternative] = useState<AlternativeEntry | null>(null);
  const [altDepth, setAltDepth] = useState<1 | 2>(1);
  const [altBackSignal, setAltBackSignal] = useState(0);
  const alternativesButtonRef = useRef<HTMLButtonElement>(null);
  const exitButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  // Category recovery (B1) is UI-shell state over the empty answer, exactly like Flow 2/Flow 3: it is
  // not a seventh UiState, and closing it returns to the same no-match screen it was opened from.
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryButtonRef = useRef<HTMLButtonElement>(null);
  const wasCategoryOpen = useRef(false);
  const altOrigin = useRef<'flow1' | 'flow2' | null>(null);
  const wasAlternative = useRef(false);
  const researchPending = useRef(false);
  // Last submitted lookup (UI-shell memory, not domain): kept across store switches so the
  // product survives them. Overwritten by every new submit/tap/decode; never cleared (a switch
  // with no prior lookup simply finds nothing to keep — see planStoreSwitch).
  const lastSubmit = useRef<SubmittedQuery | null>(null);
  const wasSheetOpen = useRef(sheetOpen);
  const wasScannerOpen = useRef(scannerOpen);

  const cart = useCartController({ store, ui, lastSubmit, locale, dispatch });
  const wasCartOpen = useRef(cart.cartOpen);

  // In-app install entry (§B51, owner exception): the snapshot decides whether the header offers a
  // native prompt (Chromium) or iOS share-sheet guidance; 'none' renders no entry at all.
  const install = useInstallEntry();
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const wasInstallGuideOpen = useRef(false);
  const installButtonRef = useRef<HTMLButtonElement>(null);

  // Separate header entries (owner decision 2026-12-07): appearance and language each own a 44px
  // icon button and a sheet, so a tap needs no further choice. The store owns the applied theme the
  // moment a radio changes; these states only own modal visibility and the focus hand-off.
  const [themeOpen, setThemeOpen] = useState(false);
  const themeButtonRef = useRef<HTMLButtonElement>(null);
  const wasThemeOpen = useRef(false);

  const [languageOpen, setLanguageOpen] = useState(false);
  const languageButtonRef = useRef<HTMLButtonElement>(null);
  const wasLanguageOpen = useRef(false);

  useEffect(() => {
    // The ?scenario= harness drives the Playwright state sweep against the MOCK pipeline. It must never
    // run in a production build: a crafted URL could otherwise paint a fabricated answer over live data,
    // violating the read-only/no-fabrication boundary (F4). DEV is true under vitest and the dev server.
    if (!import.meta.env.DEV) return;
    const scenario = new URLSearchParams(window.location.search).get('scenario');
    if (!scenario) return;
    void runScenario(scenario, dispatch);
  }, [dispatch]);

  // Keep the document language in step with the guidance language. The static `lang="ko"` in
  // index.html is only the pre-hydration default; assistive tech and CJK font selection read
  // this attribute, and every locale is LTR (no dir flip).
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Modal close (닫기 / Escape / store select) returns focus to the 매장 변경 opener — never body
  // (Interface §6 focus order). After a first-run select the button mounts on the same commit.
  useEffect(() => {
    if (wasSheetOpen.current && !sheetOpen) changeStoreRef.current?.focus();
    wasSheetOpen.current = sheetOpen;
  }, [sheetOpen]);

  // Closing the scanner (닫기 / Escape / a decode) returns focus to its opener — never <body>.
  useEffect(() => {
    if (wasScannerOpen.current && !scannerOpen) scanButtonRef.current?.focus();
    wasScannerOpen.current = scannerOpen;
  }, [scannerOpen]);

  // Closing the cart sheet returns focus to the 장바구니 opener — never <body> (sheet contract).
  useEffect(() => {
    if (wasCartOpen.current && !cart.cartOpen) cartButtonRef.current?.focus();
    wasCartOpen.current = cart.cartOpen;
  }, [cart.cartOpen]);

  // Closing the install guide returns focus to the header install button that opened it — never
  // <body>.
  useEffect(() => {
    if (wasInstallGuideOpen.current && !installGuideOpen) installButtonRef.current?.focus();
    wasInstallGuideOpen.current = installGuideOpen;
  }, [installGuideOpen]);

  // Same contract for the theme and language sheets: focus goes back to the icon button that opened
  // each. The install guide can take over from the theme sheet in the same commit only in tests,
  // but the guard keeps 닫기 from being stolen either way.
  useEffect(() => {
    if (wasThemeOpen.current && !themeOpen && !installGuideOpen) themeButtonRef.current?.focus();
    wasThemeOpen.current = themeOpen;
  }, [themeOpen, installGuideOpen]);

  useEffect(() => {
    if (wasLanguageOpen.current && !languageOpen) languageButtonRef.current?.focus();
    wasLanguageOpen.current = languageOpen;
  }, [languageOpen]);

  // Any state change away from Success invalidates the Flow 2 handoff: a new lookup, a store change
  // (CHANGE_STORE lands Default), or an error drops the card instead of showing guidance for a
  // question the shopper has already left. Flow 3 has the same rule for every state that cannot
  // carry it (its entry is built from a negative Success/Partial answer).
  useEffect(() => {
    if (ui.state !== 'success') setNavigation(null);
    if (ui.state !== 'success' && ui.state !== 'partial') setAlternative(null);
    // Category recovery only exists over the Dead End it escapes: any state change (a new submit, a
    // store switch, a scan) leaves it behind rather than stacking a list over a different question.
    if (ui.state !== 'empty') setCategoryOpen(false);
  }, [ui.state]);

  // Back from the category list returns focus to the 카테고리로 찾기 button it was opened from.
  useEffect(() => {
    if (wasCategoryOpen.current && !categoryOpen) categoryButtonRef.current?.focus();
    wasCategoryOpen.current = categoryOpen;
  }, [categoryOpen]);

  // Warm the recovery chunk only on the dead end that offers it — nobody else pays for the labels.
  // The `?category=1` override exists so the DEV/E2E sweep can walk and audit a surface the shipped
  // flag keeps dark; a production build never reads the URL (import.meta.env.DEV is false there).
  const categoryLive =
    CATEGORY_RECOVERY_LIVE ||
    (import.meta.env.DEV && new URLSearchParams(window.location.search).get('category') === '1');
  const categoryEntryShown = categoryEntryAvailable({ state: ui, live: categoryLive });

  // Same idea for Flow 3's relation ranking: the shipped flag lives in the lazily loaded entry module,
  // so this only carries the DEV/E2E override. A production build never reads the URL.
  const relationOverride =
    import.meta.env.DEV && new URLSearchParams(window.location.search).get('relation') === '1';
  useEffect(() => {
    if (!categoryEntryShown) return;
    void loadCategoryRecovery().catch(() => {});
  }, [categoryEntryShown]);

  // Back returns focus to the 위치 안내 CTA that opened the flow — never <body>.
  useEffect(() => {
    if (wasNavigating.current && navigation === null) navigateButtonRef.current?.focus();
    wasNavigating.current = navigation !== null;
  }, [navigation]);

  // Back from the Flow 3 list returns focus to the CTA that opened it: 대안 보기 on the answer card
  // when Flow 1 sent the shopper, the Flow 2 exit button when Flow 2 did (that surface stays mounted
  // underneath, so the button is still there).
  useEffect(() => {
    if (wasAlternative.current && alternative === null) {
      if (altOrigin.current === 'flow2') exitButtonRef.current?.focus();
      else alternativesButtonRef.current?.focus();
      altOrigin.current = null;
    }
    wasAlternative.current = alternative !== null;
  }, [alternative]);

  // The Empty ladder's re-search handoff: Flow 1 comes back with the term filled and the input
  // focused — never auto-submitted (the same failure would only repeat).
  useEffect(() => {
    if (alternative !== null || !researchPending.current) return;
    researchPending.current = false;
    searchInputRef.current?.focus();
  }, [alternative]);

  // Warm the Flow 3 chunk only where an exit can actually lead there: a negative Success answer that
  // promises alternatives, or Flow 2 (one resume can turn its guidance into the sold-out exit). A
  // rejected warm-up stays silent — the tap itself retries the import and owns the visible outcome.
  const alternativeCtaAvailable =
    (ui.state === 'success' &&
      (ui.answer.kind === 'temporarilyOut' || ui.answer.kind === 'discontinued')) ||
    navigation !== null;
  useEffect(() => {
    if (!alternativeCtaAvailable) return;
    void loadAlternativeSurface().catch(() => {});
    void loadAlternativeEntry().catch(() => {});
  }, [alternativeCtaAvailable]);

  // Memoised on purpose: ScannerOverlay's scan effect has deps [scanner, onDecoded], so a fresh inline
  // arrow on every parent render would abort the in-flight scan and restart the camera each time the
  // surface re-renders. Its deps are all stable (zustand actions and the selected store).
  const handleDecoded = useCallback(
    (value: string) => {
      closeScanner(); // the camera stops on unmount; the answer takes the surface from here
      if (!store) return; // unreachable: the scan button only exists once a store is chosen (D082)
      lastSubmit.current = { kind: 'scan', value };
      void runByScan(store, value, dispatch);
    },
    [store, dispatch, closeScanner],
  );

  // Store switch that keeps the product: the reducer still lands Default (D082 context swap),
  // then the retained lookup re-runs under the new store — scans and candidate taps keep exact
  // pdNo identity (runByScan/runByPdNo), typed keywords go search-first. No recent-search bump
  // (not a new submit).
  // The plan reads the PRE-switch ui: selectStore resets to Default first, so planning after
  // it would always find nothing to keep.
  const handleSelectStore = (next: StoreContext) => {
    // Flow 3's whole-answer cache is store-scoped by key, but the stack is not: drop both explicitly
    // (§3) so a switch never leaves yesterday's alternatives over today's store.
    clearAlternativeCache();
    setAlternative(null);
    setNavigation(null);
    const keep = planStoreSwitch(ui, lastSubmit.current);
    selectStore(next);
    if (!keep) return;
    if (keep.kind === 'scan') void runByScan(next, keep.value, dispatch);
    else if (keep.kind === 'candidate') void runByPdNo(next, keep.candidate, dispatch);
    else void runQuery(next, keep.keyword, dispatch);
  };

  // §B52: the shopper tapped "shop here" on a matched store. Move the memo first (the cart is
  // per-store, so otherwise the target list would look empty), close the sheet, then switch
  // context through the SAME path as 매장 변경 (retained lookup re-runs under the new store).
  const handleShopAt = (next: StoreContext, result: CartMatchResult) => {
    cart.transferTo(next, result);
    cart.closeCart();
    handleSelectStore(next);
  };

  // Typed submit and recent-search taps share this: trim/guard, bump recency, retain the lookup,
  // then run search-first. A blank submit is a no-op, exactly as before.
  const submitKeyword = (raw: string) => {
    if (!store) return;
    const keyword = raw.trim();
    if (!keyword) return;
    recordSearch(keyword);
    lastSubmit.current = { kind: 'typed', keyword };
    void runQuery(store, keyword, dispatch);
  };

  const handleRecentSearch = (keyword: string) => {
    setInput(keyword);
    submitKeyword(keyword);
  };

  // Recent-view rows: exact pdNo identity when the view resolved one (runByPdNo); otherwise the
  // typed keyword goes search-first — the same two paths a fresh submit takes.
  const handleRecentView = (view: RecentView) => {
    if (!store) return;
    if (view.pdNo && view.price !== undefined) {
      const candidate = {
        pdNo: view.pdNo,
        name: view.name,
        price: view.price,
        imageUrl: view.imageUrl,
      };
      lastSubmit.current = { kind: 'candidate', candidate };
      void runByPdNo(store, candidate, dispatch);
    } else {
      setInput(view.query);
      recordSearch(view.query);
      lastSubmit.current = { kind: 'typed', keyword: view.query };
      void runQuery(store, view.query, dispatch);
    }
  };

  const handleCandidateSelect = (candidate: ProductCandidate) => {
    if (!store) return;
    lastSubmit.current = { kind: 'candidate', candidate };
    void runByPdNo(store, candidate, dispatch);
  };

  const handleRetry = (query: string) => {
    if (!store) return;
    void runQuery(store, query, dispatch);
    // The retry button unmounts on the Loading swap — move focus to the persistent card
    // surface so it never falls to <body> (decision 6).
    answerCardRef.current?.focus();
  };

  // Install entry (§B51): Chromium gets the native prompt (one-shot; the browser owns the rest of
  // the UI). iOS has no beforeinstallprompt, so the entry opens the share-sheet guide instead.
  const handleInstall = () => {
    if (install.mode === 'guide') {
      setInstallGuideOpen(true);
      return;
    }
    void install.request();
  };

  // The install entry is its own header button now, so there is no sheet to dismiss first: the
  // native prompt or the iOS guide opens directly over the surface.

  // Flow 2 entry: build the handoff from the answer already on screen. No request is awaited; the
  // dev-only ?navAge= harness can age the observation stamp for the stale-caption sweep.
  const handleNavigate = () => {
    const entry = navigationEntryOf({
      ui,
      store,
      last: lastSubmit.current,
      nowMs: Date.now(),
      devAgeMinutes: import.meta.env.DEV ? parseDevAgeMinutes(window.location.search) : null,
    });
    if (entry) setNavigation(entry);
  };

  // 위치 안내 is offered only under the flow's entry contract (Success + inStock + ≥1 position).
  const navigable =
    ui.state === 'success' && ui.answer.kind === 'inStock' && ui.answer.locations.length > 0;

  // Flow 3 entry (D076): built from data in hand, never fetched. `?alt=` widens the withheld nearby
  // branch for the DEV/E2E sweep only — a production build ignores it.
  const openAlternative = (entry: AlternativeEntry | null, origin: 'flow1' | 'flow2') => {
    if (!entry) return;
    altOrigin.current = origin;
    setAltDepth(1);
    setAltBackSignal(0);
    setAlternative(entry);
  };

  const handleSeeAlternatives = () => {
    if (!store) return;
    // Capture the answer this CTA was rendered for. The warm-up above normally settles this import in a
    // microtask; the guard drops a stale open if a new lookup started before it did.
    const captured = { ui, store, last: lastSubmit.current };
    void loadAlternativeEntry()
      .then(({ alternativeEntryOf, devForceNearby }) => {
        if (lastSubmit.current !== captured.last) return;
        const built = alternativeEntryOf(
          relationOverride ? { ...captured, relationLive: true } : captured,
        );
        const scenario = import.meta.env.DEV ? currentDevAltScenario() : null;
        openAlternative(built ? devForceNearby(built, scenario) : null, 'flow1');
      })
      .catch(() => {
        // No entry chunk means no Flow 3 surface either — stay on the answer, never a blank stack.
      });
  };

  const handleSeeAlternativesFromNavigation = () => {
    if (!navigation) return;
    const captured = navigation;
    void loadAlternativeEntry()
      .then(({ alternativeEntryFromNavigation }) => {
        openAlternative(
          alternativeEntryFromNavigation(
            relationOverride
              ? { navigation: captured, relationLive: true }
              : { navigation: captured },
          ),
          'flow2',
        );
      })
      .catch(() => {});
  };

  // Empty ladder → Flow 1 with the original term in the input, focused, not submitted.
  const handleResearch = (term: string) => {
    researchPending.current = true;
    setAlternative(null);
    setNavigation(null);
    setInput(term);
  };

  const sheet = (
    <StoreSelectionSheet
      current={store}
      locale={locale}
      directory={storeDirectory}
      geolocation={browserGeolocation}
      onSelect={handleSelectStore}
      onClose={store ? closeSheet : undefined}
      onSelectLocale={setLocale}
    />
  );

  // First run (D082): no Store Context yet — the store-selection surface leads; Flow 1 cannot query
  // without a store, so neither the store line nor the search bar renders.
  if (store === null) {
    return <main>{sheet}</main>;
  }

  // D083: the bottom search/scan bar is a glass surface; the form inside is unchanged.
  const searchBar = (
    <SearchBar
      demoted={ui.state !== 'default'}
      value={input}
      onChange={setInput}
      onSubmit={() => submitKeyword(input)}
      onOpenScanner={openScanner}
      scanButtonRef={scanButtonRef}
      inputRef={searchInputRef}
      inputLabel={S.SEARCH_INPUT_LABEL}
      placeholder={S.SEARCH_PLACEHOLDER}
      scanLabel={S.SCAN_BUTTON_LABEL}
    />
  );

  // Modals render as siblings of .surface-content (see SurfaceModals): while one is open the
  // background is inert, and DOM order — not z-index — keeps the scrim and dialog above it.

  // One-line shortcut to the memo (§B47): a link, not content — hidden while every list is empty
  // so Default keeps its single primary action. The count/total label IS the add feedback (I4):
  // it updates on the same commit as the snapshot write, and the notice below announces it.
  const cartLink = cart.showCartLink && (
    <button
      ref={cartButtonRef}
      type="button"
      className="text-body cart-link"
      onClick={cart.openCart}
    >
      {S.cartLinkLabel(cart.activeCartCount, cart.activeCartTotal)}
    </button>
  );
  const cartNoticeRegion = cart.cartNotice && (
    <LiveRegion key={cart.cartNotice.id} message={cart.cartNotice.text} visuallyHidden />
  );

  // While a modal (sheet, scanner, cart, install guide, theme or language sheet) is open the
  // background is inert (aria-modal made real): unreachable by keyboard and hidden from AT. First
  // run renders the sheet alone, so no container exists to mark.
  const backgroundInert =
    sheetOpen || scannerOpen || cart.cartOpen || installGuideOpen || themeOpen || languageOpen
      ? ''
      : undefined;

  const alternativeSurface = alternative && (
    <Suspense fallback={<AlternativeLoading entry={alternative} locale={locale} />}>
      <AlternativeSurface
        key={`${alternative.store.strCd}:${alternative.pdNo ?? alternative.keyword}:${alternative.origin}`}
        entry={alternative}
        locale={locale}
        backSignal={altBackSignal}
        onDepthChange={setAltDepth}
        onResearch={handleResearch}
      />
    </Suspense>
  );

  let body: ReactNode;
  if (categoryOpen) {
    body = (
      <Suspense fallback={<CategoryLoading locale={locale} />}>
        <CategoryRecovery store={store} locale={locale} />
      </Suspense>
    );
  } else if (navigation) {
    // Flow 2 stays mounted (hidden) while Flow 3 sits on top: back restores the exact guidance
    // state and its exit CTA, and neither surface re-queries on the round trip.
    body = (
      <>
        <NavigationSurface
          entry={navigation}
          locale={locale}
          hidden={alternative !== null}
          onSeeAlternatives={handleSeeAlternativesFromNavigation}
          exitButtonRef={exitButtonRef}
        />
        {alternativeSurface}
      </>
    );
  } else if (alternative) {
    body = alternativeSurface;
  } else if (ui.state === 'default') {
    body = (
      <DefaultBody
        locale={locale}
        recentSearches={recentSearches}
        recentViews={recentViews}
        onSearch={handleRecentSearch}
        onView={handleRecentView}
      />
    );
  } else if (ui.state === 'candidates') {
    // Pre-answer literal candidates (search-first): rendered BEFORE the answer-card branch below — a
    // candidate list is not an AvailabilityAnswer, so AnswerCard never mounts for it (Interface §copy-table
    // AI-low; honesty — candidate rows never show availability, only after a tap via runByPdNo).
    body = (
      <CandidatesBody candidates={ui.candidates} locale={locale} onSelect={handleCandidateSelect} />
    );
  } else {
    const nowMs = Date.now();
    const announcement = (
      locale === 'ko'
        ? announcementFor(ui, defaultPolicy, nowMs)
        : announcementForLocale(locale, ui, defaultPolicy, nowMs)
    ).join('. ');
    // 담기 exists only for priced answers (§B47) — priceless kinds render no button at all.
    const priced = pricedAnswerOf(ui);
    // 대안 보기 is wired wherever Flow 3 has something to answer: the two negative success kinds,
    // plus (owner decision 2026-12-04) the inStock success card's secondary entry. 미취급·가맹점 keep
    // their inert stub until their nearby branch can be answered (§B50-2, D5).
    const seeAlternatives =
      ui.state === 'success' &&
      (ui.answer.kind === 'temporarilyOut' ||
        ui.answer.kind === 'discontinued' ||
        ui.answer.kind === 'inStock')
        ? handleSeeAlternatives
        : undefined;
    body = (
      <AnswerBody
        ui={ui}
        announcement={announcement}
        locale={locale}
        nowMs={nowMs}
        cardRef={answerCardRef}
        onScan={openScanner}
        onAdd={priced ? cart.addToCart : undefined}
        onRetry={() => handleRetry(ui.query)}
        onNavigate={navigable ? handleNavigate : undefined}
        navigateButtonRef={navigateButtonRef}
        onSeeAlternatives={seeAlternatives}
        alternativesButtonRef={alternativesButtonRef}
        onFindByCategory={categoryEntryShown ? () => setCategoryOpen(true) : undefined}
        categoryButtonRef={categoryButtonRef}
      />
    );
  }

  // The dock owns the app's bottom gutter (16px + safe area). Flow 2, Flow 3 and the category
  // recovery hide it, so the content region has to carry that gutter instead of letting the card
  // run into the display's rounded corners (measured 2026-12-09: Flow 1 card bottom 754, Flow 3 844).
  const dockHidden = Boolean(navigation || alternative || categoryOpen);

  return (
    <main>
      <div
        className={dockHidden ? 'surface-content surface-content--no-dock' : 'surface-content'}
        inert={backgroundInert}
      >
        <StoreContextBar
          store={store}
          locale={locale}
          onChangeStore={openSheet}
          changeButtonRef={changeStoreRef}
          onOpenTheme={() => setThemeOpen(true)}
          themeButtonRef={themeButtonRef}
          onOpenLanguage={() => setLanguageOpen(true)}
          languageButtonRef={languageButtonRef}
          install={install.mode === 'none' ? undefined : install.mode}
          onInstall={handleInstall}
          installButtonRef={installButtonRef}
          onBack={
            categoryOpen
              ? () => setCategoryOpen(false)
              : alternative
                ? altDepth === 2
                  ? () => setAltBackSignal((signal) => signal + 1)
                  : () => setAlternative(null)
                : navigation
                  ? () => setNavigation(null)
                  : undefined
          }
        />
        {body}
        {!navigation && !alternative && !categoryOpen && ui.state !== 'candidates' && cartLink}
        {!navigation &&
          !alternative &&
          !categoryOpen &&
          ui.state !== 'candidates' &&
          cartNoticeRegion}
        {!navigation && !alternative && !categoryOpen && searchBar}
      </div>
      <SurfaceModals
        sheetOpen={sheetOpen}
        sheet={sheet}
        scannerOpen={scannerOpen}
        scanner={scanner}
        locale={locale}
        onDecoded={handleDecoded}
        onCloseScanner={closeScanner}
        cartOpen={cart.cartOpen}
        cart={cart.activeCart}
        otherStoreCount={cart.otherStoreCount}
        onCloseCart={cart.closeCart}
        onSetQty={cart.setQty}
        onToggle={cart.toggleChecked}
        onRemove={cart.removeItem}
        onRecheck={cart.recheckItem}
        onImportJson={cart.importJson}
        onShopAt={handleShopAt}
        installGuideOpen={installGuideOpen}
        onCloseInstallGuide={() => setInstallGuideOpen(false)}
        themeOpen={themeOpen}
        theme={theme}
        onSelectTheme={(choice) => setTheme(choice === 'system' ? null : choice)}
        onCloseTheme={() => setThemeOpen(false)}
        languageOpen={languageOpen}
        onSelectLocale={setLocale}
        onCloseLanguage={() => setLanguageOpen(false)}
      />
    </main>
  );
}

// ── Flow 3's lazy-load stand-ins ─────────────────────────────────────────────────────────────────
// The chunk is warm in practice (the CTA preloads it), but a cold or failed import still has to
// leave a whole card. Both stand-ins reuse the surface's context header and skeleton classes, take
// focus where the real surface does, and announce through the same live region.

type AlternativeStandInProps = Pick<AlternativeSurfaceProps, 'entry' | 'locale'>;

function AlternativeContext({
  entry,
  locale,
  contextRef,
}: {
  entry: AlternativeEntry;
  locale: Locale;
  contextRef: Ref<HTMLElement>;
}) {
  const S = strings(locale);
  return (
    <header
      className="alternative-context"
      ref={contextRef}
      tabIndex={-1}
      aria-labelledby="alt-context-name alt-context-reason"
    >
      <p id="alt-context-name" className="text-heading alt-context-name">
        {entry.productName}
      </p>
      <p id="alt-context-reason" className="text-body alt-context-reason">
        {altReasonLabel(entry.reason, S)}
      </p>
    </header>
  );
}

function LoadingSkeleton({ rows }: { rows: number }) {
  return (
    <div className="alt-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        // The index is the row's only identity — the block is decorative.
        // biome-ignore lint/suspicious/noArrayIndexKey: decorative rows have no identity
        <div key={index} className="alt-skeleton-row">
          <div className="skeleton-block alt-skeleton-photo" />
          <div className="alt-skeleton-lines">
            <div className="skeleton-block skeleton-line" />
            <div className="skeleton-block skeleton-line skeleton-line--short" />
          </div>
        </div>
      ))}
    </div>
  );
}

function AlternativeLoading({ entry, locale }: AlternativeStandInProps) {
  const contextRef = useRef<HTMLElement>(null);
  const line = altLoadingLine(entry.issued);
  useEffect(() => {
    contextRef.current?.focus();
  }, []);
  return (
    <GlassSurface className="answer-card alternative-surface">
      <LiveRegion message={line} visuallyHidden />
      <div className="alternative-body">
        <AlternativeContext entry={entry} locale={locale} contextRef={contextRef} />
        <p className="text-body alt-loading">{line}</p>
        <LoadingSkeleton rows={3} />
      </div>
    </GlassSurface>
  );
}

function AlternativeUnavailable({ entry, locale }: AlternativeStandInProps) {
  const S = strings(locale);
  const contextRef = useRef<HTMLElement>(null);
  useEffect(() => {
    contextRef.current?.focus();
  }, []);
  return (
    <GlassSurface className="answer-card alternative-surface">
      <LiveRegion message={S.ALT_ERROR_BODY} visuallyHidden />
      <div className="alternative-body">
        <AlternativeContext entry={entry} locale={locale} contextRef={contextRef} />
        <div className="alt-state">
          <p className="text-body error-banner">
            <span aria-hidden="true">⚠ </span>
            {S.ALT_ERROR_BODY}
          </p>
          <button
            type="button"
            className="text-label cta--primary"
            onClick={() => window.location.reload()}
          >
            {S.ALT_ERROR_RETRY}
          </button>
          <p className="text-body alt-state-note">{S.ALT_ERROR_STAFF}</p>
        </div>
      </div>
    </GlassSurface>
  );
}
