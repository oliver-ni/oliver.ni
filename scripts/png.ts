// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
// A minimal PNG writer, so the build scripts need only Node.
import zlib from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const BYTES = 4;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

function crc(bytes: Buffer<ArrayBuffer>) {
  let sum = ~0;
  for (const byte of bytes) sum = crcTable[(sum ^ byte) & 255] ^ (sum >>> 8);
  return ~sum >>> 0;
}

function uint32(value: number) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

function chunk(type: string, data: string|any[]|Buffer<ArrayBuffer>|Uint8Array<ArrayBufferLike>) {
  const body = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([uint32(data.length), body, uint32(crc(body))]);
}

// Eight bits a channel, RGBA.
function header(width: number, height: number) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = 6;
  return head;
}

// Each source pixel becomes a `zoom` × `zoom` square. Every row starts with a zero byte: no filter.
export function encodePng(sourceWidth: number, sourceHeight: number, rgba: number[]|Uint8Array<ArrayBuffer>, zoom = 1) {
  const width = sourceWidth * zoom, height = sourceHeight * zoom;
  const stride = width * BYTES + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const sourceRow = Math.floor(y / zoom) * sourceWidth;
    for (let x = 0; x < width; x++) {
      const from = (sourceRow + Math.floor(x / zoom)) * BYTES;
      const to = y * stride + 1 + x * BYTES;
      for (let channel = 0; channel < BYTES; channel++) raw[to + channel] = rgba[from + channel];
    }
  }
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header(width, height)),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
