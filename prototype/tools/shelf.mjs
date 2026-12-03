// How broad a body a tower stands on (README.md, step 5b): the share of a ring round it that is cloud, by height over its foot
// and distance from its axis, for the world's towers in their sea against the bench's generated clouds, with and without the
// shelf (cloud/mass.mjs's `shelf`, the broad low body under each group the step 3 reviews preferred 2.5 times taller).
//   node prototype/tools/shelf.mjs [--seed 7] [--rise 6000] [--bench 4,5,6] [--shelf 1,2.5]      (--seed none: the bench's alone;
//   a process holds one world: a seed a run)
// The world's: the survey's towers (tools/survey.js: the nearest, none within 10 km of one taken) rising --rise m or more,
// each from its foot (the sea's level under it) and its axis; cloud is inside the towers' bubbles as the bake unites them
// (towerDistAt) or under the sea's top with its heaps (cloudTopAt). The bench's: from its base, round its tallest turret;
// cloud is inside a blob, or in the flat deck (lib/piece.mjs's SEA, to 200 m over the base). Neither has the bake's passes
// or the skin. Prints a table each: rows the height over the foot, columns the ring's middle (km), the share in percent, the
// mean over the towers; then what lies near a tower against the open sea far from one.

import { loadWorld } from '../../tools/world/load.js';
import { mass, BASE } from '../cloud/mass.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const HEIGHTS = Array.from({ length: 21 }, (_, i) => i * 250), RINGS = Array.from({ length: 13 }, (_, i) => i * 1000), ANGLES = 96;

// the share of each ring that is cloud at each height: inside(x, y, z) -> bool; ax, az the axis, y0 the foot
function profile(inside, ax, az, y0) {
  return HEIGHTS.map((h) => RINGS.map((r) => {
    let n = 0, hit = 0;
    for (const dr of r === 0 ? [0, 250] : [-400, 0, 400]) for (let k = 0; k < ANGLES; k++) {
      const a = (k + 0.5) / ANGLES * 2 * Math.PI + dr * 1e-3, rr = Math.max(r + dr, 0);
      n++; if (inside(ax + Math.cos(a) * rr, y0 + h, az + Math.sin(a) * rr)) hit++;
    }
    return hit / n;
  }));
}
const mean = (ps) => ps[0].map((row, i) => row.map((_, j) => ps.reduce((s, p) => s + p[i][j], 0) / ps.length));
function print(title, p) {
  console.log(`\n${title}\n  over foot |${RINGS.map((r) => String(r / 1000).padStart(4)).join('')}  km from the axis`);
  for (let i = HEIGHTS.length - 1; i >= 0; i--) console.log(`  ${String(HEIGHTS[i]).padStart(7)} m |${p[i].map((v) => (v < 0.005 ? '   .' : String(Math.round(100 * v)).padStart(4))).join('')}`);
}

// ---- the world's towers
const rise = +opt('rise', 6000);
const seed = opt('seed', '7');
if (seed !== 'none') {
  const W = await loadWorld({ query: `seed=${seed}` });
  const towers = [];
  for (const t of W.towersNear(0, 0, 90000).filter((t) => t.top - t.y0 > 3500).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))) {
    if (towers.length < 8 && towers.every((p) => Math.hypot(p.x - t.x, p.z - t.z) > 10000)) towers.push(t);
  }
  const tall = towers.filter((t) => t.top - t.y0 >= rise);
  const inside = (x, y, z) => y < W.cloudTopAt(x, z) || W.towerDistAt(x, y, z, 3000) < 0;
  const ps = tall.map((t) => profile(inside, t.x, t.z, W.seaLevelAt(t.x, t.z)));
  print(`seed ${seed}: the survey's ${tall.length} towers rising ${rise / 1000} km or more (${tall.map((t) => `${((t.top - t.y0) / 1000).toFixed(1)} km, R0 ${(t.R0 / 1000).toFixed(1)}`).join('; ')})`, mean(ps));
  // the open sea: rings round places far from any tower
  const open = [];
  for (let i = 0; open.length < 12 && i < 400; i++) {
    const x = (i * 7919 % 160000) - 80000, z = (i * 104729 % 160000) - 80000;
    if (W.towersNear(x, z, 15000).length === 0) open.push(profile((px, py, pz) => py < W.cloudTopAt(px, pz), x, z, W.seaLevelAt(x, z)));
  }
  if (open.length) print(`seed ${seed}: the open sea, ${open.length} places with no tower within 15 km`, mean(open));
}

// ---- the bench's clouds
// (lib/piece.mjs reads the page's parameters as it loads, the seed among them: only once the world is loaded)
const { SEA } = await import('../lib/piece.mjs');
const deck = SEA.top - BASE;
for (const shelf of opt('shelf', '1,2.5').split(',').filter(Boolean).map(Number)) {
  const ps = opt('bench', '4,5,6').split(',').filter(Boolean).map((s) => {
    const m = mass(+s, { shelf }), tallest = m.turrets.reduce((a, b) => (b.top > a.top ? b : a));
    const blobs = m.blobs.map((b) => ({ b, ca: Math.cos(b[7]), sn: Math.sin(b[7]) }));
    const inside = (x, y, z) => {
      if (y < BASE + deck) return true;
      for (const { b, ca, sn } of blobs) {
        const dx = x - b[0], dy = y - b[1], dz = z - b[2], qx = dx * ca + dz * sn, qz = -dx * sn + dz * ca;
        if ((qx / (b[3] * b[6])) ** 2 + (dy / (dy > 0 ? b[4] : b[5])) ** 2 + (qz * b[6] / b[3]) ** 2 < 1) return true;
      }
      return false;
    };
    return profile(inside, tallest.x, tallest.z, BASE);
  });
  print(`the bench's seeds ${opt('bench', '4,5,6')} at shelf ${shelf} (round the tallest turret, the flat deck to ${deck} m)`, mean(ps));
}
