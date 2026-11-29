#include "chunks/noise.wgsl"
// The surface renderer: the baked field traced as a crisp body with a thin soft edge, standing on a deck of cloud, in the
// light of the author's photographs (a white sun 38 degrees up, a deep blue sky). This is the renderer the shape's rounds were
// judged in, and it carries the cloud's skin: domes raised on the body at draw time, in sizes the field's cells are too coarse
// to hold. Its light is a stand-in (a few orders of scattering by formula, the sky's light by how open a point lies): it
// reads as plaster beside a photograph. The path tracer (paths.wgsl) is the light to judge a look by.
// One sample a pixel a frame, summed by the page (surface.js) and brought to the screen by resolve.wgsl.

struct U {
  cam: vec4f,        // the camera (m); w: the tangent of half the vertical field
  right: vec4f,      // w: the frame's width over its height
  up: vec4f,         // w: the frame's number
  fwd: vec4f,
  sun: vec4f,        // toward the sun
  org: vec4f,        // the field's corner (m); w: its cell (m)
  ext: vec4f,        // the field's size (m); w: the distance its byte spans (m)
  res: vec4f,        // the frame's size (pixels); z: the sky's brightness; w: the deck's light against the cloud's
  sunCol: vec4f,
  skyCol: vec4f,     // w: the sky's light in a cleft, against the open
  floorCol: vec4f,   // the light from below
  edge: vec4f,       // the edge's width on old and on young cloud (m); z: how deep old cloud is eaten; w: its density's power
  fringe: vec4f,     // the haze beyond the edge: its density, its width; z: the air's haze (m); w: how young the deck counts
  orders: vec4f,     // from one order of scattering to the next: how much of the depth counts, how much light is left
  fine: vec4f,       // the fine billows the trace adds: their height (m), their larger size's share; the finest: their height (m)
                     // and the pixel's size under which they are drawn (m)
  dome: vec4f,       // the domes: height against their cell, the largest cell (m), how many sizes, a size against the next
  domeOn: vec4f,     // how much the smaller keep to the crowns of the larger; how round the valley between two; on faces
                     // that are no crown: the share of the relief kept, and of each size below the kept ones
  domeAge: vec4f,    // the youth between which a face counts as a crown; z: how many sizes keep their share off the crowns;
                     // w: how far a size's lattice is bent
  domeSee: vec4f,    // a dome is drawn whole where a pixel is under x of its size and gone at y; z: how many sizes the
                     // light's long steps see; w: how much darker a point low between domes
  fineOn: vec4f,     // x: the share of the fine billows on faces that are no crown
}
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var tField: texture_3d<f32>;
@group(0) @binding(2) var tNoise: texture_3d<f32>;
@group(0) @binding(3) var tWarp: texture_3d<f32>;
@group(0) @binding(4) var tDeck: texture_2d<f32>;
@group(0) @binding(5) var sLin: sampler;
@group(0) @binding(6) var sRep: sampler;
const SIGMA = 0.07;            // the medium's extinction at full density (1/m)
const DECK_TILE = 65536.0;
const DECK_MAX = 3500.0;       // nothing of the deck reaches higher (m)
const PI = 3.14159265;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1), 0.0, 1.0);
}
fn deckTop(xz: vec2f) -> f32 { return textureSampleLevel(tDeck, sRep, xz / DECK_TILE + vec2f(0.5), 0.0).r; }
fn fieldAt(p: vec3f) -> vec4f {
  let q = (p - u.org.xyz) / u.ext.xyz;
  if (any(q <= vec3f(0.0)) || any(q >= vec3f(1.0))) { return vec4f(0.0, 0.5, 0.0, 0.0); }
  return textureSampleLevel(tField, sLin, q, 0.0);
}

