
// Value noise on a 2D lattice that tiles every `per` cells (per axis). (Wrapped in whole numbers: a GPU may round 7 / 7 to just under 1, and
// by the remainder of that the tile had a seam.)
fn vnoise(p: vec2f, per: vec2f, seed: u32) -> f32 {
  let i = floor(p);
  let f = p - i;
  let fu = f * f * (3.0 - 2.0 * f);
  let w = vec2i(per);
  let lo = vec2u((vec2i(i) % w + w) % w);
  let hi = vec2u((vec2i(i) % w + w + 1) % w);
  let a = hash33(vec3u(lo, seed)).x;
  let b = hash33(vec3u(hi.x, lo.y, seed)).x;
  let c = hash33(vec3u(lo.x, hi.y, seed)).x;
  let d = hash33(vec3u(hi, seed)).x;
  return mix(mix(a, b, fu.x), mix(c, d, fu.x), fu.y);
}
