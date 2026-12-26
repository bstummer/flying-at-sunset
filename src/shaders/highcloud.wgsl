#include "chunks/common.wgsl"
#include "chunks/vnoise.wgsl"

// The high cloud's tile: a broken veil of ice, frayed along a wind that turns. Its body is noise with real gaps (r's and g's: two
// patterns, one for each sheet); its threads are noise of six sizes, each drawn out along the wind by a few times its own width, so that they
// tangle as cirrus does. (All as long as each other, sharp or soft, they read as brush strokes, feathers, motion blur: a blind review, 2026-12-26.)
// How crisp the edges are differs from place to place. (r, g: the square root of the density, in 10 bits: in 8 the
// steps of what is thinnest showed as rings on the dark sky.) b: weather, for how much of it there is, far more broadly
const SIZES = 6;
const TAPS = 9;
const DRAWN = 3.8;   // how far a size is drawn out to either side, in its own cells
fn n(p: vec2f, per: f32, seed: u32) -> f32 { return vnoise(p * per, vec2f(per), seed); }
fn soft(p: vec2f, per0: f32, seed: u32, octaves: i32) -> f32 {
  var s = 0.0;
  var a = 0.5;
  var per = per0;
  for (var i = 0; i < octaves; i++) { s += a * n(p, per, seed + u32(i)); a *= 0.5; per *= 2.0; }
  return s / (1.0 - 2.0 * a);
}
fn wind(p: vec2f) -> vec2f {
  let a = 1.7 * (n(p, 2.0, 11u) - 0.5) + 0.9 * (n(p, 5.0, 13u) - 0.5);
  return vec2f(cos(a), sin(a));
}
// the threads at p, about 0 to 1
fn threads(p: vec2f, seed: u32) -> f32 {
  let v = wind(p);
  var s = 0.0;
  var w = 0.0;
  var per = 20.0;
  var a = 1.0;
  for (var k = 0; k < SIZES; k++) {
    var t = 0.0;
    var tw = 0.0;
    for (var j = 0; j < TAPS; j++) {
      let x = (f32(j) - f32(TAPS / 2)) / f32(TAPS / 2);
      let d = x * DRAWN / per;
      let e = 1.0 - 0.8 * x * x;
      var way = v;
      if (k < 3) { way = wind(p + 0.5 * d * v); }   // (the short ones run straight)
      t += e * n(p + way * d, per, seed + u32(k));
      tw += e;
    }
    s += a * (t / tw - 0.5);
    w += a;
    a *= 0.7; per *= 2.0;
  }
  return saturate(0.5 + 3.8 * s / w);
}
fn sheet(p: vec2f, seed: u32) -> f32 {
  // (pulled aside by its own kind, most across the wind: the threads tangle, and no lattice shows in the patches' outlines)
  let v = wind(p);
  let aside = vec2f(soft(p, 4.0, seed + 60u, 6), soft(p, 4.0, seed + 70u, 6)) - 0.5;
  let q = p + v * aside.x * 0.08 + vec2f(-v.y, v.x) * aside.y * 0.13;
  // (threads in places, soft veil between)
  let t = mix(0.5, threads(q, seed), mix(0.3, 1.0, smoothstep(0.35, 0.65, n(p, 8.0, seed + 90u))));
  // (broad and connected, its edges soft: broken into patches it drew the eye from the towers)
  let body = saturate((soft(q, 3.0, seed + 40u, 6) + 0.07 * (t - 0.5) - 0.445) * mix(2.0, 4.0, n(p, 6.0, seed + 55u)));
  let patches = saturate((soft(p, 2.0, seed + 80u, 4) - 0.38) * 3.5);
  return saturate(body * patches * (0.25 + 1.0 * t));
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = pos.xy / u.size;
  return vec4f(sqrt(sheet(p, 100u)), sqrt(sheet(p, 200u)), soft(p, 2.0, 71u, 4), 1.0);
}
