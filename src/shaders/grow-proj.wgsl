#include "chunks/grow.wgsl"

// The wind the pressure leaves
fn pr(i: vec3i) -> f32 { let j = wrapN(i); let n = gN(); return bGrP[j.x + j.y * n.x + j.z * n.x * n.y]; }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let i = vec3i(g); let c = pr(i);
  var v = textureLoad(tGrV, g, 0).xyz - vec3f(c - pr(i - vec3i(1, 0, 0)), c - pr(i - vec3i(0, 1, 0)), c - pr(i - vec3i(0, 0, 1))); if (i.y == 0) { v.y = 0.0; }
  textureStore(oGrow, g, vec4f(v, 0.0));
}
