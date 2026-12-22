// The light grid (shaders/light.js): the light that reaches a point from all round, all of it but the sun's unscattered
// (the sky's, the sea's, the cloud's own scattered light), made by a solve over the near clipmap level's cells around the
// camera; the trace lights a cloud by it, along the view ray (chunks/lightgrid.wgsl, shaders/trace.js). The light
// travels through a cloud this way, as in a path tracer: a tower's shade gets the gold diffused through its body and the
// sea's bounce, where the trace's own terms lit each point from what was near it (the prototype's step 5e: the look held
// at these cells against its tracer's frames, 2.7 to 3.8 levels off). Being built: on with ?grid (prototype/README.md,
// step 5e, and PLAN.md: broad shade is flat, and its window's edge shows on a far tower), else none of it is made.
//
// Its window, world-anchored on the near level's lattice (128 m cells, their centres its texels'), NX × NZ columns
// around the camera (24.6 km) and NY layers from 512 m (over the sea's base) to 12.8 km; baked anew once the camera has
// wandered STEP cells off its centre, and only once the clipmaps it reads have settled. For now a bake is all of it in
// one frame (in pieces submitted one after another, none long enough for a GPU's watchdog): 0.75 to 0.8 s of the NVIDIA
// laptop's GPU, a hitch (the trace costs what it does without the grid: no sky taps, but the ray goes on deeper). Memory: the texture
// 28 MB (rgba16float), the solve's buffers 210 MB.

import { params } from '../core/params.js';
import { CLIP_LEVELS } from '../constants.js';
import { buffer, dispatch, enc, flush, texture } from './gpu.js';
import { P, T } from './setup.js';
import { LEVELS } from './stream.js';

const CELL = CLIP_LEVELS[0].cell;
export const LG = { NX: 192, NY: 96, NZ: 192, K0: 4 };
const { NX, NY, NZ, K0 } = LG, N = NX * NY * NZ;
const STEP = 24;
// the solve (the prototype's): sweeps of over-relaxation a solve (100 gave what 800 did), its factor, the rounds of
// solve, source and gather, the gather's directions and step (m), how far from the large shapes' surface a point is
// gathered (m: the skin's furthest out at the grid's detail, 509 m, and two cells' diagonal)
const SWEEPS = 100, OMEGA = 1.9, ROUNDS = 3, DIRS = 32, GSTEP = CELL / 2, GLIM = 950;
// cells a dispatch of the heavy passes: four layers (each submitted alone)
const CHUNK = NX * NZ * 4;

// (without ?grid a texel, the trace's binding, and nothing else)
const ON = params.grid;
const TU = GPUTextureUsage;
T.light = ON ? texture(NX, NZ, 'rgba16float', { depth: NY, dim: '3d', usage: TU.TEXTURE_BINDING | TU.STORAGE_BINDING }) : texture(1, 1, 'rgba16float', { depth: 1, dim: '3d', usage: TU.TEXTURE_BINDING });
const B = ON ? {
  bLgSig: buffer(N * 4), bLgBeam: buffer(N * 8), bLgPhi: buffer(N * 16), bLgSrc: buffer(N * 4), bLgGat: buffer(N * 28),
  bLgSky: buffer(8 * 16),
} : null;
// I0, J0: the window's first cell (the near level's lattice); valid once baked
export const LIGHT = { I0: 0, J0: 0, valid: false, bakes: 0 };

// the lookup's uniforms (chunks/lightgrid.wgsl), render space around the origin O
export function lightGridUniforms(O) {
  return {
    tLight: T.light, lgO: [(LIGHT.I0 + 0.5) * CELL - O[0], (K0 + 0.5) * CELL, (LIGHT.J0 + 0.5) * CELL - O[2], CELL],
    lgN: [NX, NY, NZ, LIGHT.valid ? 1 : 0],
  };
}
// Once a frame (render/frame.js), after the sky view: the grid baked where the camera is, if it wandered off (or there
// is none yet) and the clipmaps have settled. common: the frame's cloud uniforms; camH: the sky view's height (km).
export function refreshLightGrid(camPos, O, common, camH) {
  if (!ON || LEVELS.some(L => L.pending || !L.valid)) return;
  const ci = Math.floor(camPos[0] / CELL), cj = Math.floor(camPos[2] / CELL);
  if (LIGHT.valid && Math.abs(ci - (LIGHT.I0 + NX / 2)) <= STEP && Math.abs(cj - (LIGHT.J0 + NZ / 2)) <= STEP) return;
  LIGHT.I0 = ci - NX / 2; LIGHT.J0 = cj - NZ / 2;
  bake(Object.assign({}, common, B, lightGridUniforms(O), {
    tSky: T.sky, oLight: T.light, camH, run: [0, N], lgA: [OMEGA, 0, 0, DIRS], lgB: [params.dbg === 7 ? 0 : 1, GSTEP, 0, GLIM],
  }));
  LIGHT.valid = true;
  LIGHT.bakes++;
}
// the passes of a bake (shaders/light.js), v: their uniforms and resources
function bake(v) {
  const groups = n => [Math.ceil(n / 64)];
  // a pass over every cell, a chunk a submit
  const cells = (pp) => {
    for (let first = 0; first < N; first += CHUNK) {
      const n = Math.min(CHUNK, N - first);
      v.run = [first, n];
      dispatch(pp, v, groups(n));
      flush();
    }
  };
  const solve = () => {
    v.run = [0, N];
    for (let s = 0; s < SWEEPS; s++) {
      for (const parity of [0, 1]) { v.lgA = [OMEGA, parity, 0, DIRS]; dispatch(P.lgSolve, v, groups(N)); }
      if (s % 25 === 24) flush();
    }
  };
  for (const b of ['bLgPhi', 'bLgGat', 'bLgSky']) enc().clearBuffer(B[b].buf);
  v.run = [0, N];
  dispatch(P.lgSky, v, [1]);
  cells(P.lgDensity);
  cells(P.lgBeam);
  // the first solve takes the open sky's light alone; the sea's light it gives, then every face looking down too
  solve();
  dispatch(P.lgDeck, v, [1]);
  for (let r = 0; r < ROUNDS; r++) {
    solve();
    cells(P.lgSource);
    cells(P.lgGather);
  }
}