// ---- the skin: domes raised on the body at draw time
var<private> gFoot: f32 = 0.0;      // a pixel's size at the point being drawn (m)
var<private> gCrown: f32 = 1.0;     // how far the body's face there is a crown (where the relief is whole)
fn drawn(size: f32) -> f32 { return 1.0 - smoothstep(u.domeSee.x, u.domeSee.y, gFoot / size); }
// packed domes at a point (in cells): w the height of the highest there (0 to 1), xyz the way uphill on it;
// where two meet, a rounded valley (none at a dome's own rim, so nothing jumps there)
fn domesAt(p: vec3f, seed: i32) -> vec4f {
  let ip = vec3i(floor(p));
  let fp = p - floor(p);
  var m = 0.0;
  var g = vec3f(0.0);
  for (var k = -1; k <= 1; k++) { for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let h = cellHash(ip + o, 0, seed);
    let rad = 0.34 + 0.6 * f32(pcg3d(h).x) * U32;
    let v = vec3f(o) + vec3f(h) * U32 - fp;
    let q = 1.0 - dot(v, v) / (rad * rad);
    if (q <= 0.0) { continue; }
    let w = rad * sqrt(q);
    let ke = max(min(u.domeOn.y, 2.0 * w), 1e-5);
    let t = saturate(0.5 + 0.5 * (w - m) / ke);
    m = mix(m, w, t) + ke * t * (1.0 - t);
    g = mix(g, v / w, t);
  } } }
  return vec4f(g, m) * (1.0 / 0.94);
}
// The body with its domes: sizes a set ratio apart, each looked up at the nearest point of the baked surface, the smaller
// ones on the crowns of the larger and kept out of their creases. xyz: the surface's normal (zero where no dome is drawn);
// w: the distance. youth: the field's (1 young); lite: for the light's long steps (fewer sizes).
fn withDomes(p: vec3f, d0: f32, youth: f32, lite: bool) -> vec4f {
  let e = u.org.w;
  let gr = vec3f(fieldAt(p + vec3f(e, 0.0, 0.0)).r - fieldAt(p - vec3f(e, 0.0, 0.0)).r,
    fieldAt(p + vec3f(0.0, e, 0.0)).r - fieldAt(p - vec3f(0.0, e, 0.0)).r,
    fieldAt(p + vec3f(0.0, 0.0, e)).r - fieldAt(p - vec3f(0.0, 0.0, e)).r);
  let n = normalize(vec3f(0.0, 1e-5, 0.0) - gr);
  let s = p - n * d0;
  var h = 0.0;
  var sl = vec3f(0.0);
  var cell = u.dome.y;
  var prev = 1.0;
  var sizes = i32(u.dome.z);
  if (lite) { sizes = min(sizes, i32(u.domeSee.z)); }
  // (young faces that look up carry the full relief; old ones and faces that look sideways or down less)
  let crown = smoothstep(u.domeAge.x, u.domeAge.y, youth) * mix(0.5, 1.0, smoothstep(-0.4, 0.3, n.y));
  gCrown = crown;
  for (var i = 0; i < sizes; i++) {
    let face = mix(u.domeOn.z * pow(u.domeOn.w, max(f32(i) - max(u.domeAge.z, 1.0) + 1.0, 0.0)), 1.0, crown);
    let w = face * drawn(0.6 * cell) * mix(1.0 - u.domeOn.x, 1.0, smoothstep(0.0, 0.4, prev));
    if (w > 0.0) {
      let sw = s + u.domeAge.w * cell * 2.0 * (textureSampleLevel(tWarp, sRep, s / (cell * 3.0) + vec3f(0.31, 0.77, 0.13) * f32(i + 1), 0.0).xyz - 0.5);
      let dm = domesAt(sw / cell + vec3f(7.3, 1.7, 4.1) * f32(i + 1), 41 + i * 7);
      h += u.dome.x * cell * w * dm.w;
      sl += u.dome.x * w * dm.xyz;
      prev = dm.w;
    }
    cell /= u.dome.w;
  }
  if (h <= 0.0) { return vec4f(0.0, 0.0, 0.0, d0); }
  return vec4f(normalize(n - (sl - n * dot(sl, n))), d0 - h);
}

