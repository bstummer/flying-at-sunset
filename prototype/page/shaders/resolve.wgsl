// A sum of frames brought to the screen: the mean, the exposure, then a display curve. gamma 0: a filmic curve and gamma 2.2
// (the surface renderer's, and the cheap light's on the generated cloud); else a plain gamma, with a soft knee from `knee` up
// (as a render saved for viewing: what Disney's picture is matched through).

@group(0) @binding(0) var tSum: texture_2d<f32>;
@group(0) @binding(1) var<uniform> u: vec4f;      // the frames summed, the exposure, the gamma, the knee
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  var c = textureLoad(tSum, vec2i(pos.xy), 0).rgb * (u.y / u.x);
  if (u.z > 0.5) {
    if (u.w > 0.0) { let k = u.w; c = select(c, k + (1.0 - k) * (1.0 - exp(-(c - k) / (1.0 - k))), c > vec3f(k)); }
    return vec4f(pow(saturate(c), vec3f(1.0 / select(u.z, 2.2, u.z < 1.05))), 1.0);
  }
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  return vec4f(pow(saturate(c), vec3f(1.0 / 2.2)), 1.0);
}
