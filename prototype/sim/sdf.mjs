// node sdf.mjs <name> <y0> <ny> [out] [close] [open]: a simulation's raw fields -> the distance to its cloud's surface (m, negative inside; +-R in 8 bits) and how lively it is there -> simcloud.js
// The cloud as the engine can hold it: cracks narrower than 2 close (m) and pockets of air shut in it filled, what is thinner than 2 open left out (a ball of
// that radius rolled along the inside: every bulge round, every crease sharp), scraps smaller than SCRAP cells gone.
import { readFileSync, writeFileSync } from 'node:fs';
const [name, y0, ny, out = 'simcloud.js', close = 60, open = 90] = process.argv.slice(2), { n: [NX, NY, NZ], dx } = JSON.parse(readFileSync(name + '.raw.json', 'utf8')), fb = readFileSync(name + '.raw'), u = new Uint16Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.length));
const f16 = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const e = (i >> 10) & 31, m = i & 1023, v = e === 0 ? m * 2 ** -24 : (1 + m / 1024) * 2 ** (e - 15); f16[i] = i & 0x8000 ? -v : v; }
const Y0 = +y0, H = +ny, N = NX * H * NZ, C = NX * NY * NZ, XY = NX * H, w = new Float32Array(N), vy = new Float32Array(N), id = (x, y, z) => x + NX * (y + H * z), SCRAP = 3000;
for (let z = 0; z < NZ; z++) for (let y = 0; y < H; y++) for (let x = 0; x < NX; x++) { const k = x + NX * (y + Y0 + NY * z); w[id(x, y, z)] = f16[u[k]] - 0.02; vy[id(x, y, z)] = f16[u[C + k]]; }
// the signed distance (cells, negative inside) to where a field crosses zero (positive inside): each cell beside the surface its own, by the field's slope; the rest: the nearest of those (Felzenszwalb's transform, that distance with it)
const INF = 1e12, D = [1, NX, XY], f = new Float64Array(512), v = new Int32Array(512), zz = new Float64Array(513);
const line = (dt, s, d, n) => { let any = false; for (let i = 0; i < n; i++) { f[i] = dt[s + i * d]; if (f[i] < INF / 2) any = true; } if (!any) return; let k = 0; v[0] = 0; zz[0] = -INF; zz[1] = INF; for (let q = 1; q < n; q++) { if (f[q] >= INF / 2) continue; let p; do { const r = v[k]; p = f[r] >= INF / 2 ? -INF : (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (p <= zz[k] && --k > -1); k++; v[k] = q; zz[k] = k ? p : -INF; zz[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (zz[k + 1] < q) k++; const r = v[k]; dt[s + q * d] = (q - r) * (q - r) + f[r]; } };
const dist = (w) => { const dt = new Float32Array(N).fill(INF);
  for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < NX - 1; x++) { const i = id(x, y, z), s = w[i] > 0; let c = false, g = 0; for (const d of D) { if ((w[i + d] > 0) !== s || (w[i - d] > 0) !== s) c = true; const q = Math.max(Math.abs(w[i + d] - w[i]), Math.abs(w[i] - w[i - d])); g += q * q; } if (c) dt[i] = Math.min(Math.abs(w[i]) / Math.sqrt(g + 1e-9), 0.87) ** 2; }
  for (let z = 0; z < NZ; z++) for (let y = 0; y < H; y++) line(dt, id(0, y, z), 1, NX);
  for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) line(dt, id(x, 0, z), NX, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < NX; x++) line(dt, id(x, y, 0), XY, NZ);
  for (let i = 0; i < N; i++) dt[i] = Math.sqrt(dt[i]) * (w[i] > 0 ? -1 : 1); return dt; };
// the connected parts of where on(i): each handed over as (its cells, how many)
const st = new Int32Array(N), parts = (on, fn) => { const seen = new Uint8Array(N); for (let i = 0; i < N; i++) if (!seen[i] && on(i)) { let t = 0, h = 0; st[t++] = i; seen[i] = 1; while (h < t) { const j = st[h++], x = j % NX, y = Math.floor(j / NX) % H, z = Math.floor(j / XY);
  for (let k = 0; k < 6; k++) { if ((k === 0 && x === 0) || (k === 1 && x === NX - 1) || (k === 2 && y === 0) || (k === 3 && y === H - 1) || (k === 4 && z === 0) || (k === 5 && z === NZ - 1)) continue; const q = j + (k & 1 ? 1 : -1) * D[k >> 1]; if (!seen[q] && on(q)) { seen[q] = 1; st[t++] = q; } } } fn(st, t); } };
const share = (d) => { let n = 0; for (let i = 0; i < N; i++) if (d[i] < 0) n++; return n; };
let d = dist(w); const n0 = share(d);
const rc = +close / dx, ro = +open / dx;
if (rc > 0) { const e = dist(d.map((v) => rc - v)); for (let i = 0; i < N; i++) d[i] = e[i] + rc; }
let big = 0; parts((i) => d[i] >= 0, (s, n) => { big = Math.max(big, n); }); let pockets = 0; parts((i) => d[i] >= 0, (s, n) => { if (n < big) { pockets += n; for (let k = 0; k < n; k++) d[s[k]] = -0.5; } });
if (ro > 0) { const e = dist(d.map((v) => -v - ro)); for (let i = 0; i < N; i++) d[i] = e[i] - ro; }
let kept = 0, gone = 0; parts((i) => d[i] < 0, (s, n) => { if (n < SCRAP) { gone++; for (let k = 0; k < n; k++) d[s[k]] = 0.5; } else kept++; });
d = dist(d.map((v) => -v));
const R = 640, o = Buffer.alloc(2 * N);
for (let i = 0; i < N; i++) { o[2 * i] = Math.max(0, Math.min(255, Math.round((d[i] * dx / R * 0.5 + 0.5) * 255))); o[2 * i + 1] = Math.max(0, Math.min(255, Math.round((0.35 + vy[i] / 9) * 255))); }
writeFileSync(out, `export const SIM = { n: [${NX}, ${H}, ${NZ}], dx: ${dx}, y0: ${Y0 * dx}, R: ${R}, data: '${o.toString('base64')}' };\n`);
console.log(name, 'cloud', (100 * n0 / N).toFixed(1) + '% of the box, as held', (100 * share(d) / N).toFixed(1) + '%; pockets filled', pockets, 'cells; pieces kept', kept, 'gone', gone);
