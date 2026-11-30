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
//             saying what it is) and developed to a picture beside them (tools/develop.mjs develops a sum again).
//             --light disney (the default): in Disney's scene, the light fitted to its picture (scene.mjs);
//             --light piece: in the piece's light, its sun 7 degrees up toward -z, its sky, its sea and its air (lib/piece.mjs);
//             a volume then in metres, PIECE_SCALE of them to its unit, its foot in the sea
// From where: --views a,b,...
//   p2, p6, p6c    the framings of the author's photographs 2 and 6, aimed at the tallest turret
//   low            from under the base's height looking up, as Disney's picture looks at its cloud
//   A:H:D          from A degrees round the mass's middle (0: from +x, the sun's side for march and paths), H m high, D times 17 km off;
//                  for a volume, round its density's middle, H in its own units, D times as far as Disney's camera (670)
//   scene          Disney's own camera (a volume's default)
// --size WxH, --samples N (frames summed), --par name=value,... (surface: page/surface.js's SKIN; march: scene.mjs's CHEAP,
// its light's numbers by their own names; paths: scene.mjs's PATHS, bounces and similarAfter), --exposure X (surface, march).
// --cell C: the generated cloud baked in cells of C m (default recipe.mjs's 56) over the same box, as an engine's bake at that
// cell would hold it; --medium name=value,...: the field's medium changed (recipe.mjs's MEDIUM, a pair as noise1=150:2600;
// edge0 the engine's profile, medium.js); --mass name=value,...: the generated cloud's massing changed (cloud/mass.mjs's
// options: shelf, spread); --fovx F: an orbit's (A:H:D) horizontal field of view in degrees (the piece's angle a pixel: 74 over 960 px).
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
import { pieceLight, pieceDisplay } from './lib/piece.mjs';
import { DISNEY, SKY_STOPS, LIGHT, PATHS, CHEAP } from './scene.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const [renderer, label, ...args] = process.argv.slice(2);
if (!['surface', 'march', 'paths'].includes(renderer) || !label) throw new Error('usage: node prototype/render.mjs <surface|march|paths> <label> [options] (see the file\'s header)');
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : args[i + 1]; };
const [W, H] = opt('size', renderer === 'surface' ? '960x768' : '1332x720').split('x').map(Number);
const samples = +opt('samples', { surface: 24, march: 16, paths: 256 }[renderer]);
const par = Object.fromEntries(opt('par', '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split('='); return [k, v.includes(':') ? v.split(':').map(Number) : +v]; }));
const cell = +opt('cell', FIELD.cell);
const bakeField = { ...FIELD, cell, dims: FIELD.dims.map((n) => Math.ceil(n * FIELD.cell / cell)) };
const fieldMedium = { ...MEDIUM, ...Object.fromEntries(opt('medium', '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split('='); return [k, v.includes(':') ? v.split(':').map(Number) : +v]; })) };
const lightName = opt('light', 'disney');
if (!['disney', 'piece'].includes(lightName) || (lightName === 'piece' && renderer !== 'paths')) throw new Error('--light: disney, or piece (paths only)');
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
  const massOpts = Object.fromEntries(opt('mass', '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split('='); return [k, +v]; }));
  clouds = opt('seeds', '4').split(',').map((s) => ({ name: 's' + s, ...mass(+s, massOpts) }));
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

// The most density in each brick of BRICK voxels a side, over the brick and one voxel round it (what trilinear filtering
// inside the brick reads): a brick of 0 is surely empty, and the path tracer crosses it in one stride.
const BRICK = 8;
function bricks(d, [nx, ny, nz]) {
  const bx = Math.ceil(nx / BRICK), by = Math.ceil(ny / BRICK), bz = Math.ceil(nz / BRICK);
  const span = (b, n) => [Math.max(0, b * BRICK - 1), Math.min(n - 1, b * BRICK + BRICK)];
  const m1 = new Uint8Array(bx * ny * nz);
  for (let r = 0; r < ny * nz; r++) for (let b = 0; b < bx; b++) { const [x0, x1] = span(b, nx); let m = 0; for (let x = x0; x <= x1; x++) if (d[r * nx + x] > m) m = d[r * nx + x]; m1[r * bx + b] = m; }
  const m2 = new Uint8Array(bx * by * nz);
  for (let z = 0; z < nz; z++) for (let b = 0; b < by; b++) { const [y0, y1] = span(b, ny); for (let x = 0; x < bx; x++) { let m = 0; for (let y = y0; y <= y1; y++) m = Math.max(m, m1[(z * ny + y) * bx + x]); m2[(z * by + b) * bx + x] = m; } }
  const m3 = new Uint8Array(bx * by * bz);
  for (let b = 0; b < bz; b++) { const [z0, z1] = span(b, nz); for (let i = 0; i < bx * by; i++) { let m = 0; for (let z = z0; z <= z1; z++) m = Math.max(m, m2[z * bx * by + i]); m3[b * bx * by + i] = m; } }
  return { dims: [bx, by, bz], d: m3 };
}

const piece = lightName === 'piece' ? await pieceLight() : null;

// ---- the cameras
const ORBIT = 17000, AIM = 5600, FOVX = DISNEY.camera.fovx, VOLUME_ORBIT = 670;
// Disney's cloud in the piece's light: metres to its unit (a cumulus 4.2 km high, 6 km across: its density's extinction then
// 0.27 a metre, thicker than a real cumulus's 0.05 to 0.12, as the cloud was drawn), and how deep its foot stands in the sea
const PIECE_SCALE = 15, PIECE_FOOT = 150;
function cameraOf(view, cloud) {
  if (cloud.volume) {
    if (view === 'scene' && !piece) return { name: view, ...DISNEY.camera };
    const [az, height, far] = view.split(':').map(Number);
    if (![az, height, far].every(Number.isFinite)) throw new Error(`no view "${view}" of a volume (scene, or A:H:D)`);
    const [cx, cy, cz] = cloud.middle, a = az * Math.PI / 180, R = piece ? ORBIT : VOLUME_ORBIT;
    return { name: view.replace(/:/g, '_'), cam: [cx + Math.cos(a) * R * far, height, cz + Math.sin(a) * R * far], look: [cx, cy, cz], up: [0, 1, 0], fovx: FOVX };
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
  return { name: view.replace(/:/g, '_'), cam: [cx + Math.cos(a) * ORBIT * far, height, cz + Math.sin(a) * ORBIT * far], look: [cx, AIM, cz], up: [0, 1, 0], fovx: +opt('fovx', FOVX) };
}
// a view's field of view the other way round the frame
const fovy = (v) => v.fovy ?? 2 * Math.atan(Math.tan(v.fovx * Math.PI / 360) * H / W) * 180 / Math.PI;
const fovx = (v) => v.fovx ?? 2 * Math.atan(Math.tan(v.fovy * Math.PI / 360) * W / H) * 180 / Math.PI;
const views = opt('views', volumePath && !piece ? 'scene' : volumePath ? '270:2600:1' : { surface: 'p2,p6c', march: 'low', paths: '0:2600:1.2,60:2600:1.2,120:2600:1.2,180:2600:1.2,240:2600:1.2,300:2600:1.2' }[renderer]).split(',');

// ---- the frames
const { page, gl, close } = await openBench();
console.log('gpu:', gl);
const half = new Float32Array(65536);      // a 16-bit float's value, by its bits
for (let i = 0; i < 65536; i++) { const e = (i >> 10) & 31, m = i & 1023, v = e === 0 ? m * Math.pow(2, -24) : e === 31 ? (m ? NaN : Infinity) : (1 + m / 1024) * Math.pow(2, e - 15); half[i] = i & 0x8000 ? -v : v; }
const shots = [];
try {
  if (piece) await page.evaluate((o) => window.bench.setSky(o), piece.sky);
  const sun = piece ? piece.sun : DISNEY.sun;
  for (const cloud of clouds) {
    let medium;
    if (cloud.volume) {
      const j = JSON.parse(readFileSync(cloud.volume + '.json', 'utf8')), fb = readFileSync(cloud.volume);
      const mips = withMips(new Uint8Array(fb.buffer, fb.byteOffset, j.dims[0] * j.dims[1] * j.dims[2]), j.dims), most = bricks(mips[0].d, j.dims);
      await page.exposeFunction('__volumeSlab', (l, z0, n) => { const m = l === 'bricks' ? most : mips[l], a = m.dims[0] * m.dims[1]; return Buffer.from(m.d.buffer, m.d.byteOffset + z0 * a, n * a).toString('base64'); });
      // where the grid's own transform puts it (a voxel's centre at its index times its size), as a VDB renderer does;
      // the cube of Disney's scene only bounds it, and stretching the volume over that cube made the cloud 0.3% too small
      let bmin = j.min.map((m) => (m - 0.5) * j.voxel), bsize = j.dims.map((n) => n * j.voxel), extinction = DISNEY.extinction;
      // (in the piece's light: in metres, the box's middle over the origin and its foot in the sea)
      if (piece) {
        bsize = bsize.map((v) => v * PIECE_SCALE);
        bmin = [-bsize[0] / 2, piece.uniforms.deck[1] - PIECE_FOOT, -bsize[2] / 2];
        extinction /= PIECE_SCALE;
      }
      medium = { kind: 'volume', name: cloud.volume, mips: mips.map((m) => m.dims), bricks: most.dims, bmin, bsize, extinction, g: DISNEY.g };
      // the density's middle (from a blurred level: near enough to aim at)
      const m3 = mips[3], c = [0, 0, 0];
      let total = 0;
      for (let z = 0; z < m3.dims[2]; z++) for (let y = 0; y < m3.dims[1]; y++) for (let x = 0; x < m3.dims[0]; x++) { const d = m3.d[(z * m3.dims[1] + y) * m3.dims[0] + x]; total += d; c[0] += d * x; c[1] += d * y; c[2] += d * z; }
      cloud.middle = c.map((v, i) => bmin[i] + (v / total + 0.5) / m3.dims[i] * bsize[i]);
    } else {
      console.log(`${cloud.name}: top ${cloud.top.toFixed(0)} m, ${await page.evaluate((o) => window.bench.bake(o), { ...bakeField, blobs: cloud.blobs, passes: PASSES })}`);
      medium = fieldMedium;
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
        // twelve numbers a pixel: the page's three targets (page/paths.js) side by side
        const CH = 12, sum = new Float32Array(W * H * CH), limits = { ...PATHS, ...par };
        for (let done = 0; done < samples; done += 8) {
          const b = bytes(await page.evaluate((o) => window.bench.paths(o), { medium, cam: view.cam, look: view.look, up: view.up, fovx: fovx(view), w: W, h: H,
            samples: Math.min(8, samples - done), first: done, sun, ...limits, piece: piece?.uniforms }));
          const bits = new Uint16Array(b.buffer, b.byteOffset, W * H * CH);
          for (let t = 0; t < CH / 4; t++) for (let p = 0; p < W * H; p++) for (let c = 0; c < 4; c++) { const v = half[bits[(t * W * H + p) * 4 + c]]; if (Number.isFinite(v)) sum[p * CH + t * 4 + c] += v; }
        }
        const frame = { w: W, h: H, channels: CH, samples, view: { ...view, fovx: fovx(view) }, medium, sun, ...limits, light: lightName, ...(piece ? { piece: piece.uniforms } : {}) };
        writeFileSync(join(out, name + '.f32'), new Uint8Array(sum.buffer));
        writeFileSync(join(out, name + '.json'), JSON.stringify(frame));
        if (piece) {
          const shown = pieceDisplay(sum, frame, piece.skyAt);
          pixels = shown.pixels;
          console.log(`  (exposure ${shown.exposure.toFixed(1)})`);
        } else pixels = develop(sum, frame, LIGHT);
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
