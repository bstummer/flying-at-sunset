// Static textures, generated once (render/setup.js): the noise volumes (the skin's packed domes, four
// seeds, their rows bent; the detail: Worley and Perlin noise), the high cloud's tile
// (chunks/vnoise.wgsl), with mip levels

// the noise volumes, each written whole by one compute dispatch (cells: lattice cells per tile of
// each channel; the domes' tile has 8 a side)
export const U_NOISE3D = { size: 'f32', cells: 'vec4f' };
export { default as CS_DETAIL } from './noise-detail.wgsl';

export const U_SIZE = { size: 'f32' };
export { default as CS_DOME } from './noise-dome.wgsl';
export { default as FS_DOME_ONE } from './dome-one.wgsl';
export { default as CS_MIP3D } from './mip3d.wgsl';
export { default as FS_HIGH_CLOUD } from './highcloud.wgsl';

// the next mip level of the high cloud (seen at grazing angles far away): each texel the mean of
// the four below it
export { default as FS_MIP } from './mip.wgsl';
