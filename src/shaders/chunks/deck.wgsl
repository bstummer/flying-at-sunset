// A tile of the sea in one of the stock's shapes (render/stock.js), drawn by its place and turned its own way: where in the stock's texture a place r m
// from the tile's middle lies (x, z of the shape; the layer). (deck: a shape's box, m; w how far apart tiles lie; shapes: how many there are, room for them)
fn deckAt(tile: vec2i, r0: vec2f) -> vec3f {
  var h = pcg3d(vec3u(vec2u(tile), 77u)); var r = r0;
  // (one of the stock's own tiles: itself)
  if (all(abs(tile) <= vec2i(1))) { h = vec3u(u32(tile.x + 1 + 3 * (tile.y + 1)), 0u, 0u); }
  if ((h.y & 1u) == 1u) { r = r.yx; }
  r *= vec2f(select(1.0, -1.0, (h.y & 2u) == 2u), select(1.0, -1.0, (h.y & 4u) == 4u));
  return vec3f(clamp(r / u.deck.xz + 0.5, vec2f(0.012), vec2f(0.988)), f32(h.x % u32(u.shapes.x)));
}
// the distance (m) to it there, up m over its floor
fn deckDist(q: vec3f, up: f32) -> f32 { let v = up / u.deck.y; let i = clamp(v, 0.03, 0.97); return textureSampleLevel(tDeck, sLin, vec3f(q.x, i, (q.z + q.y) / u.shapes.y), 0.0).r + max(v - i, 0.0) * u.deck.y; }
