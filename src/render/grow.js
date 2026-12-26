// Growing the towers and the sea: a simulation of moist air on the GPU, a slice a frame (shaders/grow.js)
//
// Warm damp air at the ground rises, condenses, is warmed by it and climbs on, and tears as dry air mixes in (Boussinesq,
// a staggered grid, MacCormack advection, a multigrid's pressure). A job (grow(plan)) is a tower's plan (world/plans.js): its
// box, its air and the warm patches that feed it. It runs on a coarse grid (GRIDS[1]); a job for the near clouds goes over to one
// twice as fine for its last part, whose billows come from the finer grid while the tower stays the coarse one's. Then the
// cloud's shape: cracks closed, what the clipmaps' cells can't hold left out (a ball rolled along the inside), what
// hangs in dry air gone, and the distance to its surface with the air's liveliness, 8 bits each, in a texture of its own.
// A tile of the sea (workSea) is a job too: a layer of damp air under a lid, already cloud at its top, fed by small warm patches
// all over and stronger ones where its map wants heaps (world/sea.js); all its noise lies in the world, so neighbours grow alike
// where they overlap.
//
// A job is a list of dispatches (work), none longer than about SLAB cells; growSome(room) runs as many as fit in `room` ms, estimated
// by COST and scaled by what they take on this GPU (GROWS). What comes out doesn't depend on where the slices fall.

import { params } from '../core/params.js';
import { buffer, bindGroup, compute, device, enc, hooks, makeRoom, texture, uniforms } from './gpu.js';
import { bakeScale } from './bakescale.js';
import { SEA } from '../world/plans.js';
import * as S from '../shaders/grow.js';

const TU = GPUTextureUsage, F16 = 'rgba16float';
const pipe = (name, cs, writes = [], constants) => compute('grow ' + name, { cs, uniforms: S.U_GROW, writes, constants });
const P = {
  init: pipe('init', S.CS_GROW_INIT), adv1: pipe('carry', S.CS_GROW_ADV1), adv2: pipe('carry on', S.CS_GROW_ADV2), vel1: pipe('wind', S.CS_GROW_VEL1), vel2: pipe('wind on', S.CS_GROW_VEL2),
  air: pipe('air', S.CS_GROW_AIR), airSea: pipe('air over the sea', S.CS_GROW_AIR, [], { SEA: 1 }), force: pipe('force', S.CS_GROW_FORCE), div: pipe('divergence', S.CS_GROW_DIV, ['bGrD']), relax: pipe('relax', S.CS_GROW_RELAX, ['bGrP']),
  down: pipe('down', S.CS_GROW_DOWN, ['bGrP', 'bGrD']), up: pipe('up', S.CS_GROW_UP, ['bGrP']), proj: pipe('project', S.CS_GROW_PROJ), finer: pipe('finer', S.CS_GROW_FINER),
  seed: pipe('seed', S.CS_GROW_SEED, ['bGrD']), near: pipe('near', S.CS_GROW_NEAR, ['bGrD']), far: pipe('far', S.CS_GROW_FAR, ['bGrP']), flood: pipe('flood', S.CS_GROW_FLOOD, ['bGrP', 'bGrD']), out: pipe('out', S.CS_GROW_OUT, ['bGrOut']), tally: pipe('tally', S.CS_GROW_TALLY, ['bGrTop']),
};
// what a dispatch costs (ns a cell, on one NVIDIA laptop's GPU), and any at all (ms)
const COST = { init: 0.2, adv1: 0.15, adv2: 0.35, vel1: 0.35, vel2: 0.9, air: 0.25, airSea: 0.3, force: 0.5, div: 0.1, relax: 0.06, down: 0.4, up: 0.15, proj: 0.12, finer: 0.2, seed: 0.1, near: 0.15, far: 0.05, flood: 0.15, out: 0.1, tally: 0.05 };
const EACH = 0.004, SLAB = 2.2e6;
const MOST = 900;   // dispatches a pass (each a slot of 256 bytes of the uniforms' buffer, which holds 4096)
export const GROWS = bakeScale();

