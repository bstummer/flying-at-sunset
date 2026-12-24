# The cloud prototype

A bench beside the piece for two questions the engine is too slow a place to answer: **what shape a
generated cloud should have**, and **what it has to look like to pass for a photograph**. It generates
clouds, bakes them, and draws them three ways, one of them a path tracer that reproduces a film
studio's own render of its cloud.

It is not part of the piece: nothing here is built into `dist/index.html`, tested by `npm run verify`
or meant for `main`. It lives on `improve-clouds`. It uses the repo's own tools (`tools/browser.js`,
`png.js`, `image.js`, `wgsl.js`, `world/load.js`) and adds no dependency. Nothing is real time.

This folder is the current state only. How it got here (the rounds of shapes, the blind
reviews, what failed and why) is in [the archived plan](../archive/plan-2026-12-22.md), "Next: a new
representation"; "the archived plan" below means that file. The rounds' pictures are in
`screenshots/prototype/` (git-ignored, on the author's machine).

## Where it stands

**The shape.** A cloud is a ridge of groups of turrets over a broad low body; a turret is a stack
of a few big billows under a head as wide as itself, each billow with one to three large lobes
([cloud/mass.mjs](cloud/mass.mjs)). Two passes of large billows are baked onto that
([cloud/recipe.mjs](cloud/recipe.mjs)), and the surface renderer adds a skin of packed domes in five
sizes at draw time ([page/surface.js](page/surface.js)). This is the build that won reviews 47 to
49; a seed draws everything, and seeds 4 to 9 were never tuned on.

**The best cloud in the path tracer** (step 3's rounds, the archived plan): that mass with the body under each
group 2.5 times taller (`--mass shelf=2.5`), baked at the engine's cells, and in place of the coarse
noise the surface renderer's packed domes at render time, from 440 m in four sizes at 0.85 of their
cell, drawn in by their mean, under a crisp 30 m edge (`--medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85`).
Blind reviewers score it 5.5 against Disney's cloud's 7 to 8, from about 3.5 for the recipe as it
was; but they were told Disney's was "the real cloud". Unprimed, with nothing labelled, a reviewer
put it ahead of Disney's (5.5 real and 6.8 beautiful against 4.6 and 5.5), and to the author, at the
size the piece shows it, it can pass as real (2026-11-30). The target is real and beautiful, not
Disney's: reviews from here judge against the photographs, nothing labelled real (the archived plan). What they still find: against the light an even bright stroke round every outline; too little
relief between the domes; knobs of one size spread evenly; walls, boxes and pillars in some
groups; every edge equally crisp. This cloud's frames are kept in [reference/renders/](../reference/renders/), tracked:
**the engine should look like them, not like the target's frames** (the author, 2026-12-21).

**The look.** The surface renderer, in which every shape round was judged, reads as plaster beside
a photograph. Drawn as a soft medium and path traced ([page/shaders/chunks/paths.wgsl](page/shaders/chunks/paths.wgsl)),
Disney's cloud data comes out as Disney's own picture of it: 1.1 levels of mean difference over the
frame and 2.0 over the cloud, its levels the picture's within one from dark to bright, the same
softness at every scale, the cloud where the picture has it to 0.4 px. A blind reviewer could not
tell them apart at a glance; what is left is grain in thin wisps and a rim a pixel wide along the
outline, where the half-resolution data reaches further than the full cloud. The tracer itself is
held to Mitsuba's render of Disney's scene, and agrees within 1% when nothing is approximated
([tools/mitsuba.mjs](tools/mitsuba.mjs)). The same tracer also lights a cloud as the piece does
(`--light piece`, [lib/piece.mjs](lib/piece.mjs)): the piece's sun 7 degrees up in the colour it
has at each height, its sky, a sea of cloud curving away with the planet, its air, and the
piece's own post copied (bloom, the exposure meter, the sun's rays, the tone curve: the copy makes
the piece's frames within 0.05 levels, [tools/post.mjs](tools/post.mjs)). That is the reference for the piece's own light, against which the engine's light
can be held, and in which a generated cloud and Disney's stand side by side at the piece's
distances. The generated cloud reads as a cloud from every side; what tells it from a real one is
above.

**Open, in this order** (reviewed with the author, 2026-11-30: the archived plan, "The order").
The path tracer in the piece's light is the finished reference (the author, 2026-11-29: good
enough as it is). Every gain made here has so far
been lost in the engine (its cells, its towers' size, its light), so the engine's limits come
first.

1. **The engine test: done** (2026-11-30; the archived plan, "Step 1, the engine test"; pictures in
   `out/engine-test/`). A field needs cells a quarter to a fifth of its smallest baked lobe at
   every distance, what is finer drawn at render time: baked at 112 m the cloud can't be told from
   56 m from 8 to 45 km, at 448 m it loses its 1 km lobes even from 45 km. So the engine's 128 m
   level holds the shapes and its 512 m level does not (256 m to about 45 km: +28 MB). And the
   engine's medium (a step to half the density at the surface, all of it 40 m in) can't be told
   from this bench's soft one in the exact light, near or far, with the sun behind or against: a
   softer edge is blur, here as in the engine. `render.mjs --cell`, `--medium`, `--fovx` do these.
2. **The representation: decided** (the author agreed to the recommendation, 2026-11-30). The
   engine's stays (a distance field in clipmaps, the medium by depth under its
   surface, the finest detail at render time), its far level made 256 m.
3. **Shape rounds: seven done** (2026-11-30; the archived plan, "Step 3, shape rounds in the tracer"; pictures in
   `out/r1` to `out/r7`), the best above. In the tracer at the engine's cells (`--cell 128` within
   12 km, `--cell 256` past; what is drawn at render time, the domes, is the engine's render-time
   detail too). Seeds 5 and 6, from 8 km off their face with the sun behind and beside, 17 km
   against the light, 30 km; one blind reviewer a round who writes its checks from the photographs
   first, then gets crops at 2x (a crown, a shaded flank, a backlit rim; Disney's among them under
   a neutral letter, told it is the real cloud) and the whole frames, each variant beside the last
   best. With the domes a near view takes 7 to 11 minutes at 960 x 540 and 512 samples. Left, as
   the rounds split it: for the skin, small billows gathered where a cloud rises and fresh, calmer
   below and on old flanks, and deeper creases without balls; for the massing, walls, boxes and
   pillars, and ragged old edges that are not blur; the rim and the pale body against the light
   wait for step 4.
