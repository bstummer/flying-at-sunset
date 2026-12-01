// The piece's own sea for the tracer in its light (paths-piece.wgsl, when u.seaA.w is over 0), in place of the flat deck: its
// top a height texture of the world's sea (tSea: engine/export-sea.mjs, the heaps on the sea's level; n x n texels of
// u.seaA.z m from (u.seaA.x, u.seaA.y), rows along +z), beyond it the texture's median level (u.seaB.x), which its border
// melts into; both falling away with the planet's curve from under the camera, as the flat deck does (u.mie.z). Under the
// top the density ramps up over u.seaB.z m, the surface first moved at render time by the generated cloud's skin of packed
// domes (medium-field.wgsl's domeLift: from u.seaB.w m, u.seaC.x sizes, u.seaC.y of their cell high, each drawn in by its
// mean; how young the sea is, u.seaC.z, keeps the small sizes off or on). More than u.seaC.w m under the top nothing sends
// light back (the flat deck's bottom). u.seaB.y: the highest top of all. tSeaMax: the highest top over blocks of 4 texels, in levels each block twice as wide
// (engine's export, page/sea.js): open air above a block is crossed a block at a time, the coarsest that allows it first.

@group(0) @binding(8) var tSea: texture_2d<f32>;
@group(0) @binding(9) var tSeaMax: texture_2d<f32>;
@group(0) @binding(10) var tSeaDome: texture_3d<f32>;
@group(0) @binding(11) var sSeaRep: sampler;
// the skin's numbers (the best cloud's: medium-field.wgsl's, with domeStep 0.4 and domeOn 0.6)
const SEA_DOME_RATIO = 2.3;
const SEA_DOME_OFF_CROWN = 0.85;
const SEA_DOME_KEPT = 2.0;
const SEA_DOME_MEAN = 0.44;
const SEA_DOME_STEP = 0.4;
const SEA_DOME_ON = 0.6;
const SEA_SIMILAR = 3;      // (paths-piece.wgsl: a path in the world's sea goes on in the similar cloud from its third scattering)

