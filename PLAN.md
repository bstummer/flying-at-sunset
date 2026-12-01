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

**The author's ruling, 2026-11-27: change the representation.** Of the towers as heaps (Done):
"a bit better, but i'm still not satisfied. Some towers still read as one volume (an egg, a
thumb), and nothing is ragged"; then, after another session of rules on the same scheme (the
largest lobes, decisions: "It didn't improve much"): "why can you not generate really good cloud
shapes?". The answer given, and accepted: every cloud is a hard surface, a few smooth primitives
(balls for a tower, domes for the sea's heaps) with bumps added by noise, one rule for each size
and each fault; where a rule is missing the eye reads the primitive (an egg, a thumb, a dome) or
the texture (popcorn), and three sessions moved the fault from mushroom to drum to egg. A cumulus
is the trace of a flow: its turrets, clefts and frayed edges belong together because the same
rising air made them. And a surface with a step of density shows neither thin cloud (hooks,
scraps, flanks that dissolve) nor depth in shade ("snow, rock, wax"). So: cloud as a density
volume whose shape comes from a mechanism, rendered as a soft medium. Research first, then one
cloud outside the engine before blind reviewers, then the engine (the bakes, the trace and its
light, the probe): nothing goes into the engine before the prototype is clearly ahead.

**The research** (2026-11-27, a subagent; its report with sources: `screenshots/prototype/research.md`,
not in git). The one real-time, fly-through result with nested billows and curled, ragged edges
is Guerrilla's Nubis³ (2023): no surface, but how deep a point lies inside cloud, its kind
(billowy or wispy) and its density, eroded by noise and rendered as a medium. Its turrets come
from offline fluid simulations an artist composites: a kit of shapes, against the rules here.
**No public source shows turrets of different heights out of a procedural generator in real
time**: that step is unproven for every candidate. Houdini's procedural chain (spheres, spheres
replicated on them, the surface moved along its normal by noise in falling sizes, wisps by curl
noise) gives three to four sizes of billow offline. Simulation per tower is past the budget and
differs between devices; coarse simulations and parcels give soft blobs or tables on stems. The
session's own guess (noise carried along rising, curling plumes) found no image anywhere to back
it: an analytic thermal is a mushroom.

**The prototype** (`screenshots/prototype/`, not in git: `src/round2/` and `src/round4/`, each
`proto.html` with `massing.mjs` and `run.mjs`: one tower outside the engine, half a second an
image; `node run.mjs <label> --variant noise5 --seeds 1,2,3 --views side,near,back --par
dispT=14,dispLo=1 --mass gens=1,taper0=1.5,taper1=0.5,k1=0.5,tall=1.35,footAge=0.75`; the
renders of each round beside them). A tower from a seed: a few dozen spheres for its mass
(plumes of different heights in one foot), baked to a distance volume (48 m cells); that surface
moved out along its normal by a field of bumps with creases between them ("alligator" noise) in
four passes, each 2.4 times smaller than the one before (2.5 km to 190 m, a third to 0.4 of its
size high); packed as a signed distance and an age; traced as a medium: young cloud a crisp
edge, old cloud a wide, thinning ramp eaten by wisps, a thin fringe of mist round all of it, the
sun's light with six octaves of multiple scattering, the sky's by how open a place is.
Judged by reviewers who saw only images under neutral letters, beside the author's photographs
and eight of the build's survey renders, from 0 (nothing like the photographs) to 10:

| reviewers | the build | round 1, spheres | round 1, noise | round 2 | round 3 | round 4, torn | round 4, torn, plumes apart |
|---|---|---|---|---|---|---|---|
| 1, 2 | 3, 4 | 3, 3 | 4, 4.5 | | | | |
| 3, 4 | 3, 3.5 | | 3, 3 | 5, 5 | | | |
| 5 | 3.5 | | | 4.5 | 3 | | |
| 6 | 3.5 | | | 3 | | 3 | 4 |

All six put the best prototype set they saw ahead of the build, three clearly (3, 4, 5) and
three slightly (1, 2, 6); the sixth put round 2 itself a little behind the build and only the
plumes set apart ahead. One reviewer is not a measurement (round 2: 5, 5, 4.5, 3). None of it
is near the photographs: no image of any set holds as one on a second look.

What it showed:
- **Lobes from noise beat lobes from placed spheres**: with smaller spheres replicated on the
  mass, "equal knobs parted by dark cracks: a brain", "a corn cob"; with the largest lobes from
  the first pass of noise, "unequal lobes, a real cleft, sky beside a lobe". Placed primitives
  read as primitives ("balls stuck on", "a snowman").
- **What made it cloud and not plaster** (round 2): a fringe of mist (a density of 0.03 over
  110 m outside the surface), creases rounded at the bottom ("hairline cracks" read as rock),
  every pass on every face (damped in the valleys of the pass before, faces came out bare:
  "dough"), the passes' noise looked up between the point and the nearest point on the surface
  (at the nearest point alone the surface folds: "flat faces with fissures"). The build "does
  not pass even at a glance"; two or three of round 2's do.
- **Plumes set apart** (their feet 0.5 to 1.05 of their radii from the main one's, for 0.3 to
  0.8) answer "one volume" best: "3–4 real turrets, differing in height and girth, with deep
  shadow or a V of sky between", 6 of 10 on that point against 3 to 4 for everything else;
  still "stumps side by side on one block", none riding another's shoulder.
- **Round 3, a step back** (the session had judged it better: the fifth time its eye lost): the
  first pass's lobes at 1.9 km for 2.5 fused the turrets ("one closed cone or post"); 34 m of
  billows from the trace's 3D noise and a thinner fringe read as "sugar-crusted snow on rock".
- **Ragged is still open**, both ways tried: old cloud as a wide, thinning ramp (round 2) is
  "blurred, cotton wool, a dust skirt", and its surface moved in and out by wisps as far as
  they are wide, with a crisp edge (round 4), is "hoarfrost on a bush, shredded paper": hard
  white flakes over dark gaps. What the reviewers ask for: "pale, low-contrast, drawn-out
  strands with sky through them", on one side of a tower only, and crisp rounded billows
  carried down to the foot elsewhere.
- **Still short otherwise**: against the light "a pink chalk boulder" (no dark core, no shining
  rim); "a man-high heap": too few sizes on the crowns for a tower kilometres tall (the build
  reads larger, by its haze and its neighbours); turrets that sprout from each other's
  shoulders. The best untried state: round 2's medium with the plumes set apart
  (`round2-split/`: rendered, not reviewed).
- **The author, of round 2** (2026-11-27): "i like the shapes of round 2. it is not one volume
  anymore and more jagged. keep iterating the prototype." And of the comparison: "the build
  sheet has a different render (lightning, etc.), it is not fair to compete against it like
  that." The scores above are from that unfair comparison (one tower in plain daylight on a
  bare floor against the build's sunset frames); what follows is like for like.
