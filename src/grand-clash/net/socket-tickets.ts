import { createHash, randomBytes } from "node:crypto";

/**
 * Short-lived, one-use transport credentials. Issuance must only be performed
 * after the caller has authenticated the user and checked room membership.
 * Keep this store in the same process as the websocket server.
 */
export interface SocketIdentity { playerId: string; roomId: string }
interface TicketRecord extends SocketIdentity { expiresAt: number }
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export class SocketTickets {
  private entries = new Map<string, TicketRecord>();
  constructor(private readonly now: () => number = Date.now, private readonly capacity = 4096) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error("Invalid ticket capacity");
  }

  issue(identity: SocketIdentity, ttlMs = 15_000): string {
    if (!identity.playerId || !identity.roomId || identity.playerId.length > 128 || identity.roomId.length > 128 ||
        !Number.isFinite(ttlMs) || ttlMs < 1 || ttlMs > 30_000) throw new Error("Invalid ticket request");
    this.prune();
    if (this.entries.size >= this.capacity) throw new Error("Ticket capacity reached");
    const token = randomBytes(32).toString("base64url");
    this.entries.set(digest(token), { ...identity, expiresAt: this.now() + ttlMs });
    return token;
  }

  consume(token: unknown): SocketIdentity | null {
    if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const key = digest(token);
    const entry = this.entries.get(key);
    if (!entry) return null;
    this.entries.delete(key);
    if (entry.expiresAt <= this.now()) return null;
    return { playerId: entry.playerId, roomId: entry.roomId };
  }

  private prune(): void {
    const now = this.now();
    for (const [key, entry] of this.entries) if (entry.expiresAt <= now) this.entries.delete(key);
  }
}
