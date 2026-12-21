// A fine store of the light near the cloud's surface (the test after the light split, 2026-12-22: the billows' soft
// shading is light carried a few hundred metres through their own shapes, which a coarse grid blurs and a fine diffusion
// solve draws as dark rings). Over a box near the camera, a grid of su.fmin.w m holds, at each point within su.lim.x of the
// baked surface, the light that reaches it from all round but the sun's own (paths-grid.wgsl's quantity), made by short
// paths in the similar cloud (the extinction times 1 - g, scattering evenly: a step ~1 / (1 - g) of the cloud's own):
// - csShellInit: every point the coarse grid's light (binding 14, gridAt), the start;
// - csShell, a round: from each point su.run.z paths in even directions, each to its next collision in the similar cloud,
//   there the sun's light through the similar cloud (the real billows on its way) and the last round's store (fprev,
//   trilinear; the coarse grid's past the box), or the sky past the cloud: each round carries the light one more step
//   through the billows, as the solve's rounds carry it one more cell (w: whether the point lies in the cloud);
// - fsShellFrame: a camera's path to its first collision; in the cloud the sun's light exact and the store's light (a)
//   or the coarse grid's (b), each with the sun's light the similar cloud's beam holds past what comes through unscattered
//   (scattered forward: the light the similar paths count in their beam and the grid's gather adds); the paths that meet
//   the sea first left to the exact frame (c.w counts them), as fsHybrid's.

struct SU {
  fmin: vec4f,       // the store's first point (m); w: its cell (m)
  fdims: vec4u,      // its points along x, y, z; w: all of them
  run: vec4u,        // a dispatch: its first point, how many, paths a point, the round (the seed)
  lim: vec4f,        // x: a point is made where the baked field's distance is within this (m)
}
@group(0) @binding(22) var<uniform> su: SU;
@group(0) @binding(23) var<storage, read> fprev: array<vec4f>;
@group(0) @binding(24) var<storage, read_write> fnext: array<vec4f>;

const SHELL_PI4 = 12.566371;
fn shellPoint(i: u32) -> vec3f {
  return su.fmin.xyz + vec3f(f32(i % su.fdims.x), f32((i / su.fdims.x) % su.fdims.y), f32(i / (su.fdims.x * su.fdims.y))) * su.fmin.w;
}
fn inShell(p: vec3f) -> bool {
  let f = (p - su.fmin.xyz) / su.fmin.w;
  return all(f >= vec3f(0.0)) && all(f <= vec3f(su.fdims.xyz - vec3u(1u)));
}
// the baked field's distance (m; far outside its box)
fn shellDist(p: vec3f) -> f32 {
  let q = (p - u.bmin.xyz) / u.bsize.xyz;
  if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { return 1e9; }
  return (0.5 - textureSampleLevel(tD, sMip, q, 0.0).r) * u.field.x;
}
// whether a point lies in the cloud (1) or the open air (0)
fn shellInside(p: vec3f) -> f32 {
  let q = (p - u.bmin.xyz) / u.bsize.xyz;
  if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { return 0.0; }
  let m = mediumAt(p, q, 0.0);
  return select(0.0, 1.0, m.y == 0.0 && m.x > 0.25);
}
// the light at p from all round but the sun's own: the store's, trilinear, in its box, from its points in the cloud alone
// where any of the eight are (w: a point in the cloud; a point in the open air holds other light, and blended across the
// surface it drew edges at the store's cells); the coarse grid's past the box
fn shellAt(p: vec3f) -> vec3f {
  if (!inShell(p)) { return gridAt(p).L; }
  let f = (p - su.fmin.xyz) / su.fmin.w;
  let i0 = vec3u(floor(f));
  let w = f - floor(f);
  var r = vec3f(0.0);
  var rIn = vec3f(0.0);
  var wIn = 0.0;
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let c = min(i0 + o, su.fdims.xyz - vec3u(1u));
    let wt = select(1.0 - w.x, w.x, o.x == 1u) * select(1.0 - w.y, w.y, o.y == 1u) * select(1.0 - w.z, w.z, o.z == 1u);
    let v = fprev[c.x + su.fdims.x * (c.y + su.fdims.y * c.z)];
    r += wt * v.rgb;
    rIn += wt * v.w * v.rgb;
    wIn += wt * v.w;
  }
  return select(r, rIn / wIn, wIn > 1e-3);
}

