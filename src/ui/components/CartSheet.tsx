// src/ui/components/CartSheet.tsx — owner-exception §B47 slice 2: the per-store shopping list.
// A bottom sheet like the D082 store sheet (same scrim/focus/Escape contract): rows are
// SNAPSHOTS (price · location · our observation time), never today's stock. Today's stock
// comes only from an explicit per-item 다시 확인, which the surface runs and which lands as
// a normal answer behind this sheet (the sheet closes first — background is inert while open).
import { useEffect, useRef, useState } from 'react';
import type { StoreContext } from '../../domain/types';
import type { Locale } from '../../i18n/locale';
import { strings } from '../../i18n/strings';
import type { StoreCart } from '../../infra/cart';
import { cartTotal } from '../../infra/cart';
import type { CartItem } from '../../infra/cart';
import { copyText, nativeShare } from '../../infra/text-share';
import type { CartMatchResult } from '../cart-match';
import { buildShareText, exportCartJson } from '../cart-memo';
import { formatLocation, formatPrice } from '../format';
import { CartMatchPanel } from './CartMatchPanel';
import { GlassSurface } from './GlassSurface';
import { HowItWorks } from './HowItWorks';

// Exported so the lazy wrapper (CartSheetLoader) can type its fallback and stand-in against the
// sheet's own contract rather than a drifting copy of it.
export type CartSheetProps = {
  // The ACTIVE store's cart (null = empty for this store — the note renders, not a blank sheet).
  cart: StoreCart | null;
  otherStoreCount: number;
  locale: Locale;
  onClose: () => void;
  onSetQty: (id: string, qty: number) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onRecheck: (item: CartItem) => void;
  // Parses pasted JSON into this store's list; returns what happened for the status line.
  // crossStore = the memo came from another store, so its floor/zone snapshots were dropped.
  onImportJson: (text: string) => { ok: boolean; count: number; crossStore: boolean };
  // §B52: explicit tap from the stock-match panel. The surface moves the list, closes the sheet,
  // and switches store; absent in unit tests that only exercise the memo.
  onShopAt?: (store: StoreContext, result: CartMatchResult) => void;
};

