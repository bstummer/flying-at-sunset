#include "seabounce.wgsl"

// The light grid (render/lightgrid.js), as the trace reads it: the light that reaches a point from all round, all of it
// but the sun's unscattered (the sky's, the sea's, the cloud's own scattered light), in cells of the near clipmap level
// around the camera (u.lgO: the render-space centre of its first cell, w the cell; u.lgN: its cells along x, up and
// along z, w 1 once baked), trilinear, the similar cloud's beam there (beam), and how much of it to take (w): all of it
// but over the window's last LG_FADE metres, none past it. (A pass that bakes it can't read it:
// shaders/chunks/lightsolve.wgsl.)
//
// How a view ray takes it (the prototype's step 5e, held there to path-traced frames from 1 to 8 km). A scattering in a
// cloud sends light on nearly straight, so what a camera sees of the light that wandered about in the cloud comes not
// from the surface's first metres but from ~30 m along its ray, through a billow's edge from what lies behind it: read at
// the surface, every fold was a hard-edged disc. By delta-Eddington: a share LIGHT_G^2 of the light goes straight on, the
// rest turns by a phase of LG_PHASE; that light fades along the ray by the extinction less that share (deepT, of what
// gets through the medium itself), the grid's cloud's (LG_SIGMA). Where it turns (deepLight): the sun's light there, the
// grid's, and what the grid misses within its cells, by how much cloud lies toward the sun from the point against from
// its cells (more of the sun's light has soaked into what lies in the open, less into a crease: LG_MISS of the sunlight,
// LG_MISS_K, fitted to 2.9 million points' paths, alike with the sun behind, beside and ahead). And the sun's light
// scattered once (firstLight), by the medium's own phase, less what the deep light counts of it.
const LG_ON = true;
const LG_PHASE = LIGHT_G / (1.0 + LIGHT_G);
const LG_TURN = 1.0 - LIGHT_G * LIGHT_G;
const LG_MISS = 0.061;
const LG_MISS_K = 0.6;
struct GridLight { L: vec3f, beam: f32, w: f32 }
fn deepT(T: f32) -> f32 { return pow(T, LG_TURN * LG_SIGMA / SIGMA); }
// (sc: the sunlight there, tau: the optical depth toward the sun, c: the cosine between the ray and the sun)
fn deepLight(lg: GridLight, sc: vec3f, tau: f32, c: f32) -> vec3f {
  let t = tau * LG_SIGMA / SIGMA;
  let miss = LG_MISS * (exp(-LG_MISS_K * (1.0 - LIGHT_G) * t) - pow(max(lg.beam, 1e-9), LG_MISS_K));
  return max(sc * (exp(-LG_TURN * t) * HG(c, LG_PHASE) + miss) + lg.L, vec3f(0.0));
}
fn firstLight(sc: vec3f, tau: f32, c: f32) -> vec3f { return sc * (exp(-tau) * (HG(c, LIGHT_G) - LG_TURN * HG(c, LG_PHASE))); }
const LG_FADE = 1500.0;
fn lightGridAt(p: vec3f) -> GridLight {
  if (u.lgN.w < 0.5) { return GridLight(vec3f(0.0), 0.0, 0.0); }
  let n = u.lgN.xyz;
  let f = (p - u.lgO.xyz) / u.lgO.w + 0.5;
  let e = (min(min(f.x, n.x - f.x), min(f.z, n.z - f.z)) - 1.0) * u.lgO.w;
  let w = saturate(e / LG_FADE) * select(0.0, 1.0, f.y > 0.5 && f.y < n.y - 0.5);
  if (w <= 0.0) { return GridLight(vec3f(0.0), 0.0, 0.0); }
  let t = textureSampleLevel(tLight, sLin, vec3f(f.x, f.z, f.y) / vec3f(n.x, n.z, n.y), 0.0);
  return GridLight(t.rgb, t.a, w);
}
// The grid takes the lit map's texture in the trace (shaders/trace-grid.wgsl: its sixteen are all taken), so past its
// window the trace's own terms take an open sea's lit share (chunks/sealit.wgsl's, with the lit map)
fn seaLitBelow(xz: vec2f, h: f32) -> f32 { return SEA_LIT; }
