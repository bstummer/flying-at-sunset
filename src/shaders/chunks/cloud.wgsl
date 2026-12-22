#include "atmo.wgsl"
#include "clip.wgsl"
#include "billows.wgsl"

// The clouds' shape, density and light toward the sun (shaders/cloud.js)
fn sunColorAt(h: f32) -> vec3f {
  let f = clamp(h / SUN_COL_DH, 0.0, SUN_COL_N - 1.01);
  let i = i32(f);
  return mix(u.sunCol[i], u.sunCol[i + 1], f - f32(i));
}

// the billows on the large shapes nearest p in level l: how big (m), how lively (0..1); and the level
// (cloudSkin draws the large billows only in the 2 km level, whose cells can't hold them: the finer
// have them baked in, chunks/billows.wgsl). A volume of its own, read only where the billows are built
// (the empty-space skipping reads the distance)
fn billowAt(p: vec3f, l: i32) -> vec3f {
  let a = u.lvA[l];
  let uvw = vec3f(p.x * a.x + a.y, p.z * a.x + a.z, p.y * a.w);
  if (l == 0) { return vec3f(textureSampleLevel(tBs0, sVol, uvw, 0.0).rg, 0.0); }
  if (l == 1) { return vec3f(textureSampleLevel(tBs1, sVol, uvw, 0.0).rg, 1.0); }
  if (!inLv(p.xz, 2)) { return vec3f(SEA_BS, 1.0, 2.0); }
  return vec3f(textureSampleLevel(tBs2, sVol, uvw, 0.0).rg, 2.0);
}
// the large shapes in level l: the distance to them, and their billows
fn shapeAt(p: vec3f, l: i32) -> vec4f { return vec4f(macroAt(p, l), billowAt(p, l)); }
// their gradient at p, dm their distance there: one texel along each axis (as the prototype takes it)
fn macroGrad(p: vec3f, l: i32, dm: f32) -> vec3f {
  let a = u.lvA[l];
  let uvw = vec3f(p.x * a.x + a.y, p.z * a.x + a.z, p.y * a.w);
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
    n = vec3f(textureDimensions(tVol2));
    f = vec3f(textureSampleLevel(tVol2, sVol, uvw + vec3f(1.0 / n.x, 0.0, 0.0), 0.0).r, textureSampleLevel(tVol2, sVol, uvw + vec3f(0.0, 1.0 / n.y, 0.0), 0.0).r,
              textureSampleLevel(tVol2, sVol, uvw + vec3f(0.0, 0.0, 1.0 / n.z), 0.0).r);
  }
  // (the texture's x and y are the world's x and z, its z the height)
  return ((f - dm) * n * vec3f(a.x, a.x, a.w)).xzy;
}

// where a point (render space) looks up the detail volume: turned in 3D (DETAIL_ROT, constants.js), so
// no surface cuts its 512 m tile along the lattice and repeats
fn detailAt(p: vec3f) -> vec3f { return DETAIL_ROT * p + u.detailOff; }

