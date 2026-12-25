// The trace's lit samples (shaders/trace.js): what the march leaves of each for the passes that light it, and add its light up
//
// A sample: two vec4u of bLit (its pixel; the ray's sample before it, + 1; its cloud's first on this ray, with LIT_FINE; how far along
// the ray (m); where its light is taken, m along the ray, and how deep under the skin the light's march sees; the edge's
// reach and the domes' lumps; its distance and the large shapes' slope toward the light), and how much of its light the ray takes
// (bLitW: of the first scattering, of the deep light). bLitN: how many samples there are, how many of them a cloud's first, how many
// found no room; from 4 and from 8 the workgroups of the passes over the first two.
const LIT_MOST = 1048576u;      // samples a stretch of the frame may leave (render/trace.js)
const LIT_FINE = 0x80000000u;   // (the light's march with the finest domes: a cloud's first two samples)
// a ray of the trace through a pixel's place
fn rayDir(frag: vec2f) -> vec3f {
  let ndc = (frag + u.jitter) / u.res * 2.0 - 1.0;
  return normalize(u.camFwd + ndc.x * u.tanHalf.x * u.camRight + ndc.y * u.tanHalf.y * u.camUp);
}
// (its pixel's place)
fn litPixel(a: vec4u) -> vec2f { return vec2f(f32(a.x & 0xffffu), f32(a.x >> 16u)) + 0.5; }
// the point t m along a ray, its height over the curved planet
fn alongRay(dir: vec3f, t: f32) -> vec3f {
  let rel = dir * t;
  return vec3f(u.camPos.x + rel.x, u.camPos.y + rel.y + dot(rel.xz, rel.xz) * INV2R, u.camPos.z + rel.z);
}
