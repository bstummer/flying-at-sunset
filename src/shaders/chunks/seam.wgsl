// How grown tiles of the sea meet (shaders/sea-in.wgsl, shaders/far.wgsl): over the border two share, which wanders, they fade into each
// other: they grew alike there, but not the same, and a head only one of them has tapers off. Faded in distances drawn together past NEAR m
// or so: a head and the open air over the neighbour's deck weigh alike.
const FADE = 700.0;    // m: how far to each side of a border
const NEAR = 300.0;
fn drawn(d: f32) -> f32 { return d / (1.0 + abs(d) / NEAR); }
fn undrawn(f: f32) -> f32 { return f / max(1.0 - abs(f) / NEAR, 0.02); }
// (p: in the world)
fn wander(p: vec2f) -> vec2f { return 130.0 * vec2f(sin(p.y / 610.0) + 0.7 * sin(p.y / 233.0 + 1.7), sin(p.x / 570.0 + 0.6) + 0.7 * sin(p.x / 251.0)); }
// (a tile's weight at q, m from its middle; tile: how far apart they lie)
fn weightOf(q: vec2f, tile: f32) -> f32 { let e = 1.0 - smoothstep(vec2f(-FADE), vec2f(FADE), abs(q) - 0.5 * tile); return e.x * e.y; }