// the grids: textures of n texels (a tower's box is as much of them as it needs)
// (V the wind, S the air: its warmth and damp, how buoyant it is, its cloud; X and Y what a step makes of them on the way)
const GRIDS = [{ n: [192, 224, 192] }, { n: [96, 112, 96] }];
let B = null;
// (made as the module loads, so that running out of memory is heard: render/gpu.js, keptFailed)
if (!params.nogrid) {
  for (const g of GRIDS) for (const k of ['V', 'S', 'X', 'Y']) g[k] = texture(g.n[0], g.n[1], F16, { depth: g.n[2], dim: '3d', usage: TU.TEXTURE_BINDING | TU.STORAGE_BINDING | TU.COPY_SRC });
  const [a, b, c] = GRIDS[0].n, N = a * b * c;
  // (the pressure and what drives it, on every grid of it; then the shape's distance: P and D by turns)
  B = { map: texture(1, 1, F16), p: buffer(Math.ceil(N * 8 / 7 / 64 + 8) * 256), d: buffer(Math.ceil(N * 8 / 7 / 64 + 8) * 256), at: buffer(128 * 32), top: buffer(256 * 4), read: device.createBuffer({ size: 1024, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }) };
}

// the pressure's grids of a box of n cells: cells, and where each starts in the buffer
function levels(n) { const out = []; for (let l = 0, a = n, at = 0; l < 6 && a.every((v) => v % 1 === 0 && v >= 3); l++) { out.push([...a, at]); at += a[0] * a[1] * a[2]; a = a.map((v) => v / 2); } return out; }

