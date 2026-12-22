// The light split by how many times it scattered (the measurement after the engine's first light grid, 2026-12-21: which
// scatterings draw the billows' form, and how many of them a frame must follow exactly before a coarse grid can take the
// rest). Two frames over paths-piece.wgsl's medium, light and functions, and paths-grid.wgsl's grid, four targets each:
// - fsOrders: a camera's path as paths-piece.wgsl's fs, its light summed four ways: all of it, and only what scattered at
//   most once, twice, three times. A path's k-th collision's sun light and the sky it reaches after k collisions scattered
//   k times. Each with the air's and the haze as fs's first target: frames of their own. w: whether the path met
//   anything, how far its first collision lay (km), whether that lay in the sea, the haze's luminance.
// - fsHybrid: the first N collisions exact (the sun's light at each, the sky past them), the rest the grid's light at the
//   N-th, leaving evenly (fsApprox's iso), and the path ends; for N 1, 2, 3, 5 from one path. A collision in the sea goes
//   on exactly for every N it comes at or before. With gu.lim.w over 0, paths whose first collision lies in the sea are
//   left to the exact frame (all four 0; the third target's w counts them, as fsApprox's). With gu.run.x over 0, the path
//   goes on in the similar cloud from its first collision (its extinction times 1 - g, scattering evenly: a step there is
//   ~1 / (1 - g) of the cloud's own), and the grid is read at its second, third and fourth collisions, or never: the light
//   past the first scattering carried through the cloud's own billows to where the grid holds.

// - fsDelta: the similar cloud seen along the camera's own ray. A scattering sends the light on nearly straight, so in the
//   similar cloud (its phase: g straight on, the rest even) the path goes on from its first collision along the same ray,
//   with the similar extinction, to where it turns (at the first collision itself with a chance of 1 - g): the light a
//   camera sees comes from ~1 / (extinction (1 - g)) along its ray, 54 m at 0.15, through a billow's edge from what lies
//   behind it. fsHybrid's gu.run.x turned it at the first collision, all of it in the surface's first metres. There, and
//   at each collision after it, the sun's light through the similar cloud and the rest: the grid's as it stands (its own
//   cells' forward light in place of the sun's there: a), the sun's there and the grid's without its forward light (b),
//   the same one more step on (c), or never the grid's (d). At the first collision the sun's exact scattering less what
//   the similar cloud's even one counts of it. With gu.run.y over 0 by delta-Eddington: a share g^2 straight on, the rest by
//   a phase of g / (1 + g) (light turns a little at a time: 29 m a step at 0.15, each keeping some of its way). With gu.gmin.w's
//   grid and gu.lim.y over 0 the path ends where it first turns, all of its light by a formula: the sun's there and the
//   grid's without its forward light (a), and what the grid misses within its cells, gu.lim.y of the sunlight times
//   exp(-gu.lim.z t) less the same of the cell's, t how much of the similar cloud lies toward the sun (b).

struct Out4 { @location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f, @location(3) d: vec4f }

// What a step of a path meets: kind 0 a collision in the cloud, 1 in the sea, 2 nothing (out to the sky), 3 nothing that
// sends light back (out of the sea's bottom), 4 the steps ran out short of both (on from `at`); at: how far (m). The loop
// body of paths-piece.wgsl's fs.
struct Hit { at: f32, kind: i32 }
fn collide(p: vec3f, rd: vec3f, sg: f32, sd: f32, world: bool) -> Hit {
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
  if (stopped) { return Hit(t, 4); }
  let tHit = min(tCloud, tSea);
  if (tHit >= 1e30) { return Hit(0.0, select(3, 2, world || ds.z < 0.5 || ds.y < s0)); }
  return Hit(tHit, select(0, 1, tSea < tCloud));
}
// a light as the camera gets it: the film's saturation, through the air, the haze over it
fn shown(L: vec3f, th: vec3f, haze: vec3f) -> vec3f { return mix(vec3f(luma(L)), L, u.air.y) * th + haze; }
fn startRng(pos: vec4f) {
  rs = (u32(pos.x) * 1973u + u32(pos.y) * 9277u + u32(u.up.w) * 26699u) | 1u;
  rs = rs * 747796405u + 2891336453u;
}
fn cameraRay(pos: vec4f) -> vec3f {
  let ndc = (pos.xy + vec2f(rnd(), rnd()) - 0.5) / u.limits.xy * 2.0 - 1.0;
  return normalize(u.fwd.xyz + u.right.xyz * (ndc.x * u.cam.w) - u.up.xyz * (ndc.y * u.cam.w / u.right.w));
}

