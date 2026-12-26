// The shaders' files (src/shaders/, tools/wgsl.js): includes, entry points, the constants JS and
// WGSL share, the bake's NOUT

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveWgsl, stripComments, wgslFiles } from '../tools/wgsl.js';
import { FOR_SHADERS } from '../src/constants.js';

const SHADERS = join(import.meta.dirname, '..', 'src', 'shaders');
// (the shader modules import .wgsl files, which only Vite resolves: read, not imported)
const [NOUT, FAR_OUT] = ['NOUT', 'FAR_OUT'].map((k) => Number(new RegExp(`export const ${k} = (\\d+);`).exec(readFileSync(join(SHADERS, 'volumes.js'), 'utf8'))[1]));
// the .wgsl files the shader modules export, by name: { FS_TRACE: 'trace.wgsl', ... }
const ENTRIES = Object.fromEntries(readdirSync(SHADERS).filter((f) => f.endsWith('.js')).flatMap((f) =>
  [...readFileSync(join(SHADERS, f), 'utf8').matchAll(/export \{ default as (\w+) \} from '\.\/([\w-]+\.wgsl)';/g)].map((m) => [m[1], m[2]])));

test('includes: each file once, in the order first reached, its includes before it; CRLF read as LF', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'flying-wgsl-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'a.wgsl'), '// a\r\n');
  writeFileSync(join(dir, 'b.wgsl'), '#include "a.wgsl"\n// b\n');
  writeFileSync(join(dir, 'main.wgsl'), '#include "b.wgsl"\r\n#include "a.wgsl"\n// main\n');
  assert.equal(resolveWgsl(join(dir, 'main.wgsl')), '// a\n// b\n// main\n');
  assert.deepEqual(wgslFiles(join(dir, 'main.wgsl')).map((f) => f.slice(dir.length + 1)), ['a.wgsl', 'b.wgsl', 'main.wgsl']);
});

test('the build drops the comments and the indents, and keeps every line', () => {
  assert.equal(stripComments('fn f() -> f32 { // why\n  // a note\n  return 1.0; }\n'), 'fn f() -> f32 {\n\nreturn 1.0; }\n');
  for (const file of Object.values(ENTRIES)) {
    const code = resolveWgsl(join(SHADERS, file)), bare = stripComments(code);
    assert.equal(bare.split('\n').length, code.split('\n').length, `${file}: its lines`);
    assert.doesNotMatch(bare, /\/\//, `${file}: a comment left`);
    assert.ok(bare.length < 0.9 * code.length, `${file}: hardly shorter`);
  }
});

test('every shader the modules export is a .wgsl file whose includes resolve', () => {
  assert.ok(Object.keys(ENTRIES).length >= 20, `found ${Object.keys(ENTRIES).length} shaders`);
  for (const [name, file] of Object.entries(ENTRIES)) {
    const code = resolveWgsl(join(SHADERS, file));
    assert.doesNotMatch(code, /#include/, `${name}: an #include below the top of a file is left as it is`);
    assert.match(code, /@(vertex|fragment|compute @workgroup_size\([^)]*\)) fn (vs|fs|cs)\(/, `${name}: no entry point vs, fs or cs`);
  }
});

test('the constants JS and WGSL share are declared once, by the pipeline (render/gpu.js), from constants.js', () => {
  for (const [name, file] of Object.entries(ENTRIES)) {
    for (const k of Object.keys(FOR_SHADERS)) assert.doesNotMatch(resolveWgsl(join(SHADERS, file)), new RegExp(`const ${k}\\b`), `${name} declares ${k}`);
  }
  for (const [k, v] of Object.entries(FOR_SHADERS)) assert.ok([v].flat().every(Number.isFinite) && [1, 2, 3, 9].includes([v].flat().length), `${k}: a number, a 2- or 3-vector or a 3x3`);
});

test('a bake writes as many slices a pass as render/stream.js and render/far.js hand it', () => {
  // (into the scratch: a vec2f a slice; into the near levels the distances, then how lively; into the far ones the distances)
  for (const [name, n, type] of [['FS_SEA_IN', NOUT, 'vec2f'], ['FS_TOWER_IN', NOUT, 'vec2f'], ['FS_BAKE_OUT', 2 * NOUT, 'f32'], ['FS_MORPH_IN', NOUT, 'f32'], ['FS_MORPH', NOUT, 'f32'], ['FS_FAR', FAR_OUT, 'f32']]) {
    const outputs = [...resolveWgsl(join(SHADERS, ENTRIES[name])).split('@fragment')[0].matchAll(new RegExp(`@location\\((\\d+)\\) [ol]\\d+: ${type}\\b`, 'g'))].map((m) => Number(m[1]));
    assert.deepEqual(outputs, Array.from({ length: n }, (_, k) => k), `${name}: its outputs`);
  }
});
