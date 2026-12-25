#include "atmo.wgsl"
#include "clip.wgsl"

// The clouds' shape, density and light toward the sun (shaders/cloud.js)
fn sunColorAt(h: f32) -> vec3f {
  let f = clamp(h / SUN_COL_DH, 0.0, SUN_COL_N - 1.01);
  let i = i32(f);
  return mix(u.sunCol[i], u.sunCol[i + 1], f - f32(i));
}

// how lively the air was where the cloud nearest p grew (0..1), in level l (a volume of its own, read only where the skin is built; the far
// levels hold none)
fn liveAt(p: vec3f, l: i32) -> f32 {
  if (l >= 2) { return 0.7; }
  let a = u.lvA[l];
  let uvw = vec3f(p.x * a.x + a.y, p.z * a.x + a.z, p.y * a.w);
  if (l == 0) { return textureSampleLevel(tLive0, sVol, uvw, 0.0).r; }
  return textureSampleLevel(tLive1, sVol, uvw, 0.0).r;
}
// the large shapes at p in level l: the distance to them, how lively, the level
fn shapeAt(p: vec3f, l: i32) -> vec3f { return vec3f(macroAt(p, l), liveAt(p, l), f32(l)); }
// their gradient at p, dm their distance there: one texel along each axis (as the prototype takes it)
fn macroGrad(p: vec3f, l: i32, dm: f32) -> vec3f {
  let a = u.lvA[l];
  var uvw = vec3f(p.x * a.x + a.y, p.z * a.x + a.z, p.y * a.w);
  var n: vec3f;
  var f: vec3f;
  if (l == 0) {
    n = vec3f(textureDimensions(tVol0));
    f = vec3f(textureSampleLevel(tVol0, sVol, uvw + vec3f(1.0 / n.x, 0.0, 0.0), 0.0).r, textureSampleLevel(tVol0, sVol, uvw + vec3f(0.0, 1.0 / n.y, 0.0), 0.0).r,
              textureSampleLevel(tVol0, sVol, uvw + vec3f(0.0, 0.0, 1.0 / n.z), 0.0).r);
  } else if (l == 1) {
    n = vec3f(textureDimensions(tVol1));
    f = vec3f(textureSampleLevel(tVol1, sVol, uvw + vec3f(1.0 / n.x, 0.0, 0.0), 0.0).r, textureSampleLevel(tVol1, sVol, uvw + vec3f(0.0, 1.0 / n.y, 0.0), 0.0).r,
              textureSampleLevel(tVol1, sVol, uvw + vec3f(0.0, 0.0, 1.0 / n.z), 0.0).r);
  } else {
    n = vec3f(textureDimensions(tFar)); uvw = farUVW(p, l);
    f = vec3f(textureSampleLevel(tFar, sVol, uvw + vec3f(1.0 / n.x, 0.0, 0.0), 0.0).r, textureSampleLevel(tFar, sVol, uvw + vec3f(0.0, 1.0 / n.y, 0.0), 0.0).r,
              textureSampleLevel(tFar, sVol, uvw + vec3f(0.0, 0.0, 1.0 / n.z), 0.0).r);
  }
  // (the texture's x and y are the world's x and z, its z the height)
  return ((f - dm) * n * vec3f(a.x, a.x, a.w)).xzy;
}

// where a point (render space) looks up the detail volume: turned in 3D (DETAIL_ROT, constants.js), so
// no surface cuts its 512 m tile along the lattice and repeats
fn detailAt(p: vec3f) -> vec3f { return DETAIL_ROT * p + u.detailOff; }

