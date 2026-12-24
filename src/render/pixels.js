// How many pixels the canvas gets, and how far the clouds' scale goes on it. Pure: tests/pixels.test.js.
//
// The clouds' rays cost by their own number, whatever the canvas (the history spreads them over its pixels:
// shaders/taau.wgsl), so on a large screen more pixels cost only what is drawn at full size: the upsampling, the
// bloom, the final image. A canvas of PIXELS stretched over a 4K screen was blurred by the browser once more. It
// starts at PIXELS; before the picture fades in, what those passes take there says how many more fit OWN_MS
// (render/resolution.js), up to MOST (more came out grainier: a ray for every 56th pixel a frame).

export const PIXELS = 2.3e6;
export const MOST = 4.5e6;
const OWN_MS = 3.0;   // of the frame's GPU time (its budget: 12.5)

// How many a window may have at most, however large it is made later (the canvas never has more than its window: render/targets.js).
// now: the canvas's; ownMs: what the passes at full size take a frame; top: MOST, or what the GPU's memory held
export function pixelsFor(now, ownMs, top = MOST) {
  const most = Math.min(top, now * OWN_MS / Math.max(ownMs, 0.05));
  return most > now * 1.15 ? most : now;
}
// The clouds' scale (their resolution over the canvas's) goes from LEAST to MOST_SCALE on a canvas of up to PIXELS; on a
// larger one the same numbers of rays are smaller shares of it: every bound times this
export const LEAST = 0.18, MOST_SCALE = 0.75;
export const raysShare = (px) => Math.sqrt(Math.min(1, PIXELS / px));

// The clouds' detail and outlines are drawn for a pixel of their trace. Its scale is never still (dynamic resolution sets it several
// times a second, by some hundredths each time), and every far edge twitched with it: they follow a scale of their own, which stays
// where it is until the trace's is BAND off, and then eases after it, most of the way in EASE seconds.
export const BAND = 0.12;
const EASE = 1;
export function steadied(shown, scale, dt) {
  const to = Math.min(Math.max(shown, scale / (1 + BAND)), scale * (1 + BAND));
  return shown * Math.pow(to / shown, 1 - Math.exp(-dt / EASE));
}
