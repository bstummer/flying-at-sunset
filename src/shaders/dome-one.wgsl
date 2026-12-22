#include "chunks/common.wgsl"

// The dome tile's first channel, four slices at a time, into a volume of one channel (render/setup.js): read as four channels, of
// which a lookup needs one, the tile overflowed the GPU's cache, and the trace cost a third more
struct Slices { @location(0) a: f32, @location(1) b: f32, @location(2) c: f32, @location(3) d: f32 }
@fragment fn fs(@builtin(position) pos: vec4f) -> Slices {
  let p = vec3i(vec2i(pos.xy), i32(u.size));
  return Slices(textureLoad(tSrc3, p, 0).r, textureLoad(tSrc3, p + vec3i(0, 0, 1), 0).r, textureLoad(tSrc3, p + vec3i(0, 0, 2), 0).r, textureLoad(tSrc3, p + vec3i(0, 0, 3), 0).r);
}
