#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's gather (shaders/light.js): what reaches a point near the cloud's surface from 32 directions, the
// cells' light along each as far as it gets through (at the cloud's edge the cloud's, weighted by extinction), past the
// grid the sky's, or under the horizon the sea's. It, and what it gathered into each of the six faces about it, go to
// the next round's solve (bLgGat); into the grid's texture (oLight) it goes with the similar cloud's beam there (a), by
// which the trace adds what the grid misses within its cells (chunks/lightgrid.wgsl).
// Beside it goes the open light (oLightOpen): what of it comes through open air from past the billows next to the point, its mean and from which
// side. The whole light's own direction says next to nothing: a white cloud sends out as much as it gets, so at its surface as much goes one way
// as the other, and every billow was lit alike all round. What a billow's face has more of than its fold is what comes in from the open.
// Points farther in from the surface (u.how2.w) take the diffusion's light, those over three cells out the open sky's: nothing near a surface reads
// them (gathered as far out as in, it took twice the time, and no pixel was another).
// A workgroup takes 8 cells, an invocation a direction: a thread that marched all 32 took 2 ms by itself, longer than a frame has for the light, and with
// four a slice took 0.6 ms more than its cells. The first 8 invocations then sum up a cell each.
const GATHER_K = 32u;
const GATHER_OUT = 3.5;     // (cells: how far out in the open air)
// (what each ray brought: its light, its open light's red and blue, packed: as five numbers a ray the gather took 3.3 times as long)
var<workgroup> got: array<array<vec2u, 32>, 8>;
// the open light along the last ray (its red, its blue). The cloud a point lies in dims it only past OPEN_FREE cells of cloud (else it went by how
// the surface cuts the cells); light a cloud sends counts from OPEN_FAR cells off
var<private> gOpen: vec2f;
const OPEN_FREE = 1.5;
const OPEN_FAR = vec2f(1.5, 3.5);
// the light the cells around p send a metre, and their extinction (w), blended from the eight (light-source.wgsl)
fn emitAt(p: vec3f) -> vec4f {
  return textureSampleLevel(tEmit, sLin, ((p - u.lgO.xyz) / u.lgO.w + 0.5).xzy / vec3f(textureDimensions(tEmit)), 0.0);
}
fn arriving(p: vec3f, d: vec3f) -> vec3f {
  let oneG = 1.0 - LIGHT_G;
  var T = 1.0;
  var L = vec3f(0.0);
  var x = p;
  var far = 0.0;     // (cells)
  let free = exp(OPEN_FREE * u.lgO.w * LG_SIGMA * oneG);
  gOpen = vec2f(0.0);
  for (var s = 0; s < 800; s++) {
    if (!inGrid(x)) {
      if (x.y >= lgBottom()) {
        let e = select(skyAt(d), bLgSky[7].rgb, d.y < 0.0);
        L += T * e;
        gOpen += min(T * free, 1.0) * e.rb;
      }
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
        let open = min(T * free, 1.0);
        T *= a;
        gOpen += (open - min(T * free, 1.0)) * smoothstep(OPEN_FAR.x, OPEN_FAR.y, far) * e.rb / e.w;
        if (T < 0.003 && (far > 4.0 || T * free < 0.05)) { break; }
      }
    }
    x += d * st;
    far += st / u.lgO.w;
  }
  return L;
}
// a point's open light, of the red and of the blue: its mean (w), and each direction's by that direction (xyz), as shares of it and all the light there together
// (of all the light alone it may be many times: in the cloud's first metres no cloud dims it; chunks/lightgrid.wgsl, gridL)
fn storeOpen(tex: vec3u, G: vec3f, r: vec4f, b: vec4f) {
  textureStore(oLightOpen, tex, r / max(G.r + r.w, 1e-6));
  textureStore(oLightOpen, tex + vec3u(0u, 0u, textureDimensions(oLightOpen).z / 2u), b / max(G.b + b.w, 1e-6));
}
@compute @workgroup_size(256) fn cs(@builtin(workgroup_id) w: vec3u, @builtin(local_invocation_index) t: u32) {
  let i = cellOf(w.x * 8u + t % 8u);
  let c = nodeOf(i);
  let p = gridPoint(c);
  let near = bLgSig[i] >= -GATHER_OUT && fieldDist(p) >= -u.how2.w;
  if (near) {
    let L = arriving(p, fibDir(t / 8u, GATHER_K));
    got[t % 8u][t / 8u] = vec2u(packLight(L), pack2x16float(gOpen));
  }
  workgroupBarrier();
  if (t >= 8u) { return; }
  let tc = bLgBeam[i].y;
  let tex = vec3u(c.x, c.z, c.y + u32(u.lgN.w));
  if (!near) {
    let G = select(bLgSky[6].rgb + 0.5 * bLgSky[7].rgb, bLgPhi[i].rgb / PI4, bLgSig[i] >= LG_THR);
    textureStore(oLight, tex, vec4f(G, tc));
    // (in the open the sky's and the sea's: thin scraps the cells don't hold are lit by it)
    let x = (faceJ(0u, p.y) - faceJ(1u, p.y)) / PI4;
    let y = (faceJ(2u, p.y) - faceJ(3u, p.y)) / PI4;
    let z = (faceJ(4u, p.y) - faceJ(5u, p.y)) / PI4;
    let air = select(1.0, 0.0, bLgSig[i] >= LG_THR);
    storeOpen(tex, G, air * vec4f(x.r, y.r, z.r, G.r), air * vec4f(x.b, y.b, z.b, G.b));
    return;
  }
  var G = vec3f(0.0);
  var J = array<vec3f, 6>();
  var openR = vec4f(0.0);
  var openB = vec4f(0.0);
  for (var k = 0u; k < GATHER_K; k++) {
    let d = fibDir(k, GATHER_K);
    let L = unpackLight(got[t][k].x);
    let open = unpack2x16float(got[t][k].y);
    G += L;
    openR += open.x * vec4f(d, 1.0);
    openB += open.y * vec4f(d, 1.0);
    for (var f = 0u; f < 6u; f++) { J[f] += L * max(dot(d, faceNormal(f)), 0.0); }
  }
  G /= f32(GATHER_K);
  bLgGat[7u * i] = packLight(max(G, vec3f(1e-6)));
  for (var f = 0u; f < 6u; f++) { bLgGat[7u * i + 1u + f] = packLight(J[f] * (PI4 / f32(GATHER_K))); }
  textureStore(oLight, tex, vec4f(G, tc));
  storeOpen(tex, G, openR / f32(GATHER_K), openB / f32(GATHER_K));
}
