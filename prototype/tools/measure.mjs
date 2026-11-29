// How far a render is from a reference picture of the same view (Disney's picture of its cloud, or a path-traced frame):
//   node prototype/tools/measure.mjs <reference.png> <ours.png> [differences.png]
// The reference is brought to our size by a box filter (its size a whole multiple of ours). Over the cloud (where the
// reference is not blue sky) it prints
//   - the mean absolute difference in sRGB levels (and over the whole frame), and the mean difference of the luma;
//   - that difference of luma on a 6 x 3 grid of the frame: where ours is too bright or too dark;
//   - the contrast of fine detail (the luma against its own 9-pixel mean), ours over theirs;
//   - how hard or soft the shading is: the mean size of the luma's gradient after box blurs of 1, 3, 9 and 27 pixels, ours
//     over theirs, and the share of steep ones (edges) in each.
// With differences.png: theirs, ours and the difference (grey: equal) one above the other.
// A session's eye says "looks the same" long before these numbers do: they are what "matched" means here.

import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from '../../tools/png.js';

const [refPath, ourPath, outPath] = process.argv.slice(2);
if (!refPath || !ourPath) throw new Error('usage: node prototype/tools/measure.mjs <reference.png> <ours.png> [differences.png]');
const ref0 = decodePng(readFileSync(refPath)), our = decodePng(readFileSync(ourPath));
const ch0 = ref0.data.length / (ref0.width * ref0.height), ch = our.data.length / (our.width * our.height);
const k = ref0.width / our.width;
if (!Number.isInteger(k) || ref0.height / our.height !== k) throw new Error(`the reference (${ref0.width} x ${ref0.height}) is not a whole multiple of ours (${our.width} x ${our.height})`);
const W = our.width, H = our.height;
const ref = new Float32Array(W * H * 3), o = new Float32Array(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
  let s = 0;
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += ref0.data[((y * k + j) * ref0.width + x * k + i) * ch0 + c];
  ref[(y * W + x) * 3 + c] = s / (k * k);
  o[(y * W + x) * 3 + c] = our.data[(y * W + x) * ch + c];
}
const lumaOf = (a) => { const L = new Float32Array(W * H); for (let i = 0; i < W * H; i++) L[i] = 0.2126 * a[i * 3] + 0.7152 * a[i * 3 + 1] + 0.0722 * a[i * 3 + 2]; return L; };
const refL = lumaOf(ref), ourL = lumaOf(o);
const isCloud = (a, i) => a[i * 3 + 2] - a[i * 3] < 70;
const cloud = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) cloud[i] = isCloud(ref, i) ? 1 : 0;

// ---- the differences
let n = 0, mad = 0, bias = 0, madAll = 0;
const GX = 6, GY = 3, grid = Array.from({ length: GX * GY }, () => [0, 0]);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, d = (Math.abs(o[i * 3] - ref[i * 3]) + Math.abs(o[i * 3 + 1] - ref[i * 3 + 1]) + Math.abs(o[i * 3 + 2] - ref[i * 3 + 2])) / 3;
  madAll += d;
  if (!cloud[i]) continue;
  const dl = ourL[i] - refL[i], q = grid[Math.floor(y * GY / H) * GX + Math.floor(x * GX / W)];
  n++; mad += d; bias += dl; q[0] += dl; q[1]++;
}
console.log(`cloud: ${(100 * n / (W * H)).toFixed(0)}% of the frame; mean abs difference ${(mad / n).toFixed(1)} levels (whole frame ${(madAll / (W * H)).toFixed(1)}); luma ours - theirs ${(bias / n).toFixed(1)}`);
for (let j = 0; j < GY; j++) console.log('  ' + grid.slice(j * GX, (j + 1) * GX).map((q) => (q[1] > 200 ? (q[0] / q[1]).toFixed(0) : '.').padStart(5)).join(''));

// ---- the fine detail's contrast
const fine = (L) => {
  let s = 0, m = 0;
  for (let y = 4; y < H - 4; y += 2) for (let x = 4; x < W - 4; x += 2) {
    const i = y * W + x;
    if (!cloud[i] || !cloud[i - 4] || !cloud[i + 4] || !cloud[i - 4 * W] || !cloud[i + 4 * W]) continue;
    let mean = 0;
    for (let j = -4; j <= 4; j++) for (let ii = -4; ii <= 4; ii++) mean += L[i + j * W + ii];
    const d = L[i] - mean / 81;
    s += d * d; m++;
  }
  return Math.sqrt(s / Math.max(m, 1));
};
const fineRef = fine(refL), fineOur = fine(ourL);
console.log(`fine contrast: theirs ${fineRef.toFixed(2)}, ours ${fineOur.toFixed(2)} (${(fineOur / fineRef).toFixed(2)} of theirs)`);

// ---- the gradients, inside the cloud in both, well away from its outline
if (W > 200 && H > 200) {
  const inside = new Uint8Array(W * H);
  for (let y = 40; y < H - 40; y++) for (let x = 40; x < W - 40; x++) { const i = y * W + x; inside[i] = cloud[i] && cloud[i - 30] && cloud[i + 30] && cloud[i - 30 * W] && cloud[i + 30 * W] && isCloud(o, i) ? 1 : 0; }
  const blur = (L, r) => {
    if (r <= 1) return L;
    const half = r >> 1, T = new Float32Array(W * H), O = new Float32Array(W * H);
    for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += L[y * W + x]; if (x >= r) s -= L[y * W + x - r]; T[y * W + Math.max(x - half, 0)] = s / Math.min(x + 1, r); } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = 0; y < H; y++) { s += T[y * W + x]; if (y >= r) s -= T[(y - r) * W + x]; O[Math.max(y - half, 0) * W + x] = s / Math.min(y + 1, r); } }
    return O;
  };
  for (const r of [1, 3, 9, 27]) {
    const [theirs, ours] = [refL, ourL].map((L0) => {
      const L = blur(L0, r);
      let s = 0, m = 0, steep = 0;
      for (let y = 40; y < H - 40; y += 2) for (let x = 40; x < W - 40; x += 2) {
        const i = y * W + x;
        if (!inside[i]) continue;
        const g = Math.hypot(L[i + r] - L[i - r], L[i + r * W] - L[i - r * W]) / (2 * r);
        s += g; m++; if (g > 12 / Math.sqrt(r)) steep++;
      }
      return [s / m, 100 * steep / m];
    });
    console.log(`gradient at ${String(r).padStart(2)} px: theirs ${theirs[0].toFixed(2)}, ours ${ours[0].toFixed(2)} (${(ours[0] / theirs[0]).toFixed(2)} of theirs); steep: theirs ${theirs[1].toFixed(1)}%, ours ${ours[1].toFixed(1)}%`);
  }
}

if (outPath) {
  const img = new Uint8Array(W * H * 3 * 4).fill(255);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) {
    img[i * 4 + c] = ref[i * 3 + c];
    img[(W * H + i) * 4 + c] = o[i * 3 + c];
    img[(2 * W * H + i) * 4 + c] = Math.max(0, Math.min(255, 128 + (o[i * 3 + c] - ref[i * 3 + c])));
  }
  writeFileSync(outPath, encodePng({ width: W, height: H * 3, data: img }));
  console.log('->', outPath);
}
