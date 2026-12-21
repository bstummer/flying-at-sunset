// The engine's light against the path tracer's, like for like (README.md, step 4c): one of the piece's frames (engine/capture.mjs)
// and the tracer's frame of the same tower and sea from the same camera (render.mjs paths --light piece --blobs ... --sea ...
// --views engine --camera ...), both developed by the piece's post at the piece's exposure, side by side, and their light
// compared where the tracer met the tower and where it met the sea.
//   node prototype/tools/like.mjs <out/engine/view.json> <tracer frame.f32> [--sky out/engine/view-sky.json] [--out file.png]
// (--sky: the same view with ?dbg=7, engine/capture.mjs --query dbg=7: the tower's light parted into the sun's and the sky's;
// --parts-of sea: the sea's.)
//   node prototype/tools/like.mjs <tracer frame A.f32> <tracer frame B.f32> [--exposure x] [--out file.png]
// (Two tracer frames from one camera, as the flat deck and the world's sea in step 4b: A takes the engine's place, the classes
// are those both frames share, and they are developed at --exposure, else at B's meter's.)
// The engine's frame is brought to the tracer's size (a box of pixels each). The pixels are the tracer's classes: the tower (all
// its paths met cloud first, none the sea), the sea (all met the sea first). Shapes differ in their detail (the bench's skin,
// the engine's billows), so the light is compared as distributions over a class, not pixel by pixel: the luminance at the
// 10th to 90th percentile of the tower in each, the colour of its brightest and darkest fifths, and by height (bands of
// 1.5 km); the texture, how much the light varies at the billows' scale in each (the port's e.3: the engine's shade had
// twice the tracer's); and as a map of the ratio over blocks of 8 x 8 pixels (red: the engine brighter, blue: darker).
// Prints the table and writes the sheet (the engine, the tracer, the map) and <out>.json.

import { readFileSync, writeFileSync } from 'node:fs';
import { encodePng } from '../../tools/png.js';
import { tile } from '../../tools/image.js';
import { SUN_DIR } from '../../src/constants.js';
import { sunColorAt } from '../../src/render/sun.js';
import { pieceLight, pieceScene } from '../lib/piece.mjs';
import { piecePost } from '../lib/piece-post.mjs';

const [enginePath, sumPath, ...args] = process.argv.slice(2);
if (!enginePath || !sumPath) throw new Error('usage: node prototype/tools/like.mjs <out/engine/view.json> <tracer frame.f32> [--out file.png]');
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const outPath = opt('out', sumPath.replace(/\.f32$/, '-like.png'));
const traced = (path) => {
  const frame = JSON.parse(readFileSync(path.replace(/\.f32$/, '.json'), 'utf8')), raw = readFileSync(path);
  return { frame, sum: new Float32Array(raw.buffer, raw.byteOffset, frame.w * frame.h * frame.channels) };
};
const { frame, sum } = traced(sumPath);
const { w, h, samples } = frame, n = frame.channels;
const { skyAt } = await pieceLight();
const tr = pieceScene(sum, frame, skyAt);
// A: the engine's frame at the tracer's size (rows from the bottom, as T.scene), or another tracer frame
let E, eng, other = null;
if (enginePath.endsWith('.f32')) {
  other = traced(enginePath);
  if (other.frame.w !== w || other.frame.h !== h) throw new Error('the two frames are not of one size');
  eng = pieceScene(other.sum, other.frame, skyAt);
  E = { view: enginePath, cam: { pos: tr.cam.pos, right: tr.cam.right, up: tr.cam.up, fwd: tr.cam.fwd, fov: 2 * Math.atan(tr.cam.tanY) } };
  E.expo = { exposure: opt('exposure', null) == null ? piecePost(tr, { sunDir: SUN_DIR }).exposure : +opt('exposure') };
} else {
  E = JSON.parse(readFileSync(enginePath, 'utf8'));
  const eraw = readFileSync(enginePath.replace(/\.json$/, '.f32')), ed = new Float32Array(eraw.buffer, eraw.byteOffset, E.w * E.h * 4);
  if (E.w % w || E.w / w !== E.h / h) throw new Error(`the engine's ${E.w} x ${E.h} is not a whole multiple of the tracer's ${w} x ${h}`);
  const f = E.w / w;
  eng = { w, h, d: new Float32Array(w * h * 4) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) {
    let s = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) s += ed[((y * f + j) * E.w + x * f + i) * 4 + k];
    eng.d[(y * w + x) * 4 + k] = s / (f * f);
  }
}
// both through the piece's post at one exposure, with A's camera
const c = E.cam, tanY = Math.tan(c.fov / 2), cam = { right: c.right, up: c.up, fwd: c.fwd, tanX: tanY * w / h, tanY };
const post = (scene) => piecePost(scene, { cam, sunDir: SUN_DIR, sunCol: sunColorAt(c.pos[1]), time: 0, exposure: E.expo.exposure }).pixels;
const pe = post(eng), pt = post(tr);

