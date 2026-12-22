#include "chunks/growgrid.wgsl"

// What a level's pressure leaves over, onto the next coarser
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let j = vec3i(g0) + vec3i(0, 0, i32(u.size.w)); if (any(j >= vec3i(u.lw.xyz))) { return; }
  var r = 0.0; for (var c = 0; c < 8; c++) { let i = 2 * j + vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); let k = cell(u.lv, i); r += bGrD[k] - (six(i) - 6.0 * bGrP[k]); }
  let q = cell(u.lw, j); bGrD[q] = 0.5 * r; bGrP[q] = 0.0;
}
