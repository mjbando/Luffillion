import type { RunnerSprite } from "./kit";

// Turns a pixel sprite into a single PNG data URL, so portraits render as one <image> element
// instead of hundreds/thousands of SVG <rect> nodes. Uses uncompressed ("stored") zlib blocks in
// pre-sized Uint8Arrays for sub-0.05ms encoding with identical deterministic server/client output.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array, start: number, len: number) {
  let crc = 0xffffffff;
  const end = start + len;
  for (let i = start; i < end; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU32(buf: Uint8Array, offset: number, v: number) {
  buf[offset] = (v >>> 24) & 255;
  buf[offset + 1] = (v >>> 16) & 255;
  buf[offset + 2] = (v >>> 8) & 255;
  buf[offset + 3] = v & 255;
}

function writeChunk(buf: Uint8Array, offset: number, type: string, data: Uint8Array): number {
  const len = data.length;
  writeU32(buf, offset, len);
  buf[offset + 4] = type.charCodeAt(0);
  buf[offset + 5] = type.charCodeAt(1);
  buf[offset + 6] = type.charCodeAt(2);
  buf[offset + 7] = type.charCodeAt(3);
  buf.set(data, offset + 8);
  writeU32(buf, offset + 8 + len, crc32(buf, offset + 4, 4 + len));
  return offset + 12 + len;
}

const colorCache = new Map<string, Uint8Array>();
function parseColor(color: string): Uint8Array {
  let c = colorCache.get(color);
  if (!c) {
    const n = parseInt(color.slice(1, 7), 16);
    c = new Uint8Array([
      (n >> 16) & 255,
      (n >> 8) & 255,
      n & 255,
      color.length > 7 ? parseInt(color.slice(7, 9), 16) : 255,
    ]);
    colorCache.set(color, c);
  }
  return c;
}

const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
  }
  let out = "";
  const len = bytes.length;
  let i = 0;
  for (; i + 2 < len; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out +=
      BASE64_CHARS[(n >>> 18) & 63] +
      BASE64_CHARS[(n >>> 12) & 63] +
      BASE64_CHARS[(n >>> 6) & 63] +
      BASE64_CHARS[n & 63];
  }
  if (i < len) {
    const rem = len - i;
    const n = (bytes[i] << 16) | (rem === 2 ? bytes[i + 1] << 8 : 0);
    out += BASE64_CHARS[(n >>> 18) & 63] + BASE64_CHARS[(n >>> 12) & 63];
    out += rem === 2 ? BASE64_CHARS[(n >>> 6) & 63] + "=" : "==";
  }
  return out;
}

function encode(sprite: RunnerSprite): string {
  const { width: w, height: h, rows, palette } = sprite;
  const colors = new Map<number, Uint8Array>();
  for (const [k, c] of Object.entries(palette)) {
    if (k.length > 0) colors.set(k.charCodeAt(0), parseColor(c));
  }

  const rowStride = w * 4 + 1;
  const rawLen = rowStride * h;
  const raw = new Uint8Array(rawLen);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    const base = y * rowStride + 1;
    for (let x = 0; x < w; x++) {
      const c = colors.get(row.charCodeAt(x));
      if (c) {
        const px = base + x * 4;
        raw[px] = c[0];
        raw[px + 1] = c[1];
        raw[px + 2] = c[2];
        raw[px + 3] = c[3];
      }
    }
  }

  // Adler-32 in 5552-byte chunks to avoid modulo per byte
  let s1 = 1;
  let s2 = 0;
  let pos = 0;
  while (pos < rawLen) {
    const end = Math.min(pos + 5552, rawLen);
    while (pos < end) {
      s1 += raw[pos++];
      s2 += s1;
    }
    s1 %= 65521;
    s2 %= 65521;
  }
  const adler = ((s2 << 16) | s1) >>> 0;

  // Zlib stream using uncompressed stored deflate blocks (max 65535 bytes per block)
  const blockCount = Math.max(1, Math.ceil(rawLen / 65535));
  const zLen = 2 + blockCount * 5 + rawLen + 4;
  const z = new Uint8Array(zLen);
  z[0] = 0x78;
  z[1] = 0x01;
  let zOff = 2;
  let rOff = 0;
  for (let b = 0; b < blockCount; b++) {
    const chunkLen = Math.min(65535, rawLen - rOff);
    const isLast = b === blockCount - 1 ? 1 : 0;
    const nlen = (~chunkLen) & 0xffff;
    z[zOff] = isLast;
    z[zOff + 1] = chunkLen & 0xff;
    z[zOff + 2] = (chunkLen >>> 8) & 0xff;
    z[zOff + 3] = nlen & 0xff;
    z[zOff + 4] = (nlen >>> 8) & 0xff;
    z.set(raw.subarray(rOff, rOff + chunkLen), zOff + 5);
    zOff += 5 + chunkLen;
    rOff += chunkLen;
  }
  writeU32(z, zOff, adler);

  // PNG: 8-byte sig + IHDR (25) + IDAT (12 + zLen) + IEND (12)
  const png = new Uint8Array(8 + 25 + (12 + zLen) + 12);
  png.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  const ihdr = new Uint8Array(13);
  writeU32(ihdr, 0, w);
  writeU32(ihdr, 4, h);
  ihdr[8] = 8;
  ihdr[9] = 6; // 8-bit RGBA
  let off = 8;
  off = writeChunk(png, off, "IHDR", ihdr);
  off = writeChunk(png, off, "IDAT", z);
  writeChunk(png, off, "IEND", new Uint8Array(0));

  return `data:image/png;base64,${toBase64(png)}`;
}

const cache = new WeakMap<RunnerSprite, string>();
export function spriteDataUrl(sprite: RunnerSprite): string {
  let url = cache.get(sprite);
  if (!url) {
    url = encode(sprite);
    cache.set(sprite, url);
  }
  return url;
}
