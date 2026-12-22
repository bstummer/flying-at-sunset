#include "chunks/growgrid.wgsl"

// The coarser level's answer added to a level's
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let i = vec3i(g0) + vec3i(0, 0, i32(u.size.w)); if (any(i >= vec3i(u.lv.xyz))) { return; }
  let j = i / 2; let s = select(vec3i(-1), vec3i(1), (i & vec3i(1)) == vec3i(1)); var a = 0.0;
  for (var c = 0; c < 8; c++) { let o = vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); let w = select(vec3f(0.75), vec3f(0.25), o == vec3i(1)); a += w.x * w.y * w.z * bGrP[cell(u.lw, j + o * s)]; }
  bGrP[cell(u.lv, i)] += a;
}
