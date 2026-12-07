// The large billows (shaders/volumes.js): the prototype's two passes (prototype/cloud/recipe.mjs), which
// the bake moves the finer clipmap levels' surface by, and the probe the sea under the bird. A pass moves
// the surface along its normal by alligator noise looked up near the nearest point on it, so a billow is
// a whole bump, not a slice through 3D noise: 2.5 km swells, then 1 km billows mostly on their crests.

// alligator noise (cells of 1): in each cell a bump of its own height round a point of its own, falling
// to nothing a cell away; the highest at p less the second, so bumps stand apart with creases between
fn alligator(p: vec3f, seed: i32) -> f32 {
  let ip = vec3i(floor(p));
  let fp = p - floor(p);
  var m1 = 0.0;
  var m2 = 0.0;
  for (var k = -1; k <= 1; k++) { for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let o = vec3i(i, j, k);
    let h = pcg3d(vec3u(ip + o + vec3i(seed * 1013 + 4096)));
    let w = (0.45 + 0.55 * f32(pcg3d(h).x) * (1.0 / 4294967296.0)) * (1.0 - smoothstep(0.0, 1.0, length(vec3f(o) + vec3f(h) * (1.0 / 4294967296.0) - fp)));
    if (w > m1) { m2 = m1; m1 = w; } else if (w > m2) { m2 = w; }
  } } }
  return m1 - m2;
}
fn bumps(p: vec3f, seed: i32) -> f32 { return min(alligator(p, seed) * 1.9, 1.0); }

// A pass: height, size (m), seed; drawnIn: how far the whole surface moves in, of the height (the bumps
// stand out of a body that keeps its girth); the share of the height on faces looking down, and on old
// cloud; how far toward the surface the noise is looked up; the billow sizes of the large shapes (sh.y)
// over which it grows in (no heap carries billows bigger than itself); onto, the pass before: its size
// against this one's (0: none), how much this pass keeps to its peaks, the heights on them over which it
// grows in. (The two move a surface out by up to 198 + 112 m, in by 160 + 23: chunks/cloud.wgsl, skinOut)
struct Billows { height: f32, size: f32, seed: i32, drawnIn: f32, down: f32, old: f32, toSurface: f32, minSize: vec2f, onto: vec4f }
const BILLOWS1 = Billows(400.0, BILLOW_SIZE1, 1, 0.4, 0.5, 0.8, 0.45, vec2f(700.0, 1500.0), vec4f(0.0));
const BILLOWS2 = Billows(150.0, BILLOW_SIZE2, 3, 0.15, 0.35, 0.8, 0.45, vec2f(350.0, 800.0), vec4f(2.38, 0.25, 0.0, 0.5));

// the distance d (m) to a surface, its gradient g, at p (world space) after pass b; live: the billows'
// liveliness (1 young), s their strength (0..1: the column data's, a tower's 1), bsz their size (m)
fn billowed(d: f32, g: vec3f, p: vec3f, live: f32, s: f32, bsz: f32, b: Billows) -> f32 {
  let a0 = billowH(live, s, bsz, b);
  if (a0 <= 0.0) { return d; }
  let q = p - g * (d / max(dot(g, g), 0.05)) * b.toSurface;
  var N = bumps(q / b.size, b.seed);
  N = sqrt(N * N + 0.012) - 0.11;     // (the creases rounded)
  var pk = 0.0;
  if (b.onto.x > 0.0) { pk = bumps(q / (b.size * b.onto.x), b.seed - 2); }
  return billowBy(d, g, a0, N, pk, b);
}
// a pass's height where the billows are as billowed's (0: none)
fn billowH(live: f32, s: f32, bsz: f32, b: Billows) -> f32 {
  return b.height * s * smoothstep(b.minSize.x, b.minSize.y, bsz) * mix(1.0, b.old, smoothstep(0.2, 0.9, 1.0 - live));
}
// the surface moved by a pass a0 high, its noise N where it is looked up, the pass before's pk there
// (the 2 km level's billows give their own: chunks/cloud.wgsl)
fn billowBy(d: f32, g: vec3f, a0: f32, N: f32, pk: f32, b: Billows) -> f32 {
  var onPeaks = 1.0;
  if (b.onto.x > 0.0) { onPeaks = mix(1.0, smoothstep(b.onto.z, b.onto.w, pk), b.onto.y); }
  let up = mix(b.down, 1.0, smoothstep(-0.7, 0.1, g.y * inverseSqrt(max(dot(g, g), 0.05))));
  return d - a0 * up * onPeaks * (N - b.drawnIn);
}
