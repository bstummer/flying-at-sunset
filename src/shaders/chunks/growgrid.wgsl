#include "grow.wgsl"

// The pressure's grids, each half as fine as the last, one after another in a buffer: lv, a level's cells and where it
// starts; lw, the next one's
fn cell(l: vec4f, i: vec3i) -> i32 { let m = vec3i(l.xyz); return i32(l.w) + (i.x + m.x) % m.x + clamp(i.y, 0, m.y - 1) * m.x + ((i.z + m.z) % m.z) * m.x * m.y; }
fn six(i: vec3i) -> f32 {
  return bGrP[cell(u.lv, i + vec3i(1, 0, 0))] + bGrP[cell(u.lv, i - vec3i(1, 0, 0))] + bGrP[cell(u.lv, i + vec3i(0, 1, 0))] + bGrP[cell(u.lv, i - vec3i(0, 1, 0))] + bGrP[cell(u.lv, i + vec3i(0, 0, 1))] + bGrP[cell(u.lv, i - vec3i(0, 0, 1))];
}
