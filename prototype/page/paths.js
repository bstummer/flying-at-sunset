// The path tracer over a medium (medium.js): in Disney's scene (shaders/chunks/paths.wgsl: the light counted by where it
// leaves, coloured afterwards), or in the piece's light (shaders/chunks/paths-piece.wgsl: its sun, sky, sea and air).

import { dev, drawPipeline, computePipeline, bind, sumFrames, readBack, cameraFrame, norm } from './gpu.js';
import { common } from './common.js';
import { prepare } from './medium.js';

const TARGETS = 3;         // what a frame is drawn into: twelve numbers a pixel
let skyTexture = null, skySampler = null;
// the world's sea (shaders/chunks/sea-world.wgsl): its heights and the highest over blocks; 1 x 1 stand-ins while there is none
let seaTexture = null, seaMax = null;

// The world's sea for the tracer in the piece's light: o { n (texels a side), levels (of the highest over blocks: the first
// of blocks of 4 texels) }, the floats (the heights four a texel: the height, its slopes along x and z, 0) handed over by the runner row by row (window.__seaSlab: level, -1 the heights; first
// row; rows -> bytes, base64). null: none (the flat deck).
export async function setSea(o) {
  seaTexture?.destroy(); seaMax?.destroy();
  const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST;
  if (!o) { seaTexture = seaMax = null; return; }
  seaTexture = dev.createTexture({ size: [o.n, o.n], format: 'rgba32float', usage });
  const m = o.n / 4;
  seaMax = dev.createTexture({ size: [m, m], format: 'r32float', usage, mipLevelCount: o.levels });
  const up = async (texture, level, w) => {
    const px = texture === seaTexture ? 16 : 4, per = Math.max(1, Math.floor((4 << 20) / (w * px)));
    for (let y0 = 0; y0 < w; y0 += per) {
      const rows = Math.min(per, w - y0);
      const bytes = await (await fetch('data:application/octet-stream;base64,' + await window.__seaSlab(texture === seaTexture ? -1 : level, y0, rows))).arrayBuffer();
      dev.queue.writeTexture({ texture, mipLevel: texture === seaTexture ? 0 : level, origin: [0, y0] }, bytes, { bytesPerRow: w * px, rowsPerImage: rows }, [w, rows]);
      await dev.queue.onSubmittedWorkDone();
    }
  };
  await up(seaTexture, 0, o.n);
  for (let l = 0; l < o.levels; l++) await up(seaMax, l, m >> l);
}
const standIn = () => dev.createTexture({ size: [1, 1], format: 'r32float', usage: GPUTextureUsage.TEXTURE_BINDING });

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
//   scale height], rayS: [r, g, b, scale height], mie: [extinction, scale height, rise], sunCol: 16 x [r, g, b], sea: the world's
//   sea's twelve numbers (sea-world.wgsl's u.seaA to u.seaC; none: the flat deck) } }
// -> the batch's sums raw, base64: the three targets' rgba16float rows one target after the other (what each holds: the
//    shaders' headers)
// the tracer's uniforms (the shaders' U) for a sample of a frame
function pathUniforms(o, M, sample) {
  const sun = norm(o.sun), { w, h } = o, { fwd, right, up } = cameraFrame(o), P = o.piece;
  return new Float32Array([
    ...o.cam, Math.tan(o.fovx * Math.PI / 360),
    ...right, w / h,
    ...up, o.first + sample,
    ...fwd, 0,
    ...sun, o.medium.extinction,
    ...M.bmin, 0,
    ...M.bsize, o.medium.g,
    w, h, o.bounces, o.similarAfter,
    ...M.own,
    ...(P ? [...P.deck, 0, ...P.air, ...P.rayS, ...P.mie, 0, ...P.sunCol.flatMap((c) => [...c, 0]), ...(P.sea ?? new Array(12).fill(0))] : []),
  ]);
}

