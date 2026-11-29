// The bake: a cloud's blobs (cloud/mass.mjs) to the field every renderer reads. The blobs are joined into a distance volume
// (shaders/blobs.wgsl), the passes of billows move its surface, large first (shaders/billows.wgsl), and the result is packed
// to 8 bits a channel (shaders/field.wgsl): the signed distance over `range`, and how young the cloud is.

import { dev, computePipeline, compute, volume, STORED } from './gpu.js';

export const field = {};      // texture, origin (its corner, m), cell (m), dims, range (m): the cloud that is baked

const SLAB = 8;        // layers of the volume a dispatch (a whole volume at once would outlast the GPU's watchdog)
const REACH = 700;     // how far past its radius a blob still shapes the distance: its soft join (m)

// { dims: [nx, ny, nz], cell, origin, range, blobs: [[x, y, z, rh, ryU, ryD, an, ang, k, age], ...],
//   passes: [{ height, size, seed, drawnIn, down, old, toSurface, onto: { ratio, keep, from, to } or null }] } (cloud/recipe.mjs)
export async function bake({ dims, cell, origin, range, blobs, passes }) {
  const t0 = performance.now();
  field.texture?.destroy();
  Object.assign(field, { texture: volume(dims, 'rgba8unorm', STORED), origin, cell, dims, range });
  let dist = volume(dims, 'r32float', STORED), next = volume(dims, 'r32float', STORED);
  const age = volume(dims, 'rgba8unorm', STORED);
  // each slab's blobs: those that reach its layers
  const slabs = [], data = [];
  for (let z0 = 0; z0 < dims[2]; z0 += SLAB) {
    const za = origin[2] + z0 * cell - REACH, zb = origin[2] + (z0 + SLAB) * cell + REACH;
    const first = data.length / 12;
    for (const b of blobs) {
      const r = b[3] * Math.max(b[6], 1 / b[6]);
      if (b[2] + r < za || b[2] - r > zb) continue;
      data.push(...b, 0, 0);
    }
    slabs.push({ z0, first, count: data.length / 12 - first });
  }
  const list = dev.createBuffer({ size: Math.max(data.length, 12) * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  dev.queue.writeBuffer(list, 0, new Float32Array(data));
  // a shader's uniforms: the volume, the slab, then the shader's own numbers
  const uniforms = (slab, own = []) => {
    const ab = new ArrayBuffer(48 + own.length * 4);
    new Float32Array(ab, 0, 4).set([...origin, cell]);
    new Uint32Array(ab, 16, 8).set([...dims, 0, slab.z0, slab.first, slab.count, 0]);
    new Float32Array(ab, 48, own.length).set(own);
    return ab;
  };
  const groups = [Math.ceil(dims[0] / 8), Math.ceil(dims[1] / 8), SLAB];
  const joinBlobs = await computePipeline('blobs'), billows = await computePipeline('billows'), pack = await computePipeline('field');
  for (const slab of slabs) await compute(joinBlobs, [uniforms(slab), list, dist, age], groups);
  await dev.queue.onSubmittedWorkDone();
  for (const p of passes) {
    const own = [p.height, p.size, p.drawnIn, p.seed, p.down, p.old, p.toSurface, 0, p.onto?.ratio ?? 0, p.onto?.keep ?? 0, p.onto?.from ?? 0, p.onto?.to ?? 0];
    for (const slab of slabs) await compute(billows, [uniforms(slab, own), dist, age, next], groups);
    await dev.queue.onSubmittedWorkDone();
    [dist, next] = [next, dist];
  }
  for (const slab of slabs) await compute(pack, [uniforms(slab, [range, 0, 0, 0]), dist, age, field.texture], groups);
  await dev.queue.onSubmittedWorkDone();
  list.destroy(); dist.destroy(); next.destroy(); age.destroy();
  return `baked ${blobs.length} blobs into ${dims.join(' x ')} cells of ${cell} m in ${(performance.now() - t0).toFixed(0)} ms`;
}
