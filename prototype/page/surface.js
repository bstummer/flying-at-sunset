// The surface renderer (shaders/surface.wgsl): the baked field as a crisp body with its skin of domes, on a deck of cloud, in
// the photographs' light. SKIN holds its numbers: the winner of reviews 47 to 49 (archive/plan-2026-12-22.md), each to be tried through
// render.mjs's --par.

import { dev, computePipeline, compute, drawPipeline, sumFrames, resolve, cameraFrame } from './gpu.js';
import { common } from './common.js';
import { field } from './bake.js';

export const SKIN = {
  // the light: a white sun 38 degrees up toward -z, a deep blue sky exposed for the cloud, a grey-blue from below
  sunElev: 38,
  sunCol: [8.2, 7.9, 7.3],
  skyCol: [0.06, 0.077, 0.132],
  floorCol: [0.0275, 0.03, 0.0385],
  skyBright: 0.3,          // the sky behind the cloud
  deckDim: 0.5,            // the deck's light against the cloud's, so white cloud stands off it
  cleft: 0.3,              // the sky's light in a cleft, against the open
  depthKept: 0.5,          // from one order of scattering to the next: how much of the depth toward the sun counts,
  lightKept: 0.55,         //   and how much light is left
  haze: 500000,            // the air's (m)
  // the edge
  edgeYoung: 14,           // its width on young cloud (m): crisp
  edgeOld: 600,            // and on old cloud (here: the deck)
  eatOld: 0.75,            // how deep wisps eat old cloud
  powOld: 1.5,             // old cloud's density across its edge, as a power
  fringe: 0.03,            // the thin haze beyond the edge: its density,
  fringeWidth: 0.2,        //   and its width (of 110 m on young cloud)
  deckYouth: 0.6,          // how young the deck counts
  // the domes: packed bumps raised on the body, the largest first, each size on the crowns of the one before
  dome: 0.45,              // a dome's height against its cell
  domeCell: 440,           // the largest size's cell (m)
  domeSizes: 5,
  domeRatio: 2.3,          // a size against the next
  domeOnCrowns: 0.6,       // how much a size keeps to the crowns of the one before (out of its creases)
  domeValley: 0.15,        // how round the valley where two domes meet (of a cell)
  crownYouth: [0.5, 0.85], // the field's youth between which a face that looks up counts as a crown: the relief whole there
  domeOffCrown: 0.85,      // elsewhere (flanks, shade, old cloud) the largest sizes keep this share of their height,
  domeKept: 2,             //   this many sizes do,
  domeOffCrownStep: 0.4,   //   and each size below keeps this share of the one above
  domeBend: 0.3,           // how far a size's lattice is bent out of its rows (of two cells)
  domeWhole: 0.2,          // a dome is drawn whole where a pixel is under this share of its size,
  domeGone: 0.45,          //   and not at all above this
  domeLite: 2,             // how many sizes the light's long steps see
  domeShade: 0.2,          // how much darker a point low between domes
  // the billows smaller than the domes, from the noise volume, where a pixel is small enough to show them
  fine: 28,                // their height (m)
  fineLow: 1,              // the share of their larger size
  finest: 14,              // a smaller size again (m),
  finestUnder: 8,          //   drawn where a pixel is under this (m)
  fineOffCrown: 0.3,       // their share on faces that are no crown
};

let deck = null;

// view: { cam, look, fovy (degrees), w, h, frames, exposure, par: numbers of SKIN to replace } -> the frame, rgba8, base64
export async function surface(view) {
  if (!deck) {
    deck = dev.createTexture({ size: [1024, 1024], format: 'rgba16float', usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
    await compute(await computePipeline('deck'), [deck], [128, 128, 1]);
  }
  const P = { ...SKIN, ...view.par };
  const { w, h, frames } = view;
  const { fwd, right, up } = cameraFrame(view);
  const el = P.sunElev * Math.PI / 180;
  const pipeline = await drawPipeline('surface', 'rgba16float', true);
  const uniforms = (frame) => new Float32Array([
    ...view.cam, Math.tan(view.fovy * Math.PI / 360),
    ...right, w / h,
    ...up, frame,
    ...fwd, 0,
    0, Math.sin(el), -Math.cos(el), 0,
    ...field.origin, field.cell,
    ...field.dims.map((n) => n * field.cell), field.range,
    w, h, P.skyBright, P.deckDim,
    ...P.sunCol, 0,
    ...P.skyCol, P.cleft,
    ...P.floorCol, 0,
    P.edgeOld, P.edgeYoung, P.eatOld, P.powOld,
    P.fringe, P.fringeWidth, P.haze, P.deckYouth,
    P.depthKept, P.lightKept, 0, 0,
    P.fine, P.fineLow, P.finest, P.finestUnder,
    P.dome, P.domeCell, P.domeSizes, P.domeRatio,
    P.domeOnCrowns, P.domeValley, P.domeOffCrown, P.domeOffCrownStep,
    ...P.crownYouth, P.domeKept, P.domeBend,
    P.domeWhole, P.domeGone, P.domeLite, P.domeShade,
    P.fineOffCrown, 0, 0, 0,
  ]);
  const sum = await sumFrames(pipeline, w, h, frames, 6, (f) => [uniforms(f), field.texture, common.noise, common.warp, deck, common.linear, common.repeat]);
  const pixels = await resolve(sum, w, h, frames, view.exposure, 0, 0);
  sum.destroy();
  return pixels;
}
