// The domes small convection leaves on the sea (2D: they raise its surface)
//
// A dome's profile comes from a table: rounder when young (prof 0.8), to a sagging bell (1.4); lobes 1.1.

import { smoothstep } from '../math.js';

// a dome's profile: a round cap (prof < 1) or a soft-shouldered hill (prof > 1), always with a
// smooth foot (no cliffs where it reaches beyond what it grew from); tabulated over u^2
const PROF = new Map();
function profileTable(prof) {
  const k = Math.round(prof * 20) / 20;
  let t = PROF.get(k);
  if (!t) {
    t = new Float32Array(258);
    for (let i = 0; i <= 256; i++) { const u2 = i / 256; t[i] = Math.pow(1 - u2, k) * (u2 > 0.49 ? smoothstep(1, 0.7, Math.sqrt(u2)) : 1); }
    // its steepest fall per unit of radius (a flank's slope is this × h / r)
    t.steep = 0;
    for (let i = 1; i <= 256; i++) t.steep = Math.max(t.steep, (t[i - 1] - t[i]) / (Math.sqrt(i / 256) - Math.sqrt((i - 1) / 256)));
    PROF.set(k, t);
  }
  return t;
}
// the slope of a dome's steepest flank per unit of h/r
export const domeSteepness = prof => profileTable(prof).steep;
// how wide the smooth max is where a dome meets what it stands on or another dome: a rounded
// saddle (narrower, two heaps met in a crease a cell wide, a box's corner from afar)
export const domeBlend = h => 0.25 * h + 40;
export const domeProfile = (t, u2) => { const f = u2 * 256, i = f | 0; return t[i] + (t[i + 1] - t[i]) * (f - i); };
export function makeDome(x, z, r, h, base, prof, ex, ang, sea) {
  return { x, z, r, h, base, top: base + h, prof: profileTable(prof), ex, ang, ca: Math.cos(ang), sa: Math.sin(ang), reach: r * ex, sea };
}
export function domeHeightAt(d, x, z) {   // its surface above (x, z), or -1e9 outside
  const dx = x - d.x, dz = z - d.z;
  const a = (dx * d.ca + dz * d.sa) / d.ex, b = -dx * d.sa + dz * d.ca;
  const u2 = (a * a + b * b) / (d.r * d.r);
  return u2 >= 1 ? -1e9 : d.base + d.h * domeProfile(d.prof, u2);
}

// smooth maximum (heaps merging into what they stand on)
export const smaxJS = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0); return Math.max(a, b) + h * h / (4 * k); };
