import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { WebSocket } from "ws";
import { GrandClashServerHub, type HubPlayer } from "../src/grand-clash/net/server-hub";
import { SocketTickets } from "../src/grand-clash/net/socket-tickets";
import { createHubTransport } from "../src/grand-clash/net/hub-transport";

function player(id: string): HubPlayer {
  return { playerId: id, username: id, fighterId: "luffy", paletteIndex: 0, isBot: false, botDifficulty: "normal", rating: 1000,
    connected: false, lastSeenAt: 0, send: () => {}, disconnect: () => {} };
}
async function main() {
  const hub = new GrandClashServerHub();
  const tickets = new SocketTickets();
  const transport = createHubTransport(hub, tickets, new Set(["https://game.example"]));
  const room = hub.createCustomRoom(player("host"), {}, 2);
  assert.equal(hub.joinByCode(room.code, player("guest")), room);
  const server = createServer((_req, res) => { res.writeHead(404); res.end(); });
  server.on("upgrade", (req, socket, head) => { if (!transport.handleUpgrade(req, socket, head)) socket.destroy(); });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `ws://127.0.0.1:${address.port}/ws/grand-clash`;
  const open = async (id: string) => {
    const ws = new WebSocket(url, { origin: "https://game.example" });
    const messages: Record<string, unknown>[] = [];
    ws.on("message", (data) => messages.push(JSON.parse(data.toString())));
    await once(ws, "open");
    ws.send(JSON.stringify({ type: "authenticate", ticket: tickets.issue({ playerId: id, roomId: room.id }) }));
    for (let i = 0; i < 50 && !messages.some((m) => m.type === "authenticated"); i++) await new Promise((r) => setTimeout(r, 10));
    assert.ok(messages.some((m) => m.type === "authenticated"), "authenticated session established");
    return { ws, messages };
  };
  try {
    const host = await open("host"), guest = await open("guest");
    guest.ws.send(JSON.stringify({ type: "start", stageId: "marineford", playerId: "host" }));
    await new Promise((r) => setTimeout(r, 30));
    assert.ok(!hub.getRoom(room.id)?.state, "guest cannot impersonate host in message payload");
    host.ws.send(JSON.stringify({ type: "start", stageId: "marineford" }));
    for (let i = 0; i < 50 && !room.state; i++) await new Promise((r) => setTimeout(r, 10));
    assert.ok(room.state, "host starts match");
    for (let i = 0; i < 50 && !guest.messages.some((m) => m.t === "snapshot"); i++) await new Promise((r) => setTimeout(r, 10));
    assert.ok(guest.messages.some((m) => m.t === "snapshot"), "both sockets receive authoritative snapshots");
    guest.ws.close();
    await once(guest.ws, "close");
    assert.equal(room.players[1].connected, false);
    assert.equal(room.state.fighters[1].connected, false);
    const reconnected = await open("guest");
    assert.equal(room.state.fighters[1].connected, true);
    assert.ok(reconnected.messages.some((m) => m.t === "snapshot"), "reconnecting player receives current snapshot");
    host.ws.terminate(); reconnected.ws.terminate();
  } finally {
    if (room.timer) clearInterval(room.timer);
    transport.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  console.log("Grand Clash hub/WebSocket integration tests passed.");
}
main().catch((err) => { console.error(err); process.exitCode = 1; });
