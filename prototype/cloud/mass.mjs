// The mass of a generated cloud: a ridge of groups of turrets over a broad low body, as a list of ellipsoids ("blobs") for the
// bake (page/bake.js) to join into one distance volume. A seed draws everything; nothing is fitted to a cloud.
//
// How a cloud is built, as the author's photographs 2 and 6 show cumulus (archive/plan-2026-12-22.md lists them and the reviews that led here):
//   - five to seven groups stand along a bent line, one leading, the others lower; each is five to nine turrets of different
//     heights around its middle, some of them old;
//   - weak thermals between and before the groups, a loose neighbour off the line, low heaps over the whole field, and up to two
//     small turrets leaning out of each tall turret's shoulder;
//   - a turret is a stack of a few big billows, each set to another side of its axis and joined softly to the one below, under a
//     head as wide as the turret; a billow carries one to three large lobes, set upward;
//   - under each group lies a broad, low, old body with swellings on its rim: the plateau the turrets rise out of.
// The smaller sizes are not blobs: the bake's two passes of billows (cloud/recipe.mjs) and the surface renderer's domes add them.
//
// A blob is [x, y, z, rh, ryU, ryD, an, ang, k, age]: its middle (m, y up); its radius in plan, upward and downward; how far from
// round in plan (rh * an along its axis, rh / an across) and the axis's angle; how softly it joins its neighbours (m); its age
// (0 young and crisp .. 1 old). Used by render.mjs; engine/export-tower.mjs writes the engine's towers in the same form.

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
const TAU = Math.PI * 2;
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

// a seeded sequence of numbers in [0, 1)
function rng32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const BASE = 2000;      // the cloud's base (m)
const FIELD = 9400;            // every turret stands within this of the middle (m)
const GIRTH = 0.38;            // a turret's billows against the radius of the thermal that feeds it
const SHOULDERS = 2;           // up to this many small turrets from a tall turret's shoulder
// a thermal's radius by how high it reaches
const radiusOf = (h, most) => clamp(0.2 * h + 600, 650, most);

// The body so far, for placing what stands on it: a distance to the blobs added (m; good near the surface and inside, 300 where
// nothing is near), looked up through a grid of cells.
function body() {
  const CELL = 700, grid = new Map();
  const key = (i, j, k) => (i + 512) + (j + 512) * 1024 + (k + 512) * 1048576;
  const add = (b) => {
    const rb = Math.max(b[3] * Math.max(b[6], 1 / b[6]), b[4], b[5]);
    const lo = [b[0] - rb, b[1] - rb, b[2] - rb].map((v) => Math.floor(v / CELL)), hi = [b[0] + rb, b[1] + rb, b[2] + rb].map((v) => Math.floor(v / CELL));
    const e = { b, ca: Math.cos(b[7]), sn: Math.sin(b[7]) };
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
      const q = key(i, j, k); let l = grid.get(q); if (!l) grid.set(q, l = []); l.push(e);
    }
  };
  const dist = (x, y, z) => {
    const l = grid.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)));
    let d = 300;
    if (!l) return d;
    for (const { b, ca, sn } of l) {
      const dx = x - b[0], dy = y - b[1], dz = z - b[2];
      const qx = dx * ca + dz * sn, qz = -dx * sn + dz * ca;
      const rx = b[3] * b[6], ry = dy > 0 ? b[4] : b[5], rz = b[3] / b[6];
      const k0 = Math.hypot(qx / rx, dy / ry, qz / rz), k1 = Math.hypot(qx / (rx * rx), dy / (ry * ry), qz / (rz * rz));
      d = Math.min(d, k0 * (k0 - 1) / Math.max(k1, 1e-9));
    }
    return d;
  };
  return { add, dist };
}

