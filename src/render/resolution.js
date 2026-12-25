// Dynamic resolution: the clouds are traced at R.scale of the canvas (0.18–0.75, on a canvas over 2.3 Mpx as many
// rays: render/pixels.js; 0.5 at the start, 0.36 on touch devices), adapted so frames stay within budget. With GPU timestamps it keeps the GPU
// under 12.5 ms a frame (the span from a frame's first pass to its last: where passes overlap, as
// on a phone's Mali, their own times summed count the overlap again), solving for the rays'
// share (RAYS: the passes that take as long as there are rays); without them, or where even the span says more than the time between frames allows
// (render/gputrust.js: then from the start's scale again), it aims for 60 fps by frame times (their
// 75th percentile: where the GPU falls behind, frames come in bursts, and the median says all is
// well), or for the rate the display or the browser caps at (much cheaper frames coming no faster).
// The ceiling it may rise to recovers after hitches. If even the cheapest clouds are too slow, and
// the frames come late, the canvas gets fewer pixels (R.maxPixels); before the picture fades in, a
// GPU with time for them gives a large screen more (morePixels). In the test mode it only hands
// over the GPU times (window.__gpu). Fewer pixels come back a step at a time once the clouds have had room to spare for a while (recover).

import { TEST } from '../core/params.js';
import { COARSE } from '../core/page.js';
import { clamp } from '../math.js';
import { R } from './targets.js';
import { CPUPROF, gpuTimer } from './timing.js';
import { mean, median, timestampTrust } from './gputrust.js';
import { LEAST, MOST_SCALE, pixelsFor } from './pixels.js';

// (steps: how often the timestamps have set the scale: the first FIRST go all the way at once, and the canvas fades in after them: main.js)
const FIRST = 2;
// a scale as on a canvas of 2.3 Mpx, on this one; the least there is, and all but that
const at = k => k * R.share, least = () => at(LEAST), low = () => at(LEAST * 1.05);
export const settling = () => Boolean(gpuTimer) && !TEST && DR.trust.trusted && DR.gpuMiss < 5 && DR.steps < FIRST;
export const DR = { steps: 0, own: Infinity, sized: false, acc: [], cool: 0, ceiling: MOST_SCALE, gpuN: 0, gpuFresh: 0, gpuMiss: 0, slow: 0, warm: 0,
  cap: 0, probe: null, calm: 0, calmNeed: 12, settled: false, fastWait: 0, win: 0, raisedWin: -99,
  trust: timestampTrust(), gaps: [], spans: [], gapMean: 0,
  full: 0, fit: 0, fitNeed: 20, raised: Infinity };   // (the pixels before they were lowered, 0: they weren't; s with room to spare, how many it takes; s since they were raised)
