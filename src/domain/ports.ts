// src/domain/ports.ts
import type {
  AvailabilityAnswer,
  CategoryNode,
  NearbyAlternative,
  ProductCandidate,
  SimilarAlternative,
  StoreContext,
} from './types';

export interface StoreStockRepository {
  query(
    store: StoreContext,
    term: { keyword?: string; pdNo?: string },
    signal?: AbortSignal,
  ): Promise<AvailabilityAnswer>;
}
export interface GeolocationPort {
  getNearbyStores(): Promise<Array<StoreContext & { distanceM: number }>>;
}
export interface RestockSubscriptionPort {
  subscribe(pdNo: string, store: StoreContext): Promise<void>;
}
export interface SearchAliasResolverPort {
  resolve(query: string): string | null;
}

// Store search by name/region for the D082 store-selection sheet. The live daisomall directory
// adapter is deferred behind this seam (open-questions.md B16/A9) — only the mock exists today.
export interface StoreDirectoryPort {
  searchStores(query: string): Promise<StoreContext[]>;
}

// Flow 3 (Alternative Discovery). Two independent queries by contract (Engineering §4): a failure or
// delay in one never blocks the other's slot. Group B is mock-only in production until the nearby data
// questions close (§B50-2) — the port exists so the surface is wired the day the data lands.
export interface AlternativeRepository {
  querySimilar(
    store: StoreContext,
    term: { keyword: string; excludePdNo?: string; relatedPdNo?: string },
    signal?: AbortSignal,
  ): Promise<SimilarAlternative[]>;
  queryNearby(
    store: StoreContext,
    pdNo: string,
    signal?: AbortSignal,
  ): Promise<NearbyAlternative[]>;
  // Category recovery (RFC §3a): rows at this store for a product-category code. Deliberately a
  // separate method, not querySimilar with an empty keyword — the two answer different questions and
  // the surface frames them differently (no product failed on this path).
  queryByCategory(
    store: StoreContext,
    ctgrNo: string,
    signal?: AbortSignal,
  ): Promise<SimilarAlternative[]>;
}

// The level-1 product categories offered from Flow 1's no-match recovery. Codes are opaque vendor
// values; label ownership is a D069 extension (app-owned translations), and nameKo is the original
// Korean name that must never be translated in result text.
export interface CategoryPort {
  list(): Promise<CategoryNode[]>;
}

// Literal product search for the pre-answer candidate list (fallback-first; no AI confidence model).
export interface ProductSearchPort {
  search(keyword: string): Promise<ProductCandidate[]>;
}

// Barcode scan entry (Interface §3, entry path 2). The adapter owns the camera and the decoder; the
// port speaks only outcomes and NEVER throws — every failure must reach the overlay as a variant so the
// flow can end with a concrete next step (Anti-goal 5). Aborting the signal stops the camera.
export type ScanOutcome =
  | { kind: 'decoded'; value: string }
  | { kind: 'permissionDenied' }
  | { kind: 'unsupported' }
  | { kind: 'cancelled' }
  | { kind: 'failed' };

export interface ScanTarget {
  video: HTMLVideoElement;
}

export interface ScannerPort {
  scan(target: ScanTarget, signal: AbortSignal): Promise<ScanOutcome>;
}
