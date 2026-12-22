# Plan

What a session needs beyond [CLAUDE.md](CLAUDE.md) (the vision, the rules, how to work a request):
what was tried and failed, and why, and what is still open. Keep it short and current: an approach
that fails goes in the decisions with why and when (evidence for later, not a rule); a fixed issue
comes out; finished work gets a line or two under Done. How things work belongs in the module
headers, how to work in CLAUDE.md.

The next work is planned below: a new representation for the clouds (the author's ruling of
2026-11-27), then legs 18 to 22, from the review of 2026-11-25. A leg that is done
moves to Done in a line or two, and what it tried and dropped goes in the decisions.

## Next: a new representation for the clouds, then legs 18 to 22

The prototype's full history (every round and review, the author's words) is in git:
`git show 6da676f:PLAN.md`. Here: what was ruled, what was found, where it stands. The prototype's
current state and how to run it: [prototype/README.md](prototype/README.md); its pictures in
`prototype/out/` and `screenshots/prototype/` (not in git).

**The ruling** (the author, 2026-11-27): change the representation. Towers built from a few smooth
primitives under noise read as the primitive (an egg, a thumb, a drum) or as the texture
(popcorn), and three sessions of rules only moved the fault. So: work the cloud out outside the
engine, before blind reviewers; nothing goes into the engine before the prototype is clearly ahead.

**The research** (2026-11-27, [prototype/research.md](prototype/research.md)): Nubis³ (Guerrilla, 2023) is
the one real-time fly-through with nested billows, its shapes offline fluid simulations an artist
composites (a kit of shapes: against the rules). No public source shows turrets of different
heights out of a procedural generator in real time. Houdini's chain (spheres, spheres on them,
billowy noise along the normal in passes, curl noise for wisps) gives three or four sizes offline:
where the prototype started.

**The shape rounds outside the engine** (2026-11-27 to 29, about fifty blind reviews):
- A tower from a seed: plumes of different heights in one foot, baked to a distance volume,
  passes of noise along the normal. Lobes from noise beat lobes from placed spheres ("a brain",
  "balls stuck on"); plumes set apart answer "one volume" best. The author liked round 2.
- Ragged old cloud (rounds 10 to 15): a fixed pattern of noise over old cloud reads as that
  pattern (dust, fur, bristles); smeared along a flow it is blur; the cloud's own shape bent
  through a slow curl flow gives hooks and tatters in believable places (round 15), but bending
  billowed cloud melts it to wax. Not tried since in the engine's representation.
- Sizes of billow (rounds 16 to 19): "one size of bump" (gravel, bubble wrap) was the steady
  fault; sizes four times apart, lobes on lobes and domes for bells each mended one thing and
  broke another.
- **Errors of method** (2026-11-28, the author asked): rounds were scored on "would it pass as a
  photograph" while the light, material and sea were stand-ins; the massing was changed on such
  scores and never held against round 2 on shape; a new reviewer a round with no anchor, so
  half-point gaps steered the work; reviewers were handed lists of faults; this session dropped
  variants by eye, an eye that lost to reviewers every time; several changes went into one set;
  and the bench's light and edge changed under the shapes. Since then: a frozen bench, an
  anchor in every review, one change a set, the reviewer's checks written from the photographs
  first, no list of faults, every image looked at in full first, one opus reviewer a round.
- In the frozen bench round 2 held as the best massing and billows: rounds 5 to 8 and 17 to 19
  had been steps back scored as gains. What still parted it from the photographs: theirs is a
  heap of taut round lobes overlapping like scales, the largest a quarter to a third of a turret,
  smooth faces, cauliflower on crowns and rims only. Why every version looked alike: the bench's
  soft edge made everything under ~150 m fuzz, and every build carried two and a half sizes of
  form where a photograph holds seven.
