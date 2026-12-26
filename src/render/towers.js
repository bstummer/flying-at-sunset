// The towers around the bird, grown (render/grow.js): which there are, what of them is grown, and what the bakes put in for each
//
// The world's worker says where towers stand, how high, how old and in what wind (world/queries.js, towerOrders); world/plans.js
// makes each one's plan. A tower is grown coarse (far) before the middle clipmap level takes it in, some 50 km off, and
// again with a finer end (near) before the near level does. One not grown yet has a shape of the stock's (render/stock.js) in the bakes
// (render/stream.js), its own once it is.

import { params, TEST } from '../core/params.js';
import { request } from '../core/world.js';
import { clamp } from '../math.js';
import { reachOf as mostOf } from '../world/body.js';
import { plan, SEA } from '../world/plans.js';
import { drop } from './gpu.js';
import { T } from './setup.js';
import { grow, growing, growSome } from './grow.js';
import { keepSea, seaOut, seaTiles, seaWanted } from './seatiles.js';
import { layerAt, shapeOf, stock, stockFrom, stockWants, stockWhole } from './stock.js';

// m from the bird: how far towers are asked for, grown coarse, grown fine, and forgotten; how far it flies before it asks again
// (?allgrown: as far as the levels' windows go, corners and all, so that what a level holds depends on the place alone: tools/checks.js streaming)
const [ASK, FAR, NEAR, DROP] = params.allgrown ? [92000, 86000, 34000, 1e9] : [60000, 55000, 27000, 80000], AGAIN = 2000;
const MIDDLE = 60000;           // m round the world's middle: the stock's towers are the nearest of these
const FINE = 36;                // the coarse steps a near tower's fine end takes the place of
const towers = new Map();       // by id: { id, o: its order, far, near: its shapes (render/grow.js; f: how much larger they stand in the world, to be as high as asked), lent: the stock's it has till then }
let now = null;                 // what is growing (wanted)
// the towers asked for, where the bird is and where it looks, whom to tell
let asked = null, here = [0, 0], ahead = [0, -1], onGrown = () => {}, onKnown = () => {}, middle = null;   // (middle: the asking for the stock's)
export const towerStats = { asked: 0, far: 0, near: 0, late: 0 };
// known(t): called as a tower is first heard of; fn(t, stage): as its shape is grown
export function setOnGrown(fn, known) { onGrown = fn; onKnown = known; }

const dist = (t) => Math.hypot(t.o.x - here[0], t.o.z - here[1]);
const add = (o) => { const t = { id: o.id, o, far: null, near: null, lent: null }; towers.set(o.id, t); onKnown(t); };
// once a frame, at the bird (yaw: where it looks, 0 toward -z): ask for what stands around, forget what is far behind
export function keepTowers(x, z, yaw) {
  if (params.nogrid) return;   // (a software GPU's frame: none)
  here = [x, z]; ahead = [Math.sin(yaw), -Math.cos(yaw)];
  keepSea(x, z, yaw);
  // (the stock's, whatever the bird is near: render/stock.js)
  middle ??= request({ kind: 'towers', x: 0, z: 0, R: MIDDLE });
  if (middle.reply && !middle.took) { middle.took = true; for (const o of stockFrom(middle.reply.towers)) if (!towers.has(o.id)) add(o); }
  if (asked?.reply) {
    for (const o of asked.reply.towers) if (!towers.has(o.id)) add(o);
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
// (tests: the shapes grown after the first `jobs`, the towers' and the sea's, gone again: main.js, again)
export function dropGrownSince(jobs) {
  for (const c of [...towers.values(), ...seaTiles()]) for (const stage of ['near', 'far']) if (c[stage]?.job > jobs) { drop(c[stage].tex); c[stage] = null; }
}
// up to `room` ms of growing (render/grow.js), the towers' and the sea's (render/seatiles.js), one at a time; returns what it should take on the
// NVIDIA laptop. start: what the first frame waits for before all else, and of that the towers' fine ends last, 2 s each
export function growTowers(room, start = false) {
  if (!growing()) {
    const w = [...wanted(), ...seaWanted()].sort((a, b) => (start && (b.first - a.first || (a.fine ?? false) - (b.fine ?? false))) || a.p - b.p)[0];
    // (tests: none but what a frame waits for: what else was grown while it waited for the worker hung on how quick that was, and the picture on it)
    if (!w || (TEST && !w.first)) return 0;
    now = w; grow(w.plan()).then((s) => { now = null; w.done(s); });
  }
  return growSome(room);
}
// the stock's shape a tower has until its own is grown (null: there is no stock); its for good only once the stock is whole: of
// half a stock it got another, by how quick the worker and the GPU were
export function lentTo(t) {
  const s = t.lent ?? shapeOf(t.o.H, t.o.seed);
  if (stockWhole()) t.lent = s;
  return s;
}
// how far a tower's cloud may go from its middle in a shape (m)
export const reachOf = (t, s) => (!s ? mostOf(t.o.H) : 0.71 * (s.box ? Math.max(Math.abs(s.box[0]), s.box[2]) : s.size[0] * s.f));
// every tower whose cloud may lie within `pad` m of a box
export function towersOver(x0, z0, x1, z1, pad) {
  const out = [];
  for (const t of towers.values()) {
    const r = Math.max(reachOf(t, t.near ?? t.far ?? lentTo(t)), reachOf(t, t.lent)) + pad;
    if (t.o.x + r > x0 && t.o.x - r < x1 && t.o.z + r > z0 && t.o.z - r < z1) out.push(t);
  }
  return out;
}
// whether the bird may see what lies within r m of a place (what a wide screen shows, and a turn of some 15 degrees more)
export function inView(x, z, r) { const dx = x - here[0], dz = z - here[1], d = Math.hypot(dx, dz); return d < r || Math.acos(Math.max(-1, Math.min(1, (dx * ahead[0] + dz * ahead[1]) / d))) - Math.asin(r / d) < 1.08; }
// a shape's place in the world, for the bake (shaders/tower-in.wgsl)
export const placeOf = (t, s) => (s.box ? {
  tSim: T.stock, simO: [t.o.x, t.o.y0, t.o.z, 0], simS: [...s.box, s.floor], simT: [...s.turned, s.taper, s.top], simK: [s.near, 0, 0.0105, 0.6], simL: layerAt(s.layer),
} : {
  tSim: s.tex, simO: [t.o.x, t.o.y0, t.o.z, 0], simS: [...s.size.map((v) => v * s.f), (s.y0 - SEA) * s.f], simT: [Math.cos(t.o.turn), Math.sin(t.o.turn), s.taper, s.top * s.f], simK: [2 * s.R * s.f, -s.R * s.f, 0.006, 0], simL: [0, 1],
});
