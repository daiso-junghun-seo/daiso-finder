// src/ui/store.ts
import { create } from 'zustand';
import { initialState, reduce } from '../domain/state-machine';
import type { StoreContext, StoreEvent, UiState } from '../domain/types';
import { type Locale, loadLocale, resolveLocale, saveLocale } from '../i18n/locale';
import { isLocaleLoaded, loadLocaleTable } from '../i18n/strings';
import {
  type CartItem,
  type CartItemRefresh,
  type Carts,
  type StoreCart,
  addToCart,
  loadCarts,
  removeItem,
  saveCarts,
  setItemQty,
  toggleItemChecked,
  transferCart as transferCartInCarts,
} from '../infra/cart';
import {
  loadRecentSearches,
  nextRecentSearches,
  saveRecentSearches,
} from '../infra/recent-searches';
import {
  type RecentView,
  loadRecentViews,
  nextRecentViews,
  saveRecentViews,
} from '../infra/recent-views';
import { loadStoreContext, saveStoreContext } from '../infra/store-context';
import { mergeImportedCart } from './cart-share';
import {
  type Theme,
  applyTheme,
  loadTheme,
  resolveTheme,
  saveTheme,
  stripThemeParam,
} from './theme';

interface AvailabilityStore {
  ui: UiState;
  store: StoreContext | null; // null = first run — the store-selection surface leads (D082)
  sheetOpen: boolean;
  // Scanner visibility is UI-SHELL state, exactly like sheetOpen — not a 7th UiState. The 6 answer
  // states and every availability judgement are untouched by opening a viewfinder.
  scannerOpen: boolean;
  recentSearches: string[];
  // Owner-exception §B47: products with a resolved answer, most-recent-first (max 5).
  recentViews: RecentView[];
  // Owner-exception §B47: per-store shopping-list memos (local-only snapshots, never claims).
  carts: Carts;
  // Cart-sheet visibility is UI-SHELL state like sheetOpen/scannerOpen — not a 7th UiState.
  cartOpen: boolean;
  // Guidance language (ko default). Match tokens (product/store names, prices, floors/zones)
  // never translate (D069) — this only picks which guidance table renders (i18n/strings).
  locale: Locale;
  // Appearance: a concrete theme, or null = follow the operating system. Owner decision
  // 2026-12-06 (B57-26/D091): the shopper may choose, so this is stored; `?theme=` still wins for
  // the load that carries it and is never written back. Owner decision 2026-12-07: with no stored
  // choice the loads starts in neubrutalism, so only an explicit "system" reaches the OS media
  // query (that answer is stored as the value 'system').
  theme: Theme | null;
  dispatch: (event: StoreEvent) => void;
  openSheet: () => void;
  closeSheet: () => void;
  openScanner: () => void;
  closeScanner: () => void;
  selectStore: (store: StoreContext) => void;
  recordSearch: (keyword: string) => void;
  recordView: (view: RecentView) => void;
  addItem: (store: StoreContext, item: CartItem) => void;
  setItemQty: (storeCd: string, id: string, qty: number) => void;
  toggleItemChecked: (storeCd: string, id: string) => void;
  removeItem: (storeCd: string, id: string) => void;
  importCart: (storeCd: string, storeName: string, imported: StoreCart) => void;
  transferCart: (
    fromCd: string,
    toCd: string,
    toName: string,
    refreshes: CartItemRefresh[],
  ) => void;
  openCart: () => void;
  closeCart: () => void;
  setLocale: (locale: Locale) => void;
  // null = "follow the system": drops the stored choice and the URL parameter so later loads
  // agree with what the shopper just saw.
  setTheme: (theme: Theme | null) => void;
}

const persisted = loadStoreContext();
const persistedRecent = loadRecentSearches();
const persistedViews = loadRecentViews();
const persistedCarts = loadCarts();
// ?lang= is read once at boot (a shared link pins its language); the toggle persists after.
const initialLocale =
  typeof window === 'undefined'
    ? ('ko' as Locale)
    : resolveLocale({
        search: window.location.search,
        stored: loadLocale(),
        navigatorLanguage: window.navigator.language,
      });
