// scripts/api-outcome.test.mjs — the Flow 3 outcome counter. Two properties matter more than the happy
// path: it must never emit a number the wire did not carry, and it must never emit anything that came
// out of the request body itself.
import { describeAlternativesOutcome, requestRoute } from './api-outcome.mjs';

const KEYWORD_CALL = JSON.stringify({ strCd: '11199', keyword: '양말' });
const CATEGORY_CALL = JSON.stringify({ strCd: '11199', ctgrNo: 'CTGR_00016' });

test('a 200 with rows is ready and carries the row/omitted counts', () => {
  const outcome = describeAlternativesOutcome({
    status: 200,
    requestBody: KEYWORD_CALL,
    responseBody: JSON.stringify({ rows: [{ pdNo: 'A' }, { pdNo: 'B' }], omitted: 1 }),
  });
  expect(outcome).toEqual({
    event: 'alt_outcome',
    route: 'keyword',
    via: null,
    status: 200,
    result: 'ready',
    rows: 2,
    omitted: 1,
  });
});

test('an empty 200 is empty, and rows=[] with omitted>0 is failed rather than empty', () => {
  expect(
    describeAlternativesOutcome({
      status: 200,
      requestBody: KEYWORD_CALL,
      responseBody: JSON.stringify({ rows: [], omitted: 0 }),
    }).result,
  ).toBe('empty');
  // Every picked candidate had no readable display location: the client renders a failure, so counting
  // this as "the shelf was empty" would make the empty rate meaningless.
  const allOmitted = describeAlternativesOutcome({
    status: 200,
    requestBody: KEYWORD_CALL,
    responseBody: JSON.stringify({ rows: [], omitted: 3 }),
  });
  expect(allOmitted.result).toBe('failed');
  expect(allOmitted.rows).toBe(0);
});

test('the route says which ranking was asked for, never what was typed', () => {
  const keyword = describeAlternativesOutcome({
    status: 200,
    requestBody: KEYWORD_CALL,
    responseBody: JSON.stringify({ rows: [], omitted: 0 }),
  });
  const category = describeAlternativesOutcome({
    status: 200,
    requestBody: CATEGORY_CALL,
    responseBody: JSON.stringify({ rows: [], omitted: 0 }),
  });
  expect(keyword.route).toBe('keyword');
  expect(category.route).toBe('category');
  const serialized = JSON.stringify([keyword, category]);
  expect(serialized).not.toContain('양말');
  expect(serialized).not.toContain('11199');
  expect(serialized).not.toContain('CTGR_00016');
});

test('a body carrying both terms is unknown, matching the 400 the server returns', () => {
  expect(requestRoute({ keyword: 'x', ctgrNo: 'CTGR_00016' })).toBe('unknown');
  expect(requestRoute(null)).toBe('unknown');
  expect(requestRoute({})).toBe('unknown');
});

test('failures keep their status and claim no counts', () => {
  const failed = describeAlternativesOutcome({ status: 502, requestBody: KEYWORD_CALL });
  expect(failed).toEqual({
    event: 'alt_outcome',
    route: 'keyword',
    via: null,
    status: 502,
    result: 'failed',
    rows: null,
    omitted: null,
  });
  expect(describeAlternativesOutcome({ status: 400, requestBody: 'not json' }).result).toBe(
    'rejected',
  );
  expect(describeAlternativesOutcome({ status: 429, requestBody: KEYWORD_CALL }).result).toBe(
    'rejected',
  );
});

test('an unreadable response is unknown, never a plausible default', () => {
  const cases = [
    { status: 200, requestBody: KEYWORD_CALL, responseBody: '' },
    { status: 200, requestBody: KEYWORD_CALL, responseBody: '{"error":"bad_request"}' },
    { status: 200, requestBody: KEYWORD_CALL, responseBody: '{"rows":"three"}' },
    { status: 204, requestBody: KEYWORD_CALL },
  ];
  for (const call of cases) {
    const outcome = describeAlternativesOutcome(call);
    expect(outcome.result).toBe('unknown');
    expect(outcome.rows).toBeNull();
    expect(outcome.omitted).toBeNull();
  }
  expect(describeAlternativesOutcome({ requestBody: KEYWORD_CALL })).toBeNull();
  expect(describeAlternativesOutcome({ status: 200.5 })).toBeNull();
});

test('a relation request reports which ranking actually answered', () => {
  const relationCall = JSON.stringify({
    strCd: '11199',
    relatedPdNo: '1075034',
    keyword: '스킨팩',
  });
  expect(requestRoute(JSON.parse(relationCall))).toBe('relation');
  // Ranked by relation.
  const ranked = describeAlternativesOutcome({
    status: 200,
    requestBody: relationCall,
    responseBody: JSON.stringify({ rows: [{ pdNo: 'A' }], omitted: 0, via: 'relation' }),
  });
  expect(ranked.route).toBe('relation');
  expect(ranked.via).toBe('relation');
  // The relation source had nothing usable, so the keyword term answered instead — the counter must be
  // able to tell these apart, or the two rankings become one number.
  const fellBack = describeAlternativesOutcome({
    status: 200,
    requestBody: relationCall,
    responseBody: JSON.stringify({ rows: [{ pdNo: 'A' }], omitted: 0, via: 'keyword' }),
  });
  expect(fellBack.route).toBe('relation');
  expect(fellBack.via).toBe('keyword');
  expect(fellBack.result).toBe('ready');
});

test('a category request carrying another term is unknown, matching the 400', () => {
  expect(requestRoute({ ctgrNo: 'CTGR_00016', relatedPdNo: '1075034' })).toBe('unknown');
  expect(requestRoute({ ctgrNo: 'CTGR_00016', keyword: 'x' })).toBe('unknown');
});

test('a non-numeric omitted is reported as null, not coerced to zero', () => {
  const outcome = describeAlternativesOutcome({
    status: 200,
    requestBody: KEYWORD_CALL,
    responseBody: JSON.stringify({ rows: [{ pdNo: 'A' }], omitted: 'none' }),
  });
  expect(outcome.result).toBe('ready');
  expect(outcome.omitted).toBeNull();
});
