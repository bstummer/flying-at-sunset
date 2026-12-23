// The far clipmap levels: the clouds from 41 km to the horizon
//
// Two levels of render/stream.js's (cells of 320 m to ±102 km, of 800 m to ±256 km), one above the other in a texture they share (T.far). A block's
// ground and the towers around it come from the world's worker (world/far.js); one pass for each FAR_OUT of its layers bakes it (shaders/far.wgsl): the ground under
// tiles of the stock's, and a shape of the stock's for each tower (render/stock.js). No block reads another, and none is baked again, unless the stock had
// too few shapes by the first frame, on a slow GPU.

import { CLIP_LEVELS } from '../constants.js';
import { FAR_MOST, FAR_ROW, groundSide } from '../world/far.js';
import { SEA_TILE } from '../world/sea.js';
import { FAR_OUT } from '../shaders/volumes.js';
import { buffer, device, flush, pass, slices, texture } from './gpu.js';
import { P, T } from './setup.js';
import { deckOf, stockSettled, towerShape } from './stock.js';

const LV = CLIP_LEVELS.filter((L) => L.far), NZ = LV.reduce((n, L) => n + L.nz, 0), { n: N } = LV[0];
T.far = texture(N, N, 'r16float', { depth: NZ, dim: '3d', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT });
// (where a level lies in it, for the lookups: how much of its depth a metre up is, its first layer, and the lowest and the highest it reads)
export const farPlace = (L) => ({ up: 1 / (NZ * L.cellV), at: [L.z0 / NZ, (L.z0 + 0.5) / NZ, (L.z0 + L.nz - 0.5) / NZ, 0] });
// what the bakes of a frame read, block after block (vec4f), as stream.js's bubbles
const ROOM = 1 << 17;
T.farIn = buffer(ROOM * 16);
let used = 0;
export const farFrame = () => { used = 0; };
// what a block asks the worker for
export const farAsk = (L, gi, gj, ni, nj) => ({ kind: 'far', x0: gi * L.cell, z0: gj * L.cell, w: Math.max(ni, nj) * L.cell, cell: L.ground, pad: L.maxD });
// ... and what its bake takes, estimated (ms on the NVIDIA laptop)
export const farCost = (job) => job.L.nz / FAR_OUT * (0.013 + job.ni * job.nj * 1.0e-6 * (8 + 1.5 * job.req.reply.towers.length / FAR_ROW));
export function bakeFar({ L, gi, gj, ni, nj, req }, tex0) {
  stockSettled();
  const { ground, towers } = req.reply, w = Math.max(ni, nj) * L.cell, side = groundSide(w, L.ground), rows = Math.ceil(ground.length / 4);
  const data = new Float32Array(4 * (rows + 4 * FAR_MOST)); data.set(ground);
  let n = 0;
  for (let k = 0; k < towers.length; k += FAR_ROW) if (towerShape(towers[k], towers[k + 1], towers[k + 2], towers[k + 3], towers[k + 4], data, 4 * (rows + 4 * n))) n++;
  const size = rows + 4 * n;
  if (used + size > ROOM) { flush(); used = 0; }     // (the queue writes at once: the bakes that read it first)
  device.queue.writeBuffer(T.farIn.buf, used * 16, data, 0, 4 * size);
  const org = [gi * L.cell, gj * L.cell], tile = org.map((v) => Math.floor(v / SEA_TILE)), deck = deckOf();
  const vals = {
    bBub: T.farIn, tStock: T.stock, tDeck: T.deck, tex0, cellH: L.cell, cellV: L.cellV, maxD: L.maxD, b0: used, t0: used + rows, towers: n, side, ground: L.ground,
    org, tile0: tile, tileAt: [org[0] - tile[0] * SEA_TILE, org[1] - tile[1] * SEA_TILE, deck.floor], deck: [...deck.size, SEA_TILE], shapes: deck.shapes, z0: 0,
  };
  used += size;
  for (let z = 0; z < L.nz; z += FAR_OUT) pass(P.far, slices(T.far, L.z0 + z, FAR_OUT), Object.assign({}, vals, { z0: z }), { viewport: [...tex0, ni, nj] });
}
