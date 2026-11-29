#include "chunks/medium-volume.wgsl"
// The optical depth toward the sun from each point of a grid over a density volume, for the path tracer (which walks the
// first fine steps itself). Steps that grow, each through the density blurred to its length. A few layers a dispatch.

struct U {
  sun: vec4f,        // toward the sun; w: the medium's extinction at density 1
  bmin: vec4f,       // the medium's box
  bsize: vec4f,
  dims: vec4u,       // the grid; w: the dispatch's first layer
}
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(3) var oDepth: texture_storage_3d<rgba16float, write>;
@compute @workgroup_size(8, 8, 1) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let c = vec3u(id.xy, id.z + u.dims.w);
  if (any(c >= u.dims.xyz)) { return; }
  let q0 = (vec3f(c) + 0.5) / vec3f(u.dims.xyz);
  let vox = voxel();
  var t = 0.0; var s = 0.6 * vox; var sum = 0.0;
  for (var i = 0; i < 64; i++) {
    let q = q0 + u.sun.xyz * (t + 0.5 * s) / u.bsize.xyz;
    if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { break; }
    sum += mediumAt(vec3f(0.0), q, max(log2(s / vox), 0.0)).x * s;
    t += s; s *= 1.12;
  }
  textureStore(oDepth, c, vec4f(sum * u.sun.w, 0.0, 0.0, 1.0));
}
