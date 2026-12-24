// The far clipmap levels: the clouds from 41 km to the horizon
//
// Two levels of render/stream.js's (cells of 320 m to ±102 km, of 800 m to ±256 km), one above the other in a texture they share (T.far). A block's
// ground and the towers around it come from the world's worker (world/far.js); one pass for each FAR_OUT of its layers bakes it (shaders/far.wgsl): the ground under
// tiles of the stock's, and a shape of the stock's for each tower (render/stock.js). No block reads another, and none is baked again.

import { CLIP_LEVELS } from '../constants.js';
import { reachOf } from '../world/body.js';
import { FAR_MOST, FAR_ROW, groundSide } from '../world/far.js';
import { SEA_TILE } from '../world/sea.js';
import { FAR_OUT } from '../shaders/volumes.js';
import { buffer, device, flush, pass, slices, texture } from './gpu.js';
import { P, T } from './setup.js';
import { deckUniforms, shapeOf } from './stock.js';

const LV = CLIP_LEVELS.filter((L) => L.far), NZ = LV.reduce((n, L) => n + L.nz, 0), { n: N } = LV[0];
T.far = texture(N, N, 'r16float', { depth: NZ, dim: '3d', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT });
// (where a level lies in it, for the lookups: how much of its depth a metre up is, its first layer, and the lowest and the highest it reads)
export const farPlace = (L) => ({ up: 1 / (NZ * L.cellV), at: [L.z0 / NZ, (L.z0 + 0.5) / NZ, (L.z0 + L.nz - 0.5) / NZ, 0] });
// What the bakes of a frame read of their blocks, one after another (vec4f): a frame's first starts at 0 again, as the last frame's are submitted
// before it writes any. blockData: a block's ground (world/far.js), and room for `rows` more after it -> its uniforms, where the rest starts
const ROOM = 1 << 17;
T.blocks = buffer(ROOM * 16);
let used = 0;
export const blocksFrame = () => { used = 0; };
export function blockData({ L, gi, gj, ni, nj, req }, rest = null, rows = 0) {
  const { ground } = req.reply, first = Math.ceil(ground.length / 4), size = first + rows;
  if (used + size > ROOM) { flush(); used = 0; }     // (the queue writes at once: the bakes that read it first)
  const data = new Float32Array(4 * size), b0 = used; data.set(ground); if (rows) data.set(rest.subarray(0, 4 * rows), 4 * first);
  device.queue.writeBuffer(T.blocks.buf, b0 * 16, data);
  used += size;
  return { vals: { bBlock: T.blocks, cellH: L.cell, cellV: L.cellV, maxD: L.maxD, b0, side: groundSide(Math.max(ni, nj) * L.cell, L.ground), ground: L.ground, org: [gi * L.cell, gj * L.cell] }, at: b0 + first };
}
// what a block asks the worker for
export const farAsk = (L, gi, gj, ni, nj) => ({ kind: 'far', x0: gi * L.cell, z0: gj * L.cell, w: Math.max(ni, nj) * L.cell, cell: L.ground, pad: L.maxD });
// ... and what its bake takes, estimated (ms on the NVIDIA laptop)
export const farCost = (job) => job.L.nz / FAR_OUT * (0.013 + job.ni * job.nj * 1.0e-6 * (8 + 1.5 * job.req.reply.towers.length / FAR_ROW));
const rows = new Float32Array(16 * FAR_MOST);
export function bakeFar(job, tex0) {
  const { L, ni, nj, req: { reply: { towers } } } = job;
  let n = 0;
  for (let k = 0; k < towers.length; k += FAR_ROW) {
    const [x, z, y0, H, seed] = towers.subarray(k, k + FAR_ROW), s = shapeOf(H, seed); if (!s) break;
    rows.set([x, y0, z, s.layer, ...s.turned, s.near, s.taper, ...s.box, s.floor, s.top, reachOf(H), 0, 0], 16 * n++);
  }
  const { vals, at } = blockData(job, rows, 4 * n), tile0 = vals.org.map((v) => Math.floor(v / SEA_TILE)), deck = deckUniforms(SEA_TILE);
  Object.assign(vals, deck, { tStock: T.stock, tex0, t0: at, towers: n, tile0, tileAt: [vals.org[0] - tile0[0] * SEA_TILE, vals.org[1] - tile0[1] * SEA_TILE, deck.deckFloor] });
  for (let z = 0; z < L.nz; z += FAR_OUT) pass(P.far, slices(T.far, L.z0 + z, FAR_OUT), Object.assign({}, vals, { z0: z }), { viewport: [...tex0, ni, nj] });
}
