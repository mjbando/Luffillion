/** Limited, non-sensitive timing/error diagnostics for slow interactive reads. */
export function reportSlowRoute(route: string, startedAt: number) {
  const elapsedMs = Math.round(performance.now() - startedAt);
  if (elapsedMs >= 2_000) console.warn(`[slow-api] ${route} ${elapsedMs}ms`);
}

export function reportRouteFailure(route: string, error: unknown) {
  const err = error as { code?: unknown; cause?: { code?: unknown } } | null;
  const rawCode = err?.code ?? err?.cause?.code;
  const code = typeof rawCode === "string" && /^[A-Z0-9_]{1,32}$/i.test(rawCode) ? rawCode : "unknown";
  // Never log query text, account identifiers, payment details, or request cookies.
  console.error(`[api-error] ${route} code=${code}`);
}

// Throttle per-worker slow-battle logs so an outage cannot flood the logs with
// two match polls per player per second. No account IDs or answers are logged.
const rankedSlowLogs = new Map<string, { last: number; suppressed: number }>();
export function reportSlowRanked(route: "poll" | "guess" | "queue" | "forfeit" | "hint", startedAt: number, authMs: number, poolWaiting: number) {
  const elapsed = performance.now() - startedAt;
  if (elapsed < 1_000) return;
  const now = Date.now();
  const previous = rankedSlowLogs.get(route);
  if (previous && now - previous.last < 10_000) {
    previous.suppressed++;
    return;
  }
  console.warn(`[slow-ranked] ${route} total=${Math.round(elapsed)}ms auth=${Math.round(authMs)}ms pool_waiting=${poolWaiting} suppressed=${previous?.suppressed ?? 0}`);
  rankedSlowLogs.set(route, { last: now, suppressed: 0 });
}
