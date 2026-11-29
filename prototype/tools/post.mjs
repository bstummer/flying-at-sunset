// Holds the copy of the piece's post (lib/piece-post.mjs) to the piece itself: the built piece renders a view (its test mode),
// hands over the frame of linear light its post starts from (T.scene), its exposure and its camera, and the copy makes the
// picture of that frame again; the two pictures should be the same but for the grain's rounding.
//   node prototype/tools/post.mjs [--views away,tower,sun,giant]      (npm run build first)
// Prints per view the exposure the piece metered against the copy's, and how far the copy's picture lies from the piece's
// (mean and largest difference in levels); writes both and their difference x 16 side by side into prototype/out/post/.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertFreshBuild, launch, testRender } from '../../tools/browser.js';
import { decodePng, encodePng } from '../../tools/png.js';
import { tile } from '../../tools/image.js';
import { VIEWS } from '../../tools/views.js';
import { SUN_DIR } from '../../src/constants.js';
import { sunColorAt } from '../../src/render/sun.js';
import { piecePost } from '../lib/piece-post.mjs';

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : args[i + 1]; };
const names = opt('views', 'away,tower,sun,giant').split(',');
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'post');
mkdirSync(OUT, { recursive: true });

// what the page hands over once its last frame is drawn (the scene's texture cannot be copied from: drawn into one that can,
// texel for texel)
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
try {
  for (const name of names) {
    const view = VIEWS.find((v) => v.name === name);
    if (!view) throw new Error(`no view ${name} in tools/views.js`);
    const r = await testRender(browser, { ...view.params, w: '960', h: '540', frames: '12' }, { read });
    if (r.problems.length) throw new Error(`${name}: ${r.problems.map((p) => p.text).join('; ')}`);
    const { w, h, expo, cam } = r.read, raw = Buffer.from(r.read.scene, 'base64');
    const scene = { w, h, d: new Float32Array(raw.buffer, raw.byteOffset, w * h * 4) };
    const tanY = Math.tan(cam.fov / 2), camera = { right: cam.right, up: cam.up, fwd: cam.fwd, tanX: tanY * w / h, tanY };
    const piece = decodePng(r.png);
    // (the grain's time: the frame's clock, a step of the test's dt a frame)
    let best = null;
    for (const time of [r.read.frame * 0.0166, (r.read.frame + 1) * 0.0166, (r.read.frame - 1) * 0.0166]) {
      const ours = piecePost(scene, { cam: camera, sunDir: SUN_DIR, sunCol: sunColorAt(cam.pos[1]), time, exposure: expo.exposure, mean: expo.mean });
      let sum = 0, most = 0;
      const diff = new Uint8Array(w * h * 4);
      for (let p = 0; p < w * h; p++) {
        for (let k = 0; k < 3; k++) {
          const d = Math.abs(ours.pixels[p * 4 + k] - piece.data[p * 4 + k]);
          sum += d; most = Math.max(most, d); diff[p * 4 + k] = Math.min(255, d * 16);
        }
        diff[p * 4 + 3] = 255;
      }
      if (!best || sum < best.sum) best = { sum, most, ours, diff, time, metered: piecePost(scene, { sunDir: SUN_DIR }).asked };
    }
    console.log(`${name}: exposure ${expo.exposure.toFixed(3)} (the gain asked ${expo.asked.toFixed(3)}, the copy's meter ${best.metered.toFixed(3)}); the copy ${(best.sum / (w * h * 3)).toFixed(3)} levels from the piece on average, at most ${best.most}`);
    const pieceRgba = { width: w, height: h, data: new Uint8Array(w * h * 4) };
    for (let p = 0; p < w * h; p++) { for (let k = 0; k < 3; k++) pieceRgba.data[p * 4 + k] = piece.data[p * 4 + k]; pieceRgba.data[p * 4 + 3] = 255; }
    writeFileSync(join(OUT, `${name}.png`), encodePng(tile([pieceRgba, { width: w, height: h, data: best.ours.pixels }, { width: w, height: h, data: best.diff }], { columns: 3, gap: 4 })));
  }
} finally {
  await browser.close();
}
console.log('->', OUT);
