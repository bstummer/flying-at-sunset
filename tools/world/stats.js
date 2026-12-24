// Numbers about the generated world around a point: the start (the spawn draw's first tower), the
// sea, the towers (how many, how high, how far through their lives, in what wind, how strong their rising air). Their
// shapes are the simulation's: tools/towers.js.
//
//   node tools/world/stats.js [cx cz] [R]      (metres; default the start, R = 150 km)
//   QS="seed=3" node tools/world/stats.js      another world
//
// `rise` is a tower's top minus its sea's level.
import { loadWorld } from './load.js';
const W = await loadWorld();
const cx = +(process.argv[2] || 0), cz = +(process.argv[3] || 0), R = +(process.argv[4] || 150000);
const t0 = Date.now();
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(p * (s.length - 1))] : NaN; };
const f0 = v => (+v).toFixed(0), f2 = v => (+v).toFixed(2);

// the start: what the spawn draw found (world/cells.js)
{
  const S = W.SPAWN;
  if (S.weather) console.log(`the start (the spawn draw, ${S.tries} tries${S.ok ? '' : ', none held: the best'}): the first tower ${(S.near / 1000).toFixed(1)} km ahead at the bird's height, its outline at bearings ${S.a0.toFixed(2)}..${S.a1.toFixed(2)}, top ${(S.top / 1000).toFixed(1)} km, P ${f0(S.P)}; strong cells in ${S.quarters} of the 6 quarters and ranges but the sun's | ?weather=${S.weather.join(',')}`);
  else console.log(`the start: ${W.weatherOf().join(',')} (?weather)`);
}
// the sea near the point
{
  const o = {}, rest = [];
  for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) { W.columnFields(cx - 30000 + i * 1000, cz - 30000 + j * 1000, 0, o); rest.push(o.rest); }
  console.log(`sea (60 km box): restlessness p10/50/90 ${f2(q(rest, .1))} ${f2(q(rest, .5))} ${f2(q(rest, .9))}`);
  let nd = 0, hs = 0, big = 0;
  W.forEachDome(cx - 15000, cz - 15000, cx + 15000, cz + 15000, d => { nd++; hs += d.h; if (d.r > 1500) big++; });
  console.log(`domes on the sea (30 km box): ${nd}, mean height ${f0(hs / Math.max(nd, 1))} m, ${big} wider than 1.5 km`);
  let calm = 0, n = 0;
  for (let j = 0; j < 80; j++) for (let i = 0; i < 80; i++) { n++; if (W.restAt(cx - R + (i + 0.5) * R / 40, cz - R + (j + 0.5) * R / 40) < 0.1) calm++; }
  console.log(`calm air (restlessness < 0.1) over the ${f0(2 * R / 1000)} km box: ${(calm / n * 100).toFixed(0)}%`);
}
// towers, and the bubbles of each
const ts = W.towersNear(cx, cz, R);
{
  const area = Math.PI * R * R / 1e6;
  console.log(`\ntowers within ${f0(R / 1000)} km: ${ts.length} (${(ts.length / area * 1e4).toFixed(1)} per 10^4 km2)`);
  for (const [a, b] of [[0, 1000], [1000, 2000], [2000, 3000], [3000, 5000], [5000, 9000]]) {
    const s = ts.filter(t => t.P >= a && t.P < b);
    if (!s.length) continue;
    const rise = s.map(t => t.H), lift = s.map(t => t.lift);
    console.log(`  P ${String(a).padStart(4)}-${String(b).padEnd(4)} n ${String(s.length).padStart(4)}  rise p50 ${f0(q(rise, .5))} p90 ${f0(q(rise, .9))} max ${f0(q(rise, 1))}  | living ${s.filter(t => t.lift > 0).length}, their air (m/s) p50 ${f0(q(lift.filter(v => v > 0), .5))} max ${f0(q(lift, 1))}`);
  }
  console.log('  tops above', [6000, 9000, 11000, 12000].map(h => `${h / 1000} km: ${ts.filter(t => t.top > h).length}`).join(', '));
  for (const r of [20000, 40000, 80000]) {
    const s = ts.filter(t => Math.hypot(t.x - cx, t.z - cz) < r);
    console.log(`  within ${r / 1000} km: ${s.length} towers, tops > 6 km ${s.filter(t => t.top > 6000).length}, > 9 km ${s.filter(t => t.top > 9000).length}, > 11 km ${s.filter(t => t.top > 11000).length}`);
  }
  const winds = ts.filter(t => t.H > 5000).map(t => t.shear), lives = ts.map(t => t.cell.age / t.cell.life);
  console.log(`  the wind from foot to head of those rising over 5 km (m/s): p10 ${f2(q(winds, .1))} p50 ${f2(q(winds, .5))} p90 ${f2(q(winds, .9))} | past their lives (they fray) ${f0(100 * lives.filter(v => v > 1).length / ts.length)}%`);
  console.log('  nearest with tops above 5 km (bearing 0 = toward the sun, + = right):');
  for (const t of ts.filter(t => t.top > 5000).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, 10)) {
    const c = t.cell;
    console.log(`    ${f0(Math.hypot(t.x - cx, t.z - cz) / 100) / 10} km bearing ${f2(Math.atan2(t.x - cx, -(t.z - cz)))}  P ${f0(t.P)}  top ${(t.top / 1000).toFixed(1)} km  wind ${t.shear.toFixed(1)} m/s  air ${f0(t.lift)} m/s  age/life ${f2(c.age / c.life)}  restless ${f2(c.A.I)}  gen ${t.gen}`);
  }
}
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
