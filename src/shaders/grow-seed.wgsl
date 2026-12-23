#include "chunks/grow.wgsl"

// The start of a distance (cells): the cells beside where a field crosses 0 (over 0: inside) take their own, by the field's slope, squared; the rest
// none yet; under 0 inside. The field: the cloud's water (how.x 0; all of it cloud under layer how.w), or how.y times the distance made before, plus how.z. (lv: the box's cells, lv.w its first
// layer up in the grid)
fn fld(i: vec3i) -> f32 {
  if (u.how.x < 0.5) { let w = textureLoad(tGrS, i + vec3i(0, i32(u.lv.w), 0), 0).w - 0.02; return select(w, max(w, 0.5 * (u.how.w - f32(i.y))), u.how.w > 0.0); }
  let m = vec3i(u.lv.xyz); return u.how.y * bGrP[i.x + m.x * (i.y + m.y * i.z)] + u.how.z;
}
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let i = vec3i(g0) + vec3i(0, 0, i32(u.size.w)); let m = vec3i(u.lv.xyz); if (any(i >= m)) { return; }
  let w = fld(i); let s = w > 0.0; var d = 1e9;
  if (all(i > vec3i(0)) && all(i < m - 1)) {
    var c = false; var g = 0.0;
    for (var a = 0; a < 3; a++) { var e = vec3i(0); e[a] = 1; let p = fld(i + e); let q = fld(i - e); if ((p > 0.0) != s || (q > 0.0) != s) { c = true; } let h = max(abs(p - w), abs(w - q)); g += h * h; }
    if (c) { let e = min(abs(w) / sqrt(g + 1e-9), 0.87); d = max(e * e, 1e-6); }
  }
  bGrD[i.x + m.x * (i.y + m.y * i.z)] = select(d, -d, s);
}
