// The growing of a tower's cloud (shaders/grow.js): its grid, the air around it, noise, and the velocity's lookups.
// The grid is a box of N cells of DX m in the corner of textures that may be larger; round it the pressure wraps, the lookups
// stop at its sides. Heights from the ground, 1130 m under the sea of clouds.
const ZI = 1000.0;   // the damp layer's top, the clouds' base (m)
fn gN() -> vec3i { return vec3i(u.n.xyz); }
fn wrapN(i: vec3i) -> vec3i { let n = gN(); return vec3i((i.x + n.x) % n.x, clamp(i.y, 0, n.y - 1), (i.z + n.z) % n.z); }
fn hashN(h: vec3u) -> f32 { var v = h * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> vec3u(16u); v.x += v.y * v.z; return f32(v.x) / 4294967296.0; }
fn vn(p: vec3f) -> f32 {
  let i = vec3i(floor(p)); let f = fract(p); let w = f * f * (3.0 - 2.0 * f); var a = 0.0;
  for (var c = 0; c < 8; c++) { let o = vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); let q = select(1.0 - w, w, o == vec3i(1)); a += q.x * q.y * q.z * hashN(vec3u(i + o + 4096)); }
  return a;
}
// the open air: its potential temperature (K) and damp (g/kg) at a height
// (over a tile of the sea, u.sea.z its deck's top: damp air well mixed up to there, then a lid of warmer, drier air)
fn thE(z: f32) -> f32 { if (u.sea.z > 0.0) { let h = z - u.sea.z; return 300.0 + u.sea.w * smoothstep(0.0, 150.0, h) + max(h, 0.0) * u.air.x * 1e-3; } return 300.0 + max(z - ZI, 0.0) * u.air.x * 1e-3 + max(z - u.air.w, 0.0) * 9e-3; }
fn qE(z: f32) -> f32 { if (u.sea.z > 0.0) { let h = z - u.sea.z; return u.air.y * exp(-max(h, 0.0) / u.air.z) - u.air.w * smoothstep(0.0, 150.0, h); } return u.air.y * exp(-max(z - ZI, 0.0) / u.air.z) * (1.0 - 0.45 * smoothstep(4000.0, 8000.0, z)) * (1.0 - 0.88 * smoothstep(7000.0, 10500.0, z)); }   // (drier high up, or the open air there were cloud)
fn openAir(y: f32) -> vec4f { let z = y * u.n.w; return vec4f(thE(z), qE(z), 0.0, 0.0); }
// a texture of the grid at a place in cells (a cell's centre at + 0.5)
fn at3(t: texture_3d<f32>, p: vec3f) -> vec4f { return textureSampleLevel(t, sLin, clamp(p, vec3f(0.5), u.n.xyz - 0.5) / u.size.xyz, 0.0); }
