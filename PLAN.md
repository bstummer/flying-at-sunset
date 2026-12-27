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

## Where it stands (2026-12-27)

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
- **Shade** (done 2026-12-26). Beside the mean light of a cell the grid keeps what of it comes in from the open, and from which side (`T.lightOpen`; `light-gather.wgsl`), and every billow takes that by the way
  it faces (`turned`, `chunks/lightgrid.wgsl`; the way: `facesAt`): tops lit by the sky, folds dark, gold on what faces sunlit cloud. `shaped` then sets the shade as a photographer would: darker, more contrast in
  the broad light, one quiet blue the darker it is; large, calm masses with little detail (the author, 2026-12-26), each big cloud with a light side and a dark one, far off with lighter, bluer hollows. The floor of 1.2 of the open sky's light, which had made all shade
  one flat blue, is gone. The paper bird is lit by the clouds round it too. Blind reviews took it over the old light in 14 views of 14, and
  its calmer second version over the first in 7 of 14, with 5 ties; what was tried on the way, and what lost: [archive/shade-2026-12-26.md](archive/shade-2026-12-26.md).
- **Sky** (done 2026-12-26). Blue overhead, paling into a band of peach along the whole horizon, gold around the sun, some rose opposite it; no green (`skyview.wgsl`: more ozone, and the light an evening's haze adds). Where it is seen, not where it
  lights the clouds, it has a film's saturation (`SKY_SAT`, `taau.wgsl`). The high cloud is a thin veil whose threads follow a wind that turns, in two sheets of one texture (`highcloud.wgsl`), lit cream. How it was judged, and what lost: [archive/sky-2026-12-26.md](archive/sky-2026-12-26.md).
- **Gold** (done 2026-12-26). Sunlit cloud has the colours a photograph of the hour gives it, by how bright the sun's share of its light is: rose where the last of it falls, orange in the hollows, gold on the faces, cream on the brightest
  tops (`golden`, `chunks/lightgrid.wgsl`; per ray, `trace-sum.wgsl`). Its billows have plainer light and dark sides, with the sun behind the viewer too (`facing`), and against the sun the edges glow, as wide as they are thin (`RIM_GLOW`, `RIM_DEEP`). What is bright counts as it is in the picture, so the ramp reads the exposure; dim cloud near by, which is mist, has little of it. It costs no time.
  How it was judged, and what lost: [archive/gold-2026-12-26.md](archive/gold-2026-12-26.md).
- **Colour and exposure** (done 2026-12-26). The shade is slate in place of lilac: quieter in colour wherever a little sunlight mixes into the sky's blue (`QUIET`, in `golden`). Half tones go through rose, and the brightest faces are less lemon. The exposure goes by two things: the
  frame's brightest tenth, and its middle, which holds back a frame of half-lit cloud that has nothing dark in it (`GAIN_MID`, `exposure.wgsl`). The shade is deeper, the gold as bright as it was (`CON_AT`, `final.wgsl`; less glare, `VEIL`). Blind reviews took it over the light before in 17 of 18 views, and the final build's captures in 16 of 16; a first version
  had lost 11 of 18. How it was judged, what lost, and a lab that tries colour and exposure on all the views in seconds, without the GPU: [archive/colour-2026-12-26.md](archive/colour-2026-12-26.md).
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
  ([reference/renders/](reference/renders/README.md): the piece's own sun and sky) are a check on whether light falls as it really would, not a picture to aim for, but for the two targets of 2026-12-27 there (Next): only the two with the sun
  beside are well lit; with the sun behind they are flat (the cloud's lightness spans 23 to 30 from its darkest to its brightest twentieth, `away` and `mound` 42 and 36), against the light the shade is grey and murky. The photographs are no guide to it: they are
  of the day, their clouds nearly white. The brightest 15% of a frame has a chroma (CIELAB) of 2 to 12 in the five, 25 to 42 in the piece's sunny views (`start`, `sun`, `away`,
  `tower`, `giant`, `mound`), 32 and 36 in the path-traced cloud with the sun beside and behind.
- **Eight photographs of the golden hour** the author picked (2026-12-25; none has the perfect light, to the author): [reference/light/](reference/light/README.md), with what each is good for: `golden02` the sea from above, lit from the side, `golden03` the
  shade, `golden15` the air toward the sun, `golden52` the rims, `golden28` and `golden26` a lit tower, `golden43` its colours from top to foot, `golden22` the mood alone. They share strong light and dark, and shade that is
  deep, varied and quiet in colour. Beside them (CIELAB, a patch each; exposures differ, so a rough guide) the piece's broad shade is as dark and nearly as quiet, but for `side` (still light) and `belly` (still blue): lightness 52 in `side`, 27 in `belly`
  and in the near sea of `horizon`, against 20 to 34 in five of them; its darkest and brightest twentieth 15, 18 and 16 apart, against 14 to 39; its chroma 15, 23 and 10, against 4 to 15. (Before the colour step: 59, 30 and 30; 16, 25 and 16.)
- **Colour is the session's to judge** (the author, 2026-12-25), by measurement and blind review; what the author is shown is to be plain in light and dark too.

## Next

**Make the clouds look as they do in exact light** (the author, 2026-12-27). The target is two path-traced pictures of the piece's own clouds, the first the look the author wants, the second real to the author's eye:
[target-tower.png](reference/renders/target-tower.png) and [target-giant.png](reference/renders/target-giant.png) (the view `giant`). What they share: soft masses, light that seeps through the billows, crumbly tops, calm shade.
The piece itself does not look real yet in any view (the author, the same day). How this was found, with all numbers: [archive/target-2026-12-27.md](archive/target-2026-12-27.md).

There are two problems, and they are separate:

1. **Clouds at a distance: the way they are drawn** (first, as there are targets to check against). Their shapes are good enough: `giant`'s own clouds look real in exact light.
   - The light the clouds store is near the exact light; what is laid over it by hand is not (`facing`, `shaped`, `turned`, the gold's ramp). On the sunlit tower of `target-tower` light and dark are 1.4 to 1.9 times as strong as in the
     target, with those layers off and stronger small billows 1.05 to 1.16 times, at about the same GPU time.
   - That alone does not look real either. Seen in it: small billows as flat spots, edges too hard, too little light soaking through, brown shade against the sun (`start`), broad shade without form (`side`).
   - The targets were made with stronger small billows, cloud 1.5 times as dense as the tracer's runs before it and as dense at its edge as inside: part of the look, not only the light.
   - **Found (2026-12-27, in the lab, not in `src/`): the light's cells of 128 m are what makes billows flat.** Light spreads some 50 m in a billow. Followed through the billows themselves (in the similar cloud, some 29 m a
     step, up to 40 steps from each lit sample; 1 s a frame, with grain) it takes the flat spots away in `giant` and `lit`. It keeps in a **store**: one colour a point, points 64 m apart (32 m hardly better, 96 m softer, cells that grow with the distance worse), only along
     the clouds' surfaces, in blocks of 8 points a side; each point gathers 32 directions a round, one or two exact steps, then the last round's store. No grain, the clouds' passes as quick as today. On the sunlit tower of `target-tower` the pattern is 0.77 and 0.89 alike
     (4 to 8 and 8 to 16 pixels; today 0.52 and 0.72), light and dark 1.12 to 1.22 times as strong (today 1.39 to 1.88).
   - Three traps on the way: points in the air must count for next to nothing where the store is read (0.05), or every round loses light; so does a ray cut off at its last 2%; and two frames are compared at one exposure only.
   - **The store alone does not look real to the author** (the same day): every lump keeps a hard outline and is smooth inside, a stack of cut-outs. A path tracer put into the piece's own trace (`pt`) showed why: with the exact light the outlines
     melt on the shapes as they are, whether the cloud's edge is crisp or 24 m wide. The straight ray of delta-Eddington (`LG_TURN`, `deepT`) draws them: in cloud a ray is thrown sideways within its first 20 to 40 m. So a ray's first scatterings must be real: two at the medium's own (0.15 /m, g 0.877),
     then some five in the similar cloud, then the store (`p2x5`). The sunlit tower is then 0.91, 0.96, 0.97 and 0.98 alike the target (3 to 6, 6 to 12, 12 to 24, 24 to 48 pixels; the store alone 0.68, 0.86, 0.92, 0.96; today 0.41, 0.65, 0.78, 0.91), light and dark 1.02 to 1.09 times as strong. In the shade outlines still show
     more (1.2 to 1.5 times): near a surface the store's points are too coarse, its creases too dark and too blue; the more steps before it is read, the less. It is a still of 300 frames of half a second each: random paths, so grain, and some ten times too slow as written.
   - The author found that much better, and named what was left; its causes (`soft2` is the picture with all of them mended):
     sunlit puffs smeared, a lump lit too broadly: the sun's shadow from 500 m on (`lightPath`, the sun map) is too blurred; marched once from each of the store's points through the clouds themselves it is right (half a second for all that `lit` shows; 160 m near by per sample: `nlSun`).
     Layers in the dark: the contrast of the final picture (`?con`, 1.07) stretches them; the target was developed at 1.0 (front lump over the one behind 1.70, then 1.49, the target 1.39).
     Rims still crisp: a ray has to start in open air, or a lump's soft outside (40 m wide in `soft2`) is skipped, and strides near a lump no longer than a few metres. Crumbs: the skin's finest detail held at a footprint of 13 m.
     `cloudSDF` gives a bound, not a distance, out of the skin's reach: read as a soft edge it is a halo and contour lines (`softSDF`).
   - The target's box of clouds lacks one that shades the lump at the lower left of `lit`: dark there is right in the piece. With only that box the path tracer in the piece's own shapes equals the target (`fb`; `keep/box-proof.png`).
   - **The author found that look good enough (2026-12-27); it now runs in flight, in the lab**: 60 fps at the author's 4K window, 0.3 to 0.4 of the canvas (today 0.24), a frame of `lit`, `giant` and `tower` 8 to 12 ms at a scale of 0.15 (today 7 to 10). To fly in:
     `screenshots/billow-lab/keep/fly-new-clouds.html` (made by `fly.sh`). Awaits the author's eye in motion. How it got from 420 ms to this:
     - **No store, nothing baked.** Where a path's first seven scatterings are real, the light grid the piece bakes anyway does as well at its end (0.99 alike).
     - `chunks/paths.wgsl`: what changes slowly round a place (the surface's way, the fields that bend the domes) is looked up once a place (`placeAt`), not at every step; a path is one loop with one look at the shapes a turn; a path that has left its cloud ends at the next
       one it meets, by the large shapes (`beyond`); the sun's far shadow is marched once a path, by the distance to the clouds (24 strides; by a few long steps, rays that grazed a cloud came out in shadow).
     - What a ray sees through a cloud's soft edge is exact and nearly free (`edge.wgsl`: the first cloud and what shows past its edge, each with its own light: with one light a ray, outlines were hard again). Only the light is random, and it has a picture of its own, a pixel for 4 x 4 of the
       canvas's (`light-keep`, `light-path`, `light-smooth`, `compose`): 40,000 paths a frame go where few have been yet, up to 256 frames are kept, and it is smoothed the less the more paths a pixel has, the more the more they differ (shade).
     - Traps: the light's memory needs 32 bits (in 16 it darkened by the frame); blended from four pixels each frame it ran in streaks (taken whole now, with its place); the search in blocks of 8 x 8 has to know the soft outside (square steps); a ray that runs out of steps must not show the sky (bright rims, dotted
       lines); random numbers shared by all pixels leave stains, evenly spread ones (Sobol) gain nothing.
   - Open there: cloud just come into view (a turn) is faintly mottled for up to a second, as is fog; the finest billows are a little softer than in the slow picture; a small dark block in `giant` (left of the bird, on the edge of a lump); near clouds are blank (step 2); the grain tool counts 4 levels from a cold
     start, 22% of `giant` and 27% of `tower` (today 2 and 1): soft blotches of about half a level at each size, a little less after 5 s of flight (at rest it flickers less than today, 0.15 against 0.26% in `giant`). Against the sun the shade is brown. Not measured: weaker computers, memory (some 30 MB more), the far levels' handovers. Then the port into `src/`: the old trace, its lit samples and hand-made light layers go.
     In `screenshots/billow-lab/`: `keep/src-paths` (the source as it stands), `variants-walk.mjs` (`v200`; `p1`: a path a ray, the clean reference), `go.sh`, `quick.sh`, `grain.mjs`, `err.py`, `live.mjs` and `steer.mjs` (the real page, flown).
   - Done when `giant` and the tower look real to the author, beside their targets. To watch: flicker in flight (stronger small billows raised the grain by a quarter to four tenths), other views, the distance at which it goes over to near cloud.
   - Open: whether the targets' quieter colour (cream and grey, less orange and pink) is wanted too, or their light and shapes alone.
2. **Clouds near the camera: the clouds themselves** (harder, and less sure). In exact light `start`, `side` and `close` are nearly blank walls: no light can save them. What form they show in the piece is mostly made by hand.
   - Real cloud close by has torn edges, veils one can see through, thicker and thinner parts (`photo04`, `photo06` at the lower left, `photo10`, `golden26`, `golden43` at the left edge). Ours is solid with a smooth surface: a balloon, emptier the closer it is
     (`past`, `under`, `mound` and `exit` at the right, `gap` at the left, `tower` in the middle, `low`, `skim`, `backlit`, `side`, `entry`). The simulation knows how much water is in each cell; only the cloud's surface is kept of it (kept for a whole tower seen from afar, it changed little).
   - Near walls that fill the frame less often would help too: the clouds seen as from an airplane, with air between.
   - The same from inside (`inside`, `entry`, `exit`, `under`): deep in cloud the frame is an even card. The fog should thin and thicken, brighter toward the light, and show the way out.
   - Done when a near cloud that fills a third of the frame shows soft wisps and uneven density at several sizes, without looking hard.

Not to be lost on the way: the large masses of light and dark, the shadows from cloud to cloud, the slate shade, gold going over to rose, the haze and shafts toward the sun, the irregular towers.

**What is open in the grown clouds:**
- **The start** is a wordless gradient until the towers and the sea in sight are grown: 14 s to the first picture on the laptop (1 loading, 10 growing, 2 baking and
  lighting; no more than 13 s of growing on any GPU, then the rest in flight). The close towers' fine ends, 2 s each and grown last, are the largest part.
  The clouds behind the bird follow over the first minute or two, in the stock's shapes till then.
- **Memory**: about 370 MB for the simulation's grids, 180 for the near level, 110 for the others and the slow changes, 385 for the light, about 70 for the sea's tiles, 60 for the trace's lit samples,
  290 for the screen's own at 4K: nothing measured on integrated graphics.

**What is open in the light.** Its steps are done (the haze's shadows, the shade, the sky, the gold, colour and exposure) but for the light in cloud (2 above). It goes towards golden hour, not towards the photographs (the author, 2026-12-25). A step is to be plain to see, side by side, at a glance.
Still open in the shade: near slabs without any form (`low`, `gap`, at the left); where the shade is smooth, a cloud's outline before
another can look pasted on (`tower`, right of the bird); the near billows of `horizon` and the wall in `high2` are still finely knobbly for deep shade; against the sun the deepest shade is close to neutral, with hardly any form in it (`sun`, `start`, `climb`);
from above, shaded sea is close to ash and wants a little of its blue back (`horizon`, `giant`), while cloud all in shade is still indigo (`under`, `belly` at the left).
Still open in the sky: the veil's lower edge near the sun is nearly level (`high2`), and the haze there
khaki where it lies over blue shade (`high2`, `climb` at the left).
Still open in the gold: large sunlit faces sit at one pale cream, their billows faint (`tower`, `away`); near cloud in half light is a flat card, tan or flesh (`exit` and `mound` at the right, `low`); rims on near clouds are too even in width, with a hard inner edge (`gap`, `skim` at the left);
single warm patches look lamp-lit (`low`). Bright rims flicker more than the dull ones did (the numbers: archive).
Still open in the exposure: `side` has little sunlight to hold on to, and stays an even middle grey. The bird is cold and pale before warm cloud (`away`, `low`, `close`).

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
- The look to reach is that of two traced pictures of the piece's own clouds, `target-tower.png` and `target-giant.png` in `reference/renders/` (2026-12-27).
- Shaded cloud shows less detail than sunlit cloud, always (2026-12-26; again 2026-12-27: no billows wanted in the traced tower's shade): large, calm, dark masses. `golden03` is not that much in shade; the other seven of `reference/light/` are the guide for it.
- GPU memory may be spent generously, scaled to the device (2026-12-01).
- Not worth their cost or not missed: silver linings on far towers (2026-11-23), finer shreds near the camera (2026-11-26). No lower start (2026-11-26). Other seeds' starts don't matter (2026-11-24).
  Nor (2026-12-26) the brushed look of the high cloud, and small faults the author doesn't see at full size: a dot pattern in lit patches of `side` (upper left), a square and a round hole and a straight edge in `giant`.

## Lessons

About checking the work only; how to build it is open.

- Judge at the author's screen size (`?w=3754&h=1812&scale=0.15&frames=90`: the canvas it gets there), shape and sharpness beside a photograph: at 960×540
  the blur, the missing small billows and what trails in flight don't show.
- A session's eye for its own variants has lost to blind reviewers nearly every time: neutral letters, one change a set, the last best as an
  anchor, the photographs first (for shape; for light they are the wrong yardstick, being of the day: CLAUDE.md §1 and `reference/light/`), no list of faults, no image called the real cloud. One review is an opinion, not a measurement. Which of two renders is better says nothing about whether either could pass for a photograph: ask that too, with photographs hidden in the set. Write the prompt carefully.
- The test mode grows every cloud first, empties the queue each frame and holds the clouds' scale still: what comes late, and what flickers as the
  scale moves, shows on a normal page alone.
- Anything that runs for more than a few minutes writes its whole output to a log, with its command and exit code, so a failure can be read without running it again (the author, 2026-12-04).

## Known issues

- **Captures of `down` and `high2` don't quite repeat**: up to some 600 of 2 million values a level off from one run to the next, on the same build (also before 2026-12-26, when
  what hung on a busy computer was mended: the `reproducible` check holds the start to it with a late worker). Why isn't known.
- **Handovers between levels**: at 14.4–15.6 km the coarser level's towers are fatter. At 41–43.5 km a tower goes over from the shape it took from the stock to
  its own, as the bird comes nearer (some 30 s of flight): as high and about as broad, but other turrets.
- **Shadows**: near the camera the sun map is a texel (64 m) coarse. A cloud 1.0–1.4 km toward the sun shades harder than a nearer one (`LIGHT_NEAR`). Past about 8 km its fine level ends, and a tower's lobes cast no sharp shadows on each other.
- **Light in the wrong places**: small bright slivers in a tower's shade (`belly`), ragged lit patches on the
  shaded sea (`tower`), the tower's brightest parts a little too bright. The small violet specks
  near the horizon are scraps of cloud under 30 km off, in a tower's shadow.
- **Shreds of light** at some thin sunlit edges, bright scraps with torn outlines (`backlit`, at the top in the middle). Not the flakes mended on 2026-12-25 (a sample's number), the frayed edge, `facing`, the
  samples left unlit in holes, or where a sample's light is taken: each switched off, they stay. Finer steps along the ray (3 m) mend the small ones; twelve steps toward the sun in place of six
  change the light there a good deal (more of it), so the six are too coarse at such edges: a place to look when the light is worked on.
- **Stair-stepped fringes**, a pixel of the trace wide, where something bright and far lies behind the edge of near mist (`exit`, `entry`, at the author's screen size). There before the gold was, and as plain.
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
