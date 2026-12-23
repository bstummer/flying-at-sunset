// The world's towers as the simulation grows them, their bare shapes, unpicked: the nearest to a place, each from two sides, in seconds; or tiles
// of its sea of clouds
//
//   node tools/towers.js [--label L] [--count 12] [--from 0] [--at x,z] [--fine 36] [--size 300x270] [--columns 6]
//   node tools/towers.js --sea "0,0 1,-2" [--fine 15] [--set '{"steps":60}'] ...: tiles by their numbers (src/world/sea.js), each --set what of their plan to try otherwise
//
// Into screenshots/towers/<label>.png, and per tower and in the mean: how top-heavy it is from each side (its widest part over the narrowest below it: a
// mushroom's is 1.5), how high against what the weather asked for, its foot's width against its height. For the recipe (src/world/plans.js, render/grow.js):
// the light and the finest billows are the engine's, and are judged there. QS="seed=3" for another world. --fine 0: the coarse grid alone, as a far tower's.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { launch } from './browser.js';
import { loadWorld } from './world/load.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { values: o } = parseArgs({ options: { label: { type: 'string', default: 'towers' }, count: { type: 'string', default: '12' }, from: { type: 'string', default: '0' }, at: { type: 'string', default: '0,0' }, fine: { type: 'string' }, size: { type: 'string' }, columns: { type: 'string' }, sea: { type: 'string' }, set: { type: 'string', multiple: true, default: ['{}'] } } });
const [x, z] = o.at.split(',').map(Number), size = (o.size ?? (o.sea ? '620x360' : '300x270')).split('x').map(Number), fine = +(o.fine ?? (o.sea ? 15 : 36)), W = await loadWorld();
const away = (t) => Math.hypot(t.x - x, t.z - z), orders = W.towerOrders(x, z, 60000).sort((a, b) => away(a) - away(b)).slice(+o.from, o.sea ? +o.from : +o.from + +o.count);

const server = await createServer({ root: ROOT, configFile: resolve(ROOT, 'vite.config.js'), server: { port: 5199, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const { browser } = await launch('hardware'), page = await browser.newPage(), failed = [];
page.on('pageerror', (e) => failed.push(e.message));
await page.goto('http://localhost:5199/tools/towers/page.html');
await page.waitForFunction(() => window.ready, null, { timeout: 40000 });
const cells = [], sum = { heavy: 0, high: 0, foot: 0 }, two = (v) => v.toFixed(2);
for (const [i, t] of orders.entries()) {
  const r = await page.evaluate((a) => window.growOne(...a), [t, fine, { a: { az: 20 }, b: { az: 110 } }, size]);
  const heavy = (r.heavy[0] + r.heavy[1]) / 2, high = r.top * 1000 / t.H, foot = (r.foot[0] + r.foot[1]) / 2 / r.top;
  sum.heavy += heavy; sum.high += high; sum.foot += foot;
  console.log(`${+o.from + i}: ${(away(t) / 1000).toFixed(0)} km off, ${(t.H / 1000).toFixed(1)} km high, age ${two(t.u)}: grown ${two(high)} of that in ${r.steps} of ${r.of} steps, ${(r.ms / 1000).toFixed(1)} s; top-heavy ${two(r.heavy[0])} ${two(r.heavy[1])}, foot ${two(foot)} of its height`);
  cells.push(`<div>${+o.from + i}<br>${Object.values(r.pics).map((p) => `<img src="data:image/png;base64,${p}">`).join('<br>')}</div>`);
}
const n = orders.length;
if (n) console.log(`mean of ${n}: top-heavy ${two(sum.heavy / n)}, height ${two(sum.high / n)} of what was asked, foot ${two(sum.foot / n)} of the height`);
const seas = [];
if (o.sea) for (const set of o.set) for (const t of o.sea.split(' ')) {
  const [i, j] = t.split(',').map(Number), r = await page.evaluate((a) => window.growSea(...a), [i, j, Array.from(W.seaTile(i, j)), fine, JSON.parse(set), size]);
  console.log(`tile ${t} ${set}: ${(r.ms / 1000).toFixed(2)} s; its top over the deck's: a tenth under ${r.top[0]}, half under ${r.top[1]}, nine tenths under ${r.top[2]}, the highest ${r.top[3]} m; against the heaps asked for ${r.fit}`);
  seas.push({ i, j, set, r });
  cells.push(`<div>${t} ${set}<br>${r.pics.map((p) => `<img src="data:image/png;base64,${p}">`).join('<br>')}</div>`);
}
// (how alike two neighbours grew where they overlap: how far apart their tops are, by how far from the border between them, and how far the
// same columns of one of them are from others half a tile off)
for (const a of seas) for (const b of seas) if (b.i === a.i + 1 && b.j === a.j && a.set === b.set) {
  const n = a.r.n, m = n * W.SEA_TILE / W.SEA_W, q = Array.from({ length: 4 }, () => [0, 0, 0]);
  for (let z = 0; z < n; z++) for (let x = m; x < n; x++) { const e = Math.abs(x + 0.5 - (n + m) / 2) / (n - m) * 2, k = q[Math.min(3, Math.floor(e * 4))]; k[0]++; k[1] += Math.abs(a.r.all[z * n + x] - b.r.all[z * n + x - m]); k[2] += Math.abs(a.r.all[z * n + x] - a.r.all[((z + n / 2) % n) * n + x]); }
  console.log(`${a.i},${a.j} and ${b.i},${b.j} ${a.set}: ${q.map((k, i) => `${(k[1] / k[0]).toFixed(0)} m apart (unlike ones ${(k[2] / k[0]).toFixed(0)}) within ${((i + 1) * (W.SEA_W - W.SEA_TILE) / 8).toFixed(0)} m of the border`).join(', ')}`);
}
const sheet = await browser.newPage();
await sheet.setContent(`<body style="margin:0;background:#222;color:#fff;font:14px sans-serif"><div style="display:inline-grid;grid-template-columns:repeat(${o.columns ?? (o.sea ? 3 : 6)},auto);gap:6px">${cells.join('')}</div></body>`);
mkdirSync(resolve(ROOT, 'screenshots', 'towers'), { recursive: true });
const file = resolve(ROOT, 'screenshots', 'towers', `${o.label}.png`);
writeFileSync(file, await (await sheet.$('div')).screenshot());
console.log(file);
await browser.close(); await server.close();
if (failed.length) { console.error(failed.join('\n')); process.exitCode = 1; }