// ---- the medium
struct Medium {
  rho: f32,      // its density (0 to 1)
  free: f32,     // how far from here there is surely none (m)
  d: f32,        // the distance to the surface with its skin (m, negative inside)
  n: vec3f,      // the skin's normal (zero where no dome is drawn)
  deck: f32,     // 1 on the deck, 0 on the cloud
}
// at p (foot: a pixel's size there, m; lite: for the light's long steps)
fn mediumAt(p: vec3f, foot: f32, lite: bool) -> Medium {
  var o: Medium;
  let dDeck = (p.y - deckTop(p.xz)) * 0.7;
  let f = fieldAt(p);
  var dCloud = (0.5 - f.r) * u.ext.w;
  // (beyond the domes' reach the march keeps that much off the body)
  var slack = 0.0;
  var skin = vec3f(0.0);
  gCrown = 1.0;
  let reach = 1.8 * u.dome.x * u.dome.y;
  if (dCloud >= reach) { slack = reach; } else if (dCloud > -(u.edge.y + 40.0)) {
    let b = withDomes(p, dCloud, f.g, lite);
    dCloud = b.w;
    skin = b.xyz;
  }
  var d = smin(dCloud, dDeck, 500.0);
  let cloud = saturate(0.5 + (dDeck - dCloud) / 400.0);
  // (the cloud's edge is young everywhere; the deck's is older, softer and eaten by wisps)
  let crisp = smoothstep(0.25, 0.85, mix(u.fringe.w, 1.0, cloud));
  let f1 = 1.0 - smoothstep(70.0, 240.0, foot);
  let f2 = 1.0 - smoothstep(28.0, 100.0, foot);
  var n = vec4f(0.35, 0.35, 0.3, 0.3);
  if (!lite && f1 > 0.0 && d < 600.0) { n = textureSampleLevel(tNoise, sRep, p / 900.0, 0.0); }
  // the billows smaller than the domes, where a pixel is small enough to show them
  let on = mix(u.fineOn.x, 1.0, gCrown);
  d += on * crisp * u.fine.x * ((0.38 - n.z) * f1 * u.fine.y + (0.38 - n.w) * f2);
  if (u.fine.z > 0.0 && !lite && d < 120.0 && foot < u.fine.w) {
    d += on * crisp * u.fine.z * (0.38 - textureSampleLevel(tNoise, sRep, p.zxy / 330.0 + vec3f(0.3, 0.1, 0.7), 0.0).w) * (1.0 - smoothstep(0.28 * u.fine.w, u.fine.w, foot));
  }
  let width = mix(u.edge.x, u.edge.y, crisp);
  let inside = saturate(-d / width);
  var eaten = 0.5;
  if (!lite && crisp < 0.99 && d < 900.0) {
    let n0 = textureSampleLevel(tNoise, sRep, p.yzx / 2900.0 + vec3f(0.21, 0.67, 0.43), 0.0);
    eaten = mix(0.5, 1.0 - min(0.5 * n0.x + 0.3 * n.x + 0.2 * n.y, 1.0) * 1.3, f1);
  }
  let E = saturate(mix(eaten * u.edge.z, 0.0, crisp));
  var rho = saturate((inside - E) / max(1.0 - E, 0.05));
  rho = pow(rho, mix(u.edge.w, 0.8, crisp));
  let wf = mix(320.0, 110.0, crisp) * u.fringe.y;
  let fr = saturate(1.0 - max(d, 0.0) / wf);
  rho = max(rho, u.fringe.x * mix(2.5, 1.0, crisp) * fr * fr);
  o.rho = rho;
  o.free = max(d - wf - slack, 0.0);
  o.d = d;
  o.n = skin;
  o.deck = 1.0 - cloud;
  return o;
}
// the distance to the body without its skin
fn bodyAt(p: vec3f) -> f32 {
  return smin((0.5 - fieldAt(p).r) * u.ext.w, (p.y - deckTop(p.xz)) * 0.7, 500.0);
}

// ---- the light
fn hg(mu: f32, g: f32) -> f32 { let g2 = g * g; return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * mu, 1.5)); }
fn phase(mu: f32, c: f32) -> f32 { return mix(hg(mu, -0.3 * c), hg(mu, 0.8 * c), 0.7); }
// the optical depth toward the sun: steps that grow, jittered
fn sunDepth(p: vec3f, j: f32) -> f32 {
  var tau = 0.0;
  var s = 12.0;
  var t = 0.0;
  for (var i = 0; i < 48; i++) {
    let q = p + u.sun.xyz * (t + s * j);
    if (q.y > 12800.0) { break; }
    tau += mediumAt(q, 400.0, true).rho * SIGMA * s;
    if (tau > 40.0) { break; }
    t += s;
    s *= 1.12;
  }
  return tau;
}
fn skyBase(dir: vec3f) -> vec3f {
  let mu = dot(dir, u.sun.xyz);
  let h = max(dir.y, 0.0);
  return mix(vec3f(0.05, 0.125, 0.43), vec3f(0.33, 0.46, 0.74), exp(-h * 4.5)) * u.res.z + vec3f(1.0, 0.95, 0.85) * 0.12 * pow(max(mu, 0.0), 8.0);
}
fn sky(dir: vec3f) -> vec3f {
  let mu = max(dot(dir, u.sun.xyz), 0.0);
  return skyBase(dir) + vec3f(1.0, 0.75, 0.45) * (0.7 * pow(mu, 24.0) + 6.0 * pow(mu, 600.0));
}