// The skin: the prototype's surface renderer's (prototype/page/surface.js's SKIN; the renderer every
// round of its shapes was judged in, a crisp body in an approximate light as this one is: its path
// tracer's domes, twice as high, came out here a pile of balls, each with its own terminator, until
// the light stopped giving each one: lightPath, the diffusion through the large shapes). Packed
// domes in DOME_SIZES sizes 2.3 apart from 440 m (constants.js), each DOME_H of its cell high on the
// towers and DOME_H_SEA on the sea (domeH), drawn in by its mean: they move the surface in as well as
// out; their rows bent (the tile,
// noise-dome.wgsl). Looked up halfway to the nearest point of the large shapes' surface: whole domes
// that round under (on the surface each was a cap on an upright wall the tile's interpolation
// fluted; at the point, slices of 3D noise), turned as the detail volume is (domeAt). The smaller sit
// on the crowns of the larger, out of their creases (DOME_ON); on young faces that look up all of
// them, elsewhere the largest DOME_KEPT sizes DOME_OFF_CROWN of their height, each size below
// DOME_STEP of the one above. Under them the fine billows (alligator noise, 28 and 14 m high). Each
// size fades to its mean as its cells shrink to a few pixels (domeFade; the prototype's renderers
// averaged many samples a pixel), the largest also where the nearest bubble's billows are small
// (sh.y). Low between the domes less of the sky's light (gRelief); the light's march toward the
// sun sees only the largest (gSizes), and the sun's light comes through the large shapes (lightPath),
// so the domes light themselves (gLumps): their crowns brighter, their creases darker.
// (the tracer's height on the towers: under the light through the large shapes a heap of billows,
// where 0.45 was smooth lobes; on the sea it was foam, so there the surface renderer's)
const DOME_H = 0.85;
const DOME_H_SEA = 0.45;
// the domes' height at hs m over the sea's surface (with its heaps: C.x): the sea's up to 200 m, the
// towers' from 900 m
fn domeH(hs: f32) -> f32 { return mix(DOME_H_SEA, DOME_H, smoothstep(200.0, 900.0, hs)); }
const DOME_MEAN = 0.44;
const DOME_ON = 0.6;
const DOME_STEP = 0.4;
const DOME_OFF_CROWN = 0.85;
const DOME_KEPT = 2.0;
const FINE_MEAN = 0.38;
// the domes of the tile's entry k (domeOff: where the render origin falls in it, and its cell) at a
// turned point rp (m): the highest there, 0 to 1 (the 4 channels: 4 seeds); at the mip level nearest
// the pixel's footprint lod (16 texels a cell: read finer, the reads scattered over the tile and the
// trace cost twice as much; between two levels, a fifth more)
fn domeAt(rp: vec3f, k: i32, lod: f32) -> f32 {
  let o = u.domeOff[k];
  let lv = clamp(log2(max(lod * 832.0 / o.w, 1.0)), 0.0, DOME_MIPS - 1.0);
  return textureSampleLevel(tDome, sRep, (rp / o.w + o.xyz) * 0.125, lv)[k % 4] * (1.0 / 0.94);
}
// how high the domes rise where cloudSDF last drew them (m, all sizes; 1e4 where it drew none): low
// between them the sky's light is less (the prototype's domeShade: 0.2 less at nothing, all of it at 90 m)
var<private> gRelief: f32 = 1e4;
const DOME_SHADE = 0.2;
// how many sizes of domes cloudSDF draws (the largest), and with all of them the fine billows: in the
// light's march toward the sun DOME_LITE (the prototype's domeLite; there they set which way a face
// turns, to the sun and to the sky, and the shadows of clouds near by: the sun's own light comes through
// the large shapes, lightPath), in the sun map none (in a slab baked from the middle level their shadows
// were twice as unlike the near level's)
var<private> gSizes: i32 = i32(DOME_SIZES);
const DOME_LITE = 2;
// how far those the light's march leaves out move the surface out where cloudSDF last drew them (m):
// the distance there in the light's field is so much more
var<private> gSmall: f32 = 0.0;
// The lumps' light: how far the domes stand out of their mean where cloudSDF last drew them, each size
// by its weight there (-0.44 to 0.56 of it), of the sizes the light's march leaves out and of what
// fades of the rest, until a cell is LUMP_PX / 2 pixels (read at the pixel's mip, so it fades as the
// tile's mips average the domes out, never aliasing); the trace lights a face's first metres
// 1 + LUMP_LIGHT of that (trace.wgsl). The light inside a cloud spreads ~100 m, so no march lights a
// dome as a path tracer does: its crown in the light, its crease shaded by the domes around. In the
// prototype's path tracer the generated cloud is cauliflower down to its smallest domes; here, with
// the light through the large shapes, they showed only by their outlines, dough, and faded at a few
// pixels, so a tower 4 km off was smooth lobes (the port's e.2). The sizes the march sees, taken in
// whole, drew balls again (their faces are its own already).
var<private> gLumps: f32 = 0.0;
const LUMP_PX = 3.0;
const LUMP_LIGHT = 1.0;
// a size of cells c (m) drawn at a pixel's footprint lod (over 52 m): 1 whole, 0 at its mean, fading
// as its cells shrink from 2 DOME_PX pixels to DOME_PX (pixels of a 270-row trace; the prototype's
// surface renderer fades them from about 4 to 2 of these; from 6 to 3, grain in flight was 1.4 times
// this, from 10 to 5 two thirds)
const DOME_PX = 4.0;
fn domeFade(c: f32, lod: f32) -> f32 { return 1.0 - smoothstep(c / (104.0 * DOME_PX), c / (52.0 * DOME_PX), lod); }
// the domes' own: DOME_TAIL of their height kept on to DOME_PX / 2 pixels (the far towers keep some
// texture; grain in flight up a fifth on `giant`, as much at half their height)
const DOME_TAIL = 0.35;
fn domeKept(c: f32, lod: f32) -> f32 { return max(domeFade(c, lod), DOME_TAIL * (1.0 - smoothstep(c / (52.0 * DOME_PX), c / (26.0 * DOME_PX), lod))); }
// How far the skin moves level l's large shapes out at most (a: C.y): the domes still drawn (each 0.6
// of the towers' height over its mean, to DOME_PX / 2 pixels), the fine billows (at most 1.08 and 1.27 of
// their height over theirs), in the 2 km level the large billows (farBillows)
fn skinOut(a: f32, l: i32, lod: f32) -> f32 {
  var s = select(0.0, 260.0 * a, l == 2);
  if (gSizes == i32(DOME_SIZES)) { s += select(0.0, 30.0, lod < 225.0 / (52.0 * DOME_PX)) + select(0.0, 36.0, lod < 90.0 / (52.0 * DOME_PX)) + select(0.0, 18.0, lod < 33.0 / (52.0 * DOME_PX)); }
  for (var i = 0; i < i32(DOME_SIZES); i++) { let c = u.domeOff[i].w; s += select(0.0, 0.6 * DOME_H * c, lod < c / (26.0 * DOME_PX) && i < gSizes); }
  return s;
}
// the empty-space skipping's shell: that, and as much again as the stored shapes leave a looser
// bound than a distance (the baked billows' field: 60 m; the 2 km level's billows from the tile, 40)
fn shellOf(a: f32, l: i32, lod: f32) -> f32 { return skinOut(a, l, lod) + select(60.0, 40.0, l == 2); }

