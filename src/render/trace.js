// The clouds' trace, once a frame (shaders/trace.js): where its rays first meet a cloud (tiles of them, then each its own), the march
// through the clouds, which leaves its lit samples in a list, the light of those, by compute passes over that list, and
// their sum on what the march made. traceClouds(ray) is all of it.
//
// The list has room for LIT_MOST samples (chunks/samples.wgsl: about 60 MB); a trace of more rays than surely fit goes in bands. (A sample past its
// end isn't lit: the light of the one before it goes on.)

import { buffer, device, dispatch, enc, pass } from './gpu.js';
import { P, T } from './setup.js';
import { R } from './targets.js';
import { probeData } from './probe.js';
import { tBegin, tEnd } from './timing.js';
import { own as SAMPLES } from '../shaders/chunks/samples.wgsl';

const LIT_MOST = Number(/LIT_MOST = (\d+)u/.exec(SAMPLES)[1]);
const PER_RAY = 8;     // samples a ray may leave on the mean (2.5 to 4 in most views; 5.5 as the camera crosses the top of a billow)
const NEAR_CLOUD = 60; // m: nearer to one the camera may be in it by the time the frame is drawn (the probe is some frames old)
Object.assign(T, { lit: buffer(LIT_MOST * 32), litW: buffer(LIT_MOST * 4), litFirst: buffer(LIT_MOST * 4), litFace: buffer(LIT_MOST * 4), litOut: buffer(LIT_MOST * 16) });
// how many samples there are, how many of them a cloud's first, and the workgroups of the passes over both (at LIGHT, FACE: bytes)
const LIGHT = 16, FACE = 32, NONE = new Uint32Array([0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0]);
T.litN = buffer(NONE.byteLength, GPUBufferUsage.INDIRECT);
const none = device.createBuffer({ size: NONE.byteLength, usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST });
device.queue.writeBuffer(none, 0, NONE);

// ray: the uniforms and resources of its passes (render/frame.js)
export function traceClouds(ray) {
  const w = R.lowW, h = R.lowH;
  Object.assign(ray, { bHit: T.hit, bTile: T.tile, bLit: T.lit, bLitW: T.litW, bLitFirst: T.litFirst, bLitLast: T.litLast, bLitFace: T.litFace, bLitOut: T.litOut, bLitN: T.litN, bLitCount: T.litN });
  tBegin('tiles');
  dispatch(P.findTiles, ray, [Math.ceil(w / 64), Math.ceil(h / 64)]);
  tEnd();
  tBegin('find');
  dispatch(P.find, ray, [Math.ceil(w / 8), Math.ceil(h / 8)]);
  tEnd();
  const own = !probeData || probeData[4] < NEAR_CLOUD, rows = Math.max(1, Math.floor(LIT_MOST / PER_RAY / w));
  tBegin('trace');
  for (let y = 0; y < h; y += rows) {
    const viewport = [0, y, w, Math.min(rows, h - y)];
    enc().copyBufferToBuffer(none, 0, T.litN.buf, 0, NONE.byteLength);
    pass(own ? P.traceOwn : P.trace, [T.cloudCol, T.cloudDepth], ray, { viewport, load: y > 0 });   // (nothing reads past the last)
    dispatch(P.traceFace, ray, [T.litN, FACE]);
    dispatch(P.traceLight, ray, [T.litN, LIGHT]);
    pass(P.traceSum, [T.cloudCol], ray, { viewport, load: true });
  }
  tEnd();
}
