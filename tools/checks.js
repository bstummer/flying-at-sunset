// Behaviour checks of the built page, beyond its stills: CHECKS below, each with what it holds the
// piece to. A check fails on a broken promise of the piece, and on any problem the page's watcher
// hears (tools/browser.js: errors, a lost device, a network request, a crash, a timeout).
//
//   node tools/checks.js [names...] [--gl auto|hardware|swiftshader]     into screenshots/checks/
//   (tools/screenshot.js --checks runs them all after a capture, into <label>/checks/: npm run verify)
//
// Two at a time, in CHECKS' order (the longest first); player and benchmark last, alone: they time
// the page by the wall clock, and pages drawing side by side wait for each other's frames. The
// steering checks run ?test&live (a fixed time step, input read as in normal use), with thresholds
// far below what the page does: they catch what is broken, not tuning.
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertFreshBuild, launch, pageUrl, pool, ROOT, testRender, until, watchdog, watchPage } from './browser.js';
import { flyAll, FLIGHTS, LOG } from './flights.js';
import { decodePng } from './png.js';
import { SM_ROOT } from '../src/constants.js';
import { parseParams } from '../src/core/params.js';

const AT_ONCE = 2;
const LIVE = { test: '', live: '', log: '', w: '64', h: '36', scale: '0.3', dt: '0.05', frames: '100000' };

export const CHECKS = [
  { name: 'streaming', what: 'flying 8 km streams in the same world volumes a fresh start at that place bakes', run: checkStreaming },
  { name: 'top-speed', what: 'flying level at top speed, the domes around the bird come before it reaches their edge: the page never grows the world itself', run: checkTopSpeed },
  { name: 'bakes', what: 'flying on for minutes in a browser that gives no GPU times (the bakes take longest there): the world goes on being baked', run: checkBakes },
  { name: 'turn-around', what: 'turning around right after the start: every cloud has a grown shape, and goes over to its own slowly, to just what a bake of it gives', run: checkTurnAround },
  { name: 'flight', what: 'scripted flights: dives gain speed, climbs trade it for height, turns bank, the bird is kept from sinking deep into the sea', run: checkFlight },
  { name: 'steering', what: 'mouse, keys and touch bank, climb and dive the bird, and letting go levels it out', run: checkSteering },
  { name: 'reproducible', what: 'a capture renders the same, byte for byte, every time, and handing over more frames changes it not at all', run: checkReproducible },
  { name: 'out-of-memory', what: 'GPU memory running out for what never changes, at start, on a resize and for good: the page says so, retries smaller, keeps running, or says so', run: checkOutOfMemory },
  { name: 'volumes', what: 'the baked world volumes: no NaNs, no cloud cut off at a volume\'s ceiling, the sun map baked, within 0..1 and its second channel the root of its first', run: checkVolumes },
  { name: 'light', what: 'the light grid: every level baked, its light finite and in bounds, the levels alike where they hold the same clouds; the air\'s shade: more of it the farther one looks', run: checkLight },
  { name: 'soft-tops', what: 'low over soft cloud tops in a large window, where a ray leaves the most lit samples: every one gets its light, no strip of the frame stays black', run: checkSoftTops },
  { name: 'pointer-and-keys', what: 'the pointer leaving levels out; Cmd/Ctrl shortcuts don\'t steer; Meta clears held keys; P logs the moment\'s pose as a view', run: checkPointerAndKeys },
  { name: 'errors', what: 'the tools hear what nothing on screen shows: a WebGPU validation error, a lost device', run: checkErrors },
  { name: 'player', what: 'as a visitor sees it: the canvas fades in, the steering hint comes and goes, on a desktop, a phone, with ?debug and after a 12 s frame', run: checkPlayer, alone: true },
  { name: 'benchmark', what: '?bench flies its route, measures every leg and ends with a summary to paste', run: checkBenchmark, alone: true },
];

// Runs checks (all, or those named) with `browser` and reports each; what they write (images,
// benchmark.txt) goes into `outDir`. Returns [{ name, problems: [{ kind, text }], notes: [string] }].
export async function runChecks(browser, { names, outDir } = {}) {
  const chosen = names?.length ? names.map((n) => CHECKS.find((c) => c.name === n) ?? unknown(n)) : CHECKS;
  console.log(`\nchecks: ${chosen.map((c) => c.name).join(', ')}`);
  const run = async (check) => {
    const started = Date.now();
    const result = { name: check.name, problems: [], notes: [] };
    const fail = (text, kind = 'check') => result.problems.push({ kind, text });
    try {
      await check.run(browser, { fail, note: (text) => result.notes.push(text), problems: result.problems, outDir });
    } catch (err) {
      fail(err.stack ?? err.message, 'exception');
    }
    console.log(`  ${result.problems.length ? 'FAIL' : 'ok  '} ${check.name.padEnd(17)} ${((Date.now() - started) / 1000).toFixed(0).padStart(4)} s  ${check.what}`);
    for (const n of result.notes) console.log(`         ${n}`);
    for (const p of result.problems) console.log(`         [${p.kind}] ${p.text.split('\n').join('\n         ')}`);
    return result;
  };
  const together = await pool(chosen.filter((c) => !c.alone), AT_ONCE, run);
  const alone = [];
  for (const check of chosen.filter((c) => c.alone)) alone.push(await run(check));
  return [...together, ...alone];
}

function unknown(name) {
  throw new Error(`unknown check "${name}". Checks: ${CHECKS.map((c) => c.name).join(', ')}`);
}

// A page of its own, watched for errors and closed after `timeoutMs` (whatever waits on it then
// fails): { page, context, done() } (done() collects WebGPU errors into `problems` and closes it).
async function openPage(browser, problems, contextOptions = { viewport: { width: 400, height: 300 } }, { timeoutMs = 900_000 } = {}) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  // The pointer rests in the middle of the page, where it steers nothing. Playwright's starts at
  // (0, 0), the top left corner, and headless Chromium on CI now and then delivers a pointer move
  // there, which steers the bird up and left: letting go of the keys banked it -40° (steering), and
  // the hint went as it came, the page counting a pointer that lay still as steering (player).
  const view = page.viewportSize();
  if (view) await page.mouse.move(view.width / 2, view.height / 2);
  const watched = await watchPage(page);
  const dog = watchdog(context, timeoutMs);
  let crashed = false;
  page.once('crash', () => { crashed = true; });
  return {
    page,
    context,
    done: async () => {
      dog.stop();
      if (crashed) problems.push({ kind: 'page crash', text: 'the page crashed' });
      else if (dog.fired) problems.push({ kind: 'timeout', text: `not done within ${timeoutMs / 1000} s` });
      else await watched.gpuErrors();
      problems.push(...watched.problems);
      await context.close().catch(() => {});
    },
  };
}

// ---------------------------------------------------------------- the page as a visitor sees it

