// The light grid (shaders/light.js): the light that reaches a point from all round, all of it but the sun's unscattered
// (the sky's, the sea's, the cloud's own scattered light), made by a solve over cells around the camera; all that is
// lit in or by the clouds takes it (chunks/lightgrid.wgsl): the trace along the view ray (shaders/trace.js), the mist and
// the bird (shaders/mist.js, shaders/probe.js). The light travels through a cloud this way, as in a path tracer: a
// tower's shade gets the gold diffused through its body and the sea's bounce (the prototype's step 5e: the look held at
// the near cells against its tracer's frames, 2.7 to 3.8 levels off).
//
// Four levels (LEVEL), each a window of NX × NZ columns around the camera, world-anchored on its own lattice, 512 m to
// 12.8 km high: 128 m cells out to 12.3 km, 256 m to 24.6 km, 512 m to 49 km, 1024 m to 98 km; a point takes the finest
// that holds it, faded over at its edge, and past the last a formula (LG_PAST). A level is baked anew once the camera has
// wandered off its middle, or clouds were grown late in its window, and begins only once the clipmaps it reads have settled.
//
// A bake is 0.5, 0.3, 0.2 or 0.1 s of the NVIDIA laptop's GPU: in one frame, a hitch. All four are made at once before
// the first frame (main.js shows nothing until the GPU is done with them); in flight one at a time in slices, RATE ms a
// second, the same share of the GPU at any frame rate, more once the camera has gone much farther than it may. A bake is a
// list of passes (stepsOf), any of them cut anywhere, its cells in an order that gives every slice its share of the clouds
// (chunks/lightsolve.wgsl, cellOf), so that COST, scaled by what the slices take on this GPU (LIGHT_BAKES), says how many
// fit. The near level's takes ~7 s, 0.5 km of flight at cruise, every 48 s, its window laid where the camera will be by then. It goes into spare layers of the texture and
// fades in over the old one (FADE): at once, a stretch of tower at the window's edge, 8 to 12 km off, changed by 20
// levels and more. Then it is copied into its own.
// Memory: the texture 81 MB (rgba16float), the open light's as much (rgba8snorm, twice the layers), the solve's buffers and its texture 226 MB (the near level's: they take turns).

import { params, TEST } from '../core/params.js';
import { COARSE } from '../core/page.js';
import { damp, smoothstep } from '../math.js';
import { bakeScale } from './bakescale.js';
import { buffer, device, dispatch, enc, flush, texture, TIMESTAMPS } from './gpu.js';
import { P, T } from './setup.js';
import { lately, LEVELS } from './stream.js';

const NX = 192, NZ = 192;
// The levels: lv, the clipmap level it reads (past its window the next; the last one lights the far clouds, and is made through them); h, its cells (m); K0, NY: its layers, the first
// (cells over 0 m) and how many; step: how far (cells) the camera may wander off its middle before it is baked anew; top: how
// much of the sun's light a cell takes in through its top face; miss, fade: how the trace takes its light (lgC, shaders/light.js)
const LEVEL = [
  { lv: 0, h: 128, K0: 4, NY: 96, step: 24, top: 1, miss: [0.061, 0.061, 0], fade: 1500 },
  { lv: 1, h: 256, K0: 2, NY: 48, step: 24, top: 0.5, miss: [0.076, 0.035, 0.162], fade: 3000 },
  { lv: 1, h: 512, K0: 1, NY: 24, step: 12, top: 0.2, miss: [0.140, 0.098, 0.293], fade: 8000 },
  { lv: 2, h: 1024, K0: 0.5, NY: 12, step: 8, top: 0.1, miss: [0.2, 0.1, 0.65], fade: 16000 },
];
// stale: s since a cloud in its window last took another shape in the clipmap levels it reads, under 0: none since it was baked;
// L0: a level's first layer in the texture; glim: how far in from the large shapes' surface a point is gathered (m: the skin's
// furthest out at the grid's detail, 509 m, and two cells' diagonal); I0, J0: its window's first cell, valid once baked
export const LIGHT = LEVEL.map((g, k) => ({ ...g, k, L0: LEVEL.slice(0, k).reduce((n, q) => n + q.NY, 0), N: NX * g.NY * NZ, glim: 509 + 2 * Math.sqrt(3) * g.h, I0: 0, J0: 0, valid: false, bakes: 0, stale: -1 }));
// (a level baked anew goes into the texture's spare layers, as many as the near level's)
const SPARE = LEVEL.reduce((n, g) => n + g.NY, 0), LAYERS = SPARE + LEVEL[0].NY, N = LIGHT[0].N;
// the solve (the prototype's): sweeps of over-relaxation in the first solve, its factor, and those of each round of solve, source and gather,
// whose solves go on from the last one's answer (100 in each, twice the time, gave the same light within 0.4% in 99 cells of 100)
const SWEEPS = 60, OMEGA = 1.9, ROUNDS = [40, 40, 60];

