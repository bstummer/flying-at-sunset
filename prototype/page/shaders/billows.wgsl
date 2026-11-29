#include "chunks/noise.wgsl"
// A pass of billows over the distance volume: the surface moved along its normal by alligator noise looked up at the nearest
// point on it, so a billow is a whole bump and not a slice through 3D noise. Run once per size, large first (cloud/recipe.mjs).

struct U {
  org: vec4f,     // the volume's corner (m); w: a cell (m)
  dims: vec4u,
  slab: vec4u,    // the slab's first layer
  bump: vec4f,    // the billows' height (m), their size (m), how far the whole surface is drawn in (of the height), the noise's seed
  share: vec4f,   // the share of the height on faces that look down, and on old cloud; how far toward the surface the lookup goes
  onto: vec4f,    // the pass before: its size against this one's (0: none), how much this pass keeps to its peaks, and the
                  // heights on its bumps between which this pass grows from nothing to whole
}
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var tDist: texture_3d<f32>;
@group(0) @binding(2) var tAge: texture_3d<f32>;
@group(0) @binding(3) var oDist: texture_storage_3d<r32float, write>;
fn ld(c: vec3i) -> f32 { return textureLoad(tDist, clamp(c, vec3i(0), vec3i(u.dims.xyz) - 1), 0).r; }
@compute @workgroup_size(8, 8, 1) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let cu = vec3u(id.xy, id.z + u.slab.x);
  if (any(cu >= u.dims.xyz)) { return; }
  let c = vec3i(cu);
  let d = ld(c);
  if (abs(d) > 2500.0) { textureStore(oDist, cu, vec4f(d, 0.0, 0.0, 0.0)); return; }
  let p = u.org.xyz + (vec3f(c) + 0.5) * u.org.w;
  let g = vec3f(ld(c + vec3i(1, 0, 0)) - ld(c - vec3i(1, 0, 0)), ld(c + vec3i(0, 1, 0)) - ld(c - vec3i(0, 1, 0)),
    ld(c + vec3i(0, 0, 1)) - ld(c - vec3i(0, 0, 1))) / (2.0 * u.org.w);
  let g2 = max(dot(g, g), 0.05);
  let n = g * inverseSqrt(g2);
  let q = p - g * (d / g2) * u.share.z;
  let age = textureLoad(tAge, c, 0).r;
  let seed = i32(u.bump.w);
  var N = bumps(q / u.bump.y, 0, seed);
  N = sqrt(N * N + 0.012) - 0.11;     // (the creases between bumps rounded)
  var onPeaks = 1.0;
  if (u.onto.x > 0.0) {
    let before = bumps(q / (u.bump.y * u.onto.x), 0, seed - 2);
    onPeaks = mix(1.0, smoothstep(u.onto.z, u.onto.w, before), u.onto.y);
  }
  let up = mix(u.share.x, 1.0, smoothstep(-0.7, 0.1, n.y));
  let a = u.bump.x * up * mix(1.0, u.share.y, smoothstep(0.2, 0.9, age)) * onPeaks;
  textureStore(oDist, cu, vec4f(d - a * (N - u.bump.z), 0.0, 0.0, 0.0));
}
