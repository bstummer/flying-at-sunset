// The streamed world volumes: clipmaps around the camera
//
// LEVELS: four levels (cells of 64, 256, 320 and 800 m, 512, 384, 640 and 640 across: reaching ±16, ±49, ±102
// and ±256 km), each an n×n×nz distance volume of the clouds' large shapes; the two near ones with one of how lively the air was as they
// grew; the two far ones (render/far.js) one above
// the other in a texture they share. All are centred on the
// camera and addressed toroidally (texels wrap modulo n; the shaders' sampler repeats): once the camera is more than `step` cells off its centre the
// window shifts, and only the blocks that entered it are made. TSVL, the shadow volume (the optical depth toward the
// sun, through the cloud a texel sits in and through the clouds beyond it: the light takes the first past the light
// march's reach, the second past the sun map's window, render/sunmap.js), is marched through the coarser levels and
// shifts once they are settled. A shifting level
// asks the world's worker (core/world.js) for the ground under all its blocks at once; then a block is baked (shaders/volumes.js): the tiles of
// the sea over it (render/seatiles.js) and the towers (render/towers.js), each as it was grown, or, until it is, in a shape of the stock's
// (render/stock.js). A level holds a tower or a tile as one shape, chosen as its first block
// is baked, and takes a better one in later by baking its blocks again (again): at once, or in the middle level, where the bird
// may see it, going over slowly (render/morph.js). No block reads another.
// Until a shift is baked a level is valid only where its old and new windows overlap, and the
// shaders fall back to a coarser one. A frame applies what has come within budgets (2 ms of this
// thread; GPU time as bakeCost estimates it, scaled by what the bakes took on this GPU where it has
// timestamp queries: BAKES, render/bakescale.js; a block's bake that would overrun it a few passes
// at a time, the rest in the frames after), the first frame and the tests' frames all of it. Render space: the
// world minus an origin snapped to ORIGIN_Q (originOf), so floats keep their precision on endless
// flights.

import { CLIP_LEVELS, ORIGIN_Q, SUN_DIR } from '../constants.js';
import { COARSE } from '../core/page.js';
import { TEST } from '../core/params.js';
import { forgetFar, request } from '../core/world.js';
import { buffer, device, dispatch, enc, pass, slices, texture } from './gpu.js';
import { bakeScale } from './bakescale.js';
import { blocksOver, nextJob, rectBlocks, waiting } from './blocks.js';
import { NOUT, TSV_ROW } from '../shaders/volumes.js';
import { worldGC } from '../world/cells.js';
import { SEA_TILE } from '../world/sea.js';
import { P, T } from './setup.js';
import { bakeFar, blockData, blocksFrame, farAsk, farCost, farPlace } from './far.js';
import { Morph } from './morph.js';
import { seaPlaces, seaStats, setOnSea, tilesOver } from './seatiles.js';
import { deckUniforms, stockUsed } from './stock.js';
import { inView, lentTo, placeOf, reachOf, setOnGrown, towersOver, towerStats } from './towers.js';

