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
