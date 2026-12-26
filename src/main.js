// Flying at Sunset: a folded paper bird gliding over a sea of clouds at golden hour. Everything is
// procedural: a physically based sky, raymarched clouds upsampled over time, an origami bird of
// translucent paper, a gentle glider.
//
// The start, the main loop (frameStep: input, flight, camera and the world's windows, then the
// frame), the steering hint, a lost device, window.__debug, and P (the pose of the moment, as a view).
// The imports run in the order things
// are set up (CLAUDE.md §6): the world's worker starts first and grows the world around the start
// while the GPU device comes and the shaders compile. The first frame, and in the test mode every
// frame, waits for what it asked the world's worker for; in the test mode each also waits for the
// last frame's probe, so captures repeat exactly.

import { BENCH, params, TEST } from './core/params.js';
import { canvas, COARSE, fail, hintEl, refuse } from './core/page.js';
import { busy as worldBusy, keepPatch, patchAt, patchStats, started } from './core/world.js';
import { device, gpuBytes, gpuState, keptFailed, pipelinesReady, flush, readBuffer, readTexture } from './render/gpu.js';
import { cloudTopAt, seaTopAt, towersNear } from './world/queries.js';
import { growReady, growStats } from './render/grow.js';   // (before the rest of the shaders: the start grows clouds while those compile)
import { generateStatic, P, T } from './render/setup.js';
import { forgetWorld, LEVELS, morph, shiftWorld, TSVL, worldStats } from './render/stream.js';
import { dropGrownSince, growTowers, keepTowers, towersOut, towerStats } from './render/towers.js';
import { seaLacks, seaStats } from './render/seatiles.js';
import { stockReady, stockStats } from './render/stock.js';
import { morphStats } from './render/morph.js';
import { litStats } from './render/trace.js';
import { forgetSunMap, SUNMAPS } from './render/sunmap.js';
import { forgetLight, LIGHT, LIGHT_BAKES, lightJob } from './render/lightgrid.js';
import { R, resize, screenAspect } from './render/targets.js';
import { inCloud, probeBusy, probeData, updateInCloud } from './render/probe.js';
import { PROBE_AT } from './shaders/probe.js';
import { bird_, newBird, updateFlight } from './flight/flight.js';
import { input, levelInput, updateInput } from './core/input.js';
import { cam, startYaw, updateCamera } from './flight/camera.js';
import { placeBird } from './flight/presets.js';
import { firstFrameAgain, frame, render } from './render/frame.js';
import { adaptResolution, DR, settling } from './render/resolution.js';
import { updateBenchmark } from './core/benchmark.js';
import { afterFrame, beforeFrame, runAgain } from './core/capture.js';
import { updateReadout } from './core/readout.js';

for (const why of params.errors) refuse(why);

// ---- hint & main loop
hintEl.innerHTML = COARSE ? 'Touch and drag to steer<small>dive to gather speed · climb to soar</small>'
  : 'Move the mouse to steer<small>dive to gather speed · climb to soar · arrow keys work too</small>';
let hintAt = -1, hintHidden = false;   // hintAt: when the hint came in

