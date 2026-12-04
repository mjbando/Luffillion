/** Estimate the server clock at receipt. The timestamp is made near response serialization;
 * half the round trip is only an approximation, so cap the correction on slow requests.
 * The server, not this display clock, always decides whether an answer is in time. */
export function rankedClockOffset(serverNow: number, sentAt: number, receivedAt: number): number {
  const transitEstimate = Math.min(250, Math.max(0, receivedAt - sentAt) / 2);
  return serverNow + transitEstimate - receivedAt;
}