async function checkPlayer(browser, { fail, note, problems }) {
  const variants = [
    { label: 'desktop', options: { viewport: { width: 640, height: 360 } }, params: {}, hint: /^Move the mouse to steer/, pointer: [0.85, 0.3] },
    { label: 'desktop ?debug', options: { viewport: { width: 640, height: 360 } }, params: { debug: '' }, hint: /^Move the mouse to steer/, stats: true },
    { label: 'phone', options: { viewport: { width: 300, height: 600 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, params: {}, hint: /^Touch and drag to steer/ },
    // a slow device (as SwiftShader): the frames after the bird shows take long, here one 12 s
    { label: 'a 12 s frame', options: { viewport: { width: 640, height: 360 } }, params: {}, hint: /^Move the mouse to steer/, stall: 12 },
  ];
  for (const v of variants) {
    const { page, done } = await openPage(browser, problems, v.options);
    try {
      if (v.stall) {
        await page.addInitScript((seconds) => addEventListener('DOMContentLoaded', () => {
          const view = document.getElementById('view');
          const once = new MutationObserver(() => {
            if (!view.classList.contains('on')) return;
            once.disconnect();
            for (const end = performance.now() + seconds * 1000; performance.now() < end;);
          });
          once.observe(view, { attributes: true, attributeFilter: ['class'] });
        }), v.stall);
      }
      // Every class change of the hint and the canvas, timed in the page (src/main.js times the
      // hint by the wall clock), with the class it changed to: the class when the observer runs
      // would hide an "on" and an "off" within one frame.
      await page.addInitScript(() => {
        window.__ui = [];
        addEventListener('DOMContentLoaded', () => {
          for (const id of ['hint', 'view']) {
            const el = document.getElementById(id);
            new MutationObserver((records) => {
              const t = performance.now() / 1000;
              records.forEach((r, k) => window.__ui.push([t, id, /\bon\b/.test((k + 1 < records.length ? records[k + 1].oldValue : el.className) ?? '')]));
            }).observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
          }
        });
      });
      await page.goto(pageUrl(v.params));
      // (the pointer moved while the visitor waits for the picture, and left lying off the centre: that isn't steering)
      // (once the page listens: it asks for the GPU first)
      if (v.pointer) await until(page, () => window.__debug || window.__error);
      if (v.pointer) await page.mouse.move(...[v.options.viewport.width, v.options.viewport.height].map((n, k) => n * v.pointer[k]), { steps: 3 });
      // until the hint has come and gone (1.8 s after the canvas faded in, for 8.2 s), and with
      // ?debug the overlay shows its numbers (after 30 frames)
      await until(page, (stats) => window.__error
        || (window.__ui.filter((e) => e[1] === 'hint').length >= 2 && (!stats || /fps/.test(document.getElementById('stats')?.textContent ?? ''))), Boolean(v.stats));
      const s = await page.evaluate(() => ({
        events: window.__ui,
        hint: document.getElementById('hint').innerText.replace(/\n/g, ' | '),
        stats: document.getElementById('stats')?.textContent ?? null,
        steered: window.__debug?.input.activeTime ?? 0,
        error: window.__error ?? null,
        note: getComputedStyle(document.getElementById('note')).display,
      }));
      const at = (id, on) => s.events.find((e) => e[1] === id && e[2] === on)?.[0];
      const shown = at('view', true), on = at('hint', true), off = at('hint', false);
      if (s.error) fail(`${v.label}: the page's note says: ${s.error}`);
      if (s.note !== 'none') fail(`${v.label}: the error note is showing`);
      if (shown === undefined) fail(`${v.label}: the canvas never faded in`);
      if (on === undefined || off === undefined) fail(`${v.label}: the hint ${on === undefined ? 'never showed' : 'never went away'}`);
      // (8.2 s; the page changes it between frames, which take a second or two on SwiftShader)
      else if (!(off - on > 5)) fail(`${v.label}: the hint showed for only ${(off - on).toFixed(1)} s (expected about 8 s; the page counted ${s.steered.toFixed(1)} s of steering)`);
      else if (on < shown) fail(`${v.label}: the hint showed before the canvas faded in`);
      if (!v.hint.test(s.hint)) fail(`${v.label}: the hint says "${s.hint}"`);
      if (v.stats && !/fps/.test(s.stats ?? '')) fail(`${v.label}: no frame rate in the debug overlay (${JSON.stringify(s.stats)})`);
      note(`${v.label}: canvas at ${shown?.toFixed(1)} s, hint from ${on?.toFixed(1)} to ${off?.toFixed(1)} s`);
    } finally {
      await done();
    }
  }
}

// ---------------------------------------------------------------- steering

// A live page (fixed time step, real input): { page, state(), waitSim(seconds), done() }.
async function livePage(browser, problems, options) {
  const opened = await openPage(browser, problems, options);
  const { page } = opened;
  await page.goto(pageUrl(LIVE));
  await until(page, () => window.__frame > 2 || window.__error);
  const last = () => page.evaluate(() => window.__log.at(-1));
  return {
    ...opened,
    state: async () => {
      const [row, steer] = await page.evaluate(() => [window.__log.at(-1), window.__debug.input.kind]);
      return { t: row[LOG.t], bank: row[LOG.bank], gamma: row[LOG.gamma], speed: row[LOG.speed], steer };
    },
    waitSim: async (seconds) => {
      const t0 = (await last())[LOG.t];
      await until(page, (t) => window.__log.at(-1)[0] > t || window.__error, t0 + seconds, { pollMs: 100 });
    },
  };
}

const fmt = (s) => `bank ${s.bank}°, pitch ${s.gamma}°`;
const level = (s) => Math.abs(s.bank) < 5 && Math.abs(s.gamma) < 5;

async function checkSteering(browser, { fail, note, problems }) {
  await Promise.all(['mouse', 'keys', 'touch'].map(async (mode) => {
    const live = await livePage(browser, problems, { viewport: { width: 400, height: 300 }, hasTouch: mode === 'touch' });
    const { page, state, waitSim } = live;
    const expect = (what, s, ok) => {
      if (!ok) fail(`${mode}: ${what}: ${fmt(s)} (steered by ${s.steer})`);
    };
    try {
      if (mode === 'mouse') {
        await page.mouse.move(390, 150);
        await waitSim(2.5);
        const right = await state();
        expect('pointing right should bank right', right, right.bank > 40);
        await page.mouse.move(200, 20);
        await waitSim(2.5);
        const up = await state();
        expect('pointing up should climb', up, up.gamma > 15);
        await page.mouse.move(200, 150);
        await waitSim(3);
        const centre = await state();
        expect('the pointer in the centre should level out', centre, level(centre));
        note(`mouse: right ${fmt(right)} · up ${fmt(up)} · centre ${fmt(centre)}`);
      } else if (mode === 'keys') {
        // (with the pointer left lying at the right edge: letting go of a key levels out, the pointer steers again once it moves)
        await page.mouse.move(390, 150);
        await page.keyboard.down('ArrowLeft');
        await waitSim(2.5);
        const left = await state();
        expect('the left arrow should bank left', left, left.bank < -40);
        await page.keyboard.up('ArrowLeft');
        await page.keyboard.down('KeyS');
        await waitSim(2.5);
        const dive = await state();
        expect('S should dive', dive, dive.gamma < -15);
        await page.keyboard.up('KeyS');
        await waitSim(3);
        const released = await state();
        expect('letting go should level out', released, level(released));
        await page.mouse.move(388, 150);
        await waitSim(2.5);
        const moved = await state();
        expect('the pointer should steer again once it moves', moved, moved.bank > 40);
        note(`keys: left ${fmt(left)} · S ${fmt(dive)} · released ${fmt(released)} · the pointer moved ${fmt(moved)}`);
      } else {
        const cdp = await live.context.newCDPSession(page);
        const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
        await touch('touchStart', 200, 150);
        for (let i = 1; i <= 10; i++) await touch('touchMove', 200 + i * 6, 150);
        await waitSim(2.5);
        const right = await state();
        expect('dragging right should bank right', right, right.bank > 40);
        for (let i = 1; i <= 10; i++) await touch('touchMove', 260 - i * 6, 150 - i * 6);
        await waitSim(2.5);
        const up = await state();
        expect('dragging up should climb', up, up.gamma > 15);
        await touch('touchEnd');
        await waitSim(3);
        const released = await state();
        expect('letting go should level out', released, level(released));
        const ring = await page.evaluate(() => document.getElementById('touch').className);
        if (ring) fail(`touch: the touch ring still shows after letting go (class "${ring}")`);
        note(`touch: right ${fmt(right)} · up ${fmt(up)} · released ${fmt(released)}`);
      }
    } finally {
      await live.done();
    }
  }));
}

async function checkPointerAndKeys(browser, { fail, note, problems }) {
  const live = await livePage(browser, problems, { viewport: { width: 400, height: 300 } });
  const { page, state, waitSim } = live;
  const input = () => page.evaluate(() => ({ mouse: window.__debug.input.mouse, keys: [...window.__debug.input.keys] }));
  try {
    await page.mouse.move(390, 150);
    await waitSim(2.5);
    const right = await state();
    if (!(right.bank > 40)) fail(`pointing right should bank right: ${fmt(right)}`);
    await page.evaluate(() => document.getElementById('view').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })));
    if ((await input()).mouse !== null) fail('the pointer left the window, but the page still steers by it');
    await waitSim(3);
    const left = await state();
    if (!level(left)) fail(`the pointer leaving should level out: ${fmt(left)}`);
    await page.keyboard.down('Meta');
    await page.keyboard.down('ArrowLeft');
    await waitSim(1.5);
    const shortcut = await state();
    if ((await input()).keys.length) fail(`Cmd + arrow (a shortcut) holds keys: ${JSON.stringify((await input()).keys)}`);
    if (!level(shortcut)) fail(`Cmd + arrow (a shortcut) steers: ${fmt(shortcut)}`);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.up('Meta');
    await page.keyboard.down('ArrowLeft');
    await waitSim(2.5);
    const arrow = await state();
    if (!(arrow.bank < -40)) fail(`the left arrow should bank left: ${fmt(arrow)}`);
    // macOS drops the key-ups of keys released while Cmd is held: tapping Meta clears them.
    await page.keyboard.down('Meta');
    await page.keyboard.up('Meta');
    await waitSim(0.2);
    if ((await input()).keys.length) fail(`tapping Meta should clear held keys: ${JSON.stringify((await input()).keys)}`);
    await page.keyboard.up('ArrowLeft');
    // P: the bird's pose of 12 test frames (0.2 s) before the key, so a capture's still lands on the
    // moment, as a view whose pose the page reads
    const logged = [];
    page.on('console', (m) => logged.push(m.text()));
    await page.keyboard.press('KeyP');
    const flown = await page.evaluate(() => window.__log.map((row) => [row[0], row[1], row[2], row[3]]));
    await waitSim(0.2);
    const entry = logged.find((l) => l.startsWith("{ name: 'new-view', params: { pose: '"));
    const pose = entry ? parseParams(`?test&pose=${/pose: '([^']*)'/.exec(entry)[1]}`) : null;
    if (!pose || pose.errors.length || pose.pose.length !== 7) fail(`P should log a view whose pose the page reads, x,y,z,yaw,pitch,bank,speed: ${entry}`);
    else {
      const [px, py, pz] = pose.pose;
      const at = flown.findLast(([, x, y, z]) => Math.hypot(x - px, y - py, z - pz) < 0.2);
      const lead = at ? flown.at(-1)[0] - at[0] : null;
      if (lead === null || lead < 0.15 || lead > 0.35) fail(`P's pose should be where the bird flew 0.2 s before the key: ${lead === null ? 'nowhere it flew' : `${lead.toFixed(2)} s before`}`);
    }
    note(`banks: pointer ${right.bank}° · after it left ${left.bank}° · Cmd + left ${shortcut.bank}° · left ${arrow.bank}°; P: ${entry}`);
  } finally {
    await live.done();
  }
}

// ---------------------------------------------------------------- flight

