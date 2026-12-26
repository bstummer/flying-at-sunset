// One frame, render(time, dt): its passes in order, each group timed (render/timing.js)
//
// - world: apply what the world's worker sent for the clipmaps (render/stream.js); sunmap: bake a slab
//   of the sun map (render/sunmap.js), with the billows as they are now;
// - sky: the sky view (192×108) and the ambient light, again whenever the camera has moved 10 m up
//   or down; light: a slice of the light grid's bake, where a level's window lies behind the camera
//   (render/lightgrid.js); probe: light and cloud at the bird and the camera, read back later (render/probe.js);
// - air: the clouds' shadows in the haze (render/air.js);
// - trace: the clouds at R.scale of the canvas, jittered each frame, in several passes (render/trace.js);
// - taau: upsampled to full resolution over the sky, the sun's disk and the high
//   cloud (shaders/taau.js); drifting mist puffs while the camera is in cloud (shaders/mist.js);
// - bird: its shadow map and mesh, laid over the scene (render/bird.js);
// - post: bloom (a 7-level chain), the exposure metered from one of its levels (shaders/exposure.wgsl),
//   sun rays (while the sun is near the view) and the final pass onto the canvas (shaders/post.js);
// then the commands are submitted (flush) and the probe and the timestamps read back. The look's
// tunables, each with its URL parameter, are at the end.

import { params, TEST } from '../core/params.js';
import { dot, fmod, halton, mat3Apply, mat4Mul, perspective, PI, scl, smoothstep, sub, tileAt, viewFromBasis } from '../math.js';
import { CIRRUS_AT, CIRRUS_H, DETAIL_ROT, DETAIL_TILE, DOME_CELLS, DOME_TILE, FIBRES_AT, FIBRES_H, HIGH_WEATHER, REACH_TILE, SLOW_WRAP, SUN_DIR, WIND } from '../constants.js';
import { clearPass, context, dispatch, enc, flush, pass } from './gpu.js';
import { sunColorAt, sunColTable } from './sun.js';
import { P, T } from './setup.js';
import { growTowers } from './towers.js';
import { GROWS } from './grow.js';
import { BAKES, originOf, streamWorld, worldUniforms } from './stream.js';
import { refreshSunMap, sunMapUniforms } from './sunmap.js';
import { LIGHT, LIGHT_BAKES, lightGridUniforms, refreshLightGrid } from './lightgrid.js';
import { bloomLevels, forgetTargets, R } from './targets.js';
import { steadied } from './pixels.js';
import { settling } from './resolution.js';
import { forgetProbe, inCloud, mapProbe, readProbeAsync } from './probe.js';
import { bird_ } from '../flight/flight.js';
import { skimTopAt } from '../world/queries.js';
import { cam } from '../flight/camera.js';
import { gpuTimer, tBegin, tEnd } from './timing.js';
import { shadeAir } from './air.js';
import { forgetLit, traceClouds } from './trace.js';
import { renderBird } from './bird.js';
import { PROBE_FIELDS } from '../shaders/probe.js';

export let frame = 0;
const GROW_MS = 2.2;   // ms a frame for the towers' growing, while any is to be grown
let prevVP = null;
let skyH = null;     // the camera height the sky view and the ambient light were made for
const SKY_STEP = 10; // m: made again once the camera has moved this far up or down
// (tests: the next frame is a page's first again, in the world as it stands: core/capture.js, window.__again)
export function firstFrameAgain() {
  frame = 0; prevVP = null; skyH = null;
  forgetTargets(); forgetProbe(); forgetLit();
  for (const b of [T.amb, T.probe, T.expo]) enc().clearBuffer(b.buf);
}

function viewProjRot(camR, camU, camF, fovy, aspect) {
  const V = viewFromBasis(camR, camU, camF, [0, 0, 0]);
  return mat4Mul(perspective(fovy, aspect, 0.05, 1e8), V);
}

