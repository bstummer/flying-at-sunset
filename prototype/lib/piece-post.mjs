// The piece's post, copied: how src/render/frame.js makes the picture on the screen of a frame of linear light. The bloom
// chain (shaders/bloom-down.wgsl, seven levels each half the one before, then bloom-up.wgsl adding each coarser level onto
// the finer one), the exposure metered from the level about 60 texels across before that (exposure.wgsl: the base exposure,
// lifted where the brightest tenth lies low; a still is metered at once, as the piece's first frame is), the sun's rays
// (rays-mask.wgsl, rays-blur.wgsl twice), and final.wgsl: the bloom mixed in, the rays, the lens's veiling glare, the
// exposure, the filmic tone curve with its split tone, the vignette, sRGB and the grain. Sampled as the GPU samples (bilinear,
// clamped at the edges), on textures in the piece's row order: row 0 at the bottom of the view. Numbers the piece does not
// export are read out of its sources (fromSource), so the copy follows them; tools/post.mjs holds it to the piece's own
// frames.
// Used by lib/piece.mjs.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
// a number as the piece's source has it: a tunable of render/frame.js (its name, its URL parameter), or a constant of a file
function fromSource(file, re) {
  const m = re.exec(readFileSync(join(SRC, file), 'utf8'));
  if (!m) throw new Error(`no ${re} in src/${file}: the piece changed, and lib/piece-post.mjs with it`);
  return +m[1];
}
const NUM = '([-\\d.e]+)';
export const param = (name, key) => fromSource('render/frame.js', new RegExp(`const ${name} = params\\.${key} \\?\\? ${NUM};`));
export const constant = (file, name) => fromSource(file, new RegExp(`const ${name} = ${NUM};`));
const EXPOSURE = param('EXPOSURE', 'exp'), VEIL = param('VEIL', 'veil'), RAYS_K = param('RAYS_K', 'rays');
const BLOOM_MIX = param('BLOOM_MIX', 'bloom'), BLOOM_CLAMP = param('BLOOM_CLAMP', 'bclamp'), BLOOM_UP_W = param('BLOOM_UP_W', 'bloomw');
const BLOOM_NORM = (1 - Math.pow(BLOOM_UP_W, 7)) / (1 - BLOOM_UP_W);
const HREF = constant('shaders/exposure.wgsl', 'HREF'), GAIN_Q = constant('shaders/exposure.wgsl', 'GAIN_Q');
const GAIN_QDN = constant('shaders/exposure.wgsl', 'GAIN_QDN'), GAIN_MIN = constant('shaders/exposure.wgsl', 'GAIN_MIN');
const GAIN_MAX = constant('shaders/exposure.wgsl', 'GAIN_MAX'), LO2 = constant('shaders/exposure.wgsl', 'LO2'), MEAN_MAX = constant('shaders/exposure.wgsl', 'MEAN_MAX');
const BINS = 64;

