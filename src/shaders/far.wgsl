#include "chunks/common.wgsl"
#include "chunks/seam.wgsl"

// A block of a far clipmap level (render/far.js), NOUT slices of it: the distance to the sea, its ground (world/far.js) under tiles of the
// stock's (render/stock.js), each tile's drawn by its place and turned its own way, and to the towers around, each a shape of the stock's
// turned, mirrored and stretched its own way. bBub from b0 on: the ground's lattice, two pairs (level, with heaps' bodies) a vec4f; from t0 on 4 vec4f
// a tower: its middle (x, z from the block's corner; y its sea's height), its layer in the stock; how it is turned (cos, sin), how much nearer a surface is than its shape has it, its taper;
// its box (m; under 0 along x: mirrored), its floor's height over its sea; its top's.
const NOUT = 8;
struct Slices {
  @location(0) o0: f32, @location(1) o1: f32, @location(2) o2: f32, @location(3) o3: f32,
  @location(4) o4: f32, @location(5) o5: f32, @location(6) o6: f32, @location(7) o7: f32,
}
fn node(i: vec2i) -> vec2f { let k = i.x + i.y * u.side; let v = bBub[u.b0 + (k >> 1u)]; return select(v.xy, v.zw, (k & 1) == 1); }
// the ground at p (m from the block's corner), smooth (cubic B-splines): its level, with the heaps' bodies, and how that rises along x and z
fn groundAt(p: vec2f) -> vec4f {
  let q = p / u.ground + 1.5; let i = vec2i(floor(q)); let f = q - floor(q);
  let wx = weights(f.x); let wz = weights(f.y); let dx = slopes(f.x); let dz = slopes(f.y); var v = vec4f(0.0);
  for (var b = 0; b < 4; b++) { for (var a = 0; a < 4; a++) { let g = node(i + vec2i(a, b) - 1); v += vec4f(g * wx[a] * wz[b], g.y * dx[a] * wz[b] / u.ground, g.y * wx[a] * dz[b] / u.ground); } }
  return v;
}
fn weights(t: f32) -> vec4f { let s = 1.0 - t; return vec4f(s * s * s, 3.0 * t * t * t - 6.0 * t * t + 4.0, 3.0 * s * s * s - 6.0 * s * s + 4.0, t * t * t) / 6.0; }
fn slopes(t: f32) -> vec4f { let s = 1.0 - t; return vec4f(-s * s, 3.0 * t * t - 4.0 * t, 4.0 * s - 3.0 * s * s, t * t) * 0.5; }
fn layered(t: texture_3d<f32>, q: vec3f, layer: f32, layers: f32) -> f32 { return textureSampleLevel(t, sLin, vec3f(q.xy, (layer + q.z) / layers), 0.0).r; }
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let p = (pos.xy - vec2f(u.tex0)) * u.cellH; let g = groundAt(p); var d: array<f32, NOUT>;
  let y0 = (f32(u.z0) + 0.5) * u.cellV;
  // the sea
  {
    let q = p + u.tileAt.xy; let way = wander(u.org + p); let k0 = floor(q / u.deck.w); var sum: array<f32, NOUT>; var weight = 0.0;
    for (var b = 0; b < 2; b++) { for (var a = 0; a < 2; a++) {
      let k = k0 + vec2f(f32(a), f32(b)); var r = q - k * u.deck.w; let w = weightOf(r + way, u.deck.w);
      if (w <= 0.0 || u.shapes.x < 1.0) { continue; }
      let tile = vec2i(k) + u.tile0; var h = pcg3d(vec3u(vec2u(tile), 77u));
      // (one of the stock's own tiles: itself)
      if (all(abs(tile) <= vec2i(1))) { h = vec3u(u32(tile.x + 1 + 3 * (tile.y + 1)), 0u, 0u); }
      if ((h.y & 1u) == 1u) { r = r.yx; } r *= vec2f(select(1.0, -1.0, (h.y & 2u) == 2u), select(1.0, -1.0, (h.y & 4u) == 4u));
      let c = clamp(r / u.deck.xz + 0.5, vec2f(0.012), vec2f(0.988)); let layer = f32(h.x % u32(u.shapes.x));
      for (var n = 0; n < NOUT; n++) {
        let v = (y0 + f32(n) * u.cellV - g.y - u.tileAt.z) / u.deck.y; let i = clamp(v, 0.035, 0.965);
        sum[n] += w * drawn(layered(tDeck, vec3f(c.x, i, c.y), layer, u.shapes.y) + max(v - i, 0.0) * u.deck.y);
      }
      weight += w;
    } }
    let cs = inverseSqrt(1.0 + dot(g.zw, g.zw)) * select(0.8, 1.0, weight >= 1.0);
    // (no shape grown yet: its deck's top alone)
    for (var n = 0; n < NOUT; n++) { d[n] = cs * select(y0 + f32(n) * u.cellV - g.y, undrawn(sum[n] / weight), weight > 0.0); }
  }
  // the towers
  for (var k = 0; k < u.towers; k++) {
    let A = bBub[u.t0 + 4 * k]; let B = bBub[u.t0 + 4 * k + 1]; let S = bBub[u.t0 + 4 * k + 2]; let top = bBub[u.t0 + 4 * k + 3].x; let r0 = p - A.xz;
    if (length(r0) > u.maxD + 0.71 * S.z) { continue; }
    let r1 = vec2f(r0.x * B.x + r0.y * B.y, -r0.x * B.y + r0.y * B.x); let sea = clamp(g.x - A.y, -1200.0, 1200.0);
    for (var n = 0; n < NOUT; n++) {
      var y = y0 + f32(n) * u.cellV - A.y; y -= sea * (1.0 - smoothstep(0.0, 3000.0, y)); let r = r1 / (1.0 + B.w * (0.5 - clamp(y / top, 0.0, 1.0)));
      let q = vec3f(r.x / S.x + 0.5, (y - S.w) / S.y, r.y / S.z + 0.5); let c = clamp(q, vec3f(0.0105, 0.009, 0.0105), vec3f(0.9895, 0.991, 0.9895)); let out = (q - c) * S.xyz;
      let s = B.z * layered(tStock, c, A.w, u.shapes.w) + length(vec3f(out.x, max(out.y, 0.0), out.z));
      let h = max(100.0 - abs(s - d[n]), 0.0) / 100.0; d[n] = min(s, d[n]) - 25.0 * h * h;
    }
  }
  for (var n = 0; n < NOUT; n++) { d[n] = clamp(d[n], -u.maxD, u.maxD); }
  return Slices(d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7]);
}