@compute @workgroup_size(64) fn csShellInit(@builtin(global_invocation_id) id: vec3u) {
  let i = su.run.x + id.x;
  if (id.x >= su.run.y || i >= su.fdims.w) { return; }
  fnext[i] = vec4f(gridAt(shellPoint(i)).L, 0.0);
}

@compute @workgroup_size(64) fn csShell(@builtin(global_invocation_id) id: vec3u) {
  let i = su.run.x + id.x;
  if (id.x >= su.run.y || i >= su.fdims.w) { return; }
  let p = shellPoint(i);
  if (abs(shellDist(p)) > su.lim.x) { fnext[i] = vec4f(fprev[i].rgb, shellInside(p)); return; }
  rs = (i * 1973u + su.run.w * 26699u + 11u) | 1u;
  rs = rs * 747796405u + 2891336453u;
  let sg = u.sun.w * (1.0 - u.bsize.w);
  let sd = u.deck.z * (1.0 - u.bsize.w);
  let world = seaWorld();
  var L = vec3f(0.0);
  for (var k = 0u; k < su.run.z; k++) {
    var q = p;
    let d = evenDir();
    for (var guard = 0; guard < 64; guard++) {
      let h = collide(q, d, sg, sd, world);
      if (h.kind == 4) { q += d * h.at; continue; }
      if (h.kind == 2) { L += sky(d); }
      if (h.kind >= 2) { break; }
      q += d * h.at;
      L += toSun(q, sg, sd) * (1.0 / SHELL_PI4) * sunColAt(q.y) + shellAt(q);
      break;
    }
  }
  fnext[i] = vec4f(L / f32(su.run.z), shellInside(p));
}

@fragment fn fsShellFrame(@builtin(position) pos: vec4f) -> Out4 {
  startRng(pos);
  let rd0 = cameraRay(pos);
  let ro = u.cam.xyz;
  var p = ro;
  let world = seaWorld();
  for (var guard = 0; guard < 4000; guard++) {
    let h = collide(p, rd0, u.sun.w, u.deck.z, world);
    if (h.kind == 4) { p += rd0 * h.at; continue; }
    if (h.kind >= 2) { return Out4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0)); }
    p += rd0 * h.at;
    let first = distance(p, ro);
    if (h.kind == 1) { return Out4(vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0), vec4f(0.0, 0.0, 0.0, 1.0), vec4f(0.0)); }
    let sc = sunColAt(p.y);
    let T = toSun(p, u.sun.w, u.deck.z);
    let Ts = toSun(p, u.sun.w * (1.0 - u.bsize.w), u.deck.z * (1.0 - u.bsize.w));
    let sun = T * hg(dot(rd0, u.sun.xyz), u.bsize.w) * sc;
    // (the coarse grid holds that forward light already, its cell's: grid-fast.wgsl's gather)
    let fwd = max(Ts - T, 0.0) * (1.0 / SHELL_PI4) * sc;
    let th = airT(first, ro.y, rd0.y);
    let haze = sky(normalize(vec3f(rd0.x, max(rd0.y, 0.004), rd0.z))) * (1.0 - luma(th));
    return Out4(vec4f(shown(sun + fwd + shellAt(p), th, haze), 1.0), vec4f(shown(sun + gridAt(p).L, th, haze), first * 0.001),
      vec4f(0.0, 0.0, 0.0, 0.0), vec4f(0.0));
  }
  return Out4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0));
}
