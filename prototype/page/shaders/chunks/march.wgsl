// The cheap light: a medium (the chunk included before this one) marched along the view, its light at each step from a few
// short marches. The candidate for what the piece could afford; half a second a frame here, and NOT fitted since its blurred
// densities were mended (README.md): its numbers stand for a fault.
//   - the direct light and its first scatterings, crisp: a few orders, each seeing less of the depth toward the sun and
//     scattering more evenly (u.direct);
//   - the many-times-scattered light as diffusion along the sun's way: a cloud does not absorb, so through a depth t the share
//     1 / (1 + k t) passes and the rest comes back out of the lit side; with tf toward the sun and tb away from it a point gets
//     (1 + 2 k tb) / (1 + k (tf + tb)), through blurred density; as the mean over a cone of seven ways about the sun's
//     (u.diffuse); the sky's and the ground's light likewise along the vertical.
// One sample a pixel a frame, summed by the page (march.js) and brought to the screen by resolve.wgsl.

struct U {
  cam: vec4f,        // the camera; w: the tangent of half the horizontal field
  right: vec4f,      // w: the frame's width over its height
  up: vec4f,         // w: the frame's number
  fwd: vec4f,
  sun: vec4f,        // toward the sun; w: the medium's extinction at density 1
  bmin: vec4f,       // the medium's box: its corner; w: the view's step
  bsize: vec4f,      // its size; w: g, the phase function's
  sunCol: vec4f,
  skyCol: vec4f,
  gndCol: vec4f,
  res: vec4f,        // the frame's size (pixels); z: the light marches' scale (their steps are in the Disney scene's units)
  direct: vec4f,     // how many orders; from one to the next: the light left, the depth that counts, the share of g kept
  diffuse: vec4f,    // k; its strength; the cone's half angle (0: the sun's way alone); the blur it reads (a mip level)
  field: vec4f,      // (medium-field.wgsl)
  noise1: vec4f,
  noise2: vec4f,
  skin: vec4f,       // the domes (medium-field.wgsl): their height against their cell, each size below the kept ones against the one above, how much a size keeps to the crowns of the one before, a power on their height
  steps: vec4f,
  sky: array<vec4f, 6>,     // the sky behind: six stops down the frame (rgb linear; w: 0 top .. 1 bottom)
}
@group(0) @binding(0) var<uniform> u: U;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0);
}
fn dens(p: vec3f, lod: f32) -> f32 {
  let q = (p - u.bmin.xyz) / u.bsize.xyz;
  if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { return 0.0; }
  return mediumAt(p, q, lod).x;
}
fn hg(c: f32, g: f32) -> f32 { let d = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (12.566371 * d * sqrt(d)); }
// the optical depth from p toward d, to the open: n steps, each r times the one before, through the density blurred to lod
fn tau(p: vec3f, d: vec3f, s0: f32, r: f32, n: i32, jit: f32, lod: f32) -> f32 {
  var t = 0.0; var s = s0; var sum = 0.0;
  for (var i = 0; i < n; i++) { sum += dens(p + d * (t + s * jit), lod) * s; t += s; s *= r; }
  return sum * u.sun.w;
}
fn ign(p: vec2f, f: f32) -> f32 { return fract(52.9829189 * fract(dot(p + 5.588238 * f, vec2f(0.06711056, 0.00583715)))); }
fn skyAt(v: f32) -> vec3f {
  var c = u.sky[0].rgb;
  for (var i = 0; i < 5; i++) { let a = u.sky[i]; let b = u.sky[i + 1]; if (v >= a.w) { c = mix(a.rgb, b.rgb, saturate((v - a.w) / max(b.w - a.w, 1e-4))); } }
  return c;
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let f = u.up.w;
  let jx = fract(vec2f(0.7548776662, 0.5698402910) * (f + 1.0));
  let ndc = (pos.xy + jx - 0.5) / u.res.xy * 2.0 - 1.0;
  let rd = normalize(u.fwd.xyz + u.right.xyz * (ndc.x * u.cam.w) - u.up.xyz * (ndc.y * u.cam.w / u.right.w));
  let ro = u.cam.xyz;
  let inv = 1.0 / rd;
  let a0 = (u.bmin.xyz - ro) * inv;
  let a1 = (u.bmin.xyz + u.bsize.xyz - ro) * inv;
  let tn = max(max(min(a0.x, a1.x), min(a0.y, a1.y)), min(a0.z, a1.z));
  let tf = min(min(max(a0.x, a1.x), max(a0.y, a1.y)), max(a0.z, a1.z));
  var col = vec3f(0.0);
  var T = 1.0;
  if (tf > max(tn, 0.0)) {
    let dt = u.bmin.w;
    let ls = u.res.z;
    let n1 = ign(pos.xy, f);
    let n2 = ign(pos.yx + 17.0, f);
    let cs = dot(rd, u.sun.xyz);
    let orders = i32(u.direct.x);
    let blur = u.diffuse.w;
    var t = max(tn, 0.0) + dt * n1;
    for (var i = 0; i < 4000 && t < tf && T > 0.004; i++) {
      let p = ro + rd * t;
      let r = dens(p, 0.0);
      if (r > THIN) {
        let ts0 = tau(p, u.sun.xyz, 0.7 * ls, 1.24, 28, n2, 0.0);
        let tf = tau(p, u.sun.xyz, 1.4 * ls, 1.3, 22, n2, blur);
        let tb = tau(p, -u.sun.xyz, 1.4 * ls, 1.3, 22, n2, blur);
        let tu = tau(p, vec3f(0.0, 1.0, 0.0), 1.2 * ls, 1.5, 14, n2, blur);
        let td = tau(p, vec3f(0.0, -1.0, 0.0), 1.2 * ls, 1.5, 14, n2, blur);
        let kd = u.diffuse.x;
        // the diffuse light: the sun's along its way, the sky's from above, the ground's from below
        var fsun = (1.0 + 2.0 * kd * tb) / (1.0 + kd * (tf + tb));
        if (u.diffuse.z > 0.0) {
          let t1 = normalize(cross(u.sun.xyz, vec3f(0.0, 1.0, 0.0)));
          let t2 = cross(u.sun.xyz, t1);
          let ct = cos(u.diffuse.z);
          let st = sin(u.diffuse.z);
          for (var q = 0; q < 6; q++) {
            let ph = (f32(q) + n2) * 1.0471976;
            let dq = ct * u.sun.xyz + st * (cos(ph) * t1 + sin(ph) * t2);
            let f1 = tau(p, dq, 2.0 * ls, 1.45, 14, n1, blur);
            let b1 = tau(p, -dq, 2.0 * ls, 1.45, 14, n1, blur);
            fsun += (1.0 + 2.0 * kd * b1) / (1.0 + kd * (f1 + b1));
          }
          fsun /= 7.0;
        }
        var J = u.diffuse.y * (u.sunCol.rgb * (0.0795775 * fsun)
          + (u.skyCol.rgb * (1.0 + 2.0 * kd * td) + u.gndCol.rgb * (1.0 + 2.0 * kd * tu)) * (0.5 / (1.0 + kd * (tu + td))));
        // the direct light and its first scatterings, crisp
        var a = 1.0; var b = 1.0; var c = 1.0;
        for (var k = 0; k < 16; k++) {
          if (k >= orders) { break; }
          J += b * u.sunCol.rgb * exp(-a * ts0) * hg(cs, u.bsize.w * c);
          a *= u.direct.z; b *= u.direct.y; c *= u.direct.w;
        }
        let Tr = exp(-r * u.sun.w * dt);
        col += T * (1.0 - Tr) * J;
        T *= Tr;
      }
      t += dt;
    }
  }
  return vec4f(col + T * skyAt(pos.y / u.res.y), 1.0);
}
