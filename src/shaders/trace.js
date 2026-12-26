// The cloud raymarch (low resolution), in passes one after another (render/trace.js)
//
// - find-tiles, find: where each ray first meets a cloud;
// - trace: the march from there on, through the clouds: what gets through, the air's light, the depths; a sample to be lit goes into a list
//   (chunks/samples.wgsl), and as the march goes on, how much of its light the ray takes;
// - trace-light: the light of every sample in the list; trace-face, before it: how each cloud a ray meets faces the light, and which way it faces (chunks/facing.wgsl), where the ray comes in;
// - trace-sum: a ray's samples' light, each times what the ray takes of it, onto what the march made.
// The list keeps the light's work packed: in the march itself, where rays come to their lit samples at other steps than their
// neighbours, it took a GPU six times as long. Two traces are compiled: the one for a camera that may be in cloud (OWN) marches that cloud first.
//
// Up to 360 steps to 250 km or CLOUD_TOP (14 km), on a curved planet, with no jitter:
// the same ray gives the same light, and the ray beside it nearly the
// same (a jittered march is grain the history averages at rest and can't where near clouds move
// past, at their edges most of all). Empty space is skipped by dm − shellOf − margin; near surfaces
// it sphere-traces (where a ray first meets a cloud is found by a pass of its own, in far finer strides: find.wgsl); the detail
// fades with the pixel's footprint (u.pix: a steadied one, render/pixels.js); on entry the boundary
// is found by a few Illinois regula-falsi steps (else far clouds look dark and speckled); inside,
// the ray is taken in stretches between samples a fixed optical depth apart (σ = 0.07/m; finer in
// the rim, a third of a pixel wide on the billowy tops), a stretch's density exact between its ends
// (the frayed edge's ramp, chunks/cloud.wgsl's rampMean) and its light the lit samples' at its
// ends: each sample has a light march of its own until little gets through (about three a
// cloud's face), none takes another's; it goes on until 4% of the deep light is left (DEEP_END). The camera's own cloud (a ray that starts in cloud, until
// it is clear of cloud) is marched first, in a loop of its own: from the camera in fine steps the
// same for every pixel, each cut at a surface it crosses, frayed as every near cloud (shreds and
// holes), on through the air near it (a ray skimming a top dips in and out: one cloud, lit toward
// the main loop's skin by how far clear the gap took it), greyed deep in and lit as the main loop
// lights a surface, with variations deep in; how much light gets through it goes out with
// the depth (the high cloud lies behind it; the history keeps it, shaders/taau.wgsl), and
// the depth the history is reprojected by is that of what shows through it: where half of what
// comes from behind it is taken (the mean over all a ray meets lay between a near cloud's frayed edge and what is behind it, and
// went with neither: a dotted fringe trailed behind near clouds); beside it where a tenth is, and where all but a thirtieth, by
// which the upsampling knows a veil from what is seen through it.
// Light (chunks/lightgrid.wgsl): the sun's first scattering at the point, its shadow through every cloud (lightPath
// marches 6 growing steps toward the sun, the first with the view sample's detail, then on through its cloud's large
// shapes; other clouds' shadows past its first ~90 m come from the sun map, render/sunmap.js; past the map's window and
// past the march's reach, the shadow volume's), as far in as the medium shows; and all the rest of the light, the deep
// light: the light grid's (render/lightgrid.js: the sky's, the sea's and the cloud's own scattered light, solved on
// cells around the camera) and what the grid misses within its cells, from farther in along the ray: it fades by half
// the medium's optical depth, so the ray goes on past where the medium has closed, into what lies behind a billow's
// edge. The grid's part falls on a billow by the way it faces (turned: tops lit by the sky, folds hardly, a face toward sunlit cloud gold); its
// domes' crowns get more of the deep light, the creases between them less (gLumps, to 1.5 pixels); and in shade all of it is set darker, with
// more contrast and in one quiet blue violet the darker it is (shaped). Against the sun a cloud's edges glow, as wide as they are thin (RIM_GLOW,
// RIM_DEEP). And the sun's part of a ray's light, all its samples together, has the colours a photograph of the hour gives it, rose, orange, gold and
// cream by how bright it is, and more light and dark (golden, trace-sum.wgsl). Both taken
// as at a cloud's edge LIGHT_SKIN thick, whatever the outline's ramp (the same at any resolution of the trace), with a
// colour film's saturation (CLOUD_SAT); haze by optical depth (scale height 6 km: the farthest clouds the haziest),
// dark where it lies in the clouds' shadow (shaders/air.js).
// ?dbg=1..7 sets DBG: normals, sun visibility, the shadow volume and the sun map (the light that gets through other
// clouds from a point), march cost, lighting (5 the first scattering, 6 the deep light, 7 the deep light of a grid baked
// with the sky's light alone; outside the camera's own cloud).

import { U_CLIP, U_CLOUD } from './cloud.js';
import { U_LIGHTGRID } from './light.js';

export const U_TRACE = {
  ...U_CLIP, ...U_CLOUD, ...U_LIGHTGRID,
  res: 'vec2f', jitter: 'vec2f', tanHalf: 'vec2f',
  pix: 'f32',   // how large a pixel of the trace is, 1 m off (m): the one the shapes are drawn for (render/pixels.js's steadied)
  camPos: 'vec3f', camRight: 'vec3f', hazeK: 'f32', camUp: 'vec3f', camFwd: 'vec3f', dbgMode: 'i32',
  litKeep: 'i32', litRoom: 'i32',   // how many samples of a ray always have their place in the list, and up to how many in it the rest are taken (render/bands.js)
};
// (the debug views of ?dbg=N are compiled in only when asked for: setup.js sets DBG)
export { default as FS_TRACE } from './trace.wgsl';
export { default as CS_TRACE_LIGHT } from './trace-light.wgsl';
export { default as CS_TRACE_FACE } from './trace-face.wgsl';
export { default as FS_TRACE_SUM } from './trace-sum.wgsl';
export { default as CS_FIND } from './find.wgsl';
export { default as CS_FIND_TILES } from './find-tiles.wgsl';