@fragment fn fsOrders(@builtin(position) pos: vec4f) -> Out4 {
  startRng(pos);
  let rd0 = cameraRay(pos);
  let ro = u.cam.xyz;
  var p = ro;
  var rd = rd0;
  var sg = u.sun.w;
  var sd = u.deck.z;
  var g = u.bsize.w;
  let similarAfter = i32(u.limits.w);
  let most = i32(u.limits.z);
  var L = array<vec3f, 4>(vec3f(0.0), vec3f(0.0), vec3f(0.0), vec3f(0.0));   // scattered once, twice, three times, more
  var first = -1.0;
  var inSea = 0.0;
  var scattered = 0;
  let world = seaWorld();
  for (var guard = 0; guard < 200000; guard++) {
    let h = collide(p, rd, sg, sd, world);
    if (h.kind == 4) { p += rd * h.at; continue; }
    if (h.kind >= 2) {
      if (first < 0.0) { return Out4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0)); }
      if (h.kind == 2) { L[min(scattered, 4) - 1] += sky(rd); }
      break;
    }
    p += rd * h.at;
    if (first < 0.0) { first = distance(p, ro); inSea = select(0.0, 1.0, h.kind == 1); }
    if (world && h.kind == 1 && p.y < seaTop(p.xz) - u.seaC.w) { break; }
    scattered++;
    L[min(scattered, 4) - 1] += toSun(p, sg, sd) * hg(dot(rd, u.sun.xyz), g) * sunColAt(p.y);
    if (scattered >= most) { break; }
    if (scattered == similarAfter || (world && g > 0.0 && scattered >= SEA_SIMILAR && h.kind == 1)) { sg = u.sun.w * (1.0 - u.bsize.w); sd = u.deck.z * (1.0 - u.bsize.w); g = 0.0; }
    rd = sampleHg(rd, g);
  }
  let th = airT(first, ro.y, rd0.y);
  let haze = sky(normalize(vec3f(rd0.x, max(rd0.y, 0.004), rd0.z))) * (1.0 - luma(th));
  let c1 = L[0];
  let c2 = c1 + L[1];
  let c3 = c2 + L[2];
  return Out4(vec4f(shown(c3 + L[3], th, haze), 1.0), vec4f(shown(c1, th, haze), first * 0.001), vec4f(shown(c2, th, haze), inSea),
    vec4f(shown(c3, th, haze), luma(haze)));
}