// a texture: { w, h, d: Float32Array, four numbers a texel }
const tex = (w, h) => ({ w, h, d: new Float32Array(w * h * 4) });
// bilinear, clamped to the edge, at (u, v) in 0..1 -> into out (rgba)
function sample(t, u, v, out) {
  const x = u * t.w - 0.5, y = v * t.h - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const xa = Math.min(Math.max(x0, 0), t.w - 1), xb = Math.min(Math.max(x0 + 1, 0), t.w - 1);
  const ya = Math.min(Math.max(y0, 0), t.h - 1), yb = Math.min(Math.max(y0 + 1, 0), t.h - 1);
  const a = (ya * t.w + xa) * 4, b = (ya * t.w + xb) * 4, c = (yb * t.w + xa) * 4, e = (yb * t.w + xb) * 4;
  for (let k = 0; k < 4; k++) out[k] = (t.d[a + k] * (1 - fx) + t.d[b + k] * fx) * (1 - fy) + (t.d[c + k] * (1 - fx) + t.d[e + k] * fx) * fy;
  return out;
}
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const sat = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// bloom-down.wgsl: the next coarser level, 13 taps
function down(s) {
  const L = tex(Math.max(1, Math.ceil(s.w / 2)), Math.max(1, Math.ceil(s.h / 2))), tx = 1 / s.w, ty = 1 / s.h, q = [0, 0, 0, 0];
  const taps = [[-2, 2, 0.03125], [0, 2, 0.0625], [2, 2, 0.03125], [-2, 0, 0.0625], [0, 0, 0.125], [2, 0, 0.0625], [-2, -2, 0.03125], [0, -2, 0.0625], [2, -2, 0.03125],
    [-1, 1, 0.125], [1, 1, 0.125], [-1, -1, 0.125], [1, -1, 0.125]];
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
    const u = (2 * x + 1) * tx, v = (2 * y + 1) * ty, o = (y * L.w + x) * 4;
    for (const [dx, dy, wt] of taps) {
      sample(s, u + dx * tx, v + dy * ty, q);
      for (let k = 0; k < 3; k++) { const c = Number.isFinite(q[k]) ? Math.min(q[k], BLOOM_CLAMP) : 0; L.d[o + k] += c * wt; }
    }
    L.d[o + 3] = 1;
  }
  return L;
}
// bloom-up.wgsl: the coarser level s, tent-filtered and weighted, added onto d
function up(s, d) {
  const tx = 1 / s.w, ty = 1 / s.h, q = [0, 0, 0, 0];
  const taps = [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]];
  for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
    const u = (x + 0.5) / d.w, v = (y + 0.5) / d.h, o = (y * d.w + x) * 4;
    for (const [dx, dy, wt] of taps) { sample(s, u + dx * tx, v + dy * ty, q); for (let k = 0; k < 3; k++) d.d[o + k] += q[k] * wt / 16 * BLOOM_UP_W; }
  }
}
// exposure.wgsl, as on the first frame: -> { exposure, asked (the gain), high, mean }
function meter(L) {
  const hist = new Float64Array(BINS), mean = [0, 0, 0], n = L.w * L.h;
  for (let p = 0; p < n; p++) {
    const r = L.d[p * 4], g = L.d[p * 4 + 1], b = L.d[p * 4 + 2], l = Math.max(luma(r, g, b), 1e-7);
    mean[0] += Math.min(r, MEAN_MAX); mean[1] += Math.min(g, MEAN_MAX); mean[2] += Math.min(b, MEAN_MAX);
    hist[Math.floor(Math.min(Math.max((Math.log2(l) - LO2) * 4, 0), BINS - 1))]++;
  }
  const tenth = n * 0.1;
  let above = 0, b = BINS, inBin = 0;
  while (b > 0 && above < tenth) { b--; inBin = hist[b]; above += inBin; }
  const high = (LO2 + (b + sat((above - tenth) / Math.max(inBin, 1))) * 0.25) * Math.LN2;
  const asked = Math.min(Math.max(Math.exp((high < HREF ? GAIN_Q : GAIN_QDN) * (HREF - high)), GAIN_MIN), GAIN_MAX);
  return { exposure: EXPOSURE * asked, asked, high, mean: mean.map((v) => v / n) };
}
// the sun's rays (frame.js, rays-mask.wgsl, rays-blur.wgsl) -> { rays (texture), strength }, or null where the sun is far
// out of the frame
function sunRays(scene, cam, sunDir) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sv = [dot(sunDir, cam.right), dot(sunDir, cam.up), dot(sunDir, cam.fwd)];
  if (sv[2] <= 0.05) return null;
  const sunUv = [0.5 + 0.5 * sv[0] / sv[2] / cam.tanX, 0.5 + 0.5 * sv[1] / sv[2] / cam.tanY];
  const strength = 1 - smooth(0.6, 1.3, Math.max(Math.abs(sunUv[0] - 0.5), Math.abs(sunUv[1] - 0.5)));
  if (strength <= 0.001) return null;
  const rw = Math.max(1, Math.ceil(scene.w / 4)), rh = Math.max(1, Math.ceil(scene.h / 4)), A = tex(rw, rh), q = [0, 0, 0, 0];
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
    const u = (x + 0.5) / rw, v = (y + 0.5) / rh, nx = u * 2 - 1, ny = v * 2 - 1;
    const d = [0, 1, 2].map((i) => cam.fwd[i] + nx * cam.tanX * cam.right[i] + ny * cam.tanY * cam.up[i]), l = Math.hypot(...d);
    const c = Math.max(dot(d, sunDir) / l, 0), glow = Math.pow(c, 600) * 3 + Math.pow(c, 60) * 0.4 + Math.pow(c, 8) * 0.04;
    const T = sample(scene, u, v, q)[3], o = (y * rw + x) * 4;
    A.d[o] = A.d[o + 1] = A.d[o + 2] = glow * T; A.d[o + 3] = 1;
  }
  const blur = (s, stepScale, decay) => {
    const B = tex(rw, rh);
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
      const u = (x + 0.5) / rw, v = (y + 0.5) / rh, du = (sunUv[0] - u) * stepScale, dv = (sunUv[1] - v) * stepScale, o = (y * rw + x) * 4;
      let w = 1, ws = 0, pu = u, pv = v;
      for (let i = 0; i < 24; i++) { sample(s, pu, pv, q); for (let k = 0; k < 3; k++) B.d[o + k] += q[k] * w; ws += w; w *= decay; pu += du; pv += dv; }
      for (let k = 0; k < 3; k++) B.d[o + k] /= ws;
      B.d[o + 3] = 1;
    }
    return B;
  };
  return { rays: blur(blur(A, 1 / 24 / 24 * 0.95, 1.0), 1 / 24 * 0.95, 0.93), strength };
}

