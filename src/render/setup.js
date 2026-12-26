// Every pipeline (P), the static textures and buffers (T: the atmosphere's tables, the noise
// volumes, the high cloud, the ambient light, the probe, the exposure), and generateStatic(): the
// passes that fill the static textures once the pipelines are compiled (main.js). Other modules add
// their own to T (render/stream.js, render/targets.js, render/bird.js).

import { params } from '../core/params.js';
import { DETAIL_N, DOME_MIPS, DOME_N, HIGH_N } from '../constants.js';
import { buffer, CANVAS_FORMAT, compute, dispatch, flush, mipLevel, pass, pipeline, texture, RENDER, slices } from './gpu.js';
import { CS_AMBIENT, FS_MULTISCAT, FS_SKYVIEW, FS_TRANSMITTANCE, U_AMBIENT, U_SKYVIEW } from '../shaders/sky.js';
import { FS_DOME_ONE, CS_DETAIL, CS_DOME, CS_MIP3D, FS_HIGH_CLOUD, FS_MIP, U_NOISE3D, U_SIZE } from '../shaders/textures.js';
import { CS_SUNMAP, CS_SUNSCAN, CS_SUNTAIL, CS_TSV, FAR_OUT, FS_BAKE_OUT, FS_FAR, FS_MORPH, FS_MORPH_IN, FS_SEA_IN, FS_STOCK, FS_TOWER_IN, NOUT, U_BAKE_OUT, U_FAR, U_MORPH, U_SEA_IN, U_STOCK, U_TOWER_IN, U_SUNMAP, U_SUNSCAN, U_TSV, VS_MORPH } from '../shaders/volumes.js';
import { CS_FIND, CS_FIND_TILES, CS_TRACE_FACE, CS_TRACE_LIGHT, FS_TRACE, FS_TRACE_SUM, U_TRACE } from '../shaders/trace.js';
import { CS_LGBEAM, CS_LGDECK, CS_LGDENSITY, CS_LGGAP, CS_LGGATHER, CS_LGSKY, CS_LGSOLVE, CS_LGSOURCE, U_LIGHTSOLVE } from '../shaders/light.js';
import { CS_AIR, U_AIR } from '../shaders/air.js';
import { FS_TAAU, U_TAAU } from '../shaders/taau.js';
import { CS_PROBE, PROBE_FIELDS, U_PROBE } from '../shaders/probe.js';
import { FS_MIST, U_MIST, VS_MIST } from '../shaders/mist.js';
import { FS_BIRD, FS_BIRDOVER, U_BIRD, U_BIRDOVER, VS_BIRD } from '../shaders/bird.js';
import { CS_EXPOSURE, FS_DOWN, FS_FINAL, FS_RAYBLUR, FS_RAYMASK, FS_UP, U_DOWN, U_EXPOSURE, U_FINAL, U_RAYBLUR, U_RAYMASK, U_UP } from '../shaders/post.js';

