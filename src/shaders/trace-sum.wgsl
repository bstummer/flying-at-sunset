#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/lightgrid.wgsl"
#include "chunks/facing.wgsl"
#include "chunks/samples.wgsl"

// The light of a ray's samples, added onto what the march made of it (shaders/trace.js): from its last sample back, each by how
// much of its light the ray takes, through the air before it. With a colour film's saturation: golden-hour orange on the lit
// faces, the sky's blue in the shade; the air's veil keeps the sky's own colour.
override DBG = false;
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let dir = rayDir(pos.xy);
  let cosT = dot(dir, u.sunDir);
  var L = vec3f(0.0);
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
    L += (takes.x * f1 + takes.y * dl) * airT(bitcast<f32>(a.w), u.camPos.y, dir.y, u.hazeK);
    n = a.y;
  }
  return vec4f(L, 0.0);
}