// ---- a job's dispatches: [pipeline, resources and uniforms, cells], or a function to run between passes
const ZERO = [0, 0, 0, 0];
// (the small eddies the grid wears away, put back; those stirred in at the cloud's edge, m/s^2)
const CONFINE = 0.05, STIR = 0.5;
function* step(j, g, n, dx, dt, t, first, old = 0) {
  const base = { n: [...n, dx], size: [...g.n, 0], now: [t, dt, j.seed, j.patches.length / 8], air: j.air, how: [j.shear, CONFINE, STIR, old], sea: j.sea ?? ZERO, lv: ZERO, lw: ZERO }, N = n;
  yield ['adv1', { ...base, tGrV: g.V, tGrS: g.S, oGrow: g.X }, N];
  yield ['adv2', { ...base, tGrV: g.V, tGrS: g.S, tGrH: g.X, oGrow: g.Y }, N];
  yield [j.sea ? 'airSea' : 'air', { ...base, tGrS: g.Y, oGrow: g.S, bGrAt: B.at, tGrMap: j.map ?? B.map }, N];
  yield ['vel1', { ...base, tGrV: g.V, oGrow: g.X }, N];
  yield ['vel2', { ...base, tGrV: g.V, tGrH: g.X, oGrow: g.Y }, N];
  yield ['force', { ...base, tGrV: g.Y, tGrS: g.S, oGrow: g.X }, N];
  yield ['div', { ...base, tGrV: g.X, bGrD: B.d }, N];
  const L = levels(n), half = (a) => [a[0] / 2 + 1, a[1], a[2]], pd = { ...base, bGrP: B.p, bGrD: B.d };
  function* relax(l, times) { for (let i = 0; i < times; i++) for (const c of [0, 1]) yield ['relax', { ...pd, lv: L[l], now: [c, 0, 0, 0] }, half(L[l])]; }
  function* cycle(l) {
    if (l === L.length - 1) { yield* relax(l, 4); return; }
    yield* relax(l, 1); yield ['down', { ...pd, lv: L[l], lw: L[l + 1] }, L[l + 1]];
    yield* cycle(l + 1); yield ['up', { ...pd, lv: L[l], lw: L[l + 1] }, L[l]]; yield* relax(l, 1);
  }
  for (let c = 0; c < (first ? 3 : 1); c++) yield* cycle(0);
  yield ['proj', { ...base, tGrV: g.X, bGrP: B.p, oGrow: g.V }, N];
}
// the cloud's shape out of the grid g (its layers y0 .. y0 + ny), its distance clamped at R m
const FLOOR = 900, R = 640;    // m: the shape's lowest layer over the ground; how far from the surface its distance goes
const CLOSE = 50, OPEN = 75;   // m: cracks under twice that closed; what is under twice that thin left out
function* shape(j, g, n, dx) {
  // (from under the sea of clouds up; how the distance ends: R)
  const y0 = Math.round((j.sea ? SEA_FLOOR : FLOOR) / dx / 2) * 2, ny = Math.round(j.cells[1] * j.dx / dx) - y0, m = [n[0], ny, n[2]], lv = [...m, y0], base = { n: [...n, dx], size: [...g.n, 0], now: ZERO, air: ZERO, sea: ZERO, lw: ZERO, lv }, a = B.p, b = B.d;
  function* distance(from, W, plus) {
    yield ['seed', { ...base, how: from, tGrS: g.S, bGrP: a, bGrD: b }, m];
    yield ['near', { ...base, how: [0, W, 0, 0], bGrP: b, bGrD: a }, m]; yield ['near', { ...base, how: [1, W, 0, 0], bGrP: a, bGrD: b }, m]; yield ['near', { ...base, how: [2, W, 0, 0], bGrP: b, bGrD: a }, m];
    yield ['far', { ...base, how: [0, W, plus, 0], bGrP: a }, m];
  }
  const rc = CLOSE / dx, ro = OPEN / dx, W = Math.ceil(ro + rc) + 3;
  yield* distance([0, 0, 0, j.sea ? (j.full - y0 * dx) / dx : 0], W, 0);
  yield* distance([1, -1, rc, 0], W, rc);         // (as far out as rc, then back)
  yield* distance([1, -1, -ro, 0], W, -ro);       // (as far in as ro, then out again)
  const fl = { ...base, bGrP: a, bGrD: b };
  if (!j.sea) {
    yield ['flood', { ...fl, how: [3, (SEA + 500) / dx - y0, j.reach / dx, 0] }, m];
    for (let k = 0; k < 7; k++) for (const x of [1, 0, 2]) yield ['flood', { ...fl, how: [x, 0, 0, 0] }, m];
    yield ['flood', { ...fl, how: [4, 0, 0, 0] }, m];
  }
  yield* distance([1, -1, 0, 0], Math.ceil((j.sea ? R + 2550 : R) / dx), 0);
  const row = Math.ceil(n[0] * 2 / 256) * 64;
  yield ['out', { ...base, how: [R, row, j.sea ? 2550 : 0, 0], tGrV: g.V, bGrP: a, bGrOut: b }, [n[0] / 2, ny, n[2]]];
  yield () => {
    const t = texture(n[0], ny, 'rg8unorm', { depth: n[2], dim: '3d', usage: TU.TEXTURE_BINDING | TU.COPY_DST | TU.COPY_SRC });
    enc().copyBufferToTexture({ buffer: b.buf, bytesPerRow: row * 4, rowsPerImage: ny }, { texture: t.tex }, [n[0], ny, n[2]]);
    // (the box: metres across, up and along, its floor's height over the ground, the distance's reach)
    j.made.push({ top: j.top, taper: j.taper, steps: j.ran, rests: j.rests, deck: j.sea?.[2], tex: t, size: [n[0] * dx, ny * dx, n[2] * dx], y0: y0 * dx, R, dx });
  };
}
// how high the cloud stands (m over the sea; up from the sea, the layers with 300 x 300 m of it), read back: the job waits for it
function* tally(j, g, n, dx) {
  yield () => enc().clearBuffer(B.top.buf);
  yield ['tally', { n: [...n, dx], size: [...g.n, 0], now: ZERO, air: ZERO, sea: ZERO, how: [j.wide / dx, 0, 0, 0], lv: ZERO, lw: ZERO, tGrS: g.S, bGrTop: B.top }, n];
  yield () => { enc().copyBufferToBuffer(B.top.buf, 0, B.read, 0, 1024); j.wait = 'copied'; };
  let k = Math.ceil((SEA + 200) / dx); while (k < n[1] && j.layersNow[k] * dx * dx >= 9e4) k++;
  return k * dx - SEA;
}
// Rising air spreads as it climbs, and what stands on a narrower foot looks like a mushroom: how much the shape is drawn in toward its head
// and out toward its foot (0: not at all; 0.5: a quarter each), as little as leaves no part much wider than what carries it
function taperOf(area, dx, top) {
  const at = (h) => Math.round((SEA + h) / dx), w = []; for (let h = 200; h < top; h += dx) { let a = 0; for (let k = -2; k <= 2; k++) a += area[at(h) + k] ?? 0; w.push(Math.sqrt(a)); }
  for (let t = 0; ; t += 0.05) { let lo = Infinity, worst = 1; w.forEach((v, i) => { const x = v * (1 + t * (0.5 - (200 + i * dx) / top)); lo = Math.min(lo, x); worst = Math.max(worst, x / lo); }); if (worst < 1.08 || t >= 0.55) return t; }
}
const CHECK = 10, HEAD = 2400;   // steps between two looks at how high it is; m of air over it
// a tile of the sea: its deck's top over the ground, all of it cloud under `full`, its shape's lowest layer (m)
const SEA_FLOOR = 512;
function* workSea(j) {
  const c = GRIDS[1], n = j.cells, dx = j.dx, dt = j.dt, sea = j.sea, still = { now: [0, dt, j.seed, 0], air: j.air, how: ZERO, sea, lv: ZERO, lw: ZERO };
  yield () => enc().clearBuffer(B.p.buf, 0, 8 * n[0] * n[1] * n[2]);
  yield ['init', { ...still, n: [...n, dx], size: [...c.n, 0], oGrow: c.V, oGrow2: c.S }, n];
  const to = j.steps - (j.fine ?? 0);
  for (let k = 0; k < to; k++) yield* step(j, c, n, dx, dt, k * dt, k === 0);
  if (!j.fine) { yield* shape(j, c, n, dx); return; }
  const f = GRIDS[0], q = n.map((v) => 2 * v);
  yield ['finer', { ...still, n: [...n, dx], size: [...c.n, 0], tGrV: c.V, tGrS: c.S, oGrow: f.V, oGrow2: f.S }, q];
  yield () => enc().clearBuffer(B.p.buf, 0, Math.min(B.p.size, 8 * q[0] * q[1] * q[2]));
  for (let k = 0; k < 2 * j.fine; k++) yield* step(j, f, q, dx / 2, dt / 2, to * dt + k * dt / 2, k === 0);
  yield* shape(j, f, q, dx / 2);
}
function* work(j) {
  if (j.sea) { yield* workSea(j); return; }
  const c = GRIDS[1], n = j.cells, dx = j.dx, dt = j.dt, fineFrom = j.fine ? j.steps - j.fine : Infinity;
  yield () => { device.queue.writeBuffer(B.at.buf, 0, new Float32Array(j.patches)); enc().clearBuffer(B.p.buf, 0, 4 * n[0] * n[1] * n[2] * 2); };
  yield ['init', { n: [...n, dx], size: [...c.n, 0], now: [0, dt, j.seed, 0], air: j.air, how: [j.shear, 0, 0, 0], sea: ZERO, lv: ZERO, lw: ZERO, oGrow: c.V, oGrow2: c.S }, n];
  const to = Math.min(j.steps, fineFrom);
  // (a coarse run ends once the cloud is as high as the weather has it, or its time is over, then rests as old as it is; a fine one
  // goes as far as the coarse one went)
  // (only as high as the cloud has got, and HEAD over it, is worked on: the pressure starts afresh in a taller box)
  // (from `rests` on it is an old cloud's: nothing feeds it any more, it lifts no further and dry air frays it)
  let rests = j.fine ? j.rests : Infinity, end = to, k = 0, m = [n[0], Math.min(n[1], 40), n[2]], fresh = true;
  for (; k < end; k++) {
    yield* step(j, c, m, dx, dt, k * dt, fresh, k >= rests ? 1 : 0); fresh = false;
    if (k % CHECK !== CHECK - 1) continue;
    const top = yield* tally(j, c, m, dx), up = Math.min(n[1], Math.ceil((SEA + top + HEAD) / dx / 8) * 8);
    if (up > m[1]) { m = [n[0], up, n[2]]; fresh = true; yield () => enc().clearBuffer(B.p.buf, 0, 8 * n[0] * n[1] * n[2]); }
    if (!j.fine && end === to && top >= j.stop) { rests = k + 1; end = Math.min(to, rests + j.rest); }
  }
  if (!j.fine) { j.ran = k; j.rests = rests; j.top = yield* tally(j, c, n, dx); j.taper = taperOf(j.layersNow, dx, j.top); yield* shape(j, c, n, dx); return; }
  const f = GRIDS[0], q = n.map((v) => 2 * v);
  yield ['finer', { n: [...n, dx], size: [...c.n, 0], now: ZERO, air: j.air, how: ZERO, sea: ZERO, lv: ZERO, lw: ZERO, tGrV: c.V, tGrS: c.S, oGrow: f.V, oGrow2: f.S }, q];
  yield () => enc().clearBuffer(B.p.buf, 0, 8 * q[0] * q[1] * q[2] > B.p.size ? B.p.size : 8 * q[0] * q[1] * q[2]);
  for (let k = 0; k < 2 * j.fine; k++) yield* step(j, f, q, dx / 2, dt / 2, to * dt + k * dt / 2, k === 0, to + k / 2 >= j.rests ? 1 : 0);
  yield* shape(j, f, q, dx / 2);
}

