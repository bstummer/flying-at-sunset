// The piece's sea around a place of its world, as a height texture for the tracer in the piece's light (render.mjs --sea), so
// the clouds stand in the sea the piece has (a field of heaps, partly in its own shade) and not in the flat, even deck.
//   node prototype/engine/export-sea.mjs <name> x,z [--level 2100] [--n 2048] [--texel 64] [--lines az:dist,...]
//   (metres; QS="seed=3" for another world, as tools/world/)
//   -> prototype/out/seas/<name>.f32 (n x n heights, rows along +z, a float each) and <name>.json; <name>.png, a map of it
// The sea's full top (src/world/queries.js's cloudTopAt: its level and the heaps on it, no towers) over n x n texels of
// `texel` m, centred on the place, which comes to lie at the bench's origin; lifted so that the sea's level there (its base
// under the heaps, seaLevelAt) lies at `level` (a tower's foot stands at that level in the world; the bench's clouds stand
// on 2000 to 2200 m). Over the last FADE m to the edge the heights melt into their median, the level the tracer gives the
// sea beyond the texture. --lines: for cameras round the bench's origin (A degrees from +x, D m off, as render.mjs's A:H:D),
// the highest the sea comes between 3 km out and the camera, and a height for it that clears that by 300 m.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWorld } from '../../tools/world/load.js';
import { encodePng } from '../../tools/png.js';

const [name, place, ...args] = process.argv.slice(2);
if (!name || !place) throw new Error('usage: node prototype/engine/export-sea.mjs <name> x,z [--level m] [--n texels] [--texel m] [--lines az:dist,...]');
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const level = +opt('level', 2100), n = +opt('n', 2048), texel = +opt('texel', 64);
const FADE = 8000;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'seas');
mkdirSync(OUT, { recursive: true });
const W = await loadWorld();
const [px, pz] = place.split(',').map(Number);
const lift = level - W.seaLevelAt(px, pz), half = n * texel / 2;
const h = new Float32Array(n * n);
const t0 = Date.now();
for (let j = 0; j < n; j++) {
  for (let i = 0; i < n; i++) h[j * n + i] = W.cloudTopAt(px - half + (i + 0.5) * texel, pz - half + (j + 0.5) * texel) + lift;
  if (j % 256 === 255) console.log(`  row ${j + 1} of ${n}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
const sorted = Float32Array.from(h).sort(), median = sorted[n * n >> 1];
// the border melts into the median
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const edge = Math.min(i + 0.5, j + 0.5, n - i - 0.5, n - j - 0.5) * texel, f = Math.min(edge / FADE, 1), s = f * f * (3 - 2 * f);
  h[j * n + i] = median + (h[j * n + i] - median) * s;
}
const q = (f) => sorted[Math.floor(f * (n * n - 1))];
const info = { place: [px, pz], level, lift, n, texel, origin: [-half, -half], median, query: process.env.QS ?? '', percentiles: { 5: q(0.05), 25: q(0.25), 50: q(0.5), 75: q(0.75), 95: q(0.95), max: sorted[n * n - 1] } };
writeFileSync(join(OUT, name + '.f32'), new Uint8Array(h.buffer));
writeFileSync(join(OUT, name + '.json'), JSON.stringify(info, null, 1));
// a map: the heights from the 5th percentile (dark) to the highest (white), the bench's origin marked
const m = 512, px8 = new Uint8Array(m * m * 4), lo = q(0.05), hi = sorted[n * n - 1];
for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
  const v = h[Math.floor((m - 1 - y) * n / m) * n + Math.floor(x * n / m)], g = Math.round(255 * Math.max(0, Math.min(1, (v - lo) / (hi - lo)))), o = (y * m + x) * 4;
  const mark = Math.hypot(x - m / 2, y - m / 2) < 3;
  px8[o] = mark ? 255 : g; px8[o + 1] = mark ? 0 : g; px8[o + 2] = mark ? 0 : g; px8[o + 3] = 255;
}
writeFileSync(join(OUT, name + '.png'), encodePng({ width: m, height: m, data: px8 }));
console.log(`${join(OUT, name)}: ${n} x ${n} texels of ${texel} m round ${px}, ${pz} (lifted ${lift.toFixed(0)} m), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`  heights 5/25/50/75/95%: ${[5, 25, 50, 75, 95].map((k) => info.percentiles[k].toFixed(0)).join(' / ')}, the highest ${hi.toFixed(0)} m`);
const heightAt = (x, z) => { const i = Math.floor((x + half) / texel), j = Math.floor((z + half) / texel); return i < 0 || j < 0 || i >= n || j >= n ? median : h[j * n + i]; };
for (const line of opt('lines', '').split(',').filter(Boolean)) {
  const [az, dist] = line.split(':').map(Number), a = az * Math.PI / 180;
  let top = -1e9;
  for (let k = 0; k <= 200; k++) { const r = 3000 + (dist - 3000) * k / 200; top = Math.max(top, heightAt(Math.cos(a) * r, Math.sin(a) * r)); }
  console.log(`  toward ${az} degrees, ${dist} m off: the sea up to ${top.toFixed(0)} m, a camera at ${Math.max(2600, Math.ceil((top + 300) / 100) * 100)} m`);
}
