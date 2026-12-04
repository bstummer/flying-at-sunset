// The mass test (README.md, step 5): a tower of the piece's world taken out and a generated cloud standing in its place, as
// blobs for render.mjs --blobs, so that the two masses are traced alike (the same sea, neighbours, cameras, skin and light)
// and only the mass differs.
//   node prototype/engine/swap.mjs <name> <export.json> <seeds> <camera.json,...> [--groups] [--shelf 2.5] [--clear 2000]
//   -> prototype/out/towers/<name>.json
// The export is export-tower.mjs's with --drop-own: the world round the tower without the tower's convective cells, moved so
// that the tower's tallest top stood at 0, 0 and the sea's level there at the bench's base. The generated cloud
// (cloud/mass.mjs, shelf as given) stands on that base, turned as its draw turns it:
//   (the ridge) the whole cloud, its top at the world tower's (the export's top), moved so that its own tallest top stands
//               at 0, 0;
//   --groups    a group for each of the tower's cells, at the cell's middle, its top the cell's and as old as the cell is far
//               through its life (none before 0.3 of it, 0.7 at its end, as the bench's old groups): the world's weather
//               placing the bench's way of building.
// Seeds are tried in the order given: one whose cloud comes within `clear` m of a camera (engine/capture.mjs's json, moved
// as the export was) gives way to the next, a rule and not a pick by eye.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mass } from '../cloud/mass.mjs';

const [name, exportPath, seedList, cameraList, ...args] = process.argv.slice(2);
if (!name || !exportPath || !seedList || !cameraList) throw new Error('usage: node prototype/engine/swap.mjs <name> <export.json> <seeds> <camera.json,...> [--groups] [--shelf 2.5] [--clear 2000]');
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : +args[i + 1]; };
const shelf = opt('shelf', 2.5), clear = opt('clear', 2000);
const world = JSON.parse(readFileSync(exportPath, 'utf8'));
if (args.includes('--groups') && !world.cells) throw new Error('--groups: the export has no cells (export-tower.mjs --drop-own)');
const groups = args.includes('--groups') ? world.cells.map((c) => ({ x: c.x, z: c.z, top: c.top, old: Math.min(Math.max(c.life - 0.3, 0), 0.7) })) : null;
const [fx, fz] = world.from;
const cameras = cameraList.split(',').map((f) => { const p = JSON.parse(readFileSync(f, 'utf8')).cam.pos; return [p[0] - fx, p[1] + world.lift, p[2] - fz]; });

// how far a point lies outside a blob (m; the ellipsoid's usual estimate, as mass.mjs's body)
const outside = (b, [x, y, z]) => {
  const dx = x - b[0], dy = y - b[1], dz = z - b[2], ca = Math.cos(b[7]), sn = Math.sin(b[7]);
  const qx = dx * ca + dz * sn, qz = -dx * sn + dz * ca;
  const rx = b[3] * b[6], ry = dy > 0 ? b[4] : b[5], rz = b[3] / b[6];
  const k0 = Math.hypot(qx / rx, dy / ry, qz / rz), k1 = Math.hypot(qx / (rx * rx), dy / (ry * ry), qz / (rz * rz));
  return k0 * (k0 - 1) / Math.max(k1, 1e-9);
};

let chosen = null;
for (const seed of seedList.split(',').map(Number)) {
  const m = mass(seed, groups ? { shelf, groups } : { shelf, top: world.top });
  let tallest = m.blobs[0];
  for (const b of m.blobs) if (b[1] + b[4] > tallest[1] + tallest[4]) tallest = b;
  const sx = groups ? 0 : -tallest[0], sz = groups ? 0 : -tallest[2];
  const blobs = m.blobs.map((b) => [b[0] + sx, ...b.slice(1, 2), b[2] + sz, ...b.slice(3)].map((v) => +v.toFixed(3)));
  const nearest = cameras.map((c) => Math.min(...blobs.map((b) => outside(b, c))));
  const ok = nearest.every((d) => d > clear);
  console.log(`seed ${seed}: ${blobs.length} blobs, top ${(tallest[1] + tallest[4]).toFixed(0)} m, moved ${sx.toFixed(0)},${sz.toFixed(0)}; nearest to the cameras ${nearest.map((d) => d.toFixed(0)).join(', ')} m${ok ? '' : `: within ${clear} m, the next`}`);
  if (ok) { chosen = { seed, m, blobs, sx, sz }; break; }
}
if (!chosen) throw new Error('no seed clears the cameras');
const { seed, m, blobs, sx, sz } = chosen;
const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'towers', name + '.json');
writeFileSync(file, JSON.stringify({ blobs: [...world.blobs, ...blobs], top: world.top, base: world.base,
  turrets: m.turrets.map((t) => ({ ...t, x: Math.round(t.x + sx), z: Math.round(t.z + sz) })), from: world.from, lift: world.lift,
  swap: { seed, shelf, groups, world: world.blobs.length, generated: blobs.length } }));
console.log(`${file}: the world's ${world.blobs.length} bubbles round seed ${seed}'s ${blobs.length} blobs`);
