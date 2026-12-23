#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/lightgrid.wgsl"

// The cloud raymarch, at low resolution: the clouds' light and transmittance, their depth in km and
// how much light gets through the camera's own cloud (shaders/trace.js)
override DBG = false;   // the debug views of ?dbg (render/setup.js)
// (The air between the camera and a cloud: airT, chunks/atmo.wgsl, the clouds sinking into the
// horizon sky's colour as much as it takes of their light.)
// The light is taken as at a cloud's edge this thick (m), whatever the outline's ramp (a pixel wide):
// at a low sun the light fades within metres of a top, and lit as deep as that ramp is, the tops
// toward the sun lost half their glare (and their light changed with the trace's resolution)
const LIGHT_SKIN = 1.0;
// Which samples in a cloud are lit (a light march each): by how much of the deep light gets through to
// the sample (deepT), a weight rising smoothly over this range (a cloud's first lit sample always).
const LIT_T = vec2f(0.05, 0.12);
// what gets through the medium where a ray ends: 4% of the deep light left (chunks/lightgrid.wgsl)
const DEEP_END = 0.0015;
// the depth in a skin LIGHT_SKIN thick that the view has seen as much cloud by as at depth z in the
// outline's ramp E wide, both times the medium's profile (the light at it is then weighted as a
// crisp edge's, whatever the ramp): as much cloud as the depth of full density q
fn lightDepth(z: f32, E: f32) -> f32 {
  let W = LIGHT_SKIN;
  let q = select(profileDepth(z) - profileDepth(E) + profileMoment(E) / E, profileMoment(z) / E, z < E);
  let qW = profileMoment(W) / W;
  if (q < qW) { return min(sqrt(2.0 * W * q / CLOUD_EDGE0), W); }
  return profileInv(q + profileDepth(W) - qW);
}
// ∫ x ρ(x) dx from the surface to depth z (ρ: the profile), and the depth with as much cloud above
// it as the depth of full density q (profileDepth's inverse)
fn profileMoment(z: f32) -> f32 {
  let w = CLOUD_EDGE_W;
  let k = (1.0 - CLOUD_EDGE0) / w;
  let a = min(z, w);
  return CLOUD_EDGE0 * a * a * 0.5 + k * a * a * a / 3.0 + (z * z - a * a) * 0.5;
}
fn profileInv(q: f32) -> f32 {
  let w = CLOUD_EDGE_W;
  let k = (1.0 - CLOUD_EDGE0) / w;
  if (q > w * (1.0 + CLOUD_EDGE0) * 0.5) { return q + w * (1.0 - CLOUD_EDGE0) * 0.5; }
  return 2.0 * q / (CLOUD_EDGE0 + sqrt(CLOUD_EDGE0 * CLOUD_EDGE0 + 2.0 * k * q));
}

// (depth: the clouds' depth in km, where half of what comes from behind is taken; how much light gets through the camera's own
// cloud; and the depths where a tenth and all but a thirtieth are taken: far apart where a veil lies in front of what is seen)
struct Out { @location(0) col: vec4f, @location(1) depth: vec4f }

