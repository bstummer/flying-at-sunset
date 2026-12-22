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
//   engine         the camera of an engine's frame (--camera out/engine/<view>.json: engine/capture.mjs), moved as the --blobs
//                  were moved out of the world (their json's from and lift)
// --sea name (paths --light piece): the world's sea (engine/export-sea.mjs's out/seas/<name>) in place of the flat deck, the
// cloud standing at the place it was exported round; --seaskin cell:sizes:height (default the best cloud's 440:4:0.85; 0: none),
// the skin of packed domes on it, at render time.
// --strip P (paths): pixels a draw (default 90000; fewer where a path is long, as in the world's sea, so that no draw outlasts
// the GPU's watchdog). --size WxH, --samples N (frames summed), --first N (their numbers from N), --par name=value,... (surface: page/surface.js's SKIN; march: scene.mjs's CHEAP,
// its light's numbers by their own names; paths: scene.mjs's PATHS, bounces and similarAfter), --exposure X (surface, march).
// --cell C: the generated cloud baked in cells of C m (default recipe.mjs's 56) over the same box, as an engine's bake at that
// cell would hold it; --box W: the box W m to each side of the middle instead, and up to 14.4 km (for --blobs from
// export-tower.mjs --reach: the towers round a place); --medium name=value,...: the field's medium changed (recipe.mjs's MEDIUM, a pair as noise1=150:2600;
// edge0 the engine's profile, medium.js); --mass name=value,...: the generated cloud's massing changed (cloud/mass.mjs's
// options: shelf, spread); --fovx F: an orbit's (A:H:D) horizontal field of view in degrees (the piece's angle a pixel: 74 over 960 px).
// march --fit picture.png: the cheap light's numbers searched for the frame nearest a picture of the same view (lib/fit-cheap.mjs).
// paths --light piece --grid C [--gridpaths N] [--exposure X]: the test of a baked light (page/shaders/chunks/paths-grid.wgsl):
// a generated cloud's light past the sun's first scattering baked into a grid of C m over the cloud (N paths a point,
// default 512; its sums kept as grid.f32), and each view drawn from it three ways, <name>-iso, -p1 and -p1h (the grid's
// light leaving evenly, by the phase function's first moment, by half of it); --exposure: theirs fixed, else the meter's;
// --exact dir: the paths that meet the sea first not traced, the exact frame of the same name in dir giving theirs;
// --gridfrom dir: the grid of an earlier --grid run (its grid.f32 and grid.json) in place of a bake; --gridfast [--solve N]
// [--rounds R] [--fwd F] [--nofill] [--facebeam] [--omega W] [--dirs K]: the grid made by a solve in place of paths (page/shaders/chunks/grid-fast.wgsl);
// --gridbox x0,y0,z0,x1,y1,z1: the grid kept to that box (m); --decklight r,g,b: the deck's light given (grids of other cells alike). --orders, --hybrid: the light split by how many times it scattered
// (page/shaders/chunks/paths-split.wgsl, tools/split.mjs); --shell C --shellbox ...: a fine store of the light near the surface
// over the grid, its frames f1 (the store) and c1 (the grid alone) (page/shaders/chunks/paths-shell.wgsl); --delta: the similar
// cloud seen along the camera's ray, the grid read where the light turns (d0; d0s: the sun's light there exact; d1: a step on; dall).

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
// (--box W: a box W m to each side of the origin and up to 14.4 km, for a mass wider or taller than a generated cloud: the
// engine's towers round a place, export-tower.mjs --reach)
const box = +opt('box', 0);
const bakeField = box ? { ...FIELD, cell, origin: [-box, FIELD.origin[1], -box], dims: [2 * box, 14400 - FIELD.origin[1], 2 * box].map((n) => Math.ceil(n / cell)) }
  : { ...FIELD, cell, dims: FIELD.dims.map((n) => Math.ceil(n * FIELD.cell / cell)) };
