// Clouds: what the trace, the shadow volume, the sun map, the probe and the mist share
// (chunks/clip.wgsl, chunks/billows.wgsl, chunks/cloud.wgsl)
//
// - The large shapes (sea relief, heaps, towers) come from the clipmaps (render/stream.js): levelAt
//   picks a level by distance (mixed where they hand over, at ~15, ~41–43.5 and ~88–96 km; a coarser one outside a
//   level's valid window), macroAt reads its distance volume (macroGrad its gradient), billowAt its
//   billow scale (how big and how lively the billows of the nearest tower bubble are, the sea's
//   elsewhere: read only where billows are built, never by the empty-space skipping), colAt its
//   column data (the far levels have neither: all their clouds are grown). A tower's largest lobes are in them already: the world's turrets
//   (world/thermals.js), and so are the large billows of a cloud not grown yet
//   (chunks/billows.wgsl: the prototype's two passes, 2.5 km swells and 1 km billows mostly on their
//   crests, moving the surface along its normal).
// - cloudSDF lays the skin on them (cloudSkin): the prototype's surface renderer's (the renderer its
//   shapes were judged in, a crisp body in an approximate light, as this one is): packed domes in five
//   sizes 2.3 apart from 440 m, each 0.85 of its cell high on the towers and 0.45 on the sea (the
//   prototype's path tracer's and its surface renderer's) and drawn in by its mean, so they move the
//   surface in as well as out; looked up halfway toward the nearest point of the large shapes' surface
//   (their normal from macroGrad), in a tile of 8 cells (shaders/noise-dome.wgsl, a seed a channel,
//   the lattice's rows bent) turned as the detail volume is (domeAt: no surface cuts it along its
//   lattice). The smaller sit on the crowns of the larger; on young faces that look up (the billows'
//   liveliness) all of them, elsewhere less of the smaller. Under them the fine billows: the detail
//   volume's alligator noise on cells of 225, 90 and 33 m (looked up turned, detailAt). Each size
//   fades to its mean as its cells shrink from 2 DOME_PX pixels to DOME_PX (lod: the trace's pixel
//   footprint, never finer than a 270-row trace's), and the largest only on bubbles whose billows are
//   big enough. How far they stand out lights them (gLumps). skinOut
//   bounds how far the skin moves a surface out, shellOf adds the stored shapes' looseness
//   (empty-space skipping).
// - densityFromSDF: density from the signed distance, ramping up over a few metres or about a pixel
//   (real cumulus ends within metres), its surface frayed a few metres deep by the detail volume;
//   variations of density inside cloud near the camera (mist streaming past as the bird flies), while
//   the camera is in cloud. The trace takes it in two parts: erodedDepth (the depth under the frayed
//   surface) at its samples, and rampMean, the ramp's mean along the stretch between two of them.
//   Within ~2 km of the camera the edge's fray on top (fray): holes and wisps around the medium's
//   own density, as deep as the edge's reach (edgeReach: metres on a growing head, up to 100 m on an
//   old flank, by the billows' liveliness and a slow field): mist, not a surface, every cloud's
//   edge uneven. The trace's two loops, the light march's first steps, the probe and the mist puffs
//   all read it.
// - lightPath: the light's path toward the sun (6 growing steps from 10 m, each sampled at its
//   middle, the first three with the view sample's detail, of the domes only the two largest sizes
//   (gSizes); then three long steps through the large shapes; past the first three steps other clouds
//   come from the sun map: sunMapAt): the optical depth through the point's own cloud and through
//   those beyond (sunTau: all of it). What it is for: chunks/lightgrid.wgsl, the clouds' light.

import { DOME_CELLS, SUN_COL_N } from '../constants.js';

// uniforms of the clipmap lookups (part of the uniforms of every shader that includes them)
export const U_CLIP = {
  lvA: 'vec4f[4]',      // per level: 1 / extent, toroidal offset x, z, 1 / height
  lvV: 'vec4f[4]',      // per level: valid window (min x, min z, max x, max z)
  lvF: 'vec4f[2]',      // the far levels' places in the texture they share: the first layer, the lowest and the highest read (of its depth)
};

export const U_CLOUD = {
  tsvA: 'vec4f',        // shadow volume: the same as lvA
  tsvV: 'vec4f',
  smA: 'vec4f',         // the sun map's fine level (render/sunmap.js): along the sun's way, the scale and offset of the
  smB: 'vec4f',         //   texture's x, across it of its y; its height's (z, wrapped) scale, offset, the sun's slope, half a texel's z
  smV: 'vec4f',         //   its valid window (along: min, max; across: min, max)
  smCA: 'vec4f',        // the same of its coarse level
  smCB: 'vec4f',
  smCV: 'vec4f',
  domeOff: `vec4f[${DOME_CELLS.length}]`,   // the skin's dome tile at each of DOME_CELLS: where the render origin, turned, falls in it (cells), and the cell (m)
  detailOff: 'vec3f',   // the detail volume's lookup: the render origin, turned and wrapped
  sunDir: 'vec3f',
  sunCol: `vec3f[${SUN_COL_N}]`,
};
