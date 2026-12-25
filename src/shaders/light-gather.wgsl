#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's gather (shaders/light.js): what reaches a point near the cloud's surface from 32 directions, the
// cells' light along each as far as it gets through (at the cloud's edge the cloud's, weighted by extinction), past the
// grid the sky's, or under the horizon the sea's. It, and what it gathered into each of the six faces about it, go to
// the next round's solve (bLgGat); into the grid's texture (oLight) it goes with the similar cloud's beam there (a), by
// which the trace adds what the grid misses within its cells (chunks/lightgrid.wgsl).
// Points farther in from the surface (u.how2.w) take the diffusion's light, those over three cells out the open sky's: nothing near a surface reads
// them (gathered as far out as in, it took twice the time, and no pixel was another).
// A workgroup takes 8 cells, an invocation a direction: a thread that marched all 32 took 2 ms by itself, longer than a frame has for the light, and with
// four a slice took 0.6 ms more than its cells. The first 8 invocations then sum up a cell each.
const GATHER_K = 32u;
const GATHER_OUT = 3.5;     // (cells: how far out in the open air)
var<workgroup> got: array<array<array<f32, 3>, 32>, 8>;
// the light the cells around p send a metre, and their extinction (w), blended from the eight (light-source.wgsl)
fn emitAt(p: vec3f) -> vec4f {
  return textureSampleLevel(tEmit, sLin, ((p - u.lgO.xyz) / u.lgO.w + 0.5).xzy / vec3f(textureDimensions(tEmit)), 0.0);
}
fn arriving(p: vec3f, d: vec3f) -> vec3f {
  let oneG = 1.0 - LIGHT_G;
  var T = 1.0;
  var L = vec3f(0.0);
  var x = p;
  for (var s = 0; s < 800; s++) {
    if (!inGrid(x)) {
      if (x.y >= lgBottom()) { L += T * select(skyAt(d), bLgSky[7].rgb, d.y < 0.0); }
      break;
    }
    var st = u.how2.y;
    let sg = sigNear(x);
    if (sg < -1.5) {
      st = max(st, openWay(sg, d, 1.5));
    } else {
      let e = emitAt(x);
      let sp = e.w * oneG;
      if (sp > 0.0) {
        let a = exp(-sp * st);
        L += T * (1.0 - a) * e.rgb / e.w;
        T *= a;
        if (T < 0.003) { break; }
      }
    }
    x += d * st;
  }
  return L;
}
@compute @workgroup_size(256) fn cs(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) t: u32) {
  let i = cellOf(w.x * 8u + t % 8u);
  let c = nodeOf(i);
  let p = gridPoint(c);
  let near = bLgSig[i] >= -GATHER_OUT && fieldDist(p) >= -u.how2.w;
  if (near) {
    let L = arriving(p, fibDir(t / 8u, GATHER_K));
    got[t % 8u][t / 8u] = array<f32, 3>(L.x, L.y, L.z);
  }
  workgroupBarrier();
  if (t >= 8u) { return; }
  let tc = bLgBeam[i].y;
  let tex = vec3u(c.x, c.z, c.y + u32(u.lgN.w));
  if (!near) {
    let G = select(bLgSky[6].rgb + 0.5 * bLgSky[7].rgb, bLgPhi[i].rgb / PI4, bLgSig[i] >= LG_THR);
    textureStore(oLight, tex, vec4f(G, tc));
    return;
  }
  var G = vec3f(0.0);
  var J = array<vec3f, 6>();
  for (var k = 0u; k < GATHER_K; k++) {
    let d = fibDir(k, GATHER_K);
    let L = vec3f(got[t][k][0], got[t][k][1], got[t][k][2]);
    G += L;
    for (var f = 0u; f < 6u; f++) { J[f] += L * max(dot(d, faceNormal(f)), 0.0); }
  }
  G /= f32(GATHER_K);
  bLgGat[7u * i] = packLight(max(G, vec3f(1e-6)));
  for (var f = 0u; f < 6u; f++) { bLgGat[7u * i + 1u + f] = packLight(J[f] * (PI4 / f32(GATHER_K))); }
  textureStore(oLight, tex, vec4f(G, tc));
}