export function CartSheet({
  cart,
  otherStoreCount,
  locale,
  onClose,
  onSetQty,
  onToggle,
  onRemove,
  onRecheck,
  onImportJson,
  onShopAt,
}: CartSheetProps) {
  const S = strings(locale);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Sheet-local transfer state: the sheet unmounts on close, so feedback resets with it —
  // no timers, no stale notes on reopen.
  const [importText, setImportText] = useState('');
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [fallback, setFallback] = useState<{ text: string; label: string } | null>(null);
  const announce = (text: string) => setNote((n) => ({ id: (n?.id ?? 0) + 1, text }));

  // Modal dialogs must receive focus on open (Interface §6) — the sheet pattern: 닫기 takes it.
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // Escape dismisses like 닫기 (the store-sheet contract, IME-safe).
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const total = cart ? cartTotal(cart) : 0;

  // Transfer paths (§B47 slice 3): OS sheet first, clipboard second, hand-select last.
  // A cancel is the user's decision — no clipboard side effect. Only an actual failure
  // (or a missing API) falls back to copy, so dismissal is never mistaken for "shared".
  const share = async () => {
    if (!cart) return;
    const text = buildShareText(cart, locale);
    const outcome = await nativeShare(text);
    if (outcome === 'shared' || outcome === 'cancelled') return;
    if (await copyText(text)) announce(S.CART_COPIED);
    else setFallback({ text, label: S.CART_SHARE_TEXT_LABEL });
  };

  const exportJson = async () => {
    if (!cart) return;
    const text = exportCartJson(cart);
    if (await copyText(text)) announce(S.CART_COPIED);
    else setFallback({ text, label: S.CART_EXPORT_TEXT_LABEL });
  };

  const submitImport = () => {
    const result = onImportJson(importText);
    if (result.ok) {
      setImportText('');
      announce(
        result.crossStore
          ? S.cartImportCrossStoreLabel(result.count)
          : S.cartImportDoneLabel(result.count),
      );
    } else {
      announce(S.CART_IMPORT_FAILED);
    }
  };

  return (
    <GlassSurface className="cart-sheet">
      <section role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="store-selection-sheet__header">
          <h2 id="cart-title" className="text-heading">
            {S.CART_TITLE}
            {cart ? ` · ${cart.storeName}` : ''}
          </h2>
          <button ref={closeRef} type="button" className="text-label" onClick={onClose}>
            {S.CART_CLOSE}
          </button>
        </div>
        {/* The header above stays put; this body is the sheet's only scroll area (owner
            decision 2026-12-08). The item rows keep their natural height instead of being
            squeezed by a second inner scroller — at 320×568 the old nesting left the list
            9px tall, so the products were unreachable. The two captions moved to the foot of
            the body (owner decision, same day): on a short phone they cost 78–90px above the
            list, and the rows are what the shopper opened the sheet for. The words are
            unchanged — only the position. */}
        <div className="cart-sheet__body">
          {!cart || cart.items.length === 0 ? (
            <>
              <p className="text-body">{S.CART_EMPTY_NOTE}</p>
              <HowItWorks locale={locale} />
            </>
          ) : (
            <>
              <ul className="cart-sheet__list">
                {cart.items.map((item) => (
                  <li key={item.id} className="cart-sheet__row">
                    <label className="cart-sheet__check">
                      <input
                        type="checkbox"
                        aria-label={S.cartCheckLabel(item.name)}
                        checked={item.checked}
                        onChange={() => onToggle(item.id)}
                      />
                    </label>
                    <div className="cart-sheet__facts">
                      <p className="text-body">{item.name}</p>
                      <p className="text-caption">
                        {formatPrice(item.price, locale)}
                        {item.location && ` · ${formatLocation(item.location, locale)}`}
                      </p>
                      <div className="cart-sheet__qty">
                        <button
                          type="button"
                          className="text-label"
                          aria-label={S.CART_QTY_DECREASE}
                          onClick={() => onSetQty(item.id, item.qty - 1)}
                        >
                          −
                        </button>
                        <span className="text-body" aria-live="polite">
                          {S.cartQtyText(item.qty)}
                        </span>
                        <button
                          type="button"
                          className="text-label"
                          aria-label={S.CART_QTY_INCREASE}
                          onClick={() => onSetQty(item.id, item.qty + 1)}
                        >
                          ＋
                        </button>
                      </div>
                    </div>
                    <div className="cart-sheet__row-actions">
                      <button type="button" className="text-label" onClick={() => onRecheck(item)}>
                        {S.RETRY_BUTTON}
                      </button>
                      <button
                        type="button"
                        className="text-label"
                        onClick={() => onRemove(item.id)}
                      >
                        {S.CART_REMOVE_BUTTON}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="text-heading">{S.cartTotalLabel(total)}</p>
              <CartMatchPanel
                store={{ strCd: cart.storeCd, strNm: cart.storeName }}
                items={cart.items}
                locale={locale}
                {...(onShopAt ? { onShopAt } : {})}
              />
            </>
          )}
          {/* Import is NOT gated on a non-empty list: the common transfer case is exactly a fresh
            store whose list is empty (the memo comes from the other store). Share/Export need rows. */}
          <div className="cart-sheet__share">
            {cart && cart.items.length > 0 && (
              <>
                <button type="button" className="text-label" onClick={share}>
                  {S.CART_SHARE_BUTTON}
                </button>
                <button type="button" className="text-label" onClick={exportJson}>
                  {S.CART_EXPORT_BUTTON}
                </button>
              </>
            )}
            <details className="cart-sheet__import">
              <summary>{S.CART_IMPORT_BUTTON}</summary>
              <textarea
                aria-label={S.CART_IMPORT_LABEL}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={3}
              />
              <button type="button" className="text-label" onClick={submitImport}>
                {S.CART_IMPORT_CONFIRM}
              </button>
            </details>
          </div>
          {fallback !== null && (
            <>
              <p className="text-caption">{S.CART_COPY_FAILED}</p>
              <textarea
                readOnly
                aria-label={fallback.label}
                value={fallback.text}
                rows={6}
                onFocus={(e) => e.target.select()}
              />
            </>
          )}
          {otherStoreCount > 0 && (
            <p className="text-caption">{S.cartOtherStoresLabel(otherStoreCount)}</p>
          )}
          {/* Footnotes, at the foot (owner decision 2026-12-08): what this list is, and that
              the price/location are our observation. Same strings as before, new position. */}
          <p className="text-caption">{S.CART_PURPOSE}</p>
          <p className="text-caption">{S.CART_SNAPSHOT_NOTE}</p>
        </div>
        {/* Status line outside the scroller: an import/share result must be readable the moment
            it appears, even when the body is scrolled to the top of a long list. */}
        {note && (
          <p role="status" className="text-caption cart-sheet__status" key={note.id}>
            {note.text}
          </p>
        )}
      </section>
    </GlassSurface>
  );
}
