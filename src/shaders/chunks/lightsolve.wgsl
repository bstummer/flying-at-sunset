#include "cloud.wgsl"

// The light grid's solve (render/lightgrid.js bakes it, shaders/light.js describes the family): what its passes share.
// It bakes a level at a time: a window of cells around the camera (u.lgO: the render-space centre of its first cell, w the
// cell; u.lgN: how many along x, up and along z, w the level's first layer in the texture), indexed x first, then z, then
// up, as the texture they end in (x, z, height). The cloud is taken as the similar cloud (its extinction times 1 - g,
// scattering evenly, as the prototype's tracer goes on after its twelfth scattering).
//   bLgSig   a cell's extinction (1/m): the cloud's mean over it, its skin included; under 0 in open air: how many cells off the nearest cloud lies
//            (light-gap.wgsl)
//   bLgBeam  how much of the sun's light it takes out of the beam in the similar cloud (x), the beam at its middle (y)
//   bLgPhi   the light diffusing through it (fluence)
//   bLgSrc   its light as a source, the radiance it scatters toward any direction (rgb9e5)
//   bLgGat   seven a point: the light gathered there from all round, then into each of the six faces about it, from
//            the hemisphere each looks into (rgb9e5; 0: not gathered)
//   bLgSky   six faces' light from the open sky (w: how much of the face looks down); [6] the open sky's mean
//            radiance over the whole sphere (its upper half's sky); [7] the sea's light upward (radiance)

const LG_THR = 1e-3;        // the least extinction of a cell solved as cloud (1/m)
// the skin's detail a cell's extinction is taken at (a footprint of 16 m, cloudSDF's lod: the domes from 36 m on)
const LG_LOD = 0.3;
// how far in from the large shapes' surface the skin's surface lies at most (m: the domes drawn in by their mean),
// the medium's ramp to its full density and the field's error past it: deeper, a cell is all cloud
const LG_IN = 470.0;
const LG_GAP = 24;          // (as far as that is looked for)
const PI4 = 12.566371;

fn lgDims() -> vec3u { return vec3u(u.lgN.xyz); }
fn lgCount() -> u32 { let n = lgDims(); return n.x * n.y * n.z; }
fn idxOf(c: vec3u) -> u32 { let n = lgDims(); return c.x + n.x * (c.z + n.z * c.y); }
fn nodeOf(i: u32) -> vec3u { let n = lgDims(); return vec3u(i % n.x, i / (n.x * n.z), (i / n.x) % n.z); }
fn gridPoint(c: vec3u) -> vec3f { return u.lgO.xyz + vec3f(c) * u.lgO.w; }
// The cell a dispatch's invocation solves. The cells go by in groups of 64, a workgroup's side by side along x, the
// groups in strides of u.run.y (it shares no factor with their number) from the u.run.x-th on: any stretch of them is
// spread evenly over the level, open air and cloud tops alike, and takes its share of the whole's time.
fn cellOf(id: u32) -> u32 { return (u32(u.run.x) + id / 64u) * u32(u.run.y) % (lgCount() / 64u) * 64u + id % 64u; }
// whether p lies between the outer cells' centres
fn inGrid(p: vec3f) -> bool {
  let f = (p - u.lgO.xyz) / u.lgO.w;
  return all(f >= vec3f(0.0)) && all(f <= vec3f(lgDims() - vec3u(1u)));
}
// the grid's bottom (m): the sea's base lies under it, where no light comes back
fn lgBottom() -> f32 { return u.lgO.y - 0.5 * u.lgO.w; }
// the clipmap level a point is read from: the grid level's own (u.lgLv), or past its window the next
fn levelOf(xz: vec2f) -> i32 { return levelIn(xz, u.lgLv); }
// the large shapes' distance at p (m)
fn fieldDist(p: vec3f) -> f32 { return macroAt(p, levelOf(p.xz)); }
// the field distance past which no cloud lies within a cell's reach: the skin's furthest out at the grid's detail, and
// most of a cell's diagonal (open air is crossed in strides of half the distance past it, as the field's slope may be 2)
fn lgSkip() -> f32 { return shellOf(LG_LOD) + 1.75 * u.lgO.w; }
fn faceNormal(k: u32) -> vec3f {
  var n = vec3f(0.0);
  n[k / 2u] = select(-1.0, 1.0, (k & 1u) == 0u);
  return n;
}
fn fibDir(k: u32, n: u32) -> vec3f {
  let z = 1.0 - (f32(k) + 0.5) / f32(n) * 2.0;
  let r = sqrt(max(0.0, 1.0 - z * z));
  let ph = f32(k) * 2.39996323;
  return vec3f(r * cos(ph), z, r * sin(ph));
}
fn skyAt(d: vec3f) -> vec3f { return skyLookup(tSky, d, u.sunDir, u.camH); }