// The flights of tools/flights.js, judged.
const JUDGE = {
  dive: (log) => {
    const gain = Math.max(...log.map((r) => r[LOG.speed])) - log[0][LOG.speed];
    return [gain > 20 && Math.min(...log.map((r) => r[LOG.gamma])) < -25, `speed +${gain.toFixed(0)} m/s`];
  },
  climb: (log) => {
    const rise = Math.max(...log.map((r) => r[LOG.alt])) - log[0][LOG.alt];
    const loss = log[0][LOG.speed] - Math.min(...log.map((r) => r[LOG.speed]));
    return [rise > 60 && loss > 10, `height +${rise.toFixed(0)} m for ${loss.toFixed(0)} m/s`];
  },
  turn: (log) => {
    const bank = Math.max(...log.map((r) => Math.abs(r[LOG.bank])));
    const turned = Math.abs(log.at(-1)[LOG.yaw] - log[0][LOG.yaw]);
    return [bank > 40 && turned > 90, `bank up to ${bank}°, turned ${turned.toFixed(0)}°`];
  },
  weave: (log) => {
    const right = Math.max(...log.map((r) => r[LOG.bank])), left = Math.min(...log.map((r) => r[LOG.bank]));
    return [right > 30 && left < -30, `bank ${left}° .. ${right}°`];
  },
  // held in a dive from just over the tops: into the heaps (the probe's distance to the cloud at
  // the bird goes below 0), and the lift in cloud keeps it from sinking deep into the sea (its
  // distance to the sea's billows the floor keeps: heaps piled high over them may be flown into;
  // the lift balances a held dive ~35 m over the billows, and without it the bird sank 53 m under)
  skim: (log) => {
    const deepest = Math.min(...log.map((r) => r[LOG.cloud] ?? Infinity));
    const under = Math.min(...log.map((r) => r[LOG.floor] ?? Infinity));
    return [deepest < 0 && Number.isFinite(under) && under > -30, `into the cloud ${(-deepest).toFixed(0)} m deep at most; ${under < 0 ? `${(-under).toFixed(0)} m under the sea's billows the floor keeps at most` : `over the sea's billows the floor keeps, ${under.toFixed(0)} m at the lowest`}`];
  },
};

async function checkFlight(browser, { fail, note, problems }) {
  const flown = await flyAll(browser, Object.keys(JUDGE));
  for (const [name, { log, problems: own }] of Object.entries(flown)) {
    problems.push(...own);
    const frames = Number(FLIGHTS[name].frames ?? 300);
    if (log.length < frames - 50) {
      fail(`${name}: the flight logged ${log.length} frames of ${frames}`);
      continue;
    }
    if (log.some((r) => r.slice(0, LOG.sea + 1).some((v) => !Number.isFinite(v)))) fail(`${name}: values that are not finite in the flight log`);
    // the hard floor: 330 m under the sea's top once the probe has seen the clouds (src/flight/flight.js), and a little for its pull
    const deepest = Math.min(...log.map((r) => r[LOG.alt] - r[LOG.sea]));
    if (deepest < -350) fail(`${name}: the bird sank ${(-deepest).toFixed(0)} m into the sea`);
    const [ok, what] = JUDGE[name](log);
    if (!ok) fail(`${name}: ${what}`);
    note(`${name}: ${what}`);
  }
}

// ---------------------------------------------------------------- out of memory

// Makes the next `n` out-of-memory error scopes after the first `skip` report running out, and
// counts them all. What the page's modules make as they load opens the first (src/render/gpu.js,
// closed by main.js before the first frame), each allocation of the size-dependent render targets
// one after it (src/render/targets.js).
const forceOutOfMemory = (n, skip = 0) => {
  const D = GPUDevice.prototype, push = D.pushErrorScope, pop = D.popErrorScope;
  let left = n, fake = 0;
  window.__forced = 0;
  window.__scopes = 0;
  D.pushErrorScope = function (filter) {
    if (filter === 'out-of-memory') {
      window.__scopes++;
      if (skip > 0) skip--;
      else if (left > 0) {
        left--;
        fake++;
        window.__forced++;
      }
    }
    return push.call(this, filter);
  };
  D.popErrorScope = function () {
    const r = pop.call(this);
    if (fake > 0) {
      fake--;
      return r.then(() => new GPUOutOfMemoryError('forced by tools/checks.js'));
    }
    return r;
  };
};

async function checkOutOfMemory(browser, { fail, note, problems }) {
  const state = (page) => page.evaluate(() => ({
    forced: window.__forced,
    scopes: window.__scopes,
    frame: window.__frame ?? 0,
    error: window.__error ?? null,
    note: getComputedStyle(document.getElementById('note')).display,
    on: document.getElementById('view').classList.contains('on'),
    size: window.__debug ? [window.__debug.R.w, window.__debug.R.h] : null,
  }));
  {
    // what never changes, made as the page loads, runs out: the page says so, and draws nothing
    const own = [];
    const { page, done } = await openPage(browser, own, { viewport: { width: 200, height: 120 } });
    try {
      await page.addInitScript(`(${forceOutOfMemory})(1)`);
      await page.goto(pageUrl({ test: '', frames: '3', w: '160', h: '90' }));
      await until(page, () => window.__done || window.__error);
      const s = await state(page);
      if (s.forced !== 1 || s.scopes !== 1) fail(`what never changes: ${s.forced} out-of-memory errors forced of 1, ${s.scopes} allocations (did the allocation change?)`);
      if (!/^Out of GPU memory: the piece needs about \d+ MB/.test(s.error ?? '') || s.note === 'none' || s.on || s.frame) fail(`what never changes: the page doesn't say it ran out of GPU memory, or drew: ${JSON.stringify(s)}`);
      else note(`what never changes: the note says "${s.error}"`);
    } finally {
      await done();
    }
    // (its note is an error on the console, as it should be)
    problems.push(...own.filter((p) => !(p.kind === 'console error' && /Out of GPU memory/.test(p.text))));
  }
  {
    // at start: the first allocation of the targets runs out, and the page retries with fewer pixels
    const { page, done } = await openPage(browser, problems, { viewport: { width: 400, height: 240 } });
    try {
      await page.addInitScript(`(${forceOutOfMemory})(1, 1)`);
      // (12 frames: the canvas shows from the 10th, src/main.js)
      await page.goto(pageUrl({ test: '', frames: '12', w: '1280', h: '720', scale: '0.3' }));
      await until(page, () => window.__done || window.__error);
      const s = await state(page);
      if (s.forced !== 1 || s.scopes < 3) fail(`at start: ${s.forced} out-of-memory errors forced of 1, ${s.scopes} allocations (did the allocation change?)`);
      if (s.error || s.note !== 'none' || !s.on || s.frame < 3) fail(`at start: the page didn't recover: ${JSON.stringify(s)}`);
      if (!(s.size?.[0] * s.size?.[1] < 1280 * 720)) fail(`at start: the page retried at ${s.size?.join('x')}, no smaller than 1280x720`);
      note(`at start: recovered at ${s.size?.join('x')}, frame ${s.frame}`);
    } finally {
      await done();
    }
  }
  {
    // on a resize: twice in a row
    const { page, done } = await openPage(browser, problems, { viewport: { width: 480, height: 270 } });
    try {
      await page.goto(pageUrl({ debug: '' }));
      await until(page, () => window.__frame > 3 || window.__error);
      await page.evaluate(`(${forceOutOfMemory})(2)`);
      await page.setViewportSize({ width: 640, height: 360 });
      const before = (await state(page)).frame;
      await until(page, (f) => window.__frame > f + 12 || window.__error, before);
      const s = await state(page);
      if (s.forced !== 2 || s.scopes < 3) fail(`on a resize: ${s.forced} out-of-memory errors forced of 2, ${s.scopes} allocations (did the allocation change?)`);
      if (s.error || s.note !== 'none' || s.frame <= before + 12) fail(`on a resize: the page didn't recover: ${JSON.stringify(s)}`);
      note(`on a resize: recovered at ${s.size?.join('x')}, frame ${s.frame}`);
    } finally {
      await done();
    }
  }
  {
    // for good: after four in a row the page gives up and says so
    const own = [];
    const { page, done } = await openPage(browser, own, { viewport: { width: 200, height: 120 } });
    try {
      await page.addInitScript(`(${forceOutOfMemory})(4, 1)`);
      await page.goto(pageUrl({ test: '', frames: '12', w: '160', h: '90' }));
      await until(page, () => window.__done || window.__error);
      const s = await state(page);
      if (!/out of GPU memory/.test(s.error ?? '') || s.note === 'none') fail(`for good: the page doesn't say it ran out of GPU memory: ${JSON.stringify(s)}`);
      else note('for good: the note says so');
    } finally {
      await done();
    }
    // (its note is an error on the console, as it should be)
    problems.push(...own.filter((p) => !(p.kind === 'console error' && /out of GPU memory/.test(p.text))));
  }
}

// ---------------------------------------------------------------- the world

