#include "chunks/common.wgsl"
#include "chunks/bakepass.wgsl"
#include "chunks/ground.wgsl"

// A tower (render/towers.js) put into NOUT slices of the bake's scratch volume: its own grown shape, or, until that is, one of the stock's: the
// nearer of its surface and what is there, a soft seam between them, and the liveliness of the air as it grew. Its foot follows the sea it stands in,
// up and down, and goes down into it.
struct Slices {
  @location(0) o0: vec2f,
  @location(1) o1: vec2f,
  @location(2) o2: vec2f,
  @location(3) o3: vec2f,
}
// (p: x and z in the world, y over the tower's sea; sea: how much higher the sea is there than at its middle)
fn towerAt(p: vec3f, sea: f32) -> vec2f {
  let y = p.y - sea * (1.0 - smoothstep(0.0, 3000.0, p.y)); let r = (p.xz - u.simO.xz) / (1.0 + u.simT.z * (0.5 - clamp(y / u.simT.w, 0.0, 1.0)));   // (its taper: render/grow.js)
  let q = vec3f((r.x * u.simT.x + r.y * u.simT.y) / u.simS.x + 0.5, (y - u.simS.w) / u.simS.y, (-r.x * u.simT.y + r.y * u.simT.x) / u.simS.z + 0.5);
  let c = clamp(q, vec3f(u.simK.z), vec3f(1.0 - u.simK.z)); let s = textureSampleLevel(tSim, sLin, vec3f(c.xy, u.simL.x + c.z * u.simL.y), 0.0).rg; let out = (q - c) * u.simS.xyz;
  return vec2f(s.r * u.simK.x + u.simK.y + length(vec3f(out.x, max(out.y, 0.0), out.z)), select(s.g, u.simK.w, u.simK.w > 0.0));
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let f = pos.xy * u.cellH; let sea = clamp(groundAt(f).x - u.simO.y, -1200.0, 1200.0);
  var v: array<vec2f, NOUT>;
  for (var k = 0; k < NOUT; k++) {
    v[k] = ldB(vec3i(vec2i(pos.xy), u.z0 + k));
    let s = towerAt(vec3f(u.org.x + f.x, (f32(u.z0 + k) + 0.5) * u.cellV - u.simO.y, u.org.y + f.y), sea);
    if (s.x < v[k].x + 100.0) { let h = max(100.0 - abs(s.x - v[k].x), 0.0) / 100.0; let near = s.x < v[k].x; v[k].x = max(min(s.x, v[k].x) - 25.0 * h * h, -u.maxD); if (near) { v[k].y = s.y; } }
  }
  return Slices(v[0], v[1], v[2], v[3]);
}