// the tracer's classes, rows from the top (the sums'), and where each tower pixel's first collision lay
const luma = (d, o) => 0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2];
const v = frame.view, nrm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
const fwd = nrm(v.look.map((q, i) => q - v.cam[i])), rgt = nrm([fwd[1] * v.up[2] - fwd[2] * v.up[1], fwd[2] * v.up[0] - fwd[0] * v.up[2], fwd[0] * v.up[1] - fwd[1] * v.up[0]]);
const upv = [rgt[1] * fwd[2] - rgt[2] * fwd[1], rgt[2] * fwd[0] - rgt[0] * fwd[2], rgt[0] * fwd[1] - rgt[1] * fwd[0]], tx = Math.tan(v.fovx * Math.PI / 360), ty = tx * h / w;
const cls = new Uint8Array(w * h), height = new Float32Array(w * h), dirs = new Array(w * h), dists = new Float32Array(w * h);      // 1 tower, 2 sea, 3 sky
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const p = y * w + x, met = sum[p * n + 3] / samples, sea = met > 0 ? sum[p * n + 11] / sum[p * n + 3] : 0;
  if (met > 0.97 && sea < 0.03) cls[p] = 1; else if (met > 0.97 && sea > 0.97) cls[p] = 2; else if (met < 0.01) cls[p] = 3;
  if (other) {      // (two tracer frames: only where both met the same)
    const s2 = other.sum, met2 = s2[p * n + 3] / samples, sea2 = met2 > 0 ? s2[p * n + 11] / s2[p * n + 3] : 0;
    if ((met2 > 0.97 && sea2 < 0.03 ? 1 : met2 > 0.97 && sea2 > 0.97 ? 2 : 0) !== cls[p]) cls[p] = 0;
  }
  const dist = met > 0 ? sum[p * n + 7] / sum[p * n + 3] * 1000 : 0, nx = ((x + 0.5) / w * 2 - 1) * tx, ny = ((y + 0.5) / h * 2 - 1) * ty;
  const d = nrm([0, 1, 2].map((i) => fwd[i] + rgt[i] * nx - upv[i] * ny));
  height[p] = v.cam[1] + d[1] * dist;
  dirs[p] = d; dists[p] = dist;
}
const at = (p) => ((h - 1 - Math.floor(p / w)) * w + p % w) * 4;     // a top-first pixel in the scenes (bottom-first)
const stats = {};
for (const [name, k] of [['tower', 1], ['sea', 2], ['sky', 3]]) {
  const px = [];
  for (let p = 0; p < w * h; p++) if (cls[p] === k) px.push(p);
  if (!px.length) continue;
  const le = px.map((p) => luma(eng.d, at(p))).sort((a, b) => a - b), lt = px.map((p) => luma(tr.d, at(p))).sort((a, b) => a - b);
  const q = (a, f) => a[Math.floor(f * (a.length - 1))];
  const pct = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => ({ f, engine: q(le, f), tracer: q(lt, f) }));
  // the colour (r/g, b/g) of each one's brightest and darkest fifth (each by its own ranking)
  const tint = (d) => {
    const ranked = px.map((p) => [luma(d, at(p)), p]).sort((a, b) => a[0] - b[0]), m = Math.floor(ranked.length / 5);
    const mean = (part) => { const s = [0, 0, 0]; for (const [, p] of part) for (let i = 0; i < 3; i++) s[i] += d[at(p) + i]; return s.map((x) => x / part.length); };
    const lo = mean(ranked.slice(0, m)), hi = mean(ranked.slice(-m));
    return { dark: lo, bright: hi };
  };
  const bands = [];
  if (k === 1) for (let b0 = 1500; b0 < 13500; b0 += 1500) {
    const inBand = px.filter((p) => height[p] >= b0 && height[p] < b0 + 1500);
    if (inBand.length < 50) continue;
    const m = (d) => { const s = [0, 0, 0]; for (const p of inBand) for (let i = 0; i < 3; i++) s[i] += d[at(p) + i]; return s.map((x) => x / inBand.length); };
    bands.push({ from: b0, pixels: inBand.length, engine: m(eng.d), tracer: m(tr.d) });
  }
  stats[name] = { pixels: px.length, percentiles: pct, engine: tint(eng.d), tracer: tint(tr.d), bands };
}
// --sky out/engine/<view>-sky.json (the same view with ?dbg=7: the clouds lit by the sky alone): the tower's light parted into
// the sun's and the sky's, each as it reaches the camera through the air. The engine's: its frame less that one, and that one
// less the air's own light (the horizon sky's, as much as the air takes); the tracer's: the sun's and the sky's light as
// they leave the first collision, given the film's saturation, times what the air lets through (paths-piece.wgsl's airT,
// at the mean distance of the pixel's first collisions).
let parts = null;
const PN = opt('parts-of', 'tower'), PK = PN === 'sea' ? 2 : 1;
if (opt('sky', '')) {
  const S = JSON.parse(readFileSync(opt('sky', ''), 'utf8')), sraw = readFileSync(opt('sky', '').replace(/\.json$/, '.f32')), sd = new Float32Array(sraw.buffer, sraw.byteOffset, S.w * S.h * 4);
  const f = S.w / w, engSky = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) {
    let s = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) s += sd[((y * f + j) * S.w + x * f + i) * 4 + k];
    engSky[(y * w + x) * 4 + k] = s / (f * f);
  }
  const P = frame.piece, rise = P.mie[2], SAT = P.air[1];
  const layerOD = (t, h0, dy, H) => { const e0 = Math.exp(-h0 / H), k = (dy + t * rise) / H; return Math.abs(k) < 1e-7 ? e0 * t : e0 * (1 - Math.exp(-k * t)) / k; };
  const airT = (t, h0, dy) => [0, 1, 2].map((i) => Math.exp(-(P.air[0] * layerOD(t, h0, dy, P.air[3]) + P.rayS[i] * layerOD(t, h0, dy, P.rayS[3]) + P.mie[0] * layerOD(t, h0, dy, P.mie[1]))));
  const film = (c) => { const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map((q) => l + (q - l) * SAT); };
  const px = [];
  for (let p = 0; p < w * h; p++) if (cls[p] === PK) px.push(p);
  let check = 0;
  const rows = px.map((p) => {
    const d = dirs[p], th = airT(dists[p], v.cam[1], d[1]), lt = 0.2126 * th[0] + 0.7152 * th[1] + 0.0722 * th[2];
    const haze = skyAt(nrm([d[0], Math.max(d[1], 0.004), d[2]])).map((q) => q * (1 - lt));
    const tSun = film([4, 5, 6].map((k) => sum[p * n + k] / samples)).map((q, i) => q * th[i]);
    const tSky = film([8, 9, 10].map((k) => sum[p * n + k] / samples)).map((q, i) => q * th[i]);
    const o = at(p), eAll = [0, 1, 2].map((i) => eng.d[o + i]), eS = [0, 1, 2].map((i) => engSky[o + i]);
    const eSun = eAll.map((q, i) => q - eS[i]), eSky = eS.map((q, i) => q - haze[i]);
    // (the tracer's own sum of its parts against its frame: how near the air's mean distance comes)
    const tAll = [0, 1, 2].map((k) => sum[p * n + k] / samples);
    check += Math.abs(luma([...tSun.map((q, i) => q + tSky[i] + haze[i]), 0], 0) / luma([...tAll, 0], 0) - 1);
    return { p, h: height[p], eSun, eSky, tSun, tSky };
  });
  const L = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], q = (a, f) => a[Math.floor(f * (a.length - 1))];
  const pc = (key) => { const a = rows.map((r) => L(r[key])).sort((x, y) => x - y); return [0.1, 0.5, 0.9].map((f) => q(a, f)); };
  const mean = (sel, key) => { const s = [0, 0, 0]; for (const r of sel) for (let i = 0; i < 3; i++) s[i] += r[key][i]; return s.map((x) => x / Math.max(sel.length, 1)); };
  const bands = [];
  for (let b0 = 1500; b0 < 13500; b0 += 1500) {
    const sel = rows.filter((r) => r.h >= b0 && r.h < b0 + 1500);
    if (sel.length >= 50) bands.push({ from: b0, pixels: sel.length, eSun: mean(sel, 'eSun'), tSun: mean(sel, 'tSun'), eSky: mean(sel, 'eSky'), tSky: mean(sel, 'tSky') });
  }
  parts = { check: check / rows.length, sun: { engine: pc('eSun'), tracer: pc('tSun') }, sky: { engine: pc('eSky'), tracer: pc('tSky') },
    mean: { eSun: mean(rows, 'eSun'), tSun: mean(rows, 'tSun'), eSky: mean(rows, 'eSky'), tSky: mean(rows, 'tSky') }, bands };
  stats.parts = parts;
}
// The texture: how much the light varies at the billows' scale, as the eye sees it (the developed frames' luma, 0-255): the
// RMS of a box of 3 pixels less one of 9 (fine), and of 9 less 25 (coarse), over the class's pixels whose box of 25 is all
// of that class (no outline counts). The tracer's grain (256 samples) adds to its fine band: px, a pixel less its box of 3,
// is mostly grain in the tracer and the finest detail in the engine.
const boxes = (px8) => {
  const L = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) L[p] = 0.2126 * px8[p * 4] + 0.7152 * px8[p * 4 + 1] + 0.0722 * px8[p * 4 + 2];
  const box = (A, r) => {
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) { s += A[y * w + i]; c++; } t[y * w + x] = s / c; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++) { s += t[j * w + x]; c++; } o[y * w + x] = s / c; }
    return o;
  };
  return [L, box(L, 1), box(L, 4), box(L, 12)];
};
const texture = {};
{
  const same = (k) => { const c = new Float32Array(w * h); for (let p = 0; p < w * h; p++) c[p] = cls[p] === k ? 1 : 0; return c; };
  const be = boxes(pe), bt = boxes(pt);
  for (const [name, k] of [['tower', 1], ['sea', 2]]) {
    const s = same(k), sb = (() => { const t = new Float32Array(w * h), o = new Float32Array(w * h), r = 12;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 1; for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) m = Math.min(m, s[y * w + i]); t[y * w + x] = x < r || x >= w - r ? 0 : m; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 1; for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++) m = Math.min(m, t[j * w + x]); o[y * w + x] = y < r || y >= h - r ? 0 : m; }
      return o; })();
    const rms = (B, a, b) => { let q = 0, c = 0; for (let p = 0; p < w * h; p++) if (sb[p] > 0) { const d = B[a][p] - B[b][p]; q += d * d; c++; } return c ? Math.sqrt(q / c) : NaN; };
    let n2 = 0; for (let p = 0; p < w * h; p++) n2 += sb[p] > 0 ? 1 : 0;
    if (n2 >= 200) texture[name] = { pixels: n2, engine: [rms(be, 0, 1), rms(be, 1, 2), rms(be, 2, 3)], tracer: [rms(bt, 0, 1), rms(bt, 1, 2), rms(bt, 2, 3)] };
  }
  stats.texture = texture;
}
// the map: the ratio of the engine's light to the tracer's over blocks of 8 x 8 where the tracer met the tower or the sea
const map = new Uint8Array(w * h * 4), B = 8;
for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) {
  let se = 0, st = 0, cnt = 0;
  for (let y = by; y < Math.min(by + B, h); y++) for (let x = bx; x < Math.min(bx + B, w); x++) { const p = y * w + x; if (cls[p]) { se += luma(eng.d, at(p)); st += luma(tr.d, at(p)); cnt++; } }
  const r = cnt > B * B / 2 ? Math.log2(se / st) : null;   // (the sky's own blocks too: the engine's high cirrus and layers)
  for (let y = by; y < Math.min(by + B, h); y++) for (let x = bx; x < Math.min(bx + B, w); x++) {
    const o = (y * w + x) * 4, g = Math.round(pt[o] * 0.2 + pt[o + 1] * 0.2 + pt[o + 2] * 0.2);
    if (r === null) { map[o] = map[o + 1] = map[o + 2] = g; } else {
      const t = Math.max(-1, Math.min(1, r / 1.5));           // a stop and a half to full colour
      map[o] = Math.round(g + (t > 0 ? t * (255 - g) : 0)); map[o + 1] = Math.round(g * (1 - Math.abs(t))); map[o + 2] = Math.round(g + (t < 0 ? -t * (255 - g) : 0));
    }
    map[o + 3] = 255;
  }
}
writeFileSync(outPath, encodePng(tile([{ width: w, height: h, data: pe }, { width: w, height: h, data: pt }, { width: w, height: h, data: map }], { columns: 3, gap: 4 })));
writeFileSync(outPath.replace(/\.png$/, '.json'), JSON.stringify(stats, null, 1));
const fmt = (a) => a.map((x) => x.toFixed(3)).join(' ');
const tintOf = (c) => `r/g ${(c[0] / c[1]).toFixed(2)} b/g ${(c[2] / c[1]).toFixed(2)}`;
console.log(`${E.view} (exposure ${E.expo.exposure.toFixed(2)}) against ${sumPath}`);
for (const [name, s] of Object.entries(stats)) {
  if (name === 'parts' || name === 'texture') continue;
  console.log(`  ${name}, ${s.pixels} pixels: luminance at 10/30/50/70/90%  engine ${fmt(s.percentiles.map((p) => p.engine))}  tracer ${fmt(s.percentiles.map((p) => p.tracer))}  engine/tracer ${s.percentiles.map((p) => (p.engine / p.tracer).toFixed(2)).join(' ')}`);
  console.log(`    brightest fifth: engine ${tintOf(s.engine.bright)}, tracer ${tintOf(s.tracer.bright)}; darkest fifth: engine ${tintOf(s.engine.dark)}, tracer ${tintOf(s.tracer.dark)}`);
  for (const b of s.bands) console.log(`    ${(b.from / 1000).toFixed(1)}-${((b.from + 1500) / 1000).toFixed(1)} km (${b.pixels} px): engine ${fmt(b.engine)}  tracer ${fmt(b.tracer)}  luminance engine/tracer ${(luma(b.engine, 0) / luma(b.tracer, 0)).toFixed(2)}`);
}
// a sunlit cloud against the sky: the tower's brightest tenth over the sky's middle
if (stats.tower && stats.sky) {
  const c = (who) => stats.tower.percentiles[4][who] / stats.sky.percentiles[2][who];
  console.log(`  the tower's brightest tenth over the sky's median: engine ${c('engine').toFixed(2)}, tracer ${c('tracer').toFixed(2)}`);
}
for (const [name, t] of Object.entries(texture)) {
  console.log(`  ${name}'s texture (${t.pixels} px), RMS levels px/fine/coarse: engine ${t.engine.map((x) => x.toFixed(1)).join(' ')}  tracer ${t.tracer.map((x) => x.toFixed(1)).join(' ')}  engine/tracer fine ${(t.engine[1] / t.tracer[1]).toFixed(2)} coarse ${(t.engine[2] / t.tracer[2]).toFixed(2)}`);
}
if (parts) {
  const L = (c) => luma(c, 0);
  console.log(`  the ${PN}'s light parted (the tracer's parts and its frame ${(parts.check * 100).toFixed(1)}% apart on average):`);
  console.log(`    the sun's, at 10/50/90%: engine ${fmt(parts.sun.engine)}  tracer ${fmt(parts.sun.tracer)}  engine/tracer ${parts.sun.engine.map((e, i) => (e / parts.sun.tracer[i]).toFixed(2)).join(' ')}`);
  console.log(`    the sky's, at 10/50/90%: engine ${fmt(parts.sky.engine)}  tracer ${fmt(parts.sky.tracer)}  engine/tracer ${parts.sky.engine.map((e, i) => (e / parts.sky.tracer[i]).toFixed(2)).join(' ')}`);
  console.log(`    means: the sun's engine ${fmt(parts.mean.eSun)} tracer ${fmt(parts.mean.tSun)}; the sky's engine ${fmt(parts.mean.eSky)} tracer ${fmt(parts.mean.tSky)}; the sky's share engine ${(L(parts.mean.eSky) / (L(parts.mean.eSky) + L(parts.mean.eSun))).toFixed(2)} tracer ${(L(parts.mean.tSky) / (L(parts.mean.tSky) + L(parts.mean.tSun))).toFixed(2)}`);
  for (const b of parts.bands) console.log(`    ${(b.from / 1000).toFixed(1)}-${((b.from + 1500) / 1000).toFixed(1)} km: the sun's engine/tracer ${(L(b.eSun) / L(b.tSun)).toFixed(2)}, the sky's ${(L(b.eSky) / L(b.tSky)).toFixed(2)} (engine ${fmt(b.eSky)}, tracer ${fmt(b.tSky)})`);
}
console.log('->', outPath);