@fragment fn fsHybrid(@builtin(position) pos: vec4f) -> Out4 {
  startRng(pos);
  let rd0 = cameraRay(pos);
  let ro = u.cam.xyz;
  var p = ro;
  var rd = rd0;
  var sg = u.sun.w;
  var sd = u.deck.z;
  var g = u.bsize.w;
  // (gu.run.x over 0: the path in the similar cloud from its first collision on, and the grid read at the second, third,
  // fourth collision; the fourth frame's path all of it in the similar cloud, without the grid)
  let sim = gu.run.x > 0u;
  let similarAfter = select(i32(u.limits.w), 1, sim);
  let most = i32(u.limits.z);
  let NS = select(vec4i(1, 2, 3, 5), vec4i(2, 3, 4, 1 << 30), sim);
  var H = array<vec3f, 4>(vec3f(0.0), vec3f(0.0), vec3f(0.0), vec3f(0.0));
  var open = array<bool, 4>(true, true, true, true);     // still taking the path's light: not yet ended in the grid
  var first = -1.0;
  var scattered = 0;
  let world = seaWorld();
  for (var guard = 0; guard < 200000; guard++) {
    let h = collide(p, rd, sg, sd, world);
    if (h.kind == 4) { p += rd * h.at; continue; }
    if (h.kind >= 2) {
      if (first < 0.0) { return Out4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0)); }
      if (h.kind == 2) { let s = sky(rd); for (var i = 0; i < 4; i++) { if (open[i]) { H[i] += s; } } }
      break;
    }
    p += rd * h.at;
    if (first < 0.0) {
      first = distance(p, ro);
      if (h.kind == 1 && gu.lim.w > 0.5) { return Out4(vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0), vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0)); }
    }
    if (world && h.kind == 1 && p.y < seaTop(p.xz) - u.seaC.w) { break; }
    scattered++;
    let sun = toSun(p, sg, sd) * hg(dot(rd, u.sun.xyz), g) * sunColAt(p.y);
    // (the grid's light where this collision ends a frame's path: in the cloud only)
    var left = false;
    var gridL = vec3f(0.0);
    var got = false;
    for (var i = 0; i < 4; i++) {
      if (!open[i]) { continue; }
      H[i] += sun;
      if (NS[i] == scattered && h.kind == 0) {
        if (!got) { gridL = gridAt(p).L; got = true; }
        H[i] += gridL;
        open[i] = false;
      }
      left = left || open[i];
    }
    if (!left || scattered >= most) { break; }
    if (scattered == similarAfter || (world && g > 0.0 && scattered >= SEA_SIMILAR && h.kind == 1)) { sg = u.sun.w * (1.0 - u.bsize.w); sd = u.deck.z * (1.0 - u.bsize.w); g = 0.0; }
    rd = sampleHg(rd, g);
  }
  let th = airT(first, ro.y, rd0.y);
  let haze = sky(normalize(vec3f(rd0.x, max(rd0.y, 0.004), rd0.z))) * (1.0 - luma(th));
  return Out4(vec4f(shown(H[0], th, haze), 1.0), vec4f(shown(H[1], th, haze), first * 0.001), vec4f(shown(H[2], th, haze), select(1.0, 0.0, gu.lim.w > 0.5)),
    vec4f(shown(H[3], th, haze), 0.0));
}

