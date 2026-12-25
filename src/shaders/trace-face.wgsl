#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/facing.wgsl"
#include "chunks/samples.wgsl"

// How each cloud a ray of the trace meets faces the light, and which way it faces (chunks/facing.wgsl; two numbers of bLitFace a sample), at its first lit sample (shaders/trace.js)
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= min(bLitCount[1], LIT_MOST)) { return; }
  let i = bLitFirst[id.x];
  let a = bLit[2u * i];
  let b = bLit[2u * i + 1u];
  let t = bitcast<f32>(a.w);
  // (at the surface, where the ray comes in: the first sample lies anywhere up to tens of metres in where a near cloud's edge is frayed, and what it
  // faced went by that, patches with hard edges)
  let at = unpack2x16float(b.w);
  let wp = alongRay(rayDir(litPixel(a)), t - at.x);
  let lv = levelAt(wp.xz, t);
  let f = facesAt(wp, 0.0, lv, nextLevel(wp.xz, lv, t), unpack2x16float(b.y).y, DETAIL_PIX * t * u.pix * (1.0 / 52.0), at.y, t);
  bLitFace[2u * i] = pack2x16float(f.light);
  bLitFace[2u * i + 1u] = pack4x8snorm(vec4f(f.way, 0.0));
}
