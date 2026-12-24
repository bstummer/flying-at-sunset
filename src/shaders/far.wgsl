#include "chunks/common.wgsl"
#include "chunks/seam.wgsl"
#include "chunks/ground.wgsl"
#include "chunks/deck.wgsl"

// A block of a far clipmap level (render/far.js), NOUT slices of it: the distance to the sea, its ground under tiles of the
// stock's, and to the towers around, each a shape of the stock's
// turned, mirrored and stretched its own way. bBlock from t0 on, 4 vec4f
// a tower: its middle (x, z from the block's corner; y its sea's height), its layer in the stock; how it is turned (cos, sin), how much nearer a surface is than its shape has it, its taper;
// its box (m; under 0 along x: mirrored), its floor's height over its sea; its top's, how far its cloud goes from its middle at most (world/body.js, reachOf).
const NOUT = 8;
struct Slices {
  @location(0) o0: f32, @location(1) o1: f32, @location(2) o2: f32, @location(3) o3: f32,
  @location(4) o4: f32, @location(5) o5: f32, @location(6) o6: f32, @location(7) o7: f32,
}
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let p = (pos.xy - vec2f(u.tex0)) * u.cellH; let g = groundAt(p); var d: array<f32, NOUT>;
  let y0 = (f32(u.z0) + 0.5) * u.cellV;
  // the sea
  {
    let q = p + u.tileAt.xy; let way = wander(u.org + p); let k0 = floor(q / u.deck.w); var sum: array<f32, NOUT>; var weight = 0.0;
    for (var b = 0; b < 2; b++) { for (var a = 0; a < 2; a++) {
      let k = k0 + vec2f(f32(a), f32(b)); let r = q - k * u.deck.w; let w = weightOf(r + way, u.deck.w);
      if (w <= 0.0 || u.shapes.x < 1.0) { continue; }
      let at = deckAt(vec2i(k) + u.tile0, r);
      for (var n = 0; n < NOUT; n++) { sum[n] += w * drawn(deckDist(at, y0 + f32(n) * u.cellV - g.y - u.tileAt.z)); }
      weight += w;
    } }
    let cs = inverseSqrt(1.0 + dot(g.zw, g.zw)) * select(0.8, 1.0, weight >= 1.0);
    // (no shape at all, without the simulation: ?nogrid: its deck's top alone)
    for (var n = 0; n < NOUT; n++) { d[n] = cs * select(y0 + f32(n) * u.cellV - g.y, undrawn(sum[n] / weight), weight > 0.0); }
  }
  // the towers
  for (var k = 0; k < u.towers; k++) {
    let A = bBlock[u.t0 + 4 * k]; let B = bBlock[u.t0 + 4 * k + 1]; let S = bBlock[u.t0 + 4 * k + 2]; let E = bBlock[u.t0 + 4 * k + 3]; let top = E.x; let r0 = p - A.xz;
    // (as far off as the block's list goes, world/far.js: by any other limit, neighbours with other lists took other towers in)
    if (length(r0) > u.maxD + E.y) { continue; }
    let r1 = vec2f(r0.x * B.x + r0.y * B.y, -r0.x * B.y + r0.y * B.x); let sea = clamp(g.x - A.y, -1200.0, 1200.0);
    for (var n = 0; n < NOUT; n++) {
      var y = y0 + f32(n) * u.cellV - A.y; y -= sea * (1.0 - smoothstep(0.0, 3000.0, y)); let r = r1 / (1.0 + B.w * (0.5 - clamp(y / top, 0.0, 1.0)));
      let q = vec3f(r.x / S.x + 0.5, (y - S.w) / S.y, r.y / S.z + 0.5); let c = clamp(q, vec3f(0.0105, 0.009, 0.0105), vec3f(0.9895, 0.991, 0.9895)); let out = (q - c) * S.xyz;
      let s = B.z * textureSampleLevel(tStock, sLin, vec3f(c.xy, (A.w + c.z) / u.shapes.w), 0.0).r + length(vec3f(out.x, max(out.y, 0.0), out.z));
      let h = max(100.0 - abs(s - d[n]), 0.0) / 100.0; d[n] = min(s, d[n]) - 25.0 * h * h;
    }
  }
  for (var n = 0; n < NOUT; n++) { d[n] = clamp(d[n], -u.maxD, u.maxD); }
  return Slices(d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7]);
}
