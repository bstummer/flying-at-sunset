#include "chunks/common.wgsl"
#include "chunks/lightsolve.wgsl"

// The light grid's beam (shaders/light.js): how much of the sun's light a cell takes out of the beam, in the similar
// cloud (bLgBeam.x: its extinction times that is the solve's source), and the beam at its middle (y: the source's and the
// forward light's). As the prototype's solve takes it (held there to the path-traced grid): the beam half a cell toward
// the sun, marched toward the sun through the cells, each dimmed by its own extinction (so that what the beam loses in a
// cell is that cell's source: blended from the cells round, most of it was lost in open air), past the grid through the
// large shapes. Or, where it lets in more, the beam into the cell's top face, by how squarely the sun crosses it, as much
// kept as the extinction takes along the cell's mean chord: from half a cell toward the sun the low sun crossed the sea's
// top layer of cells, its billows there a haze, for half a kilometre, and lost the light that comes in through the top of
// the layer (the sun's light on the shaded sea at `tower` 0.44 of the tracer's at the median, with the top face's 0.56;
// all three faces' overshot the prototype's path-traced grid, its sunlit cloud 1.33 to 1.45 of it at the median against
// 1.11); of the coarser levels' cells less of it (u.how2.z: at 256 m, all of it, the shaded sea's red was 1.55 of the near
// level's; half, 0.95). A cell of open air near a cloud holds the beam at its middle (the trace reads it blended between
// cells); farther off none is read.
fn beamFrom(p0: vec3f) -> f32 {
  let s = u.sunDir;
  let h = u.lgO.w;
  let k1 = 1.0 - LIGHT_G;
  let skip = lgSkip();
  var p = p0;
  var tau = 0.0;
  for (var k = 0; k < 4000; k++) {
    if (!inGrid(p) || tau > 16.0) { break; }
    var st = 0.25 * h;
    let d = fieldDist(p);
    if (d > skip) { st = 0.5 * (d - skip) + 0.25 * h; }
    else { tau += sigNear(p) * k1 * st; }
    p += s * st;
  }
  // (past the grid: the large shapes of the level that holds the point, by how surely each step is inside)
  for (var k = 0; k < 300; k++) {
    if (tau > 16.0 || p.y > CLOUD_TOP) { break; }
    let d = fieldDist(p);
    let st = clamp(abs(d) * 0.8, 64.0, 2000.0);
    tau += LG_SIGMA * k1 * saturate(0.5 - d / st) * st;
    p += s * st;
  }
  return exp(-tau);
}
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = cellOf(id.x);
  if (i == 0xffffffffu) { return; }
  let sg = bLgSig[i];
  let s = u.sunDir;
  let h = u.lgO.w;
  let c = gridPoint(nodeOf(i));
  if (sg < LG_THR) { bLgBeam[i] = vec2f(0.0, select(1.0, beamFrom(c), abs(fieldDist(c)) < lgSkip() + 1.75 * h)); return; }
  let sp = sg * (1.0 - LIGHT_G);
  // the beam half a cell toward the sun, as the prototype's solve takes it (held there to the path-traced grid), and into
  // the top face (a hair over it), by how squarely the sun crosses it, as much kept as the extinction takes along the
  // cell's mean chord
  let b = beamFrom(c + s * (0.5 * h));
  let top = u.how2.z * abs(s.y) * beamFrom(c + vec3f(0.0, sign(s.y) * (0.5 * h + 0.01), 0.0)) * (1.0 - exp(-sp * h / dot(abs(s), vec3f(1.0))));
  bLgBeam[i] = vec2f(max(b * (1.0 - exp(-sp * h)), top) / (sp * h), b * exp(-0.5 * sp * h));
}
