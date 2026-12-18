import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { WebSocket } from "ws";
import { SocketTickets } from "../src/grand-clash/net/socket-tickets";
import { GrandClashWebSocketTransport, type SocketSession } from "../src/grand-clash/net/websocket-transport";

async function main() {
  let time = 1000;
  const clocked = new SocketTickets(() => time, 1);
  const ticket = clocked.issue({ playerId: "p", roomId: "r" }, 10);
  assert.throws(() => clocked.issue({ playerId: "q", roomId: "r" }));
  assert.deepEqual(clocked.consume(ticket), { playerId: "p", roomId: "r" });
  assert.equal(clocked.consume(ticket), null, "tickets are single use");
  const expired = clocked.issue({ playerId: "p", roomId: "r" }, 10);
  time += 10;
  assert.equal(clocked.consume(expired), null, "tickets expire at their deadline");

  const tickets = new SocketTickets();
  const connected: SocketSession[] = [];
  const disconnected: SocketSession[] = [];
  const messages: Record<string, unknown>[] = [];
  const transport = new GrandClashWebSocketTransport({
    tickets, allowedOrigins: new Set(["https://game.example"]), authTimeoutMs: 200, maxConnections: 2,
    onConnect: (session) => { connected.push(session); return session.identity.roomId === "room"; },
    onMessage: (_session, message) => messages.push(message),
    onDisconnect: (session) => disconnected.push(session),
  });
  const http = createServer((_req, res) => { res.writeHead(404); res.end(); });
  http.on("upgrade", (req, socket, head) => { if (!transport.handleUpgrade(req, socket, head)) socket.destroy(); });
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
  const address = http.address();
  assert.ok(address && typeof address !== "string");
  const url = `ws://127.0.0.1:${address.port}/ws/grand-clash`;
  const connect = () => new WebSocket(url, { origin: "https://game.example" });
  try {
    const denied = new WebSocket(url, { origin: "https://evil.example" });
    const status = await new Promise<number>((resolve, reject) => {
      denied.on("unexpected-response", (_req, res) => { resolve(res.statusCode ?? 0); res.resume(); });
      denied.on("error", reject);
    });
    assert.equal(status, 403);
    const first = connect();
    await once(first, "open");
    first.send(JSON.stringify({ type: "input", tick: 0 }));
    const [code] = await once(first, "close");
    assert.equal(code, 1008);
    assert.equal(messages.length, 0);

    const good = connect();
    await once(good, "open");
    const token = tickets.issue({ playerId: "p", roomId: "room" });
    good.send(JSON.stringify({ type: "authenticate", ticket: token }));
    const [auth] = await once(good, "message");
    assert.equal(JSON.parse(auth.toString()).type, "authenticated");
    good.send(JSON.stringify({ type: "input", tick: 1 }));
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    assert.equal(messages.length, 1);
    assert.equal(connected[0].identity.playerId, "p");

    const parked = connect();
    await once(parked, "open");
    const overCapacity = connect();
    const capacityStatus = await new Promise<number>((resolve, reject) => {
      overCapacity.on("unexpected-response", (_req, res) => { resolve(res.statusCode ?? 0); res.resume(); });
      overCapacity.on("error", reject);
    });
    assert.equal(capacityStatus, 503);
    parked.close();
    await once(parked, "close");

    const replay = connect();
    await once(replay, "open");
    replay.send(JSON.stringify({ type: "authenticate", ticket: token }));
    assert.equal((await once(replay, "close"))[0], 1008);
    good.close();
    await once(good, "close");
    assert.equal(disconnected.length, 1);

    const idle = connect();
    await once(idle, "open");
    assert.equal((await once(idle, "close"))[0], 1008);

    const binary = connect();
    await once(binary, "open");
    binary.send(Buffer.from([1, 2, 3]));
    assert.equal((await once(binary, "close"))[0], 1008);

    const oversized = connect();
    await once(oversized, "open");
    oversized.send("x".repeat(4097));
    assert.equal((await once(oversized, "close"))[0], 1009);
  } finally {
    transport.close();
    await new Promise<void>((resolve) => http.close(() => resolve()));
  }
  console.log("Grand Clash WebSocket origin, authentication, replay and timeout tests passed.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