// the grid's light without the forward light its gather added (grid-fast.wgsl's csGather: the third vec4's z the beam)
fn gridDiffuse(p: vec3f) -> vec3f {
  let top = vec3f(gu.dims.xyz - vec3u(1u));
  let f = clamp((p - gu.gmin.xyz) / gu.gmin.w, vec3f(0.0), top);
  let i0 = vec3u(floor(f));
  let w = f - floor(f);
  var r = vec3f(0.0);
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let c = min(i0 + o, gu.dims.xyz - vec3u(1u));
    let wt = select(1.0 - w.x, w.x, o.x == 1u) * select(1.0 - w.y, w.y, o.y == 1u) * select(1.0 - w.z, w.z, o.z == 1u);
    let i = c.x + gu.dims.x * (c.y + gu.dims.y * c.z);
    let a = grid[3u * i];
    let e = grid[3u * i + 2u];
    let fwd = sunColAt(gridPoint(i).y) * (e.z - pow(max(e.z, 0.0), 1.0 / (1.0 - u.bsize.w))) / 12.566371 * saturate(e.y / u.sun.w);
    r += wt * max(a.rgb / max(a.w, 1.0) - fwd, vec3f(0.0));
  }
  return r;
}
@fragment fn fsDelta(@builtin(position) pos: vec4f) -> Out4 {
  startRng(pos);
  let rd0 = cameraRay(pos);
  let ro = u.cam.xyz;
  var p = ro;
  var rd = rd0;
  let g = u.bsize.w;
  let fs = select(g, g * g, gu.run.y > 0u);        // the share straight on, and the rest's phase
  let gr = select(0.0, g / (1.0 + g), gu.run.y > 0u);
  let sgs = u.sun.w * (1.0 - fs);
  let sds = u.deck.z * (1.0 - fs);
  let world = seaWorld();
  var first = -1.0;
  var base = vec3f(0.0);
  for (var guard = 0; guard < 4000; guard++) {
    let h = collide(p, rd0, u.sun.w, u.deck.z, world);
    if (h.kind == 4) { p += rd0 * h.at; continue; }
    if (h.kind >= 2) { return Out4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0)); }
    p += rd0 * h.at;
    first = distance(p, ro);
    if (h.kind == 1) { return Out4(vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0), vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0)); }
    base = toSun(p, u.sun.w, u.deck.z) * (hg(dot(rd0, u.sun.xyz), g) - (1.0 - fs) * hg(dot(rd0, u.sun.xyz), gr)) * sunColAt(p.y);
    break;
  }
  if (first < 0.0) { return Out4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0)); }
  var H = array<vec3f, 4>(base, base, base, base);
  var open = vec4<bool>(true);
  var here = rnd() < 1.0 - fs;      // (turned at the first collision itself)
  var turned = 0;                  // its collisions in the cloud so far
  for (var guard = 0; guard < 20000; guard++) {
    var sea = false;
    if (!here) {
      let h = collide(p, rd, sgs, sds, world);
      if (h.kind == 4) { p += rd * h.at; continue; }
      if (h.kind >= 2) {
        if (h.kind == 2) { let s = sky(rd); for (var i = 0; i < 4; i++) { if (open[i]) { H[i] += s; } } }
        break;
      }
      p += rd * h.at;
      sea = h.kind == 1;
    }
    here = false;
    if (gu.run.z > 0u && !sea) {
      let tau = cloudToward(p, u.sun.xyz);
      let sc = sunColAt(p.y);
      let direct = exp(-tau * (1.0 - fs)) * hg(dot(rd, u.sun.xyz), gr) * sc + gridDiffuse(p);
      let k = gu.lim.z;
      H[0] += direct;
      H[1] += max(direct + sc * (gu.lim.y * (exp(-k * tau * (1.0 - g)) - pow(max(beamCell(p), 1e-9), k))), vec3f(0.0));
      break;
    }
    let sun = toSun(p, sgs, sds) * hg(dot(rd, u.sun.xyz), gr) * sunColAt(p.y);
    if (!sea) { turned++; }
    if (!sea && turned == 1 && open[0]) { H[0] += gridAt(p).L; open[0] = false; }
    for (var i = 0; i < 4; i++) { if (open[i]) { H[i] += sun; } }
    if (!sea && turned == 1 && open[1]) { H[1] += gridDiffuse(p); open[1] = false; }
    if (!sea && turned == 2 && open[2]) { H[2] += gridDiffuse(p); open[2] = false; }
    rd = sampleHg(rd, gr);
  }
  let th = airT(first, ro.y, rd0.y);
  let haze = sky(normalize(vec3f(rd0.x, max(rd0.y, 0.004), rd0.z))) * (1.0 - luma(th));
  return Out4(vec4f(shown(H[0], th, haze), 1.0), vec4f(shown(H[1], th, haze), first * 0.001), vec4f(shown(H[2], th, haze), 0.0), vec4f(shown(H[3], th, haze), 0.0));
}

