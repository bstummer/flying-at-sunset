# Plan

Where the piece stands, what comes next, what is broken, and the few lessons worth knowing before
starting. [CLAUDE.md](CLAUDE.md) has the vision and the rules; how things work is in the module headers.

**Nothing here closes a door.** Only the author's rulings (below) bind; the rest is what was true on the
code of its day. If you have a better idea, or a reason to think an old one would work now, try it.
Everything that was tried, with numbers and dates, is in
[archive/plan-2026-12-22.md](archive/plan-2026-12-22.md): search it when a detail would help, no need to
read it first.

**Keep this file under about 150 lines.** Something finished or fixed comes out. A lesson goes in only if
it would save a later session real work, in a line or two. Longer accounts go in `archive/`.

## Where it stands (2026-12-23)

- **Shape.** Clouds are a distance field in three nested levels (cells of 64 m, 256 m, 2 km). The towers are grown by a simulation of
  moist air on the GPU, in the background as the bird flies, each its own (`src/world/plans.js`: what feeds one; `src/render/grow.js`: the
  simulation; `src/render/towers.js`: which, when): coarse within 55 km, its last minutes again on cells of 45 to 70 m within 27 km. One not
  grown yet, and those farther off, are the older groups of ellipsoids (`src/world/group.js`). The sea is still heaps of 2D domes with large
  billows baked on. Packed domes in five sizes are added at render time (`cloudSkin`).
- **Light.** All light but the sun's first scattering comes from a light grid solved around the camera, in
  four levels out to 98 km (`src/render/lightgrid.js`), read along the view ray. It replaced a per-pixel
  formula that lit every dome like a plaster ball. In flight it is baked in slices, without hitches.
- **`prototype/`** is a path tracer beside the piece: the reference for how the light should look. How to run
  it: [prototype/README.md](prototype/README.md).

**The look to aim for**: the author's twenty photographs of real cumulus (five in
[reference/photos/](reference/photos/README.md), all in `screenshots/refphotos/` on the author's machine, listed in
the archive); the frames in [reference/renders/](reference/renders/README.md) are the nearest made so far. What the photographs share:
- several turrets of clearly different heights and girths, some leaning, with dark clefts reaching well down;
- big billows carrying smaller ones over three or four sizes, knobbly at the tops, smoother below;
- crisp crowns beside flanks and bases that fray and dissolve, with scraps beside them;
- a sea that is a broken, fine-celled deck, not smooth mounds.

## Next

**First: the sea grown the same way**, keeping its large relief (the author, 2026-12-22). Beside the grown towers it is what looks made:
heaps like hills, smooth or mottled, with glowing white patches where a tower meets it.

**Then what is open in the grown towers:**
- **The start** waits for the towers in sight: 16 s to the first picture on the laptop, about 7 more than before (at most 10 s of growing on
  a slow GPU, then the rest in flight). Those behind the bird follow over the first minute or two; the old shape is swapped at once, seen if one looks there.
- **Past 44 km** (the 2 km level) towers are still the old ones, faded over from 34 km: two shapes through each other in the haze.
- **Edges** are all equally crisp; old towers (`u` over 0.9 in the plan) dry and stir but don't look dissolved.
- **Memory**: about 370 MB for the simulation's grids, 230 for the near level, 290 for the light: nothing measured on integrated graphics.
- **The flight** knows the old shapes: the rising air is felt round their ellipsoids, whose place, height and girth are about the grown tower's.

The rest, in an order that made sense when written; change it freely.

1. **Before a push to `main`**: `npm run verify` on the laptop's GPU. CI draws only `start`, without the light
   grid (the author, 2026-12-22): the light grid takes SwiftShader tens of minutes a page.
2. **Weaker computers.** Integrated graphics is the target and has never been measured: ask the author for
   `?bench` on one. At stake: about 1 GB of GPU memory (above), 8 s of growing on the NVIDIA laptop before the first picture, and all
   four light levels baked before it (1.8 s there).
3. **A blind review of the new light** against the one before it (captures `e3-after`). Not done yet.
4. **Broad shade is flat and dull** (`belly`, the tower in `start`, the near sea in `giant` and `far`): grey
   where the vision wants luminous blue. The grid's formula knows the cloud toward the sun, but nothing
   finer than its cells for the sky's light. Taller domes on the sea (`DOME_H_SEA` 0.85 for 0.45) help
   `side` and `belly` but turn `start`'s near sea into rows of balls.
5. **The shape** of the farthest towers, still the old ones: smooth, or like stacks of equal balls.
6. **In cloud** (`inside`, `entry`, `exit`, `under`): deep in it the frame is an even card. The fog should
   thin and thicken, brighter toward the light, and show the way out. Going in changes the screen too
   abruptly, even at an edge: much is switched by the density at the camera (`inCloud`), not by how much
   fog lies ahead.
7. **Air and sky**: haze that knows shadow (shafts, layered distance) and keeps the towers' bases visible
   toward the sun; deeper blue overhead, rose opposite the sun; cirrus whose streaks don't all run one way.
8. **Ice**: no tower has an anvil. It wants a thin, smooth, fibrous sheet, not more lobes.
9. **Loading** is a wordless gradient, now for 16 s on the laptop.

## The author's rulings

Taste and scope, in force until the author says otherwise (those in CLAUDE.md are not repeated):

- The clouds are to be grown by simulating moist air, in place of turrets
  assembled from ellipsoids and domes (2026-12-22). The sea keeps its large relief: a flat one made the towers chess pieces
  (the same day).
