#include "chunks/common.wgsl"

// The next mip level of the skin's dome tile (render/setup.js): each texel the mean of the eight
// below it, u.size a side
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= vec3u(u32(u.size)))) { return; }
  var s = vec4f(0.0);
  for (var k = 0u; k < 8u; k++) { s += textureLoad(tSrc3, id * 2u + vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u), 0); }
  textureStore(oDome, id, s * 0.125);
}
