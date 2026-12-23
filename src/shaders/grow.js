// Growing a tower or a tile of the sea: a simulation of moist air on the GPU (render/grow.js runs it), then its cloud's shape for the clipmaps' bake
//
// A step of the air: its warmth and damp carried along the wind (adv1, adv2: a guess, then sharpened), the ground's warm
// patches, condensation and buoyancy (air); the wind carried along itself (vel1, vel2), pushed (force), then freed of what piles
// up (div, the pressure's grids: relax, down, up; proj). finer: from the coarse grid onto the fine. tally: how much of each layer is cloud.
// The shape: distances to a surface (seed, near along each axis, far), what hangs together with the foot (flood), out.

export const U_GROW = {
  n: 'vec4f',           // the grid's cells along x, up and along z; w a cell (m)
  size: 'vec4f',        // the textures' texels; w the first layer along z this dispatch works on
  now: 'vec4f',         // the air's time (s), the step (s), the seed, how many warm patches the ground has
  air: 'vec4f',         // the open air: how much warmer it gets (K a km), its damp at the ground (g/kg), over what height that halves or so (m), where a lid lies (m)
  sea: 'vec4f',         // a tile of the sea: its corner in the world (m), its deck's top over the ground (m; 0: a tower's), the lid over it (K; air.w: how much drier, g/kg)
  how: 'vec4f',         // the wind's shear (m/s), the confinement, the stirring at the edge; or what a pass of the shape does
  lv: 'vec4f', lw: 'vec4f',   // the pressure's grid and the next coarser: cells, w the first one's place in the buffer
};
export { default as CS_GROW_INIT } from './grow-init.wgsl';
export { default as CS_GROW_ADV1 } from './grow-adv1.wgsl';
export { default as CS_GROW_ADV2 } from './grow-adv2.wgsl';
export { default as CS_GROW_VEL1 } from './grow-vel1.wgsl';
export { default as CS_GROW_VEL2 } from './grow-vel2.wgsl';
export { default as CS_GROW_AIR } from './grow-air.wgsl';
export { default as CS_GROW_FORCE } from './grow-force.wgsl';
export { default as CS_GROW_DIV } from './grow-div.wgsl';
export { default as CS_GROW_RELAX } from './grow-relax.wgsl';
export { default as CS_GROW_DOWN } from './grow-down.wgsl';
export { default as CS_GROW_UP } from './grow-up.wgsl';
export { default as CS_GROW_PROJ } from './grow-proj.wgsl';
export { default as CS_GROW_FINER } from './grow-finer.wgsl';
export { default as CS_GROW_SEED } from './grow-seed.wgsl';
export { default as CS_GROW_NEAR } from './grow-near.wgsl';
export { default as CS_GROW_FAR } from './grow-far.wgsl';
export { default as CS_GROW_FLOOD } from './grow-flood.wgsl';
export { default as CS_GROW_OUT } from './grow-out.wgsl';
export { default as CS_GROW_TALLY } from './grow-tally.wgsl';
