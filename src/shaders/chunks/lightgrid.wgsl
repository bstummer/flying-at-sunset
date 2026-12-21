#include "seabounce.wgsl"

// The light grid (render/lightgrid.js), as the trace reads it: the light that reaches a point from all round, all of it
// but the sun's unscattered (the sky's, the sea's, the cloud's own scattered light), in cells of the near clipmap level
// around the camera (u.lgO: the render-space centre of its first cell, w the cell; u.lgN: its cells along x, up and
// along z, w 1 once baked), trilinear. A point at its rgb, and how much of it to take (w): all of it but over the
// window's last LG_FADE metres, none past it. (A pass that bakes it can't read it: shaders/chunks/lightsolve.wgsl.)
const LG_FADE = 1500.0;
fn lightGridAt(p: vec3f) -> vec4f {
  if (u.lgN.w < 0.5) { return vec4f(0.0); }
  let n = u.lgN.xyz;
  let f = (p - u.lgO.xyz) / u.lgO.w + 0.5;
  let e = (min(min(f.x, n.x - f.x), min(f.z, n.z - f.z)) - 1.0) * u.lgO.w;
  let w = saturate(e / LG_FADE) * select(0.0, 1.0, f.y > 0.5 && f.y < n.y - 0.5);
  if (w <= 0.0) { return vec4f(0.0); }
  return vec4f(textureSampleLevel(tLight, sLin, vec3f(f.x, f.z, f.y) / vec3f(n.x, n.z, n.y), 0.0).rgb, w);
}
// The grid takes the lit map's texture in the trace (shaders/trace-grid.wgsl: its sixteen are all taken), so past its
// window the trace's own terms take an open sea's lit share (chunks/sealit.wgsl's, with the lit map)
fn seaLitBelow(xz: vec2f, h: f32) -> f32 { return SEA_LIT; }
