#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/ambient.wgsl"
#include "chunks/probe.wgsl"
#include "chunks/sealit.wgsl"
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
fn floorH(xz: vec2f) -> f32 { let C = colAt(xz, 0); return min(C.x, C.w + 330.0); }
// One workgroup per field of Probe: they cost very differently, and none waits for another.
@compute @workgroup_size(1) fn cs(@builtin(workgroup_id) wg: vec3u) {
  let bwp = u.camPos + u.birdRel;
  let bh = bwp.y;
  let C = colAt(bwp.xz, 0);
  let ambSky = bAmb.up.rgb;
  switch wg.x {
    case 0u: {
      let far = tsvTau(bwp, bh);
      let bb = billowAt(vec3f(bwp.x, bh, bwp.z), 0);
      let lp = lightPath(bwp, bh, sigmaAt(bwp, bh).y, 0, C, bb, 0.0, edgeReach(bwp, bb.y), 1.0);
      let tau = (lp.own + lp.other) * 0.6 + far.x + beyond(lp, far);
      let tr = exp(-tau);
      bProbe.sun = vec4f(sunColorAt(bh) * tr, tr);
    }
    case 1u: {
      let sb = sigmaAt(bwp, bh);
      let occ = exp(-max(-sb.y, 0.0) / 150.0);
      bProbe.ambUp = vec4f(ambSky * 3.14159 * occ, occ);
    }
    case 2u: {
      // light from the sea of clouds below, sunlit or in shadow: the irradiance of a lower half sky
      // of its radiance
      bProbe.ambDn = vec4f(seaBounce(seaLitBelow(bwp.xz, bh - C.x), u.ambSea, ambSky) * 3.14159, 1.0);
    }
    case 3u: {
      let sc = sigmaAt(u.camPos, u.camPos.y);
      let sb = sigmaAt(bwp, bh);
      bProbe.medium = vec4f(sc.x, sb.x, sb.y, C.x);
    }
    case 4u: {
      // in-cloud mist radiance around the camera (same light model as the cloud volume)
      let scam = sigmaAt(u.camPos, u.camPos.y);
      let depth = max(-scam.y, 0.0);
      let bc = billowAt(u.camPos, 0);
      let lp = lightPath(u.camPos, u.camPos.y, scam.y, 0, colAt(u.camPos.xz, 0), bc, 0.0, edgeReach(u.camPos, bc.y), 1.0);
      let far = tsvTau(u.camPos, u.camPos.y);
      let sunL = sunColorAt(u.camPos.y) * sunScatter(lp, far, phaseOctaves(0.3), 1.0, depth);
      bProbe.mistL = vec4f(sunL * CLOUD_SUN_GAIN + ambSky * (AMB_K * CLOUD_SKY_GAIN * 0.75 * mix(0.5, 1.0, exp(-profileDepth(depth) / 55.0))), 1.0);
    }
    default: {
      // distance to the sea of clouds the bird skims (heaps piled high above it and towers may be
      // entered): drives the gentle floor. The large billows as the bake makes them, along the sea's
      // slope, under the skin as cloudSDF draws it; far above, a bound as high as the 2 km level's
      // (past the lift's reach, flight/flight.js: within it, the start's dive was lifted at once)
      var Cf = C;
      Cf.x = min(C.x, C.w + 330.0);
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
