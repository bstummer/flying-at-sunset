// The probe read back: after the probe pass (shaders/probe.js) its buffer is copied out and read
// once the GPU is done, one copy at a time, so the flight and the camera get it a frame or two late:
// probeData (the extinction at the camera and at the bird, the distance to the cloud at the bird,
// the distance to the sea of clouds below it, the distance to the cloud at the camera; and with them how many lit samples a ray of
// the clouds' trace left: render/trace.js) and inCloud (smoothed: whether
// the camera is in cloud: the camera's shake and the mist puffs). In the test mode each frame waits for it (main.js), as if the GPU were
// always that quick.

import { TEST } from '../core/params.js';
import { damp, sat } from '../math.js';
import { device, enc } from './gpu.js';
import { T } from './setup.js';
import { PROBE_AT } from '../shaders/probe.js';
import { BANDS } from './bands.js';

export let probeData = null; // async readback: [sigmaCam, sigmaBird, sdfBird, sdfSeaOnlyBird, sdfCam, litPerRay]
export let inCloud = 0;      // smoothed: is the camera inside cloud?
const COUNTS = 12;           // bytes a band of the trace: samples lit, (clouds' first), samples there was no room for
const probeBuf = device.createBuffer({ label: 'probe', size: T.probe.size + BANDS * COUNTS, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
const MEDIUM = PROBE_AT.medium, FLOOR_D = PROBE_AT.floorD;   // (the fields read)
let probeState = 0;          // 0 idle, 1 copy encoded (mapped after the submit), 2 mapping
let probeNext = null;
let along = [];              // the rays of each band whose counts are in the copy
// (tests wait for each readback before the next frame)
export const probeBusy = () => probeState !== 0;

// after the probe pass: copy it out, unless the last copy is still being read
export function readProbeAsync() {
  if (TEST && probeNext) probeData = probeNext;   // tests: as if the GPU were always done by the next frame
  if (probeState) return;
  enc().copyBufferToBuffer(T.probe.buf, 0, probeBuf, 0, T.probe.size);
  probeState = 1;
  along = [];
}
// the same frame's trace: a band's counts go along with the copy
export function readAlong(counts, rays) {
  if (probeState !== 1 || along.length >= BANDS) return;
  enc().copyBufferToBuffer(counts, 0, probeBuf, T.probe.size + along.length * COUNTS, COUNTS);
  along.push(rays);
}
// after the frame is submitted: read the copy when the GPU is done with it
export function mapProbe() {
  if (probeState !== 1) return;
  probeState = 2;
  probeBuf.mapAsync(GPUMapMode.READ).then(() => {
    const range = probeBuf.getMappedRange(), b = new Float32Array(range), n = new Uint32Array(range, T.probe.size);
    const perRay = Math.max(0, ...along.map((rays, i) => (n[i * COUNTS / 4] + n[i * COUNTS / 4 + 2]) / rays));
    const d = [b[MEDIUM], b[MEDIUM + 1], b[MEDIUM + 2], b[FLOOR_D], b[MEDIUM + 3], perRay];
    probeBuf.unmap();
    if (TEST) probeNext = d; else probeData = d;
    probeState = 0;
  }, () => { probeState = 0; });
}

// (from the first reading on: a flight that starts in cloud starts there, it doesn't fly in)
let seeded = false;
export function updateInCloud(dt) {
  if (!probeData) return;
  const now = sat(probeData[0] / 0.012);
  inCloud = seeded ? damp(inCloud, now, 3.0, dt) : now;
  seeded = true;
}
// (tests: no reading yet, as on a new page: render/frame.js, firstFrameAgain; none is out by then)
export function forgetProbe() { probeData = probeNext = null; inCloud = 0; seeded = false; }
