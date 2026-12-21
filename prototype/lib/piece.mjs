// The piece's light, for the path tracer in it (page/shaders/chunks/paths-piece.wgsl), and the piece's way of making a
// picture of what it gives (pieceDisplay). All of it read from the piece's own sources, so that it follows them:
//   the sun: its direction (src/constants.js's SUN_DIR, 7 degrees up toward -z) and its colour by height (src/render/sun.js)
//   the sky: the piece's sky view at the start's height, read out of the built page (tools/light/sky.js, kept in
//     screenshots/light/sky.json), laid out by azimuth and polar angle for the tracer
//   the sea: a shell of even cloud of the piece's extinction (constants.js's SIGMA) round the planet, its top where a tower's
//     foot stands in it
//   the air: the haze (render/frame.js's HAZE_K, chunks/atmo.wgsl's HAZE_H), the molecules and aerosols (constants.js),
//     and the film's saturation the piece's trace gives a cloud's light before the air (chunks/trace-main.wgsl's CLOUD_SAT)
//   the picture: the sky where the paths met nothing with the sun's disk (taau.wgsl's skyColor, without the high cirrus
//     and layers), then the piece's post, copied (lib/piece-post.mjs: bloom, the meter, the sun's rays, final.wgsl)
// Used by render.mjs (paths --light piece) and tools/develop.mjs.

import { MIE_A, MIE_H, MIE_S, RAY_H, RAY_S, RG, SIGMA, SUN_DIR } from '../../src/constants.js';
import { sunColTable, sunColorAt } from '../../src/render/sun.js';
import { loadSky } from '../../tools/light/sky.js';
import { pixelFilter } from './develop.mjs';
import { constant, param, piecePost } from './piece-post.mjs';

const HAZE_K = param('HAZE_K', 'haze'), HAZE_H = constant('shaders/chunks/atmo.wgsl', 'HAZE_H'), CLOUD_SAT = constant('shaders/chunks/trace-main.wgsl', 'CLOUD_SAT');

// The sea the clouds stand in: its top (m: the generated cloud's base, cut flat at 1900 m and faded in over 300, lies under
// it, as a tower's foot lies in the piece's sea, whose top is 1200 to 3100 m), how deep it is (under that, nothing sends light
// back: a deck of cloud this deep sends back most of what reaches it), and its extinction (the piece's).
export const SEA = { top: 2200, depth: 800, extinction: SIGMA };

const SKY_W = 512, SKY_H = 256;
// a 16-bit float's bits
function half(v) {
  const f = new Float32Array([v]), i = new Uint32Array(f.buffer)[0];
  const s = (i >>> 16) & 0x8000, e = ((i >>> 23) & 0xff) - 127 + 15, m = i & 0x7fffff;
  if (e <= 0) return s | Math.round((m | 0x800000) / 2 ** (14 - e)) >>> 0;
  if (e >= 31) return s | 0x7c00;
  return s | (e << 10) | Math.round(m / 8192);
}

// -> { sun, uniforms (paths.js's o.piece), sky (setSky's), skyAt(dir) }
export async function pieceLight({ sea = SEA, saturation = CLOUD_SAT, haze = HAZE_K } = {}) {
  const s = await loadSky();
  const dirOf = (u, v) => { const az = (u - 0.5) * 2 * Math.PI, po = v * Math.PI; return [Math.sin(po) * Math.sin(az), Math.cos(po), Math.sin(po) * Math.cos(az)]; };
  const bits = new Uint16Array(SKY_W * SKY_H * 4), env = new Float32Array(SKY_W * SKY_H * 3);
  // (under the horizon the sky as just over it: the sea hides what lies there, and the sky view's dark ground, filtered
  // into the rows round the horizon, drew a dark line along it)
  const above = (d) => (d[1] >= 0.002 ? d : [d[0], 0.002, d[2]]);
  for (let y = 0; y < SKY_H; y++) for (let x = 0; x < SKY_W; x++) {
    const c = s.radiance(above(dirOf((x + 0.5) / SKY_W, (y + 0.5) / SKY_H))), p = y * SKY_W + x;
    for (let k = 0; k < 3; k++) { bits[p * 4 + k] = half(c[k]); env[p * 3 + k] = c[k]; }
    bits[p * 4 + 3] = half(1);
  }
  // the sky as the tracer looks it up (bilinear, the azimuth wrapping round)
  const skyAt = (d) => {
    const l = Math.hypot(...d), u = Math.atan2(d[0], d[2]) / (2 * Math.PI) + 0.5, v = Math.acos(Math.max(-1, Math.min(1, d[1] / l))) / Math.PI;
    const fx = u * SKY_W - 0.5, fy = Math.max(0, Math.min(SKY_H - 1, v * SKY_H - 0.5)), x0 = Math.floor(fx), y0 = Math.min(Math.floor(fy), SKY_H - 2), tx = fx - x0, ty = fy - y0;
    const at = (x, y, k) => env[(y * SKY_W + ((x % SKY_W) + SKY_W) % SKY_W) * 3 + k];
    return [0, 1, 2].map((k) => (at(x0, y0, k) * (1 - tx) + at(x0 + 1, y0, k) * tx) * (1 - ty) + (at(x0, y0 + 1, k) * (1 - tx) + at(x0 + 1, y0 + 1, k) * tx) * ty);
  };
  const uniforms = {
    deck: [sea.top - sea.depth, sea.top, sea.extinction],
    air: [haze, saturation, 0, HAZE_H],
    rayS: [...RAY_S.map((v) => v * 1e-3), RAY_H * 1000],
    mie: [(MIE_S + MIE_A) * 1e-3, MIE_H * 1000, 0.5 / (RG * 1000)],
    sunCol: Array.from({ length: 16 }, (_, i) => Array.from(sunColTable.subarray(i * 3, i * 3 + 3))),
  };
  const sky = { w: SKY_W, h: SKY_H, data: Buffer.from(bits.buffer).toString('base64') };
  return { sun: SUN_DIR, uniforms, sky, skyAt, skyHeight: s.camH };
}

