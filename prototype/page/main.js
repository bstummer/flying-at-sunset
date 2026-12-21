// The bench's page: no canvas, nothing to see. lib/page.mjs opens it and calls window.bench.
//   bake(cloud)       a generated cloud's blobs to the field (bake.js)
//   surface(view)     the field as a crisp body with its skin, in the photographs' light (surface.js) -> pixels
//   march(options)    a medium under the cheap light (march.js) -> pixels
//   paths(options)    a medium path traced (paths.js) -> the sums, raw
//   setSky(sky)       the piece's sky, for paths in its light
//   setSea(sea)       the world's sea for paths in its light, in place of the flat deck (null: the deck again)
//   gridBake(options) the light past the sun's first scattering baked into a grid, for paths({ approx }) (paths.js)
//   gridFast(options) the same grid by a solve (shaders/chunks/grid-fast.wgsl)
//   gridLoad(grid)    a grid baked before, put back
//   gridSums()        that grid's sums, raw
//   shellBake(o)      a fine store of the light near the surface over that grid, for paths({ split: 'shell' })
// Pixels come back as base64 text.

import { init } from './gpu.js';
import { makeCommon } from './common.js';
import { bake } from './bake.js';
import { surface } from './surface.js';
import { march } from './march.js';
import { paths, setSky, setSea, gridBake, gridFast, gridLoad, gridSums, shellBake } from './paths.js';

try {
  await init();
  await makeCommon();
  window.bench = { bake, surface, march, paths, setSky, setSea, gridBake, gridFast, gridLoad, gridSums, shellBake };
  window.__ready = true;
} catch (e) {
  console.error('the page did not start: ' + e.message);
  window.__failed = true;
}
