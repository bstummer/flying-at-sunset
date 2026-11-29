// What both path tracers (paths.wgsl, paths-piece.wgsl) draw with: a random number, the Henyey-Greenstein phase function and
// a direction drawn from it, and the fullscreen triangle.

@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0);
}
var<private> rs: u32;
fn rnd() -> f32 { rs = rs * 747796405u + 2891336453u; let w = ((rs >> ((rs >> 28u) + 4u)) ^ rs) * 277803737u; return f32((w >> 22u) ^ w) * (1.0 / 4294967296.0); }
fn hg(c: f32, g: f32) -> f32 { let d = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (12.566371 * d * sqrt(d)); }
// a direction from the phase function about the axis a
fn sampleHg(a: vec3f, g: f32) -> vec3f {
  let x1 = rnd();
  let x2 = rnd();
  let sq = (1.0 - g * g) / (1.0 - g + 2.0 * g * x1);
  let ct = select(clamp((1.0 + g * g - sq * sq) / (2.0 * max(g, 1e-4)), -1.0, 1.0), 1.0 - 2.0 * x1, g < 1e-3);
  let st = sqrt(max(1.0 - ct * ct, 0.0));
  let ph = 6.2831853 * x2;
  let e1 = normalize(cross(a, select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(a.y) > 0.9)));
  let e2 = cross(a, e1);
  return normalize(a * ct + (e1 * cos(ph) + e2 * sin(ph)) * st);
}
