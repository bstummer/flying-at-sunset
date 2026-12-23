#include "chunks/bakepass.wgsl"

// NOUT slices of a block's distances out of the bake's scratch volume into the store of clouds to come (render/morph.js). Fragment xy: the store's texel.
struct Slices { @location(0) o0: f32, @location(1) o1: f32, @location(2) o2: f32, @location(3) o3: f32 }
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let c = vec2i(pos.xy) - u.tex0; return Slices(ldB(vec3i(c, u.z0)).x, ldB(vec3i(c, u.z0 + 1)).x, ldB(vec3i(c, u.z0 + 2)).x, ldB(vec3i(c, u.z0 + 3)).x);
}
