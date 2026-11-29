#include "chunks/noise.wgsl"
// The deck under the cloud in the surface renderer: a stand-in for the piece's sea of cloud, its top's height (m) over a tile.

@group(0) @binding(0) var oDeck: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let p = vec3f((vec2f(id.xy) + 0.5) / 1024.0, 0.37);
  let a = allig(vec3f(p.xy * 7.0, 0.37), 7, 31);
  let b = allig(vec3f(p.xy * 19.0, 0.61), 19, 32);
  let c = allig(vec3f(p.xy * 53.0, 0.13), 53, 33);
  let s = vn3(vec3f(p.xy * 4.0, 0.5), 4, 34).x;
  let h = 1500.0 + 500.0 * s + 900.0 * a + 380.0 * b + 130.0 * c;
  textureStore(oDeck, id.xy, vec4f(h, 0.0, 0.0, 1.0));
}