// ---- the picture, as the piece makes it
// The sun's disk as the piece's sky draws it (taau.wgsl: its radius, limb darkening and edge; frame.js: its light)
const SUN_R = 0.0052;
function sunDisk(d) {
  const ang = Math.acos(Math.max(-1, Math.min(1, d[0] * SUN_DIR[0] + d[1] * SUN_DIR[1] + d[2] * SUN_DIR[2])));
  if (ang >= SUN_R * 1.6) return 0;
  const x = Math.min(ang / SUN_R, 1), mu = Math.sqrt(Math.max(0, 1 - x * x)), limb = 1 - 0.6 * (1 - mu) - 0.15 * (1 - mu) * (1 - mu);
  const t = Math.max(0, Math.min(1, (ang - SUN_R * 0.92) / (SUN_R * 0.16))), edge = 1 - t * t * (3 - 2 * t);
  return limb * edge / (Math.PI * SUN_R * SUN_R) * 0.9;
}
// the camera of a frame (frame.view: cam, look, up, fovx), as the piece's post takes it
function cameraOf(frame) {
  const v = frame.view, nrm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const fwd = nrm(v.look.map((q, i) => q - v.cam[i])), right = nrm(crs(fwd, v.up ?? [0, 1, 0])), up = crs(right, fwd);
  const tanX = Math.tan(v.fovx * Math.PI / 360);
  return { fwd, right, up, tanX, tanY: tanX * frame.h / frame.w, pos: v.cam };
}
// The frame as the piece's post takes it (its T.scene): linear light, the sky where the paths met nothing (with the sun's
// disk, four by four samples a pixel near it), alpha the share of sky; rows from the bottom
export function pieceScene(sum, frame, skyAt, filter = 0.47) {
  const { w, h, samples } = frame, n = frame.channels, s = pixelFilter(sum, w, h, n, filter), cam = cameraOf(frame);
  const sunCol = sunColorAt(cam.pos[1]), d = new Float32Array(w * h * 4);
  const dirAt = (x, y) => { const nx = (x / w * 2 - 1) * cam.tanX, ny = (y / h * 2 - 1) * cam.tanY, r = [0, 1, 2].map((i) => cam.fwd[i] + cam.right[i] * nx - cam.up[i] * ny), l = Math.hypot(...r); return r.map((q) => q / l); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, o = ((h - 1 - y) * w + x) * 4, cover = Math.min(s[p * n + 3] / samples, 1), c = dirAt(x + 0.5, y + 0.5), b = skyAt(c);
    let disk = 0;
    if (Math.acos(Math.min(1, c[0] * SUN_DIR[0] + c[1] * SUN_DIR[1] + c[2] * SUN_DIR[2])) < SUN_R * 1.6 + 2 * cam.tanX / w) {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) disk += sunDisk(dirAt(x + (i + 0.5) / 4, y + (j + 0.5) / 4)) / 16;
    }
    for (let k = 0; k < 3; k++) d[o + k] = s[p * n + k] / samples + (1 - cover) * (b[k] + disk * sunCol[k]);
    d[o + 3] = 1 - cover;
  }
  return { w, h, d, cam };
}
// A frame in the piece's light -> rgba8 as the piece shows it (lib/piece-post.mjs): { exposure } to fix it, else metered.
// -> { pixels, exposure }
export function pieceDisplay(sum, frame, skyAt, { exposure, filter } = {}) {
  const scene = pieceScene(sum, frame, skyAt, filter);
  const shown = piecePost(scene, { cam: scene.cam, sunDir: SUN_DIR, sunCol: sunColorAt(scene.cam.pos[1]), time: 0, exposure });
  return { pixels: shown.pixels, exposure: shown.exposure };
}
