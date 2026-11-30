// A medium for march.wgsl and paths.wgsl: the generated cloud's baked field (tD: red the signed distance
// over u.field.x, 0.5 at the surface; green how young the cloud is). Its surface is moved by two sizes of billow noise
// (u.noise1, u.noise2: height and tile, m) and, where u.noise1.z is over 0, by the surface renderer's skin of packed
// domes (domeLift: its largest cell u.noise1.z m, u.noise1.w sizes); the density ramps from nothing to full over the edge's
// width (u.field.y) inward, and the cloud is cut at a base (u.field.z), fading in over three edge widths above it.
// The interface is medium-volume.wgsl's. Here the distance says where no cloud can be, so open air is crossed in strides.

@group(0) @binding(1) var tD: texture_3d<f32>;
@group(0) @binding(2) var sMip: sampler;
@group(0) @binding(3) var tDome: texture_3d<f32>;
@group(0) @binding(4) var tN: texture_3d<f32>;
@group(0) @binding(5) var sRep: sampler;
const THIN = 0.006;
// under the base there is no cloud: up to it, or out of the box
fn openAhead(p: vec3f, rd: vec3f) -> f32 {
  let below = u.field.z - p.y;
  if (below <= 0.0) { return 0.0; }
  if (rd.y <= 1e-4) { return 1e30; }
  return below / rd.y + 0.5;
}

// ---- the domes: the surface renderer's skin (page/surface.js's SKIN, the winner of reviews 47 to 49), at render time as the
// engine draws its own: sizes DOME_RATIO apart from the largest, each up to u.skin.x of its cell high (the surface renderer's:
// 0.45), looked up at the nearest point of the baked surface; the smaller ones on the crowns of the larger and kept out of
// their creases by u.skin.z (0.6); on young faces that look up all of it, elsewhere the largest DOME_KEPT sizes
// DOME_OFF_CROWN of it and each size below u.skin.y (0.4) of the one above (medium.js's domeH, domeOn, domeStep). Each size
// drawn in by its mean (DOME_MEAN of its height), so they move the surface in and out about the
// body's girth where the surface renderer's only raised it. Unlike the surface renderer's: drawn at every size whatever a
// pixel covers (the tracer's many samples a pixel average what is smaller), their lattices not bent, and read from a tile
// (shaders/dome-tile.wgsl: 8 cells, a size a channel).
const DOME_RATIO = 2.3;
const DOME_OFF_CROWN = 0.85;
const DOME_KEPT = 2.0;
const DOME_MEAN = 0.44;
// packed domes at a point (in cells) of size i: the height of the highest there (0 to 1)
fn domesAt(p: vec3f, i: i32) -> f32 {
  let t = textureSampleLevel(tDome, sRep, p / 8.0, 0.0);
  return t[i % 4] * (1.0 / 0.94);
}
// how far the domes move the surface out at p (q in the box), d0 its distance to the baked surface (m), youth the field's there
fn domeLift(p: vec3f, q: vec3f, d0: f32, youth: f32) -> f32 {
  // (the surface's normal from the field a cell along each axis: one-sided, the field at q is red0)
  let qe = 1.0 / vec3f(textureDimensions(tD));
  let red0 = 0.5 - d0 / u.field.x;
  let gr = (vec3f(textureSampleLevel(tD, sMip, q + vec3f(qe.x, 0.0, 0.0), 0.0).r, textureSampleLevel(tD, sMip, q + vec3f(0.0, qe.y, 0.0), 0.0).r,
    textureSampleLevel(tD, sMip, q + vec3f(0.0, 0.0, qe.z), 0.0).r) - red0) / (u.bsize.xyz * qe);
  let n = normalize(vec3f(0.0, 1e-7, 0.0) - gr);
  let s = p - n * d0;
  let crown = smoothstep(0.5, 0.85, youth) * mix(0.5, 1.0, smoothstep(-0.4, 0.3, n.y));
  var cell = u.noise1.z;
  var h = 0.0;
  var prev = 1.0;
  for (var i = 0; i < i32(u.noise1.w); i++) {
    let face = mix(DOME_OFF_CROWN * pow(u.skin.y, max(f32(i) - DOME_KEPT + 1.0, 0.0)), 1.0, crown);
    let w = face * mix(1.0 - u.skin.z, 1.0, smoothstep(0.0, 0.4, prev));
    let dm = domesAt(s / cell + vec3f(7.3, 1.7, 4.1) * f32(i + 1), i);
    // (u.skin.w over 0: each dome's height to that power, so domes narrow toward their tops and part in deeper creases;
    // its mean, 0.446 at 1, falls as the power to the -0.6 (a Monte Carlo of the lattice: 0.35 at 1.5, 0.28 at 2))
    if (u.skin.w > 0.0) { h += u.skin.x * cell * w * (pow(dm, u.skin.w) - 0.446 * pow(u.skin.w, -0.6)); }
    else { h += u.skin.x * cell * w * (dm - DOME_MEAN); }
    prev = dm;
    cell /= DOME_RATIO;
  }
  return h;
}

