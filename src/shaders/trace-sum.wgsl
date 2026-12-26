#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/lightgrid.wgsl"
#include "chunks/facing.wgsl"
#include "chunks/samples.wgsl"
#include "chunks/exposure.wgsl"

// The light of a ray's samples, added onto what the march made of it (shaders/trace.js): from its last sample back, each by how
// much of its light the ray takes, through the air before it. With a colour film's saturation: golden-hour orange on the lit
// faces, the sky's blue in the shade; the sun's part of a ray's light goes from rose to cream by how bright it is (golden, chunks/lightgrid.wgsl); the air's veil keeps the sky's own colour.
override DBG = false;
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let dir = rayDir(pos.xy);
  let cosT = dot(dir, u.sunDir);
  var L = vec3f(0.0);
  var C = vec3f(0.0);     // (the clouds' light without the air, how much the ray takes of it, and where its first sample is)
  var all = vec2f(0.0);
  var t = 0.0;
  var n = bLitLast[u32(pos.x) + u32(u.res.x) * u32(pos.y)];
  for (var k = 0; k < 360 && n > 0u; k++) {
    let i = n - 1u;
    let a = bLit[2u * i];
    let o = bLitOut[i];
    let ba = unpack2x16float(o.y);
    let takes = unpack2x16float(bLitW[i]);
    var f1 = vec3f(unpack2x16float(o.x), ba.x);
    let faces = facing(unpack2x16float(bLitFace[2u * a.z]), ba.y, bitcast<f32>(a.w));
    var dl = filmed(shaped(vec3f(unpack2x16float(o.z), unpack2x16float(o.w).x), faces, unpack2x16float(bLit[2u * i + 1u].z).y, ba.y, cosT, bAmb.up.rgb, bitcast<f32>(a.w)), CLOUD_SAT);
    if (DBG && u.dbgMode == 5) { dl *= 0.0; }
    if (DBG && u.dbgMode >= 6) { f1 *= 0.0; }
    t = bitcast<f32>(a.w);
    let l = takes.x * f1 + takes.y * dl;
    C += l;
    all += takes;
    L += l * airT(t, u.camPos.y, dir.y, u.hazeK);
    n = a.y;
  }
  if (!DBG) { L *= goldenBy(C / max(max(all.x, all.y), 1e-4), alongRay(dir, t).y, cosT, bExpo.gain, t); }
  return vec4f(L, 0.0);
}
