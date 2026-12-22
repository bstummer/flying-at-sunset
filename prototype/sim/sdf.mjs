// node sdf.mjs <name> <y0> <ny>: a simulation's raw fields -> the distance to its cloud's surface (m, negative inside; +-R in 8 bits) and how lively it is there -> simcloud.js
import { readFileSync, writeFileSync } from 'node:fs';
const [name, y0, ny, out = 'simcloud.js'] = process.argv.slice(2), { n: [NX, NY, NZ], dx } = JSON.parse(readFileSync(name + '.raw.json', 'utf8')), fb = readFileSync(name + '.raw'), u = new Uint16Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.length));
const f16 = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const e = (i >> 10) & 31, m = i & 1023, v = e === 0 ? m * 2 ** -24 : (1 + m / 1024) * 2 ** (e - 15); f16[i] = i & 0x8000 ? -v : v; }
const Y0 = +y0, H = +ny, N = NX * H * NZ, C = NX * NY * NZ, w = new Float32Array(N), vy = new Float32Array(N), id = (x, y, z) => x + NX * (y + H * z);
for (let z = 0; z < NZ; z++) for (let y = 0; y < H; y++) for (let x = 0; x < NX; x++) { const k = x + NX * (y + Y0 + NY * z); w[id(x, y, z)] = f16[u[k]] - 0.02; vy[id(x, y, z)] = f16[u[C + k]]; }
// scraps smaller than a few cells left out: they can't be held
const lab = new Int32Array(N), st = new Int32Array(N); let L = 0, kept = 0;
for (let i = 0; i < N; i++) if (w[i] > 0 && !lab[i]) { let t = 0, h = 0; st[t++] = i; lab[i] = ++L; while (h < t) { const j = st[h++], x = j % NX, y = Math.floor(j / NX) % H, z = Math.floor(j / NX / H); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= H || Z >= NZ) continue; const q = id(X, Y, Z); if (w[q] > 0 && !lab[q]) { lab[q] = L; st[t++] = q; } } } if (t < 60) for (let k = 0; k < t; k++) w[st[k]] = -0.05; else kept++; }
// each cell beside the surface: its own distance, from the field's slope; the rest: the nearest of those (Felzenszwalb's transform, that distance with it)
const INF = 1e12, near = new Float32Array(N).fill(INF), D = [1, NX, NX * H];
for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < NX - 1; x++) { const i = id(x, y, z), s = w[i] > 0; let c = false, g = 0; for (const d of D) { if ((w[i + d] > 0) !== s || (w[i - d] > 0) !== s) c = true; const q = Math.max(Math.abs(w[i + d] - w[i]), Math.abs(w[i] - w[i - d])); g += q * q; } if (c) near[i] = Math.min(Math.abs(w[i]) / Math.sqrt(g + 1e-9), 0.87) ** 2; }
const dt = near, f = new Float64Array(512), v = new Int32Array(512), zz = new Float64Array(513);
const line = (s, d, n) => { for (let i = 0; i < n; i++) f[i] = dt[s + i * d]; let k = 0; v[0] = 0; zz[0] = -INF; zz[1] = INF; for (let q = 1; q < n; q++) { let p; do { const r = v[k]; p = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (p <= zz[k] && --k > -1); k++; v[k] = q; zz[k] = p; zz[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (zz[k + 1] < q) k++; const r = v[k]; dt[s + q * d] = (q - r) * (q - r) + f[r]; } };
for (let z = 0; z < NZ; z++) for (let y = 0; y < H; y++) line(id(0, y, z), 1, NX);
for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) line(id(x, 0, z), NX, H);
for (let y = 0; y < H; y++) for (let x = 0; x < NX; x++) line(id(x, y, 0), NX * H, NZ);
const R = 640, o = Buffer.alloc(2 * N); let inside = 0;
for (let i = 0; i < N; i++) { const d = Math.sqrt(dt[i]) * dx * (w[i] > 0 ? -1 : 1); if (d < 0) inside++; o[2 * i] = Math.max(0, Math.min(255, Math.round((d / R * 0.5 + 0.5) * 255))); o[2 * i + 1] = Math.max(0, Math.min(255, Math.round((0.35 + vy[i] / 9) * 255))); }
writeFileSync(out, `export const SIM = { n: [${NX}, ${H}, ${NZ}], dx: ${dx}, y0: ${Y0 * dx}, R: ${R}, data: '${o.toString('base64')}' };\n`);
console.log(name, 'cloud in', (100 * inside / N).toFixed(1) + '% of the box,', kept, 'pieces kept,', (o.length / 1e6).toFixed(1), 'MB');
