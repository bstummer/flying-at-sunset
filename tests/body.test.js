// A tower's column (src/world/body.js), and the rising air that follows a tower's cloud (src/world/queries.js, liftAt): around it until the GPU's
// probe has measured how far the cloud is, by that measure after
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadWorld } from '../tools/world/load.js';

const { bodyDist, sectionAt, reachOf, liftAt, liftTowers, setLiftSource, skimTopAt, towersNear, LIFT_REACH } = await loadWorld();
const towers = [1500, 4000, 8000, 11500].flatMap((H) => [0, 2, 5].map((shear) => ({ x: 3000, z: -2000, y0: 1700, H, shear, turn: 1 })));

test('a column is broad below, narrow above, leans downwind and stays within its reach', () => {
  for (const t of towers) {
    const at = (f) => sectionAt(t, t.y0 + f * t.H), foot = at(0.1).r;
    assert.ok(at(0.5).r < foot && at(0.8).r < at(0.5).r && at(1).r < 0.5 * foot, `H ${t.H}`);
    assert.ok(foot > 300 && foot < 0.6 * t.H, `H ${t.H}: a foot of ${foot | 0} m`);
    assert.ok(at(0.7).x * Math.cos(t.turn) + at(0.7).z * Math.sin(t.turn) >= 0);
    for (const f of [0, 0.3, 0.6, 1]) assert.ok(Math.hypot(at(f).x, at(f).z) + at(f).r < reachOf(t.H), `H ${t.H}`);
  }
});

test('the distance to it is below 0 inside, grows away from it and has no jumps', () => {
  for (const t of towers) {
    assert.ok(bodyDist(t, t.x, t.y0 + 0.2 * t.H, t.z) < 0);
    assert.ok(Math.abs(bodyDist(t, t.x + 9000, t.y0 + t.H, t.z) - 9000) < 0.5 * t.H + 1000);
    assert.ok(bodyDist(t, t.x, t.y0 + t.H + 5000, t.z) >= 5000);
    for (const [x, z] of [[0, 0], [1500, 700], [-4000, 100]]) for (let y = 0, was = null; y < t.H + 3000; y += 20) {
      const d = bodyDist(t, t.x + x, t.y0 + y, t.z + z);
      if (was !== null && y < t.H - 20) assert.ok(Math.abs(d - was) < 90, `H ${t.H} at ${x}, ${y}: from ${was | 0} to ${d | 0}`);
      was = d;
    }
  }
});

test('the towers whose air may be felt somewhere are the living ones near', () => {
  const all = towersNear(0, 0, 60000), near = liftTowers(-20000, -20000, 20000, 20000);
  assert.ok(near.length > 0 && near.every((t) => t.lift > 0));
  for (const t of all) if (t.lift > 0 && Math.max(Math.abs(t.x), Math.abs(t.z)) < 20000) assert.ok(near.some((q) => q.x === t.x && q.z === t.z));
});

// one living tower alone in the world, and a place beside its column half way up
const lone = { x: 3000, z: -2000, y0: 1700, H: 8000, shear: 3, turn: 1, lift: 25 };
setLiftSource((x, z, each) => each(lone));
const beside = (off, f = 0.5) => { const y = lone.y0 + f * lone.H, s = sectionAt(lone, y); return [lone.x + s.x + s.r + off, y, lone.z + s.z]; };

test('unmeasured, the air rises in a tower\'s column and beside it, and nowhere past its reach', () => {
  assert.equal(liftAt(...beside(0)), liftAt(...beside(-300)));
  assert.ok(Math.abs(liftAt(...beside(0)) - lone.lift) < 1e-9);
  const mid = liftAt(...beside(700));
  assert.ok(mid > 0.2 * lone.lift && mid < 0.8 * lone.lift);
  assert.equal(liftAt(...beside(LIFT_REACH + 10)), 0);
  assert.equal(liftAt(lone.x, lone.y0 + lone.H + 400, lone.z), 0);
});

test('measured, it rises beside the cloud that is there, and not where there is none', () => {
  // (a billow standing out of the column by over a kilometre; a bay as deep)
  assert.ok(liftAt(...beside(1400), 100) > 0.95 * lone.lift);
  assert.equal(liftAt(...beside(0), LIFT_REACH), 0);
  assert.equal(liftAt(...beside(-300), 1e4), 0);
  // (the nearer the cloud, the stronger)
  let was = Infinity;
  for (let d = 0; d <= LIFT_REACH; d += 100) { const w = liftAt(...beside(500), d); assert.ok(w <= was); was = w; }
  // (clear air over the sea in the box a tower's shape is grown in, which knows no farther than some 300 to 500 m: the column says)
  for (const seen of [310, 400, 470]) { assert.equal(liftAt(...beside(2600), seen), 0, `${seen} m`); assert.ok(liftAt(...beside(300), seen) > 0.7 * lone.lift); }
  // (cloud no tower stands near)
  assert.equal(liftAt(...beside(6000), 50), 0);
});

test('the sea of clouds below is not taken for a tower\'s cloud', () => {
  const [x, , z] = beside(LIFT_REACH + 300, 0.1), sea = skimTopAt(x, z);
  for (const up of [50, 200, 500]) assert.ok(liftAt(x, sea + up, z, up) < 1e-9, `${up} m over it`);
});
