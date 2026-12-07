// The streamed world volumes: clipmaps around the camera
//
// LEVELS: three levels (cells of 128 m, 256 m and 2 km, 256, 384 and 256 across: reaching ±16, ±49
// and ±262 km), each an n×n×nz distance volume of the large shapes, one of their billows (how big
// and how lively those of the nearest bubble are) and an n×n map of column data, centred on the
// camera and addressed toroidally (texels wrap modulo n; the shaders' sampler repeats): once the camera is more than `step` cells off its centre the
// window shifts, and only the blocks that entered it are made. TSVL, the shadow volume (the optical depth toward the
// sun, through the cloud a texel sits in and through the clouds beyond it: the light takes the first past the light
// march's reach, the second past the sun map's window, render/sunmap.js), is marched through the coarser levels and
// shifts once they are settled. A shifting level
// asks the world's worker (core/world.js) for all its blocks at once; a block's column data goes
// into the column map, its bubbles into the frame's bubble arena, to be baked (shaders/volumes.js):
// pass by pass through a scratch volume, its field with a margin round it, then in the two finer
// levels the large billows' two passes, each reading the field's gradient from its neighbours.
// Until a shift is baked a level is valid only where its old and new windows overlap, and the
// shaders fall back to a coarser one. A frame applies what has come within budgets (2 ms of this
// thread; GPU time as bakeCost estimates it, scaled by what the bakes took on this GPU where it has
// timestamp queries: BAKES, render/bakescale.js; a block's bake that would overrun it a few passes
// at a time, the rest in the frames after: a dense block was a hitch), the first frame and the tests' frames all of it. The
// bake reads the sea's slope from neighbouring columns, which wrap at the edge, and each pass of
// billows the field round it: a level's `edge` columns by its window's edge are baked from the far
// side's, so the shaders keep clear of them, and those beside an entering strip are baked again, so
// a streamed level holds what a fresh start bakes (tools/checks.js streaming). Render space: the
// world minus an origin snapped to ORIGIN_Q (originOf), so floats keep their precision on endless
// flights.

import { PI } from '../math.js';
import { CLIP_LEVELS, ORIGIN_Q, SUN_DIR } from '../constants.js';
import { COARSE } from '../core/page.js';
import { forgetFar, request } from '../core/world.js';
import { buffer, device, dispatch, enc, flush, pass, slices, texture } from './gpu.js';
import { bakeScale } from './bakescale.js';
import { NOUT, TSV_ROW } from '../shaders/volumes.js';
import { worldGC } from '../world/cells.js';
import { P, T } from './setup.js';

