// What the renderers share, made once: the two noise volumes (shaders/noise-volumes.wgsl), the tile of packed domes the field
// medium's skin reads (shaders/dome-tile.wgsl) and the samplers.

import { dev, computePipeline, compute, volume, STORED } from './gpu.js';

export const common = {};      // noise, warp, domes: the volumes; linear, mips, repeat: samplers

export async function makeCommon() {
  common.noise = volume([128, 128, 128], 'rgba8unorm', STORED);
  common.warp = volume([128, 128, 128], 'rgba8unorm', STORED);
  await compute(await computePipeline('noise-volumes'), [common.noise, common.warp], [32, 32, 32]);
  common.domes = volume([128, 128, 128], 'rgba8unorm', STORED);
  await compute(await computePipeline('dome-tile'), [common.domes], [32, 32, 32]);
  const clamp = { addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge', addressModeW: 'clamp-to-edge' };
  common.linear = dev.createSampler({ magFilter: 'linear', minFilter: 'linear', ...clamp });
  common.mips = dev.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', ...clamp });
  common.repeat = dev.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat' });
  await dev.queue.onSubmittedWorkDone();
}
