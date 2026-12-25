#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"

// The grid of the air's shade (shaders/air.js): a column of it an invocation, from the camera out
const PARTS = 2;   // samples a slice

// how much of the sunlight gets to the air at p (render space, p.y the height). (One tap a level: the grid is no finer.)
fn sunAt(p: vec3f) -> f32 {
  let wF = sunMapW(p.xz);
  var s = 0.0;
  if (wF > 0.0) { s = wF * textureSampleLevel(tSunMap, sRep, smUVW(u.smA, u.smB, p.xz, p.y, 0.0), 0.0).r; }
  if (wF >= 1.0) { return s; }
  let wC = (1.0 - wF) * sunMapCW(p.xz);
  if (wC > 0.0) { s += wC * exp(-sunMapCAt(p.xz, p.y, 0.0)); }
  let left = 1.0 - wF - wC;
  if (left > 0.001) { s += left * exp(-tsvTau(p, p.y).y); }
  return s;
}
@compute @workgroup_size(8, 8, 1) fn cs(@builtin(global_invocation_id) g: vec3u) {
  let ndc = (vec2f(g.xy) + 0.5) / vec2f(AIR_W, AIR_H) * 2.0 - 1.0;
  let dir = normalize(u.camFwd + ndc.x * u.tanHalf.x * u.camRight + ndc.y * u.tanHalf.y * u.camUp);
  let h0 = u.camPos.y;
  var before = 0.0;   // the air's light up to here, of the light it takes
  var shade = 0.0;    // what of it is missing
  for (var k = 0; k < i32(AIR_D); k++) {
    for (var j = 0; j < PARTS; j++) {
      let at = (vec2f(f32(k)) + (vec2f(f32(j)) + vec2f(0.5, 1.0)) / f32(PARTS)) / AIR_D;
      let t = AIR_FAR * at * at;
      let upTo = 1.0 - luma(airT(t.y, h0, dir.y, u.hazeK));
      let rel = dir * t.x;
      let p = vec3f(u.camPos.x + rel.x, h0 + rel.y + dot(rel.xz, rel.xz) * INV2R, u.camPos.z + rel.z);
      if (p.y < CLOUD_TOP) { shade += (upTo - before) * (1.0 - sunAt(p)); }
      before = upTo;
    }
    textureStore(oAir, vec3u(g.xy, u32(k)), vec4f(shade, 0.0, 0.0, 0.0));
  }
}
