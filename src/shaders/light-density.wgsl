#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's cells' extinction (shaders/light.js): the cloud's mean over a cell, from 64 points in it (its domes
// and fine billows at the grid's detail, the medium's profile at their surface); all cloud deep in the large shapes,
// none far out of them
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = cellOf(id.x);
  let p = gridPoint(nodeOf(i));
  let h = u.lgO.w;
  let dm = fieldDist(p);
  var rho = 0.0;
  if (dm < -(LG_IN + 0.87 * h)) { rho = 1.0; }
  else if (dm < shellOf(0.0, 0, LG_LOD) + lvMargin(u.lgLv) + 0.87 * h) {
    for (var k = 0u; k < 64u; k++) {
      let ps = p + ((vec3f(f32(k & 3u), f32((k >> 2u) & 3u), f32(k >> 4u)) + 0.5) / 4.0 - 0.5) * h;
      let l = levelOf(ps.xz);
      let d = cloudSDF(ps, ps.y, shapeAt(ps, l), colAt(ps.xz, l), LG_LOD);
      if (d < 0.0) { rho += profile(-d); }
    }
    rho /= 64.0;
  }
  bLgSig[i] = rho * LG_SIGMA;
  // (what the last bake left: the solve starts from nothing, and nothing is gathered yet)
  bLgPhi[i] = vec4f(0.0);
  bLgGat[7u * i] = 0u;
}