// The large billows where the level can't hold them (the 2 km level): the bake's two passes
// (chunks/billows.wgsl) on the large shapes at d0 (gradient g; rp the point turned), their noise from
// the dome tile (the entries after the domes'), mapped to the alligator noise's spread and mean (0.275:
// the surface lies where the finer levels' does at the handover), fading to that mean
fn farBillows(d0: f32, g: vec3f, rp: vec3f, sh: vec4f, C: vec4f, lod: f32) -> f32 {
  let s = C.y / 1.45;
  let rg = (DETAIL_ROT * g) / max(dot(g, g), 0.05);
  var d = d0;
  let a1 = billowH(sh.z, s, sh.y, BILLOWS1);
  let N1 = mix(0.94 * pow(domeAt(rp - rg * (d * BILLOWS1.toSurface), i32(DOME_SIZES), lod), 1.8), 0.275, 1.0 - domeFade(BILLOW_SIZE1, lod));
  if (a1 > 0.0) { d = billowBy(d, g, a1, N1, 0.0, BILLOWS1); }
  let a2 = billowH(sh.z, s, sh.y, BILLOWS2);
  if (a2 > 0.0) {
    let N2 = mix(0.94 * pow(domeAt(rp - rg * (d * BILLOWS2.toSurface), i32(DOME_SIZES) + 1, lod), 1.8), 0.275, 1.0 - domeFade(BILLOW_SIZE2, lod));
    // (on the first pass's peaks: its noise, unrounded)
    d = billowBy(d, g, a2, N2, N1 + 0.08, BILLOWS2);
  }
  return d;
}

