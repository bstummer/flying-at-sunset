// A medium for march.wgsl and paths.wgsl: the generated cloud's baked field (tD: red the signed distance
// over u.field.x, 0.5 at the surface). Its surface is moved by two sizes of billow noise (u.noise1, u.noise2: height and tile,
// m), the density ramps from nothing to full over the edge's width (u.field.y) inward, and the cloud is cut at a base
// (u.field.z), fading in over three edge widths above it. Not the surface renderer's skin: no domes.
// The interface is medium-volume.wgsl's. Here the distance says where no cloud can be, so open air is crossed in strides.

@group(0) @binding(1) var tD: texture_3d<f32>;
@group(0) @binding(2) var sMip: sampler;
@group(0) @binding(4) var tN: texture_3d<f32>;
@group(0) @binding(5) var sRep: sampler;
const THIN = 0.006;
// under the base there is no cloud: up to it, or out of the box
fn openAhead(p: vec3f, rd: vec3f) -> f32 {
  let below = u.field.z - p.y;
  if (below <= 0.0) { return 0.0; }
  if (rd.y <= 1e-4) { return 1e30; }
  return below / rd.y + 0.5;
}
fn mediumAt(p: vec3f, q: vec3f, lod: f32) -> vec2f {
  var d = (0.5 - textureSampleLevel(tD, sMip, q, 0.0).r) * u.field.x;
  let reach = 0.6 * (u.noise1.x + u.noise2.x);      // how far out the noise can move the surface
  // (half the distance: the bake's billows leave the field's slope under 2; 8 m: the field's 8 bits)
  if (d > reach + 8.0) { return vec2f(0.0, 0.5 * (d - reach)); }
  if (p.y < u.field.z) { return vec2f(0.0); }
  if (d > -1.5 * (u.noise1.x + u.noise2.x) - u.field.y) {
    let n1 = textureSampleLevel(tN, sRep, p / u.noise1.y, 0.0);
    let n2 = textureSampleLevel(tN, sRep, p / u.noise2.y + vec3f(0.31, 0.17, 0.53), 0.0);
    d += u.noise1.x * (1.0 - n1.z - 0.6 * n1.w) + u.noise2.x * (1.0 - n2.z - 0.6 * n2.w);
  }
  // (u.field.w over 0: the engine's profile instead, a step to that share of the density at the surface, rising to all of it
  // over the edge's width, linearly: src/constants.js's CLOUD_EDGE0 and CLOUD_EDGE_W)
  var rho = smoothstep(0.0, u.field.y, -d);
  if (u.field.w > 0.0) { rho = select(0.0, u.field.w + (1.0 - u.field.w) * saturate(-d / u.field.y), d < 0.0); }
  return vec2f(rho * smoothstep(u.field.z, u.field.z + 3.0 * u.field.y, p.y), 0.0);
}