// ---- running them
const queue = [];
export const growReady = () => Object.values(P).every((p) => p.pipe);
export const growing = () => queue.length;
// a tower's plan -> a promise of its shape (its job: the how manieth that was grown)
export function grow(plan) { const j = { ...plan, made: [] }; queue.push(j); return new Promise((done) => { j.done = done; }); }
export const growStats = { ms: 0, jobs: 0, dispatches: 0 };
// up to `room` ms of work (estimated for the NVIDIA laptop); returns what it should take there
export function growSome(room) {
  let est = 0, cp = null, left = 0;   // (left: how many more dispatches the open pass has room for)
  const close = () => { if (cp) { cp.end(); cp = null; } };
  while (est < room && queue.length) {
    const j = queue[0]; j.it ??= work(j);
    if (j.wait) {   // (what it asked to read back: mapped once the frame that copied it is submitted)
      if (j.wait === 'copied') { j.wait = 'mapping'; B.read.mapAsync(GPUMapMode.READ).then(() => { j.layersNow = new Uint32Array(B.read.getMappedRange().slice(0)); B.read.unmap(); j.wait = null; }); }
      break;
    }
    if (!j.now) { const r = j.it.next(); if (r.done) { close(); queue.shift(); j.made[0].job = ++growStats.jobs; j.done(j.made[0]); continue; } j.now = r.value; j.z = 0; }
    if (typeof j.now === 'function') { close(); j.now(); j.now = null; if (j.wait) break; continue; }   // (read back in a later call: once this one's commands are submitted)
    const [name, vals, n] = j.now, flat = name === 'flood', a = flat ? vals.how[0] % 3 : 0, op = vals.how[0];
    const p = P[name]; let groups, cells;
    if (flat) { const ax = op > 2 ? 1 : op, u = ax === 0 ? 1 : 0, v = ax === 2 ? 1 : 2; groups = [Math.ceil(n[u] / 8), Math.ceil(n[v] / 8), 1]; cells = n[0] * n[1] * n[2]; j.z = n[2]; } else {
      const per = n[0] * n[1], nz = Math.max(4, Math.floor(SLAB / per / 4) * 4), z = Math.min(nz, n[2] - j.z);
      vals.size = [vals.size[0], vals.size[1], vals.size[2], j.z]; groups = [n[0], n[1], z].map((v) => Math.ceil(v / 4)); cells = per * z; j.z += z;
    }
    if (!left) close();
    if (!cp) { makeRoom(MOST * 256); left = MOST; cp = enc().beginComputePass({ timestampWrites: hooks.timestamps ? hooks.timestamps() : undefined }); }
    const off = uniforms(p, vals); cp.setPipeline(p.pipe); cp.setBindGroup(0, bindGroup(p, vals), off); cp.dispatchWorkgroups(...groups); left--;
    est += EACH + cells * COST[name] * 1e-6 * (name === 'near' ? vals.how[1] / 8 : 1); growStats.dispatches++;
    if (j.z >= n[2]) j.now = null;
  }
  close();
  growStats.ms += est;
  return est;
}
