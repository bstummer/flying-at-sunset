#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/air.wgsl"

// Temporal upsampling of the clouds and the sky composite (shaders/taau.js)
// How near a ray must hit a pixel to count for it: its weight, exp(-HIT_K d²), d in pixels of the canvas. (Spread over a pixel of
// the trace, as when the frames were laid over each other as wholes, all of the picture was as soft as that pixel is wide: 4 at
// a trace of 0.23.)
const HIT_K = 1.0;
// the weight of the rays a pixel's history holds: at most this, where the camera's movement shifts nothing and where it does (more
// flickers less; past a pixel's shift a frame a history that long lies in the wrong place); and with nothing but the neighbourhood
const HELD_REST = 8.0;
const HELD_MOVE = 2.0;
const HELD_NEW = 0.12;
// (behind a veil; from how many pixels a frame that it and what lies behind move apart)
const HELD_VEIL = 1.0;
const VEIL_APART = 1.0;
fn sampleHist(uv: vec2f) -> vec4f {
  // Catmull-Rom with 9 taps (5 bilinear) for a sharp, stable history
  let p = uv * u.res;
  let tc = floor(p - 0.5) + 0.5;
  let f = p - tc;
  let w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  let w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  let w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  let w3 = f * f * (-0.5 + 0.5 * f);
  let w12 = w1 + w2;
  let tc0 = (tc - 1.0) / u.res;
  let tc3 = (tc + 2.0) / u.res;
  let tc12 = (tc + w2 / w12) / u.res;
  let c0 = textureSampleLevel(tHist, sLin, vec2f(tc12.x, tc0.y), 0.0);
  let c1 = textureSampleLevel(tHist, sLin, vec2f(tc0.x, tc12.y), 0.0);
  let c2 = textureSampleLevel(tHist, sLin, vec2f(tc12.x, tc12.y), 0.0);
  let c3 = textureSampleLevel(tHist, sLin, vec2f(tc3.x, tc12.y), 0.0);
  let c4 = textureSampleLevel(tHist, sLin, vec2f(tc12.x, tc3.y), 0.0);
  let r = c0 * (w12.x * w0.y) + c1 * (w0.x * w12.y) + c2 * (w12.x * w12.y) + c3 * (w3.x * w12.y) + c4 * (w12.x * w3.y);
  let wsum = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
  // (never past what lies around: its overshoot, added up frame after frame, drew a dark line round every cloud)
  return clamp(r / wsum, min(min(c0, c1), min(c2, min(c3, c4))), max(max(c0, c1), max(c2, max(c3, c4))));
}

// distance along dir to height H over the curved planet (parabolic approximation), -1 if none
fn distToHeight(h0: f32, dy: f32, H: f32) -> f32 {
  let c = h0 - H;
  let D = dy * dy - 4.0 * INV2R * c;
  if (D < 0.0) { return -1.0; }
  let q = -0.5 * (dy + select(-1.0, 1.0, dy >= 0.0) * sqrt(D));
  if (abs(q) < 1e-9) { return -1.0; }
  let r1 = q / INV2R;
  let r2 = c / q;
  let tn = min(r1, r2);
  let tf = max(r1, r2);
  return select(select(-1.0, tf, tf > 0.0), tn, tn > 0.0);
}
// The high cloud's tile (highcloud.wgsl) where dir meets a sheet of it, t off (at: how the sheet's tile lies, constants.js; off: the render origin in
// it). Seen this flat, a pixel is many times as long as wide on it: the sampler takes it as that, and its threads stay sharp across.
fn onSheet(at: vec2f, v: vec2f) -> vec2f { return vec2f(at.x * v.x - at.y * v.y, at.y * v.x + at.x * v.y); }
fn highCloud(dir: vec3f, t: f32, slope: f32, at: vec2f, off: vec2f) -> vec4f {
  let away = normalize(dir.xz + vec2f(1e-5, 0.0));
  let foot = t * 2.0 * u.tanHalf.y / u.res.y;
  return textureSampleGrad(tHigh, sAniso, onSheet(at, u.camPos.xz + dir.xz * t) + off, onSheet(at, vec2f(-away.y, away.x) * foot), onSheet(at, away * foot / max(slope, 0.01)));
}

