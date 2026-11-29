// The cheap light's numbers (scene.mjs: CHEAP) searched for the frame nearest a picture of the same view: Disney's picture of
// its cloud, or a path-traced frame developed (the reference a cheap light should be fitted to). Coordinate by coordinate,
// each number stepped while the score falls. The score: the frame's mean absolute difference from the picture in sRGB
// levels, plus how far the luma's gradient inside the cloud is from the picture's at two scales (by the difference alone a
// fit leaves the small billows half again as crisp, or the whole cloud flat).
// Used by render.mjs (march --fit).

const LIMITS = { lightKept: [0.02, 0.8], depthKept: [0.1, 0.95], blur: [0, 4], gKept: [0.2, 0.9], knee: [0.4, 0.98], k: [0.005, 1], strength: [0.05, 20],
  gamma: [1.5, 2.4], fill: [0, 1], cone: [0.15, 1.3] };      // (the gamma held to a sane range: left free, a fit ran to a display curve of 1.2)
const OF_LIGHT = ['strength', 'k', 'cone', 'lightKept', 'depthKept', 'blur', 'gKept'];
const ORDER = ['exposure', 'gamma', 'strength', 'k', 'cone', 'lightKept', 'depthKept', 'blur', 'skyGain', 'gndGain', 'fill', 'gKept', 'knee'];
const GRADIENTS = 6;      // the gradients' weight in the score
const FRAMES = 4;         // samples a trial frame

// frame(P, frames) -> rgba8 pixels; P: a CHEAP set; picture: decoded, a whole multiple of w x h -> the fitted set's changed numbers
export async function fitCheap(frame, P0, picture, w, h) {
  const k = picture.width / w, ch = picture.data.length / (picture.width * picture.height);
  if (!Number.isInteger(k) || picture.height / h !== k) throw new Error('the picture must be a whole multiple of the frame\'s size');
  const ref = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    let s = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += picture.data[((y * k + j) * picture.width + x * k + i) * ch + c];
    ref[(y * w + x) * 3 + c] = s / (k * k);
  }
  const lumaOf = (a, n) => { const L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = 0.2126 * a[i * n] + 0.7152 * a[i * n + 1] + 0.0722 * a[i * n + 2]; return L; };
  // the cloud in the picture (where it is not blue sky), and its inside, well away from the outline
  const inside = new Uint8Array(w * h);
  const cloud = (i) => ref[i * 3 + 2] - ref[i * 3] < 70;
  for (let y = 12; y < h - 12; y++) for (let x = 12; x < w - 12; x++) { const i = y * w + x; inside[i] = cloud(i) && cloud(i - 10) && cloud(i + 10) && cloud(i - 10 * w) && cloud(i + 10 * w) ? 1 : 0; }
  const box = (L, r) => {
    const half = r >> 1, T = new Float32Array(w * h), O = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += L[y * w + x]; if (x >= r) s -= L[y * w + x - r]; T[y * w + Math.max(x - half, 0)] = s / Math.min(x + 1, r); } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = 0; y < h; y++) { s += T[y * w + x]; if (y >= r) s -= T[(y - r) * w + x]; O[Math.max(y - half, 0) * w + x] = s / Math.min(y + 1, r); } }
    return O;
  };
  const gradients = (L) => [3, 9].map((r) => {
    const B = box(L, r);
    let s = 0, n = 0;
    for (let y = 12; y < h - 12; y += 2) for (let x = 12; x < w - 12; x += 2) { const i = y * w + x; if (!inside[i]) continue; s += Math.hypot(B[i + r] - B[i - r], B[i + r * w] - B[i - r * w]); n++; }
    return s / Math.max(n, 1);
  });
  const refGradients = gradients(lumaOf(ref, 3));
  const score = (px) => {
    let s = 0;
    for (let i = 0; i < w * h; i++) s += Math.abs(px[i * 4] - ref[i * 3]) + Math.abs(px[i * 4 + 1] - ref[i * 3 + 1]) + Math.abs(px[i * 4 + 2] - ref[i * 3 + 2]);
    const g = gradients(lumaOf(px, 4));
    return s / (w * h * 3) + GRADIENTS * (Math.abs(Math.log(g[0] / refGradients[0])) + Math.abs(Math.log(g[1] / refGradients[1])));
  };
  const P = { ...P0, light: { ...P0.light } };
  if (P.fill <= 0) P.fill = 0.01;
  const get = (key) => (OF_LIGHT.includes(key) ? P.light[key] : P[key]);
  const withValue = (key, v) => (OF_LIGHT.includes(key) ? { ...P, light: { ...P.light, [key]: v } } : { ...P, [key]: v });
  let best = score(await frame(P, FRAMES));
  console.log('  fit: starts at', best.toFixed(2));
  for (const step of [1.35, 1.15, 1.06]) {
    for (const key of ORDER) for (const dir of [1, -1]) for (;;) {
      let v = key === 'blur' ? get(key) + dir * (step - 1) * 0.8 : dir > 0 ? get(key) * step : get(key) / step;
      if (LIMITS[key]) v = Math.max(LIMITS[key][0], Math.min(LIMITS[key][1], v));
      if (v === get(key)) break;
      const Q = withValue(key, v), s = score(await frame(Q, FRAMES));
      if (s < best - 0.01) { best = s; Object.assign(P, Q); } else break;
    }
    console.log(`  fit: steps of ${step}: ${best.toFixed(2)}`);
  }
  const { exposure, gamma, knee, skyGain, gndGain, fill, light } = P;
  return { exposure, gamma, knee, skyGain, gndGain, fill, light };
}
