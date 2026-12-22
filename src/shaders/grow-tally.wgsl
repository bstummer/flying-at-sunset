#include "chunks/grow.wgsl"

// How much of each layer is cloud (cells), within how.x cells of the middle
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); if (any(vec3i(g) >= gN())) { return; }
  if (textureLoad(tGrS, g, 0).w > 0.02 && length(vec2f(g.xz) + 0.5 - 0.5 * u.n.xz) < u.how.x) { atomicAdd(&bGrTop[g.y], 1u); }
}