- The sun stays at 7° (2026-12-01).
- The engine should look like the photographs in `reference/photos/` (2026-12-22, in place of the ruling of the day
  before for `reference/renders/`); of the renders `best-s5-near-sun-beside.png` comes closest to them.
- GPU memory may be spent generously, scaled to the device (2026-12-01).
- Not worth their cost or not missed: silver linings on far towers (2026-11-23), finer shreds near the
  camera (2026-11-26). No lower start (2026-11-26). Other seeds' starts don't matter (2026-11-24).

## Lessons

On shape:
- Smooth primitives under noise read as the primitive (egg, drum) or as the texture (popcorn); rules against one fault moved it to another.
- Nothing tried made a tower ragged from afar: noise reads as ribs, fur or blur. Untried: a second, thin medium around old cloud.
- A level holds shapes four to five times its cell; anything finer has to be drawn at render time. Relief
  finer than a few of the trace's pixels turns into grain in flight.
- Gains made outside the engine were lost on the way in: test in the engine early.

On growing clouds (`node tools/towers.js` grows the world's own, unpicked, in seconds):
- Rising air widens by about a fifth of its height a side: every recipe came out 1.3 times as wide on top as below. What helped: slim cores, a
  heap round them that lives to the end, a wide box (the air it lifts sinks beside it and eats the foot), and the taper by its own widths.
- More heat (more or broader cores) makes blocks, not towers; more wind than 3.5 m/s from foot to head makes them hang over.
- Small eddies stirred in all through a cloud tore it into scraps; at its edge alone they make billows.
- The open air must be dry high up, or it turns to cloud itself.
- A coarse run continued on fine cells for its last 36 steps keeps its shape and gains billows, for a quarter of the cost.

On light:
- Bulges look like potatoes, or like nothing, when the light doesn't know which way they face: look at the bare shape (`?dbg=1&view=2`)
  before adding detail to it. From afar the large lobes must carry the light and shade, the small billows least, or it is popcorn.
- What the eye sees of a cloud has scattered many times: a crisp shadow on every dome reads as plaster. Following the light along the
  view ray gave billows their soft form; the shade needs its variation from billow to billow.
- Form belongs in the distance field: detail the light doesn't see looks out of focus.
- Exposed for the highlights, darker frames won over brighter ones.

On cost:
- Values carried through the trace's main loop cost every pixel, even in clear air; test with `tools/cost.js`.
- The trace is at core WebGPU's limit of 16 sampled textures: another one means sharing (or a storage buffer).
- What the trace costs is mostly memory: reads scattered over a tile larger than the GPU's cache (the domes' tile in one channel in
  place of four, a mip coarser: a third off), a few long rays that hold up all those a GPU takes with them, and the size of its one
  shader (finding the surface belongs in a pass of its own). A finer near level costs it nothing.
- Combs of horizontal teeth at outlines are strides that hop over billows: check that the clear spheres at a stride's ends meet.

On judging:
- A session's eye for its own variants has lost to blind reviewers nearly every time. Get a blind verdict
  before investing in a direction: neutral letters, one change a set, the last best as an anchor, the
  photographs first. Don't hand the reviewer a list of faults or call any image the real cloud. One review
  is an opinion, not a measurement.
- Judge at the author's screen size (`?w=2183&h=1054&scale=0.3`), beside a photograph: at 960×540 the blur and
  the missing small billows don't show.
- Judge the world by an unpicked sample (`tools/survey.js`); the presets flatter it. Look at cloud work at
  `--scale 0.22` and at 1920×1080 too.
- Anything that runs for more than a few minutes writes its whole output to a log, with its command and exit
  code, so a failure can be read without running it again (the author, 2026-12-04).

## Known issues

- **Handovers between levels** show as a lattice or diamond mesh at 10–13 km and, plainer, at 34–44 km
  (`far`): pixels dither between two levels. Blending them cost the trace 12–18% under the old shader
  compiler: worth measuring again.
- **Shadows**: near the camera the sun map is a texel (64 m) coarse. A cloud 1.0–1.4 km toward the sun shades
  harder than a nearer one (`LIGHT_NEAR`). Past about 8 km its fine level ends, and a tower's lobes
  cast no sharp shadows on each other.
- **Light in the wrong places**: small bright slivers in a tower's shade (`belly`), ragged lit patches on the
  shaded sea (`tower`), the tower's brightest parts a little too bright.
- **Creases** between domes can show as thin dark rings, on the sea at a grazing angle most.
- **Grain and shimmer**: near clouds' thin outlines in flight, far sunlit rims at rest (`climb`, `high2`).
- **Views to re-pose** (press P in flight): `past`, `gap`, `entry`, `exit`; those by the towers' presets chose them by their old shapes.
- **Bubbles are dropped silently** past 8,192 in a block of the world. The fullest seen has about 6,100, and
  no test watches it.
- **The CPU doesn't know the billows**: the drawn surface can lie up to a kilometre from its bubbles, so the
  flight's floor follows the sea's large shapes and can hold a dive above the deepest troughs.
- **The bird's** edges are crisp polygons that look computer-made when zoomed.
- **For the author's eyes, in motion**: the held climb (`vClimb`), the rising air (`LIFT`), the exposure in
  turns and at cloud edges, the camera's lag and the bird's size and place (`CAM_DIST`, `BIRD_LOW`,
  `CAM_SIDE`).
- **Devices measured**: the NVIDIA laptop (at 1280×720 and top speed no frame over 25 ms, the clouds at 0.4 to
  0.57 of the canvas's resolution). In November, before the new clouds: a desktop in Firefox
  (60 fps at 2173×1058) and a mid-range Mali phone (45–60 fps, clouds at their floor). Never Safari.