- What won (reviews 40 to 47): a mass of groups of turrets, each a stack of a few big billows
  under a head as wide as itself, turrets from the shoulders of tall ones, over a broad body; a
  skin of packed domes in five sizes at draw time (convex bulges tiling the surface with creases,
  2.3 apart), the two largest kept on flanks and in shade, the smaller on young crowns. Review
  47's K: 5.0, first on all six views; reviews 48 and 49 found nothing better. Disney's cloud as a
  yardstick measured nothing (a low heap scored against towers, through the bench's surface).
- **Scores outside the engine don't carry over** (reviews 50 to 53, 2026-11-29). The recipe ported
  into the world's generator lost twice to the build (3.6 against 4.7, 3.0 against 4.0); the
  prototype's own blobs handed to the engine came out as blocky pillars. Three causes: size (a
  world tower is one body 6 to 10 km wide, the prototype's ridge a hundred turrets of 1 to 2 km),
  light (a 7-degree sun shades a close group of slender turrets; the bench's stood at 38), and
  skin (the engine's 128 and 512 m cells under its own billows). The engine with its distance
  limits off (review 52) and with fewer small billows far off (review 53) each won a little and
  lost elsewhere. The world's builder stayed HEAD's (decisions, the world), until the author's
  ruling of 2026-12-03 (Next) reopened it.

**The bench as a renderer** (2026-11-29 to 30):
- The hard surface with domes read as plaster beside the photographs. Disney's cloud data drawn
  as a soft medium and path traced reproduces Disney's picture (1.1 levels of mean difference),
  the tracer agrees with Mitsuba within 1% and with the light's Monte Carlo within 2%
  (`prototype/tools/mc-check.mjs`). On the way: an empty-mips fault under the earlier cheap-light
  fits (a run's output is searched for GPUERR since).
- The piece's light in the tracer (`--light piece`): its sun, sky, air, a sea of cloud and its
  post, copied within 0.05 levels (`prototype/tools/post.mjs`): the reference for the piece's light.
- The order (reviewed with the author, 2026-11-30): the engine's limits first, since every gain
  outside it was lost inside it. **Step 1, the engine test**: a field needs cells a quarter to a
  fifth of its smallest baked lobe, what is finer drawn at render time; the 128 m level holds the
  shapes, the 512 m level does not (256 m out to ~45 km: +28 MB); the engine's medium can't be told
  from the bench's in the exact light. **Step 2** (the author): the engine's representation stays
  (a distance field in clipmaps, the medium by depth under its surface, the finest detail at
  render time), its far level made 256 m.
- **Step 3, shape rounds in the tracer** at the engine's cells (seven rounds, seeds 5 and 6): the
  coarse noise replaced by the packed domes (440 m in four sizes at 0.85 of their cell, drawn in
  by their mean), a 30 m edge, the body under each group 2.5 times taller (`shelf`, the largest
  step): 3.5 to 5.5 against Disney's 7 to 8. But the reviewers had been told Disney's was "the real
  cloud" (the author, 2026-11-30: ours need only look real and beautiful); unprimed, ours scored
  5.5 real and 6.8 beautiful against Disney's 4.6 and 5.5. Left for the skin: small billows on
  rising crowns, calmer below; for the massing: walls, boxes, pillars, ragged old edges.
- **Step 4, the light** (2026-12-01; `prototype/out/s4a-exposure/`, `s4b-sea.png`, `s4c-light.png`):
  - The exposure: round 7's frames developed at 8 to 12, reviewed blind: the darker won (10 best,
    8 with the sun behind or against; the meter's 14 to 18.5 last), as a photographer exposes
    for the highlights; the same light faults remained at every exposure.
  - The world's sea in the tracer (`engine/export-sea.mjs`, `--sea`): heaps 1 to 3 km over its
    level, mostly in their own shade at 7 degrees. The cloud's shade and backlit body did not
    change (within 4%); only its foot and the sea darkened. It matters for a frame's look, not for
    the cloud's light, at 4 to 8 times the flat deck's cost.
  - The engine against the tracer, like for like (`engine/capture.mjs`, `--views engine`,
    `tools/like.mjs`): **the engine's tower got half the light** (the sun's 0.55 on lit faces, 0.2
    in shade; the sky's 0.55 to 0.76), and the meter lifted the dim frame, sky and all: the towers
    at half their contrast against the sky. Not the medium, not other towers' shadows; on simple
    shapes the engine matches the Monte Carlo: what it misses is the light a whole tower's body
    carries.
  - The author's ruling (2026-12-01): the session decides, the sun stays at 7 degrees. Taken into
    the piece: a cloud's light scaled for whole clouds (`CLOUD_SUN_GAIN` 1.8, `CLOUD_SKY_GAIN` 1.4)
    and a meter that lowers bright frames as well as lifting dull ones (8 to 10 for most views),
    fitted to the exposure review. Blind against the photographs: picked in 11 of 14 views, two
    ties, one loss (mended by raising the meter's floor); real 5.4 against 5.0, beautiful 6.0
    against 5.6; no frame cost. What it leaves: Known issues.

**Next: step 5, the port**, planned in [prototype/README.md](prototype/README.md) (2026-12-03,
five or six sessions): the target traced on the world's own towers first, then the far level at
256 m, the skin (the bench's large billows baked, its packed domes at render time), the shelf, the
edge; each judged near (5 to 8 km) and far (30 to 45 km), the survey before and after. Memory by
device tier and a worker pool only where its numbers ask (Known issues: use more of the device).
**The target** (2026-12-03, `prototype/out/target/`): the recipe traced on the survey's first tall
tower of seeds 7 and 3, near and far, from the engine's cameras with the towers round them, beat
the engine's own frames in all four, blind (real 5.5 against 3.5, beautiful 5.75 against 5.25), on
shape alone too; the engine kept the light (its cool shade, contrast and cast shadows against the
tracer's peach and beige). The port goes ahead: the recipe's shapes into the engine's light.
**The look to aim for** (the author, 2026-12-21): the best cloud's frames
(`prototype/renders/best-*`), not the target's. **The
shelf, measured** (`prototype/tools/shelf.mjs`): the world's towers already stand on a body as
broad as the bench's shelf made, so none is added (d waits on the target's frames).
**The author's ruling** (2026-12-03, CLAUDE.md §2): the weather decides where clouds rise, how
tall, how old; how a tower is built may follow rules read from real cumulus, so the bench's
builder (`prototype/cloud/mass.mjs`) may take `heap`'s place, fed by the weather. Its cuts of
2026-11-29 lost in an engine that could not yet show them (512 m cells, its own billows, half the
light; decisions). **The mass test** (2026-12-04, `prototype/out/masstest/`): the target's tower
taken out of the target's frames and the bench's cloud traced in its place, all else held equal
(skin, light, sea, cameras, the towers round it); two ways, the bench's whole ridge (19 km: the
near cameras stood in its field) and a bench group at each of the tower's cells (the weather
placing the bench's way of building). Blind against the world's towers: **the groups won**, first
on the picture in all four scenes (two far ones a coin toss), on shape in three; real 6.5 against
5.4, beautiful 6.9 against 5.9; the ridge lost near. So the port takes the bench's builder as d, a
group for each cell (prototype/README.md); its faults to mend there: a tall turret too slender for
its height, heads of near one height. Every frame's first giveaway was the skin (one fine size of
bumps, a sea of one-size domes): c's work. **The skin's first step, c.1** (2026-12-07): the
bench's two passes of large billows (2.5 and 1 km, `src/shaders/chunks/billows.wgsl`) baked into the
near and middle levels in place of `cloudSDF`'s 1280 and 640 m lattices, which now draw only in the
2 km level (past 34–44 km); the probe's floor moves the sea by the same passes. No seams or broken
shapes; towers heaps of large smooth billows and the near sea broad smooth swells, as the bench's
cloud is without its domes (c.2 brings them); the trace −21 to −37%, the first frame's bakes about
twice. **c.2** (2026-12-07): the bench's packed domes at render time on every level's large shapes
(`cloudSkin`, three sizes from 440 m, the fourth gave way to the cost), from its tile in place of
the shape volume, the 2 km level's large billows from the same tile; the trace 8 to 24% under the
trace before the port. **Reviewed with c.1, the skin lost** (2026-12-07): the engine before c.1
won 19 of 20 scenes blind, real 5.5 against 3.3, beautiful 5.9 against 5.1: round domes of one
size everywhere, each lit alike with a crisp terminator (popcorn, marshmallows, a cobbled sea), where
the old skin nests billows at several sizes. Why: the ported numbers were the tracer's (domes 0.85
of their cell, raised there because its light softens them), and the engine's light gives each dome
its own hard terminator. Next (the author, 2026-12-07): c.3, the surface renderer's skin (domes 0.45
high, more sizes), then the engine's light toward the tracer's. **c.3** (2026-12-07): the domes
0.45 high in all five sizes, kept to a few pixels, the rows bent, less sky light between them, the
bench's fine billows under them, and the light's march seeing only the two largest sizes as the
bench's does (each dome's own terminator came from the march, and most of the cost); the trace 2 to
19% under its cost before the port. **Reviewed: still behind, narrowly**: the engine before c.1 won
12 of 20 (9 sure), real 4.95 against 4.40, beautiful 5.70 against 5.65. The towers read as one mass
with a crust of domes now, but far off as smooth lobes (no small billows: they fade under a few
pixels), and the sunlit near sea is quilted (the 440 m domes on the sea, which the bench's deck
never had); c.3 wins in shade and backlight up close. Next (the author left the order to the
session, 2026-12-07): c.4, the skin finished before d. **c.4** (2026-12-15): the domes faded out
of the shape kept in the light (their faces toward the sun, their creases, read at the footprint's
mip level), the sea's 440 m domes half as high off the towers' footprints; the trace +7 to +14%.
**Reviewed: lost, worse than c.3**: 16 of 20 to the engine before the port, real 3.70 against
5.10. The detail drawn in the light read as a cellular crust (bread, cracked mud) on near and
middle surfaces and hardly showed on far towers; the halved sea domes bared the large billows'
ridges (mountains). Reverted (e5979ba is the code): the branch keeps c.3. By the step's rule
(shape named first) d is next, under c.3's skin; both reviews ask for turrets carrying billows.
**d, the builder** (2026-12-15, `src/world/group.js`): a cell's tower as the bench's turrets of
different heights over a broad low body, as high as `heap` makes the cell's tall pulses (the weather
keeps deciding height, age and death); a strong cell's a few groups round a lead, as broad as heap's
towers below and narrowing upward, the lean from the shear, the girth's cap from the cell's
strength; in the far level each turret a body or two and its head. **Reviewed against the branch
before it, on how the towers are built** (the skin will be reworked, the author, 2026-12-15): d
first in 13 of 21 scenes (6 sure), heap in 7 (1 sure), built 4.67 against 4.10, beautiful 5.86
against 5.10. Left: turrets of stacked billows of one size narrowing to a point (spires far off,
thumbs near): the reviewer's fix, a head as each turret's widest billow; 8 times the bubbles; the
spawn draw 3 to 5 times slower, the page's canvas 7.1–7.3 s after loading (3.7–3.8 s before); new
poses for the views beside near cloud (Known issues). **d's second session** (2026-12-20): **no
build beat d.** Heads as each turret's widest billow lost (balls set on towers); a heaped body of
lower turrets round each group tied; crowns of smaller lobes on the heads, with the heaped body,
won an early round 9 to 4 and tied the full one 10 to 10 (built 4.19 against 4.05, beautiful 5.38
against 5.52) at 48% more bubbles a tower: d stays. Every round names first what no build moved:
billows of one size, far towers like rock, every edge equally crisp; so e next.
**e.1, the light through the large shapes** (2026-12-20): each part of the light (the sun's low
orders, its diffusion, the sky's) had shaded every dome and lobe on its own, a plaster ball with a
dark crescent, thin black lines where lobes met. The light march now takes a second path through the
large shapes alone, moved to pass through the point (`lightPath`): the diffusion and the octaves past
the first take it, single scattering keeps the domes' shadows. Under it the tracer's taller domes
(0.85 of their cell) read as billows on the towers; on the sea they were foam, so there 0.45 stays.
**Reviewed blind, wins**: three rounds, the full one as d's: first in 14 of 21 scenes (5 sure), d in
7 (none sure); real 4.86 against 4.29, beautiful 5.81 against 5.24. The trace +11 to +17%; grain in
flight up near the camera toward the sun (near heaps' sunlit edges crinkle), down elsewhere where only
the light changed. Left, first in every round:
creases drawn as thin dark lines (the packed domes' V-shaped creases, the shape's), the shade navy or
muddy, light breaking into spots, one size of billow; e's next steps.
**e.2, the sun's light through the large shapes, the domes' own light** (2026-12-21): held like for
like against the path tracer on the target's tower, e.1's light ran 7 times from the tower's darkest
tenth to its brightest where the tracer's runs 2.8, the sun's light 1.6 to 1.8 times the tracer's,
and the tracer's tower was cauliflower down to its smallest domes where e.1's was dough (the sizes
the light's march leaves out showed only by their outlines). The veins round every billow on a sunlit
tower were the octaves' shadow of the domes beside a point. Now all of the sun's light comes through
the large shapes, the sun's gain is 1.08 (1.8), the diffusion falls with depth at 0.03 where a slab's
is 0.11 (the light a tower's body carries from its sunlit faces around), and the domes light
themselves by how far they stand out (`gLumps`, to 1.5 pixels). **Reviewed blind, wins**: the new
light first in 16 of 21 scenes, e.1 in 5; real 4.76 against 4.19 (every size of dome everywhere, a
twin to the reviewer, 4.86, but grain near the camera up to 3.7 times: not taken). Grain in flight
lower nearly everywhere; the trace +4 to +6%. Left, first in the review: the shade too dark and too
saturated (navy, slate, khaki), creases as marks (leopard spots on the sunlit sea from above), every
billow lit alike, towers as columns of equal balls. In full: prototype/README.md, step 5e.
**e.3, the shade** (2026-12-21): like for like at `tower`, the engine's sea had the tracer's light,
its tower 0.57 to 0.92 of it (darkest in the shade), and the shade twice the tracer's texture at the
billows' scale and bluer. Smoothing and greying the shade by those numbers (the domes' own light kept
off the sky's part, the sky's part unsaturated, with and without the sea's bounce doubled) **lost
blind in all 21 scenes**: the reviewer read the shade's per-billow light as the form that makes it
cumulus, and the greyed shade went khaki where it meets the sun's warm diffusion. The shade lifted
with its billows kept, **`CLOUD_SKY_GAIN` 1.75** (1.4), **won** (first in 16, a less saturated twin in
5, e.2 last in 20; real 3.95 against 3.52, beautiful 6.0 against 5.76). The look aimed at, by the
author's ruling of the same day: the best cloud's frames (`prototype/renders/best-*`), beside the
photographs in the reviews. Left, first in both reviews: the shape (equal balls, dough, rock, spiky
far towers); in the light, shade too saturated where it fills a frame, every sunlit billow a flat disc
ringed by a dark crease, the sun map's seam, `t3far`'s lattice. In full: prototype/README.md, step 5e.
**The baked light, tested in the tracer** (2026-12-21): e's term-by-term changes each won narrowly, but
the tracer turns the engine's own tower at `tower` into cloud where the engine's light makes lumps
and rock (`prototype/out/like-e3t/base-like.png`): the engine lights each point from what is near it,
the tracer lets light travel through the cloud. So in place of e's next terms (the author agreed to
test it first, the same day): the light past the sun's first scattering baked once into a grid,
the sun's first scattering at each point drawn as now. Tested first in the tracer on the best cloud
(`render.mjs --grid`): the sun's first scattering exact, the rest read from a path-traced grid. **At
128 m, the engine's near cells, the look holds** in all three views (sun beside, behind, against:
1.9 to 3.3 levels from the exact frames on average, the light at the median 0.93 to 0.99 of theirs);
at 256 m the creases between billows go dark with the sun behind. Path traced, the grid took 14
minutes for one cloud; **made by a solve** (`--gridfast`, the same day: the cells' mean extinction, the
sun's beam marched in, the light it leaves diffusing between cells, a gather from 32 directions, three
rounds with each face taking in what the air beside it gathered) **1.5 seconds, the look kept**: 2.7
to 3.8 levels from the exact frames (the traced grid's 1.9 to 3.3), a little flatter (the shade
between towers lighter, creases softer). What it took, and why each: prototype/README.md, step 5e.
Next: the port, the grid baked with the near levels in place of the gains, the octaves past the
first, the diffusion's fall, the sea's bounce and most of the domes' own light; untested there: the
engine's own first scattering, its cells' extinction from its field and skin, the solve's cost on a
whole level and as blocks stream. Open with it: what the bake's passes cost; the CPU's bubbles no longer where the cloud's surface is (by
up to a kilometre: the probe is the GPU's, the flight's floor the sea's); integrated graphics;
motion; old cloud frayed.
**The light grid in the engine, first step** (2026-12-21, then behind a switch, `?grid`):
`render/lightgrid.js`, `shaders/light.js`: the prototype's solve on the near level's cells (128 m) in
a 24.6 km window round the camera, up to 12.8 km, from the engine's own field and skin; the trace
lights a cloud by it, the sun's first scattering at the point added (its shadow through the march's
domes, the sun map and the shadow volume; the tracer's phase function), its own terms past the
window. Against the tracer at `tower` (`prototype/out/like-e3t/`): the tower's light 0.83 to 1.01 of
the tracer's from its darkest tenth to its brightest (e.3: 0.57 to 0.92), its texture 1.3 times the
tracer's (e.3: 1.6 to 2.4), the sea's light 0.88 to 1.03; its shade still a little bluer. What it
took: the grid takes the cloud at the tracer's extinction, 0.15 (at the trace's own 0.07 the tower was
0.76 to 0.84), and a cell takes the sun's light that comes in through its top face where that is more
(the low sun crossing the sea's top layer of cells, its billows a haze there, lost it: the sun's light
on the shaded sea 0.44 of the tracer's at the median, then 0.56). **Far off it holds; up close and in
broad shade it is flat**: a cell is 50 to 200 pixels near the camera, and no dome has light of its
own: `close`'s sunlit flank an even peach wall, `start`'s backlit tower and `belly` a flat grey-blue
card, `side`'s sea smooth pillows (the texture at `side` 10.4 → 2.9, at `close` 7.6 → 1.5), where
`giant`'s body takes the diffused gold into its shade and the far towers keep their form. Grain lower
in almost every view. Next: the light near the camera (measured below: not a finer solve, not the
first scatterings per pixel), then a blind review against e.3; the bake spread over frames (now all of it in one frame, 0.75 to 0.8 s of the NVIDIA
laptop's GPU: a hitch; the trace 9 to 11% cheaper in the window, its sky taps gone); memory (210 MB
for the solve, more than integrated graphics should give).
**Why the grid goes flat up close, measured** (2026-12-21, in the bench: prototype/README.md, step 5e;
the sheets in `screenshots/session-tools/split/`). The best cloud's exact frames from 1 to 8 km and
against the light, their light split by how many times it scattered, and frames whose first N
collisions are exact and the rest the grid's:
- **What the camera sees has scattered many times.** With the phase function of the tracer and the
  engine (g 0.877), light that scattered one to three times is 2.6 to 3.9% of a cloud's light with
  the sun beside or behind; four times or more 96 to 97%, drawing 81 to 99% of the light's pattern at
  every scale. Alone, the first scatterings draw crisp sun and black shadow on every dome (popcorn,
  plaster: what the engine's old per-pixel dome light imitated); the soft rounding of each billow is
  light diffused through its outer tens of metres. Against the light the first three draw the rims,
  which the trace's first scattering already has.
- **The flatness is the grid's, not the port's**: the bench's own 128 m solve with the exact first
  scattering goes as flat up close. Exact scatterings per pixel help slowly (five still leave a
  quarter to a third of the pattern wrong at 1 to 2 km, each a march per pixel): **the first few
  bounces per pixel are not the way** (ruled out by these numbers, 2026-12-21).
- **The engine's medium** (0.07, its softer edge) costs a tenth to a fifth of the pattern in the
  exact light: not the cause.
- **A finer solve near the camera is not the way either**: 64 m rounds the billows a little; 32 m
  draws dark rings round each billow that the exact light hasn't. Diffusion is the wrong model in
  the surface's first tens of metres, where the light still runs mostly forward.
- **What does give it** (2026-12-22, the same bench): paths in the similar cloud (the extinction
  times 1 - g, scattering evenly, steps ~54 m) from the visible point, the sun's light at each step
  through the real billows. Followed all the way they give the billows' soft crease shading that the
  grid loses (by eye the nearest to the exact frames; at the billows' scale 0.20 of the pattern wrong
  where the engine's split is 0.33), though not the small domes' finest texture or the rims against
  the light (those are the real cloud's first scatterings), and 3 to 11% dark. One to three steps
  before the grid give part of it. A fine store of that light (48 or 32 m, made by such paths over a
  box near the camera, 26 to 86 s on the laptop's NVIDIA) puts the relief in the right places but
  not its form: the light a camera sees lies in the surface's first ~20 m and changes fast with
  depth, where a store's points lie up to a cell's diagonal in.
**The grid's light along the view ray, in the engine** (2026-12-22; `screenshots/deep1/`, sheets `screenshots/session-tools/split/deep1-*.png`). The paths above
turned the light at the first collision; in a cloud a scattering sends it on nearly straight, so what
is seen of it comes from ~30 m and more along the ray, through a billow's edge from what lies behind.
Followed so (delta-Eddington) the bench's frames came nearest of all to the exact ones, and a formula
took the paths' place: the grid's light where the ray's light turns, the sun's there, and 0.061 of the
sunlight by how much cloud lies toward the sun from the point against from its cell (prototype/README.md,
step 5e: fitted to 2.9 million points). The trace carries it beside the medium's own light, fading by
half the optical depth, so a ray goes on past where the medium has closed. No random paths, so no grain
of its own. Against the tracer at `tower`: the tower's light 0.87 to 1.07 of its, the sea's 0.96 to 1.09
(the grid at the surface 0.83 to 1.01 and 0.88 to 1.03; e.3 0.57 to 0.92). The sunlit and backlit
views (`start`, `sun`, `side`, `tower`) have billows with soft light on them where the grid alone drew
pillows and e.3 popcorn. The trace costs what e.3's does (+1 to 2%), and its grain in flight is about
e.3's (`start` 0.24 → 0.31%, `side` 0.055 → 0.044%, `past` 0.36 → 0.33%). Its shade is darker and
greyer than e.3's, as the tracer's is (`start`'s darkest third 81,82,99 → 81,80,87; under luma 96 30
→ 36% of the frame), where the vision asks for luminous blue: a question for the review.
Open, in this order:
- The window's edge showed (12.3 km from the camera): done, the levels below.
- **Broad shade is still flat** (`belly`, the tower in `start`, the near sea in `giant` and `far`): the
  formula knows only the sun, and the bench found no such rule for the sky's light. The tracer's shaded
  sea at `tower` has form, but on billows 0.85 of their cell high where the engine's are 0.45
  (`DOME_H_SEA`: lowered under the old light, foam). At 0.85 under this one `side` and `belly` gain and
  `start`'s near sea turns to rows of balls (`screenshots/deep2/`; put back: the author's choice).
- Small bright slivers in a tower's shade (`belly`), ragged lit patches on the shaded sea (`tower`):
  the sun through small gaps, sharper than light that has spread.
- The bake, below. Then a blind review against e.3.
**The grid's far levels** (2026-12-22; `screenshots/lev1f/`, `lev1/`; the sheet
`screenshots/session-tools/split/summary-levels.png`: e.3, the near level alone, the three). 256 m cells
to 24.6 km and 512 m to 49 km round the near level's 128 m, solved the same way (two were planned; with
two, `tower`'s second tower at 25 km still had the old light, not hidden by haze). No cloud is lit
half one way and half the other any more; towers against the light (`far`) are dark bodies with lit
edges, as the tracer's, where the old light blotched them. What it took:
- **The formula fitted anew to each level's cells**: at 256 m the near level's form took a third of what
  a form can, and at 512 m less: the coarser cells' own light runs too high as well, by 0.16 and 0.29 of
  itself. Taken off in the sun's colour (off all of it, the shade's blue fell to 0.83 of the near
  level's; a constant share of the sunlight put gold into the shade of the whole far sea).
- **Less of the sun through a cell's top face** (half, a fifth): all of it lit the shaded sea 1.55 times
  too red. Held to the near level on the same clouds: at 256 m 0.91 to 1.16 of its light, at 512 m 0.9
  to 1.2.
- **The domes' relief on the deep light** (`LG_LUMPS`): the march toward the sun sees only the two
  largest sizes, and far off the rest have faded, so far towers came out smooth peach (their fine
  texture 0.7 of the tracer's at `tower`; 0.9 with it). In the sun's path instead, it cut blotches into
  other clouds' shadows. It gives `side`'s shade billows; stronger than 0.4 near the camera it mottles.
Against the tracer at `tower`: the tower 1.00 to 1.18 of its light (its brightest too bright), the sea
0.97 to 1.08. The trace costs less than before at `tower` (78 ms for 82.7 over 12 frames), grain in flight about
e.3's (`start` 0.25%, `side` 0.039%, `past` 0.29%). Short: `giant`'s shaded sea grey-brown, dull;
`far` 0.75 of the tracer's light against the sun (its box 32 km wide, without the clouds that shade it
from farther off, so how much of that is wrong is open).
**The grid is the clouds' only light** (2026-12-22, the author agreed to it the same day): the old formula
(`sunScatter`, the gains, the lit map, the sky's taps, `tools/light/model.js`, their half of
`tests/light.test.js`) and `?grid` are gone. Within 49 km the views are as they were behind the
switch (`tower` 0.2% of its pixels over three levels apart; `screenshots/compare/sw-before_vs_sw-after/`), and the
bluish slivers in the sea's deep holes are gone; the flights are identical; the trace costs 17% less than
under the old light (`start`, `tower`, `giant`), the start needs about 430 MB of GPU memory. Three things still used the old light:
- **Clouds past 49 km**: a fourth level, 1024 m cells to 98 km, and past that a formula of constants
  (`LG_PAST`). The formula from 49 km on, tried first, drew the far towers as rock, every edge a hard
  crease. With the level the cracks stayed, from the light's march toward the sun: the clipmaps' last
  level holds its shapes in 2 km cells, and the march drew each facet's shadow. There the deep light goes
  by how squarely the large shapes face the sun over about a kilometre (`deepTau`). The level's terms
  are chosen by eye: least squares (4.8% off at the median) gave the tops dark edges.
- **The mist in front of the camera**: lit as the trace lights fog.
- **The bird**: the light from below it is now what the clouds down there send up (32 rays), and in
  cloud it takes the mist's light from all round. White paper in an even mist is the mist's colour,
  physically, and a ghost in the picture: it takes up to 0.42 of that light, so it stands dark
  against the mist, and a quarter of the mist in front of it (0.4 before).
Dropped: leaving out the light march's near steps, to be rid of the creases: towers went flat as cut-outs.
**Its bakes in slices** (2026-12-22, the author asked for it the same day): each was a hitch of 0.3 to 0.9 s, every 48 s at
cruise. In flight a bake is now a queue of passes cut anywhere, 72 ms of the GPU a second, faded in over 6 s: the same light bit
for bit. Held at its top speed for 70 s (12 to 13 km, 1280×720, the NVIDIA laptop) the longest frame is 20 ms and none
is over 25 (before: 872 ms, ten over 100); at cruise the bake at 3 km no longer shows (before: 664 ms). The clouds' resolution
pays: 0.52 of the canvas for 0.57 while a bake runs (at top speed one nearly always does: 0.4 to 0.45 for 0.45 to 0.5), and
the trace 2% (the fade's lookup). No view changed by more than a level. What it took:
- **Cells in strides**: a slice of consecutive cells took from 0.01 to 2.5 times its share (open air, then cloud tops);
  in groups of 64 spread over the level, 0.99 to 1.0, for a fifth more time in all. The bakes at the start stay consecutive.
- **The gather's work shared out**: a point's 32 directions in one thread took 2 ms however few the points; eight threads a
  point now.
- **A fade**: at once, the towers at the old window's edge (8 to 12 km) changed by 20 levels and more, from the coarser
  level's light to the finer's.
- **A share of the GPU's time, not a time a frame**: at few frames a second the bakes fell ever further behind.
- **The start waits for the GPU**: the canvas faded in on frame 10 while the GPU still worked off the first frame, a picture
  standing still for 1.7 s. It now comes 2 s later, about when the picture used to begin to move.
Open:
- **The start still bakes all four levels at once**: 1.8 s of the NVIDIA laptop's GPU before the first frame.
- **Weaker computers**: the solve takes 210 MB and the grid 81 MB; its time on integrated graphics is
  unknown (in slices the bakes take 1.5 to 2.5 times what they do at once, about 4% of the NVIDIA laptop's GPU at cruise: a third
  of a GPU an eighth as fast; a bake that falls behind gets more a frame, and the near light reaches less far ahead), and so is SwiftShader's (CI's verify, 33 to 45 of its 60 minutes before): to be tried in the Linux
  container before the next push.
- **The lattice at 34 to 44 km is plainer in `far`** (known issues): the far level's lit rims against the
  sky, its grain 0.22 → 0.33%. The towers past it are smooth shapes, their billows gone (`side`, `mound`).
- **Inside a cloud the frame is an even card still** (`inside`; leg 19). With the mist lit by the old formula in
  fog lit by the grid its puffs were dark smudges; lit alike they vanish in the fog, as they did in e.3.
- The dull shade and the flat broad shade, above.

Legs 18 to 22 below come from a review of 2026-11-25 (every view at 960×540, two reviewers) and the
author's answers: no view passed as a photograph; toward the sun four or five passed as paintings;
away from it, up close or inside, popcorn, rock, navy fog or a blank card. The image was steady
and the world's map natural. Legs 18 and 19 (the light on the clouds; inside and under) follow
step 4 and the port.

### What hurts, most first

1. **Up close a cloud is blank**: within about a kilometre a smooth gradient with a clean, soft
   edge (`skim`, `past`, `exit`, the near sea). The author: it may stay smooth, as it is in
   nature; what it lacks is unevenness, not detail. → 16 (done: every edge frayed within ~2 km,
   metres deep on growing heads to 100 m on old flanks: `past` and `gap` mist with torn outlines,
   `close` soft; in shade a near cloud still smooth, `skim`: 18)
2. **Away from the sun the picture is underexposed and the shade navy**: under luma 96 (of 255)
   `side` 80% of the frame, `down` 73%, `belly` 86%, `under` 100%; nothing over 200 in `away`,
   `side`, `down`. → 13 (done: 13, 0.5, 0, 0.1%; the shade lavender-grey where lit faces hold the
   exposure, `close` 55% and `entry` 54% under 96 still)
3. **What the clouds are built from shows**: lit towers are bumps of one size (`giant`, `tower`,
   `start`), the sea from above discs (`high2`), hazy faces ring outlines; no edge is ragged, so
   surfaces read solid: popcorn lit, rock in shade (`belly`, `turn`). → 16, 17, 18 (16: near edges
   ragged; from afar as before. 17: a tower's great turrets carry smaller ones, no flagstones; a
   tower still a drum, the sea from above discs. 2026-11-27: a tower a heap of turrets in stages,
   Done; the sea as it was)
4. **Inside and under cloud**: `inside` an even tan card, `entry` a cobalt wash, `under` murk. A
   tower is 20 s to two minutes of card at cruise. And the way in (the author, in flight): the
   screen changes drastically as the camera goes into cloud, even at an edge or in a small one.
   → 19
5. **The towers are never reached, and at the start nothing moves**: those in `start`'s frame
   stand 28–50 km off (seven minutes and more), the nearest (9.8 km) out of frame; a 10 km head is
   6.4 minutes of held climb; the clouds drift 15 px a second. → 14 (done: the first tower 10.5 km
   ahead, its rising air felt after 2.75 minutes at cruise, over its head ~4 minutes later; near
   heaps under the start, the motion strip 4.7 → 11.1%; the start lower: leg 16 tried it, the
   floor stopped a dive from it, and the author wants none: decisions)
6. **Scale and distance don't read**: `giant`, 20 km off, looks like a mound 50 m away; toward the
   sun haze empties the middle of the frame and cuts towers off their bases (`high2`, `seed3`).
   → 17, 18, 20
7. **Framing**: the bird centre-low at one size; on a phone held upright the start has no sun in
   frame and its lower 40% is navy. → 13, 14, 15 (14: the sun in frame on every shape, the sea warm;
   15: the bird low in the middle, 80% down the frame on every shape, tall screens looking up at sky
   and towers)
8. **The bird reads as a white dart** (no fold showing), a ghost in shade and fog. → 15 (done: its
   wings folded, seen from 20° over its back and a little to the side, the facets shading apart)
9. **The sky**: its streaks all run one way; overhead mauve-grey; opposite the sun teal, where a
   photograph has rose; backlit rims don't blaze. → 16, 20
10. **The anvil is a mesa**: a lumpy plateau, no fibrous ice, no glow. → 21 (2026-11-27: no
    tower spreads under the ceiling any more, so there is no anvil at all: leg 21 grows one)
11. **Artefacts**: a straight vertical edge (`past`, 1 s on; softer since leg 16, still straight: the
    shape's), a blue outline around near lit cloud
    (`gap`), a checkerboard on thin far cloud in the first half second (`away`), a stair-stepped
    fog edge (`exit`), orphan puffs and knobs. → 14, 16, 22
12. **Loading** is an unlabelled gradient. → 22
13. **The giants on the horizon look like "chess pieces planted on a chess board"** (the author;
    `away`, `anvil`, `sun`). → 14, 17, 20 (14: towers at every range behind the start, `away`'s
    even row gone)

The author's rulings with it: the sun may stand higher than 5°; where "physically right" and
beautiful part ways, beautiful wins, and it stays realistic; no reference photographs (none is
perfect, and the piece would be fitted to the few that were chosen); sound and a sun that sets are
out for now.

The review again after leg 15 (2026-11-26: every view, a reviewer who saw only the images and the
vision): still no view passes as a photograph but `skim`, `exit` and, as stills, `past` and `gap`;
the rest paintings or worse. Its ranking: towers of smooth lumps one size, clay or rock (17, 18);
a milky veil over the frames toward the sun, the shade lifted mauve or brown (13's meter and veil;
18, 20); in cloud an even card (19); popcorn and beads (`high2`'s sea, `away`'s middle distance,
`tower`, `giant`; 17); the shaded sea as snow or ice (16, 18); grain on sunlit rims in motion;
`anvil` with no anvil, `giant` not dominating (17, 21). New beside the known: the first tower's
crown a smooth smear with a stair-stepped edge, flickering at rest, in `climb` and now on tall
screens (`start-tablet`, `start-phone`, where the camera looks up at it); thin dark lines like
contours over `down`'s sea; dark pock-marks on `giant`'s lit turrets; bright scratch-like filaments
in `under`; a dark fleck for one frame in `gap`'s strip (22 if no cloud leg takes them). The bird:
paper in `climb`, `start` and the tall starts; a flat grey-blue kite in `belly`, its tail fading
into the cloud behind, a dim blue ghost in `inside`, a grey dart in `entry` (known issues: the paper
in fog); placed too low at 85% (80% since) and too big on a phone.

### How the legs run

The legs are done in the order they stand in, by the session that takes them up: nobody picks
the next one. Their descriptions are a plan, not rules: a session changes a step or a leg, or
drops it, where it no longer makes sense, and says here what it did instead and why. If the order
itself should change, the legs are moved in this file, so it always reads in the order of the work.

Why this order: the edge's trial was measured first (Done), because two other legs lean on it.
Then the three that change every capture, so the cloud legs after them compare
against captures that hold: the light and the exposure (13, Done), the world around the start (14,
Done), the camera (15, Done). Then the clouds, the heart: their edge (16, Done: the top finding, and an experiment spoke
for it), their shapes (17, Done), the light on both (18). Then in cloud (19), the air and the sky (20),
ice (21), loose ends and the review again (22).

- A leg's first step is its cheapest experiment.
- **A long computation keeps its whole output** (the author, 2026-12-04), so that when it fails
  the reason can be read without running it again. A run of more than a few minutes (a trace,
  verify, `tools/cost.js`, a chain of them in the background) writes everything it prints, the
  error and its stack included, to a log beside its results, with its command, when it started and
  ended and its exit code. A chain goes on past a failed step and says which one failed. Never
  keep only the last lines (`| tail`). The mass test's eight traces (2026-12-03) ran behind
  `| tail -3`: the one that failed after an hour left only Node's last line, and had to run another
  hour to show the GPU's watchdog (`DXGI_ERROR_DEVICE_HUNG`).
- What a cloud leg costs the trace is measured (`node tools/cost.js`) and said; where it is too
  much, the finest detail gives way first (CLAUDE.md §9).
- **Devices with each cloud leg (16 to 20), not at the end.** The views a leg touches are judged at
  the clouds' floor too (`--scale 0.22`) and at 1920×1080, and when the leg is handed over the
  author is asked for `?bench` on a laptop with integrated graphics from its preview: the weakest
  the piece is made for. Phones are best effort since 2026-11-30 (CLAUDE.md §1): their `?bench`
  is information, not a limit.
- After 15 and after 18, the review's method again: every view, and a reviewer who sees only the
  images.
- Taste stays the author's (CLAUDE.md §11), shown with a recommendation when its leg comes; where
  the answer can wait, the leg goes on with the recommendation. The sun's height and warmth (13:
  7° with a 5° sun's light, put to the author with the rows);
  how near the first tower, and how the bird gets up one (14: ~10 km and rising air, put to the
  author with four starts); the bird's size in the frame (15);
  whether shreds are missed in flight (16: no, 2026-11-26); minutes in fog (19); layers at other heights (20); a
  title while loading (22).

### Leg 18: the light on them

With the edge and the shapes in place. The reference (tools/light/) keeps the energy honest, but
its Monte Carlo is of smooth, even shapes, and real cloud is porous: its light spreads farther and
shades less at small scales.

- Lit faces nearly even: a bump shown by its neighbour's shadow and its rim, not by a highlight
  of its own.
- Deep folds luminous, never navy pits (`tower`, `close`); the shade smooth, warm where lit cloud
  faces it.
- Far towers with relief: lobes shading lobes past the sun map's fine level (known issues).
- The film once more (leg 13), now that what it grades has changed.

Judged by `giant`, `tower`, `close`, `away`, `down`. Heed: sky ×1.95 and a warm fill everywhere
were milky; facing over 15 m pumice, over 60 m dough; a floor on the diffusion brown shade.

### Leg 19: inside and under

Fog worth flying through, with a way out to see, and an overhang that reads as one.

- **The way in** (the author, 2026-11-25): the screen changes drastically as the camera goes into
  cloud, even at an edge or in a small cloud, where a step in should change little. Much of what
  changes is switched by the point at the camera, not by how much fog lies in front of it: the
  trace's own loop for the camera's cloud (every pixel's, once that point is inside; lit grey
  deeper than 30 m), the mist puffs and the shake (render/probe.js: at full strength from an
  extinction of 0.012/m there, a sixth of the medium's, so in the edge's first metres, its holes and
  wisps since leg 16; eased in over a third of a second), the history's fog. (The exposure follows the frame since leg 13, in cloud
  and out alike: no switch there.) Which of them the eye catches is not known yet:
  first a flight across an edge and one through a small cloud, frame by frame, with each turned off
  in turn. Then each follows the fog that is there (the light that gets through it), not whether
  the camera is in it. Since leg 16 both loops fray a cloud alike (the camera's own loop had frayed
  only until the ray first came out), but the seam between them stays (`entry`'s and `exit`'s fog
  hardly changed): it is this leg's.
- Near a surface it is leg 16's edge from inside.
- Deep in, fog shows its density only where its light varies (leg 9), and at 30 m of sight
  nothing has parallax. So the fog thins and thickens, and its light with it: brighter toward
  where the light comes from, as diffusion has it. Depth, speed, and the way out.
- `under`: metered (leg 13), then lit by the bright horizon under the overhang and the sunlit sea
  beyond its shadow.
- If minutes in fog still drag: a question for the author.

Judged by `inside`, `entry`, `exit`, `under`, `belly` and their strips, and new views whose strips
cross an edge and pass through a small cloud; in motion by the author.

### Leg 20: the air and the sky

Air that shows how far away things are, and a sky a photographer would know.

- **Shadows in the air**: the haze is even because it ignores every shadow (the review's "haze
  empties the middle of the frame"). Lit only where the sun reaches it (the sun map along the view
  ray, in a pass of its own: the trace's 16 textures are taken), it has shafts from behind towers
  and distance in layers.
- **The haze's amount**: towers keep their bases toward the sun (`seed3`, `high2`); a tower 20 km
  off has less contrast than the foreground (`giant`), and the start's first tower 10 km off
  hardly more haze than the near clouds (leg 14's reviewer: nothing says "far"); one 60–100 km off is a pale shape, not a
  lit piece with an outline (`away`).
- **The sky**: a deeper blue overhead, rose opposite the sun, high cloud whose streaks turn.
- **Towers through the layers**: in `climb` and on tall screens the 6.3 km layer lies in front of
  the first tower's crown as a smooth smear (leg 17 found it, known issues: sunlit rims); a tower
  that tall would pierce it and clear the air around it.
- **Layers at other heights**, if the author wants them.

Judged by `sun`, `far`, `high2`, `seed3`, `away`, `climb`.

### Leg 21: ice

An anvil is smooth, fibrous, thin at its rim, and glows where the sun comes through. Old cloud
high up is ice: no cauliflower, a long fringe drawn out along the wind, a thinner medium, an
outline soft at any distance. The shaders have its height and its liveliness; the world could thin
an anvil to its rim. Judged by `far` (`anvil` until 2026-11-27). Since the towers are heaps
(Done), none spreads under the ceiling: the giants round off there, and an anvil has to be grown
here first, as ice: a thin smooth sheet drawn out from a giant's head, wider than the tower. Not
lobes of the cumulus kind again: those were mushroom caps, discs and lenses (decisions), and a
wide top fails the towers' test (tests/world.test.js) unless it is told apart.

### Leg 22: loose ends, then the review again

- What is left of the artefacts: orphan puffs and knobs, sunlit turret tops afloat in shade.
- Loading: a wordless gradient for 3.5 s, far longer on a slow device. A title until the canvas
  comes? The clean screen is the author's.
- Devices: what the cloud legs' benchmarks left open on integrated graphics (the floor; phones best effort).
- The review again, as it was made: the list above, with what is left of each.

## Done

From 2026-11-20 the piece went through a review against the state of the art (Guerrilla's Nubis³,
Hillaire 2016 and 2020, Wrenninge's octaves) and the legs of work from it. The review found the
architecture right: a CPU world, distance-field clipmaps and procedural detail are Nubis³'s design,
generated rather than authored; don't rebuild it. What it found wrong: the light's inputs, a skin a
trace pixel wide, balls on lattices, and ten defects. Only outcomes are kept here, by leg, as the
decisions and known issues cite them; the full account is in git (`git show 6da676f:PLAN.md`).
Costs are the trace's GPU time by `tools/cost.js` at 960×540 on the NVIDIA laptop (FXC until leg
10, DXC since: the two compare with nothing of each other's).

- **Before the review** (2026-11): billows sized to their bubble (+52 MB, the trace +2–12%), taller
  fine domes, the 2026-11 look.
- **Leg 1** (11-20): the light march at the sample's own lod; the detail volume turned in 3D
  (`DETAIL_ROT`); the shadow volume's rays rise with the planet's curve; one sea bounce for the bird.
- **Leg 2** (11-20): the light's reference (`tools/light/`: a Monte Carlo of the medium beside the
  trace's light). It had flat tops at 5° 4–9× too bright and no light in shade; the light march and
  `sunScatter` rebuilt and fitted to it (37 views of 13 shapes within ~1.6× rms); AMB_K 1.4 → 1; the
  shade at 45% of the lit side, a tower's shadow lavender, not navy.
- **Leg 3** (11-20): a sample's light at the skin's light point (nearly independent of the trace's
  resolution); the approach's floor near a surface (shimmer at rest halved); each octave fading by
  the pixel's footprint (`pixC`). The trace +12–15%.
- **Leg 4** (11-21): `tools/world/levels.js`; the coarsest level grown from the same inputs as the
  others (it had held a third less cloud).
- **Leg 5** (11-21): the medium in constants.js, shared with the reference: half the density at the
  surface, all of it 40 m in (`profileDepth`).
- **Leg 6** (11-21): an overshooting head spreads as far as the stable air; a head evaporates down to
  its column's middle (tops over 4× their column 15 → 1); wake lumps blend into one trunk.
- **Leg 7** (11-22): the sun map (`render/sunmap.js`: texels along the sun's rays over 16 × 20 km,
  baked where it lies since the clouds hold still): sharp cast shadows, long shadows on the sea.
  14 MB.
- **Leg 8** (11-22): the shade fitted to the reference's (`reference.js --shade`): the lit map lights
  bellies and the bird from the sea below; the sky light by how open the sky is over the large
  shapes. The author: the shade's tints stay; `under`'s navy and the bird in shade are right.
- **Leg 9** (11-22 to 23): in cloud and the grain: the camera's own cloud frayed and marched first,
  without jitter; the grain measured (`?jit`); the TAAU clamped by the camera's parallax, its fog
  kept in a target of its own; views `skim`, `turn`, `entry`, `exit`.
- **Leg 10** (11-23): distance: the sun map's coarse level (65 × 82 km); the trace binds 16 sampled
  textures since (core WebGPU's limit); the L0 to L1 handover at 10–13 km; silver linings dropped
  (the author: not worth their cost); the tools compile the shaders with DXC as visitors' Chrome on
  Windows does (FXC had a cliff of registers in the trace; under DXC the trace −6 to −8%).
- **Leg 11** (11-24): mushrooms and knobs counted (stats.js) and cut by their causes (mushroom p50
  1.38 → 1.21, knobs 975 → 467); far popcorn cut (big bubbles boil in turrets the lobes' size).
- **Leg 12** (11-24): reach: a frame's GPU time is its span from first to last pass, held to the time
  between frames, frame times judged by their 75th percentile, the canvas never shrinking while
  frames come on time (`render/gputrust.js`, `resolution.js`); a Mali phone 57–59 fps at its
  clouds' floor; bake estimates scaled by the device (`bakescale.js`); an out-of-memory scope for
  what loads (~141 MB to start); the `top-speed` check.
- **After the legs** (11-24, from moments the author caught with P): high layers in the clouds' air;
  the grain at near edges was the trace's (no jitter left in the march but the levels' dither:
  grain past near clouds halved); blue spots on shaded flanks and a sunlit box from the sun map's
  soft shadow mended; the held climb (rising air takes over the bird's weight as it slows: it
  climbs on at 51 m/s; the camera looks on a slope 0.8 of the flight's); views 21 → 17.
- **Leg 13** (11-25): the photographer: tone, texture and motion measured (`tools/measure.js`; no
  limits yet: they come from rows the author approves); the sun 7° up, its light coloured as toward
  a sun 5° up (`SUN_LIGHT_MU`); the meter (`exposure.wgsl`: the brightest tenth of a bloom level
  brought toward a reference; it lowers bright frames too since 2026-12-01); the lens's veiling
  glare (`?veil`): the shade from navy to lavender-grey.
- **Leg 14** (11-26): within reach: the spawn draw moves the weather (`REST_O`, `SITE_O`) until a
  strong cell stands as the first tower 9–12.5 km ahead beside the sun, on every seed 1–20
  (`?weather` pins it; the views by pose keep theirs); the canvas fades in from the 10th frame; the
  start's heading by the screen's shape (`start-tablet`, `start-phone`); a living tower's air rises
  (`liftAt`, 30 m/s in the strongest): the `reach` flight climbs from 2.3 to 9.9 km.
- **Leg 15** (11-26): the camera 20° over the bird's back and 6° to its left, the bird in the middle,
  80% down the frame on every screen shape, whole through climbs and banks (`tests/camera.test.js`);
  the paper folded along each wing, each facet lit by the sky it faces.
- **Leg 16** (11-26): mist, not clay: the edge's fray (`fray`, `edgeReach`: holes in a near cloud's
  outer metres, 6 m on growing heads to 100 m on old flanks); `past` a torn outline where it was a
  flat card, `close` without its plaster. The trace +8–20%.
- **Leg 17** (11-26): sizes as in nature: great turrets carry the 640 m turrets on their caps, each
  octave clipped under a ceiling the next finer domes billow; first in two of three blind rounds.
  The trace +7–9%.
- **The world's towers** (11-26): crowns blend into their heads (knobs 409 → 309); the streaming
  bakes a heavy block over several frames; the tower presets try towers until one is in clear sight.
- **Towers as heaps of turrets** (11-27; judged on the eight towers nearest the start from two
  sides, none picked: `tools/survey.js`): a tall pulse is a heap (`heap`: a body narrowing in up to
  three stages to one side, turrets of 0.25–0.7 of the bubble over it, a head the size of its stage,
  leaning at most 0.25 m a metre, 0.6 in the most sheared air); the bake grows no lobes; top-heavy
  p50 1.20 → 0.93, leaning 0.55 → 0.28 m a metre, held by `tests/world.test.js` over seeds 1–20; the
  spawn draw asks for the first tower's rising air 6.5–11 km on; presets `tower`, `giant`, `under`,
  `far` (`anvil` retired). First in 13 of 14 views against the old world, blind. The trace −4 to +5%.
- **The prototype's step 4 in the piece** (2026-12-01): a cloud's light scaled for whole clouds and
  a meter that lowers bright frames (above, Next).

## Decisions: what failed, and why

What was tried and didn't work, why, and when. **A decision is evidence, not a rule**: when its
cause no longer holds (the code it was tried on has changed since), try again; that is what the
cause and the time are for. *Before the legs* means before 2026-11-20: the light and the medium then
were the ones legs 2–5 rebuilt, and the world the one legs 4 and 6 changed, so a verdict on light or
colour from then is the likeliest to have gone stale. The author's own words are taste: they hold
until the author says otherwise.

### The world

- **The prototype's tower in place of `heap`** (2026-11-29, two cuts in a day, both lost a blind
  round to HEAD on the survey's eight towers; reverted; the patch and its scripts:
  `screenshots/prototype/src/engine-step1/`). A tall pulse as a group of turrets, each a stack of
  squat billows with a head grown from the stack and large lobes, on the pulse's path. With the
  prototype's sizes (five to nine turrets a pulse, billows 0.3 to 1.1 km): 3.6 against 4.7, "a
  fence of narrow fingers", "a ball head on a neck", "smooth rock". With the engine's (one to four
  turrets, billows 0.36 to 0.62 of the bubble, heads 1 to 1.2): 3.0 against 4.0, "eggs, thumbs and
  pawns", "chess pieces on a board", "too thin". Why, as far as two rounds show: the prototype was
  judged a head 250 px high at 10 m a pixel, the piece shows towers 13 to 46 km off, ten times
  coarser, and there HEAD's broad bodies, heads on their full width and turrets on shoulders read
  as a heap while stacks read as columns; the shaders grow lobes only on large bubbles, so small
  billows stay smooth; and HEAD's builder has sessions of tuning at that distance behind it, the
  cuts an afternoon. What both rounds liked in the cuts is what they miss in HEAD: larger billows
  that merge, sky in clefts, towers unlike each other. Only far views were reviewed. Taken again
  as the port's d (2026-12-15, below), at the world's breadth: won.
- **The prototype's group as it is, one a cell** (2026-12-15, the port's d; its variants in
  `screenshots/session-tools/d/`): `mass.mjs`'s groups as `swap.mjs --groups` built them, which won
  the mass test where only the target tower was one, made every cell's tower a thin beaded spire
  in the engine (pawns, chess pieces, a pencil): first in none of 8 scenes against heap, last in 5.
  Why: a world tower is as broad as the bench's whole cloud of groups (heap's 6.9 km wide at mid
  height, a group 5.1, at its top 4.2 against 1.8), and the far level's 2 km cells eroded its
  billows (towers 0.72 of their height there). Broader turrets alone (vC) won near, lost far
  (columns, thumbs); a group's turrets stepped down from its lead and a strong cell's several groups
  (vG) tied heap (7 to 6), heap credited with whole-tower proportions: the build kept adds heap's
  breadth below (prototype/README.md, step 5c). On the way: the far level's billows grown to half a
  cell made its blocks gather up to 16,000 bubbles, past what the stream keeps (then 4,096, now
  8,192), silently; a spawn draw on towers without lobes and rim, twice as fast, picked other starts.
- **Heads, a heaped body, crowns** (2026-12-20, the port's d, its second session; the variants
  and `d2.patch` in `screenshots/session-tools/d2/`): each review's fix built in turn and reviewed
  blind against d. Heads as each turret's widest, roundest billow: balls set on towers far off
  (snowmen, pawns), first in 1 and 5 of 13 against d's 7. A heaped body of lower turrets round each
  group, out to half its height: a tie (far off 5 to 9% of the pixels differ). Crowns of four to
  six smaller lobes on the heads with that body: 9 to 4 over d in an early round, then 10 to 10 in
  the full one of 21, at 48% more bubbles a tower and 15% more of the first frame's world work.
  Why: what gives the towers away first, in every variant, is the skin and the light (billows of
  one size, rock far off, edges equally crisp), which bubbles a few hundred metres either way don't
  change. The build stays d's until the skin and the light (the port's e) show what it lacks.

- **A smooth "sand dune" sea** (before the legs, the author): billow strength tied to restlessness
  (≈ 0 over most of the sea) and ridged noise (`1 − |n|`): smooth hills, sharp crests. The sea
  always overturns since: strength ~1 everywhere, `|n|`.
- **The air's levers on towers** (before the legs): an inversion too strong in moderately restless
  air left towers only at I ≈ 1, too weak "foam walls" of medium heaps; an equilibrium level by
  I^1.5 kept almost every tower mid-level (I^0.5 with `deep` lets giants reach the ceiling); weaker
  subsidence (SUB_R 2.0) made walls of medium towers.
- **A continuous buoyancy at the equilibrium level** (leg 6, against flat tops): 15 → 13–14% however
  shaped (no head near `el` was flat), and big pulses overshot into 4 km heads, or with less energy
  10% fewer towers over 6 km. **Ice tied to the column's life**: no change (the wide tops sit under
  8 km).
- **Rounder heads** (before the legs): the sea's heaps grew taller and steeper, into the slope
  limit's boxes; crowns rooted into their head became narrow columns (battlements); pressed very
  round, a head under the ceiling turned a pill with sky beneath it.
- **Heaps at the slope limit** (before the legs): 2D domes steeper than the volumes' slope limit came
  out cones; a heap grown on another came down past its parent (h/r up to 2), and 40% of heaps met
  the limit, cut into flat faces (a box in `side`). Rounding the narrow valleys' floor, or a limiter
  over 16 directions, changed nothing.
- **Shards and floating heads** (before the legs): small bubbles in 512 m cells became polyhedral
  fragments; dropping small pieces one by one left heads floating without their wakes.
- **The start's clearance as a radius** (2·P·1.7 + 2.5 km, before the legs) emptied 10–20 km. A huge
  tower right ahead of the start blocks the sunset and is dull, backlit.
- **The spawn draw by the restless air alone** (until leg 14): the cells' sites stay where the seed
  put them, so a draw only switches the few near the start on or off. Of 300 draws one had a strong
  cell 6–15 km ahead with the air toward the sun calm (the two lie side by side in a field ~40 km
  across). Since then the cells' grids move with the air, and the draw puts a strong cell where the
  first tower should stand.
- **The first tower's flank 5–9 km ahead** (leg 14, this plan's numbers): a tower over 8.5 km is
  6–13 km across, so at 5.6 km its backlit flank was a wall over 60–70% of the frame, its top far
  out of it; from ~10 km it reads as a column, the sea open to the sun beside it (four starts, the
  author's to choose). An outline under 40° across: no such tower within 15 km is (the head
  spreads). The CPU preview (tools/world/preview.js) shows a tower's shade far darker than the
  trace: judge a start by a capture (`--query "weather=..."`).
- **The bubble budget** (before the legs): the bake loops over every gathered bubble per texel; 14×
  the bubbles would swamp it (stats.js prints the load).
- **Against mushrooms** (leg 11): a tower's column drawn out by the shear (every piece lengthened
  downwind by the shear × its height × its age): old heads drawn into caps 12× their column's
  section. The column's lumps alone, while the cell lives, at most 0.6 of a lump: mushrooms over 2×
  14 → 11, but it filled in under heads (overhangs within 100 km 27 → 20) and big lumps turned
  sausages (shear tilts a lump; its horizontal slices keep their width). A head tied to its
  column's 75th percentile of evaporation, not the median: the same. The small crowns kept in their
  head on every pulse: the sea's heaps in a 30 km box 2258 → 1601 (on towers only since).