// The light grid (shaders/chunks/paths-grid.wgsl): kept on the page between the bake and the frames read from it
let lightGrid = null;      // { buffer, min, cell, dims }
// the grid's uniforms (G): its corner and cell, its size, a dispatch of the bake, the limits
function gridUniforms(g, run = [0, 0, 0, 0], lim = [0, 0, 0, 0]) {
  const ab = new ArrayBuffer(64);
  new Float32Array(ab, 0, 4).set([...g.min, g.cell]);
  new Uint32Array(ab, 16, 8).set([...g.dims, g.dims[0] * g.dims[1] * g.dims[2], ...run]);
  new Float32Array(ab, 48, 4).set(lim);
  return ab;
}
// o: as paths' (the camera's only for the sea's curve), and grid: { min (m), cell (m), dims, lim (m: how far from the baked
// surface a point is baked) }, paths (a point), per (paths a point a dispatch) -> what the bake took
export async function gridBake(o) {
  const t0 = performance.now();
  const M = await prepare(o.medium), P = o.piece, g = o.grid;
  if (!P || !skyTexture) throw new Error('the light grid is baked in the piece\'s light (setSky first)');
  lightGrid?.buffer.destroy();
  const n = g.dims[0] * g.dims[1] * g.dims[2];
  lightGrid = { ...g, buffer: dev.createBuffer({ size: n * 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }) };
  const pipeline = await computePipeline('paths-grid-field');
  let stand = null;
  const fixed = [null, M.texture, common.mips, M.domes ?? null, ...M.forPaths, skyTexture, skySampler, seaTexture ?? (stand ??= standIn()),
    seaMax ?? (stand ??= standIn()), common.domes, common.repeat];
  const u = pathUniforms({ ...o, first: 0 }, M, 0);
  // dispatches of `chunk` points, the chunk sized so that one takes ~0.2 s (empty air: none; a long one would outlast the
  // GPU's watchdog)
  let chunk = 4096, dispatches = 0;
  const passes = Math.ceil(o.paths / o.per);
  for (let pass = 0; pass < passes; pass++) {
    for (let first = 0; first < n;) {
      const count = Math.min(chunk, n - first), ts = performance.now();
      const r = [...fixed];
      r[0] = u; r[12] = gridUniforms(g, [first, count, o.per, pass], [g.lim, 0, 0, 0]); r[13] = lightGrid.buffer;
      const b = bind(pipeline, r);
      const enc = dev.createCommandEncoder();
      const cp = enc.beginComputePass();
      cp.setPipeline(pipeline);
      cp.setBindGroup(0, b.group);
      cp.dispatchWorkgroups(Math.ceil(count / 64));
      cp.end();
      dev.queue.submit([enc.finish()]);
      await dev.queue.onSubmittedWorkDone();
      b.free();
      dispatches++;
      first += count;
      const dt = performance.now() - ts;
      chunk = dt > 400 ? Math.max(256, chunk >> 1) : dt < 100 ? Math.min(1 << 22, chunk * 2) : chunk;
    }
  }
  stand?.destroy();
  return `baked a light grid of ${g.dims.join(' x ')} points ${g.cell} m apart, ${o.paths} paths a point, in ${((performance.now() - t0) / 1000).toFixed(1)} s (${dispatches} dispatches)`;
}
// a grid baked before (its sums, gridSums') put back: o { min, cell, dims, lim }, its bytes handed over by the runner in
// pieces (window.__gridSlab: first byte, bytes -> base64)
export async function gridLoad(o) {
  lightGrid?.buffer.destroy();
  const size = o.dims[0] * o.dims[1] * o.dims[2] * 48;
  lightGrid = { ...o, buffer: dev.createBuffer({ size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC }) };
  for (let at = 0; at < size; at += 4 << 20) {
    const bytes = await (await fetch('data:application/octet-stream;base64,' + await window.__gridSlab(at, Math.min(4 << 20, size - at)))).arrayBuffer();
    dev.queue.writeBuffer(lightGrid.buffer, at, bytes);
    await dev.queue.onSubmittedWorkDone();
  }
  return `loaded a light grid of ${o.dims.join(' x ')} points ${o.cell} m apart`;
}
// the grid's sums read back, base64 (three vec4f a point: shaders/chunks/paths-grid.wgsl)
export async function gridSums() {
  const size = lightGrid.buffer.size, buf = dev.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  const enc = dev.createCommandEncoder();
  enc.copyBufferToBuffer(lightGrid.buffer, 0, buf, 0, size);
  dev.queue.submit([enc.finish()]);
  await buf.mapAsync(GPUMapMode.READ);
  const px = new Uint8Array(buf.getMappedRange().slice(0));
  buf.unmap(); buf.destroy();
  let s = '';
  for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode.apply(null, px.subarray(i, i + 32768));
  return btoa(s);
}

export async function paths(o) {
  const M = await prepare(o.medium);
  const { w, h } = o;
  const P = o.piece;
  if (P && !skyTexture) throw new Error('the piece\'s light needs its sky first (setSky)');
  if (o.approx && !lightGrid) throw new Error('a frame from the light grid needs the grid first (gridBake)');
  let stand = null;
  // (o.approx: the frame from the light grid, three ways: shaders/chunks/paths-grid.wgsl)
  const pipeline = o.approx ? await drawPipeline('paths-grid-' + M.shader, 'rgba16float', true, TARGETS, 'fsApprox')
    : await drawPipeline((P ? 'paths-piece-' : 'paths-') + M.shader, 'rgba16float', true, TARGETS);
  const resources = (s) => {
    const r = [pathUniforms(o, M, s), M.texture, common.mips, M.domes ?? null, ...M.forPaths];
    if (P) {
      r[6] = skyTexture; r[7] = skySampler;
      r[8] = seaTexture ?? (stand ??= standIn()); r[9] = seaMax ?? (stand ??= standIn()); r[10] = common.domes; r[11] = common.repeat;
    }
    if (o.approx) { r[12] = gridUniforms(lightGrid, [0, 0, 0, 0], [lightGrid.lim, o.medium.g, o.gHalf ?? o.medium.g / 2, o.skipSea ? 1 : 0]); r[14] = lightGrid.buffer; }
    return r;
  };
  // strips of about 90 000 pixels (a strip outlasting the GPU's watchdog fails the frame; a small frame cut as finely waits
  // on its longest path strip after strip, and leaves the GPU idle)
  const strips = Math.max(1, Math.ceil(w * h / (o.strip ?? 90000)));
  const sums = await sumFrames(pipeline, w, h, o.samples, strips, resources, TARGETS);
  let raw = '';
  for (const sum of sums) { raw += atob(await readBack(sum, w, h, 8)); sum.destroy(); }
  stand?.destroy();
  return btoa(raw);
}
