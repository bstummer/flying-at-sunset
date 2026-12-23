#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"

// Where each ray of the trace first meets a cloud (m; past every cloud: 1e9), found by a pass of its own (shaders/trace.js): a
// small shader, where in the trace's, among the light's, each of these steps cost a GPU half again as much. Nothing for a camera
// in cloud (the trace marches its own cloud first).
// Strides up to 1.6 times how far it is likely clear (the large shapes' distance less half of what the skin could rise over them;
// beside them the skin's own), taken back where the clear spheres at a stride's two ends don't meet: something could stand between
// (Keinert et al., "Enhanced Sphere Tracing"). By strides past the distance without that, rays hopped over an outline's billows on
// some rows and met them on others: combs of horizontal teeth.
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= vec2u(u.res))) { return; }
  let n = u32(ceil(u.res.x / 8.0));
  let start = bTile[id.x / 8u + n * (id.y / 8u)];
  var t = firstCloud(vec2f(id.xy) + 0.5, start);
  if (t < 0.0) { t = firstCloud(vec2f(id.xy) + 0.5, 2.4); }   // (in cloud already there: from the camera)
  bHit[id.x + u32(u.res.x) * id.y] = t;
}
fn firstCloud(frag: vec2f, start: f32) -> f32 {
  let ndc = (frag + u.jitter) / u.res * 2.0 - 1.0;
  let dir = normalize(u.camFwd + ndc.x * u.tanHalf.x * u.camRight + ndc.y * u.tanHalf.y * u.camUp);
  let h0 = u.camPos.y;
  var tEnd = 250000.0;
  {
    let a = INV2R;
    let b = dir.y;
    let D = b * b - 4.0 * a * (h0 - CLOUD_TOP);
    if (D > 0.0) { tEnd = min(tEnd, (-b + sqrt(D)) / (2.0 * a)); }
    let D1 = b * b - 4.0 * a * (h0 - SEA_BASE);
    if (b < 0.0 && D1 > 0.0) { tEnd = min(tEnd, (-b - sqrt(D1)) / (2.0 * a)); }
  }
  var t = start;
  var tPrev = t;       // the last point in the air: how far off the cloud, how far it was likely clear, and whether the stride there was taken back
  var dPrev = -1.0;
  var rPrev = 0.0;
  var back = false;
  var skim = 0;        // how many strides on end it has been near a surface
  var tIn = 0.0;       // the nearest point known to be inside, while the surface is located
  var dIn = 0.0;
  var nRef = 0;
  var side = 0;
  for (var i = 0; i < 300; i++) {
    if (t >= tEnd) { return 1e9; }
    let rel = dir * t;
    let h = h0 + rel.y + dot(rel.xz, rel.xz) * INV2R;
    var wp = u.camPos + rel;
    wp.y = h;
    let pix = t * u.pix;
    // (a stride's floor: a twentieth of a pixel, more the longer the ray skims a surface, as a few such rays kept every
    // ray a GPU takes with them waiting. By a third to half of one, rays hopped over far clouds' thin rims or met them by chance:
    // teeth and holes along every far edge, others each frame)
    let floorT = pix * (0.05 + 0.05 * f32(max(skim - 12, 0)));
    let lod = DETAIL_PIX * pix * (1.0 / 52.0);
    let lv = levelAt(wp.xz, t);
    let w = nextLevel(wp.xz, lv, t);
    let C = colAt(wp.xz, lv);
    let dl = macroAt(wp, lv);
    let dm = mixedIn(dl, wp, lv, w);
    if (nRef == 0) {
      let shell = shellMixed(C.y, lv, lod, w);
      if (dm > 1.5 * shell) {
        let rad = dm - 0.45 * shell;
        if (!back && t - tPrev > rPrev + rad + 2.0 * floorT) { t = tPrev + max(rPrev, floorT); back = true; continue; }
        tPrev = t; dPrev = rad; rPrev = rad; skim = select(0, skim + 1, rad < 8.0 * pix);
        t += max(rad * select(1.6, 0.9, back), floorT);
        back = false;
        continue;
      }
    }
    gAir = nRef == 0;
    let d = cloudAt(wp, h, vec4f(dl, billowAt(wp, lv)), C, lod, w);
    if (nRef > 0) {
      if (d > 0.0) { tPrev = t; dPrev = d; if (side == 1) { dIn *= 0.5; } side = 1; }
      else { tIn = t; dIn = d; if (side == 2) { dPrev *= 0.5; } side = 2; }
      nRef--;
      t = tPrev + (tIn - tPrev) * dPrev / max(dPrev - dIn, 1e-3);
      if (nRef == 0 || tIn - tPrev < max(0.19 * pix, 1.0)) { return t; }
      continue;
    }
    if (!back && t - tPrev > rPrev + 0.95 * abs(d) + 2.0 * floorT) { t = tPrev + max(rPrev, floorT); back = true; continue; }
    if (d > 0.0) {
      tPrev = t; dPrev = d; rPrev = 0.95 * d; skim = select(0, skim + 1, d < 8.0 * pix);
      t += max(d * select(1.4, 0.7, back), floorT);
      back = false;
      continue;
    }
    // (the surface within the last stride: Illinois regula falsi)
    if (dPrev <= 0.0) { return select(t, -1.0, start > 2.4); }
    tIn = t; dIn = d; nRef = 3; side = 0;
    t = tPrev + (t - tPrev) * dPrev / max(dPrev - d, 1e-3);
  }
  return t;
}