// The skin: the billows finer than a level's cells hold, packed
// domes in DOME_SIZES sizes 2.3 apart from 440 m (constants.js), each DOME_H of its cell high, drawn in by its mean: they move the surface in as well as
// out; their rows bent (the tile,
// noise-dome.wgsl). Looked up halfway to the nearest point of the large shapes' surface: whole domes
// that round under (on the surface each was a cap on an upright wall the tile's interpolation
// fluted; at the point, slices of 3D noise), turned as the detail volume is (domeAt), their lattice stretched and squeezed by slow fields, so
// that sizes vary from place to place. The smaller sit
// on the crowns of the larger rather than in their creases; on young faces that look up all of
// them whole, elsewhere four fifths. The near level's cells hold a grown cloud's own billows of the first size: there it isn't drawn. Each
// size fades to its mean as its cells shrink to a few pixels (domeFade). The light's march toward the sun sees only the largest (gSizes), and the light that has spread
// in the cloud none, so the domes light themselves (gLumps): their crowns brighter, their creases darker.
const DOME_H = 0.85;
const DOME_MEAN = 0.44;
// the domes of the tile's entry k (domeOff: where the render origin falls in it, and its cell) at a
// turned point rp (m): the highest there, 0 to 1 (the 4 channels: 4 seeds); at the mip level nearest
// the pixel's footprint lod (16 texels a cell: read finer, the reads scattered over the tile and the
// trace cost twice as much; between two levels, a fifth more)
fn domeAt(rp: vec3f, k: i32, lod: f32) -> f32 {
  let o = u.domeOff[k];
  let lv = clamp(log2(max(lod * 832.0 / o.w, 1.0)), 0.0, DOME_MIPS - 1.0);
  return textureSampleLevel(tDome, sRep, (rp / o.w + o.xyz) * (1.0 / DOME_TILE), lv).r * (1.0 / 0.94);
}
// how many sizes of domes cloudSDF draws (the largest): in the
// light's march toward the sun DOME_LITE (the prototype's domeLite), in the sun map none (in a slab baked
// from the middle level their shadows were twice as unlike the near level's)
var<private> gSizes: i32 = i32(DOME_SIZES);
const DOME_LITE = 2;
// how far those the light's march leaves out move the surface out where cloudSDF last drew them (m):
// the distance there in the light's field is so much more
var<private> gSmall: f32 = 0.0;
var<private> gAir: bool = false;
var<private> gSlope: vec3f = vec3f(0.0, 1.0, 0.0);
// The lumps' light: how far the domes stand out of their mean where cloudSDF last drew them, each size
// by its weight there (-0.44 to 0.56 of it), of the sizes the light's march leaves out and of what
// fades of the rest, until a cell is LUMP_PX / 2 pixels (read at the pixel's mip, so it fades as the
// tile's mips average the domes out, never aliasing); the trace gives the deep light so much more of it
// (LG_LUMPS, chunks/lightgrid.wgsl). The light inside a cloud spreads ~100 m, so no march lights a
// dome as a path tracer does: its crown in the light, its crease shaded by the domes around. In the
// prototype's path tracer the generated cloud is cauliflower down to its smallest domes; here without
// this they showed only by their outlines, dough, and faded at a few pixels, so a tower 4 km off was
// smooth lobes (the port's e.2). The sizes the march sees, taken in
// whole, drew balls again (their faces are its own already).
var<private> gLumps: f32 = 0.0;
const LUMP_PX = 3.0;
var<private> gFine: i32 = 6;
// a size of cells c (m) drawn at a pixel's footprint lod (over 52 m): 1 whole, 0 at its mean, fading
// as its cells shrink from 2 DOME_PX pixels to DOME_PX (pixels of a 270-row trace; the prototype's
// surface renderer fades them from about 4 to 2 of these; from 6 to 3, grain in flight was 1.4 times
// this, from 10 to 5 two thirds)
const DOME_PX = 2.0;
// the footprint the detail is drawn at, of a pixel of the trace: finer than one, as the history adds the frames up to the canvas's
const DETAIL_PIX = 0.35;
fn domeFade(c: f32, lod: f32) -> f32 { return 1.0 - smoothstep(c / (104.0 * DOME_PX), c / (52.0 * DOME_PX), lod); }
// the domes' own: DOME_TAIL of their height kept on to DOME_PX / 2 pixels (the far towers keep some
// texture; grain in flight up a fifth on `giant`, as much at half their height)
const DOME_TAIL = 0.35;
fn domeKept(c: f32, lod: f32) -> f32 { return max(domeFade(c, lod), DOME_TAIL * (1.0 - smoothstep(c / (52.0 * DOME_PX), c / (26.0 * DOME_PX), lod))); }
// How far the skin moves the large shapes out at most: the domes still drawn (each 0.6
// of their height over its mean, to DOME_PX / 2 pixels), the first size (all: 1) or without it
fn skinOut(lod: f32, first: i32) -> f32 {
  var s = 0.0;
  for (var i = first; i < i32(DOME_SIZES); i++) { let c = u.domeOff[i].w; s += select(0.0, 0.6 * DOME_H * c, lod < c / (26.0 * DOME_PX) && i < gSizes); }
  return s;
}
// the empty-space skipping's shell: that, and as much again as the stored shapes leave a looser
// bound than a distance (60 m)
fn shellOf(lod: f32) -> f32 { return skinOut(lod, 0) + 60.0; }

