// The path tracer in the piece's light (page/shaders/chunks/paths-piece.wgsl) held to the light's Monte Carlo (tools/light/mc.js)
// on its own shapes, in its own terms: a ball of the engine's medium (src/constants.js's σ, the edge's profile), lit by a white
// sun of irradiance 1 from the piece's sun's direction, no sky, no air, no sea, the cloud's phase (g 0.85), every scattering
// exact; the radiance toward a viewer looking at the ball's point that faces the sun (the reference's tower-lit and
// billow-lit), against the Monte Carlo's numbers kept in screenshots/light/reference.json. If the two agree, a frame of the
// tracer in the piece's light is in the units the engine's light was fitted in (README.md, step 4c).
//   node prototype/tools/mc-check.mjs [--samples 512]

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBench, bytes } from '../lib/page.mjs';
import { CLOUD_EDGE0, CLOUD_EDGE_W, SIGMA, SUN_DIR } from '../../src/constants.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const samples = +(args[args.indexOf('--samples') + 1] ?? 512) || 512;
const reference = JSON.parse(readFileSync(join(HERE, '..', '..', 'screenshots', 'light', 'reference.json'), 'utf8'));
const viewDir = (az, dep) => { const a = az * Math.PI / 180, e = dep * Math.PI / 180; return [Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
const half = (i) => { const e = (i >> 10) & 31, m = i & 1023, v = e === 0 ? m * 2 ** -24 : e === 31 ? NaN : (1 + m / 1024) * 2 ** (e - 15); return i & 0x8000 ? -v : v; };

// each case: its ball's radius, the bake's cell and the distance its bytes span (fine enough for the edge's 40 m), the views
const CASES = [['tower-lit', 750, 20, 1000, [[180, 0], [180, 20]]], ['billow-lit', 100, 4, 300, [[180, 0], [180, 20]]]];
const { page, close } = await openBench();
try {
  // no sky (a black texture), no sea
  await page.evaluate((o) => window.bench.setSky(o), { w: 4, h: 2, data: Buffer.alloc(4 * 2 * 8).toString('base64') });
  const medium = { kind: 'field', extinction: SIGMA, g: 0.85, edge: CLOUD_EDGE_W, edge0: CLOUD_EDGE0, base: 300, noise1: [0, 2600], noise2: [0, 700] };
  const piece = { deck: [0, 0, 0], air: [0, 1, 0, 1000], rayS: [0, 0, 0, 8000], mie: [0, 1200, 0], sunCol: Array.from({ length: 16 }, () => [1, 1, 1]) };
  for (const [name, R, cell, range, views] of CASES) {
    const C = [0, 6000, 0], side = Math.ceil(1.6 * R / cell) * cell, n = 2 * side / cell;
    await page.evaluate((o) => window.bench.bake(o), { dims: [n, n, n], cell, origin: C.map((c) => c - side), range, blobs: [[...C, R, R, R, 1, 0, 500, 0.5]], passes: [] });
    // the point that faces the sun, looked at from 20 km over a few metres of it
    const P = C.map((c, i) => c + SUN_DIR[i] * R);
    for (const [az, dep] of views) {
      const v = viewDir(az, dep), cam = P.map((p, i) => p - v[i] * 20000), N = 16;
      let sum = 0;
      for (let done = 0; done < samples; done += 8) {
        const b = bytes(await page.evaluate((o) => window.bench.paths(o), { medium, cam, look: P, up: [0, 1, 0], fovx: 0.04 * R / 20000 * 180 / Math.PI, w: N, h: N,
          samples: 8, first: done, sun: SUN_DIR, bounces: 100000, similarAfter: 100000, piece, strip: 90000 }));
        const bits = new Uint16Array(b.buffer, b.byteOffset, N * N * 12);
        for (let p = 0; p < N * N; p++) sum += (0.2126 * half(bits[p * 4]) + 0.7152 * half(bits[p * 4 + 1]) + 0.0722 * half(bits[p * 4 + 2]));
      }
      const ours = sum / (N * N * samples), mc = reference[`${name} ${az}/${dep}`];
      console.log(`${name} ${az}/${dep}: the tracer ${ours.toFixed(4)}, the Monte Carlo ${mc ? `${mc.L.toFixed(4)} ± ${mc.err.toFixed(4)}, the tracer / it ${(ours / mc.L).toFixed(3)}` : '?'}`);
    }
  }
} finally {
  await close();
}
