// An OpenEXR file's red, green and blue, for what Disney's two renders of its cloud are: scanlines of half or full floats,
// uncompressed or zlib (ZIP, ZIPS). The file is data: nothing in it is run.
//   readExr(buffer) -> { width, height, rgb: Float32Array, three numbers a pixel, rows from the top }

import { inflateSync } from 'node:zlib';

const half = (h) => { const e = (h >> 10) & 31, m = h & 1023, v = e === 0 ? m * 2 ** -24 : e === 31 ? (m ? NaN : Infinity) : (1 + m / 1024) * 2 ** (e - 15); return h & 0x8000 ? -v : v; };

export function readExr(b) {
  if (b.readUInt32LE(0) !== 20000630) throw new Error('not an EXR file');
  let p = 8;
  const cstr = () => { const e = b.indexOf(0, p); const s = b.toString('latin1', p, e); p = e + 1; return s; };
  const head = {};
  for (;;) { const name = cstr(); if (!name) break; const type = cstr(), size = b.readUInt32LE(p); p += 4; head[name] = { type, v: b.subarray(p, p + size) }; p += size; }
  const channels = [];
  for (let q = 0, v = head.channels.v; v[q];) { const e = v.indexOf(0, q); channels.push({ name: v.toString('latin1', q, e), type: v.readInt32LE(e + 1) }); q = e + 1 + 16; }
  const box = [0, 4, 8, 12].map((o) => head.dataWindow.v.readInt32LE(o)), w = box[2] - box[0] + 1, h = box[3] - box[1] + 1;
  const lines = { 0: 1, 2: 1, 3: 16 }[head.compression.v[0]];
  if (!lines) throw new Error(`EXR compression ${head.compression.v[0]} is not handled`);
  if (channels.some((c) => c.type !== 1 && c.type !== 2)) throw new Error('EXR channels of whole numbers are not handled');
  const rgb = new Float32Array(w * h * 3), at = { R: 0, G: 1, B: 2 }, bytesPerLine = channels.reduce((s, c) => s + (c.type === 1 ? 2 : 4), 0) * w;
  for (let i = 0; i < Math.ceil(h / lines); i++) {
    const o = Number(b.readBigUInt64LE(p + 8 * i)), y0 = b.readInt32LE(o) - box[1], n = b.readInt32LE(o + 4), rows = Math.min(lines, h - y0);
    let data = b.subarray(o + 8, o + 8 + n);
    if (n < bytesPerLine * rows) {
      // zlib, after the bytes were split into two halves and each stored as its difference from the one before
      const t = inflateSync(data);
      for (let k = 1; k < t.length; k++) t[k] = (t[k - 1] + t[k] - 128) & 255;
      const u = Buffer.alloc(t.length), mid = (t.length + 1) >> 1;
      for (let k = 0; k < t.length; k++) u[k] = k & 1 ? t[mid + (k >> 1)] : t[k >> 1];
      data = u;
    }
    let q = 0;
    for (let r = 0; r < rows; r++) for (const c of channels) for (let x = 0; x < w; x++) {
      const v = c.type === 1 ? half(data.readUInt16LE(q)) : data.readFloatLE(q);
      q += c.type === 1 ? 2 : 4;
      if (c.name in at) rgb[((y0 + r) * w + x) * 3 + at[c.name]] = v;
    }
  }
  return { width: w, height: h, rgb };
}