// (both where level l hands over to the next: the distance with the next one's share w mixed in, and the wider shell)
fn mixedIn(d: f32, p: vec3f, l: i32, w: f32) -> f32 { if (w <= 0.0) { return d; } return mix(d, macroAt(p, l + 1), w); }
fn shellMixed(l: i32, lod: f32, w: f32) -> f32 { return shellOf(lod) + lvMargin(select(l, l + 1, w > 0.0)); }

// Signed distance (m) to the cloud surface at p (p.y its height): the large shapes (sh: shapeAt's) under the skin (cloudSkin), the
// surface's normal theirs. lod: the pixel's footprint over 52 m (0 = full detail).
// Beyond the skin's reach a bound; deep inside the large shapes (no dome reaches out of there).
fn cloudSDF(p: vec3f, sh: vec3f, lod: f32) -> f32 {
  let l = i32(sh.z);
  let out = skinOut(lod, select(0, 1, l == 0));
  gSmall = 0.0;
  gLumps = 0.0;
  if (sh.x > select(out, 1.5 * out, gAir) || sh.x < -out - 60.0) { return sh.x - select(0.0, out, sh.x > 0.0); }
  if (gAir) { let rem = 1.1 * DOME_H * select(440.0, 191.0, l == 0) + 50.0; if (sh.x > rem) { return sh.x - 0.5 * rem; } }
  let g = macroGrad(p, l, sh.x);
  gSlope = g;
  return cloudSkin(p, sh, lod, g);
}
// the skin on large shapes whose gradient is g (the rest as cloudSDF's)
fn cloudSkin(p: vec3f, sh: vec3f, lod: f32, g: vec3f) -> f32 {
  let d0 = sh.x;
  let rp = DETAIL_ROT * p;
  // the domes, halfway to the nearest point of the surface (turned)
  let n = normalize(g + vec3f(0.0, 1e-7, 0.0));
  let rn = DETAIL_ROT * n;
  let crown = smoothstep(0.5, 0.85, sh.y) * mix(0.5, 1.0, smoothstep(-0.4, 0.3, n.y));
  var prev = 1.0;
  let rs = rp + u.slowOff;
  let slow0 = textureSampleLevel(tDetail, sRep, rs / SLOW_TILES.x + 0.37, 0.0).g;
  let slow1 = textureSampleLevel(tDetail, sRep, rs / SLOW_TILES.y, 0.0).g;
  let pull = 250.0 * (vec3f(textureSampleLevel(tDetail, sRep, rs.zxy / SLOW_TILES.z + 0.61, 0.0).g, slow0, slow1) - 0.46);
  // (some places barer than others: less so farther off, where the level's cells don't hold the cloud's own billows)
  let near = sh.z < 0.5;
  let boil0 = smoothstep(0.40, 0.53, slow0);
  let boil = mix(0.5, 1.0, smoothstep(0.35, 0.55, slow1));
  var kept = array<f32, 5>(mix(0.6, 1.1, boil0), mix(select(0.6, 0.25, near), 1.0, boil0), 0.8 * boil, 0.6 * boil, 0.4 * boil);
  var lift = 0.0;
  var small = 0.0;
  var lumps = 0.0;
  let lit = gSizes == i32(DOME_SIZES);
  for (var i = select(0, 1, near); i < i32(DOME_SIZES); i++) {
    if (i >= gSizes) { break; }
    let c = u.domeOff[i].w;
    // (its share of the lumps' light: the sizes the light's march leaves out, and what fades of the rest, until a cell
    // is LUMP_PX pixels)
    let lw = select(0.0, pow(c / 440.0, 0.55), lit) * (1.0 - smoothstep(c / (52.0 * LUMP_PX), c / (26.0 * LUMP_PX), lod)) * select(1.0, kept[0], i == 0);
    let w = mix(0.8, 1.0, crown) * mix(0.65, 1.0, smoothstep(0.05, 0.75, prev));
    let f = domeKept(c, lod) * kept[i];
    // (a size not drawn stands at its mean)
    if (f <= 0.0) {
      if (lw > 0.0) { lumps += lw * w * (domeAt(rp - rn * (0.5 * d0), i, lod) - DOME_MEAN); }
      continue;
    }
    if (gAir) { let rem = 1.1 * DOME_H * c + 50.0; let e = d0 - lift - 0.5 * rem; if (e > 0.5 * rem) { return e; } }
    let dm = domeAt(rp - rn * (0.5 * (d0 - lift)) + pull, i, lod);
    lumps += lw * w * (dm - DOME_MEAN);
    let li = DOME_H * c * w * f * (dm - DOME_MEAN);
    lift += li;
    small += select(0.0, li, i >= 4);
    prev = mix(1.0, dm, f);
  }
  gLumps = lumps;
  gSmall = small;
  return d0 - lift;
}
// the same where a level hands over to the next, whose share is w: both, mixed (sh: this one's; one call in a loop: two would
// make every shader that asks half again as large)
fn cloudAt(p: vec3f, sh: vec3f, lod: f32, w: f32) -> f32 {
  var s = sh;
  var part = 1.0 - w;
  var d = 0.0;
  var lumps = 0.0;
  var small = 0.0;
  var slope = vec3f(0.0);
  for (var k = 0; k < 2; k++) {
    d += part * cloudSDF(p, s, lod);
    lumps += part * gLumps;
    small += part * gSmall;
    slope += part * gSlope;
    if (k == 1 || w <= 0.0) { break; }
    s = shapeAt(p, i32(sh.z) + 1);
    part = w;
  }
  gLumps = lumps;
  gSmall = small;
  gSlope = slope;
  return d;
}
// the same, looking up the large shapes of level l
fn sceneSDF(p: vec3f, l: i32, lod: f32) -> f32 { return cloudSDF(p, shapeAt(p, l), lod); }

