// The two media the volume renderers (march.js, paths.js) draw, and what a shader needs of each:
//   { kind: 'field', extinction, g, edge, base, noise1: [height, tile], noise2: [height, tile] }
//     the generated cloud's baked field (bake.js) as shaders/chunks/medium-field.wgsl reads it; lengths in metres
//   { kind: 'volume', name, mips: [[nx, ny, nz], ...], bmin, bsize, extinction, g }
//     a density volume (Disney's cloud) with its blurred levels, handed over by the runner in slabs (window.__volumeSlab:
//     level, first layer, layers -> bytes, base64); lengths in the volume's own units
// extinction: at density 1; g: the phase function's.

import { dev, volume } from './gpu.js';
import { common } from './common.js';
import { field } from './bake.js';

let loaded = { name: null, texture: null };

async function volumeTexture(m) {
  if (loaded.name === m.name) return loaded.texture;
  loaded.texture?.destroy();
  const texture = dev.createTexture({ size: m.mips[0], dimension: '3d', format: 'r8unorm', mipLevelCount: m.mips.length, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  for (let l = 0; l < m.mips.length; l++) {
    const [nx, ny, nz] = m.mips[l], per = Math.max(1, Math.floor((6 << 20) / (nx * ny)));
    for (let z0 = 0; z0 < nz; z0 += per) {
      const n = Math.min(per, nz - z0);
      const bytes = await (await fetch('data:application/octet-stream;base64,' + await window.__volumeSlab(l, z0, n))).arrayBuffer();
      dev.queue.writeTexture({ texture, mipLevel: l, origin: [0, 0, z0] }, bytes, { bytesPerRow: nx, rowsPerImage: ny }, [nx, ny, n]);
      await dev.queue.onSubmittedWorkDone();     // (slab by slab: the writes wait in one staging buffer, which has a size limit)
    }
  }
  loaded = { name: m.name, texture };
  return texture;
}

// -> what a shader of this medium is given: its name's ending, its texture, its box, the uniforms of medium-field.wgsl
// (field, noise1, noise2: zeros for a volume), a grid for the sun's depth, and a key that changes when the medium does
export async function prepare(m) {
  if (m.kind === 'volume') {
    return { shader: 'volume', texture: await volumeTexture(m), bmin: m.bmin, bsize: m.bsize, own: new Array(12).fill(0), noise: [],
      depthGrid: m.mips[0].map((n) => Math.ceil(n / 3)), key: [m.name] };
  }
  const own = [field.range, m.edge, m.base, 0, ...m.noise1, 0, 0, ...m.noise2, 0, 0];
  return { shader: 'field', texture: field.texture, bmin: field.origin, bsize: field.dims.map((n) => n * field.cell), own, noise: [common.noise, common.repeat],
    depthGrid: field.dims, key: own };
}
