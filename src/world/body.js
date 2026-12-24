// Roughly where a grown tower's cloud is, without growing it: a column
//
// The simulation makes a tower's shape on the GPU (render/grow.js); the world only says where it stands, how high, and in what
// wind. What has to know about its cloud before that, or away from the GPU, asks this column: the draw of the start
// (world/cells.js), the test views (flight/presets.js), and the rising air until the GPU has measured how far the cloud really is
// (world/queries.js, liftAt). It is the mean of 40 grown towers: its widths up its height, and how far its upper half stands downwind
// of its foot. A tower's own cloud goes some hundreds of metres in and out of it.
//
// A tower: { x, z, y0: its sea's height, H: its own over that (m), shear: the wind from its foot to its head (m/s), turn: where that blows }.

import { clamp, lerp, smoothstep } from '../math.js';

// its radius at 0, 0.1 .. 1 of its height, for one of 6 km (km); a higher one is broader, though not by as much
const WIDE = [2.1, 2.2, 2.08, 1.85, 1.72, 1.6, 1.5, 1.43, 1.24, 0.87, 0.4], GROWS = 0.85;
const LEAN = 0.038;            // of its height, how far its upper half stands downwind, for each m/s of shear
export const SHEAR_MOST = 3.5; // m/s: the most a tower is grown in (world/plans.js): in more, it hangs over
// at height y (m): how far its middle lies from (t.x, t.z), and its radius
export function sectionAt(t, y) {
  const f = clamp((y - t.y0) / t.H, 0, 1), i = Math.min(Math.floor(f * 10), 9), off = LEAN * t.H * Math.min(t.shear, SHEAR_MOST) * smoothstep(0.15, 0.55, f);
  return { x: Math.cos(t.turn) * off, z: Math.sin(t.turn) * off, r: 1000 * Math.pow(t.H / 6000, GROWS) * lerp(WIDE[i], WIDE[i + 1], f * 10 - i) };
}
// how far (x, y, z) is from it (m; below 0 inside, where it is the way out sideways)
export function bodyDist(t, x, y, z) {
  const s = sectionAt(t, y), d = Math.hypot(x - t.x - s.x, z - t.z - s.z) - s.r, up = y - t.y0 - t.H;
  return up > 0 ? Math.hypot(Math.max(d, 0), up) : d;
}
// how far from its middle its cloud may go at all, stray billows too (the widest box the simulation grows it in; m)
export const reachOf = H => 0.52 * H + 2100;
