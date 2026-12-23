#include "chunks/common.wgsl"

// A grown shape into its layer of the stock (render/stock.js), half as fine: the distance to its surface (m), NOUT slices of it. (reach: how far
// it goes in the shape's first channel; past that a tile of the sea has how much farther in its second: shaders/grow-out.wgsl)
const NOUT = 4;
struct Slices { @location(0) o0: f32, @location(1) o1: f32, @location(2) o2: f32, @location(3) o3: f32 }
fn at(p: vec2f, z: f32) -> f32 {
  let s = textureSampleLevel(tSim, sLin, vec3f(p, z + 0.5) / u.size.xyz, 0.0).rg;
  return select((s.r * 2.0 - 1.0) * u.size.w, u.size.w + u.beyond * s.g, u.beyond > 0.0 && s.r > 0.9999);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices { return Slices(at(pos.xy, f32(u.z0)), at(pos.xy, f32(u.z0 + 1)), at(pos.xy, f32(u.z0 + 2)), at(pos.xy, f32(u.z0 + 3))); }