// Density (0..1) from the signed distance: the medium's profile (constants.js), crisp at the
// surface (a step to CLOUD_EDGE0 of the full density) and rising to it CLOUD_EDGE_W m in, where
// dry air no longer reaches: an edge's thin parts and the smallest domes glow through, and a
// backlit rim shines over metres, not a hair. Every depth the light takes (the light march near
// the surface, the skin the trace lights a cloud at) is a depth of full density (profileDepth), so a flat face looks as it would in a uniform
// medium: only shapes the size of the profile change. The trace's outline ramps the step up over
// edgeW (a few metres, or a third of a pixel of the trace), and at a surface the detail noise frays it
// by up to ERODE m (detailW fades it out far away; finer near the camera, nearW). That is only the
// edge: the light doesn't see it, so anything deeper reads as blur, not form (the domes of
// cloudSDF carry the form). Inside a cloud near the camera: variations of density, mist streaming
// past as the bird flies. Near the camera the edge's fray (R, fw: fray) on top: the medium the
// trace's two loops, the probe and the mist puffs all see.
const ERODE = 6.0;
fn profile(x: f32) -> f32 { return CLOUD_EDGE0 + (1.0 - CLOUD_EDGE0) * saturate(x / CLOUD_EDGE_W); }
// the depth of full density as much cloud as lies between the surface and depth x
fn profileDepth(x: f32) -> f32 {
  let a = clamp(x, 0.0, CLOUD_EDGE_W);
  return CLOUD_EDGE0 * max(x, 0.0) + (1.0 - CLOUD_EDGE0) * (a * a / (2.0 * CLOUD_EDGE_W) + max(x - CLOUD_EDGE_W, 0.0));
}
// the mean density along a step whose depth runs over x ± r, of the part inside
fn profileMean(x: f32, r: f32) -> f32 {
  let a = max(x - r, 0.0);
  let b = max(x + r, 0.0);
  if (b - a < 0.5) { return profile(b); }
  return (profileDepth(b) - profileDepth(a)) / (b - a);
}
// The trace's density, in two parts (densityFromSDF's, without the finer noise near the camera): the
// depth x (m, -distance) under the surface the detail noise has frayed, from where the outline's
// ramp rises over edgeW; and that ramp's mean along a stretch of a ray (rampMean): its density is
// then exact wherever the stretch's ends lie, where a sample's own stood for a step longer than the
// ramp.
fn erodedDepth(x: f32, wp: vec3f, detailW: f32, edgeW: f32) -> f32 {
  let amp = ERODE * detailW;
  if (x >= amp + edgeW) { return x; }
  return x - amp * saturate((0.8 - textureSampleLevel(tDetail, sRep, detailAt(wp) * (1.0 / DETAIL_TILE), 0.0).r) / 0.45);
}
// (the ramp saturate(g / w) along a stretch over which the eroded depth runs from g0 to g1)
fn rampInt(g: f32, w: f32) -> f32 { let a = clamp(g, 0.0, w); return a * a / (2.0 * w) + max(g - w, 0.0); }
fn rampMean(g0: f32, g1: f32, w: f32) -> f32 {
  let dg = g1 - g0;
  if (abs(dg) < 0.01) { return saturate(g0 / w); }
  return (rampInt(g1, w) - rampInt(g0, w)) / dg;
}
fn densityFromSDF(d: f32, wp: vec3f, detailW: f32, edgeW: f32, nearW: f32, R: f32, fw: f32) -> f32 {
  return densityUnfrayed(d, wp, detailW, edgeW, nearW) * fray(wp, -d, R, fw);
}
fn densityUnfrayed(d: f32, wp: vec3f, detailW: f32, edgeW: f32, nearW: f32) -> f32 {
  let x = -d;
  if (x <= 0.0) { return 0.0; }
  let amp = ERODE * detailW;
  if (x < amp + edgeW) {
    let q = detailAt(wp);
    let dn = textureSampleLevel(tDetail, sRep, q * (1.0 / DETAIL_TILE), 0.0);
    var e = saturate((0.8 - dn.r) / 0.45);
    if (nearW > 0.01) {
      let dn2 = textureSampleLevel(tDetail, sRep, q * (4.0 / DETAIL_TILE) + dn.g * 0.35, 0.0);
      e = mix(e, e * 0.6 + saturate((0.8 - dn2.r) / 0.45) * 0.4, nearW);
    }
    return saturate((x - amp * e) / edgeW) * profile(x);
  }
  var dens = saturate(x / edgeW) * profile(x);
  if (nearW > 0.01) {
    let dn = textureSampleLevel(tDetail, sRep, detailAt(wp) * (2.0 / DETAIL_TILE), 0.0);
    dens *= mix(1.0, 0.25 + 1.1 * dn.r * dn.r + 0.3 * dn.g, nearW);
  }
  return dens;
}