// three colour channels in a u32, sharing an exponent (9 bits each and 5: as rgb9e5ufloat)
fn packLight(c: vec3f) -> u32 {
  let v = clamp(c, vec3f(0.0), vec3f(65408.0));
  let m = max(v.x, max(v.y, v.z));
  var e = max(-16, i32(floor(log2(max(m, 1e-30))))) + 16;
  var s = exp2(f32(e - 24));
  if (floor(m / s + 0.5) >= 512.0) { e += 1; s *= 2.0; }
  let q = vec3u(min(floor(v / s + 0.5), vec3f(511.0)));
  return q.x | (q.y << 9u) | (q.z << 18u) | (u32(e) << 27u);
}
fn unpackLight(p: u32) -> vec3f {
  let s = exp2(f32(i32(p >> 27u)) - 24.0);
  return vec3f(f32(p & 511u), f32((p >> 9u) & 511u), f32((p >> 18u) & 511u)) * s;
}

// How far a ray along d may go from a point whose own cell (the nearest) holds sg and still meet none but open air (m; 0: not at all): cells that lie g off along
// the farthest axis can't be read, blended from the eight round a point (reach: 1.5) or as the nearest (1), before that
fn openWay(sg: f32, d: vec3f, reach: f32) -> f32 { return max(-sg - reach, 0.0) * u.lgO.w * 0.999 / max(abs(d.x), max(abs(d.y), abs(d.z))); }
// a cell's own extinction at p (the beam: what it loses in a cell is that cell's source)
fn sigNear(p: vec3f) -> f32 {
  let f = clamp((p - u.lgO.xyz) / u.lgO.w, vec3f(0.0), vec3f(lgDims() - vec3u(1u)));
  return bLgSig[idxOf(vec3u(round(f)))];
}
// trilinear over the cells: the extinction (w) and the source weighted by it (rgb: what the cells send a metre), so that
// at the cloud's edge its light is the cloud's, not blended with the open air's nothing
fn emitAt(p: vec3f) -> vec4f {
  let n = lgDims();
  let f = clamp((p - u.lgO.xyz) / u.lgO.w, vec3f(0.0), vec3f(n - vec3u(1u)));
  let i0 = min(vec3u(floor(f)), n - vec3u(2u));
  let w = f - vec3f(i0);
  var s = vec4f(0.0);
  for (var k = 0u; k < 8u; k++) {
    let o = vec3u(k & 1u, (k >> 1u) & 1u, k >> 2u);
    let wt = select(1.0 - w.x, w.x, o.x == 1u) * select(1.0 - w.y, w.y, o.y == 1u) * select(1.0 - w.z, w.z, o.z == 1u);
    let j = idxOf(i0 + o);
    let sg = bLgSig[j];
    if (sg > 0.0) { s += wt * vec4f(sg * unpackLight(bLgSrc[j]), sg); }
  }
  return s;
}
// the light diffuses in a cell with any of the cloud in it as in the cloud (its domes are dense: as a thin haze of
// their mean, their light left at once, the prototype's step 5e)
fn diffusion(sg: f32) -> f32 { return 1.0 / (3.0 * max(sg, LG_SIGMA) * (1.0 - LIGHT_G)); }
// the light into a face from open air at height y (none under the grid's bottom): the open sky's, the sea's below
fn faceJ(k: u32, y: f32) -> vec3f {
  if (y < lgBottom()) { return vec3f(0.0); }
  let s = bLgSky[k];
  return s.rgb + s.w * bLgSky[7].rgb;
}
// ... or, once gathered, what the air cell j beside it gathered from the hemisphere the face looks into
fn faceJAt(k: u32, j: u32, y: f32) -> vec3f {
  if (bLgGat[7u * j] == 0u) { return faceJ(k, y); }
  return unpackLight(bLgGat[7u * j + 1u + k]);
}
// the sun's light at height y (u.how2.x: 0 bakes the sky's light alone, ?dbg=7)
fn sunAt(y: f32) -> vec3f { return sunColorAt(y) * u.how2.x; }
