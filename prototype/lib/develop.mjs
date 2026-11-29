// A path-traced frame developed: the tracer's twelve numbers a pixel (page/shaders/chunks/paths.wgsl: the sun's light, the
// paths out to the sky and to the ground, the paths that met cloud, the paths out by band of elevation) brought to a picture
// in linear light (the sun's colour, each band's, and the sky behind where the cloud lets it through: scene.mjs's SKY), then
// a tone curve (a power, and a soft shoulder), then sRGB, rounded to levels after a dither of half a level either way.
// Disney's picture is so made: its EXR is the PNG's linear light (sRGB of one is the other, level for level), but already
// tone-mapped (it tops out at 0.97, and against the path tracer's light its highlights are pressed together); and its flat
// sky has the grain such a dither leaves (0.4 levels a channel; rounding alone leaves 0.15 and bands). Nothing is traced again for another light, which is
// how the light is fitted to a reference picture (fitLight).
// Used by render.mjs (a picture beside every sum) and tools/develop.mjs (again, another way).

import { SKY } from '../scene.mjs';

export const srgb = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
export const linear = (level) => { const v = level / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
// a level on the screen, dithered by a hash of the pixel and channel (i) so that a frame develops the same every time
const dither = (i) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296 - 0.5; };
const level = (v, i) => Math.max(0, Math.min(255, Math.round(srgb(Math.max(v, 0)) + dither(i))));
// the tone curve, light -> the picture's linear light, and back: a power (L.gamma), then from L.knee on a shoulder that
// levels off toward L.white
export function tone(v, L) {
  const x = Math.pow(Math.max(v, 0), L.gamma), k = L.knee, r = L.white - k;
  return x <= k ? x : k + r * (1 - Math.exp(-(x - k) / r));
}
export function untone(y, L) {
  const k = L.knee, r = L.white - k, x = y <= k ? y : k - r * Math.log(Math.max(1 - (y - k) / r, 1e-6));
  return Math.pow(Math.max(x, 0), 1 / L.gamma);
}
const BANDS = 8, FIRST_BAND = 4;     // the bands' numbers in a pixel's twelve