export function render(time, dtFrame) {
  const w = R.w, h = R.h, aspect = w / h;
  // --- dynamic cloud resolution
  R.lowW = Math.max(16, Math.round(w * R.scale)); R.lowH = Math.max(16, Math.round(h * R.scale));
  R.lowW = Math.min(R.lowW, R.lowMaxW); R.lowH = Math.min(R.lowH, R.lowMaxH);
  R.shown = TEST || !R.shown || settling() ? R.scale : steadied(R.shown, R.scale, dtFrame);
  // render space: the world around an origin snapped near the camera; stream the world volumes
  const O = originOf(cam.pos);
  const camR = [cam.pos[0] - O[0], cam.pos[1], cam.pos[2] - O[2]];
  tBegin('world');
  const baked = streamWorld(O, TEST || frame === 0, dtFrame);
  // (what the bakes took here scales their estimate; the tests' frames repeat: not by a clock)
  tEnd(baked && !TEST ? ms => BAKES.add(baked, ms) : undefined);
  const camDelta = sub(cam.pos, cam.prevPos);
  const tanY = Math.tan(cam.fov / 2), tanX = tanY * aspect;
  const jf = frame + (params.jit ?? 0);   // (?jit, the test mode: the frame the jitter sequences start at)
  // (128 places: at a trace of 0.22 a pixel of it spans 21 of the canvas's, and every one of them wants rays of its own)
  const jitter = [halton((jf % 128) + 1, 2) - 0.5, halton((jf % 128) + 1, 3) - 0.5];
  // the detail volume is looked up turned (DETAIL_ROT): the render origin is turned too and wraps in
  // the turned frame (unturned, an origin snap would make it jump), at the largest tile it is looked up at. (Nothing in the clouds drifts:
  // the sun map holds their billows, baked once where it lies, render/sunmap.js.)
  const turned = mat3Apply(DETAIL_ROT, O);
  const detailOff = turned.map(c => fmod(c, REACH_TILE)), slowOff = turned.map(c => fmod(c, SLOW_WRAP));
  // the skin's dome tile the same way, at each size's cells (DOME_TILE to the tile; the sizes set apart as the
  // prototype's are)
  const domeOff = DOME_CELLS.flatMap((c, k) => [...turned.map((v, a) => fmod(v / c + [7.3, 1.7, 4.1][a] * (k + 1), DOME_TILE)), c]);
  const common = Object.assign(worldUniforms(O), sunMapUniforms(O), {
    tDome: T.dome, tDetail: T.detail, tTsv: T.tsv,
    detailOff, slowOff, domeOff, sunDir: SUN_DIR, sunCol: sunColTable,
  });
  // (the lookups take its window as it is after)
  tBegin('sunmap');
  refreshSunMap(cam.pos, O, common, dtFrame);
  Object.assign(common, sunMapUniforms(O));
  tEnd();

  // --- sky view LUT for the current altitude + ambient (they change slowly with it)
  tBegin('sky');
  if (skyH === null || Math.abs(cam.pos[1] - skyH) > SKY_STEP) {
    skyH = cam.pos[1];
    for (const [sky, seen] of [[T.sky, 0], [T.skySeen, 1]]) pass(P.sky, [sky], { tTrans: T.trans, tMS: T.ms, camH: skyH * 0.001, sunDir: SUN_DIR, seen });
    dispatch(P.amb, { tSky: T.sky, bAmb: T.amb, sunDir: SUN_DIR, camH: skyH * 0.001 }, [3]);
  }

  tEnd();

  // --- the light grid: a slice of a level's bake, once the camera has wandered off its window (render/lightgrid.js)
  // (the first frame's bakes, whole, aren't what a frame takes: not for the resolution)
  // --- the towers' growing (render/towers.js)
  tBegin('grow');
  const grew = TEST ? 0 : growTowers(GROW_MS / GROWS.k);
  tEnd(grew ? ms => GROWS.add(grew, ms) : undefined);

  tBegin('light', LIGHT.some(g => !g.valid));
  const lit = refreshLightGrid(cam.pos, O, common, skyH * 0.001, dtFrame, baked * BAKES.k);
  Object.assign(common, lightGridUniforms(O));
  tEnd(lit && !TEST ? ms => LIGHT_BAKES.add(lit, ms) : undefined);

  // --- probe (bird lighting, mist)
  tBegin('probe');
  const birdRel = sub(bird_.pos, cam.pos);
  dispatch(P.probe, Object.assign({}, common, {
    bAmb: T.amb, bProbe: T.probe, bExpo: T.expo, camPos: camR, birdRel, skimTop: skimTopAt(bird_.pos[0], bird_.pos[2]),
  }), [PROBE_FIELDS]);
  tEnd();
  readProbeAsync();

  // --- the clouds' shadows in the air, then the clouds (low res)
  const ray = Object.assign({}, common, {
    tSky: T.skySeen, bAmb: T.amb, bExpo: T.expo, tAir: T.air, res: [R.lowW, R.lowH], jitter, camPos: camR,
    camRight: cam.right, camUp: cam.up, camFwd: cam.fwd, tanHalf: [tanX, tanY],
    pix: 2 * tanY / Math.max(16, h * R.shown), hazeK: HAZE_K, dbgMode: DBG_MODE,
  });
  tBegin('air');
  shadeAir(ray);
  tEnd();
  traceClouds(ray);
  // --- temporal upsample + sky composite
  tBegin('taau');
  const curVP = viewProjRot(cam.right, cam.up, cam.fwd, cam.fov, aspect);
  const readA = frame % 2 === 0;
  const sunDisk = scl(sunColorAt(cam.pos[1]), 1 / (PI * 0.0052 * 0.0052) * 0.9);
  pass(P.taau, [readA ? T.histB : T.histA, T.scene, readA ? T.keptB : T.keptA], {
    tCur: T.cloudCol, tCurDepth: T.cloudDepth, tHist: readA ? T.histA : T.histB, tHistKept: readA ? T.keptA : T.keptB, tSky: T.skySeen, tHigh: T.high, tAir: T.air, bAmb: T.amb,
    lowRes: [R.lowW, R.lowH], lowTex: [R.lowMaxW, R.lowMaxH], res: [w, h], jitter,
    camRight: cam.right, camUp: cam.up, camFwd: cam.fwd, tanHalf: [tanX, tanY],
    prevVP: prevVP || curVP, camDelta, histFrames: RAW ? 0 : R.histFrames, sunDir: SUN_DIR, camPos: camR, hazeK: HAZE_K,
    sunDisk, cirrusCol: sunColorAt(CIRRUS_H), fibresCol: sunColorAt(FIBRES_H),
    // (the high cloud drifts with the wind up there)
    cirrusOff: tileAt(CIRRUS_AT, O[0] + time * 6, O[2] + time * 2), weatherOff: tileAt(HIGH_WEATHER, O[0] + time * 6, O[2] + time * 2),
    fibresOff: tileAt(FIBRES_AT, O[0] + time * WIND[0] * 1.5, O[2] + time * WIND[2] * 1.5),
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
const TONEMAP = params.tm ?? 1, CONTRAST = params.con ?? 1.07;
const VIEW = params.view ?? 0, DBG_MODE = params.dbg ?? 0;   // what goes into the final image (1..5), the cloud debug views (1..7)
const RAW = params.raw;        // each frame's own trace, upsampled without the history: what the trace alone gives a frame
const NO_BIRD = params.nobird; // the world without the bird (the prototype's frames, set beside its path tracer's)
const HAZE_K = params.haze ?? 2.6e-5;
const RAYS_K = params.rays ?? 0.18;
const VEIL = params.veil ?? 0.03;   // the lens's veiling glare: the share of the frame's mean light spread over all of it
const BLOOM_UP_W = params.bloomw ?? 0.6;                              // weight of each coarser bloom level
const BLOOM_NORM = (1 - Math.pow(BLOOM_UP_W, 7)) / (1 - BLOOM_UP_W); // total weight of the 7-level chain
const BLOOM_MIX = params.bloom ?? 0.09;
const BLOOM_CLAMP = params.bclamp ?? 3000;
