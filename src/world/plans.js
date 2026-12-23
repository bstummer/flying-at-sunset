// A tower's plan for the simulation (render/grow.js): its box, its air, and the warm patches of ground that feed it
//
// The weather says where a tower stands, how high it reaches, how far it is through its life and in what wind
// (world/queries.js, towerOrders); everything else is drawn from its seed, so no two are alike. Strong patches in the
// middle, fed one after another, send up its turrets: one core leads, up to two weaker ones may stand beside it along an
// axis of its own. Around them a heap of weaker, broader patches that comes a little later and lasts to the end, more on
// one side: the foot the tower stands on. (A plume widens as it climbs, by about a fifth of its height a side: the cores
// are slim. What the tower lifts sinks again beside it, warm and dry, and eats its foot: the box is wide.) An old tower is
// one whose patches have stopped: it lifts no further, dries and frays.
//
// Pure, and a function of the order alone: tests/plans.test.js.

import { clamp, lerp, mulberry32, PI } from '../math.js';
import { seaCorner, SEA_W } from './sea.js';

export const SEA = 1130;   // m: the sea of clouds over the simulation's ground
const HEAD = 1500;         // m of air over the head the box has at least
// the open air: how much warmer it gets (K a km), its damp at the ground (g/kg), the height over which that falls to a third (m)
const WARMER = 3.9, DAMP = 13.4, DAMP_H = 2400;
const LID = 1.05;          // where the air stops the tower, of its height
const SHEAR_MOST = 3.5;    // m/s from its foot to its head: in more, a tower hangs over

// order: { seed, H: its height over the sea (m), u: how far through its life (0..1.25), shear (m/s) }
export function plan({ seed, H, u, shear }) {
  const r = mulberry32(seed * 7919 + 17), around = (at, q) => { const a = r() * 2 * PI; return [at[0] + Math.cos(a) * q, at[1] + Math.sin(a) * q]; };
  // the coarse grid: cells of 90 m for a tower of 2 km to 140 for one of 11, a step of the air's time to match
  const dx = Math.round(lerp(90, 140, clamp((H - 2000) / 9000, 0, 1))), dt = dx / 12;
  const nx = clamp(Math.round((1.15 * H + 4600) / dx / 16) * 16, 48, 96), ny = clamp(Math.ceil((SEA + H + HEAD) / dx / 8) * 8, 32, 112);
  // how long it takes to rise that high (s, about: it ends when it is up there), and how long an old one has rested since
  const T = 260 + 0.185 * H, rest = 180 * Math.max(0, u - 0.9) / 0.35, W = nx * dx, s = H / 6000, k = s ** 0.7, patches = [];
  // a patch: its middle (m from the box's), radius, strength, when it comes and goes (s)
  const put = ([x, z], rad, strength, from, to) => patches.push(W / 2 + x, W / 2 + z, rad, strength, from, to, 0, 0);
  const girth = Math.max(s ** 0.6, 0.45), axis = r() * 2 * PI, long = 1 + 0.6 * r(), side = r() < 0.5 ? 1 : -1, two = r() < 0.4, three = two && r() < 0.35;
  // the cores: how far along the axis (m), how strong, their share of the patches
  const cores = [[0, 1, 1]];
  if (two) cores.push([side * lerp(1300, 2300, r()) * k, 0.78 + 0.1 * r(), 0.45]);
  if (three) cores.push([-side * lerp(1200, 2400, r()) * k, 0.68 + 0.1 * r(), 0.3]);
  const shares = cores.reduce((q, c) => q + c[2], 0);
  for (const [at, strength, share] of cores) {
    const n = Math.max(4, Math.round(18 * share / shares)), wide = 900 * k * Math.sqrt(share);
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt(r()), from = i / n * 0.6 * (0.7 + 0.6 * r()) * T;
      put(around([Math.cos(axis) * at, Math.sin(axis) * at], wide * q), 0.75 * (480 + 620 * r()) * girth, (0.8 + 0.4 * r()) * (1 - 0.4 * q * q) * strength, from, from + (0.3 + 0.36 * r()) * T);
    }
  }
  const lean = r() * 2 * PI, near = 900 * k, far = lerp(2700, 4200, r()) * k;
  for (let i = 0; i < 34; i++) {
    const a = r() < 0.5 ? lean + (r() + r() - 1) * 1.5 : r() * 2 * PI, w = r(), q = near + (far - near) * w;
    const x0 = Math.cos(a) * q * Math.sqrt(long), z0 = Math.sin(a) * q / Math.sqrt(long), f = Math.min(1, 0.4 * W / Math.hypot(x0, z0)), x = x0 * f, z = z0 * f;   // (within its box)
    put([x * Math.cos(axis) - z * Math.sin(axis), x * Math.sin(axis) + z * Math.cos(axis)], (520 + 480 * r()) * Math.max(girth, 0.5), 0.95 * (0.85 + 0.4 * r()) * (1 - 0.45 * w), (0.2 + 0.5 * r()) * T, 9e4);
  }
  return {
    seed: seed % 65536, dx, dt, cells: [nx, ny, nx], patches, H, wide: 0.4 * W,
    steps: Math.round((1.5 * T + rest) / dt), rest: Math.round(rest / dt),   // (the most it may take; an old one's rest)
    stop: (u > 0.9 ? 0.88 : 0.97) * H,                                     // (it stops growing up there: an old one drifts on)
    air: [WARMER, DAMP, DAMP_H, SEA + LID * H], shear: Math.min(shear, SHEAR_MOST),
    reach: 2000 * k,                                                       // (what hangs together with its foot this near its middle stays)
  };
}

// ---- the sea of clouds: a tile's plan (world/sea.js: its place, and the map that comes with it)
export const DECK = 832;   // m: the deck's top over the tile's ground
export function seaPlan(i, j) {
  const [x, z] = seaCorner(i, j), dx = 128;
  return { seed: 5, dx, dt: dx / 7, cells: [SEA_W / dx, 24, SEA_W / dx], patches: [], sea: [x, z, DECK, 1.5], full: DECK - 60, air: [7.5, 17.8, 4000, 0.7], shear: 0, steps: 42 };
}
