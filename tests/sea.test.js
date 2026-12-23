// The sea's tiles for the simulation (src/world/sea.js, src/world/plans.js): neighbours agree where they overlap, whatever was asked before
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadWorld } from '../tools/world/load.js';

const W = await loadWorld(), { seaTile, seaPlan, seaCorner, seaIndex, seaMiddle, SEA_N, SEA_CELL, SEA_TILE, SEA_W, SEA_OVER, DECK, CLIP_LEVELS } = W;
const at = (m, a, b) => m.slice(3 * (b * SEA_N + a), 3 * (b * SEA_N + a) + 3);

test('a tile is the same whatever was asked for before it', () => {
  const first = seaTile(2, -1); seaTile(-3, 4);
  assert.deepEqual(seaTile(2, -1), first);
  assert.ok(first.every(Number.isFinite));
});

test('two neighbours have the same ground, heaps and air where they overlap', () => {
  const step = SEA_TILE / SEA_CELL;
  assert.ok(Number.isInteger(step) && SEA_N > step + 4);
  for (const [i, j] of [[0, 0], [1, -2]]) {
    const m = seaTile(i, j), right = seaTile(i + 1, j), down = seaTile(i, j + 1);
    for (let b = 0; b < SEA_N; b += 7) for (let a = step; a < SEA_N; a++) { assert.deepEqual(at(m, a, b), at(right, a - step, b), `${i},${j} at ${a},${b}`); assert.deepEqual(at(m, b, a), at(down, b, a - step), `${i},${j} at ${b},${a}`); }
  }
});

test('its ground is smooth, and lies about where the sea does', () => {
  for (const [i, j] of [[0, 0], [1, -1], [-3, -3], [4, 2]]) {
    const m = seaTile(i, j), [x0, z0] = seaCorner(i, j);
    for (let b = 1; b < SEA_N; b++) for (let a = 1; a < SEA_N; a++) assert.ok(Math.abs(at(m, a, b)[0] - at(m, a - 1, b)[0]) < 1.8 * SEA_CELL, `${i},${j}: a cliff at ${a},${b}`);
    for (let k = 4; k < SEA_N; k += 9) {
      const x = x0 + (k - 0.5) * SEA_CELL, z = z0 + (k - 0.5) * SEA_CELL, [ground] = at(m, k, k), level = W.seaLevelAt(x, z);
      assert.ok(ground > level - 50, `${i},${j}: ${level - ground} m under the sea's level`);
    }
  }
});

test('its box: on the noise\'s cells, halving for the pressure, over the tile\'s ground and beyond', () => {
  for (const [i, j] of [[0, 0], [7, -5], [-40, 33]]) {
    const p = seaPlan(i, j), [nx, ny, nz] = p.cells, [mx, mz] = seaMiddle(i, j);
    assert.ok(p.cells.every((n) => n % 8 === 0) && nx <= 96 && ny <= 112 && nz <= 96, `${p.cells}`);
    assert.equal(nx * p.dx, SEA_W);
    assert.ok(Number.isInteger(p.sea[0] / p.dx) && Number.isInteger(p.sea[1] / p.dx));
    assert.deepEqual([p.sea[0] + SEA_W / 2, p.sea[1] + SEA_W / 2], [mx, mz]);
    assert.ok(p.full < DECK && ny * p.dx > DECK + 2000);
    assert.equal(seaIndex(mx + 0.49 * SEA_TILE), i); assert.equal(seaIndex(mz - 0.49 * SEA_TILE), j);
  }
});

test('no block of a level meets more than the four tiles its bake takes', () => {
  assert.ok(SEA_OVER <= (SEA_W - SEA_TILE) / 2);
  // (a block: 32 cells of the two finer levels, render/stream.js)
  for (const L of CLIP_LEVELS.slice(0, 2)) assert.ok(32 * L.cell + 2 * SEA_OVER <= SEA_TILE, `${L.cell} m cells: a block and what reaches it are ${32 * L.cell + 2 * SEA_OVER} m`);
});