// Signed distance (m) to the cloud surface at wp (h its height): the large shapes (sh.x, from a
// clipmap; sh.yz their billows' size and liveliness, sh.w the level) under the skin (cloudSkin), the
// surface's normal theirs. C: column data. lod: the pixel's footprint over 52 m (0 = full detail).
// Beyond the skin's reach a bound; deep inside the large shapes (no dome reaches out of there).
fn cloudSDF(wp: vec3f, h: f32, sh: vec4f, C: vec4f, lod: f32) -> f32 {
  let l = i32(sh.w);
  let out = skinOut(C.y, l, lod);
  gRelief = 1e4;
  gSmall = 0.0;
  gLumps = 0.0;
  if (sh.x > out || sh.x < -out - 60.0) { return sh.x - select(0.0, out, sh.x > 0.0); }
  let p = vec3f(wp.x, h, wp.z);
  return cloudSkin(p, sh, C, lod, macroGrad(p, l, sh.x));
}
// the skin on large shapes whose gradient is g (the rest as cloudSDF's)
fn cloudSkin(p: vec3f, sh: vec4f, C: vec4f, lod: f32, g: vec3f) -> f32 {
  var d = sh.x;
  let rp = DETAIL_ROT * p;
  if (sh.w > 1.5) { d = farBillows(d, g, rp, sh, C, lod); }
  // the domes, halfway to the nearest point of the surface (turned)
  let n = normalize(g + vec3f(0.0, 1e-7, 0.0));
  let rs = rp - (DETAIL_ROT * n) * (0.5 * d);
  let crown = smoothstep(0.5, 0.85, sh.z) * mix(0.5, 1.0, smoothstep(-0.4, 0.3, n.y));
  var prev = 1.0;
  var lift = 0.0;
  var relief = 0.0;
  var small = 0.0;
  let dH = domeH(p.y - C.x);
  var lumps = 0.0;
  let lit = gSizes == i32(DOME_SIZES);
  for (var i = 0; i < i32(DOME_SIZES); i++) {
    let c = u.domeOff[i].w;
    let fade = domeKept(c, lod);
    if (i >= gSizes) { relief += dH * DOME_MEAN * c; continue; }
    // (its share of the lumps' light: the sizes the light's march leaves out, and what fades of the rest, until a cell
    // is LUMP_PX pixels)
    var lw = select(0.0, select(1.0 - fade, 1.0, i >= DOME_LITE), lit) * (1.0 - smoothstep(c / (52.0 * LUMP_PX), c / (26.0 * LUMP_PX), lod));
    if (i == 0) { lw *= smoothstep(145.0, 340.0, sh.y); }
    let face = mix(DOME_OFF_CROWN * pow(DOME_STEP, max(f32(i) - DOME_KEPT + 1.0, 0.0)), 1.0, crown);
    let w = face * mix(1.0 - DOME_ON, 1.0, smoothstep(0.0, 0.4, prev));
    let f = select(fade, fade * smoothstep(145.0, 340.0, sh.y), i == 0);
    // (a size not drawn stands at its mean)
    if (f <= 0.0) {
      relief += dH * DOME_MEAN * c;
      if (lw > 0.0) { lumps += lw * w * (domeAt(rs, i, lod) - DOME_MEAN); }
      continue;
    }
    let dm = domeAt(rs, i, lod);
    lumps += lw * w * (dm - DOME_MEAN);
    let li = dH * c * w * f * (dm - DOME_MEAN);
    lift += li;
    small += select(0.0, li, i >= DOME_LITE);
    relief += dH * c * w * mix(DOME_MEAN, dm, f);
    prev = mix(1.0, dm, f);
  }
  d -= lift;
  gRelief = relief;
  gLumps = lumps;
  // the fine billows (the prototype's): the detail volume's alligator noise (b, a) about the halfway
  // point, 28 m high on cells of 225 and of 90 m, 14 m on 33 m, a third of that off the crowns, each
  // fading as the domes do
  let f1 = domeFade(225.0, lod);
  if (f1 > 0.0 && gSizes == i32(DOME_SIZES)) {
    let q = rs + u.detailOff;
    let nf = textureSampleLevel(tDetail, sRep, q * (1.0 / 900.0), 0.0);
    var fine = 28.0 * (f1 * (2.0 * nf.b - FINE_MEAN) + domeFade(90.0, lod) * (2.0 * nf.a - FINE_MEAN));
    let f3 = domeFade(33.0, lod);
    if (f3 > 0.0) { fine += 14.0 * f3 * (2.0 * textureSampleLevel(tDetail, sRep, q.zxy * (1.0 / 330.0) + vec3f(0.3, 0.1, 0.7), 0.0).a - FINE_MEAN); }
    let fw = mix(0.3, 1.0, crown) * fine;
    d -= fw;
    small += fw;
  }
  gSmall = small;
  return d;
}
// the same, looking up the large shapes and column data of level l
fn sceneSDF(wp: vec3f, h: f32, l: i32, lod: f32) -> f32 {
  return cloudSDF(wp, h, shapeAt(vec3f(wp.x, h, wp.z), l), colAt(wp.xz, l), lod);
}

