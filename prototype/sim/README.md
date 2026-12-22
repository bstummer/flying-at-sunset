# Clouds grown by a simulation

The way forward (the author, 2026-12-22): clouds grown by simulating moist air, in place of turrets put together from
ellipsoids under packed domes, which read as computer generated whatever their light. Here: a cloud grown on the GPU, and that
cloud drawn by the engine, clean and at 60 fps. None of it is in `src/` yet.

- `sim.js`: the simulation, in a page on WebGPU: warm damp patches at the ground, rising, condensing, warmed by it, dry air
  mixed in (Boussinesq, staggered grid, MacCormack advection, a multigrid projection). 192 x 208 x 192 cells of 60 m: 345 steps
  of 4 s in 9 s of the GTX 1660 Ti.
  - What shapes a tower: strong patches in the middle, fed again and again (`main`, `every`, `spread`, `girth`), and a **heap** of
    weaker ones around it that live to the end, more on one side (`foot`, `near`, `far`, `side`, `footup`). How high it goes: the
    air's stability (`gamma`) and damp (`q`, `qh`).
  - What made towers top-heavy: a plume widens as it climbs, by about a fifth of its height a side, so the core has to be slim; and the
    air it lifts sinks again in the box beside it, warm and dry, and eats the foot: the box has to be wide (11.5 km; at 8.8 the foot shrank
    from 7 km to 4.5 in the last quarter). `widths=[345]` prints how top-heavy a tower is from two sides: 1.03 to 1.23 on four unpicked
    seeds (51 to 54), up to 1.4 before.
  - Small eddies are stirred in only at the cloud's edge (`stir`). Stirred all through, stronger than the cloud's own
    buoyancy, they tore it into loops, holes and scraps.
- `run.mjs`: runs it headless; pictures of a quick renderer, a density volume for the path tracer (`out=[y0,ny]`, then
  `render.mjs paths --light piece --volume`), or the raw fields (`raw=1`).
- `sdf.mjs`: the raw fields to a distance field and the air's liveliness, 8 bits each (3 s): `simcloud.js`, which the patched engine
  holds. Cracks and air pockets are filled, what is thinner than the engine's cells can hold is left out (a ball rolled along
  the inside: round bulges, sharp creases), and scraps are dropped.
- `engine.patch`, `lab.js`: the engine as it drew them (against the `src/` of the commit that changed this folder last):
  - the near level at 64 m cells (its fineness costs the trace nothing), the simulated cloud put into the bake after the billows
    (`billows-out.wgsl`, `simAt`);
  - on it the domes under ~200 m, the smaller the shallower (1, 0.8, 0.6, 0.4 of their size's height; all equally steep they were
    rubble), each on the surface the larger have made, in the hollows too, their sizes and heights varying from place to place (else
    popcorn from afar), without the alligator noise (it crumpled them);
  - on it the light by how the cloud faces up and toward the sun at three scales, lobes of ~600 m most, the billows least and less far off
    and in shade (`faces`, trace.wgsl). The light grid's cells are 128 m, so without this every billow had one light all round: potatoes;
  - a new light for every cloud: relief only where sunlight soaks in, more on large billows than on small, faint with the sun
    behind the camera; cooler shade; never less than the sky's own light; a sharpened picture;
  - the trace in two: where each ray first meets a cloud is found by a small compute pass (`find.wgsl`, from a march a block of
    8 x 8 rays: `find-tiles.wgsl`), then the trace lights it from there. The domes' tile in one channel (`dome-one.wgsl`).
  - `lab.js` places the test clouds.

```
cd prototype/sim
node run.mjs ../out/sim/g51 n=[192,208,192] dx=60 steps=345 at=[] widths=[345] dt=4 small=0 conf=0.05 stir=0.5 main=18 spread=900 every=46 girth=0.75 taper=0.5 shear=3 foot=34 near=1100 far=3700 footup=0.95 seed=51 'k={"gamma":3.9,"q":13.4,"qh":2400,"top":8800}' raw=1
node sdf.mjs ../out/sim/g51 15 150 simcloud.js 50 75
```

To build it: a copy of the repo without `.git`, there `patch -p0 < prototype/sim/engine.patch`, `simcloud.js` into `src/`, a
`src/labblobs.js` of `export const BLOBS = {};`, then Vite. `?labsim=8400,-3300,1700,20,30000` puts the cloud into the game's
world, `?lab=0:0:2600:0.8:54:4700` alone on a flat sea.

What it costs, on the GTX 1660 Ti at 2183 x 1054, clouds at 0.25: about 8 ms a frame with the tower ahead, 9.3 where it fills the frame
(the shipped engine without the cloud, tower's place ahead: 5.2). In flight the clouds hold 0.28 of the canvas's resolution at 60 fps (the shipped
engine 0.32).

What is open, first things first:
- **Many clouds**: grown in the background well before the bird gets there, each its own (no kit); how the weather asks for one (where, how
  tall, how old); far towers from coarser runs. The GPU's result may differ a little from device to device.
- **The shape**: every edge is equally crisp, nothing old frays or dissolves; a few heads end in a small point.
- **The light**: from afar some bulges in shade beside lit ones still stand out as dark discs.
- **Memory**: a 64 m near level takes some 350 MB.
- **The CPU's world** (flight floor, towers' summaries, tests) must learn the shape from the simulation, or bound it.
- **The sea**, the same way: its heaps are still the old ones.
