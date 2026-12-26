// The test mode (?test, CLAUDE.md §7): what tools/screenshot.js, tools/flights.js and
// tools/checks.js rely on
//
// main.js steps the page at a fixed time step (?dt) and makes each frame wait for its world and for
// the last frame's probe, so renders repeat exactly. Here: the `frames`th frame is copied out of the
// canvas texture and handed over as a PNG data URL (window.__png); with ?keep=K&every=S, K frames S
// apart from it on (window.__frames, the first the same as __png); then window.__done once the GPU
// is done. window.__again(run) then renders the page's start once more among the clouds it has grown (main.js, again), with other
// parameters of a run (?frames, dt, freeze, keep, every, jit: params.js): the same images, byte for byte, as a new page's, where growing
// them takes most of the time. false, and nothing is rendered: the bird has flown too far since (it takes a new page). ?log keeps a row per frame of the flight (window.__log, the columns at afterFrame);
// ?script steers by one of ROUTES (tools/flights.js, the flight check), and without ?live nothing
// else steers.

import { params, setRun, TEST } from './params.js';
import { refuse } from './page.js';
import { input } from './input.js';
import { DEG } from '../math.js';
import { device, enc } from '../render/gpu.js';
import { captureNext, frame } from '../render/frame.js';
import { probeData } from '../render/probe.js';
import { gpuTimer } from '../render/timing.js';
import { seaTopAt, towerDistAt } from '../world/queries.js';
import { bird_ } from '../flight/flight.js';
import { cam } from '../flight/camera.js';

// The run: the frame handed over first, how many and how far apart, and the index of the last frame rendered
const runOf = () => { const first = (params.frames ?? 24) - 1, keep = params.keep ?? 1, every = params.every ?? 1; return { first, keep, every, last: first + (keep - 1) * every }; };
let run = runOf();

// The scripted flights (tools/flights.js, the flight check): steer(t) gives [right, up] in -1..1
// at t seconds. reach: on from the start into the first tower's rising air, until its flank is near (by its
// column: a climb begun at the first whiff, beside a heap of the sea three kilometres off, circled in still air), then a held climb in it, circling (its time to the flank and to
// the head: tools/flights.js).
let felt = null;
const ROUTES = {
  dive: (t) => [0, t > 1 && t < 9 ? -1 : 0],
  climb: (t) => [0, t > 1 && t < 12 ? 1 : 0],
  turn: (t) => [t > 1 && t < 12 ? 1 : 0, 0],
  weave: (t) => [Math.sin(t * 0.7), 0.4 * Math.sin(t * 0.45)],
  divedeep: (t) => [0, t > 0.5 ? -1 : 0],
  holddive: () => [0, -1],
  reach: (t) => {
    if (felt === null && bird_.lift > 12 && towerDistAt(...bird_.pos) < 700) felt = t;
    return felt === null ? [0, 0] : [0.35, 1];
  },
};
const still = () => [0, 0];
if (TEST && !params.live) {
  const route = params.script === null ? still : Object.hasOwn(ROUTES, params.script) ? ROUTES[params.script] : null;
  if (!route) refuse(`no route "${params.script}" (?script=${Object.keys(ROUTES).join('|')})`);
  input.script = route ?? still;
}

// Once a frame, before it renders: a frame to hand over is copied out as it is drawn.
export function beforeFrame() {
  const kept = frame - run.first;
  if (kept >= 0 && kept % run.every === 0 && kept / run.every < run.keep) captureNext(captureImage);
}

// Once a frame, after it rendered: the flight log's row (t, x, alt, z, speed, bank, γ, yaw, sea
// top, the probe's distance to the cloud at the bird, camera roll, fov, the rising air, the probe's
// distance to the sea's billows the floor keeps; angles in degrees). True once the last frame is
// rendered.
export function afterFrame(clock) {
  if (params.log) {
    (window.__log = window.__log || []).push([+clock.toFixed(3), +bird_.pos[0].toFixed(1), +bird_.pos[1].toFixed(1), +bird_.pos[2].toFixed(1),
      +bird_.speed.toFixed(2), +(bird_.bank / DEG).toFixed(1), +(bird_.gamma / DEG).toFixed(2), +(bird_.yaw / DEG).toFixed(1),
      +seaTopAt(bird_.pos[0], bird_.pos[2]).toFixed(0), probeData ? +probeData[2].toFixed(0) : null, +(cam.roll / DEG).toFixed(1), +(cam.fov / DEG).toFixed(1), +bird_.lift.toFixed(2),
      probeData ? +probeData[3].toFixed(0) : null]);
  }
  return frame > run.last;
}

// Another run (its parameters, as a query: params.js, setRun), from the first frame on
export function runAgain(query) {
  setRun(query);
  run = runOf(); felt = null; handed.length = 0;
  window.__done = false;
  window.__png = window.__frames = window.__log = undefined;
}

// The frames handed over, in order. (Encoded after the frame's last pass; the returned function
// runs once the frame is submitted.)
const handed = [];
function captureImage(tex) {
  captureNext(null);
  const n = handed.push(null) - 1;
  const w = tex.width, h = tex.height, row = Math.ceil(w * 4 / 256) * 256;
  const buf = device.createBuffer({ size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  enc().copyTextureToBuffer({ texture: tex }, { buffer: buf, bytesPerRow: row }, [w, h]);
  return () => buf.mapAsync(GPUMapMode.READ).then(async () => {
    const src = new Uint8Array(buf.getMappedRange()), px = new Uint8ClampedArray(w * h * 4);
    const bgra = tex.format.startsWith('bgra');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * row + x * 4, o = (y * w + x) * 4;
      px[o] = src[i + (bgra ? 2 : 0)]; px[o + 1] = src[i + 1]; px[o + 2] = src[i + (bgra ? 0 : 2)]; px[o + 3] = 255;
    }
    buf.unmap(); buf.destroy();
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
    handed[n] = c.toDataURL('image/png');
    if (handed.length < run.keep || handed.includes(null)) return;
    window.__frames = handed;
    window.__png = handed[0];
    if (gpuTimer) await gpuTimer.settled();
    await device.queue.onSubmittedWorkDone();
    window.__done = true;
  }, e => { window.__error = 'capture failed: ' + e.message; });
}
