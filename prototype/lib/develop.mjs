// A path-traced frame developed: the tracer's four numbers a pixel (the sun's light, the paths out to the sky, out to the
// ground, the paths that met cloud: page/shaders/chunks/paths.wgsl) brought to a picture by the lights' colours, an exposure
// and a display curve (scene.mjs: LIGHT), with the sky behind where no cloud was met. Nothing is traced again for another
// light or display, which is how those are fitted to a reference picture (fitLight).
// Used by render.mjs (a picture beside every sum) and tools/develop.mjs (again, another way).

import { SKY_STOPS, SKY_SPAN } from '../scene.mjs';

// the sky's level (sRGB, channel c) a share v down Disney's picture
export function skyLevel(v, c) {
  let r = SKY_STOPS[0][c];
  for (let i = 0; i < 5; i++) { const a = SKY_STOPS[i], b = SKY_STOPS[i + 1]; if (v >= a[3]) r = a[c] + (b[c] - a[c]) * Math.max(0, Math.min(1, (v - a[3]) / Math.max(b[3] - a[3], 1e-4))); }
  return r;
}
// Where in that sky a pixel looks. frame.skyBy 'rows': down the frame as down the picture (Disney's own camera);
// 'height': by the ray's height above the horizon (any other camera: frame.view has cam, look, fovx).
export function skyShare(frame) {
  const { w, h } = frame;
  if (frame.skyBy === 'rows') return (x, y) => y / h;
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const F = nrm(frame.view.look.map((v, i) => v - frame.view.cam[i])), R = nrm(crs(F, [0, 1, 0])), U = crs(R, F), th = Math.tan(frame.view.fovx * Math.PI / 360);
  return (x, y) => {
    const nx = ((x + 0.5) / w * 2 - 1) * th, ny = ((y + 0.5) / h * 2 - 1) * th * h / w;
    const ry = F[1] + R[1] * nx - U[1] * ny, rl = Math.hypot(F[0] + R[0] * nx - U[0] * ny, ry, F[2] + R[2] * nx - U[2] * ny);
    return Math.max(0, Math.min(1, (SKY_SPAN.top - Math.asin(ry / rl) * 180 / Math.PI) / SKY_SPAN.degrees));
  };
}
// one channel's level on the screen
function level(sunLight, toSky, toGround, cover, skyLvl, c, L) {
  let v = (sunLight * L.sun[c] + toSky * L.sky[c] + toGround * L.ground[c]) * L.exposure + (1 - cover) * Math.pow(skyLvl / 255, L.gamma);
  if (v > L.knee) v = L.knee + (1 - L.knee) * (1 - Math.exp(-(v - L.knee) / (1 - L.knee)));
  return 255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / L.gamma);
}
// The sums through a Gaussian pixel filter of sigma pixels: a renderer's pixel filter shares a sample among neighbours, the
// tracer counts it for the one pixel it fell in. 0.5 gives Disney's frame the softness of Disney's picture.
export function pixelFilter(sum, w, h, sigma) {
  if (!(sigma > 0)) return sum;
  const r = Math.ceil(3 * sigma), k = [];
  let ks = 0;
  for (let i = -r; i <= r; i++) { const g = Math.exp(-i * i / (2 * sigma * sigma)); k.push(g); ks += g; }
  const pass = (src, dx, dy) => {
    const dst = new Float32Array(src.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[(Math.max(0, Math.min(h - 1, y + i * dy)) * w + Math.max(0, Math.min(w - 1, x + i * dx))) * 4 + c] * k[i + r];
      dst[(y * w + x) * 4 + c] = s / ks;
    }
    return dst;
  };
  return pass(pass(sum, 1, 0), 0, 1);
}
// sum: Float32Array, four numbers a pixel, rows from the top; frame: { w, h, samples, skyBy, view }; L: as scene.mjs's LIGHT
// -> rgba8
export function develop(sum, frame, L) {
  const { w, h, samples } = frame, share = skyShare(frame), s = pixelFilter(sum, w, h, L.filter);
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, cover = Math.min(s[i + 3] / samples, 1), v = share(x, y);
    for (let c = 0; c < 3; c++) px[i + c] = Math.round(level(s[i] / samples, s[i + 1] / samples, s[i + 2] / samples, cover, skyLevel(v, c), c, L));
    px[i + 3] = 255;
  }
  return px;
}
// The light and display nearest a reference picture of the same frame (rgb or rgba levels, the frame's size), from L: the
// exposure, the gamma, the knee and each light's red, green and blue, coordinate by coordinate, on the mean absolute
// difference of both frames binned 3 x 3 (the sum's grain would pull a fit of single pixels). -> { light, difference }
export function fitLight(sum, frame, reference, L) {
  const { w, h, samples } = frame, ch = reference.length / (w * h), share = skyShare(frame);
  const B = 3, bw = Math.floor(w / B), bh = Math.floor(h / B);
  const bins = new Float32Array(bw * bh * 4), ref = new Float32Array(bw * bh * 3), sky = new Float32Array(bw * bh * 3);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const o = y * bw + x;
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
      const p = (y * B + j) * w + x * B + i;
      for (let c = 0; c < 4; c++) bins[o * 4 + c] += sum[p * 4 + c] / (B * B * samples);
      for (let c = 0; c < 3; c++) ref[o * 3 + c] += reference[p * ch + c] / (B * B);
    }
    for (let c = 0; c < 3; c++) sky[o * 3 + c] = skyLevel(share(x * B + 1, y * B + 1), c);
  }
  const score = (T) => {
    let s = 0;
    for (let o = 0; o < bw * bh; o++) for (let c = 0; c < 3; c++) s += Math.abs(level(bins[o * 4], bins[o * 4 + 1], bins[o * 4 + 2], Math.min(bins[o * 4 + 3], 1), sky[o * 3 + c], c, T) - ref[o * 3 + c]);
    return s / (bw * bh * 3);
  };
  const T = { ...L, sun: [...L.sun], sky: [...L.sky], ground: [...L.ground] };
  const keys = [['exposure'], ['gamma'], ['knee'], ...['sun', 'sky', 'ground'].flatMap((k) => [[k, 0], [k, 1], [k, 2]])];
  const get = (t, k) => (k.length > 1 ? t[k[0]][k[1]] : t[k[0]]), set = (t, k, v) => { if (k.length > 1) t[k[0]][k[1]] = v; else t[k[0]] = v; };
  let best = score(T);
  for (let round = 0; round < 6; round++) for (const step of [1.25, 1.1, 1.04, 1.015]) for (const k of keys) for (const dir of [1, -1]) for (;;) {
    let v = dir > 0 ? get(T, k) * step : get(T, k) / step;
    if (k[0] === 'gamma') v = Math.max(1.2, Math.min(3.2, v));
    if (k[0] === 'knee') v = Math.max(0.3, Math.min(0.98, v));
    const was = get(T, k);
    if (v === was) break;
    set(T, k, v);
    const s = score(T);
    if (s < best - 0.001) best = s; else { set(T, k, was); break; }
  }
  return { light: T, difference: best };
}
