// Constants several modules share: the sun (low, toward −Z) and its light's colour, the wind, the
// noise volumes' sizes and tiles and the detail volume's turn, the render origin's step, the clouds'
// ceiling and medium, the sun colour table's heights, the high cloud's sheets, the
// clipmap levels' grids, the sun map's grids, the atmosphere.
// The shaders get CLOUD_TOP, the medium, the tiles, the turn, the atmosphere, the sun colour
// table's and the high cloud's sheets and the sun map's sizes from here too (FOR_SHADERS,
// render/gpu.js).

import { DEG, norm, rotation } from './math.js';
import { params } from './core/params.js';

// The sun: 7° up, toward -Z (?sun: another height, in degrees). At 5° most of the sea lay in other
// clouds' shadow, away from the sun nearly all of a view; at 7° most of what is in view lies in its
// light, and its light is as golden as at 5° (SUN_LIGHT_MU).
const SUN_ELEV = (params.sun ?? 7.0) * DEG;
const SUN_AZIM = 0.0;
export const SUN_DIR = norm([Math.sin(SUN_AZIM) * Math.cos(SUN_ELEV), Math.sin(SUN_ELEV), -Math.cos(SUN_AZIM) * Math.cos(SUN_ELEV)]);
// The sunlight's colour (render/sun.js): as through the air toward a sun at most 5° up, the haze of an
// evening that the atmosphere's one layer of aerosols lacks (the sky keeps the sun's true height).
// Through the clear air of a 7° sun lit faces paled toward cream and the view into the sun whitened.
export const SUN_LIGHT_MU = Math.sin(Math.min(SUN_ELEV, 5.0 * DEG));
export const WIND = [3.2, 0, 1.4];    // m/s: the fibres drift with it (render/frame.js); the clouds hold still
export const WIND_ANG = Math.atan2(WIND[2], WIND[0]);
export const DETAIL_N = 64, DETAIL_TILE = 512;   // the detail volume: texels a side, and m it tiles over
// The detail volume is looked up turned in 3D (row-major: the tile's coordinates of a point), tilted
// 14°: a surface, level or upright, cuts its tile obliquely, so its domes don't repeat every 512 m.
// A copy of a level stretch's pattern lies ≥ 26 m above or below it within 1.5 km, ≥ 12 m within
// 3 km (tests/constants.test.js).
export const DETAIL_ROT = rotation(norm([0.5248, 0.8512, -0.0102]), 0.4684);
// The skin's packed domes (chunks/cloud.wgsl): a tile of DOME_TILE cells (8 of them, 2 MB, overflowed a GPU's cache: the trace and all that
// marches the skin took a fifth longer), DOME_N texels a side and DOME_MIPS
// levels, the domes of a seed in each channel (shaders/noise-dome.wgsl), looked up turned as the detail
// volume is, at these cells (m): DOME_SIZES sizes 2.3 apart from 440 m (the prototype's surface
// renderer's five, down to 16 m)
export const DOME_TILE = 6, DOME_N = 16 * DOME_TILE, DOME_MIPS = 5, DOME_SIZES = 5;
export const DOME_CELLS = Array.from({ length: DOME_SIZES }, (_, k) => 440 / 2.3 ** k);
// What the skin's slow fields are looked up at (m a tile of the detail volume: how strong each size of domes stands, how far they
// are pulled aside), and the edge's reach, REACH_TILE. The render origin, turned, is added to each lookup (render/frame.js), wrapped at
// a length all of its tiles go into: a snap of the origin changes no cloud (tests/constants.test.js)
export const SLOW_TILES = [11000, 5200, 9000], SLOW_WRAP = 2574000;
export const REACH_TILE = 4 * DETAIL_TILE;
export const ORIGIN_Q = 81920;        // m: the render origin snaps to multiples of this
// The atmosphere (km, 1/km; Hillaire 2020's, the aerosols ×2.2: a hazier evening than his clear day):
// the planet's and the atmosphere's radii, Rayleigh scattering and its scale height, aerosol
// scattering and absorption (Bruneton's single-scattering albedo 0.9) and their scale height,
// ozone's absorption. The sky (chunks/atmo.wgsl) and the sun's colour (render/sun.js) share them, but for the ozone.
export const RG = 6360, RT = 6460;
export const RAY_S = [5.802e-3, 13.558e-3, 33.1e-3], RAY_H = 8.0;
export const MIE_S = 3.996e-3 * 2.2, MIE_A = 0.444e-3 * 2.2, MIE_H = 1.2;
export const OZO_A = [0.650e-3, 1.881e-3, 0.085e-3];
// The sky's ozone: more of it, which takes the green out of the evening's light; the blue overhead is deeper by it (the sunlight on the clouds is left as it was)
export const OZO_SKY = OZO_A.map(c => 1.25 * c);
export const CLOUD_TOP = 14000;       // m: nothing rises above this
// The sun's colour by height (render/sun.js, the shaders' sunCol): SUN_COL_N heights SUN_COL_DH m apart
export const SUN_COL_N = 16, SUN_COL_DH = 750;
// The sky's high cloud (render/frame.js, shaders/taau.wgsl), two sheets of one texture (shaders/highcloud.wgsl), HIGH_N texels a side, at fixed
// heights (m): the cirrus, and thinner fibres over the towers' heads (at 6 and 8 km its streaks crossed them). How a sheet's tile
// lies: so long (m) and turned so far (degrees), as math.js's tileAt takes it. HIGH_WEATHER: where there is any cirrus, by the
// texture's broad pattern far larger, so that a sky doesn't repeat with the tile
const lies = (tile, turn) => [Math.cos(turn * DEG) / tile, Math.sin(turn * DEG) / tile];
export const HIGH_N = params.nogrid ? 512 : 2048;   // (?nogrid: a software GPU's frame)
export const CIRRUS_H = 9800, CIRRUS_AT = lies(32000, 20), FIBRES_H = 12600, FIBRES_AT = lies(64000, 80), HIGH_WEATHER = lies(117000, 0);
// The clouds' medium: the extinction inside (1/m; cumulus measure 0.05–0.12), and how it thins
// toward the surface, where dry air mixes in (Nubis³'s profile): a step at the surface to
// CLOUD_EDGE0 of it, rising to all of it CLOUD_EDGE_W m in (chunks/cloud.wgsl; tools/light/ judges
// the light in it)
export const SIGMA = 0.07, CLOUD_EDGE0 = 0.5, CLOUD_EDGE_W = 40;
// The clipmap levels' grids (render/stream.js): cells
// (m) across and up, layers, columns across (each level's window: ±16, ±49, ±102 and ±256 km), the
// distance the bake clamps to, how far apart the nodes of a block's ground lie (m: world/far.js), and the far ones' first layer in the texture they share. (A field holds lobes four to five times its cell: the middle
// level's 256 m keep a tower's 1 km lobes out to 45 km, its 512 m before lost them even from 30;
// the prototype's step 1, archive/plan-2026-12-22.md)
export const CLIP_LEVELS = [
  // (?nogrid, a software GPU's frame: cells twice as large, an eighth as many)
  params.nogrid ? { cell: 128, cellV: 128, nz: 112, n: 256, maxD: 1200, ground: 512 } : { cell: 64, cellV: 64, nz: 224, n: 512, maxD: 1200, ground: 512 },
  { cell: 256, cellV: 256, nz: 56, n: 384, maxD: 4000, ground: 512 },
  { cell: 320, cellV: 320, nz: 48, n: 640, maxD: 8000, far: true, ground: 640, z0: 0 },
  { cell: 800, cellV: 448, nz: 32, n: 640, maxD: 12000, far: true, ground: 1280, z0: 48 },
];
// The sun map's grids (render/sunmap.js), a fine level and a coarse one around it: texels `da` m
// across the sun's way, `dv` m apart in height along its rays and `dw` m along them; SM_NA, `nv`,
// SM_NW of each (the height band from SM_H0 up, above the ceiling); the first clipmap level its
// bake reads, `lv0` (the coarse level's texels need no L0, whose window, moving with the camera,
// made what it baked depend on where the camera was); how far (texels along, across) the camera
// may wander before its window moves, `steps` (~2 km; the coarse one's ~5 and 4 km); the columns
// across baked a frame while it moves, `slab` (the whole window in SM_NA / slab frames); the march
// past each in SM_PIECES pieces. A texel holds the light that gets through and its SM_ROOTth root,
// which the shadow of the clouds near by is read from (chunks/cloud.wgsl, sunMapAt)
export const SM_NA = 256, SM_NW = 64, SM_H0 = 300, SM_PIECES = 7, SM_ROOT = 3;
export const SM_GRIDS = [
  { da: 64, dv: 32, dw: 320, nv: 440, lv0: 0, steps: [6, 32], slab: 2 },
  { da: 256, dv: 128, dw: 1280, nv: 112, lv0: 1, steps: [4, 16], slab: 1 },
];
// The air's shade (render/air.js): a grid of the frame, its columns across and up, its slices out to AIR_FAR (m), each farther
// off by more (by the square: 30 m at first, 1 km at 10, 3 at 100). A column is 0.5 to 0.7° wide: the sun map's texels some 5 km off
export const AIR_W = 128, AIR_H = 72, AIR_D = 64, AIR_FAR = 120000;
// what the shaders get from here: render/gpu.js declares these in front of each
export const FOR_SHADERS = {
  CLOUD_TOP, SIGMA, CLOUD_EDGE0, CLOUD_EDGE_W, DETAIL_TILE, REACH_TILE, SLOW_TILES, DETAIL_ROT, DOME_TILE, DOME_MIPS, DOME_SIZES, RG, RT, RAY_S, RAY_H, MIE_S, MIE_A, MIE_H, OZO_SKY,
  SM_NA, SM_NW, SM_PIECES, SM_ROOT, SUN_COL_N, SUN_COL_DH, CIRRUS_H, CIRRUS_AT, FIBRES_H, FIBRES_AT, HIGH_WEATHER,
  AIR_W, AIR_H, AIR_D, AIR_FAR,
};
