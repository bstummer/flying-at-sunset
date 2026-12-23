#include "chunks/common.wgsl"
#include "chunks/seam.wgsl"
#include "chunks/ground.wgsl"
#include "chunks/deck.wgsl"

// The sea over a block of a near level (render/stream.js), NOUT slices of it, into the bake's scratch volume: its tiles, each grown (render/seatiles.js), on its own
// ground (its map: world/sea.js), or, until it is, in one of the stock's shapes on the block's ground. Over the border it shares with a neighbour the two
// fade into each other (chunks/seam.wgsl). Neither, without the simulation (?nogrid): the bare ground.
const NOUT = 4;
struct Slices {
  @location(0) o0: vec2f,
  @location(1) o1: vec2f,
  @location(2) o2: vec2f,
  @location(3) o3: vec2f,
}
const LIVE = 0.6;      // (of a stock's shape, which holds none)
var<private> sum: array<vec2f, NOUT>;   // (of the tiles' distances, drawn together, and their airs' liveliness, by their weights)
var<private> weight: f32 = 0.0;
fn heightOf(k: i32) -> f32 { return (f32(u.z0 + k) + 0.5) * u.cellV; }
fn mapAt(m: texture_2d<f32>, q: vec2f) -> f32 { let n = vec2f(textureDimensions(m)); return textureSampleLevel(m, sLin, (q / u.seaS.xz * (n - 2.0) + 1.0) / n, 0.0).r; }
// (o: its corner, its floor's height over its ground, w the distance's reach, m; 0: not grown, the stock's; g: the block's ground here)
fn add(t: texture_3d<f32>, m: texture_2d<f32>, o: vec4f, tile: vec2i, p: vec2f, way: vec2f, g0: vec4f) {
  let q = p - o.xz; let w = weightOf(q + way - 0.5 * u.seaS.xz, u.seaS.w);
  if (w <= 0.0) { return; }
  if (o.w == 0.0) {
    if (u.shapes.x < 1.0) { return; }
    let at = deckAt(tile, q - 0.5 * u.seaS.xz); let cs = inverseSqrt(1.0 + dot(g0.zw, g0.zw)) * select(0.8, 1.0, w >= 1.0);
    for (var k = 0; k < NOUT; k++) { sum[k] += w * vec2f(drawn(cs * deckDist(at, heightOf(k) - g0.y - u.deckFloor)), LIVE); }
    weight += w; return;
  }
  let g = mapAt(m, q); let gx = (mapAt(m, q + vec2f(128.0, 0.0)) - mapAt(m, q - vec2f(128.0, 0.0))) / 256.0; let gz = (mapAt(m, q + vec2f(0.0, 128.0)) - mapAt(m, q - vec2f(0.0, 128.0))) / 256.0;
  let cs = inverseSqrt(1.0 + gx * gx + gz * gz) * select(0.8, 1.0, w >= 1.0);
  for (var k = 0; k < NOUT; k++) {
    let b = vec3f(q.x, heightOf(k) - o.y - g, q.y) / u.seaS.xyz; let i = clamp(b, vec3f(0.003), vec3f(0.997));
    // (past its reach, how much farther: shaders/grow-out.wgsl)
    let s = textureSampleLevel(t, sLin, i, 0.0).rg; let far = s.r > 0.9999;
    let d = (select((s.r * 2.0 - 1.0) * o.w, o.w + 2550.0 * s.g, far) + max(b.y - i.y, 0.0) * u.seaS.y) * cs;
    sum[k] += w * vec2f(drawn(d), select(s.g, 0.5, far));
  }
  weight += w;
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let c = pos.xy * u.cellH; let p = u.org + c; let way = wander(p); let g = groundAt(c);
  add(tSeaA, tMapA, u.seaA, u.tileA, p, way, g);
  if (u.tiles > 1) { add(tSeaB, tMapB, u.seaB, u.tileB, p, way, g); }
  if (u.tiles > 2) { add(tSeaC, tMapC, u.seaC, u.tileC, p, way, g); }
  if (u.tiles > 3) { add(tSeaD, tMapD, u.seaD, u.tileD, p, way, g); }
  var v: array<vec2f, NOUT>;
  for (var k = 0; k < NOUT; k++) {
    let s = select(vec2f(heightOf(k) - g.y, LIVE), vec2f(undrawn(sum[k].x / weight), sum[k].y / weight), weight > 0.0);
    v[k] = vec2f(clamp(s.x, -u.maxD, u.maxD), s.y);
  }
  return Slices(v[0], v[1], v[2], v[3]);
}
