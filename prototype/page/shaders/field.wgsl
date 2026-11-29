// The bake's last step: the field every renderer reads, 8 bits a channel. r: the signed distance over the field's range
// (0.5 at the surface, more inside); g: how young the cloud is there (1 young .. 0 old).

struct U {
  org: vec4f,
  dims: vec4u,
  slab: vec4u,    // the slab's first layer
  range: vec4f,   // x: the distance the byte spans (m)
}
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var tDist: texture_3d<f32>;
@group(0) @binding(2) var tAge: texture_3d<f32>;
@group(0) @binding(3) var oField: texture_storage_3d<rgba8unorm, write>;
@compute @workgroup_size(8, 8, 1) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let c = vec3u(id.xy, id.z + u.slab.x);
  if (any(c >= u.dims.xyz)) { return; }
  var d = textureLoad(tDist, c, 0).r;
  // (the volume's faces are empty, so a clamped lookup outside is empty too)
  if (any(c == vec3u(0u)) || any(c == u.dims.xyz - 1u)) { d = 1e5; }
  let age = textureLoad(tAge, c, 0).r;
  textureStore(oField, c, vec4f(clamp(0.5 - d / u.range.x, 0.0, 1.0), 1.0 - age, 0.0, 1.0));
}
