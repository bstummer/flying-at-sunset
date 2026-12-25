# Making a frame and the start cheaper (2026-12-25)

What was measured, on the NVIDIA laptop (GTX 1660 Ti), at the author's screen size: a canvas of 3053×1474, the clouds at 0.16 of it
(115,000 rays), level flight. GPU ms a frame, `start`:

| pass | before | after |
|---|---|---|
| tiles + find (where rays first meet a cloud) | 2.05 | 1.9 |
| the clouds' march and light | 7.75 | 2.95 |
| upsampling | 1.1 | 1.1 |
| bloom, rays, final | 1.1 | 1.1 |
| probe, bird | 0.2 | 0.2 |
| all | 12.2 | 7.2 |

The clouds' passes together in other views: `tower` 9.6 to 4.6, `close` 10.1 to 4.4, `high2` 8.1 to 4.6, `away` 9.8 to 5.0, `entry` (in cloud) 14.7 to 7.7. Live, the
resolution takes what is saved: 60 fps before and after, the clouds' scale in the median of 45 s 0.244, not 0.167: twice the rays. The first picture after 13.9 s, not 17.7
(loading the page included).

## What helped

- **The trace in passes** (`render/trace.js`; 7.75 to 3.2 ms). With parts switched off, the light march took 4.2 ms of the trace and `facing` 1.7, the march itself
  2.3. The colour of a ray is linear in its lit samples' light, so the march only lists them, with how much of each the ray takes, and compute passes light the
  list: 380,000 samples in 0.55 ms, `facing` in 0.13. The picture is the same but for one thing: in the old shader a sample deep in cloud (under
  15% light left, where the skin isn't looked up) took the domes' `lumps` that the light march had left in a global: patches with hard edges. It now takes the march's own.
- **The dome tile at 6 cells a side, not 8** (96³, 1 MB, not 2; `DOME_TILE`): the GPU's cache is 1.5 MB. Every pass that draws the skin got a tenth to a quarter
  cheaper, the light's density bake of the near level three times. The billows lie elsewhere; of a kind, and as fine. 4 cells gained no more. Grain in flight the same
  (`horizon`: 0.6 and 0.5% of the pixels at far edges, 1.8 and 1.9 in a turn).
- **The light's bake** (2.0 to 1.0 s for all four levels): the gather reads the cells' light from a texture, blended by the sampler, not from eight cells of two buffers
  by hand (the same light within 0.2%); and the later solves, which go on from the last answer, take 40, 40 and 60 sweeps, not 100 each (within 0.4% in 99 cells of 100).
  In flight the near level's takes half as long.
- **The start** (16.9 to 13.7 s to the first picture): growing begins once its own shaders are compiled, which are asked for first (0.7 s after loading, not 2.7), and two slices
  of it are with the GPU at a time, so that it never waits for the next.

## What didn't

- Threads that take the next ray as soon as theirs ends (find): no quicker. Rays side by side and in step share what they read.
- The rays still on their way after 24 strides packed together in a second pass (find): bit for bit the same picture, and the same time. The late strides are dear
  for what they read, not for the threads that wait.
- Tiles of 2×2 rays after those of 8×8: what find saved, they took.
- Tighter bounds for when a stride may leave out the finest domes; the array of the domes' weights as selects; loops unrolled: nothing.
- The volumes copied into textures that are only read: 3%. How lively the air was, at a quarter of the cells: 4%. The upsampling's 3×3 neighbourhood worked out once a ray:
  0.2 ms of 1.1, for 30 MB. Not taken: small.
- 16 directions, not 32, in the light's first two gathers: up to 38% off.

## Left

- Where the start's time goes now: 9.5 s of growing (4.2 s the towers' coarse runs, 3.4 s two near towers' fine ends, 1.9 s the sea), then 1 s of the near level's bake (its upper layers,
  empty but where towers stand, could be skipped: 0.4 s at most) and 1 s of light.
- The simulation is bound by its texture reads: `vel2`, the dearest pass, takes about what its 60 reads a cell must.
