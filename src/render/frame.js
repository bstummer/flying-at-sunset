// One frame, render(time, dt): its passes in order, each group timed (render/timing.js)
//
// - world: apply what the world's worker sent for the clipmaps (render/stream.js); sunmap: bake a slab
//   of the sun map (render/sunmap.js), with the billows as they are now; litmap: once a window's bake
//   is done, the lit map from it;
// - sky: the sky view (192×108) and the ambient light, again whenever the camera has moved 10 m up
//   or down; probe: light and cloud at the bird and the camera, read back later (render/probe.js);
//   light: the light grid, baked where the camera is once it has wandered off its window (render/lightgrid.js);
// - trace: the clouds at R.scale of the canvas, jittered each frame (shaders/trace.js);
// - taau: upsampled to full resolution over the sky, the sun's disk, the cirrus and the two high
//   layers (shaders/taau.js); drifting mist puffs while the camera is in cloud (shaders/mist.js);
// - bird: its shadow map and mesh, laid over the scene (render/bird.js);
// - post: bloom (a 7-level chain), the exposure metered from one of its levels (shaders/exposure.wgsl),
//   sun rays (while the sun is near the view) and the final pass onto the canvas (shaders/post.js);
// then the commands are submitted (flush) and the probe and the timestamps read back. The look's
// tunables, each with its URL parameter, are at the end.

import { params, TEST } from '../core/params.js';
import { dot, fmod, halton, mat3Apply, mat4Mul, perspective, PI, scl, smoothstep, sub, viewFromBasis } from '../math.js';
import { CIRRUS_H, CIRRUS_TILE, DETAIL_ROT, DETAIL_TILE, DOME_CELLS, LAYER_TILE, SUN_DIR, WIND } from '../constants.js';
import { clearPass, context, dispatch, flush, pass } from './gpu.js';
import { sunColorAt, sunColTable } from './sun.js';
import { layerColUniform, P, T } from './setup.js';
import { BAKES, originOf, streamWorld, worldUniforms } from './stream.js';
import { refreshLitMap, refreshSunMap, sunMapUniforms } from './sunmap.js';
import { lightGridUniforms, refreshLightGrid } from './lightgrid.js';
import { bloomLevels, R } from './targets.js';
import { inCloud, mapProbe, readProbeAsync } from './probe.js';
import { bird_ } from '../flight/flight.js';
import { cam } from '../flight/camera.js';
import { gpuTimer, tBegin, tEnd } from './timing.js';
import { renderBird } from './bird.js';
import { PROBE_FIELDS } from '../shaders/probe.js';

export let frame = 0;
let prevVP = null;
let skyH = null;     // the camera height the sky view and the ambient light were made for
const SKY_STEP = 10; // m: made again once the camera has moved this far up or down
const SEA_ALBEDO = 0.89;   // the sea of clouds below: a thick deck, with the sun low

function viewProjRot(camR, camU, camF, fovy, aspect) {
  const V = viewFromBasis(camR, camU, camF, [0, 0, 0]);
  return mat4Mul(perspective(fovy, aspect, 0.05, 1e8), V);
}