// a film's saturation of the open sky's blue, from low over the horizon up and away from the sun: the lens's glare, warm, greys what is dark
// (the sky as it lights the clouds is left as it is)
const SKY_SAT = 1.4;
const SKY_BLUE = vec3f(0.85, 1.03, 1.0);   // (and a little from violet to blue)
const CIRRUS_TAU = 0.38;
const CREAM = vec3f(1.04, 1.0, 0.86);   // (the high cloud's light: grey before the blue without it)
fn skyColor(dir: vec3f, uv: vec2f) -> vec3f {
  let cosT = dot(dir, u.sunDir);
  let sky = skyLookup(tSky, dir, u.sunDir, u.camPos.y * 0.001);
  let sat = mix(1.0, SKY_SAT, smoothstep(0.02, 0.25, dir.y) * (1.0 - smoothstep(0.8, 0.98, cosT)));
  var c = skyThrough(uv, max(mix(vec3f(luma(sky)), sky, sat), 0.25 * sky) * mix(vec3f(1.0), SKY_BLUE, saturate((sat - 1.0) / (SKY_SAT - 1.0))));
  // the cirrus, where the weather up there has any: thin, the sky shows through it
  // (gone by the time the bird is up there with it: seen from near by it is one spot of its texture over all the sky, and from above it is below)
  let near = smoothstep(60.0, 900.0, CIRRUS_H - u.camPos.y);
  let t = distToHeight(u.camPos.y, dir.y, CIRRUS_H);
  if (t > 0.0 && near > 0.0) {
    let slope = abs(dir.y + 2.0 * t * INV2R);
    let some = smoothstep(0.3, 0.55, textureSampleLevel(tHigh, sMip, onSheet(HIGH_WEATHER, u.camPos.xz + dir.xz * t) + u.weatherOff, 0.0).b);
    let d = highCloud(dir, t, slope, CIRRUS_AT, u.cirrusOff).r;
    let tau = CIRRUS_TAU * d * d * some / max(slope, 0.6);
    let a = (1.0 - exp(-tau)) * exp(-t / 70000.0) * smoothstep(0.0, 0.14, slope) * near;
    c = mix(c, u.cirrusCol * CREAM * (0.42 + 4.0 * HG(cosT, 0.6)) + c * 0.7, a);
  }
  // sun disk with limb darkening
  let ang = acos(clamp(cosT, -1.0, 1.0));
  const SUN_R = 0.0052;
  if (ang < SUN_R * 1.6) {
    let x = saturate(ang / SUN_R);
    let mu = sqrt(max(0.0, 1.0 - x * x));
    let limb = 1.0 - 0.6 * (1.0 - mu) - 0.15 * (1.0 - mu) * (1.0 - mu);
    let edge = 1.0 - smoothstep(SUN_R * 0.92, SUN_R * 1.08, ang);
    c += u.sunDisk * limb * edge;
  }
  return c;
}

// The fibres above it, a sheet too, in the same air as the clouds (airT, chunks/atmo.wgsl) and sorted against them by depth: its
// premultiplied colour and alpha, tL off along dir
const FIBRES_TAU = 0.08;
fn fibres(dir: vec3f, uv: vec2f, tL: f32, behind: vec3f) -> vec4f {
  let slope = abs(dir.y + 2.0 * tL * INV2R);
  let d = highCloud(dir, tL, slope, FIBRES_AT, u.fibresOff).g;
  let tau = FIBRES_TAU * d * d / max(slope, 0.2);
  // fade where the sheet is seen edge-on (no razor lines at the horizon) and into the far haze
  let a = (1.0 - exp(-tau)) * exp(-tL / 75000.0) * smoothstep(0.0, 0.3, slope) * smoothstep(60.0, 450.0, abs(u.camPos.y - FIBRES_H));
  if (a < 1e-4) { return vec4f(0.0); }
  // thin and translucent: forward scattering makes it glow toward the sun, golden all over
  let c = u.fibresCol * CREAM * (0.38 + 3.2 * HG(dot(dir, u.sunDir), 0.7)) + behind * 0.75;
  // the air between: as the clouds that far off, it sinks into the horizon sky's colour (unhazed, a
  // layer 50–60 km off showed as a bright line across the hazed tower behind it)
  let th = airT(tL, u.camPos.y, dir.y, u.hazeK);
  let haze = skyLookup(tSky, normalize(vec3f(dir.x, max(dir.y, 0.004), dir.z)), u.sunDir, u.camPos.y * 0.001);
  return vec4f((c * th + airLight(uv, tL, 1.0 - luma(th), haze)) * a, a);
}

