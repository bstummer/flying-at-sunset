#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's sky (shaders/light.js): the open sky's light into a face of a cell by the face's outward normal (six):
// the upper sky's, and how much of the face looks down (there the sea's light goes, bLgSky[7]); and the open sky's mean
// radiance over the whole sphere (its upper half's: a point in open air, where nothing was gathered)
var<workgroup> part: array<array<vec4f, 7>, 64>;
@compute @workgroup_size(64) fn cs(@builtin(local_invocation_index) t: u32) {
  // (8192 directions, 128 an invocation)
  let N = 8192u;
  var J = array<vec4f, 7>();
  for (var j = t; j < N; j += 64u) {
    let d = fibDir(j, N);
    let up = d.y >= 0.0;
    let L = select(vec4f(0.0, 0.0, 0.0, 1.0), vec4f(skyAt(d), 0.0), up);
    for (var k = 0u; k < 6u; k++) { J[k] += L * max(dot(d, faceNormal(k)), 0.0); }
    J[6] += vec4f(L.rgb, 0.0);
  }
  part[t] = J;
  workgroupBarrier();
  if (t > 7u) { return; }
  if (t == 7u) { bLgSky[7] = vec4f(0.0); return; }   // (the sea's light: none yet)
  var s = vec4f(0.0);
  for (var q = 0u; q < 64u; q++) { s += part[q][t]; }
  bLgSky[t] = s * (select(PI4, 1.0, t == 6u) / f32(N));
}
