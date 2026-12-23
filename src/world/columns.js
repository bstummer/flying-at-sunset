// The sea of clouds as a height map: its level, and its surface with the heaps small convection piles on it, which the simulation grows
// the sea from (world/sea.js) and the far clouds stand on (world/far.js)
//
// fillColumns: two numbers a column: the sea's surface with its domes (a smooth max; every dome, those
// small for the cells widened and lowered so their volume stays; then slope-limited to 2.2 cells
// of rise per cell), and the sea's level without them.

import { columnFields } from './air.js';
import { domeBlend, domeProfile, smaxJS } from './shapes.js';
import { forEachDome } from './cells.js';

// a block of columns (cells of size `cell`, global cell indices gi0.., gj0..); lod 0..2: the coarser, the fewer of the sea's small
// mounds, and at 2 the domes come from the cells grown coarse
const APRON = 4;
const _fc = {};
export function fillColumns(cell, lod, gi0, gj0, ni, nj, out) {
  // the sea surface is built with an apron around the block, so its slope limit agrees across
  // block borders
  const A = APRON, mi = ni + 2 * A, mj = nj + 2 * A, g0i = gi0 - A, g0j = gj0 - A;
  const hs = new Float32Array(mi * mj);
  for (let j = 0; j < mj; j++) for (let i = 0; i < mi; i++) {
    columnFields((g0i + i + 0.5) * cell, (g0j + j + 0.5) * cell, lod, _fc);
    hs[j * mi + i] = _fc.hb;
    const ci = i - A, cj = j - A;
    if (ci >= 0 && cj >= 0 && ci < ni && cj < nj) out[(cj * ni + ci) * 2 + 1] = _fc.hb;
  }
  const x0 = g0i * cell, z0 = g0j * cell, x1 = (g0i + mi) * cell, z1 = (g0j + mj) * cell;
  // heaps: on coarse cells small domes are widened and lowered (their volume stays; at lod 2, the
  // far levels' ground (world/far.js), they come from the cells grown coarse)
  const coarse = lod >= 2;
  forEachDome(x0, z0, x1, z1, d => {
    let r = d.r, h = d.h;
    const pf = (lod ? 0.9 : 0.6) * cell;
    if (r < 2.5 * pf) { const r2 = Math.sqrt(r * r + pf * pf); h *= (r * r) / (r2 * r2); r = r2; }
    const rr = r * d.ex, k = domeBlend(h);
    const i0 = Math.max(0, Math.floor((d.x - rr - x0) / cell)), i1 = Math.min(mi - 1, Math.floor((d.x + rr - x0) / cell));
    const j0 = Math.max(0, Math.floor((d.z - rr - z0) / cell)), j1 = Math.min(mj - 1, Math.floor((d.z + rr - z0) / cell));
    const ir2 = 1 / (r * r), base = d.base + (d.h - h) * 0.5;
    for (let j = j0; j <= j1; j++) {
      const dz = (g0j + j + 0.5) * cell - d.z;
      for (let i = i0; i <= i1; i++) {
        const dx = (g0i + i + 0.5) * cell - d.x;
        const a = (dx * d.ca + dz * d.sa) / d.ex, b = -dx * d.sa + dz * d.ca;
        const u2 = (a * a + b * b) * ir2;
        if (u2 >= 1) continue;
        const p = j * mi + i;
        hs[p] = smaxJS(hs[p], base + h * domeProfile(d.prof, u2), k);
      }
    }
  }, coarse);
  // no cliffs steeper than the volumes can hold: raise the low side (heaps get skirts, not walls)
  const st = 2.2 * cell, sd = st * 1.414;
  for (let it = 0; it < 2; it++) {
    for (let j = 1; j < mj - 1; j++) for (let i = 1; i < mi - 1; i++) {
      const p = j * mi + i;
      hs[p] = Math.max(hs[p], Math.max(hs[p - 1], hs[p - mi]) - st, Math.max(hs[p - mi - 1], hs[p - mi + 1]) - sd);
    }
    for (let j = mj - 2; j > 0; j--) for (let i = mi - 2; i > 0; i--) {
      const p = j * mi + i;
      hs[p] = Math.max(hs[p], Math.max(hs[p + 1], hs[p + mi]) - st, Math.max(hs[p + mi + 1], hs[p + mi - 1]) - sd);
    }
  }
  for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) out[(j * ni + i) * 2] = Math.max(hs[(j + A) * mi + i + A], 650);
}
