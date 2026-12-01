// The path tracer in the piece's light: the same medium (the chunk included before this one) and the same scattering as
// paths.wgsl, but lit as the piece lights its clouds, in metres: its low sun (u.sun) in the colour it has at each height
// (u.sunCol: src/render/sun.js, the shaders' sunCol), its sky (tSky: the piece's sky view, as a ray's direction sees it,
// laid out by azimuth and polar angle), standing in a sea of cloud (u.deck: a shell of even cloud of the piece's extinction
// round the planet, its horizon the planet's; under it nothing that sends light back; or the world's own sea, u.seaA.w over
// 0: sea-world.wgsl), and seen through the piece's air (airT, chunks/atmo.wgsl: what gets through
// from the first collision to the camera, the rest the horizon sky's colour, the cloud's light first given the film's
// saturation the piece's trace gives it, CLOUD_SAT). The two media are crossed together: the first real collision of
// either is that of both. Nothing else is approximated but the similar isotropic cloud after u.limits.w scatterings, in
// the sea as in the cloud.
// One path a pixel a frame: in the first target the light that reaches the camera (with the air's) and whether the path
// met anything; then the sun's light and the sky's, as they leave the first collision, before the air, with how far that
// collision lay (km); and whether it lay in the sea.

struct U {
  cam: vec4f,        // the camera; w: the tangent of half the horizontal field
  right: vec4f,      // w: the frame's width over its height
  up: vec4f,         // w: the sample's number
  fwd: vec4f,
  sun: vec4f,        // toward the sun; w: the medium's extinction at density 1
  bmin: vec4f,       // the medium's box: its corner
  bsize: vec4f,      // its size; w: g, the phase function's
  limits: vec4f,     // the frame's size (pixels); z: the most scatterings; w: after how many the path goes on in the similar cloud
  field: vec4f,      // (medium-field.wgsl)
  noise1: vec4f,
  noise2: vec4f,
  skin: vec4f,       // the domes (medium-field.wgsl): their height against their cell, each size below the kept ones against the one above, how much a size keeps to the crowns of the one before, a power on their height
  deck: vec4f,       // the sea: x its bottom, y its top (m), z its extinction (1/m; 0: no sea)
  air: vec4f,        // x: the haze's density (1/m at the ground), y: the cloud light's saturation, w: the haze's scale height (m)
  rayS: vec4f,       // the molecules' scattering (1/m) and their scale height (m)
  mie: vec4f,        // x: the aerosols' extinction (1/m), y: their scale height (m), z: a height's rise with distance on the curved planet
  sunCol: array<vec4f, 16>,  // the sun's colour by height, 750 m apart
  seaA: vec4f,       // the world's sea (sea-world.wgsl): its texture's corner (x, z), a texel (m), w 1 to draw it in place of the flat deck
  seaB: vec4f,       // its median level, its highest top, its edge (m), the skin's largest cell (m; 0 none)
  seaC: vec4f,       // the skin's sizes, their height against their cell, how young the sea is, how deep under its top light still comes back (m)
}
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(6) var tSky: texture_2d<f32>;
@group(0) @binding(7) var sSky: sampler;
struct Out { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f }

