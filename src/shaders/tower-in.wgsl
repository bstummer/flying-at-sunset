#include "chunks/common.wgsl"
#include "chunks/bakepass.wgsl"

// A grown tower (render/towers.js) put into NOUT slices of the bake's scratch volume, in place of the bubbles the world has for it: the
// nearer of its surface and what is there, a soft seam between them; on it the billows' size says a tower's (under 145 m: chunks/cloud.wgsl), their
// liveliness is the air's as it grew. Its foot follows the sea it stands in, up and down, and goes down into it.
struct Slices {
  @location(0) o0: vec4f,
  @location(1) o1: vec4f,
  @location(2) o2: vec4f,
  @location(3) o3: vec4f,
}
// (p: x and z in the world, y over the tower's sea; sea: how much higher the sea is there than at its middle)
fn towerAt(p: vec3f, sea: f32) -> vec2f {
  let y = p.y - sea * (1.0 - smoothstep(0.0, 3000.0, p.y)); let r = (p.xz - u.simO.xz) / (1.0 + u.simT.z * (0.5 - clamp(y / u.simT.w, 0.0, 1.0)));   // (its taper: render/grow.js)
  let q = vec3f((r.x * u.simT.x + r.y * u.simT.y) / u.simS.x + 0.5, (y - u.simS.w) / u.simS.y, (-r.x * u.simT.y + r.y * u.simT.x) / u.simS.z + 0.5);
  let c = clamp(q, vec3f(0.006), vec3f(0.994)); let s = textureSampleLevel(tSim, sLin, c, 0.0).rg; let out = (q - c) * u.simS.xyz;
  return vec2f((s.r * 2.0 - 1.0) * u.simO.w + length(vec3f(out.x, max(out.y, 0.0), out.z)), s.g);
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let c = vec2i(pos.xy); let f = c - u.margin; let hb = textureLoad(tCol, (u.tex0 + f + u.n) % u.n, 0).a; let sea = clamp(hb - u.simO.y, -1200.0, 1200.0);
  var v: array<vec4f, NOUT>;
  for (var k = 0; k < NOUT; k++) {
    v[k] = ldB(vec3i(c, u.z0 + k));
    let s = towerAt(vec3f(u.org.x + (f32(f.x) + 0.5) * u.cellH, (f32(u.z0 + k) + 0.5) * u.cellV - u.simO.y, u.org.y + (f32(f.y) + 0.5) * u.cellH), sea);
    if (s.x < v[k].x + 100.0) { let h = max(100.0 - abs(s.x - v[k].x), 0.0) / 100.0; let near = s.x < v[k].x; v[k].x = max(min(s.x, v[k].x) - 25.0 * h * h, -u.maxD); if (near) { v[k].y = 100.0; v[k].z = s.y; } }
  }
  return Slices(v[0], v[1], v[2], v[3]);
}
