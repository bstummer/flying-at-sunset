#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/facing.wgsl"
#include "chunks/samples.wgsl"

// How each cloud a ray of the trace meets faces the light (chunks/facing.wgsl), at its first lit sample (shaders/trace.js)
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= min(bLitCount[1], LIT_MOST)) { return; }
  let i = bLitFirst[id.x];
  let a = bLit[2u * i];
  let b = bLit[2u * i + 1u];
  let t = bitcast<f32>(a.w);
  let wp = alongRay(rayDir(litPixel(a)), t);
  let lv = levelAt(wp.xz, t);
  let at = unpack2x16float(b.w);
  bLitFace[i] = pack2x16float(facesAt(wp, at.x, lv, nextLevel(wp.xz, lv, t), unpack2x16float(b.y).y, DETAIL_PIX * t * u.pix * (1.0 / 52.0), at.y, t));
}