// final.wgsl's ACES and filmic curve
const mat = (m, c) => [0, 1, 2].map((r) => m[r] * c[0] + m[3 + r] * c[1] + m[6 + r] * c[2]);      // (WGSL's column order)
const ACES_IN = [0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777];
const ACES_OUT = [1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602];
const rrt = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
const aces = (c) => mat(ACES_OUT, mat(ACES_IN, c).map(rrt)).map(sat);
function filmic(c) {
  const l = Math.max(luma(...c), 1e-6), a = aces(c), lt = luma(...aces([l, l, l]));
  let hp = c.map((v) => v * lt / l);
  const mx = Math.max(...hp);
  if (mx > 1) hp = hp.map((v) => lt + (v - lt) * (1 - lt) / Math.max(mx - lt, 1e-4));
  const k = 0.05 + (0.6 - 0.05) * smooth(0.7, 1, lt), t = sat(lt * 1.4), lo = [0.95, 0.96, 1.07], hi = [1.05, 0.99, 0.9];
  return hp.map((v, i) => sat((v + (a[i] - v) * k) * (lo[i] + (hi[i] - lo[i]) * t)));
}
const toSrgb = (v) => (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const fract = (v) => v - Math.floor(v);
const ign = (x, y) => fract(52.9829189 * fract(x * 0.06711056 + y * 0.00583715));

// The picture of a frame. scene: a texture of linear light, alpha the share of sky that shows (the sun's rays' mask), rows
// from the bottom; o: { cam: { right, up, fwd, tanX, tanY }, sunDir, sunCol (the sun's colour at the camera), time (the
// grain's), exposure (in place of the meter's) } -> { pixels (rgba8, rows from the top), exposure, asked, mean, high (the meter's: ln of where the brightest tenth starts) }
export function piecePost(scene, o) {
  const { w, h } = scene, levels = [];
  let s = scene;
  for (let i = 0; i < 7; i++) { s = down(s); levels.push(s); }
  let m = 0;
  while (m < levels.length - 1 && levels[m].w > 90) m++;
  const metered = meter(levels[m]);
  for (let i = levels.length - 1; i > 0; i--) up(levels[i], levels[i - 1]);
  const exposure = o.exposure ?? metered.exposure, mean = o.mean ?? metered.mean;
  const R = o.cam ? sunRays(scene, o.cam, o.sunDir) : null, rayCol = R ? o.sunCol.map((c) => c * RAYS_K * R.strength) : [0, 0, 0];
  const px = new Uint8Array(w * h * 4), q = [0, 0, 0, 0], bl = [0, 0, 0, 0], ry = [0, 0, 0, 0], g = fract((o.time ?? 0) * 7.31);
  for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) {
    const fx = x + 0.5, fy = h - (r + 0.5), u = fx / w, v = fy / h;
    sample(scene, u, v, q);
    sample(levels[0], u, v, bl);
    if (R) sample(R.rays, u, v, ry);
    let c = [0, 1, 2].map((k) => (Number.isFinite(q[k]) ? q[k] : 0) * (1 - BLOOM_MIX) + bl[k] * BLOOM_MIX / BLOOM_NORM + (R ? ry[k] * rayCol[k] : 0) + mean[k] * VEIL);
    c = filmic(c.map((k) => k * exposure));
    const qx = (u - 0.5) * w / h, qy = v - 0.5, vig = 1 + (0.74 - 1) * smooth(0.35, 1.25, Math.hypot(qx, qy));
    const n = ign(fx + g * 113, fy + g * 71) - 0.5, p = (r * w + x) * 4;
    for (let k = 0; k < 3; k++) px[p + k] = Math.round(sat(toSrgb(c[k] * vig) + n * (1.5 / 255)) * 255);
    px[p + 3] = 255;
  }
  return { pixels: px, exposure, asked: metered.asked, mean: metered.mean, high: metered.high };
}
