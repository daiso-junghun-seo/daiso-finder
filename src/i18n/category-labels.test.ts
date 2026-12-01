import { categoryLabel } from './category-labels';
import { LOCALES } from './locale';

// Codes captured from the live facet (2026-11-27 → 12-01). They are runtime values in the app; this
// list exists only so the label table can be checked for completeness.
const CODES = [
  'CTGR_01050',
  'CTGR_00002',
  'CTGR_00015',
  'CTGR_01136',
  'CTGR_00013',
  'CTGR_00012',
  'CTGR_00019',
  'CTGR_00016',
  'CTGR_00022',
  'CTGR_00017',
  'CTGR_00018',
  'CTGR_00020',
  'CTGR_00005',
];

test('every known category has a non-empty label in every locale', () => {
  for (const code of CODES) {
    for (const locale of LOCALES) {
      const label = categoryLabel(code, '', locale);
      expect({ code, locale, missing: label.trim() === '' }).toEqual({
        code,
        locale,
        missing: false,
      });
    }
  }
});

test('the label never equals the code — codes are opaque and must not be rendered', () => {
  for (const code of CODES) {
    for (const locale of LOCALES) {
      expect(categoryLabel(code, '', locale)).not.toBe(code);
    }
  }
});

test('an unknown code falls back to the Korean source name, never to blank', () => {
  // A vendor reshuffle must degrade to Korean (honest, readable) rather than an empty button.
  for (const locale of LOCALES) {
    expect(categoryLabel('CTGR_99999', '새 분류', locale)).toBe('새 분류');
  }
});

test('Korean uses the names the vendor shipped (no drift between table and source)', () => {
  const pairs: Array<[string, string]> = [
    ['CTGR_01050', '뷰티/위생'],
    ['CTGR_00016', '수납/정리'],
    ['CTGR_00022', '식품'],
  ];
  for (const [code, nameKo] of pairs) {
    expect(categoryLabel(code, nameKo, 'ko')).toBe(nameKo);
  }
});
