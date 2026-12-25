# Plan

Where the piece stands, what comes next, what is broken, and the few lessons worth knowing before
starting. [CLAUDE.md](CLAUDE.md) has the vision and the rules; how things work is in the module headers.

**Nothing here closes a door.** Only the author's rulings (below) bind; the rest is what was true on the
code of its day. If you have a better idea, or a reason to think an old one would work now, try it.
Everything that was tried, with numbers and dates, is in
[archive/plan-2026-12-22.md](archive/plan-2026-12-22.md), what a frame costs in
[archive/performance-2026-12-25.md](archive/performance-2026-12-25.md): search them when a detail would help, no need to
read them first.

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

**The look to aim for**, one yardstick for shape and another for light (the author, 2026-12-25: the piece is not to look exactly like the photographs; it is golden hour):
- **Shape: the author's twenty photographs** of real cumulus (five in [reference/shape/](reference/shape/README.md), all in `screenshots/refphotos/` on the
  author's machine, listed in the archive). What they share:
  - several turrets of clearly different heights and girths, some leaning, with dark clefts reaching well down;
  - big billows carrying smaller ones over three or four sizes, knobbly at the tops, smoother below;
  - crisp crowns beside flanks and bases that fray and dissolve, with scraps beside them;
  - a sea that is a broken, fine-celled deck, not smooth mounds.
