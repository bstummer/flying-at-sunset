// The far clouds' blocks (src/world/far.js): a function of the place alone, neighbours that agree, and the towers the near world has
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadWorld } from '../tools/world/load.js';

const W = await loadWorld(), { farBlock, groundSide, reachOf, FAR_ROW, FAR_MOST, towersNear, CLIP_LEVELS } = W;
const FAR = CLIP_LEVELS.filter((L) => L.far), CHUNK = 32;   // (render/stream.js's blocks)
const rows = (b, x0 = 0, z0 = 0) => Array.from({ length: b.towers.length / FAR_ROW }, (_, k) => [b.towers[k * FAR_ROW] + x0, b.towers[k * FAR_ROW + 1] + z0, ...b.towers.slice(k * FAR_ROW + 2, (k + 1) * FAR_ROW)]);

test('a block is the same whatever was asked for before it', () => {
  const first = farBlock(51200, -61440, 10240, 640, 4000);
  farBlock(-102400, 25600, 25600, 1280, 6000);
  assert.deepEqual(farBlock(51200, -61440, 10240, 640, 4000), first);
  assert.ok(first.ground.every(Number.isFinite) && first.towers.every(Number.isFinite));
});

test('neighbours have the same ground where their lattices overlap, and the same towers', () => {
  for (const L of FAR) {
    const w = CHUNK * L.cell, n = groundSide(w, L.ground), step = w / L.ground;
    assert.ok(Number.isInteger(step), `${L.cell} m cells: a block of ${w} m on a lattice of ${L.ground}`);
    let both = 0;
    for (const [i0, j0] of [[-2, 3], [1, -2], [-4, -3], [3, 3], [-5, 1], [0, -5]]) {
      const x0 = i0 * w, z0 = j0 * w, a = farBlock(x0, z0, w, L.ground, L.maxD), b = farBlock(x0 + w, z0, w, L.ground, L.maxD);
      for (let j = 0; j < n; j++) for (let i = step; i < n; i++) for (const c of [0, 1]) assert.equal(a.ground[2 * (j * n + i) + c], b.ground[2 * (j * n + i - step) + c], `${i},${j}`);
      const right = new Map(rows(b, x0 + w, z0).map((t) => [t[4], t]));
      for (const t of rows(a, x0, z0)) if (right.has(t[4])) { both++; right.get(t[4]).forEach((v, k) => assert.ok(Math.abs(v - t[k]) < 1e-6)); }
    }
    assert.ok(both > 0);
  }
});

test('its heaps rise from the sea\'s level, on the whole', () => {
  const { ground } = farBlock(51200, 0, 25600, 1280, 6000);
  let up = 0; for (let k = 0; k < ground.length; k += 2) { assert.ok(ground[k + 1] > ground[k] - 60); up += ground[k + 1] - ground[k]; }
  assert.ok(up > 0);
});

test('its towers are those the bird meets there, just as high', () => {
  // (round the highest tower within 80 km of the start)
  const top = towersNear(0, 0, 80000).sort((a, b) => b.H - a.H)[0], x0 = Math.floor(top.x / 10240) * 10240 - 20480, z0 = Math.floor(top.z / 10240) * 10240 - 20480;
  const near = new Map(towersNear(x0 + 20480, z0 + 20480, 60000).map((t) => [t.cell.seed, t])); let n = 0;
  for (const [x, z, , H, seed] of rows(farBlock(x0, z0, 40960, 1280, 0), x0, z0)) {
    const t = near.get(seed); assert.ok(t, `none at ${x | 0}, ${z | 0}`);
    assert.ok(Math.hypot(t.x - x, t.z - z) < 1e-6); assert.equal(H, t.H); n++;
  }
  assert.ok(n > 3);
});

test('no block of the levels has more towers than its bake takes', () => {
  for (const L of FAR) for (const [i, j] of [[0, 0], [2, -3], [-4, 1], [3, 3]]) { const w = CHUNK * L.cell, n = farBlock(i * w, j * w, w, L.ground, L.maxD).towers.length / FAR_ROW; assert.ok(n < FAR_MOST, `${n} at ${i},${j}`); }
});

test('a block misses no tower whose cloud may reach into it, wherever its borders lie', () => {
  let n = 0;
  for (const [x0, z0, w, pad] of [[-102400, -10240, 10240, 8000], [-94720, -7680, 2560, 8000], [51200, -61440, 10240, 4000], [-30720, 40960, 5120, 0], [76800, 25600, 25600, 12000], [-20480, -71680, 1280, 500]]) {
    const c = w / 2 + pad, all = towersNear(x0 + w / 2, z0 + w / 2, 1.5 * c + 20000).filter((t) => { const r = reachOf(t.H) + pad; return t.x + r > x0 && t.x - r < x0 + w && t.z + r > z0 && t.z - r < z0 + w; });
    assert.deepEqual(rows(farBlock(x0, z0, w, 1280, pad)).map((t) => t[4]).sort(), all.map((t) => t.cell.seed).sort(), `at ${x0}, ${z0}`);
    n += all.length;
  }
  assert.ok(n > 30);
});