// Density (0..1) from the signed distance: the medium's profile (constants.js), crisp at the
// surface (a step to CLOUD_EDGE0 of the full density) and rising to it CLOUD_EDGE_W m in, where
// dry air no longer reaches: an edge's thin parts and the smallest domes glow through, and a
// backlit rim shines over metres, not a hair. Every depth the light takes (the light march near
// the surface, the diffusion's leak, the powder, the sky light's falloff, the smallest billows'
// faces) is a depth of full density (profileDepth), so a flat face looks as it would in a uniform
// medium: only shapes the size of the profile change. The trace's outline ramps the step up over
// edgeW (a few metres, or about a pixel of the trace), and at a surface the detail noise frays it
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
  let n = textureSampleLevel(tDetail, sRep, detailAt(p) * (0.25 / DETAIL_TILE) + 0.5, 0.0).g;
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
// one fades with the optical depth far slower than the light does (sunScatter's octaves, the
// diffusion), so from the interpolated light it was back a tenth of the way from the dark texel,
// its edge the dark texels' outline: seen along the sun's rays, where a texel lies end-on, a
// sunlit box on a cloud in shadow. By the root it rises evenly to the eye.
fn sunMapAt(xz: vec2f, h: f32, in: f32) -> vec2f {
  let uvw = smUVW(u.smA, u.smB, xz, h, in);
  let o = vec2f(0.5 / SM_NA, u.smB.w);
  let t = textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, -o.x, -o.y), 0.0).rg + textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, o.x, -o.y), 0.0).rg
        + textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, -o.x, o.y), 0.0).rg + textureSampleLevel(tSunMap, sRep, uvw + vec3f(0.0, o.x, o.y), 0.0).rg;
  return vec2f(-log(max(0.25 * t.x, 1e-6)), -SM_ROOT * log(max(0.25 * t.y, exp(-14.0 / SM_ROOT))));
}
fn sunMapW(xz: vec2f) -> f32 { return smWeight(u.smV, xz, 1500.0); }
// the coarse level: one tap (where it is looked up, past the fine one, its texels are a few pixels
// wide; four cost the trace 8-11%)
fn sunMapCAt(xz: vec2f, h: f32, in: f32) -> f32 {
  return -log(max(textureSampleLevel(tSunMapC, sRep, smUVW(u.smCA, u.smCB, xz, h, in), 0.0).r, 1e-6));
}
fn sunMapCW(xz: vec2f) -> f32 { return smWeight(u.smCV, xz, 6000.0); }

