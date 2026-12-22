#include "chunks/growgrid.wgsl"

// The pressure that lets no air pile up: half a level's cells (now.x: which), from the others around them
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  var i = vec3i(g0) + vec3i(0, 0, i32(u.size.w)); i.x = 2 * i.x + ((i.y + i.z + i32(u.now.x)) & 1); if (any(i >= vec3i(u.lv.xyz))) { return; }
  let k = cell(u.lv, i); bGrP[k] = mix(bGrP[k], (six(i) - bGrD[k]) / 6.0, 1.15);
}
