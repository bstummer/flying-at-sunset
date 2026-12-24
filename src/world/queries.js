// What the flight, the camera and the test views ask of the world
//
// seaSurfaceAt(x, z): hb, the sea's level; hs, with its domes (cloudTopAt); and the floor the bird
// skims, min(hs, hb + 330) (seaTopAt): heaps piled higher may be flown into. towerDistAt: roughly
// how far the nearest tower's cloud is (where presets may go); towersNear: the towers (world/cells.js);
// liftAt: the air rising around living towers.
// The domes come from the world's cells, grown as needed; the page, whose world grows in a worker,
// hands over the domes it has around the bird instead (setDomeSource, core/world.js): the same ones
// in the same order, so the same surface.

import { lerp, smoothstep } from '../math.js';
import { seaLevelAt } from './air.js';
import { bodyDist } from './body.js';
import { domeBlend, domeHeightAt, smaxJS } from './shapes.js';
import { forEachDome, forEachTower } from './cells.js';

// the sea surface the bird skims (heaps piled high above it may be entered) and the full top
let domesAt = (x, z, fn) => forEachDome(x, z, x, z, fn);
// fn(x, z, each): calls each(d) for every dome forEachDome(x, z, x, z) calls it for, in its order
export function setDomeSource(fn) { domesAt = fn; }
export function seaSurfaceAt(x, z) {
  const hb = seaLevelAt(x, z);
  let hs = hb;
  domesAt(x, z, d => { const v = domeHeightAt(d, x, z); if (v > -1e8) hs = smaxJS(hs, v, domeBlend(d.h)); });
  return { hb, hs, floor: Math.min(hs, hb + FREE) };
}
// (m over the sea's level: how high the clouds are that keep the bird up; what stands higher may be flown into)
const FREE = 330;
export const skimTopAt = (x, z) => seaLevelAt(x, z) + FREE;
export const seaTopAt = (x, z) => seaSurfaceAt(x, z).floor;
export const cloudTopAt = (x, z) => seaSurfaceAt(x, z).hs;
// roughly how far the nearest tower's cloud is (m; world/body.js; 1e9: none within reach)
export function towerDistAt(x, y, z, reach = 3000) {
  let d = 1e9;
  forEachTower(x - reach, z - reach, x + reach, z + reach, t => { d = Math.min(d, bodyDist(t, x, y, z)); });
  return d;
}
// The air rising around living towers (m/s), which carries the bird up their flanks and through
// them: a tower's own (cells.js: its strength while it lives) in and beside its cloud, fading out
// LIFT_REACH from it, over its head and under the ceiling. How far the cloud is the GPU's probe has
// measured (seen: m, render/probe.js): no air rises where there is none, and all of it does where what is
// near is the tower. The probe doesn't say what it saw: is the sea as near as that (or, a tower's head from
// afar, the tower's cloud nowhere about), the tower's column (world/body.js) says how far that is. So it does
// before the first reading and away from the GPU (seen: null), and where the probe sees no cloud close by: a grown shape
// knows how far its cloud is to LIFT_SEEN and little more (render/grow.js, R), so a kilometre reads as that too. The page's world
// sends the towers over the bird's patch (liftTowers; setLiftSource, core/world.js), as it does the domes.
export const LIFT_REACH = 1200, LIFT_NEAR = 4000;   // m: how far from its cloud; how far from its column cloud may still be a tower's
const LIFT_SEEN = 300;
const rising = d => smoothstep(LIFT_REACH, 150, d);
// the living towers whose rising air may reach into the box
export function liftTowers(x0, z0, x1, z1) {
  const out = [], m = LIFT_NEAR;
  forEachTower(x0 - m, z0 - m, x1 + m, z1 + m, t => { if (t.lift > 0) out.push({ x: t.x, z: t.z, y0: t.y0, H: t.H, shear: t.shear, turn: t.turn, lift: t.lift }); });
  return out;
}
let liftsAt = (x, z, fn) => { for (const t of liftTowers(x, z, x, z)) fn(t); };
// fn(x, z, each): calls each(t) for (at least) every tower liftTowers(x, z, x, z) gives
export function setLiftSource(fn) { liftsAt = fn; }
export function liftAt(x, y, z, seen = null) {
  // (whether what the probe saw is not the sea: that is farther off, by 300 m)
  const other = seen === null ? 0 : smoothstep(0, 300, y - skimTopAt(x, z) - seen), close = seen === null ? 0 : smoothstep(LIFT_SEEN, 0.6 * LIFT_SEEN, seen);
  let w = 0;
  liftsAt(x, z, t => {
    const d = bodyDist(t, x, y, z), top = t.y0 + t.H;
    if (t.lift <= w || d > LIFT_NEAR || y > top + 300) return;
    const near = Math.max(rising(d), other * smoothstep(LIFT_NEAR, 0.5 * LIFT_NEAR, d));
    w = Math.max(w, t.lift * near * (seen === null ? 1 : lerp(rising(Math.max(seen, d)), rising(seen), close)) * smoothstep(top + 300, top - 500, y));
  });
  return w * smoothstep(11600, 11000, y);
}
// What the simulation grows a tower from (render/towers.js): where it stands, its sea's height and its own over it (m), how
// far it is through its life (0..1.25), the wind from its foot to its head (m/s) and where that blows, its seed
export const towerId = t => `${t.x.toFixed(1)},${t.z.toFixed(1)}`;
export const towerOrders = (x, z, R) => towersNear(x, z, R).map(t => ({ id: towerId(t), x: t.x, z: t.z, y0: t.y0, H: t.H, u: t.cell.age / t.cell.life, shear: t.shear, turn: t.turn, seed: t.cell.seed }));
export function towersNear(x, z, R) {
  const out = [];
  forEachTower(x - R, z - R, x + R, z + R, t => { if (Math.hypot(t.x - x, t.z - z) < R) out.push(t); });
  return out;
}
