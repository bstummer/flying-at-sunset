#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's diffusion (shaders/light.js): a sweep of red-black over-relaxation (u.how.x; the parity u.how.y) of
// the diffusion equation between cells, the sun's beam its source (what it loses in the cell), Marshak's condition on
// faces to open air: the light into a face the open sky's, or once gathered, what the air cell beside it gathered from
// the hemisphere the face looks into (a crease between lit billows lights them, a shaded one doesn't). Past the grid's
// sides the cloud goes on (no light through them); over its top open air; under its bottom the sea's base, where no
// light comes back.
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = cellOf(id.x);
  if (i == 0xffffffffu) { return; }
  let c = nodeOf(i);
  if (((c.x + c.y + c.z) & 1u) != u32(u.how.y)) { return; }
  let sg = bLgSig[i];
  if (sg < LG_THR) { return; }
  let h = u.lgO.w;
  let p = gridPoint(c);
  let D = diffusion(sg);
  let n = vec3i(lgDims());
  var num = sunAt(p.y) * bLgBeam[i].x * sg * (1.0 - LIGHT_G);
  var den = 0.0;
  let kb = 1.0 / (h * (h / (2.0 * D) + 2.0));
  for (var k = 0u; k < 6u; k++) {
    let nn = faceNormal(k);
    let nc = vec3i(c) + vec3i(nn);
    let yn = p.y + nn.y * h;
    if (any(nc < vec3i(0)) || any(nc >= n)) {
      if (k / 2u != 1u) { continue; }
      num += kb * 4.0 * faceJ(k, yn);
      den += kb;
      continue;
    }
    let j = idxOf(vec3u(nc));
    let sj = bLgSig[j];
    if (sj >= LG_THR) {
      let kk = 2.0 / (1.0 / D + 1.0 / diffusion(sj)) / (h * h);
      num += kk * bLgPhi[j].rgb;
      den += kk;
    } else {
      num += kb * 4.0 * faceJAt(k, j, yn);
      den += kb;
    }
  }
  bLgPhi[i] = vec4f(mix(bLgPhi[i].rgb, num / den, u.how.x), 0.0);
}
