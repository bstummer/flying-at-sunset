#include "chunks/grow.wgsl"

// What more air leaves a cell than comes in
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let i = vec3i(g); let n = gN(); if (any(i >= n)) { return; }
  let a = textureLoad(tGrV, g, 0); var top = 0.0; if (i.y < n.y - 1) { top = textureLoad(tGrV, i + vec3i(0, 1, 0), 0).y; }
  bGrD[i.x + i.y * n.x + i.z * n.x * n.y] = textureLoad(tGrV, wrapN(i + vec3i(1, 0, 0)), 0).x - a.x + top - a.y + textureLoad(tGrV, wrapN(i + vec3i(0, 0, 1)), 0).z - a.z;
}
