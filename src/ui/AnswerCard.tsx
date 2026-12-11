// src/ui/AnswerCard.tsx
// Renders the answer-card content for every non-default state (Interface §4). AvailabilitySurface renders
// Default separately (no card, no GlassSurface — just the landing headline).
import type { Ref } from 'react';
import type { DataOwnerPolicy } from '../domain/policy';
import type { AvailabilityAnswer, UiState } from '../domain/types';
import type { Locale } from '../i18n/locale';
import { strings } from '../i18n/strings';
import { GlassSurface } from './components/GlassSurface';
import { ProductPhoto } from './components/ProductPhoto';
import { priceLocationLine } from './copy';
import { formatLocation, formatPrice, formatRelativeTime } from './format';

type NonDefaultUiState = Exclude<UiState, { state: 'default' }>;

export function AnswerCard({
  ui,
  policy,
  nowMs,
  locale,
  onRetry,
  onAdd,
  onScan,
  onNavigate,
  navigateButtonRef,
  onSeeAlternatives,
  alternativesButtonRef,
  onFindByCategory,
  categoryButtonRef,
  cardRef,
}: {
  ui: NonDefaultUiState;
  policy: DataOwnerPolicy;
  nowMs: number;
  // Guidance language for every line in this card. Product/store names, prices and
  // image alts stay Korean (D069); floor/zone grammar follows the locale (§B46). Optional with a ko default (same defaulting as ScannerOverlay) so tests
  // and future callers that forget it degrade to the default language, never to nothing —
  // production always passes the store locale explicitly.
  locale?: Locale;
  // Wired ONLY to the four 다시 확인 renders (error/cached, error/noCache, partial/locationMissing,
  // partial/staleCache): re-runs the retained query (B15). All other CTAs stay inert stubs.
  onRetry?: () => void;
  // Owner-exception §B47: adds the priced answer to the per-store shopping list. Rendered as an
  // L3 text action WITHOUT cta--primary — the single-primary rule still holds (B47-1). The surface
  // passes it only for priced answers; priceless kinds (notCarried/franchise) get no button.
  onAdd?: () => void;
  // Wired ONLY to the Empty render (Bible Interface §4: the Empty card carries its own scan CTA).
  // Scan-origin empties reuse it as the scan retry.
  onScan?: () => void;
  // Flow 2 hand-off (Flow 1 Interface §L2 CTA 위치 안내). Passed only for Success + inStock with at
  // least one position — the same condition as Flow 2's entry contract.
  onNavigate?: () => void;
  // Back-from-Flow-2 focus target: the surface hands focus back to this CTA on return.
  navigateButtonRef?: Ref<HTMLButtonElement>;
  // Flow 3 hand-off (D076). Wired only to 대안 보기 (temporarilyOut, discontinued); the other negative
  // CTAs stay inert until their branch can be answered (§B50-2, D5).
  onSeeAlternatives?: () => void;
  // Back-from-Flow-3 focus target: the 대안 보기 CTA that opened the flow.
  alternativesButtonRef?: Ref<HTMLButtonElement>;
  // Category recovery (B1): offered ONLY on the loud non-Korean no-match. The category list is the
  // dead end's exit, not a second way to browse; the surface passes this only when the merge flag is
  // on and the search was typed.
  onFindByCategory?: () => void;
  // Back-from-category focus target: the 카테고리로 찾기 button that opened the surface.
  categoryButtonRef?: Ref<HTMLButtonElement>;
  // Retry-focus target (decision 6): the surface root is focusable (tabIndex -1) so focus never falls
  // to <body> when the retry button unmounts on the Loading swap.
  cardRef?: Ref<HTMLDivElement>;
}) {
  return (
    <GlassSurface className="answer-card" tabIndex={-1} surfaceRef={cardRef}>
      {renderBody(
        ui,
        policy,
        nowMs,
        locale,
        onRetry,
        onAdd,
        onScan,
        onNavigate,
        navigateButtonRef,
        onSeeAlternatives,
        alternativesButtonRef,
        onFindByCategory,
        categoryButtonRef,
      )}
    </GlassSurface>
  );
}

