// The blocks the clipmaps are baked in, and which goes next (render/stream.js). Pure: tests/blocks.test.js.
//
// A level's window and every block of it start and end on whole `step`s of its cells: the ground under a block comes on nodes
// 512 m apart (world/far.js), and a block that starts or ends between two of them gets another place's ground, or none.

// the blocks of global cell rectangle [i0, i1) x [j0, j1) of level L (blocks never wrap around
// the texture: they are aligned to the block size, which divides the texture size)
export function rectBlocks(L, i0, j0, i1, j1, out) {
  const c = L.chunk;
  for (let bj = Math.floor(j0 / c) * c; bj < j1; bj += c) for (let bi = Math.floor(i0 / c) * c; bi < i1; bi += c) {
    const a0 = Math.max(bi, i0), a1 = Math.min(bi + c, i1), b0 = Math.max(bj, j0), b1 = Math.min(bj + c, j1);
    if (a1 > a0 && b1 > b0) out.push({ L, gi: a0, gj: b0, ni: a1 - a0, nj: b1 - b0 });
  }
}
// the blocks of level L over a square r m round a place, as far as its window goes
export function blocksOver(L, at, r) {
  const s = L.step * L.cell, lo = (v) => Math.floor((v - r) / s) * L.step, hi = (v) => Math.ceil((v + r) / s) * L.step, out = [];
  rectBlocks(L, Math.max(L.gi, lo(at.x)), Math.max(L.gj, lo(at.z)), Math.min(L.gi + L.n, hi(at.x)), Math.min(L.gj + L.n, hi(at.z)), out);
  return out;
}
// The next job of the queue, brought to its head (null: none can go yet). The shadow volume's wait until the levels it is marched
// through have settled (waits), whose own jobs may stand behind them: the first of those goes before, or each would wait for the other
// for good. (A shadow job is never half done: nothing begun is overtaken.)
export function nextJob(queue, waits) {
  if (!queue.length) return null;
  if (queue[0].L.tsv && waits) {
    const k = queue.findIndex((j) => !j.L.tsv);
    if (k < 0) return null;
    queue.unshift(...queue.splice(k, 1));
  }
  return queue[0];
}
// whether block b is in the queue already, not begun: it takes the shapes that are there when it is, so once is enough. (Where many clouds came late the same
// blocks were baked over and over, and a level's window, which waits for all of them, stayed behind the bird. slot: a block baked beside its level, render/morph.js)
export const waiting = (queue, b) => queue.some((j) => j.L === b.L && !j.slot && !j.towers && j.gi <= b.gi && j.gj <= b.gj && j.gi + j.ni >= b.gi + b.ni && j.gj + j.nj >= b.gj + b.nj);
