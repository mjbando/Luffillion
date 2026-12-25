import type { Question } from "@/data/questions";
import { suggestGuess } from "./daily";

/** Remembers the last miss, so pressing Enter again (on an empty box or the same guess) takes the "did you mean" answer. */
export class SecondGuess {
  name = "";
  private missed = "";
  /** What this press of Enter really sends. */
  take(text: string): string {
    const typed = text.trim(), again = this.name && (!typed || typed.toLowerCase() === this.missed);
    const out = again ? this.name : typed;
    this.clear();
    return out;
  }
  miss(question: Question, text: string): string {
    this.missed = text.trim().toLowerCase();
    return (this.name = suggestGuess(question, text) ?? "");
  }
  clear() { this.name = ""; this.missed = ""; }
}