// The edge's fray: how dense a cloud's edge at depth x (m) is at p, against the medium's own density
// there, where dry air mixes in: wisps of the detail volume's Worley noise (16–64 m and 4–16 m
// cells: its median 0.475, quartiles 0.415 and 0.537), cut by a threshold that leaves 60% of the
// surface holes and none R m in (the edge's reach), the wisps between the holes as much denser as
// keeps the medium's mean (frayMean: the share left, over the noise). So an edge is as thick from
// afar as up close, where the fray fades out (w: how much of it resolves, the trace's FRAY_NEAR),
// and as the light's reference has it (tools/light/; holes alone made every edge thinner, lit
// more samples, and cost the trace a tenth more).
// The fray shows (holes and wisps around the medium's own density, metres to
// 100 m deep) near the camera, fading out over this range (m), where its cells shrink to a few of
// the trace's pixels and its mean is the medium's. Through the edge's frayed part steps of at most
// 4 m + 0.008 t (finer cost the trace half again for a little less grain; without them, the grain
// at near edges as before or worse).
const FRAY_NEAR = vec2f(1200.0, 2500.0);
fn frayThr(x: f32, R: f32) -> f32 { return mix(0.2, 0.5, 1.0 - saturate(x / R)); }
fn frayMean(x: f32, R: f32) -> f32 { return 1.0 - smoothstep(0.3, 0.66, frayThr(x, R)); }
fn fray(p: vec3f, x: f32, R: f32, w: f32) -> f32 {
  if (x >= R || w <= 0.0) { return 1.0; }
  let m = frayMean(x, R);
  let q = detailAt(p);
  let n = 0.7 * textureSampleLevel(tDetail, sRep, q * (2.0 / DETAIL_TILE) + 0.21, 0.0).r + 0.3 * textureSampleLevel(tDetail, sRep, q * (8.0 / DETAIL_TILE) + 0.63, 0.0).r;
  let thr = frayThr(x, R);
  return mix(1.0, smoothstep(thr - 0.06, thr + 0.06, n) / m, w);
}
// The edge's reach (m): metres on a growing head, up to 100 m on an old flank, by the billows'
// liveliness (live: the sea is all lively) and a slow field (the detail volume's Perlin noise at
// 512 m and finer: its median 0.46, quartiles 0.42 and 0.51), so no two flanks of a cloud are alike
const REACH = vec2f(6.0, 100.0);
fn edgeReach(p: vec3f, live: f32) -> f32 {
  let n = textureSampleLevel(tDetail, sRep, detailAt(p) / REACH_TILE + 0.5, 0.0).g;
  return mix(REACH.y, REACH.x, saturate(0.5 * live + 7.0 * (n - 0.46)));
}