// Per clipmap level (and the shadow volume): its window, whether it has settled, and per texel
// column (all slices) the volume's mean, for comparing two pages.
const readLevels = async () => {
  const D = window.__debug;
  const base64 = (array) => {
    const bytes = new Uint8Array(array.buffer);
    let s = '';
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  };
  const out = {};
  const levels = [...D.LEVELS.map((L, k) => [`L${k}`, L]), ['shadow', D.TSVL]];
  // (how lively a near level's clouds are is a volume of its own)
  for (const [name, L] of [...levels]) if (L.live) levels.push([name + ' lively', { ...L, vol: L.live }]);
  for (const [name, L] of levels) {
    const N = L.n;
    const vol = await D.readTexture(L.vol, L.z0 ?? 0, L.nz); // slice after slice, rows packed, the channels of a texel together
    // (a channel each: the shadow volume's through the cloud a texel is in, and through those beyond)
    const comps = vol.length / (N * N * L.nz), means = Array.from({ length: comps }, () => new Float64Array(N * N));
    for (let k = 0; k < vol.length; k++) means[k % comps][Math.floor(k / comps) % (N * N)] += vol[k] / L.nz;
    means.forEach((mean, c) => {
      out[name + (c ? ' beyond' : '')] = { n: N, gi: L.gi, gj: L.gj, step: L.step, pending: L.pending, valid: L.valid, mean: base64(mean) };
    });
  }
  // (the sun map's levels: each one's window, and per texel column along the sun's way and across
  // it, all heights, the mean of the light it lets through: its texels' first channel)
  const sun = [];
  for (const [W, t] of [[D.SUNMAPS[0], D.T.sunMap], [D.SUNMAPS[1], D.T.sunMapC]]) {
    const sm = await D.readTexture(t, 0, t.d), mean = new Float64Array(t.w * t.h);
    for (let k = 0; k < sm.length; k += 2) mean[(k / 2) % (t.w * t.h)] += sm[k] / t.d;
    sun.push({ K0: W.K0, A0: W.A0, steps: W.steps, valid: W.valid, cycles: W.cycles, cursor: W.cursor, nw: t.w, na: t.h, mean: base64(mean) });
  }
  // (the light grid's levels: each one's window, and per column of cells the light's mean over the heights)
  const light = [], n = D.T.light.w;
  for (const g of D.LIGHT) {
    const v = await D.readTexture(D.T.light, g.L0, g.NY), mean = new Float64Array(n * n);
    for (let k = 0; k < v.length; k += 4) mean[(k / 4) % (n * n)] += (v[k] + v[k + 1] + v[k + 2]) / 3 / g.NY;
    light.push({ cell: g.h, I0: g.I0, J0: g.J0, step: g.step, bakes: g.bakes, n, mean: base64(mean) });
  }
  const b = D.bird;
  return { pose: [...b.pos, b.yaw, b.gamma, b.bank], levels: out, sun, light };
};

// Most a level's volume may differ between the flown and the fresh page, as the mean over a texel
// column: the clipmap levels hold the same (half-float rounding aside; how lively their clouds are, 0..1); the shadow volume is
// marched through them as they were when it was baked (its channels: through the cloud a texel is
// in, up to 30, and through the clouds beyond, up to 14). The first flips where the edge of L1's
// window crosses a texel's march (L1 and L2 disagree there whether the march is still in its cloud):
// up to ~11 at texels by that edge, 49 km out.
const VOLUME_TOLERANCE = { L0: 0.5, L1: 0.5, L2: 0.5, L3: 0.5, 'L0 lively': 0.01, 'L1 lively': 0.01, shadow: 15, 'shadow beyond': 10 };

async function checkStreaming(browser, { fail, note, problems, outDir }) {
  // 2 minutes of flight from the start (about 8 km, every level shifting at least once), then a
  // fresh start at the exact pose the flight ended at. Where both windows overlap the volumes must be the same,
  // the sun map too: what entered was generated and baked where it belongs, and nothing stale
  // stayed behind.
  // (half the towers, every one in reach grown: whether one is depends on where the bird has been)
  const size = { w: '320', h: '180', scale: '0.5', towers: '0.5', allgrown: '' };
  const flown = await testRender(browser, { ...size, preset: 'start', frames: '480', dt: '0.25' }, { timeoutMs: 1_800_000, read: readLevels });
  problems.push(...flown.problems);
  if (!flown.png || !flown.read) return fail('the flight rendered no image');
  const fresh = await testRender(browser, { ...size, frames: '12', pose: flown.read.pose.join(',') }, { read: readLevels });
  problems.push(...fresh.problems);
  if (!fresh.png || !fresh.read) return fail('the fresh start rendered no image');
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'streaming-flown.png'), flown.png);
    writeFileSync(join(outDir, 'streaming-fresh.png'), fresh.png);
  }
  const lines = [];
  for (const [name, a] of Object.entries(flown.read.levels)) {
    const b = fresh.read.levels[name];
    const r = compareLevels(a, b);
    if (a.pending || b.pending || !a.valid) fail(`${name}: not settled after the flight (${a.pending} jobs pending)`);
    if (Math.abs(a.gi - b.gi) > a.step || Math.abs(a.gj - b.gj) > a.step) {
      fail(`${name}: its window stayed at cell ${a.gi}, ${a.gj}; a fresh start there centres it at ${b.gi}, ${b.gj}`);
      continue;
    }
    if (!r.compared) fail(`${name}: the two windows have no column in common`);
    if (!(r.volumeMax <= VOLUME_TOLERANCE[name])) fail(`${name}: the volume differs from a fresh start's by up to ${r.volumeMax.toFixed(2)} (mean over a texel column) at cell ${r.worst.join(', ')}`);
    lines.push(`${name} ${r.volumeMax.toFixed(2)}`);
  }
  // (each level of the sun map, where both are valid: the same light, but where the march past its
  // window starts elsewhere, through coarser cloud)
  flown.read.sun.forEach((sa, k) => {
    const sb = fresh.read.sun[k], name = ['sun map', 'sun map coarse'][k];
    if (!sa.valid || !sb.valid) fail(`${name}: not baked after the flight`);
    else if (Math.abs(sa.K0 - sb.K0) > sa.steps[0] + 2 || Math.abs(sa.A0 - sb.A0) > sa.steps[1] + 2) {
      fail(`${name}: its window stayed at texel ${sa.K0}, ${sa.A0}; a fresh start there places it at ${sb.K0}, ${sb.A0}`);
    } else {
      const r = compareSunMaps(sa, sb);
      // (the coarse one's window moves once, late in the flight: its bake, 256 frames, is under way at the end)
      if (!(sa.cycles > 1 || sa.cursor > 0)) fail(`${name}: never baked anew in 8 km of flight`);
      if (!r.compared) fail(`${name}: the two have no texel in common`);
      if (!(r.max <= SUN_TOLERANCE[k])) fail(`${name}: the light differs from a fresh start's by up to ${r.max.toFixed(3)} (mean over a texel column) at texel ${r.worst.join(', ')}`);
      lines.push(`${name} ${r.max.toFixed(3)} (${r.compared} columns, p99 ${r.p99.toFixed(3)}, ${r.over(0.02)} over 0.02)`);
    }
  });
  // (each level of the light grid that was baked anew in flight, in slices while the clipmaps shifted: the light a fresh
  // start's has, but for what lies past its window, which ends elsewhere; one not baked since the start read the
  // clipmaps as their windows lay there)
  flown.read.light.forEach((la, k) => {
    const lb = fresh.read.light[k], off = Math.max(Math.abs(la.I0 - lb.I0), Math.abs(la.J0 - lb.J0));
    if (off > 2 * la.step) fail(`the ${la.cell} m light cells: their window stayed ${off} cells off a fresh start's (${la.bakes} bakes)`);
    const r = compareLight(la, lb);
    if (!Number.isFinite(r.worst)) fail(`the ${la.cell} m light cells: light that is no number, or no columns in common`);
    if (la.bakes > 1 && !(r.p99 <= LIGHT_TOLERANCE)) fail(`the ${la.cell} m light cells: the light differs from a fresh start's by ${(100 * r.p99).toFixed(1)}% or more in 1% of the columns`);
    lines.push(`light ${la.cell} m ${(100 * r.p99).toFixed(1)}% (p99, median ${(100 * r.median).toFixed(1)}%, ${la.bakes} bakes)`);
  });
  if (!(flown.read.light[0].bakes > 1)) fail('the light near the camera was never baked anew in 8 km of flight');
  const d = difference(decodePng(flown.png), decodePng(fresh.png));
  note(`flown to ${flown.read.pose.slice(0, 3).map((v) => (v / 1000).toFixed(1)).join(', ')} km; volumes differ from a fresh start's by at most: ${lines.join(', ')}`);
  note(`images: mean ${d.mean.toFixed(2)} levels, ${(100 * d.over16).toFixed(1)}% of pixels more than 16 levels off (a flown page has 480 frames of history behind it, a fresh one 12)`);
  if (d.mean > 8 || d.over16 > 0.12) fail(`the streamed world looks different from a fresh start: mean ${d.mean.toFixed(2)}, ${(100 * d.over16).toFixed(1)}% more than 16 levels off`);
}

// How far two values lie apart; no number at all (NaN) counts as farther than any (no comparison with it is ever true)
const apart = (p, q) => (Number.isFinite(p - q) ? Math.abs(p - q) : Infinity);
// Two pages' sun maps (readLevels().sun) where both are valid as the lookups read them (a texel in
// from the window's edge away from the sun, three toward it, two across: render/sungrid.js,
// lookupUniforms): { compared, max, worst }. Texel (K mod nw, A mod na) holds world texel K along
// the sun's way, A across.
// Most each level's may differ (the mean light over a texel column, 0..1): where its window ends
// the march past it takes over from the window's stretches (points 200 m apart against steps of
// 80 m), and from the coarse level's, 49 km toward the sun, it crosses L1's edge within ~15 km: a
// window that ends elsewhere sees a little other light there. And a slab reads L0 where L0's window
// lay when it was baked (a fresh start's, where it lies now): flown toward the first tower (since
// leg 14), through heaped sea, the fine level's differ by up to ~0.10 (p99 0.09; over the old
// world's calm sea 0.015, p99 0.009), the coarse level's by ~0.04 (p99 0.02);
// since the sea is grown (2026-12-23) by ~0.11 (p99 0.06): L2 holds the sea of domes, L1 the grown one, and a march that
// goes over into L2 elsewhere meets other heaps (the volumes themselves are the same).
const SUN_TOLERANCE = [0.12, 0.16];
export function compareSunMaps(a, b) {
  const [ma, mb] = [a.mean, b.mean].map((s) => new Float64Array(Uint8Array.from(Buffer.from(s, 'base64')).buffer));
  const mod = (x, n) => ((x % n) + n) % n;
  let compared = 0, max = 0, worst = null;
  const all = [];
  for (let K = Math.max(a.valid[0], b.valid[0]) + 1; K < Math.min(a.valid[1], b.valid[1]) - 3; K++) {
    for (let A = Math.max(a.valid[2], b.valid[2]) + 2; A < Math.min(a.valid[3], b.valid[3]) - 2; A++) {
      const p = mod(A, a.na) * a.nw + mod(K, a.nw), d = apart(ma[p], mb[p]);
      compared++;
      all.push(d);
      if (d > max) [max, worst] = [d, [K, A]];
    }
  }
  all.sort((x, y) => x - y);
  return { compared, max, worst, p99: all.length ? all[Math.floor(0.99 * (all.length - 1))] : 0, over: (t) => all.filter((d) => d > t).length };
}

