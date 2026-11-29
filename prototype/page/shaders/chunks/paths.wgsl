// The path tracer: the reference for how a cloud looks. A medium (the chunk included before this one: albedo 1, a
// Henyey-Greenstein phase function) is followed scatter by scatter: a path from the camera, free flights by delta tracking,
// at each scattering the sun's light (its share that comes through unscattered: toSun) and a new direction from the phase
// function, until the path leaves the medium's box or has scattered u.limits.z times. After u.limits.w scatterings the path
// goes on in the similar isotropic cloud (the extinction times 1 - g, even scattering). With that past the most scatterings
// nothing is approximated, and under the Mitsuba scene's own lights the frame of Disney's cloud is Mitsuba's render of it
// within 1% (tools/mitsuba.mjs); after 12 (scene.mjs) it is 7.5% darker almost evenly, three times as fast and less grainy.
// (The similar cloud after 4, and the sun's depth baked through blurred density, made it darker unevenly: 5 and 15%.)
// The grain is the phase function's: 3500 times larger ahead than behind, so a scattering that happens to face the sun counts
// for many; it averages away with samples.
// One path a pixel a frame. The output is plain numbers, summed by the page (paths.js) and given colours afterwards
// (tools/develop.mjs): in the first target the sun's light, the paths that left upward (to the sky), those that left
// downward (to the ground), and the paths that met cloud at all; in the next two the paths that left by the band of
// elevation they left in (BANDS), so that a sky brighter toward the horizon, or a ground, can be given its light afterwards.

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
}
@group(0) @binding(0) var<uniform> u: U;
// the bands' upper edges, as the sine of the elevation: 20, 5 and 0 degrees down, 5, 15, 30 and 55 up, and the zenith
const BANDS = array<f32, 7>(-0.34202, -0.08716, 0.0, 0.08716, 0.25882, 0.5, 0.81915);
struct Out { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0);
}
var<private> rs: u32;
fn rnd() -> f32 { rs = rs * 747796405u + 2891336453u; let w = ((rs >> ((rs >> 28u) + 4u)) ^ rs) * 277803737u; return f32((w >> 22u) ^ w) * (1.0 / 4294967296.0); }
fn hg(c: f32, g: f32) -> f32 { let d = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (12.566371 * d * sqrt(d)); }
// a direction from the phase function about the axis a
fn sampleHg(a: vec3f, g: f32) -> vec3f {
  let x1 = rnd();
  let x2 = rnd();
  let sq = (1.0 - g * g) / (1.0 - g + 2.0 * g * x1);
  let ct = select(clamp((1.0 + g * g - sq * sq) / (2.0 * max(g, 1e-4)), -1.0, 1.0), 1.0 - 2.0 * x1, g < 1e-3);
  let st = sqrt(max(1.0 - ct * ct, 0.0));
  let ph = 6.2831853 * x2;
  let e1 = normalize(cross(a, select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(a.y) > 0.9)));
  let e2 = cross(a, e1);
  return normalize(a * ct + (e1 * cos(ph) + e2 * sin(ph)) * st);
}
// how far along d from the point q (in the box's own 0..1) to the box's wall
fn toWall(q: vec3f, d: vec3f) -> f32 {
  let w = (select(vec3f(0.0), vec3f(1.0), d > vec3f(0.0)) - q) * u.bsize.xyz / d;
  return min(min(w.x, w.y), w.z);
}
// The share of the sun's light that reaches q (in the box's own 0..1) unscattered, by ratio tracking: at each tentative
// collision on the way to the sun the share the medium there lets through is kept; open air is crossed in the strides the
// medium allows, and once little is left Russian roulette ends it (what goes on is raised as much as it was likely to end).
fn toSun(q0: vec3f, sg: f32) -> f32 {
  let s = u.sun.xyz;
  let wall = toWall(q0, s);
  var t = 0.0;
  var T = 1.0;
  for (var k = 0; k < 20000; k++) {
    t -= log(1.0 - rnd()) / sg;
    if (t >= wall) { break; }
    let qt = q0 + s * t / u.bsize.xyz;
    let pt = u.bmin.xyz + qt * u.bsize.xyz;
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
  var rd = normalize(u.fwd.xyz + u.right.xyz * (ndc.x * u.cam.w) - u.up.xyz * (ndc.y * u.cam.w / u.right.w));
  let ro = u.cam.xyz;
  let inv = 1.0 / rd;
  let a0 = (u.bmin.xyz - ro) * inv;
  let a1 = (u.bmin.xyz + u.bsize.xyz - ro) * inv;
  let tn = max(max(min(a0.x, a1.x), min(a0.y, a1.y)), min(a0.z, a1.z));
  let tf = min(min(max(a0.x, a1.x), max(a0.y, a1.y)), max(a0.z, a1.z));
  if (tf <= max(tn, 0.0)) { return Out(vec4f(0.0), vec4f(0.0), vec4f(0.0)); }
  var sg = u.sun.w;
  var g = u.bsize.w;
  let similarAfter = i32(u.limits.w);
  var q = (ro + rd * (max(tn, 0.0) + 1e-3) - u.bmin.xyz) / u.bsize.xyz;
  var L = vec3f(0.0);     // x: the sun's light, y: paths out to the sky, z: out to the ground
  var band = -1;          // the band the path left in
  var first = true;
  let most = i32(u.limits.z);
  var scattered = 0;
  for (var guard = 0; guard < 200000; guard++) {
    // a free flight to the next real collision; open air in the strides the medium allows
    var wall = toWall(q, rd);
    var t = 0.0;
    var hit = false;
    for (var k = 0; k < 400; k++) {
      t -= log(1.0 - rnd()) / sg;
      if (t >= wall) { break; }
      let qt = q + rd * t / u.bsize.xyz;
      let pt = u.bmin.xyz + qt * u.bsize.xyz;
      let ahead = openAhead(pt, rd);
      if (ahead > 0.0) { t += ahead; if (t >= wall) { break; } continue; }
      let m = mediumAt(pt, qt, 0.0);
      if (m.y > 0.0) { t += m.y; if (t >= wall) { break; } continue; }
      if (rnd() < m.x) { hit = true; break; }
    }
    if (!hit) {
      if (t < wall) { q += rd * t / u.bsize.xyz; continue; }     // (the flight's steps ran out inside thin cloud: on from there)
      if (first) { return Out(vec4f(0.0), vec4f(0.0), vec4f(0.0)); }     // (met nothing: whoever shows the frame puts the sky there)
      if (rd.y > 0.0) { L.y += 1.0; } else { L.z += 1.0; }
      band = 0;
      for (var b = 0; b < 7; b++) { if (rd.y > BANDS[b]) { band = b + 1; } }
      break;
    }
    first = false;
    q += rd * t / u.bsize.xyz;
    // the sun's light there
    L.x += toSun(q, sg) * hg(dot(rd, u.sun.xyz), g);
    scattered++;
    if (scattered >= most) { break; }
    if (scattered == similarAfter) { sg = u.sun.w * (1.0 - u.bsize.w); g = 0.0; }
    rd = sampleHg(rd, g);
  }
  let k = vec4i(band);
  return Out(vec4f(L, 1.0), select(vec4f(0.0), vec4f(1.0), k == vec4i(0, 1, 2, 3)), select(vec4f(0.0), vec4f(1.0), k == vec4i(4, 5, 6, 7)));
}
