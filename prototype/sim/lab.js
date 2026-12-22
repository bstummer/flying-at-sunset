// scratch experiment: the reference renders' cloud (prototype seeds 5, 6) alone on a flat deck, from the reference's cameras
import { params } from './core/params.js';
import { BLOBS } from './labblobs.js';
// (?labcam=x,y,z,lx,ly,lz,fovx: a camera in the piece's own world)
export const CAM = params.labcam && { cam: params.labcam.slice(0, 3), look: params.labcam.slice(3, 6), fovx: params.labcam[6] * Math.PI / 180 };
export const LAB = (() => {
  if (!params.lab) return null;
  const [seed, az, height, far, fovx = 74, aim = 5600] = params.lab.split(':').map(Number);
  const blobs = BLOBS[seed] ?? [];
  let sx = 0, sz = 0, sw = 0;
  for (const b of blobs) { const w = b[3] * b[3] * (b[4] + b[5]); sx += b[0] * w; sz += b[2] * w; sw += w; }
  const cx = sw ? sx / sw : 0, cz = sw ? sz / sw : 0, a = az * Math.PI / 180;
  const cam = [cx + Math.cos(a) * 17000 * far, height, cz + Math.sin(a) * 17000 * far], look = [cx, aim, cz];
  const cell = { lift: 0, top: 9000, x: cx, z: cz };
  const bub = blobs.map(([x, y, z, rh, ryU, ryD, an, ang, k, age]) => ({ x, y, z, rh, ryU, ryD, an, ang, k, age, bs: Math.max(rh, 1500) * 1.3, act: 1 - age,
    br: Math.max(rh * Math.max(an, 1 / an), ryU, ryD), cell }));
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const b of bub) { box[0] = Math.min(box[0], b.x - b.br); box[1] = Math.min(box[1], b.z - b.br); box[2] = Math.max(box[2], b.x + b.br); box[3] = Math.max(box[3], b.z + b.br); }
  return { cam, look, fovx: fovx * Math.PI / 180, c: { bub, domes: [], towers: [], box }, sea: 2200 };
})();

// (?labswap=seed,x,z,seaLevel,turn,R: the reference's cloud in the piece's own world, at x, z on that sea level, turned (degrees); the world's towers within R of there gone)
export const SWAP = (() => {
  if (!params.labswap) return null;
  const [seed, x, z, sea, turn, R0] = params.labswap, R = Math.abs(R0), a = turn * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), blobs = BLOBS[seed];
  let sx = 0, sz = 0, sw = 0;
  for (const b of blobs) { const w = b[3] * b[3] * (b[4] + b[5]); sx += b[0] * w; sz += b[2] * w; sw += w; }
  const cx = sx / sw, cz = sz / sw, cell = { lift: 0, top: 9000, x, z };
  const bub = blobs.map(([bx, y, bz, rh, ryU, ryD, an, ang, k, age]) => ({ x: x + (bx - cx) * ca - (bz - cz) * sa, y: y - 2000 + sea, z: z + (bx - cx) * sa + (bz - cz) * ca, rh, ryU, ryD, an, ang: ang + a, k, age,
    bs: Math.max(rh, 1500) * 1.3, act: 1 - age, br: Math.max(rh * Math.max(an, 1 / an), ryU, ryD), cell }));
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const b of bub) { box[0] = Math.min(box[0], b.x - b.br); box[1] = Math.min(box[1], b.z - b.br); box[2] = Math.max(box[2], b.x + b.br); box[3] = Math.max(box[3], b.z + b.br); }
  return { c: { bub: R0 < 0 ? [] : bub, domes: [], towers: [], box }, gone: (b) => (Math.hypot(b.x - x, b.z - z) < R) === (R0 > 0) };
})();

export const SIMAT = params.labsim ? { x: params.labsim[0], z: params.labsim[1], sea: params.labsim[2], turn: params.labsim[3] * Math.PI / 180, R: params.labsim[4] } : params.lab?.startsWith('0:') ? { x: 0, z: 0, sea: 2200, turn: 0, R: 0 } : null;
