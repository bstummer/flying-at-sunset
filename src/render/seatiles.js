// The sea of clouds around the bird, grown (render/grow.js) in tiles: which there are, what of them is grown, and what the bakes put in
//
// The world's worker makes a tile's map (world/sea.js: its ground, the heaps that stand on it); world/plans.js its plan. A tile is
// grown coarse (far) before the middle clipmap level takes it in, some 50 km off, and again with a finer end (near) before the near
// level shows it. The bake (render/stream.js) takes the tiles over a block, those not grown yet in one of the stock's shapes (render/stock.js).

import { params } from '../core/params.js';
import { request } from '../core/world.js';
import { toHalf } from '../math.js';
import { seaPlan } from '../world/plans.js';
import { SEA_N, SEA_OVER as OVER, SEA_TILE, SEA_W, seaIndex, seaMiddle } from '../world/sea.js';
import { device, drop, texture } from './gpu.js';
import { stock, STOCK_TILES, stockWants } from './stock.js';

// m from the bird to a tile's ground: grown coarse, grown fine, forgotten; how far it flies before it looks again
// (past the corners of the middle level's window: a block there may still take one in; ?allgrown: as far as the levels' windows go:
// tools/checks.js streaming)
const [FAR, NEAR, DROP] = params.allgrown ? [88000, 30000, 1e9] : [50000, 18000, 90000], AGAIN = 1000;
const FINE = 15;                // the coarse steps a near tile's fine end takes the place of
const ASKED = params.allgrown ? 16 : 3;   // maps asked for at a time (the worker has blocks to fill too)
const tiles = new Map();        // by id: { id, i, j, x, z: its ground's middle, req, map, y0, far, near }
let at = null, here = [0, 0], ahead = [0, -1], onGrown = () => {};
export const seaStats = { asked: 0, far: 0, near: 0, late: 0 };   // (asked: how often it looked which are around)
export const seaTiles = () => tiles.values();
// fn(tile, stage): called as a tile is grown
export function setOnSea(fn) { onGrown = fn; }

