import { parseEntries, type ParsedEntry } from "@/lib/daily";
import type { Question } from "@/data/questions";
/**
 * What the rival has already answered, question by question. Outside Classic an answer can only be given once between the
 * two captains, so theirs is as spent as your own. Kept by question, since one screen can turn the page a moment before the other.
 */
export class Theirs {
  private by = new Map<string, Set<string>>();
  add(q: string | undefined, name: string) { if (!q || !name) return; const s = this.by.get(q) ?? new Set<string>(); s.add(name); this.by.set(q, s); }
  has(q: string | undefined, name: string) { return !!q && !!this.by.get(q)?.has(name); }
  /** Everything nobody can use any more. */
  spent(q: Question | null, mine: ReadonlySet<string>): Set<string> { return new Set([...mine, ...((q && this.by.get(q.id)) ?? [])]); }
  /** The rival's next answer, never one that is already out. */
  fresh(q: Question, mine: ReadonlySet<string>): ParsedEntry[] { const E = parseEntries(q), L = E.filter((e) => !mine.has(e.name) && !this.has(q.id, e.name)); return L.length ? L : E; }
}
