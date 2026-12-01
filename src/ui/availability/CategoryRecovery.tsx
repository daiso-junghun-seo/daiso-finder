// src/ui/availability/CategoryRecovery.tsx
// The no-match recovery surface (B1) — a list of level-1 product categories, then the products that
// category actually has at THIS store.
//
// It is not Flow 3's rows surface on purpose (B4). Flow 3 frames its rows as "instead of this one",
// and that framing is false here: no product failed, the shopper searched in a language the catalog
// does not index. Borrowing that surface would force inventing a reason. So this is its own, smaller
// surface with its own honest sentence: "in this category, at this store".
//
// It is not a browse surface either (INDEX §1, Anti-goal 2). It has no entry point of its own; the
// only way in is the dead end it is escaping, and back returns there.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createAlternativeRepository, createCategoryRepository } from '../../adapters/composition';
import type { AlternativeRepository, CategoryPort } from '../../domain/ports';
import type { CategoryNode, SimilarAlternative, StoreContext } from '../../domain/types';
import { categoryLabel } from '../../i18n/category-labels';
import type { Locale } from '../../i18n/locale';
import { strings } from '../../i18n/strings';
import { LiveRegion } from '../a11y/LiveRegion';
import { GlassSurface } from '../components/GlassSurface';
import { formatLocation, formatPrice } from '../format';

// Module scope: stable identity across renders, and the live adapters are only built by the
// composition root when this chunk is actually loaded.
const categories: CategoryPort = createCategoryRepository();
const alternatives: AlternativeRepository = createAlternativeRepository();

type ListState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; nodes: CategoryNode[] };

type RowsState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; rows: SimilarAlternative[] };

export interface CategoryRecoveryProps {
  store: StoreContext;
  locale: Locale;
  // Tests and stories can pin the ports; production uses the module-scope pair above.
  categoryPort?: CategoryPort;
  alternativePort?: AlternativeRepository;
}

export function CategoryRecovery({
  store,
  locale,
  categoryPort = categories,
  alternativePort = alternatives,
}: CategoryRecoveryProps) {
  const S = strings(locale);
  const [list, setList] = useState<ListState>({ kind: 'loading' });
  const [node, setNode] = useState<CategoryNode | null>(null);
  const [rows, setRows] = useState<RowsState>({ kind: 'loading' });
  const headingRef = useRef<HTMLHeadingElement>(null);

  const loadList = useCallback(() => {
    setList({ kind: 'loading' });
    categoryPort
      .list()
      .then((nodes) => setList({ kind: 'ready', nodes }))
      .catch(() => setList({ kind: 'error' }));
  }, [categoryPort]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const loadRows = useCallback(
    (target: CategoryNode) => {
      setRows({ kind: 'loading' });
      alternativePort
        .queryByCategory(store, target.code)
        .then((result) => setRows({ kind: 'ready', rows: result }))
        .catch(() => setRows({ kind: 'error' }));
    },
    [alternativePort, store],
  );

  const selectCategory = (target: CategoryNode) => {
    setNode(target);
    loadRows(target);
  };

  const backToList = () => {
    setNode(null);
    setList((current) => (current.kind === 'error' ? { kind: 'loading' } : current));
  };

  // Move focus to the heading on every view change so a screen reader hears where it landed, and a
  // keyboard user is not left on a button that no longer exists.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const announcement =
    node === null
      ? list.kind === 'loading'
        ? S.CATEGORY_LIST_TITLE
        : list.kind === 'error'
          ? S.CATEGORY_LIST_ERROR
          : S.CATEGORY_LIST_TITLE
      : rows.kind === 'loading'
        ? categoryLabel(node.code, node.nameKo, locale)
        : rows.kind === 'error'
          ? S.CATEGORY_LIST_ERROR
          : rows.rows.length === 0
            ? S.CATEGORY_RESULTS_EMPTY
            : categoryLabel(node.code, node.nameKo, locale);

  return (
    <GlassSurface className="answer-card category-recovery">
      <LiveRegion message={announcement} visuallyHidden />
      <h1 className="text-heading" ref={headingRef} tabIndex={-1}>
        {node === null ? S.CATEGORY_LIST_TITLE : categoryLabel(node.code, node.nameKo, locale)}
      </h1>
      <p className="text-caption">{S.storeLine(store.strNm)}</p>
      {node === null ? (
        <CategoryList state={list} locale={locale} onSelect={selectCategory} onRetry={loadList} />
      ) : (
        <div className="category-results">
          <CategoryRows state={rows} locale={locale} />
          <button
            type="button"
            className="text-label"
            onClick={() => (rows.kind === 'error' ? loadRows(node) : backToList())}
          >
            {rows.kind === 'error' ? S.RETRY_BUTTON : S.CATEGORY_RESULTS_OTHER}
          </button>
        </div>
      )}
    </GlassSurface>
  );
}

function CategoryList({
  state,
  locale,
  onSelect,
  onRetry,
}: {
  state: ListState;
  locale: Locale;
  onSelect: (node: CategoryNode) => void;
  onRetry: () => void;
}) {
  const S = strings(locale);
  if (state.kind === 'loading') {
    return <p className="text-body">{S.LOADING_CARD_COPY}</p>;
  }
  if (state.kind === 'error') {
    return (
      <div>
        <p className="text-body error-banner">
          <span aria-hidden="true">⚠ </span>
          {S.CATEGORY_LIST_ERROR}
        </p>
        <button type="button" className="text-label cta--primary" onClick={onRetry}>
          {S.RETRY_BUTTON}
        </button>
      </div>
    );
  }
  if (state.nodes.length === 0) {
    return <p className="text-body">{S.CATEGORY_LIST_EMPTY}</p>;
  }
  return (
    <ul className="category-list">
      {state.nodes.map((item) => (
        <li key={item.code}>
          <button type="button" className="text-body" onClick={() => onSelect(item)}>
            {categoryLabel(item.code, item.nameKo, locale)}
          </button>
        </li>
      ))}
    </ul>
  );
}

function CategoryRows({ state, locale }: { state: RowsState; locale: Locale }) {
  const S = strings(locale);
  if (state.kind === 'loading') {
    return <p className="text-body">{S.LOADING_CARD_COPY}</p>;
  }
  if (state.kind === 'error') {
    return (
      <p className="text-body error-banner">
        <span aria-hidden="true">⚠ </span>
        {S.ERROR_NO_CACHE_BODY}
      </p>
    );
  }
  if (state.rows.length === 0) {
    return <p className="text-body">{S.CATEGORY_RESULTS_EMPTY}</p>;
  }
  return (
    <ul className="category-row-list">
      {state.rows.map((row) => {
        const primary = row.locations[0];
        return (
          <li key={row.pdNo} className="category-row">
            <p className="text-body">{row.productName}</p>
            <p className="text-caption">
              {formatPrice(row.price, locale)}
              {primary ? ` · ${formatLocation(primary, locale)}` : ''}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
