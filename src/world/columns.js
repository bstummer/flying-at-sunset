// The world for the GPU: the column data and the bubbles of a block of a clipmap level
// (render/stream.js asks for them through the world's worker)
//
// fillColumns: RGBA per column: R the sea's surface with its domes (a smooth max; every dome, those
// small for the cells widened and lowered so their volume stays; then slope-limited to 2.2 cells
// of rise per cell, which the volumes can hold), G the billow strength (raised under and around
// big bubbles, where air rises vigorously), B the towers' footprints (1 under their bubbles), A the
// sea's level without heaps.
// gatherBubbles: a block's bubbles as the bake reads them, 12 floats each (none smaller than minBR).

import { smoothstep } from '../math.js';
import { columnFields } from './air.js';
import { domeBlend, domeProfile, smaxJS } from './shapes.js';
import { forEachDome, forEachSys } from './cells.js';

// Column data of a block of one clipmap level (cells of size `cell`, global cell indices gi0.., gj0..):
// RGBA = sea surface with heaps, billow strength, the towers' footprints, sea level without heaps.
const APRON = 4;
const TOWER_SKIRT = 600;   // how far round a tower's bubbles its footprint fades (m): about its foot's blend into the sea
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
    if (ci >= 0 && cj >= 0 && ci < ni && cj < nj) { const p = (cj * ni + ci) * 4; out[p + 1] = _fc.amp; out[p + 2] = 0; out[p + 3] = _fc.hb; }
  }
  const x0 = g0i * cell, z0 = g0j * cell, x1 = (g0i + mi) * cell, z1 = (g0j + mj) * cell;
  // heaps: on coarse cells small domes are widened and lowered (their volume stays; the coarsest
  // level's come from the cells grown for it)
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
  // where air rises vigorously (under and around the big bubbles) the billows boil up stronger
  const bx0 = gi0 * cell, bz0 = gj0 * cell, bx1 = (gi0 + ni) * cell, bz1 = (gj0 + nj) * cell;
  forEachSys(bx0, bz0, bx1, bz1, c => {
    for (const b of c.bub) {
      if (b.br < 500) continue;
      const R = 1.8 * b.rh;
      if (b.x + R < bx0 || b.x - R > bx1 || b.z + R < bz0 || b.z - R > bz1) continue;
      const i0 = Math.max(0, Math.floor((b.x - R - bx0) / cell)), i1 = Math.min(ni - 1, Math.floor((b.x + R - bx0) / cell));
      const j0 = Math.max(0, Math.floor((b.z - R - bz0) / cell)), j1 = Math.min(nj - 1, Math.floor((b.z + R - bz0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot((gi0 + i + 0.5) * cell - b.x, (gj0 + j + 0.5) * cell - b.z);
        if (d < R) { const p = (j * ni + i) * 4 + 1; out[p] = Math.max(out[p], 1.45 * (1 - smoothstep(0.9 * b.rh, R, d))); }
      }
    }
  }, coarse);
  // the towers' footprints: 1 under a bubble, fading out over TOWER_SKIRT (or a cell) round it (the
  // skin's domes stand on the towers, not on the sea: shaders/chunks/cloud.wgsl)
  const M = Math.max(TOWER_SKIRT, cell);
  forEachSys(bx0 - M, bz0 - M, bx1 + M, bz1 + M, c => {
    for (const b of c.bub) {
      const rx = b.rh * Math.max(b.an, 1 / b.an), R = rx + M;
      if (b.x + R < bx0 || b.x - R > bx1 || b.z + R < bz0 || b.z - R > bz1) continue;
      const i0 = Math.max(0, Math.floor((b.x - R - bx0) / cell)), i1 = Math.min(ni - 1, Math.floor((b.x + R - bx0) / cell));
      const j0 = Math.max(0, Math.floor((b.z - R - bz0) / cell)), j1 = Math.min(nj - 1, Math.floor((b.z + R - bz0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot((gi0 + i + 0.5) * cell - b.x, (gj0 + j + 0.5) * cell - b.z);
        if (d < R) { const p = (j * ni + i) * 4 + 2; out[p] = Math.max(out[p], 1 - smoothstep(rx, R, d)); }
      }
    }
  }, coarse);
  for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) out[(j * ni + i) * 4] = Math.max(hs[(j + A) * mi + i + A], 650);
}
// all bubbles near a box, positions relative to (ox, oz), written as the bake shader reads them (12
// floats each: centre & horizontal radius; radii up / down, stretch, angle; union smoothness,
// bounding radius, billow scale, billow liveliness). Bubbles smaller than minBR
// are left out (coarse levels; the coarsest takes them from the cells grown for it).
export function gatherBubbles(x0, z0, x1, z1, pad, minBR, ox, oz, out, max, coarse = false) {
  let n = 0;
  forEachSys(x0 - pad, z0 - pad, x1 + pad, z1 + pad, c => {
    for (const b of c.bub) {
      if (n >= max || b.br < minBR) continue;
      const e = b.br + pad;
      if (b.x + e < x0 || b.x - e > x1 || b.z + e < z0 || b.z - e > z1) continue;
      const q = n * 12;
      out[q] = b.x - ox; out[q + 1] = b.y; out[q + 2] = b.z - oz; out[q + 3] = b.rh;
      out[q + 4] = b.ryU; out[q + 5] = b.ryD; out[q + 6] = b.an; out[q + 7] = b.ang;
      out[q + 8] = b.k; out[q + 9] = b.br; out[q + 10] = b.bs; out[q + 11] = b.act;
      n++;
    }
  }, coarse);
  return n;
}
