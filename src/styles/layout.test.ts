import css from './layout.css?raw';

// display:none and visibility:hidden both remove the node from the accessibility tree, which would
// silence the very announcement this class exists to preserve. Clip-based hiding does not.
test('the visually-hidden utility hides without leaving the accessibility tree', () => {
  const rule = css.slice(css.indexOf('.visually-hidden'));
  expect(rule).toContain('clip-path');
  expect(rule.slice(0, rule.indexOf('}'))).not.toContain('display: none');
  expect(rule.slice(0, rule.indexOf('}'))).not.toContain('visibility: hidden');
});

// The aim guide's shape decisions (2026-07-28-scan-aim-guide-design.md §2, §6) live entirely in CSS, so
// without these a future edit reintroducing a closed border, a background fill or a z-index would go
// completely uncaught. These assertions check the stylesheet's TEXT only — they cannot prove rendered
// appearance, because Vitest stubs plain CSS imports (`vite.config.ts` limits the CSS pipeline to
// `css: { include: [/\.css\?raw$/] }`), so jsdom never applies this file. The rendered geometry is
// measured instead by the phone-viewport bounding-box test in test/e2e/interactive.spec.ts.
function ruleFor(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf('}', start));
}

// ruleFor stops at the first `}`, which is right for a flat rule and WRONG for anything containing a
// nested block: an `@keyframes` or `@media` body would come back truncated at its first inner brace,
// and every assertion against the truncated text would then be about the wrong thing. This counts
// braces instead, so the whole at-rule body is returned.
function blockFor(header: string): string {
  const start = css.indexOf(header);
  expect(start).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(start, i + 1);
    }
  }
  throw new Error(`unterminated block: ${header}`);
}

test('.scanner-overlay__aim declares no background and no border of its own — corners are drawn by its child spans', () => {
  const rule = ruleFor('.scanner-overlay__aim');
  expect(rule).not.toContain('background');
  expect(rule).not.toContain('border');
});

// The prohibitions above are satisfied by an EMPTY rule, and an empty rule draws nothing. These pin the
// square the records claim (§B30-10: corner brackets at 60% of the short side): sized from the height,
// which is the short side of a landscape preview, never from the width — a percentage width resolves
// against the containing block's WIDTH and so cannot bound the square inside a landscape picture.
test('.scanner-overlay__aim is a square sized from the preview height, per §B30-10', () => {
  const rule = ruleFor('.scanner-overlay__aim');
  expect(rule).toContain('height: 60%');
  expect(rule).toContain('aspect-ratio: 1');
  expect(rule).toMatch(/\bwidth:\s*auto/);
});

// The reduced-motion fallback ("fully opaque static brackets", §4.2 of the design) depends on this rule
// declaring no opacity of its own: with the animation killed by tokens.css's global rule, there is no
// opacity declaration left to apply, so the initial value (1, fully opaque) wins. layout.css asserts this
// in a comment, but nothing checked it before this test — someone adding `opacity: 0.32` to this base
// rule would permanently dim the brackets for motion-sensitive shoppers with the suite green.
test('.scanner-overlay__aim declares no opacity of its own — the reduced-motion fallback depends on it', () => {
  const rule = ruleFor('.scanner-overlay__aim');
  expect(rule).not.toContain('opacity');
});

test('each aim-guide corner span draws a solid border and zeroes exactly two sides, making a bracket rather than a closed box', () => {
  // Without the positive half, deleting the border declaration takes the brackets off the screen while
  // every "no closed box" assertion below still passes.
  expect(ruleFor('.scanner-overlay__aim span')).toMatch(/border:\s*\d+px\s+solid/);
  for (let n = 1; n <= 4; n += 1) {
    const rule = ruleFor(`.scanner-overlay__aim span:nth-child(${n})`);
    const zeroedSides = rule.match(/border-(top|right|bottom|left):\s*0;/g) ?? [];
    expect(zeroedSides).toHaveLength(2);
  }
});

// The codebase still stacks by DOM order EXCEPT for one measured exception: the answer card is
// glass (backdrop-filter + transform → stacking context) and painted over the earlier-in-DOM sticky
// store bar while scrolling. The bar needs z-index 1, but that must stay scoped: .surface-content's
// isolation is what keeps it from climbing over the scrim and sheets. Pinning the count, the owner,
// and the isolation guard makes a second rogue z-index or a deleted isolation fail here.
test('exactly one z-index exists: the sticky store bar, scoped by .surface-content isolation', () => {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const declarations = withoutComments.match(/z-index\s*:/g) ?? [];
  expect(declarations).toHaveLength(1);
  expect(ruleFor('.store-context-surface')).toMatch(/z-index:\s*1;/);
  expect(ruleFor('.surface-content')).toMatch(/isolation:\s*isolate;/);
});

