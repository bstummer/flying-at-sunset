// The light grid by a solve (render.mjs --grid C --gridfast), in place of paths-grid.wgsl's paths: the same quantity at the
// same points (the light that reaches a point from all round, all but the sun's unscattered; written into acc in cs's
// layout, each point's as one path's sums), made as an engine could make it, in a few passes over the grid's own cells and
// without noise (1.5 s for the best cloud's 128 m grid, where its paths took 14 minutes: prototype/README.md, step 5e).
// The cloud is taken as the similar cloud (its extinction times 1 - g, scattering evenly), as the tracer's paths go on
// after their twelfth scattering:
// - csSky: the sky's light into a face of a cell from open air, by the face's outward normal (six): the upper sky's, and
//   how much of the face looks down (there the deck's light, fu.c, goes);
// - csDensity: a cell's extinction, the cloud's mean over it (64 points: the domes in it) and the deck's share;
// - csBeam: the share of the sun's light that reaches the cell's sunward face in the similar cloud (T'), dimmed by each
//   cell's own extinction, so that what the beam loses in a cell is that cell's source;
// - csSolve: the light that diffuses from there, by the diffusion equation between cells and Marshak's condition on
//   faces to open air, red-black over-relaxation, a parity a dispatch. A cell with any of the cloud in it diffuses as
//   the cloud (its domes are dense: as a thin haze their light left at once, the sunlit side 0.6 of the traced grid's).
//   The light into a face: the open sky's (and the deck's, under the horizon), or once gathered, what the air cell
//   beside it gathered from the hemisphere the face looks into, so that a crease between lit billows lights them and a
//   shaded one doesn't (with the open sky's in every face the shaded side was too bright and the sunlit too dark);
//   under the deck nothing;
// - csSource: each cell's light as a source, the light it scatters toward any direction (bSrc);
// - csGather: what reaches the point from fu.a.w directions, the cells' light along each as far as it gets through (at
//   the cloud's edge the cloud's, weighted by extinction, not blended with the open air's nothing), the sky's or the
//   deck's past them; and the sun's light that the similar cloud's beam holds past what comes through unscattered (the
//   light scattered forward, from the sun's direction), by how full of cloud the cell is (fu.b.w): in a cell of a few
//   domes the beam was dimmed by lumps it mostly passed between unscattered. Its diffuse part, and what it gathered
//   into each of the six faces about it, (bGat) is what the next solve's faces take in.
// The solve and the gather go round (render.mjs --rounds, 3), the first round's faces taking the open sky's light.

struct FU {
  a: vec4f,     // x: the over-relaxation, y: the parity this dispatch solves, z: the least extinction of a solved cell (1/m), w: the gather's directions
  b: vec4f,     // x: a field distance past which a cell holds no cloud (m), y: the gather's step (m), z: the share of the light
                // the beam keeps as scattered forward (similarity: g; delta-Eddington's g^2 left it 10% dark), w: 1 the
                // forward light by the cell's fill
  c: vec4f,     // the deck's light upward (radiance); w: 1 the beam into the cell's faces (render.mjs --facebeam, faceBeam)
}
@group(0) @binding(15) var<uniform> fu: FU;
@group(0) @binding(16) var<storage, read_write> bSig: array<f32>;      // a cell's extinction (1/m)
@group(0) @binding(17) var<storage, read_write> bBeam: array<vec2f>;   // T' at its sunward face (x), and at its point (y; faceBeam: x the cell's share)
@group(0) @binding(18) var<storage, read_write> bPhi: array<vec4f>;    // the diffuse light (fluence)
@group(0) @binding(19) var<storage, read_write> bSkyJ: array<vec4f>;   // six faces: the upper sky's light in, w how much looks down
@group(0) @binding(20) var<storage, read_write> bSrc: array<vec4f>;    // the source (radiance), w the beam at the cell's middle
@group(0) @binding(21) var<storage, read_write> bGat: array<vec4f>;    // seven a point: the gathered diffuse light and 1, the light into its six faces