// (kept: the camera's own fog the history holds, the clouds' depth (km), the weight of the rays it holds)
struct Out { @location(0) hist: vec4f, @location(1) scene: vec4f, @location(2) kept: vec4f }
@fragment fn fs(@builtin(position) pos: vec4f) -> Out {
  let uv = pos.xy / u.res;
  let ndc = uv * 2.0 - 1.0;
  let dir = normalize(u.camFwd + ndc.x * u.tanHalf.x * u.camRight + ndc.y * u.tanHalf.y * u.camUp);

  // current low-res estimate (low-res sample i sits at (i + 0.5 + jitter))
  let lp = uv * u.lowRes - 0.5 - u.jitter;
  let lpr = floor(lp + 0.5);
  var cuv = (lp + 0.5) / u.lowTex;
  cuv = clamp(cuv, 0.5 / u.lowTex, (u.lowRes - 0.5) / u.lowTex);
  let cur = textureSampleLevel(tCur, sLin, cuv, 0.0);
  // neighbourhood statistics: 3x3 bilinear taps centred on this pixel's exact position, so the
  // clamp box varies smoothly between output pixels (no blocky grid from the low-res lattice)
  var m1 = vec4f(0.0);
  var m2 = vec4f(0.0);
  let lo2 = 0.5 / u.lowTex;
  let hi2 = (u.lowRes - 0.5) / u.lowTex;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let s = textureSampleLevel(tCur, sLin, clamp(cuv + vec2f(f32(x), f32(y)) / u.lowTex, lo2, hi2), 0.0);
      m1 += s;
      m2 += s * s;
    }
  }
  m1 /= 9.0;
  m2 /= 9.0;
  let sd = sqrt(max(m2 - m1 * m1, vec4f(0.0)));
  // (the clouds' depth, km, to reproject the history by; and how much light gets through the camera's
  // own cloud, here and its range around: whatever the depth, that fog lies in front of the fibres)
  let ip = clamp(vec2i(lpr), vec2i(0), vec2i(u.lowRes) - 1);
  let cdep = textureLoad(tCurDepth, ip, 0);
  // (the one ray nearest this pixel, and how far off it went by)
  let near = textureLoad(tCur, ip, 0);
  let off = (lp - lpr) * u.res / u.lowRes;
  var dkm = cdep.x;
  var front = cdep.z;
  var behind = cdep.w;
  var fogLo = cdep.y;
  var fogHi = cdep.y;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let d = textureLoad(tCurDepth, clamp(ip + vec2i(x, y), vec2i(0), vec2i(u.lowRes) - 1), 0);
      dkm = min(dkm, d.x);
      front = min(front, d.z);
      behind = max(behind, d.w);
      fogLo = min(fogLo, d.y);
      fogHi = max(fogHi, d.y);
    }
  }
  var prel = dir * dkm * 1000.0 + u.camDelta;
  if (dkm > 5000.0) { prel = dir * 1.0e7; }
  let pc = u.prevVP * vec4f(prel, 1.0);
  let puv = pc.xy / pc.w * 0.5 + 0.5;
  var valid = select(0.0, 1.0, pc.w > 1e-6 && u.histFrames > 0.5);
  valid *= step(0.0, puv.x) * step(puv.x, 1.0) * step(0.0, puv.y) * step(puv.y, 1.0);
  // (what a nearer cloud, moving on, has just uncovered has no history: there it is the cloud's, and trailed behind every edge)
  let was = textureLoad(tHistKept, clamp(vec2i(puv * u.res), vec2i(0), vec2i(u.res) - 1), 0).rgb;
  valid *= step(0.75 * min(length(prel) * 0.001, 9000.0), was.y);
  // (without history, there and where a turn brings in the frame's edge: the neighbourhood's mean, softer than
  // one jittered sample for the frames until rays have hit the pixel; the first frame its own)
  var res = select(cur, mix(m1, cur, 0.5), u.histFrames > 0.5);
  var fog = cdep.y;
  var held = HELD_NEW;
  if (valid > 0.5) {
    let hist = sampleHist(puv);
    // how far the history lies from where it would at infinity, in pixels: the parallax of the
    // camera's own movement, which one depth a pixel can place wrongly (ghosts at
    // the edges between near and far). A turn, a bank, the camera's shake move the image by a
    // rotation alone, which reprojects exactly: judged by all the motion, every turn tightened the
    // clamp and the blend followed each frame's jittered rims (grain at the clouds' edges in flight)
    let pci = u.prevVP * vec4f(dir * 1.0e7, 1.0);
    let motion = length((puv - (pci.xy / pci.w * 0.5 + 0.5)) * u.res);
    // how far a veil in front, and what is seen through it, move apart in a frame, by what a point 1 km off moves: the history
    // goes with one of them, and what the other adds to it is each pixel's of another moment (dots all along near clouds' thin
    // edges); as in the camera's own fog, which clears and thickens as it flies. There the present counts more: soft, as mist is
    let pc1 = u.prevVP * vec4f(dir * 1000.0 + u.camDelta, 1.0);
    let apart = length((pc1.xy / pc1.w - pci.xy / pci.w) * 0.5 * u.res) * (1.0 / max(front, 0.02) - 1.0 / max(behind, 0.02));
    let veil = max(saturate(6.0 * (1.0 - fogLo)), saturate(apart / VEIL_APART));
    // the clamp box: tight in motion (no ghosts), wider where the image holds still, so the history
    // settles over the jitter sequence instead of following each frame's crisp rims (thinner than a
    // pixel of the trace, they are missing from many of its frames)
    let gam = mix(5.0, 1.25, max(veil, saturate(motion * 0.5)));
    var lo = m1 - gam * sd;
    var hi = m1 + gam * sd;
    lo = min(lo, min(cur, near));
    hi = max(hi, max(cur, near));
    let hc = clamp(hist, lo, hi);
    held = clamp(was.z, HELD_NEW, mix(HELD_MOVE + (HELD_REST - HELD_MOVE) * exp(-2.5 * motion), HELD_VEIL, veil));
    // this frame's neighbourhood blended in: where the image moves fast; and until rays have hit the pixel, over the history's
    // first 8 frames as their plain mean
    let young = exp(-6.0 * (held - HELD_NEW));
    let alpha = max(max(0.3 * saturate((motion - 1.0) / 12.0), 0.15 * veil), young * select(0.15, 1.0 / (u.histFrames + 1.0), u.histFrames < 8.0));
    // the camera's own fog the history holds, against the range of it around now: past it by more
    // than a drift through thin fog, the history is stale, and gives way to the neighbourhood's mean
    // (a jittered sample there was grain while the fog cleared). Out of a cloud's edge, the fog it
    // held lingered on the far clouds' outlines, where the clamp box spans cloud and sky: a pale rim
    // for a second, as nothing moves there to quicken the blend. At the shreds' edges the range
    // spans them.
    let hFog = textureSampleLevel(tHistKept, sLin, puv, 0.0).r;
    let stale = saturate(8.0 * (max(max(fogLo - hFog, hFog - fogHi), 0.0) - 0.06));
    // and the ray that hit it, by its weight against that of all before
    // (where the history isn't to be trusted, or hardly begun, a ray counts for all its neighbourhood, for less: for its pixel
    // alone it stood out of the blur around it as a dot)
    let sure = (1.0 - veil) * smoothstep(0.1, 1.0, held);
    let hit = mix(0.4, 1.0, sure) * exp(-mix(0.2, HIT_K, sure) * dot(off, off));
    res = mix(mix(mix(hc, m1, stale), cur, alpha), near, hit / (held + hit));
    held += hit;
    fog = mix(mix(hFog, cdep.y, stale), cdep.y, max(alpha, 0.05));
  }
  // the fibres: behind the clouds they join the sky, in front of them they veil the clouds
  let cd = select(select(dkm * 1000.0, 1.0e9, dkm > 5000.0), 0.0, cdep.y < 0.999);
  let tF = distToHeight(u.camPos.y, dir.y, FIBRES_H);
  // (solid cloud with none in front of it: nothing of the sky shows; most of the frame, half the pass)
  if (res.a < 0.00001 && (tF <= 0.0 || tF >= cd)) { return Out(res, res, vec4f(fog, cdep.x, held, 0.0)); }
  var back = skyColor(dir, uv);
  var frontL = vec3f(0.0);
  var frontT = 1.0;
  // (where the sheet meets a cloud it passes from in front of it to behind it over a tenth of the
  // distance, not at once: the clouds' depth is one a low-resolution pixel, and cut there the
  // meeting stair-stepped into a line across a far tower)
  if (tF > 0.0) {
    let l = fibres(dir, uv, tF, back);
    let f = saturate((cd - tF) / max(0.1 * cd, 50.0));
    frontL = l.rgb * f; frontT = 1.0 - l.a * f; back = back * (1.0 - l.a * (1.0 - f)) + l.rgb * (1.0 - f);
  }
  // (the scene's alpha: how much sky shows past the clouds, the sun rays' mask)
  return Out(res, vec4f(frontL + frontT * (back * res.a + res.rgb), res.a), vec4f(fog, cdep.x, held, 0.0));
}