// Each level: a 3D distance volume of the large shapes and a 2D map of column data, n cells
// across, addressed toroidally: when the camera has moved a few cells, the window shifts and only
// the cells that entered it are generated and baked. Until a shift is baked the level is valid
// only where the old and new windows overlap (the shaders fall back to a coarser level).
// Render space = world minus an origin snapped to ORIGIN_Q (keeps float precision on endless flights).
// (the grids: constants.js; step: how far the camera may wander off the centre, 2 to 8 km; chunk: a
// block, which divides n; passes: of the large billows, baked where the cells hold them, the 2 km
// level's can't: chunks/cloud.wgsl draws them there; edge: the columns by the window's edge baked
// from the far side's, the sea's slope's one and a pass's one each)
export const LEVELS = CLIP_LEVELS.map((L, k) => ({ ...L, step: [16, 16, 4][k], chunk: [32, 32, 16][k], passes: [2, 2, 0][k] }));
for (const L of LEVELS) L.edge = 1 + L.passes;
export const TSVL = { cell: 768, cellV: 360, nz: 40, n: 256, step: 8, chunk: 32, tsv: true };
const wrap = (i, n) => ((i % n) + n) % n;
const TU = GPUTextureUsage;
for (const L of [...LEVELS, TSVL]) {
  L.vol = texture(L.n, L.n, L.tsv ? 'rg16float' : 'r16float', { depth: L.nz, dim: '3d', usage: TU.TEXTURE_BINDING | TU.COPY_SRC | (L.tsv ? TU.COPY_DST : TU.RENDER_ATTACHMENT) });
  if (!L.tsv) {
    L.bs = texture(L.n, L.n, 'rg16float', { depth: L.nz, dim: '3d', usage: TU.TEXTURE_BINDING | TU.COPY_SRC | TU.RENDER_ATTACHMENT });
    L.col = texture(L.n, L.n, 'rgba16float', { usage: TU.TEXTURE_BINDING | TU.COPY_DST | TU.COPY_SRC });
  }
  L.gi = null; L.gj = 0; L.valid = null; L.pending = 0;
}
T.tsv = TSVL.vol;
// the bake's scratch: a block and its margin (a column a pass of billows), its field and then after
// the first pass (the distance, the billows' scale and liveliness: shaders/volumes.js)
const SCRATCH = Math.max(...LEVELS.map(L => L.chunk + 2 * L.passes)), SCRATCH_NZ = Math.max(...LEVELS.map(L => L.nz));
T.bakeA = texture(SCRATCH, SCRATCH, 'rgba16float', { depth: SCRATCH_NZ, dim: '3d', usage: TU.TEXTURE_BINDING | TU.RENDER_ATTACHMENT });
T.bakeB = texture(SCRATCH, SCRATCH, 'rgba16float', { depth: SCRATCH_NZ, dim: '3d', usage: TU.TEXTURE_BINDING | TU.RENDER_ATTACHMENT });
// the shadow volume's bake writes a block here, then it is copied into the volume
T.tsvStage = buffer(TSV_ROW * 4 * TSVL.chunk * TSVL.nz);
// the bubbles of the bakes of a frame, one after another (12 floats each): a frame's first starts
// at 0 again, as the last frame's bakes are submitted before it writes any
const BUB_MAX = 4096, BUB_ARENA = 4 * BUB_MAX;
T.bub = buffer(BUB_ARENA * 48);
let bubUsed = 0;
export const bakeQueue = [];
export const worldStats = { jobs: 0, bubbles: 0, maxBub: 0, ms: 0 };
const CPU_BUDGET = 2, GPU_BUDGET = COARSE ? 1 : 2;   // ms a frame
export const BAKES = bakeScale();
let camXZ = [0, 0];

