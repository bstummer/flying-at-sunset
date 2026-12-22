#include "chunks/grow.wgsl"

// The distance's end: the root (at most how.y cells), under 0 inside, plus how.z
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let i = vec3i(g0) + vec3i(0, 0, i32(u.size.w)); let m = vec3i(u.lv.xyz); if (any(i >= m)) { return; }
  let k = i.x + m.x * (i.y + m.y * i.z); let d = bGrP[k]; bGrP[k] = sign(d) * min(sqrt(abs(d)), u.how.y) + u.how.z;
}