const START = R.scale;
// (without the finding passes, as long as half of the trace, every step went too far, and the next back)
const RAYS = ['find', 'trace'];
const GPU_BUDGET = 12.5; // ms: leaves headroom for the browser at 60 Hz
const TRUST_FRAMES = 30; // the while over which the timestamps are held to the frames (render/gputrust.js)
export function adaptResolution(dtMs) {
  if (TEST) { if (gpuTimer) { gpuTimer.poll(); window.__gpu = CPUPROF ? gpuTimer.sum : gpuTimer.ms; } return; }
  recover(dtMs);
  if (++DR.warm < 8) { if (gpuTimer) { gpuTimer.poll(); gpuTimer.frames(); } return; }    // shader warm-up frames
  if (gpuTimer && DR.gpuMiss < 5 && DR.trust.trusted) {
    const got = gpuTimer.poll();
    DR.gpuFresh += Object.keys(got).length;
    if (got.taau > 0 && got.post > 0) DR.own = Math.min(DR.own, (got.taau + got.post + (got.bird ?? 0)) / (R.w * R.h));   // (ms a pixel of the canvas, at its best)
    // timestamps that say more GPU time a frame than the frames allow: frame times from here on,
    // from the start's scale (what the timestamps lowered it to was their mistake)
    if (dtMs < 250) DR.gaps.push(dtMs);
    for (const f of gpuTimer.frames()) DR.spans.push(f[1]);
    if (DR.gaps.length >= TRUST_FRAMES) {
      DR.gapMean = mean(DR.gaps);
      const trusted = DR.trust.add(median(DR.spans), DR.gapMean);
      DR.gaps.length = 0; DR.spans.length = 0;
      if (!trusted) { R.scale = at(START); DR.ceiling = at(MOST_SCALE); DR.slow = 0; return; }
    }
    if (++DR.gpuN < (DR.steps < FIRST ? 5 : 10)) return;
    DR.gpuN = 0;
    // the frame's GPU time, and the rays' share of it as of the groups' own times
    // (the towers' growing goes on top of the budget: render/towers.js; the frame has room for it)
    const tot = Math.max(gpuTimer.spanMs - Math.min(gpuTimer.ms.grow || 0, 2.5), 0.1), tr = gpuTimer.sumMs > 0 ? tot * RAYS.reduce((t, k) => t + (gpuTimer.ms[k] || 0), 0) / Math.max(gpuTimer.sumMs - (gpuTimer.ms.grow || 0), 0.1) : 0;
    // no fresh results for a while (always disjoint, or never available): use frame times instead
    if (!DR.gpuFresh || !tot || !tr) { DR.gpuMiss++; DR.gpuFresh = 0; return; }
    DR.gpuMiss = 0; DR.gpuFresh = 0;
    const fixed = Math.max(tot - tr, 0);
    const budget = Math.max(GPU_BUDGET - fixed, 1.5);
    let k = Math.sqrt(budget / tr);
    k = tot > GPU_BUDGET ? clamp(k, DR.steps < FIRST ? 0.4 : 0.8, 0.98) : clamp(k, 1.0, 1.05);
    DR.steps++;
    if (Math.abs(k - 1) > 0.015) R.scale = clamp(R.scale * k, least(), at(MOST_SCALE));
    if (DR.steps >= FIRST && !DR.sized && !DR.full && R.screen > R.maxPixels) morePixels();   // (full: lowered a while ago: recover's, first)
    // even the cheapest clouds don't fit, and the frames come late: render fewer full-resolution
    // pixels (frames on time say the GPU isn't what holds them back)
    if (R.scale <= low() && tot > GPU_BUDGET * 1.3 && DR.gapMean > 16.7 * 1.12) { if (++DR.slow > 6) downgradePixels(); } else DR.slow = 0;
    return;
  }
  if (dtMs > 250) return;                     // tab switch, hitch
  DR.acc.push(dtMs);
  const target = Math.max(16.7, DR.cap);      // the frame interval we aim for
  // far over budget (weak GPU, very heavy scene): react within a few frames instead of a full
  // window; once settled at most every 1.5 s, so a hitch can't collapse the resolution
  if (--DR.fastWait <= 0 && DR.acc.length >= 4 && R.scale > low()) {
    const last4 = DR.acc.slice(-4);
    if (last4.every(v => v > Math.max(45, target * 1.6))) {
      if (!DR.probe) DR.probe = { scale: R.scale, ceiling: DR.ceiling, p75: Math.min(...last4), n: 1 };
      R.scale = Math.max(least(), R.scale * 0.72); DR.ceiling = Math.max(at(LEAST * 1.09), R.scale * 1.1); DR.acc.length = 0;
      DR.fastWait = DR.settled ? 90 : 0;
      return;
    }
  }
  if (DR.acc.length < 24) return;
  // (the 75th percentile: frames that come in bursts, half of them on time, read as late)
  const sorted = DR.acc.slice().sort((a, b) => a - b);
  const p75 = sorted[(sorted.length * 3) >> 2], quick = sorted[sorted.length >> 2];
  DR.acc.length = 0; DR.win++;
  if (DR.cap && quick < DR.cap * 0.8) { DR.cap = 0; DR.calmNeed = 12; }   // the cap was lifted
  if (DR.cool > 0) { DR.cool--; return; }
  if (p75 > target * 1.12) {                  // missing frames
    const pr = DR.probe || (DR.probe = { scale: R.scale, ceiling: DR.ceiling, p75, n: 0 });
    if (pr.scale >= at(0.3) && (R.scale < pr.scale * 0.6 || R.scale <= low()) && p75 > pr.p75 * 0.88) {
      // much cheaper frames did not come any faster: the display or the browser caps the frame
      // rate, not the GPU. Restore the resolution and aim for that rate instead.
      DR.cap = p75; R.scale = pr.scale; DR.ceiling = pr.ceiling;
      DR.probe = null; DR.cool = 2; DR.slow = 0; DR.calm = 0; DR.calmNeed = 12;
      return;
    }
    // the cheapest clouds are still too slow: render fewer full-resolution pixels
    if (R.scale <= low() && p75 > target * 1.4) { if (++DR.slow > 4) { downgradePixels(); return; } } else DR.slow = 0;
    const stuck = pr.n > 0 && p75 > pr.p75 * 0.97;   // no response to the last step: step faster
    R.scale = Math.max(least(), R.scale * (stuck ? 0.8 : p75 > target * 1.55 ? 0.84 : 0.92));
    pr.n++;
    DR.ceiling = Math.max(at(LEAST * 1.09), R.scale * 1.04);
    DR.cool = 2; DR.calm = 0;
    if (DR.win - DR.raisedWin < 10) DR.calmNeed = Math.min(DR.calmNeed * 2, 96);
  } else {
    DR.probe = null; DR.slow = 0; DR.settled = true;
    // after a calm stretch the ceiling rises again: a hitch or a heavy moment must not lower the
    // quality for good (the stretch doubles whenever the raised resolution proves too slow)
    if (++DR.calm >= DR.calmNeed && DR.ceiling < at(MOST_SCALE)) { DR.ceiling = Math.min(at(MOST_SCALE), DR.ceiling * 1.03); DR.raisedWin = DR.win; }
    if (p75 < target * 0.75 || (p75 < target * 1.05 && R.scale < DR.ceiling)) {
      R.scale = Math.min(DR.ceiling, R.scale * 1.05);
      DR.cool = 2;
    }
  }
}
// Once the clouds' scale is right on a window larger than the canvas (at the start, or once a small one is made large): does it
// get more pixels? The rays stay as many; one more step settles them on what the frame has left (the history starts afresh: at
// the start the picture hasn't faded in yet)
function morePixels() {
  DR.sized = true;
  if (COARSE) return;
  const now = R.w * R.h, most = pixelsFor(now, DR.own * now, R.top), n = Math.min(R.screen, most);
  if (most <= now) return;
  R.maxPixels = most;   // (a window made larger later gets them too)
  R.scale *= Math.sqrt(now / n);
  DR.steps = FIRST - 1;
}
// (the clouds stay at their floor, and rise from there where the fewer pixels leave room: set back
// to 0.32 of 0.7 the pixels, they cost 1.5 times what was too slow, and a phone's Mali fell behind
// again after each step until the scale came down, leg 12)
function downgradePixels() {
  DR.slow = 0; DR.probe = null;
  const now = Math.min(R.maxPixels, R.w * R.h);   // (the canvas's own, in a window smaller than it may be)
  if (now <= 0.55e6) return;
  // (raised a moment ago: too soon, so the next try waits twice as long)
  if (DR.raised < 60) { DR.fitNeed = Math.min(DR.fitNeed * 2, 320); DR.raised = Infinity; }
  DR.full ||= R.maxPixels; DR.fit = 0;
  R.maxPixels = Math.max(0.55e6, now * 0.7);
  DR.ceiling = MOST_SCALE;
}
// A heavy spell (another program on the GPU, a laptop's battery) must not cost the picture its sharpness for good: once the clouds have
// had a third more rays than the fewest for DR.fitNeed s, the canvas gets a step of its pixels back, its rays staying as many
function recover(dtMs) {
  if (dtMs > 250) return;
  DR.raised += dtMs / 1000;
  if (!DR.full) return;
  DR.fit = R.scale > at(LEAST * 1.15) ? DR.fit + dtMs / 1000 : 0;
  if (DR.fit < DR.fitNeed) return;
  const now = R.maxPixels, n = Math.min(DR.full, R.top, now / 0.7);
  DR.fit = DR.raised = 0;
  if (n >= Math.min(DR.full, R.top)) DR.full = 0;
  const px = R.w * R.h, to = Math.min(R.screen, n);
  if (to > px) R.scale *= Math.sqrt(px / to);
  R.maxPixels = n;
}
