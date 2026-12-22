# Clouds grown by a simulation

The way forward (the author, 2026-12-22): clouds grown by simulating moist air, in place of turrets put together from
ellipsoids under packed domes, which read as computer generated whatever their light. Here: a cloud grown on the GPU, and that
cloud drawn by the engine, clean and at 60 fps. None of it is in `src/` yet.

- `sim.js`: the simulation, in a page on WebGPU: warm damp patches at the ground, rising, condensing, warmed by it, dry air
  mixed in (Boussinesq, staggered grid, MacCormack advection, a multigrid projection). 192 x 224 x 192 cells of 46 m: 333 steps
  of 4 s in 9 s of the GTX 1660 Ti; at 70 m cells 3 s.
  - What shapes a tower: strong patches in the middle, fed again and again (`main`, `every`, `taper`), and a **foot** of weaker,
    broader ones around it that live to the end (`foot`, `footup`): without it a wide top stands on a thin stem. How high it
    goes: the air's stability (`gamma`) and damp (`q`, `qh`).
  - Small eddies are stirred in only at the cloud's edge (`stir`). Stirred all through, stronger than the cloud's own
    buoyancy, they tore it into loops, holes and scraps.
- `run.mjs`: runs it headless; pictures of a quick renderer, a density volume for the path tracer (`out=[y0,ny]`, then
  `render.mjs paths --light piece --volume`), or the raw fields (`raw=1`).
- `sdf.mjs`: the raw fields to a distance field and the air's liveliness, 8 bits each (3 s): `simcloud.js`, which the patched engine
  holds. Cracks and air pockets are filled, what is thinner than the engine's cells can hold is left out (a ball rolled along
  the inside: round bulges, sharp creases), and scraps are dropped.
- `engine.patch`, `lab.js`: the engine as it drew them (against the `src/` of the commit that changed this folder last):
  - the near level at 64 m cells (its fineness costs the trace nothing), the simulated cloud put into the bake after the billows
    (`billows-out.wgsl`, `simAt`), on it the domes under ~200 m, whole;
  - a new light for every cloud: relief only where sunlight soaks in, more on large billows than on small, faint with the sun
    behind the camera; cooler shade; never less than the sky's own light; a sharpened picture;
  - the trace in two: where each ray first meets a cloud is found by a small compute pass (`find.wgsl`, from a march a block of
    8 x 8 rays: `find-tiles.wgsl`), then the trace lights it from there. The domes' tile in one channel (`dome-one.wgsl`).
  - `lab.js` places the test clouds.

```
cd prototype/sim
node run.mjs ../out/sim/t44 n=[192,224,192] dx=46 steps=333 at=[] dt=4 small=0 conf=0.05 stir=0.5 main=20 spread=1500 every=42 taper=0.4 shear=3 foot=22 footup=0.7 seed=44 'k={"gamma":4.0,"q":13.2,"qh":2300,"top":8800}' raw=1
node sdf.mjs ../out/sim/t44 20 190 simcloud.js 40 60
```

To build it: a copy of the repo without `.git`, there `patch -p0 < prototype/sim/engine.patch`, `simcloud.js` into `src/`, a
`src/labblobs.js` of `export const BLOBS = {};`, then Vite. `?labsim=8400,-3300,1700,20,30000` puts the cloud into the game's
world, `?lab=0:0:2600:0.8:54:4700` alone on a flat sea.

What it costs, on the GTX 1660 Ti at 2183 x 1054, the tower ahead, clouds at 0.25: 7.2 ms a frame (12.5 before the trace was split and
the rays' steps mended, the shipped engine without the cloud 5.2). In flight the clouds hold 0.3 of the canvas's resolution at 60 fps
(0.22 before; the shipped engine 0.32).

What is open, first things first:
- **Many clouds**: grown in the background well before the bird gets there, each its own (no kit); how the weather asks for one (where, how
  tall, how old); far towers from coarser runs. The GPU's result may differ a little from device to device.
- **The shape**: now and then a tower is still wider on top than in its middle (seed 44 from the south); at 2 to 4 km the bulges are
  smooth, like potatoes, where a photograph has smaller ones on them; every edge is equally crisp, nothing frays.
- **The light**: bulges in shade beside lit ones stand out as flat dark discs.
- **Memory**: a 64 m near level takes some 350 MB.
- **The CPU's world** (flight floor, towers' summaries, tests) must learn the shape from the simulation, or bound it.
- **The sea**, the same way: its heaps are still the old ones.
