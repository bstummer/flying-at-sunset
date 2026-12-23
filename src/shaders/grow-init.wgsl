#include "chunks/grow.wgsl"

// Still, damp air under a wind that grows with height, a little uneven
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let z = (f32(g.y) + 0.5) * u.n.w; let sh = u.how.x * smoothstep(800.0, 9000.0, z);
  textureStore(oGrow, g, vec4f(sh, 0.0, 0.35 * sh, 0.0));
  let r = vn((vec3f(g) + vec3f(u.sea.x, 0.0, u.sea.y) / u.n.w) * 0.35 + u.now.z * 17.0) - 0.5; textureStore(oGrow2, g, vec4f(0.3 * r, 0.4 * r * exp(-max(z - 900.0, 0.0) / 3000.0), 0.0, 0.0));
}
