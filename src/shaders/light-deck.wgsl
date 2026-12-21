#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's sea light (shaders/light.js): the light the sea of clouds sends up, where the gather's paths leave
// the grid downward and where a face looks down into open air before anything was gathered: from the sea's top cell in
// 64 columns spread over the window (the cloud up from the grid's bottom, under 3.5 km: not a tower's), what leaves its
// top face by Marshak's condition, as an even radiance, their mean
var<workgroup> acc: array<vec4f, 64>;
@compute @workgroup_size(64) fn cs(@builtin(local_invocation_index) t: u32) {
  let n = lgDims();
  let h = u.lgO.w;
  let cx = (t % 8u) * n.x / 8u + n.x / 16u;
  let cz = (t / 8u) * n.z / 8u + n.z / 16u;
  var top = -1;
  for (var y = 0u; y < n.y; y++) {
    if (bLgSig[idxOf(vec3u(cx, y, cz))] < LG_THR) { break; }
    top = i32(y);
  }
  var v = vec4f(0.0);
  if (top >= 0 && u.lgO.y + f32(top) * h < 3500.0) {
    let i = idxOf(vec3u(cx, u32(top), cz));
    let J = bLgSky[2].rgb;
    let F = (bLgPhi[i].rgb - 4.0 * J) / (h / (2.0 * diffusion(bLgSig[i])) + 2.0);
    v = vec4f(max((J + F) / PI, vec3f(0.0)), 1.0);
  }
  acc[t] = v;
  workgroupBarrier();
  if (t == 0u) {
    var s = vec4f(0.0);
    for (var k = 0u; k < 64u; k++) { s += acc[k]; }
    bLgSky[7] = vec4f(s.rgb / max(s.w, 1.0), 0.0);
  }
}