// Two pages' levels of the light grid (readLevels().light) where both windows hold the same columns, clear of their
// edges: how far their light lies apart, as a share of it.
const LIGHT_TOLERANCE = 0.25;
export function compareLight(a, b) {
  const [ma, mb] = [a.mean, b.mean].map((s) => new Float64Array(Uint8Array.from(Buffer.from(s, 'base64')).buffer));
  const all = [], edge = 12;
  for (let j = Math.max(a.J0, b.J0) + edge; j < Math.min(a.J0, b.J0) + a.n - edge; j++) {
    for (let i = Math.max(a.I0, b.I0) + edge; i < Math.min(a.I0, b.I0) + a.n - edge; i++) {
      const p = ma[(j - a.J0) * a.n + i - a.I0], q = mb[(j - b.J0) * b.n + i - b.I0];
      const d = apart(p, q);
      all.push(Number.isFinite(d) ? d / Math.max(p, q, 1e-6) : Infinity);
    }
  }
  all.sort((x, y) => x - y);
  return { median: all[all.length >> 1], p99: all[Math.floor(0.99 * (all.length - 1))], worst: all.at(-1) };
}

// Two pages' readLevels() of one level, over where both windows overlap: { compared, volumeMax, worst }. Texel (i & 255, j & 255) holds world cell (i, j).
export function compareLevels(a, b) {
  const [ma, mb] = [a.mean, b.mean].map((s) => new Float64Array(Uint8Array.from(Buffer.from(s, 'base64')).buffer));
  const N = a.n ?? 256, wrap = (i) => ((i % N) + N) % N;
  const i0 = Math.max(a.gi, b.gi), i1 = Math.min(a.gi, b.gi) + N;
  const j0 = Math.max(a.gj, b.gj), j1 = Math.min(a.gj, b.gj) + N;
  let compared = 0, volumeMax = 0, worst = null;
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const p = wrap(j) * N + wrap(i), d = apart(ma[p], mb[p]);
      compared++;
      if (d > volumeMax) [volumeMax, worst] = [d, [i, j]];
    }
  }
  return { compared, volumeMax, worst };
}

// Mean channel difference (0..255) of two images, and the share of pixels off by more than 16.
export function difference(a, b) {
  if (a.width !== b.width || a.height !== b.height) throw new Error('images of different sizes');
  let sum = 0, over16 = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    let max = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a.data[i + c] - b.data[i + c]);
      sum += d;
      max = Math.max(max, d);
    }
    if (max > 16) over16++;
  }
  const n = a.width * a.height;
  return { mean: sum / (3 * n), over16: over16 / n };
}

// The flight asks for the sea's surface under the bird every frame, answered from a patch of domes
// the world's worker sends (src/core/world.js), the next asked for 6 km before the bird reaches the
// edge of the one it has, behind whatever the volumes asked for before it. Here the page runs as a
// visitor's does (its worker answering in its own time), the bird held at its top speed (the glider
// can't keep it there level: its speed set past it each frame, the flight clamps it) for
// TOP_SPEED_S, about 18 km, two patches on: each must come before the bird reaches the edge of the
// last, or the page grows the world's cells itself (a stall). Where frames come further apart than
// the flight's longest step (0.1 s: SwiftShader), the bird flies too little in that time for
// the check to judge the patches' lead: after its first PEEK_S it says so, and holds the page only to
// never growing cells.
const TOP_SPEED_S = 100, PEEK_S = 20, FLIGHT_STEP_MS = 100;
async function checkTopSpeed(browser, { fail, note, problems }) {
  const { page, done } = await openPage(browser, problems, { viewport: { width: 320, height: 180 } });
  try {
    await page.goto(pageUrl({}));
    await until(page, () => window.__frame > 2 || window.__error);
    await page.evaluate(() => {
      const { bird, input } = window.__debug;
      input.script = () => [0, 0];
      // (frame times from a second on: the first frames still warm up)
      // (what of the sea in sight is not grown yet, twice a second: how much at most, in how many of the looks)
      const start = [...bird.pos], frames = [], from = performance.now() + 1000, sea = { most: 0, bare: 0, looks: 0 };
      let last = 0;
      const hold = (now) => { bird.speed = 1000; if (last > from) frames.push(now - last); last = now; requestAnimationFrame(hold); };
      requestAnimationFrame(hold);
      setInterval(() => { const n = window.__debug.seaLacks().bare; sea.looks++; sea.bare += n > 0; sea.most = Math.max(sea.most, n); }, 500);
      window.__topSpeed = { start, frames, sea };
    });
    const t0 = await page.evaluate(() => performance.now());
    const flown = () => page.evaluate(() => {
      const { bird, patchStats } = window.__debug, { start, frames, sea } = window.__topSpeed;
      return { error: window.__error ?? null, sea, patch: { ...patchStats }, km: Math.hypot(bird.pos[0] - start[0], bird.pos[2] - start[2]) / 1000,
        frames: frames.length, slow: frames.filter((ms) => ms > 50).length, longest: Math.max(...frames), median: [...frames].sort((a, b) => a - b)[frames.length >> 1] };
    });
    await until(page, (s) => performance.now() > s || window.__error, t0 + PEEK_S * 1000, { pollMs: 500 });
    let s = await flown();
    if (s.median <= FLIGHT_STEP_MS && !s.error) {
      await until(page, (s) => performance.now() > s || window.__error, t0 + TOP_SPEED_S * 1000, { pollMs: 1000 });
      s = await flown();
    }
    if (s.error) return fail(`the page's note says: ${s.error}`);
    const p = s.patch;
    if (p.grown) fail(`the page grew the world's cells itself ${p.grown} times (${p.grownMs.toFixed(0)} ms): a patch came too late (the longest took ${(p.maxWait / 1000).toFixed(1)} s)`);
    if (!(s.median <= FLIGHT_STEP_MS)) return note(`${s.frames ? `frames ${s.median.toFixed(0)} ms apart` : 'no frames'} (the flight steps at most ${FLIGHT_STEP_MS} ms): the bird flew ${s.km.toFixed(1)} km in ${PEEK_S} s, too little to judge the patches' lead`);
    if (s.sea.bare > 0.02 * s.sea.looks) fail(`up to ${s.sea.most} tiles of the sea in sight were not grown yet, in ${s.sea.bare} of ${s.sea.looks} looks: the growing doesn't keep up`);
    if (p.asked < 3) fail(`${p.asked} patches asked for over ${s.km.toFixed(1)} km: the bird didn't fly far enough to need two more`);
    note(`${s.km.toFixed(1)} km in ${TOP_SPEED_S} s, ${p.asked} patches, the longest ${(p.maxWait / 1000).toFixed(1)} s to come (asked for ${(p.edge / 1000 / (s.km / TOP_SPEED_S)).toFixed(0)} s before the edge), the bird ${(p.minLead / 1000).toFixed(1)} km from an edge at the nearest; frames over 50 ms ${s.slow} of ${s.frames} (the longest ${s.longest.toFixed(0)} ms)`);
  } finally {
    await done();
  }
}