// the sky's linear colour along a ray of elevation e (degrees): SKY's stops, straight between them, the ends held
export function skyAt(e) {
  const s = SKY.stops;
  if (e <= s[0][0]) return s[0].slice(1);
  for (let i = 1; i < s.length; i++) if (e <= s[i][0]) { const t = (e - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return [1, 2, 3].map((c) => s[i - 1][c] + (s[i][c] - s[i - 1][c]) * t); }
  return s[s.length - 1].slice(1);
}
// the sky behind each pixel of a frame (frame.view: cam, look, up, fovx) -> Float32Array, three numbers a pixel
export function skyBehind(frame) {
  const { w, h } = frame, v = frame.view;
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const F = nrm(v.look.map((q, i) => q - v.cam[i])), R = nrm(crs(F, v.up ?? [0, 1, 0])), U = crs(R, F), th = Math.tan(v.fovx * Math.PI / 360);
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = ((x + 0.5) / w * 2 - 1) * th, ny = ((y + 0.5) / h * 2 - 1) * th * h / w;
    const d = nrm([0, 1, 2].map((i) => F[i] + R[i] * nx - U[i] * ny));
    out.set(skyAt(Math.asin(d[1]) * 180 / Math.PI), (y * w + x) * 3);
  }
  return out;
}
// The sums through a Gaussian pixel filter of sigma pixels (n numbers a pixel): a renderer's pixel filter shares a sample
// among neighbours, the tracer counts it for the one pixel it fell in. 0.5 gives Disney's frame the softness of its picture.
// shift [dx, dy]: the filter centred that far from each pixel, so that the picture's pixel x shows the frame at x + dx (a
// camera moved by a part of a pixel, without tracing again).
export function pixelFilter(sum, w, h, n, sigma, shift = [0, 0]) {
  if (!(sigma > 0)) return sum;
  const pass = (src, dx, dy, d) => {
    const r = Math.ceil(3 * sigma + Math.abs(d)), k = [];
    let ks = 0;
    for (let i = -r; i <= r; i++) { const g = Math.exp(-(i - d) * (i - d) / (2 * sigma * sigma)); k.push(g); ks += g; }
    const dst = new Float32Array(src.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < n; c++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[(Math.max(0, Math.min(h - 1, y + i * dy)) * w + Math.max(0, Math.min(w - 1, x + i * dx))) * n + c] * k[i + r];
      dst[(y * w + x) * n + c] = s / ks;
    }
    return dst;
  };
  return pass(pass(sum, 1, 0, shift[0]), 0, 1, shift[1]);
}
// a pixel's light, channel c, before the tone curve: s its sums over the samples (n numbers from o), cover its share that
// met cloud, sky the light of the sky behind (the picture's sky brought back through the tone curve)
const light = (s, o, cover, sky, c, L) => {
  let v = s[o] * L.sun[c] + (1 - cover) * sky;
  for (let b = 0; b < BANDS; b++) v += s[o + FIRST_BAND + b] * L.bands[b][c];
  return v;
};
// sum: Float32Array, frame.channels (12) numbers a pixel, rows from the top; frame: { w, h, channels, samples, view };
// L: as scene.mjs's LIGHT -> rgba8
export function develop(sum, frame, L) {
  const { w, h, samples } = frame, n = frame.channels;
  if (n !== 12) throw new Error('a frame of the tracer before its bands of elevation: trace it again');
  const s = pixelFilter(sum, w, h, n, L.filter, L.shift), sky = skyBehind(frame).map((v) => untone(v, L)), px = new Uint8Array(w * h * 4), m = new Float32Array(n);
  for (let p = 0; p < w * h; p++) {
    for (let k = 0; k < n; k++) m[k] = s[p * n + k] / samples;
    const cover = Math.min(m[3], 1);
    for (let c = 0; c < 3; c++) px[p * 4 + c] = level(tone(light(m, 0, cover, sky[p * 3 + c], c, L), L), p * 3 + c);
    px[p * 4 + 3] = 255;
  }
  return px;
}
// The light nearest a reference picture of the same frame (rgb or rgba levels, the frame's size): the sun's colour and each
// band's by least squares under the tone curve as it stands (each pixel weighed by how many levels a step of light is there,
// so the fit is near one of levels; no colour below nothing), then those and the tone curve coordinate by coordinate on the
// mean absolute difference in levels, three times over; on both frames binned 3 x 3 (the sum's grain would pull a fit of
// single pixels). groups: for each band, which colour it takes (bands of one group share one). -> { light, difference }
export function fitLight(sum, frame, reference, L, groups = [0, 1, 2, 3, 4, 5, 6, 7]) {
  const { w, h, samples } = frame, n = frame.channels, ch = reference.length / (w * h), sky = skyBehind(frame);
  const B = 3, bw = Math.floor(w / B), bh = Math.floor(h / B), N = bw * bh;
  const bins = new Float32Array(N * n), ref = new Float32Array(N * 3), back = new Float32Array(N * 3);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const o = y * bw + x;
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
      const p = (y * B + j) * w + x * B + i;
      for (let k = 0; k < n; k++) bins[o * n + k] += sum[p * n + k] / (B * B * samples);
      for (let c = 0; c < 3; c++) { ref[o * 3 + c] += reference[p * ch + c] / (B * B); back[o * 3 + c] += sky[p * 3 + c] / (B * B); }
    }
  }
  const used = [];
  for (let o = 0; o < N; o++) if (bins[o * n + 3] > 0.02) used.push(o);
  const T = { ...L, sun: [...L.sun], bands: L.bands.map((b) => [...b]) };
  const m = new Float32Array(n);
  const score = (t) => {
    let s = 0;
    for (const o of used) {
      for (let k = 0; k < n; k++) m[k] = bins[o * n + k];
      const cover = Math.min(m[3], 1);
      for (let c = 0; c < 3; c++) s += Math.abs(srgb(tone(light(m, 0, cover, untone(back[o * 3 + c], t), c, t), t)) - ref[o * 3 + c]);
    }
    return s / (used.length * 3);
  };
  const G = Math.max(...groups) + 1, first = (g) => groups.indexOf(g);
  const keys = [['gamma'], ['knee'], ['white'], ...[0, 1, 2].map((c) => ['sun', c]), ...Array.from({ length: G * 3 }, (_, i) => ['bands', Math.floor(i / 3), i % 3])];
  const get = (t, k) => (k[0] === 'bands' ? t.bands[first(k[1])][k[2]] : k.length > 1 ? t[k[0]][k[1]] : t[k[0]]);
  const set = (t, k, v) => { if (k[0] === 'bands') groups.forEach((g, b) => { if (g === k[1]) t.bands[b][k[2]] = v; }); else if (k.length > 1) t[k[0]][k[1]] = v; else t[k[0]] = v; };
  // what the least squares weigh: the sun, and each group's bands summed
  const term = (o, a) => { if (a === 0) return bins[o * n]; let v = 0; groups.forEach((g, b) => { if (g === a - 1) v += bins[o * n + FIRST_BAND + b]; }); return v; };
  const K = 1 + G;
  let best = Infinity;
  for (let outer = 0; outer < 3; outer++) {
    // least squares, a channel at a time: the sun and the bands, the picture brought back through the tone curve
    for (let c = 0; c < 3; c++) {
      const A = Array.from({ length: K }, () => new Float64Array(K + 1));
      for (const o of used) {
        const cover = Math.min(bins[o * n + 3], 1), target = untone(linear(ref[o * 3 + c]), T) - (1 - cover) * untone(back[o * 3 + c], T);
        const wgt = Math.pow(Math.max(linear(ref[o * 3 + c]), 0.01), -7 / 6);     // (sRGB's slope, squared)
        const xs = Array.from({ length: K }, (_, a) => term(o, a));
        for (let a = 0; a < K; a++) { A[a][K] += wgt * xs[a] * target; for (let b = 0; b < K; b++) A[a][b] += wgt * xs[a] * xs[b]; }
      }
      for (let i = 0; i < K; i++) {
        let p = i; for (let r = i + 1; r < K; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
        [A[i], A[p]] = [A[p], A[i]];
        for (let r = i + 1; r < K; r++) { const f = A[r][i] / A[i][i]; for (let j = i; j <= K; j++) A[r][j] -= f * A[i][j]; }
      }
      const x = new Float64Array(K);
      for (let i = K - 1; i >= 0; i--) { let t = A[i][K]; for (let j = i + 1; j < K; j++) t -= A[i][j] * x[j]; x[i] = t / A[i][i]; }
      T.sun[c] = Math.max(x[0], 0);
      for (let b = 0; b < BANDS; b++) T.bands[b][c] = Math.max(x[1 + groups[b]], 0);
    }
    // then on the levels themselves
    best = score(T);
    for (let round = 0; round < 3; round++) for (const step of [0.03, 0.008]) for (const k of keys) for (const dir of [1, -1]) for (;;) {
      const was = get(T, k);
      let v = was + dir * step * Math.max(Math.abs(was), 0.05);
      if (k[0] === 'gamma') v = Math.max(0.5, Math.min(2, v));
      else if (k[0] === 'knee') v = Math.max(0.2, Math.min(0.98, v, T.white - 0.02));
      else if (k[0] === 'white') v = Math.max(v, T.knee + 0.02);
      else v = Math.max(v, 0);
      if (v === was) break;
      set(T, k, v);
      const s = score(T);
      if (s < best - 1e-4) best = s; else { set(T, k, was); break; }
    }
  }
  return { light: T, difference: best };
}
