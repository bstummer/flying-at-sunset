# Plan

Where the piece stands, what comes next, what is broken, and the few lessons worth knowing before
starting. [CLAUDE.md](CLAUDE.md) has the vision and the rules; how things work is in the module headers.

**Nothing here closes a door.** Only the author's rulings (below) bind; the rest is what was true on the
code of its day. If you have a better idea, or a reason to think an old one would work now, try it.
Everything that was tried, with numbers and dates, is in
[archive/plan-2026-12-22.md](archive/plan-2026-12-22.md): search it when a detail would help, no need to
read it first.

**What belongs here** (there is no limit of lines: the author, 2026-12-25). Something finished or fixed comes out. A lesson goes in only if
it would save a later session real work, in a line or two. Longer accounts go in `archive/`.

## Where it stands (2026-12-25)

- **Shape.** Clouds are a distance field in four nested levels (cells of 64, 256, 320 and 800 m). The towers are grown by a simulation of
  moist air on the GPU, in the background as the bird flies, each its own (`src/world/plans.js`: what feeds one; `src/render/grow.js`: the
  simulation; `src/render/towers.js`: which, when): coarse within 55 km, its last minutes again on cells of 45 to 70 m within 27 km. The sea is grown the same way, in tiles 10 km apart
  (`src/world/sea.js`: its ground, which keeps the big relief, and the heaps that rise from it; `src/render/seatiles.js`), out to 44 km. Past
  41 to 43.5 km, out to the horizon, stand some 2,200 towers and 2,000 tiles, too many to grow: each stands where the weather has it, as high as it says, in the
  shape of one of the 12 towers and 9 tiles grown first, turned, mirrored and stretched its own way (`src/render/stock.js`, `src/render/far.js`,
  `src/world/far.js`). So does a cloud nearer by until its own shape is grown (behind the bird, in the first minutes); out of sight it then takes that at once, in
  sight it goes over in 8 s (`src/render/morph.js`). Packed domes in five sizes are added at render time (`cloudSkin`).
- **The world** (`src/world/`) says where a tower stands, how high, how old and in what wind, and what ground the sea has; the shapes are the simulation's alone. What must know
  about a tower's cloud without the GPU (the draw of the start, the test views) asks a column, the mean of 40 grown ones (`src/world/body.js`). The rising air goes by how far the
  probe sees the cloud (`liftAt`), by that column only until its first reading and beside the sea.
- **Light.** All light but the sun's first scattering comes from a light grid solved around the camera, in
  four levels out to 98 km (`src/render/lightgrid.js`), read along the view ray. It replaced a per-pixel
  formula that lit every dome like a plaster ball. In flight it is baked in slices, without hitches: the near level in 6 to 7 s, and 6 s to fade in.
  Between the clouds the haze is dark and blue where it lies in their shadow (`src/shaders/air.js`: a grid over the frame, filled once a frame; the clouds, the sky and the high layers read it).
- **Sharpness.** The clouds get few rays a frame (about 260,000 on the laptop); each counts for the one pixel of the canvas it hits, and the
  frames together fill the canvas (`src/shaders/taau.wgsl`). On a 4K screen the canvas is 3053×1474 there (`src/render/pixels.js`).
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

**What is open in the grown clouds:**
- **The start** is a wordless gradient until the towers and the sea in sight are grown: 14 s to the first picture on the laptop (1 loading, 10 growing, 2 baking and
  lighting; no more than 13 s of growing on any GPU, then the rest in flight). The close towers' fine ends, 2 s each and grown last, are the largest part.
  The clouds behind the bird follow over the first minute or two, in the stock's shapes till then.
- **Edges** are all equally crisp; old towers (`u` over 0.9 in the plan) dry and stir but don't look dissolved.
- **Memory**: about 370 MB for the simulation's grids, 180 for the near level, 110 for the others and the slow changes, 305 for the light, about 70 for the sea's tiles, 60 for the trace's lit samples,
  290 for the screen's own at 4K: nothing measured on integrated graphics.

