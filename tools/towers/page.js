// Towers and tiles of the sea grown and their bare shapes drawn: the page tools/towers.js drives (window.growOne, window.growSea)
import { device, flush, pipelinesReady, pipeline, pass, texture, readTexture, RENDER } from '/src/render/gpu.js';
import { grow, growing, growSome, growStats } from '/src/render/grow.js';
import { DECK, plan, seaPlan } from '/src/world/plans.js';
import { SEA_CELL, SEA_N, SEA_W } from '/src/world/sea.js';
import { toHalf } from '/src/math.js';
const FS = `
fn h2(p: vec3f) -> f32 { return fract(sin(dot(p, vec3f(12.9898, 78.233, 37.719))) * 43758.5453); }
fn sd(p0: vec3f) -> f32 { let g = 1.0 + u.res.z * (0.5 - clamp((p0.y - u.look.w) / u.res.w, 0.0, 1.0)); let m = 0.5 * u.box.xz; let p = vec3f((p0.x - m.x) / g + m.x, p0.y, (p0.z - m.y) / g + m.y); let q = p / u.box.xyz; let c = clamp(q, vec3f(0.003), vec3f(0.997)); return (textureSampleLevel(tSim, sLin, c, 0.0).r * 2.0 - 1.0) * u.box.w + length((q - c) * u.box.xyz); }
fn nrm(p: vec3f, e: f32) -> vec3f { let d = vec2f(e, 0.0); return normalize(vec3f(sd(p + d.xyy) - sd(p - d.xyy), sd(p + d.yxy) - sd(p - d.yxy), sd(p + d.yyx) - sd(p - d.yyx))); }
@fragment fn fs(@builtin(position) f: vec4f) -> @location(0) vec4f {
  let q = (f.xy / u.res.xy * 2.0 - 1.0) * vec2f(1.0, -u.res.y / u.res.x) * u.cam.w; let F = normalize(u.look.xyz - u.cam.xyz); let R = normalize(cross(F, vec3f(0.0, 1.0, 0.0))); let U = cross(R, F); let d = normalize(F + R * q.x + U * q.y);
  let sky = mix(vec3f(0.60, 0.58, 0.60), vec3f(0.22, 0.34, 0.58), smoothstep(-0.02, 0.5, d.y)); var c = sky; let sea = u.look.w; let sun = u.sun.xyz;
  var t = 0.0; var hit = false; let ts = select(1e9, (sea - u.cam.y) / d.y, d.y < 0.0);
  for (var i = 0; i < 220; i++) { let p = u.cam.xyz + d * t; let s = sd(p); if (s < 4.0) { hit = true; break; } t += max(s * 0.9, 6.0); if (t > min(ts, 60000.0)) { break; } }
  if (!hit && ts < 60000.0) { t = ts; let p = u.cam.xyz + d * t; var sh = 1.0; var tt = 30.0; for (var i = 0; i < 60; i++) { let s = sd(p + sun * tt); sh = min(sh, 0.5 + 0.5 * s / 60.0); if (sh <= 0.0) { break; } tt += max(s, 40.0); } c = mix(vec3f(0.42, 0.46, 0.60), vec3f(0.95, 0.80, 0.62), max(sh, 0.0)); c = mix(sky, c, exp(-t / 40000.0)); }
  if (hit) { let p = u.cam.xyz + d * t; let n = normalize(nrm(p, 30.0) + 0.7 * nrm(p, 90.0) + 0.5 * nrm(p, 260.0)); var sh = 1.0; var tt = 90.0; for (var i = 0; i < 60; i++) { let s = sd(p + n * 30.0 + sun * tt); sh = min(sh, 0.5 + 0.5 * s / 50.0); if (sh <= 0.0) { break; } tt += max(s, 40.0); if (tt > 9000.0) { break; } } sh = max(sh, 0.0);
    var ao = 0.0; for (var k = 1; k < 6; k++) { let e = 60.0 * pow(1.9, f32(k)); ao += clamp(sd(p + n * e) / e, 0.0, 1.0) / 5.0; }
    c = vec3f(1.0, 0.80, 0.58) * 0.85 * sh * smoothstep(-0.35, 0.9, dot(n, sun)) + mix(vec3f(0.30, 0.33, 0.42), vec3f(0.42, 0.50, 0.68), 0.5 + 0.5 * n.y) * (0.25 + 0.75 * ao); c = mix(sky, c, exp(-t / 60000.0)); }
  return vec4f(pow(c, vec3f(1.0 / 1.1)), 1.0);
}`;
const draw = pipeline('quick', { fs: FS, uniforms: { cam: 'vec4f', look: 'vec4f', sun: 'vec4f', box: 'vec4f', res: 'vec4f' }, targets: ['rgba8unorm'] });
// (the sea's: on its ground, seen from three places)
const FS_SEA = `
fn ground(p: vec2f) -> f32 { let n = vec2f(textureDimensions(tGrMap)); return textureSampleLevel(tGrMap, sLin, (p / u.box.xz * (n - 2.0) + 1.0) / n, 0.0).r; }
fn sd(p: vec3f) -> f32 { let q = vec3f(p.x, p.y - ground(p.xz), p.z) / u.box.xyz; let c = clamp(q, vec3f(0.003), vec3f(0.997)); return ((textureSampleLevel(tSim, sLin, c, 0.0).r * 2.0 - 1.0) * u.box.w + length((q - c) * u.box.xyz)) * 0.9; }
fn nrm(p: vec3f, e: f32) -> vec3f { let d = vec2f(e, 0.0); return normalize(vec3f(sd(p + d.xyy) - sd(p - d.xyy), sd(p + d.yxy) - sd(p - d.yxy), sd(p + d.yyx) - sd(p - d.yyx))); }
@fragment fn fs(@builtin(position) f: vec4f) -> @location(0) vec4f {
  let q = (f.xy / u.res.xy * 2.0 - 1.0) * vec2f(1.0, -u.res.y / u.res.x) * u.cam.w; let F = normalize(u.look.xyz - u.cam.xyz); let R = normalize(cross(F, vec3f(0.0, 1.0, 0.0))); let U = cross(R, F); let d = normalize(F + R * q.x + U * q.y);
  let sky = mix(vec3f(0.60, 0.58, 0.60), vec3f(0.22, 0.34, 0.58), smoothstep(-0.02, 0.5, d.y)); var c = sky; let sun = u.sun.xyz;
  var t = 0.0; var hit = false;
  for (var i = 0; i < 260; i++) { let p = u.cam.xyz + d * t; let s = sd(p); if (s < 3.0) { hit = all(p.xz > vec2f(0.0)) && all(p.xz < u.box.xz); if (hit) { break; } t += 60.0; continue; } t += max(s * 0.85, 5.0); if (t > 20000.0) { break; } }
  if (hit) { let p = u.cam.xyz + d * t; let n = normalize(nrm(p, 30.0) + 0.7 * nrm(p, 90.0) + 0.5 * nrm(p, 260.0)); var sh = 1.0; var tt = 90.0; for (var i = 0; i < 60; i++) { let s = sd(p + n * 30.0 + sun * tt); sh = min(sh, 0.5 + 0.5 * s / 50.0); if (sh <= 0.0) { break; } tt += max(s, 40.0); if (tt > 9000.0) { break; } } sh = max(sh, 0.0);
    var ao = 0.0; for (var k = 1; k < 6; k++) { let e = 60.0 * pow(1.9, f32(k)); ao += clamp(sd(p + n * e) / e, 0.0, 1.0) / 5.0; }
    c = vec3f(1.0, 0.80, 0.58) * 0.85 * sh * smoothstep(-0.35, 0.9, dot(n, sun)) + mix(vec3f(0.30, 0.33, 0.42), vec3f(0.42, 0.50, 0.68), 0.5 + 0.5 * n.y) * (0.25 + 0.75 * ao); c = mix(sky, c, exp(-t / 40000.0)); }
  return vec4f(pow(c, vec3f(1.0 / 1.1)), 1.0);
}`;
const drawSea = pipeline('quick sea', { fs: FS_SEA, uniforms: { cam: 'vec4f', look: 'vec4f', sun: 'vec4f', box: 'vec4f', res: 'vec4f' }, targets: ['rgba8unorm'] });
await pipelinesReady();
const png = async (t) => { const d = await readTexture(t), c = new OffscreenCanvas(t.w, t.h), im = new ImageData(t.w, t.h); for (let i = 0; i < d.length; i++) im.data[i] = d[i] * 255 + 0.5; c.getContext('2d').putImageData(im, 0, 0); const b = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); };
// its widths at each height from two sides, its top over the sea, how much of it there is
async function measure(s) {
  const d = await readTexture(s.tex, 0, s.tex.d), { w, h, d: dd } = s.tex, wide = (a) => { let best = 0, from = -1, last = -9; for (let i = 0; i < a.length; i++) if (a[i]) { if (i - last > 4) from = i; last = i; best = Math.max(best, i - from + 1); } return best; };
  const X = [], Z = []; let vol = 0;
  for (let y = 0; y < h; y++) { const x1 = new Uint8Array(w), z1 = new Uint8Array(dd); for (let z = 0; z < dd; z++) for (let x = 0; x < w; x++) if (d[2 * (x + w * (y + h * z))] < 0.499) { x1[x] = 1; z1[z] = 1; vol++; } const g = 1 + s.taper * (0.5 - Math.max(0, Math.min(1, (s.y0 + y * s.dx - 1130) / s.top))); X.push(g * wide(x1) * s.dx / 1000); Z.push(g * wide(z1) * s.dx / 1000); }
  const at = (y) => Math.round((1130 + y - s.y0) / s.dx), heavy = (w) => { const s1 = w.map((_, i) => { let a = 0, n = 0; for (let k = -2; k <= 2; k++) if (w[i + k] !== undefined) { a += w[i + k]; n++; } return a / n; }); let top = s1.length - 1; while (top > 0 && s1[top] < 0.5) top--; let lo = 1e9, m = 1; for (let y = at(200); y < top; y++) { lo = Math.min(lo, s1[y]); m = Math.max(m, s1[y] / lo); } return m; };
  let top = h - 1; while (top > 0 && !X[top]) top--;
  return { top: (top * s.dx + s.y0 - 1130) / 1000, foot: [X[at(200)], Z[at(200)]], mid: [X[(top + at(200)) >> 1], Z[(top + at(200)) >> 1]], heavy: [heavy(X), heavy(Z)], vol: vol * (s.dx / 1000) ** 3 };
}
const run = async (p) => { let out = null; grow(p).then((s) => { out = s; }); while (growing()) { growSome(24); flush(); await device.queue.onSubmittedWorkDone(); } await 0; return out; };
// order: what the world asks for (world/queries.js, towerOrders); fine: its last steps on the fine grid, as a near tower's; views: { name: { az, r, h, fov, sun } }
window.growOne = async (order, fine, views, wh) => {
  const p = plan(order), t0 = performance.now(); let s = await run(p); const steps = s.steps;
  if (fine) { const { steps, rests, top, taper } = s; s.tex.tex.destroy(); s = await run({ ...p, steps, rests, top, taper, fine: Math.min(fine, steps) }); }
  const res = { ms: performance.now() - t0, steps, of: p.steps, taper: s.taper, ...(await measure(s)), pics: {} }, H = order.H, sea = 1130 - s.y0;
  const t = texture(wh[0], wh[1], 'rgba8unorm', { usage: RENDER | GPUTextureUsage.COPY_SRC });
  for (const [k, v] of Object.entries(views)) {
    const a = v.az * Math.PI / 180, r = (v.r ?? 1.9) * (H + 2500), m = [s.size[0] / 2, sea + H * 0.46, s.size[2] / 2], el = 7 * Math.PI / 180, sa = (v.sun ?? v.az + 75) * Math.PI / 180;
    pass(draw, [t], { tSim: s.tex, cam: [m[0] + Math.cos(a) * r, sea + H * (v.h ?? 0.35), m[2] + Math.sin(a) * r, Math.tan((v.fov ?? 46) * Math.PI / 360)], look: [...m, sea],
      sun: [Math.cos(el) * Math.cos(sa), Math.sin(el), Math.cos(el) * Math.sin(sa), 0], box: [...s.size, s.R], res: [...wh, s.taper, s.top] });
    flush(); res.pics[k] = await png(t);
  }
  s.tex.tex.destroy(); t.tex.destroy(); return res;
};
// a tile's map (world/sea.js); fine: its last steps on the fine grid; set: what of its plan to try otherwise
window.growSea = async (i, j, map, fine, set, wh) => {
  const n = SEA_N, mt = texture(n, n, 'rgba16float', { usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }), y0 = map[3 * (n * (n >> 1) + (n >> 1))], a = new Float32Array(n * n * 4);
  for (let k = 0; k < n * n; k++) { a[4 * k] = map[3 * k] - y0; a[4 * k + 1] = map[3 * k + 1]; a[4 * k + 2] = map[3 * k + 2]; }
  device.queue.writeTexture({ texture: mt.tex }, toHalf(a), { bytesPerRow: n * 8 }, [n, n]);
  const t0 = performance.now(), s = await run({ ...seaPlan(i, j), fine, ...set, map: mt }), ms = performance.now() - t0;
  // how high it stands over its ground, column by column, against the heaps the map asks for
  const d = await readTexture(s.tex, 0, s.tex.d), { w, h, d: dd } = s.tex, tops = []; let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, m = 0;
  const all = []; for (let z = 0; z < dd; z++) for (let x = 0; x < w; x++) { let y = h - 1; while (y > 0 && d[2 * (x + w * (y + h * z))] > 0.5) y--; const top = s.y0 + y * s.dx - DECK; all.push(top); if ((x | z) & 1) continue; const want = map[3 * (Math.floor((x + 0.5) * s.dx / SEA_CELL + 1) + n * Math.floor((z + 0.5) * s.dx / SEA_CELL + 1)) + 1]; tops.push(top); sx += want; sy += top; sxx += want * want; syy += top * top; sxy += want * top; m++; }
  tops.sort((p, q) => p - q); const at = (p) => Math.round(tops[Math.min(m - 1, Math.floor(p * m))]), k = (sxy / m - sx * sy / m / m) / (sxx / m - (sx / m) ** 2), r = k * Math.sqrt((sxx / m - (sx / m) ** 2) / (syy / m - (sy / m) ** 2));
  const t = texture(wh[0], wh[1], 'rgba8unorm', { usage: RENDER | GPUTextureUsage.COPY_SRC }), pics = [], el = 9 * Math.PI / 180, W = SEA_W, g = (x, z) => a[4 * (Math.floor(x / SEA_CELL + 1) + n * Math.floor(z / SEA_CELL + 1))] + DECK;
  for (const v of [{ p: [600, 2300, 600], to: [7000, 500, 7500], fov: 60, sun: 100 }, { p: [W - 2500, 900, W - 1500], to: [W / 2, 200, W / 2], fov: 60, sun: 160 }, { p: [W / 2 + 10, 14000, W / 2], to: [W / 2, 0, W / 2 - 10], fov: 46, sun: 200 }]) {
    const sa = v.sun * Math.PI / 180, up = Math.max(g(v.p[0], v.p[2]), 0);
    pass(drawSea, [t], { tSim: s.tex, tGrMap: mt, cam: [v.p[0], v.p[1] + (v.p[1] > 9000 ? 0 : up) - s.y0, v.p[2], Math.tan(v.fov * Math.PI / 360)], look: [v.to[0], v.to[1] + (v.p[1] > 9000 ? 0 : g(v.to[0], v.to[2])) - s.y0, v.to[2], 0], sun: [Math.cos(el) * Math.cos(sa), Math.sin(el), Math.cos(el) * Math.sin(sa), 0], box: [...s.size, s.R], res: [...wh, 0, 0] });
    flush(); pics.push(await png(t));
  }
  s.tex.tex.destroy(); t.tex.destroy(); mt.tex.destroy();
  return { ms, top: [at(.1), at(.5), at(.9), at(1)], fit: `${k.toFixed(2)} m a metre, correlation ${r.toFixed(2)}`, pics, all, n: w };
};
window.ready = true;