const PI4 = 12.566371;
fn idxOf(c: vec3u) -> u32 { return c.x + gu.dims.x * (c.y + gu.dims.y * c.z); }
fn nodeOf(i: u32) -> vec3u { return vec3u(i % gu.dims.x, (i / gu.dims.x) % gu.dims.y, i / (gu.dims.x * gu.dims.y)); }
fn inGrid(p: vec3f) -> bool {
  let f = (p - gu.gmin.xyz) / gu.gmin.w;
  return all(f >= vec3f(0.0)) && all(f <= vec3f(gu.dims.xyz - vec3u(1u)));
}
// the deck's extinction over a cell's height about y, and at a point
fn deckCell(y: f32) -> f32 {
  let h = gu.gmin.w;
  return u.deck.z * max(0.0, min(y + 0.5 * h, u.deck.y) - max(y - 0.5 * h, u.deck.x)) / h;
}
// the baked field's distance at p (m; far where there is no field)
fn fieldDist(p: vec3f) -> f32 {
  let q = (p - u.bmin.xyz) / u.bsize.xyz;
  if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { return 1e9; }
  return (0.5 - textureSampleLevel(tD, sMip, q, 0.0).r) * u.field.x;
}
// (open air: strides of half the field's distance past fu.b.x, as mediumAt's: the field's slope may be 2)
// trilinear over the cells: the extinction, and the source
fn triBase(p: vec3f) -> vec4f {
  let f = clamp((p - gu.gmin.xyz) / gu.gmin.w, vec3f(0.0), vec3f(gu.dims.xyz - vec3u(1u)));
  return vec4f(f, 0.0);
}
fn sigAt(p: vec3f) -> f32 {
  let f = triBase(p).xyz;
  let i0 = min(vec3u(floor(f)), gu.dims.xyz - vec3u(2u));
  let w = f - vec3f(i0);
  var s = 0.0;
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let wt = select(1.0 - w.x, w.x, o.x == 1u) * select(1.0 - w.y, w.y, o.y == 1u) * select(1.0 - w.z, w.z, o.z == 1u);
    s += wt * bSig[idxOf(i0 + o)];
  }
  return s;
}
// the extinction (w) and the source weighted by it (rgb: what the cells send per metre), so that at the cloud's edge its
// light is the cloud's, not blended with the open air's nothing
fn emitAt(p: vec3f) -> vec4f {
  let f = triBase(p).xyz;
  let i0 = min(vec3u(floor(f)), gu.dims.xyz - vec3u(2u));
  let w = f - vec3f(i0);
  var s = vec4f(0.0);
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let wt = select(1.0 - w.x, w.x, o.x == 1u) * select(1.0 - w.y, w.y, o.y == 1u) * select(1.0 - w.z, w.z, o.z == 1u);
    let j = idxOf(i0 + o);
    s += wt * vec4f(bSig[j] * bSrc[j].rgb, bSig[j]);
  }
  return s;
}
// a cell's own extinction at p (the beam: what it loses in a cell is that cell's source)
fn sigNear(p: vec3f) -> f32 {
  let f = triBase(p).xyz;
  return bSig[idxOf(min(vec3u(round(f)), gu.dims.xyz - vec3u(1u)))];
}
fn fibDir(k: u32, n: u32) -> vec3f {
  let z = 1.0 - (f32(k) + 0.5) / f32(n) * 2.0;
  let r = sqrt(max(0.0, 1.0 - z * z));
  let ph = f32(k) * 2.39996323;
  return vec3f(r * cos(ph), z, r * sin(ph));
}
fn faceNormal(k: u32) -> vec3f {
  var n = vec3f(0.0);
  n[k / 2u] = select(-1.0, 1.0, (k & 1u) == 0u);
  return n;
}
// the extinction light diffuses with in a cell (1/m): a cell with any of the cloud in it holds it as the cloud's domes, dense
// (its mean, the share of the beam it takes, would make a thin haze of them that light leaves at once); the deck as it is
fn sigDiffuse(sg: f32, y: f32) -> f32 { return select(sg, max(sg, u.sun.w), sg - deckCell(y) > 1e-4); }
// the light into a face from open air at height y (0 under the deck): the open sky's
fn faceJ(k: u32, y: f32) -> vec3f {
  if (y < u.deck.x) { return vec3f(0.0); }
  let s = bSkyJ[k];
  return s.rgb + s.w * fu.c.rgb;
}
// ... or, once gathered, what the air cell j beside it gathered from the hemisphere the face looks into (its outward
// normal's: the light that crosses into the face)
fn faceJAt(k: u32, j: u32, y: f32) -> vec3f {
  let g = bGat[7u * j + 1u + k];
  if (bGat[7u * j].w < 0.5) { return faceJ(k, y); }
  return g.rgb;
}

