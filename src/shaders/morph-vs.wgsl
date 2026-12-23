// A block that goes over (render/morph.js), one an instance: bMorph's two vec4f, its first texel in the level and in the stores, its columns
struct Varyings { @builtin(position) pos: vec4f, @location(0) @interpolate(flat) off: vec2i }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> Varyings {
  let a = bMorph[2u * ii]; let p = (a.xy + vec2f(f32(vi & 1u), f32(vi >> 1u)) * bMorph[2u * ii + 1u].xy) / u.n * 2.0 - 1.0;
  return Varyings(vec4f(p.x, -p.y, 0.0, 1.0), vec2i(a.zw - a.xy));
}