const F16 = 'rgba16float';
const ADD = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
// over the scene, premultiplied; the scene's alpha (how much sky shows: the sun rays' mask) is kept
// by the mist and loses what the bird covers
const MIST_OVER = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
const BIRD_OVER = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one-minus-src-alpha' } };
// the bird: position and attributes (flex weight, side, panel shade), one buffer each
const BIRD_BUFFERS = [0, 1].map(k => ({ arrayStride: 12, attributes: [{ shaderLocation: k, offset: 0, format: 'float32x3' }] }));
const DBG = params.dbg ? 1 : 0, LIT = ['bLit', 'bLitW', 'bLitFirst', 'bLitLast', 'bLitN'];   // (what the trace's march writes: chunks/samples.wgsl)
export const P = {
  trans: pipeline('transmittance', { fs: FS_TRANSMITTANCE, targets: [F16] }),
  ms: pipeline('multiscatter', { fs: FS_MULTISCAT, targets: [F16] }),
  sky: pipeline('skyview', { fs: FS_SKYVIEW, uniforms: U_SKYVIEW, targets: [F16] }),
  amb: compute('ambient', { cs: CS_AMBIENT, uniforms: U_AMBIENT, writes: ['bAmb'] }),
  dome: compute('noise dome', { cs: CS_DOME, uniforms: U_SIZE }),
  domeOne: pipeline('dome one', { fs: FS_DOME_ONE, uniforms: U_SIZE, targets: ['r8unorm', 'r8unorm'] }),
  domeMip: compute('dome mips', { cs: CS_MIP3D, uniforms: U_SIZE }),
  detail: compute('noise detail', { cs: CS_DETAIL, uniforms: U_NOISE3D }),
  high: pipeline('high cloud', { fs: FS_HIGH_CLOUD, uniforms: U_SIZE, targets: ['rgb10a2unorm'] }),
  mip: pipeline('mip', { fs: FS_MIP, uniforms: U_SIZE, targets: ['rgb10a2unorm'] }),
  tsv: compute('tsv', { cs: CS_TSV, uniforms: U_TSV, writes: ['bTsv'] }),
  sunTail: compute('sun map tail', { cs: CS_SUNTAIL, uniforms: U_SUNMAP, writes: ['bSmTail'] }),
  sunSeg: compute('sun map stretches', { cs: CS_SUNMAP, uniforms: U_SUNMAP, writes: ['bSmSeg'] }),
  sunScan: compute('sun map scan', { cs: CS_SUNSCAN, uniforms: U_SUNSCAN, writes: ['bSunMap'] }),
  lgSky: compute('light sky', { cs: CS_LGSKY, uniforms: U_LIGHTSOLVE, writes: ['bLgSky'] }),
  lgDensity: compute('light density', { cs: CS_LGDENSITY, uniforms: U_LIGHTSOLVE, writes: ['bLgSig', 'bLgPhi', 'bLgGat'] }),
  lgGap: compute('light gap', { cs: CS_LGGAP, uniforms: U_LIGHTSOLVE, writes: ['bLgSig', 'bLgGat'] }),
  lgBeam: compute('light beam', { cs: CS_LGBEAM, uniforms: U_LIGHTSOLVE, writes: ['bLgBeam'] }),
  lgSolve: compute('light solve', { cs: CS_LGSOLVE, uniforms: U_LIGHTSOLVE, writes: ['bLgPhi'] }),
  lgDeck: compute('light deck', { cs: CS_LGDECK, uniforms: U_LIGHTSOLVE, writes: ['bLgSky'] }),
  lgSource: compute('light source', { cs: CS_LGSOURCE, uniforms: U_LIGHTSOLVE }),
  lgGather: compute('light gather', { cs: CS_LGGATHER, uniforms: U_LIGHTSOLVE, writes: ['bLgGat'] }),
  seaIn: pipeline('sea in', { fs: FS_SEA_IN, uniforms: U_SEA_IN, targets: Array(NOUT).fill('rg16float') }),
  towerIn: pipeline('tower in', { fs: FS_TOWER_IN, uniforms: U_TOWER_IN, targets: Array(NOUT).fill('rg16float') }),
  bakeOut: pipeline('bake out', { fs: FS_BAKE_OUT, uniforms: U_BAKE_OUT, targets: [...Array(NOUT).fill('r16float'), ...Array(NOUT).fill('r8unorm')] }),
  morphIn: pipeline('morph in', { fs: FS_MORPH_IN, uniforms: U_BAKE_OUT, targets: Array(NOUT).fill('r16float') }),
  morph: pipeline('morph', { vs: VS_MORPH, fs: FS_MORPH, uniforms: U_MORPH, targets: Array(NOUT).fill('r16float'), topology: 'triangle-strip' }),
  far: pipeline('far bake', { fs: FS_FAR, uniforms: U_FAR, targets: Array(FAR_OUT).fill('r16float') }),
  stockIn: pipeline('stock in', { fs: FS_STOCK, uniforms: U_STOCK, targets: Array(4).fill('r16float') }),
  air: compute('air', { cs: CS_AIR, uniforms: U_AIR }),
  findTiles: compute('find tiles', { cs: CS_FIND_TILES, uniforms: U_TRACE, writes: ['bTile'] }),
  find: compute('find', { cs: CS_FIND, uniforms: U_TRACE, writes: ['bHit'] }),
  // (the camera in the air, and where it may be in cloud: render/frame.js)
  trace: pipeline('trace', { fs: FS_TRACE, constants: { DBG, OWN: 0 }, uniforms: U_TRACE, targets: [F16, F16], writes: LIT }),
  traceOwn: pipeline('trace in cloud', { fs: FS_TRACE, constants: { DBG, OWN: 1 }, uniforms: U_TRACE, targets: [F16, F16], writes: LIT }),
  traceLight: compute('trace light', { cs: CS_TRACE_LIGHT, uniforms: U_TRACE, writes: ['bLitOut'] }),
  traceFace: compute('trace face', { cs: CS_TRACE_FACE, uniforms: U_TRACE, writes: ['bLitFace'] }),
  traceSum: pipeline('trace sum', { fs: FS_TRACE_SUM, constants: { DBG }, uniforms: U_TRACE, targets: [F16], blend: ADD }),
  taau: pipeline('taau', { fs: FS_TAAU, uniforms: U_TAAU, targets: [F16, F16, F16] }),
  probe: compute('probe', { cs: CS_PROBE, uniforms: U_PROBE, writes: ['bProbe'] }),
  bird: pipeline('bird', {
    vs: VS_BIRD, fs: FS_BIRD, uniforms: U_BIRD, targets: [F16], buffers: BIRD_BUFFERS, samples: 4,
    depth: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less-equal' },
  }),
  shadow: pipeline('shadow', {
    vs: VS_BIRD, uniforms: U_BIRD, buffers: BIRD_BUFFERS,
    depth: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less-equal', depthBias: 2, depthBiasSlopeScale: 1.5 },
  }),
  birdOver: pipeline('bird over', { fs: FS_BIRDOVER, uniforms: U_BIRDOVER, targets: [F16], blend: BIRD_OVER }),
  down: pipeline('down', { fs: FS_DOWN, uniforms: U_DOWN, targets: [F16] }),
  up: pipeline('up', { fs: FS_UP, uniforms: U_UP, targets: [F16], blend: ADD }),
  expo: compute('exposure', { cs: CS_EXPOSURE, uniforms: U_EXPOSURE, writes: ['bExpo'] }),
  raymask: pipeline('raymask', { fs: FS_RAYMASK, uniforms: U_RAYMASK, targets: [F16] }),
  rayblur: pipeline('rayblur', { fs: FS_RAYBLUR, uniforms: U_RAYBLUR, targets: [F16] }),
  final: pipeline('final', { fs: FS_FINAL, uniforms: U_FINAL, targets: [CANVAS_FORMAT] }),
  mist: pipeline('mist', { vs: VS_MIST, fs: FS_MIST, uniforms: U_MIST, targets: [F16], blend: MIST_OVER, topology: 'triangle-strip' }),
};

