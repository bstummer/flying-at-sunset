#include "atmo.wgsl"

// The clipmaps (render/stream.js): the clouds' constants, the level a sample uses, the distance to
// the large shapes, the column data (shaders/cloud.js). (INV2R, a height's rise with distance on
// the curved planet: atmo.wgsl)
const SEA_BASE = 520.0;
const EDGE_W = 80.0;        // soft boundary thickness (m)
const LIGHT_NEAR = 1358.0;  // how far the trace's light march looks toward the sun through the billows; the far clouds' shadow starts there (lightPath's farM; past the sun map, the shadow volume's)
const LIGHT_REACH = 6277.0; // how far it follows the cloud it is in (the large shapes alone); the shadow volume's own cloud starts there
fn lvMargin(l: i32) -> f32 { return select(select(750.0, 260.0, l == 1), 80.0, l == 0); }   // interpolation error of each level

fn inLv(xz: vec2f, l: i32) -> bool { let v = u.lvV[l]; return xz.x > v.x && xz.y > v.y && xz.x < v.z && xz.y < v.w; }
// the clipmap level for a sample at distance t; coarser outside a window (L0's reaches 14 km from the camera even while it
// shifts, L1's 44 km), and how much of the next one's clouds is mixed in on the way there and at L0's window's edge (cloudAt,
// chunks/cloud.wgsl; taken from the one or the other ray by ray, a cloud that differs between them was a lattice that shimmered;
// L1's towers are fatter, from cells of 256 m: handed over nearer, they hid what stands behind them)
fn levelAt(xz: vec2f, t: f32) -> i32 {
  var l = 2;
  if (t < 15600.0) { l = 0; } else if (t < 43500.0) { l = 1; }
  if (l == 0 && !inLv(xz, 0)) { l = 1; }
  if (l == 1 && !inLv(xz, 1)) { l = 2; }
  return l;
}
fn nextLevel(xz: vec2f, l: i32, t: f32) -> f32 {
  if (t < 13000.0) { return 0.0; }
  if (l == 0) {
    let v = u.lvV[0];
    let e = min(min(xz.x - v.x, v.z - xz.x), min(xz.y - v.y, v.w - xz.y));
    return max(smoothstep(14400.0, 15600.0, t), 1.0 - smoothstep(0.0, 900.0, e));
  }
  return select(0.0, smoothstep(41000.0, 43500.0, t), l == 1);
}
// distance to the large shapes (no billows yet) in level l
fn macroAt(p: vec3f, l: i32) -> f32 {
  let a = u.lvA[l];
  let uvw = vec3f(p.x * a.x + a.y, p.z * a.x + a.z, p.y * a.w);
  if (l == 0) { return textureSampleLevel(tVol0, sVol, uvw, 0.0).r; }
  if (l == 1) { return textureSampleLevel(tVol1, sVol, uvw, 0.0).r; }
  if (!inLv(p.xz, 2)) { return 20000.0; }
  return textureSampleLevel(tVol2, sVol, uvw, 0.0).r;
}
// column data: sea surface with heaps, billow strength, fine billows, sea level without heaps
fn colAt(xz: vec2f, l: i32) -> vec4f {
  let a = u.lvA[l];
  let uv = vec2f(xz.x * a.x + a.y, xz.y * a.x + a.z);
  if (l == 0) { return textureSampleLevel(tCol0, sRep, uv, 0.0); }
  if (l == 1) { return textureSampleLevel(tCol1, sRep, uv, 0.0); }
  return textureSampleLevel(tCol2, sRep, uv, 0.0);
}
