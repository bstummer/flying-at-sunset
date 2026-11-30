#include "chunks/noise.wgsl"
// The packed domes of the field medium's skin (chunks/medium-field.wgsl), baked once into a tile the renderers read in one
// look-up a size: 128 texels a side over 8 cells of the lattice, which repeats after them; in each channel the domes of
// another seed (one a size). A dome's height at a point, as the surface renderer's domesAt has it: the highest of the
// cells' domes there (a dome of radius 0.34 to 0.94 cells about a random point of its cell), with a rounded valley where
// two meet. Stored as drawn (0 to under 1); the reader divides by 0.94.

@group(0) @binding(0) var oDome: texture_storage_3d<rgba8unorm, write>;
const VALLEY = 0.15;
fn domesAt(p: vec3f, seed: i32) -> f32 {
  let ip = vec3i(floor(p));
  let fp = p - floor(p);
  var m = 0.0;
  for (var k = -1; k <= 1; k++) { for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let h = cellHash(ip + o, 8, seed);
    let rad = 0.34 + 0.6 * f32(pcg3d(h).x) * U32;
    let v = vec3f(o) + vec3f(h) * U32 - fp;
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
  let p = (vec3f(id) + 0.5) / 16.0;
  textureStore(oDome, id, vec4f(domesAt(p, 41), domesAt(p, 48), domesAt(p, 55), domesAt(p, 62)));
}
