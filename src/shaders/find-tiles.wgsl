#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"

// How far it is clear for all the rays of a block of 8 x 8 (m): one march along the block's middle ray, by spheres that hold the
// block's whole cone, until one no longer does. find.wgsl's rays go on from there (shaders/trace.js).
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = vec2u(ceil(u.res / 8.0));
  if (any(id.xy >= n)) { return; }
  let ndc = ((vec2f(id.xy) + 0.5) * 8.0 + u.jitter) / u.res * 2.0 - 1.0;
  let dir = normalize(u.camFwd + ndc.x * u.tanHalf.x * u.camRight + ndc.y * u.tanHalf.y * u.camUp);
  let h0 = u.camPos.y;
  let cone = 6.0 * 2.0 * u.tanHalf.y / u.res.y;   // (the block's half diagonal, 5.7 pixels)
  var t = 2.4;
  var clear = 2.4;
  for (var i = 0; i < 80; i++) {
    if (t > 60000.0) { break; }
    let rel = dir * t;
    let h = h0 + rel.y + dot(rel.xz, rel.xz) * INV2R;
    var wp = u.camPos + rel;
    wp.y = h;
    let lod = DETAIL_PIX * cone * t * (1.0 / 312.0);
    let lv = levelAt(wp.xz, t);
    let w = nextLevel(wp.xz, lv, t);
    let C = colAt(wp.xz, lv);
    let dl = macroAt(wp, lv);
    let dm = mixedIn(dl, wp, lv, w);
    let shell = shellMixed(C.y, lv, lod, w);
    var rad = dm - 0.45 * shell;
    if (dm <= 1.5 * shell) { gAir = true; rad = 0.9 * cloudAt(wp, h, vec4f(dl, billowAt(wp, lv)), C, lod, w); }
    let free = rad - cone * t;
    if (free < 0.25 * cone * t + 4.0) { break; }
    clear = t;
    t += 0.8 * free;
  }
  bTile[id.x + n.x * id.y] = clear;
}
