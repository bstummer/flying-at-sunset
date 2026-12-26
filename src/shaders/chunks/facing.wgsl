// How the cloud faces the light where a view ray meets it (the trace's own cloud, trace.wgsl; the clouds seen from outside, trace-face.wgsl)
//
// The light grid's light is one for a whole cell, so a bulge had as much of it on its shaded side as toward the sun. Up and toward the sun: by the
// one or the other as the sunlight fades, the faces tore along where it does.
// (The deep light where the camera sees it, facing's and shaped's (chunks/lightgrid.wgsl), is the same for the clouds seen from outside and for the
// one the camera is in, or the whole picture changes colour in the frame it crosses a surface.)
fn towardLight() -> vec3f { return normalize(vec3f(u.sunDir.x, 0.7, u.sunDir.z)); }
// (of the large shapes' slope: chunks/cloud.wgsl, gSlope)
fn slopeToward(slope: vec3f) -> f32 { return clamp(dot(slope, towardLight()) / max(length(slope), 0.2), -1.0, 1.0); }
// How far off (m) the way a billow faces goes over from its domes' to the large shapes' alone: each dome lit apart, a far tower was a heap of pebbles
const WAY_FAR = vec2f(300.0, 2500.0);
// At wp, d from its surface, mid the large shapes' slope there (slopeToward). light: the logarithm of how much more light it has (x), and what of that comes as
// light from the one side does (y); way: which way its billow faces, over its domes (about 1 long, shorter where they are level: chunks/lightgrid.wgsl, turned)
struct Faces { light: vec2f, way: vec3f }
fn facesAt(wp: vec3f, d: f32, lv: i32, wLv: f32, live: f32, lod: f32, mid: f32, t: f32) -> Faces {
  let toward = towardLight();
  // (over a longer stretch the farther off: the smallest domes are to show there by their outlines, not each lit apart)
  let reach = max(28.0, max(1.5 * u.pix, 0.012) * t);
  var g = vec3f(0.0);
  var broad = vec3f(0.0);
  for (var k = 0; k < 3; k++) {
    var q = wp;
    q[k] += reach;
    g[k] = (cloudAt(q, vec3f(macroAt(q, lv), live, f32(lv)), lod, wLv) - d) / reach;
    broad += gSlope;
  }
  let small1 = clamp(dot(g, toward), -1.0, 1.0);
  let l1 = max(select(lv, lv + 1, wLv > 0.5), 1);
  let big1 = clamp((macroAt(wp + toward * 320.0, l1) - macroAt(wp, l1)) / 320.0, -1.0, 1.0);
  return Faces(vec2f(0.45 * big1, 0.4 * (mid - big1) + 0.3 * (1.0 - 0.5 * smoothstep(5000.0, 14000.0, t)) * (small1 - mid)), mix(g / max(length(g), 0.35), broad / max(length(broad), 1.0), smoothstep(WAY_FAR.x, WAY_FAR.y, t)));
}
// (thru: how much of the sunlight gets there, soaked: in the sun each billow has a light side and a dark one, with the sun behind one too, or a great face is one flat
// glow; in shade, where the light comes from all round, a billow's own faces are softer; near by a whole cloud there has
// the plainer light and dark side for it (x), or its shade was one even wall. t: how far off, m)
fn facing(f: vec2f, thru: f32, t: f32) -> f32 {
  let broad = mix(2.0, 1.0, max(smoothstep(0.0, 0.4, thru), smoothstep(1500.0, 7000.0, t)));
  return min(exp(broad * f.x + mix(0.3, 1.7, smoothstep(0.0, 0.5, thru)) * f.y), 1.8);
}
