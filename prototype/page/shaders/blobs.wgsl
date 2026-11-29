#include "chunks/noise.wgsl"
// The bake's first step: the blobs (cloud/mass.mjs) joined into a distance volume (oDist: m, negative inside) and their ages
// blended into another (oAge), a slab of the volume's layers at a time, each with the list of blobs that reach it.

struct Blob { a: vec4f, b: vec4f, c: vec4f }     // a: its middle, rh; b: ryU, ryD, an, ang; c: k, age
struct U {
  org: vec4f,     // the volume's corner (m); w: a cell (m)
  dims: vec4u,
  slab: vec4u,    // the slab's first layer, its first blob in bBlob, how many blobs
}
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> bBlob: array<Blob>;
@group(0) @binding(2) var oDist: texture_storage_3d<r32float, write>;
@group(0) @binding(3) var oAge: texture_storage_3d<rgba8unorm, write>;
// the distance to an ellipsoid of radii r about the origin (a first-order bound, good near its surface)
fn ellipsoid(q: vec3f, r: vec3f) -> f32 {
  let k0 = length(q / r);
  let k1 = length(q / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-9);
}
@compute @workgroup_size(8, 8, 1) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let c = vec3u(id.xy, id.z + u.slab.x);
  if (any(c >= u.dims.xyz)) { return; }
  let p = u.org.xyz + (vec3f(c) + 0.5) * u.org.w;
  var d = 1e5;
  var sw = 1e-9;
  var sa = 0.0;
  for (var i = 0u; i < u.slab.z; i++) {
    let B = bBlob[u.slab.y + i];
    let q0 = p - B.a.xyz;
    let ca = cos(B.b.w);
    let sn = sin(B.b.w);
    let q = vec3f(q0.x * ca + q0.z * sn, q0.y, -q0.x * sn + q0.z * ca);
    let e = ellipsoid(q, vec3f(B.a.w * B.b.z, select(B.b.y, B.b.x, q0.y > 0.0), B.a.w / B.b.z));
    d = smin(d, e, B.c.x);
    // (the age: the blobs' own, weighted toward the nearest)
    let w = exp2(-clamp(e, -200.0, 3000.0) / 120.0);
    sw += w;
    sa += w * B.c.y;
  }
  textureStore(oDist, c, vec4f(d, 0.0, 0.0, 0.0));
  textureStore(oAge, c, vec4f(sa / sw, 0.0, 0.0, 1.0));
}
