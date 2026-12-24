// The clipmaps' blocks and their queue (src/render/blocks.js): a block's ground is another place's, or none, where it doesn't
// start and end on the ground's nodes, and two kinds of jobs that wait for each other would stop the world for good.

import test from 'node:test';
import assert from 'node:assert/strict';
import { blocksOver, nextJob, rectBlocks, waiting } from '../src/render/blocks.js';
import { CLIP_LEVELS } from '../src/constants.js';
import { groundOver, groundSide } from '../src/world/far.js';

// (the near levels as render/stream.js makes them, their windows on whole steps)
const NEAR = CLIP_LEVELS.filter((L) => !L.far).map((L) => ({ ...L, step: 16, chunk: 32 }));
let n = 1;
const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647;

test('the blocks baked again over a cloud start and end on the nodes of their ground, and cover all of it in the window', () => {
  for (const L of NEAR) {
    for (let k = 0; k < 400; k++) {
      const at = { x: (rnd() - 0.5) * 2e5, z: (rnd() - 0.5) * 2e5 }, r = 500 + 9000 * rnd();
      const W = { ...L, gi: Math.round(at.x / L.cell / 16 + (rnd() - 0.5) * L.n / 12) * 16 - L.n / 2, gj: Math.round(at.z / L.cell / 16 + (rnd() - 0.5) * L.n / 12) * 16 - L.n / 2 };
      const blocks = blocksOver(W, at, r);
      for (const b of blocks) {
        const w = Math.max(b.ni, b.nj) * L.cell;
        assert.ok(Number.isInteger(b.gi * L.cell / L.ground) && Number.isInteger(b.gj * L.cell / L.ground) && Number.isInteger(groundSide(w, L.ground)), `${L.cell} m cells: block ${b.gi}, ${b.gj}, ${b.ni} x ${b.nj}`);
        assert.ok(b.gi >= W.gi && b.gj >= W.gj && b.gi + b.ni <= W.gi + L.n && b.gj + b.nj <= W.gj + L.n);
        assert.equal(Math.floor(b.gi / L.chunk), Math.floor((b.gi + b.ni - 1) / L.chunk));   // (never over the texture's edge)
      }
      const cells = blocks.reduce((s, b) => s + b.ni * b.nj, 0), holds = (i, j) => blocks.some((b) => i >= b.gi && i < b.gi + b.ni && j >= b.gj && j < b.gj + b.nj);
      const all = []; rectBlocks(W, W.gi, W.gj, W.gi + L.n, W.gj + L.n, all);
      assert.ok(cells <= all.reduce((s, b) => s + b.ni * b.nj, 0));
      for (let q = 0; q < 20; q++) {
        const i = Math.floor((at.x + (2 * rnd() - 1) * r) / L.cell), j = Math.floor((at.z + (2 * rnd() - 1) * r) / L.cell), inside = i >= W.gi && j >= W.gj && i < W.gi + L.n && j < W.gj + L.n;
        assert.equal(holds(i, j), inside, `${L.cell} m cells: cell ${i}, ${j}`);
      }
    }
  }
  // (what such a block's ground is made of)
  const g = groundOver(-3 * 512, 5 * 512, 2048, 512);
  assert.equal(g.length, 2 * groundSide(2048, 512) ** 2);
  assert.ok(g.every(Number.isFinite));
});

test("the queue never stands: the shadow volume's jobs wait for the coarser levels, and those behind them go first", () => {
  const tsv = { L: { tsv: true } }, level = (k) => ({ L: { k } });
  assert.equal(nextJob([], true), null);
  const [a, b, c] = [level(1), level(2), level(1)];
  assert.equal(nextJob([a, tsv], true), a);
  assert.equal(nextJob([tsv, a], false), tsv);
  // (alone, they wait for a level whose jobs aren't queued yet)
  assert.equal(nextJob([tsv, { ...tsv }], true), null);
  // all of them run, each level's in its order, the shadow volume's once the levels are done
  const queue = [tsv, { ...tsv }, a, b, c], ran = [];
  for (let k = 0, job; k < 20 && (job = nextJob(queue, queue.some((j) => !j.L.tsv))); k++) { assert.equal(job, queue[0]); ran.push(queue.shift()); }
  assert.deepEqual(ran.slice(0, 3), [a, b, c]);
  assert.equal(ran.length, 5);
});

test('a block that waits is not queued twice, one begun or of another level is', () => {
  const L = { k: 0 }, b = { L, gi: 32, gj: -64, ni: 16, nj: 32 }, whole = { L, gi: 32, gj: -64, ni: 32, nj: 32 };
  assert.equal(waiting([], b), false);
  assert.equal(waiting([{ ...b }], b), true);
  assert.equal(waiting([whole], b), true);      // (a larger one holds it)
  assert.equal(waiting([b], whole), false);
  assert.equal(waiting([{ ...whole, towers: [] }], b), false);     // (begun: its shapes are chosen)
  assert.equal(waiting([{ ...whole, slot: [0, 0] }], b), false);   // (baked beside the level)
  assert.equal(waiting([{ ...whole, L: { k: 1 } }], b), false);
});