// Same shape for appearance: the URL wins for this load only, the stored pick after that, and
// "nothing" means the OS decides. main.tsx applies this before the first paint.
const initialTheme =
  typeof window === 'undefined'
    ? null
    : resolveTheme({ search: window.location.search, stored: loadTheme() });

export const useAvailabilityStore = create<AvailabilityStore>((set) => ({
  ui: initialState,
  store: persisted,
  sheetOpen: persisted === null,
  scannerOpen: false,
  recentSearches: persistedRecent,
  recentViews: persistedViews,
  carts: persistedCarts,
  cartOpen: false,
  locale: initialLocale,
  theme: initialTheme,
  dispatch: (event) => set((s) => ({ ui: reduce(s.ui, event) })),
  openSheet: () => set({ sheetOpen: true }),
  closeSheet: () => set({ sheetOpen: false }),
  openScanner: () => set({ scannerOpen: true }),
  closeScanner: () => set({ scannerOpen: false }),
  selectStore: (store) =>
    set((s) => {
      saveStoreContext(store);
      return { store, sheetOpen: false, ui: reduce(s.ui, { type: 'CHANGE_STORE', store }) };
    }),
  recordSearch: (keyword) =>
    set((s) => {
      const next = nextRecentSearches(s.recentSearches, keyword);
      saveRecentSearches(next);
      return { recentSearches: next };
    }),
  recordView: (view) =>
    set((s) => {
      const next = nextRecentViews(s.recentViews, view);
      saveRecentViews(next);
      return { recentViews: next };
    }),
  addItem: (store, item) =>
    set((s) => {
      const next = addToCart(s.carts, store.strCd, store.strNm, item);
      saveCarts(next);
      return { carts: next };
    }),
  setItemQty: (storeCd, id, qty) =>
    set((s) => {
      const next = setItemQty(s.carts, storeCd, id, qty);
      saveCarts(next);
      return { carts: next };
    }),
  toggleItemChecked: (storeCd, id) =>
    set((s) => {
      const next = toggleItemChecked(s.carts, storeCd, id);
      saveCarts(next);
      return { carts: next };
    }),
  removeItem: (storeCd, id) =>
    set((s) => {
      const next = removeItem(s.carts, storeCd, id);
      saveCarts(next);
      return { carts: next };
    }),
  importCart: (storeCd, storeName, imported) =>
    set((s) => {
      const next = mergeImportedCart(s.carts, storeCd, storeName, imported);
      saveCarts(next);
      return { carts: next };
    }),
  transferCart: (fromCd, toCd, toName, refreshes) =>
    set((s) => {
      const next = transferCartInCarts(s.carts, fromCd, toCd, toName, refreshes);
      saveCarts(next);
      return { carts: next };
    }),
  openCart: () => set({ cartOpen: true }),
  closeCart: () => set({ cartOpen: false }),
  // ko/en are always resident, so their switch stays synchronous. The other ten tables are
  // lazy chunks: load first, then commit the locale — never show Japanese under an English
  // table (or vice versa). A failed chunk keeps the current language; the select simply
  // reverts, and the next attempt retries the import.
  setLocale: (locale) => {
    if (isLocaleLoaded(locale)) {
      saveLocale(locale);
      set({ locale });
      return;
    }
    void loadLocaleTable(locale)
      .then(() => {
        saveLocale(locale);
        set({ locale });
      })
      .catch(() => {});
  },
  // Applying and persisting in one action keeps the DOM attribute, the stored value and the URL
  // from drifting apart: a picked theme must survive the reload, and a `?theme=` deep link must
  // not silently overwrite the choice the shopper made in the sheet. `null` is not "no choice" —
  // it is the explicit "follow the system" answer, stored so it survives the neubrutalism default.
  setTheme: (theme) => {
    saveTheme(theme ?? 'system');
    applyTheme(theme);
    if (typeof window !== 'undefined') {
      const { pathname, search, hash } = window.location;
      const next = stripThemeParam(search);
      if (next !== search) {
        window.history.replaceState(null, '', `${pathname}${next}${hash}`);
      }
    }
    set({ theme });
  },
}));
