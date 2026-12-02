// scripts/api-outcome.mjs — Flow 3 outcome telemetry (Bible Engineering/alternative-discovery.md §10
// "Per-branch outcome distribution: empty rate and failure rate per group, and the row count
// utilization").
//
// The proxy already logs {method, path, status, durationMs} per request, but a 200 does not say whether
// it carried rows or was empty — the one number §10 asks for is the one the status code erases. This
// module derives a coarse outcome from the response the proxy has already buffered, so the answer
// becomes observable without touching the client, the API contract, or the request budget.
//
// What it deliberately does NOT do:
//   - It never logs the request or response body. A typed keyword is free text and can contain
//     anything; only the *shape* of the request (which parameter was used) and the *count* of rows
//     leave this module. No store code, no pdNo, no keyword, no category code, no client identity.
//   - It never guesses. A response it cannot classify is reported as 'unknown' with the counts null —
//     an unmeasured value is never rendered as a plausible default.
//   - It never invents a distinction the wire cannot carry: an empty 200 has two causes server-side
//     (no candidates at all vs. candidates with zero stock) and both produce `{rows:[], omitted:0}`, so
//     both are `empty`. The cause split is an open limitation, not a hidden field.
//
// Vocabulary mirrors the client's slot states (src/ui/alternative/alternative-types.ts): ready / empty /
// failed. Two more exist here because the server sees cases the client state machine collapses:
// 'rejected' (a 4xx — the client sent something malformed) and 'unknown' (no honest reading).

export const ALT_OUTCOME_EVENT = 'alt_outcome';

/** @param {unknown} value */
function asCount(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** @param {string | undefined} body */
function parseJsonObject(body) {
  if (typeof body !== 'string' || body === '') return null;
  try {
    const parsed = JSON.parse(body);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Which parameter the request used. The proxy 400s a request that carries both, so a body with both is
 * already malformed; calling it 'unknown' keeps the counter from attributing rows to a ranking that may
 * not have produced them.
 * @param {Record<string, unknown> | null} body
 * @returns {'keyword' | 'category' | 'relation' | 'unknown'}
 */
export function requestRoute(body) {
  if (body === null) return 'unknown';
  const hasCategory = typeof body.ctgrNo === 'string';
  const hasRelation = typeof body.relatedPdNo === 'string';
  const hasKeyword = typeof body.keyword === 'string';
  // A relation request may also carry the keyword that serves as its fallback term, so keyword alone is
  // the tie-breaker only when neither of the other two terms is present.
  if (hasCategory && (hasRelation || hasKeyword)) return 'unknown';
  if (hasRelation) return hasCategory ? 'unknown' : 'relation';
  if (hasKeyword === hasCategory) return 'unknown';
  return hasCategory ? 'category' : 'keyword';
}

/**
 * Coarse outcome for one `/api/alternatives` call, or null when there is nothing honest to say.
 * @param {{ status?: unknown, requestBody?: string, responseBody?: string }} call
 */
export function describeAlternativesOutcome(call) {
  const status = call?.status;
  if (typeof status !== 'number' || !Number.isInteger(status)) return null;

  const route = requestRoute(parseJsonObject(call?.requestBody));
  const response = parseJsonObject(call?.responseBody);
  // Which ranking actually produced the rows. Only a relation request can differ from its route (it has
  // a keyword fallback term); for the others it is the route echoed back.
  const via = typeof response?.via === 'string' ? response.via : null;

  const base = {
    event: ALT_OUTCOME_EVENT,
    route,
    via,
    status,
    result: 'unknown',
    rows: null,
    omitted: null,
  };

  // A non-2xx is a failure of the read, not an answer about the shelf. `badGateway()` is the only 5xx
  // this route produces; 429 comes from the proxy's own rate limiter a layer above the handler.
  if (status >= 500) return { ...base, result: 'failed' };
  if (status >= 400) return { ...base, result: 'rejected' };
  if (status < 200 || status >= 300) return base;
  if (response === null || !Array.isArray(response.rows)) return base;

  const rows = response.rows.length;
  const omitted = asCount(response.omitted);
  return {
    ...base,
    result: rows > 0 ? 'ready' : omitted !== null && omitted > 0 ? 'failed' : 'empty',
    rows,
    omitted,
  };
}