fn seaWorld() -> bool { return u.seaA.w > 0.5; }
// how far the planet's curve lowers the sea at xz
fn seaDrop(xz: vec2f) -> f32 { let o = xz - u.cam.xz; return dot(o, o) * u.mie.z; }
// the top without the curve and its slope along x and z: the texture (red the height, green and blue its slope; bilinear
// between texel centres), beyond it the median
fn seaRaw(xz: vec2f) -> vec3f {
  let n = i32(textureDimensions(tSea).x);
  let f = (xz - u.seaA.xy) / u.seaA.z - 0.5;
  let i0 = vec2i(floor(f));
  if (any(i0 < vec2i(0)) || any(i0 >= vec2i(n - 1))) { return vec3f(u.seaB.x, 0.0, 0.0); }
  let t = f - vec2f(i0);
  let a = textureLoad(tSea, i0, 0).rgb;
  let b = textureLoad(tSea, i0 + vec2i(1, 0), 0).rgb;
  let c = textureLoad(tSea, i0 + vec2i(0, 1), 0).rgb;
  let d = textureLoad(tSea, i0 + vec2i(1, 1), 0).rgb;
  return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
}
fn seaTop(xz: vec2f) -> f32 { return seaRaw(xz).x - seaDrop(xz); }
// the skin's sizes summed (m): of which a dome rises at most 0.6 over its mean
fn seaDomeAll() -> f32 { return select(0.0, u.seaC.y * u.seaB.w * (1.0 - pow(1.0 / SEA_DOME_RATIO, u.seaC.x)) / (1.0 - 1.0 / SEA_DOME_RATIO), u.seaB.w > 0.0); }
// how far above the top (along its normal) the sea's medium may reach; across a slope a height says less: open air is crossed
// only where it lies twice that above the highest top (flanks to 60 degrees)
fn seaReach() -> f32 { return 0.62 * seaDomeAll() + 2.0; }
// the domes at the surface point s, n the surface's normal (domeLift's, the sea as young as u.seaC.z)
fn seaDomeLift(s: vec3f, n: vec3f) -> f32 {
  let crown = smoothstep(0.5, 0.85, u.seaC.z) * mix(0.5, 1.0, smoothstep(-0.4, 0.3, n.y));
  var cell = u.seaB.w;
  var h = 0.0;
  var prev = 1.0;
  for (var i = 0; i < i32(u.seaC.x); i++) {
    let face = mix(SEA_DOME_OFF_CROWN * pow(SEA_DOME_STEP, max(f32(i) - SEA_DOME_KEPT + 1.0, 0.0)), 1.0, crown);
    let w = face * mix(1.0 - SEA_DOME_ON, 1.0, smoothstep(0.0, 0.4, prev));
    let dm = textureSampleLevel(tSeaDome, sSeaRep, (s / cell + vec3f(2.9, 5.3, 0.7) * f32(i + 1)) / 8.0, 0.0)[i % 4] * (1.0 / 0.94);
    h += u.seaC.y * cell * w * (dm - SEA_DOME_MEAN);
    prev = dm;
    cell /= SEA_DOME_RATIO;
  }
  return h;
}
// the sea at p -> x: its density (0 to 1), y: how far from there it surely is not (0: not known; half the distance to the
// surface's tangent plane past what the skin can reach: valleys between heaps are nearer than their tangent planes say)
fn seaMedium(p: vec3f) -> vec2f {
  let r = seaRaw(p.xz);
  let up = p.y - (r.x - seaDrop(p.xz));
  if (up < -u.seaC.w) { return vec2f(1.0, 0.0); }
  // the surface's normal (with the curve's slope)
  let g = r.yz - 2.0 * (p.xz - u.cam.xz) * u.mie.z;
  let n = normalize(vec3f(-g.x, 1.0, -g.y));
  var d = up * n.y;          // (the distance to the surface, near enough: the height across the slope)
  if (d > seaReach() + 2.0) { return vec2f(0.0, 0.5 * (d - seaReach())); }
  let all = seaDomeAll();
  if (all > 0.0 && d > -(u.seaB.z + 40.0 + SEA_DOME_MEAN * all)) { d -= seaDomeLift(p - n * d, n); }
  return vec2f(smoothstep(0.0, u.seaB.z, -d), 0.0);
}
// How far along rd from p there is surely no sea (0: it may be here; 1e30: none ever). Over the texture, a block of tSeaMax
// at a time (lowered by the least the curve lowers it), beyond it to where the ray goes under the median level or meets the
// texture again.
fn seaOpen(p: vec3f, rd: vec3f) -> f32 {
  let n = f32(textureDimensions(tSea).x);
  let size = n * u.seaA.z;
  let lo = u.seaA.xy;
  let reach = 2.0 * seaReach();
  let levels = i32(textureNumLevels(tSeaMax));
  let d = select(rd, vec3f(1e-9), abs(rd) < vec3f(1e-9));
  var t = 0.0;
  for (var k = 0; k < 128; k++) {
    let q = p + d * t;
    if (d.y >= 0.0 && q.y > u.seaB.y + reach) { return 1e30; }     // (over the highest top and rising)
    let g = (q.xz - lo) / u.seaA.z;          // in texels
    if (any(g < vec2f(0.0)) || any(g >= vec2f(n))) {
      // beyond the texture: under the median level (curved), or back over the texture
      let below = under(q, d, u.seaB.x + reach);
      if (below.x <= 0.0 && below.y > 0.0) { return t; }
      var step = select(1e30, below.x, below.y > below.x && below.x > 0.0);
      let a0 = (lo - q.xz) / d.xz;
      let a1 = (lo + size - q.xz) / d.xz;
      let enter = max(min(a0.x, a1.x), min(a0.y, a1.y));
      let leave = min(max(a0.x, a1.x), max(a0.y, a1.y));
      if (leave > max(enter, 0.0) && enter > 0.0) { step = min(step, enter); }
      if (step >= 1e29) { return 1e30; }
      t += step + 0.01;
      continue;
    }
    // the coarsest block over which q lies in open air: from the finest up, as long as q lies over them (none: q may be in
    // the sea)
    var step = -1.0;
    for (var L = 0; L < levels; L++) {
      let B = 4.0 * exp2(f32(L));             // texels a block
      let b = floor(g / B);
      let bmin = lo + b * B * u.seaA.z;
      let bmax = bmin + B * u.seaA.z;
      let near = clamp(u.cam.xz, bmin, bmax);
      let top = textureLoad(tSeaMax, vec2i(b), L).r - dot(near - u.cam.xz, near - u.cam.xz) * u.mie.z + reach;
      if (q.y <= top) { break; }
      // out of the block, or down to its top
      let ex = (select(bmin, bmax, d.xz > vec2f(0.0)) - q.xz) / d.xz;
      step = max(min(ex.x, ex.y), 0.0);
      if (d.y < 0.0) { step = min(step, (q.y - top) / -d.y); }
    }
    if (step < 0.0) { return t; }
    t += step + 0.01;
  }
  return t;
}
// The next collision in the sea along rd from p, by delta tracking at the extinction sd, short of `most` (1e30: none)
fn seaHit(p: vec3f, rd: vec3f, sd: f32, most: f32) -> f32 {
  var t = 0.0;
  for (var k = 0; k < 4000; k++) {
    let open = seaOpen(p + rd * t, rd);
    if (open >= 1e29) { return 1e30; }
    t += open;
    let m = seaMedium(p + rd * t);
    if (m.y > 0.0) { t += m.y; if (t >= most) { return 1e30; } continue; }
    t -= log(1.0 - rnd()) / sd;
    if (t >= most) { return 1e30; }
    if (rnd() < seaMedium(p + rd * t).x) { return t; }
  }
  return 1e30;
}
// What gets through the sea from p toward the sun (ratio tracking, as toSun does through the cloud)
fn seaToSun(p: vec3f, s: vec3f, sd: f32) -> f32 {
  var T = 1.0;
  var t = 0.0;
  for (var k = 0; k < 4000; k++) {
    let open = seaOpen(p + s * t, s);
    if (open >= 1e29) { break; }
    t += open;
    let m = seaMedium(p + s * t);
    if (m.y > 0.0) { t += m.y; continue; }
    t -= log(1.0 - rnd()) / sd;
    T *= 1.0 - seaMedium(p + s * t).x;
    if (T < 0.25) { if (rnd() * 0.25 >= T) { return 0.0; } T = 0.25; }
  }
  return T;
}