let last = -1, clock = 0;
let startWall = -1, stopped = false, looping = true;   // startWall: when the canvas faded in (the hint's clock)
function loop(now) {
  if (stopped || window.__done) { looping = false; return; }
  try { frameStep(now); }
  catch (e) {
    stopped = window.__done = true;
    if (!gpuState.lost) fail('Something went wrong while rendering — ' + (e && e.message || e));
  }
}
let held = false, dtMs = 0, dtStep = 0;   // held: a frame that waits for its world; dtStep: the last step (s)
// The towers in sight, grown (render/towers.js) as fast as the GPU goes: before the first frame, on a slow one for START_MOST
// at most, or until there is a stock for the others to take their shapes from (render/stock.js; the rest while the bird flies), and before each of the tests', as on a GPU that keeps up
const START_MOST = 13000;   // ms
const sleep = ms => new Promise(done => { setTimeout(done, ms); });
async function growAll() {
  const t0 = performance.now();
  // (two slices with the GPU at a time: with one, it stood still while the next was made ready, an eighth of the start)
  for (let last = null; towersOut() && (TEST || !stockReady() || performance.now() - t0 < START_MOST);) {
    keepTowers(bird_.pos[0], bird_.pos[2], bird_.yaw);
    const some = growTowers(30, true);
    flush();
    const done = device.queue.onSubmittedWorkDone();
    await (some ? last : done);
    last = done;
    if (!some && worldBusy()) await sleep(4);
  }
}
let waiting = true;   // for them
let baking = false;   // while the GPU works off the first frame
function frameStep(now) {
  requestAnimationFrame(loop);
  // (tests: each frame waits for the probe of the last one, as if the GPU were always that quick)
  if (TEST && probeBusy()) return;
  // (the first frame bakes the whole world and its light, seconds of the GPU's time: the frames after it wait, or the
  // canvas would fade in on a picture that stands still)
  if (baking) return;
  // (the first frame: once its towers are grown too; what it asks the worker for comes meanwhile)
  if (waiting && held) return;
  // The first frame, and every frame in tests, waits for what it asked the world's worker for
  // (render/stream.js), then bakes all of it; later frames take what has come.
  if (held) {
    if (worldBusy()) return;
    held = false;
  } else {
    const t = now * 0.001;
    let dt = last < 0 ? 1 / 60 : Math.min(t - last, 0.1);
    dtMs = last < 0 ? 1000 / 60 : (t - last) * 1000;   // (last < 0: the first frame, or the first after the tab was hidden)
    last = t;
    if (TEST) dt = params.dt ?? 0.0166;
    clock += dt;
    dtStep = dt;
    if (!resize()) return;   // GPU memory ran out: retrying smaller next frame
    updateInput(dt, clock);
    keepPatch(bird_.pos[0], bird_.pos[2]);
    updateFlight(bird_, params.freeze ? 0 : dt, clock, input, probeData);
    recordPose(clock);
    updateCamera(dt, frame === 0, clock, R.w / R.h, inCloud);
    updateInCloud(dt);
    keepTowers(bird_.pos[0], bird_.pos[2], bird_.yaw);
    if (TEST && !waiting && towersOut()) { waiting = held = true; growAll().then(() => { waiting = false; shiftWorld(cam.pos, frame); held = true; }); return; }
    shiftWorld(cam.pos, frame);
    if ((TEST || frame === 0) && worldBusy()) { held = true; return; }
  }
  if (TEST) beforeFrame();
  render(clock, dtStep);
  if (TEST && !askedFirst) { askedFirst = asked(); grownFirst = growStats.jobs; }
  if (frame === 1) { baking = true; device.queue.onSubmittedWorkDone().then(() => { baking = false; }); }
  // (the canvas fades in once the history has averaged its first 8 frames: before, the clouds'
  // outlines are still jagged, and once their resolution is one this GPU keeps up with)
  if (frame >= 10 && startWall < 0 && (!settling() || frame >= 45)) { canvas.classList.add('on'); startWall = now; }
  // hint, by the wall clock so it behaves the same at any frame rate: in 1.8 s after the bird
  // shows, out 8.2 s after it came in, or once the visitor has steered a while with it there. Each clock starts
  // at what the visitor saw: the first frames bake the world, and on a slow device one of them
  // can take longer than the hint lasts.
  if (!TEST && !BENCH && startWall >= 0) {
    if (hintAt < 0 && now - startWall > 1800) { hintEl.classList.add('on'); hintAt = now; input.activeTime = 0; }
    if (hintAt >= 0 && !hintHidden && (now - hintAt > 8200 || input.activeTime > 3.2)) { hintEl.classList.remove('on'); hintHidden = true; }
  }
  if (frame > 3) adaptResolution(dtMs);
  if (BENCH && startWall >= 0) updateBenchmark(dtMs);   // (once the picture is there, its resolution found)
  updateReadout(dtMs);
  window.__frame = frame;
  if (TEST && afterFrame(clock)) stopped = true;
}

// The test mode's window.__again (core/capture.js): the bird at its start again, among the clouds the page's first frame waited for. They
// alone are kept, as grown (most of a page's time): those grown in flight go, to be grown when the bird comes to them again, and all that is
// baked from them is baked again before the first frame, as on a new page. Not once the bird has flown so far that others were asked for.
let grownFirst = 0, askedFirst = '';
const asked = () => [towerStats.asked, seaStats.asked, patchStats.asked].join();
function again(run) {
  if (asked() !== askedFirst) return false;
  runAgain(run);
  birdAtStart(); levelInput();
  dropGrownSince(grownFirst); forgetWorld(); forgetSunMap(); forgetLight(); firstFrameAgain();
  poses.length = 0;
  last = -1; clock = 0; stopped = false;
  if (!looping) { looping = true; requestAnimationFrame(loop); }
  return true;
}
if (TEST) window.__again = again;

