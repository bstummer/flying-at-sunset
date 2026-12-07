#include "chunks/common.wgsl"

// The skin's packed domes (chunks/cloud.wgsl's domeAt), the prototype's tile (prototype/page/shaders/
// dome-tile.wgsl): 8 cells a side, u.size texels, a seed a channel. At a point the highest of the
// cells' domes (radius 0.34 to 0.94 cells about a random point of the cell), a rounded valley where
// two meet; 0 to under 1 (the reader divides by 0.94).
const VALLEY = 0.15;
fn domesAt(p: vec3f, seed: i32) -> f32 {
  let ip = vec3i(floor(p));
  let fp = p - floor(p);
  var m = 0.0;
  for (var k = -1; k <= 1; k++) { for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let h = pcg3d(vec3u(((ip + o) % 8 + 8) % 8 + vec3i(seed * 1013 + 4096)));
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
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let p = (vec3f(id) + 0.5) * (8.0 / u.size);
  textureStore(oDome, id, vec4f(domesAt(p, 41), domesAt(p, 48), domesAt(p, 55), domesAt(p, 62)));
}
