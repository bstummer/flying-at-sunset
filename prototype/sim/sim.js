// A cumulus grown by a simulation of moist air (Boussinesq, staggered grid, MacCormack advection, multigrid projection): warm damp
// air at the ground rises, condenses, is warmed by its own condensation and tears as dry air mixes in. Runs in a page on WebGPU.
window.runSim = async (P) => {
  const NX = P.n[0], NY = P.n[1], NZ = P.n[2], DX = P.dx, CELLS = NX * NY * NZ;
  const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  const dev = await ad.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: ad.limits.maxStorageBufferBindingSize, maxBufferSize: ad.limits.maxBufferSize } });
  const errs = []; dev.onuncapturederror = (e) => errs.push(e.error.message);
  const TU = GPUTextureUsage, BU = GPUBufferUsage;
  const tex = () => dev.createTexture({ size: [NX, NY, NZ], dimension: '3d', format: 'rgba16float', usage: TU.TEXTURE_BINDING | TU.STORAGE_BINDING | TU.COPY_SRC });
  let V0 = tex(), V1 = tex(), S0 = tex(), S1 = tex(), C = tex(), L = tex(), VT = tex(), ST = tex();
  const smp = dev.createSampler({ addressModeU: 'repeat', addressModeV: 'clamp-to-edge', addressModeW: 'repeat', magFilter: 'linear', minFilter: 'linear' });
  const clampS = dev.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const ub = dev.createBuffer({ size: 256, usage: BU.UNIFORM | BU.COPY_DST });
  const HEAD = `
const N = vec3i(${NX}, ${NY}, ${NZ}); const NF = vec3f(N); const DX = f32(${DX});
struct U { t: f32, dt: f32, step: f32, seed: f32, cam: vec4f, look: vec4f, sun: vec4f, res: vec4f, k: vec4f, k2: vec4f, k3: vec4f }
@group(0) @binding(0) var<uniform> u: U;
fn H(h: vec3u) -> f32 { var v = h * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> vec3u(16u); v.x += v.y * v.z; return f32(v.x) / 4294967296.0; }
fn vn(p: vec3f) -> f32 { let i = vec3i(floor(p)); let f = fract(p); let w = f * f * (3.0 - 2.0 * f); var a = 0.0;
  for (var c = 0; c < 8; c++) { let o = vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); let q = select(1.0 - w, w, o == vec3i(1)); a += q.x * q.y * q.z * H(vec3u(i + o + 4096)); } return a; }
const ZI = 1000.0;
fn thE(z: f32) -> f32 { return 300.0 + max(z - ZI, 0.0) * u.k.x * 1e-3 + max(z - u.k.w, 0.0) * 9e-3; }
fn qE(z: f32) -> f32 { return u.k.y * exp(-max(z - ZI, 0.0) / u.k.z) * (1.0 - 0.45 * smoothstep(4000.0, 8000.0, z)); }
fn pif(z: f32) -> f32 { return 1.0 - z / 30703.0; }
fn qsat(T: f32, pi: f32) -> f32 { return 1000.0 * 3.8 / (1000.0 * pow(pi, 3.5)) * exp(17.27 * (T - 273.15) / (T - 35.86)); }
fn condense(thl: f32, qt: f32, z: f32) -> f32 { let pi = pif(z); var qc = 0.0;
  for (var i = 0; i < 4; i++) { let T = (thl + 2.49 * qc / pi) * pi; let qs = qsat(T, pi); qc = max(qc + (qt - qc - qs) / (1.0 + 2.49 * qs * 5420.0 / (T * T)), 0.0); } return qc; }
`;
  const VEL = `
@group(0) @binding(1) var tV: texture_3d<f32>; @group(0) @binding(2) var s: sampler;
fn vel(p: vec3f) -> vec3f { return vec3f(textureSampleLevel(tV, s, (p + vec3f(0.5, 0.0, 0.0)) / NF, 0.0).x, textureSampleLevel(tV, s, (p + vec3f(0.0, 0.5, 0.0)) / NF, 0.0).y, textureSampleLevel(tV, s, (p + vec3f(0.0, 0.0, 0.5)) / NF, 0.0).z); }
fn back(p: vec3f, d: f32) -> vec3f { let a = p - 0.5 * d * vel(p); var q = p - d * vel(a); q.y = clamp(q.y, 0.0, NF.y); return q; }
fn wrap(i: vec3i) -> vec3i { return vec3i((i.x + N.x) % N.x, clamp(i.y, 0, N.y - 1), (i.z + N.z) % N.z); }
`;
  const SRC = {
    init: HEAD + `@group(0) @binding(1) var oV: texture_storage_3d<rgba16float, write>; @group(0) @binding(2) var oS: texture_storage_3d<rgba16float, write>;
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let z = (f32(g.y) + 0.5) * DX; let sh = u.k2.x * smoothstep(800.0, 9000.0, z);
  textureStore(oV, g, vec4f(sh, 0.0, 0.35 * sh, 0.0)); let r = vn(vec3f(g) * 0.35 + u.seed * 17.0) - 0.5; textureStore(oS, g, vec4f(0.3 * r, 0.4 * r * exp(-max(z - 900.0, 0.0) / 3000.0), 0.0, 0.0)); }`,
    // scalars: x the liquid-water potential temperature against the air around (K), y the total water against it (g/kg), z a dye
    advS1: HEAD + VEL + `@group(0) @binding(3) var tS: texture_3d<f32>; @group(0) @binding(4) var oS: texture_storage_3d<rgba16float, write>;
fn bg(y: f32) -> vec4f { let z = y * DX; return vec4f(thE(z), qE(z), 0.0, 0.0); }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let p = vec3f(g) + 0.5; let q = back(p, u.dt / DX); textureStore(oS, g, textureSampleLevel(tS, s, q / NF, 0.0) + bg(q.y) - bg(p.y)); }`,
    advS2: HEAD + VEL + `@group(0) @binding(3) var tS: texture_3d<f32>; @group(0) @binding(4) var tH: texture_3d<f32>; @group(0) @binding(5) var oS: texture_storage_3d<rgba16float, write>;
fn bg(y: f32) -> vec4f { let z = y * DX; return vec4f(thE(z), qE(z), 0.0, 0.0); }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let p = vec3f(g) + 0.5; let d = u.dt / DX; let q = back(p, d); let r = back(p, -d); let B = bg(p.y);
  let h = textureLoad(tH, g, 0) + B; var f = h + 0.5 * (textureLoad(tS, g, 0) + B - textureSampleLevel(tH, s, r / NF, 0.0) - bg(r.y));
  let b = vec3i(floor(q - 0.5)); var lo = vec4f(1e9); var hi = vec4f(-1e9);
  for (var c = 0; c < 8; c++) { let i = b + vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); let v = textureLoad(tS, wrap(i), 0) + bg(f32(clamp(i.y, 0, N.y - 1)) + 0.5); lo = min(lo, v); hi = max(hi, v); }
  f = clamp(f, lo, hi); textureStore(oS, g, f - B); }`,
    advV1: HEAD + VEL + `@group(0) @binding(3) var oV: texture_storage_3d<rgba16float, write>;
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let c = vec3f(g); let d = u.dt / DX;
  textureStore(oV, g, vec4f(vel(back(c + vec3f(0.0, 0.5, 0.5), d)).x, vel(back(c + vec3f(0.5, 0.0, 0.5), d)).y, vel(back(c + vec3f(0.5, 0.5, 0.0), d)).z, 0.0)); }`,
    advV2: HEAD + VEL + `@group(0) @binding(3) var tH: texture_3d<f32>; @group(0) @binding(4) var oV: texture_storage_3d<rgba16float, write>;
fn one(p: vec3f, off: vec3f, a: i32, g: vec3u) -> f32 { let d = u.dt / DX; let q = back(p, d); let r = back(p, -d); let h = textureLoad(tH, g, 0)[a];
  let f = h + 0.5 * (textureLoad(tV, g, 0)[a] - textureSampleLevel(tH, s, (r + off) / NF, 0.0)[a]); let b = vec3i(floor(q + off - 0.5)); var lo = 1e9; var hi = -1e9;
  for (var c = 0; c < 8; c++) { let v = textureLoad(tV, wrap(b + vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1)), 0)[a]; lo = min(lo, v); hi = max(hi, v); } return clamp(f, lo, hi); }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let c = vec3f(g);
  textureStore(oV, g, vec4f(one(c + vec3f(0.0, 0.5, 0.5), vec3f(0.5, 0.0, 0.0), 0, g), one(c + vec3f(0.5, 0.0, 0.5), vec3f(0.0, 0.5, 0.0), 1, g), one(c + vec3f(0.5, 0.5, 0.0), vec3f(0.0, 0.0, 0.5), 2, g), 0.0)); }`,
    // the ground's warm damp patches, a slow rain-out, then what is cloud and how buoyant it is (C: x buoyancy, y cloud water g/kg)
    thermo: HEAD + `@group(0) @binding(1) var tS: texture_3d<f32>; @group(0) @binding(2) var oS: texture_storage_3d<rgba16float, write>; @group(0) @binding(3) var oC: texture_storage_3d<rgba16float, write>;
@group(0) @binding(4) var<storage, read> blobs: array<vec4f>;
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let x = (vec3f(g) + 0.5) * DX; let z = x.y; var a = textureLoad(tS, g, 0);
  if (z < 450.0) { var w = 0.0; let W = NF * DX;
    for (var i = 0u; i < arrayLength(&blobs) / 2u; i++) { let b = blobs[2u * i]; let c = blobs[2u * i + 1u]; var d = abs(x.xz - b.xy); d = min(d, W.xz - d); w = max(w, b.w * exp(-dot(d, d) / (b.z * b.z)) * smoothstep(c.x, c.x + 90.0, u.t) * (1.0 - smoothstep(c.y - 90.0, c.y, u.t))); }
    let n = 0.35 + 1.3 * vn(vec3f(x.x / 330.0, u.t / 75.0, x.z / 330.0) + u.seed) * (0.5 + vn(vec3f(x.x / 140.0, u.t / 40.0, x.z / 140.0) + 9.0));
    let aim = w * n; a = vec4f(max(a.xy, mix(a.xy, vec2f(1.5, 1.7) * aim, u.dt / 45.0)), max(a.z, aim), 0.0); }
  let qt = max(a.y + qE(z), 0.0); let thl = a.x + thE(z); let qc = condense(thl, qt, z); let rain = max(qc - 1.8, 0.0) * u.dt / 500.0; a.y -= rain; a.x += 2.49 * rain / pif(z);
  let th = thl + 2.49 * qc / pif(z); let B = 9.81 * ((th - thE(z)) / thE(z) + 0.61e-3 * (qt - qc - qE(z)) - 1e-3 * qc);
  // (the clear air drifts back to the open sky's: what the tower lifts sinks over a hundred kilometres, not in this box beside it, where it
  // warmed and dried the air and ate the tower's foot)
  if (qc <= 0.0 && z > 450.0) { a = vec4f(a.xy * (1.0 - u.k3.y * u.dt), a.zw); }
  textureStore(oS, g, a); let pi = pif(z); let T0 = thl * pi; let qs0 = qsat(T0, pi); let ex = (qt - qs0) / (1.0 + 2.49 * qs0 * 5420.0 / (T0 * T0)); textureStore(oC, g, vec4f(B, qc, a.z, select(max(ex, -2.0), qc, qc > 0.0))); }`,
    force: HEAD + VEL + `@group(0) @binding(3) var tC: texture_3d<f32>; @group(0) @binding(4) var oV: texture_storage_3d<rgba16float, write>;
fn curl(i: vec3i) -> vec3f { let a = textureLoad(tV, wrap(i), 0); let x = textureLoad(tV, wrap(i - vec3i(1, 0, 0)), 0); let y = textureLoad(tV, wrap(i - vec3i(0, 1, 0)), 0); let z = textureLoad(tV, wrap(i - vec3i(0, 0, 1)), 0);
  return vec3f((a.z - y.z) - (a.y - z.y), (a.x - z.x) - (a.z - x.z), (a.y - x.y) - (a.x - y.x)); }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let i = vec3i(g); var v = textureLoad(tV, g, 0).xyz; let c0 = textureLoad(tC, g, 0); let c1 = textureLoad(tC, wrap(i - vec3i(0, 1, 0)), 0);
  v.y += u.dt * 0.5 * (c0.x + c1.x);
  // (vorticity confinement: the small eddies the grid wears away)
  let w = curl(i); let gx = vec3f(length(curl(i + vec3i(1, 0, 0))) - length(curl(i - vec3i(1, 0, 0))), length(curl(i + vec3i(0, 1, 0))) - length(curl(i - vec3i(0, 1, 0))), length(curl(i + vec3i(0, 0, 1))) - length(curl(i - vec3i(0, 0, 1))));
  v += u.k2.y * u.dt * cross(gx / (length(gx) + 1e-3), w) / DX * 10.0;
  // (small eddies where cloud and dry air mix, at its edge: strong enough to break a smooth head into billows, too small to tear it)
  let stir = u.k2.z * smoothstep(-0.4, 0.0, c0.w) * (1.0 - smoothstep(0.6, 1.6, c0.w)) * clamp(length(v) / 10.0, 0.0, 1.5);
  if (stir > 0.0) { let q = vec3f(g) + vec3f(0.0, u.t * 0.02, 0.0); let a = u.t / 28.0; let h = u.seed * 31.0;
    let n1 = vec3f(vn(q / 4.3 + vec3f(a, h, 0.0)), vn(q / 4.3 + vec3f(37.0, a, h)), vn(q / 4.3 + vec3f(h, 71.0, a))) - 0.5; let n2 = vec3f(vn(q / 8.9 + vec3f(a, 5.0, h)), vn(q / 8.9 + vec3f(h, a, 53.0)), vn(q / 8.9 + vec3f(19.0, h, a))) - 0.5;
    v += u.dt * stir * (n1 + u.k3.x * n2); }
  let z = f32(g.y) * DX; let sp = smoothstep(NF.y * DX - 1500.0, NF.y * DX - 200.0, z); v.y *= 1.0 - 0.1 * sp; if (g.y == 0u) { v.y = 0.0; }
  textureStore(oV, g, vec4f(v, 0.0)); }`,
    div: HEAD + VEL + `@group(0) @binding(3) var<storage, read_write> d: array<f32>;
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let i = vec3i(g); let a = textureLoad(tV, g, 0); let top = select(textureLoad(tV, i + vec3i(0, 1, 0), 0).y, 0.0, i.y == N.y - 1);
  d[g.x + g.y * ${NX}u + g.z * ${NX * NY}u] = textureLoad(tV, wrap(i + vec3i(1, 0, 0)), 0).x - a.x + top - a.y + textureLoad(tV, wrap(i + vec3i(0, 0, 1)), 0).z - a.z; }`,
    proj: HEAD + VEL + `@group(0) @binding(3) var<storage, read> p: array<f32>; @group(0) @binding(4) var oV: texture_storage_3d<rgba16float, write>;
fn at(i: vec3i) -> f32 { let j = wrap(i); return p[j.x + j.y * N.x + j.z * N.x * N.y]; }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let i = vec3i(g); let c = at(i); var v = textureLoad(tV, g, 0).xyz - vec3f(c - at(i - vec3i(1, 0, 0)), c - at(i - vec3i(0, 1, 0)), c - at(i - vec3i(0, 0, 1))); if (i.y == 0) { v.y = 0.0; } textureStore(oV, g, vec4f(v, 0.0)); }`,
    light: HEAD + `@group(0) @binding(1) var tC: texture_3d<f32>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var oL: texture_storage_3d<rgba16float, write>;
fn sig(p: vec3f) -> f32 { return u.res.w * pow(max(textureSampleLevel(tC, s, p / NF, 0.0).w, 0.0), 0.667); }
fn tau(p0: vec3f, d: vec3f, n: i32) -> f32 { var t = 0.6; var st = 1.0; var a = 0.0; for (var i = 0; i < n; i++) { let p = p0 + d * (t + 0.5 * st); if (any(p < vec3f(0.0)) || any(p > NF)) { break; } a += sig(p) * st * DX; t += st; st = min(st * 1.06, 4.0); } return a; }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let p = vec3f(g) + 0.5; textureStore(oL, g, vec4f(tau(p, u.sun.xyz, 56), tau(p, vec3f(0.0, 1.0, 0.0), 26), tau(p, normalize(vec3f(-u.sun.x, 0.5, -u.sun.z)), 20), 0.0)); }`,
    fine: HEAD + `@group(0) @binding(1) var tC: texture_3d<f32>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var tV: texture_3d<f32>; @group(0) @binding(4) var<storage, read_write> o: array<atomic<u32>>;
const M = vec3u(${NX * 2}, ${P.out?.[1] ?? 256}, ${NZ * 2}); const Y0 = ${P.out?.[0] ?? 0};
fn h3(i: vec3i, k: f32) -> vec3f { let q = vec3u(i + 4096); return vec3f(H(q + vec3u(u32(k))), H(q.yzx + vec3u(17u + u32(k))), H(q.zxy + vec3u(91u + u32(k)))); }
fn billow(p: vec3f, k: f32) -> f32 { let i = vec3i(floor(p)); let f = fract(p); var m = 9.0; for (var c = 0; c < 27; c++) { let o = vec3i(c % 3, (c / 3) % 3, c / 9) - 1; let d = vec3f(o) + h3(i + o, k) - f; m = min(m, dot(d, d)); } return 1.0 - min(m, 1.0); }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) { let p = vec3f(f32(g.x) + 0.5, f32(g.y) + 0.5, f32(g.z) + 0.5) * 0.5 + vec3f(0.0, f32(Y0), 0.0); let x = p * DX;
  let c = textureSampleLevel(tC, s, p / NF, 0.0).w; var w = c;
  let e = vec3f(1.0, 0.0, 0.0); let gr = vec3f(textureSampleLevel(tC, s, (p + e.xyy) / NF, 0.0).w - textureSampleLevel(tC, s, (p - e.xyy) / NF, 0.0).w, textureSampleLevel(tC, s, (p + e.yxy) / NF, 0.0).w - textureSampleLevel(tC, s, (p - e.yxy) / NF, 0.0).w, textureSampleLevel(tC, s, (p + e.yyx) / NF, 0.0).w - textureSampleLevel(tC, s, (p - e.yyx) / NF, 0.0).w);
  if (c > -2.5 && c < 2.5) { let inw = gr / (length(gr) + 0.05); let up = smoothstep(-1.0, 5.0, textureSampleLevel(tV, s, p / NF, 0.0).y);
    let b = vec3f(vn(x / 210.0), vn(x / 210.0 + 31.0), vn(x / 210.0 + 67.0)) - 0.5; let q = x + b * mix(260.0, 70.0, up);
    let b1 = billow(q / 300.0, 1.0); let b2 = billow(q / 130.0, 2.0); let b3 = billow(q / 60.0, 3.0); let h = 150.0 * (b1 - 0.66) + 75.0 * (b2 - 0.66) * smoothstep(0.35, 0.85, b1) + 36.0 * (b3 - 0.66) * smoothstep(0.3, 0.8, b2); let m = h * mix(0.55, 1.0, up) * u.k2.w; w = textureSampleLevel(tC, s, (p + inw * m / DX) / NF, 0.0).w; }
  let v = u32(255.0 * 0.42 * sqrt(clamp(w / 0.9, 0.0, 1.0))); let k = g.x + M.x * (g.y + M.y * g.z); if (v > 0u) { atomicOr(&o[k / 4u], v << (8u * (k % 4u))); } }
`,
    draw: HEAD + `@group(0) @binding(1) var tC: texture_3d<f32>; @group(0) @binding(2) var s: sampler; @group(0) @binding(3) var tL: texture_3d<f32>;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0); }
fn cubic(p: vec3f) -> f32 { let c = textureSampleLevel(tC, s, p / NF, 0.0).w; if (c < -0.8 || c > 1.0) { return c; }
  let q = p - 0.5; let i = floor(q); let f = q - i; let w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0; let w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0; let w3 = f * f * f / 6.0; let w2 = 1.0 - w0 - w1 - w3;
  let g0 = w0 + w1; let g1 = w2 + w3; let h0 = i - 0.5 + w1 / g0 + 0.0; let h1 = i + 1.5 + w3 / g1; var a = 0.0;
  for (var k = 0; k < 8; k++) { let o = vec3i(k & 1, (k >> 1) & 1, (k >> 2) & 1) == vec3i(1); let g = select(g0, g1, o); a += g.x * g.y * g.z * textureSampleLevel(tC, s, select(h0, h1, o) / NF, 0.0).w; } return a; }
fn hg(c: f32, g: f32) -> f32 { return (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }
fn sky(d: vec3f) -> vec3f { let e = max(d.y, 0.0); let c = dot(d, u.sun.xyz); return mix(vec3f(0.30, 0.30, 0.30), vec3f(0.035, 0.065, 0.15), pow(smoothstep(0.0, 0.45, e), 0.6)) + vec3f(0.5, 0.28, 0.12) * pow(max(c, 0.0), 6.0) * (1.0 - e); }
@fragment fn fs(@builtin(position) f: vec4f) -> @location(0) vec4f {
  let F = normalize(u.look.xyz - u.cam.xyz); let R = normalize(cross(F, vec3f(0.0, 1.0, 0.0))); let Up = cross(R, F); let q = (f.xy / u.res.xy * 2.0 - 1.0) * vec2f(1.0, -u.res.y / u.res.x) * u.cam.w;
  let d = normalize(F + R * q.x + Up * q.y); let inv = 1.0 / d; let a = -u.cam.xyz * inv; let b = (NF * DX - u.cam.xyz) * inv; let lo = min(a, b); let hi = max(a, b);
  var t = max(max(lo.x, lo.y), max(lo.z, 0.0)); let te = min(hi.x, min(hi.y, hi.z)); let st = DX * 0.45; t += st * fract(52.9829189 * fract(dot(f.xy, vec2f(0.06711056, 0.00583715))));
  var T = 1.0; var C = vec3f(0.0); let mu = dot(d, u.sun.xyz); let sunC = vec3f(1.0, 0.70, 0.44) * 11.0; let up = vec3f(0.16, 0.24, 0.42); let low = vec3f(0.26, 0.22, 0.20); var dist = 0.0;
  while (t < te && T > 0.004) { let p = (u.cam.xyz + d * t) / DX; let qc = cubic(p);
    if (qc > 0.004) { let sg = u.res.w * pow(qc, 0.667); let l = textureSampleLevel(tL, s, p / NF, 0.0); var e = 0.0; var A = 1.0; var B = 1.0; var G = 0.8;
      for (var o = 0; o < 6; o++) { e += B * exp(-A * l.x) * mix(hg(mu, G), hg(mu, -0.25 * G), 0.25); A *= 0.42; B *= 0.62; G *= 0.55; }
      let amb = up * (exp(-0.28 * l.y) * 0.8 + 0.2 * exp(-0.12 * l.y) + 0.35 * exp(-0.25 * l.z)) + low * 0.30 * exp(-0.1 * l.y);
      let S = sunC * e + amb; let sT = exp(-sg * st); let air = exp(-t * 2.6e-5); C += T * (1.0 - sT) * (S * air + vec3f(0.17, 0.20, 0.26) * (1.0 - air)); T *= sT; }
    t += st; }
  var c = C + T * sky(d); c *= u.sun.w; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return vec4f(pow(clamp(c, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2)), 1.0); }`,
  };
  // the multigrid's levels, on buffers
  const lev = []; for (let l = 0, a = [NX, NY, NZ]; l < 6 && a.every((v) => v % 1 === 0 && v >= 3); l++, a = a.map((v) => v / 2)) { const n = a[0] * a[1] * a[2], m = () => dev.createBuffer({ size: n * 4, usage: BU.STORAGE | BU.COPY_DST }); lev.push({ a, n, p: m(), d: m() }); }
  const G3 = (a, c = '') => `const M${c} = vec3i(${a.join(',')}); fn ix${c}(i: vec3i) -> i32 { let x = (i.x + M${c}.x) % M${c}.x; let z = (i.z + M${c}.z) % M${c}.z; let y = clamp(i.y, 0, M${c}.y - 1); return x + y * M${c}.x + z * M${c}.x * M${c}.y; }`;
  const NB = 'let s6 = p[ix(i+vec3i(1,0,0))]+p[ix(i-vec3i(1,0,0))]+p[ix(i+vec3i(0,1,0))]+p[ix(i-vec3i(0,1,0))]+p[ix(i+vec3i(0,0,1))]+p[ix(i-vec3i(0,0,1))];';
  const cp = (code) => { const m = dev.createShaderModule({ code }); return dev.createComputePipeline({ layout: 'auto', compute: { module: m, entryPoint: 'cs' } }); };
  const PP = Object.fromEntries(Object.entries(SRC).filter(([k]) => k !== 'draw').map(([k, c]) => [k, cp(c)]));
  for (const [l, v] of lev.entries()) {
    v.rb = [0, 1].map((c) => cp(`${G3(v.a)} @group(0) @binding(0) var<storage, read_write> p: array<f32>; @group(0) @binding(1) var<storage, read> d: array<f32>;
@compute @workgroup_size(4,4,4) fn cs(@builtin(global_invocation_id) g: vec3u) { var i = vec3i(g); i.x = 2 * i.x + ((i.y + i.z + ${c}) & 1); if (any(i >= M)) { return; } ${NB} let k = ix(i); p[k] = mix(p[k], (s6 - d[k]) / 6.0, 1.15); }`));
    if (l + 1 < lev.length) { const w = lev[l + 1];
      v.down = cp(`${G3(v.a)} ${G3(w.a, 'c')} @group(0) @binding(0) var<storage, read> p: array<f32>; @group(0) @binding(1) var<storage, read> d: array<f32>; @group(0) @binding(2) var<storage, read_write> o: array<f32>; @group(0) @binding(3) var<storage, read_write> e: array<f32>;
@compute @workgroup_size(4,4,4) fn cs(@builtin(global_invocation_id) g: vec3u) { let j = vec3i(g); if (any(j >= Mc)) { return; } var r = 0.0; for (var c = 0; c < 8; c++) { let i = 2 * j + vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); ${NB} let k = ix(i); r += d[k] - (s6 - 6.0 * p[k]); } let q = ixc(j); o[q] = 0.5 * r; e[q] = 0.0; }`);
      v.up = cp(`${G3(v.a)} ${G3(w.a, 'c')} @group(0) @binding(0) var<storage, read_write> p: array<f32>; @group(0) @binding(1) var<storage, read> e: array<f32>;
@compute @workgroup_size(4,4,4) fn cs(@builtin(global_invocation_id) g: vec3u) { let i = vec3i(g); if (any(i >= M)) { return; } let j = i / 2; let s = select(vec3i(-1), vec3i(1), (i & vec3i(1)) == vec3i(1)); var a = 0.0; for (var c = 0; c < 8; c++) { let o = vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); let w = select(vec3f(0.75), vec3f(0.25), o == vec3i(1)); a += w.x * w.y * w.z * e[ixc(j + o * s)]; } p[ix(i)] += a; }`); }
  }
  // the ground's patches: one place where a tower is fed again and again, small ones around it
  let sd = P.seed * 7919 + 1; const rnd = () => { sd = (sd * 1103515245 + 12345) % 2147483648; return sd / 2147483648; };
  const W = [NX * DX, NZ * DX], bl = [];
  for (let i = 0; i < P.main; i++) { const a = rnd() * 6.283, r = P.spread * Math.sqrt(rnd()), s = i * P.every * (0.7 + 0.6 * rnd()); bl.push(W[0] / 2 + Math.cos(a) * r, W[1] / 2 + Math.sin(a) * r, (480 + 620 * rnd()) * (P.girth ?? 1), (0.75 + 0.45 * rnd()) * (1 - (P.taper ?? 0) * (r / P.spread) ** 2), s, s + 420 + 500 * rnd(), 0, 0); }
  // (its foot: weaker, broader patches in a ring around it, each from its own time to the end: lower heads leaning on the tower. Ended sooner, the foot
  // shrank under a head still swelling)
  const lean = rnd() * 6.283; P.near ??= 900; P.far ??= 2900;
  for (let i = 0; i < (P.foot ?? 0); i++) { const a = rnd() < (P.side ?? 0.55) ? lean + (rnd() + rnd() - 1) * 1.5 : rnd() * 6.283, q = rnd(), r = P.near + (P.far - P.near) * q, s = (0.2 + 0.5 * rnd()) * P.steps * P.dt; bl.push(W[0] / 2 + Math.cos(a) * r, W[1] / 2 + Math.sin(a) * r, 520 + 480 * rnd(), (P.footup ?? 0.6) * (0.85 + 0.4 * rnd()) * (1 - 0.45 * q), s, P.steps * P.dt + 500 * rnd(), 0, 0); }
  for (let i = 0; i < P.small; i++) { const s = rnd() * 1100; bl.push(rnd() * W[0], rnd() * W[1], 260 + 330 * rnd(), 0.4 + 0.35 * rnd(), s, s + 300 + 500 * rnd(), 0, 0); }
  const bb = dev.createBuffer({ size: bl.length * 4, usage: BU.STORAGE | BU.COPY_DST }); dev.queue.writeBuffer(bb, 0, new Float32Array(bl));
  const view = (r) => r instanceof GPUTexture ? r.createView() : r instanceof GPUBuffer ? { buffer: r } : r;
  let enc, ps; const begin = () => { enc = dev.createCommandEncoder(); ps = enc.beginComputePass(); }, end = () => { ps.end(); dev.queue.submit([enc.finish()]); };
  const run = (p, r, n) => { ps.setPipeline(p); ps.setBindGroup(0, dev.createBindGroup({ layout: p.getBindGroupLayout(0), entries: r.map((x, i) => x && ({ binding: i, resource: view(x) })).filter(Boolean) })); ps.dispatchWorkgroups(...n.map((v) => Math.ceil(v / 4))); };
  const G = [NX, NY, NZ], half = (a) => [a[0] / 2 + 1, a[1], a[2]], K = P.k;
  const uni = (t, step, cam = [0, 0, 0, 1], look = [0, 0, 0, 0], sun = [1, 0, 0, 1], res = [1, 1, 0, P.sigma]) => dev.queue.writeBuffer(ub, 0, new Float32Array([t, P.dt, step, P.seed, ...cam, ...look, ...sun, ...res, K.gamma, K.q, K.qh, K.top, P.shear, P.conf, P.stir ?? 0, P.fine ?? 0, P.big ?? 0, P.open ?? 0, 0, 0]));
  uni(0, 0); begin(); run(PP.init, [ub, V0, S0], G); end();
  const vc = (l) => { const v = lev[l]; const gs = (n) => { for (let i = 0; i < n; i++) for (const c of [0, 1]) run(v.rb[c], [v.p, v.d], half(v.a)); }; if (l === lev.length - 1) { gs(12); return; } gs(2); run(v.down, [v.p, v.d, lev[l + 1].d, lev[l + 1].p], lev[l + 1].a); vc(l + 1); run(v.up, [v.p, lev[l + 1].p], v.a); gs(2); };
  const shots = {}, t0 = performance.now();
  const shoot = async (name, c) => {
    const w = c.w ?? 960, h = c.h ?? 720, a = c.az * Math.PI / 180, mid = [W[0] / 2, c.aim, W[1] / 2], cam = [mid[0] + Math.cos(a) * c.r, c.y, mid[2] + Math.sin(a) * c.r], el = 7 * Math.PI / 180, sa = c.sun * Math.PI / 180;
    uni(0, 0, [...cam, Math.tan(c.fov * Math.PI / 360)], [...mid, 0], [Math.cos(el) * Math.cos(sa), Math.sin(el), Math.cos(el) * Math.sin(sa), c.exp ?? 0.9], [w, h, 0, P.sigma]);
    begin(); run(PP.light, [ub, C, clampS, L], G); end();
    const m = dev.createShaderModule({ code: SRC.draw }), pipe = dev.createRenderPipeline({ layout: 'auto', vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] } });
    const o = dev.createTexture({ size: [w, h], format: 'rgba8unorm', usage: TU.RENDER_ATTACHMENT | TU.COPY_SRC }), e = dev.createCommandEncoder(), r = e.beginRenderPass({ colorAttachments: [{ view: o.createView(), loadOp: 'clear', storeOp: 'store' }] });
    r.setPipeline(pipe); r.setBindGroup(0, dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [ub, C, clampS, L].map((x, i) => ({ binding: i, resource: view(x) })) })); r.draw(3); r.end();
    const row = Math.ceil(w * 4 / 256) * 256, b = dev.createBuffer({ size: row * h, usage: BU.COPY_DST | BU.MAP_READ }); e.copyTextureToBuffer({ texture: o }, { buffer: b, bytesPerRow: row }, [w, h]); dev.queue.submit([e.finish()]);
    await b.mapAsync(1); const px = new Uint8ClampedArray(w * h * 4), s = new Uint8Array(b.getMappedRange()); for (let y = 0; y < h; y++) px.set(s.subarray(y * row, y * row + w * 4), y * w * 4);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); shots[name] = cv.toDataURL('image/png');
  };
  // how wide the cloud is seen at each height, from two sides (cells): what stands on a thin stem shows
  // (its widest stretch, over gaps of 3 cells: the crumbs around it don't count)
  const widest = (a) => { let best = 0, from = -1, last = -9; for (let i = 0; i < a.length; i++) if (a[i]) { if (i - last > 4) from = i; last = i; best = Math.max(best, i - from + 1); } return best; };
  const widths = {}, widthsNow = async () => { const row = Math.ceil(NX * 8 / 256) * 256, b = dev.createBuffer({ size: row * NY * NZ, usage: BU.COPY_DST | BU.MAP_READ }), e = dev.createCommandEncoder(); e.copyTextureToBuffer({ texture: C }, { buffer: b, bytesPerRow: row, rowsPerImage: NY }, [NX, NY, NZ]); dev.queue.submit([e.finish()]); await b.mapAsync(1);
    const u = new Uint16Array(b.getMappedRange()), h = row / 2, X = [], Z = []; for (let y = 0; y < NY; y++) { const x1 = new Uint8Array(NX), z1 = new Uint8Array(NZ); for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const v = u[(z * NY + y) * h + 4 * x + 3]; if (v < 0x8000 && v > 0x2e66) { x1[x] = 1; z1[z] = 1; } } X.push(widest(x1)); Z.push(widest(z1)); } b.destroy(); return [X, Z]; };
  let t = 0;
  for (let n = 1; n <= P.steps; n++) {
    uni(t, n); begin();
    run(PP.advS1, [ub, V0, smp, S0, S1], G); run(PP.advS2, [ub, V0, smp, S0, S1, ST], G); run(PP.advV1, [ub, V0, smp, V1], G); run(PP.advV2, [ub, V0, smp, V1, VT], G);
    run(PP.thermo, [ub, ST, S0, C, bb], G); run(PP.force, [ub, VT, null, C, V1], G);
    run(PP.div, [null, V1, null, lev[0].d], G); vc(0); if (P.cycles > 1) vc(0); run(PP.proj, [null, V1, null, lev[0].p, V0], G); end();
    t += P.dt; if (n % 8 === 0) await dev.queue.onSubmittedWorkDone();
    if (P.widths?.includes(n)) widths[n] = await widthsNow();
    if (P.at.includes(n)) for (const [k, c] of Object.entries(P.views)) await shoot(`${n}-${k}`, c);
    if (performance.now() - t0 > P.budget) { errs.push('stopped at step ' + n); for (const [k, c] of Object.entries(P.views)) await shoot(`${n}-${k}`, c); break; }
  }
  await dev.queue.onSubmittedWorkDone();
  if (P.raw) { const row = Math.ceil(NX * 8 / 256) * 256, get = async (t) => { const b = dev.createBuffer({ size: row * NY * NZ, usage: BU.COPY_DST | BU.MAP_READ }), e = dev.createCommandEncoder(); e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row, rowsPerImage: NY }, [NX, NY, NZ]); dev.queue.submit([e.finish()]); await b.mapAsync(1); return new Uint16Array(b.getMappedRange()); };
    const c = await get(C), v = await get(V0), o = new Uint16Array(2 * CELLS), h = row / 2; let k = 0;
    for (let z = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, k++) { const i = (z * NY + y) * h + 4 * x; o[k] = c[i + 3]; o[CELLS + k] = v[i + 1]; }
    const u8 = new Uint8Array(o.buffer); for (let i = 0; i < u8.length; i += 1 << 23) { let q = ''; const part = u8.subarray(i, i + (1 << 23)); for (let j = 0; j < part.length; j += 32768) q += String.fromCharCode.apply(null, part.subarray(j, j + 32768)); await window.__part(btoa(q)); } shots.raw = [NX, NY, NZ]; }
  if (P.out) { const M = [NX * 2, P.out[1], NZ * 2], size = M[0] * M[1] * M[2], b = dev.createBuffer({ size, usage: BU.STORAGE | BU.COPY_SRC }), rb = dev.createBuffer({ size, usage: BU.COPY_DST | BU.MAP_READ });
    uni(t, 0); begin(); run(PP.fine, [ub, C, smp, V0, b], M); ps.end(); enc.copyBufferToBuffer(b, 0, rb, 0, size); dev.queue.submit([enc.finish()]); await rb.mapAsync(1); const u8 = new Uint8Array(rb.getMappedRange());
    for (let i = 0; i < size; i += 1 << 23) { let q = ''; const part = u8.subarray(i, i + (1 << 23)); for (let j = 0; j < part.length; j += 32768) q += String.fromCharCode.apply(null, part.subarray(j, j + 32768)); await window.__part(btoa(q)); }
    shots.dims = M; }
  return { shots, widths, ms: performance.now() - t0, t, errs: errs.slice(0, 4) };
};
