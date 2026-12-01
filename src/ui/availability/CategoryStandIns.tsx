// src/ui/availability/CategoryStandIns.tsx
// What the category chunk shows before it lands, and if it never does. Kept in their own module so
// they can be rendered directly in tests: a failed dynamic import is the one path the surface cannot
// reach on demand, and it is exactly the path that must never leave a blank page.
//
// Both take the answer card's shape so the swap does not change the page frame, and both focus their
// heading the way the real recovery surface does.
import { useEffect, useRef } from 'react';
import type { Locale } from '../../i18n/locale';
import { strings } from '../../i18n/strings';
import { LiveRegion } from '../a11y/LiveRegion';
import { GlassSurface } from '../components/GlassSurface';

export function CategoryLoading({ locale }: { locale: Locale }) {
  const S = strings(locale);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  return (
    <GlassSurface className="answer-card category-recovery">
      <LiveRegion message={S.CATEGORY_LIST_TITLE} visuallyHidden />
      <h1 className="text-heading" ref={headingRef} tabIndex={-1}>
        {S.CATEGORY_LIST_TITLE}
      </h1>
      <p className="text-body">{S.LOADING_CARD_COPY}</p>
    </GlassSurface>
  );
}

export function CategoryUnavailable({ locale }: { locale: Locale }) {
  const S = strings(locale);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  return (
    <GlassSurface className="answer-card category-recovery">
      <LiveRegion message={S.CATEGORY_LIST_ERROR} visuallyHidden />
      <h1 className="text-heading" ref={headingRef} tabIndex={-1}>
        {S.CATEGORY_LIST_TITLE}
      </h1>
      <p className="text-body error-banner">
        <span aria-hidden="true">⚠ </span>
        {S.CATEGORY_LIST_ERROR}
      </p>
      <button
        type="button"
        className="text-label cta--primary"
        onClick={() => window.location.reload()}
      >
        {S.RETRY_BUTTON}
      </button>
    </GlassSurface>
  );
}
