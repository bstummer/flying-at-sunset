#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// How far each cell of open air is from the nearest with cloud in it (shaders/light.js), in cells along the farthest axis, up to LG_GAP: what the rays of the
// beam and the gather may skip. An axis a dispatch (u.how.y: along x, then z, then up), each from what the last found; the two between lie in a buffer nobody
// needs yet, and it ends under 0 in the cell's extinction, which is none.
fn found(axis: u32, j: u32) -> i32 {
  if (axis == 0u) { return select(LG_GAP, 0, bLgSig[j] > 0.0); }
  if (axis == 1u) { return i32(bLgGat[7u * j + 2u]); }
  return i32(bLgGat[7u * j + 1u]);
}
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let axis = u32(u.how.y);
  let i = cellOf(id.x);
  let n = lgDims();
  let c = nodeOf(i);
  let k = select(select(1u, 2u, axis == 1u), 0u, axis == 0u);    // (x, z, up)
  let stride = select(select(n.x * n.z, n.x, axis == 1u), 1u, axis == 0u);
  var best = found(axis, i);
  for (var r = 1; r < best; r++) {
    if (i32(c[k]) >= r) { best = min(best, max(r, found(axis, i - u32(r) * stride))); }
    if (i32(c[k]) + r < i32(n[k])) { best = min(best, max(r, found(axis, i + u32(r) * stride))); }
  }
  if (axis == 0u) { bLgGat[7u * i + 2u] = u32(best); }
  else if (axis == 1u) { bLgGat[7u * i + 1u] = u32(best); }
  else if (best > 0) { bLgSig[i] = -f32(best); }
}
