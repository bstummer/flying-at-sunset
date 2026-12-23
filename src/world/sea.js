// The sea of clouds in tiles, for the simulation that grows it (render/grow.js; render/seatiles.js: which, when)
//
// The sea is grown in squares SEA_W m across, SEA_TILE m apart: each overlaps its neighbours, and is a function of its place
// alone. seaTile(i, j): what one is grown from, on a map of cells SEA_CELL m across (and one round the square), three numbers
// each. The ground: the sea's level with its heaps (world/columns.js), smoothed over a couple of km: the swells, hills and
// valleys, and the broad body of a heap. How high the heaps stand over that (m): there the air is fed warmer, and cloud
// climbs out of the deck. How restless the air is.
//
// Pure: tests/sea.test.js.

import { fillColumns } from './columns.js';
import { restAt } from './air.js';

export const SEA_TILE = 10240, SEA_W = 12288, SEA_CELL = 256;
// how far a tile reaches over the ground it owns, as the bake fades it into its neighbours (m; shaders/sea-in.wgsl: FADE and how far the border
// wanders)
export const SEA_OVER = 960;
export const SEA_N = SEA_W / SEA_CELL + 2;                     // the map's cells a side
const SMOOTH = 900, A = Math.ceil(2.6 * SMOOTH / SEA_CELL);    // m: how far the ground is smoothed; the cells round the map that takes
export const KEPT = 0.8;                                              // of the heaps' smoothed height, what the ground has
const W = (() => { const w = Array.from({ length: 2 * A + 1 }, (_, k) => Math.exp(-0.5 * ((k - A) * SEA_CELL / SMOOTH) ** 2)), s = w.reduce((a, b) => a + b); return w.map((v) => v / s); })();
// a tile's middle, and its square's corner (the bird sets out over the middle of one)
export const seaMiddle = (i, j) => [i * SEA_TILE, j * SEA_TILE], seaCorner = (i, j) => [i * SEA_TILE - SEA_W / 2, j * SEA_TILE - SEA_W / 2];
export const seaIndex = (v) => Math.floor(v / SEA_TILE + 0.5);

export function seaTile(i, j) {
  const [x0, z0] = seaCorner(i, j), n = SEA_N, m = n + 2 * A, gi = x0 / SEA_CELL - 1, gj = z0 / SEA_CELL - 1, col = new Float32Array(m * m * 4);
  fillColumns(SEA_CELL, 0, gi - A, gj - A, m, m, col);
  const heap = new Float32Array(m * m), once = new Float32Array(n * m), map = new Float32Array(n * n * 3);
  for (let k = 0; k < m * m; k++) heap[k] = col[4 * k] - col[4 * k + 3];
  for (let b = 0; b < m; b++) for (let a = 0; a < n; a++) { let s = 0; for (let k = 0; k <= 2 * A; k++) s += W[k] * heap[b * m + a + k]; once[b * n + a] = s; }
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
    let s = 0; for (let k = 0; k <= 2 * A; k++) s += W[k] * once[(b + k) * n + a];
    const c = (b + A) * m + a + A, q = 3 * (b * n + a);
    map[q] = col[4 * c + 3] + KEPT * s; map[q + 1] = heap[c] - KEPT * s; map[q + 2] = restAt((gi + a + 0.5) * SEA_CELL, (gj + b + 0.5) * SEA_CELL);
  }
  return map;
}
