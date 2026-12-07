#include "billows.wgsl"

// A pass of the large billows over the bake's scratch volume (tBake; shaders/volumes.js), as the
// prototype's bake runs one: the distance's gradient from its neighbours (clamped to the region and the
// volume), the billows' size and liveliness carried over. Scratch column c is the block's c - u.margin.
const NOUT = 4;   // (slices a pass)
fn ldB(c: vec3i) -> vec4f { return textureLoad(tBake, clamp(c, vec3i(0), vec3i(u.region - 1, u.nz - 1)), 0); }
fn passAt(c: vec2i, z: i32, b: Billows) -> vec4f {
  let x = vec3i(c, z);
  let v = ldB(x);
  // (far from any surface the field only bounds the distance: left as it is)
  if (abs(v.x) > 2500.0) { return v; }
  let g = vec3f((ldB(x + vec3i(1, 0, 0)).x - ldB(x - vec3i(1, 0, 0)).x) / u.cellH,
                (ldB(x + vec3i(0, 0, 1)).x - ldB(x - vec3i(0, 0, 1)).x) / u.cellV,
                (ldB(x + vec3i(0, 1, 0)).x - ldB(x - vec3i(0, 1, 0)).x) / u.cellH) * 0.5;
  let f = c - u.margin;
  let p = vec3f(u.org.x + (f32(f.x) + 0.5) * u.cellH, (f32(z) + 0.5) * u.cellV, u.org.y + (f32(f.y) + 0.5) * u.cellH);
  // (the billows' strength: the column's, where 1.45 is a tower's)
  let s = textureLoad(tCol, (u.tex0 + f + u.n) % u.n, 0).g / 1.45;
  return vec4f(clamp(billowed(v.x, g, p, v.z, s, v.y, b), -u.maxD, u.maxD), v.yzw);
}
