// The towers' plans for the simulation (src/world/plans.js): what render/grow.js relies on, over many orders
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadWorld } from '../tools/world/load.js';

const { plan, SEA } = await loadWorld();
const orders = Array.from({ length: 300 }, (_, i) => ({ seed: (i * 2654435761) >>> 0, H: 1000 + (i * 137) % 11000, u: (i % 26) / 20, shear: (i % 13) / 2 }));

test('a plan is a function of its order', () => {
  for (const o of orders.slice(0, 40)) assert.deepEqual(plan(o), plan({ ...o }));
  assert.notDeepEqual(plan(orders[0]).patches, plan({ ...orders[0], seed: orders[0].seed + 1 }).patches);
});

test('its box fits the grids, halves for the pressure, and has air over the tower\'s head', () => {
  for (const o of orders) {
    const p = plan(o), [nx, ny, nz] = p.cells;
    assert.ok(nx <= 96 && ny <= 112 && nz <= 96, `${p.cells}`);
    assert.ok(p.cells.every((n) => n % 8 === 0), `${p.cells}`);
    assert.ok(ny * p.dx >= SEA + o.H + 1000, `H ${o.H}: a box of ${ny * p.dx} m`);
    assert.ok(nx * p.dx >= Math.min(1.1 * o.H + 3000, 11000), `H ${o.H}: ${nx * p.dx} m wide`);
  }
});

test('its patches lie in the box, a core among them from the start, the heap to the end', () => {
  for (const o of orders) {
    const p = plan(o), W = p.cells[0] * p.dx, T = p.steps * p.dt, list = [];
    for (let i = 0; i < p.patches.length; i += 8) list.push(p.patches.slice(i, i + 8));
    assert.ok(list.length <= 128, `${list.length} patches`);
    assert.ok(p.patches.every(Number.isFinite));
    for (const [x, z, r, , from, to] of list) { assert.ok(x > 0 && x < W && z > 0 && z < W, `H ${o.H}: a patch at ${x | 0}, ${z | 0} of ${W}`); assert.ok(r > 0 && to > from); }
    assert.equal(Math.min(...list.map((b) => b[4])), 0);
    assert.ok(list.filter((b) => b[5] > T).length >= 30);
  }
});