@compute @workgroup_size(6) fn csSky(@builtin(local_invocation_index) k: u32) {
  let n = faceNormal(k);
  let N = 8192u;
  var J = vec3f(0.0);
  var down = 0.0;
  for (var j = 0u; j < N; j++) {
    let d = fibDir(j, N);
    let c = max(dot(d, n), 0.0);
    if (d.y >= 0.0) { J += sky(d) * c; } else { down += c; }
  }
  bSkyJ[k] = vec4f(J, down) * (PI4 / f32(N));
}

@compute @workgroup_size(64) fn csDensity(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= gu.run.y) { return; }
  let i = gu.run.x + id.x;
  if (i >= gu.dims.w) { return; }
  let p = gridPoint(i);
  let h = gu.gmin.w;
  var rho = 0.0;
  if (fieldDist(p) < 2.0 * fu.b.x) {
    for (var k = 0u; k < 64u; k++) {
      let o = (vec3f(f32(k & 3u), f32((k >> 2u) & 3u), f32(k >> 4u)) + 0.5) / 4.0 - 0.5;
      let ps = p + o * h;
      let qs = (ps - u.bmin.xyz) / u.bsize.xyz;
      if (any(qs < vec3f(0.0)) || any(qs > vec3f(1.0))) { continue; }
      let m = mediumAt(ps, qs, 0.0);
      if (m.y <= 0.0) { rho += m.x; }
    }
    rho /= 64.0;
  }
  bSig[i] = rho * u.sun.w + deckCell(p.y);
}

