// Clouds going over slowly from one shape to another in the middle level (render/stream.js), where the bird may see them
//
// A cloud behind the bird has one of the stock's shapes until its own is grown (render/stock.js). Where nobody looks the level takes the new one at once;
// in view it goes over in SECONDS. The blocks of the clouds waiting (as many as there are SLOTS for) are baked into a store beside the level
// while the level's own are copied into another, and each frame then writes the two, mixed, back into the level: the distances to the old and the new cloud,
// so billows sink as others swell. Then the blocks are baked for good, with how lively they are, and shadows and light follow (settle).

import { params } from '../core/params.js';
import { smoothstep } from '../math.js';
import { NOUT } from '../shaders/volumes.js';
import { buffer, device, enc, pass, slices, texture } from './gpu.js';
import { P } from './setup.js';

const ACROSS = 12, DOWN = 8, SLOTS = ACROSS * DOWN, SECONDS = 8;
const TU = GPUTextureUsage;
export const morphStats = { waiting: 0, blocks: 0, done: 0 };

export class Morph {
  constructor(L) {
    this.L = L; this.waiting = []; this.blocks = []; this.spots = []; this.left = 0; this.at = -1;   // (left: blocks not baked yet; at: how far they have gone over, under 0: not begun)
    if (params.nogrid) return;   // (nothing grows)
    const size = [ACROSS * L.chunk, DOWN * L.chunk, 'r16float'], store = (usage) => texture(...size, { depth: L.nz, dim: '3d', usage: TU.TEXTURE_BINDING | usage });
    this.from = store(TU.COPY_DST); this.to = store(TU.RENDER_ATTACHMENT); this.places = buffer(SLOTS * 32);
  }
  // a cloud with a new shape: over(), the blocks it reaches; now(), called as they are to hold it; spot: where, for the light
  add(change) { this.waiting.push(change); }
  // between two frames' bakes: those gone over are baked for good (settle: render/stream.js), then the next few begin. Returns the blocks to bake for them
  next(settle) {
    const { L } = this;
    if (this.blocks.length) {
      if (this.at < 1) return [];
      settle(L, this.blocks.map((b) => this.whole(b.ci, b.cj)).filter(Boolean), this.spots);
      this.blocks = []; this.spots = []; this.at = -1; morphStats.done++;
      return [];
    }
    const all = new Map();
    while (this.waiting.length) {
      const more = new Map(all);
      for (const b of this.waiting[0].over()) { const ci = Math.floor(b.gi / L.chunk), cj = Math.floor(b.gj / L.chunk); more.set(`${ci},${cj}`, [ci, cj]); }
      if (more.size > SLOTS && all.size) break;
      const c = this.waiting.shift(); c.now(); this.spots.push(c.spot); for (const [k, v] of more) if (all.size < SLOTS) all.set(k, v);
    }
    this.blocks = [...all.values()].map(([ci, cj]) => this.whole(ci, cj)).filter(Boolean).map((b, k) => ({ ...b, slot: [k % ACROSS * L.chunk, Math.floor(k / ACROSS) * L.chunk] }));
    this.left = this.blocks.length; if (!this.left) this.spots = [];
    morphStats.waiting = this.waiting.length; morphStats.blocks = this.left;
    return this.blocks.map((b) => ({ ...b }));
  }
  // block (ci, cj) of the level, as far as its window goes (null: outside)
  whole(ci, cj) {
    const { L } = this, c = L.chunk, gi = Math.max(L.gi, ci * c), gj = Math.max(L.gj, cj * c), ni = Math.min(L.gi + L.n, (ci + 1) * c) - gi, nj = Math.min(L.gj + L.n, (cj + 1) * c) - gj;
    return ni > 0 && nj > 0 ? { L, ci, cj, gi, gj, ni, nj } : null;
  }
  // (a block's bake: NOUT slices of the scratch into the store)
  bakeInto(job, from, z0) { pass(P.morphIn, slices(this.to, z0, NOUT), { tBake: from, z0, tex0: job.slot }, { viewport: [...job.slot, job.ni, job.nj] }); }
  // (one of them baked; the last: what the level holds there now is kept beside, and they begin)
  baked() {
    if (--this.left) return;
    for (const b of this.blocks) enc().copyTextureToTexture({ texture: this.L.vol.tex, origin: [...this.texel(b), 0] }, { texture: this.from.tex, origin: [...b.slot, 0] }, [b.ni, b.nj, this.L.nz]);
    this.at = 0; this.placed();
  }
  texel(b) { const n = this.L.n; return [((b.gi % n) + n) % n, ((b.gj % n) + n) % n]; }
  placed() { const a = new Float32Array(SLOTS * 8); this.blocks.forEach((b, k) => a.set([...this.texel(b), ...b.slot, b.ni, b.nj, 0, 0], 8 * k)); device.queue.writeBuffer(this.places.buf, 0, a); }
  // once a frame: on by dt s
  step(dt) {
    if (this.at < 0 || this.at >= 1 || !this.blocks.length) return;
    this.at = Math.min(1, this.at + dt / SECONDS);
    const { L } = this, vals = { tMorphA: this.from, tMorphB: this.to, bMorph: this.places, n: L.n, share: smoothstep(0, 1, this.at) };
    for (let z0 = 0; z0 < L.nz; z0 += NOUT) pass(P.morph, slices(L.vol, z0, NOUT), { ...vals, z0 }, { load: true, count: 4, instances: this.blocks.length });
  }
  // the level's window has moved (never while blocks are baked for this: stream.js, shiftLevel): what doesn't lie wholly in it any more (45 km off
  // and more: nobody sees it there) goes over no further, and what of it is still in it is baked for good
  shifted(settle) {
    const { L } = this, inside = (b) => b.gi >= L.gi && b.gj >= L.gj && b.gi + b.ni <= L.gi + L.n && b.gj + b.nj <= L.gj + L.n, out = this.blocks.filter((b) => !inside(b));
    if (!out.length) return;
    this.blocks = this.blocks.filter(inside);
    const last = !this.blocks.length;
    settle(L, out.map((b) => this.whole(b.ci, b.cj)).filter(Boolean), last ? this.spots : []);
    if (last) { this.spots = []; this.at = -1; } else this.placed();
  }
}
