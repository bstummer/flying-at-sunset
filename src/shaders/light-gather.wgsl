#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's gather (shaders/light.js): what reaches a point near the cloud's surface from u.how.w directions, the
// cells' light along each as far as it gets through (at the cloud's edge the cloud's, weighted by extinction), past the
// grid the sky's, or under the horizon the sea's. It, and what it gathered into each of the six faces about it, go to
// the next round's solve (bLgGat); into the grid's texture (oLight) it goes with the similar cloud's beam there (a), by
// which the trace adds what the grid misses within its cells (chunks/lightgrid.wgsl).
// Points farther from the surface (u.how2.w) take the diffusion's light deep in cloud, the open sky's in the air: nothing
// near a surface reads them.
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = cellOf(id.x);
  if (i == 0xffffffffu) { return; }
  let c = nodeOf(i);
  let p = gridPoint(c);
  let h = u.lgO.w;
  let oneG = 1.0 - LIGHT_G;
  let sg = bLgSig[i];
  let tc = bLgBeam[i].y;
  let tex = vec3u(c.x, c.z, c.y + u32(u.lgN.w));
  if (abs(fieldDist(p)) > u.how2.w) {
    let G = select(bLgSky[6].rgb + 0.5 * bLgSky[7].rgb, bLgPhi[i].rgb / PI4, sg >= LG_THR);
    textureStore(oLight, tex, vec4f(G, tc));
    return;
  }
  let K = u32(u.how.w);
  let skip = lgSkip();
  var G = vec3f(0.0);
  var J = array<vec3f, 6>();
  for (var k = 0u; k < K; k++) {
    let d = fibDir(k, K);
    var T = 1.0;
    var L = vec3f(0.0);
    var x = p;
    for (var s = 0; s < 800; s++) {
      if (!inGrid(x)) {
        if (x.y >= lgBottom()) { L += T * select(skyAt(d), bLgSky[7].rgb, d.y < 0.0); }
        break;
      }
      var st = u.how2.y;
      let fd = fieldDist(x);
      if (fd > skip) {
        st = 0.5 * (fd - skip) + u.how2.y;
      } else {
        let e = emitAt(x);
        let sp = e.w * oneG;
        if (sp > 0.0) {
          let a = exp(-sp * st);
          L += T * (1.0 - a) * e.rgb / e.w;
          T *= a;
          if (T < 0.003) { break; }
        }
      }
      x += d * st;
    }
    G += L;
    for (var f = 0u; f < 6u; f++) { J[f] += L * max(dot(d, faceNormal(f)), 0.0); }
  }
  G /= f32(K);
  bLgGat[7u * i] = packLight(max(G, vec3f(1e-6)));
  for (var f = 0u; f < 6u; f++) { bLgGat[7u * i + 1u + f] = packLight(J[f] * (PI4 / f32(K))); }
  textureStore(oLight, tex, vec4f(G, tc));
}
