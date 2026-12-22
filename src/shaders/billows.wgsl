#include "chunks/common.wgsl"
#include "chunks/bakepass.wgsl"

// The large billows' first pass (BILLOWS1: 2.5 km swells) over NOUT slices of the bake's scratch volume,
// into the other (shaders/volumes.js), over the whole region baked (its outermost ring, from clamped
// neighbours, the second pass never reads)
struct Slices {
  @location(0) o0: vec4f,
  @location(1) o1: vec4f,
  @location(2) o2: vec4f,
  @location(3) o3: vec4f,
}
override SECOND = false;   // the second pass, into the scratch (towers go in after it: tower-in.wgsl)
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  var v: array<vec4f, NOUT>;
  for (var k = 0; k < NOUT; k++) { if (SECOND) { v[k] = passAt(vec2i(pos.xy), u.z0 + k, BILLOWS2); } else { v[k] = passAt(vec2i(pos.xy), u.z0 + k, BILLOWS1); } }
  return Slices(v[0], v[1], v[2], v[3]);
}
