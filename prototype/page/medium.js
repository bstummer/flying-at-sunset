// The two media the volume renderers (march.js, paths.js) draw, and what a shader needs of each:
//   { kind: 'field', extinction, g, edge, base, noise1: [height, tile], noise2: [height, tile], edge0 }
//     the generated cloud's baked field (bake.js) as shaders/chunks/medium-field.wgsl reads it; lengths in metres; edge0
//     (optional) the engine's profile in place of the ramp from nothing: the share of the density at the surface; crown
//     (optional) the share of noise2 kept to faces that look up; domes (optional): [the largest cell (m), how many sizes], the
//     surface renderer's skin raised at render time, and domeH, domeStep, domeOn (optional) its numbers (medium-field.wgsl:
//     0.45, 0.4, 0.6) and domePow (a power on each dome's height, 0 none); fray (optional): old cloud's edge width (m), young cloud's `edge`
//   { kind: 'volume', name, mips: [[nx, ny, nz], ...], bricks: [bx, by, bz], bmin, bsize, extinction, g }
//     a density volume (Disney's cloud) with its blurred levels and the most density in each brick of voxels (render.mjs),
//     handed over by the runner in slabs (window.__volumeSlab: level or 'bricks', first layer, layers -> bytes, base64);
//     lengths in the volume's own units
// extinction: at density 1; g: the phase function's.

import { dev } from './gpu.js';
import { common } from './common.js';
import { field } from './bake.js';

let loaded = { name: null, texture: null, bricks: null };

// a level of a texture of bytes, handed over slab by slab (window.__volumeSlab: which, first layer, layers)
async function upload(texture, level, which, [nx, ny, nz]) {
  const per = Math.max(1, Math.floor((6 << 20) / (nx * ny)));
  for (let z0 = 0; z0 < nz; z0 += per) {
    const n = Math.min(per, nz - z0);
    const bytes = await (await fetch('data:application/octet-stream;base64,' + await window.__volumeSlab(which, z0, n))).arrayBuffer();
    dev.queue.writeTexture({ texture, mipLevel: level, origin: [0, 0, z0] }, bytes, { bytesPerRow: nx, rowsPerImage: ny }, [nx, ny, n]);
    await dev.queue.onSubmittedWorkDone();     // (slab by slab: the writes wait in one staging buffer, which has a size limit)
  }
}
async function volumeTexture(m) {
  if (loaded.name === m.name) return loaded;
  loaded.texture?.destroy();
  loaded.bricks?.destroy();
  const texture = dev.createTexture({ size: m.mips[0], dimension: '3d', format: 'r8unorm', mipLevelCount: m.mips.length, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  for (let l = 0; l < m.mips.length; l++) await upload(texture, l, l, m.mips[l]);
  const bricks = dev.createTexture({ size: m.bricks, dimension: '3d', format: 'r8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  await upload(bricks, 0, 'bricks', m.bricks);
  loaded = { name: m.name, texture, bricks };
  return loaded;
}

// -> what a shader of this medium is given: its name's ending, its texture, its box, the uniforms of medium-field.wgsl
// (field, noise1, noise2, skin: zeros for a volume), the field's tile of packed domes (domes, at binding 3), the textures the cheap
// light's (noise) and the path tracer's shaders (forPaths) read besides, from binding 4 on
export async function prepare(m) {
  if (m.kind === 'volume') {
    const v = await volumeTexture(m);
    return { shader: 'volume', texture: v.texture, bmin: m.bmin, bsize: m.bsize, own: new Array(16).fill(0), noise: [], forPaths: [v.bricks] };
  }
  const own = [field.range, m.edge, m.base, m.edge0 ?? 0, ...m.noise1, ...(m.domes ?? [0, 0]), ...m.noise2, m.crown ?? 0, m.fray ?? 0, m.domeH ?? 0.45, m.domeStep ?? 0.4, m.domeOn ?? 0.6, m.domePow ?? 0];
  return { shader: 'field', texture: field.texture, domes: common.domes, bmin: field.origin, bsize: field.dims.map((n) => n * field.cell), own, noise: [common.noise, common.repeat],
    forPaths: [common.noise, common.repeat] };
}
