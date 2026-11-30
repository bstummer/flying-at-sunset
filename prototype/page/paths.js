// The path tracer over a medium (medium.js): in Disney's scene (shaders/chunks/paths.wgsl: the light counted by where it
// leaves, coloured afterwards), or in the piece's light (shaders/chunks/paths-piece.wgsl: its sun, sky, sea and air).

import { dev, drawPipeline, sumFrames, readBack, cameraFrame, norm } from './gpu.js';
import { common } from './common.js';
import { prepare } from './medium.js';

const TARGETS = 3;         // what a frame is drawn into: twelve numbers a pixel
let skyTexture = null, skySampler = null;

// The piece's sky for the tracer in its light: o { w, h, data: rgba16float rows from the zenith down, base64 } (the azimuth
// across, atan2(x, z) from -pi; the polar angle down)
export async function setSky(o) {
  skyTexture?.destroy();
  skyTexture = dev.createTexture({ size: [o.w, o.h], format: 'rgba16float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  const bytes = await (await fetch('data:application/octet-stream;base64,' + o.data)).arrayBuffer();
  dev.queue.writeTexture({ texture: skyTexture }, bytes, { bytesPerRow: o.w * 8, rowsPerImage: o.h }, [o.w, o.h]);
  skySampler ??= dev.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'clamp-to-edge' });
  await dev.queue.onSubmittedWorkDone();
}

// o: { medium, cam, look, up, fovx (degrees), w, h, samples (of this batch), first (the batch's first sample's number),
//   sun (toward it), bounces (the most scatterings), similarAfter (after how many the similar cloud),
//   piece (the piece's light, or none: Disney's scene): { deck: [bottom, top, extinction], air: [haze, saturation, 0, haze's
//   scale height], rayS: [r, g, b, scale height], mie: [extinction, scale height, rise], sunCol: 16 x [r, g, b] } }
// -> the batch's sums raw, base64: the three targets' rgba16float rows one target after the other (what each holds: the
//    shaders' headers)
export async function paths(o) {
  const M = await prepare(o.medium);
  const sun = norm(o.sun);
  const { w, h } = o;
  const { fwd, right, up } = cameraFrame(o);
  const P = o.piece;
  if (P && !skyTexture) throw new Error('the piece\'s light needs its sky first (setSky)');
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
    ...(P ? [...P.deck, 0, ...P.air, ...P.rayS, ...P.mie, 0, ...P.sunCol.flatMap((c) => [...c, 0])] : []),
  ]);
  const pipeline = await drawPipeline((P ? 'paths-piece-' : 'paths-') + M.shader, 'rgba16float', true, TARGETS);
  const resources = (s) => {
    const r = [uniforms(s), M.texture, common.mips, M.domes ?? null, ...M.forPaths];
    if (P) { r[6] = skyTexture; r[7] = skySampler; }
    return r;
  };
  // strips of about 90 000 pixels (a strip outlasting the GPU's watchdog fails the frame; a small frame cut as finely waits
  // on its longest path strip after strip, and leaves the GPU idle)
  const strips = Math.max(1, Math.ceil(w * h / 90000));
  const sums = await sumFrames(pipeline, w, h, o.samples, strips, resources, TARGETS);
  let raw = '';
  for (const sum of sums) { raw += atob(await readBack(sum, w, h, 8)); sum.destroy(); }
  return btoa(raw);
}
