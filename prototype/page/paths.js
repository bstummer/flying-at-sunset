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
      chunk = dt > 400 ? Math.max(256, chunk >> 1) : dt < 100 ? Math.min(65535 * 64, chunk * 2) : chunk;
    }
  }
  stand?.destroy();
  return `baked a light grid of ${g.dims.join(' x ')} points ${g.cell} m apart, ${o.paths} paths a point, in ${((performance.now() - t0) / 1000).toFixed(1)} s (${dispatches} dispatches)`;
}
// a buffer's bytes read back (an ArrayBuffer)
async function readBuffer(buffer, offset, size) {
  const b = dev.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  const enc = dev.createCommandEncoder();
  enc.copyBufferToBuffer(buffer, offset, b, 0, size);
  dev.queue.submit([enc.finish()]);
  await b.mapAsync(GPUMapMode.READ);
  const out = b.getMappedRange().slice(0);
  b.unmap(); b.destroy();
  return out;
}
// The light grid by a solve (shaders/chunks/grid-fast.wgsl), in place of gridBake's paths: o as gridBake's, its grid with
// skip (m: a field distance past which a cell holds no cloud), solve (iterations a solve: the first with the open sky's
// light alone, the next with the deck's light it gave), rounds (of the solve, the source and the gather, each round's
// faces taking in what the last gathered), fwd (the share of the light the sun's beam keeps as scattered forward; g), fill
// (1: that forward light by how full of cloud a cell is), omega, thr (the least extinction of a solved cell, 1/m), dirs
// (the gather's), step (m), deckLight (optional: the deck's light given, rgb, in place of what its top cell gives: a cell
// holding a sliver of its top gave half) -> what it took, pass by pass
export async function gridFast(o) {
  const M = await prepare(o.medium), P = o.piece, g = o.grid;
  if (!P || !skyTexture) throw new Error('the light grid is made in the piece\'s light (setSky first)');
  lightGrid?.buffer.destroy();
  const n = g.dims[0] * g.dims[1] * g.dims[2], S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC;
  lightGrid = { ...g, buffer: dev.createBuffer({ size: n * 48, usage: S }) };
  const sig = dev.createBuffer({ size: n * 4, usage: S }), beam = dev.createBuffer({ size: n * 8, usage: S });
  const phi = dev.createBuffer({ size: n * 16, usage: S }), skyJ = dev.createBuffer({ size: 96, usage: S });
  const src = dev.createBuffer({ size: n * 16, usage: S }), gat = dev.createBuffer({ size: n * 112, usage: S });
  const base = { 0: pathUniforms({ ...o, first: 0 }, M, 0), 1: M.texture, 2: common.mips, 3: M.domes, 4: M.forPaths[0], 5: M.forPaths[1],
    6: skyTexture, 7: skySampler, 13: lightGrid.buffer, 16: sig, 17: beam, 18: phi, 19: skyJ, 20: src, 21: gat };
  // (the bindings each pass reads: a layout made from the shader has those alone)
  const USES = { csSky: [6, 7, 19], csDensity: [0, 1, 2, 3, 4, 5, 12, 15, 16], csBeam: [0, 1, 2, 12, 15, 16, 17],
    csSolve: [0, 12, 15, 16, 17, 18, 19, 21], csSource: [0, 12, 15, 16, 17, 18, 20], csGather: [0, 1, 2, 6, 7, 12, 13, 15, 16, 20, 21] };
  let deck = [0, 0, 0];
  const group = async (entry, run, parity = 0) => {
    const pipeline = await computePipeline('grid-fast-field', entry), r = [];
    for (const b of USES[entry]) r[b] = b === 12 ? gridUniforms(g, run, [g.lim, 0, 0, 0])
      : b === 15 ? new Float32Array([o.omega, parity, o.thr, o.dirs, g.skip, o.step, o.fwd ?? o.medium.g, o.fill ?? 0, ...deck, o.faceBeam ? 1 : 0]) : base[b];
    return { pipeline, b: bind(pipeline, r) };
  };
  const dispatch = (enc, { pipeline, b }, groups) => {
    const cp = enc.beginComputePass();
    cp.setPipeline(pipeline);
    cp.setBindGroup(0, b.group);
    cp.dispatchWorkgroups(groups);
    cp.end();
  };
  const once = async (gr, groups) => {
    const enc = dev.createCommandEncoder();
    dispatch(enc, gr, groups);
    dev.queue.submit([enc.finish()]);
    await dev.queue.onSubmittedWorkDone();
    gr.b.free();
  };
  // a pass over every cell in chunks sized so that one takes ~0.2 s
  const chunked = async (entry) => {
    let chunk = 16384;
    for (let first = 0; first < n;) {
      const count = Math.min(chunk, n - first), ts = performance.now();
      await once(await group(entry, [first, count, 0, 0]), Math.ceil(count / 64));
      first += count;
      const dt = performance.now() - ts;
      chunk = dt > 400 ? Math.max(1024, chunk >> 1) : dt < 100 ? Math.min(65535 * 64, chunk * 2) : chunk;
    }
  };
  const solve = async (iterations) => {
    // (in parts of at most 65535 workgroups, a dispatch's most along x: a 32 m grid has more cells than one covers)
    const part = 65535 * 64, parts = [];
    for (let first = 0; first < n; first += part) {
      const count = Math.min(part, n - first);
      parts.push({ red: await group('csSolve', [first, count, 0, 0], 0), black: await group('csSolve', [first, count, 0, 0], 1), groups: Math.ceil(count / 64) });
    }
    for (let it = 0; it < iterations; it += 25) {
      const enc = dev.createCommandEncoder();
      for (let k = 0; k < Math.min(25, iterations - it); k++) {
        for (const p of parts) dispatch(enc, p.red, p.groups);
        for (const p of parts) dispatch(enc, p.black, p.groups);
      }
      dev.queue.submit([enc.finish()]);
      await dev.queue.onSubmittedWorkDone();
    }
    for (const p of parts) { p.red.b.free(); p.black.b.free(); }
  };
  const took = [];
  let t = performance.now();
  const lap = (what) => { const now = performance.now(); took.push(`${what} ${((now - t) / 1000).toFixed(2)} s`); t = now; };
  await once(await group('csSky', [0, 0, 0, 0]), 1); lap('sky');
  await chunked('csDensity'); lap('density');
  await chunked('csBeam'); lap('beam');
  await solve(o.solve); lap('solve');
  // the deck's light upward, from its top cell in a corner of the grid (far from the cloud): what leaves its top face by
  // Marshak's condition, as an even radiance
  {
    const [nx, ny, nz] = g.dims, h = g.cell;
    const sigs = new Float32Array(await readBuffer(sig, 0, n * 4));
    // (of the four corners' columns the one whose cloud reaches least high, and in it the top cell at the sea's top: a grid
    // kept to a box, render.mjs --gridbox, can have a turret in a corner, whose cells stood for the deck's)
    let best = null;
    for (const [cx, cz] of [[1, 1], [nx - 2, 1], [1, nz - 2], [nx - 2, nz - 2]]) {
      let hi = -1, top = -1;
      for (let y = 0; y < ny; y++) if (sigs[cx + nx * (y + ny * cz)] >= o.thr) { hi = y; if (g.min[1] + y * h <= P.deck[1] + 0.5 * h) top = y; }
      if (top >= 0 && (!best || hi < best.hi)) best = { hi, top, at: cx + nx * (top + ny * cz) };
    }
    if (!best) throw new Error('the grid\'s corners hold no deck');
    const { top, at } = best, s = sigs[at], D = 1 / (3 * s * (1 - o.medium.g));
    const p = new Float32Array(await readBuffer(phi, at * 16, 16)), J = new Float32Array(await readBuffer(skyJ, 2 * 16, 16));
    deck = o.deckLight ?? [0, 1, 2].map((c) => { const F = (p[c] - 4 * J[c]) / (h / (2 * D) + 2); return (J[c] + F) / Math.PI; });
    took.push(`the deck's light ${o.deckLight ? 'given, ' : ''}${deck.map((v) => v.toFixed(3)).join(', ')} (its top cell ${top}, extinction ${s.toFixed(4)})`);
  }
  for (let r = 0; r < o.rounds; r++) {
    await solve(o.solve); lap(r ? `solve, round ${r + 1}` : 'solve with the deck');
    await chunked('csSource');
    await chunked('csGather'); lap('source and gather');
  }
  for (const b of [sig, beam, phi, skyJ, src, gat]) b.destroy();
  return `made a light grid of ${g.dims.join(' x ')} points ${g.cell} m apart by a solve: ${took.join('; ')}`;
}