// -> { blobs, top (m), base (m), turrets: [{ x, z, top }] (where each stands and how high, for aiming cameras) }
// o, for trying the massing (the defaults are the reviewed clouds): shelf, how many times taller the broad body under each
// group stands (and a fifth of that broader); spread, how far apart a group's turrets are in height and girth (0: a turret's
// girth follows its height, every turret the same proportions); top, the leading turret's top (m) in place of the drawn one
// (the draw kept, so the rest of the cloud is the seed's; its turrets sized by that height, not stretched); groups,
// [{ x, z, top, old }]: groups where something else put them (the world's weather: engine/swap.mjs), each its leading
// turret's top (m) and how old (0 .. 0.7, as the drawn groups), in place of the line and with no weak thermals, neighbour or
// crowd (the world's sea and its other cells stand for those)
export function mass(seed, o = {}) {
  const shelf = o.shelf ?? 1, spread = o.spread ?? 0;
  // ---- where the turrets stand and how high
  const R = rng32(seed * 7919 + 13);
  // (A seed's draws stay in the order the reviewed clouds were made in, so seeds 1 to 9 still name the clouds archive/plan-2026-12-22.md speaks of.
  // `spent` passes over draws that once steered something the recipe has dropped.)
  const spent = (n) => { for (let i = 0; i < n; i++) R(); };
  const given = o.groups, drawn = lerp(8600, 10800, R());
  const top = given ? Math.max(...given.map((g) => g.top)) : o.top ?? drawn, H = top - BASE;
  const wind = R() * TAU, lean = lerp(0.03, 0.16, R());      // the whole cloud leans downwind, by this much a metre of height
  spent(1 + 8 * (3 + Math.floor(R() * 3.99)));
  const turrets = [], feet = [];
  // the line the groups stand along (near the line toward the surface renderer's sun, so its cameras see it broadside), bent a little
  const axis = Math.PI / 2 + lerp(-0.55, 0.55, R()), ca = Math.cos(axis), sa = Math.sin(axis);
  const half = lerp(5600, 6800, R()), bend = lerp(-1400, 1400, R());
  const onLine = (t, side) => { const a = t * half, b = side + bend * (1 - t * t); return [a * ca - b * sa, a * sa + b * ca]; };
  // one group leads, a second reaches 0.78 to 0.95 of it, the rest 0.5 to 0.9; which stands where along the line is drawn
  const groups = given ? given.length : 5 + Math.floor(R() * 2.99);
  const strength = given ? given.map((g) => (g.top - BASE) / H) : Array.from({ length: groups }, (_, i) => i === 0 ? 1 : i === 1 ? lerp(0.78, 0.95, R()) : lerp(0.5, 0.9, R()));
  if (!given) for (let i = groups - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [strength[i], strength[j]] = [strength[j], strength[i]]; }
  // a turret: where it stands, how high it reaches above the base, its thermal's radius, its age at the head; it leans its own way too
  const put = (x, z, h, R0, age0) => {
    spent(1);
    const t = R() * TAU;
    turrets.push({ x, z, h, R0, age0, out: [Math.cos(t) * lerp(0.02, 0.12, R()), Math.sin(t) * lerp(0.02, 0.12, R())] });
  };
  for (let g = 0; g < groups; g++) {
    const [gx, gz] = given ? [given[g].x, given[g].z] : onLine(lerp(-1, 1, (g + lerp(0.2, 0.8, R())) / groups), lerp(-1500, 1500, R()));
    const n = 5 + Math.floor(R() * 4.99);
    feet.push([gx, gz]);
    const old = given ? given[g].old : R() < 0.3 ? lerp(0.35, 0.7, R()) : lerp(0, 0.2, R());      // three groups in ten are old
    for (let i = 0; i < n; i++) {
      // the first in the group's middle at its full height, the others 900 to 3000 m off at 0.25 to 0.92 of it
      const a = R() * TAU, d = i ? lerp(900, 3000, R()) : 0;
      const h = H * strength[g] * (i ? lerp(0.25 - 0.1 * spread, 0.92 - 0.12 * spread, R()) : 1);
      const age0 = clamp(old + lerp(-0.1, 0.25, R()), 0, 0.8);
      put(gx + Math.cos(a) * d, gz + Math.sin(a) * d, h, radiusOf(h, 2400) * lerp(0.8 - 0.3 * spread, 1.2 + 0.4 * spread, R()), age0);
    }
  }
  // weak thermals along the line, between the groups and in front of them
  for (let i = 0, n = given ? 0 : 12 + Math.floor(R() * 6); i < n; i++) {
    const [x, z] = onLine(lerp(-1.1, 1.1, R()), lerp(-3200, 3200, R())), h = H * lerp(0.1, 0.34, Math.pow(R(), 1.4));
    put(x, z, h, radiusOf(h, 1500) * lerp(0.8, 1.2, R()), lerp(0, 0.5, R()));
  }
  // a loose neighbour off the line, and its companion
  if (!given) {
    const [nx, nz] = onLine(lerp(-0.7, 0.7, R()), (R() < 0.5 ? -1 : 1) * lerp(4200, 5400, R())), nh = H * lerp(0.4, 0.75, R());
    put(nx, nz, nh, radiusOf(nh, 2400), lerp(0, 0.2, R()));
    put(nx + lerp(-1500, 1500, R()), nz + lerp(-1500, 1500, R()), nh * lerp(0.45, 0.8, R()), lerp(800, 1500, R()), lerp(0, 0.4, R()));
  }
  // the crowd: low heaps over the whole field
  for (let i = 0, n = given ? 0 : 16 + Math.floor(R() * 8); i < n; i++) {
    const a = R() * TAU, d = FIELD * Math.sqrt(R()), h = H * lerp(0.07, 0.2, R());
    turrets.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h, R0: lerp(650, 1100, R()), age0: lerp(0, 0.5, R()), out: [0, 0] });
  }
  // turrets from shoulders: 0.3 to 0.6 of the way up a tall turret's flank, leaning out from it
  for (const c of [...turrets]) {
    if (c.h < 0.4 * H) continue;
    for (let i = 0, n = Math.floor(R() * (SHOULDERS + 0.999)); i < n; i++) {
      const a = R() * TAU, f0 = lerp(0.3, 0.6, R());
      const d = c.R0 * lerp(1.2, 0.8, f0) * GIRTH * lerp(0.7, 1.0, R());
      turrets.push({ x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, h: c.h * lerp(f0 + 0.2, 0.9, R()), R0: c.R0 * lerp(0.4, 0.6, R()), age0: c.age0, y0: BASE + f0 * c.h,
        out: [Math.cos(a) * lerp(0.1, 0.3, R()), Math.sin(a) * lerp(0.1, 0.3, R())] });
    }
  }
  for (const c of turrets) { const d = Math.hypot(c.x, c.z), m = FIELD - c.R0 * 0.5; if (d > m) { c.x *= m / d; c.z *= m / d; } }

  // ---- the blobs
  const Q = rng32(seed * 104729 + 71);
  const { add, dist } = body();
  const anyWay = () => { for (;;) { const v = [Q() * 2 - 1, Q() * 2 - 1, Q() * 2 - 1], l = Math.hypot(...v); if (l <= 1 && l > 0.1) return v.map((x) => x / l); } };
  // a billow: lower than wide (0.85), out of round in plan (0.75 to 1.3); a lobe: nearer round
  const billow = (x, y, z, r, k, age) => [x, y, z, r * lerp(0.94, 1.1, Q()), r * lerp(0.92, 1.18, Q()) * 0.85, r * lerp(0.8, 1.0, Q()) * 0.85, lerp(0.75, 1.3, Q()), Q() * Math.PI, r * k, age];
  const lobe = (x, y, z, r, k, age) => [x, y, z, r * lerp(0.92, 1.18, Q()), r * lerp(0.8, 1.1, Q()), r * lerp(0.72, 1.0, Q()), lerp(0.82, 1.22, Q()), Q() * Math.PI, r * k, age];

  // each turret's billows, from the foot up: each to another side of the axis, the last one its head
  const billows = [];
  for (const c of turrets) {
    const yTop = BASE + c.h;
    const girth = (u) => c.R0 * lerp(1.5, 0.8, u) * GIRTH;       // (wider below than at the head)
    let y = c.y0 ?? BASE - 0.1 * c.R0, turn = Q() * TAU;
    for (let n = 0; n < 30; n++) {
      const u = clamp((y - BASE) / c.h, 0, 1);
      let r = girth(u) * lerp(0.8, 1.1, Q());
      // the head is set once the stack has come within 0.35 of a billow of its place; 0.9 to 1.05 of the turret wide
      const head = y + 0.35 * r >= yTop - girth(1);
      if (head) { r = girth(1) * lerp(0.9, 1.05, Q()); y = yTop - r; }
      turn += lerp(1.6, 3.4, Q());
      const off = head ? r * 0.2 * Q() : girth(u) * lerp(0.25, 0.45, Q());
      const ax = c.y0 === undefined ? c.x + (Math.cos(wind) * lean + c.out[0]) * (y - BASE) : c.x + Math.cos(wind) * lean * (y - BASE) + c.out[0] * (y - c.y0);
      const az = c.y0 === undefined ? c.z + (Math.sin(wind) * lean + c.out[1]) * (y - BASE) : c.z + Math.sin(wind) * lean * (y - BASE) + c.out[1] * (y - c.y0);
      // old toward the foot, young at the head
      const age = clamp(c.age0 + 1.6 * Math.pow(1 - u, 2.2) + lerp(-0.06, 0.06, Q()), 0, 1);
      const b = billow(ax + Math.cos(turn) * off, y, az + Math.sin(turn) * off, r, head ? 0.6 : 0.4, age);
      add(b);
      billows.push({ x: b[0], y, z: b[2], r, way: unit([Math.cos(turn), 0.4, Math.sin(turn)]), age, b });
      if (head) break;
      y += r * lerp(0.45, 0.75, Q());
    }
  }
  // the broad low body under each group: two to four wide, flat, old blobs
  const foot = [];
  for (const [fx, fz] of feet) for (let i = 0, n = 2 + Math.floor(Q() * 2.99); i < n; i++) {
    const a = Q() * TAU, far = Math.hypot(fx, fz) > 1 ? 0.6 : 1, d = lerp(0, 2200, Q()) * far, r = lerp(2400, 3800, Q()) * far * (1 + 0.2 * (shelf - 1));
    const b = [fx + Math.cos(a) * d, BASE - 150, fz + Math.sin(a) * d, r, lerp(600, 1200, Q()) * shelf, 600, lerp(0.75, 1.3, Q()), Q() * Math.PI, 500, lerp(0.6, 0.9, Q())];
    add(b); foot.push(b);
  }
  // one to three large lobes a billow (fewer where the billow is covered from above), 0.5 to 0.75 of it, on its outer side and
  // upward, standing 0.25 to 0.45 of their radius out of the body
  const lobes = [];
  for (const p of billows) {
    const open = dist(p.x, p.y + p.r * 1.25 + 150, p.z) > 0 && dist(p.x, p.y + p.r * 2.2 + 300, p.z) > 0;
    const n = Math.round(lerp(1.5, 3, Q()) * (open ? 1 : 0.75));
    const ways = Array.from({ length: 12 }, () => { const s = anyWay(); return unit([p.way[0] * 0.6 + s[0], p.way[1] * 0.6 + 0.5 + s[1] * 0.75, p.way[2] * 0.6 + s[2]]); });
    const mine = [];
    for (let i = 0, tries = 0; i < n && tries < n * 4; tries++) {
      const c = ways[Math.floor(Q() * 12)], s = anyWay();
      const d = unit([c[0] + s[0], c[1] + s[1], c[2] + s[2]]);
      const r = clamp(p.r * lerp(0.5, 0.75, Math.pow(Q(), 1.3)), 300, 1400);
      const h = lerp(0.25, 0.45, Q());
      // out from the billow's middle to the body's surface that way
      let t = 0.3 * p.r, hit = false;
      for (let it = 0; it < 60 && t < 1.7 * p.r; it++) {
        const e = dist(p.x + d[0] * t, p.y + d[1] * t, p.z + d[2] * t);
        if (e >= 0) { hit = true; break; }
        t += Math.max(-0.9 * e, 12);
      }
      if (!hit) continue;                                           // that side is buried in the cloud
      const back = t - r * (1 - h);
      const x = p.x + d[0] * back, y = p.y + d[1] * back, z = p.z + d[2] * back;
      if (y < BASE + 0.3 * r) continue;
      if (dist(x + d[0] * r * 0.95, y + d[1] * r * 0.95, z + d[2] * r * 0.95) <= 0) continue;      // its cap is inside a neighbour
      if (mine.some((m) => Math.hypot(x - m.x, y - m.y, z - m.z) < 0.75 * Math.max(r, m.r))) continue;   // on top of a sibling
      mine.push({ x, y, z, r, age: clamp(p.age + lerp(-0.1, 0.1, Q()), 0, 1) });
      i++;
    }
    // (joined to the body after all of a billow's lobes are chosen: siblings stand on the billow, not on each other)
    for (const l of mine) { const b = lobe(l.x, l.y, l.z, l.r, 0.3, l.age); add(b); lobes.push(b); }
  }
  // the low body's open rim: broad swellings, found from above
  const rim = [];
  for (const b of foot) {
    for (let i = 0, n = Math.round(lerp(30, 50, Q())); i < n; i++) {
      const a = Q() * TAU, q = lerp(0.3, 0.95, Math.sqrt(Q()));
      const lx = Math.cos(a) * q * b[3] * b[6], lz = Math.sin(a) * q * b[3] / b[6];
      const x = b[0] + lx * Math.cos(b[7]) - lz * Math.sin(b[7]), z = b[2] + lx * Math.sin(b[7]) + lz * Math.cos(b[7]);
      let y = b[1] + b[4] + 500, hit = false;
      for (let it = 0; it < 80 && y > BASE; it++) { const e = dist(x, y, z); if (e <= 0) { hit = true; break; } y -= Math.max(0.9 * e, 12); }
      if (!hit || dist(x, y + 520, z) < 0) continue;                 // under the cloud itself
      const r = lerp(420, 950, Math.pow(Q(), 1.4)), h = lerp(0.25, 0.45, Q());
      anyWay();                                                    // (spent, as above)
      const s = [x, y - r * (1 - h), z, r * lerp(1.05, 1.4, Q()), r * lerp(0.65, 0.85, Q()), r * 0.7, lerp(0.85, 1.18, Q()), Q() * Math.PI, r * 0.14, clamp(b[9] + lerp(-0.1, 0.1, Q()), 0, 1)];
      add(s); rim.push(s);
    }
  }
  return { blobs: [...billows.map((l) => l.b), ...lobes, ...rim, ...foot], top, base: BASE,
    turrets: turrets.map((c) => ({ x: Math.round(c.x), z: Math.round(c.z), top: Math.round(BASE + c.h) })) };
}
