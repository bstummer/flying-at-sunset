// The light grid (render/lightgrid.js bakes it): the light that reaches a point from all round, all of it but the
// sun's unscattered (the sky's, the sea's, the cloud's own scattered light), in four levels of cells around the camera
// (128, 256, 512 and 1024 m, out to 98 km), each made by a solve of its own (the prototype's step 5e: held there to a path-traced
// grid and to its tracer's frames). All that is lit in or by the clouds takes it (chunks/lightgrid.wgsl): the trace, the mist, the bird.
//
// The solve takes the cloud as the similar cloud (its extinction times 1 - g, scattering evenly), on the grid's own
// cells, a compute pass a step (chunks/lightsolve.wgsl, what they share):
// - light-sky: the open sky's light into a face of a cell, by its outward normal (six), and how much of it looks down;
// - light-density: a cell's extinction, the cloud's mean over it (its skin at the grid's detail);
// - light-gap: how far a cell of open air is from the nearest cloud: the rays below skip that at once (by the large shapes' distance less the
//   most the skin may stand out, they crept through open air within 700 m of any cloud, most of the bake's time);
// - light-beam: the share of the sun's light that reaches the cell's sunward face in the similar cloud, dimmed by each
//   cell's own extinction (what it loses in a cell is that cell's source), past the grid through the large shapes;
// - light-solve: the light that diffuses from there, the diffusion equation between cells and Marshak's condition on
//   faces to open air, red-black over-relaxation (a parity a dispatch); a cell with any cloud in it diffuses as the
//   cloud (its domes are dense);
// - light-deck: the light the sea of clouds sends up, where the gather leaves the grid downward;
// - light-source: each cell's light as a source, into a texture the gather reads between the cells (by hand, from eight of them, it took twice the time);
// - light-gather: what reaches a point near the cloud's surface from 32 directions, the cells' light along each as far
//   as it gets through and the sky's or the sea's past them; into the grid's texture, the beam there beside it; what of it
//   comes in from the open, and from which side, into a second one, by which a billow's faces are lit apart; and
//   into each of the six faces about the point, which the next round's solve takes in (a crease between lit billows lit
//   by them).
// The solve, the source and the gather go round three times, the first round's faces taking the open sky's light.

import { U_CLIP, U_CLOUD } from './cloud.js';

// the lookup's (chunks/lightgrid.wgsl)
export const U_LIGHTGRID = {
  lgA: 'vec4f[4]',      // per level: the render-space centre of its first cell; w its cell (m), 0 before it is baked
  lgB: 'vec4f[4]',      // its cells along x, up and along z; w its first layer in the texture
  lgNew: 'vec4f',       // a level's new bake as it fades in: the centre of its window's first cell; w how much of it shows
  lgNewK: 'vec2i',      // the level (-1: none), its first layer in the texture
  lgC: 'vec4f[4]',      // what its light misses within its cells: of the sunlight, by the cloud toward the sun from the point
                        //   and from its cells, and the share of its light too much; w the metres it fades over at its edge
};
export const U_LIGHTSOLVE = {
  ...U_CLIP, ...U_CLOUD,
  lgO: 'vec4f',         // the render-space centre of the level's first cell; w its cell (m)
  lgN: 'vec4f',         // its cells along x, up and along z; w its first layer in the texture
  lgLv: 'i32',          // the finest clipmap level it reads
  run: 'vec2i',         // the cells a dispatch solves, by groups of 64: the first, the stride (chunks/lightsolve.wgsl, cellOf)
  how: 'vec2f',         // x: the over-relaxation, y: the parity a sweep solves
  how2: 'vec4f',        // x: the sun's light (0: the sky's alone, ?dbg=7), y: the gather's step (m), z: how much of the sun's
                        //   light a cell takes in through its top face, w: how far in from the large shapes' surface a point is
                        //   gathered (m)
  camH: 'f32',          // the sky view's height (km)
};
export { default as CS_LGSKY } from './light-sky.wgsl';
export { default as CS_LGDENSITY } from './light-density.wgsl';
export { default as CS_LGGAP } from './light-gap.wgsl';
export { default as CS_LGBEAM } from './light-beam.wgsl';
export { default as CS_LGSOLVE } from './light-solve.wgsl';
export { default as CS_LGDECK } from './light-deck.wgsl';
export { default as CS_LGSOURCE } from './light-source.wgsl';
export { default as CS_LGGATHER } from './light-gather.wgsl';
