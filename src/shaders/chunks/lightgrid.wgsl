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
// What stands out from the domes' mean gets more of the deep light, a crease between them less (gLumps, chunks/cloud.wgsl; shaped): the march toward the
// sun sees only the largest domes, and far off the rest have faded from the shape. In the sun whole, or towers were smooth peach; in shade a
// sixth of that near by, and none far off.
const LG_PHASE = LIGHT_G / (1.0 + LIGHT_G);
const LG_TURN = 1.0 - LIGHT_G * LIGHT_G;
// Past the last level: what reaches a point there, of the sunlight what the cloud toward the sun lets by (x: as own) and
// evenly (y), and of the sky's light on a level top (z). Fitted to the third level's own light 28 to 47 km off (9 to 12%
// off it at the median, but hard creases on towers: nearer than the haze, they read as rock).
const LG_PAST = vec3f(0.25, 0.0145, 1.25);
// a colour film's saturation of the clouds' light: golden-hour orange on the lit faces, the sky's blue in the shade; in
// the fog around the camera, less the deeper it lies in cloud (depth: m): there the light has wandered in from everywhere
const CLOUD_SAT = 1.05;
fn filmed(c: vec3f, sat: f32) -> vec3f { return max(mix(vec3f(luma(c)), c, sat), vec3f(0.0)); }
const OWN_SKIN = 80.0;    // m: so deep under its surface the camera's own cloud goes over from the light of the clouds seen from outside to a fog's
fn fogSat(depth: f32) -> f32 { return mix(CLOUD_SAT, 1.0, smoothstep(0.0, 30.0, depth)); }
struct GridLight { L: vec3f, own: f32, cells: f32, openR: vec4f, openB: vec4f }   // (the open light: turned)
fn deepT(T: f32) -> f32 { return pow(T, LG_TURN * LG_SIGMA / SIGMA); }
// Against the sun a cloud's edge glows, as far in as the light gets through it: more than the two phases above give, whose light is a thin, even line
// close around the sun and next to nothing 20 degrees off it. A wider lobe (RIM_GLOW of the sunlight, by RIM_G) that fades more slowly with the depth
// (RIM_FADE), and more of the deep light's straight part (RIM_DEEP), so that a rim is as wide as its edge is thin. Far off, where a rim is thinner than
// a pixel, less of both (rimAt, RIM_FAR: from and to, m, and how much is left): it only flickered.
const RIM_GLOW = 0.5;
const RIM_FADE = 0.45;
const RIM_G = 0.7;
const RIM_DEEP = 1.2;
const RIM_FAR = vec3f(4000.0, 16000.0, 0.45);
fn rimAt(t: f32) -> f32 { return mix(1.0, RIM_FAR.z, smoothstep(RIM_FAR.x, RIM_FAR.y, t)); }
// (sc: the sunlight there, tau: the optical depth toward the sun, chunks/cloud.wgsl's sunTau, c: the cosine between the ray
// and the sun, rim: how much of the rims' glow, by how far off the point is)
fn deepLight(lg: GridLight, sc: vec3f, tau: f32, c: f32, rim: f32) -> vec3f {
  let t = tau * LG_SIGMA / SIGMA;
  return max(sc * ((1.0 + rim * RIM_DEEP * smoothstep(0.35, 0.98, c)) * exp(-LG_TURN * t) * HG(c, LG_PHASE) + lg.own * exp(-LG_MISS_K * (1.0 - LIGHT_G) * t) + lg.cells) + lg.L, vec3f(0.0));
}
// ... what of it reaches the point from all round (a thing in the cloud there is lit by it: the bird)
fn roundLight(lg: GridLight, sc: vec3f, tau: f32) -> vec3f {
  return max(sc * (lg.own * exp(-LG_MISS_K * (1.0 - LIGHT_G) * tau * LG_SIGMA / SIGMA) + lg.cells) + lg.L, vec3f(0.0));
}
fn firstLight(sc: vec3f, tau: f32, c: f32, rim: f32) -> vec3f { return sc * (exp(-tau) * (HG(c, LIGHT_G) - LG_TURN * HG(c, LG_PHASE)) + rim * RIM_GLOW * exp(-RIM_FADE * tau) * HG(c, RIM_G)); }
// how much of the light that has scattered often gets through an optical depth `deep` toward the sun (chunks/cloud.wgsl, deepTau)
fn soaked(deep: f32) -> f32 { return exp(-LG_MISS_K * (1.0 - LIGHT_G) * deep * LG_SIGMA / SIGMA); }
// The grid's light on a billow that faces the way n (chunks/facing.wgsl; 1 long where that is plain). The grid's own is a mean from all round, over cells
// of 128 m and more: every face of a billow had the same, its folds too. In its place, for OPEN_PART of the sky's share of it, what of the open light
// (light-gather.wgsl) falls on that face: tops have the sky's, folds little, and a face turned to sunlit cloud has that cloud's gold on top
// (OPEN_WARM). The sun's light that has wandered through the cloud itself stays as it is. (openR, openB: the open light's red and blue, w their mean,
// xyz by where they come from; what is the sky's of a red and a blue and what the sun's, by the two colours, sky and sc.)
// part: how much of all that (none deep in fog, which has no face).
const OPEN_PART = 0.85;
const OPEN_WARM = 0.45;
fn turned(lg: GridLight, n: vec3f, sc: vec3f, part: f32) -> GridLight {
  var g = lg;
  let sky = bAmb.up.rgb;
  let r = max(lg.openR.w + 2.0 * dot(lg.openR.xyz, n), 0.1 * lg.openR.w);
  let b = max(lg.openB.w + 2.0 * dot(lg.openB.xyz, n), 0.1 * lg.openB.w);
  let det = min(sky.r * sc.b - sc.r * sky.b, -1e-9);   // (under 0, the sun's being the redder; without any sunlight nothing is turned)
  let was = clamp((lg.L.r * sc.b - sc.r * lg.L.b) / det, 0.0, lg.L.b / sky.b);
  let cool = max((r * sc.b - sc.r * b) / det, 0.0);
  let warm = max((sky.r * b - r * sky.b) / det, 0.0);
  g.L = max(lg.L + part * OPEN_PART * ((cool - was) * sky + OPEN_WARM * warm * sc), 0.12 * lg.L);
  return g;
}
// The deep light as the billows shape it. dl0: the grid's; faces: how the cloud faces the light there; lumps: how far the skin's domes stand out; up: the sky's own light;
// t: how far off (m)
// In shade (thru: how much of the sunlight gets there) it is set as a photographer would have it: large, calm, dark masses, less detail in them than in what the sun
// lights (the photographs in reference/light/: a quarter to six tenths of it; the author, 2026-12-26). Darker than it is (SHADE_LEVEL), with more between its light
// and dark, in the broad light alone, hardly any in the creases (SHADE_CON, about the sky's own light); near by, where little sunlight gets (SHADE_DEEP), what is
// brighter than the sky's light held back (SHADE_TOP); its hollows lifted a little, by a share of the sky's light that fades out as they brighten (SHADE_LIFT: a floor
// made one flat patch of a valley); and the darker, the more in one blue (SHADE_COOL, SHADE_HUE): what is left in a deep fold is the sun's light that came through the
// cloud, and dark, that is brown. Far off (SHADE_FAR; x: near, y: far) its hollows are lighter and bluer.
const SHADE_FAR = vec2f(1500.0, 7000.0);
const SHADE_LUMPS = vec2f(0.22, 0.0);
const SHADE_LEVEL = vec2f(0.74, 0.7);
const SHADE_CON = 0.45;
const SHADE_TOP = 0.12;
const SHADE_DEEP = 0.4;     // (fading out up to so much sunlight: up to 0.05 of it, ragged dark patches with hard edges)
const SHADE_LIFT = vec2f(0.14, 0.3);
const SHADE_COOL = vec2f(0.85, 0.9);
const SHADE_HUE = array<vec3f, 2>(vec3f(0.786, 0.972, 1.912), vec3f(0.62, 0.98, 2.33));   // (of luma 1)
fn shaped(dl0: vec3f, faces: f32, lumps: f32, thru: f32, cosT: f32, up: vec3f, t: f32) -> vec3f {
  let far = smoothstep(SHADE_FAR.x, SHADE_FAR.y, t);
  let shade = 1.0 - smoothstep(0.0, 0.6, thru);
  let sky = luma(up);
  var dl = dl0 * mix(1.0, mix(SHADE_LEVEL.x, SHADE_LEVEL.y, far) * pow(clamp(luma(dl0) / sky, 0.1, 1.15), SHADE_CON), shade);
  dl *= pow(max(luma(dl0) / sky, 1.0), -SHADE_TOP * (1.0 - far) * (1.0 - smoothstep(0.0, SHADE_DEEP, thru)));
  dl *= faces * max(1.0 + mix(0.45, 1.0, smoothstep(-0.95, -0.2, cosT)) * mix(mix(SHADE_LUMPS.x, SHADE_LUMPS.y, far), 1.2, thru) * lumps, 0.3);
  let hue = mix(SHADE_HUE[0], SHADE_HUE[1], far);
  let lift = mix(SHADE_LIFT.x, SHADE_LIFT.y, far) * sky;
  dl += lift * exp(-0.5 * luma(dl) / lift) * hue;
  let y = luma(dl);
  dl = mix(dl, y * hue, shade * mix(SHADE_COOL.x, SHADE_COOL.y, far) * (1.0 - smoothstep(0.1, 3.0, y / sky)));
  return dl * mix(vec3f(1.0), vec3f(0.94, 0.97, 1.16), shade);
}
// The sunlight on a cloud as a photograph of the hour has it: rose where the last of it falls, orange in the hollows, gold on the faces, cream on the
// brightest tops. Lit by one colour, a face from crown to foot was one flat orange. The sun's colour is taken to a power, as if through more air or
// less (GOLD_AIR, for its red and green and for its blue), by how bright the sun's share of the light is (GOLD_AT, of the sunlight), more of it high
// up, where the sun's own has less gold (GOLD_LOW, GOLD_HIGH: over GOLD_UP, m), but never redder than GOLD_RED (its red over its green: low down, with the sky's blue on
// top, that was salmon); where next to none falls, in shade, it is left as it is. Bright is what is bright in the picture, as on film: exposed for more than
// a sunlit frame is (GOLD_GAIN), what the sun lights counts for more (GOLD_FILM), or the tops seen from above, lit at a grazing angle, were pink. And near by a dim
// surface is mist, whose light has wandered in from everywhere: less of all this there (GOLD_NEAR: from and to, m, and how much is left), or it was a flat card of salmon.
// And that light has more between its light and dark (GOLD_CON, about GOLD_FULL; from GOLD_DIM of that down no more of it, or it goes over into the shade through
// brown). The brightest is held back, so that it keeps its billows: over GOLD_HOLD but for rims against the sun (GOLD_TOP), over GOLD_GLARE all of it (GOLD_OVER): a rim there
// is white on the screen long before, and one many times brighter than white flickers where a ray now meets it and now doesn't.
// The sunlight is brighter high up, and a tower's head was white where the rest of the frame is gold: evened out (GOLD_EVEN) from GOLD_UP.x on, over GOLD_EVEN_AT of
// the sunlight: so slowly that a cloud always gets brighter with more of the sun on it. (Where it once got darker, every lit patch had a dark outline.)
// First the shade's own colour: the sky's blue with a hundredth or two of the sun's orange in it is a pink lilac (light added up has no green there), never the
// slate of a photograph's shade. It is taken toward one quiet blue (QUIET_HUE; QUIET: how much of its own colour is kept, and how much toward the sun, where the air's
// warm light lies over it: slate is charcoal there), and has its own again over QUIET_AT of the sunlight, where the rose of the last of it begins.
// C0: a cloud's light, all of it, before the air (as a whole cloud's: a thin edge's over how much it covers); h: its height; c: the cosine between the ray and the sun; gain: the exposure's (bExpo, of the frame before); t: how far off (m)
const GOLD_AT = array<f32, 5>(log2(0.015), log2(0.05), log2(0.12), log2(0.24), log2(0.5));
const GOLD_AIR = array<vec2f, 5>(vec2f(1.0, 1.0), vec2f(2.0, 1.05), vec2f(2.0, 1.35), vec2f(1.5, 1.9), vec2f(0.78, 1.4));
const GOLD_LOW = vec2f(1.08, 1.1);
const GOLD_HIGH = vec2f(1.1, 1.1);
const GOLD_UP = vec2f(1500.0, 7500.0);
const GOLD_RED = 2.6;
const GOLD_GAIN = 0.55;
const GOLD_FILM = 0.7;
const GOLD_NEAR = vec3f(150.0, 1800.0, 0.55);
const GOLD_FULL = 0.28;
const GOLD_DIM = 0.55;
const GOLD_CON = 0.6;
const GOLD_HOLD = 0.4;
const GOLD_TOP = 0.4;
const GOLD_GLARE = 0.7;
const GOLD_OVER = 0.85;
const GOLD_EVEN = 1.0;
const GOLD_EVEN_AT = vec2f(log2(0.1), log2(0.45));
const QUIET_AT = vec2f(log2(0.025), log2(0.09));
const QUIET = vec2f(0.36, 0.85);
const QUIET_HUE = vec3f(0.832, 1.003, 1.464);   // (of luma 1)
fn golden(C0: vec3f, h: f32, c: f32, gain: f32, t: f32) -> vec3f {
  let sc = sunColorAt(h);
  let sky = bAmb.up.rgb;
  let below = min(sky.r * sc.b - sc.r * sky.b, -1e-9);
  let own = log2(max((sky.r * C0.b - C0.r * sky.b) / below, 1e-4));   // (the sun's share: as in turned)
  let C = mix(luma(C0) * QUIET_HUE, C0, mix(mix(QUIET.x, QUIET.y, smoothstep(0.2, 0.95, c)), 1.0, smoothstep(QUIET_AT.x, QUIET_AT.y, own)));
  let w = max((sky.r * C.b - C.r * sky.b) / below, 0.0);
  let x = log2(max(w, 1e-4)) + smoothstep(0.05, 0.12, w) * GOLD_FILM * log2(clamp(gain / GOLD_GAIN, 1.0, 3.0));
  var k = GOLD_AIR[0];
  for (var i = 1; i < 5; i++) { k = mix(k, GOLD_AIR[i], saturate((x - GOLD_AT[i - 1]) / (GOLD_AT[i] - GOLD_AT[i - 1]))); }
  k *= mix(GOLD_LOW, GOLD_HIGH, smoothstep(GOLD_UP.x, GOLD_UP.y, h));
  k.x = min(k.x, log(GOLD_RED) / log(sc.r / sc.g));
  k = mix(vec2f(1.0), k, max(mix(GOLD_NEAR.z, 1.0, smoothstep(GOLD_NEAR.x, GOLD_NEAR.y, t)), smoothstep(0.15, 0.35, w)));
  let y = luma(sc);
  let hue = pow(sc / y, k.xxy);
  let top = GOLD_TOP * (1.0 - smoothstep(0.2, 0.9, c));
  let even = pow(max(y / luma(sunColorAt(GOLD_UP.x)), 1.0), -GOLD_EVEN * smoothstep(GOLD_EVEN_AT.x, GOLD_EVEN_AT.y, log2(max(w, 1e-4))));
  let lit = even * pow(clamp(w, GOLD_DIM * GOLD_FULL, GOLD_HOLD) / GOLD_FULL, GOLD_CON) * pow(max(w / GOLD_HOLD, 1.0), -top) * pow(max(w / GOLD_GLARE, 1.0), top - GOLD_OVER);
  return max(C + w * (mix(1.0, lit, smoothstep(0.03, 0.1, w)) * y / luma(hue) * hue - sc), 0.05 * C);
}
// (what it makes of C, as a factor of its colours)
fn goldenBy(C: vec3f, h: f32, c: f32, gain: f32, t: f32) -> vec3f { return golden(C, h, c, gain, t) / max(C, vec3f(1e-9)); }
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
  let q = vec3f(f.x / n.x, f.z / n.z, (clamp(f.y, 0.5, n.y - 0.5) + layer) / f32(textureDimensions(tLightOpen).z));
  let openR = textureSampleLevel(tLightOpen, sLin, q, 0.0);
  let openB = textureSampleLevel(tLightOpen, sLin, q + vec3f(0.0, 0.0, 0.5), 0.0);
  return GridLight(w * t.rgb, w * m.x, -w * (m.y * pow(max(t.a, 1e-9), LG_MISS_K) + m.z * luma(t.rgb) / luma(sunColorAt(p.y))), w * t.r / max(1.0 - openR.w, 0.02) * openR, w * t.b / max(1.0 - openB.w, 0.02) * openB);
}
fn plus(a: GridLight, b: GridLight) -> GridLight { return GridLight(a.L + b.L, a.own + b.own, a.cells + b.cells, a.openR + b.openR, a.openB + b.openB); }
fn lightGridAt(p: vec3f) -> GridLight {
  var g = GridLight(vec3f(0.0), 0.0, 0.0, vec4f(0.0), vec4f(0.0));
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
  // (its open light the sky's half of all round, from above)
  let past = left * LG_PAST.z * bAmb.up.rgb;
  let half = vec4f(0.0, 0.25, 0.0, 0.5);
  return plus(g, GridLight(past, left * LG_PAST.x, left * LG_PAST.y, past.r * half, past.b * half));
}