const away = (t, x, z) => Math.hypot(Math.max(Math.abs(x - t.x) - SEA_TILE / 2, 0), Math.max(Math.abs(z - t.z) - SEA_TILE / 2, 0));
const dist = (t) => away(t, here[0], here[1]);
// how far a tile's cloud reaches over the ground it owns (m): a block there takes it in too (shaders/sea-in.wgsl)
// (world/sea.js: SEA_OVER)
// (some of the blocks that take it in lie in a wide view, or right below)
function inSight(t) {
  const h = SEA_TILE / 2 + OVER;
  if (Math.abs(here[0] - t.x) < h + 500 && Math.abs(here[1] - t.z) < h + 500) return true;
  for (let j = -3; j <= 3; j += 2) for (let i = -3; i <= 3; i += 2) { const dx = t.x + i / 3 * h - here[0], dz = t.z + j / 3 * h - here[1]; if (dx * ahead[0] + dz * ahead[1] > 0.6 * Math.hypot(dx, dz)) return true; }
  return false;
}
const rank = (t) => dist(t) + (inSight(t) ? 0 : 20000);
const tileAt = (i, j) => ({ id: `${i},${j}`, i, j, x: seaMiddle(i, j)[0], z: seaMiddle(i, j)[1], req: null, map: null, y0: 0, far: null, near: null });
// once a frame, at the bird (yaw: where it looks, 0 toward -z)
export function keepSea(x, z, yaw) {
  if (params.nogrid) return;
  here = [x, z]; ahead = [Math.sin(yaw), -Math.cos(yaw)];
  if (!at || Math.hypot(x - at[0], z - at[1]) > AGAIN) {
    at = [x, z]; seaStats.asked++;
    const c = seaIndex;
    for (let j = c(z - FAR); j <= c(z + FAR); j++) for (let i = c(x - FAR); i <= c(x + FAR); i++) {
      const t = tileAt(i, j); if (!tiles.has(t.id) && dist(t) < FAR) tiles.set(t.id, t);
    }
    // (the stock's, wherever the bird is: render/stock.js)
    for (const id of STOCK_TILES) if (stockWants('sea', id) && !tiles.has(id)) tiles.set(id, tileAt(...id.split(',').map(Number)));
    for (const [id, t] of tiles) {
      if (t.near && dist(t) > NEAR + 14000 && !params.allgrown) { drop(t.near.tex); t.near = null; }
      if (dist(t) > DROP && !stockWants('sea', id)) { if (t.far) drop(t.far.tex); if (t.map) drop(t.map); tiles.delete(id); }
    }
  }
  let out = 0;
  for (const t of tiles.values()) if (t.req && !t.map) { if (t.req.reply) take(t); else out++; }
  if (out < ASKED) for (const t of [...tiles.values()].filter((t) => !t.req).sort((a, b) => rank(a) - rank(b)).slice(0, ASKED - out)) t.req = request({ kind: 'sea', i: t.i, j: t.j });
}
// a tile's map as a texture, its ground's heights from the middle's
function take(t) {
  const m = t.req.reply.map, n = SEA_N, a = new Float32Array(n * n * 4), y0 = Math.round(m[3 * (n * (n >> 1) + (n >> 1))]);
  for (let k = 0; k < n * n; k++) { a[4 * k] = m[3 * k] - y0; a[4 * k + 1] = m[3 * k + 1]; a[4 * k + 2] = m[3 * k + 2]; }
  t.map = texture(n, n, 'rgba16float', { usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); t.y0 = y0;
  device.queue.writeTexture({ texture: t.map.tex }, toHalf(a), { bytesPerRow: n * 8 }, [n, n]);
}
// what the first frame and the tests wait for: what is in sight, fine where the near level's cells show it closest
// (and all round as far as the light close by comes from)
const CLOSE = 10000, SHOWN = 47000, AROUND = 22000;
const first = (t, stage) => params.allgrown || (stage === 'far' && stockWants('sea', t.id)) || (inSight(t) && dist(t) < (stage === 'near' ? CLOSE : SHOWN)) || (stage === 'far' && dist(t) < AROUND);
// what is to be grown yet: { p: how pressing (the least first), first, plan, done } (render/towers.js, growTowers)
export function seaWanted() {
  const out = [];
  for (const t of tiles.values()) {
    const stage = !t.far ? (dist(t) < FAR || stockWants('sea', t.id) ? 'far' : null) : !t.near && dist(t) < NEAR ? 'near' : null; if (!stage || !t.map) continue;
    const f = first(t, stage);
    // (cheap against a tower: before them)
    out.push({ p: 0.4 * rank(t), first: f, plan: () => ({ ...seaPlan(t.i, t.j), map: t.map, fine: stage === 'near' ? FINE : 0 }), done: (s) => { t[stage] = s; seaStats[stage]++; if (stage === 'far') stock('sea', t.id, s); onGrown(t, stage); } });
  }
  return out;
}
// whether any of what the first frame waits for has no map yet
export const seaOut = () => { for (const t of tiles.values()) if (!t.map && first(t, 'far') && (dist(t) < FAR || stockWants('sea', t.id))) return true; return !at; };
// how many tiles in sight are not grown yet where the middle level is shown (bare), not finely where the near one is (coarse): tools/checks.js, top-speed
export function seaLacks() {
  let bare = 0, coarse = 0;
  for (const t of tiles.values()) if (inSight(t)) { if (!t.far && dist(t) < 41000) bare++; else if (!t.near && dist(t) < 12000) coarse++; }
  return { bare, coarse };
}
// the tiles whose cloud reaches a box
export function tilesOver(x0, z0, x1, z1) {
  const out = [], c = seaIndex;
  for (let j = c(z0 - OVER); j <= c(z1 + OVER); j++) for (let i = c(x0 - OVER); i <= c(x1 + OVER); i++) out.push(tiles.get(`${i},${j}`) ?? tileAt(i, j));
  return out;
}
// the tiles over a block ([{ t, s: its shape, null: one of the stock's }]) for the bake (shaders/sea-in.wgsl), which binds four: the first again where there are fewer
const NONE = { tex: texture(1, 1, 'rg8unorm', { dim: '3d', usage: GPUTextureUsage.TEXTURE_BINDING }), map: texture(1, 1, 'rgba16float', { usage: GPUTextureUsage.TEXTURE_BINDING }) };
export function seaPlaces(over) {
  const size = over.find((q) => q.s)?.s.size, out = { tiles: over.length, seaS: [SEA_W, size?.[1] ?? 1, SEA_W, SEA_TILE] };
  'ABCD'.split('').forEach((c, i) => {
    const { t, s } = over[i] ?? over[0]; out['tSea' + c] = s?.tex ?? NONE.tex; out['tMap' + c] = s ? t.map : NONE.map;
    out['sea' + c] = [t.x - SEA_W / 2, s ? t.y0 + s.y0 - s.deck : 0, t.z - SEA_W / 2, s?.R ?? 0]; out['tile' + c] = [t.i, t.j];
  });
  return out;
}
