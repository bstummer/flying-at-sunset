#include "chunks/grow.wgsl"

// The cloud as the bake reads it, two texels a word, rows of how.y words: the distance to its surface (how.x m either way in 8 bits) and how lively the air is there, or,
// over the sea past those how.x m, how much farther it is (of how.z m)
fn texel(i: vec3i) -> u32 {
  let m = vec3i(u.lv.xyz); if (i.x >= m.x) { return 0u; }
  let m0 = bGrP[i.x + m.x * (i.y + m.y * i.z)] * u.n.w; let d = clamp(m0 / u.how.x * 0.5 + 0.5, 0.0, 1.0);
  if (u.how.z > 0.0 && m0 >= u.how.x) { return 255u | (u32(clamp((m0 - u.how.x) / u.how.z, 0.0, 1.0) * 255.0) << 8u); }
  let v = clamp(0.35 + textureLoad(tGrV, i + vec3i(0, i32(u.lv.w), 0), 0).y / 9.0, 0.0, 1.0);
  return u32(d * 255.0 + 0.5) | (u32(v * 255.0 + 0.5) << 8u);
}
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let i = vec3i(g0) + vec3i(0, 0, i32(u.size.w)); let m = vec3i(u.lv.xyz); if (2 * i.x >= m.x || i.y >= m.y || i.z >= m.z) { return; }
  let x = vec3i(2 * i.x, i.y, i.z); bGrOut[i.x + i32(u.how.y) * (i.y + m.y * i.z)] = texel(x) | (texel(x + vec3i(1, 0, 0)) << 16u);
}
