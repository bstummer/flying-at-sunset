// Baking the streamed world volumes (render/stream.js and render/sunmap.js run them): the shadow
// volume, the sun map and the distance volumes of the clipmaps

import { U_CLIP, U_CLOUD } from './cloud.js';

// Shadow volume (camera-centred, streamed like the clipmaps): optical depth toward the sun from
// each texel, marched through the large shapes of the coarser levels, through the cloud the texel
// sits in (r) and through the clouds beyond it (g). A compute shader, a texel per invocation (each
// march is long: the work spreads over the whole GPU); rg16float is no storage format in core
// WebGPU, so it writes each texel's pair of half floats as a u32 into bTsv, rows of TSV_ROW u32
// (256 bytes, as a copy into a texture wants them), which render/stream.js copies into the volume.
export const TSV_ROW = 64;
export const U_TSV = {
  ...U_CLIP, sunDir: 'vec3f',
  tex0: 'vec2i',        // first texel of this block
  n: 'vec2i',           // its texels across
  row: 'i32',          // TSV_ROW
  p0: 'vec2f',          // render-space xz of that texel's centre
  cellT: 'f32', cellTV: 'f32',
};
export { default as CS_TSV } from './tsv.wgsl';

// The sun map (render/sunmap.js), a slab of a level's columns across the sun's way at a time, in three
// passes, each spread over many invocations (one walk a ray, its texture reads one after another,
// kept the GPU waiting: two columns took as long as eight): the march past the window in pieces
// (sunmap-tail.wgsl), the stretch from each texel to the next (sunmap.wgsl), then a scan along each
// ray adding them up (sunmap-scan.wgsl), writing pairs of texels (two bytes each) into bSunMap (rows
// of SM_ROW u32: 256 bytes, as a copy into a texture wants them), which render/sunmap.js copies
// into the map.
export const SM_ROW = 64;
export const U_SUNMAP = {
  ...U_CLIP, ...U_CLOUD,
  grid: 'vec3f',        // the level's texels: across the sun's way, apart in height, along it (m)
  lv0: 'i32',           // the first clipmap level it reads
  a0: 'i32',            // the slab's first column, from the window's first
  slab: 'i32',          // its columns
  nRays: 'i32',         // the rays through it that cross the map's height band
  ys: 'i32',            // the texture row of its first column
  aR: 'f32',            // render space: across the sun's way, of the window's first column
  wR: 'f32',            //   along it, of its first texel
  hB: 'f32',            // the height of the first ray at the window's first texel
};
export const U_SUNSCAN = {
  slab: 'i32', nRays: 'i32',
  nv: 'i32',            // the level's rays in its height band
  row: 'i32',           // SM_ROW
  vb: 'i32',            // the height slot of the slab's first ray
  k0m: 'i32',           // the texture column of the window's first texel along the sun's way
  c0: 'f32',            // where the height band starts at that texel (in rays from the first)
  r: 'f32',             // how far it sinks a texel along (rays)
};
export { default as CS_SUNTAIL } from './sunmap-tail.wgsl';
export { default as CS_SUNMAP } from './sunmap.wgsl';
export { default as CS_SUNSCAN } from './sunmap-scan.wgsl';

