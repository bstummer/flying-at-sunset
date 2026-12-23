#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/lightgrid.wgsl"
#include "chunks/probe.wgsl"
#include "chunks/billows.wgsl"

// The probe: the light and cloud at the bird and around the camera (shaders/probe.js)

// (extinction, signed distance) at a point
fn sigmaAt(wp: vec3f, h: f32) -> vec2f {
  let C = colAt(wp.xz, 0);
  let sh = shapeAt(vec3f(wp.x, h, wp.z), 0);
  let b = sh.x - shellOf(C.y, 0, 0.0) - lvMargin(0);
  if (b > 0.0) { return vec2f(0.0, b); }
  let sdf = cloudSDF(wp, h, sh, C, 0.0);
  return vec2f(densityFromSDF(sdf, wp, 0.6, 40.0, 0.0, edgeReach(wp, sh.z), 1.0) * SIGMA, sdf);
}
// (m over the sea's level: heaps piled higher may be flown into, as world/queries.js has it)
const FREE = 330.0;
fn floorH(xz: vec2f) -> f32 { let C = colAt(xz, 0); return min(C.x, C.w + FREE); }
// the optical depth toward the sun at a point near the camera
fn sunTauAt(wp: vec3f) -> f32 {
  let b = billowAt(wp, 0);
  return sunTau(lightPath(wp, wp.y, sigmaAt(wp, wp.y).y, 0, colAt(wp.xz, 0), b, 0.0, edgeReach(wp, b.y), 1.0), tsvTau(wp, wp.y));
}
// The light the clouds below send up to the bird, as the camera would see it (the deep light, chunks/lightgrid.wgsl):
// along ray k of N, spread over the lower half sky by the cosine, to the large shapes' surface and on into the cloud as
// far as what is seen of the deep light comes from, spread by how much of it gets through
const N = 32u;
var<workgroup> below: array<vec3f, 32>;
fn fromBelow(p0: vec3f, k: u32) -> vec3f {
  let q = (f32(k) + 0.5) / f32(N);
  let ph = f32(k) * 2.39996323;
  let d = vec3f(sqrt(q) * cos(ph), -sqrt(1.0 - q), sqrt(q) * sin(ph));
  var t = 0.0;
  for (var i = 0; i < 48; i++) {
    let p = p0 + d * t;
    let s = macroAt(p, levelAt(p.xz, t, 0.5));
    if (s < 5.0 || p.y < SEA_BASE) { break; }
    t += max(0.9 * s, 5.0);
  }
  t -= log(fract(f32(k) * 0.61803399 + 0.5) * 0.98 + 0.01) / (LG_TURN * LG_SIGMA);
  let p = p0 + d * t;
  let l = levelAt(p.xz, t, 0.5);
  let C = colAt(p.xz, l);
  let lp = lightPath(p, p.y, sceneSDF(p, p.y, l, 0.3), l, C, billowAt(p, l), 0.3, REACH.y, 0.0);
  return filmed(deepLight(lightGridAt(p), sunColorAt(p.y), sunTau(lp, tsvTau(p, p.y)), dot(d, u.sunDir)), CLOUD_SAT);
}
// One workgroup per field of Probe: they cost very differently, and none waits for another.
@compute @workgroup_size(32) fn cs(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_index) li: u32) {
  let bwp = u.camPos + u.birdRel;
  let bh = bwp.y;
  if (wg.x == 2u) {
    below[li] = fromBelow(bwp, li);
    workgroupBarrier();
    if (li == 0u) {
      var s = vec3f(0.0);
      for (var k = 0u; k < N; k++) { s += below[k]; }
      bProbe.ambDn = vec4f(s * (3.14159 / f32(N)), 1.0);
    }
    return;
  }
  if (li != 0u) { return; }
  let C = colAt(bwp.xz, 0);
  let ambSky = bAmb.up.rgb;
  switch wg.x {
    case 0u: {
      let far = tsvTau(bwp, bh);
      let bb = billowAt(vec3f(bwp.x, bh, bwp.z), 0);
      let lp = lightPath(bwp, bh, sigmaAt(bwp, bh).y, 0, C, bb, 0.0, edgeReach(bwp, bb.y), 1.0);
      let tau = sunTau(lp, far) - 0.4 * (lp.own + lp.other);
      let tr = exp(-tau);
      bProbe.sun = vec4f(sunColorAt(bh) * tr, tr);
    }
    case 1u: {
      let sb = sigmaAt(bwp, bh);
      let occ = exp(-max(-sb.y, 0.0) / 150.0);
      bProbe.ambUp = vec4f(ambSky * 3.14159 * occ, occ);
    }
    case 3u: {
      let sc = sigmaAt(u.camPos, u.camPos.y);
      let sb = sigmaAt(bwp, bh);
      bProbe.medium = vec4f(sc.x, sb.x, sb.y, C.x);
    }
    case 4u: {
      // the mist around the camera, as the trace's fog looking toward the bird
      let sc = sunColorAt(u.camPos.y);
      let tau = sunTauAt(u.camPos);
      let c = dot(normalize(u.birdRel), u.sunDir);
      let L = firstLight(sc, tau, c) + deepLight(lightGridAt(u.camPos), sc, tau, c);
      bProbe.mistL = vec4f(filmed(L, fogSat(-sigmaAt(u.camPos, u.camPos.y).y)), 1.0);
    }
    case 5u: { bProbe.mistAll = vec4f(roundLight(lightGridAt(bwp), sunColorAt(bh), sunTauAt(bwp)), 1.0); }
    default: {
      // distance to the sea of clouds the bird skims (heaps piled high above it and towers may be
      // entered): drives the gentle floor. The large billows as the bake makes them, along the sea's
      // slope, under the skin as cloudSDF draws it; far above, a bound as high as the 2 km level's
      // (past the lift's reach, flight/flight.js: within it, the start's dive was lifted at once)
      // Over the grown sea: the distance to what cloud lies lower than FREE over the sea's level, the skin's domes and all
      let bs = billowAt(bwp, 0);
      if (bs.x < 145.0) {
        let dm = macroAt(bwp, 0);
        var d = dm - 100.0;
        if (dm < 400.0) { d = cloudSkin(bwp, vec4f(dm, bs), C, 0.0, macroGrad(bwp, 0, dm)); }
        bProbe.floorD = vec4f(max(d, bh - (C.w + FREE)), 1.0, 0.0, 1.0);
        return;
      }
      var Cf = C;
      Cf.x = min(C.x, C.w + FREE);
      let gx = floorH(bwp.xz + vec2f(64.0, 0.0)) - floorH(bwp.xz - vec2f(64.0, 0.0));
      let gz = floorH(bwp.xz + vec2f(0.0, 64.0)) - floorH(bwp.xz - vec2f(0.0, 64.0));
      let cs = inverseSqrt(1.0 + (gx * gx + gz * gz) / (128.0 * 128.0));
      var b = (bh - (Cf.x + shellOf(C.y, 2, 0.0))) * cs;
      if (b <= 200.0) {
        let g = vec3f(-gx / 128.0, 1.0, -gz / 128.0) * cs;
        let wq = vec3f(bwp.x + u.origin.x, bh, bwp.z + u.origin.y);
        let s = C.y / 1.45;
        let d = billowed(billowed((bh - Cf.x) * cs, g, wq, 1.0, s, SEA_BS, BILLOWS1), g, wq, 1.0, s, SEA_BS, BILLOWS2);
        b = cloudSkin(vec3f(bwp.x, bh, bwp.z), vec4f(d, SEA_BS, 1.0, 0.0), Cf, 0.0, g);
      }
      bProbe.floorD = vec4f(b, 0.0, 0.0, 1.0);
    }
  }
}
