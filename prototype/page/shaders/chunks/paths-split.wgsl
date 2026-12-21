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
