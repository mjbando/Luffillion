/** What the Season 1 champion asks for: any character from anywhere, or themselves. */
export interface SkinRequest { kind: "character" | "self"; name: string; from: string; social: string; notes: string }
export const SKIN_LIMITS = { name: 60, from: 80, social: 160, notes: 500 } as const;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "");
/** Returns the tidy request, or the first thing that is missing. */
export function checkSkin(b: Record<string, unknown>): SkinRequest | string {
  const r: SkinRequest = { kind: b.kind === "self" ? "self" : "character", name: clean(b.name, SKIN_LIMITS.name), from: clean(b.from, SKIN_LIMITS.from), social: clean(b.social, SKIN_LIMITS.social), notes: clean(b.notes, SKIN_LIMITS.notes) };
  if (r.name.length < 2) return r.kind === "self" ? "Tell us the name to put on your skin." : "Which character do you want?";
  if (r.kind === "character") { r.social = ""; if (r.from.length < 2) return "Which show, movie or game are they from?"; }
  else { r.from = ""; if (r.social.length < 3) return "Add a social media link so we can see what you look like."; }
  return r;
}
/** Requests sent before the form had separate boxes are plain text. */
export function readSkin(raw: string | null): SkinRequest | null {
  if (!raw) return null;
  try { const p = JSON.parse(raw) as Partial<SkinRequest>; if (p && typeof p === "object" && typeof p.name === "string") return { kind: p.kind === "self" ? "self" : "character", name: p.name, from: p.from ?? "", social: p.social ?? "", notes: p.notes ?? "" }; } catch { /* plain text */ }
  return { kind: "character", name: "", from: "", social: "", notes: raw };
}
