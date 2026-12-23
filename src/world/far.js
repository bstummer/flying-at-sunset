// The ground clouds stand on, and the clouds past 41 km, for the clipmap levels' bakes (render/stream.js, render/far.js)
//
// groundOver: the sea's ground over a square of the world, on a lattice of its own: two numbers a node, its level, and that with the broad
// bodies of its heaps, as a grown tile's (world/sea.js). farBlock: that, and the towers whose cloud may come within `pad` m of the square:
// where, how high, their seed. Both come from the cells grown coarse (world/cells.js), as hundreds of kilometres of them grown whole would take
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
export function groundOver(x0, z0, w, cell) {
  const n = groundSide(w, cell), g = new Float32Array(n * n * 2);
  fillColumns(cell, 2, Math.round(x0 / cell) - 2, Math.round(z0 / cell) - 2, n, n, g);
  for (let k = 0; k < g.length; k += 2) { const level = g[k + 1]; g[k + 1] = level + KEPT * (g[k] - level); g[k] = level; }
  return g;
}
export function farBlock(x0, z0, w, cell, pad) {
  const all = [];
  const m = pad + reachOf(12500);
  forEachSys(x0 - m, z0 - m, x0 + w + m, z0 + w + m, (c) => {
    for (const t of c.towers) {
      const H = t.top - t.y0 - TALLER, r = reachOf(H) + pad;
      if (H > 600 && t.x + r > x0 && t.x - r < x0 + w && t.z + r > z0 && t.z - r < z0 + w) all.push([t.x - x0, t.z - z0, t.y0, H, t.cell.seed]);
    }
  }, true);
  all.sort((a, b) => b[3] - a[3] || a[0] - b[0]);
  return { ground: groundOver(x0, z0, w, cell), towers: Float64Array.from(all.slice(0, FAR_MOST).flat()) };
}