// optical depth toward the sun from the shadow volume, past the light march's reach: through the
// cloud the point is in, and through the clouds beyond (no shadows outside its window)
fn tsvTau(wp: vec3f, h: f32) -> vec2f {
  let v = u.tsvV;
  let w = min(min(wp.x - v.x, v.z - wp.x), min(wp.z - v.y, v.w - wp.z));
  if (w <= 0.0) { return vec2f(0.0); }
  return textureSampleLevel(tTsv, sVol, vec3f(wp.x * u.tsvA.x + u.tsvA.y, wp.z * u.tsvA.x + u.tsvA.z, h * u.tsvA.w), 0.0).rg * saturate(w / 8000.0);
}
// The sun map (render/sunmap.js): the optical depth toward the sun of the clouds past the one a
// point is in (render-space xz, height h), from texels laid along the sun's rays (the fine level's
// 64 m across, 32 m in height, 320 m along; the coarse level's four times as large each way), and
// how far to trust it: fading out over its window's last 1.5 km (the coarse level's last 6 km).
// in: how surely the point is inside the cloud it is seen from: then a texel farther toward the sun,
// as the one behind it may lie past that cloud's shaded side, in its shadow. The texture's
// coordinates there, in a level whose lookup is A, B (smA, smB):
fn smUVW(A: vec4f, B: vec4f, xz: vec2f, h: f32, in: f32) -> vec3f {
  let hs = normalize(u.sunDir.xz);
  let w = dot(xz, hs);
  let a = dot(xz, vec2f(-hs.y, hs.x));
  return vec3f(w * A.x + A.y + in / SM_NW, a * A.z + A.w, (h - w * B.z) * B.x + B.y);
}
fn smWeight(V: vec4f, xz: vec2f, fade: f32) -> f32 {
  let hs = normalize(u.sunDir.xz);
  let w = dot(xz, hs);
  let a = dot(xz, vec2f(-hs.y, hs.x));
  return saturate(min(min(w - V.x, V.y - w), min(a - V.z, V.w - a)) / fade);
}
// the fine level: four taps half a texel apart across the rays (a shadow's edge is sharper than a
// texel, and between texels it came out a staircase, in blocks tens of pixels wide near the camera):
// the penumbra a cloud ~3 km off casts. Twice: from the light that gets through, interpolated (x:
// between a texel in shadow and one in the light the light rises evenly, as in a penumbra), and
// from its SM_ROOTth root (y), for the soft shadow of the clouds near by (lightPath's other): that
// one fades with the optical depth far slower than the light does (the deep light,
// chunks/lightgrid.wgsl), so from the interpolated light it was back a tenth of the way from the dark texel,
// its edge the dark texels' outline: seen along the sun's rays, where a texel lies end-on, a
// sunlit box on a cloud in shadow. By the root it rises evenly to the eye.
fn sunMapAt(xz: vec2f, h: f32, in: f32) -> vec2f {
  let uvw = smUVW(u.smA, u.smB, xz, h, in);
  let o = 1.7 * vec2f(0.5 / SM_NA, u.smB.w);
  let t = textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, -o.x, -o.y), 0.0).rg + textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, o.x, -o.y), 0.0).rg
        + textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, -o.x, o.y), 0.0).rg + textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, o.x, o.y), 0.0).rg;
  return vec2f(-log(max(0.25 * t.x, 1e-6)), -SM_ROOT * log(max(0.25 * t.y, exp(-14.0 / SM_ROOT))));
}
fn sunMapW(xz: vec2f) -> f32 { return smWeight(u.smV, xz, 1500.0); }
// the coarse level: one tap (four cost the trace 8-11%), of the root: by the light itself the far shadows' edges were its texels' outlines,
// blocks 40 pixels wide on a 4K screen
fn sunMapCAt(xz: vec2f, h: f32, in: f32) -> f32 {
  return -SM_ROOT * log(max(textureSampleLevel(tSunMapC, sRep, smUVW(u.smCA, u.smCB, xz, h, in), 0.0).g, exp(-14.0 / SM_ROOT)));
}
fn sunMapCW(xz: vec2f) -> f32 { return smWeight(u.smCV, xz, 6000.0); }

