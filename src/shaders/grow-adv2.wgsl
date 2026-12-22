#include "chunks/growflow.wgsl"

// The same, sharpened (MacCormack: what carrying the guess back again misses is put right, within what lay around)
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let p = vec3f(g) + 0.5; let d = u.now.y / u.n.w; let q = back(p, d); let r = back(p, -d); let B = openAir(p.y);
  let h = textureLoad(tGrH, g, 0) + B; var f = h + 0.5 * (textureLoad(tGrS, g, 0) + B - at3(tGrH, r) - openAir(r.y));
  let b = vec3i(floor(q - 0.5)); var lo = vec4f(1e9); var hi = vec4f(-1e9); let ny = gN().y;
  for (var c = 0; c < 8; c++) { let i = b + vec3i(c & 1, (c >> 1) & 1, (c >> 2) & 1); let v = textureLoad(tGrS, wrapN(i), 0) + openAir(f32(clamp(i.y, 0, ny - 1)) + 0.5); lo = min(lo, v); hi = max(hi, v); }
  f = clamp(f, lo, hi); textureStore(oGrow, g, f - B);
}
