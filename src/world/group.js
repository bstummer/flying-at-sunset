// The builder: a convective cell's tower as turrets of different heights over a broad low body, as
// cumulus is built (the author's photographs; the prototype's builder, prototype/cloud/mass.mjs,
// whose groups won the mass test against heap's towers: prototype/README.md, step 5c, d)
//
// The weather decides where a tower stands (the cell's middle), how high it reaches (what heap
// makes of the cell's tall pulses, cells.js), how old it is (how far the cell is through its life),
// how it leans (the wind's shear) and how broad it is (the cell's strength P). How it is built
// follows the rules real cumulus show, drawn from the cell's seed:
//   - a strong cell's tower is a few groups (one to five), the first in the middle leading, the
//     others clearly lower round it: as broad as the prototype's whole cloud of groups (one group
//     alone, in the engine, was a spire, and a field of them chess pieces: as wide as tall, as the
//     photographs, wants several);
//   - a group is turrets of different heights stepped down from its lead toward its foot, the lower
//     the farther out (no part wider than what carries it), a few smaller ones leaning out of a tall
//     one's shoulders, and under its lead's head a crowd of them that makes that head a broad one of
//     turrets;
//   - a turret is a stack of a few big billows, each set to another side of its axis and joined
//     softly to the one below, narrowing from its foot to a head as wide as its top (a tall one
//     broader at its foot); a billow carries one to three large lobes, set upward, where its side
//     is open;
//   - under each group a broad, low, old body with swellings on its open rim: the plateau the
//     turrets rise out of.
// The smaller sizes are not bubbles: the bake's passes of billows and the trace's domes add them.
// For the coarsest clipmap level (2 km cells) the lobes and the rim are left out (it can't hold them,
// and they are most of the time a tower takes to grow), and each main turret is a body or two round
// its stack and its head, half a cell at least (its billows themselves, eroded by the cells, left
// its towers a quarter lower than the level before's; grown, a block gathered thousands).
//
// group(c, zs, top, seed, coarse, out): pushes the tower's bubbles ({ x, y, z, rh, ryU, ryD, an,
// ang, k, age, bs }: an ellipsoid as world/shapes.js's, k how softly it joins the others (m), age
// 0 young .. 1 old, bs the least size of the billows on it (m): the bake's large passes whole on a
// tall tower, as on the prototype's, only the smaller on a small one) to out.

import { clamp, lerp, mulberry32, PI, smoothstep } from '../math.js';

const TAU = 2 * PI;
const GIRTH = 0.38;     // a turret's billows against the radius of the thermal that feeds it
const SHELF = 2.5;      // how much taller the broad body under a group stands than the prototype's first
const COARSE_R = 1000;  // the least radius of a billow in the coarsest level (m): half its cells
const BS = 1500;        // the least size of a tall group's billows (m): shaders/chunks/billows.wgsl's first pass whole
// a thermal's radius by how high it reaches, at most `most`
const radiusOf = (h, most) => clamp(0.2 * h + 600, 650, most);

// The body so far, for placing what stands on it: a distance to the bubbles added (m; good near the
// surface and inside, 300 where nothing is near), looked up through a grid of cells (local x, z: m
// from the group's middle; y from the sea).
function body() {
  const CELL = 700, grid = new Map();
  const key = (i, j, k) => (i + 512) + (j + 512) * 1024 + (k + 512) * 1048576;
  const add = b => {
    const rb = Math.max(b.rh * Math.max(b.an, 1 / b.an), b.ryU, b.ryD);
    const i0 = Math.floor((b.x - rb) / CELL), i1 = Math.floor((b.x + rb) / CELL), j0 = Math.floor((b.y - rb) / CELL), j1 = Math.floor((b.y + rb) / CELL);
    const k0 = Math.floor((b.z - rb) / CELL), k1 = Math.floor((b.z + rb) / CELL);
    const e = { b, ca: Math.cos(b.ang), sa: Math.sin(b.ang), rb };
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const q = key(i, j, k);
      let l = grid.get(q);
      if (!l) grid.set(q, l = []);
      l.push(e);
    }
  };
  const dist = (x, y, z) => {
    const l = grid.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)));
    let d = 300;
    if (!l) return d;
    for (const { b, ca, sa, rb } of l) {
      const dx = x - b.x, dy = y - b.y, dz = z - b.z;
      // (one whose bounding sphere lies farther than the nearest so far can't be nearer)
      if (dx * dx + dy * dy + dz * dz > (d + rb) * (d + rb)) continue;
      const qx = dx * ca + dz * sa, qz = -dx * sa + dz * ca;
      const rx = b.rh * b.an, ry = dy > 0 ? b.ryU : b.ryD, rz = b.rh / b.an;
      const k0 = Math.hypot(qx / rx, dy / ry, qz / rz), k1 = Math.hypot(qx / (rx * rx), dy / (ry * ry), qz / (rz * rz));
      d = Math.min(d, k0 * (k0 - 1) / Math.max(k1, 1e-9));
    }
    return d;
  };
  return { add, dist };
}