- **A strong pulse as a crowd of thermals** (2026-11-26, against the drum under one ball of a
  head): a tall pulse over 1.1–1.8 km rising as 5–9 thermals of a quarter to a half its size, those
  in its middle mixing and dragging as the whole crowd would (so they rose as far as the one
  bubble had, the rim ones lower), no crowns or shed bubbles in a crowd. It needed the unstable air
  reaching higher (`el` to the ceiling less 900 m, not 1500, `deep` from 0.8): the turrets' heads
  are half the ball's size, and the tops came out 1.5 km lower (over 11 km within 150 km 26 → 6).
  In side views (tools/world/catalog.js) clusters of turrets of many heights; on the GPU, to two
  reviewers who saw only the images, organ pipes, pawns, snowmen, mushroom heads on thin stems and
  a shelf jutting from the first tower. The old world won 10 of 11 views and the catalog; the
  denser crowd (9 thermals, packed, the wake spread wider) came second. With it, each also making
  its own artefact: rising bubbles keeping the wind from below (upright pillars, not leaning
  masses), a tower's cloud moving with its cell (no worms of sheared column, but pillars), the wake
  torn by shear (fewer worms and arches), a crowd's thermals pushed less by the heads they pass (no
  fingers splaying out like a hand). Its cost: the far level's first bake 100 → 280 ms (a block
  over the 4096 bubbles of the arena) until each thermal's wake was one lump a step and bubbles
  buried in the others were dropped (160 ms). Each change swung the spawn draw to another weather
  (the first tower's outline is knife-edge: seed 18's held by 4 m).
