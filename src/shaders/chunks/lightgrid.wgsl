#include "ambient.wgsl"

// The clouds' light (the trace, the mist, the probe). From the light grid (render/lightgrid.js): the light that reaches a
// point from all round, all of it but the sun's unscattered (the sky's, the sea's, the cloud's own scattered light),
// trilinear in the cells of the finest level that holds the point (u.lgA: the render-space centre of its first cell, w the
// cell, 0 before it is baked; u.lgB: its cells along x, up and along z, w its first layer in the texture), each level
// fading into the next over its window's last metres (u.lgC.w), over the top of its cells their last layer; past the last
// level's (98 km) a formula (LG_PAST). (A pass that bakes it can't read it: shaders/chunks/lightsolve.wgsl.)
//
// How a view ray takes it (the prototype's step 5e, held there to path-traced frames from 1 to 8 km). A scattering in a
// cloud sends light on nearly straight, so what a camera sees of the light that wandered about in the cloud comes not
// from the surface's first metres but from ~30 m along its ray, through a billow's edge from what lies behind it: read at
// the surface, every fold was a hard-edged disc. By delta-Eddington: a share LIGHT_G^2 of the light goes straight on, the
// rest turns by a phase of LG_PHASE; that light fades along the ray by the extinction less that share (deepT, of what
// gets through the medium itself), the grid's cloud's (LG_SIGMA). Where it turns (deepLight): the sun's light there, the
// grid's, and what the grid misses within its cells, by how much cloud lies toward the sun from the point (own) against
// from its cells (cells), as more of the sun's light has soaked into what lies in the open, less into a crease: shares of
// the sunlight (u.lgC, LG_MISS_K), fitted level by level to millions of points' paths, alike with the sun behind, beside and
// ahead. The coarser cells' light runs too high as well, by a share of itself (u.lgC.z), taken off in the sun's colour: the
// sky's has no such fault. And the sun's light scattered once (firstLight), by the medium's own phase, less what the deep
// light counts of it.
// What stands out from the domes' mean gets more of the deep light, a crease between them less (LG_LUMPS of gLumps,
// chunks/cloud.wgsl, near the camera and past 12 km): the march toward the sun sees only the largest domes, and far off
// the rest have faded from the shape. On the sea by its domes' height. Without it far towers were smooth peach; with it their texture is the tracer's
// (`tower`: 0.7 of it with 0.4 everywhere, 0.9 with this; at 0.8 near clouds were mottled).
const LG_PHASE = LIGHT_G / (1.0 + LIGHT_G);
const LG_TURN = 1.0 - LIGHT_G * LIGHT_G;
const LG_LUMPS = vec2f(0.4, 0.8);
// Past the last level: what reaches a point there, of the sunlight what the cloud toward the sun lets by (x: as own) and
// evenly (y), and of the sky's light on a level top (z). Fitted to the third level's own light 28 to 47 km off (9 to 12%
// off it at the median, but hard creases on towers: nearer than the haze, they read as rock).
const LG_PAST = vec3f(0.25, 0.0145, 1.25);
// a colour film's saturation of the clouds' light: golden-hour orange on the lit faces, the sky's blue in the shade; in
// the fog around the camera, less the deeper it lies in cloud (depth: m): there the light has wandered in from everywhere
const CLOUD_SAT = 1.05;
fn filmed(c: vec3f, sat: f32) -> vec3f { return max(mix(vec3f(luma(c)), c, sat), vec3f(0.0)); }
fn fogSat(depth: f32) -> f32 { return mix(CLOUD_SAT, 1.0, smoothstep(0.0, 30.0, depth)); }
struct GridLight { L: vec3f, own: f32, cells: f32 }
fn deepT(T: f32) -> f32 { return pow(T, LG_TURN * LG_SIGMA / SIGMA); }
// (sc: the sunlight there, tau: the optical depth toward the sun, chunks/cloud.wgsl's sunTau, c: the cosine between the ray
// and the sun)
fn deepLight(lg: GridLight, sc: vec3f, tau: f32, c: f32) -> vec3f {
  let t = tau * LG_SIGMA / SIGMA;
  return max(sc * (exp(-LG_TURN * t) * HG(c, LG_PHASE) + lg.own * exp(-LG_MISS_K * (1.0 - LIGHT_G) * t) + lg.cells) + lg.L, vec3f(0.0));
}
// ... what of it reaches the point from all round (a thing in the cloud there is lit by it: the bird)
fn roundLight(lg: GridLight, sc: vec3f, tau: f32) -> vec3f {
  return max(sc * (lg.own * exp(-LG_MISS_K * (1.0 - LIGHT_G) * tau * LG_SIGMA / SIGMA) + lg.cells) + lg.L, vec3f(0.0));
}
fn firstLight(sc: vec3f, tau: f32, c: f32) -> vec3f { return sc * (exp(-tau) * (HG(c, LIGHT_G) - LG_TURN * HG(c, LG_PHASE))); }
// how much of the light that has scattered often gets through an optical depth `deep` toward the sun (chunks/cloud.wgsl, deepTau)
fn soaked(deep: f32) -> f32 { return exp(-LG_MISS_K * (1.0 - LIGHT_G) * deep * LG_SIGMA / SIGMA); }
// The deep light as the billows shape it. dl0: the grid's; faces: how the cloud faces the light there; lumps: how far the skin's domes stand out; up: the sky's own light
fn shaped(dl0: vec3f, faces: f32, lumps: f32, thru: f32, cosT: f32, up: vec3f) -> vec3f {
  var dl = dl0 * (1.0 + mix(0.45, 1.0, smoothstep(-0.95, -0.2, cosT)) * (0.2 + 1.0 * thru) * lumps);
  dl *= faces;
  // (never less than a part of the sky's own light: a crest thinner than the grid's cells came out as empty air, darker than the sky behind it)
  let least = 1.2 * up;
  dl = 0.5 * (dl + least + sqrt((dl - least) * (dl - least) + 0.02 * least * least));
  return dl * mix(vec3f(0.94, 1.0, 1.16), vec3f(1.0), smoothstep(0.0, 0.6, thru));
}
// how much of level k to take at p, by itself (a: its window's first cell)
fn gridW(p: vec3f, a: vec3f, k: i32) -> f32 {
  let h = u.lgA[k].w;
  if (h <= 0.0) { return 0.0; }
  let n = u.lgB[k].xz;
  let f = (p.xz - a.xz) / h + 0.5;
  return saturate((min(min(f.x, n.x - f.x), min(f.y, n.y - f.y)) - 1.0) * h / u.lgC[k].w);
}
// w of level k's light at p, from the window at a, its layers in the texture from `layer` on
fn gridL(p: vec3f, a: vec3f, layer: f32, k: i32, w: f32) -> GridLight {
  let n = u.lgB[k];
  let f = (p - a) / u.lgA[k].w + 0.5;
  let t = textureSampleLevel(tLight, sLin, vec3f(f.x / n.x, f.z / n.z, (clamp(f.y, 0.5, n.y - 0.5) + layer) / f32(textureDimensions(tLight).z)), 0.0);
  let m = u.lgC[k];
  return GridLight(w * t.rgb, w * m.x, -w * (m.y * pow(max(t.a, 1e-9), LG_MISS_K) + m.z * luma(t.rgb) / luma(sunColorAt(p.y))));
}
fn plus(a: GridLight, b: GridLight) -> GridLight { return GridLight(a.L + b.L, a.own + b.own, a.cells + b.cells); }
fn lightGridAt(p: vec3f) -> GridLight {
  var g = GridLight(vec3f(0.0), 0.0, 0.0);
  var left = 1.0;
  // (where the trace goes over to the far clouds, 41 to 43.5 km off (chunks/clip.wgsl), so does the light: to the level made through
  // them. By the third level's, made through the middle level's clouds, a far one lay bright all over where that one has open air)
  let far = 1.0 - smoothstep(39500.0, 43000.0, length(p.xz - u.camPos.xz));
  for (var k = 0; k < 4; k++) {
    let most = left * select(1.0, far, k == 2);
    var w = most * gridW(p, u.lgA[k].xyz, k);
    // (the level baked anew: its new window fades in over the old one)
    var n = 0.0;
    if (k == u.lgNewK.x) {
      n = most * u.lgNew.w * gridW(p, u.lgNew.xyz, k);
      w *= 1.0 - u.lgNew.w;
      if (n > 0.0) { g = plus(g, gridL(p, u.lgNew.xyz, f32(u.lgNewK.y), k, n)); }
    }
    if (w > 0.0) { g = plus(g, gridL(p, u.lgA[k].xyz, u.lgB[k].w, k, w)); }
    left -= w + n;
    if (left < 1e-3) { return g; }
  }
  return GridLight(g.L + left * LG_PAST.z * bAmb.up.rgb, g.own + left * LG_PAST.x, g.cells + left * LG_PAST.y);
}
