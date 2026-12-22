#include "chunks/common.wgsl"
#include "chunks/bakepass.wgsl"

// NOUT slices of a block of a clipmap level out of the bake's scratch volume (shaders/volumes.js): its
// distance after the large billows' second pass (BILLOWS2: 1 km billows, mostly on the first pass's
// crests), or as it is in a level without them (u.passes 0), and its billows' size and liveliness.
// Fragment xy is the level's texel.
struct Slices {
  @location(0) o0: f32,
  @location(1) o1: f32,
  @location(2) o2: f32,
  @location(3) o3: f32,
  @location(4) b0: vec2f,
  @location(5) b1: vec2f,
  @location(6) b2: vec2f,
  @location(7) b3: vec2f,
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let c = vec2i(pos.xy) - u.tex0 + u.margin;
  var v: array<vec4f, NOUT>;
  for (var k = 0; k < NOUT; k++) {
    if (u.passes == 0) { v[k] = ldB(vec3i(c, u.z0 + k)); }
    else { v[k] = passAt(c, u.z0 + k, BILLOWS2); }
  }
  let bs = vec2f(1.0 / BS_MOST, 1.0);
  return Slices(v[0].x, v[1].x, v[2].x, v[3].x, v[0].yz * bs, v[1].yz * bs, v[2].yz * bs, v[3].yz * bs);
}
