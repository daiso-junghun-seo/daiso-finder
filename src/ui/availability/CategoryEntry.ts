// src/ui/availability/CategoryEntry.ts
// Merge gate for the category recovery entry (same discipline as NEARBY_LIVE, §B50-2): the code and
// its tests can ship dark, and the button only renders when the flag is on.
//
// Where it is allowed is a Bible decision, not a UI preference (B1): Flow 1's "nothing matched"
// screen only. It is NOT a browse surface — no home-screen list, no pre-search content, nothing on
// Flow 3 (INDEX §1 "not browsing, confirming"; Anti-goal 2). The empty state is the only dead end in
// the product, and this is its exit.
//
// A scanned code that resolves to nothing is excluded too: the shopper is holding a specific product,
// so "which shelf category?" is a different question than the one they asked. The Korean-vs-foreign
// mismatch that motivated this entry only happens on typed searches.
import type { UiState } from '../../domain/types';

// ON since 2026-12-02 (owner: "둘 다" — flip it in the same deploy as the dark O1 build). The flip was
// made without a real-device pass; if the surface misbehaves in a store, set this back to false — one
// line, no other code depends on it. The prior dark-ship record is §B57-13.
export const CATEGORY_RECOVERY_LIVE = true;

export function categoryEntryAvailable(input: {
  state: UiState;
  live?: boolean;
}): boolean {
  const live = input.live ?? CATEGORY_RECOVERY_LIVE;
  if (!live) return false;
  if (input.state.state !== 'empty') return false;
  return input.state.origin !== 'scan';
}
