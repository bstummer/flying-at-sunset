// The test of a baked light (the port's next step, 2026-12-21): does a cloud keep its look in the path tracer's light if
// everything past the sun's first scattering is read from a coarse grid, as the engine could bake it? Two passes over
// paths-piece.wgsl's medium, light and functions:
// - cs, the bake: at each point of a grid (u.g*: its corner, cell, size) near the cloud, paths in even directions, each
//   followed as the tracer follows a camera's after its first scattering: the light that reaches the point from that
//   direction, all of it but the sun's own unscattered (the sky's, the sea's, the cloud's scattered light). Summed into
//   acc, three vec4 a point: (the light, paths), (its luminance times the direction it comes from, its luminance), (the
//   luminance squared: the sums' noise).
// - fsApprox, the frame: a camera's path as paths-piece.wgsl's fs up to its first collision; there, in the cloud, the
//   sun's light exact (its shadow, the phase function) and the rest the grid's, trilinear, and the path ends (in the sea
//   it goes on exactly, as the reference, or with gu.lim.w is left out, c.w counting it). The grid's light leaves toward
//   the camera three ways: evenly (a), and by the phase function's first moment, by how much of it comes from ahead (b: g
//   as the medium's, c: gu.lim.z).

struct G {
  gmin: vec4f,       // the grid's first point (m); w: its cell (m)
  dims: vec4u,       // its points along x, y, z; w: all of them
  run: vec4u,        // the bake: the first point of this dispatch, how many, paths a point, the dispatch's seed
  lim: vec4f,        // x: a point is baked where the field's distance is within this (m); y, z: g for the frames b and c
}
@group(0) @binding(12) var<uniform> gu: G;
@group(0) @binding(13) var<storage, read_write> acc: array<vec4f>;
@group(0) @binding(14) var<storage, read> grid: array<vec4f>;

fn gridPoint(i: u32) -> vec3f {
  return gu.gmin.xyz + vec3f(f32(i % gu.dims.x), f32((i / gu.dims.x) % gu.dims.y), f32(i / (gu.dims.x * gu.dims.y))) * gu.gmin.w;
}
fn evenDir() -> vec3f {
  let z = 1.0 - 2.0 * rnd();
  let r = sqrt(max(0.0, 1.0 - z * z));
  let ph = 6.2831853 * rnd();
  return vec3f(r * cos(ph), z, r * sin(ph));
}

// The light that reaches p0 from along d0 (travelling -d0), all but the sun's unscattered: fs's loop from p0, the point's
// own scattering counted as the first
fn walk(p0: vec3f, d0: vec3f) -> vec3f {
  var p = p0;
  var rd = d0;
  var sg = u.sun.w;
  var sd = u.deck.z;
  var g = u.bsize.w;
  let similarAfter = i32(u.limits.w);
  let most = i32(u.limits.z);
  var L = vec3f(0.0);
  var scattered = 1;
  let world = seaWorld();
  for (var guard = 0; guard < 200000; guard++) {
    var ds = vec3f(0.0, -1.0, 0.0);
    var s0 = 0.0;
    var tSea = 1e30;
    if (!world) {
      ds = deckSpan(p, rd);
      s0 = max(ds.x, 0.0);
      if (ds.y > s0) {
        let t = s0 - log(1.0 - rnd()) / sd;
        if (t < ds.y) { tSea = t; }
      }
    }
    let bs = boxSpan(p, rd);
    var tCloud = 1e30;
    var t = max(bs.x, 0.0);
    var stopped = false;
    if (bs.y > t) {
      let end = min(bs.y, tSea);
      var k = 0;
      for (; k < 400; k++) {
        t -= log(1.0 - rnd()) / sg;
        if (t >= end) { break; }
        let pt = p + rd * t;
        let qt = (pt - u.bmin.xyz) / u.bsize.xyz;
        let ahead = openAhead(pt, rd);
        if (ahead > 0.0) { t += ahead; if (t >= end) { break; } continue; }
        let m = mediumAt(pt, qt, 0.0);
        if (m.y > 0.0) { t += m.y; if (t >= end) { break; } continue; }
        if (rnd() < m.x) { tCloud = t; break; }
      }
      stopped = k == 400;
    }
    if (world) {
      tSea = seaHit(p, rd, sd, select(tCloud, t, stopped));
      if (tSea < 1e30) { stopped = false; }
    }
    if (stopped) { p += rd * t; continue; }
    let tHit = min(tCloud, tSea);
    if (tHit >= 1e30) {
      if (world || ds.z < 0.5 || ds.y < s0) { L += sky(rd); }
      break;
    }
    p += rd * tHit;
    if (world && tSea < tCloud && p.y < seaTop(p.xz) - u.seaC.w) { break; }
    L += toSun(p, sg, sd) * hg(dot(rd, u.sun.xyz), g) * sunColAt(p.y);
    scattered++;
    if (scattered >= most) { break; }
    if (scattered == similarAfter || (world && g > 0.0 && scattered >= SEA_SIMILAR && tSea < tCloud)) { sg = u.sun.w * (1.0 - u.bsize.w); sd = u.deck.z * (1.0 - u.bsize.w); g = 0.0; }
    rd = sampleHg(rd, g);
  }
  return L;
}