// (fu.c.w over 0: the beam into each of the cell's three faces toward the sun, marched from each face's middle, their mean
// by how squarely the sun crosses each, taken as the beam at the sunward face is: what the cell takes out (x); the forward
// light's from the cell's point (y). Tried for the engine's light grid, where from half a cell toward the sun alone the low
// sun crossed the sea's top layer of cells as a haze and lost the light that comes in through its top: against the
// path-traced grid here 1.06 at the median, its sunlit cloud 1.33, where half a cell toward the sun gives 0.95 and 1.11;
// all three faces each kept along a mean chord, 1.09 and 1.45; with the forward light from the point, 1.08 and 1.38. The
// engine keeps the beam half a cell toward the sun and takes the top face's where that lets in more.)
fn beamFrom(p0: vec3f) -> f32 {
  let s = u.sun.xyz;
  let h = gu.gmin.w;
  var p = p0;
  var tau = 0.0;
  for (var k = 0; k < 4000; k++) {
    if (!inGrid(p) || tau > 16.0) { break; }
    var st = 0.25 * h;
    let d = fieldDist(p);
    if (p.y > u.deck.y + h && d > fu.b.x) { st = 0.5 * (d - fu.b.x) + 0.25 * h; }
    else { tau += sigNear(p) * (1.0 - fu.b.z) * st; }
    p += s * st;
  }
  if (tau <= 16.0 && p.y < u.deck.y) { tau += u.deck.z * (1.0 - fu.b.z) * (u.deck.y - max(p.y, u.deck.x)) / max(s.y, 0.01); }
  return exp(-tau);
}
fn faceBeam(i: u32) -> f32 {
  let s = u.sun.xyz;
  let h = gu.gmin.w;
  let a = abs(s);
  let sp = max(bSig[i] * (1.0 - fu.b.z), 1e-6);
  var b = 0.0;
  for (var k = 0u; k < 3u; k++) {
    if (a[k] < 1e-4) { continue; }
    var o = vec3f(0.0);
    o[k] = sign(s[k]) * (0.5 * h + 0.01);
    b += a[k] * beamFrom(gridPoint(i) + o);
  }
  return b / (a.x + a.y + a.z) * (1.0 - exp(-sp * h)) / (sp * h);
}
@compute @workgroup_size(64) fn csBeam(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= gu.run.y) { return; }
  let i = gu.run.x + id.x;
  if (i >= gu.dims.w) { return; }
  if (fu.c.w > 0.5) { bBeam[i] = vec2f(faceBeam(i), beamFrom(gridPoint(i))); return; }
  let s = u.sun.xyz;
  let h = gu.gmin.w;
  let oneG = 1.0 - u.bsize.w;
  var p = gridPoint(i) + s * (0.5 * h);
  var tau = 0.0;
  for (var k = 0; k < 4000; k++) {
    if (!inGrid(p) || tau > 16.0) { break; }
    var st = 0.25 * h;
    // (open air over the deck: on in strides the field allows)
    let d = fieldDist(p);
    if (p.y > u.deck.y + h && d > fu.b.x) { st = 0.5 * (d - fu.b.x) + 0.25 * h; }
    else { tau += sigNear(p) * (1.0 - fu.b.z) * st; }
    p += s * st;
  }
  // (the deck past the grid, a flat slab)
  if (tau <= 16.0 && p.y < u.deck.y) { tau += u.deck.z * (1.0 - fu.b.z) * (u.deck.y - max(p.y, u.deck.x)) / max(s.y, 0.01); }
  bBeam[i] = vec2f(exp(-tau));
}

@compute @workgroup_size(64) fn csSolve(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= gu.run.y) { return; }
  let i = gu.run.x + id.x;
  if (i >= gu.dims.w) { return; }
  let c = nodeOf(i);
  if (((c.x + c.y + c.z) & 1u) != u32(fu.a.y)) { return; }
  let sg = bSig[i];
  if (sg < fu.a.z) { return; }
  let h = gu.gmin.w;
  let oneG = 1.0 - u.bsize.w;
  let sp = sg * oneG;
  let p = gridPoint(i);
  let D = 1.0 / (3.0 * sigDiffuse(sg, p.y) * oneG);
  let sb = sg * (1.0 - fu.b.z);
  var num = sunColAt(p.y) * bBeam[i].x * select((1.0 - exp(-sb * h)) / h, sb, fu.c.w > 0.5);
  var den = 0.0;
  let kb = 1.0 / (h * (h / (2.0 * D) + 2.0));
  for (var k = 0u; k < 6u; k++) {
    let ax = k / 2u;
    let n = faceNormal(k);
    let nc = vec3i(c) + vec3i(n);
    let yn = p.y + n.y * h;
    if (any(nc < vec3i(0)) || any(nc >= vec3i(gu.dims.xyz))) {
      // (past the grid: the deck goes on, no light through its sides; elsewhere open air)
      if (ax != 1u && deckCell(p.y) > 0.0) { continue; }
      num += kb * 4.0 * faceJ(k, yn);
      den += kb;
      continue;
    }
    let j = idxOf(vec3u(nc));
    let sj = bSig[j];
    if (sj >= fu.a.z) {
      let Dj = 1.0 / (3.0 * sigDiffuse(sj, yn) * oneG);
      let kk = 2.0 / (1.0 / D + 1.0 / Dj) / (h * h);
      num += kk * bPhi[j].rgb;
      den += kk;
    } else {
      num += kb * 4.0 * faceJAt(k, j, yn);
      den += kb;
    }
  }
  bPhi[i] = vec4f(mix(bPhi[i].rgb, num / den, fu.a.x), 0.0);
}

