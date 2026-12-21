// The WebGPU device and what every renderer here does with it: shaders by name (shaders/<name>.wgsl, their includes resolved by
// serve.mjs), compute passes, a frame summed sample by sample in strips, and a texture read back for the runner.

export let dev;
const pipelines = new Map();

export async function init() {
  const adapter = await navigator.gpu.requestAdapter();
  // (the adapter's buffer limit: Dawn clears a new texture through a buffer, and the sun's depth volume is 320 MB; the
  // storage limit: the light grid's sums, paths.js)
  dev = await adapter.requestDevice({ requiredLimits: { maxBufferSize: adapter.limits.maxBufferSize, maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize } });
  // the runner fails a run on any line that starts so
  dev.addEventListener('uncapturederror', (e) => console.log('GPUERR ' + e.error.message));
}

async function shaderModule(name) {
  const code = await (await fetch(`shaders/${name}.wgsl`)).text();
  const module = dev.createShaderModule({ code });
  for (const m of (await module.getCompilationInfo()).messages) console.log(`WGSL ${name}:${m.lineNum}:${m.linePos} ${m.type} ${m.message}`);
  return module;
}
// a compute shader's pipeline (entry point cs, or `entry`), made once
export async function computePipeline(name, entry = 'cs') {
  const key = entry === 'cs' ? name : `${name}:${entry}`;
  if (!pipelines.has(key)) pipelines.set(key, await dev.createComputePipelineAsync({ layout: 'auto', compute: { module: await shaderModule(name), entryPoint: entry } }));
  return pipelines.get(key);
}
// a fullscreen shader's pipeline (entry points vs and fs, or `entry`), made once; `sum`: its targets add what is drawn to
// what is there; `targets`: how many it draws into, all of one format
export async function drawPipeline(name, format, sum, targets = 1, entry = 'fs') {
  const key = entry === 'fs' ? name : `${name}:${entry}`;
  if (!pipelines.has(key)) {
    const module = await shaderModule(name);
    const blend = sum ? { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } } : undefined;
    pipelines.set(key, await dev.createRenderPipelineAsync({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: entry, targets: Array.from({ length: targets }, () => ({ format, blend })) } }));
  }
  return pipelines.get(key);
}
// a pipeline's bind group: the resources in the order of the shader's bindings (a typed array or ArrayBuffer becomes a uniform
// buffer; null: the shader has no such binding)
export function bind(pipeline, resources) {
  const made = [], entries = [];
  resources.forEach((r, binding) => {
    if (r == null) return;
    if (ArrayBuffer.isView(r) || r instanceof ArrayBuffer) {
      const buffer = dev.createBuffer({ size: r.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      dev.queue.writeBuffer(buffer, 0, r);
      made.push(buffer);
      entries.push({ binding, resource: { buffer } });
    } else entries.push({ binding, resource: r instanceof GPUTexture ? r.createView() : r instanceof GPUBuffer ? { buffer: r } : r });
  });
  return { group: dev.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries }), free: () => made.forEach((b) => b.destroy()) };
}
export async function compute(pipeline, resources, workgroups) {
  const b = bind(pipeline, resources);
  const enc = dev.createCommandEncoder();
  const pass = enc.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, b.group);
  pass.dispatchWorkgroups(...workgroups);
  pass.end();
  dev.queue.submit([enc.finish()]);
  b.free();
}
export const volume = (dims, format, usage) => dev.createTexture({ size: dims, dimension: '3d', format, usage });
export const STORED = GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING;

// A frame as the sum of `frames` samples a pixel: the pipeline drawn once a sample into a 16-bit float target that adds, in
// horizontal strips each submitted alone (one long draw would outlast the GPU's watchdog). resources(frame): the bind
// group's, for that sample; targets: how many the pipeline draws into. -> the target (with several, an array of them), the
// caller's to read and destroy.
export async function sumFrames(pipeline, w, h, frames, strips, resources, targets = 1) {
  const sums = Array.from({ length: targets }, () => dev.createTexture({ size: [w, h], format: 'rgba16float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC }));
  for (let f = 0; f < frames; f++) {
    const b = bind(pipeline, resources(f));
    for (let s = 0; s < strips; s++) {
      const enc = dev.createCommandEncoder();
      const pass = enc.beginRenderPass({ colorAttachments: sums.map((sum) => ({ view: sum.createView(), loadOp: f === 0 && s === 0 ? 'clear' : 'load', storeOp: 'store', clearValue: [0, 0, 0, 0] })) });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, b.group);
      const y0 = Math.floor(h * s / strips), y1 = Math.floor(h * (s + 1) / strips);
      pass.setScissorRect(0, y0, w, y1 - y0);
      pass.draw(3);
      pass.end();
      dev.queue.submit([enc.finish()]);
      await dev.queue.onSubmittedWorkDone();
    }
    b.free();
  }
  return targets === 1 ? sums[0] : sums;
}
// a sum brought to the screen (shaders/resolve.wgsl) -> its pixels, rgba8, base64
export async function resolve(sum, w, h, frames, exposure, gamma, knee) {
  const pipeline = await drawPipeline('resolve', 'rgba8unorm', false);
  const out = dev.createTexture({ size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
  const b = bind(pipeline, [sum, new Float32Array([frames, exposure, gamma, knee])]);
  const enc = dev.createCommandEncoder();
  const pass = enc.beginRenderPass({ colorAttachments: [{ view: out.createView(), loadOp: 'clear', storeOp: 'store' }] });
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, b.group);
  pass.draw(3);
  pass.end();
  dev.queue.submit([enc.finish()]);
  const pixels = await readBack(out, w, h, 4);
  b.free(); out.destroy();
  return pixels;
}
// a 2D texture's bytes, row after row from the top, base64 (the runner's side of the page's bridge takes strings)
export async function readBack(texture, w, h, bytesPerPixel) {
  const bpr = Math.ceil(w * bytesPerPixel / 256) * 256;
  const buf = dev.createBuffer({ size: bpr * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  const enc = dev.createCommandEncoder();
  enc.copyTextureToBuffer({ texture }, { buffer: buf, bytesPerRow: bpr }, [w, h]);
  dev.queue.submit([enc.finish()]);
  await buf.mapAsync(GPUMapMode.READ);
  const src = new Uint8Array(buf.getMappedRange());
  const px = new Uint8Array(w * h * bytesPerPixel);
  for (let y = 0; y < h; y++) px.set(src.subarray(y * bpr, y * bpr + w * bytesPerPixel), y * w * bytesPerPixel);
  buf.unmap(); buf.destroy();
  let s = '';
  for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode.apply(null, px.subarray(i, i + 32768));
  return btoa(s);
}

// a camera's frame: forward, right and up from where it stands, what it looks at and which way is up
export const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function cameraFrame(view) {
  const fwd = norm(view.look.map((x, i) => x - view.cam[i])), right = norm(cross(fwd, view.up ?? [0, 1, 0]));
  return { fwd, right, up: cross(right, fwd) };
}
