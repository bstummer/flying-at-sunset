#include "chunks/grow.wgsl"

// A coarse grid's wind and air onto one twice as fine (n, size: the coarse one's; size.w: the first layer written)
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let c = vec3f(g) * 0.5; let m = vec3f(0.25);
  textureStore(oGrow, g, vec4f(at3(tGrV, c + vec3f(0.5, m.y, m.z)).x, at3(tGrV, c + vec3f(m.x, 0.5, m.z)).y, at3(tGrV, c + vec3f(m.x, m.y, 0.5)).z, 0.0));
  textureStore(oGrow2, g, at3(tGrS, c + m));
}
