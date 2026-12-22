# Clouds grown by a simulation

The way forward (the author, 2026-12-22): clouds grown by simulating moist air, in place of turrets put together from
ellipsoids under packed domes, which read as computer generated whatever their light. Here is the first evening of it: a
cloud grown on the GPU, and that cloud drawn by the engine. None of it is in `src/` yet.

- `sim.js`: the simulation, in a page on WebGPU: warm damp patches at the ground, rising, condensing, warmed by it, dry air
  mixed in (Boussinesq, staggered grid, MacCormack advection, a multigrid projection, a push of small turbulence). 192 x 224 x 192
  cells of 46 m: 333 steps of 4 s in 9 s of the GTX 1660 Ti; at 70 m cells 3 s.
- `run.mjs`: runs it headless; pictures of a quick renderer, a density volume for the path tracer (`out=[y0,ny]`, then
  `render.mjs paths --light piece --volume`), or the raw fields (`raw=1`).
- `sdf.mjs`: the raw fields to a distance field and the air's liveliness, 8 bits each (1 s): `simcloud.js`, which the patched engine holds.
- `engine.patch`, `lab.js`: the engine as it drew them (a scratch copy of `src/`, against the commit that added this folder): the near level at
  64 m cells, the simulated cloud put into the bake after the billows (`billows-out.wgsl`, `simAt`), on it only the domes under
  ~200 m, and a new light for every cloud: relief only where sunlight soaks in, more on large billows than on small, faint with the
  sun behind the camera; cooler shade; a sharpened picture. `lab.js` also places the test clouds.

```
cd prototype/sim
node run.mjs ../out/sim/q12 n=[192,224,192] dx=46 steps=333 at=[] dt=4 conf=0.02 stir=1.0 main=22 spread=2100 every=38 small=10 shear=3 seed=12 'k={"gamma":4.4,"q":13.0,"qh":2500,"top":8500}' raw=1
node sdf.mjs ../out/sim/q12 20 190
```

What is open, first things first:
- **Cost**: the trace takes about twice what it did (32 ms a frame at 1920 x 1080 and 0.35 with the cloud filling the frame); a 64 m near
  level takes some 350 MB.
- **Faults**: horizontal smears along thin edges (what is thinner than two cells can't be held at 64 m), dark specks, scraps like pebbles.
- **Many clouds**: grown in the background well before the bird gets there, each its own (no kit); how the weather asks for one (where, how
  tall, how old); far towers from coarser runs. The GPU's result may differ a little from device to device.
- **The CPU's world** (flight floor, towers' summaries, tests) must learn the shape from the simulation, or bound it.
- **The sea**, the same way: its heaps are still the old ones.