// Multiple scattering approximation (Wrenninge): sum of octaves with reduced extinction (each
// octave's share falls as fast as its extinction, a = b: no light that was never taken out). Their
// forward lobe keeps its strength from order to order and the back lobe fades: in a real cloud
// (g ≈ 0.85) the low orders still scatter forward, the glare off the sea toward the sun (fitted to
// a Monte Carlo of the medium, tools/light/)
// The phase function's g where the light grid lights a cloud (render/lightgrid.js): the sun's first scattering, and the
// similar cloud the grid's solve takes (extinction times 1 - g): the prototype's tracer's, Disney's cloud's
const LIGHT_G = 0.877;
// the extinction the grid takes the cloud at (1/m): the prototype's tracer's, whose frames are the look aimed at; at the
// trace's own SIGMA (the tracer's sea's) the tower at `tower` came out 0.76 to 0.84 of the tracer's light, at this 0.84 to
// 1.01 (the sea at either about the tracer's)
const LG_SIGMA = 0.15;
fn phaseOctaves(c: f32) -> vec4f {
  return vec4f(mix(HG(c, -0.3), HG(c, 0.85), 0.95), mix(HG(c, -0.09), HG(c, 0.76), 0.62),
               mix(HG(c, -0.027), HG(c, 0.722), 0.62), mix(HG(c, -0.0081), HG(c, 0.686), 0.62));
}
// The sun's light scattered at a point in a cloud, per unit of sunlight (fitted to a Monte Carlo of
// the medium, tools/light/): the low orders by octaves, and the high ones as diffusion: light that
// wandered in where the path toward the sun leaves the cloud, as much as gets in there (mu^1.4: at
// a grazing angle most of it scatters forward and out again), falling off as a thick cloud's diffuse
// transmission (two-stream, g ≈ 0.85: DIFFUSE_FALL's slab) with the depth below that entry (own mu),
// and lower within a mean free path or two of the surface, where it leaks out. All of it sees only the
// large shapes (lp.ownL, lp.otherL, lp.mu: light spreads ~100 m between scatterings, so a dome's crease
// and its shaded side are lit as the body under them is, and the terminator is broad: seen through
// each dome, every one had its own hard terminator, dark crease lines and contour rings, plaster; the
// octaves' shadow of the domes beside a point, a dark vein round every billow on a sunlit tower); the
// domes light themselves (gLumps). Clouds toward the sun past this one within ~1.4 km (otherL) take
// the direct light and the low orders; the diffusion only the farther ones thin (otherD): light diffusing under the surface from
// the lit cloud around fills a small shadow. Those farther (beyond: the sun map's, past its levels'
// windows the shadow volume's far.y) take all of it. Neutral: droplets scatter every colour alike. lp: the
// path toward the sun (lightPath; past its reach, the shadow volume's far.x through this cloud);
// pw: the powder term; depthIn: depth below the surface (m).
const DIFFUSE = 0.42;
// the diffusion's fall with depth: a slab's is 0.11 (two-stream; tools/light/model.js keeps it, the
// Monte Carlo's medium). In a whole tower light diffusing in from the sunlit faces around reaches far
// deeper than through a slab of the same depth (the light its body carries, step 4c): on the target's
// tower (t7near) the path tracer's light ran 2.8 times from the tower's darkest tenth to its brightest,
// this one's 7 times with the slab's (prototype/tools/like.mjs), 4.5 with this. Outside what model.js
// copies, as the gains below.
const DIFFUSE_FALL = 0.03;
fn beyond(lp: LightPath, far: vec2f) -> f32 { return mix(far.y, lp.farM, lp.mw); }
// the octaves, through the large shapes
fn lowOrders(lp: LightPath, far: vec2f, ph: vec4f) -> f32 {
  let k = vec3f(0.5, 0.25, 0.125);
  let t = lp.ownL + lp.otherL + far.x;
  return exp(-t) * ph.x + dot(exp(-t * k) * k, ph.yzw);
}
fn sunScatter(lp: LightPath, far: vec2f, ph: vec4f, pw: f32, depthIn: f32) -> f32 {
  let mu = max(lp.mu, 1e-4);
  let diffu = DIFFUSE * pow(mu, 1.4) / (1.0 + DIFFUSE_FALL * ((lp.ownL + far.x) * mu + lp.otherD)) * (1.0 - 0.55 * exp(-profileDepth(depthIn) * SIGMA / 1.5));
  return (lowOrders(lp, far, ph) * pw + diffu) * exp(-beyond(lp, far));
}
// the sky's light on cloud (bAmb holds irradiance / π; a thick cloud returns nearly all of it: as the
// sky gives it, now that diffusion lights the shade; more made the shade milky and the lit side flat)
const AMB_K = 1.0;
// The whole cloud's light. What the light above gives a whole tower, fitted as it is to simple shapes (a slab, a ball:
// tools/light/), is not what a path tracer gives the same tower, in the same sea, sun, sky and air, from the same camera
// (prototype/, the like-for-like towers, tools/like.mjs): at step 4c the sun's light 0.55 of it on the sunlit faces and a
// quarter in the shade, the sky's 0.55 to 0.75 (the light a tower's body carries from its sunlit faces to the rest of it,
// and its lobes and the sea give each other); since the port's e.1 and e.2 (the light through the large shapes, the
// diffusion's fall) the sun's light on the target's tower 1.7 times the path tracer's in red and green with 1.8 here, the
// sky's blue as its. So a cloud's light is scaled by these where it is summed (the trace, the mist, the probe), not in
// the formulas, which tools/light/model.js holds to the simple shapes. The sky's is past the path tracer's: with 1.4
// (e.2) a tower's shade was 0.6 to 0.8 of the tracer's in its darker half, where the tracer has more of the sun's light
// diffused through the body and bounced off the sea, and a blind review asked for lighter shade with its billows kept
// (the port's e.3: 1.75 won 16 of 21 scenes, e.2 last in 20; the shade smoothed or greyed lost all 21). Now the target's
// tower (t7near) is 0.86 to 1.44 times the tracer's light from its darkest tenth to its brightest; at the `tower` view
// its tower 0.6 to 0.94 and its sea 1.1 to 1.2.
const CLOUD_SUN_GAIN = 1.08;
const CLOUD_SKY_GAIN = 1.75;

