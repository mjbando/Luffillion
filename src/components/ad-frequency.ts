export type Placement = "home" | "daily" | "ranked" | "adventure" | "raid" | "tournament";
const key = "luffillion:ads:v1:";
const cooldown = 180_000;

// Record the finish immediately, even if the player skips the animation or exits early.
// Reopening the same scorecard must never turn it into a second finish.
export function eligible(mode: Placement, id: string, session: Storage, local: Storage, now: number) {
  const history = key + mode;
  const seen: string[] = JSON.parse(session.getItem(history) || "[]");
  if (!id || seen.includes(id)) return false;
  session.setItem(history, JSON.stringify([...seen.slice(-99), id]));
  if (mode === "home") return true;
  if (mode === "ranked" || mode === "adventure") {
    const odd = history + ":odd";
    if (!session.getItem(odd)) {
      session.setItem(odd, "1");
      return false;
    }
    session.removeItem(odd);
  }
  return available(mode, id, local, now);
}

function available(mode: Placement, id: string, local: Storage, now: number) {
  if ((mode === "daily" || mode === "tournament") && local.getItem(key + mode) === id) return false;
  return now - Number(local.getItem(key + "last") || 0) >= cooldown;
}

// Recheck immediately before a request, as another tab may have shown a result.
export function reserve(mode: Placement, id: string, local: Storage, now: number) {
  if (mode === "home") return true;
  if (!available(mode, id, local, now)) return false;
  local.setItem(key + "last", String(now));
  if (mode === "daily" || mode === "tournament") local.setItem(key + mode, id);
  return true;
}
