// A medium for march.wgsl and paths.wgsl: a density volume (Disney's cloud). tD's red is the density (0 to 1),
// its mips the density blurred. The including shader's uniforms give the box (u.bmin, u.bsize).
//   mediumAt(p, q, lod): at the place p, which is q in the box's own 0..1 -> x: the density, y: how far from there no cloud
//     can be (0: not known)
//   openAhead(p, rd): how far along rd from p there is surely no cloud (0: not known); THIN: the density under which the
//     cheap light skips a step

@group(0) @binding(1) var tD: texture_3d<f32>;
@group(0) @binding(2) var sMip: sampler;
const THIN = 0.003;
fn voxel() -> f32 { return u.bsize.x / f32(textureDimensions(tD).x); }
// tBricks (the path tracer's alone): the most density in each brick of BRICK voxels a side and the voxel round it (render.mjs)
@group(0) @binding(4) var tBricks: texture_3d<f32>;
const BRICK = 8.0;
fn openAhead(p: vec3f, rd: vec3f) -> f32 {
  let vox = voxel();
  var v = (p - u.bmin.xyz) / vox;      // in voxels
  let nb = vec3i(textureDimensions(tBricks));
  let d = select(rd, vec3f(1e-9), abs(rd) < vec3f(1e-9));
  var t = 0.0;
  for (var i = 0; i < 16; i++) {       // across up to 16 empty bricks at once
    let b = vec3i(floor(v / BRICK));
    if (any(b < vec3i(0)) || any(b >= nb) || textureLoad(tBricks, b, 0).r > 0.0) { break; }
    let s = ((vec3f(b) + select(vec3f(0.0), vec3f(1.0), d > vec3f(0.0))) * BRICK - v) / d;
    let dt = min(min(s.x, s.y), s.z) + 1e-3;
    v += d * dt;
    t += dt;
  }
  return t * vox;
}
fn mediumAt(p: vec3f, q: vec3f, lod: f32) -> vec2f { return vec2f(textureSampleLevel(tD, sMip, q, lod).r, 0.0); }