@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let res = u.res.xy;
  let frame = u32(u.up.w);
  let rn = vec3f(pcg3d(vec3u(u32(pos.x), u32(pos.y), frame))) * U32;
  let px = pos.xy + rn.xy - 0.5;
  let ndc = vec2f(px.x / res.x * 2.0 - 1.0, 1.0 - px.y / res.y * 2.0);
  let cam = u.cam.xyz;
  let dir = normalize(u.fwd.xyz + u.right.xyz * (ndc.x * u.right.w * u.cam.w) + u.up.xyz * (ndc.y * u.cam.w));
  let mu = dot(dir, u.sun.xyz);
  let pix = 2.0 * u.cam.w / res.y;
  // the field's box along the ray
  let inv = 1.0 / (dir + vec3f(1e-9));
  let ta = (u.org.xyz - cam) * inv;
  let tb = (u.org.xyz + u.ext.xyz - cam) * inv;
  let tmn = min(ta, tb);
  let tmx = max(ta, tb);
  let tb0 = max(max(tmn.x, tmn.y), max(tmn.z, 0.0));
  let tb1 = min(tmx.x, min(tmx.y, tmx.z));
  let hitBox = tb1 > tb0;
  var t = 0.0;
  var T = 1.0;
  var col = vec3f(0.0);
  var depth = 0.0;
  var wsum = 0.0;
  // (the steps jittered by a number that does not run in rows: one that does gives stripes in a grazing shadow)
  var jr = fract(sin(dot(pos.xy + vec2f(f32(frame) * 17.31, f32(frame) * 5.77), vec2f(12.9898, 78.233))) * 43758.5453);
  for (var i = 0; i < 1000; i++) {
    if (t > 190000.0) { break; }
    let p = cam + dir * t;
    let inBox = hitBox && t >= tb0 && t <= tb1;
    // above the deck and outside the box is open air: on to whichever comes first
    if (p.y >= DECK_MAX && !inBox) {
      var nx = 1e9;
      if (dir.y < 0.0) { nx = (p.y - DECK_MAX) / -dir.y; }
      if (hitBox && t < tb0) { nx = min(nx, tb0 - t); }
      if (nx > 5e8) { break; }
      t += nx + 1.0;
      continue;
    }
    if (p.y < 200.0) { break; }
    let foot = t * pix;
    gFoot = foot;
    let m = mediumAt(p, foot, false);
    jr = fract(jr + 0.61803399);
    let dt = max(max(8.0, foot * 1.2), m.free * 0.5) * (0.75 + 0.5 * jr);
    if (m.rho > 0.0015) {
      let sig = SIGMA * m.rho;
      let Ts = exp(-sig * dt);
      let tau = sunDepth(p, jr);
      let e = 70.0;
      let d0 = bodyAt(p);
      let nr = normalize(vec3f(bodyAt(p + vec3f(e, 0.0, 0.0)) - bodyAt(p - vec3f(e, 0.0, 0.0)), bodyAt(p + vec3f(0.0, e, 0.0)) - bodyAt(p - vec3f(0.0, e, 0.0)),
        bodyAt(p + vec3f(0.0, 0.0, e)) - bodyAt(p - vec3f(0.0, 0.0, e))) + vec3f(0.0, 1e-4, 0.0));
      // how open the point lies: the distance a little way out along the normal, at two sizes
      let open = saturate(0.5 * saturate((bodyAt(p + nr * 250.0) - d0) / 250.0) + 0.5 * saturate((bodyAt(p + nr * 900.0) - d0) / 900.0));
      // a dome's own normal and depth for the sky's and the floor's light; darker low between domes
      var nq = nr;
      let din = max(-min(d0, m.d), 0.0);
      let ws = saturate(length(m.n));
      if (ws > 0.02) { nq = normalize(mix(nr, m.n / ws, ws)); }
      let occ = mix(1.0 - u.domeSee.w, 1.0, saturate((d0 - m.d) / 90.0));
      let att = 0.55 * exp(-din / 50.0) + 0.45 * exp(-din / 320.0);
      // the sun's light: six orders of scattering, each seeing less of the depth and scattering more evenly
      var ls = 0.0;
      var a = 1.0; var b = 1.0; var c = 1.0;
      for (var o = 0; o < 6; o++) {
        ls += b * exp(-tau * a) * phase(mu, c);
        a *= u.orders.x; b *= u.orders.y; c *= 0.5;
      }
      let la = occ * att * mix(u.skyCol.w, 1.0, open) * (0.65 + 0.35 * nq.y);
      let lb = occ * att * mix(open, 1.0, 0.3) * (0.5 - 0.5 * nq.y);
      var L = u.sunCol.xyz * ls + u.skyCol.xyz * la + u.floorCol.xyz * lb;
      L *= mix(vec3f(1.0), u.res.w * vec3f(0.84, 0.92, 1.08), m.deck);
      let w = T * (1.0 - Ts);
      col += w * L;
      depth += w * t;
      wsum += w;
      T *= Ts;
      if (T < 0.004) { T = 0.0; break; }
    }
    t += dt;
  }
  let tm = depth / max(wsum, 1e-6);
  let fog = exp(-tm / u.fringe.z);
  let hz = skyBase(normalize(vec3f(dir.x, 0.03, dir.z)));
  col = col * fog + hz * wsum * (1.0 - fog);
  col += sky(dir) * T;
  return vec4f(col, 1.0);
}
