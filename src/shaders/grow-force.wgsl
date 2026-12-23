#include "chunks/grow.wgsl"

// The wind pushed: buoyancy, the small eddies the grid wears away (vorticity confinement), and small eddies stirred in where cloud
// and dry air mix, at its edge: strong enough to break a smooth head into billows, too small to tear it
fn curl(i: vec3i) -> vec3f {
  let a = textureLoad(tGrV, wrapN(i), 0); let x = textureLoad(tGrV, wrapN(i - vec3i(1, 0, 0)), 0); let y = textureLoad(tGrV, wrapN(i - vec3i(0, 1, 0)), 0); let z = textureLoad(tGrV, wrapN(i - vec3i(0, 0, 1)), 0);
  return vec3f((a.z - y.z) - (a.y - z.y), (a.x - z.x) - (a.z - x.z), (a.y - x.y) - (a.x - y.x));
}
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let i = vec3i(g); let t = u.now.x; let dt = u.now.y;
  var v = textureLoad(tGrV, g, 0).xyz; let c0 = textureLoad(tGrS, g, 0); let c1 = textureLoad(tGrS, wrapN(i - vec3i(0, 1, 0)), 0);
  v.y += dt * 0.5 * (c0.z + c1.z);
  let w = curl(i);
  let gx = vec3f(length(curl(i + vec3i(1, 0, 0))) - length(curl(i - vec3i(1, 0, 0))), length(curl(i + vec3i(0, 1, 0))) - length(curl(i - vec3i(0, 1, 0))), length(curl(i + vec3i(0, 0, 1))) - length(curl(i - vec3i(0, 0, 1))));
  v += u.how.y * dt * cross(gx / (length(gx) + 1e-3), w) / u.n.w * 10.0;
  let stir = u.how.z * (1.0 + 1.5 * u.how.w) * smoothstep(-0.4, 0.0, c0.w) * (1.0 - smoothstep(0.6, 1.6, c0.w)) * clamp(length(v) / 10.0, 0.0, 1.5);
  if (stir > 0.0) {
    let q = vec3f(g) + vec3f(u.sea.x, 0.0, u.sea.y) / u.n.w + vec3f(0.0, t * 0.02, 0.0); let a = t / 28.0; let h = u.now.z * 31.0;
    v += dt * stir * (vec3f(vn(q / 4.3 + vec3f(a, h, 0.0)), vn(q / 4.3 + vec3f(37.0, a, h)), vn(q / 4.3 + vec3f(h, 71.0, a))) - 0.5);
  }
  let top = u.n.y * u.n.w; v.y *= 1.0 - 0.1 * smoothstep(top - select(1500.0, 700.0, u.sea.z > 0.0), top - 200.0, f32(g.y) * u.n.w); if (g.y == 0u) { v.y = 0.0; }
  textureStore(oGrow, g, vec4f(v, 0.0));
}