**The light comes next** (the author, 2026-12-25: the shapes look real, now make the light more beautiful, and a bit more real). In this order, judged that day at
the author's screen size beside the photographs (the haze, which had no shadows in it, is done: `src/shaders/air.js`):

1. **The sky's light in the shade.** Broad shade is the sky's light alone (`?dbg=7`), nearly even; `shaped` (`chunks/lightgrid.wgsl`) never lets it fall under 1.2 of the
   open sky's. With that floor at 0.15 `belly` went from a blue card to cloud, but `start`'s shade turned brownish and the bird was lost in `belly`. Wanted in its place:
   how much of the sky a point sees: blue on what faces up, dark in the folds. Since the haze lost its glow in shadow, the flat shade shows more (`belly`, the
   valley in `horizon`: shaded cloud and shaded air are one blue), and high up toward the sun it is nearly navy (`far`).
2. **Colour and exposure**, once that is in: blacks a little deeper, the shade's hue from mauve (285 to 310°) to the photographs' blue (272 to 283°); by a blind review.
3. **In cloud** (`inside`, `entry`, `exit`, `under`): deep in it the frame is an even card, and the grown sea stands higher: flying low, the
   bird is in cloud more often. The fog should
   thin and thicken, brighter toward the light, and show the way out. (Crossing a surface no longer changes the picture's colour at once: the
   camera's own cloud is lit as those seen from outside, `shaped` in `trace.wgsl`. The mist puffs there change it by 2 of 255 levels at most: they do nothing.)
4. **Sky**: deeper blue overhead, rose opposite the sun; cirrus whose streaks don't all run one way.

The rest:

- **Before a push to `main`**: `npm run verify` on the laptop's GPU. CI draws only `start`, without the light
  grid (the author, 2026-12-22): the light grid takes SwiftShader tens of minutes a page.
- **Weaker computers.** Integrated graphics is the target and has never been measured: ask the author for
  `?bench` on one. At stake: over 1 GB of GPU memory and 14 s to the first picture on the NVIDIA laptop (above).
- **Ice**: no tower has an anvil. It wants a thin, smooth, fibrous sheet, not more lobes.

## The author's rulings

Taste and scope, in force until the author says otherwise (those in CLAUDE.md are not repeated):

- The clouds are to be grown by simulating moist air, in place of turrets
  assembled from ellipsoids and domes (2026-12-22). The sea keeps its large relief: a flat one made the towers chess pieces
  (the same day).
- The sun stays at 7° (2026-12-01).
- The engine should look like the photographs in `reference/photos/` (2026-12-22, in place of the ruling of the day before for `reference/renders/`); of the renders `best-s5-near-sun-beside.png` comes closest to them.
- GPU memory may be spent generously, scaled to the device (2026-12-01).
- Not worth their cost or not missed: silver linings on far towers (2026-11-23), finer shreds near the camera (2026-11-26). No lower start (2026-11-26). Other seeds' starts don't matter (2026-11-24).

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
- The sea: air well mixed and cloud at its top, a weak lid over it, damp above (dry air there made scattered heads on a bare floor). Warm patches
  of 300 and 700 m make the deck, its heaps come from more warmth. All noise by the place in the world: neighbours grow alike, and fade into each other.
- What grows late must reach the shadows and the light too (`lately`, `render/stream.js`): the old sea's stayed on the new one behind the bird.
- The test mode grows every cloud first and empties the queue each frame: blocks on the wrong ground and a queue that stood still for good never showed in a capture.
  What is about lateness needs a normal page, and one without GPU timestamps, where the bakes take longest.
- Far towers can't be grown cheaply on larger cells: 1.5 and 2 times as large made mushrooms, and other towers than the same plans on the usual ones.

On light:
- Bulges look like potatoes, or like nothing, when the light doesn't know which way they face: look at the bare shape (`?dbg=1&view=2`)
  before adding detail to it. From afar the large lobes must carry the light and shade, the small billows least, or it is popcorn.
- What the eye sees of a cloud has scattered many times: a crisp shadow on every dome reads as plaster. Following the light along the
  view ray gave billows their soft form.
- The photographs' broad shade is as smooth as the piece's up close; what it has is a wide fall from a glow by the lit edge to deep blue (18 to 46 levels of
  lightness across a body, the piece's mostly 9 to 15). Compare crops wholly in shade (`screenshots/session-tools/crops.py`): over whole frames, sunlit scraps read as the shade's texture.
- Form belongs in the distance field: detail the light doesn't see looks out of focus.
- Exposed for the highlights, darker frames won over brighter ones.
- Nothing of a sample's light may go by its number along the ray: where one goes from second to third, the picture jumps. Domes in the light's march for a cloud's first two samples
  alone tore near clouds into flakes with hard edges, like marbled paper; for all of them it costs 0.1 to 0.35 ms at the author's size (2026-12-25). To find such a cause, switch one thing off at
  a time in a copy of the built page (`screenshots/session-tools/patch.mjs`), and test the explanation before building on it: the first one was wrong.
- Where the trace goes from one level to the next, all that lights it must go with it (its march, the grid's level, the shadow volume): lit through the
  other level's clouds, one lay bright all over where that one has open air.

On cost:
- Everything tried on 2026-12-25, when a frame got two fifths cheaper, with numbers: [archive/performance-2026-12-25.md](archive/performance-2026-12-25.md).
- Values carried through the trace's main loop cost every pixel, even in clear air; test with `tools/cost.js`. Work that only some of its steps need (the light) belongs
  in a list for a compute pass of its own: seven times as cheap (`src/render/trace.js`).
- A list of a fixed size overflows where no view looks: most leave 3 to 5 lit samples a ray, a dive over soft tops 20, and the rays past its end were black strips across the
  author's screen (2026-12-25; at 960×540 one never sees it). What a frame leaves is counted and read back, the next is cut into bands to fit (0.28 ms each at the author's
  size), and what a pixel can't do without has its place kept (`src/render/bands.js`). Test such a limit by forcing it, in low flight at the author's size.
- A slice of a bake can't take less than its longest ray does by itself: scaled by one number for passes dear and cheap, slices shrank to nothing or came out seven times too long.
  A scale for each kind of pass, short threads, and rays that skip open air by the grid's own cells (`light-gap.wgsl`) made the light's bakes three and a half times as cheap.
- The trace has 12 of core WebGPU's 16 sampled textures. What no cloud needs any more must go from the shaders: the old shapes' branches and maps cost a fifth of the clouds' time.
- What every ray would ask of the air (its shadows) belongs in a grid over the frame, filled once: 0.11 ms at the author's screen size, the trace no dearer, and no grain, as nothing in it is jittered.
- What the trace costs is mostly memory: reads scattered over a tile larger than the GPU's cache (the domes' tile in one channel in
  place of four, a mip coarser: a third off; 6 cells a side, not 8: a tenth to a quarter more), and the size of a shader
  (finding the surface belongs in a pass of its own). Packing the long rays together gained nothing. A finer near level costs it nothing, finer far ones 7% (every far ray reads elsewhere).
- Teeth, crumbs and holes along far edges, others each frame, are strides that hop over thin rims: check that the clear spheres at a stride's ends
  meet, and how long its floor lets it be (`find.wgsl`). No history averages them away. The captures' fixed scale hides what the game's, never still, does.

On sharpness (a second of flight against the same moment held still at a high scale tells in seconds what a variant loses):
- Frames laid over each other as wholes stay as soft as a pixel of the trace, however many. An outline as wide as one made clouds smaller.
- What trails or dots in motion is a pixel's history gone with the wrong depth: one depth a pixel must be a surface's, not a mean, and a
  veil needs to be known as one. Look at `close` (veils), `start` (near rims), a hard turn, and three times the speed (`dt=0.05`).

On judging:
- A session's eye for its own variants has lost to blind reviewers nearly every time. Get a blind verdict
  before investing in a direction: neutral letters, one change a set, the last best as an anchor, the
  photographs first. Don't hand the reviewer a list of faults or call any image the real cloud. One review is an opinion, not a measurement.
- Judge at the author's screen size (`?w=3754&h=1812&scale=0.15&frames=90`: the canvas it gets there), beside a photograph: at 960×540
  the blur, the missing small billows and what trails in flight don't show.
- Judge the world by an unpicked sample (`tools/survey.js`); the presets flatter it.
- Anything that runs for more than a few minutes writes its whole output to a log, with its command and exit code, so a failure can be read without running it again (the author, 2026-12-04).

## Known issues

- **Captures depend on a busy computer**: while the page waits for the world's worker, the GPU grows the towers it knows of already, those the frame doesn't wait for too
  (`growAll`, `main.js`; `wanted`, `towers.js`). With the worker's answers 1.5 s late 38 towers were grown, not 13, and far clouds stood in other shapes. Until that is mended:
  run nothing beside a capture that is compared, and take a difference in broad patches for this first (`screenshots/session-tools/same.mjs`, `late=1500`).
- **Handovers between levels**: at 14.4–15.6 km the coarser level's towers are fatter. At 41–43.5 km a tower goes over from the shape it took from the stock to
  its own, as the bird comes nearer (some 30 s of flight): as high and about as broad, but other turrets.
- **Shadows**: near the camera the sun map is a texel (64 m) coarse. A cloud 1.0–1.4 km toward the sun shades harder than a nearer one (`LIGHT_NEAR`). Past about 8 km its fine level ends, and a tower's lobes cast no sharp shadows on each other.
- **Light in the wrong places**: small bright slivers in a tower's shade (`belly`), ragged lit patches on the
  shaded sea (`tower`), the tower's brightest parts a little too bright. The small violet specks
  near the horizon are scraps of cloud under 30 km off, in a tower's shadow.
- **Shreds of light** at some thin sunlit edges, bright scraps with torn outlines (`backlit`, at the top in the middle). Not the flakes mended on 2026-12-25 (a sample's number), the frayed edge, `facing`, the
  samples left unlit in holes, or where a sample's light is taken: each switched off, they stay. Finer steps along the ray (3 m) mend the small ones; twelve steps toward the sun in place of six
  change the light there a good deal (more of it), so the six are too coarse at such edges: a place to look when the light is worked on.
- **Creases** between domes can show as thin dark rings, on the sea at a grazing angle most.
- **Grain** in a hard turn, where the picture has only just come into the frame (3 to 5% of the pixels at far edges, 1 to 2 in level flight). Near
  clouds' rims are soft in motion. Far clouds, without their crumbly edges, look smooth.
- **Views to re-pose** (press P in flight): `entry`, `exit`, `backlit` (now in or at the edge of a cloud). **Hills of the sea** 3 to 5 km high are part of its relief; one world of 20 has one of 6 km (`placeDome`).
- **From the bug hunt of 2026-12-24** ([archive/bug-hunt-2026-12-24.md](archive/bug-hunt-2026-12-24.md): all that is still open, small things too): on a GPU slower than the laptop's the growing takes
  more than its share of a frame, and without GPU timestamps a 30 fps cap can be taken for a slow GPU (both from models, never measured); the grown shapes have no limit of memory; some towers stand higher than the bird's ceiling.
- **The CPU doesn't know the grown clouds**: the flight's floor comes from the GPU's probe, over the grown sea from it alone; what the CPU
  answers (`seaTopAt`, `cloudTopAt`: the presets' places, the hard floor) is the sea's height map with its domes, not what grew from it.
- **The bird's** edges are crisp polygons that look computer-made when zoomed.
- **For the author's eyes, in motion**: the held climb (`vClimb`), the rising air (`LIFT`), the exposure in turns and at cloud edges, the camera's lag and the bird's size and place (`CAM_DIST`, `BIRD_LOW`, `CAM_SIDE`).
- **Devices measured**: the NVIDIA laptop at the author's 4K window (60 fps, 0.24 of a canvas of 3053×1474 in the median of
  the first minute; the GPU at 12 of 12.5 ms and 2.5 for growing). In November, before the new clouds: a desktop in Firefox (60 fps at 2173×1058) and a mid-range Mali phone.
  Never Safari.
