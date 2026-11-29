#include "chunks/medium-field.wgsl"
// The optical depth toward the sun from each point of the field's own grid, for the path tracer (which walks the first fine
// steps itself). Even steps of u.steps.y to the box's wall, open air in strides. A few layers a dispatch.

struct U {
  sun: vec4f,        // toward the sun; w: the medium's extinction at density 1
  bmin: vec4f,       // the field's box
  bsize: vec4f,
  dims: vec4u,       // the grid; w: the dispatch's first layer
  field: vec4f,      // (medium-field.wgsl)
  noise1: vec4f,
  noise2: vec4f,
  steps: vec4f,      // x: the path tracer's fine step toward the sun (m); y: this bake's step (m)
}
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(3) var oDepth: texture_storage_3d<rgba16float, write>;
@compute @workgroup_size(8, 8, 1) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let c = vec3u(id.xy, id.z + u.dims.w);
  if (any(c >= u.dims.xyz)) { return; }
  let q0 = (vec3f(c) + 0.5) / vec3f(u.dims.xyz);
  let s = u.steps.y;
  var t = 0.0; var sum = 0.0;
  for (var i = 0; i < 1500; i++) {
    let q = q0 + u.sun.xyz * (t + 0.5 * s) / u.bsize.xyz;
    if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { break; }
    let m = mediumAt(u.bmin.xyz + q * u.bsize.xyz, q, 0.0);
    if (m.y > 0.0) { t += max(m.y, s); continue; }
    sum += m.x * s; t += s;
    if (sum * u.sun.w > 40.0) { break; }
  }
  textureStore(oDepth, c, vec4f(sum * u.sun.w, 0.0, 0.0, 1.0));
}