@compute @workgroup_size(64) fn csSource(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= gu.run.y) { return; }
  let i = gu.run.x + id.x;
  if (i >= gu.dims.w) { return; }
  let p = gridPoint(i);
  // (the beam at the cell's middle)
  let tc = select(bBeam[i].x * exp(-bSig[i] * (1.0 - fu.b.z) * 0.5 * gu.gmin.w), bBeam[i].y, fu.c.w > 0.5);
  bSrc[i] = vec4f(select(vec3f(0.0), (bPhi[i].rgb + sunColAt(p.y) * tc) / PI4, bSig[i] >= fu.a.z), tc);
}

@compute @workgroup_size(64) fn csGather(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= gu.run.y) { return; }
  let i = gu.run.x + id.x;
  if (i >= gu.dims.w) { return; }
  let p = gridPoint(i);
  let q = (p - u.bmin.xyz) / u.bsize.xyz;
  if (any(q < vec3f(0.0)) || any(q > vec3f(1.0))) { return; }
  if (abs(fieldDist(p)) > gu.lim.x) { return; }
  let h = gu.gmin.w;
  let oneG = 1.0 - u.bsize.w;
  let K = u32(fu.a.w);
  var G = vec3f(0.0);
  var F = vec3f(0.0);
  var J = array<vec3f, 6>();     // the light into each of the six faces about the point, from its hemisphere
  for (var k = 0u; k < K; k++) {
    let d = fibDir(k, K);
    var T = 1.0;
    var L = vec3f(0.0);
    var x = p;
    for (var s = 0; s < 800; s++) {
      if (!inGrid(x)) {
        // past the grid: the deck's light under the horizon, the sky's over it
        if (x.y >= u.deck.x) { L += T * select(sky(d), fu.c.rgb, d.y < 0.0 || x.y < u.deck.y); }
        break;
      }
      var st = fu.b.y;
      let fd = fieldDist(x);
      if (x.y > u.deck.y + h && fd > fu.b.x) {
        st = 0.5 * (fd - fu.b.x) + fu.b.y;
      } else {
        let e = emitAt(x);
        let sp = e.w * oneG;
        if (sp > 0.0) {
          let a = exp(-sp * st);
          L += T * (1.0 - a) * e.rgb / e.w;
          T *= a;
          if (T < 0.003) { break; }
        }
      }
      x += d * st;
    }
    G += L;
    F += luma(L) * d;
    for (var f = 0u; f < 6u; f++) { J[f] += L * max(dot(d, faceNormal(f)), 0.0); }
  }
  G /= f32(K);
  F /= f32(K);
  // the sun's light scattered forward: the similar cloud's beam (T') past what comes through unscattered (T = T' to the
  // power 1 / (1 - g)), from the sun's direction
  let tc = bSrc[i].w;
  // (in a cell of a few domes the beam was dimmed by dense lumps it mostly passed between, unscattered, not by a haze that
  // scatters it all forward: the forward light by how full of cloud the cell is, fu.b.w over 0; the deck is a haze)
  let full = select(min(1.0, (bSig[i] - deckCell(p.y)) / u.sun.w), 1.0, fu.b.w <= 0.0 || deckCell(p.y) > 0.0);
  let fwd = sunColAt(p.y) * (tc - pow(tc, 1.0 / (1.0 - fu.b.z))) / PI4 * full;
  bGat[7u * i] = vec4f(G, 1.0);
  for (var f = 0u; f < 6u; f++) { bGat[7u * i + 1u + f] = vec4f(J[f] * (PI4 / f32(K)), 0.0); }
  G += fwd;
  F += luma(fwd) * u.sun.xyz;
  acc[3u * i] = vec4f(G, 1.0);
  acc[3u * i + 1u] = vec4f(F, luma(G));
  // (the third: the luminance squared as cs's, then for a look at the solve: the cell's extinction, its beam, its source)
  acc[3u * i + 2u] = vec4f(luma(G) * luma(G), bSig[i], tc, luma(bSrc[i].rgb));
}