const TU = GPUTextureUsage;
T.light = texture(NX, NZ, 'rgba16float', { depth: LAYERS, dim: '3d', usage: TU.TEXTURE_BINDING | TU.STORAGE_BINDING | TU.COPY_SRC | TU.COPY_DST });
// (the open light, chunks/lightgrid.wgsl's turned: the red's in the first LAYERS layers, the blue's in as many after them)
T.lightOpen = texture(NX, NZ, 'rgba8snorm', { depth: 2 * LAYERS, dim: '3d', usage: TU.TEXTURE_BINDING | TU.STORAGE_BINDING | TU.COPY_SRC | TU.COPY_DST });
// (one level's solve at a time: the near one's, the larger, sizes them)
const B = {
  bLgSig: buffer(N * 4), bLgBeam: buffer(N * 8), bLgPhi: buffer(N * 16), bLgGat: buffer(N * 28),
  bLgSky: buffer(8 * 16),
};
// (its cells' light as a source: a texture, as the gather reads it between them)
const emit = texture(NX, NZ, 'rgba16float', { depth: LEVEL[0].NY, dim: '3d', usage: TU.TEXTURE_BINDING | TU.STORAGE_BINDING });

// A bake's steps, in order: a pass, its groups of 64 cells (any stretch of them can go in a frame of its own: none reads
// what its own pass writes, a sweep's cells only those of the other parity), a sweep's parity
const stepsOf = (g) => {
  const all = g.N / 64, solve = (n) => Array.from({ length: 2 * n }, (_, s) => ['lgSolve', all, s & 1]);
  return [['lgSky', 1], ['lgDensity', all], ...[0, 1, 2].map((axis) => ['lgGap', all, axis]), ['lgBeam', all],
    // (the first solve takes the open sky's light alone; the sea's light it gives, then every face looking down too)
    ...solve(SWEEPS), ['lgDeck', 1], ...ROUNDS.flatMap((n) => [...solve(n), ['lgSource', all], ['lgGather', all]])];
};
// What a pass costs over a level's cells (ms the NVIDIA laptop's GPU took in slices, in flight, 2026-12-25, level by level), and any dispatch
const COST = {
  lgSky: [0.05, 0.05, 0.05, 0.05], lgDensity: [25, 30, 24, 22], lgGap: [6, 2.6, 1, 0.6], lgBeam: [27, 9, 6, 4], lgSolve: [0.37, 0.22, 0.15, 0.09],
  lgDeck: [0.03, 0.02, 0.01, 0.01], lgSource: [0.4, 0.13, 0.08, 0.04], lgGather: [101, 51, 27, 17],
};
const PASS = 0.01, MOST = 8191;   // (any dispatch; the most groups of 64 cells one of the gather takes, 8 workgroups each: there may be 65535)
const RATE = COARSE ? 36 : 72, LATE = 4;   // ms a second (1.2 a frame at 60), and up to how many times that where a bake is late
const PIECE = 25;       // ms a submit, of the bakes made at once: none long enough for a GPU's watchdog
// The stride of a slice's groups of cells (consecutive, a slice took from 0.01 to 2.5 times its share: the bakes made at
// once are, and a fifth quicker for it)
const SPREAD = 34171;
const FADE = 6;         // s
const LEAD = 0.8;       // (of how far the camera may wander: how far ahead of it a window is laid at most)
const CALM = 3;         // s
// How the passes' times compare with COST on this GPU, each kind for itself: with one for all, the gather's slices (dear) had the next sweeps cut to a sixth of
// what there was time for, and sweeps (cheap) the next gather's to several times it, a hitch. k: all of them together (the benchmark)
const scales = Object.fromEntries(Object.keys(COST).map((pp) => [pp, bakeScale()])), whole = bakeScale();
export const LIGHT_BAKES = {
  get k() { return whole.k; },
  // slice: what refreshLightGrid gave; ms: what it took. (No pass: all of them, by the clock)
  add({ pp, est }, ms) { whole.add(est, ms); if (pp) scales[pp].add(est, ms); else for (const s of Object.values(scales)) s.add(est, ms); },
};

