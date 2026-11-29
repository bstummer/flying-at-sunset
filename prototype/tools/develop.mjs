// A path-traced frame's sums (render.mjs paths: <name>.f32 with its <name>.json) developed to a picture again, without
// tracing anything: with another pixel filter, another light, or the light fitted to a reference picture of the same frame.
//   node prototype/tools/develop.mjs <name.f32> <out.png> [--filter 0.5] [--light '{"sun":[3,2.6,2]}'] [--fit reference.png [--groups 0,1,2,3,4,5,6,6]]
// --light: numbers of scene.mjs's LIGHT to replace, as JSON. --fit: the tone curve and the sun's and the bands' colours nearest
// the reference (lib/develop.mjs: fitLight), printed so they can be put into scene.mjs; --groups: which colour each band takes
// (by default each its own; scene.mjs's LIGHT was fitted with the two highest bands sharing one).
// A frame in the piece's light (render.mjs --light piece) is developed as the piece shows a still (lib/piece.mjs): --filter,
// and --exposure X in place of the meter's.

import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from '../../tools/png.js';
import { develop, fitLight } from '../lib/develop.mjs';
import { pieceLight, pieceRadiance, pieceDisplay } from '../lib/piece.mjs';
import { LIGHT } from '../scene.mjs';

const [sumPath, outPath, ...args] = process.argv.slice(2);
if (!sumPath || !outPath) throw new Error('usage: node prototype/tools/develop.mjs <name.f32> <out.png> [--filter s] [--light json] [--fit reference.png] [--exposure x]');
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : args[i + 1]; };
const frame = JSON.parse(readFileSync(sumPath.replace(/\.f32$/, '.json'), 'utf8'));
const raw = readFileSync(sumPath), sum = new Float32Array(raw.buffer, raw.byteOffset, frame.w * frame.h * frame.channels);
if (frame.light === 'piece') {
  const { skyAt } = await pieceLight();
  const shown = pieceDisplay(pieceRadiance(sum, frame, skyAt, +opt('filter', LIGHT.filter)), frame.w, frame.h, { exposure: opt('exposure', null) == null ? undefined : +opt('exposure') });
  writeFileSync(outPath, encodePng({ width: frame.w, height: frame.h, data: shown.pixels }));
  console.log(`exposure ${shown.exposure.toFixed(2)} -> ${outPath}`);
  process.exit(0);
}
let light = { ...LIGHT, ...JSON.parse(opt('light', '{}')), filter: +opt('filter', LIGHT.filter) };
if (opt('fit', '')) {
  const picture = decodePng(readFileSync(opt('fit', '')));
  if (picture.width !== frame.w || picture.height !== frame.h) throw new Error('the reference is not the frame\'s size');
  const fitted = fitLight(sum, frame, picture.data, light, opt('groups', '0,1,2,3,4,5,6,7').split(',').map(Number));
  light = fitted.light;
  const round = (v) => (Array.isArray(v) ? v.map(round) : +v.toFixed(4));
  console.log(`fitted: ${fitted.difference.toFixed(2)} levels from the reference (frames binned 3 x 3)\n${JSON.stringify(Object.fromEntries(Object.entries(light).map(([k, v]) => [k, round(v)])))}`);
}
writeFileSync(outPath, encodePng({ width: frame.w, height: frame.h, data: develop(sum, frame, light) }));
console.log('->', outPath);
