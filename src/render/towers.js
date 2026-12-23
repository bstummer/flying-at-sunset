// The towers around the bird, grown (render/grow.js): which there are, what of them is grown, and what the bakes put in for each
//
// The world's worker says where towers stand, how high, how old and in what wind (world/queries.js, towerOrders); world/plans.js
// makes each one's plan. A tower is grown coarse (far) before the middle clipmap level takes it in, some 50 km off, and
// again with a finer end (near) before the near level does. The bake (render/stream.js) takes a tower's shape in place of the
// bubbles the world has for it; one not grown yet stays the bubbles', and is baked in once it is.

import { params } from '../core/params.js';
import { request } from '../core/world.js';
import { clamp } from '../math.js';
import { plan, SEA } from '../world/plans.js';
import { drop } from './gpu.js';
import { grow, growing, growSome } from './grow.js';
import { keepSea, seaOut, seaWanted } from './seatiles.js';
import { stock, stockFrom, stockWants } from './stock.js';

// m from the bird: how far towers are asked for, grown coarse, grown fine, and forgotten; how far it flies before it asks again
// (?allgrown: as far as the levels' windows go, corners and all, so that what a level holds depends on the place alone: tools/checks.js streaming)
const [ASK, FAR, NEAR, DROP] = params.allgrown ? [92000, 86000, 34000, 1e9] : [60000, 55000, 27000, 80000], AGAIN = 2000;
const MIDDLE = 60000;           // m round the world's middle: the stock's towers are the nearest of these
const FINE = 36;                // the coarse steps a near tower's fine end takes the place of
const towers = new Map();       // by id: { id, o: its order, far, near: its shapes (render/grow.js; f: how much larger they stand in the world, to be as high as asked) }
let now = null;                 // what is growing (wanted)
// the towers asked for, where the bird is and where it looks, whom to tell
let asked = null, here = [0, 0], ahead = [0, -1], onGrown = () => {}, middle = null;   // (middle: the asking for the stock's)
export const towerStats = { asked: 0, far: 0, near: 0, late: 0 };
// fn(id, stage): called as a tower's shape is grown
export function setOnGrown(fn) { onGrown = fn; }