// The light's path toward the sun from a point (a short march with growing steps, each sampled at
// its middle), from the distance field: the optical depth through the cloud the point is in (own)
// and through the clouds it meets after leaving it (other: their shadow; otherD: as the diffusion
// sees them, those past ~100 m, their edges blurred with distance: light diffusing under a surface
// fills smaller shadows and softens the rest). And the same path through the large shapes alone, moved to pass
// through the point at its depth under the skin and fading back to them over ~250 m (where a dome
// rose out of them or sank in, the diffusion switched in flat patches): the optical depth through the
// point's own cloud there (ownL) and through the clouds it meets after (otherL), and how squarely the
// light came in (mu: where it came in close by,
// how much they face the sun over 60 and 400 m, the scale diffusing light spreads over; farther in,
// their slope along the path where it leaves its cloud: through a tower to its shade, its far, sunlit
// side; 0.5 if it doesn't within the march). Each of these is a smooth weight, never a choice: how
// surely the path is still in its own cloud (inside) falls from step to step as each step's length
// inside does, and every choice of a step cut the diffusion into flat blots. nS: how much the surface
// faces the sun over the first ~60 m (-1..1); d0: the distance 5 m toward the sun (the face of the
// bulges it sees, against the point's own). Other clouds past the first three
// steps (~90 m) come from the sun map's fine level where it reaches (looked up as surely inside as the
// large shapes' path is: by the skin's, a dome's crown and its crease read texels apart): sampled at a few points, a heap
// or a billow hundreds of metres off cast its shadow as a copy of itself where a point hit it, not
// as the streak it casts at a low sun; farM: those past the march (~1.4 km), from either level, and
// mw: how far the levels reach there (the shadow volume takes the rest). dView: the point's own
// distance (in the field the march sees, gSizes); l, C, bs: clipmap level, column data and billows of
// the start; R, fw: the edge's reach and how much of its fray resolves (the first two steps' density
// reads it: a thin edge's holes let the sun in).
struct LightPath { own: f32, other: f32, otherD: f32, nS: f32, d0: f32, farM: f32, mw: f32, ownL: f32, otherL: f32, mu: f32 }
// (one step's length inside, by the distance d at its middle and its slope g: where the distance,
// running on at that slope, crosses zero, blurred over 3 m)
fn stepIn(d: f32, g: f32, ds: f32) -> f32 { return saturate(0.5 - d / max(abs(g) * ds, 3.0)); }
fn lightPath(wp0: vec3f, h0: f32, dView: f32, l: i32, C: vec4f, bs: vec3f, lod0: f32, R: f32, fw: f32) -> LightPath {
  // (each level of the sun map weighed where the march looks it up last, ~1.4 km toward the sun,
  // too: the fine one, and the coarse one where the fine one fades)
  let pM = wp0.xz + u.sunDir.xz * LIGHT_NEAR;
  let mwF = min(sunMapW(wp0.xz), sunMapW(pM));
  let mwC = (1.0 - mwF) * sunMapCW(pM);
  var lp = LightPath(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, mwF + mwC, 0.0, 0.0, 0.0);
  gSizes = DOME_LITE;
  let mo = 1.0 - mwF;
  var s = 0.0;
  var ds = 10.0;
  var dPrev = dView;
  var sPrev = 0.0;
  var inside = 1.0;
  // the large shapes' path: the distance before, how surely still inside, how surely out and the slopes
  // where, by that weight; the distance at the first steps (their facing), the lift that moves them
  var dPrevL = 0.0;
  var insideL = 1.0;
  var wOut = 0.0;
  var gOut = 0.0;
  var d0L = 0.0;
  var d1L = 0.0;
  var nSL = 0.0;
  var nLL = 0.0;
  var nearL = 0.0;
  var lift = 0.0;
  for (var i = 0; i < 6; i++) {
    // (at the middle of each step, the same for every pixel: a jittered point flips between inside
    // and outside a bulge beside the path from pixel to pixel, a screen-door the history can't
    // calm in motion)
    let sm = s + ds * 0.5;
    let wp = wp0 + u.sunDir * sm;
    let h = h0 + u.sunDir.y * sm;
    // the first steps keep the detail of the view sample, of the skin the largest domes (gSizes):
    // bulges down to tens of metres shade themselves (all with the start's column data and billows:
    // each step's own cost the trace 10-13%)
    let dm = macroAt(vec3f(wp.x, h, wp.z), l);
    let d = cloudSDF(wp, h, vec4f(dm, bs), C, lod0 + f32(max(i - 2, 0)) * 0.6);
    if (i == 0) { lp.d0 = d; }
    else if (i == 2) { lp.nS = clamp((d - lp.d0) / 57.8, -1.0, 1.0); }
    // the step's length inside (a grazed top is inside for a whole long step though its middle is
    // metres deep; the air just above it is outside)
    let g = (d - dPrev) / (sm - sPrev);
    let f = stepIn(d, g, ds);
    var sig = SIGMA * profileMean(-d, 0.5 * max(abs(g) * ds, 3.0));
    if (i < 2) { sig *= fray(wp, -d, R, fw); }
    lp.own += f * inside * ds * sig;
    let ko = select(1.0, mo, i >= 3);
    lp.other += f * (1.0 - inside) * ds * sig * ko;
    lp.otherD += saturate(0.5 - d / max(abs(g) * ds, 0.15 * sm)) * (1.0 - inside) * ds * sig * smoothstep(60.0, 300.0, sm) * ko;
    inside = min(inside, f);
    // the large shapes, moved to pass through the point
    if (i == 0) { lift = macroAt(vec3f(wp0.x, h0, wp0.z), l) - dView; }
    let dL = dm - lift * exp(-sm / 250.0);
    if (i == 0) { dPrevL = dL; d0L = dL; }
    else if (i == 1) { d1L = dL; }
    else if (i == 2) { nSL = clamp((dL - d0L) / 57.8, -1.0, 1.0); }
    else if (i == 4) { nLL = clamp((dL - d1L) / 374.0, -1.0, 1.0); }
    let gL = (dL - dPrevL) / (sm - sPrev);
    let fL = stepIn(dL, gL, ds);
    lp.ownL += fL * insideL * ds * SIGMA * profileMean(-dL, 0.5 * max(abs(gL) * ds, 3.0));
    lp.otherL += fL * (1.0 - insideL) * ds * SIGMA * profileMean(-dL, 0.5 * max(abs(gL) * ds, 3.0)) * ko;
    let wL = max(insideL - fL, 0.0);
    wOut += wL;
    gOut += wL * saturate(gL);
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
    let p = vec3f(wp0.x, h0, wp0.z) + u.sunDir * sm;
    var lf = l;
    if (lf == 0 && !inLv(p.xz, 0)) { lf = 1; }
    if (lf == 1 && !inLv(p.xz, 1)) { lf = 2; }
    let d = macroAt(p, lf);
    let f = saturate((120.0 - d) / 380.0);
    lp.own += f * inside * ds * SIGMA;
    lp.other += f * (1.0 - inside) * ds * SIGMA * mo;
    lp.otherD += f * (1.0 - inside) * ds * SIGMA * mo;
    inside = min(inside, f);
    lp.ownL += f * insideL * ds * SIGMA;
    lp.otherL += f * (1.0 - insideL) * ds * SIGMA * mo;
    let wL = max(insideL - f, 0.0);
    wOut += wL;
    gOut += wL * saturate((d - dPrevL) / (sm - sPrev));
    insideL = min(insideL, f);
    if (f < 0.05) { break; }
    dPrevL = d;
    sPrev = sm;
    s += ds;
    ds *= 1.33;
  }
  lp.mu = mix((gOut + 0.01) / (wOut + 0.02), saturate(0.5 * nLL + 0.5 * nSL), nearL);
  // the sun map: the clouds past ~90 m and past ~1.4 km (each without the one its point is in:
  // still in this cloud there, without this one; those between, the soft shadow, by the root of
  // the light at both: sunMapAt); where its fine level fades, those past ~1.4 km
  // from the coarse one (its texels 1.3 km long: within them, a point on a tower's side lit at a
  // grazing angle took the body of the tower beside it toward the sun for its own cloud, and lost
  // its shadow; the march's own steps see it)
  let hM = h0 + u.sunDir.y * LIGHT_NEAR;
  if (mwF > 0.0) {
    let o1 = sunMapAt(wp0.xz + u.sunDir.xz * 91.6, h0 + u.sunDir.y * 91.6, 1.0 - nearL).y;
    let fm = sunMapAt(pM, hM, inside6);
    lp.farM = fm.x;
    let nearM = max(o1 - fm.y, 0.0) * mwF;
    lp.other += nearM;
    lp.otherD += nearM;
    lp.otherL += nearM;
  }
  if (mwC > 0.0) { lp.farM = (mwF * lp.farM + mwC * sunMapCAt(pM, hM, inside6)) / lp.mw; }
  gSizes = i32(DOME_SIZES);
  return lp;
}
// the optical depth toward the sun the march sees, through every cloud
fn lightTau(wp0: vec3f, h0: f32, dView: f32, l: i32, C: vec4f, bs: vec3f, lod0: f32) -> f32 {
  let lp = lightPath(wp0, h0, dView, l, C, bs, lod0, 40.0, 0.0);
  return lp.own + lp.other;
}