export function render(time, dtFrame) {
  const w = R.w, h = R.h, aspect = w / h;
  // --- dynamic cloud resolution
  R.lowW = Math.max(16, Math.round(w * R.scale)); R.lowH = Math.max(16, Math.round(h * R.scale));
  R.lowW = Math.min(R.lowW, R.lowMaxW); R.lowH = Math.min(R.lowH, R.lowMaxH);
  // render space: the world around an origin snapped near the camera; stream the world volumes
  const O = originOf(cam.pos);
  const camR = [cam.pos[0] - O[0], cam.pos[1], cam.pos[2] - O[2]];
  tBegin('world');
  const baked = streamWorld(O, TEST || frame === 0);
  tEnd(baked ? ms => BAKES.add(baked, ms) : undefined);   // (what the bakes took here scales their estimate)
  const camDelta = sub(cam.pos, cam.prevPos);
  const tanY = Math.tan(cam.fov / 2), tanX = tanY * aspect;
  const jf = frame + JIT;
  const jitter = [halton((jf % 16) + 1, 2) - 0.5, halton((jf % 16) + 1, 3) - 0.5];
  // the detail volume is looked up turned (DETAIL_ROT): the render origin is turned too and wraps in
  // the turned frame (unturned, an origin snap would make it jump). (Nothing in the clouds drifts:
  // the sun map holds their billows, baked once where it lies, render/sunmap.js.)
  const turned = mat3Apply(DETAIL_ROT, O);
  const detailOff = turned.map(c => fmod(c, DETAIL_TILE));
  // the skin's dome tile the same way, at each size's cells (8 to the tile; the sizes set apart as the
  // prototype's are)
  const domeOff = DOME_CELLS.flatMap((c, k) => [...turned.map((v, a) => fmod(v / c + [7.3, 1.7, 4.1][a] * (k + 1), 8)), c]);
  // the sunlit sea of clouds below as a Lambertian deck lit by the low sun: its radiance per unit of
  // sunlight (albedo · sin of the sun's height / π), the light from below on the clouds' bellies and the bird's alike where
  // the sea is in the sun (the lit map's share, chunks/sealit.wgsl)
  const ambSea = scl(sunColorAt(1500), SEA_ALBEDO * SUN_DIR[1] / PI);
  const common = Object.assign(worldUniforms(O), sunMapUniforms(O), {
    tDome: T.dome, tDetail: T.detail, tTsv: T.tsv,
    detailOff, domeOff, sunDir: SUN_DIR, sunCol: sunColTable,
  });
  // (the lookups take its window as it is after)
  tBegin('sunmap');
  refreshSunMap(cam.pos, O, common);
  Object.assign(common, sunMapUniforms(O));
  tEnd();
  tBegin('litmap');
  refreshLitMap(O, common);
  Object.assign(common, sunMapUniforms(O));
  tEnd();

  // --- sky view LUT for the current altitude + ambient (they change slowly with it)
  tBegin('sky');
  if (skyH === null || Math.abs(cam.pos[1] - skyH) > SKY_STEP) {
    skyH = cam.pos[1];
    pass(P.sky, [T.sky], { tTrans: T.trans, tMS: T.ms, camH: skyH * 0.001, sunDir: SUN_DIR });
    dispatch(P.amb, { tSky: T.sky, bAmb: T.amb, sunDir: SUN_DIR, camH: skyH * 0.001 }, [3]);
  }

  // --- probe (bird lighting, mist)
  const birdRel = sub(bird_.pos, cam.pos);
  dispatch(P.probe, Object.assign({}, common, {
    bAmb: T.amb, bProbe: T.probe, camPos: camR, birdRel, ambSea, origin: [O[0], O[2]],
  }), [PROBE_FIELDS]);
  tEnd();
  readProbeAsync();
  // --- the light grid, baked where the camera is once it has wandered off its window (render/lightgrid.js)
  tBegin('light');
  refreshLightGrid(cam.pos, O, common, skyH * 0.001);
  Object.assign(common, lightGridUniforms(O));
  tEnd();

  // --- clouds (low res)
  tBegin('trace');
  pass(P.trace, [T.cloudCol, T.cloudDepth], Object.assign({}, common, {
    tSky: T.sky, bAmb: T.amb, res: [R.lowW, R.lowH], jitter, camPos: camR,
    camRight: cam.right, camUp: cam.up, camFwd: cam.fwd, tanHalf: [tanX, tanY], frame: jf,
    ambSea, hazeK: HAZE_K, dbgMode: DBG_MODE,
  }), { viewport: [0, 0, R.lowW, R.lowH], load: false });   // (nothing reads past it)

  tEnd();
  // --- temporal upsample + sky composite
  tBegin('taau');
  const curVP = viewProjRot(cam.right, cam.up, cam.fwd, cam.fov, aspect);
  const readA = frame % 2 === 0;
  const sunDisk = scl(sunColorAt(cam.pos[1]), 1 / (PI * 0.0052 * 0.0052) * 0.9);
  pass(P.taau, [readA ? T.histB : T.histA, T.scene, readA ? T.fogB : T.fogA], {
    tCur: T.cloudCol, tCurDepth: T.cloudDepth, tHist: readA ? T.histA : T.histB, tHistFog: readA ? T.fogA : T.fogB, tSky: T.sky, tCirrus: T.cirrus,
    lowRes: [R.lowW, R.lowH], lowTex: [R.lowMaxW, R.lowMaxH], res: [w, h], jitter,
    camRight: cam.right, camUp: cam.up, camFwd: cam.fwd, tanHalf: [tanX, tanY],
    prevVP: prevVP || curVP, camDelta, histFrames: RAW ? 0 : R.histFrames, sunDir: SUN_DIR, camPos: camR, hazeK: HAZE_K,
    sunDisk, cirrusCol: scl(sunColorAt(CIRRUS_H), 1.0), cirrusOff: [fmod(O[0] + time * 6, CIRRUS_TILE), fmod(O[2] + time * 2, CIRRUS_TILE)],
    tLayers: T.layers, layerOff: [fmod(O[0] + time * WIND[0] * 1.5, LAYER_TILE), fmod(O[2] + time * WIND[2] * 1.5, LAYER_TILE)], layerCol: layerColUniform,
  });
  // drifting mist puffs: only while the camera is inside cloud (they float in the fog around us)
  if (inCloud > 0.02) {
    pass(P.mist, [T.scene], Object.assign({}, common, {
      bAmb: T.amb, camPos: camR, camOffset: [fmod(cam.pos[0], 180), fmod(cam.pos[1], 180), fmod(cam.pos[2], 180)],
      camRight: cam.right, camUp: cam.up, viewProj: curVP, strength: 0.42 * inCloud,
    }), { load: true, count: 4, instances: 64 });
  }
  tEnd();
  const histTex = readA ? T.histB : T.histA;
  prevVP = curVP;
  R.histFrames = Math.min(R.histFrames + 1, 1000);   // (how many frames the history holds)

  // --- bird
  tBegin('bird');
  if (!NO_BIRD) renderBird(time, curVP, birdRel);
  tEnd();

  // --- bloom
  tBegin('post');
  let src = T.scene;
  for (let i = 0; i < bloomLevels.length; i++) {
    const L = bloomLevels[i];
    pass(P.down, [L], { tSrc: src, srcTexel: [1 / src.w, 1 / src.h], clampHi: BLOOM_CLAMP });
    src = L;
  }
  // (the exposure metered from a level about 60 texels across, before the coarser ones are added
  // onto it)
  dispatch(P.expo, { tSrc: meterLevel(), bExpo: T.expo, base: EXPOSURE, dt: dtFrame, snap: frame === 0 ? 1 : 0 }, [1]);
  // (added onto each finer level)
  for (let i = bloomLevels.length - 1; i > 0; i--) {
    const S = bloomLevels[i], D = bloomLevels[i - 1];
    pass(P.up, [D], { tSrc: S, srcTexel: [1 / S.w, 1 / S.h], dstTexel: [1 / D.w, 1 / D.h], weight: BLOOM_UP_W }, { load: true });
  }

  // --- sun rays
  const sunView = [dot(SUN_DIR, cam.right), dot(SUN_DIR, cam.up), dot(SUN_DIR, cam.fwd)];
  let rayStrength = 0;
  let sunUv = [0.5, 0.5];
  if (sunView[2] > 0.05) {
    sunUv = [0.5 + 0.5 * sunView[0] / sunView[2] / tanX, 0.5 + 0.5 * sunView[1] / sunView[2] / tanY];
    const off = Math.max(Math.abs(sunUv[0] - 0.5), Math.abs(sunUv[1] - 0.5));
    rayStrength = 1 - smoothstep(0.6, 1.3, off);
  }
  if (rayStrength > 0.001) {
    pass(P.raymask, [T.rayA], { tScene: T.scene, camRight: cam.right, camUp: cam.up, camFwd: cam.fwd, tanHalf: [tanX, tanY], sunDir: SUN_DIR, dstTexel: [1 / R.rayW, 1 / R.rayH] });
    pass(P.rayblur, [T.rayB], { tSrc: T.rayA, sunUv, dstTexel: [1 / R.rayW, 1 / R.rayH], stepScale: 1 / 24 / 24 * 0.95, decay: 1.0 });
    pass(P.rayblur, [T.rayA], { tSrc: T.rayB, sunUv, dstTexel: [1 / R.rayW, 1 / R.rayH], stepScale: 1 / 24 * 0.95, decay: 0.93 });
  } else {
    clearPass(T.rayA, [0, 0, 0, 1]);
  }

  // --- final
  const sunC = sunColorAt(cam.pos[1]);
  const out = { view: context.getCurrentTexture().createView(), w, h };
  pass(P.final, [out], {
    tScene: T.scene, tBloom: bloomLevels[0], tRays: T.rayA,
    veil: VEIL, bExpo: T.expo, bloomMix: BLOOM_MIX, bloomScale: BLOOM_MIX / BLOOM_NORM, rayCol: scl(sunC, RAYS_K * rayStrength), time: time % 1000, res: [w, h], view: VIEW, tm: TONEMAP, contrast: CONTRAST, tDbg: histTex, tDbg2: T.cloudDepth, dbgScale: [R.lowW / R.lowMaxW, R.lowH / R.lowMaxH],
  });
  tEnd();
  if (gpuTimer) gpuTimer.resolve();
  const captured = capture ? capture(context.getCurrentTexture()) : null;
  flush();
  if (captured) captured();
  mapProbe();
  if (gpuTimer) gpuTimer.map();
  frame++;
}
// the bloom chain's level the exposure is metered from: about 60 texels across whatever the canvas
function meterLevel() {
  let i = 0;
  while (i < bloomLevels.length - 1 && bloomLevels[i].w > 90) i++;
  return bloomLevels[i];
}
// tests: a hook that copies the image out of the canvas texture before it is presented
let capture = null;
export function captureNext(fn) { capture = fn; }