export function group(c, zs, top, seed, coarse, out) {
  const A = c.A, H = top - zs, R = mulberry32(seed), Q = mulberry32(seed ^ 0x2c1b3c6d);
  // how old: none before 0.3 of the cell's life, 0.7 at its end
  const old = clamp(c.age / c.life - 0.3, 0, 0.7);
  // it leans downwind, by how much the wind strengthens with height (m per metre of height): a
  // little in most air, far in the most sheared (there a tower to fly under)
  const shear = Math.hypot(A.ux, A.uz), lean = lerp(0.04, 0.18, smoothstep(0.5e-3, 1.7e-3, shear)) + 0.17 * smoothstep(1.7e-3, 2.1e-3, shear);
  const wx = Math.cos(A.turn) * lean, wz = Math.sin(A.turn) * lean;
  // how strong a cell: the girth's cap of its turrets (a strong cell's tall turrets broad at the foot
  // and neck), how many groups its tower is and how far apart (the first leading, the others
  // clearly lower round it)
  const st = smoothstep(1500, 4500, c.P), most = lerp(2400, 3400, smoothstep(2500, 5000, c.P));
  const ng = 1 + Math.floor(st * lerp(1.5, 4.99, R())), spread = clamp(1.4 * c.P, 1800, 6000);
  const groups = [];
  for (let g = 0; g < ng; g++) {
    // (round the lead, each the next turn of a spiral out: they surround it, none on another)
    const a = g * 2.4 + R() * 1.2, d = g ? spread * lerp(0.55, 1, R()) : 0;
    groups.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, H: H * (g > 1 ? lerp(0.6, 0.84, R()) : g ? lerp(0.72, 0.86, R()) : 1) });
  }

  // ---- where each group's turrets stand and how high; each leans its own way too (out)
  const turrets = [];
  const put = (x, z, h, R0, age0, gi, G, lead) => {
    const t = R() * TAU, o = lerp(0.02, 0.12, R());
    turrets.push({ x, z, h, R0, age0, gi, G, lead, out: [Math.cos(t) * o, Math.sin(t) * o] });
  };
  for (const G of groups) {
    // how big a group this is against the prototype's (whose tops rose 6.6 to 8.8 km): a smaller
    // one has fewer turrets, closer together, broader for their height (a thin one over a broad
    // foot was a pawn), on a lower body; a strong cell's more and broader, farther out
    const sc = G.sc = clamp(G.H / 7000, 0.3, 1), gi = GIRTH * lerp(1.5, 1, sc) * lerp(1, 1.2, st), reach = lerp(1800, 4200, st) * lerp(0.5, 1, sc);
    const n = 1 + Math.floor((4 + R() * 4.99) * lerp(0.4, 1, sc) * lerp(1, 1.4, st)), first = turrets.length;
    for (let i = 0; i < n; i++) {
      // the first in the middle at the group's full height; the second clearly lower (0.62 to 0.85
      // of it), the rest 0.2 to 0.78, most of them over half; the lower, the farther out: shoulders
      // stepped down from the lead to the broad foot, no part wider than what carries it
      const f = i > 1 ? lerp(0.2, 0.78, Math.sqrt(R())) : i ? lerp(0.62, 0.85, R()) : 1;
      const a = R() * TAU, d = i ? reach * (1.05 - f) * lerp(0.7, 1.2, R()) : 0, h = G.H * f;
      put(G.x + Math.cos(a) * d, G.z + Math.sin(a) * d, h, radiusOf(h, most) * lerp(0.8, 1.2, R()), clamp(old + lerp(-0.1, 0.25, R()), 0, 0.8), gi, G, i === 0);
    }
    // turrets from shoulders: 0.3 to 0.6 of the way up a tall turret's flank, leaning out from it
    // (up to four, and larger, on the tallest: the big carrying the smaller); the group's lead
    // carries four to seven more high up, under its head, which make that head a broad one of
    // turrets (alone, from afar, it was a spire)
    for (const t of turrets.slice(first)) {
      if (t.h < 0.4 * G.H) continue;
      const tall = smoothstep(5000, 10000, t.h), lead = t.lead, m0 = Math.floor(R() * (2.999 + 2 * tall));
      for (let i = 0, m = m0 + (lead ? 4 + Math.floor(R() * 3.99 * tall) : 0); i < m; i++) {
        const hi = i >= m0, a = R() * TAU, f0 = hi ? lerp(0.5, 0.75, R()) : lerp(0.3, 0.6, R()), d = t.R0 * lerp(1.2, 0.8, f0) * gi * (hi ? lerp(0.9, 1.4, R()) : lerp(0.7, 1, R()));
        const h = t.h * (hi ? lerp(0.8, 0.94, R()) : lerp(f0 + 0.2, 0.9, R())), R0 = t.R0 * (hi ? lerp(0.55, 0.8, R()) : lerp(0.4, 0.6 + 0.15 * tall, R())), o = lerp(0.1, 0.3, R());
        turrets.push({ x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d, h, R0, age0: t.age0, gi, y0: f0 * t.h, out: [Math.cos(a) * o, Math.sin(a) * o] });
      }
    }
  }

  // ---- the bubbles
  const { add, dist } = body(), mine = [];
  // (the coarsest level seats no lobes or rim on the body: it needs no grid of it)
  const keep = b => { if (!coarse) add(b); mine.push(b); return b; };
  const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const anyWay = () => { for (;;) { const v = [Q() * 2 - 1, Q() * 2 - 1, Q() * 2 - 1], l = Math.hypot(v[0], v[1], v[2]); if (l <= 1 && l > 0.1) return [v[0] / l, v[1] / l, v[2] / l]; } };
  // a billow: lower than wide, out of round in plan; a lobe: nearer round
  const billow = (x, y, z, r, k, age) => ({ x, y, z, rh: r * lerp(0.94, 1.1, Q()), ryU: r * lerp(0.92, 1.18, Q()) * 0.85, ryD: r * lerp(0.8, 1, Q()) * 0.85, an: lerp(0.75, 1.3, Q()), ang: Q() * PI, k: r * k, age });
  const lobe = (x, y, z, r, k, age) => ({ x, y, z, rh: r * lerp(0.92, 1.18, Q()), ryU: r * lerp(0.8, 1.1, Q()), ryD: r * lerp(0.72, 1, Q()), an: lerp(0.82, 1.22, Q()), ang: Q() * PI, k: r * k, age });
  // each turret's billows, from the foot up: each to another side of its axis, the last its head
  const billows = [];
  for (const t of turrets) {
    // (narrowing from its foot to its head, never a column of one width; a tall one broader at its foot)
    const tall = smoothstep(5000, 10000, t.h), girth = u => t.R0 * lerp(1.6 + 0.5 * tall, 0.8 + 0.2 * tall, Math.pow(u, 0.85)) * t.gi;
    const y0 = t.y0 ?? 0, stack = [];
    let y = t.y0 ?? -0.1 * t.R0, turn = Q() * TAU;
    for (let s = 0; s < 30; s++) {
      const u = clamp(y / t.h, 0, 1);
      let r = girth(u) * lerp(0.8, 1.1, Q());
      // the head is set once the stack has come within 0.35 of a billow of its place; 0.9 to 1.05
      // of the turret wide
      const head = y + 0.35 * r >= t.h - girth(1);
      if (head) { r = girth(1) * lerp(0.9, 1.05, Q()); y = t.h - r; }
      turn += lerp(1.6, 3.4, Q());
      const off = head ? r * 0.2 * Q() : girth(u) * lerp(0.25, 0.45, Q());
      const ax = t.x + wx * y + t.out[0] * (y - y0), az = t.z + wz * y + t.out[1] * (y - y0);
      // old toward the foot, young at the head
      const age = clamp(t.age0 + 1.6 * Math.pow(1 - u, 2.2) + lerp(-0.06, 0.06, Q()), 0, 1);
      const b = billow(ax + Math.cos(turn) * off, y, az + Math.sin(turn) * off, r, head ? 0.6 : 0.4, age);
      if (coarse) stack.push(b);
      else billows.push({ b: keep(b), r, way: unit([Math.cos(turn), 0.4, Math.sin(turn)]) });
      if (head) break;
      y += r * lerp(0.45, 0.75, Q());
    }
    // (the coarsest level's cells, 2 km, can't hold a turret's billows and lobes, and erode what is
    // under half their size, and its blocks gather a few towers' worth: there a turret is its stack
    // as one or two bodies round its billows and its head, the lead's head grown over the turrets
    // under it, each half a cell at least; the small turrets, and those on shoulders, the feet hold)
    if (coarse && t.y0 === undefined && t.h >= 0.35 * t.G.H) {
      const hd = stack.pop(), parts = Math.ceil(stack.length / 4);
      for (let p = 0; p < parts; p++) {
        const part = stack.slice(Math.floor(p * stack.length / parts), Math.floor((p + 1) * stack.length / parts));
        let x = 0, z = 0, age = 0, lo = 1e9, hi = -1e9, rh = 0;
        for (const b of part) { x += b.x / part.length; z += b.z / part.length; age += b.age / part.length; lo = Math.min(lo, b.y - b.ryD); hi = Math.max(hi, b.y + b.ryU); }
        for (const b of part) rh = Math.max(rh, Math.hypot(b.x - x, b.z - z) + b.rh);
        rh = Math.max(rh, COARSE_R);
        keep({ x, y: 0.5 * (lo + hi), z, rh, ryU: Math.max(0.5 * (hi - lo), COARSE_R), ryD: Math.max(0.5 * (hi - lo), COARSE_R), an: 1, ang: 0, k: 0.4 * rh, age });
      }
      const g = t.lead ? 1.6 : 1.2;
      keep({ ...hd, rh: Math.max(g * hd.rh, COARSE_R), ryU: Math.max(g * hd.ryU, 0.85 * COARSE_R), ryD: Math.max(g * hd.ryD, 0.85 * COARSE_R), k: Math.max(g * hd.k, 0.6 * COARSE_R) });
    }
  }
  // the broad low body under each group: two to four wide, flat, old bubbles (lower in a small group)
  const foot = [];
  for (const G of groups) for (let i = 0, m = 2 + Math.floor(Q() * 2.99); i < m; i++) {
    const a = Q() * TAU, d = lerp(0, 1300, Q()) * G.sc, r = lerp(1440, 2280, Q()) * (1 + 0.2 * (SHELF - 1)) * lerp(0.6, 1, G.sc);
    const b = keep({ x: G.x + Math.cos(a) * d, y: -150, z: G.z + Math.sin(a) * d, rh: r, ryU: lerp(600, 1200, Q()) * SHELF * G.sc, ryD: 600, an: lerp(0.75, 1.3, Q()), ang: Q() * PI, k: 500, age: lerp(0.6, 0.9, Q()) });
    foot.push({ b, fs: lerp(0.6, 1, G.sc) });
  }
  if (!coarse) {
    // one to three large lobes a billow (fewer where it is covered from above), 0.5 to 0.75 of it,
    // on its outer side and upward, standing 0.25 to 0.45 of their radius out of the body
    for (const { b: p, r: pr, way } of billows) {
      const open = dist(p.x, p.y + pr * 1.25 + 150, p.z) > 0 && dist(p.x, p.y + pr * 2.2 + 300, p.z) > 0;
      const m = Math.round(lerp(1.5, 3, Q()) * (open ? 1 : 0.75));
      const ways = Array.from({ length: 12 }, () => { const s = anyWay(); return unit([way[0] * 0.6 + s[0], way[1] * 0.6 + 0.5 + s[1] * 0.75, way[2] * 0.6 + s[2]]); });
      const sib = [];
      for (let i = 0, tries = 0; i < m && tries < m * 4; tries++) {
        const w = ways[Math.floor(Q() * 12)], s = anyWay(), d = unit([w[0] + s[0], w[1] + s[1], w[2] + s[2]]);
        const r = clamp(pr * lerp(0.5, 0.75, Math.pow(Q(), 1.3)), 300, 1400), h = lerp(0.25, 0.45, Q());
        // out from the billow's middle to the body's surface that way
        let t = 0.3 * pr, hit = false;
        for (let it = 0; it < 60 && t < 1.7 * pr; it++) {
          const e = dist(p.x + d[0] * t, p.y + d[1] * t, p.z + d[2] * t);
          if (e >= 0) { hit = true; break; }
          t += Math.max(-0.9 * e, 30);
        }
        if (!hit) continue;                                           // that side is buried in the cloud
        const back = t - r * (1 - h), x = p.x + d[0] * back, y = p.y + d[1] * back, z = p.z + d[2] * back;
        if (y < 0.3 * r) continue;
        if (dist(x + d[0] * r * 0.95, y + d[1] * r * 0.95, z + d[2] * r * 0.95) <= 0) continue;      // its cap is inside a neighbour
        if (sib.some(o => Math.hypot(x - o.x, y - o.y, z - o.z) < 0.75 * Math.max(r, o.r))) continue;   // on top of a sibling
        sib.push({ x, y, z, r, age: clamp(p.age + lerp(-0.1, 0.1, Q()), 0, 1) });
        i++;
      }
      // (joined to the body after all of a billow's lobes are chosen: siblings stand on the billow)
      for (const l of sib) keep(lobe(l.x, l.y, l.z, l.r, 0.3, l.age));
    }
    // the low body's open rim: broad swellings, found from above (as many as its area holds; fewer
    // where several groups' bodies overlap)
    for (const { b, fs } of foot) {
      const ca = Math.cos(b.ang), sa = Math.sin(b.ang);
      for (let i = 0, m = Math.round(lerp(30, 50, Q()) * fs * fs / Math.sqrt(ng)); i < m; i++) {
        const a = Q() * TAU, q = lerp(0.3, 0.95, Math.sqrt(Q()));
        const lx = Math.cos(a) * q * b.rh * b.an, lz = Math.sin(a) * q * b.rh / b.an, x = b.x + lx * ca - lz * sa, z = b.z + lx * sa + lz * ca;
        let y = b.y + b.ryU + 500, hit = false;
        for (let it = 0; it < 80 && y > 0; it++) { const e = dist(x, y, z); if (e <= 0) { hit = true; break; } y -= Math.max(0.9 * e, 30); }
        if (!hit || dist(x, y + 520, z) < 0) continue;                 // under the cloud itself
        const r = lerp(420, 950, Math.pow(Q(), 1.4)) * fs, h = lerp(0.25, 0.45, Q());
        keep({ x, y: y - r * (1 - h), z, rh: r * lerp(1.05, 1.4, Q()), ryU: r * lerp(0.65, 0.85, Q()), ryD: r * 0.7, an: lerp(0.85, 1.18, Q()), ang: Q() * PI, k: r * 0.14, age: clamp(b.age + lerp(-0.1, 0.1, Q()), 0, 1) });
      }
    }
  }
  const bs = BS * clamp(H / 7000, 0.3, 1);
  for (const b of mine) out.push({ ...b, x: b.x + c.x, y: b.y + zs, z: b.z + c.z, bs });
}
