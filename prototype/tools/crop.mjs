// A part of a picture, enlarged by whole pixels (nearest), for crops matched across variants (a crown, a shaded flank, a
// backlit rim: the same place in each variant's frame) before they go on a sheet (sheet.mjs crops every picture alike):
//   node prototype/tools/crop.mjs <in.png> <out.png> x,y,w,h scale

import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from '../../tools/png.js';

const [inPath, outPath, rect, scaleArg] = process.argv.slice(2);
if (!inPath || !outPath || !rect) throw new Error('usage: node prototype/tools/crop.mjs <in.png> <out.png> x,y,w,h [scale]');
const [x0, y0, w, h] = rect.split(',').map(Number), s = +(scaleArg ?? 1);
const img = decodePng(readFileSync(inPath)), ch = img.data.length / (img.width * img.height);
const data = new Uint8Array(w * s * h * s * 4);
for (let y = 0; y < h * s; y++) for (let x = 0; x < w * s; x++) {
  const i = ((y0 + Math.floor(y / s)) * img.width + x0 + Math.floor(x / s)) * ch, o = (y * w * s + x) * 4;
  data[o] = img.data[i]; data[o + 1] = img.data[i + 1]; data[o + 2] = img.data[i + 2]; data[o + 3] = 255;
}
writeFileSync(outPath, encodePng({ width: w * s, height: h * s, data }));
