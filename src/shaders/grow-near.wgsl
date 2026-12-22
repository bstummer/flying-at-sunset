#include "chunks/grow.wgsl"

// A pass of the distance along an axis (how.x), how.y cells each way: from bGrP into bGrD (squared, the cell's own sign kept). The axes: x, up, z
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let i = vec3i(g0) + vec3i(0, 0, i32(u.size.w)); let m = vec3i(u.lv.xyz); if (any(i >= m)) { return; }
  let a = i32(u.how.x); let st = array<i32, 3>(1, m.x, m.x * m.y)[a]; let k = i.x + m.x * (i.y + m.y * i.z); let W = i32(u.how.y); let own = bGrP[k]; var d = abs(own);
  for (var o = max(-W, -i[a]); o <= min(W, m[a] - 1 - i[a]); o++) { d = min(d, abs(bGrP[k + o * st]) + f32(o * o)); }
  bGrD[k] = select(d, -d, own < 0.0);
}
