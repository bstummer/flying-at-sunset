#include "chunks/common.wgsl"

// The skin's packed domes (chunks/cloud.wgsl's domeAt), the prototype's tile (prototype/page/shaders/
// dome-tile.wgsl): DOME_TILE cells a side, u.size texels, a seed a channel. At a point the highest of the
// cells' domes (radius 0.34 to 0.94 cells about a random point of the cell), a rounded valley where
// two meet; 0 to under 1 (the reader divides by 0.94).
const VALLEY = 0.15;
fn domesAt(p: vec3f, seed: i32) -> f32 {
  let n = i32(DOME_TILE);
  let ip = vec3i(floor(p));
  let fp = p - floor(p);
  var m = 0.0;
  for (var k = -1; k <= 1; k++) { for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let h = pcg3d(vec3u(((ip + o) % n + n) % n + vec3i(seed * 1013 + 4096)));
    let rad = 0.34 + 0.6 * f32(pcg3d(h).x) * (1.0 / 4294967296.0);
    let v = vec3f(o) + vec3f(h) * (1.0 / 4294967296.0) - fp;
    let q = 1.0 - dot(v, v) / (rad * rad);
    if (q <= 0.0) { continue; }
    let w = rad * sqrt(q);
    let ke = max(min(VALLEY, 2.0 * w), 1e-5);
    let t = saturate(0.5 + 0.5 * (w - m) / ke);
    m = mix(m, w, t) + ke * t * (1.0 - t);
  } } }
  return m;
}
// smooth value noise, three channels, its lattice repeating after per points
fn vn3(p: vec3f, per: i32, seed: i32) -> vec3f {
  let ip = vec3i(floor(p));
  let f = p - floor(p);
  let w = f * f * (3.0 - 2.0 * f);
  var acc = vec3f(0.0);
  for (var k = 0; k <= 1; k++) { for (var j = 0; j <= 1; j++) { for (var i = 0; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let wt = mix(1.0 - w.x, w.x, f32(i)) * mix(1.0 - w.y, w.y, f32(j)) * mix(1.0 - w.z, w.z, f32(k));
    acc += wt * hash33(vec3u(((ip + o) % per + per) % per + vec3i(seed * 1013 + 4096)));
  } } }
  return acc;
}
// the lattice bent out of its rows (the prototype's domeBend, 0.3: up to 0.3 cells each way, over
// about a cell), in the tile's period: rows of domes the eye would follow
const BEND = 0.3;
fn bent(p: vec3f, seed: i32) -> vec3f {
  let v = vn3(p * (8.0 / DOME_TILE), 8, seed + 1) * 0.57 + vn3(p * (16.0 / DOME_TILE), 16, seed + 2) * 0.29 + vn3(p * (32.0 / DOME_TILE), 32, seed + 3) * 0.14;
  return p + 2.0 * BEND * (v - 0.5);
}
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let p = (vec3f(id) + 0.5) * (DOME_TILE / u.size);
  textureStore(oDome, id, vec4f(domesAt(bent(p, 41), 41), domesAt(bent(p, 48), 48), domesAt(bent(p, 55), 55), domesAt(bent(p, 62), 62)));
}
