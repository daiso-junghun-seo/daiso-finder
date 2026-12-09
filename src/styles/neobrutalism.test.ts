// src/styles/neobrutalism.test.ts — pins the structural half of the opt-in theme. The palette is
// checked in contrast.test.ts and tokens.test.ts; what breaks silently here is the *grammar*:
// glass creeping back in (a blur layer under opaque-looking paper), the answer card losing its
// outline, or the press state animating instead of snapping.
import css from './neobrutalism.css?raw';

const PREFIX = ':root[data-theme="neobrutalism"]';

test('every rule in the theme is scoped to the opt-in attribute', () => {
  // Strip comments so prose that names a selector cannot be mistaken for a rule.
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = [...withoutComments.matchAll(/(^|\})\s*([^{}@]+)\{/g)]
    .map((m) => (m[2] ?? '').trim())
    .filter((s) => s.length > 0);
  expect(selectors.length).toBeGreaterThan(0);
  for (const selector of selectors) {
    for (const part of selector.split(',')) {
      expect(part.trim().startsWith(PREFIX)).toBe(true);
    }
  }
});

test('glass is switched off, not merely recoloured (D083 yields to the opt-in theme)', () => {
  const rule = css.slice(css.indexOf(`${PREFIX} .glass-surface {`));
  expect(rule).toMatch(/backdrop-filter:\s*none/);
  expect(rule).toMatch(/-webkit-backdrop-filter:\s*none/);
  expect(rule).toMatch(/text-shadow:\s*none/);
  expect(rule).toMatch(/background:\s*var\(--surface-solid\)/);
});

test('the answer card keeps a real outline — the glass pass had zeroed it', () => {
  // `.glass-surface.answer-card` in layout.css sets border-width: 0; the theme must out-specify it
  // (0,3,0 here against 0,2,0 there), otherwise the card reads as a borderless sheet on a yellow
  // ground and the whole style collapses.
  const rule = css.slice(css.indexOf(`${PREFIX} .glass-surface.answer-card {`));
  expect(rule.slice(0, rule.indexOf('}'))).toMatch(/border:\s*var\(--glass-border\)/);
});

test('the press state snaps into its own shadow instead of animating', () => {
  const rule = css.slice(css.indexOf(`${PREFIX} .answer-card button:active {`));
  const block = rule.slice(0, rule.indexOf('}'));
  expect(block).toMatch(/transform:\s*translate\(3px,\s*3px\)/);
  expect(block).toMatch(/box-shadow:\s*none/);
  expect(block).not.toMatch(/transition/);
});

test('the offset shadow is scoped to the card, not to rows and dock controls', () => {
  // Two full-width bordered boxes (the dock, the sheet) each holding shadowed children would stack
  // shadows three deep. The shadow belongs to objects on the card; everything else is outline only.
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const shadowRules = [
    ...withoutComments.matchAll(/([^{}]+)\{[^}]*box-shadow:\s*3px 3px 0[^}]*\}/g),
  ].map((m) => (m[1] ?? '').trim());
  expect(shadowRules.length).toBeGreaterThan(0);
  for (const selector of shadowRules) {
    expect(selector).toMatch(/\.answer-card button|\.status-pill/);
  }
});

test('Flow 3’s text actions stay links, not outlined buttons', () => {
  // The blanket `button` outline and the card's offset shadow would dress the ladder/retry links as
  // competing CTAs. The base grammar zeroes both; the theme must out-specify itself back to zero.
  const rule = css.slice(css.indexOf(`${PREFIX} .answer-card .alt-slot-retry,`));
  const block = rule.slice(0, rule.indexOf('}'));
  expect(block).toMatch(/border:\s*0/);
  expect(block).toMatch(/box-shadow:\s*none/);
  const active = css.slice(css.indexOf(`${PREFIX} .answer-card .alt-slot-retry:active,`));
  expect(active.slice(0, active.indexOf('}'))).toMatch(/transform:\s*none/);
});

test('the theme pays its border cost out of the photo in every height band', () => {
  // Measured on the deployed build 2026-12-06: the outlines add 21px to the answer screen and the
  // page scrolled at 390×844 where the default theme landed on 844 exactly. The fix must exist in
  // all three bands, because a band left unset falls back to the *base* rule and the photo jumps
  // back up (56 → ~146px at 320×568).
  const photoRules = [...css.matchAll(/max-height:\s*([^;{}]+);/g)].map((m) =>
    (m[1] ?? '').replace(/\s+/g, ''),
  );
  const expected = ['clamp(96px,calc(30vh-24px),236px)', 'calc(100vh-556px)', '56px'];
  for (const value of expected) {
    expect(photoRules).toContain(value);
  }
  // The themed photo must stay smaller than layout.css's clamp ceiling — a theme that grew the
  // photo budget would be paying for the outlines with the fold.
  expect(photoRules).not.toContain('clamp(120px,30vh,260px)');
});

test('the blanket control outline skips native radios', () => {
  // The appearance sheet renders real radios (2026-12-06). A bare `input` part in the outline rule
  // would put a 2px box around a 20px control, which reads as a fake second control rather than
  // as this style's grammar.
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const parts = [...withoutComments.matchAll(/(^|\})\s*([^{}@]+)\{/g)].flatMap((m) =>
    (m[2] ?? '').split(',').map((s) => s.trim()),
  );
  expect(parts).not.toContain(`${PREFIX} input`);
  expect(parts).toContain(`${PREFIX} input:not([type="radio"])`);
});
