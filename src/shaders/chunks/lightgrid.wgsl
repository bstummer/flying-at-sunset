#include "seabounce.wgsl"

// The light grid (render/lightgrid.js), as the trace reads it: the light that reaches a point from all round, all of it
// but the sun's unscattered (the sky's, the sea's, the cloud's own scattered light), trilinear in the cells of the finest
// level that holds the point (u.lgA: the render-space centre of its first cell, w the cell, 0 before it is baked; u.lgB: its
// cells along x, up and along z, w its first layer in the texture), each level fading into the next over its window's last
// metres (u.lgC.w); w: how much of it to take, none past the last. (A pass that bakes it can't read it:
// shaders/chunks/lightsolve.wgsl.)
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
// chunks/cloud.wgsl, near the camera and past 12 km): the march toward the sun sees only the largest domes, and far off the rest have faded from the
// shape. On the sea by its domes' height. Without it far towers were smooth peach; with it their texture is the tracer's
// (`tower`: 0.7 of it with 0.4 everywhere, 0.9 with this; at 0.8 near clouds were mottled).
const LG_ON = true;
const LG_PHASE = LIGHT_G / (1.0 + LIGHT_G);
const LG_TURN = 1.0 - LIGHT_G * LIGHT_G;
const LG_MISS_K = 0.6;
const LG_LUMPS = vec2f(0.4, 0.8);
struct GridLight { L: vec3f, own: f32, cells: f32, w: f32 }
fn deepT(T: f32) -> f32 { return pow(T, LG_TURN * LG_SIGMA / SIGMA); }
// (sc: the sunlight there, tau: the optical depth toward the sun, c: the cosine between the ray and the sun)
fn deepLight(lg: GridLight, sc: vec3f, tau: f32, c: f32) -> vec3f {
  let t = tau * LG_SIGMA / SIGMA;
  return max(sc * (exp(-LG_TURN * t) * HG(c, LG_PHASE) + lg.own * exp(-LG_MISS_K * (1.0 - LIGHT_G) * t) + lg.cells) + lg.L, vec3f(0.0));
}
fn firstLight(sc: vec3f, tau: f32, c: f32) -> vec3f { return sc * (exp(-tau) * (HG(c, LIGHT_G) - LG_TURN * HG(c, LG_PHASE))); }
// how much of level k to take at p, by itself
fn gridW(p: vec3f, k: i32) -> f32 {
  let h = u.lgA[k].w;
  if (h <= 0.0) { return 0.0; }
  let n = u.lgB[k].xyz;
  let f = (p - u.lgA[k].xyz) / h + 0.5;
  let e = (min(min(f.x, n.x - f.x), min(f.z, n.z - f.z)) - 1.0) * h;
  return saturate(e / u.lgC[k].w) * select(0.0, 1.0, f.y > 0.5 && f.y < n.y - 0.5);
}
fn lightGridAt(p: vec3f) -> GridLight {
  var g = GridLight(vec3f(0.0), 0.0, 0.0, 0.0);
  for (var k = 0; k < 3; k++) {
    let w = (1.0 - g.w) * gridW(p, k);
    if (w > 0.0) {
      let n = u.lgB[k];
      let f = (p - u.lgA[k].xyz) / u.lgA[k].w + 0.5;
      let t = textureSampleLevel(tLight, sLin, vec3f(f.x / n.x, f.z / n.z, (f.y + n.w) / f32(textureDimensions(tLight).z)), 0.0);
      let m = u.lgC[k];
      g.L += w * t.rgb;
      g.own += w * m.x;
      g.cells -= w * (m.y * pow(max(t.a, 1e-9), LG_MISS_K) + m.z * luma(t.rgb) / luma(sunColorAt(p.y)));
      g.w += w;
    }
    if (g.w >= 1.0) { break; }
  }
  let q = 1.0 / max(g.w, 1e-6);
  return GridLight(g.L * q, g.own * q, g.cells * q, g.w);
}
// The grid takes the lit map's texture in the trace (shaders/trace-grid.wgsl: its sixteen are all taken), so past its
// window the trace's own terms take an open sea's lit share (chunks/sealit.wgsl's, with the lit map)
fn seaLitBelow(xz: vec2f, h: f32) -> f32 { return SEA_LIT; }
