// The clouds past 41 km, for the far clipmap levels' bake (render/far.js; shaders/far.wgsl)
//
// farBlock: what stands over a square of the world: the sea's ground on a lattice of its own (its level, and that with the broad
// bodies of its heaps, as a grown tile's: world/sea.js), and the towers whose cloud may come within `pad` m of it: where, how high,
// their seed. Both come from the cells grown coarse (world/cells.js), as hundreds of kilometres of them grown whole would take
// the worker many seconds. What shapes stand there is the page's: those the simulation has grown (render/stock.js).
//
// Pure, and a function of the place alone: neighbours share the lattice, and a tower in two blocks is the same. tests/far.test.js.

import { forEachSys } from './cells.js';
import { fillColumns } from './columns.js';
import { KEPT } from './sea.js';

export const FAR_ROW = 5;       // numbers a tower: x and z from the block's corner, its sea's height, its own over it (m), its seed
export const FAR_MOST = 128;    // towers a block takes in (the highest)
const TALLER = 370;             // m: how much higher a tower grown coarse, without its small pieces, comes out in the mean
const reachOf = (H) => 0.52 * H + 2100;   // m: how far a tower's cloud goes from its middle (world/plans.js: 0.45 of its box)
// the lattice a block w m wide has: cells of `cell` m, two of them round it
export const groundSide = (w, cell) => w / cell + 4;
export function farBlock(x0, z0, w, cell, pad) {
  const n = groundSide(w, cell), col = new Float32Array(n * n * 4), ground = new Float32Array(n * n * 2), all = [];
  fillColumns(cell, 2, Math.round(x0 / cell) - 2, Math.round(z0 / cell) - 2, n, n, col);
  for (let k = 0; k < n * n; k++) { ground[2 * k] = col[4 * k + 3]; ground[2 * k + 1] = col[4 * k + 3] + KEPT * (col[4 * k] - col[4 * k + 3]); }
  const m = pad + reachOf(12500);
  forEachSys(x0 - m, z0 - m, x0 + w + m, z0 + w + m, (c) => {
    for (const t of c.towers) {
      const H = t.top - t.y0 - TALLER, r = reachOf(H) + pad;
      if (H > 600 && t.x + r > x0 && t.x - r < x0 + w && t.z + r > z0 && t.z - r < z0 + w) all.push([t.x - x0, t.z - z0, t.y0, H, t.cell.seed]);
    }
  }, true);
  all.sort((a, b) => b[3] - a[3] || a[0] - b[0]);
  return { ground, towers: Float64Array.from(all.slice(0, FAR_MOST).flat()) };
}
