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

// The distance volumes of the clipmaps are baked block by block, NOUT slices at a time, as the colour attachments of one pass (WebGPU
// guarantees 8; as compute, one slice an invocation, it was no faster). In the two near levels (render/stream.js) through a scratch
// volume, the distance and how lively the air was: the sea's tiles (FS_SEA_IN), then the towers over the block one after another
// (FS_TOWER_IN), each grown or in a shape of the stock's, then into the level (FS_BAKE_OUT). In the far ones in one pass (FS_FAR).
export const NOUT = 4;
// what every bake of a block knows: its first slice, its cells (m), the distance's reach (m); where its ground's lattice starts in bBlock (vec4f), its nodes
// a side and how far apart they lie (m: chunks/ground.wgsl); the world x, z of its corner
const U_BLOCK = { z0: 'i32', cellH: 'f32', cellV: 'f32', maxD: 'f32', b0: 'i32', side: 'i32', ground: 'f32', org: 'vec2f' };
// the stock's tiles (chunks/deck.wgsl): their box (m; w how far apart tiles lie), how many there are, room for them; (z 0), room for towers
const U_DECK = { deck: 'vec4f', shapes: 'vec4f' };
// the sea's tiles over a block, at most four: each one's box's corner (x, its floor's height on level ground, z; w the
// distance's reach, m; 0: not grown yet), its number; their box (m; w how far apart they lie); the stock's tiles' floor over the ground (m)
export const U_SEA_IN = { ...U_BLOCK, ...U_DECK, tiles: 'i32', seaA: 'vec4f', seaB: 'vec4f', seaC: 'vec4f', seaD: 'vec4f', tileA: 'vec2i', tileB: 'vec2i', tileC: 'vec2i', tileD: 'vec2i', seaS: 'vec4f', deckFloor: 'f32' };
export { default as FS_SEA_IN } from './sea-in.wgsl';
// a tower: where it stands (x, its sea's height, z), its box (m; under 0 along x: mirrored; w its floor over that sea), how it is turned (cos, sin), its taper, its top (m); how its texture
// says a distance (m: times x, plus y), how near its edge it may be read, how lively it is all over (0: as the texture says); where along its depth it lies (from, over how much)
export const U_TOWER_IN = { ...U_BLOCK, simO: 'vec4f', simS: 'vec4f', simT: 'vec4f', simK: 'vec4f', simL: 'vec2f' };
export { default as FS_TOWER_IN } from './tower-in.wgsl';
export const U_BAKE_OUT = { z0: 'i32', tex0: 'vec2i' };   // (tex0: the block's first texel in the level)
export { default as FS_BAKE_OUT } from './bake-out.wgsl';
// a block of a far level, straight into it: its first texel, where its towers start in bBlock and how many they are, the tile of the sea whose middle is the last before its
// corner and how far it is from there, over the ground the floor of the stock's tiles (m)
export const U_FAR = { ...U_BLOCK, ...U_DECK, tex0: 'vec2i', t0: 'i32', towers: 'i32', tile0: 'vec2i', tileAt: 'vec3f' };
export const FAR_OUT = 8;   // (its slices a pass)
export { default as FS_FAR } from './far.wgsl';
// a grown shape into the stock: a layer's texels and the distance's reach (m), how much farther its second channel goes (m)
export const U_STOCK = { size: 'vec4f', beyond: 'f32', z0: 'i32' };
export { default as FS_STOCK } from './stock-in.wgsl';
// clouds that go over from one shape to another (render/morph.js): a block of the scratch into a store; then both stores, mixed, into the level (n texels across; share: of
// the cloud to come)
export { default as FS_MORPH_IN } from './morph-in.wgsl';
export const U_MORPH = { n: 'f32', share: 'f32', z0: 'i32' };
export { default as VS_MORPH } from './morph-vs.wgsl';
export { default as FS_MORPH } from './morph-fs.wgsl';
