#include "ambient.wgsl"

// The air's light before what is seen through it (shaders/air.js): the horizon sky's colour, as much of it as the air takes of the light
// behind it; where the air lies in the clouds' shadow, the sky's own light in its place.
const AIR_SHADE = 0.5;   // the light of air in shadow, of the sky's on a level face
// how much of the air's light is missing up to t m off, at uv of the frame
fn airShaded(uv: vec2f, t: f32) -> f32 {
  return textureSampleLevel(tAir, sLin, vec3f(uv, sqrt(saturate(t / AIR_FAR)) - 0.5 / AIR_D), 0.0).r;
}
fn shadedAir(sky: vec3f) -> vec3f { return min(AIR_SHADE * bAmb.up.rgb, sky); }
// the open sky's colour, less the light of the air before it that lies in shadow
fn skyThrough(uv: vec2f, sky: vec3f) -> vec3f { return sky - airShaded(uv, AIR_FAR) * (sky - shadedAir(sky)); }
// a: how much light the air takes up to there; sky: the horizon sky's colour
fn airLight(uv: vec2f, t: f32, a: f32, sky: vec3f) -> vec3f {
  return a * sky - min(airShaded(uv, t), a) * (sky - shadedAir(sky));
}
