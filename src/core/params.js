// URL parameters: every one the page reads, read here and nowhere else (CLAUDE.md §7)
//
// parseParams(search) is pure (tests/params.test.js); `params` holds the page's own. A switch is
// true when it is there at all (?test, ?test=); any other parameter is null when missing or blank,
// and the module that reads it keeps its default next to what it tunes. A value not of its kind
// (?seed=abc, ?frames=0) or a name the page doesn't know (?preest=tower) is left out and named in
// `params.errors`, which main.js refuses (core/page.js): in the test mode that fails the capture, so
// a typo can't render something else in silence.
//
// Every parameter, its default, and the module that reads it:
//   modes      test (core/capture.js); bench (core/benchmark.js) and debug (core/readout.js), both
//              off in the test mode
//   the world  seed (7: world/noise.js), towers (1: the density of convective cells, world/cells.js),
//              weather (rx,rz,sx,sz: how far the restless air and the cells' grids are moved against
//              the sea, in place of the spawn draw's choice, world/cells.js), sun (7: the sun's
//              height in degrees, constants.js)
//   the bird   preset (a test view), pose (x,y,z[,yaw,pitch,bank,speed]): where it starts,
//              flight/presets.js
//   the look   view (0; 1..5: what goes into the final image), dbg (0; 1..7: the cloud debug views,
//              also render/setup.js), raw (each frame's own trace, upsampled without the history:
//              what a frame alone gives), nobird (the world without the bird: the prototype's
//              frames to set beside its path tracer's), tm (1: hue-preserving filmic, 0: ACES),
//              con (1.07: contrast), haze (2.6e-5), exp (14: the base exposure), rays (0.18), veil (0.03:
//              the lens's veiling glare), bloom (0.09), bloomw (0.6: each coarser level's weight),
//              bclamp (3000): render/frame.js
//   benchmark  benchSeconds (8), benchWarmup (2): core/benchmark.js
//   test mode  dt (0.0166), freeze: main.js; frames (24), keep (1), every (1), log, live, script:
//              core/capture.js; w (960), h (540), scale (0.5): render/targets.js; closeup
//              (right,up,forward): flight/camera.js; cpuprof: render/timing.js; jit (0: the frame
//              the jitter sequences start at, render/frame.js: two renders of one flight that
//              differ only in their noise, tools/measure.js); allgrown (every
//              tower the levels' windows hold is grown before a frame, not only those in sight); nogrid (no light grid, whose bake takes
//              a software GPU, CI's, tens of minutes: render/lightgrid.js)

const flag = { flag: true };
const text = { read: (raw) => raw, kind: 'text' };
const number = (min, max, { whole = false } = {}) => ({
  read: (raw) => {
    const v = Number(raw);
    return Number.isFinite(v) && (!whole || Number.isInteger(v)) && v >= min && v <= max ? v : undefined;
  },
  kind: `a ${whole ? 'whole ' : ''}number from ${min} to ${max}`,
});
const numbers = (least, most) => ({
  read: (raw) => {
    const v = raw.split(',').map((s) => (s.trim() === '' ? NaN : Number(s)));
    return v.length >= least && v.length <= most && v.every(Number.isFinite) ? v : undefined;
  },
  kind: `${least} to ${most} numbers, separated by commas`,
});

const INT32 = 2 ** 31;
export const PARAMS = {
  test: flag, bench: flag, debug: flag,
  seed: number(-INT32, INT32 - 1, { whole: true }), towers: number(0, 100), sun: number(1, 60), weather: numbers(4, 4),
  preset: text, pose: numbers(3, 7),
  view: number(0, 5, { whole: true }), dbg: number(0, 7, { whole: true }), raw: flag, nobird: flag, tm: number(0, 1, { whole: true }),
  con: number(0, 10), haze: number(0, 1), exp: number(0, 1e6), rays: number(0, 100), veil: number(0, 1),
  bloom: number(0, 1), bloomw: number(0, 0.99), bclamp: number(0, 1e9),
  benchSeconds: number(0.05, 600), benchWarmup: number(0, 600),
  dt: number(0, 1), frames: number(1, 1e6, { whole: true }), keep: number(1, 1000, { whole: true }),
  every: number(1, 1000, { whole: true }), freeze: flag, log: flag, live: flag, script: text,
  w: number(1, 8192, { whole: true }), h: number(1, 8192, { whole: true }), scale: number(0.01, 1),
  closeup: numbers(3, 3), cpuprof: flag, jit: number(0, 1023, { whole: true }), nogrid: flag, allgrown: flag,
};

export function parseParams(search) {
  const q = new URLSearchParams(search);
  const out = { errors: [] };
  for (const [name, spec] of Object.entries(PARAMS)) {
    if (spec.flag) { out[name] = q.has(name); continue; }
    const raw = (q.get(name) ?? '').trim();
    const value = raw === '' ? null : spec.read(raw);
    if (value === undefined) out.errors.push(`?${name}=${raw}: must be ${spec.kind}`);
    out[name] = value ?? null;
  }
  for (const name of new Set(q.keys())) if (!Object.hasOwn(PARAMS, name)) out.errors.push(`?${name}: no such URL parameter`);
  out.bench &&= !out.test;
  out.debug &&= !out.test;
  out.nogrid &&= out.test;
  out.allgrown &&= out.test;
  return out;
}

// The parameters of one run of the test mode, which window.__again (core/capture.js) may set anew: `search`'s in place of the page's
// own (`page`: the page's query), those it doesn't name as the page has them. Throws for any other, and for a value not of its kind.
const OF_A_RUN = ['dt', 'freeze', 'frames', 'keep', 'every', 'jit'];
export function runParams(page, search) {
  const own = parseParams(page), q = parseParams(search), named = [...new URLSearchParams(search).keys()];
  const other = named.filter((name) => !OF_A_RUN.includes(name));
  if (other.length) throw new Error(`a run can't set ${other.join(', ')}: only ${OF_A_RUN.join(', ')}`);
  if (q.errors.length) throw new Error(q.errors.join('; '));
  return Object.fromEntries(OF_A_RUN.map((name) => [name, named.includes(name) ? q[name] : own[name]]));
}

// (Node has no location: there the tools set one, tools/world/load.js, or every value is missing.
// The world's worker has one, its blob: URL, without the page's query: the page hands the query over
// as the worker's name, which it has before its first module runs: core/world.js.)
const search = globalThis.WorkerGlobalScope ? globalThis.name : globalThis.location?.search;
export const params = parseParams(search ?? '');
export const setRun = (run) => { Object.assign(params, runParams(search ?? '', run)); };
export const TEST = params.test, BENCH = params.bench;
