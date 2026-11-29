// Renders clouds on the bench (README.md):
//   node prototype/render.mjs <surface|march|paths> <label> [options]      -> prototype/out/<label>/
// Which cloud (one of):
//   --seeds 4,5          generated clouds (cloud/mass.mjs); the default is seed 4
//   --blobs a.json,...   a mass made elsewhere, in the generator's form (engine/export-tower.mjs writes the engine's towers so)
//   --volume file.u8     a density volume with its .json (disney/vdb-to-density.mjs): Disney's cloud, in its scene
// How it is drawn:
//   surface   the baked field as a crisp body with its skin of domes, in the photographs' light (not for a volume)
//   march     the cloud as a soft medium under the cheap light
//   paths     the cloud as a soft medium, path traced: the reference; a frame is written as its sums (.f32, with a .json
//             saying what it is) and developed to a picture beside them (tools/develop.mjs develops a sum again)
// From where: --views a,b,...
//   p2, p6, p6c    the framings of the author's photographs 2 and 6, aimed at the tallest turret
//   low            from under the base's height looking up, as Disney's picture looks at its cloud
//   A:H:D          from A degrees round the mass's middle (0: from +x, the sun's side for march and paths), H m high, D times 17 km off
//   scene          Disney's own camera (a volume's only view)
// --size WxH, --samples N (frames summed), --par name=value,... (surface: page/surface.js's SKIN; march: scene.mjs's CHEAP,
// its light's numbers by their own names; paths: bounces, similarAfter), --exposure X (surface, march).
// march --fit picture.png: the cheap light's numbers searched for the frame nearest a picture of the same view (lib/fit-cheap.mjs).

