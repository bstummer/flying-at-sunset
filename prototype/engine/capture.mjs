// A view of the built piece as the bench can set the path tracer beside it, like for like (README.md, step 4c): the frame of
// linear light its post starts from (T.scene), its exposure, its camera, and the tower it looks at.
//   node prototype/engine/capture.mjs <view> [--tower x,z] [--size 960x540] [--query dbg=7 --as name]
//   (a view of tools/views.js, or a name of your own with its place in --query, as pose=x,y,z,yaw,pitch,bank&seed=3&weather=...
//   (a survey's poses.json has them); npm run build first; --query: more URL parameters, as ?dbg=7, the clouds lit by the sky
//   alone, or nobird&freeze; --as: the name to write under, else the view's)
//   -> prototype/out/engine/<name>.f32 (four floats a pixel, rows from the bottom), <name>.json, <name>.png (the piece's picture)
// The tower: --tower's (the big tower nearest that place), else the nearest big tower (over 6 km) whose side comes within a
// tenth of its distance of the line of sight. Then:
//   node prototype/engine/export-tower.mjs <view> x,z        its bubbles, as blobs (the json's `tower`)
//   node prototype/engine/export-sea.mjs <view> x,z --level 2000      the sea round it, lifted as export-tower lifts the tower
//   node prototype/render.mjs paths ... --blobs out/towers/<view>-0.json --sea <view> --camera out/engine/<view>.json

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertFreshBuild, launch, testRender } from '../../tools/browser.js';
import { VIEWS } from '../../tools/views.js';
import { loadWorld } from '../../tools/world/load.js';

const [name, ...args] = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const [w, h] = opt('size', '960x540').split('x');
const extra = Object.fromEntries(new URLSearchParams(opt('query', '')));
const view = VIEWS.find((v) => v.name === name) ?? (extra.pose && { name, params: {} });
if (!view) throw new Error(`no view ${name} in tools/views.js, and no pose in --query`);
const as = opt('as', name);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'engine');
mkdirSync(OUT, { recursive: true });

// what the page hands over once its last frame is drawn (tools/post.mjs's: the scene's texture drawn into one that can be
// copied, texel for texel)
const read = async () => {
  const D = window.__debug, s = D.T.scene, dev = D.device;
  const module = dev.createShaderModule({ code: `@group(0) @binding(0) var t: texture_2d<f32>;
    @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0); }
    @fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f { return textureLoad(t, vec2i(p.xy), 0); }` });
  const pipe = dev.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba32float' }] } });
  const out = dev.createTexture({ size: [s.w, s.h], format: 'rgba32float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
  const row = Math.ceil(s.w * 16 / 256) * 256, buf = dev.createBuffer({ size: row * s.h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  const enc = dev.createCommandEncoder(), pass = enc.beginRenderPass({ colorAttachments: [{ view: out.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] });
  pass.setPipeline(pipe);
  pass.setBindGroup(0, dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: s.tex.createView() }] }));
  pass.draw(3);
  pass.end();
  enc.copyTextureToBuffer({ texture: out }, { buffer: buf, bytesPerRow: row }, [s.w, s.h]);
  dev.queue.submit([enc.finish()]);
  await buf.mapAsync(GPUMapMode.READ);
  const f = new Float32Array(s.w * s.h * 4), m = buf.getMappedRange();
  for (let y = 0; y < s.h; y++) f.set(new Float32Array(m, y * row, s.w * 4), y * s.w * 4);
  buf.unmap(); buf.destroy(); out.destroy();
  const p = await D.probe(), c = D.cam;
  const bytes = new Uint8Array(f.buffer);
  let b = '';
  for (let i = 0; i < bytes.length; i += 32768) b += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return { w: s.w, h: s.h, scene: btoa(b), expo: p.expo, cam: { pos: c.pos, right: c.right, up: c.up, fwd: c.fwd, fov: c.fov }, frame: window.__frame };
};

assertFreshBuild();
const { browser, gl } = await launch('auto');
console.log('gpu:', gl);
let r;
try {
  r = await testRender(browser, { ...view.params, ...extra, w, h, frames: '12' }, { read });
  if (r.problems.length) throw new Error(`${name}: ${r.problems.map((p) => p.text).join('; ')}`);
} finally {
  await browser.close();
}
const { cam, expo } = r.read;
// the tower in view: the big tower nearest the line of sight
const W = await loadWorld({ query: new URLSearchParams(Object.entries({ ...view.params, ...extra }).filter(([k]) => ['seed', 'towers', 'weather'].includes(k))).toString() });
let best = null;
const asked = opt('tower', '') && opt('tower', '').split(',').map(Number);
for (const t of W.towersNear(cam.pos[0], cam.pos[2], 90000)) {
  if (t.top < 6000) continue;
  const d = [t.x - cam.pos[0], (t.y0 + t.top) / 2 - cam.pos[1], t.z - cam.pos[2]], along = d[0] * cam.fwd[0] + d[1] * cam.fwd[1] + d[2] * cam.fwd[2];
  const off = Math.hypot(...d.map((v, i) => v - along * cam.fwd[i]));
  if (asked) { const k = Math.hypot(t.x - asked[0], t.z - asked[1]); if (!best || k < best.k) best = { t, k, along }; }
  else if (along > 0 && (off - t.R0) / along < 0.1 && (!best || along < best.along)) best = { t, k: off / along, along };
}
const tanY = Math.tan(cam.fov / 2), fovx = 2 * Math.atan(tanY * r.read.w / r.read.h) * 180 / Math.PI;
const info = { view: name, params: { ...view.params, ...extra }, w: r.read.w, h: r.read.h, frame: r.read.frame, gpu: gl, expo, cam: { ...cam, fovx },
  tower: best && { x: best.t.x, z: best.t.z, top: best.t.top, y0: best.t.y0, distance: best.along, sea: W.seaLevelAt(best.t.x, best.t.z) } };
writeFileSync(join(OUT, as + '.f32'), Buffer.from(r.read.scene, 'base64'));
writeFileSync(join(OUT, as + '.json'), JSON.stringify(info, null, 1));
writeFileSync(join(OUT, as + '.png'), r.png);
console.log(`${as}: exposure ${expo.exposure.toFixed(2)}, the camera at ${cam.pos.map((v) => v.toFixed(0)).join(', ')}, ${fovx.toFixed(1)} degrees across;`
  + (best ? ` the tower at ${best.t.x.toFixed(0)}, ${best.t.z.toFixed(0)}, ${(best.along / 1000).toFixed(1)} km off, its top ${best.t.top.toFixed(0)} m` : ' no tower in view'));
