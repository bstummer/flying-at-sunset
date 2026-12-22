// The light grid (shaders/light.js): the light that reaches a point from all round, all of it but the sun's unscattered
// (the sky's, the sea's, the cloud's own scattered light), made by a solve over cells around the camera; the trace lights a
// cloud by it, along the view ray (chunks/lightgrid.wgsl, shaders/trace.js). The light travels through a cloud this way, as
// in a path tracer: a tower's shade gets the gold diffused through its body and the sea's bounce, where the trace's own
// terms lit each point from what was near it (the prototype's step 5e: the look held at the near cells against its
// tracer's frames, 2.7 to 3.8 levels off). Being built: on with ?grid (prototype/README.md, step 5e, and PLAN.md: broad
// shade is flat), else none of it is made.
//
// Three levels (LEVEL), each a window of NX × NZ columns around the camera, world-anchored on its own lattice, 512 m to
// 12.8 km high: 128 m cells out to 12.3 km, 256 m to 24.6 km, 512 m to 49 km; the trace takes the finest that holds a
// point, faded over at its edge, and past the last its own terms. A level is baked anew once the camera has wandered off
// its middle, and only once the clipmaps it reads have settled. For now a bake is all of a level in one frame (in pieces
// submitted one after another, none long enough for a GPU's watchdog): 0.83, 0.43 and 0.29 s of
// the NVIDIA laptop's GPU, a hitch (all three before the first frame, then one a frame).
// Memory: the texture 50 MB (rgba16float), the solve's buffers 210 MB (the near level's: they take turns).

import { params } from '../core/params.js';
import { buffer, dispatch, enc, flush, texture } from './gpu.js';
import { P, T } from './setup.js';
import { LEVELS } from './stream.js';

const NX = 192, NZ = 192;
// The levels: lv, the clipmap level it reads (past its window the next); h, its cells (m); K0, NY: its layers, the first
// (cells over 0 m) and how many; step: how far (cells) the camera may wander off its middle before it is baked anew; top: how
// much of the sun's light a cell takes in through its top face; miss, fade: how the trace takes its light (lgC, shaders/light.js)
const LEVEL = [
  { lv: 0, h: 128, K0: 4, NY: 96, step: 24, top: 1, miss: [0.061, 0.061, 0], fade: 1500 },
  { lv: 1, h: 256, K0: 2, NY: 48, step: 24, top: 0.5, miss: [0.076, 0.035, 0.162], fade: 3000 },
  { lv: 1, h: 512, K0: 1, NY: 24, step: 12, top: 0.2, miss: [0.140, 0.098, 0.293], fade: 8000 },
];
// L0: a level's first layer in the texture; glim: how far from the large shapes' surface a point is gathered (m: the skin's
// furthest out at the grid's detail, 509 m, and two cells' diagonal); I0, J0: its window's first cell, valid once baked
export const LIGHT = LEVEL.map((g, k) => ({ ...g, L0: LEVEL.slice(0, k).reduce((n, q) => n + q.NY, 0), N: NX * g.NY * NZ, glim: 509 + 2 * Math.sqrt(3) * g.h, I0: 0, J0: 0, valid: false, bakes: 0 }));
const LAYERS = LEVEL.reduce((n, g) => n + g.NY, 0), N = LIGHT[0].N;
// the solve (the prototype's): sweeps of over-relaxation a solve (100 gave what 800 did), its factor, the rounds of
// solve, source and gather, the gather's directions (its step: half a cell)
const SWEEPS = 100, OMEGA = 1.9, ROUNDS = 3, DIRS = 32;
// cells a dispatch of the heavy passes: four layers (each submitted alone)
const CHUNK = NX * NZ * 4;

// (without ?grid a texel, the trace's binding, and nothing else)
const ON = params.grid;
const TU = GPUTextureUsage;
T.light = ON ? texture(NX, NZ, 'rgba16float', { depth: LAYERS, dim: '3d', usage: TU.TEXTURE_BINDING | TU.STORAGE_BINDING }) : texture(1, 1, 'rgba16float', { depth: 1, dim: '3d', usage: TU.TEXTURE_BINDING });
// (one level's solve at a time: the near one's, the larger, sizes them)
const B = ON ? {
  bLgSig: buffer(N * 4), bLgBeam: buffer(N * 8), bLgPhi: buffer(N * 16), bLgSrc: buffer(N * 4), bLgGat: buffer(N * 28),
  bLgSky: buffer(8 * 16),
} : null;

// a level's first cell's centre in render space around the origin O, and its cell (m)
const firstCell = (g, O) => [(g.I0 + 0.5) * g.h - O[0], (g.K0 + 0.5) * g.h, (g.J0 + 0.5) * g.h - O[2], g.h];
const cellsOf = (g) => [NX, g.NY, NZ, g.L0];
// the lookup's uniforms (chunks/lightgrid.wgsl)
export function lightGridUniforms(O) {
  return { tLight: T.light, lgA: LIGHT.flatMap(g => g.valid ? firstCell(g, O) : [0, 0, 0, 0]), lgB: LIGHT.flatMap(cellsOf), lgC: LIGHT.flatMap(g => [...g.miss, g.fade]) };
}
// Once a frame (render/frame.js), after the sky view: a level baked where the camera is, if it wandered off (or there is
// none yet) and the clipmaps it reads have settled; one a frame, but at the start. common: the frame's cloud uniforms;
// camH: the sky view's height (km).
export function refreshLightGrid(camPos, O, common, camH) {
  if (!ON) return;
  for (const g of LIGHT) {
    if (LEVELS.some((L, l) => l >= g.lv && (L.pending || !L.valid))) continue;
    const ci = Math.floor(camPos[0] / g.h), cj = Math.floor(camPos[2] / g.h);
    if (g.valid && Math.abs(ci - (g.I0 + NX / 2)) <= g.step && Math.abs(cj - (g.J0 + NZ / 2)) <= g.step) continue;
    const first = !g.valid;
    g.I0 = ci - NX / 2; g.J0 = cj - NZ / 2;
    bake(g, Object.assign({}, common, B, {
      lgO: firstCell(g, O), lgN: cellsOf(g), lgLv: g.lv,
      tSky: T.sky, oLight: T.light, camH, run: [0, g.N], how: [OMEGA, 0, 0, DIRS], how2: [params.dbg === 7 ? 0 : 1, g.h / 2, g.top, g.glim],
    }));
    g.valid = true;
    g.bakes++;
    if (!first) return;
  }
}
// the passes of level g's bake (shaders/light.js), v: their uniforms and resources
function bake(g, v) {
  const groups = n => [Math.ceil(n / 64)];
  // a pass over every cell, a chunk a submit
  const cells = (pp) => {
    for (let first = 0; first < g.N; first += CHUNK) {
      const n = Math.min(CHUNK, g.N - first);
      v.run = [first, n];
      dispatch(pp, v, groups(n));
      flush();
    }
  };
  const solve = () => {
    v.run = [0, g.N];
    for (let s = 0; s < SWEEPS; s++) {
      for (const parity of [0, 1]) { v.how = [OMEGA, parity, 0, DIRS]; dispatch(P.lgSolve, v, groups(g.N)); }
      if (s % 25 === 24) flush();
    }
  };
  for (const b of ['bLgPhi', 'bLgGat', 'bLgSky']) enc().clearBuffer(B[b].buf);
  v.run = [0, g.N];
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
