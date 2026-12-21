#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's sky (shaders/light.js): the open sky's light into a face of a cell by the face's outward normal (six):
// the upper sky's, and how much of the face looks down (there the sea's light goes, bLgSky[7]); and the open sky's mean
// radiance over the whole sphere (its upper half's: a point in open air, where nothing was gathered)
@compute @workgroup_size(8) fn cs(@builtin(local_invocation_index) k: u32) {
  if (k > 6u) { return; }
  let N = 8192u;
  var J = vec3f(0.0);
  var down = 0.0;
  for (var j = 0u; j < N; j++) {
    let d = fibDir(j, N);
    if (k == 6u) { if (d.y >= 0.0) { J += skyAt(d); } continue; }
    let c = max(dot(d, faceNormal(k)), 0.0);
    if (d.y >= 0.0) { J += skyAt(d) * c; } else { down += c; }
  }
  bLgSky[k] = select(vec4f(J, down) * (PI4 / f32(N)), vec4f(J / f32(N), 0.0), k == 6u);
}
