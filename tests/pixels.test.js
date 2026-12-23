// How many pixels the canvas gets (src/render/pixels.js)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAST, MOST, PIXELS, pixelsFor, raysShare } from '../src/render/pixels.js';

const SCREEN_4K = 3840 * 2160;

test('a fast GPU on a large screen gets the most, never more than the screen has', () => {
  assert.equal(pixelsFor(SCREEN_4K, PIXELS, 0.5), MOST);
  assert.equal(pixelsFor(2560 * 1440, PIXELS, 0.5), 2560 * 1440);
  assert.equal(pixelsFor(1920 * 1080, 1920 * 1080, 0.5), 1920 * 1080);
});

test('a slower GPU gets as many as its passes at full size have time for, a slow one no more than it has', () => {
  const some = pixelsFor(SCREEN_4K, PIXELS, 2);
  assert.ok(some > PIXELS * 1.4 && some < PIXELS * 1.6, String(some));
  for (const ms of [2.7, 3, 6, 20]) assert.equal(pixelsFor(SCREEN_4K, PIXELS, ms), PIXELS);
});

test('the rays a scale means stay the same number on a larger canvas, and a smaller one keeps its scale', () => {
  const rays = (px) => (LEAST * raysShare(px)) ** 2 * px;
  for (const px of [PIXELS, 3e6, MOST]) assert.ok(Math.abs(rays(px) / rays(PIXELS) - 1) < 1e-9);
  assert.equal(raysShare(960 * 540), 1);
});
