#include "chunks/common.wgsl"
#include "chunks/noise3d.wgsl"

// the detail: Worley and Perlin noise for the wispy erosion (r, g), the fine billows (b, a)
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g: vec3u) {
  if (any(g >= vec3u(u32(u.size)))) { return; }
  let p = (vec3f(g) + 0.5) / u.size;
  let w1 = 1.0 - worley(p, u.cells.x, 5u);
  let w2 = 1.0 - worley(p, u.cells.y, 6u);
  let w3 = 1.0 - worley(p, u.cells.z, 7u);
  let wf = saturate(w1 * 0.6 + w2 * 0.28 + w3 * 0.12);
  var pf = 0.0;
  var amp = 0.5;
  var per = u.cells.x;
  for (var k = 0; k < 4; k++) { pf += amp * perlin(p * per, per, u32(9 + k)); amp *= 0.5; per *= 2.0; }
  pf = saturate(pf * 0.9 + 0.5);
  // the fine billows (chunks/cloud.wgsl's cloudSkin): the prototype's noise volume's billowy channels
  // (its fbmA): alligator noise in three octaves from 4 cells a tile, and in two from 10 (means 0.19,
  // at most 0.73 and 0.83)
  let fb = (alligatorT(p, u.cells.x, 22u) + 0.5 * alligatorT(p, u.cells.y, 23u) + 0.25 * alligatorT(p, u.cells.z, 24u)) / 1.75;
  let fh = (alligatorT(p, 10.0, 25u) + 0.5 * alligatorT(p, 20.0, 26u)) / 1.5;
  textureStore(oDetail, g, vec4f(wf, pf, fb, fh));
}
