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

// screen: the window's own pixels; now: the canvas's; ownMs: what the passes at full size take a frame
export function pixelsFor(screen, now, ownMs) {
  const most = Math.min(screen, MOST, now * OWN_MS / Math.max(ownMs, 0.05));
  return most > now * 1.15 ? most : now;
}
// The clouds' scale (their resolution over the canvas's) goes from LEAST to MOST_SCALE on a canvas of up to PIXELS; on a
// larger one the same numbers of rays are smaller shares of it: every bound times this
export const LEAST = 0.2, MOST_SCALE = 0.75;
export const raysShare = (px) => Math.sqrt(Math.min(1, PIXELS / px));
