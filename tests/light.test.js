// The light reference (tools/light/): its Monte Carlo against what is known in closed form, so its
// numbers can judge a formula of the clouds' light. (The piece's own light is the GPU's: tools/checks.js's
// light check.)

import test from 'node:test';
import assert from 'node:assert/strict';
import { PHASES, SUN, ball, fold, profile, radiance, radianceUnder, slab, viewDir } from '../tools/light/mc.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Single scattering off a deep slab: p(θ) μ0 / (μ0 + μ), μ0 and μ the cosines of the sun and the view
// to the surface's normal, for a top lit by the low sun, a slope and a face, from several sides
test('single scattering matches the closed form', () => {
  for (const [n, az, dep] of [[[0, 1, 0], 180, 30], [[0, 1, 0], 0, 20], [[0, 0.7, -0.7], 90, 25], [SUN, 160, 10]]) {
    const s = slab(n, 1e6), v = viewDir(az, dep);
    const mu0 = dot(s.n, SUN), mu = -dot(s.n, v);
    for (const ph of [PHASES.cloud, PHASES.twoLobes]) {
      const want = ph.eval(dot(v, SUN)) * mu0 / (mu0 + mu);
      const { L, err } = radiance(s, v, { phase: ph, orders: 1, paths: 40000 });
      assert.ok(Math.abs(L - want) < 4 * err + 0.01 * want, `n ${s.n.map(x => x.toFixed(2))}, view ${az}/${dep}: ${L.toFixed(5)} ± ${err.toFixed(5)}, want ${want.toFixed(5)}`);
    }
  }
});

// No absorption: a deep slab sends back all the light that enters it, so under the sun its emergent
// radiance, summed over directions (∫ L μ dΩ), is the irradiance on it, μ0
test('a deep slab without absorption sends all the light back', () => {
  const s = slab([0, 0.6, -0.8], 3000), mu0 = dot(s.n, SUN);
  let flux = 0;
  const N = 8;
  for (let i = 0; i < N; i++) {
    // the outgoing hemisphere in bands of equal μ² (∫ L μ dΩ = π ∫ L d(μ²)), each at four headings
    const mu = Math.sqrt((i + 0.5) / N), el = Math.asin(mu);
    for (const phi of [0, Math.PI / 2, Math.PI, 1.5 * Math.PI]) {
      // a direction toward the viewer at angle el above the surface, then the view looks back along it
      const t1 = [1, 0, 0], t2 = [0, 0.8, 0.6];
      const out = [0, 1, 2].map(k => s.n[k] * mu + Math.cos(el) * (Math.cos(phi) * t1[k] + Math.sin(phi) * t2[k]));
      flux += Math.PI / N / 4 * radiance(s, out.map(x => -x), { paths: 1000, seed: 7 + i }).L;
    }
  }
  assert.ok(Math.abs(flux - mu0) < 0.12 * mu0, `flux back ${flux.toFixed(3)}, in ${mu0.toFixed(3)}`);
});

// The medium thins toward the surface (constants.js): the sun's optical depth through it, in closed
// form, against the profile summed along the ray, from points near the surface and deep, every way
test('the optical depth along a ray is the profile summed', () => {
  const nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  for (const s of [slab([0, 1, 0], 800), slab([0.3, 1, -0.2], 60), ball([0, 0, 1], 750), ball(SUN, 100)]) {
    for (const [p, w] of [[[0, -3, 0], SUN], [[0, -25, -10], nrm([0.2, -0.3, 1])], [[5, -50, 3], nrm([1, 0.1, 0.05])], [[0, -1, 0], nrm([0, -1, 0.01])]]) {
      if (s.sdf(p) >= 0) continue;
      const l = s.exit(...p, ...w), N = 20000;
      let sum = 0;
      for (let i = 0; i < N; i++) { const t = (i + 0.5) / N * l; sum += profile(-s.sdf([p[0] + w[0] * t, p[1] + w[1] * t, p[2] + w[2] * t])) * l / N; }
      const od = s.od(...p, ...w, l);
      assert.ok(Math.abs(od - sum) < 1e-3 * sum + 1e-3, `from ${p} along ${w.map(x => x.toFixed(2))}: ${od.toFixed(4)}, summed ${sum.toFixed(4)}`);
    }
  }
});

test('a ball\'s exit and distance agree with its surface', () => {
  const b = ball([0, 0, 1], 500);
  assert.ok(Math.abs(b.sdf([0, 0, 0])) < 1e-9);
  assert.ok(Math.abs(b.exit(0, 0, -1e-9, 0, 0, -1) - 1000) < 1e-6);
  assert.ok(b.sdf([0, 0, -500]) < -499);
});

// No absorption: under an even light from every side and no sun, any shape sends all of it back
// (the environment the shade's reference lights its shapes by, tools/light/reference.js)
test('under an even light, a cloud of any shape sends all of it back', () => {
  for (const [what, s, v] of [['a top', slab([0, 1, 0], 800), viewDir(180, 30)], ['a ball', ball([0, 0, 1], 200), viewDir(0, 10)],
    ['a fold', fold(45, 1500), viewDir(90, 60)], ['a fold along the sun', fold(30, 1500, true), viewDir(0, 50)]]) {
    const { L, err } = radianceUnder(s, v, { sun: null, env: () => [1, 1, 1], paths: 2000 });
    assert.ok(Math.abs(L[0] - 1) < 1e-9 && err[0] < 1e-9, `${what}: ${L[0]} ± ${err[0]}`);
  }
});
