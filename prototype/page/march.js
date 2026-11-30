// The cheap light (shaders/chunks/march.wgsl) over a medium (medium.js).

import { drawPipeline, sumFrames, resolve, cameraFrame, norm } from './gpu.js';
import { common } from './common.js';
import { prepare } from './medium.js';

// o: { medium, cam, look, up, fovx (degrees), w, h, frames, sun (toward it), sunCol, skyCol, gndCol,
//   step (the view's), lightScale (the light marches' steps are in the Disney scene's units: times this),
//   light: { orders, lightKept, depthKept, gKept, k, strength, cone, blur } (march.wgsl's direct and diffuse),
//   exposure, gamma (0: the filmic curve), knee,
//   sky: the sky behind as six stops down the frame [[r, g, b (sRGB levels), v] ...], or none: one made of the sky's light }
// -> the frame, rgba8, base64
export async function march(o) {
  const M = await prepare(o.medium);
  const { w, h, frames } = o;
  const { fwd, right, up } = cameraFrame(o);
  // the stops as light: a picture's levels back through the display's curve and the exposure
  const lin = (s) => Math.pow(s / 255, o.gamma > 1.05 ? o.gamma : 2.2) / o.exposure;
  const sky = o.sky ? o.sky.map((s) => [lin(s[0]), lin(s[1]), lin(s[2]), s[3]])
    : [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => { const t = v * v; return [0, 1, 2].map((c) => o.skyCol[c] * (1 + 1.6 * t) + [0.05, 0.07, 0.07][c] * t).concat(v); });
  const L = o.light;
  const uniforms = (frame) => new Float32Array([
    ...o.cam, Math.tan(o.fovx * Math.PI / 360),
    ...right, w / h,
    ...up, frame,
    ...fwd, 0,
    ...norm(o.sun), o.medium.extinction,
    ...M.bmin, o.step,
    ...M.bsize, o.medium.g,
    ...o.sunCol, 0,
    ...o.skyCol, 0,
    ...o.gndCol, 0,
    w, h, o.lightScale, 0,
    L.orders, L.lightKept, L.depthKept, L.gKept,
    L.k, L.strength, L.cone, L.blur,
    ...M.own,
    0, 0, 0, 0,
    ...sky.flat(),
  ]);
  const pipeline = await drawPipeline('march-' + M.shader, 'rgba16float', true);
  const sum = await sumFrames(pipeline, w, h, frames, 12, (f) => [uniforms(f), M.texture, common.mips, M.domes ?? null, ...M.noise]);
  const pixels = await resolve(sum, w, h, frames, o.exposure, o.gamma, o.knee);
  sum.destroy();
  return pixels;
}
