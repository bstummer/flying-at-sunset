#include "chunks/bakepass.wgsl"

// NOUT slices of a block out of the bake's scratch volume (shaders/volumes.js) into its level: the distances, and how lively.
// Fragment xy is the level's texel.
struct Slices {
  @location(0) o0: f32,
  @location(1) o1: f32,
  @location(2) o2: f32,
  @location(3) o3: f32,
  @location(4) l0: f32,
  @location(5) l1: f32,
  @location(6) l2: f32,
  @location(7) l3: f32,
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let c = vec2i(pos.xy) - u.tex0; let a = ldB(vec3i(c, u.z0)); let b = ldB(vec3i(c, u.z0 + 1)); let d = ldB(vec3i(c, u.z0 + 2)); let e = ldB(vec3i(c, u.z0 + 3));
  return Slices(a.x, b.x, d.x, e.x, a.y, b.y, d.y, e.y);
}