// --- static textures and buffers
export const T = {};
const VOLUME = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING;
T.trans = texture(256, 64, F16);
T.ms = texture(32, 32, F16);
T.sky = texture(192, 108, F16, { usage: RENDER | GPUTextureUsage.COPY_SRC });   // as it lights the clouds (the light's reference reads it: tools/light/sky.js)
T.skySeen = texture(192, 108, F16);   // ... and as it is seen, itself and in the haze
T.dome4 = texture(DOME_N, DOME_N, 'rgba8unorm', { depth: DOME_N, dim: '3d', mips: DOME_MIPS, usage: VOLUME });
T.dome = texture(DOME_N, DOME_N, 'r8unorm', { depth: DOME_N, dim: '3d', mips: DOME_MIPS });
T.detail = texture(DETAIL_N, DETAIL_N, 'rgba8unorm', { depth: DETAIL_N, dim: '3d', usage: VOLUME });
T.high = texture(HIGH_N, HIGH_N, 'rgb10a2unorm', { mips: Math.log2(HIGH_N) + 1 });   // seen at grazing angles far away: mipmaps
T.amb = buffer(3 * 16, GPUBufferUsage.UNIFORM);   // struct Ambient (chunks/ambient.wgsl)
T.probe = buffer(PROBE_FIELDS * 16);    // struct Probe (chunks/probe.wgsl)
T.expo = buffer(32, GPUBufferUsage.UNIFORM);   // struct Exposure (chunks/exposure.wgsl)

// one-off generation of all static GPU data (once the pipelines are compiled)
export function generateStatic() {
  // noise volumes
  const dm = Array.from({ length: DOME_MIPS }, (_, k) => mipLevel(T.dome4, k));
  dispatch(P.dome, { oDome: dm[0], size: DOME_N }, [DOME_N / 4, DOME_N / 4, DOME_N / 4]);
  for (let k = 1; k < DOME_MIPS; k++) { const n = DOME_N >> k; dispatch(P.domeMip, { oDome: dm[k], tSrc3: dm[k - 1], size: n }, [Math.ceil(n / 4), Math.ceil(n / 4), Math.ceil(n / 4)]); }
  for (let k = 0; k < DOME_MIPS; k++) { const n = DOME_N >> k, one = mipLevel(T.dome, k); for (let z = 0; z < n; z += 2) pass(P.domeOne, slices(one, z, 2), { tSrc3: dm[k], size: z }); }
  dispatch(P.detail, { oDetail: T.detail, size: DETAIL_N, cells: [4, 8, 16, 24] }, [DETAIL_N / 4, DETAIL_N / 4, DETAIL_N / 4]);
  // the high cloud and its mip levels
  const lv = Array.from({ length: Math.log2(HIGH_N) + 1 }, (_, k) => mipLevel(T.high, k));
  // (in strips, handed over one by one: 0.1 s in all on a laptop's own GPU, and near a second on a weak one, where a single draw so long may lose the device)
  const strip = HIGH_N / 8;
  for (let y = 0; y < HIGH_N; y += strip) { pass(P.high, [lv[0]], { size: HIGH_N }, { viewport: [0, y, HIGH_N, strip] }); flush(); }
  for (let k = 1; k < lv.length; k++) pass(P.mip, [lv[k]], { tSrc: lv[k - 1], size: lv[k].w });
  // atmosphere LUTs
  pass(P.trans, [T.trans], {});
  pass(P.ms, [T.ms], { tTrans: T.trans });
  flush();
}