// GPU reset (driver update, sleep): rebuild everything by reloading, once a GPU is there again. Only if the picture had
// been there for a while: a GPU lost over the start's heavy work would be lost over it again after every reload, for good.
// (Tests never reload: a lost device fails them.)
device.lost.then(async info => {
  stopped = true;
  if (TEST) window.__error = `the GPU device was lost (${info.reason}): ${info.message}`;
  window.__done = true;
  if (TEST || info.reason === 'destroyed') return;
  const a = navigator.gpu && startWall >= 0 && performance.now() - startWall > 10000 ? await navigator.gpu.requestAdapter().catch(() => null) : null;
  if (a) location.reload(); else fail('The graphics device stopped working. Please reload the page.');
});
document.addEventListener('visibilitychange', () => { last = -1; });
window.__debug = {
  bird: bird_, cam, R, seaTopAt, cloudTopAt, towersNear, input, DR, LEVELS, TSVL, SUNMAPS, LIGHT, LIGHT_BAKES, lightJob, worldStats, patchStats, towerStats, seaStats, stockStats, morph, morphStats, seaLacks, growStats, litStats, device, T, readTexture,
  // (struct Probe, each field its vec4f; struct Ambient and struct Exposure, chunks/ambient.wgsl and exposure.wgsl)
  probe: async () => {
    const b = Array.from(await readBuffer(T.probe)), a = Array.from(await readBuffer(T.amb));
    const e = Array.from(await readBuffer(T.expo));
    return { ...Object.fromEntries(Object.entries(PROBE_AT).map(([k, o]) => [k, b.slice(o, o + 4)])),
      amb: { up: a.slice(0, 3), sunSide: a.slice(4, 7), antiSun: a.slice(8, 11) }, expo: { high: e[0], asked: e[1], gain: e[2], exposure: e[3], mean: e.slice(4, 7) } };
  },
};
// P: the bird's pose as a view for tools/views.js, logged and copied (how a moment seen in flight
// reaches a session, in the deployed piece too). The pose from POSE_LEAD before the key: a capture's
// still comes 12 frames of the test's time step after the pose it starts from, so it lands on the
// moment (the flight in between unsteered).
const POSE_LEAD = 12 * 0.0166, poses = [];
function recordPose(t) {
  poses.push([t, ...bird_.pos, bird_.yaw, bird_.gamma, bird_.bank, bird_.speed]);
  while (poses.length > 1 && poses[1][0] <= t - POSE_LEAD) poses.shift();
}
addEventListener('keydown', e => {
  if (e.code !== 'KeyP' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !poses.length) return;
  const r = (v, d) => +v.toFixed(d);
  const [, x, y, z, yaw, pitch, bank, speed] = poses[0];
  const pose = [r(x, 1), r(y, 1), r(z, 1), r(yaw, 4), r(pitch, 4), r(bank, 4), r(speed, 1)].join(',');
  const world = ['seed', 'towers', 'weather'].filter(k => params[k] !== null).map(k => `, ${k}: '${params[k]}'`).join('');
  const entry = `{ name: 'new-view', params: { pose: '${pose}'${world} }, brief: '' },`;
  console.log(entry);
  // (the clipboard API wants a secure context: from file://, a selected textarea)
  const fallback = () => {
    const a = document.createElement('textarea');
    a.value = entry;
    a.style.cssText = 'position:fixed;opacity:0';
    document.body.append(a);
    a.select();
    try { document.execCommand('copy'); } catch (_) { /* the log has it */ }
    a.remove();
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(entry).catch(fallback); else fallback();
});
// A promise that fails unheard would leave a blank or frozen page: say so instead.
addEventListener('unhandledrejection', e => {
  if (!gpuState.lost && !window.__error) fail('Something went wrong — ' + (e.reason && e.reason.message || e.reason));
});
// The start: the shaders compile in parallel without blocking the page, while the worker grows the
// world around the start and looks for ?preset's place; then the bird is placed and its clouds begin to grow; once all is compiled and the domes around
// the bird are at hand (core/world.js), the static data is generated and the flight starts. (If what the
// modules made as they loaded ran out of GPU memory, every frame would draw nothing: say so.)

const start = await started;
if (start.pose?.refused) refuse(start.pose.refused);
function birdAtStart() {
  Object.assign(bird_, newBird(start.sea0, startYaw(screenAspect())));
  placeBird(bird_, start.pose?.refused ? null : start.pose, params.pose);
}
birdAtStart();
// (the towers in sight grow meanwhile, on a GPU that has nothing else to do, from when the shaders for it are there: the trace's take a second longer)
const grown = (async () => { while (!growReady() || !P.stockIn.pipe) await sleep(5); await growAll(); })();
try { await pipelinesReady(); } catch (e) { fail('Shader error — ' + e.message); throw e; }
await patchAt(bird_.pos[0], bird_.pos[2]);
if (await keptFailed()) {
  fail(`Out of GPU memory: the piece needs about ${Math.round(gpuBytes() / 1e6)} MB of it to start, and more for the screen. Closing other tabs or apps may help.`);
} else {
  grown.then(() => { waiting = false; });
  try { generateStatic(); } catch (e) { fail('Something went wrong while starting — ' + (e && e.message || e)); throw e; }
  requestAnimationFrame(loop);
}
