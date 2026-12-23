// The sea's ground over the block a bake works on (world/far.js, groundOver), from the block's own data in bBlock (render/far.js, blockData): two
// numbers a node of its lattice, two nodes a vec4f, from u.b0 on
fn node(i: vec2i) -> vec2f { let k = i.x + i.y * u.side; let v = bBlock[u.b0 + (k >> 1u)]; return select(v.xy, v.zw, (k & 1) == 1); }
fn weights(t: f32) -> vec4f { let s = 1.0 - t; return vec4f(s * s * s, 3.0 * t * t * t - 6.0 * t * t + 4.0, 3.0 * s * s * s - 6.0 * s * s + 4.0, t * t * t) / 6.0; }
fn slopes(t: f32) -> vec4f { let s = 1.0 - t; return vec4f(-s * s, 3.0 * t * t - 4.0 * t, 4.0 * s - 3.0 * s * s, t * t) * 0.5; }
// at p (m from the block's corner), smooth (cubic B-splines): the sea's level, with the heaps' bodies, and how that rises along x and z
fn groundAt(p: vec2f) -> vec4f {
  let q = p / u.ground + 1.5; let i = vec2i(floor(q)); let f = q - floor(q);
  let wx = weights(f.x); let wz = weights(f.y); let dx = slopes(f.x); let dz = slopes(f.y); var v = vec4f(0.0);
  for (var b = 0; b < 4; b++) { for (var a = 0; a < 4; a++) { let g = node(i + vec2i(a, b) - 1); v += vec4f(g * wx[a] * wz[b], g.y * dx[a] * wz[b] / u.ground, g.y * wx[a] * dz[b] / u.ground); } }
  return v;
}