// The volumes' blocks wait in one queue, some of them for others in it (render/blocks.js): were two to wait for each other, the world would
// never be baked again, without an error, and the bird fly out of it. Without GPU timestamps the bakes go by their estimate as it stands, a few a
// frame, so the queue is long and what may meet in it does. At BAKES_SPEED (three times cruise, so that BAKES_S see many windows move) no
// block may be out for BAKES_STOOD_S while none is done, and no level's window lie BAKES_BEHIND of its steps behind the bird (1 to 2.3 as it should be). Nor may the bird fly
// LIGHT_OFF_KM from the middle of the near light's window (12 km wide each way): past that it is lit through coarser cells.
const BAKES_S = 90, BAKES_SPEED = 180, BAKES_STOOD_S = 8, BAKES_BEHIND = 4, LIGHT_OFF_KM = 9;
async function checkBakes(browser, { fail, note, problems }) {
  const { page, done } = await openPage(browser, problems, { viewport: { width: 320, height: 180 } });
  try {
    await page.addInitScript(() => {
      const features = Object.getOwnPropertyDescriptor(GPUAdapter.prototype, 'features').get;
      Object.defineProperty(GPUAdapter.prototype, 'features', { get() { return new Set([...features.call(this)].filter((f) => f !== 'timestamp-query')); } });
    });
    await page.goto(pageUrl({}));
    await until(page, () => window.__frame > 2 || window.__error);
    await page.evaluate((speed) => {
      const D = window.__debug, o = window.__bakes = { stood: 0, behind: [0, 0, 0, 0], light: 0, jobs: 0, from: D.worldStats.jobs, at: performance.now(), start: [...D.bird.pos], frames: 0 };
      D.input.script = () => [0, 0];
      const hold = (now) => {
        D.bird.speed = speed; o.frames++;
        // (how far each level's window lies behind the bird, in the steps it moves by)
        D.LEVELS.forEach((L, k) => { o.behind[k] = Math.max(o.behind[k], ...[[L.gi, 0], [L.gj, 2]].map(([g, a]) => Math.abs(D.bird.pos[a] / L.cell - g - L.n / 2) / L.step)); });
        // (and how far from the middle of the near light's window)
        const g = D.LIGHT[0]; o.light = Math.max(o.light, Math.hypot(D.bird.pos[0] / g.h - g.I0 - 96, D.bird.pos[2] / g.h - g.J0 - 96) * g.h / 1000);
        const out = [...D.LEVELS, D.TSVL].some((L) => L.pending);
        if (!out || D.worldStats.jobs !== o.jobs) { o.jobs = D.worldStats.jobs; o.at = now; }
        o.stood = Math.max(o.stood, (now - o.at) / 1000); o.pending = [...D.LEVELS, D.TSVL].map((L) => L.pending); requestAnimationFrame(hold);
      };
      requestAnimationFrame(hold);
    }, BAKES_SPEED);
    const t0 = await page.evaluate(() => performance.now());
    await until(page, ([s, stood]) => performance.now() > s || window.__bakes.stood > stood || window.__error, [t0 + BAKES_S * 1000, BAKES_STOOD_S], { pollMs: 1000 });
    const s = await page.evaluate(() => { const D = window.__debug, o = window.__bakes; return { ...o, error: window.__error ?? null, km: Math.hypot(D.bird.pos[0] - o.start[0], D.bird.pos[2] - o.start[2]) / 1000, s: performance.now() }; });
    if (s.error) return fail(`the page's note says: ${s.error}`);
    if (s.stood > BAKES_STOOD_S) return fail(`${s.km.toFixed(1)} km out the world stopped being baked: ${s.pending.join(', ')} blocks out (L0 to L3, the shadow volume) and none done for ${s.stood.toFixed(0)} s`);
    if (Math.max(...s.behind) > BAKES_BEHIND) fail(`a level's window stayed behind the bird, by up to ${s.behind.map((b) => b.toFixed(1)).join(', ')} of its steps (L0 to L3)`);
    if (s.light > LIGHT_OFF_KM) fail(`the light near the bird is made too slowly: it flew ${s.light.toFixed(1)} km from the middle of that light's window`);
    note(`${s.km.toFixed(1)} km in ${((s.s - t0) / 1000).toFixed(0)} s, the near light up to ${s.light.toFixed(1)} km off, windows up to ${s.behind.map((b) => b.toFixed(1)).join(', ')} steps behind, ${s.jobs - s.from} blocks; at most ${s.stood.toFixed(1)} s without one done while some were out`);
  } finally {
    await done();
  }
}

// A cloud behind the bird has one of the stock's shapes until its own is grown (render/stock.js), and where the bird sees it, it goes over slowly
// (render/morph.js). Here, as a visitor's page, the bird turns around at once: no tower or tile a level holds may be without a shape, clouds must go over
// within TURN_S, and what the level holds as they have must be what baking them for good then gives.
const TURN_S = 100;
async function checkTurnAround(browser, { fail, note, problems }) {
  const { page, done } = await openPage(browser, problems, { viewport: { width: 480, height: 270 } });
  try {
    await page.goto(pageUrl({}));
    await until(page, () => window.__frame > 2 || window.__error);
    const start = await page.evaluate(() => {
      const D = window.__debug, { bird, input, morph } = D, L = morph.L, from = bird.yaw, o = window.__turn = { over: null, differ: null, blocks: 0, slow: 0, frames: 0 };
      input.script = () => [bird.yaw < from + 3 ? 1 : 0, 0];
      const texel = (v, b, k) => { const w = (i) => ((i % L.n) + L.n) % L.n, out = []; for (let j = 0; j < b.nj; j++) for (let i = 0; i < b.ni; i++) out.push(v[(k * L.n + w(b.gj + j)) * L.n + w(b.gi + i)]); return out; };
      let last = 0;
      const watch = async (now) => {
        if (last && !o.over) { o.frames++; if (now - last > 50) o.slow++; } last = now;
        if (morph.at >= 1 && morph.blocks.length && !o.over) {
          const blocks = morph.blocks.map((b) => ({ ...b })), n = morph.L.nz; o.over = true; o.blocks = blocks.length;
          const before = await D.readTexture(L.vol, 0, n);
          await new Promise((ok) => { const wait = () => (morph.blocks.length && morph.at >= 1) || L.pending ? requestAnimationFrame(wait) : ok(); requestAnimationFrame(wait); });
          const after = await D.readTexture(L.vol, 0, n); let most = 0, off = 0, all = 0;
          for (const b of blocks) for (let k = 0; k < n; k += 3) { const p = texel(before, b, k), q = texel(after, b, k); for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); most = Math.max(most, d); all++; if (!(d <= 1)) off++; } }
          o.differ = { most, share: off / all }; return;
        }
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
      const bare = D.LEVELS.slice(0, 2).flatMap((l) => [...l.towers.values()]).filter((s) => !s).length;
      return { stock: { ...D.stockStats }, held: D.LEVELS[1].towers.size, lent: [...L.towers.values()].filter((s) => s?.box).length, bare };
    });
    if (start.bare || start.stock.tiles < 9 || start.stock.towers < 6) fail(`${start.bare} towers without a shape, a stock of ${start.stock.towers} towers and ${start.stock.tiles} tiles`);
    const t0 = await page.evaluate(() => performance.now());
    await until(page, (s) => window.__turn.differ || performance.now() > s || window.__error, t0 + TURN_S * 1000, { pollMs: 500 });
    const s = await page.evaluate(() => ({ error: window.__error ?? null, ...window.__turn }));
    if (s.error) return fail(`the page's note says: ${s.error}`);
    if (!s.differ) return fail(`no cloud had gone over to its own shape ${TURN_S} s after the bird turned around`);
    if (s.differ.share > 0.001) fail(`what the level holds as the clouds have gone over is not what baking them gives: ${(100 * s.differ.share).toFixed(2)}% of the distances are off, by up to ${s.differ.most.toFixed(0)} m`);
    note(`${start.lent} of ${start.held} towers with a shape of the stock's at the start; ${s.blocks} blocks went over, ${(100 * s.differ.share).toFixed(3)}% of their distances then off by over 1 m; frames over 50 ms ${s.slow} of ${s.frames}`);
  } finally {
    await done();
  }
}

async function checkVolumes(browser, { fail, note, problems }) {
  const { page, done } = await openPage(browser, problems, { viewport: { width: 200, height: 120 } });
  try {
    await page.goto(pageUrl({ test: '', frames: '2', w: '160', h: '90' }));
    await until(page, () => window.__done || window.__error);
    const res = await page.evaluate(async (root) => {
      const D = window.__debug, out = {};
      for (const [name, L] of [...D.LEVELS.map((q, k) => [`L${k}`, q]), ['shadow', D.TSVL]]) {
        const v = await D.readTexture(L.vol, L.z0 ?? 0, L.nz); // the channels of each texel, slice after slice
        const top = (L.nz - 1) * (v.length / L.nz);
        let nan = 0, topNeg = 0;
        for (let k = 0; k < v.length; k++) {
          if (!Number.isFinite(v[k])) nan++;
          else if (v[k] < 0 && k >= top) topNeg++;
        }
        out[name] = { nan, topNeg };
      }
      // (the sun map's levels: the light that gets through other clouds, and its root, 0..1, a byte
      // each: the root's power within a few of the light's steps)
      for (const [name, W, t] of [['sun map', D.SUNMAPS[0], D.T.sunMap], ['sun map coarse', D.SUNMAPS[1], D.T.sunMapC]]) {
        const sm = await D.readTexture(t, 0, t.d);
        let unlike = 0, shade = 0;
        for (let k = 0; k < sm.length; k += 2) {
          if (Math.abs(sm[k + 1] ** root - sm[k]) > 0.03) unlike++;
          if (sm[k] < 0.5) shade++;
        }
        out[name] = { nan: sm.filter((x) => !Number.isFinite(x)).length, outside: sm.filter((x) => x < 0 || x > 1).length, baked: !!W.valid, unlike, shade };
      }
      return out;
    }, SM_ROOT);
    for (const [name, r] of Object.entries(res)) {
      if (r.nan) fail(`${name}: ${r.nan} texels that are not finite`);
      if (r.topNeg) fail(`${name}: cloud in ${r.topNeg} texels of the volume's top slice (cut off at its ceiling)`);
      if (r.outside) fail(`${name}: ${r.outside} texels outside 0..1`);
      if (r.baked === false) fail(`${name}: not baked after the first frame`);
      if (r.unlike) fail(`${name}: in ${r.unlike} texels the second channel is not the root of the first`);
      if (r.shade === 0) fail(`${name}: no texel in shadow`);
    }
    note('no NaNs, nothing at a ceiling');
  } finally {
    await done();
  }
}

