#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"

// The sky view (Hillaire 2020): the sky's light for the camera's height, by the view's zenith angle
// (finer near the horizon) and its azimuth from the sun. What a real evening has and his one layer of white aerosols lacks is laid
// over the sky as it is seen (u.seen; the sky that lights the clouds goes without: the horizon's glow lit their sides and the sea, and that more
// than the sky lit them from above), by the angle over the horizon (degrees). Opposite the sun a rose band low down (ROSE), less of it beside the sun: a tint, where
// the reddened light comes back from the haze. The haze's own gold around the sun (GOLD) and in a band along the whole horizon (BAND):
// light added; a tint over the blue went grey. Without them the sky between the blue above and the orange at the horizon was green
// (greener still when reckoned with the whole spectrum), and away from the sun it ended dim, where in photographs it is brightest.
const ROSE_AT = vec2f(4.0, 5.0);   // (where its middle is, how wide it is)
const ROSE_HUE = vec3f(1.35, 0.93, 0.96);
const ROSE_BESIDE = 0.2;           // (of what it is opposite the sun)
const GOLD = 0.055;
const GOLD_HUE = vec3f(1.0, 0.68, 0.33);
const BAND = 0.03;
const BAND_HUE = vec3f(1.0, 0.66, 0.36);
fn tint(hue: vec3f, k: f32) -> vec3f { return mix(vec3f(1.0), hue / luma(hue), k); }
fn msLookup(r: f32, muS: f32) -> vec3f {
  var uv = vec2f(muS * 0.5 + 0.5, (r - RG) / (RT - RG));
  uv = (uv * 31.0 + 0.5) / 32.0;
  return textureSampleLevel(tMS, sLin, uv, 0.0).rgb;
}
@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let uv = (pos.xy - 0.5) / (SKY_SIZE - 1.0);
  let r = RG + max(u.camH, 0.01);
  let vHorizon = sqrt(max(r * r - RG * RG, 0.0));
  let beta = acos(clamp(vHorizon / r, -1.0, 1.0));
  let zha = PI - beta;
  var vz: f32;
  if (uv.y < 0.5) {
    var c = 2.0 * uv.y; c = 1.0 - c; c *= c; c = 1.0 - c;
    vz = zha * c;
  } else {
    var c = uv.y * 2.0 - 1.0; c *= c;
    vz = zha + beta * c;
  }
  let cvz = cos(vz);
  let svz = sin(vz);
  let c = uv.x * uv.x;
  let lvc = -(c * 2.0 - 1.0);
  let slv = sqrt(max(0.0, 1.0 - lvc * lvc));
  let dir = vec3f(svz * lvc, cvz, svz * slv);
  let sunH = length(u.sunDir.xz);
  let sunDir = vec3f(sunH, u.sunDir.y, 0.0);
  let tG = distToGround(r, dir.y);
  var tMax = select(distToTop(r, dir.y), tG, tG > 0.0);
  tMax = min(tMax, 900.0);
  let cosT = dot(dir, sunDir);
  let pR = rayleighPhase(cosT);
  let pM = cornetteShanks(cosT, 0.8);
  let p0 = vec3f(0.0, r, 0.0);
  var T = vec3f(1.0);
  var L = vec3f(0.0);
  const N = 40;
  var tPrev = 0.0;
  for (var i = 0; i < N; i++) {
    let f = (f32(i) + 0.5) / f32(N);
    let t = tMax * f * f;
    let tn = tMax * pow((f32(i) + 1.0) / f32(N), 2.0);
    let dt = tn - tPrev;
    tPrev = tn;
    let p = p0 + dir * t;
    let rr = length(p);
    let up = p / rr;
    let muS = dot(up, sunDir);
    let m = mediumAt(rr - RG);
    let Ts = sunTransmittance(tTrans, rr, muS);
    let ms = msLookup(rr, muS);
    let S = m.scatR * (Ts * pR + ms) + m.scatM * (Ts * pM + ms);
    let st = exp(-m.ext * dt);
    L += T * (S - S * st) / max(m.ext, vec3f(1e-7));
    T *= st;
  }
  if (u.seen < 0.5) { return vec4f(L, 1.0); }
  let up = (zha - vz) * 180.0 / PI;
  L *= tint(ROSE_HUE, exp(-pow((up - ROSE_AT.x) / ROSE_AT.y, 2.0)) * mix(ROSE_BESIDE, 1.0, smoothstep(-0.35, 0.9, -lvc)));
  L += GOLD * GOLD_HUE * HG(cosT, 0.7) * exp(-pow(max(up, 0.0) / 25.0, 2.0));
  L += BAND * BAND_HUE * exp(-pow((up - 0.5) / 4.0, 2.0));
  return vec4f(L, 1.0);
}