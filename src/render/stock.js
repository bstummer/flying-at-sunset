// The stock: the shapes clouds take that have none of their own, all of them grown by the simulation (render/grow.js)
//
// Out to the horizon stand some 2,200 towers and 2,000 tiles of the sea: grown one by one, minutes of a GPU for clouds a few dozen pixels high
// that the bird rarely comes near. So past 41 km they take the shapes of the TOWERS towers and TILES tiles nearest the world's middle, which
// are grown as the piece starts (render/towers.js, render/seatiles.js), a tower that of one about as high; each is turned, mirrored and stretched its
// own way (by its seed), and stands where the weather has it, as high as it says. So do those nearer by that aren't grown yet, behind the bird in the first minutes
// (render/stream.js). Before the bird comes near, a cloud has its own.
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
export const stockStats = { towers: 0, tiles: 0 };   // (how many shapes it has)
// the towers' orders round the world's middle -> those of them it takes
export function stockFrom(orders) {
  const near = [...orders].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, TOWERS), K = KINDS.towers;
  K.ids = near.map((o) => o.id); K.left = new Set(K.ids);
  return near;
}
// whether it still waits for this one's shape
export const stockWants = (kind, id) => KINDS[kind].left.has(id);
// whether there is enough of it for every cloud to take a shape from: the start waits for that (main.js)
export const stockReady = () => KINDS.towers.ids.length > 0 && !KINDS.sea.left.size && KINDS.towers.have.length >= Math.min(ENOUGH, KINDS.towers.ids.length);
// As the first block is baked it is complete as it is (on a GPU too slow for all of its towers before the first
// picture: one more later would change every tower that took a shape at once)
let used = false;
export function stockUsed() { if (!used) { used = true; KINDS.towers.left.clear(); } }
// whether no more towers' shapes will join it
export const stockWhole = () => KINDS.towers.ids.length > 0 && !KINDS.towers.left.size;
// a shape grown: into its layer (o: a tower's order)
export function stock(kind, id, s, o) {
  if (!stockWants(kind, id)) return;
  const K = KINDS[kind], layer = K.ids.indexOf(id), z0 = layer * K.n[2];
  for (let z = 0; z < K.n[2]; z += OUT) pass(P.stockIn, slices(T[K.tex], z0 + z, OUT), { tSim: s.tex, size: [...K.n, s.R], beyond: K.beyond, z0: z }, { load: false });
  K.left.delete(id);
  K.have.push({ layer, seed: o?.seed, turn: o?.turn, f: s.f, top: s.top, taper: s.taper, size: s.size, floor: s.y0 - (s.deck ?? SEA) }); K.have.sort((a, b) => a.layer - b.layer);
  stockStats.towers = KINDS.towers.have.length; stockStats.tiles = KINDS.sea.have.length;
}
// the tiles, for the bakes: how many there are, room for them and for towers, their box, their floor over the ground (shaders/chunks/deck.wgsl)
export function deckUniforms(apart) { const q = KINDS.sea.have; return { tDeck: T.deck, deck: [...(q[0]?.size ?? [1, 1, 1]), apart], shapes: [q.length === TILES ? TILES : 0, TILES, 0, TOWERS], deckFloor: q[0]?.floor ?? 0 }; }
// The shape a tower H m high takes until it has its own (null: there is none, ?nogrid): one of the stock's, by its seed; turned (cos, sin), its box (m; under 0 along x: mirrored),
// its floor's height over its sea, its top's (m), how much nearer a surface is than the shape has it
const LIKE = 5;     // (one of so many nearest it in height)
export function shapeOf(H, seed) {
  const { have } = KINDS.towers; if (!have.length) return null;
  const put = (s, up, wide, turn, side) => ({ layer: s.layer, turned: [Math.cos(turn), Math.sin(turn)], near: Math.min(up, wide), taper: s.taper, box: [side * s.size[0] * wide, s.size[1] * up, s.size[2] * wide], floor: s.floor * up, top: s.top * up });
  // (one of the stock's own towers, far off: itself)
  const own = have.find((q) => q.seed === seed); if (own) return put(own, own.f, own.f, own.turn, 1);
  const r = mulberry32((seed ^ 0x2c1b3c6d) >>> 0), off = (q) => Math.abs(Math.log(H / q.top));
  const like = [...have].sort((a, b) => off(a) - off(b) || a.layer - b.layer), s = like[Math.floor(r() * Math.min(LIKE, like.length))];
  const up = clamp(H / s.top, 0.6, 1.7);
  return put(s, up, up ** 0.7 * (0.88 + 0.27 * r()), 2 * Math.PI * r(), r() < 0.5 ? -1 : 1);
}
// where a layer of the towers' lies along their texture's depth: from, over how much
export const layerAt = (layer) => [layer / TOWERS, 1 / TOWERS];