// The light grid's levels (render/lightgrid.js), each a solve of its own over cells twice the last one's: finite, and no
// darker than nothing; the light toward the sun a share; the open light a share too, no more of it from one side than there
// is, and with the sky's light alone (?dbg=7) from above; and a level against the next where both hold the same air, in
// open air over the sea and in cloud: eight of its cells against the one they fill. Then the coarsest is baked anew
// where it lies, as in flight (in slices, faded in from the spare layers and copied home): the same light, bit for bit.
async function checkLight(browser, { fail, note, problems }) {
  const { page, done } = await openPage(browser, problems, { viewport: { width: 200, height: 120 } });
  try {
    await page.goto(pageUrl({ test: '', frames: '2', w: '160', h: '90' }));
    await until(page, () => window.__done || window.__error);
    const res = await page.evaluate(async () => {
      const D = window.__debug, t = D.T.light, nx = t.w, nz = t.h, levels = [];
      const lum = (v, p) => 0.2126 * v[p] + 0.7152 * v[p + 1] + 0.0722 * v[p + 2];
      for (const g of D.LIGHT) {
        const v = await D.readTexture(t, g.L0, g.NY), r = { cell: g.h, baked: g.valid, bad: 0, dark: 0, share: 0, lit: 0, open: 0 };
        for (let p = 0; p < v.length; p += 4) {
          for (let c = 0; c < 4; c++) if (!Number.isFinite(v[p + c])) r.bad++;
          if (Math.min(v[p], v[p + 1], v[p + 2]) < 0) r.dark++;
          if (v[p + 3] < 0 || v[p + 3] > 1.001) r.share++;
          if (lum(v, p) > 0) r.lit++;
        }
        r.lit /= v.length / 4;
        // (the red's layers, the blue's; a texel's bytes are 1/127 apart)
        for (const half of [0, D.T.lightOpen.d / 2]) {
          const o = await D.readTexture(D.T.lightOpen, half + g.L0, g.NY);
          for (let p = 0; p < o.length; p += 4) if (o[p + 3] < 0 || Math.hypot(o[p], o[p + 1], o[p + 2]) > o[p + 3] + 0.02) r.open++;
        }
        levels.push({ g, v, r });
      }
      const pairs = [];
      for (let k = 0; k + 1 < levels.length; k++) {
        const a = levels[k], b = levels[k + 1], off = [];
        // (as high as clouds are thick: far over them, where nothing reads it, a level keeps the open sky's light, each from another height on)
        for (let j = 0; j < nz; j++) for (let y = 0; y < b.g.NY && (y + b.g.K0) * b.g.h < 4500; y++) for (let i = 0; i < nx; i++) {
          // (the first of the eight: the levels' cells start on the same lattice)
          const x = (i + b.g.I0) * 2 - a.g.I0, z = (j + b.g.J0) * 2 - a.g.J0, h = Math.round((y + b.g.K0) * 2 - a.g.K0);
          if (x < 8 || z < 8 || h < 0 || x > nx - 10 || z > nz - 10 || h + 1 >= a.g.NY) continue;
          let L = 0;
          for (let c = 0; c < 8; c++) L += lum(a.v, (((h + (c >> 2)) * nz + z + ((c >> 1) & 1)) * nx + x + (c & 1)) * 4) / 8;
          const M = lum(b.v, ((y * nz + j) * nx + i) * 4);
          if (L > 0 && M > 0) off.push(Math.log2(M / L));
        }
        off.sort((p, q) => p - q);
        const at = (q) => off[Math.floor(off.length * q)];
        pairs.push({ n: off.length, low: at(0.05), median: at(0.5), high: at(0.95) });
      }
      // (the air's shade: what it lacks of its light up to each slice, column by column)
      const A = D.T.air, a = await D.readTexture(A, 0, A.d), air = { bad: 0, less: 0, most: 0, shaded: 0 };
      for (let i = 0; i < A.w * A.h; i++) for (let k = 0, was = 0; k < A.d; k++) {
        const s = a[(k * A.w * A.h + i) * 4];
        if (!Number.isFinite(s) || s < 0 || s > 1.001) air.bad++;
        if (s < was - 1e-3) air.less++;
        was = s;
        if (k === A.d - 1) { air.most = Math.max(air.most, s); if (s > 0.02) air.shaded += 1 / (A.w * A.h); }
      }
      return { levels: levels.map((l) => l.r), pairs, air };
    });
    if (res.air.bad) fail(`the air's shade: ${res.air.bad} values that are no share of its light`);
    if (res.air.less) fail(`the air's shade: ${res.air.less} slices with less of it than the ones before them`);
    // (at the start towers stand on both sides, and the sea lies in their shadow)
    if (!(res.air.shaded > 0.2 && res.air.most > 0.1)) fail(`the air's shade: in ${(100 * res.air.shaded).toFixed(0)}% of the frame, at most ${res.air.most.toFixed(2)} of the light: the clouds cast no shadow in it`);
    for (const r of res.levels) {
      if (!r.baked) fail(`the ${r.cell} m cells are not baked after the first frame`);
      if (r.bad) fail(`the ${r.cell} m cells: ${r.bad} values that are not finite`);
      if (r.dark) fail(`the ${r.cell} m cells: ${r.dark} with less light than none`);
      if (r.share) fail(`the ${r.cell} m cells: ${r.share} with a share of the sunlight outside 0..1`);
      if (r.open) fail(`the ${r.cell} m cells' open light: ${r.open} with more of it from one side than there is`);
      if (r.lit < 0.5) fail(`the ${r.cell} m cells: only ${(r.lit * 100).toFixed(0)}% have any light`);
    }
    res.pairs.forEach((p, k) => {
      if (!(Math.abs(p.median) < 0.3 && p.low > -1.3 && p.high < 1.3)) fail(`the ${res.levels[k + 1].cell} m cells' light is not the ${res.levels[k].cell} m cells': ${p.median?.toFixed(2)} stops off at the median, ${p.low?.toFixed(2)} to ${p.high?.toFixed(2)} for nine tenths`);
    });
    // (by the sky's light alone: a sunlit sea outshines it from below, in the blue too)
    await page.goto(pageUrl({ test: '', frames: '2', w: '160', h: '90', dbg: '7' }));
    await until(page, () => window.__done || window.__error);
    const above = await page.evaluate(async () => {
      const D = window.__debug, o = D.T.lightOpen, out = [];
      for (const g of D.LIGHT) {
        const v = await D.readTexture(o, o.d / 2 + g.L0, g.NY);
        let n = 0, up = 0;
        for (let p = 0; p < v.length; p += 4) if (v[p + 3] > 0.05) { n++; if (v[p + 1] > 0) up++; }
        out.push(up / n);
      }
      return out;
    });
    above.forEach((q, k) => { if (!(q > 0.8)) fail(`the ${res.levels[k].cell} m cells' open light: the sky's comes from above in only ${(q * 100).toFixed(0)}% of them`); });
    note(`the sky's own light comes from above in ${above.map((q) => `${(q * 100).toFixed(0)}%`).join(', ')} of the cells with any from the open`);
    await page.goto(pageUrl({ test: '', freeze: '', dt: '0.1', frames: '100000', w: '160', h: '90' }));
    await until(page, () => window.__frame > 1 || window.__error);
    await page.evaluate(async () => {
      const D = window.__debug, g = D.LIGHT.at(-1), o = D.T.lightOpen, read = async () => [...await D.readTexture(D.T.light, g.L0, g.NY), ...await D.readTexture(o, g.L0, g.NY), ...await D.readTexture(o, o.d / 2 + g.L0, g.NY)];
      const s = window.__again = { slices: new Set(), faded: false, differ: null }, before = await read();
      // (its own layers wiped first: what is never copied home would else be found there as it was)
      for (const [t, z, bytes] of [[D.T.light, 0, 8], [o, 0, 4], [o, o.d / 2, 4]]) {
        D.device.queue.writeTexture({ texture: t.tex, origin: [0, 0, z + g.L0] }, new Uint8Array(t.w * t.h * g.NY * bytes), { bytesPerRow: t.w * bytes, rowsPerImage: t.h }, [t.w, t.h, g.NY]);
      }
      g.I0 += 1000;   // (as if the camera had left it far behind)
      const watch = async () => {
        const j = D.lightJob();
        if (j && j.at < j.steps.length) s.slices.add(`${j.at} ${j.done}`);
        if (j && j.fade > 0 && j.fade < 1) s.faded = true;
        if (g.bakes < 2) return requestAnimationFrame(watch);
        const after = await read();
        s.differ = after.reduce((n, v, k) => n + (v !== before[k] ? 1 : 0), 0);
      };
      requestAnimationFrame(watch);
    });
    await until(page, () => window.__again.differ !== null || window.__error);
    const again = await page.evaluate(() => ({ slices: window.__again.slices.size, faded: window.__again.faded, differ: window.__again.differ }));
    if (again.differ) fail(`the ${res.levels.at(-1).cell} m cells baked anew in slices: ${again.differ} values are not what a bake at once gave`);
    if (again.slices < 4 || !again.faded) fail(`the ${res.levels.at(-1).cell} m cells were baked anew in ${again.slices + 1} slices${again.faded ? '' : ' and did not fade in'}: a frame did more than its share`);
    note(`baked anew over ${again.slices + 1} frames: the same light`);
    note(`lit cells ${res.levels.map((r) => `${(r.lit * 100).toFixed(0)}%`).join(', ')}; a level against the next, apart by (stops: median, 5 to 95%): ${res.pairs.map((p) => `${p.median?.toFixed(2)}, ${p.low?.toFixed(2)} to ${p.high?.toFixed(2)}`).join('; ')}`);
  } finally {
    await done();
  }
}