fn mediumAt(p: vec3f, q: vec3f, lod: f32) -> vec2f {
  let f = textureSampleLevel(tD, sMip, q, 0.0);
  var d = (0.5 - f.r) * u.field.x;
  // how far out the noise and the domes can move the surface (the domes: the sum of their sizes' heights, of which a dome
  // rises at most 0.6 over its mean and sinks 0.44 under it)
  let domeAll = select(0.0, u.skin.x * u.noise1.z * (1.0 - pow(1.0 / DOME_RATIO, u.noise1.w)) / (1.0 - 1.0 / DOME_RATIO), u.noise1.z > 0.0);
  let domeOut = select(0.62, pow(1.04, u.skin.w) - 0.446 * pow(u.skin.w, -0.6) + 0.02, u.skin.w > 0.0);
  let reach = 0.6 * (u.noise1.x + u.noise2.x) + domeOut * domeAll;
  // (half the distance: the bake's billows leave the field's slope under 2; 8 m: the field's 8 bits)
  if (d > reach + 8.0) { return vec2f(0.0, 0.5 * (d - reach)); }
  if (p.y < u.field.z) { return vec2f(0.0); }
  // (u.noise2.w over 0: old cloud's edge that wide (m), young cloud's u.field.y, by the field's youth: crisp crowns, frayed old
  // flanks and feet)
  let ew = select(u.field.y, mix(u.noise2.w, u.field.y, smoothstep(0.3, 0.8, f.g)), u.noise2.w > 0.0);
  if (domeAll > 0.0 && d > -(ew + 40.0 + DOME_MEAN * domeAll)) { d -= domeLift(p, q, d, f.g); }
  if (d > -1.5 * (u.noise1.x + u.noise2.x) - ew) {
    let n1 = textureSampleLevel(tN, sRep, p / u.noise1.y, 0.0);
    let n2 = textureSampleLevel(tN, sRep, p / u.noise2.y + vec3f(0.31, 0.17, 0.53), 0.0);
    // (u.noise2.z over 0: that share of the fine noise kept to faces that look up, by the field 80 m above: crowns and tops
    // carry it, flanks and bellies less)
    var w2 = 1.0;
    if (u.noise2.z > 0.0) {
      let dUp = (0.5 - textureSampleLevel(tD, sMip, q + vec3f(0.0, 80.0 / u.bsize.y, 0.0), 0.0).r) * u.field.x;
      w2 = 1.0 - u.noise2.z * (1.0 - smoothstep(0.0, 0.7, (dUp - d) / 80.0));
    }
    d += u.noise1.x * (1.0 - n1.z - 0.6 * n1.w) + u.noise2.x * w2 * (1.0 - n2.z - 0.6 * n2.w);
  }
  // (u.field.w over 0: the engine's profile instead, a step to that share of the density at the surface, rising to all of it
  // over the edge's width, linearly: src/constants.js's CLOUD_EDGE0 and CLOUD_EDGE_W)
  var rho = smoothstep(0.0, ew, -d);
  if (u.field.w > 0.0) { rho = select(0.0, u.field.w + (1.0 - u.field.w) * saturate(-d / ew), d < 0.0); }
  return vec2f(rho * smoothstep(u.field.z, u.field.z + 3.0 * u.field.y, p.y), 0.0);
}