// a level's first cell's centre in render space around the origin O
const firstCell = (g, I0, J0, O) => [(I0 + 0.5) * g.h - O[0], (g.K0 + 0.5) * g.h, (J0 + 0.5) * g.h - O[2]];
const cellsOf = (g) => [NX, g.NY, NZ, g.L0];
// the lookup's uniforms (chunks/lightgrid.wgsl)
export function lightGridUniforms(O) {
  const fading = job && job.fade > 0;
  return {
    tLight: T.light, tLightOpen: T.lightOpen, lgA: LIGHT.flatMap(g => g.valid ? [...firstCell(g, g.I0, g.J0, O), g.h] : [0, 0, 0, 0]), lgB: LIGHT.flatMap(cellsOf), lgC: LIGHT.flatMap(g => [...g.miss, g.fade]),
    lgNew: fading ? [...firstCell(job.g, job.I0, job.J0, O), smoothstep(0, 1, job.fade)] : [0, 0, 0, 0], lgNewK: fading ? [job.g.k, job.L0] : [-1, 0],
  };
}

// the bake in flight: its level, its window's first cell, its first layer in the texture, its steps, the step it is at and
// how many of its groups are done; then how far it has faded in (0..1), and the layers copied into its level's own
let job = null;
export const lightJob = () => job;
// where the camera will be once a bake of level g begun now has faded in, if it flies on as it does (way: its speed along x and z, m/s)
const way = [0, 0];
let seen = null;
function follow(camPos, dt) {
  const p = [camPos[0], camPos[2]];
  // (a jump is no flight)
  if (seen && dt > 0) { const v = p.map((q, a) => (q - seen[a]) / dt), jump = Math.hypot(...v) > 1500; for (const a of [0, 1]) way[a] = jump ? 0 : damp(way[a], v[a], 1, dt); }
  seen = p;
}
function soon(g, camPos) {
  const took = FADE + stepsOf(g).reduce((s, [pp]) => s + COST[pp][g.k] * scales[pp].k, 0) / RATE, d = way.map((v) => v * took), most = LEAD * g.step * g.h, k = Math.min(1, most / Math.max(Math.hypot(...d), 1));
  return [camPos[0] + k * d[0], 0, camPos[2] + k * d[1]];
}
const begin = (g, camPos, L0, stride) => (g.stale = -1, { g, L0, stride, I0: Math.floor(camPos[0] / g.h) - NX / 2, J0: Math.floor(camPos[2] / g.h) - NZ / 2, steps: stepsOf(g), at: 0, done: 0, fade: 0, copied: 0 });
const land = (b) => { Object.assign(b.g, { I0: b.I0, J0: b.J0, valid: true }); b.g.bakes++; };
// (tests: no level baked, and none being: main.js, again)
export function forgetLight() {
  for (const g of LIGHT) Object.assign(g, { I0: 0, J0: 0, valid: false, stale: -1 });
  job = null; seen = null; way.fill(0);
}
// how far the camera has wandered off the middle of level g's window, as a share of how far it may
const wandered = (g, camPos) => Math.max(Math.abs(Math.floor(camPos[0] / g.h) - (g.I0 + NX / 2)), Math.abs(Math.floor(camPos[2] / g.h) - (g.J0 + NZ / 2))) / g.step;
const settled = (g) => !LEVELS.some((L, l) => l >= g.lv && (L.pending || !L.valid));
const gpuDone = () => device.queue.onSubmittedWorkDone().then(() => performance.now());

