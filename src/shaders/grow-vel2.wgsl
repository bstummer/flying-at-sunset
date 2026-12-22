#include "chunks/growflow.wgsl"

// The same, sharpened (as the air's warmth, grow-adv2.wgsl)
fn one(p: vec3f, off: vec3f, a: i32, g: vec3u) -> f32 {
  let d = u.now.y / u.n.w; let q = back(p, d); let r = back(p, -d); let h = textureLoad(tGrH, g, 0)[a];
  let f = h + 0.5 * (textureLoad(tGrV, g, 0)[a] - at3(tGrH, r + off)[a]); let b = vec3i(floor(q + off - 0.5)); var lo = 1e9; var hi = -1e9;
  for (var c = 0; c < 8; c++) { let v = textureLoad(tGrV, wrapN(b + vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1)), 0)[a]; lo = min(lo, v); hi = max(hi, v); }
  return clamp(f, lo, hi);
}
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let c = vec3f(g);
  textureStore(oGrow, g, vec4f(one(c + vec3f(0.0, 0.5, 0.5), vec3f(0.5, 0.0, 0.0), 0, g), one(c + vec3f(0.5, 0.0, 0.5), vec3f(0.0, 0.5, 0.0), 1, g), one(c + vec3f(0.5, 0.5, 0.0), vec3f(0.0, 0.0, 0.5), 2, g), 0.0));
}