// The camera's own cloud, where a ray starts in cloud: marched in a loop of its own, before the
// clouds past it (carried through the main loop, its state and branches cost every ray 16-17%), from
// the camera in steps of OWN_TAU optical depths (shorter in the thin ramp at the surface), the same
// for every pixel (in a cloud entered from outside, steps of up to 2 optical depths, each jittered,
// are averaged by the history at rest; through the camera's cloud they set how much of all behind
// it shows, and in flight that was grain over everything), each step's part past a surface taken
// back, until the ray is clear of cloud.
const OWN_TAU = 0.12;
const OWN_CLEAR = 12.0;   // m
// The edge's fray (chunks/cloud.wgsl: holes and wisps around the medium's own density, metres to
// 100 m deep) near the camera, fading out over this range (m), where its cells shrink to a few of
// the trace's pixels and its mean is the medium's. Through the edge's frayed part steps of at most
// 4 m + 0.008 t (finer cost the trace half again for a little less grain; without them, the grain
// at near edges as before or worse).
const FRAY_NEAR = vec2f(1200.0, 2500.0);
// a step of optical depth tau from a point at distance d0 < 0 (inside) to one at d1 > 0 (outside):
// (the share of its light to take back, the transmittance to give back) for its part past the
// surface, where the distance crosses zero between its ends
fn exitCut(tau: f32, d0: f32, d1: f32) -> vec2f {
  let f = saturate(-d0 / max(d1 - d0, 1e-3));
  return vec2f((1.0 - exp(-tau * f)) / max(1.0 - exp(-tau), 1e-6) - 1.0, exp(tau * (1.0 - f)));
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Out {
  let frag = pos.xy;
  let ndc = (frag + u.jitter) / u.res * 2.0 - 1.0;
  let dir = normalize(u.camFwd + ndc.x * u.tanHalf.x * u.camRight + ndc.y * u.tanHalf.y * u.camUp);
  let h0 = u.camPos.y;

  // extent of the cloud shell along the ray (curved planet, parabolic approximation)
  var tEnd = 250000.0;
  {
    // h(t) = h0 + dy t + t^2 INV2R ; solve h(t) = CLOUD_TOP
    let a = INV2R;
    let b = dir.y;
    let c0 = h0 - CLOUD_TOP;
    let D = b * b - 4.0 * a * c0;
    if (D > 0.0) { tEnd = min(tEnd, (-b + sqrt(D)) / (2.0 * a)); }
    let c1 = h0 - SEA_BASE;
    let D1 = b * b - 4.0 * a * c1;
    if (b < 0.0 && D1 > 0.0) { tEnd = min(tEnd, (-b - sqrt(D1)) / (2.0 * a)); }
  }

  // a per-pixel low-discrepancy temporal sequence (R2) on top of a spatial IGN pattern, for the dither
  // between the clipmap levels (levelAt) alone. The march has no jitter: the same ray gives the same
  // light, and a ray beside it nearly the same. (Its start, its strides, its first sample in a cloud
  // and its steps there jittered per pixel and frame: grain the history averages at rest and can't
  // where near clouds move past, at their edges most of all.)
  let jit = fract(ign(frag) + mod1(u.frame, 1024.0) * 0.75487767);
  // haze colour: the sky just above the horizon for downward rays (no seam at the horizon)
  let hazeDir = normalize(vec3f(dir.x, max(dir.y, 0.004), dir.z));
  let skyHaze = skyLookup(tSky, hazeDir, u.sunDir, h0 * 0.001);
  let cosT = dot(dir, u.sunDir);

  var T = 1.0;
  var L = vec3f(0.0);
  var zN = 0.0;         // where a tenth of what comes from behind is taken, where half, and where all but a thirtieth
  var zF = 0.0;
  var zB = 0.0;
  var t = 2.4;          // (the first sample, a few metres out)
  // the camera's own cloud: how much light gets through it (to the high layers' order and the
  // history's fog, shaders/taau.wgsl), its depth (km) where nothing shows through
  var tOwn = 1.0;
  var zOwn = 0.0;
  // the deep light at the last lit sample: deeper in, it goes on (chunks/lightgrid.wgsl)
  var Dp = vec3f(0.0);
  var dOut = -1.0;    // the distance where it comes out of it, the main loop's last point outside
  var own = false;
  var dCam = 1.0;     // the distance at the camera
  {
    let lv0 = levelAt(u.camPos.xz, 0.0, jit);
    let C0 = colAt(u.camPos.xz, lv0);
    let dm0 = macroAt(u.camPos, lv0);
    if (dm0 - shellOf(C0.y, lv0, 0.0) - lvMargin(lv0) <= 0.0) { dCam = cloudSDF(u.camPos, h0, vec4f(dm0, billowAt(u.camPos, lv0)), C0, 0.0); own = dCam < 0.0; }
  }
  if (own) {
    t = 0.0;
    var lp = LightPath(0.0, 0.0, 0.0, 0.0, 0.0);
    // (near its surface the camera's fog has the film's saturation as the clouds seen from outside: a
    // step out of the surface or into it changes nothing. Deeper in, none: the light has wandered in
    // from everywhere.)
    let satO = fogSat(-dCam);
    var tauLit = 1e9;    // the optical depth since the light was last made afresh
    var gap = 0.0;       // how far clear of cloud the air it is in reaches; where it went back in, and
    var tA = 0.0;        // the last point in the air before
    var dA = -1.0;
    var tE = 0.0;
    var wS = 0.0;        // how much the cloud it went back into is lit as a surface seen from outside
    var dLast = dCam;    // the distance at the last sample in cloud, and where (how fast a ray goes in)
    var tLast = 0.0;
    var sTau = 0.0;      // the last step: its optical depth, the light it added, the distance at its start
    var sL = vec3f(0.0);
    var sLd = vec3f(0.0);    // (the deep light's)
    var sD = 0.0;
    var zs = 0.0;
    var zw = 0.0;
    for (var k = 0; k < 240; k++) {
      if (T < DEEP_END) { break; }
      let rel = dir * t;
      let h = h0 + rel.y + dot(rel.xz, rel.xz) * INV2R;
      var wp = u.camPos + rel;
      wp.y = h;
      let pix = t * 2.0 * u.tanHalf.y / u.res.y;
      let lod = DETAIL_PIX * pix * (1.0 / 52.0);
      let lv = levelAt(wp.xz, t, jit);
      let C = colAt(wp.xz, lv);
      let bs = billowAt(wp, lv);
      let d = cloudSDF(wp, h, vec4f(macroAt(wp, lv), bs), C, lod);
      if (d > 0.0) {
        // out in the air: the last step's part past the surface taken back, and on, by the distance,
        // until clear of every cloud by OWN_CLEAR. A ray skimming a top from just under it dips in and
        // out: all of it the camera's fog (handed to the main loop at the first air, it met the top
        // again as a surface seen from outside, crisp and lit, or didn't, by the smallest bumps of the
        // stored shapes: blocks of veil and surface with stair-stepped edges)
        if (sTau > 0.0) {
          let c = exitCut(sTau, sD, d);
          T *= c.y;
          L += sL * c.x;
          L += sLd * exitCut(-log(deepT(exp(-sTau))), sD, d).x;
          sTau = 0.0;
        }
        if (d > OWN_CLEAR) { own = false; dOut = d; break; }
        gap = max(gap, d);
        tA = t;
        dA = d;
        t += max(d * 0.9, 1.0 + t * 0.01);
        continue;
      }
      // frayed in its first metres, where dry air mixes in (the edge's fray, as every cloud's near the
      // camera, so no seam shows where the ray goes back into one): shreds and holes that let the lit
      // tops and the sky through; deeper in, variations of density, mist streaming past as the bird
      // flies
      let crisp = smoothstep(-150.0, 250.0, h - C.w);
      let edgeW = mix(max(4.0, 2.0 * pix), max(2.0, 1.25 * pix), crisp);
      // (back in after the air: lit as a surface seen from outside, at the main loop's skin, as far as
      // the ray got clear of cloud in the gap: from a hair's breadth back into the same top, none of
      // it; from across open air, all of it, as the main loop lights it past OWN_CLEAR)
      if (dA > 0.0) {
        tE = tA + (t - tA) * dA / max(dA - d, 1e-3);
        wS = smoothstep(0.0, OWN_CLEAR, gap);
        gap = 0.0;
        dA = -1.0;
        tauLit = 1e9;
      }
      let R = edgeReach(wp, bs.y);
      let wFr = 1.0 - smoothstep(FRAY_NEAR.x, FRAY_NEAR.y, t);
      let dens = densityFromSDF(d, wp, 1.0, edgeW, 1.0 - smoothstep(150.0, 900.0, t), R, wFr);
      let sigma = dens * SIGMA;
      // (in the erosion's ramp, where the density rises over edgeW, steps of 0.4 of it where the ray
      // goes into or out of the cloud as fast as it goes on, up to 0.8 where it runs along the surface:
      // the fog is thin there, and the same long steps for every pixel stepped over its rises or onto
      // them, a lattice of straight-edged bands across the camera's fog. 0.4 of it everywhere cost the
      // trace a third more in cloud; uncapped along the surface, the lattice stayed)
      let rate = clamp(abs(d - dLast) / max(t - tLast, 0.25), 0.5, 1.0);
      dLast = d;
      tLast = t;
      let dt = clamp(OWN_TAU / max(sigma, 1e-4), 0.5, select(6.0 + t * 0.02, 0.4 * edgeW / rate + 0.02 * t, -d < ERODE + edgeW));
      if (dens > 0.003) {
        // (light made afresh once every 0.4 optical depths, at the sample itself, seen from inside: no
        // outline's ramp to map onto a skin)
        var depth = -d;
        var wpL = wp;
        if (wS > 0.0) {
          depth = mix(-d, lightDepth(-d, edgeW), wS);
          let relL = dir * (tE + (t - tE) * depth / max(-d, 1e-3));
          wpL = u.camPos + relL;
          wpL.y = h0 + relL.y + dot(relL.xz, relL.xz) * INV2R;
        }
        if (tauLit >= 0.4) {
          tauLit = 0.0;
          lp = lightPath(wpL, wpL.y, -depth, lv, C, bs, lod, R, wFr);
        }
        // (lit as the main loop lights a cloud)
        let sc = sunColorAt(h);
        let far = tsvTau(wpL, wpL.y);
        let tau = sunTau(lp, far);
        let Ls = filmed(firstLight(sc, tau, cosT), satO);
        Dp = filmed(deepLight(lightGridAt(wpL), sc, deepTau(tau, lp, far, lv), cosT), satO);
        let st = exp(-sigma * dt);
        let th = airT(t, h0, dir.y, u.hazeK);
        sL = T * (1.0 - st) * (Ls * th + skyHaze * (1.0 - luma(th)));
        sTau = sigma * dt;
        sD = d;
        sLd = (deepT(T) - deepT(T * st)) * Dp * th;
        L += sL + sLd;
        zs += T * (1.0 - st) * t;
        zw += T * (1.0 - st);
        T *= st;
        tauLit += sTau;
      } else { sTau = 0.0; }
      t += dt;
    }
    tOwn = select(T, 0.0, T < 0.02);
    zOwn = select(0.05, zs / zw * 0.001, zw > 1e-4);
  }
  var done = false;
  var tPrev = t;        // last point outside the clouds (after the camera's own cloud, where the ray came
  var dPrev = dOut;     // out: a cloud entered right after is found again and lit from its surface, not as
                        // if entered at the camera, its light points tens of metres off)
  var tIn = 0.0;        // nearest point known to be inside, while refining an entry
  var dIn = 0.0;
  var nRef = 0;
  var tEntry = 0.0;     // where the ray entered the cloud it is in
  var side = 0;
  var litN = 0;
  var faces = 1.0;
  var liftS = 0.0;
  var startIn = false;
  var nIter = 0.0;
  var nIn = 0.0;
  var nSdf = 0.0;
  var rPrev = max(dOut, 0.0);
  var back = false;
  // In cloud (below): the last sample (none: tS < 0): where, its depth and its eroded depth; the
  // last lit sample's light, and its density. No more than these: every number the loop carries costs
  // each of its steps (the light march's, kept from sample to sample: a tenth of the trace and more).
  var tS = -1.0;
  var xS = 0.0;
  var gS = 0.0;
  var fS = 1.0;
  var Sp = vec4f(0.0);
  // (a camera in the air: from where the ray first meets a cloud, found by a pass of its own: find.wgsl)
  if (tOwn == 1.0 && dCam >= 0.0) {
    t = bHit[u32(frag.x) + u32(u.res.x) * u32(frag.y)];
    tEntry = t;
    startIn = t < tEnd;
    t += 0.25 * max(0.7 * t * 2.0 * u.tanHalf.y / u.res.y, 3.0 + t * 0.002);
  }
  for (var i = 0; i < 360; i++) {
    nIter += 1.0;
    if (t >= tEnd || T < DEEP_END) { done = true; break; }
    let rel = dir * t;
    let h = h0 + rel.y + dot(rel.xz, rel.xz) * INV2R;
    var wp = u.camPos + rel;
    wp.y = h;
    // stride floor grows with distance (far detail is softened by haze anyway), slowly enough
    // that distant towers are not stepped over. Near a surface it is less: a step s past the
    // distance d (to d' after it) can hop over a crest the ray passes within it, up to
    // (s - d - d') / 2 deep, or not, by a hair (rims and silhouettes flicker), so there the floor is
    // 2d plus two outline widths: a crest it misses is grazed at most about an outline deep, where
    // the density is thin. (Two pixels everywhere cost the trace a third more.)
    let minStep = 6.0 + t * 0.02 + max(t - 8000.0, 0.0) * 0.006;
    let pix = t * 2.0 * u.tanHalf.y / u.res.y;
    // (the pixel the detail and the strides follow: never finer than a 270-row trace's, as at 960×540
    // with a half-size trace; following a finer trace, the domes reaching twice as far and the
    // strides twice as fine cost the trace +30% at 1920×1080)
    let pixC = max(pix, t * 0.00345);
    // (the strides' share of their floor: from step to step, the same for every pixel)
    let floorT = pix * (mix(0.3, 0.5, smoothstep(12000.0, 30000.0, t)) + 2.0 * (1.0 - T) + 0.2 * f32(max(i - 12, 0)));
    // the detail the pixel resolves: its footprint over 52 m (t / 15000 at the 270-row trace), each
    // size of the skin fading as its cells shrink to a few pixels (cloudSDF)
    let lod = DETAIL_PIX * pix * (1.0 / 52.0);
    // empty space skipping: the distance to the large shapes, less the most the skin rises over them
    let lv = levelAt(wp.xz, t, jit);
    let C = colAt(wp.xz, lv);
    let dm = macroAt(vec3f(wp.x, h, wp.z), lv);
    let shell = shellOf(C.y, lv, lod) + lvMargin(lv);
    let bound = dm - shell;
    if (bound > 0.5 * shell && nRef == 0 && !startIn && tS < 0.0) {
      let rad = dm - 0.45 * shell;
      if (!back && t - tPrev > rPrev + rad + 2.0 * floorT) { t = tPrev + max(rPrev, floorT); back = true; continue; }
      tPrev = t; dPrev = rad; rPrev = rad; t += max(rad * select(1.6, 0.9, back), floorT); back = false; continue;
    }
    nSdf += 1.0;
    let bs = billowAt(vec3f(wp.x, h, wp.z), lv);
    gAir = nRef == 0 && !startIn && tS < 0.0;
    var d = dm - liftS;
    if (tS < 0.0 || T > 0.15) { d = cloudSDF(wp, h, vec4f(dm, bs), C, lod); liftS = dm - d; }
    let looking = gAir;
    gAir = false;
    // (how far the skin's domes stand out of their mean here (their own light), and how far the sizes
    // the light's march leaves out move the surface: cloudSDF's)
    let lumps = gLumps;
    let small = gSmall;
    let slope = gSlope;
    // the billowy tops of the sea and everything piled on it have crisp outlines, about a pixel of
    // the canvas wide, a third of the trace's (as wide as one of those, a cloud was three of the canvas's pixels
    // smaller all round and its edge as soft; the history's many rays a pixel keep the thin one
    // from aliasing); the deep troughs of the sea are soft far away (near
    // the camera within metres too: any wider looks out of focus)
    let crisp = smoothstep(-150.0, 250.0, h - C.w);
    let edgeW = mix(max(mix(4.0, EDGE_W, smoothstep(300.0, 6000.0, t)), 2.0 * pix), max(2.0, 0.3 * pix), crisp);
    let dtMin = 3.0 + t * 0.002;
    // Entering a cloud: locate the boundary within the last stride (Illinois regula falsi), then
    // start integrating a quarter of a rim step past it. Starting anywhere within a far
    // stride (hundreds of metres deep) would light distant clouds as if from deep inside them.
    let tol = max(edgeW * 0.15, 1.0);
    if (nRef > 0) {
      if (d > 0.0) { tPrev = t; dPrev = d; if (side == 1) { dIn *= 0.5; } side = 1; }
      else { tIn = t; dIn = d; if (side == 2) { dPrev *= 0.5; } side = 2; }
      nRef--;
      t = tPrev + (tIn - tPrev) * dPrev / max(dPrev - dIn, 1e-3);
      if (nRef == 0 || tIn - tPrev < tol) { nRef = 0; dPrev = -1.0; startIn = true; tEntry = t; t += 0.25 * max(edgeW * 0.55, dtMin); }
      continue;
    }
    if (looking && !back && t - tPrev > rPrev + 0.95 * abs(d) + 2.0 * floorT) { t = tPrev + max(rPrev, floorT); back = true; continue; }
    let air = d > 0.0 && !startIn;
    // approach the surface (each entry is located above: where the strides fall no longer shows as
    // "wood grain", which their jitter was for)
    if (air && tS < 0.0) { tPrev = t; dPrev = d; rPrev = 0.95 * d; t += max(d * select(1.4, 0.7, back), floorT); back = false; continue; }
    back = false;
    var entered = startIn;
    if (!air && dPrev > 0.0) {
      if (t - tPrev > tol) {
        tIn = t; dIn = d; nRef = 3; side = 0;
        t = tPrev + (t - tPrev) * dPrev / max(dPrev - d, 1e-3);
        continue;
      }
      tEntry = tPrev + (t - tPrev) * dPrev / max(dPrev - d, 1e-3);
      entered = true;
    }
    startIn = false;
    let detailW = 1.0 - smoothstep(6000.0, 16000.0, t);
    // In cloud the ray is taken in stretches, from one sample to the next (the first from where it
    // came in, the last out into the air). A stretch's optical depth comes from the eroded depth at
    // its two ends, the outline's ramp taken exactly between them (rampMean; in the air, as eroded as
    // the sample before); its light is the lit samples' at its ends, each by its density, or the last
    // lit sample's. (A sample's density and light for the whole step after it: a near cloud's frayed
    // edge, where the density rises within metres and the steps are longer, came out as much cloud
    // as the step's start happened to see, speckled from ray to ray.)
    // (frayed near the camera: a stretch by its ends' mean; in the air, as frayed as the sample before)
    let x = -d;
    var g = x - (xS - gS);
    let wFr = 1.0 - smoothstep(FRAY_NEAR.x, FRAY_NEAR.y, t);
    var fr = fS;
    var R = REACH.y;
    if (!air) {
      dPrev = -1.0;
      g = erodedDepth(x, wp, detailW, edgeW);
      if (x < REACH.y) { R = min(edgeReach(wp, bs.y), select(REACH.y, 25.0, bs.x < 145.0)); }
      fr = fray(wp, x, R, wFr);
      if (entered || tS < 0.0) { litN = 0; tS = select(t, tEntry, entered); xS = select(x, 0.0, entered); gS = select(g, g - x, entered); fS = fr; Sp = vec4f(0.0); }
    }
    let st = exp(-SIGMA * rampMean(gS, g, edgeW) * profile(0.5 * (xS + x)) * 0.5 * (fS + fr) * (t - tS));
    let Tn = T * st;        // what gets through to this sample
    var dt = 0.0;
    var Sn = vec4f(0.0);    // this sample's light, and its density (none where it isn't lit)
    var Dn = vec3f(0.0);    // (its deep light)
    if (!air) {
      if (DBG && u.dbgMode > 0 && u.dbgMode < 4) {
        let e = 4.0 + t * 0.002;
        var nrm = vec3f(sceneSDF(wp + vec3f(e, 0.0, 0.0), h, lv, lod) - sceneSDF(wp - vec3f(e, 0.0, 0.0), h, lv, lod),
                        sceneSDF(wp + vec3f(0.0, e, 0.0), h + e, lv, lod) - sceneSDF(wp - vec3f(0.0, e, 0.0), h - e, lv, lod),
                        sceneSDF(wp + vec3f(0.0, 0.0, e), h, lv, lod) - sceneSDF(wp - vec3f(0.0, 0.0, e), h, lv, lod));
        nrm = normalize(nrm);
        var c: vec3f;
        if (u.dbgMode == 1) { c = vec3f(0.08) + vec3f(1.0, 0.85, 0.6) * max(dot(nrm, u.sunDir), 0.0) + vec3f(0.1, 0.15, 0.3) * (nrm.y * 0.5 + 0.5); }
        else if (u.dbgMode == 2) { c = vec3f(exp(-lightTau(wp, h, d, lv, C, bs, lod + 0.5))); }
        else {
          let f = tsvTau(wp, h);
          let wF = sunMapW(wp.xz);
          let wC = (1.0 - wF) * sunMapCW(wp.xz);
          c = vec3f(exp(-f.x - f.y * (1.0 - wF - wC) - sunMapAt(wp.xz, h, 0.0).x * wF - sunMapCAt(wp.xz, h, 0.0) * wC));
        }
        return Out(vec4f(c * 0.12, 0.0), vec4f(t * 0.001, tOwn, t * 0.001, t * 0.001));
      }
      let dens = saturate(g / edgeW) * profile(x) * fr;
      // stride: aim for a fixed optical depth per step (larger once little light gets through),
      // but stay fine inside the soft rim where most of the visible light is scattered: steps growing
      // with the depth of full density (as fine in the medium's thin edge as in a uniform one, and no
      // finer: by its depth in metres, the thin edge took a third more steps, each lit afresh), by
      // twice it: a cloud's face in three lit samples (by 0.6 of it, four: a tenth more of the trace)
      dt = clamp((0.45 + 1.6 * (1.0 - Tn)) / max(dens * SIGMA, 0.004), dtMin, 8.0 + t * 0.016);
      dt = min(dt, max(edgeW * 0.55, (2.0 * (profileDepth(x) + min(x, 0.0)) + dtMin) / profile(x)));
      if (wFr > 0.0 && x < 0.7 * R) { dt = min(dt, 4.0 + 0.008 * t); }
      // Which samples are lit: all until little gets through (LIT_T), each by a march of its own. (The
      // deeper ones with the light march of the last, its path toward the sun longer by the depth:
      // lit afresh on every other sample past a threshold, a sample more or less in a thin edge
      // changed which ones, specks; and that one march's surroundings stood for all the cloud
      // behind it, blotches on a near cloud's face that only the jitter had blurred.) A sample that
      // isn't lit adds its cloud to the stretches around it.
      let wl = select(smoothstep(LIT_T.x, LIT_T.y, deepT(Tn)), 1.0, Sp.a <= 0.0);
      if (dens > 0.003 && wl > 0.0) {
        nIn += 1.0;
        gFine = select(0, select(i32(round(3.0 * (1.0 - smoothstep(6000.0, 10000.0, t)))), 4, bs.x > 145.0), litN < 2); litN += 1;
        let depthIn = max(x, 1e-3);
        let depthL = lightDepth(depthIn, edgeW);
        // the light where the ray, as far in as the light's depth, would be
        let relL = dir * (tEntry + (t - tEntry) * depthL / depthIn);
        var wpL = u.camPos + relL;
        wpL.y = h0 + relL.y + dot(relL.xz, relL.xz) * INV2R;
        // (at the view sample's own detail: where the larger domes fade with distance a coarser march
        // would see a face on every dome's top; of the domes the march sees the two largest sizes,
        // gSizes, where the point lies so much farther out)
        let dL = small - depthL;
        let lp = lightPath(wpL, wpL.y, dL, lv, C, bs, lod, R, wFr);
        // the sun's first scattering here, its shadow through every cloud the march, the sun map and the shadow
        // volume see, as far in as the medium shows; all the rest of the light the deep light, from farther in along
        // the ray, more on the domes' crowns, less in the creases between them (chunks/lightgrid.wgsl). With a colour
        // film's saturation: golden-hour orange on the lit faces, the sky's blue in the shade; the air's veil keeps
        // the sky's own colour. (?dbg=5: the first scattering alone, 6: the deep light alone, 7: the deep light of a
        // grid baked with the sky's light alone)
        let sc = sunColorAt(h);
        let far = tsvTau(wpL, wpL.y);
        let tau = sunTau(lp, far);
        var f1 = firstLight(sc, tau, cosT);
        // (how the cloud faces the light here: the grid's is one for a whole cell, so a bulge had as much of it on its shaded side
        // as toward the sun. Up and toward the sun: by the one or the other as the sunlight fades, the faces tore along where it does)
        if (litN <= 1) {
          faces = 1.0;
          if (bs.x < 145.0) {
            let toward = normalize(vec3f(u.sunDir.x, 0.7, u.sunDir.z));
            let reach = max(26.0, 1.5 * pix);
            let q = wp + toward * reach;
            let small1 = clamp((cloudSDF(q, q.y, vec4f(macroAt(q, lv), bs), C, lod) - d) / reach, -1.0, 1.0);
            let mid1 = clamp(dot(slope, toward) / max(length(slope), 0.2), -1.0, 1.0);
            let l1 = max(lv, 1);
            let big1 = clamp((macroAt(wp + toward * 320.0, l1) - macroAt(wp, l1)) / 320.0, -1.0, 1.0);
            // (in shade, where the light comes from all round, softer)
            let soak = smoothstep(0.0, 0.5, exp(-LG_MISS_K * (1.0 - LIGHT_G) * deepTau(tau, lp, far, lv) * LG_SIGMA / SIGMA));
            faces = min(exp(0.45 * big1 + mix(0.5, 1.0, soak) * (0.4 * (mid1 - big1) + 0.3 * (1.0 - 0.5 * smoothstep(5000.0, 14000.0, t)) * (small1 - mid1))), 1.5);
          }
        }
        var dl = deepLight(lightGridAt(wpL), sc, deepTau(tau, lp, far, lv), cosT) * (1.0 + mix(0.45, 1.0, smoothstep(-0.95, -0.2, cosT)) * (0.2 + 1.0 * exp(-LG_MISS_K * (1.0 - LIGHT_G) * deepTau(tau, lp, far, lv) * LG_SIGMA / SIGMA)) * lumps);
        dl *= faces;
        // (never less than a part of the sky's own light: a crest thinner than the grid's cells came out as empty air, darker than the sky behind it)
        let least = 1.2 * bAmb.up.rgb;
        dl = 0.5 * (dl + least + sqrt((dl - least) * (dl - least) + 0.02 * least * least));
        if (DBG && u.dbgMode == 5) { dl *= 0.0; }
        if (DBG && u.dbgMode >= 6) { f1 *= 0.0; }
        let Ls = filmed(f1, CLOUD_SAT);
        Dn = filmed(dl * mix(vec3f(0.94, 1.0, 1.16), vec3f(1.0), smoothstep(0.0, 0.6, exp(-LG_MISS_K * (1.0 - LIGHT_G) * deepTau(tau, lp, far, lv) * LG_SIGMA / SIGMA))), CLOUD_SAT);
        Sn = vec4f(Ls, dens * wl);
      }
    }
    if (Tn < T) {
      let tm = 0.5 * (tS + t);
      let th = airT(tm, h0, dir.y, u.hazeK);
      let w = T - Tn;
      L += w * ((Sp.rgb * Sp.a + Sn.rgb * Sn.a) / max(Sp.a + Sn.a, 1e-6) * th + skyHaze * (1.0 - luma(th)));
      L += (deepT(T) - deepT(Tn)) * (Dp * Sp.a + Dn * Sn.a) / max(Sp.a + Sn.a, 1e-6) * th;
      if (zB <= 0.0) {
        if (zN <= 0.0 && Tn < 0.9 * tOwn) { zN = tm; }
        if (zF <= 0.0 && Tn < 0.5 * tOwn) { zF = tm; }
        if (Tn < 0.03 * tOwn) { zB = tm; }
      }
      T = Tn;
    }
    if (air) { tS = -1.0; tPrev = t; dPrev = d; rPrev = 0.95 * d; t += max(0.75 * d, floorT); continue; }
    tS = t;
    xS = x;
    gS = g;
    fS = fr;
    if (Sn.a > 0.0) { Sp = Sn; Dp = Dn; }
    t += dt;
  }
  // what of the deep light is left: deep in a cloud the last sample's goes on; out past the clouds the sky's, sent on
  // nearly straight through their thin edges
  let left = deepT(T);
  if (T < DEEP_END) { L += left * Dp * airT(t, h0, dir.y, u.hazeK); }
  else { L += (left - T) * skyHaze; }
  if (done && T < 0.02) {
    // terminated inside an opaque cloud: treat the remainder as the same cloud
    L /= max(1.0 - T, 0.5);
    T = 0.0;
  }
  if (!done && T > 0.02) {
    // ran out of steps while grazing the far cloud sea: let it melt into the haze
    let th = airT(t, h0, dir.y, u.hazeK);
    L += T * skyHaze * (1.0 - luma(th) * 0.35);
    if (zF <= 0.0) { zF = t; }
    T = 0.0;
  }
  if (DBG && u.dbgMode == 4) { return Out(vec4f(vec3f(nIter / 200.0, nSdf / 100.0, nIn / 40.0) * 0.12, 0.0), vec4f(1.0, tOwn, 1.0, 1.0)); }
  // (the depth the history is reprojected by: of what shows through the camera's own cloud, else the
  // sky's; the fog's own only where nothing shows through it. The fog is smooth, what shows through
  // it is not: by the fog's tens of metres the far towers' silhouettes were reprojected as if near,
  // with dark fringes in flight)
  // (thin cloud with nothing but sky behind it: its own; the sky comes after the history)
  if (zF <= 0.0) { zF = zN; }
  var z = select(9000.0, zF * 0.001, zF > 0.0);
  if (zF <= 0.0 && tOwn < 0.02) { z = zOwn; }
  return Out(vec4f(L, T), vec4f(z, tOwn, select(z, zN * 0.001, zN > 0.0), select(z, zB * 0.001, zB > 0.0)));
}