// Once a frame (render/frame.js), after the sky view: a slice of the bake in flight, or of the level's that is the most
// overdue (none valid yet: all of it). common: the frame's cloud uniforms; camH: the sky view's height (km); dt: the
// frame's step (s); spent: what the world's bakes take of this frame (ms). Returns the slice, null for none: { pp: its pass, est: what it should take
// of the NVIDIA laptop's GPU (ms) } (frame.js hands it to LIGHT_BAKES with what it took).
export function refreshLightGrid(camPos, O, common, camH, dt, spent) {
  // (?nogrid: no level is ever valid, and all of it is lit as what lies past the last one, by LG_PAST)
  if (params.nogrid) return null;
  const first = LIGHT.filter((g) => !g.valid && settled(g));
  if (first.length) {
    job = null;   // (they share the solve's buffers)
    flush();
    const from = TIMESTAMPS || TEST ? null : gpuDone();
    let est = 0;
    for (const g of first) {
      const b = begin(g, camPos, g.L0, 1);
      while (b.at < b.steps.length) { est += advance(b, PIECE, O, common, camH); flush(); }
      land(b);
    }
    // (without timestamp queries these say how quick this GPU is, by the clock)
    if (from) Promise.all([from, gpuDone()]).then(([a, b]) => LIGHT_BAKES.add({ est }, b - a));
    return { est };
  }
  follow(camPos, dt);
  // (clouds grown late, in place of what the light was made through: the levels over them again, once no more have come for a while)
  for (const [x, z, r, k] of lately.spots.splice(0)) for (const g of LIGHT) if (g.lv <= k && Math.max(Math.abs(x - (g.I0 + NX / 2) * g.h), Math.abs(z - (g.J0 + NZ / 2) * g.h)) < NX / 2 * g.h + r) g.stale = 0;
  for (const g of LIGHT) if (g.stale >= 0) g.stale += dt;
  if (!job) {
    const due = LIGHT.filter((g) => g.valid && (wandered(g, camPos) > 1 || g.stale > CALM) && settled(g)).sort((a, b) => wandered(b, camPos) - wandered(a, camPos))[0];
    if (!due) return null;
    job = begin(due, soon(due, camPos), SPARE, SPREAD);
  }
  // (the farther the camera has gone from the window in use, the quicker its new light is made, and fades in: no other is made meanwhile)
  const late = Math.min(LATE, Math.max(1, wandered(job.g, camPos)));
  if (job.at < job.steps.length) {
    const room = RATE * dt * late - spent;
    if (room <= 0) return null;
    // (one kind of pass a slice, so that each kind's time is known)
    const pp = job.steps[job.at][0];
    return { pp, est: advance(job, room / scales[pp].k, O, common, camH, pp) };
  }
  job.fade = Math.min(1, job.fade + dt / FADE * late);
  if (job.fade === 1) {
    copyHome(job);
    if (job.copied === job.g.NY) { land(job); job = null; }
  }
  return null;
}
// up to `room` ms (estimated) of bake b's work, at least a group's (only: of this pass alone); returns what it is estimated to take
function advance(b, room, O, common, camH, only = null) {
  const g = b.g;
  const v = Object.assign({}, common, B, {
    lgO: [...firstCell(g, b.I0, b.J0, O), g.h], lgN: [NX, g.NY, NZ, b.L0], lgLv: g.lv,
    tSky: T.sky, oLight: T.light, oLightOpen: T.lightOpen, tEmit: emit, oEmit: emit, camH, how2: [params.dbg === 7 ? 0 : 1, g.h / 2, g.top, g.glim],
  });
  let est = 0;
  while (est < room && b.at < b.steps.length && (!only || b.steps[b.at][0] === only)) {
    const [pp, all, parity = 0] = b.steps[b.at], each = COST[pp][g.k] / all;
    const n = Math.min(all - b.done, pp === 'lgGather' ? MOST : all, Math.max(1, Math.floor((room - est) / each)));
    // (a sweep's cells cost much the same wherever they lie, and are read quicker side by side)
    v.run = [b.done, pp === 'lgSolve' ? 1 : b.stride]; v.how = [OMEGA, parity];
    dispatch(P[pp], v, [pp === 'lgGather' ? 8 * n : n]);   // (8 cells a group: shaders/light-gather.wgsl)
    est += PASS + n * each;
    b.done += n;
    if (b.done === all) { b.at++; b.done = 0; }
  }
  return est;
}
// the next layers of a bake that has faded in (the old one is read no more), into its level's own: through a buffer
// (a copy within a texture isn't allowed), eight layers a frame
function copyHome(b) {
  const n = Math.min(8, b.g.NY - b.copied), size = [NX, NZ, n];
  for (const [t, z, bytes] of [[T.light, 0, 8], [T.lightOpen, 0, 4], [T.lightOpen, LAYERS, 4]]) {
    const through = { buffer: B.bLgGat.buf, bytesPerRow: NX * bytes, rowsPerImage: NZ };
    enc().copyTextureToBuffer({ texture: t.tex, origin: [0, 0, z + b.L0 + b.copied] }, through, size);
    enc().copyBufferToTexture(through, { texture: t.tex, origin: [0, 0, z + b.g.L0 + b.copied] }, size);
  }
  b.copied += n;
}
