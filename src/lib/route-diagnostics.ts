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
