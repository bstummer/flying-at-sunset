// Hashes and the noises made of them: alligator noise (bumps with creases between), smooth value noise, a smooth minimum.

fn pcg3d(v0: vec3u) -> vec3u {
  var v = v0 * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> vec3u(16u);
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
const U32 = 1.0 / 4294967296.0;
// (per > 0: the lattice repeats after per cells, for a noise that tiles)
fn wrapi(c: vec3i, per: i32) -> vec3i {
  if (per <= 0) { return c; }
  return ((c % per) + per) % per;
}
fn cellHash(c: vec3i, per: i32, seed: i32) -> vec3u { return pcg3d(vec3u(wrapi(c, per) + vec3i(seed * 1013 + 4096))); }
// alligator noise: the largest of the cells' bumps minus the second, so bumps stand apart with creases between them
fn allig(p: vec3f, per: i32, seed: i32) -> f32 {
  let ip = vec3i(floor(p));
  let fp = p - floor(p);
  var m1 = 0.0;
  var m2 = 0.0;
  for (var k = -1; k <= 1; k++) { for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let h = cellHash(ip + o, per, seed);
    let r = vec3f(h) * U32;
    let val = 0.45 + 0.55 * f32(pcg3d(h).x) * U32;
    let d = length(vec3f(o) + r - fp);
    let w = val * (1.0 - smoothstep(0.0, 1.0, d));
    if (w > m1) { m2 = m1; m1 = w; } else if (w > m2) { m2 = w; }
  } } }
  return m1 - m2;
}
fn bumps(p: vec3f, per: i32, seed: i32) -> f32 { return min(allig(p, per, seed) * 1.9, 1.0); }
fn fbmA(p: vec3f, per: i32, seed: i32, oct: i32, gain: f32) -> f32 {
  var s = 0.0; var a = 1.0; var n = 0.0; var f = 1;
  for (var o = 0; o < oct; o++) {
    s += a * allig(p * f32(f), per * f, seed + o * 17);
    n += a; a *= gain; f *= 2;
  }
  return s / n;
}
// smooth value noise, three channels
fn vn3(p: vec3f, per: i32, seed: i32) -> vec3f {
  let ip = vec3i(floor(p));
  let f = p - floor(p);
  let w = f * f * (3.0 - 2.0 * f);
  var acc = vec3f(0.0);
  for (var k = 0; k <= 1; k++) { for (var j = 0; j <= 1; j++) { for (var i = 0; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let wt = mix(1.0 - w.x, w.x, f32(i)) * mix(1.0 - w.y, w.y, f32(j)) * mix(1.0 - w.z, w.z, f32(k));
    acc += wt * vec3f(cellHash(ip + o, per, seed)) * U32;
  } } }
  return acc;
}
fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = max(k - abs(a - b), 0.0) / max(k, 1e-6);
  return min(a, b) - h * h * k * 0.25;
}