// The look, each tunable with its URL parameter for trying values (core/params.js)
const EXPOSURE = params.exp ?? 14.0;
const TONEMAP = params.tm ?? 1, CONTRAST = params.con ?? 1.0;
const VIEW = params.view ?? 0, DBG_MODE = params.dbg ?? 0;   // what goes into the final image (1..5), the cloud debug views (1..7)
const JIT = params.jit ?? 0;   // (the test mode: the frame the jitter sequences start at)
const RAW = params.raw;        // each frame's own trace, upsampled without the history: what the trace alone gives a frame
const NO_BIRD = params.nobird; // the world without the bird (the prototype's frames, set beside its path tracer's)
const HAZE_K = params.haze ?? 2.6e-5;
const RAYS_K = params.rays ?? 0.18;
const VEIL = params.veil ?? 0.05;   // the lens's veiling glare: the share of the frame's mean light spread over all of it
const BLOOM_UP_W = params.bloomw ?? 0.6;                              // weight of each coarser bloom level
const BLOOM_NORM = (1 - Math.pow(BLOOM_UP_W, 7)) / (1 - BLOOM_UP_W); // total weight of the 7-level chain
const BLOOM_MIX = params.bloom ?? 0.09;
const BLOOM_CLAMP = params.bclamp ?? 3000;