// A POSITIVE assertion, deliberately. This file already learned once that a CSS guard made only of
// prohibitions passes with the declaration deleted — an empty rule violates nothing and draws nothing.
test('.scanner-overlay__aim--live actually declares the breathing animation', () => {
  expect(ruleFor('.scanner-overlay__aim--live')).toMatch(/animation:\s*aim-breathe/);
});

// `infinite` is load-bearing on its own: without it the brackets breathe once and stop, which is the
// exact "looks stopped" symptom this branch exists to remove — and the assertion above only checks that
// the shorthand names `aim-breathe`, so it would still pass with `infinite` dropped.
test('.scanner-overlay__aim--live animates infinitely, not once', () => {
  expect(ruleFor('.scanner-overlay__aim--live')).toMatch(
    /animation:\s*aim-breathe[^;]*\binfinite\b/,
  );
});

// THE GPU-COMPOSITE CONSTRAINT, pinned. The decode loop runs its own requestAnimationFrame at 96.7%
// main-thread occupancy (§B30-20 ⑥), so a keyframe that animated a layout or paint property would
// compete with the very work this motion advertises — and it would do so invisibly, since nothing about
// the rendered result is observable from a unit test.
test('@keyframes aim-breathe animates transform and opacity only', () => {
  const block = blockFor('@keyframes aim-breathe');
  // Anchored to line-start (the `m` flag), so this assumes one declaration per line. It is the Biome CSS
  // formatter — not this test — that actually holds that assumption for this file: a same-line injection
  // (`color: red; height: 61%;`) is caught by `biome check .`, not here (verified: Biome 1.9.4 splits it
  // onto two lines).
  const declared = [...block.matchAll(/^\s*([a-z-]+):/gm)].map((m) => m[1]);
  expect(declared.length).toBeGreaterThan(0);
  expect(new Set(declared)).toEqual(new Set(['transform', 'opacity']));
});

// layout.css comments that `translate(-50%, -50%)` is repeated in BOTH stops "deliberately" — which is
// exactly the wording that invites a future tidy-up to fold it into one shared declaration. Deleting it
// from the 50% stop passes both guards above (the property whitelist still sees `transform`, and nothing
// here checked the centring translate specifically), while the real consequence is severe and visible:
// transform is a single property, so without the translate the centring offset is gone and the brackets
// jump off-centre by half their own size every cycle.
test('translate(-50%, -50%) appears exactly twice inside @keyframes aim-breathe — once per stop', () => {
  const block = blockFor('@keyframes aim-breathe');
  const matches = block.match(/translate\(-50%, -50%\)/g) ?? [];
  expect(matches).toHaveLength(2);
});