- **Like for like** (rounds 5 to 9, `src/round5` to `round9`): five towers in a 40 km volume
  (96 m cells), the piece's hour (a golden sun 7° up, a violet-blue sky, haze; the frames' tone
  matched to the build's: its darkest third and brightest tenth, `tone.mjs`), cameras as the
  survey's. Two reviewers a round, 0 to 10:

  | reviewers | the build | round 2's shapes | round 5 | round 6 | round 7 | round 8a | round 8b | round 9 |
  |---|---|---|---|---|---|---|---|---|
  | 7, 8 | 4, 4 | 2.5, 3 | 3.5, 4.3 | | | | | |
  | 9, 10 | 3.5, 3.5 | | 3, 3 | 4.5, 4 | | | | |
  | 11, 12 | 4, 4.5 | | | 3.5, 3.5 | 4.5, 4.5 | | | |
  | 13, 14 | 4, 3.5 | | | | 3.5, 3 | 4, 3.5 | 3, 3.3 | |
  | 15, 16 | 5, 3.5 | | | | | 3.5, 4 | | 3, 3 |

  **Where it stands after nine rounds: level with the build, for opposite reasons.** Round 8a
  (`round8a-scenes`) is the best state. Every reviewer since round 5 says the same two things:
  the prototype's towers are built better ("real heaps: 2–5 turrets differing in height and
  girth, sky or deep clefts between", one volume 5–6 against the build's 3–4; one tower "the
  best-built of all the renders"), and the build is made of better stuff (lit, "the only set
  made of something like cloud"; its turrets end in domes; it reads larger). One reviewer's
  advice for the build: "build each tower as [the prototype] does; keep [the build's] skin,
  light and domed heads". The prototype's medium and its light have not earned their place
  yet: against the light it is "sea stacks with a sugar rim", in shade "blue clay".

  So the unfair comparison had flattered the prototype: in a scene 35 km off, round 2 is
  behind the build ("miniature: man-high sand heaps under a tilt-shift blur", "sandpaper
  grain": the fringe of mist, 110 m wide, is a lens's blur from there, and eight frames of
  jittered steps are grain). "W has the anatomy; T has the size and the edge."
  - Round 5: plumes that start on the main one's flank part of the way up (turrets from
    shoulders), and the foot no older than the rest: clearly ahead of round 2's shapes.
  - Round 6: a crisp crown (the fringe 35 m on young cloud), 24 frames, and the two smallest
    sizes of billow (200 and 87 m) made in the trace as packed domes looked up toward the
    nearest point on the surface (the bake's cells, 96 m, cannot hold them; as alligator's lone
    bumps they were "pimples"): slightly ahead of the build with both reviewers. Its faults:
    "still a miniature, a dozen cells across a tower" (its cameras framed the towers small and
    alone on a bare, smooth floor, which reads as a lens's blur), "one cell size coated evenly:
    cauliflower, bubble wrap, a honeycomb against the light", turrets that "taper to cones and
    spikes" where the photographs' swell into domed heads, "fur and dust" where strands
    should be.
  - Round 7: turret heads that swell (a column's taper 1.4 to 0.65 of its radius, its head as
    wide as its neck or a little wider: with heads 1.3 of the neck and eight plumes a tower was
    one block again), the fine billows in mixed sizes, cameras 19 to 22 km from a tower as the
    build's frames have them: scale 4 for 2, heads 5 for 3.
  - Round 8a: the fine billows on all young cloud (rationed by patches, crowns came out bare:
    "dough, six lumps across"), a third size (38 m) for near views, a crisper edge (32 m, the
    fringe 22 m): "three sizes, 20–25 across". **8b, the small sizes leading** (the two largest
    passes lower): "one-size popcorn over everything, turrets merged into one hull": the large
    lobes must lead.
  - Round 9, a step back with both reviewers (round 8a nearer in 8 and in 6 of 8 images): heads
    1.0–1.2 of the neck with rounder spheres fused turrets; the first pass cutting less deep,
    and the fine billows kept to the youngest cloud, left "a pitted sponge, pumice"; old cloud
    as a calm body drawn back with veils outside it: "corduroy stripes", "combed fur", "TV
    static". Several changes at once, so which of them did it is not known: one change a set
    from here on.
  - **The floor** (the author, 2026-11-27: "the floor doesn't matter for now"): the prototype's
    sea is a stand-in; smooth, it read as a lens's blur, and with cells of 340 m as "a pebble
    floor" that made the towers miniatures. Reviewers are told to leave it out.
- **Ragged** (the author, 2026-11-27, asked for it again: "can you try ragged again? or is that
  not likely to be possible?"; and "bake time doesn't matter, only the frame time matters").
  Every way that lays a fixed pattern of noise over old cloud reads as that pattern: a wide
  eaten ramp "dust kicked up"; a fringe "fur"; strands as sheets and filaments along the wind
  "bristles, hatching, a rope draped over a tower"; scraps placed beside a tower "crumbs", "a
  dark smear". What moved it is the bake carrying the cloud's own shape through a flow:
  - **Round 10, smeared along a flow** (how much old cloud lies upstream of a place, baked as
    a fourth channel; streaks across the flow in the trace): the author: "it looks completely
    blurry". A smear is blur by construction. Rejected.
  - **Round 11, bent through a flow** (`src/round11`: the distance volume looked up where a
    point came from, followed back through the curl of a slow noise at two sizes in 32 to 40
    small steps, then drawn back 50 to 80 m so thin bridges part; old cloud's edge as crisp as
    young cloud's, no noise on it): ragged 4.5 from both reviewers against the baseline's 3
    and 2: "hooks and tongues with sky between, pieces break off, crisp crowns on one side and
    torn flanks on the other". But "horizontal shelves, layered sandstone, soft-serve spirals"
    (the eddies were drawn twice as long along the wind: rolls about a level axis) and "small
    opaque flakes: confetti, burnt paper, twigs".
  - **Round 12** (`src/round12`, `round12-shreds`): eddies as long one way as another and
    larger (tiles of 9 and 3 km, reach 1.5 and 0.5 km), drawn back 110 m (fewer, larger
    pieces), old cloud also drawn out one way
    (downwind and down, by up to 1.4 km, differing from place to place across that way:
    fingers of the cloud's own edge), none of it within a kilometre or two of the foot, and old
    cloud thin at its outside (0.07 of the density, 0.75 from 400 m in) with its outline crisp:
    pieces a few hundred metres through let the light and the sky through. One reviewer
    (opus): ragged 4 against round 11's 3 and the baseline's 1 ("closest to the photographs in
    how much it covers and in showing sky through"; three of its loose backlit puffs "would
    pass as a photograph if cropped out", the first ragged parts of any round to); overall
    level with the baseline (4 and 4). Its faults: "dark blemishes inside the fray: a shrub, a
    mud smear, scorch marks" (dense, self-shadowed pieces), edges "fibrous or lacy: torn paper,
    a wasp nest". Its advice, the next change: fray by thinning, not by cutting (the density of
    the ragged band several times lower still, pale and lit from within), in small rounded
    puffs and streaks drawn one way, over 20 to 40% of an old tower's lower or downwind flank.
  - **Round 13** (2026-11-28, `src/round13`, `round13-tufts`; the sets from here on hold four
    views from 20 km and four of old towers from 13 km, where the fray fills the frame). What
    it found on the way:
    - Round 12's dark blemishes were the sky's light dimmed by how deep a place sits: a dense
      body under a thin veil lit as if 400 m inside a cloud. Dimmed by how much cloud lies over
      the place (the old profile summed from the surface in), they are gone.
    - Thinning round 12's skin alone (0.07 to 0.025) leaves the same shredded sheets, fainter
      and grainier. At the medium's 0.07 a metre a sheet 150 m through is opaque at a tenth of
      the density: what shows is the bent shape, and round 12's is wrong from 13 km ("an
      explosion throwing chips, combed straw, a sponge full of holes"; without the fingers,
      flames). Its 20 km views had hidden that.
    - The photographs' old cloud keeps its heaps and frays at its margin only, in small soft
      tufts beside crisp crowns (photo 5, 8, 14): a flow that reaches 1.5 km rearranges the
      whole body.
    The candidate: a mild flow (24 steps, reach 500 and 260 m, tiles of 5 and 1.8 km, drawn
    back 30 m, no fingers) under a thin soft margin (the density 0.75 of (depth / 300 m)^2.5,
    no skin) and that light. One reviewer, three sets: the candidate ragged 5.5, material 5.5,
    built 5.5, overall 5, the highest of any round ("the old sides fray into soft tufts while
    the crowns stay knobbly"; blur "mild only"); round 12 again 3, 2, 4, 2 ("it frays, but
    into debris"); the same margin with no flow 2, 4, 5, 3 (`round13-noflow-rejected`: "smooth,
    opaque lobes that look out of focus: a melted snowman, a marshmallow, a thumb"). So soft
    alone is blur, and soft with the cloud's own bent shape under it is not. Its faults:
    "opaque right to its edge: a fuzzy fringe, not thinning cloud you can see through"; a
    whole old tower "a smoke or ash plume" with no crisp crown left; stipple in the shade (the
    prototype's light, from too few frames). Its ask: thin over a large depth on old flanks
    and downwind sides until sea and sky show through, the tatters drawn out one way, the
    crowns kept crisp.
  - **The author on round 13** (2026-11-28): "the images have completely blurry spots, didn't
    you notice that?", and then: "it was rather a smear than blur", "just make sure to check
    the images before giving them to the reviewer". The spots were there (the worst at a
    tower's foot and on a tower near the camera) and had been passed as soft old cloud because
    the reviewer called them mild. No rule about softness follows from it (the session first
    read one in, and was corrected): the fault is a smear, and every image of a set is looked
    at in full before a reviewer gets it. The cause was one thing: a margin 300 m deep is a
    smear wherever the bent shape does not reach (the feet, which were old and below the
    flow; anything near the camera). Round 8a's old cloud had the same spots.
  - **Round 14, first try, dropped before its review ended** (`round14-deep-margin-rejected`):
    the reviewer's ask taken literally, the margin 550 to 900 m deep with the edge drawn out
    downwind. A whole old plume turns into a glowing haze ("dust kicked up" again), a drawn-out
    flank into a curtain of spray.
  - **Round 14** (`src/round14`, `round14-defined`, `round14-defined-nibbled`): old cloud only
    on a tower's downwind side (the massing's `lee`: age by how far downwind of the tower's
    axis a sphere sits, under one wind for the scene; no plume old as a whole, crowns and feet
    young), bent by round 13's mild flow, its edge as defined as young cloud's (40 m). The
    second set also nibbles old cloud's outer 220 m with a wispy noise of 90 to 350 m, the cut
    defined. One reviewer (told, wrongly, that softness as such is a fault): defined ragged 4,
    material 4, built 5, overall 4; nibbled 3, 4, 5, 3.5; round 13's set 3, 2.5, 3.5, 2. It
    found a smear this session had missed on a sheet: a flat patch at the foot of a mass, old
    cloud below where the flow acts, with none of the trace's fine billows on it. And it named
    the fault of every bent flank: "melted wax lumps, flat plaster plates, a buttery
    brushstroke"; its ask: "torn apart rather than melted together", the fragments keeping the
    crowns' fine billowing. The flow bends cloud that already carries its billows and
    stretches them smooth: a smear by construction.
  - **The author on what the prototype is for** (2026-11-28): "the prototype is only about the
    shapes, right? or about other things too? because then you can't ask the reviewer if it
    can be mixed up with a real photograph". Shapes only: what would carry over is the bake.
    Its light, material, sea and sky are stand-ins, and every score on a scale whose top is
    "would pass as a photograph" (and "material", "overall") judged them too. Rounds 12 to 14
    had drifted into tuning the stand-in (skins, soft margins, the sky's light), which is
    where the smears came from. From round 15 a reviewer is asked about shape alone (outline,
    massing, the sizes of billow, how an old flank is shaped against a young crown: "clay
    models of clouds"), and old cloud is rendered with young cloud's edge and fine billows, so
    a round differs in its baked shape only.
  - **Round 15** (`src/round15`, `round15-torn-then-billowed`, `-mild`, `round15-no-flow`):
    torn, then billowed. The flow runs after the first pass of lobes (2.5 km) and before the
    passes of 1 km (at half height on old cloud) and 440 m, so the billows sit on the torn
    shape; "old", for the trace too, is exactly where the flow acts (age and height), so
    nothing old is left unbent. Three sets: no flow; the mild flow (reach 500 and 260 m, back
    30 m); a stronger one (32 steps, reach 900 and 400 m, back 80 m). All 24 images looked at
    in full before the review: no smear; the stronger flow's flanks are crisp tatters and
    hooks with sky between, in places plates, with a few chips loose in the sky. The reviewer,
    on shape alone (massing, billows, old against young, shape overall): mild 5, 4, 5, 4.5; no
    flow 5, 4, 1.5, 4 ("it has no old parts: every edge is the same rounded knob"); stronger
    5, 3.5, 4, 3.5 ("dead coral, burnt grass, a fir tree, a lattice"). The mild flow's old
    flanks are "frayed, torn… in a believable place", 10 to 20% of a tower, but "crisp chips
    and flakes" and, on one flank, "dripping candle wax". The fault it put first is every
    set's: "almost every tower is covered in one size of bump… a heap of gravel".
  - **Round 16** (`src/round16`, `round16-deeper-clefts`): the same three sizes with deeper
    clefts (the first two passes a fifth to a quarter higher, the smaller billows off the
    clefts: gain 0.6). Billows 4 against 3.5, shape overall 4.5 against 4, "slight", and from
    20 km still "bubble wrap". Tried beside it and not sent: the smaller billows on the lobes'
    tops only (`round16-tops-only-rejected`: bare lobe sides, balloons) and fading on a
    tower's lower flanks (smooth dough at the feet: the featureless patch again).
  - **The author on the billows** (2026-11-28, with two of the photographs, "just an
    opinion"): "from afar it still looks like one size of bump. look at the reference images".
    In them a turret is a few large rounded lobes, a quarter to a third of its width, with
    deep shaded clefts; what a lobe carries is about a fifth of its size, and so on down:
    sizes clearly apart. The prototype's stepped by 2.3 (2500, 1050, 440, 200, 87 m): two
    neighbours that near blend into one field, 15 to 25 pixels from 20 km.
  - **Round 17** (`src/round17`, variant `apart`, `round17-sizes-apart`): sizes four times
    apart: lobes of 2.6 km with the most relief (1300 m), billows of 600 m on them (320 m,
    off the clefts), the trace's fine ones from 150 m. The reviewer, against round 16 (massing,
    billows from afar, billows up close, old against young, shape overall): 5, 4, 4, 3, 4.5
    against 4, 3, 3, 3, 3.5: from afar "two sizes: lobes of 40–70 px… the crown splits into
    2–3" where round 16 is "gravel on a hull". But "lobes under bubble wrap, not lobes on
    lobes": the lobes "rounded balloons or potatoes" with the small size spread evenly, the
    size between missing (a noise of 600 m cells makes bumps of 300 to 400 m). Also named, for
    later: the towers are "narrow, straight-sided columns", not broad crowns of many turrets
    side by side (photo 13, 16, 3); old flanks "wax drips, stacked shelves, bracket fungus".
  - **Round 18** (`src/round18`, variant `nested`, `round18-nested`): lobes on lobes. Three
    sizes about three times apart, each half as high as its size: 2.6 km lobes (1300 m), 870 m
    sub-lobes over each lobe but for its clefts (430 m), 330 m bubbles gathered on the
    sub-lobes' tops (160 m), the trace's from 110 m. The reviewer, against round 17: billows 4
    against 3 from afar and up close, shape overall 4 and 4 ("slight to none"): the crowns
    "nest properly" and the even coat ("frogspawn") is gone, but new "concave cups and craters
    and bare dough faces… pits read as sponge or skull". Its ask: "take out every concavity":
    bulges strictly convex, overlapping like scales, dark creases between.
  - **Round 19** (`src/round19`, variant `domes`, `round19-domes`): the bake's bumps were
    bells, whose flared skirts dip into cups between neighbours; the trace's fine billows are
    packed domes (convex, a crease where two meet). The bake's passes now raise domes too:
    lobes from cells of 1.6 km (1150 m high, the clefts cut 0.62 of that in), sub-lobes from
    480 m (280 m, off the clefts), the trace's from 120 m, flatter. The variant's first
    numbers (cells of 1.2 km and 400 m, the clefts cut 0.45 in, sub-lobes nearly everywhere,
    the trace's domes high) made the towers bulkier, fused their turrets and coated everything
    evenly from 20 km: not sent. As this session sees the set that was sent: convex lobes with
    deep clefts lead from 20 km, sub-lobes on them, no cups; up close some lobes are near-equal
    balls ("a bunch of grapes").
  - Round 19's review, against round 18: billows 5 against 4 from afar ("reads as cauliflower
    from afar", three sizes) and 4 against 3 up close, shape overall 4.5 against 4; but
    massing 4 against 5: "one column with a domed head, an egg or thumb under bumps", lobes
    "too spherical and too equal… grapes in bubble wrap", balls on necks.
- **Known methods, asked by the author** (2026-11-28: "are you following known methods?", with
  a copy of the Nubis³ deck that has its speaker notes; its text is read in full). For shapes
  at this scale the deck has nothing to follow: its forms are fluid simulations ("Aero", in
  Houdini, growth only) composited by an artist; metaballs, meshes and particles were dropped
  as "tedious and unrealistic"; its noise is one 128³ texture tiled at about 100 m (one cell
  here, 3 to 4 pixels from 20 km) eroding the profile; its world is 4 km wide and 500 m tall,
  and it says nothing of towers or of views from afar. Its earlier envelope method (the
  profile as a product of a top, a bottom and an edge gradient, eroded by noise) makes layers
  ("freeform modelling: no"). The known method that bears on shapes is Houdini's chain
  (spheres, replicated spheres, billowy noise along the normal in passes, wispy noise along a
  curl field), which the prototype started from and then left by hand: plume massing, the
  flow between passes, small billows gathered on larger ones' tops, domes for bells, and
  every size and height (the docs' example cuts the height to 0.35 a pass; here about 0.5).
  Neither recipe has been run by the book as a control.
- **Errors of method, as far as this session sees them** (the author, 2026-11-28: "you might
  have made some methodical errors (review judgement, focusing on the wrong things)"; and
  "have a second look on earlier round's shapes (for example round 2)"):
  - Rounds 1 to 14 were scored on "would pass as a photograph", which judges the stand-in
    light and material with the shapes; rounds 1 to 4 also against the build in another light.
  - The towers' massing was changed in rounds 5 to 8 (less taper, swelling heads, plumes
    apart, shoulders, no scraps) on such scores, and never held against round 2's on shape
    alone, though the author had said of round 2: "i like the shapes".
  - Rounds 10 to 14 worked on the stand-in medium (ragged by softness), not on shape.
  - One reviewer a round, a new one each time, no set kept as an anchor: half-point gaps
    steered the work, and each review's "next change" turned it another way (sizes apart,
    nested, domes).
  - The reviewers were handed lists of faults to look for, and once a rule the author had not
    set.
  - Two seeds and one set of cameras for every round; variants dropped by this session's eye
    before a reviewer saw them, the eye PLAN records as having lost five times.
  - Several changes in one set more than once (rounds 5 to 9, 14, 19).
  The second look (`second-look-round2-shapes`, `-split`, `src/second-look`): round 2's towers
  from its own massing code, set in the scenes' places and seen from the eight cameras in the
  bench as it is now, beside the later towers with the same billows (so the two differ in the
  massing only) and round 19; the reviewer writes its own checks from the photographs before
  it sees a render, and is given no list of faults. As this session sees round 2's towers
  there: broad feet tapering to spires of different heights, a jagged outline with sky
  through it in places, loose crumbs beside the flanks (its scraps); the later towers are
  columns with rounded heads.
  - **The second look was itself unfair** (the author, 2026-11-28, of a second-look render
    beside `round2-split/s2-side.png`: "why does the new render look so bad?"). The bench had
    changed under the shapes. `why-the-new-render-looks-bad.png`: that image's tower from its
    camera, round 2's own code reproducing the saved image byte for byte, then one change at
    a time: today's light colours alone (the sun twice as strong and orange, the sky's light
    a third lower, round 5's match to the build's tone: warmer, harder, the shade brown);
    today's medium alone (every edge crisp, the fringe of mist cut from 0.03 over 110 m to
    0.014 over 22 m: plaster); today's cells alone (96 m, three passes: no visible loss, the
    cells are innocent); all three; and today's code, the worst (a darker sky, the trace's
    fine billows as packed domes, a cobbled sea). The tower's shape is the same in all six.
    So: the second look's review (round 19 5, the later towers 4, round 2's 3) saw round 2's
    massing through that bench, on other towers than the author knew, and does not count
    against round 2; and the "shape only" rounds 15 to 19 were judged where every bump is lit
    like a ball, so part of "one size of bump, gravel, bubble wrap" may be the bench's.
    Rendered in round 2's own bench instead (`round2-bench-round2-split-towers.png`,
    `round2-bench-round8a-towers.png`): the later towers there are pillars side by side, and
    their old plumes are the out-of-focus kind (round 2's wide ramp for old cloud).
  - **The frozen bench** (the author, 2026-11-28: "yes, do that. use round 2's light, mist and
    sea with nothing out of focus."; `src/bench`, built by its `mkbench.cjs`): today's page
    with round 2's trace shader and round 2's render function put back whole, so the light,
    the mist, the sea and the trace's fine detail are round 2's and only the bake (massing,
    passes of billows, their options, the flow) is today's; one switch in the pack, `--young
    1`: every part of a tower drawn as young cloud (round 2's wide ramp for old cloud is what
    was out of focus). Its test: `--variant r2 --seeds 2 --views side --par dispT=14,dispLo=1`
    with round 2's split massing reproduces `round2-split/s2-side.png` byte for byte with the
    switch off. Nothing in it changes from here on but the bake; a set is one tower from
    `side`, `near` and `back` for seeds 1 to 3, 48 m cells; the anchor (`bench/anchor-round2-
    towers.png`: round 2's own towers, plumes apart, its four passes) goes into every review.
    The order of questions: the massing (the anchor against round 8a's: `bench/later-
    towers.png`, as this session sees them turrets apart that taper, against pillars with
    rounded heads side by side), then the billows (sizes apart, nested, domes), then the
    downwind tear; one change a set; the reviewer writes its checks from the photographs
    first and is given no list of faults.
  - **The massing, asked again in the frozen bench**: round 2's towers are the better ones,
    "clear", about 80% sure: outline and massing 5 against 3 from 21 km and 5 against 4 from
    11 km, relief 4 and 4 (the same passes), shape overall 5 against 3. The later towers
    "keep a constant width up vertical walls… boulders and boxes", "cut straight into the
    floor at full width"; round 2's have "broad feet, turrets separated and tapering". So
    rounds 5 to 8 made the massing worse, and the massing goes back to round 2's with the
    plumes apart. Its own faults: "four turrets of near-equal height… a row of teeth", "three
    vertical fingers of constant width", a knob on a neck; its ask: a stepped foot of lower
    shoulders (a tower 1.5 to 2 times wider at the sea than at two thirds of its height), one
    leader with the other turrets at 50 to 80% of it. For the relief, the same ask as every
    shape review: bumps tied to the size of the lobe they sit on, the fine ones on heads and
    upper edges, no pits. Seen by the reviewer and missed by this session on a sheet: grain
    on a near view's lit lobes (24 frames), and round 2's scraps as "a detached flat sliver…
    a blurred smear" and "a thin fin": the anchor goes on without scraps and with more
    frames, and near views are looked at one by one at full size.
  - **The target, from the author** (2026-11-28, with two of the photographs: the heads seen
    from an aircraft against dark blue sky, and the towers rising from a deck under a grey
    layer): "create shapes like here". In both a head is a few large rounded lobes, convex,
    unequal and bunched, each carrying smaller ones, those finer ones still, crisp at the
    crowns.
  - **The billows, asked again in the frozen bench** (round 2's towers, plumes apart, no
    scraps, 64 frames; `bench/anchor.png`, `billows-nested.png`, `billows-domes.png`,
    `billows-irregular-lobes.png`). As this session sees them: round 2's four passes of bells
    are irregular but one middling size of bump; the nested bells (round 18's) put knobs on
    the lobes like knuckles, not sent to a reviewer; the domes (round 19's) are nearest the
    target in kind (convex lobes with smaller ones on them) but balls, near-equal; so a
    fourth set, **irregular lobes**: domes looked up through a slow bend of space (a dome
    pass's `dome` is 1 plus the bend), in three passes (cells of 1.7 km, 540 m, 175 m, each
    about a third of the one before, the smaller ones off the clefts and on the tops), under
    round 2's fine detail: lobes unequal, leaning, bunched and merging. Its faults before any
    review: one tower hollowed between its plumes (the first pass cuts 0.6 of 1150 m in), a
    ball stacked on a head here and there, the finest level faint. The reviewer (it took the
    targets to be photo 6 and photo 2), from 21 km, from 11 km, overall: **the anchor 6, 5,
    5**; the irregular lobes 4, 4, 4 ("more cloud-like than the domes, but doughy: bumps on
    cushions, the finest size missing, the heads too big… a snowman"); the domes 3, 2, 2
    ("spheres covered in equal dimples: grapes, bubble wrap, a golf ball", mushrooms). The
    anchor "from far away has the right ragged, multi-scale outline"; its fault is up close:
    "eroded rock or sponge: concave pits, crack-like creases, the same texture everywhere".
    So in a fair bench round 2 is the best state on massing and on billows, and the sizes
    apart, the nesting and the domes of rounds 17 to 19 were steps back that the harsh bench
    and single reviews had scored as gains. Its asks, for the anchor's small sizes only: make
    them convex (round-topped cushions a quarter to a sixth of a head with bulges a fifteenth
    to a thirtieth crowded near their tops, no pits, no crack lines), then grade them by
    height (crisp and dense on a head's upper third, broader and calmer on its lower third,
    a head no more than 1.15 of its neck).
  - **The anchor's small sizes made convex, two ways** (`bench/small-sizes-no-pits.png`: the
    440 and 190 m passes cut in 0.15 of their height for 0.4, so bumps stand proud;
    `bench/small-sizes-as-domes.png`: those two passes as irregular domes from cells of 230
    and 100 m): both keep the anchor's large forms; the differences are small. The reviewer
    (small relief from 11 km, from 21 km, overall): no pits 5, 4, 4.5; the anchor 4, 4, 4;
    small domes 3.5, 5, 4 ("the florets are gone and the crowns turn to pillows"); gaps
    "slight", about 60% sure. The anchor had 5 overall one review earlier: a point is within
    a reviewer's noise, and a gap that small is not a result. Of no pits: "crowns are crisp
    and cauliflower-like, but the same relief covers everything"; its first ask: the small
    relief tied to place.
  - **Graded by place** (`bench/small-sizes-graded-by-place.png`; a pass's `place`: its share
    on faces that do not look up, `low`: its share on a tower's lower part): the no-pits set
    with the 440 m pass at 0.4 and 0.6, the 190 m pass at 0.3 and 0.5. As this session sees
    the near views: crowns and the tops of lobes keep their crisp small bulges, flanks and
    lower parts are calmer, broader swellings. The reviewer (relief from 11 km, relief and
    outline from 21 km, overall): the anchor 5, 5, 5; no pits 5, 4, 5 ("its relief can't be
    told from the anchor's"); graded by place 3, 4, 3, clearly last ("doughy lobes with
    facets and creases… calm patches appear anywhere, high turrets included"): the grading
    went by which way a face looks and by height above the sea, not by a turret's own crown.
    Three tries at the small relief, no gain: dropped. Faults of the picture it named in all
    three sets, missed by this session: grain where a lit lobe thins into shade, thin bright
    arcs across a lobe, a straight seam across one tower, a detached ball above a crown.
  - **The author, 2026-11-28: "compare the prototype with the 2 reference images, aren't
    there things fundamentally different looking?"** (and: "you can also take the other
    reference images into account"). Yes, in kind (`bench/compare-with-photographs.png`):
    (1) a photograph's cloud is a heap of round, taut lobes that overlap like scales, each
    with a clean arc for a rim, a smooth face and a shadow under the rim (photos 5, 13, 17
    are nothing else); the prototype is one lump with a relief of knobs, pits and wrinkles;
    (2) the largest lobes, a quarter to a third of a tower across, lead and carry the
    smaller ones; in the prototype the middle size covers everything ("one size of bump");
    (3) towers end in domed heads as wide as what carries them, several side by side; the
    prototype's taper to knobbly spires; (4) much of a real cloud is smooth, small relief
    on crowns and rims only; (5) crisp heads beside bases and old parts that dissolve. Not
    shape, but half of the look: the bench's low sun rakes the relief and shows every pit
    (the same towers under a sun 55° up, `--sunelev 55` with a white sun, look far more
    like cloud), and the photographs' cloud stands in a crowd on a textured deck. The cause
    in the method: every size of form is one tool, a surface moved along its normal by
    noise, which gives a relief on a lump: no lobe overhangs another, no rims overlap, no
    face stays smooth. Rounds 13 to 19 and the three sets above tuned that relief. Round
    1's verdict against lobes as placed spheres ("a brain", "balls stuck on") came from
    one review under the method since found faulty, with spheres of near-equal size, half
    out of the body and spread evenly; photographs 13 and 17 do look like a brain.
  - **Lobes as round bodies** (`src/bench/massing-lobes.mjs`, variant `lobes`;
    `bench/lobes-as-bodies-vs-anchor.png` beside photographs and the anchor, under both
    lights): round 2's trunk made slimmer (`girth=0.72`), then caps set on the body's
    surface in three sizes, each on the one before (330 m to 1.35 km, 120 to 620 m, 95 to
    260 m in radius): a lobe's centre lies 0.3 to 0.65 of its radius inside the body (a
    cap, not a ball), a later lobe overlaps an earlier one, the largest spread over the
    whole trunk, the smaller ones in bunches where a parent has open air; of the bake's
    passes only the two small ones (440 m at 110, 190 m at 55, no pits) as a crinkle. 3 to
    7 thousand blobs a tower, baked in under a second. As this session sees it: from 11 km
    it is the photographs' kind for the first time (round lobes carrying smaller ones,
    rims, a shadow under each, crowded crowns); from 21 km the small lobes take over
    ("broccoli, a shrub": the large lobes are buried under their own children), a tower
    reads as a few stumps with rounded tops, one tower stands on a bare mound (the foot
    carries no lobes), and every rim is soft (the bench's mist).
    Two steps on, the same day (`ed-heads.cjs`, `ed-cover.cjs`; `--mass
    …,girth=0.72,a0=12,a1=20,upA=0.2,b0=3,b1=7,c0=3,c1=6,flank=0.8 --pass
    "1:amp=110;2:amp=55"`): fewer of the largest lobes, each standing prouder (0.45 to 0.85
    of its radius out) with the smaller sizes gentler (0.2 to 0.65), so the large ones lead
    from 21 km; a dome 1.1 to 1.45 of the trunk's top wherever the trunk has open air above
    it (set from the top down, so a dome shades those under it: heads and shoulders);
    swellings on the foot's open rim. With the middle size in bunches only, large lobes
    stood as bare balls ("a boulder at the foot"): each large lobe now carries gentle
    smaller ones all over and proud ones in bunches toward its crown. As this session sees
    it: lobes of several sizes read from both distances and under both lights, heads are
    domes; one tower is still a cone of tiers, rims are soft, and against the light it
    differs little from the anchor. The author: "i like the approach of lobes, but right now
    it barely looks different from the other one. compare it to the reference images
    again." And review 38 (lobes from 11 km, outline from 21 km, a tower's build, overall):
    the anchor 5, 4, 4, 4.5; these lobes 4, 4, 4.5, 4, the anchor slightly ahead, 60% sure:
    "a skin of same-size beads, which is exactly a thumb under a skin of bumps", "conifer
    and snowman silhouettes", "only two levels, balls plus fuzz; a head-sized floret is
    missing"; they win on clean clefts and domed tops. Measured on photograph 6 against the
    same framing: the largest lobes that read are 0.35 to 0.45 of a turret's width there
    and 0.2 to 0.24 here; 5 to 8 of them on a turret's sunlit face there, 25 to 30 here;
    a head is one dome a turret wide there and a cluster of small lobes here. Many large
    lobes spread over a hidden column cut each other into small pieces, and two sizes of
    noise over everything bring the anchor's roughness back: dropped.
  - **Stacked domes** (`src/bench/massing-stack.mjs`, variant `stack`, `--mass
    d0=0.5,d1=1.05,footAge=0.75`; `bench/stacked-domes-vs-anchor.png`, and under each
    light `stacked-domes-bench-light.png`, `stacked-domes-high-sun.png`): the anchor's
    plumes (the same places and heights, draw for draw), each now a chain of a few great
    caps about as wide as the plume (0.8 to 1.1 of its radius, 0.45 to 0.8 of a radius
    apart, each bulging to another side; the last one the head, 1.0 to 1.2 of the plume's
    top), creases kept (a blend of 0.18 of a radius for 0.5). Each cap carries 7 to 12
    lobes of 0.42 to 0.65 its radius standing 0.45 to 0.7 out, a parent's lobes chosen
    apart from each other and set together (they stand on the parent, not on each other);
    those carry 6 to 10 of 0.3 to 0.5, gentler; those 4 to 7 more; middling lobes fill a
    cap's bare face; one fine pass of noise (190 m at 45) as crinkle and no other. With
    caps a full radius apart and 5 to 9 small lobes each it was "snowmen with warts"
    (not shown). As this session sees it: for the first time it is plainly not the
    anchor: turrets end in domes a turret wide, some overhanging with a shadowed collar,
    and the large lobes read from 21 km under both lights. Short of the photographs: rims
    are soft (the bench's mist), the forms are evenly puffy ("inflated") where the
    photographs' are crisper and more unequal, one tower is still a cone, and a tower
    stands alone on a bare floor. Not reviewed.
  - **The author, of the stacked domes** (2026-11-28): "yes it is the right direction, but
    you need to improve the prototype again before you let it review. but i'm not really
    sure, i can't judge it. the prototype is a single cloud which stands alone. photograph
    6's, also 2's, fundamental shapes still look different. i feel like the prototype is
    too much one single shape." Read at the scale of the whole cloud: photograph 2 is a
    ridge about three times wider than its visible height, eight or so heads of very
    different sizes out of one common mass; photograph 6 two great masses with shoulders,
    side arms and loose pieces, small cumulus all round; the prototype three or four
    similar pillars, each a neat stack from a bare floor, joined only at the foot.
  - **The whole cloud** (variant `complex`: `massing-stack.mjs` with `complex`, a field 20
    km across at 48 m; views `cside`, `cnear`, `cback`, `cair`;
    `bench/whole-cloud-vs-photographs.png`, `whole-cloud-bench-light.png`,
    `whole-cloud-high-sun.png`): a convective complex in place of one tower's few plumes.
    Thermals rise over a patch longer than wide (half-length 3.6 to 4.8 km, half-width 1.5
    to 2.2), 16 to 23 of them, many weak and few strong (tops from 0.13 to 0.94 of the
    strongest's, the strong near the core), each a stack of domes as above, so they share
    one body and their heads stand at very different heights and sizes; a weaker patch 5
    km to one side; 16 to 23 weak thermals over the field as low heaps on the deck; no
    broad foot under it (with one, the foot's swellings were "a pancake" in front of the
    cloud). 11 to 15 thousand blobs, baked in two seconds. As this session sees it: a wide
    mass with many heads at different heights, shoulders and low heaps, nearer photograph
    2's ridge in build than anything before. Short of the photographs: still a compact
    pile on a flat floor, where the photographs' masses are long and open, with deep
    valleys between heads, and sit in a lumpy deck; the middle size of lobe is too many
    and too equal ("bubbly, a heap of popcorn") where the photographs' domes are smoother
    with subtle lobing; rims are soft. Not reviewed; the anchor's relief on the same
    complex is not built yet (needed for a like-for-like review).
  - **The author, of the whole cloud** (2026-11-28): "my main issue is that it is still a
    compact pile and that the lobe is too many and too equal. think of a strategy to make
    it look like photographs 6 and 2." Measured again: photograph 2 is four times wider
    than its visible height, tall heads at several places along it, valleys between;
    photograph 6 has open gaps to the ground between its masses; a head there has 15 to
    20 lobes on its lit face, 40 to 130 px across on a head of 350, most parted by a faint
    grey crease and only a few by a dark one; one head is knobby and its neighbour a
    nearly smooth dome. The pile came from strength rising toward one core; "equal" from
    every lobe standing out alike behind the same crisp crease.
  - **The ridge** (variant `ridge`, `--cell 56` in a field 24 km across; `ed-ridge.cjs`;
    views `rside`, `rnear`, `rback`, `rair`; `bench/ridge-vs-photographs.png`,
    `ridge-bench-light.png`, `ridge-high-sun.png`). Layout: 5 to 7 groups of thermals
    along a line 11 to 14 km long near the sun's line, bent a little, in two loose rows;
    a group is 3 to 6 thermals within 1.7 km, the rest 0.36 to 0.92 of its strongest;
    two groups strong (1 and 0.78 to 0.95), the others 0.5 to 0.9, in any order along the
    line; 12 to 17 weak thermals between and in front; a loose neighbour 4 to 5 km off the
    line. A turret: its body's caps closer (0.35 to 0.65 of a radius) and melted into each
    other (a blend of 0.3), its head keeping a crease (0.14). Lobes: 6 to 10 on a cap,
    0.28 to 0.75 of its radius, standing 0.2 to 0.8 out and skewed toward faint; the
    smaller sizes in bunches (4 to 9, then 3 to 6), 0.12 to 0.75 out; a faint lobe blends
    in softly (2.5 times the blend) and a proud one keeps its crease; a lobe small against
    its parent stands out less; siblings may overlap (0.6); a thermal's vigour sets how
    many lobes it carries. Tried on the way and dropped: 3 to 6 lobes a cap, most faint,
    on flattened caps: bare "stacked pebbles, dollops"; every cap round and wide at the
    foot with all smaller lobes soft: "a heap of balls"; small proud lobes alone on a
    large face: "pimples". As this session sees it: no single cone any more (heads side by
    side with valleys in two ridges of three, low heaps trailing off), lobes plainly
    unequal, from broad calm swells to knobby bunches. Short of the photographs: the
    masses are still lumps 8 to 10 km long where photograph 2's ridge crosses the whole
    frame; one ridge of three is a blocky wall with a flat top, worst against the light;
    a few small proud lobes still read as buttons; rims soft; a flat floor. Not reviewed.
  - **The photographs' light** (the author, 2026-11-28: "you don't have to stretch the
    ridge, that is enough. could you adjust the lighting so it is like in the
    photographs? the prototype renders are pretty bright and hard to recognize. you can
    send it to a reviewer after that."). `--light photo` in `run.mjs` (`ed-day.cjs`: two
    switches in the trace that leave the bench's own light untouched when off, its test
    still byte for byte): a white sun 38° up in clear air (`sunCol 8.2, 7.9, 7.3`, haze
    500 km), the sky deep blue as a camera exposed for cloud has it (`day 0.3`), shade
    grey-blue, not sky-blue (`skyCol 0.11, 0.14, 0.24`, as other cloud fills it), less
    glow deep inside (`msB 0.55`), exposure 1.35, and the stand-in floor drawn at half
    its brightness (`seaDim 0.5`) so white cloud stands off it. Measured on photograph 6
    for it: lit cloud near white, shade 0.35 to 0.5 of it, deep clefts 0.12 to 0.3, the
    sky's blue about a fifth. Sheet: `bench/ridge-photograph-light.png` (all twelve views
    of each build: `ridge-photograph-light-all.png`, `ridge-relief-photograph-light-all.png`).
  - **Like for like for the review**: variant `ridgeRelief` (`ed-relief.cjs`): the same
    ridges, plume for plume, built the anchor's way (each plume filled with spheres melted
    into a column as round 2's tower fills it, at 0.85 of its girth so the feet are about
    as wide, then round 2's four passes of noise). Review 39: both builds of three ridges
    from four cameras in the photographs' light, shape only. **The verdict** (lobes from
    15 km, outline from 23 km, the build of the mass, overall): the old relief 4, 5.5,
    5.5, 5; the placed lobes 4.5, 4, 3.5, 4; the relief ahead, "slight to clear", 65% sure
    (this session had seen the lobes as plainly better: its eye lost again). "F [relief]
    has the photographs' build (staggered turrets, notches, depth) but the wrong skin. P
    [lobes] has better lobes at the large scale but builds the masses as thumbs and mounds
    of dough balls." Of the lobes build: heads fused and of near-equal height ("the wall",
    "three thumbs", "a single mound"), "stacked equal dough balls, like a caterpillar", "a
    bunch of grapes", the middle lobes too big (one half a head wide), the third size
    "fuzz, not lobes", shallow ("one volume under a skin of balls"); every crown rounded
    (the one statement it meets outright). Of the relief: spikes, fingers and balls on
    stalks for crowns, a turret "jumps straight to tiny bumps… about 60 bumps of 10–15 px
    with no 40–60 px tier", lobes smear into pits and caves. Its three asks, for the
    relief build, are what the lobes were meant to give: a middle size of 4 to 8 crisp
    convex lobes a turret, each a quarter to a third of its width, each carrying lobes 3
    to 5 times smaller, the finest on crowns only; every crown a dome at least half the
    turret wide; one dominant head 1.5 to 2 times the others, the rest stepping down, the
    feet in a shared skirt 1.3 to 1.5 times the summit's width, a slight lean. Faults of
    the picture it named: thin dark crack lines in shade on the lobes build ("cracked mud,
    flagstones": where soft-blended lobes meet), a fur of grain on its lobes, loose specks
    and a hooked tendril on the relief, the nearest lobes out of focus in both.
    So: the mass from the relief's way (tapered columns of spheres abreast, a broad foot,
    the large pass of noise that staggers them), the skin from placed lobes.
  - **The combined build** (variant `ridgeBoth`; `ed-both.cjs`, `place-lobes.js`;
    `bench/combined-vs-photographs.png`, all twelve views
    `combined-photograph-light-all.png`). Lobes placed before the large passes would be
    swollen and merged by them (a surface moved 800 m along its normal rounds off
    everything smaller), so the bake now stops after a pass, hands its distance volume
    to the page (160 MB read back, under a second in all), the lobes are placed on that
    surface and joined into the volume (`sdfAdd`), and the later passes follow. The
    mass: the relief's columns at 0.85 of their girth, their tops wider (0.68 of the
    plume's radius for 0.5, so a crown has room for a dome), the 2.5 km pass as it was,
    the 1050 m pass at 300 for 420 and cut in less (no pits); one head leads (the second
    group 0.55 to 0.75 of it, the rest 0.4 to 0.7). The skin: a dome on each plume's head
    where it has open air above (0.95 to 1.25 of the head's sphere, at most 1.1 km); a
    middle size of lobes all over, 0.3 to 0.6 of the sphere they stand on (so larger low
    down, smaller toward the crowns; 240 to 950 m), standing 0.4 to 0.75 out behind a
    crease, no nearer each other than 0.75 of their radii; small lobes (115 to 270 m) in
    bunches, on crowns mostly (0.15 as many on flanks); a fine crinkle (190 m at 45) on
    faces that look up. Tried on the way: a dome on every part with open air above it
    (giant bare domes at the foot: "boulders"); middle lobes capped at 520 m (one size
    everywhere: "bobbles on a pine cone"). As this session sees it: a leading head with
    others stepping down from a broad skirt, the mass irregular and staggered as the
    relief's, every crown a dome, lobes convex and of several sizes. Short of the
    photographs: the lobes still read as round bobbles of two sizes; ring marks on some
    faces (a lobe barely through the surface); the low outliers are smooth mounds; the
    nearest lobes out of focus; rims soft. Before the author; not reviewed.
  - **The author, of the combined build** (2026-11-28): "i don't know why this is so
    difficult for you. i'm running out of ideas on what to do. no matter what you do, you
    don't seem to reach the goal. the look always doesn't change that much. do you have
    any ideas?" (and: "you can download anything"). **Why every version looked alike**,
    found by two controls on one head (`bench/one-head-every-size.png`, bottom row):
    (1) the bench could not show anything small: round 2's edge, frozen since the second
    look, is a ramp 60 m deep inside a mist 110 m wide, at 48 to 56 m cells with a cloud a
    third of a 960 px frame: everything under about 150 m came out as fuzz ("the third
    size is fuzz, not lobes", "out of focus", "soft rims", in every review); the same head
    with that edge is the familiar blur, with a 14 m ramp and a 22 m mist it is cloud.
    (2) every build carried two and a half sizes of form (photograph 6 holds about seven,
    from a head 2 km wide to crinkle of 25 m), and the day's work rearranged the two
    largest: the same head with two sizes of lobe is smooth dough even with the sharp
    edge. And the method: an eye that lost at every review, steering by scores that move
    a point by chance.
  - **One head, every size, sharp** (variant `head`, `ed-head.cjs`; `--light photo`,
    `--par dispT=10,dispLo=1,wYoung=14,fringeW=0.2`; views `hside`, `hnear`, `hair`; all
    nine views `bench/one-head-every-size-all.png`): one plume of stacked thermals (0.6 of
    its girth, top at 6.8 km) in a field 5.6 x 5.8 x 5.6 km at 16 m cells, lobes placed
    four sizes down (to 45 m in radius; 1.6 to 2.7 thousand blobs, a second of bake), two
    fine passes of noise (130 m at 30, 56 m at 13), the head filling the frame as
    photograph 6 frames one. As this session sees it: for the first time the surface is
    the photographs' kind at their framing: crisp cauliflower over four or five sizes,
    bright crowns, shaded hollows. Still short: the largest forms are plain balls (one
    head "two balls stacked"), the lobes more regular than the photographs', the foot a
    cone. Faults chased on the way, none of them shape: stripes and dark smudges low on
    each head were the plume's foot cut off by the side of the field (the body reached
    past it; found by reading the packed field back, `--probe x:z:y`), not the floor, the
    jitter or the shadow march, each of which was changed first on a guess (a jitter that
    does not run in rows and a finer march toward the sun stay, behind `rnd`, on in the
    photograph light). Not reviewed.
  - **What follows from it**: the recipe (stacked thermals, lobes on lobes) was short of
    fine sizes and of an edge that shows them, not wrong in kind. The engine cannot bake
    16 m cells over a world, so the sizes under about 150 m have to be made where the
    cloud is drawn (lobes looked up toward the nearest point of the baked surface, as
    round 6's packed domes were, now in several sizes and unequal), and its edge has to be
    as sharp as this where cloud is young. Ideas not yet tried, in case this stalls: a
    real cloud through the bench as a yardstick (Disney Animation's public cloud volume;
    the author allows the download); a small fluid simulation at bake time; judging in
    the engine's own renderer.
  - **Lobes at draw time, on the whole cloud** (2026-11-28; par `tl`, `ed-tlobes.cjs` to
    `ed-tlobes6.cjs`, `ed-pviews.cjs`; off by default, the bench's test still reproduces):
    the ridge at its coarse bake (56 m cells in 24 km) with every lobe under 450 m made in
    the trace. Tried first on the one head baked coarse (`headCoarse`: two sizes of lobe,
    to 250 m) beside the finely baked one. What failed on the way:
    (1) *A lobe judged from the point being drawn.* A lattice of balls, each kept where its
    centre lies in a shell at the surface, the body's distance there taken from its
    distance and normal at the point drawn (the body flat over a lobe's width): with few
    of them "warts", with more of them shards: one ball is a different thing from every
    point it is seen from, so it comes out cut, with flakes in the air. Nothing about a
    lobe may depend on the point drawn.
    (2) *Whole balls, too proud.* One lookup of the body at the ball's own centre decides
    it, and its smaller ones are set on it by rule, as the finely baked head's placer set
    them (4 to 8 on its outer side in one to three bunches, a quarter to a half its size,
    three sizes down): whole, but standing up to 1.3 of their radius out: "balls stuck
    on", with pimples of 1 to 3 px. With the centres inside the body (0.15 to 0.8 of the
    radius out) and a lobe left out under three pixels to its radius, the coarse head
    reads as the finely baked one.
    (3) *The wrong framing for a whole cloud.* The ridge's views give 36 m to a pixel and a
    head 80 px wide; photographs 2 and 6 give a head 250 px or more. Every lobe under
    250 m is grain at the ridge's views ("snow on firs", as this session saw it). Views
    `p2` and `p6` (aimed at the tallest plume, `--size 1280x1024`) frame as the photographs
    do: 8 to 12 m to a pixel.
    (4) *Nothing between the sizes.* In those views the bake's own lobes (240 to 950 m) were
    smooth balls with a ring at the foot under an even coat of lobes under 100 m. Now the
    bake keeps the mass and a dome on each plume's head (`--lobes a0=0,a1=0,b0=0,b1=0`),
    and two lattices make the lobes: large and few (250 to 450 m), middle and more (115 to
    257 m), each lobe with its smaller ones.
    (5) *The smallest size as beads*: now 2 to 5 to a parent and lower (0.1 to 0.5 of the
    radius out), with a finer crinkle in the trace (`dispF`: cells of 33 and 16 m).
    (6) *Columns as cones.* The relief's column ran from 1.5 to 0.68 of its radius: now 1.1
    to 0.95 (`--mass rt0=1.1,rt1=0.95,girth=0.8`), the dome on its head as wide as the
    column (`dmax=1500`): heads on columns, as the photographs' heads stand.
    The command: `node run.mjs L --variant ridgeBoth --cell 56 --range 2000 --young 1
    --frames 48 --size 1280x1024 --light photo --mass rt0=1.1,rt1=0.95,girth=0.8 --lobes
    dmax=1500,a0=0,a1=0,b0=0,b1=0 --views p2,p6 --par dispT=28,dispLo=1,dispF=14,wYoung=14,
    fringeW=0.2,tl=1,tlPow=1.4,tlLevels=3,tlCover=0.85` (`--range`: the packed field's span,
    here +-1000 m, since a lobe can stand 700 m off the body and the march must know how
    far off it is). Views: `p2` broadside, `p6c` from an aircraft on the sunlit side
    (`--exposure 1.1`: the lit side burns out at the preset's 1.35), `p6` the same from
    the shaded side.
    **As this session sees it** (`bench/whole-cloud-draw-time-lobes.png`: photographs 2 and
    6 beside two clouds, and a bottom row with the last build from the same camera and
    the new mass without draw-time lobes; all nine views `-all.png`; the one head three
    ways `bench/draw-time-lobes-one-head.png`): the look has changed. The last build from
    the same camera is soft bobbles with rings; this is crisp cumulus with lobes from
    450 m down to crinkle, in bunches, heads on columns. Two controls say what does it:
    the new mass with the sharp edge and no draw-time lobes is smooth balls and thumbs
    under a fine grain, so the lobes are what make it cauliflower; and on the one head
    the coarse bake with only the trace's stronger crinkle (`dispT=28,dispF=14`) and the
    sharp edge already reads as cloud, the lobes adding the middle sizes and a knobbly
    outline. Short of the photographs: (a) the surface is nodules, round knobs all crisp
    alike, where the photographs' is soft billows that bulge and merge under a crisp
    outline; lit head-on (`p6c`) the smallest size is grain ("popcorn", "snow on a
    bush"); (b) faces in shade are bare in places and show the bake's folds as slits and
    drapes ("candle wax": cloud 3 from its shaded side); (c) the light is flat: white
    and pale blue, where the photographs go from burning white to deep grey-blue;
    (d) the mass: columns of knobs, one tower "a snowman" (three balls stacked, cloud 3),
    where the photographs' towers are broad bodies under their heads. Before the author;
    not reviewed.
    **Its cost**: the bench works the lattice out for every sample near the surface (two
    lattices of 64 cells and the loops over each lobe's smaller ones): 160 s for a frame
    of 1280 x 1024 at 48 samples. That is no way to draw in the piece. There the lobes
    would come out of the bake as lists (a cell of the near levels naming the few lobes
    that reach it): the same lobes, a function of position and the seed as the lattice
    is, read with a few lookups a sample. Not built, not costed.
  - **The author, of the lattice's lobes** (2026-11-28): "yes, continue. you can use
    reviewers when you want."
  - **Lower and softer lobes, a step back** (`ed-tlobes7.cjs`: `tlPr=0.65,tlK=0.3`, and with
    three lattices and full cover): the knobs gone, and with them the middle sizes: the
    bake's smooth balls again under a skin of pebbles ("styrofoam", "bubble wrap", as this
    session saw it). A ball that stands ON a body is a knob when proud and a pebble when
    low, and the body shows between them either way.
  - **Packed domes at draw time** (par `td`, `ed-tdomes.cjs`, off by default): a cumulus
    surface is convex bulges that tile it with sharp creases where they meet, which is
    what packed domes are: at the nearest point of the baked surface (the body's normal
    from six lookups), a field of domes in five sizes 2.3 apart (cells 440, 190, 83, 36,
    16 m; a dome's radius 0.34 to 0.94 of a cell, its height 0.45 of a cell), each size
    standing on the crowns of the one above and kept out of its creases (`tdGain` 0.6),
    a size left out under a few pixels. It is round 6's way (then one to three sizes
    under the soft edge, 30 km off: "bubble wrap", "a honeycomb") with what this day
    found: the sharp edge, sizes down to the pixel, the photographs' framing. As this
    session sees it: the first whole cloud that reads as the photographs' billows
    (`bench/whole-cloud-packed-domes.png`); no knobs, no grain, faces in shade covered.
    Higher domes (0.62) and a larger first size (720 m) shear into scales and petals: the
    domes are moved along the body's normal, which holds for low domes only.
    **Its cost** is a fraction of the lattice's (30 s a frame of 1280 x 1024 at 48
    samples, against 160), and in the piece it is lookups: a tile of dome heights and
    slopes read once a size at the nearest surface point, beside the body's normal; a
    far cloud needs one or two sizes. Not built, not costed.
    Command: as the lattice's, with `--par dispT=28,dispLo=1,dispF=14,dispFoot=8,
    wYoung=14,fringeW=0.2,td=0.45,tlLod0=0.2,tlLod1=0.45` (`vfull.sh`).
  - **Review 40** (one reviewer, blind; the lattice's lobes as the author saw them against
    the packed domes, six cameras: two clouds broadside, three from an aircraft on the
    sunlit side, one from its shaded side; shape only, the floor left out): **the lattice
    3.0, the domes 4.4**, the domes nearer in all six pairs. The lattice: "uniform fine
    popcorn or cottage cheese over every surface", "smooth hemispheres stuck on like
    warts", in shade "wax or plaster with drip-like streaks". The domes: "a continuous
    carpet of rounded lobes, like cauliflower florets or heaped cotton balls, with real
    relief and lobe-on-lobe shadows". What the domes still lack, most important first:
    (1) no heap of turrets: "one egg-shaped head on a column", "a snowman", "a teddy
    bear", where the photographs' towers are clusters of separate turrets of very
    different heights with deep clefts and bays (this session had thickened the columns
    to 0.8 of their radius and taken the bake's lobes out, for the lattice's sake);
    (2) the relief spread evenly over every face, where the photographs keep crisp
    cauliflower to the growing crowns and sunlit rims and leave flanks, low parts and
    shade broad and smooth; (3) no steps of size: nothing between the tower and lobes of
    one middle size, no few big bulges a third of a turret that carry smaller ones;
    (4) lobes as "rimmed bubbles, fish scales" in shade and "cupped crescents, cabbage
    leaves" in sun, where two real lobes are parted by a soft shadow, never a drawn line;
    (5) every edge equally crisp, cast shadows hard "like on plaster", nothing frayed or
    old. The lattice did better only in its calm shade, its always convex bumps and the
    fine crinkle of its sunlit outlines.
  - **After review 40** (`ed-tdomes2.cjs`; the mass by `--mass` and `--lobes`): turrets at
    0.5 of their radius, so a group's thermals (600 to 1700 m apart) stand as separate
    heads over one body; the bake's big lobes back (one to three to a parent, 0.3 to 0.6
    of it: the few big bulges, which the domes now cover), the dome on a head 0.75 to 1.0
    of the head; domes meeting in a rounded valley (`tdSoft=0.08`) and at 0.45 of their
    height on faces that do not look up (`tdFlank`). Tried with these and left: a foot
    wider than the top again (1.3 to 0.8: spires, "fir trees" as this session saw it).
  - **Review 41** (one reviewer, blind, the same six cameras, both in the deeper light): the
    domes on review 40's mass **2.8**, on the thinner turrets with the big lobes, soft
    valleys and flanks at 0.45 **3.8** (the same build that had 4.4 in review 40 now has
    2.8: a score moves by more than a point between reviewers and lights; the order
    within a review is what counts). The new one nearer in four pairs of six: "three
    turrets stepped in height with a real cleft where the sea shows through", "clearer
    steps: turret, big bulges, medium, fine". But: (1) "thin, parallel-sided smokestacks
    with no foot", where photograph 2's turrets rise out of a broad swelling body and
    photograph 6's main tower is half as wide as it is tall and widens downward; (2) the
    relief still on every face at equal contrast, shade and low parts too; (3) two or
    three turrets to a tower, where the photographs have a long row of heads small to
    large at many heights, the smaller in front of and below the bigger; (4) the baked
    lobes "separate balls or potatoes stuck on, with dark undersides"; (5) "smoke, not
    convection: lobes point every way, sideways and down, as in an explosion plume",
    where real towers are built upward with domed crowns on top and calm surfaces
    beneath. Both sets "more like smoke from an explosion, or cauliflower, than cumulus".
  - **After review 41** (`ed-tdomes3.cjs`): three masses under the same domes went to
    review 42. (P) a broad body: columns from 1.5 to 0.75 of their radius at 0.7, five to
    nine thermals a group, 500 to 2200 m from its middle, from a quarter of its height
    (a cascade of heads); the baked lobes lower (0.25 to 0.5 out), softly joined (0.2)
    and set upward (`upA=0.7`); a head's dome 0.8 to 1.05 of the head, lower (0.3 to 0.5);
    the domes at full height only on faces from level to 0.7 up, 0.15 elsewhere.
    (T) the mass review 39 liked for its build (`ridgeRelief`, three passes of noise),
    with domes from 190 m cells down, flanks at 0.25. (D) review 41's winner.
  - **Review 42** (one reviewer, blind, three masses under the domes): thin turrets (D)
    **4.5**, the broad body (P) **4.3**, the noise relief (T) **2.5**. "D and P are close,
    and they fail in opposite ways. D has the right material: soft cauliflower domes, and
    the best single tower head of all 18 renders. Its towers are built wrong: thin
    chimneys, and popcorn bodies. P has the right large build: broad heaps of big turrets
    with deep bays. Its fine skin is wrong: a cellular honeycomb texture on every face,
    which together with hard shadows makes the masses read as snow-covered boulders or
    dough." T: "conical, knobby, rocky, with horns and smeared streaks; Christmas trees
    or haystacks": the mass review 39 liked from 23 km does not hold at the photographs'
    framing under the sharp edge. Why P's skin failed: with its domes at 0.15 on every
    face that does not look up, the middle sizes were gone from most of the cloud and
    what was left there was the trace's cellular crinkle ("big masses jump straight to
    the fine texture"). The photographs keep the *large soft swells* on flanks and the
    *fine* sizes to the crowns: the weight has to be by size.
  - **After review 42** (`ed-tdomes4.cjs`): on the broad mass, a dome's height on flanks
    by its size: 0.8 for the largest, 0.55 of that for each size down (`tdFlank=0.8,
    tdFlankR=0.55`), and the trace's fine crinkle at 0.3 there (`dispFlank`). To review
    43 beside D and P.
  - **Review 43** (one reviewer, blind): the broad mass with the domes by size (V) **4.5**,
    the thin turrets (G) **3.8**, the broad mass with domes at 0.15 on flanks (L) **3.0**.
    V: "best large build, and its lobes are at least soft convex domes. But every lobe is
    a ball" ("stuck-on balls, bubble wrap or grapes; near-perfect spheres with crisp
    seams, like welded balls; overlapping circular rims"), "and the finest step is
    missing, and the detail is in the wrong place: the crowns are smooth balloons, while
    the flanks and shade carry as many balls as the tops"; "the skyline is a chain of
    beads". In half the views the build is still wrong: "a cone with one head", "a thin
    thumb or snowman column", "a flat-sided drum head". G keeps the best small forms
    ("mixed-size cauliflower billows that merge softly, no sphere seams or rims") and the
    best single tower (its view 04). Why the crowns were bare: the crown was taken to be
    the faces that look up, and the sides of a head do not: most of a head counted as
    flank.
  - **After review 43** (`ed-tdomes5.cjs`; the bake without `--young`, `yng=1,warp=0` for
    the edge): the crown is the young top of a turret: the bake's age of the cloud (a
    plume's top young, its foot and old plumes older) weights the domes and the crinkle
    (`tdAge0=0.45,tdAge1=0.85`), a little less on undersides; the point the domes are
    looked up at is pushed about by 0.3 of a cell (`tdWarp`), so a lobe is no circle;
    valleys rounder (`tdSoft=0.1`). And a mass with a group's thermals nearer in height
    and place (`in0=0.45,gd1=1800`), against the lone thumb. To review 44.
  - **Review 44** (one reviewer, blind): review 43's winner (H) **3.2**, the relief by age
    with irregular lobes on the same mass (M) **4.0**, that on the mass with the thermals
    nearer in height (S) **3.6**; M nearest in five views of six. "The rims are mostly
    gone. Sunlit faces read as cauliflower curds", "the crowns are now crisp and fine,
    which is right". S is better in its shade ("smoother, broader billows, much closer to
    photograph 2's shaded flanks"), its feet and its sky between turrets, worse in its
    crowns ("a smooth pillow") and its cones under a ball. What M still lacks, most
    important first: (1) the relief the same everywhere: shaded face and lower body as
    busy as the crowns (the age leaves two thirds of a turret young); (2) "turrets are
    skinned columns, not built masses": one width from bottom to top under a skin of like
    lobes and one knob, where a real turret is a stack of a few big billows offset and
    bulging out of the outline at different heights, its head a broad cauliflower that
    sends small tufts past the silhouette; (3) one solid mass with no bays: the turrets
    fuse into a wall below the top third, where the photographs have sky between
    turrets and gaps down to the ground; (4) lobes too round and too alike, the outline
    "a chain of similar round bumps" where the photographs' is crisp but fractal;
    (5) nothing soft, frayed or old, and feet that meet the floor as walls.
    Blemishes that came up in every review: a scrap floating beside cloud 2's tower,
    streaks in shaded clefts (the bake's folds), a flat block with a straight cut
    (cloud 2, low right).
    **Five reviews in a row moved the same way** (`bench/whole-cloud-steps.png`): each
    step that answered the last review's first fault won the next one, which no day of
    steering by this session's eye had done. The sheet for the author:
    `bench/whole-cloud-packed-domes.png` (M beside photographs 2 and 6). Command:
    `vfull4.sh` in `src/bench` (ridgeBoth at 56 m cells, `--range 2000`, no `--young`;
    `--mass rt0=1.5,rt1=0.75,girth=0.7,nt0=5,nt1=4.99,gd0=500,gd1=2200,in0=0.25`;
    `--lobes dq0=0.8,dq1=1.05,dh0=0.3,dh1=0.5,upA=0.7,ah0=0.25,ah1=0.5,ka=0.2,b0=0,b1=0`;
    `--par dispT=28,dispLo=1,dispF=14,dispFoot=8,wYoung=14,fringeW=0.2,tlLod0=0.2,
    tlLod1=0.45,tlOcc=0.5,yng=1,warp=0,td=0.45,tdSoft=0.1,tdFlank=0.8,tdFlankR=0.55,
    dispFlank=0.3,tdAge0=0.45,tdAge1=0.85,tdWarp=0.3` and the deeper light below).
  - **The author, of review 44's build** (2026-11-28): "yes, continue".
  - **After review 44** (`ed-stackmass.cjs`, variant `ridgeStack`; `vm7.sh`, `vfull5.sh`):
    a turret as a stack of a few big billows, each offset to another side, under a broad
    head: the stacked thermals of this morning, which then had no skin. Tried on the way:
    billows 0.7 of a plume's radius (one fat mound, turrets fused); 0.5 and 0.42 with
    crisp joins (turrets apart, sky between, but "stacked balloons" as this session saw
    it). To review 45: billows at 0.42, lower than wide (0.8) and out of round in plan
    (0.75 to 1.3), softly joined (0.3), a group's thermals 700 to 2600 m from its middle,
    two light passes of large noise over them, two to four large lobes a billow set
    upward; the cloud's age rising faster below a head (`footAge=1.6`) with the relief
    from 0.5 to 0.85 of its youth; creases darkened less (`tlOcc=0.25`: the shade
    calmer). `--mass girth=0.42,t1=0.8,gd0=700,gd1=2600,squat=0.8,an0=0.75,an1=1.3,
    k1=0.3,kh=0.25,footAge=1.6`.
  - **Review 45** (one reviewer, blind): review 44's winner **3.3**, the stacks of billows
    **4.6**, nearer in all six views: "a heap of turrets of different heights and sizes,
    with clefts and sky between them", "turrets are stacks of a few big billows bulging
    out at different heights", "shaded faces and flanks broader and smoother, the fine
    detail on sunlit crowns". Its faults, most important first: (1) "heads are balls on
    necks, or snowman stacks", one "almost floats, joined only by a thin pinch", where a
    real head grows out of its turret as a broad swelling cap joined along its full
    width; (2) lobes "too small, too many and too alike: a dense skin of medium round
    balls", where each real turret is a few very large smooth swellings with cauliflower
    only along crown edges and sunlit rims; (3) "balloons with crisp outlines", some
    parted by "thin, hard dark crease lines"; (4) sunlit low flanks as finely detailed
    as the crowns; (5) silhouettes toward a cone, "a row of small balls along the foot",
    where the photographs' mass is "a broad plateau with turrets rising out of it".
    The loser's heads "flow continuously out of their columns" and its crowns have "a
    finer, raggeder crenellated outline".
  - **After review 45** (`ed-stackmass2.cjs`): the head is set only when the stack has
    come within half a billow's radius of its place (`neck=0.5`; before it could stand
    nearly two radii above the billow under it), billows nearer each other and to the
    axis (`gap0=0.45,gap1=0.75,off1=0.45`), joined more softly (0.4), the head 0.95 to
    1.12 of the turret; one or two large lobes a billow, lower (0.2 to 0.4 out) and
    softer (0.3); a broad, low, old body with its swellings under each group
    (`foot=1,rfoot=1`: the plateau). And a skin to go with it: valleys rounder (0.2),
    the largest domes at 0.5 on flanks, creases darkened less (0.15), the relief at 0.35
    below 3.8 km rising to full at 5.6 km (`tdLow0`, `tdLow1`). To review 46: the mass
    alone, and the mass with the skin.
  - **Review 46** (one reviewer, blind): review 45's winner **3.6**, the new mass **4.7**,
    the new mass with its skin **5.0** (first in five views of six). "Each turret's head
    grows out of its column across the column's full width and merges with it"; "crowns
    keep a crisp crumb, while flanks and shaded faces go broad and smooth", but "the
    change from crisp to smooth is too abrupt and too complete": low and shaded parts
    "melted wax, dough or plaster", "a smooth sack", "a poured-wax skirt". What it still
    lacks, most important first: (1) "the billows are not nested": in photograph 6 big
    swellings each wear "a scalloped rim of smaller swellings, which wear smaller ones
    again, overlapping downward like shingles", where the render goes "straight from a
    big smooth mass to a uniform fine crumb, or to nothing"; (2) "massed as columns, not
    heaps: three bottles", where the photographs' "small turrets sprout and lean out
    from the shoulders of big ones, with open sky bays between" (the base under each
    group and the softer joins had closed the bays: review 45's winner keeps "real
    separation between turrets"); (3) the wax; (4) heads "on a dark undercut collar";
    (5) the outline "rounded bottle shapes edged with bumps of similar radius".
  - **After review 46** (`ed-stackmass3.cjs`): the two largest sizes of dome keep 0.85 of
    their height on flanks and in shade and only the sizes under them fall off (0.4 a
    size: `tdKeep=2`), no gate by height: the middle billows stay, softer where the
    cloud is older. And a mass: billows at 0.38, groups 900 to 3000 m wide, up to two
    turrets starting 0.3 to 0.6 of the way up each tall plume's flank and leaning out
    (`side=2`: round 5's turrets from shoulders), one to three large lobes a billow of
    0.5 to 0.75 of it (a step above the largest domes), the head 0.9 to 1.05 of the
    turret, joined more softly (0.6) and set nearer (`neck=0.35`). To review 47: the
    skin alone, and the skin with the mass.
  - **The light, deeper** (the author agreed): the sky's and the floor's light at 0.55
    (`skyCol=0.06:0.077:0.132,bounceCol=0.0275:0.03:0.0385`) and less of both where a
    point lies low among the domes (`tlOcc=0.5`): shade a grey-blue against burning
    white, creases darker than crowns, so billows show on faces in shade.
  - **Review 47** (one reviewer, opus, blind; the six views): review 46's winner 3.5, the
    same mass with the new skin 4.0, the new skin on the new mass **5.0** (first on all
    six views). What the mass won: "the turrets of different heights rise out of one
    broad body", "small turrets sprout from its shoulders", heads "at full width", "no
    collars". What the skin won: the wax gone; alone on the old mass it reads "grapes,
    popcorn", "one size of lobe". Still wrong in the winner, in the reviewer's order:
    (1) "too few open spaces. The turrets fuse into one packed mass" (the photographs:
    turrets apart above a shared body, canyons of sky); (2) "covered with fine round
    crumb, so the big billows do not read" (crisp only on sunlit crowns and rims); (3)
    turrets "columns of one width or tapering fingers" (they should swell outward as
    they rise, heads as wide as the body or wider); (4) "the largest billows are too
    small for the tower" (a turret's largest are about as wide as the turret, and
    overlap downward "like shingles"); (5) "rosette or cabbage florets", "hard seams in
    shaded clefts". The loser's better points: its turrets "stand clearly apart", its
    big billows "cleaner and larger".
  - **The author, 2026-11-29**: "it looks pretty good. but the reviewer never gives more
    than 5/10 right?" Right: 5.0 is the highest any round gave, and the scale has no
    anchor (each reviewer is new and told to be harsh; one build got 4.4 in one round
    and 2.8 in the next). Hence a yardstick.
  - **The yardstick** (`ed-vol.cjs`; `src/calib`): a cloud of film quality through the
    same bench, into a round under a neutral letter. Walt Disney Animation Studios' cloud
    data set (https://disneyanimation.com/resources/clouds; CC BY-SA 3.0, modelled on a
    photograph; used here only to measure, nothing of it goes into the piece), the
    quarter-size volume (498×338×613 voxels, fetched alone out of the 3 GB archive by
    range requests: `zipget.py`). `vdb2raw.mjs` reads the file (our own reader: the
    grid is plain floats under masks), `vol2sdf.mjs` makes a signed distance to the
    level 0.15 of its density (the first layer from where the density crosses the level,
    the rest by fast sweeping), strands thinner than four voxels cut away (a wisp is
    thin density; as a surface it is hard crumbs in the air). `run.mjs --vol` hands it to
    the page in slabs in place of the blobs' bake; nothing else differs: the trace, the
    light, the three cameras. 14.2 m to a voxel (the cloud 4.8 km tall, a voxel 1.4
    pixels), clear of the deck (sunk into it, the join with the sea swelled its foot into
    pillows), the seed turning it by quarter turns. Two sets: as it is (no domes, no
    crinkle), and with the bench's fine crinkle. What it cannot show: the cloud's own
    density (the bench draws a surface with one edge profile) and its wisps.
  - **Review 48, the yardstick** (one reviewer, opus, blind; the six views): review 47's
    winner **5.5**, the Disney cloud 3.0, the same with the bench's crinkle 2.5; ours
    first on all six views. The yardstick did not measure what it was for. The reviewer
    scores likeness to photographs 2 and 6, which are towers, and the Disney cloud is a
    low heap: "one mass. There are no turrets", "a squat trapezoidal haystack or
    boulder", "as wide as it is tall". And the bench's surface costs it: "smooth smeared
    patches", "crumpled plaster", "chips and flakes like broken rock" (a level cut
    through a density, a quarter of its resolution, its wisps gone); with the crinkle
    "popcorn, cottage cheese", "as crisp in shade and low down as on the crowns". So: no
    ceiling at 5 was found (the same build got 5.0 and then 5.5), a cloud of film
    quality of another kind gets 3 here, and the number means likeness to those two
    photographs as this bench draws, not how real a cloud is. A yardstick of the right
    kind would be a tower's volume, which no public data set known to this session has.
    What the reviewer liked in it, against ours: "irregular and asymmetric: no repeated
    columns of one width, nothing reads as placed"; "its lobes vary freely in size, with
    no bubble-wrap tiling and no dark cell seams"; medium billows that "merge softly and
    stay low in contrast"; edges "ragged and less inflated, so it is never
    balloon-like"; and of the crinkle: crisp fine detail on the crowns "closest of all
    the sets to the finest billows on photo 2's sunlit crowns", wrong only in being
    everywhere. Ours, in the reviewer's order: (1) turrets "one-width columns or thumbs
    with rounded caps, standing parallel" (photographs: heads wider than the stem,
    leaning, an outline that climbs in steps); (2) "a bubble-wrap coat of medium lobes,
    and no big level inside a turret", "each ringed by a dark crease, in shade as much
    as in light"; (3) few small turrets from shoulders, "balls glued to the faces";
    (4) the outline "big smooth arcs edged with fine scallops of one size"; (5) seams, a
    nub, rosettes.
  - **The author, 2026-11-29**, on the yardstick's sheet
    (`bench/whole-cloud-yardstick.png`): "so the shape of the prototype is good, it is
    just the render that makes it look unrealistic? if so, the shape prototype is done
    soon, right?" The answer given: the first half is not shown (the yardstick lost for
    its kind and its conversion, the reviewer still lists faults of shape in ours, and
    that both renders look like plaster beside the photographs is this session's eye on
    one sheet, which no reviewer was asked); the bench's light is a stand-in, so how
    real the surface looks can only be judged in the engine. The second half: yes. The
    proposal: the round in hand (review 48's first two faults), its winner as the shape
    prototype's result, then the engine (the mass in the world's generator, the domes in
    the trace, costed); old cloud frayed has not been reviewed in this representation
    and is the author's call (a bench step first, or in the engine).
  - **After review 48** (`ed-tdomes6.cjs`): a mass against "columns of one width" and "no
    big level inside a turret": turrets that do not taper (1.2 to 1.0 of the plume, from
    1.5 to 0.8), heads 1.0 to 1.25 of the turret, billows at 0.42 set farther apart and
    farther off the axis and joined more crisply (0.3), half a large lobe to one and a
    half a billow of 0.65 to 0.9 of it (from 1.5 to 3 of 0.5 to 0.75), groups 1300 to
    3800 m wide. And a skin against the "bubble-wrap coat": each size of dome in patches
    (`tdPatch=0.85`: a slow noise of its own, about three of its cells across, takes a
    size away), the smaller sizes kept to the crowns of the larger (`tdGain=0.85`), 0.25
    a size on flanks. The crowns-only skin without the patches showed next to nothing
    beside the old skin and was left out of the round. To review 49: the mass alone, and
    the mass with the patches.
  - **Review 49** (one reviewer, opus, blind; the six views): review 47's winner **4.5**
    (5.0 and 5.5 in the two rounds before: the scale moves half a point a round), the
    new mass 3.8, the new mass with the patches 3.0. No gain: the winner of three rounds
    stands. The new mass won the two views where the old one is "four vertical pillars"
    and "a conical, Christmas-tree pile" ("broader, more massive bodies that merge", "the
    best outline of the three") and lost the rest to what larger billows and lobes
    bring: "a broad flat head on a narrower stalk (mushroom)", "a snowman of stacked
    balls", "two big balls set in hard seam rings", "fewer clefts and less sky". The
    patches: "the only set that gathers relief where the photographs do", and "overdone
    into wax and balloons", "smooth big masses jump straight to a fine gravel-like
    crumb", "the medium tier is largely gone"; the reviewer asks for "a middle course,
    with broad soft billows still present in the shade". What still parts the winner
    from the photographs, in the reviewer's order: (1) "relief is the same everywhere,
    with one dominant lobe size" (the photographs: "big calm swellings, often a third of
    a turret wide", fine billows on crowns and sunlit rims); (2) turrets "columns of one
    width, stacked balls side by side"; (3) "the crisp finest tier is missing on crowns
    and on the outline"; (4) a silhouette "conical or pyramidal"; (5) dark seams in
    shaded clefts. Not tried: the middle course (patches at half strength on the old
    mass), heads wider without the large lobes.
  - **The author, 2026-11-29**: "the prototype is randomly generated, right? it is not
    fitted to a single cloud?" Generated: a seed draws the turrets, their billows and
    lobes, and the domes are a function of position. But its numbers were tuned over ten
    rounds on the same three seeds and six cameras, so the best build was rendered with
    seeds 4 to 9, which no round had used (`bench/whole-cloud-unpicked-seeds.png`,
    960×768, looked at as a sheet only, no reviewer): six different heaps of turrets of
    one family, none broken, with the faults the reviews name. What it does not cover:
    one kind of scene (a ridge of groups of turrets, as photographs 2 and 6), no lone
    giant, wall or old cloud; and in the bench the mass is a seeded sequence of draws,
    not yet a function of position as the world's generator needs.
  - **The author, 2026-11-29**: "i want to move to the engine. but what other cloud shapes
    are there in the world? the cloud sea has a different generator, right? that will
    probably have to be adapted. what is the best strategy right now?" The world holds
    three large shapes and one skin: the sea (a height field), the heaps on it (low
    pulses as 2D domes), the towers (tall pulses as 3D bubbles), and on all three the
    shaders' billows (spheres on lattices at 1280 and 640 m, domes at 320 and 160 m,
    the detail volume from 128 to 8 m). **The order proposed**: (1) the towers' mass, in
    the world's generator alone (no shader, so no frame time; the last rounds' larger
    steps came from the mass); (2) the skin, its cost before its look (the large sizes
    into the bake, the small ones a tile read in the trace; measured with
    `tools/cost.js` before anything is tuned), the sea and the heaps with weights of
    their own, since they share it; (3) the sea and its heaps judged under the new skin,
    and only then whether the heaps (a dome under a skin of bumps) become low stacks of
    billows; (4) old cloud frayed. Each step with the survey before and after
    (`screenshots/survey/before` is HEAD's, 2026-11-29), a blind round against the
    photographs, and verify.
  - **What the first look at step 1 found** (2026-11-29): the bubble is the same
    ellipsoid in the bench and in the world, and the mapping is at hand: a cell is the
    prototype's group, a tall pulse a turret (a stack of billows along the pulse's
    path, in place of `heap`'s one body under a carpet of turrets), what it sheds the
    turrets from its shoulders. But the sizes do not carry over as they are. A tower in
    the world is 56 bubbles (p90 93), none under 420 m, in volumes of 128, 512 and
    2048 m cells. The prototype's ridge (what the reviewers saw: 80 to 110 plumes) is
    1700 to 2300 blobs with a median least radius of 320 m, of which a third pass
    420 m (`t/count-blobs.mjs`), baked at 56 m cells with two passes of noise on top.
    So: about three times the bubbles a tower, the lobes and shoulder turrets under
    420 m either left to the skin or the floor lowered (what a 128 m cell holds, and
    what the bakes then cost, to be measured), and a lone tower in the world is one
    group of five to nine turrets, not the ridge of a dozen groups the rounds showed.
  - **Step 1, the first cut** (2026-11-29, in the working tree: `world/thermals.js`,
    `world/cells.js`; not committed, the fingerprint not recorded). The probe of the
    world's tall pulses changed the mapping: a pulse's bubble is 2.2 to 4.5 km in radius
    at its head and rises 2 to 8 km, a strong cell sends four of them (up to twelve)
    over 5 to 15 km. So a **pulse is the prototype's group**, not its turret, and a cell
    its ridge. `heap` now leaves, in the bubble's footprint, one to nine turrets by the
    bubble's size (the tallest on the path and as high as the pulse got, the others at
    0.26 to 0.86 of its radius and 0.25 to 0.92 of its height), each a stack of squat
    billows off the axis with a head grown from the stack, one to three large lobes a
    billow, up to two turrets from a tall one's shoulder, a broad low foot: the
    prototype's numbers (review 47's K), on the pulse's path (its lean, its age, what
    is far gone shrinking). The floor for a fine level 300 m (from 420). The old
    builder stays for the coarsest level (`drum`: 2 km cells hold no turret). Seen so
    far: the world's tests pass but the fingerprint (no tower top-heavy or off its foot
    over twenty seeds); a tower is 167 bubbles (p90 465, from 56 and 93), the 120 km
    box 8900 (from 3800); in `tools/world/preview.js` from 17 km a heap of turrets of
    stacked billows where a drum under a carpet of balls stood, in the catalog's 40 km
    tiles a strong cell's many pulses a fence of like fingers (each pulse reaches near
    the cell's top); the survey at the before's poses (`survey/stack1`) renders without
    errors, towers with heads at different heights and sky between. Open: a blind round
    against the photographs, each image at full size, what the bubbles cost the bakes,
    the flights, the far level (a drum beside a group of turrets at the handover),
    the fence, verify.
  - **Review 50, the first in the engine** (one reviewer, opus, blind; the survey's eight
    towers, sun behind, HEAD against the first cut): HEAD **4.7**, the first cut 3.6,
    HEAD closer in six of eight views. **The prototype's numbers do not carry over.**
    The rounds outside the engine judged a head 250 px high at 10 m a pixel; the piece
    shows towers 13 to 46 km off, ten times coarser, from volumes of 128 and 512 m
    cells whose shaders grow lobes only on large bubbles. There the first cut is "a
    fence of narrow fingers of like width, several with a ball head on a neck", "a
    smooth rock pillar with horizontal ledges", "balloon or sausage billows", "almost
    no fine crisp detail on crowns". What it did better is what the reviewer misses
    most in HEAD ("no middle level of big billows", "one mass, not a heap of turrets",
    "lobes are separate balls"): "lit turrets built of larger billows that merge, with
    more variety of size", "sky in the clefts", towers "more irregular from one to the
    next". HEAD's own: "broad bodies with turrets rising from them", heads "along the
    full width". And in both sets "a screen-door lattice shows as a dome-shaped mesh"
    about far towers (HEAD's 05 and 08 fainter: a fault of the build's, not of this
    change; not looked into yet). What the first cut cost the GPU against HEAD
    (`tools/cost.js`, 200 frames): the bakes +27%, +1% and +8% (start, tower, giant),
    the trace -1%, **+32%** and +8% (a tower filling the frame: 5.6 to 7.4 ms a frame).
  - **Step 1, the second cut** (`t/port-heap2.cjs`, `port-heap3.cjs`): the group in the
    engine's proportions. One to four turrets a pulse by the bubble's size, their
    billows 0.62 of the bubble's radius for a lone turret to 0.36 for one of four (a
    quarter of the tower's width and more), tapering to 0.75, heads 1 to 1.2 of the
    stack and joined softly, lesser turrets at 0.25 to 0.6 of the radius, 0.35 to 0.9
    of the height, thinner and leaning away from the tallest, which stands straight on
    the path; no turrets from shoulders; the floor back at 420 m and for lobes only (on
    the stack's billows it took a third of the small towers away); the path's lean at
    0.8 (seed 5 leaned 1.12 m a metre: the tallest turret is seldom in the middle of
    its group). The world's tests pass but the fingerprint; a tower is 59 bubbles (p90
    167), the box 5100. To review 51 against HEAD.
  - **Review 51** (one reviewer, opus, blind; the same eight views): HEAD **4.0**, the
    second cut 3.0, HEAD closer in seven of eight. The cut: "eggs, thumbs and pawns",
    "a round head on a narrower body", "chess pieces on a board", "too thin", smooth
    parts "wax"; better only where its towers stand apart and a head is "a few big
    billows carrying medium ones" (one view), and in lobes "softer and more merged".
    **Step 1 as planned has failed twice; the world is back at HEAD's builder**
    (decisions, the world). Its cost was not measured like for like: the trace +0% on
    `start` and `giant`, +44% on `tower`, whose preset frames a tower by its shape and
    showed another picture; a fair number needs views by pose.
  - **What the two rounds say of HEAD in the engine**, in their order, both alike: (1)
    "popcorn instead of nested billows": one size of ball, "about 1/15 to 1/20 of the
    tower's width, with almost nothing larger between ball and tower" (the photographs:
    billows a quarter to a third of the tower's width, each carrying smaller ones);
    (2) "too few turrets and too little sky between them" (one mass with one to three
    turret bumps; photograph 2: six to eight turrets of very different heights); (3)
    "the relief is spread evenly, with no crisp crowns over soft flanks", shaded flanks
    "horizontal smeared bands or sausages"; (4) "domed, symmetric heads"; (5) "a dotted
    lattice or screen-door shell around some turrets" and far towers "flat-topped boxes
    with vertical sides". (1) and (3) are the skin's, (2) and (4) the mass's, (5) the
    trace's and the far level's.
  - **The author, 2026-11-29**: "did you port the prototype in the engine well? can you
    show me an overview of sample cloud shapes of prototype and current version?" and
    "are the shapes in the world the same as in the prototype renders?" **No, and so the
    two lost rounds judged the ports, not the prototype's build.** The check: the
    bubble is the same ellipsoid in the world and in the bench, so three of the
    survey's towers were exported from the world (`t/export-tower.mjs`: HEAD's, the
    first cut's, the second's) and drawn by the bench (`ed-ext.cjs`, variant `ext`) with
    the prototype's cameras, light, passes and skin, beside three of its own clouds:
    `bench/overview-same-renderer.png` (and `overview-in-engine.png`: the same towers
    as the survey rendered them). HEAD's towers there: one massive body under one or
    two heads, twice a prototype group's girth. The first cut: groups of turrets of the
    prototype's kind, but fewer and thicker (a tower 180 to 530 bubbles with a median
    least radius of 480 to 520 m; the prototype's ridge 1700 to 2300 with 320 m: the
    300 m floor took the small lobes, no low thermals stand about the feet since the
    world makes a weak pulse a 2D dome, the lobes placed by a shorter rule), and its
    feet large smooth mounds. The second cut: broad stacks nearer HEAD than the
    prototype. And in the engine neither had the prototype's skin (two passes of noise
    in a bake of 56 m cells, five sizes of dome at draw time): the world's volumes are
    128 and 512 m cells under the build's own lobes. What a fair test would be: the
    prototype's own blobs handed to the engine as bubbles (the export the other way
    round), seen near and far; then mass and skin together, which is what the rounds
    outside the engine scored.
  - **The prototype's own pieces in the engine** (2026-11-29; the author: "yes"; a local
    hook, never committed: `screenshots/prototype/src/engine-inject/`). Two of its
    ridges (review 47's K, seeds 4 and 5, 1900 blobs each, unchanged) handed to the
    world as bubbles where one of the survey's towers stands, the world's own cleared
    for 15 km around, six cameras (broadside and from above on the sunlit side, at 7,
    13 to 16 and 30 km), and the same cameras on the world's own tower alone:
    `bench/overview-prototype-in-engine.png`. **It was not the port**: with the
    prototype's exact pieces the engine shows what the reviewers said of the first cut,
    blocky pillars in blue shade with lit heads on them, and from 16 km a low wall
    under a row of small caps. Three causes, each to be seen on the sheet (this
    session's reading; no reviewer saw it): (1) **size**: the world's tower is one
    body 6 to 10 km wide and 9 to 11 km high (7 km from its top the camera is inside
    it), the prototype's ridge a hundred turrets 1 to 2 km wide, and from 32 km a row
    of pegs beside the world's towers; (2) **light**: under a sun 7 degrees up a close
    group of slender turrets shades itself and only the heads are lit, where the
    bench's sun stood at 38 degrees and lit every form (the rounds outside the engine
    never saw the piece's light: like with like, again); (3) **skin**: in the engine's
    128 and 512 m cells under its own lobes the pieces are soft low lumps, with none
    of the nested crisp billows the bench drew on them. So the bench's scores were for
    another size, light and skin, and say little about the piece. (The far view from
    above failed as a view: at 30 km the world's own towers stand in front.)
  - **The author, 2026-11-29**: "can you not adapt the engine to the prototype shapes?
    either way in the world only close clouds look good, far ones don't in my opinion.
    would it be possible to get a look like the reference images for far clouds?" Both
    questions meet in one place: **how the engine draws cloud more than ten kilometres
    off**. Of the three causes above the skin and the cells are the engine's, the size
    is the generator's to choose, and only the low sun is the vision's. Past 10 to
    13 km a tower comes from 512 m cells, past 40 to 55 km from 2 km cells, and each
    size of billow fades as it nears a few pixels: a far tower is a smooth body under
    one size of lobe (the reviewers' "popcorn", "flat-topped boxes"). A first look at
    what is possible (`bench/far-towers-without-limits.png`): two of the world's own
    towers drawn by the bench from 30 and 14 km under a sun 7 degrees up, with the
    nested domes and none of the engine's limits, keep their billows at 30 km. The
    bench took 110 ms a frame for it, unoptimised, against the piece's 12.5: not each
    frame, but far cloud hardly changes as the bird flies (nothing drifts, the sun
    stands), so it can be drawn once in detail and kept (bake time is free).
    **Proposed**: (1) the ceiling, in the engine itself: one far view with the limits
    off (the fine volumes forced farther out, no fading of sizes, full resolution, the
    piece's light), before reviewers and the author; (2) if that holds, a far field
    drawn in detail over many frames and kept, the near trace as it is; (3) then the
    towers' shapes again, with near and far both able to show them. Not promised: the
    photographs' look (they are daylight; no source shows it done in real time).
  - **The ceiling** (2026-11-29; the author: "Do 1."; temporary edits, reverted:
    `screenshots/prototype/src/ceiling/`). The survey's eight poses (towers 17 to 30 km
    off) at 1280×720, the build as it is against the build with its limits off: the
    128 m level in a window of 1024 cells and used wherever valid (no hand-over at 10 to
    13 km), each size of billow kept until its cells are one to two pixels of a
    full-size trace, the far strides at a quarter, 2400 steps, the fades of the edge's
    erosion ten times farther out. **Review 52** (blind): 3.6 as it is, 4.3 with the
    limits off, "the same large masses everywhere", the differences "subtle": crisper,
    finely notched outlines, "a further, smaller octave of billows", and the build's
    two far faults gone (the "ghost shell" filled "with a diagonal screen-door lattice"
    around far towers, a "rectangular block with a straight vertical edge": both belong
    to the far levels and their hand-over, and stand against "no render noise of any
    kind"); but "rock, pumice or stucco" in shaded crevices, "pearls", and the farthest
    towers "an even speckle". The trace for one such view: 8.0 ms a frame as it is
    (half-size trace), 13.9 at the largest trace the build allows (0.75), 44.9 with the
    limits off at full size; the bakes 158 ms against 580, once.
  - **The author, on seeing it**: "read the two reference images again, the shapes look
    pretty different". They do, and the ceiling asked the wrong question. In the
    photographs the large forms rule and are smooth: a head is a handful of big
    rounded swellings with clean faces (photograph 2's right dome is one swelling the
    size of a turret), fine cauliflower only on crowns and upper rims; the skyline is
    jagged and lopsided (turrets two to three times apart in width and height, leaning,
    hooked, deep notches); light and shade come in large pieces; crisp heads beside
    hazy, frayed, torn lower parts; the whole a massif wider than high. The build's far
    tower is an upright rounded lump under small round lobes of one size from top to
    bottom, speckled at the lobes' scale, equally crisp everywhere. With the limits off
    the small lobes are smaller and crisper: more of what the photographs lack.
  - **The opposite, tried the same hour** (`less-skin.cjs`, reverted): past 7.5 to
    15 km no 640 m turrets, no 320 m small turrets, the 320 and 160 m domes only on
    the crowns of the 1280 m lobes, so that the generator's own large pieces show
    (`bench/far-towers-three-ways.png`: as it is, limits off, this). **Review 53**
    (blind, with a score for the sea): towers 3.4 as it is, **4.1** so; the sea 3.0 and
    3.3. Won far off ("fewer, larger lobes and calmer faces", the mound "less
    bubble-wrapped"), lost close by and in outline: towers "merge into single rounded
    volumes: ball heads, eggs, drums, a mushroom", the outline "softer, rounder and
    blurrier", "flat caps, slabs", "worm-like marbled lines", the near sea "hard bread
    rolls". What a version between should keep, in the reviewer's words: the larger
    lobes and calmer faces from this, "the irregular massing into several sub-turrets,
    the ragged, crisp, frayed outlines" from the build. And the photographs' build, as
    two reviewers and this session now read it alike: a tower several separate turrets
    of different heights with sky or deep shade between; a turret a few large lobes
    with fairly smooth faces, each bulging out over the one below; the fine cauliflower
    on rims and along the outline, which is crisp, finely scalloped, torn where old;
    shaded sides smooth but still lobed.
  - **The author, 2026-11-29**: "didn't you import a disney cloud and when you put it in
    the prototype render, it looked similar to the prototype? can you not make the
    prototype look like the disney cloud?" In the bench it had the bench's plaster, its
    shape another, and it had come in damaged: a hard surface cut through its density
    (the yardstick, above). **The test never run until now** (`ed-dens.cjs`,
    `ed-dens2.cjs`: a pipeline of its own in the bench, the trace untouched, its test
    passing): the density itself marched as a medium, with the camera, sun and medium
    of Disney's own example scene, the light in twelve octaves of multiple scattering,
    each keeping 0.8 of the light and 0.5 of its dimming (at 0.5 and 0.5, the usual
    numbers, the cloud was ash: a real cloud sends most of its light back after many
    scatterings), sky and ground light from above and below.
    `bench/disney-cloud-as-volume.png`: beside Disney's own render the same cloud, soft
    and white, its billows and wisps there; flatter than Disney's (less shade at the
    base and in the clefts). **So the plaster was the bench's surface and light, not
    the data**: the bench can show a cloud that looks real.
  - **The prototype's own cloud the same way** (`--densview`): the baked field (the mass
    and the bake's noise; not the draw-time domes) as density, full inside and ramping
    out over 60 to 100 m, its surface moved by two sizes of billow noise first, cut flat
    at a base, in the Disney scene's light: `bench/prototype-as-soft-volume.png` (Disney's
    render; the Disney data and two of the prototype's ridges as soft volumes; the same
    ridges as hard surfaces). They read as cloud where the hard surface read as plaster.
    Against the Disney cloud, by this session's eye (no reviewer yet): far too much
    small crumb and puffs of one size where Disney's has large smooth billows and
    little fine detail, loose crumbs in the air, shade in blue spots, a base cut with
    a knife. Not real time: half a second a frame. What it opens: the Disney cloud, the
    prototype's shapes and a look that carries both now stand in one renderer, so the
    prototype can be brought toward a cloud that looks right, like with like; and it
    is the author's ruling of 2026-11-27 again (a density volume drawn as a soft
    medium), which the bench had left for a surface with domes on it.
  - **The author, on that sheet**: "can you change the renderer to make the disney data
    look exactly like disney's own render? you can still see that it is fake." Measured
    now, not judged by eye (`src/calib/compare.mjs`, `grad.mjs`: the frame against
    Disney's picture, same camera; a fit inside the bench, `run.mjs --dens ... --fit
    picture`, coordinate by coordinate on the frame's mean absolute difference plus how
    far the luma's gradient inside the cloud is from the picture's at two scales). The
    steps (`ed-dens3.cjs` to `ed-dens6.cjs`), with the mean difference of the whole
    frame in sRGB levels: the first soft volume **58**; the sky behind as the picture
    has it, plain gamma, the octaves fitted: 12, and a flat grey cloud (each octave
    dims by an exponential of the depth toward the sun: either all of it glows alike
    or every small billow casts a hard shadow); **the many-times-scattered light as
    diffusion along the sun's way** (a cloud does not absorb: through a depth t the
    share 1 / (1 + k t) passes and the rest comes back out of the lit side, so at a
    point with tf toward the sun and tb away from it the light is (1 + 2 k tb) / (1 +
    k (tf + tb)), through blurred density; sky and ground likewise along the vertical;
    three crisp octaves kept for the direct light): 8.2; half the cloud's resolution
    (820 MB, its own reader `vdb2u8.mjs`) and the fine contrast in the score: 8.4, the
    contrast 0.91 of the picture's; then, since the gradients were 0.7 to 0.85 of the
    picture's at every scale (flatter, not harder), the gradients in the score and the
    display's gamma a number to fit (1.63: the picture's own transform is not known):
    8.1, gradients 0.88 to 1.09, but three times the picture's share of steep
    transitions, a hard dark patch where the body shades the lobe beside it; the
    diffusion as the mean over a cone of seven directions about the sun's: **7.7**,
    gradients 0.95 to 1.04 (`bench/disney-cloud-matched.png`). Still told apart at a
    glance: the base too dark and grey where the picture's is a soft blue-grey, small
    billows lit as plaster where the picture's are cream, a cold cast on the lit side.
    The fit now runs to its limits whichever way it starts (a k of 1, the narrowest
    cone): the model cannot give the picture's contrast and its softness at once.
    What it lacks is the light's true spreading through the volume; a reference that
    has it (the paths followed scatter by scatter, slow) is the next step, and the
    cheap light then fitted to that, under the piece's own sun too.
    **A fault under all of those fits, found with the path tracer's first run**
    (`ed-pt2.cjs`): the volume's mips were empty. They were built with sizes rounded up
    where a texture's levels round down, every upload of an odd-sized level was
    refused, and the runs were read through a filter that let "GPUERR" pass unseen. The
    blurred density the diffuse light read was partly or wholly nothing, so the fitted
    numbers above stand for that fault, not for the cloud; the frames are what they
    are. (A run's output is searched for GPUERR since.)
  - **The reference: the volume path traced in the bench** (`ed-pt.cjs` to `ed-pt4.cjs`;
    `run.mjs --dens volume --pt samples`). A path from the camera, free flights by delta
    tracking, at each scattering the sun's light through four fine steps and a baked
    volume of the optical depth toward the sun, a new direction from the phase
    function, until it leaves (to the sky above, the ground below) or has scattered
    3000 times; albedo 1 and g 0.877 as Disney's scene has them. With every scattering
    forward-peaked the frame was salt and pepper (the phase function is 2500 times
    larger ahead than behind, so one late scattering that faced the sun outweighed
    thousands): **after four scatterings a path goes on in the similar isotropic cloud**
    (extinction times 1 - g, even scattering: the usual reduction for thick media; the
    first scatterings, which make edges and wisps, exact), which also shortens the long
    paths eightfold. The sun's, the sky's and the ground's light are summed apart as
    plain numbers, so their strengths, the sun's warmth and the display (exposure,
    gamma, knee) are fitted to the picture after, with no new paths: the picture's own
    sky and transform are not in its scene file. At a third of the picture's size, a
    quarter of the cloud's resolution and 128 samples (30 s): the frame's mean
    difference **4.8 levels** (the cheap light's best: 7.7, with the mips fault), and
    it is Disney's cloud: the cream, the soft blue-grey base, no plaster.
    At the picture's own size (1998 x 1080) and half the cloud's resolution: 512
    samples (7 min) 4.0; the red, green and blue of the three lights fitted with the
    display on the frames binned 3 x 3 (`src/calib/ptfit.mjs`: the sum's grain would
    pull a fit of single pixels) 3.4; **2048 samples (20 min) 3.1, the cloud alone 4.3**,
    no brightness bias (0.1 level; no eighteenth of the frame beyond 4), the luma's
    gradients 1.02, 0.99 and 0.99 of the picture's at 3, 9 and 27 px. At 1 px 1.28: the
    tracer counts a sample for the one pixel it fell in, the picture is softer; the
    sums through a Gaussian pixel filter of 0.5 px before the display
    (`src/calib/ptshow.mjs`) give 1.0 there and the picture's fine contrast.
    `bench/disney-cloud-path-traced.png`. What an eye still finds at twice the size:
    our shade a little greyer and deeper in the clefts, grain in the shade, the
    picture's finest detail a little finer (it had the whole resolution). The author,
    2026-11-29: "that is enough for me." Not real time by four orders of magnitude: it
    is the reference to fit a cheap light to (again, with the mips mended), and the
    renderer in which a generated cloud can be judged without the bench's plaster.
  - **The bench's own generated cloud in that renderer** (`ed-pt5.cjs`; `run.mjs
    --ptview samples --ptcams azimuth:height:distance,...`), the author's next request
    ("could you show me the generated cloud from different angles?"). The paths read
    the baked field itself, as `--densview` reads it (a distance, moved by two sizes of
    billow noise, a ramp of density over 100 m, a base), and cross open air in the
    strides the distance allows: no density volume (the field's box is 24 km, 2 GB at
    24 m). The sun's optical depth is baked on the field's grid; the lights' colours and
    the display are those fitted to Disney's picture, the pixel filter 0.6 px. Seed 4's
    ridge (`ridgeStack`, the mass of the soft-volume sheet above) from six sides 20 km
    off, from 13 km up and from 9 km: `bench/generated-cloud-all-sides.png`, each view
    in `bench/generated-cloud-sides/`; 256 samples at 1332 x 720, two minutes a view.
    By this session's eye (no reviewer yet): a cloud from every side, and most where
    the light shows its form (from the ridge's end lit from the side, and against the
    light: turrets of different heights, shade between them, lit rims). What tells:
    crumb of one small size all over where Disney's cloud has large smooth billows,
    loose crumbs in the air round the heads, chips with hard edges from 9 km (the
    field's 8 bits and its 56 m cell), the base cut with a knife, a flat white where
    the sun is behind the camera, grain at 256 samples; from above nothing lies under
    it (the scene has no ground). The mass and the renderer hold; the fine structure is
    what stands between this and the Disney cloud.
  - **The strategy after it** (proposed, 2026-11-29): no wholesale change of the tower's
    builder. The skin next, since the first and third faults are its own and it is what
    the prototype's rounds were about (large domes carrying smaller ones, crisp on young
    crowns, soft on flanks), cost first; the mass by single changes to `heap` (fewer and
    larger turrets for the middle level, sky between them), each judged in the engine;
    every judgment at the piece's own distances, near ones too (a survey from 5 to 8 km
    is missing: the rounds so far saw far views only), and no engine decision from a
    score outside it.
  - **Where the shape prototype ends** (proposed to the author, 2026-11-29): at review
    47's K. Three rounds of candidates built from the reviewers' first faults (47: a gain;
    48: the yardstick; 49: none) say the bench's returns are getting small, and what is
    open is elsewhere: the method in the engine (not built, not costed; the bench takes
    half a minute a frame), and old cloud frayed.
  - **The bench moved into the repo, its current state only** (the author, 2026-11-29: "move
    everything you need or that is useful to flying-at-sunset/prototype ... not the history of
    the rounds, just the current state. if you used low quality code/organisation, clean it
    up ... the prototype is also no longer just about shapes, it is also about the look").
    `prototype/` (its README says how to run it; on this branch only, never for `main`): the
    generator with review 47's recipe alone, the bake, the surface renderer with its skin, the
    cheap light and the path tracer over either medium, Disney's data fetched and read, a
    frame developed, measured, laid out on a sheet. Written again from the bench's one patched
    page: shaders in files of their own with named uniforms (the surface shader had 92
    numbers by index), one description of a medium for both volume renderers (the field's
    path tracer was made by swapping text in the volume's), everything the recipe had
    switched off taken out (draw-time lobes, curled old cloud, patches, the SDF yardstick,
    two dozen variants and their cameras). **Held to the old bench byte for byte**: the
    generator's blobs for seeds 1 to 9, and a frame of each renderer over each medium;
    `prototype/check.mjs` holds it to those from now on. A seed's draws keep their order, so
    seeds 1 to 9 stay the clouds named here. The rounds' edit scripts and pictures stay in
    `screenshots/prototype/` (below: `src/bench` is that folder's, the bench as it was).
  - **Disney's picture matched from its own light** (the author, 2026-11-29: "make the
    prototype's path-traced reproduction of Disney's cloud indistinguishable from Disney's own
    render"; then "it doesn't have to be 100% perfect"). What was wrong, in the order found:
    - **The cloud sat where the bench put it, not where its grid does.** The volume was
      stretched over the scene file's cube, 0.3% smaller than the grid's box; a VDB renderer
      puts voxel i at i times the voxel's size. Ours was 1 px off on the cloud's left and
      2.6 px on its right; now within 0.4 px (a steady 0.4 px up remains, Hyperion's own: the
      grid's four levels agree on where the cloud is within 0.005 units).
    - **The tracer was 15 to 20% too dark, unevenly.** Held to Mitsuba's render of the scene
      file (its EXR is in Disney's archive: 333 x 180, 1024 samples, the scene's own lights;
      ours developed with exactly those, nothing fitted): 0.80 in the thick middle, 0.89 on the
      thin right. The sun's depth baked through blurred density did most of it (blur fills the
      gaps between billows, and the light that comes through gaps is lost), the similar cloud
      after 4 scatterings the rest (5% overall, 10% at the base); the cap of 3000 scatterings
      nothing. With the sun's light by ratio tracking through the density itself and every
      scattering exact: Mitsuba's within 1% over the whole frame (`tools/mitsuba.mjs`).
    - **Exact is grainy.** A scattering that happens to face the sun counts 3500 times one
      facing away: 2.6 times the grain of the old tracer at equal samples, at 3 times the cost.
      Guiding (where the sun comes through, drawing the next direction now and then from a lobe
      about the sun, weighted) was unbiased and grainier still: the weights carry down the
      path. The similar cloud after 12 scatterings instead of 4: 7.5% darker than exact,
      almost evenly (within 2% over the frame), 3 times as fast and 1.75 times less grainy than
      exact; the default, the fitted light's colours take up the even part.
    - **Disney's picture is not lit as its scene file says.** Hyperion's EXR (also in the
      archive) is the PNG's linear light, sRGB of one giving the other level for level; against
      Mitsuba's render its base is far darker in red and green and its lit side warmer. Its sky
      is a gradient by elevation alone (red nothing above 15 degrees; across the frame at one
      elevation the same within 1%). And it was tone-mapped before it was written: it tops out
      at 0.97, and against the tracer's light its highlights are pressed together; the old
      fit's display gamma of 1.54 and its knee were standing in for that and for a sky of one
      colour all round. Fitted with plain sRGB and three lights, the cloud was 5.4 levels off.
    - **The development now**: the tracer counts the paths that leave by band of elevation
      (eight, from straight down to straight up); in linear light the sun's colour and five
      colours for the bands, the sky behind by elevation (13 stops fitted to the picture's sky
      with the cloud masked out), a tone curve (a power and a soft shoulder), then sRGB. The
      fitted light is a plausible world: a warm sun, blue sky light near the horizon with red
      only low down as in the picture's own sky, dark blue from high up, a darker blue below
      brightest near the horizon. Eight free colours fitted no better than five.
    - **Faster**: the most density in each brick of 8 voxels, so empty bricks are crossed in
      one stride (the box is mostly air); small frames no longer cut into 24 strips (Mitsuba's
      size had waited on its longest path strip after strip).
    - **The result** (4096 samples at the picture's size, 75 minutes on the GTX 1660 Ti; the light
      fitted on it): 1.1 levels of mean difference over the frame (3.0 before), 2.0 over the
      cloud (4.1), no part of the frame off by more than a level in brightness but the wisps at
      the upper right; every channel's levels, from the darkest hundredth of the cloud to its
      brightest thousandth, the picture's within one; the luma's gradients 1.02, 1.05, 1.03 and
      1.01 of the picture's at 1, 3, 9 and 27 px (pixel filter 0.47). By this session's eye,
      region by region at full size: the same cloud; the right lobe's shade and the base, which
      were greyer and bluer, now the picture's.
    - **A blind reviewer** (opus; the two frames under neutral letters, six crops at 1:1 and two
      at 3x) could not tell them apart at a glance and leaned toward the original at 65%, for:
      its brightest sunlit tops 3 levels brighter and warmer (seen at 1:1 side by side), its
      outline crisper where ours has a faint grey fringe inside (3x), ours a little more
      speckled in thin wisps (3x), and its sky dithered where ours stepped (only with contrast
      stretched). Mended after: the tone curve's shoulder now levels off at a light of its own
      (fitted, 1.17, past white), which brought the top percentiles to the picture's; and a
      dither of half a level before rounding, the grain the picture's flat sky has (0.4 levels
      a channel, as such a dither leaves). Left: the fringe, a rim a pixel wide where the
      half-resolution data reaches further out than the full cloud (its averaged edge), and
      the wisps' grain (more samples).
    - **From other sides** (`render.mjs paths --volume ... --views A:H:D` now orbits a volume too; 768
      samples at half the size, 4 minutes a view): against the light, a blue-grey body under
      silver crowns, the wisps glowing; from either side, lit and shaded halves with the turrets
      and the base in relief; from above with the sun behind, white tops softly shaded. A cloud
      from every side in the fitted light. Grainier (the exact phase function sparkles in backlit
      wisps at this count), and the backdrop under the horizon one even blue (Disney's picture has
      no sky there). Pictures: `bench/disney-cloud-reproduced*.png` (the picture against ours, and
      three crops), `bench/disney-cloud-other-sides.png`.
  - **The next steps, proposed to the author** (2026-11-29, after Disney's picture was matched):
    (1) the piece's own light in the tracer, (2) shape rounds there with Disney's cloud as the
    control (a reviewer asked which is the real cloud), (3) the cheap light fitted to it, (4) the
    medium in the engine, costed. The author: "Start on step 1". Left open for the author: whether
    the engine moves to a medium (the earlier recommendation was the prototype's tower in the
    engine's own surface renderer).
  - **The piece's light in the tracer** (`render.mjs paths --light piece`: `lib/piece.mjs`,
    `chunks/paths-piece.wgsl`). The sun (`SUN_DIR`, 7 degrees up toward -z) in the colour it has
    at the height of each scattering (`render/sun.js`'s table); the sky the piece's sky view at the
    start's height (`tools/light/sky.js`), looked up by direction; a sea of even cloud at the
    piece's extinction, 800 m deep with its top at 2200 m (the generated cloud's flat base inside
    it), curved with the planet; the air as `airT` has it (what gets through from the first
    collision, the rest the horizon sky's colour, the cloud's light first given `CLOUD_SAT`'s
    saturation); a still as `final.wgsl` makes it (exposure 14 lifted by the meter, the veil, the
    filmic curve and split tone, the vignette; no bloom, rays or sun's disk). Every constant is
    read out of the piece's sources. Disney's cloud stands in it at 15 m to its unit (4.2 km high),
    its foot 150 m deep in the sea. Disney's frames in its own scene are unchanged byte for byte.
    Two faults on the way: the sky texture filtered the sky view's dark ground into the rows by
    the horizon (held at the horizon's colour under it now); and a flat sea, met by rays just
    under the horizontal thousands of km off where the air's curved heights had left the
    atmosphere, drew a dark line along the horizon: a sea curved as the air is ends at the true
    horizon and melts into the haze.
  - **What it shows** (seed 4 and Disney's cloud from 17 km at 2600 m, the sun behind and 30
    degrees aside, beside, three-quarters against, against, and from 7 km up twice as far; 960 x
    520, 512 samples, 2 to 3.5 minutes a view: `bench/golden-reference.png`). Both read as
    clouds in an evening light: peach and cream faces toward the sun, silver rims against it, a
    body in lavender-grey shade, long shadows across the sea. Beside the engine's views and the
    author's sunset photographs 18 to 20 (`bench/golden-vs-engine-vs-photos.png`) it is the
    palest of the three: the photographs have a deep teal sky, orange tops and dark violet shade,
    the engine saturated gold faces and blue-violet shade, the reference cream faces and pale
    grey-lavender shade under a daylight-blue sky. Most of that is the exposure: the piece meters
    a frame up to 14 to 20, a photographer exposes a sunset for its highlights; developed at 7 to
    10 (`bench/golden-exposure.png`, nothing traced again), the same frames have the photographs'
    dusk-blue sky, orange-gold faces and mauve shade. The engine's colour and its darker shade
    are its own, beyond what the physics gives at 7 degrees: for step 3 to measure. Not like the
    piece: the sea is flat (a bright, even reflector, where the piece's billowy one lies partly in
    its own shade, so the shade from below is likely too light).
  - **The piece's post, copied, and less grain** (the author: "the photos are pretty grainy, is that
    correct? and make the piece light look the same as the piece (exposure, etc.)"). The first port
    of the post had the exposure and the tone curve but not the bloom chain, the sun's rays or the
    sun's disk, and was held to nothing. Now `lib/piece-post.mjs` copies all of it (the seven-level
    bloom chain, the meter on the level about 60 texels across, the rays' mask and two radial
    blurs, `final.wgsl`), and `tools/post.mjs` holds it to the piece: the built piece hands over
    the frame of linear light its post starts from (`T.scene`, drawn into a texture that can be
    copied), its exposure and camera; the copy's picture of it is the piece's within 0.04 to 0.05
    levels on average and 2 at most (the grain's rounding), its meter the piece's within 0.002, in
    `away`, `tower`, `sun`, `far`, `giant`. The reference's frames changed little by it (a little
    glow; the rays behind a cloud against the light; the glow of a sun just outside the frame):
    with the post the piece's own, what still parts them from the engine's frames is the light on
    the cloud and the sea, for step 3. Not copied: the high cirrus and thin layers of its sky.
    The grain was the tracer's, not right (the piece's own is a level): 8% a pixel on the sea at
    512 samples, before the pixel filter. Most of it in a shaded sea is the sun reaching it through
    thin cloud on rare paths, then sky light leaving toward the bright sky by the sun (20 times the
    zenith's); the sea's own similar cloud after 4 scatterings in place of 12 changed neither (0.9%
    brighter), and was dropped. At 2048 samples: 4% on the sea, 8 to 13 minutes a view; the set
    again so (`bench/golden-reference.png`, `golden-vs-engine-vs-photos.png`, `golden-exposure.png`).
  - **The order, reviewed** (2026-11-30; a critique of the order above, which the author brought in:
    "Is this the best strategy to get the best possible clouds for this art piece?"). Its point,
    which this session shares: the engine first, not last. Every gain outside the engine was lost
    inside it (reviews 50 and 51, the prototype's own pieces in the engine), each time to size,
    light and skin, and "what the engine can afford" came last; rounds in the tracer's 56 m field
    would tune a detail the engine may not hold. Taken from it as well: a round asks "which is the
    real cloud?" on matched crops at one scale (a crown, a shaded flank, a backlit rim), each
    variant beside the last best (no anchor was one of the errors of method above); Disney's cloud
    the yardstick for material and fine structure only, the photographs for how a tower is built
    (Disney's is a low heap: review 48); the light fitted is the engine's own
    (`tools/light/model.js`, held on whole clouds to the tracer as `reference.js` holds it on
    simple shapes), not `march.wgsl`, a third model the engine does not run; the light scattered
    many times may be baked once along the sun's way, as the sun map is (sun and clouds stand
    still); the sea judged with the towers. Changed against it:
    - **"Medium or surface" is narrower than both orders took it.** The engine already marches a
      medium, σ 0.07/m, its density a profile of the distance to a surface (Nubis³'s: a step to
      half at the surface, all of it 40 m in, `constants.js`); the tracer draws the generated cloud
      the same way (a distance field, the density ramping from nothing over 100 m, two sizes of
      noise moving the surface: `cloud/recipe.mjs`'s MEDIUM, σ 0.15). Only Disney's cloud is a
      density volume. So the decision is two: how soft the edge is (two constants in the engine,
      though its light assumes its skin and must follow), and where the fine shape lives (a finer
      bake, or the shaders' billows the reviewers call popcorn). Disney's volume in the engine's
      trace, the critique's first test, is not short: the trace reads distance clipmaps and the
      sun map, not a density.
    - **The resolution from the pixel, not from the engine's cells.** At 960 px wide a pixel is
      about 11 m across at 7 km, 24 at 15, 48 at 30, 72 at 45 (more at speed), and the cloud trace
      runs at a fraction of that (0.5 in the captures). The engine's large shapes are 128 m cells to
      10 to 13 km, 512 m past that, 2 km past 40 to 55: ten pixels and more a cell, which is the
      author's "far ones don't [look good]". Shapes judged at those cells (the critique's
      "resample the field to the engine's cell sizes") would build that in. The test finds what a
      field near a pixel's size to 45 km costs (memory, the phone's too; bake time; the trace),
      with far cloud drawn once in detail and kept (proposed above, after the prototype's pieces
      in the engine); the rounds then judge at what the engine can hold.
    - **Grain is part of the test.** A softer medium at the engine's steps is grainier and
      shimmers more than a step at the surface (the trace has no jitter: the history cannot
      average it in motion). The test reports `measure.js`'s grain, shimmer and motion beside
      `cost.js`'s milliseconds, at the phone's settings too.
    - **The tracer's sea is the author's call** (the reference is "good enough", 2026-11-29). Flat,
      it likely lights the shade from below too strongly, which a light fitted to it would carry;
      if it is mended, with the world's own sea (`src/world`, which the bench already loads), not a
      new stand-in. In a "which is the real cloud?" round the sea gives neither away (both stand
      in it); the hard-edged chips from 9 km do. How Disney's fine structure compares with ours
      depends on the scale it is set at (15 m to its unit, 4.2 km high): a choice, stated with
      each round.
    **The order now** (in the prototype's README): (1) the engine test: a softer edge in the
    engine itself, what a field near a pixel's size costs near and far, its grain; (2) the
    author's decision on the representation; (3) shape rounds in the tracer at the resolution
    the engine can hold, on matched crops with an anchor; (4) the engine's light held to the
    tracer (with the world's sea, if the author agrees); (5) the port, judged on the survey and
    the views, near (5 to 8 km, missing so far) and far (30 to 45 km).
  - **Step 1, the engine test** (2026-11-30; the author: "Start with the first step. you can do
    what you want, you can change the sea"). Two questions: how fine a field the piece's distances
    need, and whether a softer medium is what parts the tracer's look from the engine's. Seed 4 in
    the tracer in the piece's light, the sun behind and 30 degrees aside, 8 km from its face and 17,
    30 and 45 km from its middle, each frame's pixel the piece's angle (74 degrees over 960 px), 512
    samples (`render.mjs --cell`, `--medium`, `--fovx`, new). Pictures in `prototype/out/engine-test/`
    (git-ignored): `resolution.png`, `medium.png`.
    - **A field's cells go by what it holds, not by the pixel.** Baked at 56, 112, 224 and 448 m over
      the same box, the two noises still at render time: 112 m can't be told from 56 at any
      distance, 224 m nearly; 448 m (about the engine's 512 m level) loses the 1 km lobes at every
      distance, 45 km too (six pixels a cell there): heads merge, a turret turns into a column with
      crumbs. So a field wants cells a quarter to a fifth of its smallest baked lobe, and what is
      finer is drawn at render time; the pixel only says how far out that holds (a 1 km lobe is
      still 14 px at 45 km). For the engine: its 128 m level holds such shapes; its 512 m level,
      from 10 to 13 km on, does not, and would be 256 m to about 45 km (one level of 384 x 384
      columns, nz 56: 51 MB against 22.5, +28 MB, the start's GPU memory 141 to ~169 MB, a phone's
      too; its streamed bakes ~16,000 cells a second at top speed). A fourth level is not free: the
      trace binds 16 textures, core WebGPU's limit (the levels packed into one texture cost the
      trace 5 to 7%, the billows into the distance volume 2 to 12%: decisions, the trace). Not
      needed for this: a field at a pixel's size, far cloud drawn once in detail and kept; the
      ceiling (review 52: the 128 m level everywhere, 3.6 to 4.3, "the same large masses") mended
      the far level's lattice and box, not the form.
    - **The engine's medium is the soft medium already.** The same cloud under four edges: this
      bench's (from nothing over 100 m, 0.15 a metre), the engine's (`constants.js`: half the density
      at the surface, all of it 40 m in, 0.07), from nothing over 100 m at 0.07, and over 300 m.
      With the sun behind, from 8 and 17 km, the engine's can't be told from the bench's (a touch
      crisper close up); 100 m at 0.07 a little hazier; 300 m out of focus. Against the light (17 km,
      developed at one exposure: the meter had set them 14 to 16.4) the bench's and the engine's
      have the same thin silver rims; thinner media widen them, 300 m into broad glowing halos with
      less form inside. Under the exact light a softer edge is blur, as the engine found twice
      (decisions, the billows and the edge: soft rims, a thinner edge). What the tracer's look has
      that the engine's lacks is its light, its shapes and their detail, not its medium.
    - **A softer edge in the engine itself** (`CLOUD_EDGE0` 0.15, `CLOUD_EDGE_W` 100, reverted;
      `screenshots/compare/edge-before_vs_edge-soft/`): from 40 km (`far`) next to nothing; `tower`'s
      domes soft and its grain 0.028 to 0.137% (the domes' crop 0.071 to 0.411%); `close` without its
      dark crack lines but its cauliflower blurred; `sun` and `gap` glowing more against the light
      (`gap` bright 33 to 46%). Its cost was not measured: the look ruled it out. The glow against
      the light is worth having, from the light (step 4), not the profile.
    **For step 2** (the author's), recommended: the representation stays the engine's (a distance
    field in clipmaps, the medium by depth under its surface, the finest detail at render time),
    its far level made 256 m; what step 3's rounds settle goes into its bake, and the tracer's
    rounds judge at its cells (`--cell 128` within 12 km, `--cell 256` past). The tracer's two
    noises at render time stand for the engine's billows: what a round settles in them is the
    engine's render-time detail too. The author, 2026-11-30: "yes, continue".
  - **Step 3, the shape rounds** (from 2026-11-30). Seeds 5 and 6 (never tuned on), from 8 km off
    their face with the sun behind and beside (128 m cells), 17 km three-quarters against the
    light and 30 km (256 m), 512 samples; Disney's cloud from the same distances. One reviewer
    (opus), blind: it writes its checks from the twenty photographs first, then gets crops at 2x
    (a crown, a shaded flank, a backlit rim; Disney's among cloud A's under a neutral letter, told
    it is the real cloud and a lower, wider one) and the whole frames; no list of faults. Every
    frame looked at in full first. Pictures in `prototype/out/r1/` and on (the review's sheets in
    `review/`, the letters in `KEY.txt`).
    - **Round 1, the render-time noise that makes the crumb** (its first octave, 300 m on a tile of
      2600 m: bumps of 650 to 130 m, moving the surface in by up to 300 m and out by 180): as it is
      (K), half as high (R), its tile twice as large (V). **R 4, K 3.5, V 3** (Disney's about 6 to
      7); R ahead of K about 60% sure, V last 80%. K "beads and specks breaking off the outline",
      "a froth of tiny bright rings, like frogspawn" against the light, but the most detail in
      front light; V "marshmallow or clay", balls floating loose; R "never breaks down badly, but
      it is soft everywhere". R's faults, in order: no crisp cauliflower at the finest size (soft
      domes, lobes of one middling size; Disney's crown has small lobes along the rims of bigger
      ones, crisp, with dark creases); a soft fringe of one width everywhere, against the light a
      thick neon line round every edge and every loose piece (Disney's: a thin, broken, uneven
      silver line on a crisp edge); shaded flanks flat and in places see-through; small turrets
      and feet dough; smoky tendrils at some edges; and, in all three, the massing: columns of
      near-constant width on the floor, where the photographs' turrets bulge, overlap and stand in
      front of one another out of a broader shelf.
    - **Round 2, on R** (a new reviewer, new letters; R the anchor): the engine's medium (half the
      density at the surface, all of it 40 m in, 0.07 a metre), and on that the fine noise stronger
      (70 m on 900 m tiles, from 30 on 700). **The anchor 3, the engine's medium 2.5, with the fine
      noise 2.5** (Disney's 7; the anchor first about 65% sure, the gaps slight; the scale moves a
      point between reviewers, the anchor holds the rank). The engine's medium "the softest; the
      edge looks out of focus, like cotton wool": at 0.07 a metre the light goes twice as deep as at
      0.15, and the lobes' shading blurs (the prototype's README: 0.15 "so its edge stays crisp from
      17 km"; the engine's SIGMA is for step 4 to weigh). The stronger fine noise "crinkled with
      tiny crumbs… sugary… frayed, not billowed", beads on the rims. The first fault again: "the
      billows don't nest… a few big soft lobes with almost nothing between that size and the pixel
      grain"; Disney's head packs about ten distinct overlapping lobes with dark creases into the
      same width. Then: soft edges where they should be crisp; holes and slits through solid cloud
      (the noise cuts through thin parts); the backlit rim a band of one width round everything on a
      body as pale as the sky; the massing (columns, thumbs, chess pieces); shaded sides flat haze.
    - **The surface renderer's domes in the medium** (`--medium domes=440:4`; `chunks/medium-field.wgsl`,
      `shaders/dome-tile.wgsl`): its skin of packed domes, the build that won reviews 47 to 49, which
      the medium never had, at render time as the engine draws its own. Raised as the surface
      renderer raises them, the towers fattened and the sky between turrets closed (its review 47's
      first fault); each size is drawn in by its mean (0.44 of its height) since. Read from a tile
      baked once (128 texels over 8 cells, a size a channel) and only within the band they can move
      the surface (200 m out, 145 in): three times the tracer's time without them, from nine.
    - **Round 3, the domes in place of the coarse noise** (the anchor round 1's R): 440 m, four sizes
      (P); 700 m, five sizes (W). **P 4, W 3.5, the anchor 3** (Disney's 7; P first about 55% sure,
      never last on a sheet; W wins some sheets and loses others badly: "stacked round balls, like a
      cartoon", a flat sawn-off top). The domes are the new best. What all three share, in order:
      no layer of small billows (lit faces "smooth gradients with a few big soft lobes", no crisp
      edge over a shadowed crease: cotton wool, foam, "slightly out of focus"); an outline that
      fades over several pixels, worst from 30 km; every edge the same skin, against the light an
      unbroken stroke of one width that runs into the body along overlapping lobes (Disney's: thin,
      broken, brightest on frayed wisps); too narrow a range of lobe sizes, turrets smooth thumbs
      under domed heads, the small clouds in front smooth mounds; holes through dense cloud (an
      arch of sky between two turrets); warm patches floating in the shade; and cloud B "four equal
      columns in a row, like organ pipes". Read here: the medium's ramp (from nothing over 100 m)
      is deeper than the small domes' relief (37 and 16 m), so the light fills their creases and
      blurs the outline, and it is the same everywhere.
    - **Round 4, the edge, on P** (no review): a ramp of 30 m in place of 100 (A); 30 m on young
      cloud and 160 m on old, by the field's youth (B, `--medium fray=160`). Looked at in full and in
      the crops, the three differ slightly: A's crowns a touch crisper and its shaded flanks show a
      few more creases; B's frayed old parts read as softness, as soft edges did in step 1; the
      backlit rim is the same even stroke in all three, so it is not the ramp's. Too near to spend a
      review on: **A kept** (the crisp edge three reviewers asked for), the anchor from here.
    - **Round 5, the massing** (`--mass`, cloud/mass.mjs's options, the reviewed clouds the
      default): the broad body under each group 2.5 times taller and a fifth broader (`shelf`), a
      group's turrets farther apart in height and girth, the girth no longer following the height
      (`spread`; until now every turret had the same proportions: the organ pipes). **The shelf 5,
      the anchor 4, the spread 3** (the shelf first about 70% sure, the spread last 75%): the shelf
      "the only one that consistently builds a body with turrets rising from it", "very like photos
      13 and 16"; the spread "pawns, lollipops, stacked eggs and big balls at the base", three
      small turrets of one size and spacing ("exactly the chess pieces"). **The shelf kept**: the
      best is now domes 440 m in four sizes, a 30 m edge, `shelf=2.5`. What it still lacks, in
      order: one size of soft lobe everywhere, no cauliflower of small crisp bulges riding on big
      ones at the crowns (the first fault of every round); turrets with heads on necks, satellites
      like chess pieces; vertical walls and drums; sky through a tower; every edge equally clean
      (the photographs' lower and older parts soft, ragged, fibrous, melting into the deck); the
      backlit outline a thin even line; from 30 km two equal turrets "like ears".
    - **Round 6, the domes** (on the shelf; `--medium domeH, domeStep, domeOn`, the surface
      renderer's numbers the defaults): taller, 0.65 of their cell for 0.45 (Q); the small sizes
      kept more, each size below 0.8 of the one above off the crowns (0.4) and 0.3 held to the
      crowns of the larger (0.6) (E). **Q 4.5, E 4, the anchor 4** (Q first about 70% sure; E and
      the anchor differ by half a level on average, "effectively the same image"). Q "keeps more lobe
      contrast at distance", its turret tops "break into more small lobes". **The taller domes kept.**
      Its faults, in order: low relief, "billows separated by faint seam-lines instead of deep
      shaded pockets" (Disney's crown: blue-grey hollows under each billow); the sizes stop at
      medium, and where small ones show they are a field of equal balls ("bubble wrap"); the neon
      rim with comma strokes inside the body; shade flat and terraced, shelves with straight
      edges; every edge equally crisp; cloud B boxy.
    - **Round 7, deeper creases** (on Q): the domes taller still (0.85), and a power of 2 on each
      dome's height (`domePow`: domes narrow toward their tops and part in deeper creases; each
      size drawn in by its mean under the power, from a Monte Carlo of the lattice). **The taller
      domes 5.5, the anchor 5, the power 4.5** (Disney's 8 this time; the order about 60% sure, the
      taller against the anchor "close to a coin toss", the power last 75%: "the smoothest… big
      pillow lobes", melted candle wax). The taller domes have "the most sub-billows… crisper dome
      edges", but on a broad shoulder they turn bubble wrap. **Kept by the review, by a hair**: the
      best is domes 440 m in four sizes at 0.85 of their cell, a 30 m edge, `shelf=2.5`. Its
      faults, in order: the backlit rim an outline (a stroke of one width round every silhouette
      and every inner dome edge, bright squiggles inside, the body washed out; Disney's thin,
      broken, only against sky); too little relief (domes meet in faint rings, not shaded creases);
      the knobs of one size spread evenly, the same florets from top to base (the photographs:
      small billows gathered on the rising tops and edges, older flanks smoother or fibrous);
      walls and boxes (a box of a lump, a vertical wall, a thumb, pillars like organ pipes); small
      hard shapes (a dark ellipse in a lit lump, black slits between lobes, a lone pellet in the
      shade); every edge the same, and from 30 km mushy where photographs at that range stay
      crisp. The reviewer also saw soft blocky patches in a backlit shaded body, perhaps the
      256 m cells.
    - **Where step 3 stands** (2026-11-30, the author: "this is the last round for today"). Seven
      rounds moved the blind score from about 3.5 to 5.5 against Disney's 7 to 8: the coarse
      noise halved, then replaced by the surface renderer's packed domes, a crisp edge, a taller
      shelf, taller domes. What is left splits three ways. For the light and the sea (step 4): the
      rim drawn as an outline and the body pale behind it (neither the edge's ramp, its fine noise
      nor twice the density changed the rim: an even stroke along smooth convex lobes lit evenly
      through; the flat bright stand-in sea under them), and the hollows' colour. For the skin:
      small billows gathered where a cloud rises and fresh (crowns, rising tops and edges), calmer
      and larger below and on old flanks, so knobs are not one size spread evenly; deeper creases
      without balls. For the massing: walls, boxes, thumbs and pillars in cloud B (seed 6), and
      ragged old edges, which no try has given yet without blur. Each round's pictures are in
      `prototype/out/r1` to `r7` (git-ignored), the reviews' sheets in `r*/review/`, the letters in
      `r*/KEY.txt`; `prototype/out/progress/start-vs-now.png` sets round 1's start beside round
      7's best.
    - **The author on the scores** (2026-11-30, asking why the reviewers rate ours so far below
      Disney's): "our cloud doesn't have to look exactly like disney's, it just has to look real
      and beautiful. to me the cloud kinda looks like it could be real." The rounds' numbers are
      likeness to a cloud each reviewer was told was "the real cloud", judged on 2x crops of
      material, where ours was also judged on massing; they ranked the variants, not how real the
      cloud is. From here a review judges against the photographs and for beauty, at the size the
      piece shows a cloud (crops as a second look), no render presented as real, Disney's at most
      one more reference for material, unlabelled; and the author's eye on a sheet outranks a score.
    - **Two reviews so** (2026-11-30, the author: "do a reviewer who isn't told which cloud is
      real", "do another reviewer who judges the last few rounds"). Whole frames at the piece's
      size, against the photographs, realism and beauty from 0 to 10, nothing labelled
      (`prototype/out/blind/KEY.txt`, `rounds/KEY.txt`):
      - **Round 7's best and Disney's cloud**, twelve frames shuffled under numbers: ours **5.5
        real, 6.8 beautiful** on average over its eight, Disney's **4.6 and 5.5** over its four. The
        three most real all ours (8 km with the sun beside, both clouds; cloud A from 30 km), the
        two least real Disney's ("an egg of smoke"), then ours with the sun behind ("cotton wool").
        So the 5.5 against 8 of the rounds was the label's. Ours' faults so judged: same-size soft
        puffs with the sun behind; against the light a pale flat body under even rims; shade
        without relief; bubble wrap on broad shoulders; and the sunset's gradient with height
        missing (gold tops over mauve lower parts, photographs 19, 20, 7: for step 4).
      - **The rounds' bests** (round 1's start, the winners of rounds 1, 3, 5, 6 and 7, eight sheets):
        **round 7's 6 real and 7 beautiful, round 6's 5.5 and 6.5, round 5's 5 and 6**, then round 1's
        winner 3.5 and 4.5, round 3's 3 and 4, the start 2.5 and 3.5 (the order about 60% sure; the
        first three above the last three 90%). The two families part by the massing: the shelf's
        "broad, joined heap" against "separate narrow columns with open gaps"; the shelf was the
        largest step. Within them the rounds' order holds (7 > 6 > 5), except round 3's domes
        without the shelf below round 1's noise. Round 7's faults: billows too round and alike on
        broad shoulders (grapes); the shaded and lower body milky fog without relief, against the
        light pale where the photographs' are dark; shadow between turrets a see-through veil;
        small satellites as stacked columns; long straight lines (a slab shelf, a box, walls,
        organ-pipe grooves); every edge equally crisp; with the sun behind the form goes flat.
  - **Step 4, the light** (2026-12-01; the author: do step 4, its description guidance only).
    - **4a, the exposure.** Round 7's best (seeds 5 and 6: beside, behind, three-quarters against,
      30 km) and Disney's cloud (the same four), developed again at 8, 10 and 12 beside the
      meter's 14 to 18.5, nothing traced again (`prototype/out/s4a-exposure/`). One opus reviewer,
      its checks written from the twenty photographs first, each view's four under shuffled
      letters (the key kept out of its folder), whole frames at the piece's size, no list of
      faults. **The darker developments win: ours 5.7 real and 6.0 beautiful at 10, 5.6 and 5.9
      at 8, 5.4 and 5.6 at 12, 4.9 and 5.4 metered** (Disney's 5.4, 5.1, 5.1, 4.4 real); picked
      6 times at 8, 3 at 10, twice at 12, once the meter's. The reviewer's rule, in its words
      "exposed for the sunlit cloud: its brightest face just reaches white". In numbers, away from
      the light the picked exposure times the frame's 98th percentile of luminance comes to 0.9
      to 1.1 in 8 of 9 frames: a meter for the highlights. With the sun beside, the meter's 15.6
      or 12 won (8 went muddy: brown-grey shade under a navy sky); with the sun behind, 8 where the
      meter held 14; three-quarters against, 8 to 10 where the meter had lifted to 17 to 18.5 (only
      darker does the body sit under the sky by the sun, as in photographs 15 and 18). So the
      meter is wrong both ways: it never darkens a frame of bright sunlit faces, and it lifts a
      frame against the light. **But the exposure is not most of it.** At its best exposure what
      the reviewer still finds, in order: one even peach from top to base with almost no cool
      shade in the creases and lower body (front light: "glowing lamps"; photographs 19 and 20:
      orange only on the upper turrets, the rest mauve-grey); against the light a body too bright
      and flat under an even outline; then the flat sea ("sand", "gravel", in 10 of 12 views);
      then the shapes (popcorn, an egg, a haystack, a block); the tracer's grain. In the engine
      (`screenshots/compare/s4a-exp14_vs_s4a-exp10/`, `?exp=10` against 14, the meter as it is)
      the faces turn a richer gold, the sky a deeper blue, the shade a darker slate (never navy),
      and toward the sun the frames turn moodier: a choice of taste, the author's.
    - **4b, the world's sea in the tracer** (`engine/export-sea.mjs`, `render.mjs --sea`,
      `page/shaders/chunks/sea-world.wgsl`). The world's sea round a place (`cloudTopAt`: its level
      and the heaps on it, no towers) as heights, 2048 x 2048 texels of 64 m (131 km), lifted so
      that its level at the place lies at 2100 m, melting into its median over its last 8 km; the
      generated cloud's skin of domes on it at render time; the density by depth under it, the
      deck's extinction; open air crossed by a pyramid of the highest top over blocks. The place:
      a tower's (37.7, 17.8 km in seed 7, its sea typical: heaps a median 860 m over the level).
      **The piece's sea is no deck**: over 131 km half its top lies 1.1 km over its level, a
      twentieth 3.4 km; along round 7's lines of sight the heaps rise 0.9 to 1.7 km over the level, so
      the cameras rose from 2600 m to just over them (3400 to 4200 m), the flat deck traced again
      from there for the pair. It costs: 4 times the deck's time without the skin, 8 with
      (half size, 256 samples: 13 to 21 minutes a view; draws of 10,000 pixels, else the GPU's
      watchdog). **Seed 5 beside, behind and three-quarters against**, flat against world at
      exposure 10 (`tools/like.mjs` on two frames: only where both met the cloud):
      the cloud over 4.5 km within 2 to 4% in all three, its shade too; from 3 to 4.5 km 2 to 7%
      darker in the world's sea; its foot (1.5 to 3 km) two to two and a half times darker, the
      heaps shading it from below; against the light the body unchanged within 3% at every height
      and percentile, the rims the same. The sea itself 1.3 to 2.3 times darker and its shaded
      part bluer: at 7 degrees the heaps lie mostly in each other's shade, pinkish grey where the
      deck was all lit. And the heaps hide the cloud's lower third from a camera just over them,
      as in the piece. **So the flat deck is not what makes the shade milky or the backlit body
      pale**: what the reviewers find there is the light's or the shape's (4c); the deck only
      overlit the foot and itself. Disney's cloud three-quarters against the same: its body within
      2%, while the glaring plain in front of it (the reviewer's "flat, glaring sea") turns into a
      sea of backlit heaps with silver rims, 1.5 to 7 times darker: for the look of a frame the
      world's sea matters a great deal, for the cloud's light very little. Seed 6 against and the
      far view were dropped once these agreed (`prototype/out/s4b-sea.png`).
    - **4c, the engine's light held to the tracer, like for like** (`engine/capture.mjs`: a view of
      the built piece, its frame of linear light before the post, its exposure and camera;
      `export-tower.mjs` and `export-sea.mjs` the tower in view and the sea round it, moved alike;
      `render.mjs --views engine --camera`; `tools/like.mjs`: both developed at the piece's
      exposure, compared over the tracer's classes as distributions, and with `--sky` (the view
      again with `?dbg=7`, the clouds lit by the sky alone) parted into the sun's light and the
      sky's after the air, the tracer's parts rebuilding its frame within 0.1%). The same tower,
      sea, sun, sky, air, post and camera; what differs is the skin (the bench's domes, the
      engine's billows), the other towers (the engine's alone) and the light. `giant` (the 12.4 km
      tower from 22 km, the sun beside) and `tower` (the 11 km one from 10 km, the sun behind and
      aside), half size, 256 samples (`prototype/out/s4c-light.png`). **The engine's tower sends
      half the light the reference does**: its luminance 0.44 to 0.66 of the reference's at every
      percentile and every height; the sun's part 0.22 to 0.33 in its shade (the 10th percentile)
      and 0.53 to 0.60 on its lit faces (the 90th), the sky's part 0.55 to 0.76. Not a
      neighbour's shadow (the ratio holds at every height and over the whole tower). On the simple
      shapes of `tools/light/reference.js` the trace's lit faces are 0.83 to 0.87 of the Monte
      Carlo: what a whole tower adds is the light that enters its sunlit faces, wanders through its
      body and leaves anywhere, which a local light can't give (the shade's sun part a quarter to a
      third of the reference's: README's "the light scattered many times baked once along the sun's
      way"). The meter then lifts the dim frame (17.2 and 17.5 where the tracer meters 14), sky and
      all: the sunlit faces stand at 2.0 to 3.7 times the sky's median in the engine, 4.7 to 6.8 in
      the reference. The engine's shade is bluer (b/g 1.26 to 1.28 against 0.95 to 1.01), its lit
      faces a little less orange. **A trial** (reverted, `screenshots/compare/s4a-exp14_vs_s4c-gain/`):
      the cloud's sun light times 1.8 and sky light times 1.4 in `trace.wgsl` (both `Lc`): lit faces
      0.95 to 1.07 of the reference, shade 0.71 to 0.86 and still cooler; the meter stays at 14, so
      the sky stays deep and the towers stand out luminous against it (`giant`, `away`, `tower`);
      toward the sun the clouds turn brighter and creamier, the shade lighter. A change of the
      piece's look as plain as the exposure's, the author's to take; the right way is likely not a
      gain but the missing light itself, the many-times scattered light baked along the sun's way
      (the sun map's), with the reference to hold it to. `far` (58 km against the sun) is
      confounded: in the engine other towers stand in front and round the tower, and their shadows
      lie on its sea; the reference's backlit sea glows gold where the engine's is blue-grey with
      bright rims. Not done: `tools/light/model.js` held to these frames (the engine itself was
      compared instead), and the sun lower than 7 degrees in the tracer: what the photographs'
      gold tops over mauve bases need (photographs 19 and 20; the reviewers' "one even peach from
      top to base" is what the physics gives at 7 degrees: the reference's shade is lit warm through
      the tower), the hour, not the light.
    - **The tracer's own scale checked** (`prototype/tools/mc-check.mjs`): the piece-light tracer
      with a white unit sun, no sky, air or sea, a ball of the engine's medium, against the light's
      Monte Carlo (`screenshots/light/reference.json`): within 1 to 2% (tower-lit 0.99 and 1.00,
      billow-lit 1.01 and 1.02). The towers traced again in the engine's own medium (σ 0.07, half
      the density at the surface, all of it 40 m in, g 0.85; `out/s4c-em-*`) give the same within
      3%, and the engine's sun visibility (`?dbg=2`) shows `giant`'s tower in the sun, no far
      tower's shadow on it. So the halving is the engine's: binned by its own sun visibility, its
      fully sunlit faces get 0.5 to 0.6 of the reference (after the air), half lit 0.4, its shade
      0.2, where on the analytic face (`reference.js`) it gets 0.83 and on a lone ball 1.2: what a
      whole tower adds over a simple shape it doesn't give.
    - **The author's ruling** (2026-12-01): the decisions of step 4 are the session's, what it
      recommends most; the sun stays at 7 degrees. Taken: (1) the light: a whole cloud's light
      scaled where the trace sums it (`CLOUD_SUN_GAIN` 1.8, `CLOUD_SKY_GAIN` 1.4 in
      `chunks/cloud.wgsl`, in the trace, the mist and the probe), not in the formulas
      (`tools/light/model.js` and its tests still hold them to the simple shapes, where the piece's
      light is now 1.5 to 2.2 times the Monte Carlo): the like-for-like towers' lit faces 0.95 to
      1.10 of the reference, their shade 0.7 to 0.86 and cooler, the vision's luminous cool blue
      kept below the reference's warm, milky shade (which the reviews of step 4a marked down). The
      proper fix, the light a tower's body carries, baked along the sun's way, was not taken now:
      it would lift and warm the shade, toward what the reviewers disliked. (2) the exposure: the
      meter lowers a frame as well as lifting it (`exposure.wgsl`: HREF -3.1, up 0.7 of the way as
      before, down 0.8 of it, to 0.6 of the base at most), fitted on the engine after (1) to the
      picks of step 4a's review: the bright views from 14 to 8 to 10 (`start` 8.2, `away` 9.6,
      `giant` 9.8, `far` 10.4, `gap`, `close` and `exit` 8.4), dull ones and fog lifted a little less than before
      (`side` 26 to 21, `inside` 48 to 38, `under` 56 to 47), their light 1.4 to 1.8 times what it
      was. The bench's copy of the post follows (`lib/piece-post.mjs`; `tools/post.mjs` 0.04 to
      0.05 levels from the piece). Against the light at 60 degrees the reading still can't tell a
      dark body under a bright sky from a dull frame: such frames keep about the base.
      **Reviewed blind** (one opus reviewer, 14 views before and after under shuffled letters, the
      changed one first in half of them, its checks written from the photographs first): the change
      picked in 11, two ties (`inside`, `side`), one loss; real 5.4 against 5.0, beautiful 6.0
      against 5.6. Toward the sun a defined sun disc and slate-blue clouds against a gold sky where
      the old was washed in glare; with the sun behind, a deeper sky and shade the tops stand out
      from. The loss, `close` (a tower's shadow filling the frame), sat at the meter's floor then
      (half the base): olive creases and a shade near navy; the floor raised to 0.6, its shade
      (51,56,81) to (59,65,93). It costs the GPU nothing (two multiplies where the light is summed).
      The measurements: the dark share and the texture's contrast up in most views, as meant; the
      grain (the flight against other jitter) about doubled where edges are lit against the light
      (`high2` 1.5 to 3.1%, `far` 1.3 to 2.9%): the same places as before, with more contrast; no
      limit crossed; still to see in motion. What still gives the frames away, by the reviewer: the
      shapes (dough, pillows, popcorn, rock-like blocks up close), no brilliant highlights (sunlit
      faces top out at cream), shade drifting to taupe, ochre or olive in places and to navy in deep
      shade, the inside of a cloud an even card, and the bird in shade slate grey or a pale ghost.
  - **Where the bench stood before that**: `src/bench` (its test still passes after each addition to the
    bake and the trace); the anchor is round 2's towers (plumes apart, no scraps) with its
    four passes. The best whole cloud is review 47's K (stacked billows with turrets from
    shoulders, packed domes at draw time keeping two sizes on flanks). Next, by review
    47's list: sky between turrets; fewer, larger billows, as wide as their turret; the
    fine crumb kept to sunlit crowns; turrets that swell as they rise; then what no
    review has seen yet: old cloud frayed (rounds 10 to 12), and the engine's side (the
    domes as a tile of heights and slopes read once a size at the nearest surface point,
    the bake's age weighting them: not built, not costed).
- **Reviews** (the author, 2026-11-27): on the opus model, one reviewer a round ("they mostly
  agree"). And 2026-11-28: every image of a set is looked at in full before a reviewer gets it;
  the question is shape, never whether a render passes as a photograph (above).
- **Next** (the author's session ran out here): the author agrees "the prototype builds a tower
  better". Two threads: ragged from round 12, one change a round; and the session's
  recommendation, not yet answered: bring the prototype's tower (plumes apart in one foot,
  turrets from shoulders, the three passes of lobes moved along the normal) into the engine's
  own bake and keep the engine's renderer and light, which every like-for-like reviewer rated
  above the prototype's medium.
- **Cells**: the same tower baked at 96 and at 128 m (the engine's near level) looks nearly the
  same from 21 km as at 48 m; at 256 m it is doughy from 11 km and holds its lobes from 21.

**Open, before the engine**: how the far levels hold it (512 m and 2 km cells do not: a volume
of its own for each tower, by distance, or finer far cells); what the bake's passes cost (each
reads the pass before with its neighbours); that the CPU's bubbles are no longer where the
cloud's surface is (by up to a kilometre: the probe is the GPU's, the flight's floor the sea's);
integrated graphics (phones best effort); motion. And the sea, which the prototype leaves a plain floor.

Legs 18 and 19 (the light on the clouds, inside and under) wait for it: both are the medium's.

The legs are from a review of 2026-11-25 (every view at 960×540 with its flight strip and held-still frames,
ranked before this file was read, and a second reviewer who saw only the images) and the author's
answers to it. Its verdict: **no view passes as a photograph.** Four or five toward the sun pass as
paintings (`sun`, `gap`, `backlit`, `climb`); away from the sun, up close or inside, the piece
reads as popcorn, rock, navy fog or a blank card. What holds: the image is steady, and the world's
map is natural (clusters, open stretches). Not judged: motion past 1.75 s, steering, frame rates.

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

- `sunScatter`'s fit to the reference at the sun's new height (leg 13 found it as near as at 5°,
  but the glare off tops toward the sun 0.77–0.85× the cloud's, from 0.83–0.95×).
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

From 2026-11-20 to 24 the piece went through a review against the state of the art (Guerrilla's
Nubis³, Hillaire 2016 and 2020, Wrenninge's octaves) and twelve legs of work from it. The review
found the architecture right: a CPU world, distance-field clipmaps and procedural detail are
Nubis³'s design, generated rather than authored. Don't rebuild it. What it found wrong: the light's
inputs, a skin a trace pixel wide, balls on lattices, and ten defects. The commits and `screenshots/`
captures the legs cited are no longer in the repository, so only their outcomes are kept here, by
leg and step as the decisions and known issues cite them. Numbers are 960×540 on the NVIDIA laptop;
a cost is the trace's GPU time by `node tools/cost.js` (A B B A A B, 200 frames), compiled with FXC
until leg 10, step 5 and with DXC since (the two compare with nothing of each other's).

**Before the review** (2026-11): the billows sized to their bubble (the trace +2–12%, the world's
bakes +25–35%: 4 slices a pass instead of 8; +52 MB, the billow volumes), taller fine domes (the
trace +5–12%; the dive levels off ~40 m higher, at 91–93 m/s), the 2026-11 look (the trace −9 to
−13% in near views, +9 to +19% over wide lit areas).

**Leg 1** (2026-11-20): the light march at the view sample's own lod (small: not what makes the
"pile of even balls"); the detail volume looked up turned in 3D (`DETAIL_ROT`), so its tile's
copies cut every surface obliquely (a warp only moves copies around); the shadow volume's sun rays
rise with the planet's curvature (much of the near sea out of shadow); one sea bounce for the bird
(`ambSea`, the clouds' value, 2.6× less: in shade a faint blue sliver).

**Leg 2** (2026-11-20): the light's reference, `tools/light/`: a Monte Carlo of the medium beside the
trace's light (model.js). It found flat tops at 5° 4–9× too bright, faces to the sun 0.73×, no light
in the shade. The light march and `sunScatter` rebuilt and fitted to it (37 views of 13 shapes within
~1.6× rms): each step's length from its slope, the octaves keeping their forward lobe, single
scattering 0.95 HG(0.85) + 0.05 HG(−0.3), diffusion D μ^1.4 / (1 + 0.11 τμ), every choice a smooth
weight, the light as at a 1 m skin whatever the outline's ramp. The aerosols' absorption ×2.2, the
atmosphere's constants once, in constants.js. AMB_K 1.4 → 1. The look: crisper, sculpted towers,
more relief, heap tops from above lavender, not orange; the shade at 45% of the lit side, a
tower's shadow on the sea lavender, not navy. The trace −2 to −4%.

**Leg 3** (2026-11-20): all of a sample's light at the skin's light point (the raw light nearly
independent of the trace's resolution); the approach's floor near a surface (a stride can't hop a
crest deeper than about an outline: shimmer at rest halved); every octave fading by the pixel's
footprint, capped at a 270-row trace's pixel (`pixC`): the far grape texture softens past ~40 km.
The trace +12–15%.

**Leg 4** (2026-11-21): `tools/world/levels.js`; the coarsest level (L2) grown from the same inputs
as the others (no pieces under 600 m, every dome widened and lowered to its cell, its volume kept):
it had held a third less cloud than L1 and the small cells' towers at under half their height; now
−4 to −5%, those towers at 0.7–0.9. The worker grows the start's cells while the shaders compile.
The dither at 40–55 km fainter. The trace up to +4% where rays graze the far sea.

**Leg 5** (2026-11-21): the medium in constants.js, shared by the shaders and the reference: half
the density at the surface, all of it 40 m in; every depth the light takes is one of full density
(`profileDepth`), so faces look as in a uniform medium and the skin's mapping is exact for any
ramp; the Monte Carlo through the profile (delta tracking). The near sea's rims toward the sun
broader and brighter, folds lighter. The trace −5 to +2%.

**Leg 6** (2026-11-21): an overshooting head spreads as far as the air that stopped it is stable
(towers' tops flatter than 0.45 15 → 8%); a head evaporates at least as far as the middle of its
column (tops over 4× their column's section 15 → 1); a tower's wake lumps blend into one widening
trunk, crowns into their heads (fewer clusters of small balls). Flights within 1.4 m.

**Leg 7** (2026-11-22): the sun map (render/sunmap.js): texels along the sun's rays (64 m across,
32 m in height, 320 m along) over 16 × 20 km around the camera, each the light the clouds past its
own let through. The light march keeps its first three steps (~90 m); the map gives the other
clouds from there on; past its window, the march and the shadow volume. Cast shadows sharp and where
they belong, long shadows across the sea, the billows 1.4–40 km toward the sun shading the near sea.
The clouds hold still (the author: nothing has to drift, for now), so the map bakes once where it
lies and again as its window moves (~2 km of flight, over 128 frames). 14 MB; 0.11–0.15 ms a frame
while it bakes; the trace −4 to +6%.

**Leg 8** (2026-11-22): the shade. The reference's shade (`reference.js --shade`: in colour under
the page's own sky, which sky.js reads out of the built page; another cloud's shadow, a sunlit wall,
folds, the sea below lit or in shadow) found the trace's shaded sea tops at 0.35–0.63 of a real
cloud's, and bluer. The lit map (litmap.wgsl: how much sunlight reaches the sea's layer) lights
bellies, lower sides and the bird from below (chunks/sealit.wgsl) and, where heaps close the sky,
faces turned from the sun; the sky light goes by how open the sky is over the large shapes at 250
and 750 m (in place of `up`) and by the view's angle to that. The shaded near sea lighter, with
form, its brown blotches gone. The author: the shade's tints stay; `under` (navy: the anvil's
shadow) and the bird in shade stay, physically right. The trace ~+5% (+2 to +11%).

**Leg 9** (2026-11-22 – 23): in cloud, and the grain.
1. The exposure from the frame (shaders/exposure.wgsl): the log-mean luminance and the share of the
   frame that is the camera's own fog. Outside cloud 14 as before, deep in a tower 3.3× (its square
   root keeps a cloud in shadow darker than a sunlit one). `inCloud` drives only the camera's
   shake and the mist puffs.
2. The camera's own cloud frays in its first 40 m (`fray`), in place of a bubble of thin density
   that cut ~2.8 optical depths at once as the camera crossed a surface.
3. The grain measured (tools/measure.js: a render against itself with other jitter, `?jit`). The
   camera's own cloud is marched first, in a loop of its own without jitter (0.12 optical depths a
   step, `exitCut` at its end), then the main loop from there.
4. Deep inside a tower: as before (in motion, for the author's eyes).
5. `skim` posed just over the billows, into the sun.
6. Grain in flight (the author: "still pretty grainy"), measured over the motion strip since; the
   view `turn`. The TAAU clamps and blends by the parallax of the camera's movement, not the image's
   motion (rotations reproject exactly), reprojects by the nearest depth of the 3×3, starts a pixel
   new to the frame from the neighbourhood's mean, averages its first 8 frames plainly. Grain in
   flight down to a third, shimmer at rest down everywhere.
7. Flying into a cloud's edge: the own loop goes on until 12 m clear of cloud, near the surface lit
   as the main loop lights a cloud from outside; the main loop starts from there. The view `entry`.
8. Flying out of an edge (moments the author caught with P, which copies a pose as a view since): a
   pale rim along far outlines for a second, stale fog in the history. The TAAU keeps how much of
   the camera's fog it holds (an r8 target) and gives way to the neighbourhood's mean where that
   disagrees with the 3×3 now. The lattice in the camera's fog: its steps 0.4 of the erosion's ramp
   where a ray crosses the surface, 0.8 along it. The trace in cloud +3 to +19%, outside the same.

**Leg 10** (2026-11-23): distance.
1. The far blobs were the shadow volume's 768 m texels past the sun map's window: the map has a coarse
   level around the fine one (256 × 128 × 1280 m texels over 65 × 82 km, 3.7 MB, baked from L1 and
   L2). Each of the map's rays first steps out of its own cloud. The first frame's bake ~45 ms more.
   The trace binds 16 sampled textures since, core WebGPU's limit a stage.
2. The handover from L0 to L1 moved to 10–13 km (from 7–10). What changes there is the surface (L1's
   rounder, larger domes), not the light; a near tower in the band is L0's now.
3. Silver linings (thin cloud over far towers' outlines seen against the sun): dropped by the
   author, not worth their cost (known issues).
4. The haze toward the sun: a row of `?haze` values changes little (most of it is the atmosphere's
   aerosols); the author saw no difference: kept.
5. The tools compile the shaders with DXC, as visitors' Chrome on Windows does (Playwright's full
   Chromium, `use_dxc` asked for by name; elsewhere the headless shell). Under FXC the trace's main
   loop sat at a cliff of registers (one number more carried through it: +12%). Under DXC the trace
   −6 to −8%, a page compiles ~5 s sooner, verify ~10 → ~7 min.

**Leg 11** (2026-11-24): tower shapes.
1. stats.js counts mushrooms (a tower's widest section in its upper third against its narrowest in
   its middle third) and knobs (a bubble perched on ones 2.5× its size). `giant` and `close` posed
   to fill the frame with their towers.
2. Popcorn far away: on a tower, a bubble with billows big enough for the lobes boils in turrets the
   lobes' size; smaller bubbles keep their 640 m ones. The trace +1 to +3%.
3. Mushrooms and knobs by their causes: a crown small beside the bubble it would burst from, or the
   pulse's head, stays in it; a column's lumps about as wide as what rose through it. Mushroom ratio
   p50 1.38 → 1.21, knobs 975 → 467, the bubbles −9%, overhangs within 100 km 28 → 21 (`under`
   searches the 48 nearest towers).
4. Other seeds' starts: dropped (the author: "doesn't matter").

**Leg 12** (2026-11-24): reach.
1. The author's `?bench`: Firefox on a desktop, 60 fps at its 2.3 Mpx cap (its WGSL compiler takes
   the shaders); a mid-range Mali phone, whose passes' times summed said 3.5× its frames (a
   tile-based GPU overlaps its passes). Now (render/gputrust.js) a frame's GPU time is its span from
   its first pass to its last, held to the mean time between frames; frame times are judged by
   their 75th percentile; the canvas never shrinks while frames come on time, and the clouds stay at
   their floor when it does (render/resolution.js). The phone: 57–59 fps once settled, at 0.56–0.8
   Mpx with the clouds at their floor, 4 hitches in the first seconds. Its start stays 1.15 Mpx: a
   smaller one would hold stronger phones back for good (the canvas never grows again).
2. The world's bakes' estimate (`bakeCost`) is scaled by what they take on the device
   (render/bakescale.js; 0.64–0.75× the old constants on the NVIDIA laptop).
3. What the modules make as they load sits in an out-of-memory error scope of its own: running out,
   the page says so (it needs ~141 MB to start).
4. The `top-speed` check: 100 s level at 185 m/s; each patch of domes came 32 s before the edge. CI's
   verify step may take 60 minutes; the branch preview's deploy tries once more a minute on.
5. Values JS and WGSL both used come from constants.js (the sun colour table's heights, the cirrus'
   and high layers' heights and tiles), struct Probe's offsets from its declaration (`PROBE_AT`).
   `tools/linux.js` gives CI's SwiftShader captures (the container's build 0.7 kB larger than
   Windows' own: not looked into, the captures agree).

**After the legs** (2026-11-24), each from a moment the author caught with P:
- **A line across a far tower**: a high layer seen edge-on, less hazed than the tower behind it.
  The layers are in the clouds' air now (airT, the haze in chunks/atmo.wgsl), and pass from in front
  of a cloud to behind it over a tenth of the distance. The TAAU +10–14% (~0.015 ms).
- **The grain at near clouds' edges** was the trace's, not the history's (`?raw`). A stretch's optical
  depth comes from the eroded depth at its two ends (`rampMean`); no light march is reused (each
  sample lit by its own until `LIT_T`, the sky's taps until `SKY_T`); no jitter is left in the march
  but the levels' dither. Grain past near clouds 1.44 → 0.54% (`past`), 2.33 → 1.18% (`gap`),
  `tower` 0.49 → 0.19%; nearer a fine reference. The trace +5 to +9% (`past` +18%).
- **Blue spots on a flank in shade** (`belly`): where the frayed edge left a ray's first sample
  without density, the loop's starting sky (an open top's) was never replaced. A cloud's first lit
  sample always takes the sky's taps now; the same spots, fainter, left every view's shade.
- **A sunlit box on a cloud in shadow** (`backlit`): the sun map's soft shadow fades with the optical
  depth far slower than the light it interpolated, so its edge followed the texels' outline. A texel
  holds the light and its cube root (rg8unorm), the soft shadow read from the root. Nearer a fine
  march everywhere (1.20 → 1.00 levels). The trace 0 to +1%.
- **The held climb** (the author: "once you are down, you can't fly up again"): rising air takes
  over the bird's weight as it slows to `vClimb` (flight.js): held up, it climbs on at 51 m/s and
  26°, 22 m/s up (it had slowed to 43.6 m/s and 3.5 m/s up); half the stick, half the angle. In a
  climb the camera sits and looks on a slope 0.8 of the flight's (`CLIMB_SLOPE`; it was 0.55, and
  the bird sank out of the frame's bottom): the bird whole in the frame (the view `climb`). Looking
  up by half the climb's angle instead took the look up out of `close` and `under`.
- **Fewer views**, 21 → 17 (each costs verify ~13 s here, ~40 s on CI). Retired, with poses to add
  back as views when needed: `geometry` (the `side` preset with `dbg: '1'`; `--query "dbg=1"` shows
  any view's normals), `line` (`-475,1883.7,-246.7,-2.219,0.0079,-0.1648,60`), `edge` (in a billow's
  edge looking out: `0,1400,0,-1.0,-0.03,0`), `exitsun` (out of a top toward the sun:
  `-236.2,1494.8,-4685.5,0.3133,0.2089,-0.049,67.9`). Two moments past near clouds, never views:
  `1553.3,1748.7,-2599.8,-5.4842,0.0578,0.8101,51` (banking), `744.6,1725.5,-810.5,0.9041,-0.0941,0.0389,81.5`.

**Before leg 13** (2026-11-25): the edge's trial measured on a scratch branch, not kept. Its look
holds at the clouds' floor and at 1920×1080, and the grain past near clouds falls; the trace
+30–77%, three quarters of it the fine steps through the edge, +11–33% at steps twice as coarse.
Leg 16 has the numbers and its budget.

**Leg 13** (2026-11-25): the photographer.
1. Instruments (tools/measure.js): each still's tone (the share under luma 96 and over 200, the
   colour of its darkest third and its brightest tenth), each crop's texture (contrast octave by
   octave), each strip's motion (the share of pixels that change frame to frame). No limits yet:
   they come from rows the author approves.
2. The sun 7° up (`?sun`), its light's colour as through the air toward a sun 5° up
   (SUN_LIGHT_MU: an evening's haze the atmosphere's one layer of aerosols lacks; the sky keeps
   the true height). Rows at 5–8° (exposure 14): each degree puts more of the sea in the sun
   (`side`, `down`: navy to sunlit gold), at 8° the view into the sun whitens. The light's
   reference holds at 7° (faces, slopes, walls, balls within 2% of 5°'s ratios), not refitted.
   `backlit`'s lobe stays in shadow; the tower preset finds the same tower.
3. The meter (shaders/exposure.wgsl), in cloud and out: the brightest tenth of a level of the
   bloom chain ~60 texels across lifted 0.7 of the way to a reference, never darkened, at most 4×,
   adapted at 1.5/s up and 3/s down. Fit to rows at exposures 14, 20, 28, 40: a frame with lit faces
   or toward the sun keeps 14 (`tower`, `close`, `sun`, `gap`, `backlit`, `start`), `away` ×1.2,
   `side` ×1.4, `down` ×1.75, `belly` ×2.2, `under` and `inside` ×3.5–3.7. The fog's own gain
   (by how much of the frame the camera's fog was) is gone.
4. Dodging: not needed after the meter and the veil.
5. The film: the lens's veiling glare (`?veil`, 0.05 of the frame's mean light over all of it,
   each block's light taken to 1: the sun's disk as bright sky): the shade under lit faces from
   navy to lavender-grey (`close`'s darkest third (42,47,64) → (57,57,71)), the views toward the
   sun barely changed.
Under luma 96: `side` 80 → 13%, `down` 73 → 0.5%, `belly` 86 → 0%, `under` 100 → 0.1%, `start`
34 → 13%, `close` 67 → 55%. The trace −0 to +1% (the sun's height), post +4–6% (~0.008 ms a frame:
the meter's histogram).

**Leg 14** (2026-11-26): within reach.
1. The spawn draw (world/cells.js) moves the weather against the sea: the restless air (REST_O) and,
   new, the cells' grids with it (SITE_O), so that one of its strong cells (P 3000–4500), nearest the
   weather's origin first, stands as the first tower. A try holds if the tower, grown, is living and
   over 8.5 km, the nearest it comes at the bird's height 9–12.5 km ahead (2.5–3 minutes at cruise),
   its outline's left edge 17–34° right of the sun (in frame on a phone upright), the air toward the
   sun calm, and strong cells near and far in each quarter but the sun's. Every seed 1–20 holds;
   seed 7's: a 10.9 km tower 10.5 km ahead (P 3614), strong cells in 4 of the 6 quarters and ranges.
   It runs once, in the world's worker (the page ran the old draw too, on its main thread, before
   the worker started); the page takes the worker's weather. `?weather` pins a world: the views by
   pose made before keep theirs, their captures identical. START_Y follows the drawn sea (it had
   read the unmoved one; the old world is the same either way). Four starts (5.6, 9.8, 14.9 and
   10.5 km, the last kept) went to the author.
2. The first frames: the canvas fades in from the 10th frame, once the history has averaged the
   levels' dither (it showed as a checkerboard on far thin cloud at frames 3–5).
3. The start by the screen: its heading puts the sun three quarters of the way to the frame's left
   edge (flight/camera.js, `startYaw`): 26° on 16:9 as before, 23° at 3:4, 15° on a phone upright,
   where the sun was out of frame. Views of other shapes (tools/views.js `aspect`, as many pixels
   as the capture): `start-tablet`, `start-phone`.
4. The way up: a living tower's air rises (world/queries.js, `liftAt`): 30 m/s in the strongest, by
   its size and in its prime, within 1.2 km of its bubbles and through them, fading over its head;
   the worker sends the bubbles with the patch of domes. The `reach` flight (tools/flights.js): on
   from the start it is felt after 165 s, 10.7 km out; circling in it, the bird climbs from 2.3 to
   9.9 km in 3 minutes, the head at 10.9 km. The views by preset found again by their briefs
   (known issues).
The near sea under the start is heaped now (restless air around the first tower): the start's
motion strip 4.7 → 11.1% of its pixels, under luma 96 13.4 → 3.4%, `start-phone` 0%. The flight
logs differ from the first frame: the start's sea lies 415 m higher. No shader changed, but more
cloud is in view: the trace at `start` +14% (6.3 → 7.1 ms a frame at 960×540), `away` +5%, the sun
map's first bakes +20–60%. The phone's `?bench` from the start is the author's to run.

**Leg 15** (2026-11-26): the camera and the bird.
1. The camera (flight/camera.js) sits 20° over the bird's back (18° before) and 6° to its left,
   looking at it, 4.3 m off at cruise, breathing more with the flight: 6.2 m at top speed, 3.7 m
   slowing hard (4.1–5.4 m). It frames the bird in the middle, 80% down the frame whatever the
   screen's shape (on 16:9 it was 78%, on a phone 63%): on a phone or a tablet upright it looks 6°
   up, the first tower's head and the sky where half the frame was near sea; on 16:9 5.5° down (4°).
   Where a pull-up or a banked wing would take the bird's lowest tip past 96% down, the look comes
   down (pulling up, the bird had left the frame's bottom edge, 108% down on 16:9). `tests/camera.test.js`: the bird low on three shapes, whole
   through a held climb, a held dive and turns at full bank.
2. The paper (render/bird.js, shaders/bird-fs.wgsl): each wing folded along its middle (a mountain
   fold, facets 14–20° off the wing): toward the low sun the fore facet catches the light and the aft
   one falls in shade, with the sun behind the other way round. The sky's light by the way a facet
   faces (an ambient cube of bAmb's three faces and the sea's light from below), at a cloud's
   strength (1.5× before: from above, in shade, the paper was as pale as the cloud behind it). In
   cloud the mist lights it by its facing, 0.4–1.2 of its radiance (evenly before), and 0.4 of the
   mist between it and the camera is left.
The bird's crops at three shapes: `start`, `start-tablet` (new), `start-phone`. The flight logs
identical but `reach`'s, from 144 s on, by up to 0.1 m in height (0.00 m/s, 0.0° of bank): most
likely rounding, the probe's floor read from volumes streamed around the camera (the bird's own
position for the probe, tried, left it the same). The trace −1 to +2% (what the framing puts in
view: within its spread), the bird's pass unchanged (0.03 ms a frame).

**Leg 16** (2026-11-26): mist, not clay (the edge). The edge's fray (chunks/cloud.wgsl: `fray`,
`edgeReach`) is every near cloud's medium: holes in a cloud's outer metres, the wisps between them
as much denser as keeps the medium's mean (so past FRAY_NEAR, 1.2–2.5 km, an edge is as before, and
as the light's reference has it); its reach 6 m on a growing head to 100 m on an old flank, by the
billows' liveliness and a slow field, so one flank is crisp and the next ragged. The trace's two
loops (the camera's own loop had frayed a cloud only until the ray first came out), the light
march's first two steps, the probe and the mist puffs read the one function; through an edge's
frayed part the main loop steps 4 m + 0.008 t at most. `past`, a flat card, is mist with a torn
outline and soft masses on its face (its straight vertical edge 1 s on softer, still straight), its
grain halved (0.334 → 0.172%); `gap`'s near veil uneven, the heaps by the bird frayed (0.646 →
0.589%); `close` without its plaster and cracks (0.14 → 0.108%); `entry`'s near top wisps; `exit`'s
camera sits in a wisp, its fog a little denser and warmer (the darkest third (154,132,134) →
(179,145,136)). Far views as they were (`tower`, `giant`, `belly`: under 1% of pixels past 2
levels); shade near the camera still smooth (`skim`). Shimmer as before. At the clouds' floor
(`--scale 0.22`) the same look, the grain `past` 0.504 → 0.34%, `gap`'s edge 2.71 → 2.95%; at
1920×1080 `past`'s hairy fringe a soft torn outline. The trace +9% (`past`, `start`), +20% (`gap`),
+14–16% (`skim`, `close`), +8% (`tower`). The flight logs identical but `reach`'s, from 172 s, by
up to 6.7 m (the probe reads the fray near the tower's cloud). Tried and dropped (decisions): holes
alone, the sky's light reading the fray, the start lower (the floor stopped a dive from it). The
phone's `?bench` (known issues): 57–60 fps settled, as at leg 12, the level leg from the start 45.

**Leg 17** (2026-11-26): sizes as in nature (the shapes). Judged in three rounds by reviewers who
saw only the images, blind to which variant was the old picture: the first ranked the old picture
over every variant of its round (decisions); the second and third ranked this one first, the old
picture last. On a tower (chunks/cloud.wgsl, `tb`):
1. The great turrets (the lobes' lattice lifted twice) carry the 640 m turrets on their caps, by
   how far the two raised the surface there: the size the leg found missing between them and the
   320 m domes. Each great turret had been a smooth, hard-rimmed shell, stacked like flagstones on
   `climb`'s face.
2. Each octave's clip lies under a ceiling the next finer domes billow (`ceilOver`, ±20% of its
   shell): a sphere the shell cuts tops out in domes, not in a plateau. Not on the sea, where it
   moved the heaps under the views' moments (`exit`'s camera came out of its wisp).
3. A tower is where the large shapes lie well above the sea's top and nearer than it (`tb`; by the
   height over the sea alone, the air over it counted, where the trace's approach reads the
   octaves: the turrets on the caps cost 9–16% in every view). A tower's low pieces among the sea's
   heaps are no longer its angular rubble (`tower` beside the bird: larger forms). The caps' turrets
   only near the surface; farther off the distance moves by their shell, as the octave moves it.
`climb`: its flank's clay lumps and flagstones are lumps of several sizes, cauliflower crescents
on the sunlit edge; `giant`, `tower`, `high2`: the great turrets carry smaller ones; `close` a
crisp sunlit turret where its flank was smooth; the sea and the views' moments as they were
(`entry`, `exit` under 2% of pixels past 2 levels). What all three reviewers still saw: a tower is a
drum under one ball of a head (known issues). The trace +7–9% (`start` 8.0 → 8.6 ms a frame at
960×540), `close` +14% (its new turret by the camera); the bakes as before. Grain in flight up on towers (`tower` 0.31 →
0.40%, `giant` 0.30 → 0.37, `start-phone` 0.34 → 0.48), `climb`'s shimmer at rest 0.48 → 0.55% (over
its limit: the crown's lit outline against the sky, lumpier). The flight logs identical but
`skim`'s from 6.35 s, by up to 4.4 m (the tops it dives into: a tower's low pieces), and `reach`'s,
by up to 0.9 m. At the clouds' floor (`--scale 0.22`) the same look, softer; at 1920×1080 the
change is plainest (`climb`: clay pillows to a cascade of lumps). The capture tool takes `freeze` (and the other keys the
measurements use) in `--query` without measurements: the probe steers the flight by the clouds'
shapes, so shape variants framed apart.

**The world's towers** (2026-11-26, the author: "improve the world generator"): a strong pulse as a
crowd of thermals, and with it the air, the drift and the wake, failed two reviews by reviewers who
saw only the images (decisions); what came of it, each judged the same way against the world
before it:
1. A crown of a tower's head stays in it under 0.36 of it (0.28 since leg 11), and one that
   rises blends into the head it burst from by a fillet 1.2× its size (0.7: a knob). Knobs within
   150 km 409 → 309, in the top 2.5 km p50 2 → 1 (stats.js); in the catalog about half the
   obvious ones, some now low bumps, one blob hanging under a base gone; the GPU views nearly
   alike (the reviewer: slightly better). The flight logs identical but `reach`'s, from 161 s, by
   up to 0.6 m.
2. The streaming bakes a block that would overrun the frame's budget a few passes at a time
   (render/stream.js; a block's bake was all in one frame: the laptop's densest 1.4 ms, a phone's
   ~8). At top speed on the laptop no change (no frame over 50 ms either way); the phone's is
   unmeasured.
3. The tower and anvil presets try towers in turn, nearest first, until one is in clear sight
   (one direction from one tower found none in some worlds). The spawn draw takes a first tower
   from 8.5 km at the bird's height (9: seed 18's held by 4 m). `catalog.js` takes `SCALE`.

**Towers as heaps of turrets** (2026-11-27, the author, of a tower that was a dome of even knobs
on a wider drum: "still not acceptable"; "you can even rethink the entire idea of how towers
should look like"; and, of the views a session looks at: "probably the best parts of the world").
Judged throughout on the eight towers nearest the start, each from two sides, none picked
(tools/survey.js), by reviewers who saw only images under neutral letters.
1. **A tall pulse is a heap of turrets** (world/thermals.js, `heap`; the wake as a drum under one
   ball of a head, its crowns and its lobes are gone from towers). The wake's lumps, drawn in
   toward the path, are a body 0.62 of the bubble that rose (broader by 0.45 at the sea); it
   narrows in up to three stages, each to 0.58–0.85 of itself and standing to one side of the one
   below: shoulders. All over it, on the shoulders and over the head, turrets of 0.25–0.7 of the
   bubble (most small, a few great), their centres just under the body's surface, 1.45 radii
   apart, meeting in creases: each shows as a cap. The head is the size of its stage, its top
   where the pulse's was, its greatest turret off the middle. It leans 0.25 m per metre at most,
   0.6 in the most sheared tenth of the air; nothing in it is further gone than what stands on it;
   old, its turrets melt into it. Each bubble's billows are its own size to half again (a quarter
   to two thirds before), so the shader's lobes and turrets grow on every turret.
2. **The bake grows no lobes** (shaders/bake.wgsl; `bigLobes`, its warp uniforms and the shape
   volume are out of the bake): on turrets they were horizontal shelves, lenses and ledges.
3. **The old world against the heap**, by the stats and the new test: top-heavy (the widest section
   of a tower's upper third over the narrowest of its middle third) p50 1.20 → 0.93, p90 1.73 →
   1.09, the worst 2.99 → 1.25 (over seeds 1–20 at most 1.36; the old world 2.2–3.4 on the
   three tried); leaning p50 0.55 → 0.28 m per metre,
   the worst 1.82 → 0.60; tops over 9 km 68 → 71, over 12 km 13 → 14; how far a tower's top
   reaches from its cell (P 3–5 km) 9.9 → 4.8 km; the sky at 6 km over the sea 8.2% → ~4% cloud
   (scratch); bubbles in the 120 km box 4022 → 3767. tests/world.test.js holds every seed's towers
   to it (under 1.8 and under 1 m per metre; the old world fails on every seed tried);
   tools/world/shape.js measures, stats.js prints (its count of knobs is gone: turrets are meant).
4. **The reviews** (each blind): the first heap against the old world 13 of 14 views, the old
   world none ("primitives wrapped in one bump texture" against "towers made of turrets"); then,
   four versions ranked on the same views, the one kept first with 33 of 42 points, the first
   heap last (decisions); then its stages against it without them, 10 views to 2. No reviewer
   found a view that passes as a photograph up close or in shade: what they still name is in the
   known issues, most of it the light's (leg 18).
5. **The spawn draw** asks what the piece promises: a bird flying straight on (the heading of a
   wide screen) comes within reach of the first tower's rising air 6.5–11.2 km on, nothing of its
   grid cell within 6 km of the start, the left edge of what stands over the bird at bearings
   0.27–0.6; each cell tried at four places. It holds on seeds 1–20 (the bird in rising air over
   10 m/s after 116–166 s); the nearest miss is kept where none holds. The other places only
   where no cell fits the first (every try grows a cell: 66 tries a seed, as before). The cell at
   bearing 0.85, 13.5 km (0.9, 14: the heaps are slimmer than the drums).
6. **Presets and views**: `tower` and `approach` take the nearest clear place on a tower's sunward
   side, either way round (a twin stood in the one direction tried); `giant` looks from a quarter
   of the way up its tower; `under` is beneath the outer part of a turret with the most room
   (8 of 8 seeds tried have one); `anvil` is retired, `far` in its place: the tallest tower from 40 km and 7 km up, against the sun. towerDistAt unites the
   bubbles as the bake does. The `reach` flight circles once the air is strong (at the first
   whiff it circled out of a tower that narrows upward): felt after 126 s (165), over 10 m/s for
   91 s (111), 9.2 km up at 360 s (9.9).
7. **What it costs** (tools/cost.js against the commit before, the laptop): the trace on the
   views that stand where they stood, `start` −4%, `high2` −4%, `climb` +5%, `close` 0%
   (`tower` and `giant` frame other places now). The bakes' load by level 26 / 24 / 114 ms
   estimated (25 / 25 / 96): the far level takes a body and its turrets of 1.4 km or more (its
   cells are 2 km), and keeps the pieces the others hide (dropping them there took the worker
   0.3 s). The worker grows the world around the start in 2.8 s (2.6: Node, one thread), and the
   first frame comes at 3.9 s (3.5; tools/checks.js player). At top speed no frame over 50 ms,
   as before (the check alone; inside verify, sharing the GPU, 43).
8. **tools/survey.js**: the towers nearest the start, each from two sides, none picked, and the
   same cameras again for another build (`--poses`): what every step here was judged on.
The sea's heaps are the old world's to the bit under one `?weather` (the views by pose keep their
moments); the flights from the start differ from the first frame by 5–11 m (the draw's weather:
the sea under the start).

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
  that merge, sky in clefts, towers unlike each other. Only far views were reviewed.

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

What they share, as four reviewers read them: several turrets of clearly different heights and
girths, clefts between them dark and reaching well down, some leaning; big billows carrying
smaller ones over three or four sizes, shadow in the creases at every size, knobbly growth at
the tops and smoother, softly shaded cloud below; crisp crowns beside flanks and bases that
fray, smear and dissolve, with hooks and scraps beside them; and a sea that is a broken,
fine-celled deck, not smooth mounds.

## Known issues and ideas

- **Use more of the device** (the author, 2026-12-01: GPU memory may be spent generously, scaled
  by what the device has). Today: ~141 MB of volumes and tables plus ~55 bytes a canvas pixel of
  targets (~250 MB at 1080p), one world worker, core WebGPU's limits, one optional feature
  (timestamps). WebGPU hides how much memory there is: pick a tier (phone, integrated, discrete)
  from the adapter's info and limits, the core count, `navigator.deviceMemory` (Chrome, capped at
  8 GB) and a short speed test, the out-of-memory fallback stepping down (past real memory a
  browser may page and slow rather than fail). What it buys: the far levels finer and farther (the
  256 m level first, +28 MB), a baked light volume (the whole cloud's light), a finer sun map and
  shadow volume; not finer near shapes (step 1) and not frame time. For the port (step 5): memory
  by tier; a pool of world workers by `navigator.hardwareConcurrency` (the prototype's clouds have
  ~1,700 blobs, a world tower ~100 bubbles); more textures a shader where the adapter allows them
  (16 in core, 32 to 48 on most desktops), the core layout as the fallback. Apart: `shader-f16`
  where present, to speed the trace on integrated GPUs. Not worth it: RAM (not a limit), capping
  120 Hz screens at 60, keeping the world between visits.
- **A whole cloud's light is a gain** (2026-12-01, the prototype's step 4c): the trace's light,
  fitted to simple shapes, gives a whole tower half a path tracer's light, and `CLOUD_SUN_GAIN` 1.8
  and `CLOUD_SKY_GAIN` 1.4 make that up evenly, where the shortfall is not even (the sunlit faces
  0.55 of the reference, half-lit ones 0.4, the shade 0.2). The light a tower's body carries from
  its sunlit faces to the rest, modelled (likely baked once along the sun's way, as the sun map
  is) and held to the prototype's like-for-like frames (`prototype/tools/like.mjs`), would replace
  them. With them the meter now lowers bright frames (8 to 10 where it held 14): the bird's paper,
  lit by its own light, reads greyer in shade; frames three-quarters against the sun keep about the
  base where the review of exposures wanted them darker; grain at edges lit against the light shows
  about twice as much (more contrast), to be judged in motion.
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
  3.5–3.9 s in the player check). The generator allocates many small objects (`makeDome` and `lift`
  dominate profiles). The patch of domes keeps ahead at top speed with ~25× to spare on the laptop;
  on a far slower CPU the page would grow the cells under the bird itself: a stall. The worker
  carries its own copy of the world's code (the page ≈ 19 KB larger).
- **GPU memory** (counted from the formats): 141 MB made at the start that never shrinks, and 55
  bytes a canvas pixel of targets (114 MB at 1920×1080, ~130 MB at the 2.3 Mpx cap). If the first
  runs out the page says so; the targets retry smaller. A third of the targets' is the bird's 4×
  multisampled box (a third of the canvas). What a small device could go without, largest first
  (not done until a device's numbers ask for it): the billow volumes (L0 29 MB, L1 15, L2 8,
  rg16float: as rg8unorm half, the streaming check's tolerance with it), the shape noise (17 MB,
  rgba16float: its signed distances would terrace in 8 bits), the sun map's fine level (14 MB), the
  shadow volume (10 MB), the bird's box (2× multisampling, or a smaller box), its shadow map (4 MB),
  the high layers' 1024² (6 MB with mips).
- **Mushroom tops**: 14 of 145 towers over 5 km have a top over twice their column's section
  (stats.js), the worst dying cells whose head outlived its column (age/life 1.1–1.7). A wider column
  fills in under overhangs: 21 within 100 km, on 8 towers, the nearest the 33rd tower from the start.
- **Close-up surfaces** of towers can look blotchy in low sun (`close`): the lumps' own shade, the
  light march's first ~90 m. The review: plaster where lit, rock in shade (legs 16, 18).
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
    ~12 km the middle level's 512 m cells hold no turret under ~1 km, and the far level's 2 km
    cells hold smooth bodies), where the photographs (above) have turrets of clearly different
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
  - *The far level* (beyond 40–55 km) takes a tower's body and its turrets of 1.4 km or more: its
    cloud over the sea +4% against the middle level (−5% before), towers 3–6% lower there.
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
- **The light against its reference** (`node tools/light/reference.js`): an isolated small ball's lit
  side 5.7× (the trace can't see how little cloud lies behind a billow), its edge 1.75×; a tower's
  shade 3.4–3.7× a ball's, 0.6× a wall's (real towers lie between); tops with the sun behind
  1.2–1.9×, faces 0.83×, the glare off tops toward the sun 0.83–0.95×. In shade (`--shade`): an open
  top 0.76–1.02, creases 1.1–1.25, bellies 0.56–0.84 over a lit sea (a Lambertian deck has no glare
  toward the sun at the horizon) and 0.66–0.77 over one in shadow, a tower's shade 0.65×, a top
  beside a sunlit wall a kilometre off 0.36–0.81× (the lit map sees the sea's lit share, not a wall
  rising beyond it).
- **Colour and range**: the brightest tenth of a lit view (254,208,164) (`tower`), cream where a
  sunset photo shows orange to salmon; toward the sun the haze is a milky band over the low sea
  (`high2`, `seed3`). The reviews disagree: deeper darks, or the creases lit. Levers: sunScatter's
  DIFFUSE and μ power (change model.js with them), CLOUD_SAT, the meter's reference (HREF), the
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
- **A lattice at the level handovers** (~10–13 and ~40–55 km: `away`'s middle distance, the retired `anvil`'s
  far sea): pixels dither between two levels; the history averages it at rest, 12-frame captures
  show it. At 40–55 km it is L2's 2 km columns; at 10–13 km L1's billows, sized from 512 m cells,
  rounder and larger than L0's. Levers: blending (+12–18%, decisions), L1's billow sizes nearer L0's
  (untried). The same dither showed as a checkerboard on thin far cloud in the first frames, before
  the history averaged it: the canvas fades in from the 10th frame since leg 14.
- **The grain** in flight (tools/measure.js): 0.06–0.72% of a frame over the motion strip, 0.54 and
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
  `start-tablet` and 0.29% in `start-phone`, where the camera looks up at the same head. The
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
