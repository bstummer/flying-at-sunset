// The path tracer (shaders/chunks/paths.wgsl) over a medium (medium.js).

import { drawPipeline, sumFrames, readBack, cameraFrame, norm } from './gpu.js';
import { common } from './common.js';
import { prepare } from './medium.js';

const TARGETS = 3;         // what a frame is drawn into (shaders/chunks/paths.wgsl): twelve numbers a pixel

// o: { medium, cam, look, up, fovx (degrees), w, h, samples (of this batch), first (the batch's first sample's number),
//   sun (toward it), bounces (the most scatterings), similarAfter (after how many the similar cloud) }
// -> the batch's sums raw, base64: the three targets' rgba16float rows one target after the other (the first: the sun's
//    light, the paths out to the sky, out to the ground, the paths that met cloud; the others: the paths out by band of
//    elevation, shaders/chunks/paths.wgsl)
export async function paths(o) {
  const M = await prepare(o.medium);
  const sun = norm(o.sun);
  const { w, h } = o;
  const { fwd, right, up } = cameraFrame(o);
  const uniforms = (sample) => new Float32Array([
    ...o.cam, Math.tan(o.fovx * Math.PI / 360),
    ...right, w / h,
    ...up, o.first + sample,
    ...fwd, 0,
    ...sun, o.medium.extinction,
    ...M.bmin, 0,
    ...M.bsize, o.medium.g,
    w, h, o.bounces, o.similarAfter,
    ...M.own,
  ]);
  const pipeline = await drawPipeline('paths-' + M.shader, 'rgba16float', true, TARGETS);
  // strips of about 90 000 pixels (a strip outlasting the GPU's watchdog fails the frame; a small frame cut as finely waits
  // on its longest path strip after strip, and leaves the GPU idle)
  const strips = Math.max(1, Math.ceil(w * h / 90000));
  const sums = await sumFrames(pipeline, w, h, o.samples, strips, (s) => [uniforms(s), M.texture, common.mips, null, ...M.forPaths], TARGETS);
  let raw = '';
  for (const sum of sums) { raw += atob(await readBack(sum, w, h, 8)); sum.destroy(); }
  return btoa(raw);
}
