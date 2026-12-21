// The light split by how many times it scattered, measured (render.mjs --orders, --hybrid: page/shaders/chunks/paths-split.wgsl).
// Every frame comes in two independent halves (render.mjs --first: a from 0, b from another number), so that what a frame
// draws can be told from its grain: the product of a pattern in one half and the same pattern in the other keeps what both
// share, the light, and averages away what each draws alone, the grain.
//   node prototype/tools/split.mjs join <dir a> <dir b> <out dir>
//       the halves summed into whole frames, each developed at exposure 10 (the best cloud's)
//   node prototype/tools/split.mjs orders <dir a> <dir b>
//       per view (--orders frames): each order's share of the cloud's light (what scattered once, twice, three times,
//       more), over the cloud and its darker and brighter halves; and its share of the frame's form at three scales (the
//       light's pattern at 3-9, 9-25 and 25-75 px: what each order adds to it, negative where it fills what the others
//       draw)
//   node prototype/tools/split.mjs images <joined dir>
//       per view (--orders frames): <view>-orders.png, the cloud's light and what scattered once, two or three times and
//       more, each alone in grey at the same mean (the pattern each draws)
//   node prototype/tools/split.mjs against <ref a> <ref b> <var a> <var b> [suffix,...]
//       per view, a variant against a reference of the same camera (the hybrids -n1,... against the exact, or one medium's
//       exact against another's: the suffix ''): the light (5-pixel boxes) as a ratio at the 10/50/90th percentiles;
//       the developed frames' difference in levels with the grain taken out; and at the three scales, the variant's form
//       against the reference's (its strength, and how much of the reference's it misses or adds: the difference's
//       strength over the reference's)
// The cloud: pixels whose every path met the cloud first, in both of the reference's halves (--near D, before the mode: and
// whose first collision lay nearer than D km on average, as where a grid kept to a box holds; --rect x0,y0,x1,y1: and that
// lie in that part of the frame, in pixels from its top left).

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng } from '../../tools/png.js';
import { pieceLight, pieceDisplay } from '../lib/piece.mjs';

const argv = process.argv.slice(2), at = argv.indexOf('--near'), near = at < 0 ? Infinity : +argv.splice(at, 2)[1];
const ar = argv.indexOf('--rect'), rect = ar < 0 ? null : argv.splice(ar, 2)[1].split(',').map(Number);
const [mode, ...rest] = argv;
const load = (dir, name) => {
  const j = JSON.parse(readFileSync(join(dir, name + '.json'), 'utf8')), b = readFileSync(join(dir, name + '.f32'));
  return { j, s: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) };
};
// the views of a dir: its frames' names without a suffix of the split
const viewsOf = (dir) => readdirSync(dir).filter((f) => f.endsWith('.json') && !/-(o\d|n\d|iso|p1h?)\.json$/.test(f) && f !== 'grid.json').map((f) => f.slice(0, -5));
let sky = null;
const develop = async (F) => {
  sky ??= (await pieceLight()).skyAt;
  return pieceDisplay(F.s, F.j, sky, { exposure: 10 }).pixels;
};
// a frame's linear luminance a sample (rows from the bottom, as its sums), and the haze's
const lum = (F, ch = 0) => {
  const { w, h, samples: n, channels: c } = F.j, l = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) l[p] = ch === 8 ? F.s[p * c + 8] / n : (0.2126 * F.s[p * c] + 0.7152 * F.s[p * c + 1] + 0.0722 * F.s[p * c + 2]) / n;
  return l;
};
// developed pixels' luma, turned to rows from the bottom
const lumaOf = (px, w, h) => {
  const l = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; l[(h - 1 - y) * w + x] = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; }
  return l;
};
// a box mean (2r + 1 a side), clamped at the frame's edges
const boxOf = (w, h) => (a, r) => {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w + r; x++) { if (x + r < w && x + r >= 0) s += a[y * w + Math.min(x + r, w - 1)]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0 && x < w) t[y * w + x] = s; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h + r; y++) { if (y + r < h && y + r >= 0) s += t[Math.min(y + r, h - 1) * w + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * w + x]; if (y >= 0 && y < h) o[y * w + x] = s / ((2 * r + 1) * (2 * r + 1)); } }
  return o;
};
const BANDS = [[1, 4, '3-9 px'], [4, 12, '9-25 px'], [12, 37, '25-75 px']];
// the cloud's mask, and per band the part of it whose largest box lies in cloud
function cloudOf(A, B) {
  const { w, h } = A.j, m = new Float32Array(w * h), box = boxOf(w, h);
  for (let p = 0; p < w * h; p++) {
    const ok = (F) => F.s[p * F.j.channels + 3] >= F.j.samples - 0.5 && F.s[p * F.j.channels + 11] < 0.5;
    const x = p % w, y = h - 1 - Math.floor(p / w), inRect = !rect || (x >= rect[0] && y >= rect[1] && x < rect[2] && y < rect[3]);
    m[p] = ok(A) && ok(B) && inRect && A.s[p * A.j.channels + 7] / A.j.samples < near ? 1 : 0;
  }
  const inner = BANDS.map(([, r]) => { const b = box(m, r); return Uint8Array.from(b, (v) => (v > 0.999 ? 1 : 0)); });
  return { m, inner, box, w, h };
}
const bandsOf = (C, l) => BANDS.map(([r0, r1]) => { const a = C.box(l, r0), b = C.box(l, r1); return a.map((v, i) => v - b[i]); });
// the mean of x * y over a mask
const dot = (x, y, mask) => { let s = 0, k = 0; for (let p = 0; p < x.length; p++) if (mask[p]) { s += x[p] * y[p]; k++; } return s / k; };
const pct = (a, q) => a[Math.floor(q * (a.length - 1))];
const f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);

