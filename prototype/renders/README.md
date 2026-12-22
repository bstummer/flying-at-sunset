# The prototype's key frames

**The engine should look like the `best-*` frames, not like the `target-*` frames** (the author's
ruling, 2026-12-21). The best frames are the look the piece aims at; the target frames are a record
of one test, not a goal.

All of these are the prototype's path tracer, copied out of `../out/` (git-ignored, on the author's
machine only) so that a session without that folder can see them. What each came from is named below;
how they were made and judged: [../README.md](../README.md) and
[the archived plan](../../archive/plan-2026-12-22.md).

## The best cloud (`best-*`): the look to aim for

The bench's best generated cloud, path traced in the piece's light: round 7's winner (variant T,
`out/r7-T-*`), the cloud [../README.md](../README.md) calls "the best cloud in the path tracer", with
the recipe given there. Seeds 5 and 6, which were never tuned on; 512 samples a pixel; the piece's
sun 7° up and toward −Z, its sky, a flat deck of cloud below. Developed at exposure 10 in place of the
piece's meter: the darker exposures won step 4a's blind review (2026-12-01), 10 best on average
(`out/s4a-exposure/`, where the same frames are at 8, 12 and the meter too). To the author, at the size
the piece shows it, it can pass as real (2026-11-30).

| file (`s5`, `s6`: the seed) | from `out/s4a-exposure/` | view |
|---|---|---|
| `best-sN-near-sun-beside.png` | `r7-T-near-sN-0_2600_0.8-e10.png` | 13.6 km from the cloud's axis (about 8 km off its face), the sun to the right, 960 × 540 |
| `best-sN-near-sun-behind.png` | `r7-T-near-sN-300_2600_0.8-e10.png` | the same distance, the sun behind the camera, 30° aside |
| `best-sN-against-the-light.png` | `r7-T-back-sN-60_2600_1-e10.png` | 17 km, against the light, the sun 30° off the view, 648 × 360 |
| `best-sN-far.png` | `r7-T-far-sN-300_2600_1.765-e10.png` | 30 km, the sun behind, 390 × 220 |

What reviewers still found in it: against the light an even bright stroke round every outline, too
little relief between the domes, knobs of one size spread evenly, walls, boxes and pillars in some
groups, every edge equally crisp.

## The target (`target-*`): not the look to aim for

The same recipe traced on the piece's own towers as the world built them on 2026-12-03 (the nearest
tall tower of seed 7, rising 9 km, and of seed 3, rising 11.3 km), from the piece's own cameras:
near 10 to 12 km off the tower's axis, far 40 to 41 km. Every tower within 25 km and the world's sea,
128 m cells near and 256 m far, no shelf, 256 samples, the piece's post copied with its meter.
From `out/tgt-t7near/`, `tgt-t7far/`, `tgt-t3near/`, `tgt-t3far/` (each `tN-0-engine.png`: the name
is the camera's, the frame is the tracer's).

They beat the engine of that day in a blind review (`out/target/review.md`) on shape, and are kept as
the record of that review and for like-for-like work on those towers (`prototype/tools/like.mjs`).
The reviewer found in them light of one peach and beige with no cool shade and low contrast, towers
with one fine scale of billows and few creases, a lower sea of even puffs, and up close interiors
washed out to haze.