import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tile } from '../tools/image.js';
import { encodePng, decodePng } from '../tools/png.js';
import { openBench, bytes } from './lib/page.mjs';
import { develop } from './lib/develop.mjs';
import { fitCheap } from './lib/fit-cheap.mjs';
import { mass } from './cloud/mass.mjs';
import { FIELD, PASSES, MEDIUM } from './cloud/recipe.mjs';
import { DISNEY, SKY_STOPS, LIGHT, PATHS, CHEAP } from './scene.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const [renderer, label, ...args] = process.argv.slice(2);
if (!['surface', 'march', 'paths'].includes(renderer) || !label) throw new Error('usage: node prototype/render.mjs <surface|march|paths> <label> [options] (see the file\'s header)');
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : args[i + 1]; };
const [W, H] = opt('size', renderer === 'surface' ? '960x768' : '1332x720').split('x').map(Number);
const samples = +opt('samples', { surface: 24, march: 16, paths: 256 }[renderer]);
const par = Object.fromEntries(opt('par', '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split('='); return [k, v.includes(':') ? v.split(':').map(Number) : +v]; }));
const out = join(HERE, 'out', label);
mkdirSync(out, { recursive: true });

// ---- the clouds
const volumePath = opt('volume', '');
let clouds;
if (volumePath) {
  if (renderer === 'surface') throw new Error('the surface renderer draws a baked field, not a volume');
  clouds = [{ name: basename(volumePath).replace(/\.u8$/, ''), volume: volumePath }];
} else if (opt('blobs', '')) {
  clouds = opt('blobs', '').split(',').map((f) => ({ name: basename(f).replace(/\.json$/, ''), ...JSON.parse(readFileSync(f, 'utf8')) }));
} else {
  clouds = opt('seeds', '4').split(',').map((s) => ({ name: 's' + s, ...mass(+s) }));
}

// a density volume's blurred levels, each half the one before (a texture's levels round down)
function withMips(d0, dims0) {
  const mips = [{ dims: dims0, d: d0 }];
  for (let l = 1; l < 5; l++) {
    const p = mips[l - 1], [px, py, pz] = p.dims, dims = [Math.max(1, px >> 1), Math.max(1, py >> 1), Math.max(1, pz >> 1)], d = new Uint8Array(dims[0] * dims[1] * dims[2]);
    for (let z = 0; z < dims[2]; z++) for (let y = 0; y < dims[1]; y++) for (let x = 0; x < dims[0]; x++) {
      const x1 = Math.min(2 * x + 1, px - 1), y1 = Math.min(2 * y + 1, py - 1), z1 = Math.min(2 * z + 1, pz - 1), a = (2 * z * py + 2 * y) * px, b = (2 * z * py + y1) * px, c = (z1 * py + 2 * y) * px, e = (z1 * py + y1) * px;
      d[(z * dims[1] + y) * dims[0] + x] = (p.d[a + 2 * x] + p.d[a + x1] + p.d[b + 2 * x] + p.d[b + x1] + p.d[c + 2 * x] + p.d[c + x1] + p.d[e + 2 * x] + p.d[e + x1] + 4) >> 3;
    }
    mips.push({ dims, d });
  }
  return mips;
}

// ---- the cameras
const ORBIT = 17000, AIM = 5600, FOVX = DISNEY.camera.fovx;
function cameraOf(view, cloud) {
  if (cloud.volume) {
    if (view !== 'scene') throw new Error('a volume is seen through Disney\'s own camera: --views scene');
    return { name: view, ...DISNEY.camera };
  }
  const t = cloud.turrets.reduce((a, b) => (b.top > a.top ? b : a));
  const named = {
    p2: { cam: [t.x + 16000, 5200, t.z + 2500], look: [t.x, 6000, t.z + 2500], fovy: 36 },       // across the ridge, from its shoulders' height
    p6: { cam: [t.x + 10500, 9800, t.z + 6500], look: [t.x - 500, 5600, t.z + 1500], fovy: 48 },  // from an aircraft among the heads, the shaded side
    p6c: { cam: [t.x + 9500, 9000, t.z - 6500], look: [t.x - 500, 5400, t.z + 1500], fovy: 48 },  // the same, the sunlit side
    low: { cam: [t.x + 17000, 2600, t.z + 1500], look: [t.x, 5600, t.z + 1500], fovx: FOVX },
  }[view];
  if (named) return { name: view, up: [0, 1, 0], ...named };
  const [az, height, far] = view.split(':').map(Number);
  if (![az, height, far].every(Number.isFinite)) throw new Error(`no view "${view}"`);
  // the mass's middle (the blobs' box would hold stray heaps 9 km off)
  let sx = 0, sz = 0, sw = 0;
  for (const b of cloud.blobs) { const wgt = b[3] * b[3] * (b[4] + b[5]); sx += b[0] * wgt; sz += b[2] * wgt; sw += wgt; }
  const cx = sx / sw, cz = sz / sw, a = az * Math.PI / 180;
  return { name: view.replace(/:/g, '_'), cam: [cx + Math.cos(a) * ORBIT * far, height, cz + Math.sin(a) * ORBIT * far], look: [cx, AIM, cz], up: [0, 1, 0], fovx: FOVX };
}
// a view's field of view the other way round the frame
const fovy = (v) => v.fovy ?? 2 * Math.atan(Math.tan(v.fovx * Math.PI / 360) * H / W) * 180 / Math.PI;
const fovx = (v) => v.fovx ?? 2 * Math.atan(Math.tan(v.fovy * Math.PI / 360) * W / H) * 180 / Math.PI;
const views = opt('views', volumePath ? 'scene' : { surface: 'p2,p6c', march: 'low', paths: '0:2600:1.2,60:2600:1.2,120:2600:1.2,180:2600:1.2,240:2600:1.2,300:2600:1.2' }[renderer]).split(',');

// ---- the frames
const { page, gl, close } = await openBench();
console.log('gpu:', gl);
const half = new Float32Array(65536);      // a 16-bit float's value, by its bits
for (let i = 0; i < 65536; i++) { const e = (i >> 10) & 31, m = i & 1023, v = e === 0 ? m * Math.pow(2, -24) : e === 31 ? (m ? NaN : Infinity) : (1 + m / 1024) * Math.pow(2, e - 15); half[i] = i & 0x8000 ? -v : v; }
const shots = [];
try {
  for (const cloud of clouds) {
    let medium;
    if (cloud.volume) {
      const j = JSON.parse(readFileSync(cloud.volume + '.json', 'utf8')), fb = readFileSync(cloud.volume);
      const mips = withMips(new Uint8Array(fb.buffer, fb.byteOffset, j.dims[0] * j.dims[1] * j.dims[2]), j.dims);
      await page.exposeFunction('__volumeSlab', (l, z0, n) => { const m = mips[l], a = m.dims[0] * m.dims[1]; return Buffer.from(m.d.buffer, m.d.byteOffset + z0 * a, n * a).toString('base64'); });
      medium = { kind: 'volume', name: cloud.volume, mips: mips.map((m) => m.dims), bmin: DISNEY.bmin, bsize: DISNEY.bsize, extinction: DISNEY.extinction, g: DISNEY.g };
    } else {
      console.log(`${cloud.name}: top ${cloud.top.toFixed(0)} m, ${await page.evaluate((o) => window.bench.bake(o), { ...FIELD, blobs: cloud.blobs, passes: PASSES })}`);
      medium = MEDIUM;
    }
    for (const viewName of views) {
      const view = cameraOf(viewName, cloud), name = `${cloud.name}-${view.name}`, t0 = Date.now();
      let pixels;
      if (renderer === 'surface') {
        pixels = bytes(await page.evaluate((o) => window.bench.surface(o), { cam: view.cam, look: view.look, fovy: fovy(view), w: W, h: H, frames: samples, exposure: +opt('exposure', 1.2), par }));
      } else if (renderer === 'march') {
        const preset = CHEAP[medium.kind], P = { ...preset, ...par, light: { ...preset.light, ...par }, exposure: +opt('exposure', preset.exposure) };
        const frame = async (p, frames) => bytes(await page.evaluate((o) => window.bench.march(o), { medium, cam: view.cam, look: view.look, up: view.up, fovx: fovx(view), w: W, h: H, frames,
          sun: DISNEY.sun, sunCol: p.sunCol, skyCol: p.skyCol.map((c) => c * p.skyGain + p.fill), gndCol: p.gndCol.map((c) => c * p.gndGain + p.fill),
          step: p.step, lightScale: p.lightScale, light: p.light, exposure: p.exposure, gamma: p.gamma, knee: p.knee, sky: cloud.volume ? SKY_STOPS : null }));
        if (opt('fit', '')) {
          const fitted = await fitCheap(frame, P, decodePng(readFileSync(opt('fit', ''))), W, H);
          Object.assign(P, fitted);
          writeFileSync(join(out, name + '.fit.json'), JSON.stringify(fitted, null, 1));
        }
        pixels = await frame(P, samples);
      } else {
        const sum = new Float32Array(W * H * 4), limits = { ...PATHS, ...par };
        for (let done = 0; done < samples; done += 8) {
          const b = bytes(await page.evaluate((o) => window.bench.paths(o), { medium, cam: view.cam, look: view.look, up: view.up, fovx: fovx(view), w: W, h: H,
            samples: Math.min(8, samples - done), first: done, sun: DISNEY.sun, ...limits }));
          const bits = new Uint16Array(b.buffer, b.byteOffset, W * H * 4);
          for (let i = 0; i < sum.length; i++) { const v = half[bits[i]]; if (Number.isFinite(v)) sum[i] += v; }
        }
        const frame = { w: W, h: H, samples, skyBy: cloud.volume ? 'rows' : 'height', view: { ...view, fovx: fovx(view) }, medium, sun: DISNEY.sun, ...limits };
        writeFileSync(join(out, name + '.f32'), new Uint8Array(sum.buffer));
        writeFileSync(join(out, name + '.json'), JSON.stringify(frame));
        pixels = develop(sum, frame, LIGHT);
      }
      const image = { width: W, height: H, data: new Uint8Array(pixels) };
      writeFileSync(join(out, name + '.png'), encodePng(image));
      shots.push(image);
      console.log(`  ${name}: ${samples} samples, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    }
  }
  if (shots.length > 1) writeFileSync(join(out, 'sheet.png'), encodePng(tile(shots, { columns: Math.min(views.length, 4), gap: 4 })));
} finally {
  await close();
}
console.log('->', out);