// the blocks of global cell rectangle [i0, i1) x [j0, j1) of level L (blocks never wrap around
// the texture: they are aligned to the block size, which divides the texture size)
function rectBlocks(L, i0, j0, i1, j1, out) {
  const c = L.chunk;
  for (let bj = Math.floor(j0 / c) * c; bj < j1; bj += c) for (let bi = Math.floor(i0 / c) * c; bi < i1; bi += c) {
    const a0 = Math.max(bi, i0), a1 = Math.min(bi + c, i1), b0 = Math.max(bj, j0), b1 = Math.min(bj + c, j1);
    if (a1 > a0 && b1 > b0) out.push({ L, gi: a0, gj: b0, ni: a1 - a0, nj: b1 - b0 });
  }
}
// queue a batch: first the column data of all its blocks (the bake reads the sea's slope from
// neighbouring columns), then the volume bakes; the worker is asked for their data at once
function queueBatch(L, blocks) {
  if (!L.tsv) for (const b of blocks) bakeQueue.push(Object.assign({ fill: true, req: request({ kind: 'fill', cell: L.cell, lod: L.lod, gi: b.gi, gj: b.gj, ni: b.ni, nj: b.nj }) }, b));
  for (const b of blocks) {
    // the tower bubbles near it, relative to its corner (the coarsest level takes them from the
    // cells grown for it: far cheaper, and all it can show)
    const ox = b.gi * L.cell, oz = b.gj * L.cell;
    if (!L.tsv) b.req = request({ kind: 'gather', x0: ox, z0: oz, x1: ox + b.ni * L.cell, z1: oz + b.nj * L.cell, pad: L.maxD + 300 + L.passes * L.cell, minBR: L.minBR, ox, oz, max: BUB_MAX, coarse: L.lod >= 2 });
    bakeQueue.push(b);
  }
  return blocks.length * (L.tsv ? 1 : 2);
}
// keep a level's window centred on the camera (within +-step cells), queueing what enters it
function shiftLevel(L, cx, cz) {
  if (L.pending) return;
  const N = L.n, h = N / 2, ci = Math.floor(cx / L.cell), cj = Math.floor(cz / L.cell);
  if (L.gi !== null && Math.abs(ci - (L.gi + h)) <= L.step && Math.abs(cj - (L.gj + h)) <= L.step) return;
  const ti = Math.round((ci - h) / L.step) * L.step, tj = Math.round((cj - h) / L.step) * L.step;
  const blocks = [];
  if (L.gi === null || Math.abs(ti - L.gi) >= N || Math.abs(tj - L.gj) >= N) {
    L.valid = null;
    rectBlocks(L, ti, tj, ti + N, tj + N, blocks);
  } else {
    const oi = L.gi, oj = L.gj, e = L.tsv ? 0 : L.edge;
    // the columns that entered, then the rows that entered (within the columns kept); each with
    // the old edge beside it (e), baked when its neighbours were the far side's
    if (ti > oi) rectBlocks(L, oi + N - e, tj, ti + N, tj + N, blocks);
    else if (ti < oi) rectBlocks(L, ti, tj, oi + e, tj + N, blocks);
    const ki0 = Math.max(oi, ti), ki1 = Math.min(oi, ti) + N;
    if (tj > oj) rectBlocks(L, ki0, oj + N - e, ki1, tj + N, blocks);
    else if (tj < oj) rectBlocks(L, ki0, tj, ki1, oj + e, blocks);
    if (L.valid) L.valid = [Math.max(L.valid[0], ti), Math.max(L.valid[1], tj), Math.min(L.valid[2], ti + N), Math.min(L.valid[3], tj + N)];
  }
  L.gi = ti; L.gj = tj;
  L.pending = queueBatch(L, blocks);
  if (!L.pending) L.valid = [ti, tj, ti + N, tj + N];
}
// A block's bake, pass by pass (NOUT slices each, of the block and its margin): its field into the
// scratch, then the large billows' first pass into the other scratch volume, then into the level
// the second, or the field as it is in a level without them (shaders/volumes.js)
const phasesOf = L => (L.passes ? ['field', 'first', 'out'] : ['field', 'out']);
const passesOf = L => phasesOf(L).length * L.nz / NOUT;
// What a job's GPU work costs, estimated (ms one NVIDIA laptop's GPU took; BAKES scales them to
// this one's): a pass of a block's field loops over its bubbles in every texel of it and its
// margin, a pass of billows looks up their noise in each (BILLOW_COL: from their work against the
// bubbles'); the shadow volume marches every texel toward the sun. A block's bake: what is left of it.
const PASS0 = 0.013, BILLOW_COL = 5e-6;
function passCost(job, k) {
  const L = job.L, ph = phasesOf(L)[Math.floor(k / (L.nz / NOUT))], cols = (job.ni + 2 * L.passes) * (job.nj + 2 * L.passes);
  if (ph === 'field') return PASS0 + 1.0e-4 * job.req.reply.nb * cols / (job.ni * job.nj);
  return PASS0 + (L.passes ? BILLOW_COL * cols : 0);
}
function bakeCost(job) {
  if (job.fill) return 0;
  if (job.L.tsv) return 0.1 + 1.5e-5 * job.ni * job.nj * job.L.nz;
  let c = 0;
  for (let k = job.k ?? 0; k < passesOf(job.L); k++) c += passCost(job, k);
  return c;
}
// run a job, or `passes` more passes of a block's bake (0: all of it); true once it is done
function runJob(job, O, passes = 0) {
  const L = job.L, tx = wrap(job.gi, L.n), ty = wrap(job.gj, L.n);
  if (job.fill) {
    // column data of the block
    device.queue.writeTexture({ texture: L.col.tex, origin: [tx, ty] }, job.req.reply.col, { bytesPerRow: job.ni * 8 }, [job.ni, job.nj]);
    worldStats.jobs++;
    L.pending--;
    return true;
  }
  if (L.tsv) {
    dispatch(P.tsv, Object.assign(worldUniforms(O), {
      bTsv: T.tsvStage, tex0: [tx, ty], n: [job.ni, job.nj], row: TSV_ROW, p0: [(job.gi + 0.5) * L.cell - O[0], (job.gj + 0.5) * L.cell - O[2]],
      cellT: L.cell, cellTV: L.cellV, sunDir: SUN_DIR,
    }), [Math.ceil(job.ni / 8), Math.ceil(job.nj / 8), L.nz]);
    enc().copyBufferToTexture({ buffer: T.tsvStage.buf, bytesPerRow: TSV_ROW * 4, rowsPerImage: job.nj }, { texture: L.vol.tex, origin: [tx, ty, 0] }, [job.ni, job.nj, L.nz]);
  } else {
    const { nb, bub } = job.req.reply, per = L.nz / NOUT, total = passesOf(L), k0 = job.k ?? 0, k1 = passes ? Math.min(total, k0 + passes) : total;
    const M = L.passes, region = [job.ni + 2 * M, job.nj + 2 * M];
    const vals = {
      tCol: L.col, bBub: T.bub, nb, b0: 0, n: L.n, nz: L.nz, tex0: [tx, ty], margin: M, region, org: [job.gi * L.cell, job.gj * L.cell],
      cellH: L.cell, cellV: L.cellV, maxD: L.maxD, passes: M, z0: 0,
    };
    if (k0 < per) {
      if (!k0) { worldStats.bubbles += nb; worldStats.maxBub = Math.max(worldStats.maxBub, nb); }
      // (the queue writes at once: when the arena is full, submit the bakes that read it first)
      if (bubUsed + nb > BUB_ARENA) { flush(); bubUsed = 0; }
      vals.b0 = bubUsed;
      if (nb) device.queue.writeBuffer(T.bub.buf, bubUsed * 48, bub);
      bubUsed += nb;
    }
    // (the scratch volumes need nothing they held kept: cleared)
    for (let k = k0; k < k1; k++) {
      const ph = phasesOf(L)[Math.floor(k / per)];
      vals.z0 = (k % per) * NOUT;
      if (ph === 'field') pass(P.bake, slices(T.bakeA, vals.z0, NOUT), vals, { viewport: [0, 0, ...region], load: false });
      else if (ph === 'first') pass(P.billows, slices(T.bakeB, vals.z0, NOUT), Object.assign(vals, { tBake: T.bakeA }), { viewport: [0, 0, ...region], load: false });
      else pass(P.billowsOut, [...slices(L.vol, vals.z0, NOUT), ...slices(L.bs, vals.z0, NOUT)], Object.assign(vals, { tBake: M ? T.bakeB : T.bakeA }), { viewport: [tx, ty, job.ni, job.nj] });
    }
    job.k = k1;
    if (k1 < total) return false;
  }
  worldStats.jobs++;
  if (--L.pending === 0) L.valid = [L.gi, L.gj, L.gi + L.n, L.gj + L.n];
  return true;
}
// Once a frame, after the camera moved (main.js): shift the windows (coarse levels first; the
// shadow volume once they are settled), asking the worker for what enters them; now and then the
// worker, and this thread, forget the cells far behind.
export function shiftWorld(camPos, frame) {
  camXZ = [camPos[0], camPos[2]];
  if (frame % 900 === 899) { forgetFar(camXZ[0], camXZ[1]); worldGC(camXZ[0], camXZ[1]); }
  for (let l = LEVELS.length - 1; l >= 0; l--) shiftLevel(LEVELS[l], camXZ[0], camXZ[1]);
  if (!LEVELS[1].pending && !LEVELS[2].pending) shiftLevel(TSVL, camXZ[0], camXZ[1]);
}
// In the frame (render/frame.js): work through the queue, as far as the replies have come, within
// the budgets (all: everything, the first frame's and the tests'). Returns the GPU time estimated
// for what it baked (unscaled: frame.js hands it to BAKES with what it took).
export function streamWorld(O, all) {
  bubUsed = 0;
  const t0 = performance.now();
  let gpu = 0, n = 0;
  for (let round = 0; round < 2; round++) {
    // the shadow volume reads the coarser levels: it shifts once they are settled
    if (!LEVELS[1].pending && !LEVELS[2].pending) shiftLevel(TSVL, camXZ[0], camXZ[1]);
    while (bakeQueue.length) {
      const job = bakeQueue[0];
      if (job.L.tsv && (LEVELS[1].pending || LEVELS[2].pending)) break;
      if (job.req && !job.req.reply) break;     // (its data hasn't come yet)
      let cost = bakeCost(job), passes = 0;
      if (!all && n && performance.now() - t0 > CPU_BUDGET) break;
      if (!all && (gpu + cost) * BAKES.k > GPU_BUDGET) {
        // (a block's bake over the budget: the passes it leaves room for, at least one if
        // nothing else ran; the rest in the next frames. Any other job: whole, if first)
        if (!job.fill && !job.L.tsv) {
          const k0 = job.k ?? 0, room = GPU_BUDGET / BAKES.k - gpu;
          let k = k0;
          for (cost = 0; k < passesOf(job.L) && cost + passCost(job, k) <= room; k++) cost += passCost(job, k);
          passes = k - k0;
          if (passes < 1) { if (n) break; passes = 1; cost = passCost(job, k0); }
        } else if (n) break;
      }
      if (runJob(job, O, passes)) bakeQueue.shift();
      gpu += cost; n++;
    }
    if (!all) break;
  }
  worldStats.ms = performance.now() - t0;
  return gpu;
}
// render-space uniforms of the world volumes
const _lvA = new Float32Array(12), _lvV = new Float32Array(12);
export function worldUniforms(O) {
  const map = (L, k, A, V) => {
    const ext = L.n * L.cell, fx = O[0] / ext, fz = O[2] / ext;
    A[k * 4] = 1 / ext; A[k * 4 + 1] = fx - Math.floor(fx); A[k * 4 + 2] = fz - Math.floor(fz); A[k * 4 + 3] = 1 / (L.nz * L.cellV);
    // (clear of the columns by the window's edge baked from the far side's, and one more for the
    // interpolation)
    const v = L.valid, m = (L.edge ?? 1) + 1;
    if (v) { V[k * 4] = (v[0] + m) * L.cell - O[0]; V[k * 4 + 1] = (v[1] + m) * L.cell - O[2]; V[k * 4 + 2] = (v[2] - m) * L.cell - O[0]; V[k * 4 + 3] = (v[3] - m) * L.cell - O[2]; }
    else { V[k * 4] = V[k * 4 + 1] = 1e9; V[k * 4 + 2] = V[k * 4 + 3] = -1e9; }
  };
  LEVELS.forEach((L, k) => map(L, k, _lvA, _lvV));
  const ta = new Float32Array(4), tv = new Float32Array(4);
  map(TSVL, 0, ta, tv);
  return Object.assign({
    tVol0: LEVELS[0].vol, tVol1: LEVELS[1].vol, tVol2: LEVELS[2].vol, tCol0: LEVELS[0].col, tCol1: LEVELS[1].col, tCol2: LEVELS[2].col,
    tBs0: LEVELS[0].bs, tBs1: LEVELS[1].bs, tBs2: LEVELS[2].bs,
    lvA: _lvA, lvV: _lvV, tsvA: ta, tsvV: tv,
  }, warpPhases(O));
}
// the phases of the billow warp's waves at the origin (computed in double precision;
// chunks/lobes.wgsl)
function warpPhases(O) {
  const ph = (kx, kz) => { const a = kx * O[0] + kz * O[2]; return a - 2 * PI * Math.floor(a / (2 * PI)); };
  return { warpPh: [ph(0, 8.37e-4), ph(3.41e-4, 0), ph(1.49e-4, 2.53e-4), ph(9.29e-4, 0)], warpPh2: [ph(0, 3.97e-4), ph(1.93e-4, -2.91e-4)] };
}
export const originOf = p => [Math.round(p[0] / ORIGIN_Q) * ORIGIN_Q, 0, Math.round(p[2] / ORIGIN_Q) * ORIGIN_Q];
