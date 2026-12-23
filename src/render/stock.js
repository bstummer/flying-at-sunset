// The stock: the shapes the far clouds take (render/far.js), all of them grown by the simulation (render/grow.js)
//
// Out to the horizon stand some 2,200 towers and 2,000 tiles of the sea: grown one by one, minutes of a GPU for clouds a few dozen pixels high
// that the bird rarely comes near. So past 41 km they take the shapes of the TOWERS towers and TILES tiles nearest the world's middle, which
// are grown as the piece starts (render/towers.js, render/seatiles.js), a tower that of one about as high; each is turned, mirrored and stretched its
// own way (by its seed), and stands where the weather has it, as high as it says. Before the bird comes near, a cloud has its own.
//
// Which shapes are in it depends on the world's seed alone (and on a slow GPU on how many are grown by the first picture). They are kept half as fine as they were grown, the distance to the surface in metres,
// one layer after another in a texture for the towers and one for the tiles (shaders/stock-in.wgsl): 5 MB.

import { clamp, mulberry32 } from '../math.js';
import { SEA } from '../world/plans.js';
import { pass, slices, texture } from './gpu.js';
import { P, T } from './setup.js';

// (the start grows these in any case)
const TOWERS = 12, TILES = 9, OUT = 4;     // (a pass's slices: shaders/stock-in.wgsl)
const ENOUGH = 6;
// ids: whose shape goes into which layer; left: those not grown yet; have: those that are
const KINDS = {
  towers: { room: TOWERS, n: [48, 56, 48], beyond: 0, ids: [], left: new Set(), have: [], tex: 'stock' },
  sea: { room: TILES, n: [48, 20, 48], beyond: 2550, ids: Array.from({ length: TILES }, (_, k) => `${k % 3 - 1},${Math.floor(k / 3) - 1}`), left: new Set(), have: [], tex: 'deck' },
};
for (const K of Object.values(KINDS)) { K.left = new Set(K.ids); T[K.tex] = texture(K.n[0], K.n[1], 'r16float', { depth: K.n[2] * K.room, dim: '3d', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT }); }
export const STOCK_TILES = KINDS.sea.ids;
// how many shapes it has, how many levels were baked before it had them all (tools/checks.js)
export const stockStats = { towers: 0, tiles: 0, late: 0 };
let onFull = () => {}, used = false;
// fn(): called as the last of it is grown, if far clouds were baked before
export function setOnStock(fn) { onFull = fn; }
// the towers' orders round the world's middle -> those of them it takes
export function stockFrom(orders) {
  const near = [...orders].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, TOWERS), K = KINDS.towers;
  K.ids = near.map((o) => o.id); K.left = new Set(K.ids);
  return near;
}
// whether it still waits for this one's shape
export const stockWants = (kind, id) => KINDS[kind].left.has(id);
// As the far clouds are first baked: with ENOUGH towers it is complete as it is (on a GPU too slow for all of them before the first
// picture: one more later would change every far tower at once)
export function stockSettled() { if (used) return; used = true; const { left, have } = KINDS.towers; for (const id of [...left].slice(Math.max(0, ENOUGH - have.length))) left.delete(id); }
// a shape grown: into its layer (o: a tower's order)
export function stock(kind, id, s, o) {
  if (!stockWants(kind, id)) return;
  const K = KINDS[kind], layer = K.ids.indexOf(id), z0 = layer * K.n[2];
  for (let z = 0; z < K.n[2]; z += OUT) pass(P.stockIn, slices(T[K.tex], z0 + z, OUT), { tSim: s.tex, size: [...K.n, s.R], beyond: K.beyond, z0: z }, { load: false });
  K.left.delete(id);
  K.have.push({ layer, seed: o?.seed, turn: o?.turn, f: s.f, top: s.top, taper: s.taper, size: s.size, floor: s.y0 - (s.deck ?? SEA) }); K.have.sort((a, b) => a.layer - b.layer);
  stockStats.towers = KINDS.towers.have.length; stockStats.tiles = KINDS.sea.have.length;
  if (used && Object.values(KINDS).every((q) => !q.left.size)) onFull();
}
// the tiles, for the far bake: how many there are, room for them and for towers, their box, their floor over the ground
export const deckOf = () => { const q = KINDS.sea.have; return { size: q[0]?.size ?? [1, 1, 1], floor: q[0]?.floor ?? 0, shapes: [q.length === TILES ? TILES : 0, TILES, 0, TOWERS] }; };
// The shape a far tower takes, as the far bake reads it (16 floats: shaders/far.wgsl), or null: x and z from the block's corner, its sea's height y0, H
// its own over it, its seed
const LIKE = 5;     // (one of so many nearest it in height)
export function towerShape(x, z, y0, H, seed, out, at) {
  const { have } = KINDS.towers; if (!have.length) return false;
  const put = (s, up, wide, turn, side) => out.set([x, y0, z, s.layer, Math.cos(turn), Math.sin(turn), Math.min(up, wide), s.taper, side * s.size[0] * wide, s.size[1] * up, s.size[2] * wide, s.floor * up, s.top * up, 0, 0, 0], at);
  // (one of the stock's own towers: itself)
  const own = have.find((q) => q.seed === seed); if (own) { put(own, own.f, own.f, own.turn, 1); return true; }
  const r = mulberry32((seed ^ 0x2c1b3c6d) >>> 0), off = (q) => Math.abs(Math.log(H / q.top));
  const like = [...have].sort((a, b) => off(a) - off(b) || a.layer - b.layer), s = like[Math.floor(r() * Math.min(LIKE, like.length))];
  const up = clamp(H / s.top, 0.6, 1.7);
  put(s, up, up ** 0.7 * (0.88 + 0.27 * r()), 2 * Math.PI * r(), r() < 0.5 ? -1 : 1);
  return true;
}
