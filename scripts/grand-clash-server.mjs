/**
 * Grand Clash dedicated server entrypoint.
 * Serves Next.js + native RFC 6455 WebSocket upgrade at /ws/grand-clash on :3000.
 * Usage: node scripts/grand-clash-server.mjs
 */
import { createServer } from "node:http";
import { parse } from "node:url";
import next from "next";
import { createHash } from "node:crypto";

// Disabled until the transport has authenticated membership, bounded frame parsing,
// proper reconnect semantics and an integration test against the Next.js process.
function assertServerIsReady() {
  throw new Error("Grand Clash server prototype is not safe to start yet.");
}
assertServerIsReady();

const port = Number(process.env.PORT || 3000);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();
const upgradeHandler = app.getUpgradeHandler();

const clients = new Set();
let hub = null;

async function getHub() {
  if (hub) return hub;
  // Lazy import compiled hub via tsx/register in dev; in prod use built output if available.
  // Fallback: dynamic import of TS source through tsx loader.
  try {
    const mod = await import("../src/grand-clash/net/server-hub.ts");
    hub = mod.grandClashHub;
  } catch {
    hub = null;
  }
  return hub;
}

function sendFrame(socket, payload) {
  const body = Buffer.from(payload, "utf8");
  const len = body.length;
  let header;
  if (len < 126) header = Buffer.from([0x81, len]);
  else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
  }
  socket.write(Buffer.concat([header, body]));
}

await app.prepare();
const server = createServer((req, res) => handle(req, res));

server.on("upgrade", async (req, socket, head) => {
  const { pathname, query } = parse(req.url, true);
  if (pathname !== "/ws/grand-clash") {
    upgradeHandler(req, socket, head);
    return;
  }
  const key = req.headers["sec-websocket-key"];
  if (!key) { socket.destroy(); return; }
  const accept = createHash("sha1").update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
    "Upgrade: websocket\r\n" +
    "Connection: Upgrade\r\n" +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const roomId = String(query.room || "");
  const playerId = String(query.player || "");
  const client = { socket, roomId, playerId, buffer: Buffer.alloc(0) };
  clients.add(client);

  const h = await getHub();
  if (h && roomId) {
    const room = h.getRoom(roomId);
    if (room) {
      const p = room.players.find((x) => x.playerId === playerId);
      if (p) {
        p.connected = true;
        p.send = (msg) => { try { sendFrame(socket, msg); } catch {} };
        p.disconnect = () => { try { socket.destroy(); } catch {} };
      }
    }
  }

  socket.on("data", (chunk) => {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    // Minimal frame decode (masked client frames)
    for (;;) {
      if (client.buffer.length < 2) break;
      const b1 = client.buffer[1];
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) { if (client.buffer.length < 4) break; len = client.buffer.readUInt16BE(2); offset = 4; }
      else if (len === 127) { if (client.buffer.length < 10) break; len = Number(client.buffer.readBigUInt64BE(2)); offset = 10; }
      const masked = (b1 & 0x80) !== 0;
      let mask = null;
      if (masked) { if (client.buffer.length < offset + 4) break; mask = client.buffer.subarray(offset, offset + 4); offset += 4; }
      if (client.buffer.length < offset + len) break;
      let payload = Buffer.from(client.buffer.subarray(offset, offset + len));
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      client.buffer = client.buffer.subarray(offset + len);
      try {
        const msg = JSON.parse(payload.toString("utf8"));
        if (msg.t === "input" && h) h.submitInput(msg.roomId || roomId, playerId, msg.tick, msg.input);
        else if (msg.t === "vote" && h) h.submitVote(roomId, playerId, msg.stageId);
        else if (msg.t === "start" && h) { const r = h.getRoom(roomId); if (r) h.startMatch(r); }
      } catch {}
    }
  });
  socket.on("close", () => {
    clients.delete(client);
    if (h) h.removePlayer(playerId);
  });
  socket.on("error", () => { clients.delete(client); });
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Grand Clash dedicated server listening on http://0.0.0.0:${port} (WS /ws/grand-clash)`);
});