// The phase function's g as the clouds are lit (chunks/lightgrid.wgsl): the sun's first scattering, and the
// similar cloud the grid's solve takes (extinction times 1 - g): the prototype's tracer's, Disney's cloud's
const LIGHT_G = 0.877;
// the extinction the grid takes the cloud at (1/m): the prototype's tracer's, whose frames are the look aimed at; at the
// trace's own SIGMA (the tracer's sea's) the tower at `tower` came out 0.76 to 0.84 of the tracer's light, at this 0.84 to
// 1.01 (the sea at either about the tracer's)
const LG_SIGMA = 0.15;
// what a level of the light grid misses within its cells goes by the light let by in the similar cloud to this power
const LG_MISS_K = 0.6;

// The light's path toward the sun from a point (a short march with growing steps, each sampled at
// its middle), from the distance field: the optical depth through the cloud the point is in (own)
// and through the clouds it meets after leaving it (other: their shadow). Each by a smooth weight,
// never a choice: how surely the path is still in its own cloud (inside) falls from step to step as
// each step's length inside does. Other clouds past the first three
// steps (~90 m) come from the sun map's fine level where it reaches (looked up as surely inside its own
// cloud as the same path through the large shapes alone is, moved to pass through the point at its
// depth under the skin and fading back to them over ~250 m: by the skin's, a dome's crown and its crease
// read texels apart): sampled at a few points, a heap
// or a billow hundreds of metres off cast its shadow as a copy of itself where a point hit it, not
// as the streak it casts at a low sun; farM: those past the march (~1.4 km), from either level, and
// mw: how far the levels reach there (the shadow volume takes the rest: beyond). dView: the point's own
// distance (in the field the march sees, gSizes); l, live: clipmap level and liveliness at
// the start; R, fw: the edge's reach and how much of its fray resolves (the first two steps' density
// reads it: a thin edge's holes let the sun in).
// face: how squarely the large shapes there face the sun, over ~1 km (-1..1).
struct LightPath { own: f32, other: f32, farM: f32, mw: f32, face: f32 }
// (one step's length inside, by the distance d at its middle and its slope g: where the distance,
// running on at that slope, crosses zero, blurred over 3 m)
fn stepIn(d: f32, g: f32, ds: f32) -> f32 { return saturate(0.5 - d / max(abs(g) * ds, 3.0)); }
fn lightPath(p0: vec3f, dView: f32, l: i32, live: f32, lod0: f32, R: f32, fw: f32) -> LightPath {
  // (each level of the sun map weighed where the march looks it up last, ~1.4 km toward the sun,
  // too: the fine one, and the coarse one where the fine one fades)
  let pM = p0.xz + u.sunDir.xz * LIGHT_NEAR;
  let mwF = min(sunMapW(p0.xz), sunMapW(pM));
  let mwC = (1.0 - mwF) * sunMapCW(pM);
  var lp = LightPath(0.0, 0.0, 0.0, mwF + mwC, 0.0);
  gSizes = DOME_LITE;
  let mo = 1.0 - mwF;
  var s = 0.0;
  var ds = 10.0;
  var dPrev = dView;
  var sPrev = 0.0;
  var inside = 1.0;
  // the large shapes' path: the distance before, how surely still inside, how surely out after three steps, the lift
  // that moves them
  var dPrevL = 0.0;
  var insideL = 1.0;
  var nearL = 0.0;
  var dm0 = 0.0;
  var lift = 0.0;
  for (var i = 0; i < 6; i++) {
    // (at the middle of each step, the same for every pixel: a jittered point flips between inside
    // and outside a bulge beside the path from pixel to pixel, a screen-door the history can't
    // calm in motion)
    let sm = s + ds * 0.5;
    let p = p0 + u.sunDir * sm;
    // the first steps keep the detail of the view sample, of the skin the largest domes (gSizes):
    // bulges down to tens of metres shade themselves (all with the start's liveliness:
    // each step's own cost the trace 10-13%)
    let lm = levelIn(p.xz, l);
    let dm = macroAt(p, lm);
    gSizes = select(DOME_LITE, 4, i < 2);
    if (i == 0) { lift = macroAt(p0, l) - dView; dm0 = dm; }
    var d = dm - lift * exp(-sm / 250.0); if (i < gFine) { d = cloudSDF(p, vec3f(dm, live, f32(lm)), lod0 + f32(max(i - 2, 0)) * 0.6); }
    // the step's length inside (a grazed top is inside for a whole long step though its middle is
    // metres deep; the air just above it is outside)
    let g = (d - dPrev) / (sm - sPrev);
    let f = stepIn(d, g, ds);
    var sig = SIGMA * profileMean(-d, 0.5 * max(abs(g) * ds, 3.0));
    if (i < 2) { sig *= fray(p, -d, R, fw); }
    lp.own += f * inside * ds * sig;
    let ko = select(1.0, mo, i >= 3);
    lp.other += f * (1.0 - inside) * ds * sig * ko;
    inside = min(inside, f);
    // the large shapes, moved to pass through the point
    if (i == 5) { lp.face = clamp((dm - dm0) / (sm - 5.0), -1.0, 1.0); }
    let dL = dm - lift * exp(-sm / 250.0);
    if (i == 0) { dPrevL = dL; }
    let gL = (dL - dPrevL) / (sm - sPrev);
    let fL = stepIn(dL, gL, ds);
    insideL = min(insideL, fL);
    if (i == 2) { nearL = 1.0 - insideL; }
    dPrevL = dL;
    dPrev = d;
    sPrev = sm;
    s += ds;
    ds *= 2.4;
  }
  // (how surely the large shapes' path is still in its cloud after the short steps: the sun map's lookups)
  let inside6 = insideL;
  // then on, through the large shapes alone, in three long steps out to LIGHT_REACH, until it comes
  // out (a tower's far side shades its backlit face in metres, not in the shadow volume's 768 m
  // texels; the shadows of clouds beyond are the sun map's)
  ds = 1200.0;
  for (var i = 0; i < 3; i++) {
    let sm = s + ds * 0.5;
    let p = p0 + u.sunDir * sm;
    let d = macroAt(p, levelIn(p.xz, l));
    let f = saturate((120.0 - d) / 380.0);
    lp.own += f * inside * ds * SIGMA;
    lp.other += f * (1.0 - inside) * ds * SIGMA * mo;
    inside = min(inside, f);
    if (f < 0.05) { break; }
    s += ds;
    ds *= 1.33;
  }
  // the sun map: the clouds past ~90 m and past ~1.4 km (each without the one its point is in:
  // still in this cloud there, without this one; those between, the soft shadow, by the root of
  // the light at both: sunMapAt); where its fine level fades, those past ~1.4 km
  // from the coarse one (its texels 1.3 km long: within them, a point on a tower's side lit at a
  // grazing angle took the body of the tower beside it toward the sun for its own cloud, and lost
  // its shadow; the march's own steps see it)
  let hM = p0.y + u.sunDir.y * LIGHT_NEAR;
  if (mwF > 0.0) {
    let o1 = sunMapAt(p0.xz + u.sunDir.xz * 91.6, p0.y + u.sunDir.y * 91.6, 1.0 - nearL).y;
    let fm = sunMapAt(pM, hM, inside6);
    lp.farM = fm.y;
    lp.other += max(o1 - fm.y, 0.0) * mwF;
  }
  if (mwC > 0.0) { lp.farM = (mwF * lp.farM + mwC * sunMapCAt(pM, hM, inside6)) / lp.mw; }
  gSizes = i32(DOME_SIZES);
  return lp;
}
// the optical depth toward the sun, all of it: the march's, past its reach the rest of the cloud (far.x) and the clouds
// beyond (the sun map's, past its levels' windows far.y). far: the shadow volume's (tsvTau)
fn sunTau(lp: LightPath, far: vec2f) -> f32 { return lp.own + lp.other + far.x + mix(far.y, lp.farM, lp.mw); }
// ... as the deep light takes it (chunks/lightgrid.wgsl; l: the point's clipmap level). On the far levels' clouds
// their own part goes by how the point faces the sun (a flat top half as lit as a wall square to it): the march through cells
// that large drew their edges, crusts on every billow
fn deepTau(tau: f32, lp: LightPath, far: vec2f, l: i32) -> f32 {
  if (l < 2) { return tau; }
  return mix(far.y, lp.farM, lp.mw) - log(max(smoothstep(-0.25, 0.5, lp.face), 0.01)) * SIGMA / (LG_SIGMA * LG_MISS_K * (1.0 - LIGHT_G));
}
// ... what the march alone sees
fn lightTau(p: vec3f, dView: f32, l: i32, live: f32, lod0: f32) -> f32 {
  let lp = lightPath(p, dView, l, live, lod0, 40.0, 0.0);
  return lp.own + lp.other;
}