function renderBody(
  ui: NonDefaultUiState,
  policy: DataOwnerPolicy,
  nowMs: number,
  locale: Locale = 'ko',
  onRetry?: () => void,
  onAdd?: () => void,
  onScan?: () => void,
  onNavigate?: () => void,
  navigateButtonRef?: Ref<HTMLButtonElement>,
  onSeeAlternatives?: () => void,
  alternativesButtonRef?: Ref<HTMLButtonElement>,
  onFindByCategory?: () => void,
  categoryButtonRef?: Ref<HTMLButtonElement>,
) {
  // One destructure instead of 20 imports: every bare copy name below resolves through the
  // active locale table, so no call site changes when a string gains a language. Sub-renders
  // take the locale and destructure only what they use (each stays self-contained).
  const { LOADING_CARD_COPY, LOADING_DELAY_LINE, SCAN_BUTTON_LABEL, emptyBody, scanEmptyBody } =
    strings(locale);
  switch (ui.state) {
    case 'loading':
      return (
        <div>
          {/* Skeleton shell (Bible Interface §3: skeleton <100ms, no blank screen). Decorative
              blocks only — aria-hidden, opacity pulse, killed by the global reduce-motion cut. */}
          <div className="skeleton-block skeleton-photo" aria-hidden="true" />
          <div className="skeleton-block skeleton-line" aria-hidden="true" />
          <div className="skeleton-block skeleton-line skeleton-line--short" aria-hidden="true" />
          <p className="text-body">{LOADING_CARD_COPY}</p>
          {ui.slow && <p className="text-caption">{LOADING_DELAY_LINE}</p>}
        </div>
      );
    case 'empty':
      return (
        <div>
          <div className="empty-medallion" aria-hidden="true">
            <svg
              width="26"
              height="26"
              viewBox="0 0 26 26"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M16.5 16.5 23 23" />
            </svg>
          </div>
          <p className="text-body">
            {ui.origin === 'scan' ? scanEmptyBody(ui.query) : emptyBody(ui.query)}
          </p>
          <button type="button" className="text-label cta--primary" onClick={onScan}>
            {SCAN_BUTTON_LABEL}
          </button>
          {/* B1: the only exit from this dead end. Deliberately secondary — the primary action is
              still to try the scan; this is for a shopper whose term the catalog does not index. */}
          {onFindByCategory && (
            <button
              type="button"
              className="text-label"
              ref={categoryButtonRef}
              onClick={onFindByCategory}
            >
              {strings(locale).CATEGORY_ENTRY_BUTTON}
            </button>
          )}
        </div>
      );
    case 'candidates':
      // Unreachable: candidates is a pre-answer state that AvailabilitySurface renders separately
      // (later task) — AnswerCard never receives it. Present only to keep this switch exhaustive.
      return null;
    case 'error':
      return ui.variant === 'cached'
        ? renderErrorCached(ui.answer, ui.freshness.observedAt, nowMs, locale, onRetry, onAdd)
        : renderErrorNoCache(locale, onRetry);
    case 'success':
      return renderSuccess(
        ui.answer,
        policy,
        locale,
        onAdd,
        onNavigate,
        navigateButtonRef,
        onSeeAlternatives,
        alternativesButtonRef,
      );
    case 'partial':
      return renderPartial(ui, nowMs, locale, onRetry, onAdd);
  }
}

function renderErrorCached(
  answer: AvailabilityAnswer,
  observedAt: number,
  nowMs: number,
  locale: Locale,
  onRetry?: () => void,
  onAdd?: () => void,
) {
  const {
    ADD_TO_CART_BUTTON,
    ERROR_CACHED_BANNER,
    RETRY_BUTTON,
    cachedFreshnessCaption,
    extraPositionsLabel,
    factsFor,
  } = strings(locale);
  const relTime = (at: number) => formatRelativeTime(locale, at, nowMs);
  const facts = factsFor(answer);
  const line = priceLocationLine(answer, locale);
  // priceLocationLine requires both price and location together; an inStock answer can be cached with a
  // known price but no location (state-machine.ts only gates Success/Partial on hasLocation, not the
  // FAILURE/cache path), so fall back to price-only rather than silently dropping it.
  const priceOnly =
    !line && answer.kind === 'inStock' ? formatPrice(answer.price, locale) : undefined;
  // Cached facts keep Success's collapsed disclosure for extra positions (P6-4): same markup shape.
  const rest = answer.kind === 'inStock' ? answer.locations.slice(1) : [];
  return (
    <div>
      <p className="text-body error-banner">
        <span aria-hidden="true">⚠ </span>
        {ERROR_CACHED_BANNER}
      </p>
      <ProductPhoto imageUrl={answer.imageUrl} name={answer.productName} />
      <p className="text-heading">{answer.productName}</p>
      <p className="text-display status-pill status-pill--neutral">{facts.status}</p>
      {line && <p className="text-heading">{line}</p>}
      {priceOnly && <p className="text-heading">{priceOnly}</p>}
      {rest.length > 0 && (
        <button type="button" className="text-caption">
          {extraPositionsLabel(rest.length)}
        </button>
      )}
      <p className="text-caption">{cachedFreshnessCaption(relTime(observedAt))}</p>
      {answer.kind === 'franchiseUndeterminable' && (
        // Decision 5: a cached franchise answer keeps its own CTA (inert stub) — the outage frame
        // alone would strand the shopper with a retry that cannot ever determine franchise stock.
        <button type="button" className="text-label">
          {facts.cta}
        </button>
      )}
      <button type="button" className="text-label cta--primary" onClick={onRetry}>
        {RETRY_BUTTON}
      </button>
      {addButton(ADD_TO_CART_BUTTON, onAdd)}
    </div>
  );
}

