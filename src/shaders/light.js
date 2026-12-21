// The light grid (render/lightgrid.js bakes it): the light that reaches a point from all round, all of it but the
// sun's unscattered (the sky's, the sea's, the cloud's own scattered light), in cells of the near clipmap level around
// the camera, made by a solve (the prototype's step 5e: held there to a path-traced grid and to its tracer's frames). The
// trace lights a cloud by it (shaders/trace.js): the sun's first scattering at the point, the rest the grid's.
//
// The solve takes the cloud as the similar cloud (its extinction times 1 - g, scattering evenly), on the grid's own
// cells, a compute pass a step (chunks/lightsolve.wgsl, what they share):
// - light-sky: the open sky's light into a face of a cell, by its outward normal (six), and how much of it looks down;
// - light-density: a cell's extinction, the cloud's mean over it (its skin at the grid's detail);
// - light-beam: the share of the sun's light that reaches the cell's sunward face in the similar cloud, dimmed by each
//   cell's own extinction (what it loses in a cell is that cell's source), past the grid through the large shapes;
// - light-solve: the light that diffuses from there, the diffusion equation between cells and Marshak's condition on
//   faces to open air, red-black over-relaxation (a parity a dispatch); a cell with any cloud in it diffuses as the
//   cloud (its domes are dense);
// - light-deck: the light the sea of clouds sends up, where the gather leaves the grid downward;
// - light-source: each cell's light as a source;
// - light-gather: what reaches a point near the cloud's surface from 32 directions, the cells' light along each as far
//   as it gets through and the sky's or the sea's past them, and the sun's light the similar beam holds scattered
//   forward; into the grid's texture, and into each of the six faces about the point, which the next round's solve
//   takes in (a crease between lit billows lit by them).
// The solve, the source and the gather go round three times, the first round's faces taking the open sky's light.

import { U_CLIP, U_CLOUD } from './cloud.js';

// the lookup's (chunks/lightgrid.wgsl)
export const U_LIGHTGRID = {
  lgO: 'vec4f',         // the render-space centre of the grid's first cell; w its cell (m)
  lgN: 'vec4f',         // its cells along x, up and along z; w 1 once baked
};
export const U_LIGHTSOLVE = {
  ...U_CLIP, ...U_CLOUD, ...U_LIGHTGRID,
  run: 'vec2i',         // the cells a dispatch solves: the first, how many
  lgA: 'vec4f',         // x: the over-relaxation, y: the parity a sweep solves, w: the gather's directions
  lgB: 'vec4f',         // x: the sun's light (0: the sky's alone, ?dbg=7), y: the gather's step (m), w: how far from the large
                        //   shapes' surface a point is gathered (m)
  camH: 'f32',          // the sky view's height (km)
};
export { default as CS_LGSKY } from './light-sky.wgsl';
export { default as CS_LGDENSITY } from './light-density.wgsl';
export { default as CS_LGBEAM } from './light-beam.wgsl';
export { default as CS_LGSOLVE } from './light-solve.wgsl';
export { default as CS_LGDECK } from './light-deck.wgsl';
export { default as CS_LGSOURCE } from './light-source.wgsl';
export { default as CS_LGGATHER } from './light-gather.wgsl';
