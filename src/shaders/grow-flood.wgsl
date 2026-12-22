#include "chunks/grow.wgsl"

// What hangs together with the sea of clouds (bGrD: 1), from the cloud's foot on: a line of cells an invocation, there and back (how.x: along x, up, z;
// 3 the start: the cloud under layer how.y within how.z cells of the middle; 4 the end: cloud cut off, up in dry air, goes)
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) g: vec3u) {
  let m = vec3i(u.lv.xyz); let op = i32(u.how.x); let a = select(op, 1, op > 2); let st = array<i32, 3>(1, m.x, m.x * m.y);
  let b = select(0, 1, a == 0); let c = select(2, 1, a == 2); if (i32(g.x) >= m[b] || i32(g.y) >= m[c]) { return; }
  let k0 = i32(g.x) * st[b] + i32(g.y) * st[c]; let n = m[a]; let s = st[a];
  if (op == 3) { let near = length(vec2f(g.xy) + 0.5 - 0.5 * vec2f(u.lv.xz)) < u.how.z; for (var i = 0; i < n; i++) { let k = k0 + i * s; bGrD[k] = select(0.0, 1.0, near && bGrP[k] < 0.0 && f32(i) < u.how.y); } return; }
  if (op == 4) { for (var i = 0; i < n; i++) { let k = k0 + i * s; if (bGrP[k] < 0.0 && bGrD[k] < 0.5) { bGrP[k] = 0.5; } } return; }
  var on = false;
  for (var i = 0; i < n; i++) { let k = k0 + i * s; on = bGrP[k] < 0.0 && (on || bGrD[k] > 0.5); if (on) { bGrD[k] = 1.0; } }
  on = false;
  for (var i = n - 1; i >= 0; i--) { let k = k0 + i * s; on = bGrP[k] < 0.0 && (on || bGrD[k] > 0.5); if (on) { bGrD[k] = 1.0; } }
}
