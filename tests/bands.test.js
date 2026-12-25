// The bands of the clouds' trace (src/render/bands.js): the list of lit samples holds what a band leaves
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, bandRows, KEEP, sharedRoom, UNKNOWN } from '../src/render/bands.js';

const MOST = 1048576;
// (CI's still, the default capture, a laptop, the author's window, the most rays there are: render/pixels.js)
const SIZES = [[160, 90], [480, 270], [700, 394], [747, 347], [1518, 853]];

test('every row is in a band, and there are never more than BANDS', () => {
  for (const [w, h] of SIZES) for (let per = 0; per <= 360; per += 0.5) {
    const rows = bandRows(w, h, per, MOST), n = Math.ceil(h / rows);
    assert.ok(Number.isInteger(rows) && rows >= 1 && rows <= h, `${w}x${h}, ${per} a ray: ${rows} rows`);
    assert.ok(n >= 1 && n <= BANDS, `${w}x${h}, ${per} a ray: ${n} bands`);
  }
});

test('a band has room for a fifth more samples than the last count, and none is refused before that', () => {
  for (const [w, h] of SIZES.slice(0, 4)) for (let per = 0; per <= 25; per += 0.5) {
    const rows = bandRows(w, h, per, MOST);
    assert.ok(1.2 * per * w * rows <= sharedRoom(w, rows, MOST), `${w}x${h}, ${per} a ray: ${rows} rows`);
  }
});

test('the first samples of every ray fit, whatever the others leave', () => {
  for (const [w, h] of SIZES) for (const per of [0, 3, UNKNOWN, 360]) {
    const rows = bandRows(w, h, per, MOST);
    assert.ok(sharedRoom(w, rows, MOST) + KEEP * w * rows <= MOST, `${w}x${h}, ${per} a ray: ${rows} rows`);
  }
});

test('an ordinary view at the author\'s size stays at two bands, a skim over soft tops gets more', () => {
  const bands = (per) => Math.ceil(347 / bandRows(747, 347, per, MOST));
  assert.equal(bands(4.3), 2);
  assert.ok(bands(10.6) >= 4);
});