// The whitelist above proves only which PROPERTY NAMES appear, never that their VALUES move: a future
// edit could flatten the 50% stop to the same transform and opacity as 0%,100% — a fully static
// "animation" — and that test would still pass. Checked on BOTH properties, not just one, because a
// guard that compared only `transform` would still pass a flattened `opacity`, and vice versa.
test('@keyframes aim-breathe changes value at the 50% stop, not just repeats the same declarations', () => {
  const block = blockFor('@keyframes aim-breathe');
  // Anchored to line-start so this finds the "50% {" stop selector, not the "-50%" inside
  // `translate(-50%, -50%)`, which appears in every stop's transform value.
  const midStart = block.search(/^\s*50%\s*\{/m);
  expect(midStart).toBeGreaterThan(-1);
  const restStop = block.slice(0, midStart);
  const midStop = block.slice(midStart);
  const declaredValue = (text: string, property: string) =>
    text.match(new RegExp(`${property}:\\s*([^;]+);`))?.[1];
  // Both sides must be PRESENT before they are compared: `.not.toBe` alone is satisfied just as well by
  // `undefined !== 'some value'` as by two genuinely different declared values, so a DELETED declaration
  // (declaredValue returns undefined) would trivially pass the comparison below and this test would say
  // nothing about it.
  const assertChanges = (property: string) => {
    const midValue = declaredValue(midStop, property);
    const restValue = declaredValue(restStop, property);
    expect(midValue).toBeDefined();
    expect(restValue).toBeDefined();
    expect(midValue).not.toBe(restValue);
  };
  assertChanges('transform');
  assertChanges('opacity');
});

// Usability floor (2026-10-11-ui-floor-pass-design.md §2–§3) — positive assertions only.
// A prohibition-only guard passes with the declaration deleted, so each rule below pins a
// VALUE the shopper depends on, not just the absence of something worse.
test('.search-bar lays its input and scan button out in one flex row', () => {
  const rule = ruleFor('.search-bar');
  expect(rule).toMatch(/display:\s*flex/);
  expect(ruleFor('.search-bar input')).toMatch(/flex:\s*1\s+1\s+auto/);
});

test('.recent-searches and .candidate-list drop UA bullets', () => {
  for (const list of ['.recent-searches ul', '.candidate-list ul']) {
    expect(ruleFor(list)).toMatch(/list-style:\s*none/);
  }
  // Candidate rows breathe at 12px (feed rhythm — the 8px Interface minimum, not exactly 8);
  // recent chips scroll in one row whose gap owns both axes.
  expect(ruleFor('.candidate-list li + li')).toMatch(/margin-top:\s*12px/);
  expect(ruleFor('.recent-searches li + li')).toMatch(/margin-top:\s*0/);
});

test('.candidate-list rows are one flex line: photo, name takes the row, price hugs right', () => {
  expect(ruleFor('.candidate-list button')).toMatch(/display:\s*flex/);
  expect(ruleFor('.candidate-list button > span:first-of-type')).toMatch(/flex:\s*1\s+1\s+auto/);
});

test('.candidate-list photo is a fixed box that never crops the product', () => {
  const rule = ruleFor('.candidate-list .product-photo');
  expect(rule).toMatch(/width:\s*80px/);
  expect(rule).toMatch(/height:\s*80px/);
  // contain, never cover: cropping would hide shelf-matchable detail (design §2).
  expect(rule).toMatch(/object-fit:\s*contain/);
});

test('.answer-card keeps text off the glass edge and photos inside the card', () => {
  expect(ruleFor('.answer-card')).toMatch(/padding:\s*20px/);
  expect(ruleFor('.answer-card')).toMatch(/inset 0 1px 0/);
  const photo = ruleFor('.answer-card .product-photo');
  expect(photo).toMatch(/max-width:\s*100%/);
  // Above-the-fold: the photo yields to short viewports; 260 stays the ceiling.
  expect(photo).toMatch(/max-height:\s*clamp\(120px,\s*30vh,\s*260px\)/);
  // A deterministic box, independent of the vendor bitmap's intrinsic size.
  expect(photo).toMatch(/width:\s*100%/);
  expect(photo).toMatch(/border-radius:\s*var\(--radius-md\)/);
  expect(photo).toMatch(/object-fit:\s*contain/);
});

// P4 (2026-12-10 redesign): a neutral slot under every answer photo, and a dimmed bitmap in dark so
// a vendor's white background does not glow on the night ground.
test('answer photos get a neutral slot and are dimmed in dark', () => {
  expect(ruleFor('.answer-card .product-photo')).toMatch(/background:\s*var\(--tint-neutral\)/);
  expect(css).toMatch(
    /:root\[data-theme="dark"\] \.answer-card \.product-photo \{[^}]*filter:\s*brightness\(0\.88\)/,
  );
  expect(css).toMatch(
    /@media \(prefers-color-scheme: dark\) \{[\s\S]*?:root:not\(\[data-theme\]\) \.answer-card \.product-photo \{[^}]*filter:\s*brightness\(0\.88\)/,
  );
});

// UI polish (2026-10-12-ui-polish-design.md §2–§3) — positive assertions only.
test('buttons and inputs share the flat control system (no UA grey)', () => {
  // Shared paint lives on the `button, input` pair rule — ruleFor('input') lands there
  // first, while a bare ruleFor('button') would land inside `.answer-card button + button`.
  expect(ruleFor('input')).toMatch(/border-radius:\s*var\(--radius-md\)/);
  expect(ruleFor('input')).toMatch(/border:\s*1px solid/);
  expect(ruleFor('input')).toMatch(/font:\s*inherit/);
  // Buttons widen the shared side padding in their own rule.
  expect(ruleFor('button')).toMatch(/padding:\s*10px 16px/);
});

test('.scan-button--primary is the single filled button, on action tokens', () => {
  const rule = ruleFor('.scan-button--primary');
  expect(rule).toMatch(/background:\s*var\(--action-bg\)/);
  expect(rule).toMatch(/color:\s*var\(--action-fg\)/);
});

test(':focus-visible carries the accent ring (keyboard shoppers)', () => {
  const cssText = css.replace(/\/\*[\s\S]*?\*\//g, '');
  expect(cssText).toMatch(/button:focus-visible/);
  expect(cssText).toContain('outline-offset: 2px');
});

test('.surface-content has a vertical beat and a large-title entry', () => {
  expect(ruleFor('.surface-content')).toMatch(/gap:\s*var\(--space-md\)/);
  expect(ruleFor('main h1')).toMatch(/font-size:\s*1\.75rem/);
});

test('the store line is one row: a store chip and separate icon entries', () => {
  const line = ruleFor('.store-context-line');
  expect(line).toMatch(/display:\s*flex/);
  expect(line).toMatch(/align-items:\s*center/);
  // The 2026-11-24 two-tier stack is gone (owner decision 2026-12-07): no column direction.
  expect(line).not.toMatch(/flex-direction:\s*column/);
  // The name is the chip, so it is a pill rather than an underlined text link.
  const chip = ruleFor('.store-context-line .store-context-store');
  expect(chip).toMatch(/border-radius:\s*var\(--radius-pill\)/);
  expect(chip).toMatch(/text-decoration:\s*none/);
  // Appearance, language and install are 44px square icon buttons (owner decision 2026-12-07).
  const icon = ruleFor('.store-context-line .icon-button');
  expect(icon).toMatch(/inline-size:\s*44px/);
  expect(icon).toMatch(/block-size:\s*44px/);
  // Owner report 2026-12-08: the row hugged the screen edges. It now owns an inline gutter, and the
  // top padding adds the safe-area inset under viewport-fit=cover; the vertical inset is unchanged
  // when env() is 0, so the header height stays 66px.
  expect(line).toMatch(/padding:\s*calc\(var\(--space-sm\) \+ env\(safe-area-inset-top\)\)/);
});

test('the locale select keeps a fixed 44px pill (no CLS on language switch)', () => {
  expect(ruleFor('.locale-select')).toMatch(/inline-size:\s*8\.5rem/);
  expect(ruleFor('.locale-select')).toMatch(/min-block-size:\s*44px/);
  expect(ruleFor('.locale-select')).toMatch(/border-radius:\s*var\(--radius-pill\)/);
  expect(ruleFor('.locale-select')).toMatch(/text-overflow:\s*ellipsis/);
});

test('the onboarding walkthrough reserves fixed row heights (no CLS on language switch)', () => {
  expect(ruleFor('.how-it-works__steps')).toMatch(/min-block-size:\s*196px/);
  expect(ruleFor('.how-it-works__step')).toMatch(/min-block-size:\s*60px/);
  const index = ruleFor('.how-it-works__index');
  expect(index).toMatch(/inline-size:\s*28px/);
  expect(index).toMatch(/block-size:\s*28px/);
  expect(index).toMatch(/border-radius:\s*50%/);
});

test('.candidate-list rows read as cards with a weighted name', () => {
  expect(ruleFor('.candidate-list button')).toMatch(/border-radius:\s*var\(--radius-lg\)/);
  expect(ruleFor('.candidate-list button > span:first-of-type')).toMatch(/font-weight:\s*600/);
});

// UI_Improvement_Plan P1 (fewer borders): shadow carries elevation on cards + rows.
test('the answer card drops the glass border (doubled class beats import order)', () => {
  expect(ruleFor('.glass-surface.answer-card')).toMatch(/border-width:\s*0/);
});

test('candidate rows drop their border (shadow carries elevation)', () => {
  expect(ruleFor('.candidate-list button')).toMatch(/border-width:\s*0/);
});

test('.store-selection-sheet has a rounded top and full-width row buttons', () => {
  expect(ruleFor('.store-selection-sheet')).toMatch(/border-radius:\s*var\(--radius-lg\)/);
  expect(ruleFor('.store-selection-sheet__results button')).toMatch(/width:\s*100%/);
});

// Redesign (2026-10-12-ui-redesign-design.md §2–§3) — positive assertions only.
test('.cta--primary is the full-width wired action on action tokens', () => {
  const rule = ruleFor('.cta--primary');
  expect(rule).toMatch(/width:\s*100%/);
  expect(rule).toMatch(/background:\s*var\(--action-bg\)/);
  expect(rule).toMatch(/color:\s*var\(--action-fg\)/);
});

// 2026-12-05 owner layout feedback: the success card already prints price · floor/zone, so its
// primary sits at content width next to the secondary text actions. The single fill and the
// 44pt tap floor survive; the full-width bar stays for the one-CTA states.
test('.cta--primary.cta--compact is content-width but keeps the 44pt floor', () => {
  const rule = ruleFor('.cta--primary.cta--compact');
  expect(rule).toMatch(/width:\s*auto/);
  expect(rule).toMatch(/min-height:\s*44px/);
  expect(rule).not.toMatch(/background/);
});

test('.skeleton-block is a decorative pulse: opacity only, aria-hidden in markup', () => {
  const rule = ruleFor('.skeleton-block');
  expect(rule).toMatch(/animation:\s*skeleton-pulse/);
  expect(blockFor('@keyframes skeleton-pulse')).toMatch(/opacity/);
  const declared = [...blockFor('@keyframes skeleton-pulse').matchAll(/^\s*([a-z-]+):/gm)].map(
    (m) => m[1],
  );
  expect(new Set(declared)).toEqual(new Set(['opacity']));
});

test('.answer-card enters on opacity + rise only (Bible §3 150–300ms)', () => {
  expect(ruleFor('.answer-card')).toMatch(/animation:\s*card-enter 220ms ease-out/);
  const declared = [...blockFor('@keyframes card-enter').matchAll(/^\s*([a-z-]+):/gm)].map(
    (m) => m[1],
  );
  expect(new Set(declared)).toEqual(new Set(['opacity', 'transform']));
});

test('recent searches scroll as a snap row (stories-style, keyboard-discoverable)', () => {
  // Superseded by the snap-row test below (feed pass): kept for the pill assertion,
  // which both layouts share.
  expect(ruleFor('.recent-searches button')).toMatch(/border-radius:\s*var\(--radius-pill\)/);
});

test('.sheet-grabber is a centred affordance bar', () => {
  const rule = ruleFor('.sheet-grabber');
  expect(rule).toMatch(/width:\s*40px/);
  expect(rule).toMatch(/margin:\s*0 auto/);
});

// iOS pass (2026-10-13-ui-ios-design.md §1) — positive assertions only.
test('hero type rides the rounded display stack (graceful elsewhere)', () => {
  expect(ruleFor('.price-line')).toMatch(/font-family:\s*var\(--font-display\)/);
});

test('the search field carries its magnifier inside the input (label unchanged)', () => {
  expect(ruleFor('.search-field')).toMatch(/display:\s*flex/);
  expect(ruleFor('.search-field input')).toMatch(/padding-left:\s*36px/);
});

test('the dock carries a specular top edge (D083 permission, decorative)', () => {
  expect(ruleFor('.search-bar-surface')).toMatch(/inset 0 1px 0/);
});

// Owner report 2026-12-08: at 8px from the bottom the dock was clipped by the rounded display
// corners on an iPhone. The dock keeps a 16px bottom gap and a 4px extra side inset instead, and
// pays for the height out of its own vertical padding so the dock top does not move. Under
// viewport-fit=cover the bottom safe-area inset joins that gap (bottom + margin), not the padding,
// so the dock floats above the home indicator.
test('the dock keeps clear of the rounded display corners', () => {
  const dock = ruleFor('.search-bar-surface');
  expect(dock).toMatch(/bottom:\s*calc\(var\(--space-lg\) \+ env\(safe-area-inset-bottom\)\)/);
  expect(dock).toMatch(
    /margin-bottom:\s*calc\(var\(--space-lg\) \+ env\(safe-area-inset-bottom\)\)/,
  );
  expect(dock).toMatch(/margin-inline:\s*var\(--space-xs\)/);
  expect(dock).toMatch(/padding:\s*var\(--space-xs\) var\(--space-sm\)/);
});

// `viewport-fit=cover` is what makes env(safe-area-inset-*) non-zero on a notched phone; without it
// the header/dock insets would all resolve to 0. The e2e dock test asserts the meta tag as well.
test('the page opts into the safe-area insets', () => {
  // `main` appears twice (frame, then gutter); the gutter rule is the one that carries the insets.
  const gutter = css.slice(css.indexOf('padding: 0 calc(var(--space-lg)'));
  expect(gutter.slice(0, 160)).toMatch(/env\(safe-area-inset-right\)/);
  expect(gutter.slice(0, 160)).toMatch(/env\(safe-area-inset-left\)/);
  // Bottom sheets paint to the screen edge but keep their content above the home indicator.
  expect(ruleFor('.store-selection-sheet')).toMatch(
    /padding-bottom:\s*env\(safe-area-inset-bottom\)/,
  );
  expect(ruleFor('.cart-sheet')).toMatch(/padding-bottom:\s*env\(safe-area-inset-bottom\)/);
});

test('the entry headline reads large-title (weight count unchanged)', () => {
  const rule = ruleFor('main h1');
  expect(rule).toMatch(/font-size:\s*1\.75rem/);
  // Apple's Title 1 ratio is 28/34; the inherited 1.5 rendered 28/42 (measured 2026-12-10).
  expect(rule).toMatch(/line-height:\s*1\.21/);
  expect(rule).toMatch(/font-weight:\s*700/);
  expect(rule).toMatch(/letter-spacing:\s*-0\.02em/);
  expect(rule).toMatch(/margin:\s*var\(--space-2xl\) 0 var\(--space-md\)/);
});

// 2026-12-10 redesign (P10): the hero is a leading rule, not a tinted pill — at Display size the
// box read as a second control. The tone survives on the rule colour; icon + text are untouched.
test('the status hero is a tone rule, not a filled pill', () => {
  expect(ruleFor('.status-pill')).toMatch(/border-inline-start:\s*3px solid/);
  expect(ruleFor('.status-pill')).not.toMatch(/background:/);
  expect(ruleFor('.status-pill')).toMatch(/border-radius:\s*0/);
  expect(ruleFor('.status-pill--success')).toMatch(
    /border-inline-start-color:\s*var\(--color-success\)/,
  );
  expect(ruleFor('.status-pill--neutral')).toMatch(
    /border-inline-start-color:\s*var\(--text-secondary\)/,
  );
});

test('.error-banner carries its tint (icon + sentence discipline unchanged)', () => {
  expect(ruleFor('.error-banner')).toMatch(/background:\s*var\(--tint-error\)/);
});

test('.price-line hero-emphasises within the Heading role', () => {
  const rule = ruleFor('.price-line');
  expect(rule).toMatch(/font-size:\s*1\.75rem/);
  expect(rule).toMatch(/font-weight:\s*700/);
  expect(rule).toMatch(/font-variant-numeric:\s*tabular-nums/);
});

test('candidate prices align down the feed (tabular numerals)', () => {
  expect(ruleFor('.candidate-list button > span:last-of-type')).toMatch(/tabular-nums/);
});

test('recent searches scroll as a snap row (stories-style, keyboard-discoverable)', () => {
  expect(ruleFor('.recent-searches ul')).toMatch(/flex-wrap:\s*nowrap/);
  expect(ruleFor('.recent-searches ul')).toMatch(/scroll-snap-type:\s*x/);
  expect(ruleFor('.recent-searches ul')).toMatch(/scrollbar-width:\s*thin/);
});

test('.scan-button--primary keeps the icon aligned with its label', () => {
  const rule = ruleFor('.scan-button--primary');
  expect(rule).toMatch(/display:\s*inline-flex/);
  expect(rule).toMatch(/align-items:\s*center/);
  expect(rule).toMatch(/font-family:\s*var\(--font-display\)/);
});

test('.empty-medallion is decorative chrome (aria-hidden in markup)', () => {
  const rule = ruleFor('.empty-medallion');
  expect(rule).toMatch(/border-radius:\s*50%/);
  expect(rule).toMatch(/background:\s*var\(--tint-neutral\)/);
});

test('.store-selection-sheet rows carry a CSS-only chevron', () => {
  // Second selector of the pair (the first line ends in a comma, which ruleFor cannot address).
  const rule = ruleFor('.store-selection-sheet__nearby button::after');
  expect(rule).toContain('border-top:');
  expect(rule).toContain('rotate(45deg)');
});

// Layout hardening (2026-11-08) — geometry measured on rendered pages first, then pinned here.
// Each rule below fixes a defect the audit reproduced at 390×844, 375×667, 320×568 or 1280×800.
test('the search row aligns both controls and ellipsises the fixed placeholder', () => {
  expect(ruleFor('.search-bar')).toMatch(/align-items:\s*stretch/);
  expect(ruleFor('.search-bar input')).toMatch(/text-overflow:\s*ellipsis/);
});

test('the store line keeps one row that cannot overlap or outgrow the header', () => {
  const line = ruleFor('.store-context-line');
  expect(line).not.toMatch(/flex-direction:\s*column/);
  // The name is the flexible, ellipsis-safe element of the row; Flow 2 prefixes a back button and
  // the chip still owns the remaining width.
  expect(ruleFor('.store-context-name')).toMatch(/min-width:\s*0/);
  expect(ruleFor('.store-context-name')).toMatch(/text-overflow:\s*ellipsis/);
  expect(ruleFor('.store-context-context')).toMatch(/min-width:\s*0/);
  // The utility cluster never wraps: up to three 44px icons, whatever the locale or width.
  const utilities = ruleFor('.store-context-utilities');
  expect(utilities).toMatch(/flex:\s*none/);
  expect(utilities).toMatch(/justify-content:\s*flex-end/);
  // 8px, not 4px (measured 2026-12-10): two 44px targets 4px apart read as one control.
  expect(utilities).toMatch(/gap:\s*var\(--space-sm\)/);
});

test('the Flow 2 back control keeps a 44px target and the location line stays dominant', () => {
  const back = ruleFor('.store-context-line .store-context-back');
  expect(back).toMatch(/min-width:\s*44px/);
  expect(back).toMatch(/text-decoration:\s*none/);
  const location = ruleFor('.navigation-location');
  expect(location).toMatch(/font-variant-numeric:\s*tabular-nums/);
  // The recovery rows are full-width 44px buttons, never a cramped inline list.
  expect(ruleFor('.navigation-position,\n.navigation-recovery-row')).toMatch(/width:\s*100%/);
});

// Flow 3 keeps the same floor as Flow 2: readable rows, one action per state, no cramped taps.
// The hidden rule is load-bearing on its own — Flow 2 stays mounted beneath Flow 3, and without
// it the card's display:flex would keep painting under the new surface.
test('a hidden answer card actually leaves the page (Flow 2 under Flow 3)', () => {
  expect(ruleFor('.answer-card[hidden]')).toMatch(/display:\s*none/);
});

test('alternative rows are full-width 44px targets with an 8px beat and a 48px thumbnail', () => {
  const row = ruleFor('.alt-row');
  expect(row).toMatch(/min-height:\s*44px/);
  expect(row).toMatch(/gap:\s*var\(--space-sm\)/);
  expect(row).toMatch(/width:\s*100%/);
  const rows = ruleFor('.alt-rows');
  expect(rows).toMatch(/gap:\s*var\(--space-sm\)/);
  const photo = ruleFor('.alt-row .product-photo');
  expect(photo).toMatch(/width:\s*48px/);
  expect(photo).toMatch(/height:\s*48px/);
  // contain, never cover: cropping would hide the shelf-matchable detail (same rule as Flow 1).
  expect(photo).toMatch(/object-fit:\s*contain/);
});

test('Flow 3’s subordinate actions keep 44px targets, never a competing filled CTA', () => {
  const action = ruleFor('.alt-slot-retry,\n.alt-ladder-link,\n.alt-stamp-retry');
  expect(action).toMatch(/min-height:\s*44px/);
  expect(action).toMatch(/background:\s*transparent/);
  const address = ruleFor('.alt-card-address');
  expect(address).toMatch(/min-height:\s*44px/);
  const ladder = ruleFor('.alt-ladder');
  expect(ladder).toMatch(/gap:\s*var\(--space-sm\)/);
});

// 2026-12-10 redesign (P5): the card is a paper label, so it ends with its content. `flex: 1`
// used to stretch it to the dock and leave a 461px void inside short answers.
test('the answer card ends with its content instead of stretching to the dock', () => {
  expect(ruleFor('.answer-card')).toMatch(/flex:\s*0 1 auto/);
});

// P1: entry fills the column only while the walkthrough sits directly above the dock. The dock is
// the last child, so the card is `nth-last-child(2)`; recent rows in between disqualify it.
test('entry grows the walkthrough to the dock only when nothing sits between them', () => {
  expect(ruleFor('.surface-content > .how-it-works:nth-last-child(2)')).toMatch(/flex:\s*1 1 auto/);
  expect(
    ruleFor('.surface-content > .how-it-works:nth-last-child(2) .how-it-works__steps'),
  ).toMatch(/justify-content:\s*space-between/);
});

// P7: the two tertiary actions share one row at equal width/height.
test('the two tertiary answer actions share an equal-width row', () => {
  expect(ruleFor('.answer-actions')).toMatch(/display:\s*flex/);
  expect(ruleFor('.answer-actions')).toMatch(/gap:\s*var\(--space-sm\)/);
  const child = ruleFor('.answer-card .answer-actions > button');
  expect(child).toMatch(/flex:\s*1 1 0/);
  expect(child).toMatch(/margin:\s*0/);
});

test('the answer card centres with auto margins, never justify-content (overflow-safe)', () => {
  expect(ruleFor('.answer-card')).toMatch(/display:\s*flex/);
  expect(ruleFor('.answer-card')).toMatch(/flex-direction:\s*column/);
  const inner = ruleFor('.answer-card > div');
  expect(inner).toMatch(/margin-block:\s*auto/);
  // height:100% never resolved against the grown flex item; justify-content would clip the
  // card's top once the content exceeded the card on a short viewport.
  expect(inner).not.toMatch(/justify-content/);
  expect(inner).not.toMatch(/height:\s*100%/);
});

// Owner-approved fix (2026-12-09): Flow 3 leads with its groups, so its body must not inherit
// Flow 1's visual centring. Flow 2 keeps it — its whitespace around the location line is the design.
test('Flow 3 starts at the card top while Flow 1 and Flow 2 keep the centring', () => {
  const alternative = ruleFor('.answer-card.alternative-surface > .alternative-body');
  expect(alternative).toMatch(/margin-block:\s*0/);
  // The shared rule still centres Flow 1 and Flow 2 — this fix narrows it, never removes it.
  expect(ruleFor('.answer-card > div')).toMatch(/margin-block:\s*auto/);
});

// Flow 2/3/category hide the dock, and the dock is what carries the app's bottom gutter. Without
// this the card ran to the viewport edge (measured 2026-12-09: bottom 844 at 390×844).
test('hiding the dock moves its bottom gutter onto the content region', () => {
  const hidden = ruleFor('.surface-content--no-dock');
  expect(hidden).toMatch(
    /padding-block-end:\s*calc\(var\(--space-lg\) \+ env\(safe-area-inset-bottom\)\)/,
  );
});

test('sheets stay inside the 480px app frame on desktop', () => {
  for (const sheet of ['.store-selection-sheet', '.cart-sheet']) {
    const rule = ruleFor(sheet);
    expect(rule).toMatch(/max-width:\s*480px/);
    expect(rule).toMatch(/margin-inline:\s*auto/);
  }
});

// Owner decision 2026-12-08: the cart sheet had TWO scroll areas (the section and the list inside
// it), and the list's `flex: 1 1 auto; min-height: 0` let the fixed blocks squeeze it to 9px at
// 320×568. The body is now the only scroller and the list keeps its natural height.
test('the cart sheet has a gutter, a vertical beat, and exactly one scroll area', () => {
  const section = ruleFor('.cart-sheet > section');
  expect(section).toMatch(/padding:\s*var\(--space-lg\)/);
  expect(section).toMatch(/gap:\s*var\(--space-sm\)/);
  // The section lays out; it never scrolls on its own.
  expect(section).not.toMatch(/overflow-y:\s*auto/);

  const body = ruleFor('.cart-sheet__body');
  expect(body).toMatch(/overflow-y:\s*auto/);
  expect(body).toMatch(/min-height:\s*0/);

  // The rows must not be the second scroller, and must not be allowed to shrink.
  const list = ruleFor('.cart-sheet__list');
  expect(list).not.toMatch(/overflow-y:\s*auto/);
  expect(list).toMatch(/flex:\s*none/);

  // The title row and the status line keep their height while the body absorbs the overflow.
  expect(css).toMatch(
    /\.cart-sheet > section > \.store-selection-sheet__header[^{]*\{[^}]*flex:\s*none/,
  );
});

test('the cart checkbox keeps a 24px box inside a 44px hit area', () => {
  const label = ruleFor('.cart-sheet__check');
  expect(label).toMatch(/min-width:\s*44px/);
  expect(label).toMatch(/min-height:\s*44px/);
  const box = ruleFor('input[type="checkbox"]');
  expect(box).toMatch(/width:\s*24px/);
  expect(box).toMatch(/height:\s*24px/);
  expect(box).toMatch(/accent-color:\s*var\(--action-bg\)/);
});

test('the scanner dialog carries a gutter and the same 480px frame', () => {
  const section = ruleFor('.scanner-overlay > section');
  expect(section).toMatch(/padding:\s*var\(--space-lg\)/);
  expect(section).toMatch(/gap:\s*var\(--space-md\)/);
  expect(section).toMatch(/max-width:\s*480px/);
  expect(section).toMatch(/margin-block:\s*auto/);
});

test('short phones shrink the photo and the hero price, never the answer content', () => {
  const short = blockFor('@media (max-height: 640px)');
  expect(short).toMatch(/\.answer-card \.product-photo\s*\{[^}]*max-height:\s*56px/);
  expect(short).toMatch(/\.price-line\s*\{[^}]*font-size:\s*1\.5rem/);
});

test('mid-height phones budget the photo against the taller two-tier store bar', () => {
  const mid = blockFor('@media (max-height: 720px)');
  // 532, not 500 (2026-12-05): the success card's third action (대안 보기) and the wrapping
  // price line in vi/es/fr pushed 375×667 back into page scroll (docH 675–694).
  expect(mid).toMatch(/\.answer-card \.product-photo\s*\{[^}]*max-height:\s*calc\(100vh - 532px\)/);
});

test('narrow phones keep the field readable by dropping the scan label, not the target', () => {
  // 320px measured 2026-12-10: input 115px ko / 88px ru while the Bible scan label is fixed width.
  const narrow = blockFor('@media (max-width: 360px)');
  expect(narrow).toMatch(/\.scan-button--primary\s*\{[^}]*inline-size:\s*44px/);
  expect(narrow).toMatch(/\.scan-button__label\s*\{[^}]*display:\s*none/);
  // The 200% text-scale case still stacks instead of overflowing sideways (unchanged).
  const stacked = blockFor('@media (max-width: 300px)');
  expect(stacked).toMatch(/\.search-bar\s*\{[^}]*flex-wrap:\s*wrap/);
  expect(stacked).toMatch(/\.search-field\s*\{[^}]*flex-basis:\s*100%/);
});

// P11 (2026-12-10 redesign): every appearance option previews its own ground and corner language,
// so the sheet answers "what does this style look like?" without new copy in any locale.
test('appearance options carry a decorative swatch with the style own ground', () => {
  const swatch = ruleFor('.appearance-swatch');
  expect(swatch).toMatch(/inline-size:\s*44px/);
  expect(swatch).toMatch(/block-size:\s*28px/);
  expect(css).toMatch(/\.appearance-swatch--system\s*\{[^}]*linear-gradient/);
  expect(css).toMatch(/\.appearance-swatch--light\s*\{[^}]*#ffffff/);
  expect(css).toMatch(/\.appearance-swatch--dark\s*\{[^}]*#000000/);
  expect(css).toMatch(/\.appearance-swatch--neobrutalism\s*\{[^}]*border-radius:\s*0/);
});