function renderErrorNoCache(locale: Locale, onRetry?: () => void) {
  const { ERROR_NO_CACHE_BODY, RETRY_BUTTON } = strings(locale);
  return (
    <div>
      <p className="text-body error-banner">
        <span aria-hidden="true">⚠ </span>
        {ERROR_NO_CACHE_BODY}
      </p>
      <button type="button" className="text-label cta--primary" onClick={onRetry}>
        {RETRY_BUTTON}
      </button>
    </div>
  );
}

function renderSuccess(
  answer: AvailabilityAnswer,
  policy: DataOwnerPolicy,
  locale: Locale,
  onAdd?: () => void,
  onNavigate?: () => void,
  navigateButtonRef?: Ref<HTMLButtonElement>,
  onSeeAlternatives?: () => void,
  alternativesButtonRef?: Ref<HTMLButtonElement>,
) {
  const {
    ADD_TO_CART_BUTTON,
    LIVE_FRESHNESS_CAPTION,
    SUCCESS_OUT_CTA,
    extraPositionsLabel,
    factsFor,
    lowQtyCaption,
  } = strings(locale);
  const facts = factsFor(answer);
  if (answer.kind === 'inStock') {
    const [primary, ...rest] = answer.locations;
    const isLowQty = answer.qtyUpperBound <= policy.lowQtyCutoff;
    return (
      <div>
        <ProductPhoto imageUrl={answer.imageUrl} name={answer.productName} />
        <p className="text-heading">{answer.productName}</p>
        <p className="text-display success-status status-pill status-pill--success">
          <span aria-hidden="true">✓ </span>
          {facts.status}
        </p>
        {primary && (
          <p className="text-heading price-line">
            {formatPrice(answer.price, locale)} · {formatLocation(primary, locale)}
          </p>
        )}
        <p className="text-caption">
          {isLowQty ? lowQtyCaption(answer.qtyUpperBound) : LIVE_FRESHNESS_CAPTION}
        </p>
        {/* Flow 2 hand-off restored (2026-11-09): the CTA is wired only when the surface has a
            navigation entry, which is the same inStock + has-location condition as the flow's
            entry contract. No handler → no dead button (§B40). */}
        {onNavigate && (
          <button
            ref={navigateButtonRef}
            type="button"
            className="text-label cta--primary cta--compact"
            onClick={onNavigate}
          >
            {facts.cta}
          </button>
        )}
        {rest.length > 0 && (
          <button type="button" className="text-caption">
            {extraPositionsLabel(rest.length)}
          </button>
        )}
        {/* Owner decision 2026-12-04 (docs/notes/rfc-success-alternatives-cta.md): Flow 3 becomes
            reachable from a yes, as a SECONDARY action. It deliberately is not cta--primary — 위치
            안내 stays the single primary and the card keeps its "one glance, no competition"
            contract. The label is Flow 3's own entry vocabulary (the same text the negative states
            use), so the shopper meets one name for one destination. 2026-12-10: the two tertiary
            actions share one equal-width row (layout.css .answer-actions). */}
        {(onSeeAlternatives || onAdd) && (
          <div className="answer-actions">
            {onSeeAlternatives && (
              <button
                ref={alternativesButtonRef}
                type="button"
                className="text-label"
                onClick={onSeeAlternatives}
              >
                {SUCCESS_OUT_CTA}
              </button>
            )}
            {addButton(ADD_TO_CART_BUTTON, onAdd)}
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      <ProductPhoto imageUrl={answer.imageUrl} name={answer.productName} />
      <p className="text-heading">{answer.productName}</p>
      <p className="text-display status-pill status-pill--neutral">{facts.status}</p>
      {/* Freshness is announced for every success (announcementFor) so it must also be
          visible: without this line the surface LiveRegion was its only visual source,
          which forbids hiding that region (LiveRegion's own rule + UI polish dedup). */}
      <p className="text-caption">{LIVE_FRESHNESS_CAPTION}</p>
      {/* Flow 3 hand-off (D076): 대안 보기 is the state's single next action for temporarilyOut and
          discontinued. The other negative kinds keep their inert stub until their branch exists. */}
      {(answer.kind === 'temporarilyOut' || answer.kind === 'discontinued') && onSeeAlternatives ? (
        <button
          ref={alternativesButtonRef}
          type="button"
          className="text-label cta--primary"
          onClick={onSeeAlternatives}
        >
          {facts.cta}
        </button>
      ) : (
        <button type="button" className="text-label">
          {facts.cta}
        </button>
      )}
      {facts.secondaryCta && (
        <button type="button" className="text-label">
          {facts.secondaryCta}
        </button>
      )}
      {addButton(ADD_TO_CART_BUTTON, onAdd)}
    </div>
  );
}

function renderPartial(
  ui: Extract<NonDefaultUiState, { state: 'partial' }>,
  nowMs: number,
  locale: Locale,
  onRetry?: () => void,
  onAdd?: () => void,
) {
  const {
    ADD_TO_CART_BUTTON,
    PARTIAL_FRANCHISE_BODY,
    PARTIAL_FRANCHISE_CTA,
    PARTIAL_NO_LOCATION_CTA,
    PARTIAL_NO_LOCATION_NOTE,
    PARTIAL_STALE_CACHE_CTA,
    partialLocationMissingConfirmed,
    partialStaleCacheBody,
  } = strings(locale);
  const relTime = (at: number) => formatRelativeTime(locale, at, nowMs);
  const { answer, freshness, trigger } = ui;
  if (trigger === 'franchise') {
    return (
      <div>
        <ProductPhoto imageUrl={answer.imageUrl} name={answer.productName} />
        <p className="text-heading">{answer.productName}</p>
        <p className="text-body">{PARTIAL_FRANCHISE_BODY}</p>
        <button type="button" className="text-label">
          {PARTIAL_FRANCHISE_CTA}
        </button>
      </div>
    );
  }
  if (trigger === 'locationMissing') {
    if (answer.kind !== 'inStock') return null; // unreachable: state machine only routes inStock here
    // Two honestly-separated blocks (Interface §333, I6): the confirmed line in Text Primary (.text-body),
    // the unconfirmed location note in Text Secondary (.text-caption). Separation is carried by the two
    // paragraphs (layout) and their distinct sentences (text) — the color role only reinforces it (F5).
    return (
      <div>
        <ProductPhoto imageUrl={answer.imageUrl} name={answer.productName} />
        <p className="text-heading">{answer.productName}</p>
        <p className="text-body">{partialLocationMissingConfirmed(answer.price)}</p>
        <p className="text-caption">{PARTIAL_NO_LOCATION_NOTE}</p>
        <button type="button" className="text-label cta--primary" onClick={onRetry}>
          {PARTIAL_NO_LOCATION_CTA}
        </button>
        {addButton(ADD_TO_CART_BUTTON, onAdd)}
      </div>
    );
  }
  const relativeTime = freshness ? relTime(freshness.observedAt) : '';
  return (
    <div>
      <ProductPhoto imageUrl={answer.imageUrl} name={answer.productName} />
      <p className="text-heading">{answer.productName}</p>
      <p className="text-body">{partialStaleCacheBody(relativeTime)}</p>
      <button type="button" className="text-label cta--primary" onClick={onRetry}>
        {PARTIAL_STALE_CACHE_CTA}
      </button>
      {addButton(ADD_TO_CART_BUTTON, onAdd)}
    </div>
  );
}

// Owner-exception §B47: the L3 text action for 담기. Deliberately NOT cta--primary —
// the surface's 다시 확인/scan CTA stays the single primary (B47-1).
function addButton(label: string, onAdd?: () => void) {
  if (!onAdd) return null;
  return (
    <button type="button" className="text-label cart-add-button" onClick={onAdd}>
      {label}
    </button>
  );
}