// The numbers behind a formula for what the grid misses within its cells (tools/fitlight.mjs), one sample a pixel: where a
// camera's path first turns (fsDelta by delta-Eddington), a: the light that turns there toward the camera, by one path
// followed all the way (the sun's own there left out), 1 where there is one; b: the grid's without its forward light, how much cloud lies toward the
// sun (an optical depth at the medium's extinction, marched); c: the grid's beam there, how much cloud lies the way the
// surface around faces (up the field's gradient, as the first), how far in along the ray (m), 0; d: the sun's colour there.
// With gu.run.w over 0 the sky's light alone (over a grid solved without the sun, render.mjs --gridsky): a: it by the
// path; b: the grid's, the cloud straight up; c: the cloud toward the camera, level toward the sun, away from it and to a side; d: to
// the other side, straight down, how far in (m), the field's distance (m).
fn cloudToward(p: vec3f, s: vec3f) -> f32 {
  var t = 0.0;
  var ds = 6.0;
  var tau = 0.0;
  for (var i = 0; i < 40; i++) {
    let x = p + s * (t + 0.5 * ds);
    let q = (x - u.bmin.xyz) / u.bsize.xyz;
    if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { break; }
    tau += mediumAt(x, q, 0.0).x * select(0.0, 1.0, x.y > u.field.z) * ds * u.sun.w;
    t += ds;
    ds *= 1.13;
  }
  return tau;
}
fn beamCell(p: vec3f) -> f32 {
  let top = vec3f(gu.dims.xyz - vec3u(1u));
  let f = clamp((p - gu.gmin.xyz) / gu.gmin.w, vec3f(0.0), top);
  let i0 = vec3u(floor(f));
  let w = f - floor(f);
  var r = 0.0;
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let c = min(i0 + o, gu.dims.xyz - vec3u(1u));
    let wt = select(1.0 - w.x, w.x, o.x == 1u) * select(1.0 - w.y, w.y, o.y == 1u) * select(1.0 - w.z, w.z, o.z == 1u);
    r += wt * grid[3u * (c.x + gu.dims.x * (c.y + gu.dims.y * c.z)) + 2u].z;
  }
  return r;
}
@fragment fn fsFit(@builtin(position) pos: vec4f) -> Out4 {
  let none = Out4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0));
  startRng(pos);
  let rd0 = cameraRay(pos);
  var p = u.cam.xyz;
  var rd = rd0;
  let g = u.bsize.w;
  let gr = g / (1.0 + g);
  let sgs = u.sun.w * (1.0 - g * g);
  let sds = u.deck.z * (1.0 - g * g);
  let world = seaWorld();
  var hit = false;
  for (var guard = 0; guard < 4000; guard++) {
    let h = collide(p, rd0, u.sun.w, u.deck.z, world);
    if (h.kind == 4) { p += rd0 * h.at; continue; }
    if (h.kind >= 1) { return none; }
    p += rd0 * h.at;
    hit = true;
    break;
  }
  if (!hit) { return none; }
  let p1 = p;
  var out = none;
  var L = vec3f(0.0);
  let skyOnly = gu.run.w > 0u;
  var here = rnd() < 1.0 - g * g;
  var turned = 0;
  for (var guard = 0; guard < 20000; guard++) {
    if (!here) {
      let h = collide(p, rd, sgs, sds, world);
      if (h.kind == 4) { p += rd * h.at; continue; }
      if (h.kind >= 2) { if (turned == 0) { return none; } if (h.kind == 2) { L += sky(rd); } break; }
      p += rd * h.at;
      if (h.kind == 1 && turned == 0) { return none; }
    }
    here = false;
    turned++;
    if (turned == 1 && skyOnly) {
      let hs = normalize(vec3f(u.sun.x, 0.0, u.sun.z));
      let side = vec3f(-hs.z, 0.0, hs.x);
      out.b = vec4f(gridAt(p).L, cloudToward(p, vec3f(0.0, 1.0, 0.0)));
      out.c = vec4f(cloudToward(p, -rd0), cloudToward(p, hs), cloudToward(p, -hs), cloudToward(p, side));
      out.d = vec4f(cloudToward(p, -side), cloudToward(p, vec3f(0.0, -1.0, 0.0)), distance(p, p1), (0.5 - textureSampleLevel(tD, sMip, (p - u.bmin.xyz) / u.bsize.xyz, 0.0).r) * u.field.x);
    } else if (turned == 1) {
      var gr3 = vec3f(0.0);
      for (var k = 0; k < 3; k++) { var a = vec3f(0.0); a[k] = 90.0; gr3[k] = textureSampleLevel(tD, sMip, (p - a - u.bmin.xyz) / u.bsize.xyz, 0.0).r - textureSampleLevel(tD, sMip, (p + a - u.bmin.xyz) / u.bsize.xyz, 0.0).r; }
      let n = normalize(gr3 + vec3f(0.0, 1e-6, 0.0));
      out.b = vec4f(gridDiffuse(p), cloudToward(p, u.sun.xyz));
      out.c = vec4f(beamCell(p), cloudToward(p, n), distance(p, p1), 0.0);
      out.d = vec4f(sunColAt(p.y), 1.0);
    } else if (!skyOnly) { L += toSun(p, sgs, sds) * hg(dot(rd, u.sun.xyz), gr) * sunColAt(p.y); }
    rd = sampleHg(rd, gr);
  }
  out.a = vec4f(L, 1.0);
  return out;
}
