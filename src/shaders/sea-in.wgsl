#include "chunks/common.wgsl"
#include "chunks/bakepass.wgsl"

// The grown tiles of the sea over a block (render/seatiles.js), put into NOUT slices of the bake's scratch volume. Each lies on its
// ground (its map: world/sea.js), and over the border it shares with a neighbour, which wanders, the two fade into each other: they
// grew alike there, but not the same, and a head only one of them has tapers off.
struct Slices {
  @location(0) o0: vec4f,
  @location(1) o1: vec4f,
  @location(2) o2: vec4f,
  @location(3) o3: vec4f,
}
const FADE = 700.0;    // m: how far to each side of a border
// (faded in distances drawn together past NEAR m or so: a head and the open air over the neighbour's deck weigh alike)
const NEAR = 300.0;
fn drawn(d: f32) -> f32 { return d / (1.0 + abs(d) / NEAR); }
fn undrawn(f: f32) -> f32 { return f / max(1.0 - abs(f) / NEAR, 0.02); }
var<private> sum: array<vec2f, NOUT>;   // (of the tiles' distances, drawn together, and their airs' liveliness, by their weights)
var<private> weight: f32 = 0.0;
fn groundAt(m: texture_2d<f32>, q: vec2f) -> f32 { let n = vec2f(textureDimensions(m)); return textureSampleLevel(m, sLin, (q / u.seaS.xz * (n - 2.0) + 1.0) / n, 0.0).r; }
// (o: its corner, its floor's height over its ground, w the distance's reach, m)
fn add(t: texture_3d<f32>, m: texture_2d<f32>, o: vec4f, p: vec2f, way: vec2f) {
  let q = p - o.xz; let e = 1.0 - smoothstep(vec2f(-FADE), vec2f(FADE), abs(q + way - 0.5 * u.seaS.xz) - 0.5 * u.seaS.w); let w = e.x * e.y;
  if (w <= 0.0) { return; }
  let g = groundAt(m, q); let gx = (groundAt(m, q + vec2f(128.0, 0.0)) - groundAt(m, q - vec2f(128.0, 0.0))) / 256.0; let gz = (groundAt(m, q + vec2f(0.0, 128.0)) - groundAt(m, q - vec2f(0.0, 128.0))) / 256.0;
  let cs = inverseSqrt(1.0 + gx * gx + gz * gz) * select(0.8, 1.0, w >= 1.0);
  for (var k = 0; k < NOUT; k++) {
    let b = vec3f(q.x, (f32(u.z0 + k) + 0.5) * u.cellV - o.y - g, q.y) / u.seaS.xyz; let i = clamp(b, vec3f(0.003), vec3f(0.997));
    // (past its reach, how much farther: shaders/grow-out.wgsl)
    let s = textureSampleLevel(t, sLin, i, 0.0).rg; let far = s.r > 0.9999;
    let d = (select((s.r * 2.0 - 1.0) * o.w, o.w + 2550.0 * s.g, far) + max(b.y - i.y, 0.0) * u.seaS.y) * cs;
    sum[k] += w * vec2f(drawn(d), select(s.g, 0.5, far));
  }
  weight += w;
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let c = vec2i(pos.xy); let p = u.org + (vec2f(c - u.margin) + 0.5) * u.cellH;
  let way = 130.0 * vec2f(sin(p.y / 610.0) + 0.7 * sin(p.y / 233.0 + 1.7), sin(p.x / 570.0 + 0.6) + 0.7 * sin(p.x / 251.0));
  add(tSeaA, tMapA, u.seaA, p, way);
  if (u.tiles > 1) { add(tSeaB, tMapB, u.seaB, p, way); }
  if (u.tiles > 2) { add(tSeaC, tMapC, u.seaC, p, way); }
  if (u.tiles > 3) { add(tSeaD, tMapD, u.seaD, p, way); }
  var v: array<vec4f, NOUT>;
  for (var k = 0; k < NOUT; k++) {
    v[k] = ldB(vec3i(c, u.z0 + k)); if (weight <= 0.0) { continue; }   // (out in the block's margin)
    let s = sum[k] / weight; let d = undrawn(s.x);
    if (d < v[k].x) { v[k] = vec4f(max(d, -u.maxD), 100.0, s.y, v[k].w); }
  }
  return Slices(v[0], v[1], v[2], v[3]);
}