// The distance volumes of the clipmaps and their billow scales are baked NOUT slices of each at a
// time, as the colour attachments of one pass (WebGPU guarantees 8): each bubble is looked at once
// for all of them (as compute, one slice an invocation, it was no faster: render/stream.js). A
// block is baked in passes through a scratch volume (render/stream.js: T.bakeA, T.bakeB, a block
// and a margin round it, rgba16float: the distance, the billows' scale and liveliness): its field,
// then in the two finer levels the large billows' two passes (chunks/billows.wgsl), each reading the
// distance's gradient from its neighbours, as the prototype's bake does (a margin of a column for
// each), the second into the level.
export const NOUT = 4;
// Bakes NOUT slices of a block of one clipmap level and its margin into the scratch: the sea (from
// the column map: its surface and slope) united with the tower bubbles near the block (ellipsoids;
// crisp creases between them, a broad fillet where they swell out of the sea); and the billows'
// scale and liveliness, each bubble's own (world/cells.js) blended by how near its surface is, the
// sea's where the sea is nearer. Positions are relative to the block. Its bubbles: nb of bBub (3
// vec4f each, world/columns.js), from the b0th on. (A tower's largest lobes are the world's turrets,
// world/thermals.js: grown here from noise, clipped to a shell, they were shelves on its flanks.)
export const U_BAKE = {
  nb: 'i32', b0: 'i32', z0: 'i32', n: 'i32',
  tex0: 'vec2i',        // the block's first column in the column map
  margin: 'i32',        // columns baked round the block
  grown: 'i32',         // 1: without the sea (its tiles are grown: sea-in.wgsl)
  cellH: 'f32', cellV: 'f32', maxD: 'f32',
};
export { default as FS_BAKE } from './bake.wgsl';
// A pass of the large billows over NOUT slices of the scratch (tBake), the first into the other
// scratch volume (FS_BILLOWS), the second into the level (FS_BILLOWS_OUT; in a level without them
// the field as it is)
export const U_BILLOWS = {
  z0: 'i32', nz: 'i32', n: 'i32',
  tex0: 'vec2i', margin: 'i32',
  region: 'vec2i',      // the columns baked, the margin's too
  org: 'vec2f',         // world x, z of the block's first column's corner (the billows' noise lies in the world)
  cellH: 'f32', cellV: 'f32', maxD: 'f32',
  passes: 'i32',        // the level's passes of billows (0: none)
};
// a grown tower into the scratch: where it stands (x, its sea's height, z; w the distance's reach, m), its box (m; w its floor over that sea), how it is turned (cos, sin)
export const U_TOWER_IN = { ...U_BILLOWS, simO: 'vec4f', simS: 'vec4f', simT: 'vec4f' };
export { default as FS_TOWER_IN } from './tower-in.wgsl';
// the grown tiles of the sea over a block, at most four: how many, each one's box's corner (x, its floor's height on level ground, z; w the
// distance's reach, m), their box (m; w how far apart they lie)
export const U_SEA_IN = { ...U_BILLOWS, tiles: 'i32', seaA: 'vec4f', seaB: 'vec4f', seaC: 'vec4f', seaD: 'vec4f', seaS: 'vec4f' };
export { default as FS_SEA_IN } from './sea-in.wgsl';
// a block of a far level (render/far.js) in one pass, straight into the level: where its data starts in bBub and its towers' (vec4f), how many towers,
// the ground's lattice (its cells, m; a side), its corner in the world (m), the tile of the sea whose middle is the last before that corner and how far it is from there, over the
// ground the floor of the stock's tiles (m), their box (m; w how far apart tiles lie), how many shapes the stock has: tiles, and room for them; room for towers
export const U_FAR = {
  z0: 'i32', tex0: 'vec2i', cellH: 'f32', cellV: 'f32', maxD: 'f32', b0: 'i32', t0: 'i32', towers: 'i32', side: 'i32', ground: 'f32',
  org: 'vec2f', tile0: 'vec2i', tileAt: 'vec3f', deck: 'vec4f', shapes: 'vec4f',
};
export const FAR_OUT = 8;   // (its slices a pass)
export { default as FS_FAR } from './far.wgsl';
// a grown shape into the stock: a layer's texels and the distance's reach (m), how much farther its second channel goes (m)
export const U_STOCK = { size: 'vec4f', beyond: 'f32', z0: 'i32' };
export { default as FS_STOCK } from './stock-in.wgsl';
export { default as FS_BILLOWS } from './billows.wgsl';
export { default as FS_BILLOWS_OUT } from './billows-out.wgsl';