const fieldMedium = { ...MEDIUM, ...Object.fromEntries(opt('medium', '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split('='); return [k, v.includes(':') ? v.split(':').map(Number) : +v]; })) };
const lightName = opt('light', 'disney');
const gridFrom = opt('gridfrom', ''), exactDir = opt('exact', '');
// (--orders, --hybrid: the light split by how many times it scattered, page/shaders/chunks/paths-split.wgsl)
// (--first N: the samples numbered from N, for a frame independent of one numbered from 0: two halves of a frame, whose
// product measures its texture without the grain)
const firstSample = +opt('first', 0);
const split = args.includes('--orders') ? 'orders' : args.includes('--hybrid') ? 'hybrid' : args.includes('--shell') ? 'shell' : args.includes('--delta') ? 'delta' : args.includes('--fit') ? 'fit' : null;
// (--similar with --hybrid: the path in the similar cloud from its first collision, the grid at its 2nd, 3rd, 4th: s1, s2, s3; sall none)
const similar = args.includes('--similar');
// (--eddington with --delta: the light straight on by g^2, the rest by a phase of g / (1 + g))
const eddington = args.includes('--eddington');
// (--formula A:k with them: the light where the path first turns by a formula: d0 the sun's and the grid's, d0s and what the grid misses)
const fitSky = opt('fit', '') === 'sky', gridSky = args.includes('--gridsky');     // (--gridsky: a solved grid without the sun's light)
const formula = opt('formula', '') ? opt('formula').split(':').map(Number) : undefined;
const gridCell = gridFrom ? JSON.parse(readFileSync(join(gridFrom, 'grid.json'), 'utf8')).cell : +opt('grid', 0);
if (gridCell && renderer !== 'paths') throw new Error('--grid: paths only');
if (split && (renderer !== 'paths' || lightName !== 'piece' || (split !== 'orders') !== !!gridCell)) throw new Error('--orders: paths --light piece; --hybrid, --shell, --delta: the same with --grid or --gridfrom');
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
// the world's sea: its heights, and the highest over blocks of 4 texels (with the texel round them that a block's bilinear
// look-ups read), then over blocks each twice as wide
const seaName = opt('sea', '');
let sea = null;
if (seaName) {
  if (!piece) throw new Error('--sea is for paths --light piece');
  const base = join(HERE, 'out', 'seas', seaName), info = JSON.parse(readFileSync(base + '.json', 'utf8')), raw = readFileSync(base + '.f32');
  const n = info.n, h = new Float32Array(raw.buffer, raw.byteOffset, n * n), levels = [];
  // (the texture: the height, its slope along x and along z, by central differences)
  const hs = new Float32Array(n * n * 4), at = (x, y) => h[Math.min(Math.max(y, 0), n - 1) * n + Math.min(Math.max(x, 0), n - 1)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4;
    hs[o] = h[y * n + x]; hs[o + 1] = (at(x + 1, y) - at(x - 1, y)) / (2 * info.texel); hs[o + 2] = (at(x, y + 1) - at(x, y - 1)) / (2 * info.texel);
  }
  let m = n / 4, top = new Float32Array(m * m);
  for (let by = 0; by < m; by++) for (let bx = 0; bx < m; bx++) {
    let v = -1e9;
    for (let y = Math.max(by * 4 - 1, 0); y <= Math.min(by * 4 + 4, n - 1); y++) for (let x = Math.max(bx * 4 - 1, 0); x <= Math.min(bx * 4 + 4, n - 1); x++) v = Math.max(v, h[y * n + x]);
    top[by * m + bx] = v;
  }
  levels.push(top);
  while (m > 4) {
    const k = m / 2, up = new Float32Array(k * k), was = levels.at(-1);
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) up[y * k + x] = Math.max(was[2 * y * m + 2 * x], was[2 * y * m + 2 * x + 1], was[(2 * y + 1) * m + 2 * x], was[(2 * y + 1) * m + 2 * x + 1]);
    levels.push(up);
    m = k;
  }
  const [cell, sizes, height] = opt('seaskin', '440:4:0.85').split(':').map(Number);
  sea = { name: seaName, info, h: hs, levels, uniforms: [info.origin[0], info.origin[1], info.texel, 1, info.median, levels.at(-1).reduce((a, b) => Math.max(a, b)), 30, cell || 0, sizes || 0, height || 0, 0.5, 800] };
  piece.uniforms.sea = sea.uniforms;
}

// ---- the cameras
const ORBIT = 17000, AIM = 5600, FOVX = DISNEY.camera.fovx, VOLUME_ORBIT = 670;
// Disney's cloud in the piece's light: metres to its unit (a cumulus 4.2 km high, 6 km across: its density's extinction then
// 0.27 a metre, thicker than a real cumulus's 0.05 to 0.12, as the cloud was drawn), and how deep its foot stands in the sea
const PIECE_SCALE = 15, PIECE_FOOT = 150;
function cameraOf(view, cloud) {
  if (view === 'engine') {
    const e = JSON.parse(readFileSync(opt('camera', ''), 'utf8')).cam, [fx, fz] = cloud.from ?? [0, 0], lift = cloud.lift ?? 0;
    const cam = [e.pos[0] - fx, e.pos[1] + lift, e.pos[2] - fz];
    return { name: 'engine', cam, look: cam.map((v, i) => v + e.fwd[i] * 1000), up: e.up, fovx: e.fovx };
  }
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
  if (sea) {
    await page.exposeFunction('__seaSlab', (level, y0, rows) => {
      const a = level < 0 ? sea.h : sea.levels[level], w = level < 0 ? sea.info.n : sea.info.n / 4 >> level, k = level < 0 ? 4 : 1;
      return Buffer.from(a.buffer, a.byteOffset + y0 * w * 4 * k, rows * w * 4 * k).toString('base64');
    });
    await page.evaluate((o) => window.bench.setSea(o), { n: sea.info.n, levels: sea.levels.length });
  }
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
    if (gridFrom) {
      // a grid baked before (the same cloud and medium: the caller's to see to)
      const j = JSON.parse(readFileSync(join(gridFrom, 'grid.json'), 'utf8')), g = readFileSync(join(gridFrom, 'grid.f32'));
      await page.exposeFunction('__gridSlab', (at, n) => g.subarray(at, at + n).toString('base64'));
      console.log('  ' + await page.evaluate((o) => window.bench.gridLoad(o), { min: j.min, cell: j.cell, dims: j.dims, lim: j.lim }));
    } else if (gridCell) {
      if (!piece || cloud.volume) throw new Error('--grid: a generated cloud in the piece\'s light');
      // the grid over the blobs' box, with room for the bake's billows, the noise and the domes; a point baked within the
      // domes' reach (medium-field.wgsl's mediumAt) and twice a cell's diagonal of the baked surface, either side
      const M = 1500, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const [x, y, z, rh, ryU, ryD, an] of cloud.blobs) {
        const r = rh * Math.max(1, an) * 1.2;
        [x - r, y - ryD, z - r].forEach((v, i) => { lo[i] = Math.min(lo[i], v - M); });
        [x + r, y + ryU, z + r].forEach((v, i) => { hi[i] = Math.max(hi[i], v + M); });
      }
      const fmin = bakeField.origin, fmax = bakeField.origin.map((o, i) => o + bakeField.dims[i] * bakeField.cell);
      // (--gridbox x0,y0,z0,x1,y1,z1: the grid kept to that box, m: a finer grid over the part a view sees; past it the beam
      // and the gather find open air)
      const gb = opt('gridbox', '') ? opt('gridbox').split(',').map(Number) : null;
      const min = lo.map((v, i) => Math.max(v, fmin[i], gb ? gb[i] : -1e9)), max = hi.map((v, i) => Math.min(v, fmax[i], gb ? gb[i + 3] : 1e9));
      const dims = min.map((v, i) => Math.floor((max[i] - v) / gridCell) + 1);
      const m = fieldMedium, domeAll = m.domes ? (m.domeH ?? 0.45) * m.domes[0] * (1 - Math.pow(1 / 2.3, m.domes[1])) / (1 - 1 / 2.3) : 0;
      const lim = 0.6 * (m.noise1[0] + m.noise2[0]) + 0.62 * domeAll + 2 * Math.sqrt(3) * gridCell;
      const v0 = cameraOf(views[0], cloud), common = { medium, cam: v0.cam, look: v0.look, up: v0.up, fovx: fovx(v0), w: W, h: H, sun, ...PATHS, ...par, piece: piece.uniforms };
      if (args.includes('--gridfast')) {
        // (a field distance past which a cell holds no cloud: the domes' reach and most of a cell's diagonal)
        const skip = lim - 2 * Math.sqrt(3) * gridCell + 1.75 * gridCell;
        console.log('  ' + await page.evaluate((o) => window.bench.gridFast(o), { ...common, ...(gridSky ? { piece: { ...common.piece, sunCol: common.piece.sunCol.map(() => [0, 0, 0]) } } : {}), grid: { min, cell: gridCell, dims, lim, skip },
          solve: +opt('solve', 100), rounds: +opt('rounds', 3), fwd: opt('fwd', null) == null ? undefined : +opt('fwd'), fill: args.includes('--nofill') ? 0 : 1, faceBeam: args.includes('--facebeam'), deckLight: opt('decklight', '') ? opt('decklight').split(',').map(Number) : undefined, omega: +opt('omega', 1.9), thr: 1e-3, dirs: +opt('dirs', 32), step: gridCell / 2 }));
      } else {
        console.log('  ' + await page.evaluate((o) => window.bench.gridBake(o), { ...common, grid: { min, cell: gridCell, dims, lim }, paths: +opt('gridpaths', 512), per: 4 }));
      }
      const g = bytes(await page.evaluate(() => window.bench.gridSums()));
      writeFileSync(join(out, 'grid.f32'), g);
      writeFileSync(join(out, 'grid.json'), JSON.stringify({ min, cell: gridCell, dims, lim, paths: +opt('gridpaths', 512), layout: 'three vec4f a point: (light, paths), (luminance x direction, luminance), (luminance^2, 0, 0, 0)' }));
    }
    if (split === 'shell') {
      // the fine store near the surface over the grid (page/shaders/chunks/paths-shell.wgsl): --shell C, its cell (m); --shellbox
      // x0,y0,z0,x1,y1,z1 (m); --shelllim L (m: its points within this of the baked surface, default 600); --shellpaths K a point
      // a round (32); --shellrounds R (6)
      const C = +opt('shell'), [x0, y0, z0, x1, y1, z1] = opt('shellbox').split(',').map(Number), v0 = cameraOf(views[0], cloud);
      const shell = { min: [x0, y0, z0], cell: C, dims: [x1 - x0, y1 - y0, z1 - z0].map((d) => Math.floor(d / C) + 1), lim: +opt('shelllim', 600) };
      console.log('  ' + await page.evaluate((o) => window.bench.shellBake(o), { medium, cam: v0.cam, look: v0.look, up: v0.up, fovx: fovx(v0), w: W, h: H, sun, ...PATHS, ...par,
        piece: piece.uniforms, shell, paths: +opt('shellpaths', 32), rounds: +opt('shellrounds', 6) }));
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
        const CH = split ? 16 : 12, sum = new Float32Array(W * H * CH), limits = { ...PATHS, ...par };
        for (let done = 0; done < samples; done += 8) {
          const b = bytes(await page.evaluate((o) => window.bench.paths(o), { medium, cam: view.cam, look: view.look, up: view.up, fovx: fovx(view), w: W, h: H,
            samples: Math.min(8, samples - done), first: done + firstSample, sun, ...limits, piece: piece?.uniforms, strip: +opt('strip', 90000), approx: !!gridCell && !split, split, similar, eddington, formula, fitSky, skipSea: !!exactDir }));
          const bits = new Uint16Array(b.buffer, b.byteOffset, W * H * CH);
          for (let t = 0; t < CH / 4; t++) for (let p = 0; p < W * H; p++) for (let c = 0; c < 4; c++) { const v = half[bits[(t * W * H + p) * 4 + c]]; if (Number.isFinite(v)) sum[p * CH + t * 4 + c] += v; }
        }
        const frame = { w: W, h: H, channels: CH, samples, view: { ...view, fovx: fovx(view) }, medium, sun, ...limits, light: lightName, ...(piece ? { piece: piece.uniforms } : {}), ...(sea ? { sea: { name: sea.name, place: sea.info.place, skin: opt('seaskin', '440:4:0.85') } } : {}) };
        // (--exact: the exact frame of this name, whose light the paths that met the sea first take)
        const exactOf = () => {
          const ej = JSON.parse(readFileSync(join(exactDir, name + '.json'), 'utf8')), eb = readFileSync(join(exactDir, name + '.f32'));
          if (ej.w !== W || ej.h !== H) throw new Error(`--exact: ${name} is ${ej.w} x ${ej.h}, this frame ${W} x ${H}`);
          return { s: new Float32Array(eb.buffer, eb.byteOffset, W * H * ej.channels), n: ej.samples, ch: ej.channels };
        };
        if (split === 'fit') {
          writeFileSync(join(out, name + '.fit'), new Uint8Array(sum.buffer));     // (tools/fitlight.mjs)
          console.log(`  ${name}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
          continue;
        }
        if (split) {
          // the four frames as frames of their own, each its light in the first target and paths-piece.wgsl's numbers after
          // it (the paths that met anything, how far the first collision lay, the haze's luminance (--orders), whether in the sea); --orders: all the light
          // (the frame's own name) and what scattered at most once, twice, three times; --hybrid: the first 1, 2, 3, 5
          // collisions exact, the rest the grid's, the paths that met the sea first the exact frame's with --exact
          const exact = split !== 'orders' && exactDir ? exactOf() : null;
          const shown = [];
          (split === 'orders' ? ['', 'o1', 'o2', 'o3'] : split === 'shell' ? ['f1', 'c1'] : split === 'delta' ? ['d0', 'd0s', 'd1', 'dall'] : similar ? ['s1', 's2', 's3', 'sall'] : ['n1', 'n2', 'n3', 'n5']).forEach((way, t) => {
            const one = new Float32Array(W * H * 12);
            for (let p = 0; p < W * H; p++) {
              const sea = exact ? sum[p * CH + 11] : 0;
              for (let c = 0; c < 3; c++) one[p * 12 + c] = sum[p * CH + t * 4 + c] + (sea ? sea * exact.s[p * exact.ch + c] / exact.n : 0);
              one[p * 12 + 3] = sum[p * CH + 3]; one[p * 12 + 7] = sum[p * CH + 7]; one[p * 12 + 11] = sum[p * CH + 11]; one[p * 12 + 8] = sum[p * CH + 15];
            }
            const f = { ...frame, channels: 12, split: { kind: split, way }, ...(split !== 'orders' ? { grid: { cell: gridCell, from: gridFrom || null, way: 'iso' } } : {}), ...(split === 'shell' ? { shell: { cell: +opt('shell'), box: opt('shellbox'), paths: +opt('shellpaths', 32), rounds: +opt('shellrounds', 6) } } : {}) };
            const at = join(out, way ? `${name}-${way}` : name);
            writeFileSync(at + '.f32', new Uint8Array(one.buffer));
            writeFileSync(at + '.json', JSON.stringify(f));
            const d = pieceDisplay(one, f, piece.skyAt, opt('exposure', null) == null ? {} : { exposure: +opt('exposure') });
            if (way) writeFileSync(at + '.png', encodePng({ width: W, height: H, data: new Uint8Array(d.pixels) }));
            shown.push(d);
          });
          pixels = shown[0].pixels;
        } else if (gridCell) {
          // the three ways as frames of their own: each its light in the first target (the only one a still is made of); with
          // --exact, the paths that met the sea first given the exact frame's light there (the same in both)
          const exact = exactDir ? exactOf() : null;
          const shown = [];
          ['iso', 'p1', 'p1h'].forEach((way, t) => {
            const one = new Float32Array(W * H * CH);
            for (let p = 0; p < W * H; p++) {
              const sea = exact ? sum[p * CH + 11] : 0;
              for (let c = 0; c < 3; c++) one[p * CH + c] = sum[p * CH + t * 4 + c] + (sea ? sea * exact.s[p * exact.ch + c] / exact.n : 0);
              one[p * CH + 3] = sum[p * CH + 3];
            }
            const f = { ...frame, grid: { cell: gridCell, paths: +opt('gridpaths', 512), way } };
            writeFileSync(join(out, `${name}-${way}.f32`), new Uint8Array(one.buffer));
            writeFileSync(join(out, `${name}-${way}.json`), JSON.stringify(f));
            const d = pieceDisplay(one, f, piece.skyAt, opt('exposure', null) == null ? {} : { exposure: +opt('exposure') });
            writeFileSync(join(out, `${name}-${way}.png`), encodePng({ width: W, height: H, data: new Uint8Array(d.pixels) }));
            shown.push(d);
          });
          pixels = shown[0].pixels;
        } else {
          writeFileSync(join(out, name + '.f32'), new Uint8Array(sum.buffer));
          writeFileSync(join(out, name + '.json'), JSON.stringify(frame));
          if (piece) {
            const shown = pieceDisplay(sum, frame, piece.skyAt);
            pixels = shown.pixels;
            console.log(`  (exposure ${shown.exposure.toFixed(1)})`);
          } else pixels = develop(sum, frame, LIGHT);
        }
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
