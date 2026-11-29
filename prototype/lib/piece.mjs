// The piece's light, for the path tracer in it (page/shaders/chunks/paths-piece.wgsl), and the piece's way of making a
// picture of what it gives (developPiece). All of it read from the piece's own sources, so that it follows them:
//   the sun: its direction (src/constants.js's SUN_DIR, 7 degrees up toward -z) and its colour by height (src/render/sun.js)
//   the sky: the piece's sky view at the start's height, read out of the built page (tools/light/sky.js, kept in
//     screenshots/light/sky.json), laid out by azimuth and polar angle for the tracer
//   the sea: a shell of even cloud of the piece's extinction (constants.js's SIGMA) round the planet, its top where a tower's
//     foot stands in it
//   the air: the haze (render/frame.js's HAZE_K, chunks/atmo.wgsl's HAZE_H), the molecules and aerosols (constants.js),
//     and the film's saturation the piece's trace gives a cloud's light before the air (trace.wgsl's CLOUD_SAT)
//   the picture (shaders/final.wgsl, exposure.wgsl): the base exposure, lifted where the frame's brightest tenth lies low
//     (the meter, as the piece meters a still frame), the lens's veiling glare, the filmic tone curve with its split tone,
//     the vignette, sRGB. Not the bloom or the sun's rays.
// Used by render.mjs (paths --light piece) and tools/develop.mjs.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MIE_A, MIE_H, MIE_S, RAY_H, RAY_S, RG, SIGMA, SUN_DIR } from '../../src/constants.js';
import { sunColTable } from '../../src/render/sun.js';
import { loadSky } from '../../tools/light/sky.js';
import { pixelFilter, srgb } from './develop.mjs';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
// a number as the piece's source has it (a constant it does not export)
function fromSource(file, re) {
  const m = re.exec(readFileSync(join(SRC, file), 'utf8'));
  if (!m) throw new Error(`no ${re} in src/${file}: the piece changed, and lib/piece.mjs with it`);
  return +m[1];
}
const NUM = '([-\\d.e]+)';
const HAZE_K = fromSource('render/frame.js', new RegExp(`const HAZE_K = params\\.haze \\?\\? ${NUM};`));
const EXPOSURE = fromSource('render/frame.js', new RegExp(`const EXPOSURE = params\\.exp \\?\\? ${NUM};`));
const VEIL = fromSource('render/frame.js', new RegExp(`const VEIL = params\\.veil \\?\\? ${NUM};`));
const HAZE_H = fromSource('shaders/chunks/atmo.wgsl', new RegExp(`const HAZE_H = ${NUM};`));
const CLOUD_SAT = fromSource('shaders/trace.wgsl', new RegExp(`const CLOUD_SAT = ${NUM};`));
const HREF = fromSource('shaders/exposure.wgsl', new RegExp(`const HREF = ${NUM};`));
const GAIN_Q = fromSource('shaders/exposure.wgsl', new RegExp(`const GAIN_Q = ${NUM};`));
const GAIN_MAX = fromSource('shaders/exposure.wgsl', new RegExp(`const GAIN_MAX = ${NUM};`));

// The sea the clouds stand in: its top (m: the generated cloud's base, cut flat at 1900 m and faded in over 300, lies under
// it, as a tower's foot lies in the piece's sea, whose top is 1200 to 3100 m), how deep it is (under that, nothing sends light
// back: a deck of cloud this deep sends back most of what reaches it), and its extinction (the piece's).
export const SEA = { top: 2200, depth: 800, extinction: SIGMA };

const SKY_W = 512, SKY_H = 256;
// a 16-bit float's bits
function half(v) {
  const f = new Float32Array([v]), i = new Uint32Array(f.buffer)[0];
  const s = (i >>> 16) & 0x8000, e = ((i >>> 23) & 0xff) - 127 + 15, m = i & 0x7fffff;
  if (e <= 0) return s | Math.round((m | 0x800000) / 2 ** (14 - e)) >>> 0;
  if (e >= 31) return s | 0x7c00;
  return s | (e << 10) | Math.round(m / 8192);
}

// -> { sun, uniforms (paths.js's o.piece), sky (setSky's), skyAt(dir) }
export async function pieceLight({ sea = SEA, saturation = CLOUD_SAT, haze = HAZE_K } = {}) {
  const s = await loadSky();
  const dirOf = (u, v) => { const az = (u - 0.5) * 2 * Math.PI, po = v * Math.PI; return [Math.sin(po) * Math.sin(az), Math.cos(po), Math.sin(po) * Math.cos(az)]; };
  const bits = new Uint16Array(SKY_W * SKY_H * 4), env = new Float32Array(SKY_W * SKY_H * 3);
  // (under the horizon the sky as just over it: the sea hides what lies there, and the sky view's dark ground, filtered
  // into the rows round the horizon, drew a dark line along it)
  const above = (d) => (d[1] >= 0.002 ? d : [d[0], 0.002, d[2]]);
  for (let y = 0; y < SKY_H; y++) for (let x = 0; x < SKY_W; x++) {
    const c = s.radiance(above(dirOf((x + 0.5) / SKY_W, (y + 0.5) / SKY_H))), p = y * SKY_W + x;
    for (let k = 0; k < 3; k++) { bits[p * 4 + k] = half(c[k]); env[p * 3 + k] = c[k]; }
    bits[p * 4 + 3] = half(1);
  }
  // the sky as the tracer looks it up (bilinear, the azimuth wrapping round)
  const skyAt = (d) => {
    const l = Math.hypot(...d), u = Math.atan2(d[0], d[2]) / (2 * Math.PI) + 0.5, v = Math.acos(Math.max(-1, Math.min(1, d[1] / l))) / Math.PI;
    const fx = u * SKY_W - 0.5, fy = Math.max(0, Math.min(SKY_H - 1, v * SKY_H - 0.5)), x0 = Math.floor(fx), y0 = Math.min(Math.floor(fy), SKY_H - 2), tx = fx - x0, ty = fy - y0;
    const at = (x, y, k) => env[(y * SKY_W + ((x % SKY_W) + SKY_W) % SKY_W) * 3 + k];
    return [0, 1, 2].map((k) => (at(x0, y0, k) * (1 - tx) + at(x0 + 1, y0, k) * tx) * (1 - ty) + (at(x0, y0 + 1, k) * (1 - tx) + at(x0 + 1, y0 + 1, k) * tx) * ty);
  };
  const uniforms = {
    deck: [sea.top - sea.depth, sea.top, sea.extinction],
    air: [haze, saturation, 0, HAZE_H],
    rayS: [...RAY_S.map((v) => v * 1e-3), RAY_H * 1000],
    mie: [(MIE_S + MIE_A) * 1e-3, MIE_H * 1000, 0.5 / (RG * 1000)],
    sunCol: Array.from({ length: 16 }, (_, i) => Array.from(sunColTable.subarray(i * 3, i * 3 + 3))),
  };
  const sky = { w: SKY_W, h: SKY_H, data: Buffer.from(bits.buffer).toString('base64') };
  return { sun: SUN_DIR, uniforms, sky, skyAt, skyHeight: s.camH };
}

