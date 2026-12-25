#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's source (shaders/light.js): each cell's light as a source, the radiance it scatters toward any
// direction in the similar cloud (the diffuse light and the cell's share of the beam, evenly), weighted by its extinction (a), so that what
// lies between cells at the cloud's edge has the cloud's light, not one blended with the open air's nothing
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = cellOf(id.x);
  let sg = max(bLgSig[i], 0.0);
  let c = nodeOf(i);
  if (sg < LG_THR) { textureStore(oEmit, c.xzy, vec4f(0.0, 0.0, 0.0, sg)); return; }
  let p = gridPoint(c);
  let tc = bLgBeam[i].y;
  textureStore(oEmit, c.xzy, vec4f(sg * (bLgPhi[i].rgb + sunAt(p.y) * tc) / PI4, sg));
}