@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= gu.run.y) { return; }
  let i = gu.run.x + id.x;
  if (i >= gu.dims.w) { return; }
  let p = gridPoint(i);
  let q = (p - u.bmin.xyz) / u.bsize.xyz;
  if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { return; }
  // (the baked field's distance, before the noise and the domes, which gu.lim.x allows for)
  let dist = (0.5 - textureSampleLevel(tD, sMip, q, 0.0).r) * u.field.x;
  if (abs(dist) > gu.lim.x) { return; }
  rs = (i * 1973u + gu.run.w * 26699u + 7u) | 1u;
  rs = rs * 747796405u + 2891336453u;
  var a = vec4f(0.0);
  var b = vec4f(0.0);
  var c = vec4f(0.0);
  for (var k = 0u; k < gu.run.z; k++) {
    let d = evenDir();
    let L = walk(p, d);
    let l = luma(L);
    a += vec4f(L, 1.0);
    b += vec4f(l * d, l);
    c += vec4f(l * l, 0.0, 0.0, 0.0);
  }
  acc[3u * i] += a;
  acc[3u * i + 1u] += b;
  acc[3u * i + 2u] += c;
}

struct GridV { L: vec3f, F: vec3f, l: f32 }
// the grid's means at p, trilinear
fn gridAt(p: vec3f) -> GridV {
  let top = vec3f(gu.dims.xyz - vec3u(1u));
  let f = clamp((p - gu.gmin.xyz) / gu.gmin.w, vec3f(0.0), top);
  let i0 = vec3u(floor(f));
  let w = f - floor(f);
  var r = GridV(vec3f(0.0), vec3f(0.0), 0.0);
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let c = min(i0 + o, gu.dims.xyz - vec3u(1u));
    let wt = select(1.0 - w.x, w.x, o.x == 1u) * select(1.0 - w.y, w.y, o.y == 1u) * select(1.0 - w.z, w.z, o.z == 1u);
    let idx = c.x + gu.dims.x * (c.y + gu.dims.y * c.z);
    let a = grid[3u * idx];
    let b = grid[3u * idx + 1u];
    let n = max(a.w, 1.0);
    r.L += wt * a.rgb / n;
    r.F += wt * b.xyz / n;
    r.l += wt * b.w / n;
  }
  return r;
}

