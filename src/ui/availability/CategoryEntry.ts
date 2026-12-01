// src/ui/availability/CategoryEntry.ts
// Merge gate for the category recovery entry (same discipline as NEARBY_LIVE, §B50-2): the code and
// its tests ship, but the button does not render until the flag is turned on after a device check.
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

export const CATEGORY_RECOVERY_LIVE = false;

export function categoryEntryAvailable(input: {
  state: UiState;
  live?: boolean;
}): boolean {
  const live = input.live ?? CATEGORY_RECOVERY_LIVE;
  if (!live) return false;
  if (input.state.state !== 'empty') return false;
  return input.state.origin !== 'scan';
}
