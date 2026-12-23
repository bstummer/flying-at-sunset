// The distances to the cloud that was and to the one to come, mixed, NOUT slices (render/morph.js). Fragment xy: the level's texel; off: to the stores'
struct Slices { @location(0) o0: f32, @location(1) o1: f32, @location(2) o2: f32, @location(3) o3: f32 }
fn at(c: vec2i, z: i32) -> f32 { let i = vec3i(c, z); return mix(textureLoad(tMorphA, i, 0).r, textureLoad(tMorphB, i, 0).r, u.share); }
@fragment fn fs(@builtin(position) pos: vec4f, @location(0) @interpolate(flat) off: vec2i) -> Slices {
  let c = vec2i(pos.xy) + off; return Slices(at(c, u.z0), at(c, u.z0 + 1), at(c, u.z0 + 2), at(c, u.z0 + 3));
}
