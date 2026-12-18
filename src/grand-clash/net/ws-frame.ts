/**
 * Minimal RFC 6455 WebSocket frame codec (server-side, no dependencies).
 * Supports text frames, fragmentation-free messages, masking, and ping/pong/close.
 */

export function encodeTextFrame(payload: string): Buffer {
  const body = Buffer.from(payload, "utf8");
  const len = body.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, body]);
}

export function encodeCloseFrame(code = 1000, reason = ""): Buffer {
  const reasonBuf = Buffer.from(reason, "utf8");
  const body = Buffer.alloc(2 + reasonBuf.length);
  body.writeUInt16BE(code, 0);
  reasonBuf.copy(body, 2);
  return Buffer.concat([Buffer.from([0x88, body.length]), body]);
}

export function encodePongFrame(payload: Buffer): Buffer {
  return Buffer.concat([Buffer.from([0x8a, payload.length]), payload]);
}

export interface DecodedFrame {
  opcode: number;
  payload: Buffer;
  fin: boolean;
}

/** Incremental decoder: feed chunks, get complete frames. Handles masking (client->server). */
export class FrameDecoder {
  private buf = Buffer.alloc(0);

  push(chunk: Buffer): DecodedFrame[] {
    this.buf = Buffer.concat([this.buf, chunk]);
    const out: DecodedFrame[] = [];
    for (;;) {
      if (this.buf.length < 2) break;
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this.buf.length < 4) break;
        len = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) break;
        len = Number(this.buf.readBigUInt64BE(2));
        offset = 10;
      }
      let maskKey: Buffer | null = null;
      if (masked) {
        if (this.buf.length < offset + 4) break;
        maskKey = this.buf.subarray(offset, offset + 4);
        offset += 4;
      }
      if (this.buf.length < offset + len) break;
      let payload = Buffer.from(this.buf.subarray(offset, offset + len));
      if (maskKey) {
        for (let i = 0; i < payload.length; i++) payload[i] ^= maskKey[i % 4];
      }
      this.buf = this.buf.subarray(offset + len);
      out.push({ opcode, payload, fin });
    }
    return out;
  }
}

export function isValidUpgrade(req: { headers: Record<string, string | string[] | undefined> }): boolean {
  const upgrade = String(req.headers["upgrade"] ?? "").toLowerCase();
  const connection = String(req.headers["connection"] ?? "").toLowerCase();
  return upgrade === "websocket" && connection.includes("upgrade");
}

export function computeAcceptKey(secWebSocketKey: string): string {
  // SHA-1 via Node crypto (server-only)
  const crypto = require("node:crypto") as typeof import("node:crypto");
  return crypto.createHash("sha1").update(secWebSocketKey + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
}