// (the grids: constants.js; k: which; step: how far the camera may wander off the centre, 1 to 6 km; chunk: a block, which divides n)
export const LEVELS = CLIP_LEVELS.map((L, k) => ({ ...L, k, step: [16, 16, 16, 8][k], chunk: 32 }));
export const TSVL = { cell: 768, cellV: 360, nz: 40, n: 256, step: 8, chunk: 32, tsv: true };
const NEAR = LEVELS.filter(L => !L.far), COARSER = LEVELS.slice(1);   // (those the shadow volume reads)
const wrap = (i, n) => ((i % n) + n) % n;
const TU = GPUTextureUsage;
for (const L of [...LEVELS, TSVL]) {
  L.vol = L.far ? T.far : texture(L.n, L.n, L.tsv ? 'rg16float' : 'r16float', { depth: L.nz, dim: '3d', usage: TU.TEXTURE_BINDING | TU.COPY_SRC | (L.tsv ? TU.COPY_DST : TU.RENDER_ATTACHMENT) });
  if (!L.tsv && !L.far) L.live = texture(L.n, L.n, 'r8unorm', { depth: L.nz, dim: '3d', usage: TU.TEXTURE_BINDING | TU.COPY_SRC | TU.RENDER_ATTACHMENT });
  L.gi = null; L.gj = 0; L.valid = null; L.pending = 0; L.towers = new Map(); L.sea = new Map();   // (the shape a level holds of each tower and tile of the sea, by id; a tile's null: the stock's)
}
T.tsv = TSVL.vol;
// the bake's scratch, a block: the distance, how lively
const SCRATCH = Math.max(...NEAR.map(L => L.chunk)), SCRATCH_NZ = Math.max(...NEAR.map(L => L.nz));
T.bakeA = texture(SCRATCH, SCRATCH, 'rg16float', { depth: SCRATCH_NZ, dim: '3d', usage: TU.TEXTURE_BINDING | TU.RENDER_ATTACHMENT });
T.bakeB = texture(SCRATCH, SCRATCH, 'rg16float', { depth: SCRATCH_NZ, dim: '3d', usage: TU.TEXTURE_BINDING | TU.RENDER_ATTACHMENT });
// the shadow volume's bake writes a block here, then it is copied into the volume
T.tsvStage = buffer(TSV_ROW * 4 * TSVL.chunk * TSVL.nz);
export const bakeQueue = [];
export const worldStats = { jobs: 0, ms: 0 };
const CPU_BUDGET = 2, GPU_BUDGET = COARSE ? 1 : 2;   // ms a frame
export const BAKES = bakeScale();
let camXZ = [0, 0];

// (tests: nothing baked, no cloud held: main.js, again. All of the queue is baked every frame there)
export function forgetWorld() {
  for (const L of [...LEVELS, TSVL]) { L.gi = null; L.gj = 0; L.valid = null; L.pending = 0; L.towers.clear(); L.sea.clear(); }
  bakeQueue.length = 0; lately.sun = false; lately.spots.length = 0;
}

