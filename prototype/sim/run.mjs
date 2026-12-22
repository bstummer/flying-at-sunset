// node run.mjs <name> [key=json ...]: a simulation, its pictures into <name>-<step>-<view>.png
import { readFileSync, writeFileSync } from 'node:fs';
import { launch } from '../../tools/browser.js';
const [name, ...kv] = process.argv.slice(2);
const P = { n: [128, 160, 128], dx: 70, dt: 5, steps: 360, at: [200, 280, 360], seed: 1, main: 7, spread: 900, every: 130, small: 14, shear: 8, conf: 0.06, sigma: 0.07, cycles: 1, budget: 45000,
  k: { gamma: 4.2, q: 13.0, qh: 2300, top: 9000 }, views: { a: { az: 0, r: 13500, y: 3000, aim: 4600, fov: 50, sun: 75 } } };
for (const a of kv) { const i = a.indexOf('='); P[a.slice(0, i)] = JSON.parse(a.slice(i + 1)); }
const { browser } = await launch('hardware'), p = await browser.newPage();
let said = 0; p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/powerPreference/.test(m.text()) && said++ < 4) console.log('[page]', m.text().slice(0, 600)); });
await p.route('http://localhost/', (r) => r.fulfill({ contentType: 'text/html', body: '' })); await p.goto('http://localhost/'); await p.addScriptTag({ content: readFileSync('sim.js', 'utf8') });
const parts = []; await p.exposeFunction('__part', (b) => { parts.push(Buffer.from(b, 'base64')); });
const r = await p.evaluate((P) => window.runSim(P), P).catch((e) => ({ shots: {}, errs: [e.message.slice(0, 900)] }));
if (r.shots.raw) { writeFileSync(`${name}.raw`, Buffer.concat(parts)); writeFileSync(`${name}.raw.json`, JSON.stringify({ n: r.shots.raw, dx: P.dx })); delete r.shots.raw; }
const dims = r.shots.dims; delete r.shots.dims;
if (dims) { const v = P.dx / 2 / 15; writeFileSync(`${name}.u8`, Buffer.concat(parts)); writeFileSync(`${name}.u8.json`, JSON.stringify({ dims, min: [-dims[0] * v / 2, 0, -dims[2] * v / 2], voxel: v, max: 1 })); }
for (const [k, u] of Object.entries(r.shots)) writeFileSync(`${name}-${k}.png`, Buffer.from(u.split(',')[1], 'base64'));
console.log(name, Object.keys(r.shots).join(' '), ((r.ms ?? 0) / 1000).toFixed(1) + ' s for', r.t, 's of air', r.errs.join('\n'));
await browser.close();
