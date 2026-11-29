// The path tracer (shaders/chunks/paths.wgsl) over a medium (medium.js), with its bake of the optical depth toward the sun
// (shaders/sun-depth-*.wgsl), made again when the medium or the sun changes.

import { dev, computePipeline, compute, drawPipeline, sumFrames, readBack, cameraFrame, norm, volume, STORED } from './gpu.js';
import { common } from './common.js';
import { field } from './bake.js';
import { prepare } from './medium.js';

const FINE_STEP = 10;      // the field: the path's own steps toward the sun before the baked depth takes over (m; six of them)
let depth = { key: null, of: null, texture: null };

async function sunDepth(M, sun, extinction) {
  const key = JSON.stringify([M.key, sun, extinction]);
  if (depth.key === key && depth.of === M.texture) return depth.texture;
  depth.texture?.destroy();
  const grid = M.depthGrid, texture = volume(grid, 'rgba16float', STORED);
  const pipeline = await computePipeline('sun-depth-' + M.shader);
  const isField = M.shader === 'field';
  for (let z0 = 0; z0 < grid[2]; z0 += 4) {
    const ab = new ArrayBuffer(isField ? 128 : 64);
    new Float32Array(ab, 0, 12).set([...sun, extinction, ...M.bmin, 0, ...M.bsize, 0]);
    new Uint32Array(ab, 48, 4).set([...grid, z0]);
    if (isField) new Float32Array(ab, 64, 16).set([...M.own, FINE_STEP, field.cell * 0.5, 0, 0]);
    await compute(pipeline, [ab, M.texture, common.mips, texture, ...M.noise], [Math.ceil(grid[0] / 8), Math.ceil(grid[1] / 8), 4]);
    if (isField || (z0 & 31) === 0) await dev.queue.onSubmittedWorkDone();
  }
  await dev.queue.onSubmittedWorkDone();
  depth = { key, of: M.texture, texture };
  return texture;
}

// o: { medium, cam, look, up, fovx (degrees), w, h, samples (of this batch), first (the batch's first sample's number),
//   sun (toward it), bounces (the most scatterings), similarAfter }
// -> the batch's sum raw: rgba16float rows, base64 (r: the sun's light, g: the paths out to the sky, b: out to the ground,
//    a: the paths that met cloud)
export async function paths(o) {
  const M = await prepare(o.medium);
  const sun = norm(o.sun);
  const depthTexture = await sunDepth(M, sun, o.medium.extinction);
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
    FINE_STEP, 0, 0, 0,
  ]);
  const pipeline = await drawPipeline('paths-' + M.shader, 'rgba16float', true);
  const sum = await sumFrames(pipeline, w, h, o.samples, 24, (s) => [uniforms(s), M.texture, common.mips, depthTexture, ...M.noise]);
  const raw = await readBack(sum, w, h, 8);
  sum.destroy();
  return raw;
}
