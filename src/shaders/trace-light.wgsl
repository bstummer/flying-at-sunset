#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/lightgrid.wgsl"
#include "chunks/samples.wgsl"

// The light of the trace's samples (shaders/trace.js): the sun's first scattering there, its shadow through every cloud the
// march, the sun map and the shadow volume see, as far in as the medium shows; the deep light, from the grid, as it falls on
// the way its cloud faces there (trace-face.wgsl, before it); and how much of the
// sunlight gets there (soaked), by which the billows shape the deep light (trace-sum.wgsl)
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= min(bLitCount[0], LIT_MOST)) { return; }
  let a = bLit[2u * i];
  let b = bLit[2u * i + 1u];
  let dir = rayDir(litPixel(a));
  let cosT = dot(dir, u.sunDir);
  let t = bitcast<f32>(a.w);
  let wp = alongRay(dir, t);
  let wpL = alongRay(dir, bitcast<f32>(b.x));
  let skin = unpack2x16float(b.y);
  let edge = unpack2x16float(b.z);
  let lv = levelAt(wp.xz, t);
  // (where two levels mix, through the one that has more of it: where the other has open air the cloud was bright all through)
  let lvL = select(lv, lv + 1, nextLevel(wp.xz, lv, t) > 0.5);
  // (through the domes, near the camera, for every sample alike: with them for a cloud's first two alone, the light jumped where a sample went
  // from second to third: thin flakes with hard edges on near clouds, and dull crests)
  gFine = i32(round(3.0 * (1.0 - smoothstep(6000.0, 10000.0, t))));
  let lp = lightPath(wpL, skin.x, lvL, skin.y, DETAIL_PIX * t * u.pix * (1.0 / 52.0), edge.x, 1.0 - smoothstep(FRAY_NEAR.x, FRAY_NEAR.y, t));
  let sc = sunColorAt(wp.y);
  let far = tsvTau(wpL, wpL.y);
  let tau = sunTau(lp, far);
  let deep = deepTau(tau, lp, far, lvL);
  let f1 = filmed(firstLight(sc, tau, cosT, rimAt(t)), CLOUD_SAT);
  let way = unpack4x8snorm(bLitFace[2u * a.z + 1u]).xyz;
  let dl = deepLight(turned(lightGridAt(wpL), way, sc, 1.0), sc, deep, cosT, rimAt(t));
  bLitOut[i] = vec4u(pack2x16float(f1.rg), pack2x16float(vec2f(f1.b, soaked(deep))), pack2x16float(dl.rg), pack2x16float(vec2f(dl.b, 0.0)));
}