// ---- the picture, as shaders/final.wgsl makes it
const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const mat = (m, c) => [0, 1, 2].map((r) => m[r] * c[0] + m[3 + r] * c[1] + m[6 + r] * c[2]);      // (WGSL's column order)
const ACES_IN = [0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777];
const ACES_OUT = [1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602];
const rrt = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
const sat1 = (v) => Math.max(0, Math.min(1, v));
const aces = (c) => mat(ACES_OUT, mat(ACES_IN, c).map(rrt)).map(sat1);
const smooth = (a, b, x) => { const t = sat1((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function filmic(c) {
  const l = Math.max(luma(c), 1e-6), a = aces(c), lt = luma(aces([l, l, l]));
  let hp = c.map((v) => v * lt / l);
  const mx = Math.max(...hp);
  if (mx > 1) hp = hp.map((v) => lt + (v - lt) * (1 - lt) / Math.max(mx - lt, 1e-4));
  const k = 0.05 + (0.6 - 0.05) * smooth(0.7, 1, lt), t = sat1(lt * 1.4);
  const lo = [0.95, 0.96, 1.07], hi = [1.05, 0.99, 0.9];
  return hp.map((v, i) => sat1((v + (a[i] - v) * k) * (lo[i] + (hi[i] - lo[i]) * t)));
}
const dither = (i) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296 - 0.5; };

// the light of each pixel (linear, before the exposure): the tracer's light through the air, the sky where nothing was met
export function pieceRadiance(sum, frame, skyAt, filter = 0.47) {
  const { w, h, samples } = frame, n = frame.channels, s = pixelFilter(sum, w, h, n, filter), v = frame.view;
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const F = nrm(v.look.map((q, i) => q - v.cam[i])), R = nrm(crs(F, v.up ?? [0, 1, 0])), U = crs(R, F), th = Math.tan(v.fovx * Math.PI / 360);
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, cover = Math.min(s[p * n + 3] / samples, 1);
    const nx = ((x + 0.5) / w * 2 - 1) * th, ny = ((y + 0.5) / h * 2 - 1) * th * h / w;
    const b = skyAt(nrm([0, 1, 2].map((i) => F[i] + R[i] * nx - U[i] * ny)));
    for (let c = 0; c < 3; c++) out[p * 3 + c] = s[p * n + c] / samples + (1 - cover) * b[c];
  }
  return out;
}
// The frame's light -> rgba8, as the piece shows a still frame: { exposure } to fix it, else metered. -> { pixels, exposure }
export function pieceDisplay(light, w, h, { exposure } = {}) {
  // the meter: blocks about 60 across, the luminance the brightest tenth of them starts at
  const bs = Math.max(1, Math.round(w / 60)), bw = Math.ceil(w / bs), bh = Math.ceil(h / bs), blocks = [];
  const mean = [0, 0, 0];
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    const c = [0, 0, 0];
    let k = 0;
    for (let y = by * bs; y < Math.min(h, by * bs + bs); y++) for (let x = bx * bs; x < Math.min(w, bx * bs + bs); x++) { for (let i = 0; i < 3; i++) c[i] += light[(y * w + x) * 3 + i]; k++; }
    for (let i = 0; i < 3; i++) { c[i] /= k; mean[i] += Math.min(c[i], 1) / (bw * bh); }
    blocks.push(Math.max(luma(c), 1e-7));
  }
  blocks.sort((a, b) => b - a);
  const hi = Math.log(blocks[Math.floor(blocks.length * 0.1)]);
  const E = exposure ?? EXPOSURE * Math.max(1, Math.min(GAIN_MAX, Math.exp(GAIN_Q * (HREF - hi))));
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x;
    let c = [0, 1, 2].map((i) => (light[p * 3 + i] + mean[i] * VEIL) * E);
    c = filmic(c);
    const qx = ((x + 0.5) / w - 0.5) * w / h, qy = (y + 0.5) / h - 0.5, vig = 1 + (0.74 - 1) * smooth(0.35, 1.25, Math.hypot(qx, qy));
    for (let i = 0; i < 3; i++) px[p * 4 + i] = Math.max(0, Math.min(255, Math.round(srgb(c[i] * vig) + dither(p * 3 + i))));
    px[p * 4 + 3] = 255;
  }
  return { pixels: px, exposure: E };
}
