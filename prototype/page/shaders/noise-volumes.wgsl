#include "chunks/noise.wgsl"
// The two noise volumes every renderer reads, 128 cells a side, tiling: oNoise (rgba: wispy low, wispy high, billowy low,
// billowy high) and oWarp (three smooth channels, for bending a lookup).

@group(0) @binding(0) var oNoise: texture_storage_3d<rgba8unorm, write>;
@group(0) @binding(1) var oWarp: texture_storage_3d<rgba8unorm, write>;
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let p = (vec3f(id) + 0.5) / 128.0;
  let wv = (vn3(p * 4.0, 4, 11) - 0.5) + 0.5 * (vn3(p * 8.0, 8, 12) - 0.5);
  let bl = fbmA(p * 4.0, 4, 1, 3, 0.5);
  let bh = fbmA(p * 10.0, 10, 2, 2, 0.5);
  let wl = fbmA((p + wv * 0.2) * 4.0, 4, 3, 3, 0.55);
  let wh = fbmA((p + wv * 0.1) * 10.0, 10, 4, 2, 0.55);
  textureStore(oNoise, id, vec4f(wl, wh, bl, bh) * 2.0);
  let v = vn3(p * 4.0, 4, 21) * 0.57 + vn3(p * 8.0, 8, 22) * 0.29 + vn3(p * 16.0, 16, 23) * 0.14;
  textureStore(oWarp, id, vec4f(v, 1.0));
}