// a block's bake asks the worker for what it stands on at once
const asked = (b) => Object.assign(b, b.L.tsv ? null : { req: request(b.L.far ? farAsk(b.L, b.gi, b.gj, b.ni, b.nj) : { kind: 'ground', x0: b.gi * b.L.cell, z0: b.gj * b.L.cell, w: Math.max(b.ni, b.nj) * b.L.cell, cell: b.L.ground }) });
const queueBatch = (L, blocks) => { for (const b of blocks) bakeQueue.push(asked(b)); L.pending += blocks.length; };
// The shapes a block of a near level takes in, each as the level holds it (the first of its blocks decides: near level the finer, if it is grown)
const grownFor = (L, t) => (L.k === 0 ? t.near ?? t.far : t.far);
const held = (map, L, t, other) => { if (!map.has(t.id)) map.set(t.id, grownFor(L, t) ?? other); return { t, s: map.get(t.id) }; };
function takeShapes(job) {
  stockUsed();   // (whole from here on: towers.js, lentTo)
  const { L } = job, x0 = job.gi * L.cell, z0 = job.gj * L.cell, x1 = x0 + job.ni * L.cell, z1 = z0 + job.nj * L.cell;
  job.sea = tilesOver(x0, z0, x1, z1).map((t) => held(L.sea, L, t, null));
  job.towers = towersOver(x0, z0, x1, z1, L.maxD + 300).map((t) => held(L.towers, L, t, lentTo(t))).filter((q) => q.s);
}
// What was baked into the levels late, after the light may have been made through what stood there before: whether anything was (the sun
// map, cheap, is made again: render/sunmap.js), and where a cloud now has another shape than the light was made through ([x, z, reach, the
// level it changed in]; the light grid's levels over it that read that level follow: render/lightgrid.js). Each takes what it finds.
export const lately = { sun: false, spots: [] };
// A tower or a tile grown after a level took it in, in the stock's shape or its coarser one (or a tower first heard of after its blocks were baked): its blocks once more,
// one after another: nobody sees it (in the near level's sight it is grown before it shows: render/towers.js); in the middle level, where the bird may, it goes over slowly first
export const morph = new Morph(NEAR[1]);
function again(t, kind, at, reach) {
  let n = 0;
  for (const L of NEAR) {
    const map = L[kind], s = grownFor(L, t) ?? (kind === 'towers' ? lentTo(t) : null), had = map.get(t.id);
    // (a level not baked yet takes what there is as it is)
    if (!L.valid || !s || s === had || (kind === 'sea' && had === undefined)) continue;
    const r = Math.max(reach(s), had ? reach(had) : 0) + (kind === 'sea' ? 0 : L.maxD), blocks = blocksOver(L, at, r);
    // (none of its window: what comes back into it takes the new shape)
    if (!blocks.length) { if (had !== undefined) map.set(t.id, s); continue; }
    n++;
    const spot = [at.x, at.z, r], now = () => { map.set(t.id, s); };
    if (L === morph.L && !TEST && inView(at.x, at.z, r - L.maxD)) morph.add({ over: () => blocksOver(L, at, r), now, spot });
    // (a finer shape of the same cloud: the light behind the bird can wait for its level's next bake, a share of the GPU for most of a minute)
    else { now(); settle(L, blocks, had && !had.box && !inView(at.x, at.z, r) ? [] : [spot]); }
  }
  return n;
}
// blocks of a near level baked anew, once what they hold has changed (a finer shape of the same cloud too: where it stands inside the coarse
// one's, it lay in the dark of that)
function settle(L, blocks, spots) {
  queueBatch(L, blocks.filter((b) => !waiting(bakeQueue, b)));
  lately.sun = true; lately.spots.push(...spots.map((s) => [...s, L.k]));
}
const ofTower = (t) => again(t, 'towers', t.o, (s) => reachOf(t, s));
setOnGrown((t) => { towerStats.late += ofTower(t); }, ofTower);
setOnSea((t) => { seaStats.late += again(t, 'sea', t, () => 0.5 * SEA_TILE + 1000); });
// keep a level's window centred on the camera (within +-step cells), queueing what enters it
function shiftLevel(L, cx, cz) {
  // (nor while blocks of its own are baked beside it, to go over slowly: they lie where the window lies now)
  if (L.pending || (L === morph.L && morph.left)) return;
  const N = L.n, h = N / 2, ci = Math.floor(cx / L.cell), cj = Math.floor(cz / L.cell);
  if (L.gi !== null && Math.abs(ci - (L.gi + h)) <= L.step && Math.abs(cj - (L.gj + h)) <= L.step) return;
  const ti = Math.round((ci - h) / L.step) * L.step, tj = Math.round((cj - h) / L.step) * L.step;
  const blocks = [];
  if (L.gi === null || Math.abs(ti - L.gi) >= N || Math.abs(tj - L.gj) >= N) {
    L.valid = null;
    rectBlocks(L, ti, tj, ti + N, tj + N, blocks);
  } else {
    const oi = L.gi, oj = L.gj;
    // the columns that entered, then the rows that entered (within the columns kept)
    if (ti > oi) rectBlocks(L, oi + N, tj, ti + N, tj + N, blocks);
    else if (ti < oi) rectBlocks(L, ti, tj, oi, tj + N, blocks);
    const ki0 = Math.max(oi, ti), ki1 = Math.min(oi, ti) + N;
    if (tj > oj) rectBlocks(L, ki0, oj + N, ki1, tj + N, blocks);
    else if (tj < oj) rectBlocks(L, ki0, tj, ki1, oj, blocks);
    if (L.valid) L.valid = [Math.max(L.valid[0], ti), Math.max(L.valid[1], tj), Math.min(L.valid[2], ti + N), Math.min(L.valid[3], tj + N)];
  }
  L.gi = ti; L.gj = tj;
  if (L === morph.L) morph.shifted(settle);
  // (a cloud wholly outside the window: taken in anew if it comes back)
  if (!L.far && !L.tsv) {
    const box = [ti * L.cell, tj * L.cell, (ti + N) * L.cell, (tj + N) * L.cell], here = new Set([...towersOver(...box, L.maxD + 2000), ...tilesOver(...box)].map(t => t.id));
    for (const map of [L.towers, L.sea]) for (const id of map.keys()) if (!here.has(id)) map.delete(id);
  }
  queueBatch(L, blocks);
  if (!L.pending) L.valid = [ti, tj, ti + N, tj + N];
}
// A block's bake, pass by pass (NOUT slices each): the sea into the scratch, then each tower from one scratch volume into the other, then out into the level (shaders/volumes.js)
const phasesOf = job => 2 + job.towers.length;
const passesOf = job => phasesOf(job) * job.L.nz / NOUT;
// What a job's GPU work costs, estimated (ms one NVIDIA laptop's GPU took; BAKES scales them to
// this one's); the shadow volume marches every texel toward the sun. A block's bake: what is left of it.
const passCost = (job) => 0.013 + 5e-6 * job.ni * job.nj;
function bakeCost(job) {
  if (job.L.far) return farCost(job);
  if (job.L.tsv) return 0.1 + 1.5e-5 * job.ni * job.nj * job.L.nz;
  return (passesOf(job) - (job.at ?? 0)) * passCost(job);
}
// run a job, or `passes` more passes of a block's bake (0: all of it); true once it is done
function runJob(job, O, passes = 0) {
  const L = job.L, tx = wrap(job.gi, L.n), ty = wrap(job.gj, L.n);
  stockUsed();
  if (L.far) bakeFar(job, [tx, ty]);
  else if (L.tsv) {
    dispatch(P.tsv, Object.assign(worldUniforms(O), {
      bTsv: T.tsvStage, tex0: [tx, ty], n: [job.ni, job.nj], row: TSV_ROW, p0: [(job.gi + 0.5) * L.cell - O[0], (job.gj + 0.5) * L.cell - O[2]],
      cellT: L.cell, cellTV: L.cellV, sunDir: SUN_DIR,
    }), [Math.ceil(job.ni / 8), Math.ceil(job.nj / 8), L.nz]);
    enc().copyBufferToTexture({ buffer: T.tsvStage.buf, bytesPerRow: TSV_ROW * 4, rowsPerImage: job.nj }, { texture: L.vol.tex, origin: [tx, ty, 0] }, [job.ni, job.nj, L.nz]);
  } else {
    const per = L.nz / NOUT, total = passesOf(job), k0 = job.at ?? 0, k1 = passes ? Math.min(total, k0 + passes) : total, last = phasesOf(job) - 1;
    const { vals } = blockData(job), view = { viewport: [0, 0, job.ni, job.nj], load: false };
    // (the scratch volumes need nothing they held kept: cleared)
    for (let k = k0; k < k1; k++) {
      const at = Math.floor(k / per), z0 = (k % per) * NOUT, from = at % 2 ? T.bakeA : T.bakeB, to = at % 2 ? T.bakeB : T.bakeA;
      if (at === 0) pass(P.seaIn, slices(to, z0, NOUT), { ...vals, ...deckUniforms(SEA_TILE), ...seaPlaces(job.sea), z0 }, view);
      else if (at < last) { const { t, s } = job.towers[at - 1]; pass(P.towerIn, slices(to, z0, NOUT), { ...vals, ...placeOf(t, s), tBake: from, z0 }, view); }
      else if (job.slot) morph.bakeInto(job, from, z0);
      else pass(P.bakeOut, [...slices(L.vol, z0, NOUT), ...slices(L.live, z0, NOUT)], { tBake: from, z0, tex0: [tx, ty] }, { viewport: [tx, ty, job.ni, job.nj] });
    }
    job.at = k1;
    if (k1 < total) return false;
  }
  worldStats.jobs++;
  if (job.slot) morph.baked();
  else if (--L.pending === 0) L.valid = [L.gi, L.gj, L.gi + L.n, L.gj + L.n];
  return true;
}
// Once a frame, after the camera moved (main.js): shift the windows (coarse levels first; the
// shadow volume once they are settled), asking the worker for what enters them; now and then the
// worker, and this thread, forget the cells far behind.
export function shiftWorld(camPos, frame) {
  camXZ = [camPos[0], camPos[2]];
  if (frame % 900 === 899) { forgetFar(camXZ[0], camXZ[1]); worldGC(camXZ[0], camXZ[1]); }
  for (let l = LEVELS.length - 1; l >= 0; l--) shiftLevel(LEVELS[l], camXZ[0], camXZ[1]);
  if (!COARSER.some(L => L.pending)) shiftLevel(TSVL, camXZ[0], camXZ[1]);
}
// In the frame (render/frame.js; dt: its step, s): work through the queue, as far as the replies have come, within
// the budgets (all: everything, the first frame's and the tests'). Returns the GPU time estimated
// for what it baked (unscaled: frame.js hands it to BAKES with what it took).
export function streamWorld(O, all, dt = 0) {
  blocksFrame();
  const t0 = performance.now();
  let gpu = 0, n = 0;
  // (the clouds that go over slowly: the next few of them, once those before have; then their blocks, before all else)
  // (after a block half baked, which has the scratch volumes)
  if (!morph.L.pending) for (const b of morph.next(settle)) bakeQueue.splice(bakeQueue[0]?.at ? 1 : 0, 0, asked(b));
  for (let round = 0; round < 2; round++) {
    // the shadow volume reads the coarser levels: it shifts once they are settled
    if (!COARSER.some(L => L.pending)) shiftLevel(TSVL, camXZ[0], camXZ[1]);
    for (let job; (job = nextJob(bakeQueue, COARSER.some(L => L.pending)));) {
      if (job.req && !job.req.reply) break;     // (its data hasn't come yet)
      if (!job.L.tsv && !job.L.far && !job.towers) takeShapes(job);
      let cost = bakeCost(job), passes = 0;
      if (!all && n && performance.now() - t0 > CPU_BUDGET) break;
      if (!all && (gpu + cost) * BAKES.k > GPU_BUDGET) {
        // (a block's bake over the budget: the passes it leaves room for, at least one if
        // nothing else ran; the rest in the next frames. Any other job: whole, if first)
        if (!job.L.tsv && !job.L.far) {
          passes = Math.floor((GPU_BUDGET / BAKES.k - gpu) / passCost(job));
          if (passes < 1) { if (n) break; passes = 1; }
          cost = passes * passCost(job);
        } else if (n) break;
      }
      if (runJob(job, O, passes)) bakeQueue.shift();
      gpu += cost; n++;
    }
    if (!all) break;
  }
  morph.step(dt);
  worldStats.ms = performance.now() - t0;
  return gpu;
}
// render-space uniforms of the world volumes
const _lvA = new Float32Array(16), _lvV = new Float32Array(16), _lvF = new Float32Array(LEVELS.filter(L => L.far).flatMap(L => farPlace(L).at));
export function worldUniforms(O) {
  const map = (L, k, A, V) => {
    const ext = L.n * L.cell, fx = O[0] / ext, fz = O[2] / ext;
    A[k * 4] = 1 / ext; A[k * 4 + 1] = fx - Math.floor(fx); A[k * 4 + 2] = fz - Math.floor(fz); A[k * 4 + 3] = L.far ? farPlace(L).up : 1 / (L.nz * L.cellV);
    // (clear of the window's edge, for the interpolation)
    const v = L.valid, m = 1;
    if (v) { V[k * 4] = (v[0] + m) * L.cell - O[0]; V[k * 4 + 1] = (v[1] + m) * L.cell - O[2]; V[k * 4 + 2] = (v[2] - m) * L.cell - O[0]; V[k * 4 + 3] = (v[3] - m) * L.cell - O[2]; }
    else { V[k * 4] = V[k * 4 + 1] = 1e9; V[k * 4 + 2] = V[k * 4 + 3] = -1e9; }
  };
  LEVELS.forEach((L, k) => map(L, k, _lvA, _lvV));
  const ta = new Float32Array(4), tv = new Float32Array(4);
  map(TSVL, 0, ta, tv);
  return Object.assign({
    tVol0: LEVELS[0].vol, tVol1: LEVELS[1].vol, tFar: T.far, tLive0: LEVELS[0].live, tLive1: LEVELS[1].live,
    lvA: _lvA, lvV: _lvV, lvF: _lvF, tsvA: ta, tsvV: tv,
  });
}
export const originOf = p => [Math.round(p[0] / ORIGIN_Q) * ORIGIN_Q, 0, Math.round(p[2] / ORIGIN_Q) * ORIGIN_Q];
