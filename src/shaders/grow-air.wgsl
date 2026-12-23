#include "chunks/grow.wgsl"

// The ground's warm damp patches (SEA: a tile's map and small patches all over it), a slow rain-out, then how buoyant the air is (z)
// and what of it is cloud (w: its water, g/kg; under 0 how far it is from any): water that condenses warms the air it is in, and lifts it on
override SEA = false;
fn pif(z: f32) -> f32 { return 1.0 - z / 30703.0; }
fn qsat(T: f32, pi: f32) -> f32 { return 1000.0 * 3.8 / (1000.0 * pow(pi, 3.5)) * exp(17.27 * (T - 273.15) / (T - 35.86)); }
fn condense(thl: f32, qt: f32, z: f32) -> f32 {
  let pi = pif(z); var qc = 0.0;
  for (var i = 0; i < 4; i++) { let T = (thl + 2.49 * qc / pi) * pi; let qs = qsat(T, pi); qc = max(qc + (qt - qc - qs) / (1.0 + 2.49 * qs * 5420.0 / (T * T)), 0.0); }
  return qc;
}
// (where it is in the tile's map, whose outermost cells lie round it)
fn mapAt(p: vec2f) -> vec4f { let n = vec2f(textureDimensions(tGrMap)); return textureSampleLevel(tGrMap, sLin, (p / (u.n.xz * u.n.w) * (n - 2.0) + 1.0) / n, 0.0); }
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) g0: vec3u) {
  let g = g0 + vec3u(0u, 0u, u32(u.size.w)); let x = (vec3f(g) + 0.5) * u.n.w; let z = x.y; var a = textureLoad(tGrS, g, 0).xy; let t = u.now.x; let dt = u.now.y;
  if (SEA) {
    if (z < 260.0) {
      let q = x.xz + u.sea.xy; let m = mapAt(x.xz); let w = 0.42 + 0.85 * smoothstep(-100.0, 1100.0, m.g);
      let n = (0.2 + 1.5 * vn(vec3f(q.x / 700.0, t / 260.0, q.y / 700.0) + u.now.z)) * (0.35 + 1.3 * vn(vec3f(q.x / 300.0, t / 110.0, q.y / 300.0) + 9.0));
      a = max(a, mix(a, vec2f(1.5, 1.7) * w * n, dt / 45.0));
    }
  } else {
    if (z < 450.0 && u.how.w == 0.0) {
      // (a patch: its middle x, z, its radius, how strong it is; when it comes, when it goes)
      var w = 0.0; let W = u.n.xyz * u.n.w;
      for (var i = 0; i < i32(u.now.w); i++) {
        let b = bGrAt[2 * i]; let c = bGrAt[2 * i + 1]; var d = abs(x.xz - b.xy); d = min(d, W.xz - d);
        w = max(w, b.w * exp(-dot(d, d) / (b.z * b.z)) * smoothstep(c.x, c.x + 90.0, t) * (1.0 - smoothstep(c.y - 90.0, c.y, t)));
      }
      let n = 0.35 + 1.3 * vn(vec3f(x.x / 330.0, t / 75.0, x.z / 330.0) + u.now.z) * (0.5 + vn(vec3f(x.x / 140.0, t / 40.0, x.z / 140.0) + 9.0));
      a = max(a, mix(a, vec2f(1.5, 1.7) * w * n, dt / 45.0));
    }
    // (the open sky at the box's sides: what a head sends out ends there, and doesn't come in again across from it)
    let e = min(vec2f(g.xz) + 0.5, u.n.xz - vec2f(g.xz) - 0.5) * u.n.w; a *= 1.0 - (1.0 - smoothstep(200.0, 1000.0, min(e.x, e.y))) * min(dt / 60.0, 1.0);
    // (an old cloud dries, its foot in the sea of clouds last)
    a.y -= u.how.w * dt * 1.1e-3 * smoothstep(1100.0, 2600.0, z) * (0.4 + 1.2 * vn(x / 420.0 + u.now.z));
  }
  let qt = max(a.y + qE(z), 0.0); let thl = a.x + thE(z); let qc = condense(thl, qt, z); let rain = max(qc - 1.8, 0.0) * dt / 500.0; a.y -= rain; a.x += 2.49 * rain / pif(z);
  // (the sea's open air is cloud itself under the lid)
  var qo = 0.0; if (SEA && z < u.sea.z + 200.0) { qo = condense(thE(z), qE(z), z); } let tho = thE(z) + 2.49 * qo / pif(z);
  let th = thl + 2.49 * qc / pif(z); let B = 9.81 * ((th - tho) / tho + 0.61e-3 * (qt - qc - qE(z) + qo) - 1e-3 * (qc - qo));
  let pi = pif(z); let T0 = thl * pi; let qs0 = qsat(T0, pi); let ex = (qt - qs0) / (1.0 + 2.49 * qs0 * 5420.0 / (T0 * T0));
  textureStore(oGrow, g, vec4f(a, B * (1.0 - 0.75 * u.how.w * step(0.0, B)), select(max(ex, -2.0), qc, qc > 0.0)));
}