- **Wake that keeps its roundness as it spreads** (2026-11-26, against flat discs at towers'
  bases; mushrooms over 2× 6 → 2): to a reviewer who saw only the images, flanks fluted in
  vertical streaks of stacked beads, and two towers straight-sided drums.

- **The first heaps: balls on a thin core** (2026-11-27): turrets of 0.3–0.6 of the column
  standing almost whole out of a core 0.6 of it, in rings a turret's height apart, then wound up
  it in a spiral. Against the old world it won 13 of 14 views; ranked later among four it came
  last: "whole spheres with pimples", balloons with black gaps between them, heads on necks,
  boulders over haze. Rings were collars with bare trunk between; the spiral, at four to six a
  turn, a string of beads; turrets that evaporated sooner than the trunk left a snowman (a head
  with its turrets on a bare neck): everything in a heap now goes no sooner than what stands on
  it. Two to four lesser turrets on each great one were pimples (a crown again): that size is the
  shader's lobes, by each bubble's `bs`.
- **One continuous body under shallow caps** (2026-11-27, after the first reviewer asked for
  "shallow caps on a common body"): a body 0.72–0.85 of the column, turrets sunk 0.15–0.75 of
  their radius into it and blended by 0.3 of their size. The session judged it the best yet; the
  next reviewer, blind, put the balls before it 7 views to 2 ("a dome, a drum, a pill, a corn cob
  in one-size popcorn": the turrets had merged into the envelope) and it came third of four. What
  won: a slim body (0.62), turrets of many sizes standing 0.6–0.9 out of it but packed, meeting in
  creases (a fillet of 0.12 of their size).
- **A session's eye for its own towers** (2026-11-27): twice the version the session thought best
  lost a blind ranking, and side views on the CPU misled it again (a lumpy potato there was the
  winner on the GPU, with the shader's lobes on it). Variants on the same poses, ranked by someone
  who sees only letters, decided every step after that.
- **The bake's largest lobes on turrets** (2026-11-27): horizontal shelves, "meringue lenses" and
  "bracket-fungus ledges" on near flanks (clipped to a flat ceiling, squashed 1.2×); without them
  the same flank is round cauliflower. Removed (Done).
- **A tower sheared as far as the wind takes it** (the old world, and the first heaps): the bubble
  drifts as it rises and every piece again as it ages, so a head stood kilometres off its foot: "a
  boulder hovering on haze", undercut bellies, the worst shapes of every review. Capped (`LEAN`).
  Capped at 0.3 everywhere, no seed had anything to fly under; hence more in the most sheared air.
- **A cell's pulses spread over the cell** (2026-11-27: within P, not 0.6 P, the strong ones no
  nearer the middle): towers as massifs, no better in the views than the stages of one column,
  and it moves every heap on the sea, which the views by pose stand on. Dropped: the sea is the
  old one to the bit.
- **A head's turrets clipped to its top** (2026-11-27): the great ones were cut flat at one
  height: a lid, with a beak where one hung over the edge. **The head raised to the pulse's top
  without the trunk** left a bare neck (top-heavy to 2.3 on some seeds: the test caught it).
  **The wake's lumps half as far off the path as they were shed**: small turrets where the body
  had drawn back stood beside it, stray dark balls; a quarter now, and no turret's centre outside
  the body. **A stage narrower than its turrets need**: a bare finger on a shoulder.
- **Reference photographs** (2026-11-27): the author's earlier ruling against them is replaced
  by the author's own twenty (below, "The author's reference photographs"): a reviewer judges
  against those. (Before the author picked them, three reviews had eight public photographs of
  towering cumulus a session had chosen beside the renders.)
- **A cascade of domes and towers as massifs** (2026-11-27, a rebuild; scratch only, not kept):
  the sphere lattices replaced by fields of packed domes, each octave a third of the one before
  and growing on its caps (2.7 km baked, 853, 366 and 160 m, then the detail volume), and a tall
  pulse built as columns of different heights shoulder to shoulder, some on their way out, with
  no ball turrets. The session judged it better at every step (it looked at 1280×720); two
  reviewers, blind, put the build before it first in 11 views of 17 and then, after the faults
  the first had named were mended, in 14: the columns "thumbs, eggs, pawns and pillars in a
  row", "a snowman", the domes "a quilt", "a brain", "bubble wrap", "smooth veined dough", the
  sea "cobblestones" and "dunes"; the old build "knobbly", its bumps "with real relief and two
  or three sizes". What both credited it with, large lobes that read as a heap against the
  light and better far towers, was tried on the old build next (the largest lobes, below). Its
  trace cost 27–35% less (`start`,
  `skim`, `away`; one lookup of the shape volume, no clipped unions), its first bakes 70–190%
  more. Its lessons: balls standing out of a body read as knobbly, columns as thumbs; a dome
  field unbent is a quilt, bent far it is whipped cream; a fine level the trace's pixel cannot
  show from 20 km is no level.
- **Ragged, three ways** (2026-11-27, with that rebuild): old cloud eaten by noise drawn out
  level, as sheared: "horizontal ribs", "sandstone terraces"; by slow noise alone, with its
  outline drawn soft over up to 350 m: no reviewer saw anything ragged; thermals out of a
  column's flank: "floating balls". What the reviewers ask for (hooks and scraps beside a
  tower, fibrous tongues, flanks that dissolve under crisp tops) is thin cloud, which a surface
  moved by noise does not make: it wants a second, thin medium around old cloud (open).
