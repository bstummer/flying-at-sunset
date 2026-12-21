#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's source (shaders/light.js): each cell's light as a source, the radiance it scatters toward any
// direction in the similar cloud (the diffuse light and the cell's share of the beam, evenly)
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = cellOf(id.x);
  if (i == 0xffffffffu) { return; }
  let sg = bLgSig[i];
  if (sg < LG_THR) { bLgSrc[i] = 0u; return; }
  let p = gridPoint(nodeOf(i));
  let tc = bLgBeam[i].y;
  bLgSrc[i] = packLight((bLgPhi[i].rgb + sunAt(p.y) * tc) / PI4);
}
