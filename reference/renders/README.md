# Golden-hour light on a cloud, path traced

How light really falls on a cumulus in the piece's own golden hour: a check on whether the piece's light is real, not a
picture to aim for (that is [CLAUDE.md](../../CLAUDE.md) §1). Looked at again on 2026-12-25: with the sun beside they are well lit, gold going
over into cool shade, every turret round; with the sun behind they are flat, one orange glow, less light and dark on
them than on the piece's own clouds; against the light the rims are fine, the shade under them grey and murky. They
stand alone on an even deck, so no sunlit neighbour lights their shade. How cloud is built is the
photographs' to show ([../photos/](../photos/README.md)); of these frames `best-s5-near-sun-beside.png` comes closest to
them in shape. They were made by the prototype's path tracer and copied out of `prototype/out/` (git-ignored, on the author's machine only)
so that a session without that folder can see them. How they were judged:
[the archived plan](../../archive/plan-2026-12-22.md).

The bench's best generated cloud, path traced in the piece's light: round 7's winner (variant T,
`prototype/out/r7-T-*`), the cloud [prototype/README.md](../../prototype/README.md) calls "the best cloud in the path tracer", with
the recipe given there. Seeds 5 and 6, which were never tuned on; 512 samples a pixel; the piece's
sun 7° up and toward −Z, its sky, a flat deck of cloud below. Developed at exposure 10 in place of the
piece's meter: the darker exposures won step 4a's blind review (2026-12-01), 10 best on average
(`prototype/out/s4a-exposure/`, where the same frames are at 8, 12 and the meter too). To the author, at the size
the piece shows it, it can pass as real (2026-11-30).

| file (`s5`, `s6`: the seed) | from `prototype/out/s4a-exposure/` | view |
|---|---|---|
| `best-sN-near-sun-beside.png` | `r7-T-near-sN-0_2600_0.8-e10.png` | 13.6 km from the cloud's axis (about 8 km off its face), the sun to the right, 960 × 540 |
| `best-sN-near-sun-behind.png` | `r7-T-near-sN-300_2600_0.8-e10.png` | the same distance, the sun behind the camera, 30° aside |
| `best-sN-against-the-light.png` | `r7-T-back-sN-60_2600_1-e10.png` | 17 km, against the light, the sun 30° off the view, 648 × 360 |
| `best-sN-far.png` | `r7-T-far-sN-300_2600_1.765-e10.png` | 30 km, the sun behind, 390 × 220 |

What reviewers still found in it: against the light an even bright stroke round every outline, too
little relief between the domes, knobs of one size spread evenly, walls, boxes and pillars in some
groups, every edge equally crisp.
