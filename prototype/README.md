# The cloud prototype

A bench beside the piece for two questions the engine is too slow a place to answer: **what shape a
generated cloud should have**, and **what it has to look like to pass for a photograph**. It generates
clouds, bakes them, and draws them three ways, one of them a path tracer that reproduces a film
studio's own render of its cloud.

It is not part of the piece: nothing here is built into `dist/index.html`, tested by `npm run verify`
or meant for `main`. It lives on `improve-clouds`. It uses the repo's own tools (`tools/browser.js`,
`png.js`, `image.js`, `wgsl.js`, `world/load.js`) and adds no dependency. Nothing is real time.

This folder is the current state only. How it got here (the rounds of shapes, the blind
reviews, what failed and why) is in [PLAN.md](../PLAN.md), "Next: a new representation"; the
rounds' pictures are in `screenshots/prototype/` (git-ignored, on the author's machine).

## Where it stands

**The shape.** A cloud is a ridge of groups of turrets over a broad low body; a turret is a stack
of a few big billows under a head as wide as itself, each billow with one to three large lobes
([cloud/mass.mjs](cloud/mass.mjs)). Two passes of large billows are baked onto that
([cloud/recipe.mjs](cloud/recipe.mjs)), and the surface renderer adds a skin of packed domes in five
sizes at draw time ([page/surface.js](page/surface.js)). This is the build that won reviews 47 to
49; a seed draws everything, and seeds 4 to 9 were never tuned on. What reviewers still find: one
dominant size of lobe, turrets as columns of one width, the finest crisp detail missing on crowns.

**The look.** The surface renderer, in which every shape round was judged, reads as plaster beside
a photograph. Drawn as a soft medium and path traced ([page/shaders/chunks/paths.wgsl](page/shaders/chunks/paths.wgsl)),
Disney's cloud data comes out as Disney's own picture of it (3.0 levels of mean difference over the
frame, the same softness at every scale), and the generated cloud reads as a cloud from every side.
What then tells the generated cloud from a real one is its fine structure: crumb of one small
size where Disney's cloud has large smooth billows, a base cut flat.

**Open, in this order.**

1. The cheap light ([page/shaders/chunks/march.wgsl](page/shaders/chunks/march.wgsl)) is **not fitted**: its numbers come from a
   fit that read blurred densities which were partly empty (a fault since mended). Fit it to the
   path tracer's frames (`render.mjs march --fit`), and under the piece's own low sun, not only
   Disney's high one.
2. The generated cloud's fine structure, judged in the path tracer: fewer small crumbs, larger
   smooth billows. The medium has no domes yet (they exist only in the surface renderer).
3. What of this the engine can afford.

## Layout

```
render.mjs            the command: a cloud, a renderer, cameras -> pictures in out/<label>/
check.mjs, check.json the bench against itself: every renderer must give the bytes it gave before
scene.mjs             Disney's scene (camera, sun, medium), its picture's sky, the fitted light, the cheap light's numbers
cloud/                a generated cloud, in Node: its mass (mass.mjs), its bake and its medium (recipe.mjs)
page/                 the WebGPU page render.mjs drives: the bake, the three renderers, their shaders
lib/                  the page in headless Chromium (page.mjs), a path-traced frame developed (develop.mjs), the cheap light's fit
tools/                develop a frame again, measure a render against a reference, lay pictures out on a sheet
disney/               fetch Disney's cloud data, read its VDB into a density volume
engine/               the piece's towers as blobs for this bench
data/, out/           the downloaded data and everything rendered (git-ignored)
```

## Commands

From the repo's root; `npm install` once (the bench runs in the tools' headless Chromium, on the GPU).

```sh
# a generated cloud as a crisp surface with its skin, as the shape rounds saw it (seconds)
node prototype/render.mjs surface best --seeds 4,5,6 --views p2,p6c

# the same cloud as a soft medium, path traced, from six sides (2 minutes a view at 256 samples)
node prototype/render.mjs paths sides --seeds 4

# ... and under the cheap light (half a second a view)
node prototype/render.mjs march cheap --seeds 4

# Disney's cloud in its own scene, path traced (7 minutes at 512 samples and its picture's size)
node prototype/render.mjs paths disney --volume prototype/data/volumes/half.u8 --size 1998x1080 --samples 512

# how far that frame is from Disney's picture
node prototype/tools/measure.mjs prototype/data/disney/wdas_cloud_hyperion_render.png prototype/out/disney/half-scene.png
```

`render.mjs`'s header lists the views and options. A path-traced frame is kept as four plain numbers a
pixel (`.f32`, described by its `.json`), so its light and display can be changed without tracing
again: `tools/develop.mjs` develops it with another pixel filter or light, or fits the light to a
reference picture. `tools/sheet.mjs` lays pictures out side by side with labels (and one crop of
each), for the author or a blind reviewer.

After a change that should not change a picture: `node prototype/check.mjs` (half a minute). After
one that should: look at the pictures, then `node prototype/check.mjs --write`. The recorded frames
belong to the GPU and browser named in `check.json`.

To compare the engine's towers with a generated cloud like with like (one renderer, one camera, one
light): `node prototype/engine/export-tower.mjs world x,z` writes a tower of the piece's world as
blobs, and `render.mjs --blobs` draws it.

## The Disney data

Walt Disney Animation Studios' cloud data set (https://disneyanimation.com/resources/clouds), a
cloud modelled on a photograph, with the studio's own render of it. It is licensed CC BY-SA 3.0 and
is used here **only to measure against**: nothing of it goes into the piece or into git.

```sh
node prototype/disney/fetch.mjs                      # the files the bench uses, 550 MB, into data/disney/
node prototype/disney/vdb-to-density.mjs prototype/data/disney/wdas_cloud_half.vdb prototype/data/volumes/half.u8
node prototype/disney/vdb-to-density.mjs prototype/data/disney/wdas_cloud_sixteenth.vdb prototype/data/volumes/sixteenth.u8
```

The sixteenth is what `check.mjs` renders; the half is what was matched to the picture (the whole
cloud is 3 GB and would not fit a texture). The downloaded files are data: keep scripts out of
`data/`.

## What to know before trusting a picture from here

- **Three lights, not one.** The surface renderer has the photographs' light (a sun 38 degrees up
  toward -z); march and paths have Disney's scene (a sun 50 degrees up toward +x) and its picture's
  sky. Neither is the piece's sun, 7 degrees up.
- **The generated cloud is not the same thing in the surface renderer and in the two others.** The
  surface renderer draws the baked field with a skin of domes; march and paths draw the field
  alone, its edge roughened by two sizes of noise ([page/shaders/chunks/medium-field.wgsl](page/shaders/chunks/medium-field.wgsl)).
- **The field is coarse**: cells of 56 m, 8 bits of distance. From 9 km its pieces show hard edges.
- **A seed's cloud is fixed.** `cloud/mass.mjs` keeps the order of a seed's draws so that seeds 1
  to 9 stay the clouds PLAN.md and the reviews speak of; `check.mjs` holds it to that.
- **Scores from this bench do not carry over to the engine** (PLAN.md): the prototype was judged at
  10 m a pixel in daylight, the engine shows its towers 13 to 46 km off under a low sun.
- A session's eye for its own variants has lost to a reviewer who saw only pictures under neutral
  letters, every time it was tried. Rank variants that way, against the author's photographs 2 and 6.
