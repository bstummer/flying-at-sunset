#include "chunks/growflow.wgsl"

// The air's warmth and damp (against the open air's at its height) carried along the wind: the first guess
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let p = vec3f(g) + 0.5; let q = back(p, u.now.y / u.n.w);
  textureStore(oGrow, g, at3(tGrS, q) + openAir(q.y) - openAir(p.y));
}
