// The path tracer held to Mitsuba's render of Disney's scene (data/disney/wdas_cloud_mitsuba_scene.exr: 333 x 180, 1024
// samples, the scene file's own lights): a frame of Disney's camera at that size, developed in linear light with exactly those
// lights, nothing fitted, against Mitsuba's linear light.
//   node prototype/render.mjs paths mitsuba --volume prototype/data/volumes/half.u8 --size 333x180 --samples 1024 [--par similarAfter=100000]
//   node prototype/tools/mitsuba.mjs prototype/out/mitsuba/half-scene.f32 [sheet.png]
// Prints ours over Mitsuba's over the cloud (where the frame met cloud everywhere in a pixel), whole and on a 6 x 3 grid. Mitsuba
// is unbiased but grainy: compare the means, not single pixels. Exact (similarAfter past the bounces) the tracer was within 1%
// everywhere; the sheet: Mitsuba's, ours (sRGB), and the log ratio (grey: equal, black and white: a stop apart).
// Mitsuba's lights: the sun's irradiance, a constant sky all round, and a grey ground of reflectance 0.2 far below, whose light
// is the sun's and the sky's on it (the cloud's shadow falls far off to the side).

import { readFileSync, writeFileSync } from 'node:fs';
import { encodePng } from '../../tools/png.js';
import { readExr } from '../lib/exr.mjs';
import { pixelFilter, srgb } from '../lib/develop.mjs';
import { DISNEY } from '../scene.mjs';

const [sumPath, outPath] = process.argv.slice(2);
if (!sumPath) throw new Error('usage: node prototype/tools/mitsuba.mjs <frame.f32> [sheet.png]');
const frame = JSON.parse(readFileSync(sumPath.replace(/\.f32$/, '.json'), 'utf8')), { w, h, samples, channels: n } = frame;
const theirs = readExr(readFileSync(new URL('../data/disney/wdas_cloud_mitsuba_scene.exr', import.meta.url)));
if (theirs.width !== w || theirs.height !== h || frame.view.name !== 'scene') throw new Error(`the frame must be Disney's camera at ${theirs.width} x ${theirs.height}`);
const raw = readFileSync(sumPath), s = pixelFilter(new Float32Array(raw.buffer, raw.byteOffset, w * h * n), w, h, n, 0.5);
const sun = DISNEY.sunCol, sky = DISNEY.skyCol, up = DISNEY.sun[1];
const ground = [0, 1, 2].map((c) => 0.2 / Math.PI * (sun[c] * up + Math.PI * sky[c]));
const ours = new Float32Array(w * h * 3);
for (let p = 0; p < w * h; p++) for (let c = 0; c < 3; c++) ours[p * 3 + c] = (s[p * n] * sun[c] + s[p * n + 1] * sky[c] + s[p * n + 2] * ground[c]) / samples + (1 - Math.min(s[p * n + 3] / samples, 1)) * sky[c];
const Y = (a, p) => 0.2126 * a[p * 3] + 0.7152 * a[p * 3 + 1] + 0.0722 * a[p * 3 + 2];
const GX = 6, GY = 3, grid = Array.from({ length: GX * GY }, () => [0, 0, 0]), all = [0, 0];
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const p = y * w + x;
  if (s[p * n + 3] / samples < 0.98) continue;
  const q = grid[Math.floor(y * GY / h) * GX + Math.floor(x * GX / w)];
  q[0] += Y(ours, p); q[1] += Y(theirs.rgb, p); q[2]++; all[0] += Y(ours, p); all[1] += Y(theirs.rgb, p);
}
console.log(`ours over Mitsuba's, the cloud's luma summed: ${(all[0] / all[1]).toFixed(3)}; by part of the frame:`);
for (let j = 0; j < GY; j++) console.log('  ' + grid.slice(j * GX, (j + 1) * GX).map((q) => (q[2] > 50 ? (q[0] / q[1]).toFixed(3) : '.').padStart(7)).join(''));
if (outPath) {
  const img = new Uint8Array(w * h * 3 * 4).fill(255), lv = (v) => Math.max(0, Math.min(255, srgb(Math.max(v, 0))));
  for (let p = 0; p < w * h; p++) {
    const r = Math.log2(Y(ours, p) / Math.max(Y(theirs.rgb, p), 1e-6));
    for (let c = 0; c < 3; c++) { img[p * 4 + c] = lv(theirs.rgb[p * 3 + c]); img[(w * h + p) * 4 + c] = lv(ours[p * 3 + c]); img[(2 * w * h + p) * 4 + c] = Math.max(0, Math.min(255, 128 + 128 * r)); }
  }
  writeFileSync(outPath, encodePng({ width: w, height: h * 3, data: img }));
  console.log('->', outPath);
}
