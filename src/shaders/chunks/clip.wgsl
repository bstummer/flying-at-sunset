#include "atmo.wgsl"

// The clipmaps (render/stream.js): the clouds' constants, the level a sample uses, the distance to
// the large shapes, the column data (shaders/cloud.js). (INV2R, a height's rise with distance on
// the curved planet: atmo.wgsl)
const SEA_BASE = 520.0;
const EDGE_W = 80.0;        // soft boundary thickness (m)
const LIGHT_NEAR = 1358.0;  // how far the trace's light march looks toward the sun through the billows; the far clouds' shadow starts there (lightPath's farM; past the sun map, the shadow volume's)
const LIGHT_REACH = 6277.0; // how far it follows the cloud it is in (the large shapes alone); the shadow volume's own cloud starts there
fn lvMargin(l: i32) -> f32 { return select(select(select(700.0, 320.0, l == 2), 260.0, l == 1), 80.0, l == 0); }   // interpolation error of each level

fn inLv(xz: vec2f, l: i32) -> bool { let v = u.lvV[l]; return xz.x > v.x && xz.y > v.y && xz.x < v.z && xz.y < v.w; }
// the finest level, from l on, whose window holds a place
fn levelIn(xz: vec2f, l0: i32) -> i32 {
  var l = l0;
  if (l == 0 && !inLv(xz, 0)) { l = 1; }
  if (l == 1 && !inLv(xz, 1)) { l = 2; }
  if (l == 2 && !inLv(xz, 2)) { l = 3; }
  return l;
}
// the clipmap level for a sample at distance t; coarser outside a window (L0's reaches 14 km from the camera even while it
// shifts, L1's 44 km, L2's 96), and how much of the next one's clouds is mixed in on the way there and at L0's window's edge (cloudAt,
// chunks/cloud.wgsl; taken from the one or the other ray by ray, a cloud that differs between them was a lattice that shimmered;
// L1's towers are fatter, from cells of 256 m: handed over nearer, they hid what stands behind them)
fn levelAt(xz: vec2f, t: f32) -> i32 { return levelIn(xz, select(select(select(3, 2, t < 96000.0), 1, t < 43500.0), 0, t < 15600.0)); }
fn nextLevel(xz: vec2f, l: i32, t: f32) -> f32 {
  if (t < 13000.0) { return 0.0; }
  if (l == 0) {
    let v = u.lvV[0];
    let e = min(min(xz.x - v.x, v.z - xz.x), min(xz.y - v.y, v.w - xz.y));
    return max(smoothstep(14400.0, 15600.0, t), 1.0 - smoothstep(0.0, 900.0, e));
  }
  return select(select(0.0, smoothstep(88000.0, 96000.0, t), l == 2), smoothstep(41000.0, 43500.0, t), l == 1);
}
// where p lies in the far levels' texture (they share it: lvF, a level's first layer and the heights it holds)
fn farUVW(p: vec3f, l: i32) -> vec3f { let a = u.lvA[l]; let f = u.lvF[l - 2]; return vec3f(p.x * a.x + a.y, p.z * a.x + a.z, clamp(p.y * a.w + f.x, f.y, f.z)); }
// distance to the large shapes (no billows yet) in level l
fn macroAt(p: vec3f, l: i32) -> f32 {
  if (l >= 2) {
    if (l == 3 && !inLv(p.xz, 3)) { return 20000.0; }
    return textureSampleLevel(tFar, sVol, farUVW(p, l), 0.0).r;
  }
  let a = u.lvA[l];
  let uvw = vec3f(p.x * a.x + a.y, p.z * a.x + a.z, p.y * a.w);
  if (l == 0) { return textureSampleLevel(tVol0, sVol, uvw, 0.0).r; }
  return textureSampleLevel(tVol1, sVol, uvw, 0.0).r;
}
// column data: sea surface with heaps, billow strength, fine billows, sea level without heaps (the far levels, whose clouds are all grown,
// have none: only the older shapes' billows ask)
fn colAt(xz: vec2f, l: i32) -> vec4f {
  if (l >= 2) { return vec4f(0.0); }
  let a = u.lvA[l];
  let uv = vec2f(xz.x * a.x + a.y, xz.y * a.x + a.z);
  if (l == 0) { return textureSampleLevel(tCol0, sRep, uv, 0.0); }
  return textureSampleLevel(tCol1, sRep, uv, 0.0);
}