- **Light: the golden hour of CLAUDE.md §1**, gold against a luminous blue and violet, as beautiful as it can be and still real. The path-traced clouds
  ([reference/renders/](reference/renders/README.md): the piece's own sun and sky) are a check on whether light falls as it really would, not a picture to aim for: only the two with the sun
  beside are well lit; with the sun behind they are flat (the cloud's lightness spans 23 to 30 from its darkest to its brightest twentieth, `away` and `mound` 42 and 36), against the light the shade is grey and murky. The photographs are no guide to it: they are
  of the day, their clouds nearly white. The brightest 15% of a frame has a chroma (CIELAB) of 2 to 12 in the five, 23 to 35 in the piece's sunny views (`start`, `sun`, `away`,
  `tower`, `giant`, `mound`), 32 and 36 in the path-traced cloud with the sun beside and behind.
- **Eight photographs of the golden hour** the author picked (2026-12-25; none has the perfect light, to the author): [reference/light/](reference/light/README.md), with what each is good for: `golden02` the sea from above, lit from the side, `golden03` the
  shade, `golden15` the air toward the sun, `golden52` the rims, `golden28` and `golden26` a lit tower, `golden43` its colours from top to foot, `golden22` the mood alone. They share strong light and dark, and shade that is
  deep, varied and quiet in colour. Beside them (CIELAB, a patch each; exposures differ, so a rough guide) broad shade in the piece is too bright and too even: lightness 65 in `side` and 43 in `belly`
  against 20 to 34 in five of them, its darkest and brightest twentieth 8 to 10 apart against 14 to 39 (23 in `golden03`), its chroma 15 and 26 against 4 to 15. Between lit and shaded cloud `tower` has their contrast already;
  the near sea in `horizon`, in the towers' shadow, does not: 11 apart, the sea in `golden02` 54 (that one exposed darker than the piece should be).
- **Colour is the session's to judge** (the author, 2026-12-25), by measurement and blind review; what the author is shown is to be plain in light and dark too.

## Next

**What is open in the grown clouds:**
- **The start** is a wordless gradient until the towers and the sea in sight are grown: 14 s to the first picture on the laptop (1 loading, 10 growing, 2 baking and
  lighting; no more than 13 s of growing on any GPU, then the rest in flight). The close towers' fine ends, 2 s each and grown last, are the largest part.
  The clouds behind the bird follow over the first minute or two, in the stock's shapes till then.
- **Edges** are all equally crisp; old towers (`u` over 0.9 in the plan) dry and stir but don't look dissolved.
- **Memory**: about 370 MB for the simulation's grids, 180 for the near level, 110 for the others and the slow changes, 305 for the light, about 70 for the sea's tiles, 60 for the trace's lit samples,
  290 for the screen's own at 4K: nothing measured on integrated graphics.

**The light comes next** (the author, 2026-12-25: the shapes look real, now make the light more beautiful, and a bit more real; towards golden hour, not towards the
photographs). In this order (the haze, which had no shadows in it, is done: `src/shaders/air.js`). Each step is to be plain to see, side by side, at a glance: the first try at step 1 was not.

1. **Shade of two colours, with light and dark in it**: blue and violet on what faces the sky, peach on what faces sunlit cloud, the folds deeper but still luminous. As in `golden03`: deeper and quieter in colour than now, every billow
   readable by light and dark alone.
   - Now broad shade is the sky's light alone, nearly even: `shaped` (`chunks/lightgrid.wgsl`) never lets it fall under 1.2 of the open sky's, and that floor hides the folds and the sunlit
     clouds' warm light alike. In `belly` the whole light and the sky's alone (`?dbg=7`) are nearly one picture, though its brief asks for warm light from the sea below.
   - Tried on 2026-12-25 (`screenshots/light-plan/shade-variants.png`: now, floor 0.15, floor 0.45 with the grid's light more saturated and no blue tint): 0.4 to 7 of 255 levels apart
     in the mean, and the author saw no difference. Close up, the folds in `belly` and `horizon` came back, but `start`'s shade went brownish (the floor is also what makes it violet), and with the floor at 0.15
     the bird was lost in `belly`. The floor's number alone doesn't get there.
   - The automatic exposure works against it (`shaders/exposure.wgsl`): it lifts a frame of shade, `side` 1.66 times, `belly` 1.46, `horizon` 1.28 (`tower`, with sunlit cloud in it, comes down to 0.60),
     going 0.7 of the way to its aim, so a darker shade is brightened again in the very views that need it (likely part of why the try didn't show; not tested). To be settled with this step, not left to step 4.
   - A way not tried: the light grid gathers what comes from six sides (`bLgGat`, `light-gather.wgsl`), but its texture holds only their mean, so the trace can't tell the sky's side of a billow
     from the sunlit sea's. Handing the sides on would cost memory and some frame time (not measured).
   - To judge it by: `side`, `belly`, `under`, `horizon` (too bright and even now), `start` (its shade must not go brown), `tower` (has the contrast already: not to lose it), the bird still clear in `belly`; the photographs
     `golden02` and `golden03`. Measured by `screenshots/session-tools/patches.py <label>` (light and dark in patches of the photographs and of a capture) and `exposure.mjs <views>` (what the exposure does), both on the
     author's machine only.
   - To look at with it: shaded cloud and shaded air are one blue (`belly`, the valley in `horizon`), and high up toward the sun the shade is nearly navy (`far`).
2. **Sky**: deeper blue overhead, a warm rose band low down opposite the sun, where it is greenish now (`side`, `away`, `horizon`); cirrus whose streaks don't all run one way. Before the
   colours are tuned, as the sky lights the shade.
3. **Richer gold**: `away` and `mound` are close to one flat orange. Cream on the brightest tops, gold on the faces, deeper orange low down, brighter rims against the sun.
4. **Colour and exposure**, tuned once those are in, by a blind review: gold against blue and violet, blacks a little deeper, never navy or brown.
5. **In cloud** (`inside`, `entry`, `exit`, `under`): deep in it the frame is an even card, and the grown sea stands higher: flying low, the
   bird is in cloud more often. The fog should
   thin and thicken, brighter toward the light, and show the way out. (Crossing a surface no longer changes the picture's colour at once: the
   camera's own cloud is lit as those seen from outside, `shaped` in `trace.wgsl`. The mist puffs there change it by 2 of 255 levels at most: they do nothing.)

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
- The piece is not to look exactly like the photographs in `reference/shape/`: they are the yardstick for how cloud is built; the light is golden hour's, as CLAUDE.md §1 has it, as
  beautiful as it can be and still real (2026-12-25, in place of the ruling of 2026-12-22 that the engine should look like them).
- GPU memory may be spent generously, scaled to the device (2026-12-01).
- Not worth their cost or not missed: silver linings on far towers (2026-11-23), finer shreds near the camera (2026-11-26). No lower start (2026-11-26). Other seeds' starts don't matter (2026-11-24).

## Lessons

About checking the work only; how to build it is open.

- Judge at the author's screen size (`?w=3754&h=1812&scale=0.15&frames=90`: the canvas it gets there), shape and sharpness beside a photograph: at 960×540
  the blur, the missing small billows and what trails in flight don't show.
- A session's eye for its own variants has lost to blind reviewers nearly every time: neutral letters, one change a set, the last best as an
  anchor, the photographs first (for shape; for light they are the wrong yardstick, being of the day: CLAUDE.md §1 and `reference/light/`), no list of faults, no image called the real cloud. One review is an opinion, not a measurement.
- The test mode grows every cloud first, empties the queue each frame and holds the clouds' scale still: what comes late, and what flickers as the
  scale moves, shows on a normal page alone.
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