- **A tower's largest lobes** (2026-11-27; built, verified, and dropped by the author's ruling,
  uncommitted: "It didn't improve much"): the lobes' bent spheres looked up twice as large
  (2560 m cells) as a field of mounds that moved a tower's surface out by up to half the billow
  size of the biggest bubble near (1.2 km at most): the size every reviewer had found missing
  between a tower and its bumps. Baked into the two near levels; grown in the far level's lookup,
  whose 2 km cells cannot hold them (the towers in the author's view `mound` stand 50 to 70 km
  off, eggs there). With it the billows damped in the folds between lobes, and rounder tops
  under the ceiling (a head pressed to a fifth had been "a brick with a flat top"). Three
  reviewers, each against the build before: 10 views of 17 to 1 ("towers have heads and
  shoulders"), then, with what that one faulted mended, 5 to 7 (the lobes bare: "a smooth dough
  egg"), then 7 to 0 with 10 ties: "marginal to moderate", "bare doughy domes" on some lobes,
  "neither build answers either complaint". The trace +10–16%, the first bakes +14–50%. Why it
  could not do more: **a surface moved out by a distance loses whatever is smaller than that
  distance** (the turrets on a lobe were rounded off; the bake had to hand a lobe its bubble's
  billow size for the shader to grow new ones, fewer and softer), and relief on a parent shape
  is still one hull: no turret stands apart, no cleft reaches down. On the way: on the sea's
  heaps the lobes made smooth dunes with a cornice (so does a plain 300 m moved out); a steep
  rim on the lobes' field (the square root of the depth in a sphere) folded the moved surface:
  "a cornice", "crisp-edged plates", "a mushroom cap on melted wax"; moved in by a third where
  the field is empty: "dents and craters"; as a warp of space instead (the bubbles looked up
  up to 450 m aside, so that every turret rides along whole): the old towers, a little bent,
  and stronger, space folds.
- **A session's eye for its own towers, again** (2026-11-27): see the rebuild above. The first
  blind verdict belongs before the work, not after it; and one reviewer is not a measurement
  (two reviewers read the same old view as "a flat wall with plates" and as "larger lobes
  carrying small billows").
- **The hard surface, as far as rules take it** (2026-11-27): legs 15 to 17, the heaps and the
  lobes above are one approach, a rule for each fault the author names, on smooth primitives
  under noise. Each moved the fault on (a mushroom, a drum, an egg) and none came near the
  photographs. The author's ruling: change the representation (Next).

### The billows and the edge

- **The prototype's skin in the engine** (the port's c.1 and c.2, 2026-12-07; prototype/README.md,
  step 5c): its two passes of large billows baked, its packed domes at render time (three sizes from
  440 m, 0.85 of their cell high, drawn in by their mean). Lost a blind review 19 of 20 scenes to the
  engine before it (real 3.3 against 5.5): domes of one size everywhere, nothing nested, each lit
  alike with a crisp terminator. In the bench the same domes passed in path traced light; its
  surface renderer, a crisp body in an approximate light as the engine's, had them 0.45 high where
  the tracer's 0.85 was ported (the outline isn't it: step 1). On the way: looked up on the surface (as the bench) a dome is a cap on a fluted
  upright wall; from 4 to 2 pixels they were grain in flight; read at full detail they doubled the
  trace; the sky light's openness tap and the sun map can't read them (another slice of the domes
  out there; a level's dome shadows kept in a slab). c.3 (the surface renderer's skin, 0.45 high,
  five sizes) lost too, narrowly (12 to 8, real 4.40 against 4.95): towers far off smooth lobes, a
  quilted near sea. On its way: every size in the light's march gave each dome its own terminator
  again and cost the trace 13 to 32% (the bench's march sees two sizes); fading the domes from 6 to 3
  pixels, grain in flight 1.4 times c.2's; the fine billows in three fetches of one channel, where
  two channels give two in one; the sun map's lod floor stopped keeping the domes out once a size was
  kept to 2 pixels. c.4 (2026-12-15) lost worse (16 to 4, real 3.70 against 5.10) and was reverted
  (e5979ba): the sizes faded out of the shape kept in the light, read at the footprint's mip level
  (faces toward the sun brighter, creases dimmer), read as a cellular crust, bread or cracked mud,
  not as billows, and cost the trace 4 to 7% in code alone (in `cloudSkin`, a branch every caller
  carried, 13 to 22%); the bench's deck (no domes on the sea) gave snow drifts, no 440 m domes on
  the sea popcorn of the smaller on smooth masses, half of them bared the large billows' ridges.
  The sea's heaps cover 70 to 86% of it near the start: no line between sea and heaps to keep domes
  to.
- **Billows of spheres** (before the legs, the author: "a 3D render of foam and clay"): four sphere
  lattices made every bulge a ball with its own highlight; detail only on the 640 m lobes' caps left
  the near sea smooth dough. Near the camera (80 and 40 m) a sphere clipped to its shell is a flat
  disc glowing evenly (bokeh).
- **Billows without a lattice** (leg 6): spheres of power-law sizes, sparse and clustered: the near
  sea smooth swells with lone small balls; milder, compact puffs floating over heaps; the far grape
  texture unchanged.
- **Fewer billows on a tower's biggest bubbles** (leg 11, against far popcorn): the turrets cut to a
  third or a fifth on bubbles whose billows are over ~1 km (the lobes too over ~2 km, or by the
  liveliness): far towers calmer, near ones pillows. The turrets only on the lobes' crowns: hardly a
  change (clipped to their shell, the lobes are plateaus). The turrets and lobes fading at twice the
  pixels a cell on towers: far towers cotton.
- **Turrets the lobes' own size on a tower's big bubbles** (leg 11, still in the code; the review of
  2026-11-25): it took the carpet of 640 m beads away and left the lobes' lattice twice over:
  florets of one size with one size of bump on them (`giant`, `?dbg=1`), beads still to both
  reviewers. Leg 17 kept it and put the 640 m turrets on its caps alone.
- **The sizes within a level, and between them** (leg 17, `?dbg=1` and three blind reviews; the
  first reviewer ranked the old picture over every one of these, mostly for its large structure):
  - *A swell in place of the clip* (a sphere bulging h past the surface swells h·S / (S + h), S
    the shell): no plateaus, but every bulge lower and rounder: the sea dough, the towers pillows.
    With a scalar distance to the spheres a plateau can only become a flatter dome: where a big
    sphere's centre lies against the surface is not known.
  - *Clusters in the noise* (each lattice cell a sphere with four smaller ones on its surface,
    power-law radii; smaller ones for rounder caps): dough or plaster with dark pits. Where the clip
    or the swell lowers a parent, its children are hidden or float.
  - *The 640 and 320 m octaves on every tower*, with or without a weight by how far the lobes
    raised the surface: a carpet of small beads, the great turrets gone (gravel lit, plaster in
    shade).
  - *A ceiling billowed ±37%*: the flagstones gone, the lobes with them (gravel). ±20% kept.
  - *More relief at the largest scale* (the baked lobes' shell 500 → 900 m; a level of 5120 m
    turrets on massive heads in the bake, 1.4 km): the heads smoother, pillows; the drum stays.
  - *The cascade by liveliness*: the first tower is lively all over (young, in its prime): nothing
    to vary it by there.
- **Billows of one size on every bubble** (before the legs, the author: "puffs all one size"): a 400 m
  crown carried lobes as big as a 4 km head's. Without the 640 m turrets a surface reads as smooth
  dough; a billow scale for heaps by their height took their turrets: dough again.
- **Shells and density** (before the legs): bulges far flatter than wide (shell ≈ 1/6 of the radius)
  read as swells, 1/3–1/2 as cauliflower; a sparse field leaves bare pits, dense everywhere sponge;
  dense large and looser small, the small lower and fading with distance: cauliflower.
- **Paraboloid domes** (before the legs): gentle hills, no outline against the dome behind.
- **Taller 320 and 160 m domes** (×2, before the legs): bubble wrap on towers a few km off; without
  `dome`'s fade, lit balls floating over the sea.
- **The finest domes clustered on the turrets' caps near the camera** (before the legs): the near sea
  doughy; unclustered past ~1.5–5 km, a carpet (frogspawn).
- **Fewer billows under bellies and overhangs** (by the large shapes' slope, before the legs): flat
  shelves where the slope steps between the volume's layers, big lobes smooth boulders.
- **The largest lobes in cloudSDF** (2560 m cells, before the legs): their 500 m in the skip bound
  cost the trace 40–80% near towers; on the sea they raised towers before the camera, on fragments
  balls floating in the sky.
- **Erosion as form** (before the legs): 30 m eaten into the edge read as out of focus, because the
  light never sees it. Form belongs in the distance field, where the light march and the sky's taps
  see it.
- **Soft rims** (before the legs, σ 0.035/m, a 30–80 m ramp): near clouds out of focus, at full
  resolution too. An outline of 2 pixels instead of 1.25 hardly calms the shimmer and gives the
  softness back.
- **A thinner edge** (leg 5): 30% of the density at the surface, full 60 m in: near rims glowed, but
  side-lit heaps turned soft pillows and `close`'s domes washed out; 65% over 30 m kept the domes and
  hardly lit the rims. The edge's thinness and the domes' crispness are one lever, the author's
  (CLOUD_EDGE0, CLOUD_EDGE_W).
- **The edge's fray with steps of 2 m + 0.004 t through it** (2026-11-25, before leg 16): the
  trace +30–77% (`gap` most: a ray grazing a near cloud runs long in its edge). Without fine steps
  the grain at near edges as before or worse (`gap` 1.16 → 1.41%); a nearer limit (0.6–1.2 km)
  saves nothing where near clouds fill the frame. (Leg 16 kept steps of 4 m + 0.008 t.)
- **The fray as holes alone** (leg 16, as tried before it, its mean taken from afar): every edge
  thinner on average, so the medium was no longer the one `constants.js` and the light's reference
  have (CLOUD_EDGE0, the author's lever), and rays lit more samples before little got through: the
  trace 4–16% more than holes and denser wisps around the medium's own density. Softer in `gap`
  (its near veil thinned and showed the shaded cloud behind), otherwise the same look.
- **The sky's light reading the fray** (leg 16): two taps toward the open sky, the fray's deviation
  from its mean between the point and the sky dimming or brightening the sky's light. Through the
  fray as the density has it: white veins in shade, as snow (the Worley noise's network of holes).
  Through its coarse octave alone, linearly: soft masses of light and dark on `skim`'s shaded flank
  at 4× (camouflage blotches at 8×), but dirty dark pock-marks on shaded tops seen from above
  (`seed3`); brightening only, next to no change. Physically the sky's light is diffuse and spreads
  over the transport mean free path (~100 m): shade near the camera stays smooth, its unevenness the
  shapes' and the light's (leg 18).
- **Cheaper fray** (leg 16): the reach looked up once per cloud entered, not per sample: no saving;
  no fine steps once under a tenth of the light gets through: 1–2%. Of the fray's cost the fine
  steps are 7–11% of the trace, the noise's lookups 2–6%; the rest is the light marches of samples
  the holes let the view reach.
- **The start lower over the billows** (leg 16, for speed tangible from the first second): at
  550 m over the sea's top (750 before) the near billows streamed past twice as fast (`start`'s
  motion 10.7 → 21.9%) and the sun and the tower's base stayed in frame (at 450 m the billows hid
  the horizon). But the bird started 196 m over the billows' highest bound, where the floor's lift
  begins at 180 m: a held dive from the start levelled out at once (the steering check: S pitched
  −0.7°; at 650 m −13°, the check wants −15°). And `reach`'s pilot met the rising air's weak edge
  900 m sooner and circled there: 7.8 km up at 6 minutes, 9.9 km before. 750 m kept: a start
  lower needs the floor to let a dive through first (`flight.js`: the floor lifts from 180 m over
  that bound), and the author wants none (2026-11-26).

### The light

- **The light balance** (before leg 2's light): sky ×1.95 and a warm sea fill everywhere made shade
  nearly as bright as lit faces (milky, flat); at 5° the sky gives a lit face's light /20–40. Light
  not scaled by how squarely the sun enters lit grazed tops as brightly as faces. The sea's warm
  bounce at full weight on downward facets: brown blotches.
- **The light taken through the skin** (until the port's e.1, 2026-12-20): the light march's depth
  and facing for every order and the diffusion read the domes, so each dome and lobe got its own
  terminator and dark crescent and the diffusion drew black lines where lobes met (plaster, contour
  rings on `giant`'s lit tower). Now only single scattering sees the domes. Tried with it and dropped:
  the diffusion 1.6 and 2.2 times the octaves (lit faces burnt to cream, the towers' shade hardly
  lighter, most of it other clouds' shadow); the sky's facing tap 4 times farther up and a wrapped
  facing (milky, the relief gone); the large shapes' path not moved through the point (the diffusion
  switched where a dome rose out of them or sank in: flat patches with hard edges on the sea's heaps,
  leg 2's decals); the taller domes on the sea (foam) and drawn to 2.5 pixels (grain in flight 1.3 to
  1.6 times, two to three times d's with the sea's). Not the light: the dark rings round the sea's
  domes seen at a grazing angle stayed with the domes' shadows, the bulges' faces, the sky's tap and
  its shade between domes each turned off (the packed domes' V-shaped creases).
- **The light's own terms per dome** (the port's e.2, 2026-12-21): with the octaves' shadow of other
  clouds still taken through the skin, every dome beside a point shaded it: dark veins round every
  billow on a sunlit tower. All of the sun's light goes through the large shapes now, and the domes
  light themselves (`gLumps`). Tried and dropped: the sun's light halved with the sky's raised 1.2 to
  1.5 times (nearest the path tracer's numbers in the shade, but no gold: `side`'s shade powder blue,
  `down`'s lit lobes pink); the edge's leak, the powder, the bulges' faces near the camera, the sky's
  facing and its shade between domes taken by the large shapes, a softer profile, rounder creases in
  the dome tile (each little; the veins stayed through all); the domes' own light from the two
  largest sizes (balls with dark creases) or twice as strong (crumpled paper); every size of dome on
  every face (a twin to the reviewer; grain near the camera 1.5 to 3.7 times).
- **The shade's own form** (the port's e.3, 2026-12-21): by the path tracer's numbers at `tower` the
  shade had twice its texture and was bluer, and taking the domes' own light off the sky's part, the
  sky's part unsaturated (the tracer's colour on the sea) and the sunlit sea's bounce doubled each came
  nearer them; reviewed blind against e.2, they lost all 21 scenes. The shade's light, varying billow by
  billow, is what reads as cumulus in shade (smoothed: pillows, dough), and the shade greyed by
  saturation goes tan or khaki where the sun's warm diffusion meets it. The tracer's own shapes differ
  (no builder's billows), so its texture is no target for the engine's. Also dropped: the diffusion
  through clouds past the march by 1/(1 + kτ), a fill for cast shadows (any k from 0.008 to 0.03 took
  the sea's shadows away, a golden mud; the tracer's hold almost no sun); the domes' own light
  directional, by a read toward the sun along the surface (little); the diffusion's fall 0.02 (little).
- **The scale of a surface's facing** (before leg 2's light; its rebuild kept the principle): over
  15 m every small crease went dark (pumice); the diffusion by the facing over 60 m darkened every
  crease (dough) and lit a tower's far side orange; a diffusion floor of 0.35 on faces turned from
  the sun made shade brown.
- **The light march's jitter** (before the legs): each step at a random point per pixel flipped in
  and out of a bulge beside the path: the screen-door. Averaging each step's occupancy instead
  darkened the sea's lit tops (the air above counted).
- **One channel for all the cloud toward the sun** (before the legs, the shadow volume): e^−τ through
  a point's own cloud blacks out the inside of clouds, where light diffuses through one body
  (~1/(1+0.11τ)): its own cloud and the others are two channels since. The own channel in 768 ×
  360 m texels banded shaded faces; march steps hundreds of metres long hit or missed other clouds
  by the jitter.
- **Other clouds' shadow on the diffusion as e^−τ** (leg 2): every heap's shadow a hard blot of
  paint. Light diffusing under a surface fills a small shadow.
- **An all-or-nothing choice in the diffusion** (leg 2: the step the path leaves its cloud in, own
  cloud or other): flat blots with hard edges across heap tops ("decals"); a constant slant for light
  from far off: milky, the relief gone.
- **Column data per light-march step** (leg 2): the trace +10–13%, the change hard to see.
- **The light from the finer level across a handover** (leg 4): the grain at 7–10 km as strong or
  stronger (the light point lies on the coarser level's surface, inside or outside the finer one).
  In parts (leg 10, the level switched hard at 7 against 13 km): the openness, the light march's long
  steps or its first six steps from L0 changed the difference by 0–15%. What changes is the
  surface, L1's billows.
- **The sun map, first tries** (leg 7): the optical depth interpolated between texels put a shadow's
  edge a tenth of the way to the deep texel, a staircase (store the light that gets through); the
  cloud's edge blurred over 64 m: at 5°, shadows as if from clouds 30 m taller; the lookup snapped
  to a texel: blocks near the camera; a step's share inside from a distance and its slope took a
  bound for a distance on steep slopes (cap the slope at 1).
- **The sun map's coarse level, first tries** (leg 10, against the fine level over 82 × 65 km): four
  320 m steps a texel, as the fine level: a ray 30 m over a billow counted a fifth of a step inside
  (τ ~4.5), lit faces mottled (80 m steps since). The clouds within ~1.4 km from it too: its texels
  sit inside a tower's body, so a side lit at a grazing angle took that body for its own cloud and
  lost its shadow. Four taps a lookup: the trace +8–11%, the same to the eye. Against its window's
  differences after a move, none changed them: the march's first 4 km in 80 m steps, its rays not
  bent with the planet, L2 alone.
- **The sun map's light as a root for every lookup** (2026-11-24, the box on a cloud in shadow): the
  square root left the box fainter, its straight edges still there. The cube root took it away but
  shrank every sunlit patch (`side` 22% of its pixels, `down` 25%): the far clouds' shadow takes the
  light as e^−τ, and between texels the root darkens it. The cube root near and the light far from
  one channel: wrong where a texel holds thin cloud. Readings that didn't hold: the texels inside the
  neighbouring cloud (it stands 500 m off), the lookup a texel farther toward the sun.
- **A march of every cloud toward the sun as the map's judge** (2026-11-24: no map, 8–40 m steps to
  30 km): 10–11 levels from the picture in `close` whatever the map held: the model's seam at 1.4 km
  (known issues), not the map. It judges the near lookups only with the far part as the build has it.
- **Fold occlusion** (before leg 2's light): a tap up and back toward the camera; a 0.2 floor turned
  shade into gravel; a tap straight up can't tell a fold from a wall.
- **The openness of the sky, first tries** (leg 8): a normal from the tap up and the light march's
  facing (a one-sided difference over 58 m, pointing into one wall at a crease: every crease read
  closed); the large scales judged against the billowed surface (every billow flank a crease, the
  sea ~0.55); the scales tied to the pixel (a whole tower in one tap, its flank and the sea under an
  anvil black); the point's distance as the taps' mean (the field kinks at a crease: creases read
  open); a floor of 0.2 (an enclosed spot at 0.12 of the sky, as if its walls sent none). Taken once
  a cloud instead of a sample: the trace +15–22% against +8–12% under FXC (lanes enter clouds at
  different steps, so a warp runs it whenever any lane needs it).
- **A fringe outside the surface for silver linings** (before the legs, thin cloud 40 m out, lit
  forward): rays toward the sun skim the sea's tops through it for kilometres (glowing veils; capped
  per ray, sheets like film).
- **The in-cloud mist's variations near every cloud** (within 900 m of the camera, before the legs):
  near surfaces fogged.

### In cloud

- **Handing the skim of a top to the main loop** (leg 9, step 7): stair-stepped blocks where the ray
  met the top again as a surface seen from outside, fainter with the fog lit like it. Kept in the own
  loop until 20 m clear: `edge`'s near billows a smooth veil, their domes gone; 4 m: a straight seam
  between frayed fog and crisp surface. Not the cause (none changed anything): the own loop's step
  cap, a softer threshold for the shreds, the camera's cloud ramping in over 8 m, finer steps in its
  holes.
- **The stale fog in the history, given way otherwise** (leg 9, step 8): toward each frame's
  jittered sample by how stale it is (×6): the rim gone, the grain while the fog clears doubled (×3:
  +60%); toward the neighbourhood's mean with no threshold: `edge`'s world soft; half mean and half
  sample: a faint rim for a few frames.
- **The lattice in the camera's fog, cheaper** (leg 9, step 8): fine steps everywhere in it, the
  trace in cloud +16 to +33%; within 60 m alone or while the fog in front is thin, about as much;
  growing faster with the distance, or uncapped along the surface: the lines back, faint. The
  erosion's mean at 4 points along a long step: the lines stayed.
- **Grain measured at the still alone** (leg 9, step 3): 12 frames of history is young (1–8% of every
  view, 0.13–0.58% after 2 s), and the bird flies straight: it read the start and missed turns and
  dives. **By frames a step apart in flight**: it mixes the grain with all that moves. The grain is
  the flight against itself rendered with other jitter, over the motion strip.
- **Shreds and holes deep in the fog** (leg 9): 15–28 m under a flat top the fog looks the same with
  them or without: in fog lit evenly density doesn't show, and at a 5° sun the light there is all
  diffusion. They show only near the surface, with the outside behind them.
- **A larger step budget for rays that start in cloud** (leg 9, up to 120 steps more): identical; the
  dark fringes on far silhouettes through the fog were the history's depth.
- **The camera's own cloud in the main loop** (leg 9: a flag per ray, its fine steps, the fray, the
  tints): the trace +18–22% in views never in cloud, +16–17% of it the flag's state and branches in
  the hottest loop (under FXC); in a loop of its own, −4 to +2%. **The exit cut for every cloud**
  (each step's part past a surface taken back): +3%, rims moved by a level or two; kept in the
  camera's own cloud alone.

### Colour, haze and tone

- **The shade's colour and the film's saturation** (before leg 2's light, and leg 2): saturation in
  the final pass turned the golden haze toward the sun into an orange dust band; shade ×1.45 blue
  at ×1.3 saturation was navy at a fifth of the lit side; lifted further (×1.28, AMB_K 1.55)
  periwinkle, and lit towers lost their folds. Leg 2: CLOUD_SAT 1 made lit faces tan; the sky
  light's tints off, the shade neutral grey, on the way to brown.
- **Aerial perspective per channel** (before the legs): toward the sun all sank into blue, though
  that sky is golden because its blue was lost on the long path.
- **The haze in the sun's path and the sky** (leg 2, aerosol in the atmosphere's tables): the sun
  ×0.27 at the sea's height, a white veil over half the frame toward the sun, milky even at ×2–2.5
  exposure.
- **Exposure and the tone curve** (before the legs): exposure 17 (16.5 too), or ACES alone, washed
  the glow toward the sun into a milky veil; a curve per channel from the mid-tones up made sunlit
  orange tan, sandstone.
- **Metering by the frame's log-mean** (leg 13, the fog's rule until then, everywhere): to lift
  `side` enough it lifted the views toward the sun ×1.4, and with a cap from the highlights the
  mean did nothing the cap didn't. The brightest tenth alone fits what each view wants.
- **The warmth at 7° by a white balance** (leg 13, the final pass ×(1.08, 1, 0.92) or so): hard to
  tell from the sunlight's own colour put back, and it warms the deep blue overhead too.
- **The film's toe lifted** (leg 13, lt + S·lt·(1 − lt/0.2)², S 0.6–1): the shade under lit faces
  lifted, but blue as before, and `tower`'s shade flat at 1. **The split tone's shadow end toward
  lavender** ((1, 0.94, 1.07), (1.03, 0.94, 1.03)): invisible; the shade's hue is its sky light's.
  The veil (the frame's own warm light) does both.

### The trace and its cost

- **Costs measured with FXC** (until leg 10, step 5; visitors' Chrome on Windows uses DXC, Macs
  Metal, Linux and Android Vulkan): FXC puts the trace's main loop at a cliff of registers (one
  number more carried through it: +12%; every silver lining +12–14% in a view it doesn't change;
  DXC: nothing). Leg 9's flag for the camera's cloud in the main loop and leg 8's openness once a
  cloud were judged under FXC: worth measuring again.
- **The march without jitter, cheaper or simpler** (2026-11-24, the grain at near edges; against a
  fine reference in levels, and the grain; the old picture 2.8 levels and 2.1%): the light march
  reused deeper in by a smooth weight, 4.4 (soft blotches on a near face); the reused march held as
  it was, 4.1; its distance taps coarser with depth, blotchier; lit in two windows with a gap, 3.3
  and dark contours; three marches, 2.7 but more grain far away (`down` 0.82 → 1.11%); the weights'
  ranges where samples usually fall, specks flickering at rest (`close`'s shimmer 0.008 → 0.134%);
  the sky's taps at the surface sample alone, grain 0.9 → 2.1%; the octaves at two points along a
  stretch, 2.1 against the plain mean's 1.2; the lit samples' steps still jittered, grain 1.4%
  against 0.9; a budget of optical depth between lit samples in thin cloud, no cheaper.
- **Samples of the distance alone between the lit ones** (the same work): 2 m apart where a ray runs
  shallow, the grain past a near cloud 0.9 → 0.5% and its outline clean, for +58% of the trace there;
  only within 12° of the surface, the gain gone and over half the cost left.
- **What the trace's loop carries** (the same work, DXC): the light march's result kept from sample
  to sample (ten numbers) cost every step, through clear air too: +6 to +15% with it, −3 to −9%
  without (the sky's taps in four numbers for eight: 2% more). The in-cloud march as a loop inside
  the march's: the trace ×3. Unjittered steps are cheaper by themselves (−3 to −7%): neighbouring
  pixels branch together.
- **The approach's floor at two trace pixels everywhere** (leg 3): shimmer at rest halved, the trace
  +27–46%; near a surface only (kept), nearly as much for +8–10%. Six refinement steps at the entry
  for three: shimmer 10–20% down for +5%. The detail and the strides following a finer trace
  (1920×1080): finer cauliflower, less shimmer, +30%; capped at a 270-row trace's pixel, +11%. The
  lever, if the author would trade resolution for it: `pixC`.
- **A generous billow bound** (before the legs): `shellOf` 460a + 150 cost ~10% more than 400a + 120,
  no visible difference. Crisp rims cost nothing.
- **A weight of the billows' size of its own in cloudSDF** (leg 11): the trace +11% in every view
  however written: a cliff of registers under DXC. Taken from the lobes' weight (`wL`): +3%.
- **TAAU at rest** (before the legs): a wider clamp box alone barely calms crisp rims; the blend rate
  is what flickers (a rim pixel swinging ~150 levels × α 0.05).
- **Against the grain left in a dive** (leg 9, step 6, `tower` at frame 120, 1.59%): the blend at the
  rest rate 1.81%, the clamp as wide as at rest 1.61%, the history reprojected by the first surface
  a ray enters 1.56%. **The neighbourhood's mean on the first frame too**: the slow blend kept that
  soft frame for many frames. **The plain mean past 8 frames**: shimmer at rest up (`start` 0.04 →
  0.078%).
- **Blending the clipmap levels over a handover** instead of the dither (before the legs): no
  lattice, but the trace 12–18% slower in every view, also over 7–10 km alone, also reading the
  second level only near a surface.
- **The clipmap levels in one stacked 3D texture** and a 2D array of column maps (before the legs):
  the trace 5–7% slower, the stacked z shifting the filtering.
- **The billow scale in the distance volume** (rg16float, before the legs): the trace 2–12% slower
  from the format alone (the skip reads it everywhere); blended over a distance growing with the
  cell size, the levels disagreed and the handover lattice grew.
- **Stand-ins for a tower's small bubbles in the coarsest level** (leg 4): their towers in L2 at
  0.69–0.79 of their height in L1 (0.68–0.73 without), L2's bubbles a block +12–30%.
- **Small domes widened to 0.6 of a cell in the coarse levels** (leg 4): the levels agreed better
  (|Δ| p90 66 → 48 m), the render across a hard switch barely changed; coarser cells hold narrower
  domes as facets.
- **Tried, no visible gain** (before the legs): the HG + Draine droplet phase; jitter animated by
  position (Jimenez; shimmer rose a little); sharper TAAU by the nearest sample.

### The GPU

- **The distance-volume bakes as compute shaders** (before the legs): no faster than the fragment
  pass writing 8 slices at once, often slower (it looks at each bubble once for all 8). The shadow
  volume (one long march a texel) is ~2.5× faster as compute.
- **Long serial work in few invocations** (leg 7, the sun map's walk a ray): two columns took as long
  as eight (0.3 ms), waiting on one texture read after another; spread over many invocations, it
  costs by the work.
- **The ambient light as a read-only storage buffer in the trace** (before the legs): ~4% slower than
  a uniform buffer (Chrome on Windows, FXC).

### The camera and the bird

- **The camera alone against the dart** (leg 15): from 24–30° over the back the wings' upper faces
  show (close-ups, `?closeup`), but the paper stayed one pale tone, the near cloud's: lit by the sky
  by the facing's height alone (up or down) and by a low sun at a few degrees, every facet got the
  same light. The fold and the sky's light by direction did what the angle didn't.
- **The camera higher than 20°** (leg 15): on 16:9 (47° tall) the bird can sit only ~20° under the
  look, so 25° over its back looks 7° down, the sea for most of the frame and the first tower's top
  cut; 20° with the bird 80% down looks 5.5° down (4° before).
- **The camera 12° to the side** (leg 15): the neck and tail cross the wings as an X; 6° kept. Looking
  past the bird, 6° put it 4% of the frame right of the middle (9% on a phone): to the reviewer
  after the leg "neither centred nor on a third, accidental"; the camera looks at it now.
- **The bird 85% down the frame and lower** (leg 15): at 87.5% a banked wing's tip touched the bottom
  edge; at 85% the reviewer found it crowding the edge (`climb`'s brief: not sunk to it); 80% kept.
- **The sky's light on the paper half as strong again as on a cloud** (before leg 15, and kept a while
  in it): seen from above in shade (`belly`), the wings were as pale as the shaded flank behind
  them, a ghost; at a cloud's strength a step darker, slate blue. (It looked navy at a cloud's
  strength only while the old camera, sunk in a climb, saw the bird's underside.)
- **What covers the sky over the bird** (leg 15): five rays up from the probe, the paper's light from
  above the cloud's underside's where they met cloud: no visible change (`under` 27% covered, the
  bird in sunlight; `belly` 10%, its flank ahead, not overhead); dropped.

## The author's reference photographs

Picked by the author, 2026-11-27 ("i picked some reference photos for you"): the yardstick for
how cloud is built, for a reviewer who sees them beside the renders. Wikimedia Commons, by file
name (the list of links: `reference_images.txt`, the author's):

1. WolkeneckeCumulusNimbus.jpg
2. Clouds May 2014-2a.jpg
3. Clouds May 2014-1a.jpg
4. 2016-07-31 15 26 19 Towering cumulus clouds developing over Carroll County, Virginia viewed from a plane traveling from Washington Dulles International Airport to Atlanta Hartsfield International Airport.jpg
5. 2016-07-31 15 49 59 Towering cumulus clouds over Oconee County, South Carolina viewed from a plane traveling from Washington Dulles International Airport to Atlanta Hartsfield International Airport.jpg
6. 2016-07-31 15 57 45 Towering cumulus clouds over Jackson County, Georgia viewed from a plane traveling from Washington Dulles International Airport to Atlanta Hartsfield International Airport.jpg
7. Golfo de México, nubes 4.jpg
8. 2019-07-22 12 23 04 View southwest towards cumulus clouds above the northeast edge of Houston, Harris County, Texas from an airplane which just took off from George Bush Intercontinental Airport.jpg
9. 2022-09-11 17 13 47 Aerial view of towering cumulus clouds embedded in a larger shield of stratus over Berrien Township, Berrien County, Michigan.jpg
10. 2022-09-11 17 13 40 Aerial view of towering cumulus clouds embedded in a larger shield of stratus over Berrien Township, Berrien County, Michigan.jpg
11. Cumulonimbus calvus a4.JPG
12. Cumulonimbus calvus a2.JPG
13. Cumulonimbus seen from Milano-Malpensa airport, 2010 08.JPG
14. Large cloud over Mexican landscape.jpg
15. Cumulonimbus calvus cloud over the Gulf of Mexico in Galveston, Texas.jpg
16. Cumulonimbus calvus bei Point Alpha.jpg
17. Baden-Baden-Cumulonimbus calvus-08-2016-gje.jpg
18. Cumulus congestus at sunset.jpg
19. Cumulus congestus and Stratus at sunset 101 Sugarmill Rd Meeandah P1250947.jpg
20. Cumulus congestus at sunset 101 Sugarmill Rd Meeandah P1250950.jpg

Five of them (3, 4, 6, 10, 17) are tracked in `prototype/refphotos/`, with their credits and
licences; all twenty are in `screenshots/refphotos/` (git-ignored).

What they share, as four reviewers read them: several turrets of clearly different heights and
girths, clefts between them dark and reaching well down, some leaning; big billows carrying
smaller ones over three or four sizes, shadow in the creases at every size, knobbly growth at
the tops and smoother, softly shaded cloud below; crisp crowns beside flanks and bases that
fray, smear and dissolve, with hooks and scraps beside them; and a sea that is a broken,
fine-celled deck, not smooth mounds.

## Known issues and ideas

- **Use more of the device** (the author, 2026-12-01: GPU memory may be spent generously, scaled
  by what the device has). Today: ~169 MB of volumes and tables plus ~55 bytes a canvas pixel of
  targets (~250 MB at 1080p), one world worker, core WebGPU's limits, one optional feature
  (timestamps). WebGPU hides how much memory there is: pick a tier (phone, integrated, discrete)
  from the adapter's info and limits, the core count, `navigator.deviceMemory` (Chrome, capped at
  8 GB) and a short speed test, the out-of-memory fallback stepping down (past real memory a
  browser may page and slow rather than fail). What it buys: the far levels finer and farther (the
  256 m level first, +28 MB), a baked light volume (the whole cloud's light), a finer sun map and
  shadow volume; not finer near shapes (step 1) and not frame time. With the port (step 5), where
  its numbers ask: memory by tier; a pool of world workers by `navigator.hardwareConcurrency` (the prototype's clouds have
  ~1,700 blobs, a world tower ~240 bubbles since d, 56 before); more textures a shader where the adapter allows them
  (16 in core, 32 to 48 on most desktops), the core layout as the fallback. Apart: `shader-f16`
  where present, to speed the trace on integrated GPUs. Not worth it: RAM (not a limit), capping
  120 Hz screens at 60, keeping the world between visits.
- **The meter lowers bright frames** (2026-12-01, 8 to 10 where it held 14): frames three-quarters
  against the sun keep about the base, where the review of exposures wanted them darker.
- **Measured on few devices**: the NVIDIA laptop (60 fps, the clouds at their 0.75 ceiling at
  640×360), a desktop in Firefox (60 fps at 2173×1058, clouds 0.36), a mid-range Mali phone in Chrome
  (leg 12: 57–59 fps at 0.56–0.8 Mpx, the clouds at their floor, blurry; 4 hitches in the first
  seconds, one of them the canvas shrinking from 1.15 Mpx. Leg 16, upright at 535×1053: the turn,
  the dive and the weave 57–60 fps, the level leg from the start 45 fps with 9 hitches (the longest
  frame 316 ms: the canvas shrinking and the start's bakes, 5.55× the estimate; how much is leg
  16's is unknown), the GPU's span 12.6–14.9 ms a frame at the clouds' floor: no headroom left
  there; since 2026-11-30 phones are best effort, not a target, and what the cloud legs add is not
  paid back for them, CLAUDE.md §1). The floor that matters is a laptop with integrated graphics,
  and its frame rates are unknown. Never Safari (whose WGSL compiler hasn't seen the
  shaders), and of an integrated GPU only that the tools run on one (Intel gen-9, 2026-11-25: a
  960×540 still with its bake takes 25–45 s, the views with their measurements over half an hour;
  its frame rates are unknown): `?bench` reports them. On the phone the world's bakes read 5.8× the
  laptop's estimate, maybe overstated as the passes' sum was: fewer bakes a frame, slower streaming,
  never a hitch.
- **The world's worker**: the bakes' estimate (`bakeCost`) is one laptop's constants, scaled by what
  the bakes take where the device has timestamp queries (render/bakescale.js); without them a weaker
  GPU's frames take longer over a shift. Startup waits for the whole first bake (the canvas at
  3.7–3.8 s in the player check before d, 7.1–7.3 s since: below). The generator allocates many small objects (`makeDome` and `lift`
  dominate profiles). The patch of domes keeps ahead at top speed with ~25× to spare on the laptop
  (before d); on a far slower CPU the page would grow the cells under the bird itself: a stall.
  Since d (2026-12-15) a tower's groups take most of a cell's growing (seating the lobes and the
  rim on the body), and the spawn draw, which grows a grid cell a try, takes 0.2 to 1.4 s on the
  desktop CPU (0.06 to 0.27 before; seed 13, 465 tries, 4.5 s): a draw that judged its tries on
  towers without lobes and rim was twice as fast but picked other starts. **The start is later
  since d**: the canvas at 7.1–7.3 s in the player check (3.7–3.8 s on the branch before d, the
  same day); the world round the start takes 6.2 s to grow in Node on the desktop against heap's
  2.9 (the three levels' windows: the far level's 2.7 s, the middle's 2.0, the near's 1.2, the
  draw 0.3). What would cut it, each changing the world a little: fewer swellings on the feet's
  rims (most end buried), fewer tries to seat a lobe, a coarser seating grid (1 km: 0.1 s); or the
  first frame waiting for the near levels alone. At top speed the patches of domes take 4.1 s to
  come (0.8 before); under verify's load (other pages beside it) 22 to 26 frames went over 50 ms,
  one 1,068 ms; alone none. The worker
  carries its own copy of the world's code (the page ≈ 19 KB larger).
- **GPU memory** (counted from the formats): 169 MB made at the start that never shrinks (141 before
  the middle level's 256 m cells, 2026-12-03), and 55
  bytes a canvas pixel of targets (114 MB at 1920×1080, ~130 MB at the 2.3 Mpx cap). If the first
  runs out the page says so; the targets retry smaller. A third of the targets' is the bird's 4×
  multisampled box (a third of the canvas). What a small device could go without, largest first
  (not done until a device's numbers ask for it): the billow volumes (L0 29 MB, L1 33, L2 8,
  rg16float: as rg8unorm half, the streaming check's tolerance with it), the shape noise (17 MB,
  rgba16float: its signed distances would terrace in 8 bits), the sun map's fine level (14 MB), the
  shadow volume (10 MB), the bird's box (2× multisampling, or a smaller box), its shadow map (4 MB),
  the high layers' 1024² (6 MB with mips).
- **Mushroom tops**: 14 of 145 towers over 5 km have a top over twice their column's section
  (stats.js), the worst dying cells whose head outlived its column (age/life 1.1–1.7). A wider column
  fills in under overhangs: 21 within 100 km, on 8 towers, the nearest the 33rd tower from the start.
- **Creases drawn as dark lines** (the port's e.1 review, 2026-12-20, first in every round; the veins
  on sunlit towers gone with e.2, the octaves' shadow of the domes beside a point; the sea's spots
  seen from above, the shade's navy and khaki left, first in e.2's review; e.3 lifted the shade, and
  every sunlit billow a flat disc ringed by a dark crease was named first after the shape): thin
  dark rings round every dome of the sea's heaps seen at a grazing angle (a quilt, leopard spots,
  dried mud), veins on lit faces. The packed domes meet in V-shaped creases; the photographs' are
  hollows wider than deep, full of light. The light's terms each turned off left them (Decisions,
  the light); the tile's domes (`noise-dome.wgsl`) or where they meet are the levers. With them: the
  shade navy from above or brown, olive in a tower's core toward the sun; a rim on every billow inside
  a backlit outline, flecks of sunlight on shaded mounds.
- **Close-up surfaces** of towers can look blotchy in low sun (`close`): the lumps' own shade, the
  light march's first ~90 m. The review: plaster where lit, rock in shade (legs 16, 18). Since the
  port's c.1 broad smooth swells lit at a grazing angle show it as dark specks a few pixels wide
  (`skim`).
- **Views placed by pose beside a near cloud** lost it to the port's c.1, the large shapes having
  moved: `past` and `gap` look over open sea, `entry` and `exit` are no longer in a billow's
  edge. The builder (d) has placed the towers again: new poses are due (P in flight).
- **Turrets that narrow to a point** (the port's d, its review, 2026-12-15): d's towers are stacks
  of billows of one size that taper to their heads, so far off they read as thin spires in rows
  of similar height and up close as straight-sided thumbs. The reviewer's fix: every turret ending
  in its biggest, roundest billow, a head as wide as the turret, the billows shrinking downward
  and outward from it, large ones carrying smaller (`src/world/group.js`, `girth`). Built, it
  lost (balls set on towers), and a heaped body and crowns only tied (Decisions, 2026-12-20). A
  weak cell's tall tower is narrow still (9.6 km high, 3 km wide: a finger): the heaped body,
  which tied, built it broad.
- **The towers' bubbles** (since d): about 240 a tower (heap's 56), 8 times in all; a block of the
  middle level gathers up to 6,100 (seeds 1 to 20 checked: 11, 12, 9 the fullest), the far level's
  3,800; the stream keeps 8,192 a block and drops the rest without a word (nothing checks it in
  `npm test`: a check over the seeds takes minutes). Every bake loops over a block's bubbles.
  `heap` still runs for a tower's height alone (thermals.js): its turrets are thrown away.
- **The floor in the billows' troughs** (since the port's c.1): the bench's billows draw the sea in
  as well as out (up to 183 m under its top) where the lattices only raised it, and the flight's
  soft floor by the CPU's sea top (60 m under it, `flight/flight.js`) holds a dive over the deepest
  troughs. The scripted `skim`, which the lattices' raised sea lifted within a second, now dives
  ~450 m in 15 s, ten of them through a heap piled 300 m over the floor's sea (by design flown
  into). Since c.2 the floor lays the domes on the sea too (since c.3's flatter ones the skim keeps
  80 m over them), and
  takes its exact distance within the lift's reach: the dive from the start gains +54 m/s (+28
  with c.1's bound). How it feels is for the author.
- **Past the sun map's fine level** (8 km across the sun's way, 8 km away from it, 12 km toward it)
  far towers' lobes are not shaded by the lobes beside them toward the sun (the coarse level's
  texels sit inside the tower's body). A reference with the fine level everywhere (230 MB) gives far
  towers more contrast, shaded lobes with lit rims (`seed3`, `high2`, `side`'s middle tower), and
  more grain in flight. Levers: a level between the two (128 m across, 7 MB; the trace's textures
  are at their limit: two levels in one texture), the march's steps there. Within a window the
  map's rays run straight in height, the march past it bends them with the planet: over the coarse
  level's 49 km toward the sun, a cloud 40 km off shades as if ~130 m taller.
- **The sun map reads the level that covered a slab when it was baked** (render/sunmap.js: L0 where
  L0's window lay then, else L1), and keeps it until its own window moves: after 8 km of flight
  toward the start's first tower 10% of the fine level's columns differ from a fresh start's by
  over 0.02 (up to 0.10; the streaming check's tolerance is 0.12 since leg 14), over the old world's
  calm sea none (0.015). The images agree within 1.6 levels on average. A lever: the fine level
  reading L0 only near its own window's middle, which L0 always covers.
- **Near the camera the sun map's shadows are a texel coarse** (64 m across, 32 m in height): a
  shadow's line can lie a texel off, and lower than the view's own clouds cast it (the map holds no
  domes under ~64 m: up to ~40 m of a top). `backlit`: a faint glow on the lobe's shoulder and the
  ridge's crest golden, where a march at the view's detail has both in shadow (3% of its pixels over
  8 levels brighter; `tower` 6%, `gap` 4.5%).
- **The seam between the soft and the hard shadow**, 1.4 km toward the sun (`LIGHT_NEAR`): a cloud
  nearer casts the soft one, one farther takes all the light, and the map's far lookup reads a
  texel up to 320 m before the seam, so a cloud 1.0–1.4 km off shades hard (`close`: a lobe in full
  shadow that a march split at exactly 1.4 km leaves softly lit; neither is a real cloud's).
- **The clouds hold still** (the author, 2026-11-22: nothing has to drift, for now), **the sun
  doesn't set and there is no sound** (the author, 2026-11-25: out for now). With drift back,
  the sun map bakes all the time (0.11–0.15 ms a frame, lagging the billows by 2 s, 7 m); or it holds
  the large shapes alone, and the light march the billows' shadows near by.
- **The towers** (the blind reviews of 2026-11-27, what they still name, most serious first):
  - *The light's, on every version alike* (leg 18): a tower in shade is pale translucent fog, as
    bright as the sky behind it, with a lit scoop on top and a ruler-straight line between; up
    close in shade rock, packed snow or putty, with hard little shadows; the same crisp bumps from
    crown to foot, so a backlit tower is pebble-dash, each bump with its own glint; sunlit faces
    burnt to flat white; a haze band cuts every tower off the sea, so its broad foot is not seen.
  - *The build's*: every tower is one closed hull, seen whole from afar an egg, a dome or a
    thumb (the author, 2026-11-27; the view `mound`, whose towers stand 50 to 70 km off: beyond
    ~12 km the middle level's cells, 512 m until 2026-12-03 and 256 m since, out to 44 km, hold no
    turret under ~1 km, and the far level's 2 km cells hold smooth bodies), where the photographs (above) have turrets of clearly different
    heights with deep, dark clefts or sky between them, three or four generations deep. The
    sea's great heaps are one dome under one size of lump (`mound`). **Nothing is ragged**: no
    hooks, scraps, tongues or dissolving flanks; three attempts failed (decisions), and it
    wants thin cloud, which a surface moved by noise does not make. Level dark slabs stand
    between towers (not looked into). Neighbouring towers top out at one height (the level
    where the air stops buoying them). There is no anvil (leg 21). All of it waits for the new
    representation (Next).
  - *To fly under* (the vision asks for it; the reviewers call every overhang a fault): only under
    a turret of a tower leaning in strongly sheared air; `under` picks the roomiest such place,
    600–850 m of clear air.
  - *The far level* (beyond 34–44 km since the middle level's 256 m cells, 40–55 km before) takes a
    tower's body and its turrets of 1.4 km or more: its cloud over the sea +11–16% against the
    middle level's, at 256 m cells as at 512, towers 1–3% lower there (`tools/world/levels.js`). Between 44 and 55 km it now
    stands where 512 m cells stood: the middle level at 512 columns (±65 km, +66 MB in place of
    +28) would keep 256 m cells to 55 km, if those distances ask for it.
  - *Loading*: the first frame 0.4 s later on the laptop (3.9 s; the heaps take the worker
    longer to grow); a phone's is unmeasured.
  - *Unmeasured*: the phone (`?bench`), and motion: the towers were judged in stills.
- **Popcorn**: `away`'s horizon (60–80 km) is still beads: the 1280 m lobes, 90% of their cells
  filled, the turrets faded by then (leg 17 left the far towers as they were). Nearer, since leg 17
  a tower's great turrets carry 640 m ones on their caps, under ceilings billowed by the domes, but
  on the sea the lobes and turrets are still cut flat at their shell: discs seen from above
  (`high2`'s near sea; the ceiling there moved the views' moments). Untried from leg 17: L1's
  billows sized as L0's, the far towers keeping their own outlines (a later handover to L2, what L2
  keeps of a head, a finer far level), sizes within a level by a power law where it doesn't
  compress (clusters failed: decisions). A real tower shows 2–4 dominant turrets, smaller domes on
  their upper, sunward shoulders, older parts smoother (what failed: decisions). **Sunlit turret tops in shade** read as floating puffs (`start` beside the bird, `sun`,
  `tower`, `away`): attached (`?dbg=1`), their base melts into the shade.
- **Tops**: flatter than 0.45 on 1% of the towers, none at the ceiling (stats.js, 2026-11-27). Deep folds between lobes go near black (`tower`, `close`: a
  navy pit).
- **Silver linings** of far towers are a pixel wide: a backlit edge 10–20 km off lies within a trace
  pixel (60–80 m) and doesn't blaze (`sun`'s right tower, `anvil`, a view retired 2026-11-27: `far` now). Thin cloud over the outline's
  footprint, the light march thinned alike, makes them for +7% of the trace (leg 10, step 3); the
  author: not worth it (2026-11-23). Leg 16's fray keeps the medium's mean density, so from afar
  an edge is as it was: a thin fringe there for its own sake is untried.
- **Inside cloud** (leg 19), deep in a tower (`inside`), is an even tan card (lit evenly by
  diffusion, its density doesn't show); in motion faint mist puffs drift past and the brightness
  changes slowly (the author's eyes). The puffs and the camera's shake go by `inCloud`, the density
  at the camera's point. In cloud the history reprojects the fog by the depth of what shows through
  it: its own shreds near the camera may smear in motion. Out of a cloud's edge far clouds are a
  little soft for about a second (leg 9, step 8). A metre under a top (`entry`): faint blocks where
  the camera's fog meets the surface seen from outside, one dark, a few pixels wide, for a fifth of
  a second of the skim flight (the stored shapes' texels at a grazing angle, leg 9, step 7).
- **The shade is blue** where a frame is all shade: lifted by the meter since leg 13 (`under`,
  `belly`: a luminous cold periwinkle at ×3.6 and ×2.2, maybe too bright for a shadowed underside:
  the author's eyes), lavender-grey only where the veil carries sunlit faces' light into it. The
  sky's own colour, tinted bluer (trace.wgsl: `ambUp`, `skyAnti`) and saturated (CLOUD_SAT): the
  light's reference in shade (`--shade`) has a top in shadow at (10.3, 13.5, 20.4) from the
  cloud, (5.8, 10.1, 23.1) from the trace: half the red against the blue. Without the tints, or with
  the saturation on the sun's light alone, the author saw barely a difference (leg 8), and kept
  them; leg 18's. The paper bird in shade is a step darker than it, slate blue (leg 15).
- **Near the camera** every cloud's edge is frayed since leg 16 (within ~2 km: mist with a torn
  outline where it is lit, `past`, `gap`), but in shade a near cloud is still a smooth gradient
  (`skim`'s flank, `seed3` below the bird), its unevenness at its outline alone, and the shaded sea
  seen from above is blotchy (`giant`'s foreground): the light there is diffusion and sky light,
  smooth over tens of metres (the sky's light reading the fray failed: decisions), and under ~150 m
  the domes end: leg 18's. Untried from leg 16: an old edge trailing out past the surface (wisps
  outside it: the trace would have to enter a cloud farther out) and a far edge soft on old parts by
  the outline's width (the fray keeps the medium's mean, so from afar an edge is as before). Shreds
  (finer octaves, steps a pixel long where they show): the author doesn't miss them (2026-11-26).
- **Colour and range**: the brightest tenth of a lit view (254,208,164) (`tower`), cream where a
  sunset photo shows orange to salmon; toward the sun the haze is a milky band over the low sea
  (`high2`, `seed3`). The reviews disagree: deeper darks, or the creases lit. Levers: CLOUD_SAT, the meter's reference (HREF), the
  veil. **The sun's height** (leg 13): 7° recommended, the author's to choose (`?sun=5`..`8`);
  another height moves `backlit`'s shadow and lights more or less of every view. **Dodging** (a
  region of shade lifted) was not needed; `close` and `entry` keep 55% of their frame under luma 96,
  lavender-grey, under lit faces that hold the exposure. **The meter in flight**: whether a turn
  through the sun pumps, or a cloud's edge flashes, is for the author's eyes (a scripted turn's
  frames 0.67 s apart show none).
- **Distant flat tops can look like floating lenses** (their bodies sink into haze and behind the
  curvature); real sunsets seen from an airliner show the same, but watch it.
- **The cirrus and the two high layers tile** every 32 and 64 km (seen in no capture), and their
  streaks all run one way (leg 20).
- `dropAdrift` also removes the tops of some dying towers whose columns evaporated (by design: no
  floating fragments): ~30% fewer towers reach the ceiling.
- **Other places can be emptier** than the start (the spawn draw makes the start look good): ~30% of
  the world is calm air with only the sea and its heaps. Since leg 14 every seed 1–20 starts with its
  first tower ahead (`tests/world.test.js`), in 50–165 ms of the worker's time. The author: other
  seeds' starts don't matter (2026-11-24).
- **A lattice at the level handovers** (~10–13 and ~34–44 km: `away`'s middle distance, the retired `anvil`'s
  far sea): pixels dither between two levels; the history averages it at rest, 12-frame captures
  show it. At 34–44 km it is L2's 2 km columns, and since the port's c.1 (2026-12-07) its billows
  too: L1 holds the bench's large billows baked, L2 since c.2 the same passes drawn from the dome
  tile, another noise: in the survey's 640×360 frames the handover shows as a diamond mesh on far
  towers (the third tower of seeds 7 and 3), plainer than before. At 10–13 km L1's billows, rounder and larger than
  L0's (since L1's 256 m cells the two levels' tops differ by 21–31 m at the 90th percentile, 68–73
  m with 512 m cells: `tools/world/levels.js`; with the large billows baked into each level, read
  back from the GPU, 32–44 m, against 26–39 m before over the same columns). Levers: blending (+12–18%, decisions), L1's billow sizes nearer L0's
  (untried). The same dither showed as a checkerboard on thin far cloud in the first frames, before
  the history averaged it: the canvas fades in from the 10th frame since leg 14.
- **The grain** in flight (tools/measure.js; since the port's c.2 its domes add to it: `down` 2.9%,
  `high2` 1.9%, `giant` 1.5% with c.3's, about 1.6 times the old skin's; with e.1 `down` 1.7%,
  `high2` 1.2%, `giant` 0.94%, but near the camera toward the sun the sunlit edges of near heaps
  crinkle, single scattering alone drawing the domes' shadows there: `skim` 0.53% (0.38 with d),
  its centre 1.11% (0.18), `entry` 0.49% (0.26), `backlit` 0.51% (0.39); with e.2, the sun's light
  through the large shapes, `skim` 0.33% (its centre 0.08), `entry` 0.22%, `giant` 0.55%, `high2`
  0.83%, `down` 1.54% (its billows 0.91%, 0.70 with e.1)): 0.06–0.72% of a frame
  over the motion strip, 0.54 and
  1.18% past near clouds (`past`, `gap`). The march has no jitter; what differs is the trace's pixel
  where clouds move past: a very near cloud's thin outline stepping at it (samples of the distance
  alone would cure it, for half the trace again there: decisions; leg 16's fray with its steps
  through the edge lowers it, `past` 0.52 → 0.29%, `gap` 1.16 → 0.82%), the strip a turn or a pitch brings
  in at the frame's edge, near outlines against farther clouds in a dive. No limit yet: a change in
  it is a question for `grain.png`. Motion itself (smear, lag in turns) is for the author's eyes.
- **Sunlit rims**: at rest 0.006–0.035% of a frame flickers, along tower silhouettes and backlit rims,
  most toward the sun (`sun`); in `climb` along the first tower's sunlit crown against the sky,
  ~10 km off: 0.31% since leg 14, 0.48% since leg 15 (its camera higher: more of the crown), 0.56%
  since leg 17 (its outline lumpier; over the limit of 0.5%: `climb` warns), and 0.32% in
  `start-tablet` and 0.29% in `start-phone`, where the camera looks up at the same head. In
  `high2` the far rims toward the sun, at the horizon: 0.46% after the port's c.2, 0.517% with
  c.3 (its domes kept to 2 pixels: `high2` warned); 0.318% since d, at another place (the start's
  world moved with the spawn draw); 0.263% with e.1, 0.199% with e.2. The
  review's "smooth smear" there is not the crown: the high layer at 6.3 km lies between the camera
  and the tower (it shows in `?dbg=1` too; without it the crown's outline is clean against the sky).
  A tower 10 km tall would pierce it: towers clearing the layers around them is leg 20's (the TAAU
  pass would need a distance volume). The history blends at half the rate where the image holds still,
  which may lag or smear in slow motion (the author's eyes). Levers: the cloud scale, the TAAU's
  clamp and blend rate, the approach's floor (trace.wgsl).
- **The bird in the frame** (leg 15): its size (1 m across 4.3 m off: 140 px of 960 on 16:9, a third
  of a phone's width, which the reviewer found too big there; `screenshots/bird-sizes.png` showed
  3.6, 4.3 and 5.3 m to the author), its place (80% down, in the middle, seen from its left) and the
  camera's breathing are the author's; levers `CAM_DIST`, `BIRD_LOW`, `CAM_SIDE` (flight/camera.js).
  On 16:9 the look is 5.5° down (4° before leg 15): the first tower's top is cut a little more at
  the start, where on tall screens its head is now in frame. The bird's edges are crisp polygons
  (4× MSAA): to the reviewer CG rather than paper, zoomed. The lag, the swing, the breathing
  and the in-frame limit (the look coming down in a pull-up) in motion are for the author's eyes.
- **The paper in fog** (leg 15): the mist's light the probe gives the bird (`mistL`) is bluer than
  the fog the trace draws: in `inside` the bird is ~10% darker and a little bluer than the fog
  around it, to the reviewer still a dim blue ghost (a grey dart in `entry`). The fog behind the
  bird, read from the scene, would light it in the fog's own colour; the facets could shade apart
  more there.
- **The held climb** (since 2026-11-24): its rate and feel are for the author's hands; `vClimb`
  (flight.js) is the lever (52: 27 m/s up at 30°; 44: 17 at 20°).
- **The rising air** (since leg 14, world/queries.js `liftAt`): up to 30 m/s (`LIFT`, world/cells.js)
  within 1.2 km of a living tower's bubbles and through them; its strength, reach and feel are the
  author's. It lifts the bird whatever it does, as a thermal lifts a glider: flown level past a
  flank the bird rises too. A dying tower has none: the start's first tower stands beside one (P
  3401, at the end of its life), and circling between them the air comes and goes (the `reach`
  flight: over 10 m/s for 112 of 195 s). Circling in it, the bird spends most of the climb in the
  tower's fog: climbing beside the wall in clear air is the lovelier way, and only a pilot's.
- **seed3's start**: left of the sun a backlit heap glows in vertical sheets, like the sun map's
  texels seen end-on (`backlit`'s box; leg 18). New with leg 14's world, not looked into.
- **The views by preset follow the world** and are found again by their briefs' rules
  (flight/presets.js): leg 14 checked `tower`'s line of sight from 3% of the way (from 10%, a heap
  just ahead filled the frame), put `close` at the nearest flank the sun reaches (in shade it read as
  fog) and turned `high2` toward the sun (the first tower filled half of it).
- **The measurements' limits** are set for 960×540: at smaller sizes sunlit rims make `high2` and
  `anvil` (retired 2026-11-27: `far` is unmeasured there) warn (CLAUDE.md §4). The tone, the texture and the motion have none: they wait for rows
  the author approves (what the author calls right, and what wrong).
- The trace binds 16 sampled textures, core WebGPU's limit a stage: another needs two of them in one
  texture.
- A WebGPU validation error shows no note (a harmless one on a browser never tried would stop the
  piece); the tools hear every one.
- `tools/linux.js`'s SwiftShader captures can differ from CI's by a level on a stray pixel
  (SwiftShader compiles for the CPU it runs on): compare the container's with the container's.