const dist = (t) => Math.hypot(t.o.x - here[0], t.o.z - here[1]);
// once a frame, at the bird (yaw: where it looks, 0 toward -z): ask for what stands around, forget what is far behind
export function keepTowers(x, z, yaw) {
  if (params.nogrid) return;   // (a software GPU's frame: the bubbles' towers)
  here = [x, z]; ahead = [Math.sin(yaw), -Math.cos(yaw)];
  keepSea(x, z, yaw);
  // (the stock's, whatever the bird is near: render/stock.js)
  middle ??= request({ kind: 'towers', x: 0, z: 0, R: MIDDLE });
  if (middle.reply && !middle.took) { middle.took = true; for (const o of stockFrom(middle.reply.towers)) if (!towers.has(o.id)) towers.set(o.id, { id: o.id, o, far: null, near: null }); }
  if (asked?.reply) {
    for (const o of asked.reply.towers) if (!towers.has(o.id)) towers.set(o.id, { id: o.id, o, far: null, near: null });
    asked.took = true;
  }
  if (!asked || (asked.took && (asked.R < ASK || Math.hypot(x - asked.at[0], z - asked.at[1]) > AGAIN))) {
    // (at the start those close by first: the worker is still busy with the world)
    const far = asked?.far; asked = far ?? request({ kind: 'towers', x, z, R: towerStats.asked ? ASK : NEAR }); asked.R = far || towerStats.asked ? ASK : NEAR;
    if (asked.R < ASK) asked.far = request({ kind: 'towers', x, z, R: ASK }); asked.at = [x, z]; towerStats.asked++;
    for (const [id, t] of towers) {
      if (t.near && dist(t) > NEAR + 14000 && !params.allgrown) { drop(t.near.tex); t.near = null; }
      if (dist(t) > DROP && !stockWants('towers', id)) { if (t.far) drop(t.far.tex); towers.delete(id); }
    }
  }
}
// what the first frame and the tests wait for: what stands close by, or in sight as far as the middle level is shown; a
// near tower's fine end where its cloud comes within the near level's reach (chunks/clip.wgsl, levelAt). The rest while the bird flies.
const CLOSE = 20000, SIGHT = 0.5, SHOWN = 47000, REACH = 15500;
function first({ t, stage }) {
  if (params.allgrown || (stage === 'far' && stockWants('towers', t.id))) return true;
  const d = dist(t);
  if (stage === 'near') return d - 0.6 * t.o.H < REACH;
  return d < CLOSE || (d < SHOWN && (t.o.x - here[0]) * ahead[0] + (t.o.z - here[1]) * ahead[1] > SIGHT * d);
}
// what is to be grown yet: { p: how pressing (the least first: a near tower's fine end, then the far ones, those ahead before those
// behind), first: whether the first frame waits for it, plan, done(its shape) }
function wanted() {
  const out = [];
  for (const t of towers.values()) {
    const d = dist(t), front = (t.o.x - here[0]) * ahead[0] + (t.o.z - here[1]) * ahead[1] > 0.3 * d, stage = !t.far ? (d < FAR || stockWants('towers', t.id) ? 'far' : null) : !t.near && d < NEAR ? 'near' : null;
    if (!stage) continue;
    const f = first({ t, stage }), c = t.far;
    out.push({
      first: f, fine: stage === 'near', p: d + (stage === 'far' ? (front ? 0 : 20000) : (front ? 0 : 8000) + (f ? 0 : 60000)),
      // (the fine end: as far as the coarse run went, and as high and as broad as that came out)
      plan: () => (stage === 'far' ? plan(t.o) : { ...plan(t.o), steps: c.steps, rests: c.rests, top: c.top, taper: c.taper, fine: Math.min(FINE, c.steps) }),
      done: (s) => { s.f = clamp(t.o.H / s.top, 0.75, 1.35); t[stage] = s; towerStats[stage]++; if (stage === 'far') stock('towers', t.id, s, t.o); onGrown(t, stage); },
    });
  }
  return out;
}
// whether any of that is still to be grown
export const towersOut = () => !params.nogrid && (!asked?.reply || !asked.took || !middle.took || asked.R < ASK || seaOut() || now?.first || [...wanted(), ...seaWanted()].some((w) => w.first));
// up to `room` ms of growing (render/grow.js), the towers' and the sea's (render/seatiles.js), one at a time; returns what it should take on the
// NVIDIA laptop. start: what the first frame waits for before all else, and of that the towers' fine ends last, 2 s each
export function growTowers(room, start = false) {
  if (!growing()) {
    const w = [...wanted(), ...seaWanted()].sort((a, b) => (start && (b.first - a.first || (a.fine ?? false) - (b.fine ?? false))) || a.p - b.p)[0]; if (!w) return 0;
    now = w; grow(w.plan()).then((s) => { now = null; w.done(s); });
  }
  return growSome(room);
}
// every tower whose cloud may lie within `pad` m of a box: [{ t, r }]
export function towersOver(x0, z0, x1, z1, pad) {
  const out = [];
  for (const t of towers.values()) {
    const s = t.near ?? t.far, r = Math.max(t.o.wide + 1500, s ? 0.71 * s.size[0] * s.f : 0) + pad;
    if (t.o.x + r > x0 && t.o.x - r < x1 && t.o.z + r > z0 && t.o.z - r < z1) out.push(t);
  }
  return out;
}
// a shape's place in the world, for the bake (shaders/tower-in.wgsl)
export const placeOf = (t, s) => ({
  tSim: s.tex, simO: [t.o.x, t.o.y0, t.o.z, s.R * s.f], simS: [...s.size.map((v) => v * s.f), (s.y0 - SEA) * s.f], simT: [Math.cos(t.o.turn), Math.sin(t.o.turn), s.taper, s.top * s.f],
});
