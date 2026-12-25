// How the cloud faces the light where a view ray meets it (the trace's own cloud, trace.wgsl; the clouds seen from outside, trace-face.wgsl)
//
// The light grid's light is one for a whole cell, so a bulge had as much of it on its shaded side as toward the sun. Up and toward the sun: by the
// one or the other as the sunlight fades, the faces tore along where it does.
// (The deep light where the camera sees it, facing's and shaped's (chunks/lightgrid.wgsl), is the same for the clouds seen from outside and for the
// one the camera is in, or the whole picture changes colour in the frame it crosses a surface.)
fn towardLight() -> vec3f { return normalize(vec3f(u.sunDir.x, 0.7, u.sunDir.z)); }
// (of the large shapes' slope: chunks/cloud.wgsl, gSlope)
fn slopeToward(slope: vec3f) -> f32 { return clamp(dot(slope, towardLight()) / max(length(slope), 0.2), -1.0, 1.0); }
// At wp, d from its surface, mid the large shapes' slope there (slopeToward): the logarithm of how much more light it has (x), and what of that comes as light
// from the one side does (y)
fn facesAt(wp: vec3f, d: f32, lv: i32, wLv: f32, live: f32, lod: f32, mid: f32, t: f32) -> vec2f {
  let toward = towardLight();
  let reach = max(26.0, 1.5 * t * u.pix);
  let q = wp + toward * reach;
  let small1 = clamp((cloudAt(q, vec3f(macroAt(q, lv), live, f32(lv)), lod, wLv) - d) / reach, -1.0, 1.0);
  let l1 = max(select(lv, lv + 1, wLv > 0.5), 1);
  let big1 = clamp((macroAt(wp + toward * 320.0, l1) - macroAt(wp, l1)) / 320.0, -1.0, 1.0);
  return vec2f(0.45 * big1, 0.4 * (mid - big1) + 0.3 * (1.0 - 0.5 * smoothstep(5000.0, 14000.0, t)) * (small1 - mid));
}
// (thru: how much of the sunlight gets there, soaked: in shade, where the light comes from all round, softer)
fn facing(f: vec2f, thru: f32) -> f32 { return min(exp(f.x + mix(0.5, 1.0, smoothstep(0.0, 0.5, thru)) * f.y), 1.5); }