if (mode === 'join') {
  const [da, db, out] = rest;
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(da).filter((f) => f.endsWith('.f32') && f !== 'grid.f32')) {
    const name = f.slice(0, -4), A = load(da, name), B = load(db, name), s = A.s.map((v, i) => v + B.s[i]);
    const j = { ...A.j, samples: A.j.samples + B.j.samples, halves: [da, db] };
    writeFileSync(join(out, name + '.f32'), new Uint8Array(s.buffer));
    writeFileSync(join(out, name + '.json'), JSON.stringify(j));
    writeFileSync(join(out, name + '.png'), encodePng({ width: j.w, height: j.h, data: new Uint8Array(await develop({ j, s })) }));
    console.log('joined', name);
  }
} else if (mode === 'orders') {
  const [da, db] = rest;
  for (const v of viewsOf(da)) {
    const fr = (d, k) => load(d, k ? `${v}-o${k}` : v);
    const A = [1, 2, 3, 0].map((k) => fr(da, k)), B = [1, 2, 3, 0].map((k) => fr(db, k)), C = cloudOf(A[3], B[3]);
    // each order's light alone (the cumulative frames' differences; the first less the haze), and the whole cloud's
    const orders = (F) => { const hz = lum(F[0], 8), c = F.map((f) => lum(f)); return [c[0].map((x, i) => x - hz[i]), c[1].map((x, i) => x - c[0][i]), c[2].map((x, i) => x - c[1][i]), c[3].map((x, i) => x - c[2][i])]; };
    const oA = orders(A), oB = orders(B), tA = oA[0].map((_, i) => oA[0][i] + oA[1][i] + oA[2][i] + oA[3][i]), tB = oB[0].map((_, i) => oB[0][i] + oB[1][i] + oB[2][i] + oB[3][i]);
    // the darker and brighter halves of the cloud by its light in 5-pixel boxes
    const t5 = C.box(tA.map((x, i) => x + tB[i]), 2), vals = []; for (let p = 0; p < t5.length; p++) if (C.m[p]) vals.push(t5[p]);
    vals.sort((a, b) => a - b);
    const mid = pct(vals, 0.5), dark = C.m.map((m, p) => (m && t5[p] <= mid ? 1 : 0)), bright = C.m.map((m, p) => (m && t5[p] > mid ? 1 : 0));
    const share = (k, mask) => { let s = 0, t = 0; for (let p = 0; p < mask.length; p++) if (mask[p]) { s += oA[k][p] + oB[k][p]; t += tA[p] + tB[p]; } return s / t; };
    let n = 0, mean = 0; for (let p = 0; p < C.m.length; p++) if (C.m[p]) { mean += (tA[p] + tB[p]) / 2; n++; }
    mean /= n;
    console.log(`${v}: ${n} cloud pixels; its mean light ${f3(mean)}`);
    const btA = bandsOf(C, tA), btB = bandsOf(C, tB), tot = BANDS.map((_, b) => dot(btA[b], btB[b], C.inner[b]));
    console.log(`  the form (the light's pattern, its strength over the mean light): ${BANDS.map(([, , s], b) => `${s} ${f3(Math.sqrt(Math.max(0, tot[b])) / mean)}`).join(', ')}`);
    ['once', 'twice', 'three times', 'more'].forEach((what, k) => {
      const bA = bandsOf(C, oA[k]), bB = bandsOf(C, oB[k]);
      const form = BANDS.map((_, b) => (dot(bA[b], btB[b], C.inner[b]) + dot(bB[b], btA[b], C.inner[b])) / (2 * tot[b]));
      const own = BANDS.map((_, b) => Math.sqrt(Math.max(0, dot(bA[b], bB[b], C.inner[b]))) / mean);
      console.log(`  scattered ${what.padEnd(11)} light ${f3(share(k, C.m))} (dark half ${f3(share(k, dark))}, bright ${f3(share(k, bright))}); share of the form ${form.map(f3).join(' / ')}; its own pattern ${own.map(f3).join(' / ')}`);
    });
  }
} else if (mode === 'images') {
  // per view of a joined dir (--orders frames): the cloud's light, and what scattered once, two or three times, more, each
  // alone in grey, scaled to the same mean over the cloud (the pattern each draws, not how bright it is), side by side
  const [dir] = rest;
  for (const v of viewsOf(dir)) {
    const F = [1, 2, 3, 0].map((k) => load(dir, k ? `${v}-o${k}` : v)), { w, h } = F[3].j, C = cloudOf(F[3], F[3]);
    const hz = lum(F[0], 8), c = F.map((f) => lum(f));
    const parts = [c[3].map((x, i) => x - hz[i]), c[0].map((x, i) => x - hz[i]), c[2].map((x, i) => x - c[0][i]), c[3].map((x, i) => x - c[2][i])];
    const data = new Uint8Array(4 * w * h * 4);
    parts.forEach((l, k) => {
      let s = 0, n = 0; for (let p = 0; p < w * h; p++) if (C.m[p]) { s += l[p]; n++; }
      const mean = s / n;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const p = (h - 1 - y) * w + x, o = (y * 4 * w + k * w + x) * 4;
        const g = C.m[p] ? Math.round(255 * Math.min(1, Math.pow(Math.max(0, 0.5 * l[p] / mean), 1 / 2.2))) : 0;
        data[o] = data[o + 1] = data[o + 2] = g; data[o + 3] = 255;
      }
    });
    writeFileSync(join(dir, `${v}-orders.png`), encodePng({ width: 4 * w, height: h, data }));
    console.log('wrote', join(dir, `${v}-orders.png`), '(all, once, two or three times, more)');
  }
} else if (mode === 'against') {
  const [ra, rb, va, vb, suffixes = ''] = rest;
  for (const v of viewsOf(ra).filter((v) => existsSync(join(va, v + suffixes.split(',')[0] + '.json')))) {
    const RA = load(ra, v), RB = load(rb, v), C = cloudOf(RA, RB), { w, h } = RA.j;
    const lRB = lum(RB), lr = C.box(lum(RA).map((x, i) => (x + lRB[i]) / 2), 2);
    const dRA = lumaOf(await develop(RA), w, h), dRB = lumaOf(await develop(RB), w, h);
    const bRA = bandsOf(C, dRA), bRB = bandsOf(C, dRB), ref = BANDS.map((_, b) => dot(bRA[b], bRB[b], C.inner[b]));
    console.log(`${v}: the reference's form (developed, levels) ${BANDS.map(([, , s], b) => `${s} ${f2(Math.sqrt(Math.max(0, ref[b])))}`).join(', ')}`);
    for (const suf of suffixes.split(',')) {
      const VA = load(va, v + suf), VB = load(vb, v + suf);
      const lVB = lum(VB), lv = C.box(lum(VA).map((x, i) => (x + lVB[i]) / 2), 2), ratio = [];
      for (let p = 0; p < w * h; p++) if (C.m[p] && lr[p] > 1e-4) ratio.push(lv[p] / lr[p]);
      ratio.sort((a, b) => a - b);
      const dVA = lumaOf(await develop(VA), w, h), dVB = lumaOf(await develop(VB), w, h);
      const eA = dVA.map((x, i) => x - dRA[i]), eB = dVB.map((x, i) => x - dRB[i]);
      const off = Math.sqrt(Math.max(0, dot(eA, eB, C.m)));
      const bVA = bandsOf(C, dVA), bVB = bandsOf(C, dVB), bEA = bandsOf(C, eA), bEB = bandsOf(C, eB);
      const strength = BANDS.map((_, b) => Math.sqrt(Math.max(0, dot(bVA[b], bVB[b], C.inner[b]) / ref[b])));
      const miss = BANDS.map((_, b) => Math.sqrt(Math.max(0, dot(bEA[b], bEB[b], C.inner[b]) / ref[b])));
      console.log(`  ${(va.split(/[\\/]/).pop() + (suf || '')).padEnd(18)} light ${[0.1, 0.5, 0.9].map((q) => f2(pct(ratio, q))).join(' / ')}; ${f2(off)} levels off; form ${strength.map(f2).join(' / ')} of the reference's, ${miss.map(f2).join(' / ')} of it wrong`);
    }
  }
} else throw new Error('usage: node prototype/tools/split.mjs join|orders|against ... (see the header)');
