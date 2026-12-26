// The clouds' trace, once a frame (shaders/trace.js): where its rays first meet a cloud (tiles of them, then each its own), the march
// through the clouds, which leaves its lit samples in a list, the light of those, by compute passes over that list, and
// their sum on what the march made. traceClouds(ray) is all of it.
//
// The list has room for LIT_MOST samples (chunks/samples.wgsl: about 60 MB); a trace that leaves more goes in bands, as many as
// the samples of the last frames ask for (render/bands.js; their numbers come back with the probe, render/probe.js). Where a frame
// leaves more than that all the same, a sample too many isn't lit (the light of the one before it goes on), but every ray's first
// ones are: a ray without any is black (whole strips of the frame were, where the bird skimmed soft tops).

import { buffer, device, dispatch, enc, pass } from './gpu.js';
import { P, T } from './setup.js';
import { R } from './targets.js';
import { bandRows, KEEP, sharedRoom, UNKNOWN } from './bands.js';
import { probeData, readAlong } from './probe.js';
import { tBegin, tEnd } from './timing.js';
import { own as SAMPLES } from '../shaders/chunks/samples.wgsl';

const LIT_MOST = Number(/LIT_MOST = (\d+)u/.exec(SAMPLES)[1]);
const NEAR_CLOUD = 60; // m: nearer to one the camera may be in it by the time the frame is drawn (the probe is some frames old)
Object.assign(T, { lit: buffer(LIT_MOST * 32), litW: buffer(LIT_MOST * 4), litFirst: buffer(LIT_MOST * 4), litFace: buffer(LIT_MOST * 8), litOut: buffer(LIT_MOST * 16) });
// how many samples there are, how many of them a cloud's first, how many found no room, and the workgroups of the passes over the first two (at LIGHT, FACE: bytes)
const LIGHT = 16, FACE = 32, NONE = new Uint32Array([0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0]);
T.litN = buffer(NONE.byteLength, GPUBufferUsage.INDIRECT);
const none = device.createBuffer({ size: NONE.byteLength, usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST });
device.queue.writeBuffer(none, 0, NONE);
// samples a ray, in the band that had the most (the last count, or what is left of a higher one: it comes back a few frames late), and the last frame's bands
export const litStats = { perRay: UNKNOWN, bands: 0 };
export const forgetLit = () => { litStats.perRay = UNKNOWN; };   // (tests: render/frame.js, firstFrameAgain)

// ray: the uniforms and resources of its passes (render/frame.js)
export function traceClouds(ray) {
  const w = R.lowW, h = R.lowH;
  if (probeData) litStats.perRay = Math.max(probeData[5], 0.9 * litStats.perRay);
  const rows = bandRows(w, h, litStats.perRay, LIT_MOST);
  litStats.bands = Math.ceil(h / rows);
  Object.assign(ray, { litKeep: KEEP, litRoom: sharedRoom(w, rows, LIT_MOST), bHit: T.hit, bTile: T.tile, bLit: T.lit, bLitW: T.litW, bLitFirst: T.litFirst, bLitLast: T.litLast, bLitFace: T.litFace, bLitOut: T.litOut, bLitN: T.litN, bLitCount: T.litN });
  tBegin('tiles');
  dispatch(P.findTiles, ray, [Math.ceil(w / 64), Math.ceil(h / 64)]);
  tEnd();
  tBegin('find');
  dispatch(P.find, ray, [Math.ceil(w / 8), Math.ceil(h / 8)]);
  tEnd();
  const own = !probeData || probeData[4] < NEAR_CLOUD;
  tBegin('trace');
  for (let y = 0; y < h; y += rows) {
    const viewport = [0, y, w, Math.min(rows, h - y)];
    enc().copyBufferToBuffer(none, 0, T.litN.buf, 0, NONE.byteLength);
    pass(own ? P.traceOwn : P.trace, [T.cloudCol, T.cloudDepth], ray, { viewport, load: y > 0 });   // (nothing reads past the last)
    dispatch(P.traceFace, ray, [T.litN, FACE]);
    dispatch(P.traceLight, ray, [T.litN, LIGHT]);
    pass(P.traceSum, [T.cloudCol], ray, { viewport, load: true });
    readAlong(T.litN.buf, w * viewport[3]);
  }
  tEnd();
}