4. **The light: done** (2026-12-01; the archived plan, "Step 4, the light"; pictures in `out/s4a-exposure/`,
   `out/s4b-sea.png`, `out/s4c-light.png`). What two unprimed reviews found in the best cloud
   (milky shade, against the light a body as pale as the sky under an even rim, no gold tops over
   mauve lower parts) taken apart in three, cheapest first:
   - **a. The exposure**: round 7's frames and Disney's developed again at 8, 10 and 12 and
     reviewed blind: the darker ones win (10 best on average, 8 with the sun behind or against;
     the meter's 14 to 18.5 last, about 0.8 points below on real), as a photographer exposes for
     the highlights: the picked exposure times the frame's 98th percentile of luminance near 1
     away from the light. The piece's meter never darkens a bright frame and lifts one against
     the light. But at its best exposure the same faults remain, so the exposure is part of it,
     not most of it. How far the piece goes (`?exp`, `src/shaders/exposure.wgsl`) is the author's
     choice: `screenshots/compare/s4a-exp14_vs_s4a-exp10/`.
   - **b. The world's sea**: `engine/export-sea.mjs` and `render.mjs --sea` trace the piece's own
     sea of heaps (1 to 3 km over its level round a tower, partly in its own shade) in place of
     the flat deck, which stays the default. The cloud's shade and its backlit body don't change
     (within 4% over 4.5 km, within 3% against the light); only the cloud's foot darkens, and the
     sea itself: the flat deck is not what makes them pale. For a frame's look the world's sea
     matters a great deal (Disney's glaring plain turns into backlit heaps), at 4 to 8 times the
     deck's cost.
   - **c. The engine against the tracer**: one tower, its sea and the engine's camera in both
     (`engine/capture.mjs`, `--views engine`, `tools/like.mjs`): **the engine's tower sends half
     the light the reference does** (0.44 to 0.66 at every height; the sun's light in its shade a
     quarter to a third, on its lit faces 0.55; the sky's 0.55 to 0.76), and the meter lifts the
     dim frame, sky and all, so the towers stand at half the contrast against the sky. A trial gain
     (sun 1.8, sky 1.4: `screenshots/compare/s4a-exp14_vs_s4c-gain/`, reverted) brings the lit
     faces to the reference and keeps the meter at 14.
   The tracer's own scale is held to the light's Monte Carlo (`tools/mc-check.mjs`: within 1 to 2%
   on sunlit balls). Taken into the piece (the author left the choices to the session, the sun to
   stay at 7 degrees, 2026-12-01): the cloud's light scaled for whole clouds where the trace sums
   it (`CLOUD_SUN_GAIN`, `CLOUD_SKY_GAIN`), and a meter that lowers a bright frame as well as
   lifting a dull one, fitted to 4a's review (the archived plan). Left: the light a tower's body carries,
   modelled in place of the gain (done: the light grid, step 5e); the far view against the sun with the
   towers round it.
5. **The port**, the recipe into the engine (`src/world/`, `src/shaders/`): planned 2026-12-03,
   five or six sessions (the bench's builder joins: the mass test, 2026-12-04). Each piece is a change of its own, committed once verify passes and
   marked here when it lands. Each is judged near (5 to 8 km) and far (30 to 45 km), the sea with
   the towers: the survey before and after (`tools/survey.js`, seeds 7 and 3), the views,
   `tools/cost.js`, `tools/flights.js` where the surface the probe meets moves, verify (CLAUDE.md
   §4), and between variants a blind review against the photographs (How to judge, below).
   Every gain so far was lost on its way into the engine, so first **the target**: two of the
   survey's towers, each from near and far, exported (`engine/export-tower.mjs`) and traced with the
   best recipe from the engine's cameras (`engine/capture.mjs`, `--views engine`), with the shelf
   and without, beside the engine's own frames in a blind review. If the recipe doesn't beat the
   engine on the world's own towers, stop and rethink before porting; if it does, these are the
   frames each piece is held to (`tools/like.mjs`, crops). (The world has had no bubbles
   to export since 2026-12-24: `engine/export-tower.mjs` and `tools/shelf.mjs` need `WSRC=` an older checkout's `src/world`.) (The look the engine aims at is the best
   cloud's, not the target's: the author, 2026-12-21, `reference/renders/`.)
   **The target: done** (2026-12-03; `out/target/`: the sheet, the review and its key; how to make
   it again under Commands). The nearest tall tower of the survey of seeds 7 and 3 (rising 9 and
   11.3 km), from 10 to 12 km off its axis (6.5 to 7 km off its face) and from 40 to 41 km, the sun
   behind and beside; the engine's frames without the bird (`?nobird`), the tracer's with every
   tower within 25 km (`export-tower.mjs --reach`, `render.mjs --box`) and the world's sea, at 128 m
   cells near and 256 m far, no shelf (b). **The recipe wins**: all four on the picture (one sure,
   three leaning) and on the shape alone, real 5.5 against 3.5, beautiful 5.75 against 5.25. **The
   engine keeps the light**: its cool blue-violet shade, its contrast and the towers' shadows on the
   sea read as golden hour, the tracer's peach and beige shade does not (three of four, one a coin
   toss). So the port brings the recipe's shapes into the engine's light, and the light a tower's
   body carries (after the port) must not take the tracer's warm shade with it. What the recipe
   still shows: towers with one fine scale of billows and few creases, interiors washed to haze up
   close (where neither works), a sea of even puffs; the engine: towers of same-size balls with
   dark pits and smoky voids, near cloud like snow or rock. For c: part of the recipe's win may be
   its light, which shades a lobe softly where the engine gives each ball its own hard terminator.
   Then, in this order:
   - **a. The far level at 256 m: done** (2026-12-03): the middle level's cells from 512 to 256 m,
     384 x 384 columns (`CLIP_LEVELS`, `src/render/stream.js`: ±49 km, +28 MB, 169 MB to start),
     its handover to the 2 km level at 34 to 44 km (40 to 55 before). First, because it changes
     every far view, and the later pieces can only be judged far in a level that holds 1 km lobes.
     The two near levels' tops now differ by 21 to 31 m at the 90th percentile at the 10 to 13 km
     handover (68 to 73 m before: `tools/world/levels.js`); the trace costs the same (0 to +1%),
     the first frame's bakes about 25 ms more on the laptop; verify passes (the streaming check's
     middle level within 0.02 of a fresh start's). In the views little shows yet (`far`'s sea under
     a tower's shadow where it was lit, the middle sea's heaps a little more defined): the gain is
     for the skin's 1 km billows (c.1). Between 44 and 55 km the 2 km level now stands where 512 m
     cells stood (the archived plan, known issues). No memory tiers or worker pool: nothing asked for them.
   - **b. The shelf, measured: done** (2026-12-03, [tools/shelf.mjs](tools/shelf.mjs)): how much
     of a ring round a tower is cloud at each height, the engine's towers with their sea against
     `mass.mjs`. **The world's towers already stand on the broad body**: 1 to 2.5 km over a tower's
     foot, the ring 3 to 6 km from its axis is 45 to 99% cloud (the survey's towers rising 6 km or
     more, seeds 7 and 3), where the bench's cloud has 32 to 98% at `shelf=2.5`, 14 to 67%
     without it, and the open sea 0 to 9%. So the target traces the world's own mass, with no
     shelf added, and d waits on what the target shows.
   - **The mass, tested: done** (2026-12-04; `out/masstest/`: the sheet, the review and its key): whether the
     bench's builder should take the world's place (`heap`), now that the rule allows it (the
     author, 2026-12-03, CLAUDE.md §2). Its cuts of 2026-11-29 lost in an engine that could not
     show them (512 m cells, its own billows, half the light); here all of that is held equal and
     only the mass changes. The target's four cameras and frames stay as they are, the anchor: the
     world's towers under the recipe's skin, in the tracer's light, at the target's cells, in the
     world's sea, with the towers round them. In each, the target tower's own convective cell is
     taken out (`export-tower.mjs`, a new option: the bubbles of the cell whose towers include it)
     and a bench cloud stands in its place, its foot on the world's sea level there and its top at
     the world tower's (a `mass.mjs` option for the top, its draw kept, so its turrets are sized
     by that height and not stretched): `shelf=2.5`, its best, seeds 7 and 8 (never in a round),
     turned as their own draw turns them. A seed whose cloud would reach within 2 km of a camera
     gives way to the next, a rule, not a pick by eye. Four traces as the target's (about 2.5
     hours), then one blind review as the target's: the photographs first, whole frames before
     crops, real and beautiful, the better picture and the better-built clouds (the light and the
     skin are the same in both), how sure, what gives each away. **If the bench's mass wins**,
     the builder joins the port as d. **If it loses or ties**, the world's builder stays, and what
     the review says it lacks steers rounds on it.
     As run (2026-12-03, `out/masstest/`): the t7 tower is two cells grown into one (the second
     2.2 km off, old, rising 8.4 km), so `--drop-own` takes out every cell with a bubble over the
     tallest top's place (two at t7, one at t3), and the json says where they stood. Seeds 7 to 10
     came within 2 km of t7near's camera, so t7 has seed 11 and t3 seed 12. Previews at 16 samples
     showed the plan's ridge (19 km) puts the near cameras inside its field, 2.5 km from its low
     heaps, looking at a wall: size, not building. And under the rule as changed, the weather places
     the clouds, so d would build each of the world's cells as one of the bench's groups, not each
     as a ridge. So two variants are traced (`engine/swap.mjs`): **the ridge**, the whole cloud as
     planned, and **the groups**, a bench group at each of the tower's cells, at its middle, its top
     the cell's, as old as the cell is far through its life (`mass.mjs`'s `groups`: no line, weak
     thermals, neighbour or crowd; the world's sea and its other cells stand for them). At t3 the
     group's leading turret rises 11.4 km, where the bench's girth reaches its cap (2.4 km) for the
     first time: a narrower turret than the bench's clouds (6.6 to 8.8 km) ever had. The review
     ranked three per scene: the world's tower, the groups, the ridge (eight traces, 5.5 hours;
     the ridge at t3near hung the GPU at `--strip 40000` and ran at 20000).
     **The groups win**: first on the picture in all four scenes (t7near sure, t3near leaning, both
     far a coin toss), first on shape in three (behind the ridge in t7far); real 6.5 against the
     world's 5.4 and the ridge's 5.25, beautiful 6.9 against 5.9 and 5.4. The world's towers came
     last on shape in both far scenes (a drum or block under a skin of bumps, two egg heads of a
     size), second near (a flat shade with lumps stuck on, a straight wall). The ridge lost both
     near scenes, sure (the frame filled by an even haze with lit blobs on it), and was second or
     first far (a fence of turrets of one height, a thumb). The groups' faults: a tall turret too
     slender for its height, a stack of balls (t3, at the girth's cap), a cliff of lumps of a
     size on a sky-side edge, two joined heads near equal; praised for billows of mixed size,
     turrets of clearly different heights and the most varied skyline. In all twelve the same
     fine, even skin of bumps on every tower and a near sea of one-size domes gave the picture
     away first: the skin's work (c), not the mass's. So **the bench's builder joins the port as
     d, a group for each of the world's cells**; one reviewer and four scenes, two of the firsts
     coin tosses, so d is judged again in the world (the survey before and after).
   - **c. The skin** (sessions 2 and 3, the largest change), in two steps, reviewed once both are
     in (the first alone is checked for faults and cost):
     1. the bench's two passes of large billows (`cloud/recipe.mjs`'s `PASSES`, 2.5 and 1 km)
        baked into the near and middle levels (`src/shaders/bake.wgsl`, a second pass over each
        block with a margin, as the sea's slope has; the bake is free, the frame is not), in place
        of `cloudSDF`'s 1280 and 640 m lattices. **Done** (2026-12-07; `screenshots/compare/
        c1-before_vs_c1-after/`, the survey's `c1-before-s7` and `c1-after-s7`, `-s3`): the passes
        as the bench's bake runs them (`src/shaders/chunks/billows.wgsl`: the same alligator noise
        looked up toward the surface, the same numbers), a block's field baked with a margin of a
        column a pass into a scratch volume, each pass from the field's gradient there
        (`src/render/stream.js`; the columns by a window's edge, baked from the far side's, now 3
        deep). Their strength the column data's billow strength over a tower's (1.45), their size's
        weights the lattices' (none on heaps smaller than them). The 2 km level's cells can't hold
        them: `cloudSDF` draws its lattices there still, past 34 to 44 km. The probe's floor moves
        the sea by the same passes, so the flight skims the billows it sees.
        No seams, stair-steps or broken shapes. Every tower a heap of large smooth billows where
        the lattices made popcorn, the near sea broad smooth swells (a few frames read as dunes,
        towers as thumbs or a stack of balls): the bench's cloud without its domes, nothing yet
        between 1 km and the 320 m domes. The finer domes still gather on the undrawn lattices'
        caps, blotchy on some near mounds; past the 34–44 km handover the far towers keep the
        lattices' beads beside smooth near ones. The two near levels' tops, read back from the
        GPU, part by 32 to 44 m at the 90th percentile at the 10–13 km handover (26 to 39 before).
        Cost (`tools/cost.js`, the laptop): the trace −21 to −37% (the billows left at render time
        rise 80a + 240 m over the large shapes in place of 400a + 160: the skipping comes closer),
        the sun map −9 to −49%, the first frame's bakes about twice (~330 ms against ~165), no
        frame over 50 ms streaming at top speed, +2.3 MB; the build 255.9 KB of its 256 KB budget.
        The floor's billows draw the sea in as much as out, where the lattices only raised it: the
        scripted `skim` now dives ~450 m and through a tall heap (flown into by design), and the
        flight check judges it by the floor's distance, logged since; the other flights are the
        same. Views placed by pose beside a near cloud (`past`, `gap`, `entry`, `exit`) lost it:
        new poses after d. (the archived plan, known issues.)
     2. the packed domes at render time (`page/shaders/chunks/medium-field.wgsl`'s `domeLift`:
        from 440 m in four sizes at 0.85 of their cell, drawn in by their mean, the smaller on
        young crowns, youth the engine's liveliness `sh.z`), in place of the 320 and 160 m domes and
        the detail volume's 128 to 32 m ones. Each size fades toward its mean with the pixel's
        footprint, and the largest follows the nearest bubble's billows (`sh.y`), so the sea's small
        heaps carry no domes bigger than themselves. They are read from a tile (`dome-tile.wgsl`),
        turned as the detail volume is, in place of `tShape`, which step 1 leaves idle (the trace
        stays at 16 textures). The detail volume stays for the fray and, near the camera, the
        domes under 36 m. **Done** (2026-12-07; `screenshots/compare/c1-after_vs_c2-after/`, the
        survey's `c2-after-s7` and `-s3`): `cloudSkin` (`src/shaders/chunks/cloud.wgsl`) lays them
        on every level's large shapes, their normal from the level's field (three taps), from the
        bench's tile (`src/shaders/noise-dome.wgsl`, with mip levels) turned as the detail volume
        is. Changed from the bench, each for a fault seen in the engine:
        - three sizes, 440, 191 and 83 m: each cost about a fifth of the trace, and the 36 m one
          gave way (near the camera the detail volume's 32 to 8 m domes stand in for it);
        - looked up halfway to the surface: on it, as the bench's, a dome is a cap on an upright
          wall, which the tile's interpolation fluted (the near sea read as eroded rock: the
          bench's soft 30 m edge hid it); at the point itself, slices of 3D noise;
        - each fades from 10 pixels a cell to 5 (from 4 to 2, as the old flatter domes did, these
          were grain in flight 3 to 4 times the old skin's); read at the mip level of the
          footprint (at full detail the reads scattered over the tile and doubled the trace);
        - the sky light's openness tap reads the large shapes (that far out the skin is another
          slice of its domes: dark disks on shaded domes), and the sun map draws no domes (a slab
          baked from the middle level kept that level's dome shadows, twice as unlike the near
          level's: the streaming check).
        `tShape` is gone: the 2 km level draws the large billows from the tile in its place
        (`farBillows`: the tile's heights mapped to the alligator noise's spread and mean). The
        probe's floor lays the skin on the sea with the sea's normal, and takes the exact
        distance within the lift's reach (its bound, as high as the domes rise, slowed the dive
        from the start at once). Towers heaps of round domes, the sea fields of round puffs; past
        ~25 km no domes. The trace −2 to +22% against c.1 (8 to 24% under the trace before the
        port), the sun map −7 to −19%, 164 MB to start against 171 (the tile with its mips 9.6
        MB, the shape volume was 16.8), the build 256.0 KB of 256. Grain in flight about 1.5 times the old
        skin's, `down` 2.2 times. Flights: climb, weave and turn the same; the dive gains +54 m/s
        (+28 before: c.1's floor already slowed it), the skim keeps 49 m over the floor's sea.
     Everything that reads `cloudSDF` sees the skin: the trace's skipping bound (the domes now
     move the surface in as well as out), the light march and the sky's taps, the sun map, the
     probe and the flight. If the trace goes over its budget, the finest size gives way first.
     **Reviewed, c.1 and c.2 together: the skin lost** (2026-12-07): one opus reviewer, the
     photographs first, twenty scenes (the first eight frames of each seed's survey, `c1-before-s7`
     and `-s3` against `c2-after-s7` and `-s3`; `start`, `skim`, `tower`, `far` of `c1-before`
     against `c2-after`), each pair under letters drawn per scene. The engine before c.1 won 19 of
     20 (12 sure), real 5.5 against 3.3, beautiful 5.9 against 5.1; the skin won one scene (seed
     3, the fifth tower), leaning. What gave the skin away: round
     domes of one size everywhere, nothing nested (popcorn, marshmallows, grapes, a cobbled near
     sea), and each lit alike, a crisp terminator and crescent on every ball, so the light shows
     the repeat; a navy shade the bird vanishes in. What the old skin kept: billows nesting at
     several sizes on sunlit tops, ragged misty edges, no size repeating; its faults: near and in
     shade snow, ice or rock, smooth featureless drifts, no middle scale. In both: the handover's
     lattice on far towers (scenes 5, 13: past 34 to 44 km), drum-like tower bodies.
     **Why** (2026-12-07; `screenshots/why-c2/`: the engine at the target's cameras, `t7near` and
     `t7far`, beside the tracer's frames of the same tower): the engine draws the bench's domes as
     the bench made them (its normals: a carpet of round domes), but not as the tracer lights them.
     - The light, first. Step 1 found the engine's medium and a softer edge alike in the exact
       light, so the outline is not it: in the tracer light scatters on through a dome into its
       neighbours, the shade between domes stays luminous and each terminator is broad, so domes
       merge into one mass; the engine lights a point by one march toward the sun and fitted
       terms, so each dome gets its own hard terminator and dark crescent (step 4c: on a whole
       tower half the reference's light, a quarter to a third in its shade).
     - The numbers ported were the tracer's: 0.85 of their cell high, raised there because its
       light softens them. The surface renderer, a crisp body in an approximate light as the
       engine is, in which every shape round was judged, has them 0.45 high, in five sizes, their
       rows bent (`domeBend`), darker low between them (`domeShade`), fine billows under the
       smallest (page/surface.js, `SKIN`). In the engine at 0.45 the tower is one mass with a
       crust of domes again, the near sea no pile of balls (`t7-height.png`).
     - Detail under a few pixels: the tracer draws every size everywhere and averages hundreds of
       samples a pixel, so domes 1 to 5 pixels wide are a fine cauliflower grain; the engine, a
       sample a pixel of a half-size trace, fades them (kept, they flicker), so at 10 km only the
       two largest are left and past ~25 km none (`t7-fine.png`: kept to 1.5 pixels, the far
       towers' texture comes back).
     **From here** (the plan the author took, 2026-12-07), in two tracks:
     3. **c.3, the surface renderer's skin** (cheap, most of the shape back): its numbers in
        place of the tracer's, the domes 0.45 of their cell high, as many of its five sizes as the
        grain in flight and the trace's cost allow, its bent rows, its shade low between domes, its
        fine billows under the smallest. Judged as c.2 was: the views and the survey before and
        after, the grain, `tools/cost.js`, then a blind review against the engine before the port
        (`c1-before`), each pair under letters drawn per scene. **Done** (2026-12-07;
        `screenshots/compare/c2-after_vs_c3-after/`, the survey's `c3-after-s7` and `-s3`):
        `cloudSkin` (`src/shaders/chunks/cloud.wgsl`) has the surface renderer's skin:
        - the domes 0.45 of their cell high, all five sizes (440 to 16 m). Each fades as its
          cells shrink from 8 pixels of a 270-row trace to 4, then keeps 0.35 of its height down
          to 2 pixels, so the far towers keep some texture. The bench fades them from about 4 to 2
          and averages the rest over many samples a pixel. Fading from 6 to 3 pixels, the grain in
          flight was 1.4 times c.2's.
        - the rows bent in the tile's bake, so they cost nothing at render time.
        - the sky's light 0.2 less low between the domes, from the relief the skin records (`gRelief`).
        - the fine billows: the bench's alligator noise in the detail volume's two free channels,
          28 m high on cells of 225 and 90 m and 14 m on 33 m, read in one fetch near the camera
          and two very near. They replace c.2's domes on domes (the stand-in for the fourth size).
        - the light's march toward the sun sees only the two largest sizes and no fine billows,
          as the bench's does (its `domeLite`; here `gSizes`). A smaller dome is lit by which way
          it faces (the sky's light, the shade between domes), not by its own shadow. With every
          size in the march each dome got its own terminator again, and the trace cost 13 to 32%
          more than c.2's (at 3 pixels, 30 to 47%). The trace's `rel`, the faces of bulges over
          5 m, now compares like with like: the march is handed its start in its own field (the
          skin records how far the sizes it leaves out move the surface, `gSmall`).
        The sun map draws no domes: each bake sets `gSizes` to 0. Its lod floor, which did that
        before, let the tail's 440 m domes back in (the streaming check's sun map 0.159 against
        its limit of 0.12; 0.082 now, as c.2's). The build drops the shaders' comments
        (`tools/wgsl.js`, the frames byte-identical): 200.3 KB of its 256 (259 with them).

        Cost (`tools/cost.js` against c.2): the trace +5 to +12%, so 2 to 19% under the trace
        before the port; the sun map −11 to −20%. Grain in flight about c.2's: `giant` 1.53%
        against 1.27, `down` 2.90 against 2.94, `close` and `tower` lower. At rest `high2`
        shimmers 0.517% (c.2: 0.46; the limit is 0.5): far sunlit rims toward the sun, which the
        tail adds to. Flights: climb, dive, weave and turn are the same; the skim parts by up to
        94 m (the floor's flatter domes) and keeps 80 m over the floor's sea; `reach` parts by
        18 m.

        What shows: the towers one mass with a crust of domes at several sizes, the near heaps
        broad masses rather than balls (`away`, `side`, `high2`). Still: the middle sea's 440 m
        domes read as cobbles where the smaller have faded (`t7far`), and the far towers are
        smoother than the old skin's cauliflower.

        **Reviewed: the engine before the port still wins, narrowly** (2026-12-07; the same
        twenty scenes and reviewer brief as c.2's; `keys/` outside the reviewer's folder).
        - The engine before c.1 won 12 of 20 (9 sure), c.3 8 (2 sure).
        - Real 4.95 against 4.40, beautiful 5.70 against 5.65. c.2 had lost 19 of 20, real 3.3
          against 5.5.
        - The reviewer told them apart at once: the old skin as fine billows, c.3 as smooth
          lobes.

        c.3 won in shade and backlight close to cloud, where the old skin's fine detail turns
        crunchy (foil, crust, grimy specks, crater rings). What still gives it away, shape first:
        - towers of a few large smooth lobes with no small billows, read as balloons, loaves,
          drums or thumbs (nine scenes): the detail under a few pixels faded out.
        - a sunlit near sea quilted with dark crease lines, read as a mattress, cobbles or dough
          (six scenes): the 440 m domes on the sea, which the bench's deck never carried.
        - plates and ledges with hard, lit lips (four).

        The light only through them: dark creases and satin highlights read as solid. The old
        skin's faults: popcorn of one small size coating whole towers, crunchy in shade. In both:
        the handover's lattice on far towers, drums far off. The reviewer's one fix, for the
        better of the two: billows in a hierarchy of sizes with broad calm areas between, the
        finest soft. That is c.3's hierarchy kept down to the pixel, where it now fades.
     4. **Then the light toward the tracer's** (e, below; the bigger gain, the longer road,
        several sessions): the engine's light held to the tracer's frames (the target's cameras,
        `tools/like.mjs`, the light's reference, `tools/light/`): light that reaches the shade
        between domes and broad terminators, the light a tower's body carries (step 4's left:
        likely baked once along the sun's way, as the sun map is, the bake being free), and detail
        under a few pixels kept as what it does to the light (brighter tops, darker creases) where
        it now fades to a smooth surface. Not a softer outline (step 1). The trace has room: 2 to
        19% under its cost before the port after c.3, on the laptop's NVIDIA (integrated graphics
        unmeasured).
     d comes after c.3, so it is judged under the skin it is made with; the light (e) after d,
     unless c.3's review finds the light is what still gives the skin away, when it goes first.
     c.3's review names shape before light: by this rule d would be next. **Decided instead**
     (the author left the order to the session, 2026-12-07): **c.4, the skin finished first**, as
     the skin is on every pixel and the branch looks worse than before the port. d waits until the
     skin beats the engine before the port in the same review, or the review names light first:
     - the sea's skin as the bench's deck: the domes kept to heaps and towers, the open sea
       keeping the fine billows;
     - detail under a few pixels in the light (e's third part, brought forward because the
       review named it): a size that fades out of the shape stays in the light, its relief read
       at the footprint's mip level brightening tops and darkening creases, so far towers keep
       their cauliflower without the grain of domes drawn under a pixel.
     Then the same review against `c1-before`. If c.4 wins, d, then e. If it still loses, its
     review decides as the rule above: d if it names shape first, e if it names the light.
     **c.4, built** (2026-12-15, then reverted;
     `screenshots/compare/c4-before_vs_c4-after/`, the survey's `c4-after-s7` and `-s3`):
     - the detail in the light (`detailLight`): at the trace's lit samples near the surface, the
       sizes fading out of the shape read at the footprint's mip level, down to cells of about a
       pixel. Faces falling toward the sun brighter, those rising toward it dimmer (a second read
       0.3 of a cell along the sun's way over the surface, as `rel` for the bulges the march sees),
       crowns brighter and creases dimmer (1.0 in the sun's light, 0.4 in the sky's); the sun's light
       kept to 0.6–1.6 of itself, the sky's to 0.7–1.4. Too faint to see at half these. At twice the
       slope and down to 0.3, the sunlit towers were mottled with blue-grey cracks; with the sky's
       creases at 1.2, the shaded sea was gritty, rock or sand.
     - the sea: the towers' footprints in the column data's B (the fine billows' strength there had
       no reader since c.3), the 440 m domes whole on the towers and half as high on the open sea.
       The bench's deck, no domes on the sea, read as smooth drifts of snow crossed by the large
       billows' creases, and the skim lost its billows. Without the 440 m alone, the smaller sizes
       stood as popcorn on smooth masses beside the towers. The sea's heaps are no line to draw
       either: near the start they cover 70 to 86% of it.
     Cost (`tools/cost.js` against c.3): the trace +7 to +14%, of it the sea's change 1 to 4%;
     worked out in `cloudSkin` (for every sample in cloud, a branch in every caller) 13 to 22%. The
     detail was the code more than its reads: with no texture reads at all it still cost 4 to 7%.
     Grain in flight about c.3's (`giant` 1.40% against 1.53, `down` 2.59 against 2.90, `high2`
     2.09 against 1.95); at rest `high2` 0.584% (0.517), `sun` 0.263 (0.186), far rims toward the
     sun and the middle sea, part of it the sea's change (`high2` 0.530 with it alone). Flights as
     c.3's but the skim (31 m). In the quick looks the middle sea lost its quilt and the far
     towers gained a texture.
     **Reviewed: lost, worse than c.3** (2026-12-15; the same twenty scenes and brief, one opus
     reviewer). The engine before the port won 16 of 20 (8 sure), c.4 4 (1 sure); real 3.70
     against 5.10, beautiful 5.25 against 5.95 (c.3: 8 won, 4.40 against 4.95). What gave it away,
     shape first:
     - a cellular crust on near and middle surfaces: bread, sandstone, cracked mud, a quilt (seven
       scenes). The detail's creases, drawn in the light where the domes faded out of the shape, read
       as cracks in a solid, not as billows.
     - large forms still smooth: eggs, dough, snowmen, rock spires (eight). The far towers' texture
       hardly showed at the review's 640 x 360.
     - the sea's large billows bared into sharp-rimmed ridges, a mountain range (three): the half
       height took the sea's cover off them.
     - in the light: grazing gold on the crust the colour of rock or bread, shade mottled like stone.
     c.4 won where the engine before the port melts a face into wax (04) and three close calls. The
     reviewer's one fix, for the better of the two: towers of a few large turrets each carrying
     smaller billows, where one size of billow covers them now. **Reverted**: the branch keeps c.3.
     By the rule above the review names shape first, so **d is next**, under c.3's skin: what both
     reviews ask for (turrets carrying billows, broad calm areas between) is the builder's. The light
     on the skin (e) after it: detail under a few pixels, if tried again, as light that spreads
     (the tracer's luminous creases), not as creases drawn on.
     (The set's files carried their dates, one variant's a week older than the other's; the
     reviewer saw it, judged by the images, and grouped two scenes against the dates. A set's
     frames get one date from now on.)
   - **d. The builder** (the mass test won; sessions 4 and 5, after c, so it is judged under the
     skin it was made with): a group of `mass.mjs` for each convective cell, in place of `heap`'s
     tower (`src/world/thermals.js`; both give the same ellipsoids), as `swap.mjs --groups` built
     them: at the cell's middle, its leading turret's top the cell's (its pulse: the equilibrium
     level, the ceiling), its age from the cell's life, the group's five to nine turrets, their
     shoulders, billows and lobes, the broad body under it (`shelf=2.5`) and its rim. The weather
     places the groups, so the bench's line, weak thermals, loose neighbour and crowd stay out
     (the cells the outflow sets off and the sea's heaps stand for them). What d designs: the lean
     and turn from the wind's shear (the bench draws them), the girth from the cell's strength
     (the bench's cap of 2.4 km made t3's 11 km turret a stack of balls: broader feet and necks
     under tall turrets, the reviewer's fix), the tops' spread within a group (two heads near equal
     at t7), the seed from the place. The world's tests hold (top-heavy, leaning, the first tower
     ahead of the start), the rising air and the towers' summaries (`towersNear`: the presets, the
     survey, the spawn draw) follow it, and the fingerprint is written again; the survey before
     and after, a blind review against the target and the mass test's frames.
     **d, built** (2026-12-15; `src/world/group.js`; `screenshots/compare/c4-before_vs_d-after/`, the
     survey's `d-before-s7`/`-s3` and `d-after-s7`/`-s3` at c1-before's poses, the target's cameras
     `d-before-t7near` ... `d-after-t3far`; the variants' files and the reviews' keys in
     `screenshots/session-tools/d/` and `screenshots/keys/`). A cell whose tall pulses stand 1 km or
     more over the sea is a tower of the bench's turrets at its middle. `heap` still runs, only for
     its height: the weather decides how high a tower stands, how old it is and how it dies, as
     before. What d designs, and how it came to that:
     - **The bench's group as it is lost in the engine.** Ported faithfully (v0), every cell's tower
       was a thin beaded spire: pawns and chess pieces far off, a pencil at t3 (the mass test's own
       fault). An early blind round (8 scenes, the target's cameras and four views, heap, v0 and a
       broader v0): heap first in 5, v0 in none and last in 5. In the tracer only the target tower
       had been a group; here every cell is. And a world tower is as broad as the bench's whole cloud
       of groups, not one of them (the archived plan, 2026-11-29: size): heap's towers measured 8.1, 6.9, 6.9
       and 4.2 km wide at 15, 40, 65 and 90% of their rise, v0-like groups 7.5, 5.1, 4.8 and 1.8.
     - **So a strong cell is a few groups** (one to five by P, 1.4 P apart, round the lead at 0.6 to
       0.86 of its height); in each the turrets step down from the lead to the foot, the lower the
       farther out, most of them over half its height; each turret narrows from a broad foot (a
       tall one's broader) to its head; the lead carries four to seven turrets high on its shoulders
       (alone its head was a spire from afar); a small group's turrets are broader for their height.
       Now 9.0, 6.6, 5.7 and 2.7 km wide: heap's breadth below, narrowing upward. Lean from the
       shear (0.04 to 0.18 m a metre, to 0.35 in the most sheared air, toward its turn), the girth's
       cap from P (2.4 to 3.4 km), the second turret clearly lower (0.62 to 0.85), the seed the
       cell's. A second round (13 scenes, heap against two of these): a tie (7 to 6), heap credited
       with whole-tower proportions, the groups with turrets: what the last steps were for.
     - **The far level**: its 2 km cells eroded the groups' billows (their towers there 0.72 of the
       middle level's height). Grown to half a cell, every billow passed the level's size cut and a
       block gathered up to 16,000 bubbles (heap's: about 1,000; the stream keeps 8,192 and drops
       the rest without a word), so there a main turret is one or two bodies round its stack and its
       head, the lead's head grown over its shoulder turrets, the small ones left to the feet: the
       towers' rise there 0.95 to 1.02 of the middle level's (heap's 0.88 to 0.99), the fullest
       block 3,800 (seed 11). The stream's limit is 8,192 now (the middle level's fullest, 6,126).
     - **Cost on the CPU**: a tower has about 240 bubbles where heap's had 56 (8 times in all), most
       of the time spent seating the lobes and the rim (bounding spheres prune that search now, and
       a grid finds the buried and the adrift). The spawn draw tries a fifth place, to the right, for
       a broad tower whose left edge the others put across the sun (seed 13 held at none). It takes
       0.2 to 1.4 s where it took 0.06 to 0.27 (seed 13: 4.5 s), in the worker while the pipelines
       compile. Seed 7's start moved: the views by preset show another stretch of the world.
     Measured (the views at the new start, so not like for like where they stand by preset): every
     view within its limits, `high2` no longer warning (0.318%, at another place); the trace −12 to
     +5% against c.3 (`tools/cost.js`, `screenshots/cost/d.json`), the world's bakes over 200 frames
     +0 to +24%, the sun map −5 to −22%. The flights start 389 m apart (the start moved); `reach`
     meets the first tower's rising air at 116 s, 7.6 km out, over 10 m/s for 74 s, 8.8 km up at
     360 s (before: 126 s, 8.2 km, 91 s, 9.2 km). The far level agrees with the middle one: the big
     towers' rise there ×1.01 to 1.02, the small ones' ×0.95 (`tools/world/levels.js`). The flight
     check's `skim` now flies in the old start's world (`?weather`, `tools/flights.js`): the new
     start's sea has no heap under its dive, and it met no cloud; there it goes 168 m into the heaps
     and keeps 80 m over the floor's billows, as with c.3. **The page starts later**: the canvas at
     7.1 to 7.3 s in the player check, where it came at 3.7 to 3.8 s (the branch before d, the same
     day). The first frame waits for the
     world round the start, grown in the worker: in Node on the desktop 6.2 s for the three levels'
     windows and the draw, against heap's 2.9 (7.5 before two cuts that keep the world as reviewed:
     the far level builds no grid to seat lobes it doesn't seat, and a bubble is tested as burying
     another only where its bounding sphere reaches). `npm run verify` passes. At top speed, alone,
     no frame over 50 ms (0 of 5,941, as before d), but the patches of domes round the bird take
     4.1 s to come where they took 0.8; under verify's load (other pages beside it) 22 to 26 frames
     over 50 ms, the longest 1,068 ms (the branch before d not measured so). The worker does about
     five times the work: on a weaker CPU, a risk to watch with `?bench`.
     **Reviewed: d wins** (2026-12-15; one opus reviewer, two ways only, d against the branch before
     it, the same skin and light, judged on how the towers are built: the skin will be reworked, the
     author, 2026-12-15, so no anchor from before the port). Twenty-one scenes: the first eight
     survey frames of each seed, the target's four cameras, `start` at the old weather (`skim` left
     out: its frame for d, taken with that weather in place of its own, was inside a cloud). d first in
     13 (6 sure), heap in 7 (1 sure), one tie; built like real cloud 4.67 against 4.10, beautiful
     5.86 against 5.10. d won near (t7near, close survey frames), at middle distance and at the
     start; heap kept t3near and, a coin toss, t3far. (As in the mass test, the reviewer's own
     sorting of the scenes into two ways mixed them up, and counted 10 to 10: the decoded rankings
     are the result.) What still gives d away: towers of stacked billows of one size, far off thin
     spires in rows of similar height, straight-sided thumbs, too little mass for the height. The
     reviewer's one fix: every turret ending in its biggest, roundest billow, a head as wide as the
     turret, the billows shrinking downward and outward from it, where d's taper narrows a turret
     to a point. What gives heap away: bald domes and loaves far off, drums with flat tops, heads
     wider than their necks. d was planned for two sessions: the second has that fix to build (the
     heads), then e.
     **d's second session: no build beats d** (2026-12-20; the variants' `group-*.js`, d2's
     `d2.patch` and the rounds' results in `screenshots/session-tools/d2/`, the keys in
     `screenshots/keys/d2-*`). One opus reviewer a round, the photographs first, d as committed
     beside the variants, judged on the build; three early rounds of 13 scenes (the target's four
     cameras, `start` at the old weather, four survey frames a seed), each trying the last one's fix,
     then the full round of 21 as d's:
     - **The heads**, d's fix: each turret a column ending in its widest, roundest billow, the
       billows under it smaller (h1); broader heads, the billows growing toward them so no neck
       shows (h3). **Lost**: d first in 7, h3 in 5, h1 in 1; built 4.69, 4.15, 3.85. At middle
       distance and far each head read as a ball set on its tower (snowmen, pawns, eggs); they won
       only close up. h1's towers were too top-heavy for the test besides (2.0 of 1.8).
     - **A heaped body**, that round's fix: round each group lower turrets out to 0.42 to 0.56 of
       its height, the farther out the lower, crowded to one side, with fewer lobes and rim
       swellings (h5; h6 farther and more); a tall tower built at least as a middling cell's (a
       weak cell's 9.6 km tower was 3 km wide, a finger); shoulder turrets lower, leaning out less
       (they hung over the air as arms). **A tie**: d first in 6, h6 in 4, h5 in 3; built 4.15,
       4.08, 4.15; far off the three differ in 5 to 9% of the pixels.
     - **Crowns**, that round's fix (small tight billows crowning the top): four to six lobes, 0.33
       to 0.52 of the head, over each head, on d (h7) and on h5 (h8). h8 first in 8 (five coin
       tosses), h7 in 3, d in 2; built 4.35, 4.19, 4.0; h8 over d 9 to 4. h7 and d the reviewer
       could not tell apart.
     - **d2, h8 made whole**: the crown on the head's top and the head a fifth of itself lower (a
       weak cell's tower was a mushroom for the test, seed 18's top over the ceiling), each turret of
       the heaped body one body in the far level (its blocks came to 7,095 of the stream's 8,192), a
       sixth place for the spawn draw (seed 4's broader first tower failed the five). **The full
       review: a tie**, 10 of 21 each and one coin toss, built 4.19 against d's 4.05, beautiful 5.38
       against 5.52; d2's one sure win the start. At 48% more bubbles a tower (p50 352 against
       238), the first frame's world work +15% (7.1 s in Node against 6.2), the middle level's
       fullest block 7,363 (seed 10; d's 5,316: the stream's limit would have to rise). **d stays.**
     What every round names first, in every variant: towers coated in billows of one size, stacks
     of equal balls, with no big ones carrying smaller (popcorn, dough, rock up close); far towers
     like rock (flat faces, sharp edges, cones, tombstones); towers alike in height and spacing
     (chess pieces); every edge equally crisp, nothing old. Moving bubbles moves the reviewers'
     picks within coin tosses: these are the skin's and the light's. At middle distance the
     builder's billows and the bake's passes (0.5 to 2.5 km) stand with nothing between them and
     the domes, which fade there (c.3's finding); far off the far level draws smooth large shapes,
     each lit with a crisp terminator. The rows are the weather's. So **e is next**, and with it
     the sizes under a few pixels. (Review tooling: the full review of d drew its letters by a
     hash's lowest bit, which is the parity of a scene name's odd characters, so no salt could
     balance them; a higher bit since.)
   - **e. The light on the skin** (c's track 4, above): the engine's profile stays (step 1; the
     outline isn't why the domes read as balls); over the domes, the light's reference
     (`tools/light/reference.js`, `npm test`) and the near views (`close`, `skim`, `past`, `gap`),
     with the light a tower's body carries (step 4's left) moved here from after f.
     **e.1, the light through the large shapes: done** (2026-12-20; the variants' frames
     `e-<name>-*` and their sheets in `screenshots/session-tools/e/`, the keys in
     `screenshots/keys/e1-*`, `e2-*`; the survey's `e-e1-s7`, `-s3` at c1-before's poses).
     - **Why the skin read as plaster.** Taken apart (`?dbg=5..7` at the target's near cameras and
       `close`), each of the light's three parts (the sun's low orders, its diffusion, the sky's)
       shaded every lobe on its own, a ball with its dark crescent, and the diffusion drew thin
       black lines where lobes met: each was taken through the skin, by every dome's depth and
       facing. In a cloud light spreads ~100 m between scatterings (σ 0.07, g ≈ 0.85), so a dome's
       crease and its shaded side are lit as the body under them is.
     - **So the light march takes a second path through the large shapes alone**
       (`chunks/cloud.wgsl`, `lightPath`), moved to pass through the point at its depth under the
       skin and fading back to them over 250 m: the diffusion's depth and facing, and the octaves
       past the first, come from it; single scattering keeps the domes' shadows. Without the move,
       where a dome rose out of the large shapes or sank in, the diffusion switched in flat patches
       with hard edges (leg 2's decals, back on the sea's heaps).
     - **Under that light the tracer's taller domes work on the towers**: 0.85 of their cell (c.2's,
       which the old light made a pile of balls) read as a heap of billows of several sizes. On the
       sea they were foam, so there c.3's 0.45 stays, by the height over the sea's surface (200 to
       900 m). Kept to the pixels they fade at now (4 of a 270-row trace).
     - **Tried and dropped**: the diffusion 1.6 and 2.2 times the octaves (lit faces burnt to cream,
       the towers' shade hardly lighter: most of it is other clouds' shadow); the sky's facing taken
       4 times farther up and the facing wrapped (milky, the relief gone); the taller domes drawn to
       2.5 pixels (below); the move taken from the march's first step, 5 m toward the sun, in place
       of a read at the point (1 to 2% of the trace saved, the grain at near sunlit edges toward the
       sun doubled: `skim`'s centre 2.15% against 1.11).
     Three blind rounds, one opus reviewer each, the photographs first, letters drawn per scene:
     - **13 scenes** (the target's four cameras, `start` at the old weather, four survey frames a
       seed): d as committed, the light alone (B2), the light with the taller domes everywhere drawn
       to 2.5 pixels (I). I first in 8 (all leaning) and last in 4 (the sea as foam); B2 first in 3,
       never surely last; d last in 6. Real 4.1, 4.8, 4.9; beautiful 5.5, 6.3, 6.3 (d, B2, I).
       What the reviewer called crust was d, smooth was B2, billow was I.
     - **the same 13**: B2, the taller domes on the towers alone drawn to 2.5 pixels (J) and to 4
       (K). J first in 6, B2 in 4 (last in 7), K in 3; real 4.5, 4.9, 4.8 (B2, J, K). K is kept: J's
       grain in flight is 1.3 to 1.6 times K's (`giant` 1.33% against 0.95, `tower` 1.28 against
       0.89), K's near d's (0.72, 0.82).
     - **the full review, as d's** (21 scenes: the first eight survey frames of each seed, the
       target's four cameras, `start`): **e.1 wins**, first in 14 (5 sure), d in 7 (none sure);
       real 4.86 against 4.29, beautiful 5.81 against 5.24. d kept four of seed 3's survey frames
       and t7far, where e.1's sea read as bright ovals (leopard spots), a shaded heap as grapes, a
       shaded mound flecked with sunlit spots. (Its frames had the move taken 5 m on, the build
       committed takes it at the point as K did: t7near's stills differ in 1.4% of their pixels by
       more than 2 levels.)
     Measured (the views against d's, `screenshots/compare/d-after_vs_e1-after/`): where a frame is
     mostly shade, lighter (`side` under luma 96 in 34.8% of the frame, now 14.2%; its shade (76,85,109)
     now (86,96,123)); `giant`'s tower a heap of billows, its lit face's contour rings gone; the far
     towers on the horizon pale cones as before. Grain in flight lower where the light alone changed
     (`start` 0.49% → 0.36, `down` 2.11 → 1.70, `close` 0.54 → 0.43), higher on the towers' taller
     domes (`giant` 0.72 → 0.95, `tower` 0.82 → 0.89, `far` 0.34 → 0.56) and near the camera toward
     the sun (`skim` 0.38 → 0.53, its centre 0.18 → 1.11; `entry` 0.26 → 0.49; `backlit` 0.39 →
     0.51), where the sunlit edges of near heaps crinkle: single scattering alone draws the domes'
     shadows there now (the light alone did most of it, B2's centre 1.07). At rest `high2` 0.263%
     (0.318). The trace +11 to +17% (`tools/cost.js`, `screenshots/cost/e-K.json`: `start` +17,
     `sun` +16, `side` +14, `tower` +16, `high2` +11, `close` +14), of it the light about 8 (B2
     alone: `e-B2.json`) and the taller domes' wider shell the rest; the sun map and the bakes
     unchanged. Flights: climb, dive, turn, weave and skim fly the same heights as before (`skim`
     identical); `reach` parts by up to 4 m (the first tower's taller domes in the probe). `npm run
     verify` passes; under its load the top-speed check had 29 of 5,606 frames over 50 ms, the
     longest 1,800 ms (283 in a run before; d's 22 to 26, the longest 1,068). The world is as it was
     (its fingerprint).
     What every round still names first, in this order: **creases drawn as thin dark lines**
     (rings round every dome of the sea's heaps seen at a grazing angle, veins on lit faces: the
     packed domes meet in V-shaped creases, the shape's and not the light's: turned off one at a
     time, neither the domes' shadows, the bulges' faces near the camera, the sky's tap above nor
     its shade low between domes took them away); **the shade too dark or muddy** (navy seen from
     above, brown or olive in a tower's core toward the sun); **light breaking into spots** (a rim
     on every billow inside a backlit outline, glossy spots, flecks); lit faces one flat peach; and
     of the shape, one size of billow everywhere and the sea's broad tops tiled. **Next in e**: the
     creases (the domes' V a soft hollow, in the tile or where the domes meet), then the shade (the
     light a tower's body carries in place of the gain, and its colour), then the sizes under a few
     pixels; the far towers (rock, the handover's lattice) with them or after.
     (Review tooling: in the full review the letters fell in blocks, d X for all of seed 7's frames
     and Y for all of seed 3's. Bit 13 of the FNV hash hardly hears a name's last characters; the
     reviewer picked each letter about equally within each block. The scripts mix the hash first
     since.)
     **e.2, the sun's light through the large shapes, the domes' own light: done** (2026-12-21;
     the variants' frames `e2-<name>-*`, their sheets and scripts in `screenshots/session-tools/e2/`,
     the key in `screenshots/keys/e2r1-key.txt`; the review's frames `e-base-*` (e.1), `e-U8-*`,
     `e-KT8-*`).
     - **Against the path tracer, like for like** (step 4c's tools on the target's t7near tower as
       the world builds it now: `prototype/out/like-e1t7/`): the tracer's light on the tower runs 2.8
       times from its darkest tenth to its brightest, e.1's 7 times; by distance the sun's light in
       red and green 1.6 to 1.8 times the tracer's, the sky's blue as its. And at full size the
       tracer's tower is cauliflower down to its smallest domes where e.1's is smooth lobes, dough:
       the sizes the light's march leaves out showed only by their outlines, and under 4 pixels
       faded. (The same at `giant` failed: the export's reach left out the near tower that fills the
       frame.)
     - **The veins round every billow** on a sunlit tower (`giant`; the creases' dark lines of e.1's
       review, on the towers) were the octaves' shadow of the clouds past the point's own: taken
       from the march through the skin, the next dome cast it (`?dbg=5` drew them; the diffusion and
       the sky's light didn't).
     - **So**: all of the sun's light through the large shapes (`chunks/cloud.wgsl`: `lowOrders` by
       `ownL` and `otherL`; the sun map looked up as surely inside as their path is); the sun's gain
       1.08 (1.8); the diffusion falling with depth at 0.03 where a slab's is 0.11 (`DIFFUSE_FALL`:
       light diffusing in from the sunlit faces around reaches deep into a whole tower; outside
       `tools/light/model.js`, as the gains); and the domes' own light (`gLumps`): the sizes the
       march leaves out, and what fades of the two it sees, light a face's first metres by how far
       they stand out of their mean, read at the pixel's mip, until a cell is 1.5 pixels. On the
       target's tower the light is now 0.8 to 1.4 times the tracer's from its darkest tenth to its
       brightest, by distance 0.9 to 1.2.
     - **Tried and dropped**: the sun's light ×0.5 with the sky's ×1.2 to 1.5 (nearest the tracer in
       the shade, but the frames lost their gold: `side`'s shade powder blue, `down`'s lit lobes
       pink); each remaining term that lights a dome on its own turned off (the edge's leak, the
       powder, the bulges' faces near the camera, the sky's facing by the large shapes and its shade
       between domes), a profile three times softer and creases three times rounder in the tile
       (the veins stayed through all of them; each changed little); the domes' own light from the
       two largest sizes too (balls with dark creases again) or at twice the strength (crumpled
       paper, blue creases); every size of dome on every face, the crown rule dropped (the reviewer
       saw it as a twin of the build kept, and grain near the camera rose: `under` 0.10 → 0.37%,
       `close` 0.43 → 0.64).
     - **Reviewed blind** (one opus reviewer, the photographs first, the 21 scenes of e.1's full
       review, three ways: e.1, the new light with every size everywhere, the new light with the
       crown rule): the new light first in 16 of 21 (8 each), e.1 in 5; real 4.86 and 4.76 against
       4.19, beautiful 5.57 and 5.62 against 5.52. e.1 kept near frames full of sunlit cloud, where
       the domes' own light broke into spots. The crown rule is kept.
     Measured (`screenshots/compare/e1-after_vs_e2-after/`): grain in flight lower in nearly every
     view (`start` 0.36 → 0.26%, `skim`'s centre 1.11 → 0.08, `entry` 0.49 → 0.22, `giant` 0.95 →
     0.55, `high2` 1.18 → 0.83, `mound` 0.52 → 0.23), higher only in `close`'s domes (0.06 → 0.10),
     `belly` (0.32 → 0.35) and `down`'s billows (0.70 → 0.91); at rest `high2` 0.199% (0.263). The
     shade lighter where a frame is mostly shade (`side` under luma 96 14.2% → 5.3%, its shade (86,
     96,123) → (95,105,134); `mound` 36 → 25%). The trace +4 to +6% (`screenshots/cost/e2.json`),
     the sun map and the bakes unchanged. The flights identical. The world as it was. `npm run
     verify` passes; under its load the top-speed check had 31 of 5,728 frames over 50 ms, the
     longest 567 ms.
     What the review still names first: **the shade too dark and too saturated** (navy, cobalt,
     slate like rock, khaki or olive in a tower's core), where the photographs' is a luminous mid
     grey-blue; **creases drawn as marks** (pale spots ringed by dark grooves on the sunlit sea seen
     from above, leopard or cobblestone; blue veins); every billow lit alike, no bright sunward
     bulge to a turret; towers as columns of equal balls; neither relief the photographs' (the fine
     one foam or sponge, the smooth one pillows), their crisp cauliflower on sunward tops over
     softer bodies. Seen in all three ways: a lattice on `t3far`'s towers, the sun map's straight
     shadow edge across a tower, smeared streaks on one wall. **Next in e**: the shade (lighter and
     greyer: the sky's light in it and the sea's, the reviewer's one change), the sea's spots seen
     from above, then the far towers.
     **e.3, the shade: done** (2026-12-21; the variants' frames `e3-<name>`, their sheets, scripts and
     both reviews' results in `screenshots/session-tools/e3/`, the keys `screenshots/keys/e3r1-key.txt`
     and `e3r2-key.txt`; the reviews' frames `e-e3b-*` (e.2), `e-e3X-*`, `e-e3Z2-*`, `e-e3W1-*`,
     `e-e3W2-*`). The look aimed at is the best cloud's frames, `reference/renders/best-*` (the author, the same
     day); the reviews had them beside the photographs, as renders of that look.
     - **Against the path tracer at `tower`** (a like-for-like of its own: the view's tower 18 km off
       and its sea, much of it in shade, `out/like-e3t/`; `tools/like.mjs` now measures the texture,
       how much the light varies at the billows' scale, and parts the sea's light too, `--parts-of
       sea`): the sea's light as the tracer's (1.03 to 1.13 from its darkest tenth to its brightest),
       the tower's 0.57 to 0.92, darkest in its shade, where the sun's light at its darkest tenth was
       0.07 of the tracer's (light diffused through the body and off the sunlit sea, which the tracer
       counts as the sun's); the sky's light on the sea 1.2 to 1.5 times the tracer's and bluer (its
       darkest fifth b/g 1.62 against 1.44: the trace's tints and the film's saturation); and twice
       the tracer's texture (1.6 to 1.8 times at 3 to 9 pixels, 2.1 to 2.4 at 9 to 25). `?dbg=6` drew
       the diffusion black in every cast shadow; `?dbg=7` lit each shaded dome as a ball of its own.
     - **Tried, by the tracer's numbers**: the domes' own light on the sun's part alone (the crinkled
       blue of `side`'s shade smoothed, the texture down a little); the sky's part unsaturated or
       without its tints (the sea's shade the tracer's colour); the diffusion through the clouds past
       the march by 1/(1 + kτ) in place of exp(-τ), a fill for cast shadows (at any k from 0.008 to
       0.03 the sea's shadows went, a golden mud, the sea 1.4 to 1.5 times the tracer's: the heaps
       that cast them are tens of optical depths, and the tracer's shadows on the sea hold almost no
       sun); the diffusion's fall 0.02 (little); the sky's facing from the large shapes or the two
       largest sizes, no shade between domes (little); the domes' own light directional, by a read a
       quarter cell toward the sun along the surface, in place of crown and crease (a lit side to some
       lumps, wrinkles up close: little, not reviewed). Much of the texture at 18 km is the shape's:
       the tracer's tower is the same bubbles under the same domes, without the builder's billows.
     - **Round 1** (one opus reviewer, the 21 scenes of e.1's and e.2's reviews): e.2 against the
       smoother shade (the domes' own light on the sun's part, the sky's unsaturated) and the same
       with the sunlit sea's bounce doubled (nearest the tracer at the towers' dark end without
       brightening the sea). **e.2 first in all 21.** What the tracer measured as twice its texture,
       the reviewer read as the shade's billows, the form that makes shaded cloud cumulus: smoothed,
       it went pillows and dough; unsaturated where it meets the sun's warm diffusion, tan, khaki,
       olive.
     - **Round 2**: e.2 against its shade lifted, the sky's light 1.25 times (W2), and the same a
       little less saturated (1.2 for 1.35, W1). **W2 first in 16, W1 in 5, e.2 last in 20**; real
       3.95 and 3.95 against 3.52, beautiful 6.00 and 6.05 against 5.76 (a stricter reviewer than
       e.2's with the best frames beside the photographs). W1 won where the shade was already a
       saturated blue.
     - **So** `CLOUD_SKY_GAIN` 1.75 (1.4), nothing else (`chunks/cloud.wgsl`; the trace, the camera's
       own cloud, the mist and the probe alike): past the tracer's light on the sea (1.1 to 1.2 times
       at `tower`), nearer it in the towers' shade (t7near's darkest tenth 0.86 of it, 0.80 before).
     Measured (`screenshots/compare/e2-after_vs_e3-after/`): the shade lighter in every view (under
     luma 96: `start` 35.5 → 30.1%, `tower` 38.5 → 34.1, `under` 23.7 → 17.2, `past` 23.9 → 16.3,
     `belly` 9.5 → 4.7; `start`'s shade (76,76,91) → (81,82,99)), a little bluer; at most 12 to 20
     levels anywhere. Grain in flight lower in most views (`start` 0.26 → 0.24%, `tower` 0.60 → 0.54,
     `giant` 0.55 → 0.52, `close`'s domes 0.10 → 0.08), higher in `down`'s billows (0.91 → 1.26),
     `under` (0.10 → 0.11) and `belly` (0.35 → 0.36); at rest `high2` 0.200% (0.199). The cost as
     before (one constant). The flights identical. The world as it was.
     What the reviews still name first: **shape** (towers of equal balls, no big billows carrying
     smaller; dough up close; rock slabs in the shade from above; far towers as spikes or thumbs: no
     lighting change fixes these, both reviewers); in the light, large shade too saturated, cobalt to
     navy where a frame is mostly shade (`under` lifted but as blue), dirty creases (khaki inside lit
     towers, navy bruises inside lit heads), every billow on a sunlit face a flat peach disc ringed by
     a dark crease (the domes' own light: what makes the popcorn read so strong), dark ink outlines
     on lit folds up close; the straight seam across a tower (the sun map), the lattice and
     stair-stepped shadows on `t3far`'s towers. **Next in e**: the lit faces' creases filled with
     light in place of a ring per billow, and the shade's saturation where it covers a frame; then
     the far towers. The shape's faults are d's and the builder's.
     **The baked light, tested in the tracer: it holds at 128 m** (2026-12-21; `out/gt-256/`,
     `gt-128/`, `gt-128-back/`, `gt-exact-back/`; the sheets and scripts in `screenshots/session-tools/gt/`).
     Three sessions of e each swapped one of the light's fitted terms and won narrowly; none could give
     what the tracer gives the engine's own tower at `tower` (`out/like-e3t/`): light that travels
     through the cloud, so that its creases stay lit and its shade gets the body's diffused gold and
     the sea's bounce (the author agreed to test it first, the same day). Before building that into
     the engine, the test asked whether the look survives the split an engine could make: the sun's
     first scattering exact at each point, everything past it read from a coarse grid baked once
     (`page/shaders/chunks/paths-grid.wgsl`, `render.mjs --grid`). The bake traces 512 paths from
     each grid point near the cloud in even directions, as the tracer follows a camera's path after
     its first scattering: the light that reaches the point, all of it but the sun's unscattered
     (the sky's, the sea's, the cloud's scattered light). A frame then follows each camera path to
     its first collision; in the cloud, the sun's light there is exact (its shadow through every
     dome, the phase function), the rest the grid's, trilinear, and the path ends. Paths that meet
     the sea first take the exact frame's light. The grid's light leaves toward the camera evenly
     (`iso`), or weighted by the phase function's first moment (`p1`), or by half of it (`p1h`). The
     best cloud (seed 5) against its exact frames, `reference/renders/best-s5-*` (the against-the-light one
     traced again at 128 m cells, 256 samples):
     - **128 m (the engine's near cells): the look holds** in all three views. Developed at 10, the
       cloud's pixels lie 2.6 (sun beside), 3.3 (behind) and 1.9 (against) levels from the exact
       frame's on average (`p1h`); its light, by 5-pixel boxes, at the 10th, 50th and 90th percentiles
       0.86/0.99/1.09, 0.83/0.93/1.04 and 0.94/0.99/1.03 of the exact. The billows keep their form
       (by their outlines and the sun's light on them), the creases their light, the backlit rims
       their silver. What differs: the exact frame's grain, much of what reads in it as fine
       cauliflower at 2x (the texture at 3 to 25 pixels 0.76 to 1.0 of the exact's, the grain
       counted in it), and a faint mottle where the grid's sums are noisy (a point's mean 9.7%
       uncertain at the median, 26% at the 90th percentile).
     - **256 m: the sun beside holds** (3.6 levels), **behind not**: creases between the billows
       0.75 to 0.88 of their light (4.7 levels; a dark pocket in the crop `c-behind.png`).
     - The forward weighting matters little (`p1h` 0.0 to 0.4 levels nearer than `iso`; `p1` drew
       relief inside the backlit body that the exact frame hasn't). 64 m was not tried: 128 m is
       within the grid's own noise.
     What it does not test, the two conditions for the engine: **its sun's first scattering**, exact
     here, where the engine marches through the two largest dome sizes and its sun map, and **how
     the grid is made**: path traced it took 14 minutes for this one cloud (495,000 of 2.4 million
     points baked, the rest far from cloud), hundreds of times what the engine can spend on a world
     it streams at flight speed. So next: in the bench, a cheap solve of the same grid (a diffusion or
     propagation solve on the cells, or a few paths a point and a blur), held to this path-traced
     grid and through `--gridfrom` to these frames; then the port, the grid in the near levels (one
     to two 16-bit numbers a cell, the sun's light and the sky's, their colours known: 31 to 62 MB),
     in place of the gains, the octaves past the first, the diffusion's fall, the sea's bounce and
     most of the domes' own light.
     **The grid by a solve: 1.5 seconds, the look kept** (2026-12-21; `out/gf-9f/`, `gf-9b/`; the
     sheets `f9-summary.png` and scripts in `screenshots/session-tools/gt/`: `gridcmp.mjs` point by
     point against the traced grid, `gridslice.mjs`, `profile.mjs`). `render.mjs --grid 128 --gridfast`
     makes the same grid without paths (`page/shaders/chunks/grid-fast.wgsl`), in the similar cloud
     (extinction times 1 - g, scattering evenly, as the tracer's paths go on after their twelfth
     scattering) on the grid's own cells: each cell's mean extinction (the domes in it), the sun's
     beam marched in once, the light it leaves diffusing between cells (the diffusion equation,
     Marshak's condition on faces to open air, 100 iterations of red-black over-relaxation), and a
     gather from 32 directions at each point of what the cells send it and the sky or the deck past
     them, with the light the beam holds scattered forward; three rounds, each round's faces taking in
     the light the air beside them gathered. For the best cloud's 128 m grid (2.4 million cells,
     495,000 points gathered) 1.5 s on the laptop's NVIDIA, where its paths took 834 s; no noise.
     - **The frames**, drawn from it as from the traced grid, against the exact frames: 3.8 (sun
       beside), 3.8 (behind) and 2.7 (against) levels off on average, where the traced grid's were
       2.6, 3.3 and 1.9; the light at the 10th, 50th and 90th percentiles 0.82/0.99/1.20,
       0.87/1.03/1.23 and 0.93/1.01/1.11 of the exact's. The look holds in all three; a little
       flatter than the traced grid's: with the sun beside the shade between the towers lighter, with
       it behind the creases softer.
     - **Point by point**: above the deck, each fifth of the traced grid's brightness at 0.95 to 1.03
       of it at the median, 0.78 to 1.25 at the 10th and 90th percentiles; its colour the traced
       grid's (blue over red 0.76 at the median). The sunlit cells of thin cloud at the surface 1.11.
     - **What it took**, each from a fault the traced grid showed: the beam dimmed by each cell's own
       extinction, so that what it loses there is that cell's source (blended from the cells round
       it, most of the sun's light was lost in cells of open air); a cell with any cloud in it
       diffusing as the cloud, its domes dense (as a thin haze their light left at once: the sunlit
       side 0.6 of the traced grid's); at the cloud's edge, the gather taking the cloud's light
       weighted by extinction; each face taking in what the air beside it gathered from the
       hemisphere it looks into, not the open sky's (the shaded side had been too bright, the sunlit
       too dark; the gathered light's mean and flux in place of the hemisphere made it too bright);
       the light scattered forward by how full of cloud a cell is (a few domes dim the beam by lumps
       it mostly passes between). The similar cloud's beam (the share g kept forward) over
       delta-Eddington's (g squared: 10% dark everywhere). The grid's light leaving evenly (`iso`)
       is nearer the exact frames than weighted forward: three numbers a cell.
     What is left for the port: the engine's own first scattering, still untested; its cells'
     extinction from its own field and skin; and the cost on its levels, a whole near level (7.3
     million cells) about three of these, more on integrated graphics: once per block as the world
     streams, the light reaching kilometres, so a block's grid solved again with its neighbours,
     from the last solve. The flatness, if it shows in the engine: a 64 m solve, or the surface's
     cells as lumps.
     **The grid in the engine, first step: far off it holds, near it is flat** (2026-12-21; the
     piece's `render/lightgrid.js`; its frames `screenshots/lg4/`, against e.3's
     `screenshots/compare/e3-after_vs_lg4/`; the like-for-like `out/like-e3t/lg4-parts.png`). The
     solve as here, on the near level's cells in a window round the camera, from the engine's own
     field and skin; the sun's first scattering at each point through the trace's light march, its
     domes and the sun map. Like for like at `tower`: the tower 0.83 to 1.01 of the tracer's light,
     the sea 0.88 to 1.03, the texture 1.3 times (e.3: 0.57 to 0.92, 1.6 to 2.4 times). Two changes
     from here, each from a number of that compare: the cloud at 0.15/m in the grid (the engine's
     own 0.07 left the tower 0.76 to 0.84; the tracer's tower is 0.15, its sea 0.07); and a cell
     taking the sun's light that enters its top face, where that is more than the beam half a cell
     toward the sun lets in (that beam crossed the sea's top layer of cells at the low sun, its
     billows a haze, and the light coming in through the layer's top was lost: the sun's part of
     the shaded sea's light 0.44 of the tracer's at the median, then 0.56; the deck here is flat and
     never showed it). The beam through all three faces toward the sun (`render.mjs --facebeam`,
     its variants in `grid-fast.wgsl`'s faceBeam) was tried here first: against the path-traced grid
     1.06 to 1.09 at the median and its sunlit cloud 1.33 to 1.45, where half a cell toward the sun
     gives 0.95 and 1.11 (`out/gf-face`, `gf-face2`, `gf-face3`). Up close and in broad shade the
     engine's frames go flat: a cell is 50 to 200 pixels near the camera and no dome has light of its
     own (`close`'s flank an even wall, `belly` and `start`'s backlit tower a grey-blue card, `side`'s
     sea pillows); `giant`'s body takes the gold into its shade. Next there: each dome's own light near
     the camera, on top of the grid.
     **The light split by scatterings: the form is in light that has diffused, and the grid can't
     hold it near the camera** (2026-12-21; `out/sp-*`; the sheets `summary-close.png` and
     `orders-*.png` in `screenshots/session-tools/split/`, with the runs' scripts). Measured before
     guessing again in the engine. The best cloud (seed 5) from 8 km off its face with the sun beside
     and behind, from 1 to 2 km with each (`0:2600:0.45`, `300:2600:0.55`), and against the light;
     each frame twice, 128 samples from independent numbers (`render.mjs --first`), so that
     `tools/split.mjs` measures a frame's pattern without its grain (the product of the two halves'
     band-passed light keeps what both draw), at 3-9, 9-25 and 25-75 px. `render.mjs --orders` splits
     a frame's light by how many times it scattered (`page/shaders/chunks/paths-split.wgsl`);
     `--hybrid` follows the first 1, 2, 3, 5 collisions exactly and reads the rest from a grid there
     (the paths that meet the sea first: the exact frame's).
     - **What the camera sees has scattered many times.** In the tracer's phase function (and the
       engine's: g 0.877, a scattering turns the light by about 30°), the light that scattered one to
       three times is 2.6 to 3.9% of the cloud's light with the sun beside or behind, near and close;
       four times or more 96 to 97%, and that draws 81 to 99% of the pattern at every scale (sun
       behind 95 to 99%, beside 81 to 91%). Alone, the first scatterings draw crisp sun and black shadow
       on every dome, popcorn and plaster (what the engine's old per-pixel dome light imitated); the soft
       rounding of each billow is light that has diffused through its outer tens of metres
       (`<view>-orders.png`: all, once, two or three times, more, each in grey at one mean). Against the
       light the first three are 7% of the light and draw 59% of the finest pattern, the rims (the
       trace's first scattering already has them), the body again the rest.
     - **The engine's flatness is the grid's**: the exact first scattering and this bench's own 128 m
       solve (`out/gf-9f`) go as flat up close as the engine's frames. Of the exact frame's pattern
       (fine / mid / coarse) this split gets wrong 0.53 / 0.38 / 0.33 at 1 to 2 km with the sun behind,
       0.63 / 0.46 / 0.41 beside; at 8 km 0.54 / 0.35-0.40 / 0.12-0.14 (the coarse holds, as the grid
       test found). Exact scatterings help slowly: three 0.34-0.44 / 0.29-0.35 / 0.11-0.33, five
       0.26-0.36 / 0.25-0.31 / 0.10-0.27; at the engine's medium, with its own grid, five 0.20-0.23 at
       the finest. Against the light three take the finest from 0.49 to 0.29 (the rims).
     - **The engine's medium** (0.07, its edge: `--medium extinction=0.07,edge0=0.5,edge=40`) in the
       exact light: the pattern 0.80-0.86 / 0.87-0.92 / 0.91-0.97 as strong as the best cloud's,
       against the light 1.03 to 1.16. A tenth to a fifth of the form, not most of it.
     - **A finer solve near the camera** (`--gridbox`: the close view's near cloud, 6.2 km a side;
       each its first scattering exact): 128 m 0.70 / 0.64 / 0.59 wrong, 64 m 0.69 / 0.61 / 0.54,
       32 m 0.81 / 0.70 / 0.59 (the box's cut, where its sides keep the light in, costs all three
       alike: the whole 128 m grid 0.53 / 0.38 / 0.33). 64 m rounds the billows a little; 32 m draws
       dark rings and blotches round each, a pattern the exact light hasn't. Diffusion is the wrong
       model in the surface's first tens of metres, where the light still runs mostly forward, and a
       cell that fine resolves just that layer. (For these: the deck's light from the corner column
       with the least cloud, `--decklight` to give it, since a cell holding a sliver of the deck's top
       gave half; the solve dispatched in parts past 65535 workgroups.)
     So neither the first scatterings per pixel, nor the engine's medium, nor a finer diffusion
     grid gives the billows their form.
     **The light carried through the billows: the similar cloud gives the billows' shading, a fine
     store doesn't hold it** (2026-12-22; `out/sp-s*`, `sp-f*`, `sp-i48*`; `screenshots/session-tools/split/`,
     the crops `cmp-*.png`, `store48-crop.png`, `store-inside-crop.png`). The grid's light gathered at
     a point through the real cloud is the second exact scattering in expectation (n2 above): in the
     real cloud a scattering's step is ~7 m, still in the layer the grid gets wrong. In the similar
     cloud (`render.mjs --hybrid --similar`: the path goes on in it from its first collision, a step
     ~54 m, the sun's light at each collision through the real billows) the grid is read at the 2nd,
     3rd, 4th collision (s1, s2, s3) or never (sall).
     - **Similar all the way gives the billows' soft crease shading** that the coarse grid loses (by eye
       the nearest of all to the exact frames at 1 to 2 km; at the coarse scale 0.20 wrong with the sun
       behind where the engine's split is 0.33 and five exact scatterings 0.26), but the finest texture
       less (3-9 px 0.42 against five exact scatterings' 0.26: the small domes' own texture is the real
       cloud's first scatterings'), against the light the rims (the pattern 0.70 to 0.77 as strong:
       three exact scatterings keep them), and 3 to 11% dark (the sun's light scattered forward at the
       first collision, which the similar cloud's beam holds, is not counted there). One to three
       similar steps before the grid: between (close, sun behind: s1 0.46 / 0.34 / 0.29, s3 0.44 / 0.32 /
       0.25; by eye s3's creases half the exact's). At the engine's medium s1, s3 and sall alike (0.43-0.56
       / 0.30-0.41 / 0.18-0.33).
     - **A fine store of that light near the surface** (`render.mjs --shell C --shellbox ...`,
       `page/shaders/chunks/paths-shell.wgsl`: over the close view's box, its points within 600 m of
       the baked surface, each round 64 similar paths a point of one step each, to the sun's light and
       the last round's store, six rounds; 26 s at 48 m, 86 s at 32 m; a frame reads it at the first
       collision as the engine reads its grid): the relief in the right places but not in their form.
       Blended across the surface, edges at the store's cells (48 m: 0.58 / 0.39 / 0.27 wrong, 32 m
       0.58 / 0.40 / 0.26, against the grid's 0.53 / 0.38 / 0.33); from its points in the cloud alone, the
       edges go and the creases stay faint (0.61 / 0.42 / 0.27, 11% bright). The light a camera sees lies in the surface's first ~20 m
       and changes fast with depth there, where a store's points lie up to a cell's diagonal in.
     The similar paths above turned at the first collision, all of them, which was the fault: next.
     **The light along the camera's ray: a formula in place of paths** (2026-12-22; `out/sp-d15-*`,
     `sp-e15-*`, `sp-k15-*`, `sp-fit-*`, `sp-fits-*`; the crops `delta-behind.png`, `k-all.png` in
     `screenshots/session-tools/split/`, the fits `fitlight.mjs`, `fitlight2.mjs` there). A scattering
     sends the light on nearly straight, so what a camera sees of the light that wandered about in a
     cloud comes from some way in along its ray, through a billow's edge from what lies behind it: turned
     at the first collision, it all came from the surface's first metres and every fold was a hard-edged
     disc. `render.mjs --delta` goes on along the ray in the similar cloud to where the light turns;
     `--eddington` by delta-Eddington (a share g² straight on, the rest by a phase of g / (1 + g): 29 m
     a turn at 0.15). The close view, sun behind (24 to 32 samples a pixel, two halves):

     | | wrong at 3-9 / 9-25 / 25-75 px | levels off |
     |---|---|---|
     | the first scattering and the grid at the surface | 0.53 / 0.38 / 0.33 | 8.7 |
     | five exact scatterings, then the grid | 0.26 / 0.25 / 0.26 | 7.5 |
     | similar, turned at the first collision, all the way | 0.42 / 0.29 / 0.20 | 7.2 |
     | similar, along the ray (`--delta`), all the way | 0.50 / 0.38 / 0.23 | 6.4 |
     | **delta-Eddington along the ray, all the way** | **0.30 / 0.22 / 0.11** | **4.1** |
     | the same, the grid where it first turns | 0.43 / 0.36 / 0.31 | 8.5 |
     | the same by the formula (`--formula 0.061:0.6`), no paths | 0.44 / 0.35 / 0.26 | 8.4 |

     With the sun beside, the grid at the surface 0.63 / 0.46 / 0.41, where the light first turns 0.49 /
     0.35 / 0.32, with the formula 0.62 / 0.38 / 0.29. The formula is what the grid misses within its cells
     (`--fit`: the light at 2.9 million points where it first turns, by a path each, against the grid's
     there): it goes by how much cloud lies toward the sun from the point against from its cells, 0.061
     of the sunlight times exp(-0.6 t) less the same of the cells' beam (t the similar cloud's optical
     depth), alike in four views (0.05 to 0.07; against the light too few points say). By eye it is worth
     more than its numbers: at 8 km the cauliflower that the grid at the surface makes pillows of, up close
     soft folds and creases. The sky's light has no such rule: over a grid solved without the sun
     (`--gridsky`, `--fit sky`), how open a point is, up or to the sides, explains next to nothing the
     grid doesn't have; the grid's is 13% low.
     **In the engine** (`chunks/lightgrid.wgsl`; since 2026-12-22 its only light): like for like at `tower` (`out/engine/deep1`)
     the tower 0.88 / 0.87 / 1.00 / 1.05 / 1.07 of the tracer's light from its darkest tenth to its
     brightest, the sea 1.03 / 0.96 / 0.96 / 1.03 / 1.09.
     **The formula at coarser cells**, for the engine's far levels (2026-12-22; `out/sp-fit128-*`,
     `sp-fit256-*`, `sp-fit512-*`, 1.3 million points each, one sample a pixel: `--samples 1`; the fits
     `fitforms.mjs` in `screenshots/session-tools/split/`). How much of the missed light's mean square a
     form takes (x 1e-4), and its coefficients at a power of 0.6: the sunlight by the cloud toward the
     sun from the point (own), from its cell (cell), and a share of the grid's light (grid):

     | cells | own less cell, one number | own, cell, grid | |
     |---|---|---|---|
     | 128 m | 1.46 | 1.77 | 0.063, -0.032, -0.062 |
     | 256 m | 1.17 | 3.36 | 0.076, -0.035, -0.162 |
     | 512 m | | 17.34 | 0.140, -0.098, -0.293 |

     With the last form the light at the points is 0.82 to 1.00 of the true at 256 m, 0.87 to 0.96 at 512 m.
     Two more of the engine's own frames were traced for it, `out/like-rgiant` and `like-rfar`
     (`screenshots/session-tools/split/ref.sh`).
   - **f. Against the target**: the same towers like for like, to see how much of the gain the
     port kept.
   Left for after the port or for rounds here: billows too round and alike on broad shoulders
   (grapes); walls, boxes and satellites of stacked columns; nothing old or frayed.

**How to judge** (the author, 2026-11-30): against the photographs and for beauty, whole frames at
the size the piece shows them first, crops second; no render presented as "the real cloud"
(Disney's at most an unlabelled reference); one opus reviewer a round, blind letters, the last
best beside each variant as the anchor, every frame looked at in full before it goes; and the
author's eye on a sheet outranks a score. `tools/crop.mjs` cuts the same place out of each variant,
`tools/sheet.mjs` lays them out. With the domes a near view takes 7 to 11 minutes at 960 x 540 and
512 samples, a round (two seeds, four views, two variants) about an hour and a half.

## Layout

```
render.mjs            the command: a cloud, a renderer, cameras -> pictures in out/<label>/
check.mjs, check.json the bench against itself: every renderer must give the bytes it gave before
scene.mjs             Disney's scene (camera, sun, medium), its picture's sky, the fitted light, the cheap light's numbers
research.md           the survey of the sources before the prototype (2026-11-27): background, its recommendation overtaken
cloud/                a generated cloud, in Node: its mass (mass.mjs), its bake and its medium (recipe.mjs)
page/                 the WebGPU page render.mjs drives: the bake, the three renderers, their shaders, the baked light's
                      test (paths-grid.wgsl) and its grid by a solve (grid-fast.wgsl)
lib/                  the page in headless Chromium (page.mjs), a path-traced frame developed (develop.mjs), the piece's light
                      (piece.mjs) and its post, copied (piece-post.mjs), the cheap light's fit, an EXR read (exr.mjs)
tools/                develop a frame again, measure a render against a reference, hold the tracer to Mitsuba's render and
                      the copied post to the piece and the tracer in the piece's light to the light's Monte Carlo (mc-check.mjs),
                      set an engine's frame and the tracer's side by side (like.mjs), measure how broad a
                      body a tower stands on (shelf.mjs), measure a frame's light by how many times it
                      scattered and a variant's pattern against a reference's without the grain (split.mjs),
                      cut a crop and lay pictures out on a sheet
disney/               fetch Disney's cloud data, read its VDB into a density volume
engine/               the piece's world for this bench: its towers as blobs, its sea as a height texture, a view of the
                      piece with its camera and its frame of linear light (capture.mjs), a tower taken out and a
                      generated cloud in its place (swap.mjs: the mass test)
renders/              the target's recipe frames, tracked: a record of one test, not the look to aim for (its README; the
                      best cloud's frames and the author's photographs are in reference/, at the repo's root)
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

# Disney's cloud in its own scene, path traced (75 minutes at 4096 samples and its picture's size, the frame the light
# was fitted on; 2 minutes at a third of the size and 512 samples, for trying things)
node prototype/render.mjs paths disney --volume prototype/data/volumes/half.u8 --size 1998x1080 --samples 4096

# how far that frame is from Disney's picture
node prototype/tools/measure.mjs prototype/data/disney/wdas_cloud_hyperion_render.png prototype/out/disney/half-scene.png

# Disney's cloud from other sides, in the same light (4 minutes a view at 999 x 540 and 768 samples)
node prototype/render.mjs paths disney-sides --volume prototype/data/volumes/half.u8 --views 205:45:1,115:45:1,295:45:1,25:600:1 --size 999x540 --samples 768

# the tracer against Mitsuba's render of the scene, its own lights, nothing fitted (2 minutes)
node prototype/render.mjs paths mitsuba --volume prototype/data/volumes/half.u8 --size 333x180 --samples 1024
node prototype/tools/mitsuba.mjs prototype/out/mitsuba/half-scene.f32

# a cloud in the piece's light, from 17 km at the bird's height with the sun behind, beside, three-quarters
# against and against, and from 7 km up twice as far (8 to 13 minutes a view at 960 x 520 and 2048 samples, a
# quarter of that at 512, twice as grainy; the piece's sky is read out of its build once: npm run build first)
node prototype/render.mjs paths golden2k-s4 --light piece --seeds 4 --views 300:2600:1,0:2600:1,60:2600:1,90:2600:1,300:7000:2 --size 960x520 --samples 2048
node prototype/render.mjs paths golden2k-disney --light piece --volume prototype/data/volumes/half.u8 --views 300:2600:1,90:2600:1 --size 960x520 --samples 2048

# the best generated cloud so far (step 3), seeds 5 and 6 from 8 km off their face with the sun behind and beside, at the
# engine's near cells, a pixel the piece's angle (7 to 11 minutes a view); past 12 km --cell 256
node prototype/render.mjs paths best --light piece --seeds 5,6 --cell 128 --views 300:2600:0.8,0:2600:0.8 --fovx 74 --size 960x540 --samples 512 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85 --mass shelf=2.5

# the copy of the piece's post against the piece's own frames (a minute; npm run build first)
node prototype/tools/post.mjs --views away,tower,sun,giant

# the world's sea round a place in place of the flat deck (step 4b): its heights exported (a minute), then a cloud traced
# in it from a camera over its heaps (half size and 256 samples: 13 minutes a view with the skin on the sea, 4 times the
# flat deck's time; --strip keeps each draw under the GPU's watchdog)
node prototype/engine/export-sea.mjs t41 37663,17799 --lines 0:13600,300:13600
node prototype/render.mjs paths s5-world --light piece --seeds 5 --cell 128 --views 0:3700:0.8 --fovx 74 --size 480x270 --samples 256 --strip 10000 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85,base=1500 --mass shelf=2.5 --sea t41

# the baked light's test (the port's e): the best cloud's light past the sun's first scattering baked into a grid of 128 m
# (14 minutes; 256 m: 4), each view drawn from it (a minute or two), the paths that meet the deck first from the exact frame
# of the same name; then another view from the same grid, against its own exact frame
node prototype/render.mjs paths gt-128 --light piece --seeds 5 --cell 128 --views 0:2600:0.8,300:2600:0.8 --fovx 74 --size 960x540 --samples 256 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85 --mass shelf=2.5 --grid 128 --gridpaths 512 --exposure 10 --exact prototype/out/r7-T-near
node prototype/render.mjs paths gt-exact-back --light piece --seeds 5 --cell 128 --views 60:2600:1 --fovx 50 --size 648x360 --samples 256 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85 --mass shelf=2.5
node prototype/render.mjs paths gt-128-back --light piece --seeds 5 --cell 128 --views 60:2600:1 --fovx 50 --size 648x360 --samples 256 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85 --mass shelf=2.5 --gridfrom prototype/out/gt-128 --exposure 10 --exact prototype/out/gt-exact-back
# ... the same grid by a solve (1.5 s), and the views from it
node prototype/render.mjs paths gf-9f --light piece --seeds 5 --cell 128 --views 0:2600:0.8,300:2600:0.8 --fovx 74 --size 960x540 --samples 256 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85 --mass shelf=2.5 --grid 128 --gridfast --exposure 10 --exact prototype/out/r7-T-near

# the light split by how many times it scattered (step 5e): each frame in two halves of independent samples, then its
# orders' shares and pattern; the first N collisions exact and the rest a grid's, against the exact frame (5 minutes a near
# view and half at 128 samples; screenshots/session-tools/split/run*.sh for every run)
node prototype/render.mjs paths sp-x15-a --orders --light piece --seeds 5 --cell 128 --mass shelf=2.5 --exposure 10 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85 --views 300:2600:0.55 --fovx 74 --size 960x540 --samples 128 --first 0
node prototype/render.mjs paths sp-x15-b --orders ... --first 100000
node prototype/tools/split.mjs orders prototype/out/sp-x15-a prototype/out/sp-x15-b
node prototype/render.mjs paths sp-h15-a --hybrid --gridfrom prototype/out/gf-9f --exact prototype/out/sp-x15-b ... --first 0
node prototype/tools/split.mjs against prototype/out/sp-x15-a prototype/out/sp-x15-b prototype/out/sp-h15-a prototype/out/sp-h15-b -n1,-n2,-n3,-n5
# ... the path in the similar cloud from its first collision (frames -s1, -s2, -s3, -sall), and a fine store of its light
# near the surface over a box (-f1; -c1 the coarse grid alone)
node prototype/render.mjs paths sp-s15-a --hybrid --similar --gridfrom prototype/out/gf-9f --exact prototype/out/sp-x15-b ... --first 0
node prototype/render.mjs paths sp-f48-a --shell 48 --shellpaths 64 --shellrounds 6 --shellbox -700,1200,-9000,5500,7400,-2800 --gridfrom prototype/out/gf-9f --exact prototype/out/sp-x15-b ... --views 300:2600:0.55 --first 0

# the engine's light against the tracer's, like for like (step 4c): a view of the piece, its tower and its sea, the same
# from the same camera in the tracer, and the two compared (npm run build first)
node prototype/engine/capture.mjs giant --tower -41660,35995
node prototype/engine/export-tower.mjs giant -41660,35995          # prints where the tower's top lies: x,z for the sea
node prototype/engine/export-sea.mjs giant -41681.7,36160.6 --level 2000
node prototype/render.mjs paths s4c-giant --light piece --cell 128 --samples 256 --strip 10000 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85,base=300 --blobs prototype/out/towers/giant-0.json --sea giant --views engine --camera prototype/out/engine/giant.json --size 480x270
node prototype/tools/like.mjs prototype/out/engine/giant.json prototype/out/s4c-giant/giant-0-engine.f32

# the port's target (step 5): a view of the piece without the bird from a pose of its own (the weather: the survey's
# poses.json), the tower and every one within 25 km as blobs, the sea round the tallest top export-tower names, and the
# recipe traced from the engine's camera over a box that holds them (49 minutes at 256 samples near, at --cell 256 far 22;
# --strip 40000 takes half the time of 10000). The target's four: t7near pose 16686,3066,-13815,-2.042,0.266,0 and
# t7far 44759,4413,-28104,-2.042,0.043,0 round 7862,-9324 (seed 7); t3near 20231,3556,-14045,-2.042,0.292,0 and t3far
# 39066,5256,-37001,-2.342,0.056,0 round 10142,-8910 (seed=3, QS="seed=3" for the exports)
node prototype/engine/capture.mjs t7near --tower 7862,-9324 --query "nobird&freeze&weather=<the survey's>&pose=16686,3066,-13815,-2.042,0.266,0"
node prototype/engine/export-tower.mjs t7 7862,-9324 --reach 25000
node prototype/engine/export-sea.mjs t7 9800.8,-10436.1 --level 2000
node prototype/render.mjs paths tgt-t7near --light piece --cell 128 --box 32000 --samples 256 --strip 40000 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85,base=300 --blobs prototype/out/towers/t7-0.json --sea t7 --views engine --camera prototype/out/engine/t7near.json --size 960x540
node prototype/tools/like.mjs prototype/out/engine/t7near.json prototype/out/tgt-t7near/t7-0-engine.f32

# the mass test (step 5): the target's tower taken out (its cells: --drop-own), a generated cloud in its place, the first of
# the seeds given whose cloud clears the place's cameras by 2 km: the whole ridge, or a group at each cell (--groups); then
# traced as the target (labels mt-r-<view>, mt-g-<view>)
node prototype/engine/export-tower.mjs t7x 7862,-9324 --reach 25000 --drop-own
node prototype/engine/swap.mjs m7 prototype/out/towers/t7x-0.json 7,8,9,10,11,12 prototype/out/engine/t7near.json,prototype/out/engine/t7far.json
node prototype/engine/swap.mjs g7 prototype/out/towers/t7x-0.json 11,12,13 prototype/out/engine/t7near.json,prototype/out/engine/t7far.json --groups
node prototype/render.mjs paths mt-g-t7near --light piece --cell 128 --box 32000 --samples 256 --strip 40000 --medium noise1=0:2600,domes=440:4,edge=30,domeH=0.85,base=300 --blobs prototype/out/towers/g7.json --sea t7 --views engine --camera prototype/out/engine/t7near.json --size 960x540

# how broad a body the world's towers stand on, against the bench's cloud with and without the shelf (a minute a seed)
node prototype/tools/shelf.mjs --seed 3

# the tracer in the piece's light against the light's Monte Carlo on sunlit balls, its own terms (a minute)
node prototype/tools/mc-check.mjs
```

`render.mjs`'s header lists the views and options. A path-traced frame is kept as twelve plain numbers
a pixel (`.f32`, described by its `.json`: the sun's light, the paths that left by band of elevation,
how much of the pixel met cloud), so its light and display can be changed without tracing again:
`tools/develop.mjs` develops it with another pixel filter or light, or fits the light to a reference
picture. In the piece's light the twelve are the light that reaches the camera, the sun's and the
sky's light as they leave the first collision (before the air), how far that lay, and whether it
lay in the sea; `tools/develop.mjs` shows such a frame again with another exposure. `tools/sheet.mjs` lays pictures out side by side with labels (and one crop of
each), for the author or a blind reviewer.

After a change that should not change a picture: `node prototype/check.mjs` (half a minute). After
one that should: look at the pictures, then `node prototype/check.mjs --write`. The recorded frames
belong to the GPU and browser named in `check.json`.

To compare the engine's towers with a generated cloud like with like (one renderer, one camera, one
light): `node prototype/engine/export-tower.mjs world x,z` writes a tower of the piece's world as
blobs, and `render.mjs --blobs` draws it. `engine/export-sea.mjs` writes the world's sea round a
place as heights (the heaps on the sea's level, no towers), which `render.mjs --sea` traces in
place of the flat deck, with the generated cloud's skin of domes on it at render time
(`page/shaders/chunks/sea-world.wgsl`; `--seaskin 0` without). `engine/capture.mjs` takes a view
of the built piece as the tracer can stand beside it: its frame of linear light before the post,
its exposure and its camera, which `render.mjs --views engine --camera` takes over, moved as
export-tower moved the tower; `tools/like.mjs` develops both at the piece's exposure and compares
their light over the tower and the sea (or two tracer frames of one camera: the flat deck and the
world's sea).

## The Disney data

Walt Disney Animation Studios' cloud data set (https://disneyanimation.com/resources/clouds), a
cloud modelled on a photograph, with the studio's own render of it. It is licensed CC BY-SA 3.0 and
is used here **only to measure against**: nothing of it goes into the piece or into git.

```sh
node prototype/disney/fetch.mjs                      # the files the bench uses, 500 MB, into data/disney/
node prototype/disney/vdb-to-density.mjs prototype/data/disney/wdas_cloud_half.vdb prototype/data/volumes/half.u8
node prototype/disney/vdb-to-density.mjs prototype/data/disney/wdas_cloud_sixteenth.vdb prototype/data/volumes/sixteenth.u8
```

The sixteenth is what `check.mjs` renders; the half is what was matched to the picture (the whole
cloud is 3 GB and would not fit a texture). The volume lies where its grid's transform puts it, as
a VDB renderer has it (the scene file's cube only bounds it). Disney's picture was not lit as its
scene file says (Mitsuba's render of that file, in the archive too, is): its own light is fitted
(`scene.mjs`). The archive's EXR of the picture is the PNG's linear light, already tone-mapped; the
bench reads the PNG. The downloaded files are data: keep scripts out of `data/`.

## What to know before trusting a picture from here

- **Four lights, not one.** The surface renderer has the photographs' light (a sun 38 degrees up
  toward -z); march and paths have Disney's sun (50 degrees up toward +x) and its picture's sky
  behind; paths has the light fitted to Disney's picture all round (`scene.mjs`'s LIGHT: a light
  from each band of elevation, a tone curve), march the scene file's and its own display. Only
  paths with `--light piece` has the piece's (`lib/piece.mjs`): its sun 7 degrees up toward -z in
  the colour it has at each height, its sky, a sea of even cloud to stand in (flat: a stand-in
  for the piece's billowy one, which `--sea` traces instead: step 4b), its air, its sun's disk, and its post (`lib/piece-post.mjs`): the
  same picture of a frame as the piece makes, within 0.05 levels (`tools/post.mjs`). Not its high
  cirrus and thin layers. Its numbers are read from the piece's sources, so it follows them; its
  sky from `screenshots/light/sky.json` (`tools/light/sky.js`), captured again when the atmosphere
  changes. The tracer's grain is its sampling's, not the piece's (whose own grain is a level):
  at 2048 samples 4% a pixel on the sea, the grainiest part (before the pixel filter; 8% at 512):
  sky light leaving in a bright direction, or sun reaching shade through thin cloud, now and then.
- **The path tracer goes on in the similar isotropic cloud after 12 scatterings** (`scene.mjs`'s
  PATHS): 7.5% darker than exact almost evenly, which the fitted light takes up, three times as fast
  and less grainy. For the exact light, `--par similarAfter=100000`.
- **The cheap light is not fitted** ([page/shaders/chunks/march.wgsl](page/shaders/chunks/march.wgsl)): its numbers come from a fit
  that read blurred densities which were partly empty (a fault since mended), against a display
  the path tracer no longer has. It leans on the depth toward the sun through blurred density,
  which the path tracer gave up because it darkens.
- **The field medium's options** (`--medium`, [page/medium.js](page/medium.js)): the edge (`edge`, `edge0` the engine's
  profile, `fray` old cloud's), the two noises (`noise1`, `noise2` as height:tile, `crown`), the surface renderer's domes
  at render time (`domes` as largest cell:sizes, `domeH`, `domeStep`, `domeOn`, `domePow`; read from a tile baked once,
  [page/shaders/dome-tile.wgsl](page/shaders/dome-tile.wgsl)) and the extinction; with none of them the medium is the one
  every recorded frame was made with. The mass's (`--mass`): `shelf`, `spread`.
- **The generated cloud is not the same thing in the surface renderer and in the two others.** The
  surface renderer draws the baked field with a skin of domes; march and paths draw the field with
  its edge roughened by two sizes of noise, and with `--medium domes` the same skin, drawn in by its
  mean so it moves the surface in and out where the surface renderer's only raises it
  ([page/shaders/chunks/medium-field.wgsl](page/shaders/chunks/medium-field.wgsl)).
- **The field is coarse**: cells of 56 m (or `--cell`), 8 bits of distance. From 9 km its pieces show hard edges.
- **A seed's cloud is fixed.** `cloud/mass.mjs` keeps the order of a seed's draws so that seeds 1
  to 9 stay the clouds the archived plan and the reviews speak of; `check.mjs` holds it to that.
- **Scores from this bench do not carry over to the engine** (the archived plan): the prototype was judged at
  10 m a pixel in daylight, the engine shows its towers 13 to 46 km off under a low sun.
- A session's eye for its own variants has lost to a reviewer who saw only pictures under neutral
  letters, every time it was tried. Rank variants that way, against the author's photographs 2 and 6.
