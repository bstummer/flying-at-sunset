// A tower of the piece's world as blobs for the bench, so the engine's mass and a generated one can be drawn by one renderer
// from one camera in one light (like with like: a prototype judged at 10 m a pixel in daylight says little about the
// engine's towers 30 km off under a 7 degree sun). The world's bubble and the bench's blob are the same ellipsoid.
//   node prototype/engine/export-tower.mjs <name> x,z [x,z ...] [--reach m] [--drop-own]      (metres; QS="seed=3" for another
//   world, as tools/world/)
//   -> prototype/out/towers/<name>-<n>.json, for render.mjs --blobs
// A tower: every bubble within 6.5 km of the place (--reach: that far, for the towers round it as well; render.mjs --box to
// hold them), moved so that the tallest top within 3 km stands at (0, 0) and the sea
// there at the bench's base; a blob's age is 1 - how lively the world says the bubble still is. The json keeps how it was
// moved (from: the world's x, z that came to lie at 0, 0; lift: m), for the sea round it (export-sea.mjs at those x, z with
// --level at the base) and the engine's camera (render.mjs --camera). --drop-own: without the tower, moved as with it, for another
// mass to stand in its place (engine/swap.mjs: the mass test); the tower is every convective cell with a bubble standing over
// the tallest top's place (one, or two grown into one), and the json says where they stood, how high they rose and how far
// through their lives they were (cells: [{ x, z, top, life }], moved as the blobs).

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWorld } from '../../tools/world/load.js';
import { BASE } from '../cloud/mass.mjs';

const [name, ...rest] = process.argv.slice(2);
const at = rest.indexOf('--reach'), REACH = at < 0 ? 6500 : +rest[at + 1], DROP = rest.includes('--drop-own');
const places = rest.filter((a, i) => a !== '--drop-own' && (at < 0 || (i !== at && i !== at + 1)));
if (!name || !places.length || !(REACH > 0)) throw new Error('usage: node prototype/engine/export-tower.mjs <name> x,z [x,z ...] [--reach m] [--drop-own]');
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'towers');
mkdirSync(OUT, { recursive: true });
const W = await loadWorld();
places.forEach((place, n) => {
  const [px, pz] = place.split(',').map(Number);
  const near = [];
  W.forEachSys(px - REACH, pz - REACH, px + REACH, pz + REACH, (c) => { for (const b of c.bub) if (Math.hypot(b.x - px, b.z - pz) < REACH) near.push(b); });
  let tallest = null;
  for (const b of near) if (Math.hypot(b.x - px, b.z - pz) < 3000 && (!tallest || b.y + b.ryU > tallest.y + tallest.ryU)) tallest = b;
  if (!tallest) { console.log(`${place}: no tower near`); return; }
  const lift = BASE - W.seaLevelAt(tallest.x, tallest.z);
  const own = new Set(near.filter((b) => Math.hypot(b.x - tallest.x, b.z - tallest.z) < b.rh).map((b) => b.cell));
  const kept = DROP ? near.filter((b) => !own.has(b.cell)) : near;
  const blobs = kept.map((b) => [b.x - tallest.x, b.y + lift, b.z - tallest.z, b.rh, b.ryU, b.ryD, b.an, b.ang, b.k, Math.min(Math.max(1 - b.act, 0), 1)].map((v) => +v.toFixed(3)));
  const top = tallest.y + tallest.ryU + lift, file = join(OUT, `${name}-${n}.json`);
  const cells = DROP ? [...own].map((c) => ({ x: c.x - tallest.x, z: c.z - tallest.z, top: c.top + lift, life: c.age / c.life })) : undefined;
  writeFileSync(file, JSON.stringify({ blobs, top, base: BASE, turrets: [{ x: 0, z: 0, top: Math.round(top) }], from: [tallest.x, tallest.z], lift, cells }));
  console.log(`${file}: the tower at ${tallest.x.toFixed(1)},${tallest.z.toFixed(1)}, ${blobs.length} bubbles${DROP ? ` (its ${own.size} cells' ${near.length - kept.length} left out)` : ''}, lifted ${lift.toFixed(1)} m, its top at ${top.toFixed(0)} m here`);
});
