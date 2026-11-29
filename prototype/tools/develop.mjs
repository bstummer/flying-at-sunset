// A path-traced frame's sums (render.mjs paths: <name>.f32 with its <name>.json) developed to a picture again, without
// tracing anything: with another pixel filter, another light, or the light fitted to a reference picture of the same frame.
//   node prototype/tools/develop.mjs <name.f32> <out.png> [--filter 0.5] [--light '{"exposure":2}'] [--fit reference.png]
// --light: numbers of scene.mjs's LIGHT to replace, as JSON. --fit: the exposure, the display's gamma and knee and the three
// lights' colours nearest the reference (lib/develop.mjs: fitLight), printed so they can be put into scene.mjs.

import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from '../../tools/png.js';
import { develop, fitLight } from '../lib/develop.mjs';
import { LIGHT } from '../scene.mjs';

const [sumPath, outPath, ...args] = process.argv.slice(2);
if (!sumPath || !outPath) throw new Error('usage: node prototype/tools/develop.mjs <name.f32> <out.png> [--filter s] [--light json] [--fit reference.png]');
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : args[i + 1]; };
const frame = JSON.parse(readFileSync(sumPath.replace(/\.f32$/, '.json'), 'utf8'));
const raw = readFileSync(sumPath), sum = new Float32Array(raw.buffer, raw.byteOffset, frame.w * frame.h * 4);
let light = { ...LIGHT, ...JSON.parse(opt('light', '{}')), filter: +opt('filter', LIGHT.filter) };
if (opt('fit', '')) {
  const picture = decodePng(readFileSync(opt('fit', '')));
  if (picture.width !== frame.w || picture.height !== frame.h) throw new Error('the reference is not the frame\'s size');
  const fitted = fitLight(sum, frame, picture.data, light);
  light = fitted.light;
  const round = (v) => (Array.isArray(v) ? v.map(round) : +v.toFixed(3));
  console.log(`fitted: ${fitted.difference.toFixed(2)} levels from the reference (frames binned 3 x 3)\n${JSON.stringify(Object.fromEntries(Object.entries(light).map(([k, v]) => [k, round(v)])))}`);
}
writeFileSync(outPath, encodePng({ width: frame.w, height: frame.h, data: develop(sum, frame, light) }));
console.log('->', outPath);