fn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }
// the sky toward d (u: the azimuth, atan2(x, z), from -pi; v: the polar angle from the zenith)
fn sky(d: vec3f) -> vec3f {
  let uv = vec2f(atan2(d.x, d.z) * 0.15915494 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.31830989);
  return textureSampleLevel(tSky, sSky, uv, 0.0).rgb;
}
fn sunColAt(y: f32) -> vec3f {
  let f = clamp(y / 750.0, 0.0, 14.999);
  let i = i32(f);
  return mix(u.sunCol[i].rgb, u.sunCol[i + 1].rgb, f - f32(i));
}
// the air (chunks/atmo.wgsl's airT): what gets through t metres along a ray from height h0 rising dy a metre
fn layerOD(t: f32, h0: f32, dy: f32, H: f32) -> f32 {
  let e0 = exp(-h0 / H);
  let k = (dy + t * u.mie.z) / H;
  if (abs(k) < 1e-7) { return e0 * t; }
  return e0 * (1.0 - exp(-k * t)) / k;
}
fn airT(t: f32, h0: f32, dy: f32) -> vec3f {
  return exp(-(u.air.x * layerOD(t, h0, dy, u.air.w) + u.rayS.xyz * layerOD(t, h0, dy, u.rayS.w) + u.mie.x * layerOD(t, h0, dy, u.mie.y)));
}
// where a ray from p along d is inside the box (x to y; none if y <= max(x, 0))
fn boxSpan(p: vec3f, d: vec3f) -> vec2f {
  let a0 = (u.bmin.xyz - p) / d;
  let a1 = (u.bmin.xyz + u.bsize.xyz - p) / d;
  return vec2f(max(max(min(a0.x, a1.x), min(a0.y, a1.y)), min(a0.z, a1.z)), min(min(max(a0.x, a1.x), max(a0.y, a1.y)), max(a0.z, a1.z)));
}
// The sea is a shell round the planet: a surface at the height `level` under the camera falls away from there with the
// planet's curve (as the air's heights do, u.mie.z), so that its horizon lies where the planet's does. A ray's height over
// it is then a parabola, and the ray lies under it along one span: from x to y (none: y < x).
fn under(p: vec3f, d: vec3f, level: f32) -> vec2f {
  let o = p.xz - u.cam.xz;
  let a = dot(d.xz, d.xz) * u.mie.z;
  let b = d.y + 2.0 * dot(o, d.xz) * u.mie.z;
  let c = p.y - level + dot(o, o) * u.mie.z;
  if (a < 1e-14) {           // (straight up or down)
    if (abs(b) < 1e-9) { return select(vec2f(0.0, -1.0), vec2f(-1e30, 1e30), c < 0.0); }
    let r = -c / b;
    return select(vec2f(r, 1e30), vec2f(-1e30, r), b > 0.0);
  }
  let disc = b * b - 4.0 * a * c;
  if (disc < 0.0) { return vec2f(0.0, -1.0); }
  let q = -0.5 * (b + select(-1.0, 1.0, b >= 0.0) * sqrt(disc));
  let r1 = q / a;
  let r2 = c / q;
  return vec2f(min(r1, r2), max(r1, r2));
}
// where a ray from p along d is inside the sea: x to y (none: y <= max(x, 0)); z 1 where it leaves through the bottom
fn deckSpan(p: vec3f, d: vec3f) -> vec3f {
  if (u.deck.z <= 0.0) { return vec3f(0.0, -1.0, 0.0); }
  let top = under(p, d, u.deck.y);
  if (top.y <= max(top.x, 0.0)) { return vec3f(0.0, -1.0, 0.0); }
  let lo = under(p, d, u.deck.x);
  if (lo.y > lo.x && lo.x <= 0.0 && lo.y > 0.0) { return vec3f(0.0, 0.0, 1.0); }      // (under the bottom already)
  if (lo.y > lo.x && lo.x > 0.0 && lo.x < top.y) { return vec3f(top.x, lo.x, 1.0); }
  return vec3f(top.x, top.y, 0.0);
}
// The share of the sun's light that reaches p unscattered: through the flat sea in closed form (the world's by ratio
// tracking, sea-world.wgsl), through the cloud by ratio tracking (paths.wgsl's toSun). sg: the cloud's extinction at
// density 1, sd: the sea's (the similar cloud's after a while).
fn toSun(p: vec3f, sg: f32, sd: f32) -> f32 {
  let s = u.sun.xyz;
  var T = 1.0;
  if (seaWorld()) {
    T = seaToSun(p, s, sd);
  } else {
    let ds = deckSpan(p, s);
    if (ds.z > 0.5) { return 0.0; }
    if (ds.y > max(ds.x, 0.0)) { T = exp(-sd * (ds.y - max(ds.x, 0.0))); }
  }
  if (T < 1e-6) { return 0.0; }
  let bs = boxSpan(p, s);
  if (bs.y <= max(bs.x, 0.0)) { return T; }
  var t = max(bs.x, 0.0);
  for (var k = 0; k < 20000; k++) {
    t -= log(1.0 - rnd()) / sg;
    if (t >= bs.y) { break; }
    let pt = p + s * t;
    let qt = (pt - u.bmin.xyz) / u.bsize.xyz;
    let ahead = openAhead(pt, s);
    if (ahead > 0.0) { t += ahead; continue; }
    let m = mediumAt(pt, qt, 0.0);
    if (m.y > 0.0) { t += m.y; continue; }
    T *= 1.0 - m.x;
    if (T < 0.25) { if (rnd() * 0.25 >= T) { return 0.0; } T = 0.25; }
  }
  return T;
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Out {
  rs = (u32(pos.x) * 1973u + u32(pos.y) * 9277u + u32(u.up.w) * 26699u) | 1u;
  rs = rs * 747796405u + 2891336453u;
  let ndc = (pos.xy + vec2f(rnd(), rnd()) - 0.5) / u.limits.xy * 2.0 - 1.0;
  let rd0 = normalize(u.fwd.xyz + u.right.xyz * (ndc.x * u.cam.w) - u.up.xyz * (ndc.y * u.cam.w / u.right.w));
  let ro = u.cam.xyz;
  var p = ro;
  var rd = rd0;
  var sg = u.sun.w;
  var sd = u.deck.z;
  var g = u.bsize.w;
  let similarAfter = i32(u.limits.w);
  let most = i32(u.limits.z);
  var Lsun = vec3f(0.0);
  var Lsky = vec3f(0.0);
  var first = -1.0;          // how far the first collision lay (m)
  var inSea = 0.0;           // whether it lay in the sea
  var scattered = 0;
  let world = seaWorld();
  for (var guard = 0; guard < 200000; guard++) {
    // the next collision in the flat sea: its span along the ray, a distance drawn in it (the world's sea: after the cloud's)
    var ds = vec3f(0.0, -1.0, 0.0);
    var s0 = 0.0;
    var tSea = 1e30;
    if (!world) {
      ds = deckSpan(p, rd);
      s0 = max(ds.x, 0.0);
      if (ds.y > s0) {
        let t = s0 - log(1.0 - rnd()) / sd;
        if (t < ds.y) { tSea = t; }
      }
    }
    // ... and in the cloud, by delta tracking up to the sea's (open air in the strides the medium allows)
    let bs = boxSpan(p, rd);
    var tCloud = 1e30;
    var t = max(bs.x, 0.0);
    var stopped = false;       // the flight's steps ran out short of both: on from there
    if (bs.y > t) {
      let end = min(bs.y, tSea);
      var k = 0;
      for (; k < 400; k++) {
        t -= log(1.0 - rnd()) / sg;
        if (t >= end) { break; }
        let pt = p + rd * t;
        let qt = (pt - u.bmin.xyz) / u.bsize.xyz;
        let ahead = openAhead(pt, rd);
        if (ahead > 0.0) { t += ahead; if (t >= end) { break; } continue; }
        let m = mediumAt(pt, qt, 0.0);
        if (m.y > 0.0) { t += m.y; if (t >= end) { break; } continue; }
        if (rnd() < m.x) { tCloud = t; break; }
      }
      stopped = k == 400;
    }
    // the world's sea: its next collision short of the cloud's (or of where the cloud's steps ran out)
    if (world) {
      tSea = seaHit(p, rd, sd, select(tCloud, t, stopped));
      if (tSea < 1e30) { stopped = false; }
    }
    if (stopped) { p += rd * t; continue; }
    let tHit = min(tCloud, tSea);
    if (tHit >= 1e30) {
      if (first < 0.0) { return Out(vec4f(0.0), vec4f(0.0), vec4f(0.0)); }     // (met nothing: the sky goes there afterwards)
      // out to the sky (past the sea's horizon too); out of the sea's bottom nothing sends light back
      if (world || ds.z < 0.5 || ds.y < s0) { Lsky += sky(rd); }
      break;
    }
    p += rd * tHit;
    if (first < 0.0) { first = distance(p, ro); inSea = select(0.0, 1.0, tSea < tCloud); }
    // (deep in the world's sea, as under the flat deck's bottom, nothing comes back)
    if (world && tSea < tCloud && p.y < seaTop(p.xz) - u.seaC.w) { break; }
    // the sun's light there
    Lsun += toSun(p, sg, sd) * hg(dot(rd, u.sun.xyz), g) * sunColAt(p.y);
    scattered++;
    if (scattered >= most) { break; }
    // (in the world's sea from its SEA_SIMILAR th scattering on: on the flat deck the 4th in place of the 12th made it 0.9%
    // brighter, and walks in the sea are most of the world's sea's cost)
    if (scattered == similarAfter || (world && g > 0.0 && scattered >= SEA_SIMILAR && tSea < tCloud)) { sg = u.sun.w * (1.0 - u.bsize.w); sd = u.deck.z * (1.0 - u.bsize.w); g = 0.0; }
    rd = sampleHg(rd, g);
  }
  // through the air to the camera, as the piece's trace does: the cloud's light (with the film's saturation) as much as gets
  // through, the rest the sky just over the horizon's colour
  let L = Lsun + Lsky;
  let Ls = mix(vec3f(luma(L)), L, u.air.y);
  let th = airT(first, ro.y, rd0.y);
  let haze = sky(normalize(vec3f(rd0.x, max(rd0.y, 0.004), rd0.z)));
  return Out(vec4f(Ls * th + haze * (1.0 - luma(th)), 1.0), vec4f(Lsun, first * 0.001), vec4f(Lsky, inSea));
}
