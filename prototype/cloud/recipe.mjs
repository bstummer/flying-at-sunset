// A generated cloud beyond its mass (mass.mjs): the grid it is baked into, the passes of billows the bake adds, and what it
// is as a medium for the volume renderers. Used by render.mjs; the page's bake (page/bake.js) and medium (page/medium.js) take
// these as they are.

// The field: 24.2 km square, from 300 m to 12.4 km, in cells of 56 m; its bytes span 2000 m of distance (8 m a step).
export const FIELD = { dims: [432, 216, 432], cell: 56, origin: [-12096, 300, -12096], range: 2000 };

// The billows the bake adds to the blobs' surface, large first (page/shaders/billows.wgsl): two light passes of large noise
// that gather the blobs' billows into swells. The sizes under them are the surface renderer's domes.
//   height, size (m); seed; drawnIn: how far the whole surface moves in, of the height (so bumps stand out of a body that
//   keeps its girth); down: the share of the height on faces that look down; old: on old cloud; toSurface: how far toward the
//   surface the noise is looked up (1: at the nearest point on it); onto: the pass before (ratio: its size against this
//   one's; keep: how much this pass keeps to its peaks; from, to: the heights on its bumps where this pass begins and is whole)
export const PASSES = [
  { height: 400, size: 2500, seed: 1, drawnIn: 0.4, down: 0.5, old: 0.8, toSurface: 0.45, onto: null },
  { height: 150, size: 1050, seed: 3, drawnIn: 0.15, down: 0.35, old: 0.8, toSurface: 0.45, onto: { ratio: 2.38, keep: 0.25, from: 0, to: 0.5 } },
];

// The cloud as a medium (page/shaders/chunks/medium-field.wgsl): full inside, ramping out over the edge's width, its surface
// moved first by two sizes of billow noise, cut flat at a base. Lengths in m.
//   extinction: at full density, 1/m (a mean free path of 7 m: about twice a real cumulus's, so its edge stays crisp from
//   17 km); g: the phase function's, as Disney's scene has it.
// What it lacks against the surface renderer's cloud: the domes (the skin), which are drawn there and not baked.
export const MEDIUM = { kind: 'field', extinction: 0.15, g: 0.877, edge: 100, base: 1900, noise1: [300, 2600], noise2: [30, 700] };
