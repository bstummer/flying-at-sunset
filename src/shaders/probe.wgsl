#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/lightgrid.wgsl"
#include "chunks/probe.wgsl"
#include "chunks/exposure.wgsl"

// The probe: the light and cloud at the bird and around the camera (shaders/probe.js)

// (extinction, signed distance) at a point
fn sigmaAt(wp: vec3f) -> vec2f {
  let sh = shapeAt(wp, 0);
  let b = sh.x - shellOf(0.0) - lvMargin(0);
  if (b > 0.0) { return vec2f(0.0, b); }
  let sdf = cloudSDF(wp, sh, 0.0);
  return vec2f(densityFromSDF(sdf, wp, 0.6, 40.0, 0.0, edgeReach(wp, sh.y), 1.0) * SIGMA, sdf);
}
// the optical depth toward the sun at a point near the camera
fn pathAt(wp: vec3f) -> LightPath { let live = liveAt(wp, 0); return lightPath(wp, sigmaAt(wp).y, 0, live, 0.0, edgeReach(wp, live), 1.0); }
fn sunTauAt(wp: vec3f) -> f32 { return sunTau(pathAt(wp), tsvTau(wp, wp.y)); }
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
    let s = macroAt(p, levelAt(p.xz, t));
    if (s < 5.0 || p.y < SEA_BASE) { break; }
    t += max(0.9 * s, 5.0);
  }
  t -= log(fract(f32(k) * 0.61803399 + 0.5) * 0.98 + 0.01) / (LG_TURN * LG_SIGMA);
  let p = p0 + d * t;
  let l = levelAt(p.xz, t);
  let lp = lightPath(p, sceneSDF(p, l, 0.3), l, liveAt(p, l), 0.3, REACH.y, 0.0);
  return filmed(deepLight(lightGridAt(p), sunColorAt(p.y), sunTau(lp, tsvTau(p, p.y)), dot(d, u.sunDir), rimAt(t)), CLOUD_SAT);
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
  let ambSky = bAmb.up.rgb;
  switch wg.x {
    case 0u: {
      let far = tsvTau(bwp, bh);
      let lp = pathAt(bwp);
      let tau = sunTau(lp, far) - 0.4 * (lp.own + lp.other);
      let tr = exp(-tau);
      bProbe.sun = vec4f(sunColorAt(bh) * tr, tr);
    }
    case 1u: {
      let sb = sigmaAt(bwp);
      let occ = exp(-max(-sb.y, 0.0) / 150.0);
      bProbe.ambUp = vec4f(ambSky * 3.14159 * occ, occ);
    }
    case 3u: {
      let sc = sigmaAt(u.camPos);
      let sb = sigmaAt(bwp);
      // (how far the cloud is, for the flight: clear of it sigmaAt gives what the skipping may skip, half a kilometre less)
      bProbe.medium = vec4f(sc.x, sb.x, max(sb.y, macroAt(bwp, 0) - skinOut(0.0, 1)), sc.y);
    }
    case 4u: {
      // the mist around the camera, as the trace's fog looking toward the bird
      let sc = sunColorAt(u.camPos.y);
      let tau = sunTauAt(u.camPos);
      let c = dot(normalize(u.birdRel), u.sunDir);
      let L = firstLight(sc, tau, c, 1.0) + shaped(deepLight(lightGridAt(u.camPos), sc, tau, c, 1.0), 1.0, 0.0, soaked(tau), c, ambSky, 0.0);
      let deep = -sigmaAt(u.camPos).y;
      bProbe.mistL = vec4f(filmed(L * mix(goldenBy(L, u.camPos.y, c, bExpo.gain, 0.0), vec3f(1.0), smoothstep(0.0, OWN_SKIN, deep)), fogSat(deep)), 1.0);
    }
    case 5u: { bProbe.mistAll = vec4f(roundLight(lightGridAt(bwp), sunColorAt(bh), sunTauAt(bwp)), 1.0); }
    default: {
      // distance to the sea of clouds the bird skims (heaps piled high above it and towers may be
      // entered): drives the gentle floor: to what cloud lies lower than u.skimTop, the skin's domes and all
      let dm = macroAt(bwp, 0);
      var d = dm - 100.0;
      if (dm < 400.0) { d = cloudSkin(bwp, vec3f(dm, liveAt(bwp, 0), 0.0), 0.0, macroGrad(bwp, 0, dm)); }
      bProbe.floorD = vec4f(max(d, bh - u.skimTop), 0.0, 0.0, 1.0);
    }
  }
}