// The fine store of the light near the surface (shaders/chunks/paths-shell.wgsl), over the coarse grid (lightGrid): o as
// gridBake's, and shell: { min (m), cell (m), dims, lim (m: a point made within this of the baked surface) }, paths (a point
// a round), rounds -> what it took. Kept on the page for paths({ split: 'shell' }).
let shellGrid = null;      // { min, cell, dims, lim, buffer, spare }
function shellUniforms(s, run) {
  const ab = new ArrayBuffer(64);
  new Float32Array(ab, 0, 4).set([...s.min, s.cell]);
  new Uint32Array(ab, 16, 8).set([...s.dims, s.dims[0] * s.dims[1] * s.dims[2], ...run]);
  new Float32Array(ab, 48, 4).set([s.lim, 0, 0, 0]);
  return ab;
}
export async function shellBake(o) {
  const t0 = performance.now();
  const M = await prepare(o.medium), s = o.shell;
  if (!lightGrid || !skyTexture) throw new Error('the store is made over a coarse grid, in the piece\'s light (gridLoad or gridFast first)');
  shellGrid?.buffer.destroy(); shellGrid?.spare.destroy();
  const n = s.dims[0] * s.dims[1] * s.dims[2], S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC;
  const bufs = [dev.createBuffer({ size: n * 16, usage: S }), dev.createBuffer({ size: n * 16, usage: S })];
  let stand = null;
  const fixed = [pathUniforms({ ...o, first: 0 }, M, 0), M.texture, common.mips, M.domes ?? null, ...M.forPaths, skyTexture, skySampler,
    seaTexture ?? (stand ??= standIn()), seaMax ?? (stand ??= standIn()), common.domes, common.repeat];
  const gridU = gridUniforms(lightGrid, [0, 0, 0, 0], [lightGrid.lim, 0, 0, 0]);
  // a pass over every point in dispatches sized so that one takes ~0.2 s
  const pass = async (entry, round, prev, next) => {
    const pipeline = await computePipeline('paths-shell-field', entry);
    let chunk = 4096;
    for (let first = 0; first < n;) {
      const count = Math.min(chunk, n - first), ts = performance.now();
      const r = entry === 'csShellInit' ? [] : [...fixed];
      r[12] = gridU; r[14] = lightGrid.buffer; r[22] = shellUniforms(s, [first, count, o.paths, round]); r[24] = next;
      if (entry === 'csShell') r[23] = prev;
      const b = bind(pipeline, r), enc = dev.createCommandEncoder(), cp = enc.beginComputePass();
      cp.setPipeline(pipeline); cp.setBindGroup(0, b.group); cp.dispatchWorkgroups(Math.ceil(count / 64)); cp.end();
      dev.queue.submit([enc.finish()]);
      await dev.queue.onSubmittedWorkDone();
      b.free();
      first += count;
      const dt = performance.now() - ts;
      chunk = dt > 400 ? Math.max(256, chunk >> 1) : dt < 100 ? Math.min(65535 * 64, chunk * 2) : chunk;
    }
  };
  await pass('csShellInit', 0, null, bufs[0]);
  for (let r = 0; r < o.rounds; r++) await pass('csShell', r + 1, bufs[r % 2], bufs[(r + 1) % 2]);
  stand?.destroy();
  shellGrid = { ...s, buffer: bufs[o.rounds % 2], spare: bufs[(o.rounds + 1) % 2] };
  return `made a store of ${s.dims.join(' x ')} points ${s.cell} m apart over the coarse grid, ${o.paths} paths a point a round, ${o.rounds} rounds, in ${((performance.now() - t0) / 1000).toFixed(1)} s`;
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
  if ((o.approx || ['hybrid', 'shell', 'delta', 'fit'].includes(o.split)) && !lightGrid) throw new Error('a frame from the light grid needs the grid first (gridBake)');
  if (o.split === 'shell' && !shellGrid) throw new Error('a frame from the store needs the store first (shellBake)');
  let stand = null;
  // (o.approx: the frame from the light grid, three ways: shaders/chunks/paths-grid.wgsl; o.split: the light by how many
  // times it scattered, 'orders', or the first scatterings exact and the rest the grid's, 'hybrid': shaders/chunks/paths-split.wgsl)
  const targets = o.split ? 4 : TARGETS;
  const pipeline = o.split === 'shell' ? await drawPipeline('paths-shell-' + M.shader, 'rgba16float', true, 4, 'fsShellFrame')
    : o.split ? await drawPipeline('paths-split-' + M.shader, 'rgba16float', true, 4, { orders: 'fsOrders', hybrid: 'fsHybrid', delta: 'fsDelta', fit: 'fsFit' }[o.split])
    : o.approx ? await drawPipeline('paths-grid-' + M.shader, 'rgba16float', true, TARGETS, 'fsApprox')
    : await drawPipeline((P ? 'paths-piece-' : 'paths-') + M.shader, 'rgba16float', true, TARGETS);
  const resources = (s) => {
    const r = [pathUniforms(o, M, s), M.texture, common.mips, M.domes ?? null, ...M.forPaths];
    if (P) {
      r[6] = skyTexture; r[7] = skySampler;
      r[8] = seaTexture ?? (stand ??= standIn()); r[9] = seaMax ?? (stand ??= standIn()); r[10] = common.domes; r[11] = common.repeat;
    }
    if (o.split === 'shell') { r[22] = shellUniforms(shellGrid, [0, 0, 0, 0]); r[23] = shellGrid.buffer; }
    if (o.approx || ['hybrid', 'shell', 'delta', 'fit'].includes(o.split)) { r[12] = gridUniforms(lightGrid, [o.similar ? 1 : 0, o.eddington ? 1 : 0, o.formula ? 1 : 0, o.fitSky ? 1 : 0], [lightGrid.lim, o.formula?.[0] ?? o.medium.g, o.formula?.[1] ?? o.gHalf ?? o.medium.g / 2, o.skipSea ? 1 : 0]); r[14] = lightGrid.buffer; }
    return r;
  };
  // strips of about 90 000 pixels (a strip outlasting the GPU's watchdog fails the frame; a small frame cut as finely waits
  // on its longest path strip after strip, and leaves the GPU idle)
  const strips = Math.max(1, Math.ceil(w * h / (o.strip ?? 90000)));
  const sums = await sumFrames(pipeline, w, h, o.samples, strips, resources, targets);
  let raw = '';
  for (const sum of sums) { raw += atob(await readBack(sum, w, h, 8)); sum.destroy(); }
  stand?.destroy();
  return btoa(raw);
}
