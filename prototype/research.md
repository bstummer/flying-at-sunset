# Which cloud representation to move to

Research report, 2026-11-27, before the prototype existed (a subagent's; moved here 2026-12-01).

**Read it as background, not as the plan.** Its survey of the sources (section 2) and what it could
not establish (section 6) still hold. Its recommendation (sections 0, 3 to 5) was overtaken: the
engine kept its representation (a distance field in clipmaps whose medium is the density by depth
under the surface, close to candidate A's "how deep a point lies inside cloud", the finest detail
drawn at render time; the archived plan, step 2), and the prototype was built another way (README.md).

How to read the marks:

- **[opened]**: I opened the source in this session (slide text, paper text, docs page or image).
- **[memory]**: the statement rests on my memory, not on a source opened here.
- **[mine]**: my own reasoning or estimate; no source says it.

The evidence images it names (slides, docs and web images, third parties' work) were kept in a
session's temporary folder, not in the repository.

## 0. The short version

1. **Recommended: an eroded soft profile ("generated Nubis³").** Keep the clipmaps, the CPU thermals,
   the sun map and the temporal upsampling. Stop storing a surface. Store only how deep a point lies
   inside cloud, how old the cloud there is and how thin it is; get the visible form at trace time by
   eroding that deep, soft gradient with several octaves of billowy and wispy noise, and render the
   result as a medium. This is the only candidate with a real-time, fly-through result that shows
   nested billows and curled, ragged edges (Guerrilla's Nubis³, 2.2 to 4 ms on a PS5).
2. **The catch, stated plainly.** In Nubis³ the noise makes only the two finest generations of
   billow. The turrets and clefts come from offline fluid simulations that an artist composites,
   which is a kit of shapes and so against the rules here. No public result shows turrets of
   different heights coming out of a procedural generator in real time. That step is unproven for
   every candidate, so the prototype is about that step and nothing else.
3. **The flow hypothesis** (thermals as vortex rings, noise carried by the flow) does not earn the
   place of the base representation. The physics supports the ring inside a thermal, but what the
   eye sees on a cumulus is the turbulence on its skin, which an analytic flow does not have; coarse
   flow models in the literature give mushrooms and tables, the shapes the author rejects; and I
   found no public image made this way that comes near the photographs. It fits as one variant of
   the bake, tested blind on the same renderer.
4. **The prototype** is one HTML page with one tower, three bake variants (erosion only, erosion on
   a displaced surface, erosion with flow) and the current build as the baseline, on seven cameras,
   judged blind beside the twenty photographs.

## 1. What the gap is

I looked at all twenty photographs (ten at full size: u01, u04, u05, u07, u09, u11, u13, u14, u16,
u18; the other ten on a contact sheet) and at all seventeen renders of the current build (`user.png`,
`v0a`, `v2b` and `v5a` at full size, the rest on the sheet).

- In the photographs a tower has no parent shape. Its outline is made of billows, whose outlines are
  made of smaller billows (u13, u05, u17). Lit faces are almost evenly white; form shows by creases
  in shadow, not by each bump having its own shaded side.
- Turrets stand apart, with shadow or sky between them (u02, u03, u04, u13, u14), and some lean
  (u08). Lower and older parts are smooth and soft (u05 upper left, u16), and edges there dissolve
  into scraps (u14, u15, u18).
- The sea is a broken deck of small cells with gaps (u09, u10, u07), not mounds.
- In the renders every tower is a rounded hull covered with bumps of about one size, each bump
  shaded like a ball, with the same hard edge everywhere. The towers in `v5a` are five versions of
  one object.

Two things in the archived plan matter for what follows:

- The review after leg 15 found that the only views that pass as photographs are close ones where
  cloud shows as a soft gradient, not as a bumpy surface (`skim`, `exit`, and as stills `past` and
  `gap`). The hard surface with bumps fails everywhere it is seen whole.
- The archived plan already concludes that raggedness "wants a second, thin medium around old cloud", after
  three tries at moving a surface with noise.

## 2. What the sources say

### Nubis³ (Schneider, SIGGRAPH 2023) [opened: slide text and slide images]

Slides: https://advances.realtimerendering.com/s2023/Nubis%20Cubed%20(Advances%202023).pdf ,
page https://www.guerrilla-games.com/read/nubis-cubed . The PDF holds slide text and images, not the
speaker notes.

- **Stored:** a dense grid of 512 × 512 × 64 voxels of 8 m (about 4 km × 4 km × 0.5 km), three
  channels: *dimensional profile*, *detail type*, *density scale* (BC6, 16.8 MB), and a signed
  distance field of the same size (range −256 m to 4096 m, BC1) for the march. 25 MB a cloudscape.
- **Shapes:** "Grow clouds using fluid simulations. Edit and composite them into
  'Frankencloudscapes'. Store them in a voxel grid." The slide before lists metaballs, voxelised
  meshes, particles and fluid simulation as the options. Slide 69 shows four simulated clouds
  (Houdini): turrets of different heights, deep clefts, hooks
  (`img\n3-69-069.png`). I could not read why the other three options were dropped.
- **Up-res:** one 128³ four-channel noise (low and high frequency "curly alligator" for wisps, low
  and high frequency alligator for billows), sampled once per density sample at a mip chosen by
  distance. From the slides:
  - `wispy = lerp(noise.r, noise.g, profile)`
  - `billowy = lerp(noise.b*0.3, noise.a*0.3, pow(profile, 0.25))`
  - `composite = lerp(wispy, billowy, type)`; a further very high frequency term from folding the
    same channels (`pow(abs(abs(n*2-1)*2-1), 2)`)
  - `density = ValueErosion(profile, composite) * densityScale`, then a `pow` that sharpens it
  - the rule in words: "Decreasing density = curly layered wisps, increasing density = layered
    billows".
  The earlier Nubis form, also on the slides: `density = saturate(noise - (1 - profile))`.
- **March:** `step = max(sdf, max(1, sqrt(distance)*0.08)) + jitter`; density is sampled only where
  the distance is negative. Jitter is animated within 250 m and static beyond.
- **Light:** summed density toward the sun kept in a 256 × 256 × 32 grid, refreshed over 8 frames
  (0.1 to 0.2 ms amortised, "reduces render time by 40%"); ambient light as
  `pow(1 - profile, 0.5)`; a multiple scattering term built from the profile.
- **Cost on PS5:** 10 to 12 ms at 960 × 540 before optimisation; with voxel light and the SDF march
  2.2 to 4 ms. The 30 Hz mode renders at 960 × 540 for 4 ms; the 40 and 60 Hz modes split the frame
  into two passes (480 × 270 nearer than 200 m, 960 × 540 beyond) for 2.1 ms.
- **What it looks like:** `img\n3-107-107.png` (a cumulus head in engine: three sizes of billow,
  soft shading, softer than u13), `img\n3-116-116.png` (curled wisps and hooks against the sun, the
  thing complaint 2 asks for), `img\n3-61-061.png` (flying among cumulus), `img\n3-183-183.png`
  (from the ground: distinct turrets on the right).

Scale note [mine]: a Nubis³ cloud is at most 64 voxels tall. A 12 km tower in this engine's near
level (128 m cells) is 94 cells tall, so the near level already has Nubis³'s relative resolution.
The middle level has 47 cells in height and 23 across; the far level 23 in height and 6 across. Nubis³
says nothing about a view from 50 km: its world is 4 km wide.

### Houdini's procedural cloud tools [opened: SideFX docs and their images]

https://www.sidefx.com/docs/houdini/model/cloud.html and the node pages for Cloud Shape Generate,
Cloud Billowy Noise, Cloud Wispy Noise.

- **Cloud Shape Generate:** scattered spheres by species (humilis, mediocris, congestus), then
  "secondary shapes": more spheres scattered iteratively, pushed up and spread. **Cloud Shape
  Replicate** adds smaller spheres around the existing ones.
- **Convert** to a fog volume, smooth it.
- **Cloud Billowy Noise:** displaces the volume along its surface normal. With "rest position bias"
  1 the noise is sampled at the closest point on the surface, so "the generated peaks have no
  detail along the axis of displacement"; several iterations repair that, each with its amplitude
  cut (the docs' example: 1, 0.35, 0.1225) and its element size cut. "Deepen valleys" scales each
  iteration by the noise accumulated so far. "Up vector bias" lessens the displacement by how the
  surface normal stands to the up vector.
  Alligator noise is the bumpy default family; its code is public
  (https://www.sidefx.com/docs/hdk/alligator_2alligator_8_c-example.html): over the 27 cells around
  a point, each cell's random value times a smoothstep falloff of the distance to its random point,
  the largest minus the second largest.
- **Cloud Wispy Noise:** moves density along a curl noise field in substeps, stronger with distance
  from the surface, optionally with wind; "thin, wispy, broken-up".
- **Images:** `dl-sidefx\cloudgen_strip.png` shows the chain: spheres, replicated spheres, billowy,
  wispy. The result has a real cleft and three sizes of billow. `dl-sidefx\xpu_billowy_cloud_highres.jpg`
  (path traced) has three to four sizes of billow, soft even light and a wispy base, and is far
  ahead of the current renders; but it is one body with a knobbly skin, and a blind reviewer could
  still say "thumb". `dl-sidefx\cloudscape.jpg`, a cloud deck from Houdini's content library, reads
  as snow. So this chain is not a guaranteed pass either.

### Simulation [opened: Stormscapes paper text and figures]

Hädrich et al. 2020, http://computationalsciences.org/publications/haedrich-2020-stormscapes.html .
Grid fluid solver with cloud thermodynamics in CUDA on a GTX 1080. Table 1 (garbled in extraction,
read as): 128 × 48 × 128 cells at 0.04 s a step, 384 × 192 × 192 at 0.25 s a step. The final images
are rendered offline. `img\storm-10.png`, Fig. 12: the cumulonimbus is a rough table on a stem.
`img\storm-09.png`: small cumulus, soft. At grids a browser could afford the result is a blob or a
mushroom; the good simulated shapes in Nubis³ come from offline solves.

### Thermals [opened: Morrison's 2023 slides; arXiv 2108.04922 abstract]

https://arm.gov/meetings/stm/presentations/2023/1649.pdf , https://arxiv.org/abs/2108.04922 .

- Moist convection is "one or more distinctive large thermals", a cumulus "a series of thermals
  rising and decaying in succession".
- "Overall flow structure of moist thermals ... strongly resembles a ring vortex (esp. Hill's
  analytic spherical vortex)."
- Cloud thermals "do not expand much as they rise" (spreading about half a dry thermal's), with
  "substantial detrainment in wake" and a "cloud-environment interface instability" that mixes
  cloud and dry air. With condensation and turbulence together, fine vorticity breaks the ring
  apart.

So the ring is real, but it is inside the thermal, and the skin's roughness is turbulence [mine].

### The cloud's outline as a fractal [search snippets only, papers not opened]

Perimeter against area gives a dimension of about 1.35 for single clouds (Lovejoy 1982; Siebesma and
Jonker 2000). For a surface made of octaves this means each octave's height is about 0.63 of the one
twice its size, rougher than the usual halving [mine]. It is also a number a prototype's silhouette
can be measured against.

### Blob hierarchies and parcels

- Bouthors and Neyret 2004, "Modeling clouds shape": blobs in levels, each level placed on the
  implicit surface of the one before, rendered as a shaded mesh. [abstract through a search result;
  the paper's host refused the connection.] The images I remember are clean cauliflower meshes, not
  photographs [memory].
- Neyret 1997: heuristics by scale (bubbles rising, bubbles born inside the cloud and moving to its
  border, waves turning into vortices on emerging bubbles). [search result]
- Goswami and Neyret 2017 [opened]: Lagrangian parcels with a hypertexture inside each; 7 to 235
  fps for 8 to 85 parcels. `img\gos-7.png`: soft blobs.
- Webanck et al. 2018 [opened]: ellipsoid primitives with noise, animated by optimal transport;
  soft layers (`img\web-01.png`).
- Dobashi 2000 (cellular automaton and metaballs), Harris 2003 (a small fluid grid on the GPU),
  Ebert 1997 (implicit primitives with turbulence): soft blobs by today's eye [memory].
- Goswami's survey: https://link.springer.com/article/10.1007/s00371-020-01953-y [not opened].

### Up-res methods [memory]

- Wavelet turbulence (Kim, Thürey, James, Gross 2008): band-limited noise carried in advected
  texture coordinates, added to a coarse simulation by its local energy; no feedback to the flow.
- Curl noise (Bridson, Hourihan, Nordenstam 2007): a divergence-free velocity as the curl of a
  noise potential, damped toward boundaries.
- Flow noise (Perlin and Neyret 2001) and advected textures (Neyret 2003): noise that seems to be
  carried by a flow, regenerated before it stretches too far.
- Pyroclastic displacement (Wrenninge and others, production volume rendering course 2011): a
  sphere's surface pushed out by `|noise|` octaves sampled at the surface point. This is what
  Houdini's billowy noise does.

### Real-time renderers

- Nubis 2015 to 2022: a 2D weather map times a height profile, eroded by tiling Perlin-Worley
  noise; about 2 ms on PS4 [opened: Guerrilla's abstracts and the history slides of the 2023 deck].
- Unreal [opened: Epic's docs]: density from a material with a cheap "conservative density" test
  before the full evaluation; 0 to 2 octaves of approximate multiple scattering; "beer shadow maps"
  for far shadows; traced at quarter resolution and rebuilt; "Mobile does not support Volumetric
  Clouds".
- Frostbite 2016 (Hillaire): a layer shaped as in Nubis, each step integrated analytically,
  Wrenninge's octaves for multiple scattering, temporal reprojection [memory; a search result
  confirms Wrenninge's octaves in Hillaire's 2020 slides].
- Red Dead Redemption 2 (Bauer 2019): a cloud map with noise marched in a layer, froxel fog near
  the camera, seen from the ground [memory; the slides were not found].
- Microsoft Flight Simulator 2020: volumetric layers from weather data at planet scale, flown
  through; its towering cumulus is soft and low in detail, and no technical paper exists that I
  know of [memory].
- A WebGL library of the Nubis 2015 kind, @takram/three-clouds [opened: README and screenshot]:
  `dl-web\fuji.jpg` is a broken field of fair-weather cumulus from above that reads right at a
  glance (compare u09), but every cloud is soft cotton with one or two sizes of billow. iPhone 13:
  36 to 53 fps on its lowest preset with temporal upscaling. Its README warns that "excessive
  erosion reduces efficiency by causing rays to miss the clouds".
- Shadertoy and WebGPU demos: searches found only FBM-density clouds of the same soft kind. I could
  not run any demo here, and I know of none with distinct turrets and nested billows [memory].

## 3. Candidates

### A. Eroded soft profile ("generated Nubis³")

**Shape.** Per clipmap level three slow fields, and no surface:

- `P`, the profile: 0 at a hull, rising to 1 over a width `W` that is large, of the order of the
  local thermal's radius (hundreds of metres to 2 km), not metres.
- `type`: 1 where cloud is young and rising, 0 where it is old.
- `thin`: the density scale, 1 in live cores, well under 1 in old flanks.

Density at trace time: `thin · sharpen(saturate(composite − (1 − P)))`, the composite a mix by
`type` of billowy and wispy octaves, as in the slides. The octaves are world-anchored and run from
the level's cell size down to the pixel (for example 4 km, 1.4 km, 450 m, 150 m, 50 m, 17 m; three
or four of them at any one distance).

Why this could give what the rules-per-fault did not [mine]:

- **No parent shape survives.** The hull is pushed out and never coincides with the visible
  surface. A low octave with a wavelength near a thermal's radius cuts hundreds of metres into the
  gradient, so clefts reach down as far as the profile is low, which is between thermals. Today's
  bumps are clipped to a shell above a parent surface and can never cut below it; that is the
  "egg under a skin".
- **Nested billows** are the level set of a sum of octaves, each billow octave convex outward with
  creases inward, the finer cutting the surface the coarser left. Sizes are continuous, not one
  sphere size per lattice.
- **Ragged old edges** come from the same formula: where `type` and `thin` are low and `W` is wide,
  the wispy composite leaves filaments and scraps (slide 116). Where `type` is 1 the sharpening
  gives an edge metres wide. Edge width runs from metres to hundreds of metres by age; the hard
  surface is the limit case, not a different mode.
- **Shade as mist:** light enters a medium with a thin fringe, so bumps smaller than the light's
  reach stop shading like balls.

**Stored and streamed.** The same three clipmap levels and the same bake over a block's bubbles. The
engine's volumes nearly hold the three fields already [mine]: the distance volume gives `P` as
`saturate(−d / W)`, the billow volume holds how big and how lively the nearest bubble's billows are
(`W` and `type`); `thin` is new. Three fields in rgba8 take the 52 MB the billow volumes take today
as rg16float; if `thin` can be derived from `type` and `P`, rg8 halves that. The shape and detail
noise volumes (the shape noise is 17 MB) are replaced by one or two 128³ four-channel noises baked
at start (about 10 MB each with mips), which may free one of the 16 bindings.

**Rendered and lit.** Sphere tracing in the hull's distance as now. Erosion only removes cloud, so
the hull is a valid bound without shells. Inside, steps by pixel footprint and local density,
integrated per step, ending when little gets through. Sun light from the sun map and the shadow
volume, which must integrate the soft density in their bakes; a few near steps at fewer octaves;
diffusion and sky light keyed on depth `P·W`. `tools/light/` has to be run again on a porous medium
and `sunScatter` refitted.

**CPU world.** Unchanged: bubbles, the sea's heightfield, `towerDistAt`, rising air. The visible
cloud lies inside the hull by up to the erosion's reach, so the hull is dilated in the bake by that
much, and the floor under the sea is set against the eroded surface's mean.

**Cost** [mine, to be measured]. Per density sample two volume reads and one or two noise reads,
against today's macro, billow scale, two lattices, two dome fields and one or two detail lookups. A
soft medium takes more samples a ray, and a ray inside the hull marches through eroded, empty space
(the takram README's warning; Unreal's cheap conservative test is the known remedy). My guess for
the trace is between 20% cheaper and 50% dearer. Leg 16's fine steps through a frayed edge cost
+30 to +77%, which is the warning. Bakes about as today. Memory about as today, up to 30 MB less.

**Reuses:** world generator, clipmaps and streaming, the bake's bubble loop, sun map, shadow volume,
TAAU, probe, the light's reference tooling. **Replaces:** `cloudSDF`'s octaves (`lobes.wgsl`, the
dome fields, shells and clips), `densityFromSDF` and the fray, the two noise volumes, the meaning of
the billow volume, the fitted light.

**Evidence:** Nubis³ (above). Against the four complaints: nested billows yes, two to three sizes,
softer than the photographs; ragged edges yes; shade reads as mist; turrets and clefts yes, but from
simulated, hand-composited voxels. From 20 km and more: no evidence anywhere.

**Risks.**

1. The turrets. With ellipsoid thermals as input and noise for the rest, the result may be an
   eroded egg, or pumice, sponge or coral. The archived plan's "quilt", "brain" and "bubble wrap" were cellular
   fields too.
2. Whipped cream: Nubis³ itself is softer than u13, and the vision asks for "crisply sculpted from
   afar".
3. Far towers. In the far level a tower is six cells wide, so its turrets there come from noise
   alone and need not match the thermals the middle level holds: a change at the handover. If the
   noise, not the CPU, places turrets at every level, the levels agree; whether that looks better
   is for the prototype.
4. Grain. Thin media usually need jittered steps; the trace has none, on purpose.
5. On the phone at the clouds' floor a soft edge may only be blur (the archived plan says so for leg 16).
6. Every view and flight log moves; the light must be refitted.

**How it differs from what failed** (the archived plan, decisions):

- *Erosion as form* (30 m into the edge, "the light never sees it"): here the erosion is the form,
  hundreds of metres deep, and the light march and the sun map sample the same density.
- *Soft rims* and *a thinner edge* (an even ramp everywhere: out of focus): here softness is by
  age, and the thin part has structure.
- *Ragged, three ways*: each moved a surface. This adds the thin medium the archived plan asks for.
- *The largest lobes as a warp of space*: no warp; a threshold cannot fold.
- *A cascade of domes* and *billows without a lattice*: hard spheres united on a parent. Kin to
  this in using cellular noise, which is risk 1.
- *A fringe outside the surface for silver linings* (glowing veils along the sea toward the sun):
  the same danger for a thin medium over the sea; keep `thin` low only on towers' old parts.
- *The sky's light reading the fray* ("white veins in shade, as snow"): a warning for how the light
  reads holes.

### B. Sculpted in the bake (Houdini's chain on the GPU)

**Shape.** The bake itself displaces the surface in passes, each reading the volume the pass before
wrote: `d ← d − a_k · alligator(closest point / size_k)`, amplitudes falling by about 0.35 to 0.6 a
pass, each pass scaled by the noise so far, less on faces turned down; then density moved along
curl noise where cloud is old; then a density profile by age. Displacement along the normal gives
rounder, crisper cauliflower than a threshold does. The trace adds only what is finer than two
cells, as in A.

**Stored and rendered** as A, plus two to four more bake passes a block. It reuses and replaces
what A does, and rewrites the bake as well.

**CPU world.** As A, but the surface now moves outward from the bubbles by the displacement, which
the CPU does not know: the hull it reports is too small by up to the first pass's amplitude, unless
the CPU evaluates the same noise.

**Cost.** Bakes two to four times today's [mine]; the phone's bakes already read 5.5 times the
estimate. Trace as A or a little less. Memory as A.

**Evidence:** the SideFX images (above), all offline and path traced.

**Risks.** Each level can only bake the octaves its cells hold, so levels disagree about the middle
octaves, and the handover lattice grows (the archived plan has seen that with billow sizes). A displaced distance
field is no longer a distance; it needs bounds. The hero image is still one body. Near kin of "the
bake's largest lobes" (shelves, lenses), though sampled along the normal instead of clipped to a
ceiling.

### C. Flow-carried density (the hypothesis)

**Shape.** Each thermal an analytic flow: Hill's spherical vortex moving up the path the CPU's
`lift` gives, with inflow behind it. Inside a sphere of radius `a`, in the vortex's frame:
`u_z = (3U/2)(1 − (2ρ² + z²)/a²)`, `u_ρ = (3U/2)ρz/a²`; outside, the flow round a sphere [memory].
The bake follows each voxel back along the flow for the thermal's age and gets where its air came
from (cloud base or dry air), how much dry air it met (`thin`), and how long since it passed the
cap (`type`, and a stretch of the noise's coordinates down the flanks).

What it promises: caps with rolled-under rims (hooks), smooth streaked flanks under knobbly tops
without a rule, clefts where one thermal's inflow meets the next.

**Stored and rendered** as A, plus the carried noise coordinates (three more channels a level: one
more binding, which A's merged noise may just free).

**CPU world.** The flow is analytic, so the CPU can follow a single point back through it (the
probe, the flight); it would not do so for whole volumes.

**Cost.** For every voxel several steps through several thermals' fields: ten times the bake's
inner loop or more unless culled hard [mine]. Memory about 50 MB more than A for the coordinates
(rgba8 at the three levels' sizes).

**Evidence:** none found. No real-time or offline image made from analytic vortex flows that comes
near the photographs. The physics says the ring is inside the thermal and the visible roughness is
turbulence, which this model has to take from the same noise as A. A laminar thermal is a mushroom.
Stormscapes' tower is a table on a stem. And in this repository, shapes carried by a flow (the
shear, leg 11) became caps twelve times their column's section, worms and sausages.

**Risks.** Mushrooms; cost; a binding; and that after all of it the noise still does the visible
work.

**Verdict.** Not the base. Its one part that may pay is cheap: time since the cap, from the CPU's
own thermal path, to stretch and soften the noise down the flanks. It is variant V3 of the
prototype.

### D. Simulate (outside the rules as they stand)

A fluid solve per tower gives the best shapes there are (Nubis³, slide 69). It does not fit:

- At stream time: hundreds of towers lie inside the far level at the start; a tower takes 100 or
  more solver steps; Stormscapes needs 0.04 s a step for 128 × 48 × 128 on a GTX 1080.
- On the GPU the result differs between devices, and the CPU world would not know the shape.
- Solved once at the start and instanced, it is a kit of set shapes. That is exactly how Nubis³
  works. If the author ever questions that rule, this is the route with the strongest evidence. I
  rank it outside, not last.

One idea without a source [mine]: a small periodic convection solve at the start, used as the
erosion noise in place of alligator noise. It is a noise texture, not a kit. Untested anywhere I
know.

### E. Blob hierarchies and parcels (the family the engine is in)

Children placed on parents' surfaces, hard or soft. Every public result is a clean cauliflower mesh
or a soft blob, and three sessions here went from mushroom to drum to egg. Placing primitives makes
primitives one can recognise. Last.

## 4. Ranking and recommendation

| Rank | Candidate | Fits the rules | Public result near the photographs | Main doubt |
|---|---|---|---|---|
| 1 | A, eroded soft profile | yes | yes for billows and wisps (Nubis³), not for generated turrets | pumice, or an eroded egg |
| 2 | B, sculpted in the bake | yes | offline only (Houdini) | levels disagree; bake cost; one body |
| 3 | C, flow-carried | yes | none | mushrooms; cost; no evidence |
| 4 | E, blob hierarchies | yes | none | already failed here |
| – | D, simulation | no (kit, or budget and determinism) | the best shapes | the rule |

**Recommendation.** Move to A as the representation. Treat B and C as two ways to bake A's fields,
and let a blind review of the prototype decide whether either is worth its cost. Keep the CPU
thermals but stop asking them for a hull: they should give where cloud is deep, how old and how
thin.

**What would change my mind.**

- Erosion alone reads as pumice, sponge or an eroded egg, and displacement (V2) does not cure it:
  then A is wrong as stated, and the choice is between D's rule and the untested simulated noise.
- Reviewers put the flow variant first by a clear margin: then C's bake is worth its cost.
- The far view is an egg in every variant: then far towers need other data, for example the
  thermals themselves looked up through a storage buffer where the far level is used, or far cells
  of 1 km.
- In the engine the trace costs over about 30% more with no way down, or the phone cannot hold it.

## 5. The smallest prototype

**What to build.** One HTML page with WebGPU and no engine code, rendered to PNG by headless
Chromium. Not real time; seconds a frame are fine.

1. **Input:** the bubbles of the survey's first tower (centre, radii, age), dumped once from the
   CPU world and pasted in as an array; a 12 km patch of the sea's heightfield. A second input: the
   same tower with its body and stages only, no turrets.
2. **Bake:** three volumes with the engine's cells (128 m, 512 × 256 m, 2048 × 512 m): `P`, `type`,
   `thin`, hull distance.
3. **Noise:** one 128³ four-channel volume made in the page: alligator octaves low and high
   (billows), the same bent by curl noise (wisps).
4. **Density:** the Nubis³ sampler as on the slides, octaves chosen by distance.
5. **Light:** brute force. A sun march of 24 to 32 steps through the same density at fewer octaves
   for each lit sample, a two-lobe phase function, three octaves of approximate multiple
   scattering, sky light by `sqrt(1 − P)`, a plain sky, the sun at 7°. 1280 × 720, a few jittered
   frames averaged.

**Variants.**

- V0: the current build at the same poses (the baseline).
- V1: A, erosion only; once with the thermals' turrets in `P`, once with the body alone.
- V2: V1 on a surface the bake has displaced twice along its normal (B).
- V3: V1 with the flow's fields (C).

**Views**, each variant:

- T1: 20 km off, sun from the side, the whole tower.
- T2: 20 km, sun behind the camera.
- T3: 20 km, against the light.
- T4: 3 km from a lit flank.
- T5: 70 km, from the 2 km volume alone.
- T6: 500 m from an old flank, and one from inside its fringe looking out.
- S1: the sea from 5 km up, looking 30° down.
- T1 and T4 again at the phone's floor resolution, enlarged.

**What to ask a blind reviewer** (images under neutral letters, beside the twenty photographs):

1. How many separate turrets can you point at? Do they differ in height and girth? Is there sky or
   deep shadow between any two? Or is it one body with a textured skin; if so, name the body.
2. How many sizes of billow ride on each other? Point at one that carries smaller ones that carry
   smaller ones.
3. Where are the three most ragged places? Is any edge different in kind from the others?
4. In the shade: cloud, or snow, rock, wax, foam, smoke? What gives it away?
5. Which photograph is each image nearest to, and what first tells you it is not one?
6. Rank the variants for each view.

**Reading the answers.**

- Go on with A if two reviewers put a soft variant above V0 in two thirds of the views, neither
  names a parent body in T1 to T3, and both count three sizes of billow in T1 or T4.
- Stop if both say sponge, pumice, coral, cotton, cream or smoke in T1 to T4.
- Beside the reviewers, measure the silhouettes' perimeter-area dimension in T1 to T3 against the
  same measure on u13, u14, u16 and u18 (the literature's value is about 1.35).
- Only then the second stage: the density function in the engine's trace behind a URL parameter on
  one view, `node tools/cost.js`, and `?bench` on the phone.

## 6. What I could not establish

- **Nubis³'s speaker notes.** Why metaballs, meshes and particles were dropped, and how the
  simulations are set up, are not in the PDF. `ValueErosion`'s body is not on the slides; I take it
  for the remap of the earlier talks [memory].
- **Generated turrets.** No source shows turrets of different heights from a procedural generator
  in real time. Candidate A's central step is a guess.
- **The far view.** No source shows eroded clouds holding nested billows from 50 to 100 km while
  the same clouds can be flown into.
- **Cost here.** The trace estimate for A is mine. Nubis³'s numbers are a PS5's; none exist for a
  phone. Unreal's docs say its clouds do not run on mobile.
- **Not opened:** Bouthors and Neyret 2004 (connection refused; one mirror served HTML in place of
  the PDF), Neyret 1997, Goswami's survey, the Nubis 2015, 2017 and 2022 slide decks themselves,
  Hillaire 2016, Bauer 2019, the papers behind the fractal dimension, Disney's cloud data set's
  readme (its page does not say how the cloud was made).
- **From memory:** Red Dead Redemption 2, Microsoft Flight Simulator, Frostbite's details, Dobashi,
  Harris, Ebert, wavelet turbulence, curl noise, flow noise, pyroclastic displacement, Hill's
  vortex formulas, the look of Bouthors and Neyret's images, and that no Shadertoy shows turrets.
- **Not run:** any live demo. The takram library is judged from one screenshot in its README, the
  three.js "game ready" clouds from a forum description.
- **Stormscapes' table** was garbled in extraction; the grid sizes are my reading of it.
- **Houdini's internals.** The docs describe parameters, not formulas; "displacement along the
  normal, sampled at the closest point" is from the docs, the per-pass formula in B is mine.
- **The photographs and renders.** Ten of the twenty photographs and thirteen of the seventeen
  renders I saw only on contact sheets, at about a quarter of their size.
