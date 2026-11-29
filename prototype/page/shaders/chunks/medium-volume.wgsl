// A medium for march.wgsl, paths.wgsl and the sun's depth: a density volume (Disney's cloud). tD's red is the density (0 to 1),
// its mips the density blurred. The including shader's uniforms give the box (u.bmin, u.bsize).
//   mediumAt(p, q, lod): at the place p, which is q in the box's own 0..1 -> x: the density, y: how far from there no cloud
//     can be (0: not known)
//   openAhead(p, rd): how far along rd from p there is surely no cloud (0: not known)
//   sunStep(), SUN_STEPS: the fine steps toward the sun before the baked depth takes over; THIN: the density under which
//     the cheap light skips a step

@group(0) @binding(1) var tD: texture_3d<f32>;
@group(0) @binding(2) var sMip: sampler;
const SUN_STEPS = 4;
const THIN = 0.003;
fn voxel() -> f32 { return u.bsize.x / f32(textureDimensions(tD).x); }
fn sunStep() -> f32 { return 0.75 * voxel(); }
fn openAhead(p: vec3f, rd: vec3f) -> f32 { return 0.0; }
fn mediumAt(p: vec3f, q: vec3f, lod: f32) -> vec2f { return vec2f(textureSampleLevel(tD, sMip, q, lod).r, 0.0); }
