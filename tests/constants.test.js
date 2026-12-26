// The shared constants (src/constants.js): the detail volume's turn keeps its domes from repeating
// along a level stretch of cloud

import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRRUS_AT, DETAIL_ROT, DETAIL_TILE, FIBRES_AT, HIGH_WEATHER, ORIGIN_Q, REACH_TILE, SLOW_TILES, SLOW_WRAP } from '../src/constants.js';
import { fmod, mat3Apply, tileAt } from '../src/math.js';

test('the detail volume\'s turn is a rotation', () => {
  const R = DETAIL_ROT, row = i => R.slice(i * 3, i * 3 + 3);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.ok(Math.abs(dot(row(i), row(j)) - (i === j ? 1 : 0)) < 1e-12);
  const det = R[0] * (R[4] * R[8] - R[5] * R[7]) - R[1] * (R[3] * R[8] - R[5] * R[6]) + R[2] * (R[3] * R[7] - R[4] * R[6]);
  assert.ok(Math.abs(det - 1) < 1e-12);
});

// The tile repeats along its lattice: a world vector w shows the same pattern where DETAIL_ROT w is a
// multiple of the tile on every axis. On a level stretch (w level) that never happens nearby: every
// such w leaves the level by at least `miss` metres within `reach`.
test('a level stretch meets no copy of the detail nearby', () => {
  const RT = [0, 3, 6, 1, 4, 7, 2, 5, 8].map(i => DETAIL_ROT[i]);    // the inverse turn
  for (const [reach, miss] of [[1500, 26], [3000, 12]]) {
    let worst = Infinity;
    for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) for (let c = -8; c <= 8; c++) {
      if (!a && !b && !c) continue;
      const w = mat3Apply(RT, [a * DETAIL_TILE, b * DETAIL_TILE, c * DETAIL_TILE]);
      if (Math.hypot(w[0], w[2]) <= reach) worst = Math.min(worst, Math.abs(w[1]));
    }
    assert.ok(worst >= miss, `within ${reach} m a copy lies ${worst.toFixed(1)} m off the level (at least ${miss} m)`);
  }
});

// The render origin moves with the bird; what a cloud looks like must not. Its noise is looked up at the turned render-space point and the
// turned origin, wrapped (src/render/frame.js, chunks/cloud.wgsl): in the tile the same place from either side of a snap.
test('a snap of the render origin moves none of the clouds\' noise', () => {
  const lookup = (p, O, tile, wrap) => { const a = mat3Apply(DETAIL_ROT, p.map((v, k) => v - O[k])), o = mat3Apply(DETAIL_ROT, O).map((c) => fmod(c, wrap)); return a.map((v, k) => fmod((v + o[k]) / tile, 1)); };
  // (every tile looked up through each offset: the detail volume's from an eighth of its size to four times it)
  const all = [...SLOW_TILES.map((t) => [t, SLOW_WRAP]), ...[1 / 8, 1 / 4, 1 / 2, 1, 4].map((k) => [k * DETAIL_TILE, REACH_TILE])];
  for (const [tile, wrap] of all) {
    assert.ok(Number.isInteger(wrap / tile), `${tile} m goes into ${wrap}`);
    for (const p of [[40961, 1500, -8000], [-122000, 3000, 409000], [1.2e6, 900, -3.3e6]]) {
      const O = [Math.round(p[0] / ORIGIN_Q) * ORIGIN_Q, 0, Math.round(p[2] / ORIGIN_Q) * ORIGIN_Q], here = lookup(p, O, tile, wrap);
      for (const other of [[O[0] - ORIGIN_Q, 0, O[2]], [O[0], 0, O[2] + ORIGIN_Q]]) lookup(p, other, tile, wrap).forEach((v, k) => { const d = Math.abs(v - here[k]); assert.ok(Math.min(d, 1 - d) < 1e-5, `${tile} m at ${p}: ${v} and ${here[k]}`); });
    }
  }
});

// ... nor the high cloud's: its sheets' tiles lie turned on the ground, so the origin is turned with them (src/shaders/taau.wgsl, onSheet)
test('a snap of the render origin moves none of the high cloud', () => {
  const onSheet = ([a, b], x, z) => [a * x - b * z, b * x + a * z];
  const lookup = (at, p, O) => { const off = tileAt(at, O[0], O[1]); return onSheet(at, p[0] - O[0], p[1] - O[1]).map((v, k) => fmod(v + off[k], 1)); };
  for (const at of [CIRRUS_AT, FIBRES_AT, HIGH_WEATHER]) for (const p of [[40961, -8000], [-122000, 409000], [1.2e6, -3.3e6]]) {
    const O = p.map((v) => Math.round(v / ORIGIN_Q) * ORIGIN_Q), here = lookup(at, p, O);
    for (const other of [[O[0] - ORIGIN_Q, O[1]], [O[0], O[1] + ORIGIN_Q]]) lookup(at, p, other).forEach((v, k) => { const d = Math.abs(v - here[k]); assert.ok(Math.min(d, 1 - d) < 1e-6, `${at} at ${p}: ${v} and ${here[k]}`); });
  }
});
