import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocket, WebSocketServer, type RawData } from "ws";
import { SocketTickets, type SocketIdentity } from "./socket-tickets";

/**
 * Transport primitive only. The ticket issuer must authenticate the user and
 * authorize room membership, and callbacks must validate every command. Not
 * wired into the application until those responsibilities are implemented.
 */
export interface SocketSession {
  identity: SocketIdentity;
  send(message: unknown): boolean;
  close(): void;
}
export interface TransportOptions {
  tickets: SocketTickets;
  allowedOrigins: ReadonlySet<string>;
  onConnect(session: SocketSession): boolean;
  onMessage(session: SocketSession, message: Record<string, unknown>): void;
  onDisconnect(session: SocketSession): void;
  authTimeoutMs?: number;
  maxConnections?: number;
}

export class GrandClashWebSocketTransport {
  private readonly server = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
  constructor(private readonly options: TransportOptions) {
    const max = options.maxConnections ?? 256;
    if (!Number.isInteger(max) || max < 1 || max > 10_000) throw new Error("Invalid connection limit");
  }

  /** Returns false for unrelated paths so Next's own upgrade handler may handle them. */
  handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): boolean {
    const path = req.url?.split("?", 1)[0];
    if (path !== "/ws/grand-clash") return false;
    const origin = req.headers.origin;
    if (!origin || !this.options.allowedOrigins.has(origin) || req.method !== "GET") {
      socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
      return true;
    }
    if (this.server.clients.size >= (this.options.maxConnections ?? 256)) {
      socket.end("HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
      return true;
    }
    this.server.handleUpgrade(req, socket, head, (ws) => this.handleConnection(ws));
    return true;
  }

  private handleConnection(ws: WebSocket): void {
    let session: SocketSession | null = null;
    let connected = false;
    let intervalStart = Date.now();
    let received = 0;
    const timeout = setTimeout(() => ws.close(1008, "Authentication required"), this.options.authTimeoutMs ?? 5000);
    timeout.unref();
    const send = (message: unknown): boolean => {
      if (ws.readyState !== WebSocket.OPEN) return false;
      if (ws.bufferedAmount > 512 * 1024) { ws.close(1008, "Slow client"); return false; }
      try { ws.send(JSON.stringify(message)); return true; } catch { return false; }
    };
    ws.on("error", () => { /* close event handles session cleanup */ });
    ws.on("close", () => {
      clearTimeout(timeout);
      if (connected && session) {
        try { this.options.onDisconnect(session); } catch { /* never crash the server on cleanup */ }
      }
    });
    ws.on("message", (data: RawData, isBinary: boolean) => {
      const now = Date.now();
      if (now - intervalStart >= 1000) { intervalStart = now; received = 0; }
      if (++received > 180 || isBinary) { ws.close(1008, "Invalid message"); return; }
      let message: unknown;
      try { message = JSON.parse(data.toString()); } catch { ws.close(1007, "Invalid JSON"); return; }
      if (!message || typeof message !== "object" || Array.isArray(message)) { ws.close(1008, "Invalid message"); return; }
      const obj = message as Record<string, unknown>;
      if (!session) {
        if (obj.type !== "authenticate") { ws.close(1008, "Authentication required"); return; }
        const identity = this.options.tickets.consume(obj.ticket);
        if (!identity) { ws.close(1008, "Invalid ticket"); return; }
        session = { identity, send, close: () => ws.close(1000) };
        try { connected = this.options.onConnect(session); } catch { connected = false; }
        if (!connected) { session = null; ws.close(1008, "Room access denied"); return; }
        clearTimeout(timeout);
        send({ type: "authenticated" });
        return;
      }
      try { this.options.onMessage(session, obj); } catch { ws.close(1011, "Server error"); }
    });
  }

  close(): void {
    for (const client of this.server.clients) client.terminate();
    this.server.close();
  }
}
