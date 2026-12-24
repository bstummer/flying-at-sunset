// How many pixels the canvas gets (src/render/pixels.js)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAND, LEAST, MOST, PIXELS, pixelsFor, raysShare, steadied } from '../src/render/pixels.js';

// (whatever the window: it may be made larger later)
test('a fast GPU gets the most, or as much as its memory held', () => {
  for (const now of [PIXELS, 1920 * 1080]) assert.equal(pixelsFor(now, 0.5), MOST);
  assert.equal(pixelsFor(PIXELS, 0.5, 3e6), 3e6);
});

test('a slower GPU gets as many as its passes at full size have time for, a slow one no more than it has', () => {
  const some = pixelsFor(PIXELS, 2);
  assert.ok(some > PIXELS * 1.4 && some < PIXELS * 1.6, String(some));
  for (const ms of [2.7, 3, 6, 20]) assert.equal(pixelsFor(PIXELS, ms), PIXELS);
});

test('the rays a scale means stay the same number on a larger canvas, and a smaller one keeps its scale', () => {
  const rays = (px) => (LEAST * raysShare(px)) ** 2 * px;
  for (const px of [PIXELS, 3e6, MOST]) assert.ok(Math.abs(rays(px) / rays(PIXELS) - 1) < 1e-9);
  assert.equal(raysShare(960 * 540), 1);
});

test('the scale the shapes are drawn for holds still while the trace\'s wanders, and follows it once it goes', () => {
  // (as it wandered on the laptop in level flight, every 10 frames)
  let shown = 0.16;
  for (const scale of [0.1636, 0.1603, 0.1629, 0.1535, 0.1658, 0.1509, 0.1575]) for (let i = 0; i < 10; i++) shown = steadied(shown, scale, 1 / 60);
  assert.equal(shown, 0.16);
  // (a computer without GPU timestamps finds its scale from the start's in flight)
  for (const rate of [30, 60, 144]) {
    shown = 0.5;
    for (let i = 0; i < 4 * rate; i++) { const next = steadied(shown, 0.2, 1 / rate); assert.ok(next < shown && next > 0.2); shown = next; }
    assert.ok(Math.abs(shown / 0.2 - 1 - BAND) < 0.03, `${rate} Hz: ${shown}`);
  }
  shown = 0.15;
  for (let i = 0; i < 300; i++) shown = steadied(shown, 0.3, 1 / 60);
  assert.ok(shown > 0.3 / (1 + BAND) * 0.98 && shown <= 0.3);
});