// The clouds' trace lights its samples out of a list, filled anew for each band of the frame (render/trace.js). Where more of
// them come than the list holds, rays go without light: strips of the frame were black here, at the author's window's size
// (2026-12-25: twice the samples a ray that other views have). Nothing in the piece is as dark as that.
const SOFT_TOPS = { pose: '-394.8,1121.9,6903.6,-2.4937,-0.0275,0.0452,140.6', weather: '-140797.59490859794,-104274.46903285576,-144445.178165785,-107968.63170817307' };
const DARK = 40, CROWDED = 8;   // luma; samples a ray: with fewer the place would prove nothing
async function checkSoftTops(browser, { fail, note, problems }) {
  const r = await testRender(browser, { w: '3114', h: '1445', scale: '0.24', frames: '30', ...SOFT_TOPS }, { viewport: { width: 400, height: 300 }, read: () => window.__debug.litStats });
  problems.push(...r.problems);
  if (!r.png) return fail('the render gave no image');
  const { width, height, data } = decodePng(r.png), n = data.length / (width * height);
  let dark = 0;
  for (let i = 0; i < data.length; i += n) if (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] < DARK) dark++;
  const share = 100 * dark / (width * height);
  if (share > 0.01) fail(`${share.toFixed(2)}% of the frame is nearly black: cloud without light`);
  if (!(r.read?.perRay > CROWDED)) fail(`only ${r.read?.perRay?.toFixed(1)} samples a ray here now, too few to fill the list: the check needs another place`);
  note(`${r.read?.perRay?.toFixed(1)} lit samples a ray, in ${r.read?.bands} bands; ${share.toFixed(2)}% of the frame nearly black`);
}

// ---------------------------------------------------------------- captures, the benchmark, errors

// What the compares and the measurements rely on (tools/screenshot.js): the same capture twice
// is the same image, the still of a capture that hands over more frames (?keep, ?every) is
// the still of one that doesn't, however late the world's worker answers, and a page that renders its start again
// (window.__again), held still, with other jitter and as before, hands over the frames a new page does. The start: a
// tower comes near enough on that way to be grown finer, which a page starting again must take back.
const pngOf = (dataUrl) => Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
// in the page: from the far towers' list (the third of towers) on, every answer of the worker 1.5 s late, in order. The clouds grown
// meanwhile are others then, and so is what there is to lend to those not grown yet
const lateWorker = () => {
  const d = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage');
  let lists = 0;
  Object.defineProperty(Worker.prototype, 'onmessage', { configurable: true, get: d.get, set(fn) {
    d.set.call(this, (e) => {
      if (e.data.towers && !e.data.ground) lists++;
      if (lists >= 3) setTimeout(() => fn(e), 1500); else fn(e);
    });
  } });
};
async function checkReproducible(browser, { fail, note, problems }) {
  const params = { w: '320', h: '180', frames: '8' }, strip = { keep: '3', every: '50' }, jittered = { ...strip, jit: '8' }, held = { keep: '2', every: '1', freeze: '', dt: '0' };
  const read = () => ({ frames: window.__frames, near: window.__debug.towerStats.near });
  const [a, kept, other, still, late] = await pool([
    [params, { read }],
    [{ ...params, ...strip }, { read, again: [{ what: 'held', params: held }, { what: 'other jitter', params: jittered }, { what: 'again', params: strip }] }],
    [{ ...params, ...jittered }, { read }],
    [{ ...params, ...held }, { read }],
    [params, { init: lateWorker }],
  ], AT_ONCE, ([p, options]) => testRender(browser, p, options));
  for (const r of [a, kept, other, still, late]) problems.push(...r.problems);
  const [stillAgain, jitterAgain, back] = kept.runs;
  if (![a, kept, other, still, late, stillAgain, jitterAgain, back].every((r) => r?.png)) return fail('a render gave no image');
  const same = (x, y, what) => { if (!x.equals(y)) fail(`${what}: mean ${difference(decodePng(x), decodePng(y)).mean.toFixed(3)} levels`); };
  same(a.png, kept.png, 'two captures of the same view differ, the second handing over more frames');
  same(a.png, late.png, "a capture hangs on how quickly the world's worker answers");
  if (kept.runs.some((r) => r.fresh)) return fail('the page could not render its start again: the bird flew too far (the check needs a shorter flight)');
  if (kept.read.near === a.read.near) fail('no tower was grown on the way: the check needs another place');
  const frames = (x, y, what) => x.read.frames.forEach((f, k) => same(pngOf(f), pngOf(y.read.frames[k]), `${what}, frame ${k + 1} of ${x.read.frames.length}`));
  frames(kept, back, 'a page that renders its start again gives other images than the first time');
  frames(other, jitterAgain, 'a page that renders its start again with other jitter gives other images than a new page');
  frames(still, stillAgain, 'a page that renders its start again held still gives other images than a new page');
  if (jitterAgain.png.equals(kept.png)) fail("other jitter gave the same image: a run's parameters are not read");
  if (!problems.length) note('the start: alone, with more frames, with a late worker, and three times more in the same page: identical to new pages');
}

async function checkBenchmark(browser, { fail, note, problems, outDir }) {
  const { page, done } = await openPage(browser, problems, { viewport: { width: 320, height: 180 } });
  try {
    // (whether the hint ever showed: by the end it would be gone again)
    await page.addInitScript(() => {
      window.__hintShown = false;
      addEventListener('DOMContentLoaded', () => {
        const el = document.getElementById('hint');
        new MutationObserver(() => { if (el.classList.contains('on')) window.__hintShown = true; }).observe(el, { attributes: true, attributeFilter: ['class'] });
      });
    });
    await page.goto(pageUrl({ bench: '', benchSeconds: '1', benchWarmup: '0.5' }));
    await until(page, () => window.__BENCH__?.done || window.__error);
    const s = await page.evaluate(() => ({
      error: window.__error ?? null,
      summary: window.__BENCH__?.summary ?? '',
      legs: (window.__BENCH__?.legs ?? []).map((l) => ({ name: l.name, frames: l.frameMs.length })),
      panel: !document.getElementById('bench').hidden,
      copy: !document.querySelector('#bench button').hidden,
      hint: window.__hintShown || document.getElementById('hint').classList.contains('on'),
      steered: window.__debug.input.script !== null,
    }));
    if (s.error) return fail(`the page's note says: ${s.error}`);
    if (outDir && s.summary) {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'benchmark.txt'), `${s.summary}\n`);
    }
    if (!s.legs.length) fail('no legs measured');
    for (const leg of s.legs) {
      if (!leg.frames) fail(`the leg "${leg.name}" measured no frames`);
      if (!new RegExp(`^${leg.name} +\\d`, 'm').test(s.summary)) fail(`the summary has no row for the leg "${leg.name}"`);
    }
    for (const line of ['build', 'gpu', 'browser', 'screen', 'memory', 'measured', 'gpu timer', 'bakes', 'all legs']) {
      if (!new RegExp(`^${line} +\\S`, 'm').test(s.summary)) fail(`the summary has no "${line}" line`);
    }
    if (!s.panel || !s.copy) fail('the summary panel or its copy button is hidden');
    if (s.hint) fail('the steering hint showed during the benchmark');
    if (s.steered) fail('the route still steers after the benchmark ended');
    note(`legs: ${s.legs.map((l) => `${l.name} ${l.frames} frames`).join(', ')}${outDir ? ' (benchmark.txt)' : ''}`);
  } finally {
    await done();
  }
}

// Errors that leave nothing wrong on screen must still fail a capture or a check: a WebGPU
// validation error and a lost device, caused here on purpose. Those problems are expected; anything
// else fails the check, as does missing one of them.
async function checkErrors(browser, { fail, note, problems }) {
  const own = [];
  const { page, done } = await openPage(browser, own, { viewport: { width: 200, height: 120 } });
  try {
    await page.goto(pageUrl({ test: '', w: '64', h: '36', frames: '100000' }));
    await until(page, () => window.__frame > 2 || window.__error);
    await page.evaluate(async () => {
      const { device } = window.__debug;
      // (the error arrives on its own, later under load: before the device is lost)
      const heard = new Promise((resolve) => device.addEventListener('uncapturederror', resolve, { once: true }));
      device.createBuffer({ size: 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.MAP_WRITE }); // not allowed together
      await Promise.race([heard, new Promise((resolve) => setTimeout(resolve, 10000))]);
      device.destroy();
      await device.lost;
    });
  } finally {
    await done();
  }
  const expected = [
    ['a validation error', (p) => p.kind === 'webgpu error' && /MAP_WRITE|MapWrite|usage/i.test(p.text)],
    ['a lost device', (p) => p.kind === 'device lost'],
  ];
  const seen = new Set();
  for (const p of own) {
    const matches = expected.filter(([, test]) => test(p));
    for (const [what] of matches) seen.add(what);
    if (!matches.length) problems.push(p);
  }
  const missed = expected.map(([what]) => what).filter((what) => !seen.has(what));
  if (missed.length) fail(`nothing reported ${missed.join(', ')}`);
  else note(`heard ${[...seen].join(' and ')}`);
}

// ---------------------------------------------------------------- main

const invokedPath = process.argv[1] && existsSync(process.argv[1]) ? realpathSync.native(process.argv[1]) : null;
if (invokedPath === realpathSync.native(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const gl = args.includes('--gl') ? args.splice(args.indexOf('--gl'), 2)[1] : 'auto';
  try {
    assertFreshBuild();
    const { browser, kind, gl: adapter } = await launch(gl, (m) => console.log(`checks: ${m}`));
    console.log(`checks: WebGPU adapter = ${kind} (${adapter}), Chromium ${browser.version()}`);
    try {
      const results = await runChecks(browser, { names: args, outDir: join(ROOT, 'screenshots', 'checks') });
      process.exitCode = results.some((r) => r.problems.length) ? 1 : 0;
    } finally {
      await browser.close();
    }
  } catch (err) {
    console.error(`\nchecks: ${err.message}`);
    process.exitCode = 1;
  }
}
