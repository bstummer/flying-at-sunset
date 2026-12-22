#include "chunks/growflow.wgsl"

// The wind carried along itself: the first guess
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let c = vec3f(g); let d = u.now.y / u.n.w;
  textureStore(oGrow, g, vec4f(vel(back(c + vec3f(0.0, 0.5, 0.5), d)).x, vel(back(c + vec3f(0.5, 0.0, 0.5), d)).y, vel(back(c + vec3f(0.5, 0.5, 0.0), d)).z, 0.0));
}