@fragment fn fsApprox(@builtin(position) pos: vec4f) -> Out {
  rs = (u32(pos.x) * 1973u + u32(pos.y) * 9277u + u32(u.up.w) * 26699u) | 1u;
  rs = rs * 747796405u + 2891336453u;
  let ndc = (pos.xy + vec2f(rnd(), rnd()) - 0.5) / u.limits.xy * 2.0 - 1.0;
  let rd0 = normalize(u.fwd.xyz + u.right.xyz * (ndc.x * u.cam.w) - u.up.xyz * (ndc.y * u.cam.w / u.right.w));
  let ro = u.cam.xyz;
  var p = ro;
  var rd = rd0;
  var sg = u.sun.w;
  var sd = u.deck.z;
  var g = u.bsize.w;
  let similarAfter = i32(u.limits.w);
  let most = i32(u.limits.z);
  var L = vec3f(0.0);
  var La = vec3f(0.0);
  var Lb = vec3f(0.0);
  var Lc = vec3f(0.0);
  var approx = false;
  var first = -1.0;
  var scattered = 0;
  let world = seaWorld();
  for (var guard = 0; guard < 200000; guard++) {
    var ds = vec3f(0.0, -1.0, 0.0);
    var s0 = 0.0;
    var tSea = 1e30;
    if (!world) {
      ds = deckSpan(p, rd);
      s0 = max(ds.x, 0.0);
      if (ds.y > s0) {
        let t = s0 - log(1.0 - rnd()) / sd;
        if (t < ds.y) { tSea = t; }
      }
    }
    let bs = boxSpan(p, rd);
    var tCloud = 1e30;
    var t = max(bs.x, 0.0);
    var stopped = false;
    if (bs.y > t) {
      let end = min(bs.y, tSea);
      var k = 0;
      for (; k < 400; k++) {
        t -= log(1.0 - rnd()) / sg;
        if (t >= end) { break; }
        let pt = p + rd * t;
        let qt = (pt - u.bmin.xyz) / u.bsize.xyz;
        let ahead = openAhead(pt, rd);
        if (ahead > 0.0) { t += ahead; if (t >= end) { break; } continue; }
        let m = mediumAt(pt, qt, 0.0);
        if (m.y > 0.0) { t += m.y; if (t >= end) { break; } continue; }
        if (rnd() < m.x) { tCloud = t; break; }
      }
      stopped = k == 400;
    }
    if (world) {
      tSea = seaHit(p, rd, sd, select(tCloud, t, stopped));
      if (tSea < 1e30) { stopped = false; }
    }
    if (stopped) { p += rd * t; continue; }
    let tHit = min(tCloud, tSea);
    if (tHit >= 1e30) {
      if (first < 0.0) { return Out(vec4f(0.0), vec4f(0.0), vec4f(0.0)); }
      if (world || ds.z < 0.5 || ds.y < s0) { L += sky(rd); }
      break;
    }
    p += rd * tHit;
    if (first < 0.0) { first = distance(p, ro); }
    if (world && tSea < tCloud && p.y < seaTop(p.xz) - u.seaC.w) { break; }
    // (gu.lim.w over 0: a path whose first collision lies in the sea is left to the exact frame's, which has the same there;
    // c.w counts them)
    if (scattered == 0 && tSea <= tCloud && gu.lim.w > 0.5) { return Out(vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0, 0.0, 0.0, 1.0)); }
    let sun = toSun(p, sg, sd) * hg(dot(rd, u.sun.xyz), g) * sunColAt(p.y);
    // the first collision, in the cloud: the sun's light exact, the rest the grid's, and the path ends there
    if (scattered == 0 && tCloud < tSea) {
      let v = gridAt(p);
      let c1 = dot(rd, v.F) / max(v.l, 1e-6);
      La = sun + v.L;
      Lb = sun + v.L * max(0.0, 1.0 + 3.0 * gu.lim.y * c1);
      Lc = sun + v.L * max(0.0, 1.0 + 3.0 * gu.lim.z * c1);
      approx = true;
      break;
    }
    L += sun;
    scattered++;
    if (scattered >= most) { break; }
    if (scattered == similarAfter || (world && g > 0.0 && scattered >= SEA_SIMILAR && tSea < tCloud)) { sg = u.sun.w * (1.0 - u.bsize.w); sd = u.deck.z * (1.0 - u.bsize.w); g = 0.0; }
    rd = sampleHg(rd, g);
  }
  if (!approx) { La = L; Lb = L; Lc = L; }
  let th = airT(first, ro.y, rd0.y);
  let haze = sky(normalize(vec3f(rd0.x, max(rd0.y, 0.004), rd0.z))) * (1.0 - luma(th));
  return Out(vec4f(mix(vec3f(luma(La)), La, u.air.y) * th + haze, 1.0), vec4f(mix(vec3f(luma(Lb)), Lb, u.air.y) * th + haze, 1.0),
    vec4f(mix(vec3f(luma(Lc)), Lc, u.air.y) * th + haze, select(1.0, 0.0, gu.lim.w > 0.5)));
}
