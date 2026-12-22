// The bench against itself: after a change that should not change a picture (a refactor, a new option that is off), every
// renderer must give the bytes it gave before.
//   node prototype/check.mjs            says per item "same" or "DIFFERS" (about half a minute)
//   node prototype/check.mjs --write    records what the bench gives now, after a change that was meant to show
// Held in check.json: the generator's clouds for seeds 1 to 9 (the same on every machine: archive/plan-2026-12-22.md names clouds by their
// seed), and one small frame of each renderer over each medium (Disney's cloud only if data/volumes/sixteenth.u8 is there:
// README.md). The frames' bytes belong to the GPU and browser they were recorded on, which check.json names: elsewhere
// they may differ in a last digit, and are to be recorded there first.

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mass } from './cloud/mass.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const RECORD = join(HERE, 'check.json');
const VOLUME = join(HERE, 'data', 'volumes', 'sixteenth.u8');
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16);

// each frame: render.mjs's arguments after the label (out/check/<n>), and the file of its output that is held
const FRAMES = {
  'surface': { args: ['surface', '--seeds', '4', '--views', 'p2', '--size', '480x384', '--samples', '8'], file: 's4-p2.png' },
  'march, generated cloud': { args: ['march', '--seeds', '4', '--views', 'low', '--size', '444x240', '--samples', '4'], file: 's4-low.png' },
  'paths, generated cloud': { args: ['paths', '--seeds', '4', '--views', '0:2600:1.2', '--size', '444x240', '--samples', '16'], file: 's4-0_2600_1.2.f32' },
  'march, Disney\'s cloud': { args: ['march', '--volume', VOLUME, '--size', '333x180', '--samples', '4'], file: 'sixteenth-scene.png', needs: VOLUME },
  'paths, Disney\'s cloud': { args: ['paths', '--volume', VOLUME, '--size', '333x180', '--samples', '16'], file: 'sixteenth-scene.f32', needs: VOLUME },
};

const now = { clouds: {}, frames: {}, gpu: null };
for (let seed = 1; seed <= 9; seed++) now.clouds[seed] = hash(JSON.stringify(mass(seed).blobs));
for (const [n, [name, f]] of Object.entries(FRAMES).entries()) {
  if (f.needs && !existsSync(f.needs)) continue;
  const [renderer, ...rest] = f.args;
  const log = execFileSync(process.execPath, [join(HERE, 'render.mjs'), renderer, `check/${n}`, ...rest], { encoding: 'utf8' });
  now.gpu = /^gpu: (.*)$/m.exec(log)?.[1] ?? now.gpu;
  now.frames[name] = hash(readFileSync(join(HERE, 'out', 'check', String(n), f.file)));
}

if (process.argv.includes('--write')) {
  writeFileSync(RECORD, JSON.stringify(now, null, 1) + '\n');
  console.log(`recorded: ${Object.keys(now.clouds).length} clouds, ${Object.keys(now.frames).length} frames on ${now.gpu}`);
} else {
  const was = JSON.parse(readFileSync(RECORD, 'utf8'));
  let differs = 0;
  const say = (what, same) => { console.log(`${same ? 'same   ' : 'DIFFERS'}  ${what}`); if (!same) differs++; };
  say('the generator\'s clouds, seeds 1 to 9', Object.keys(was.clouds).every((s) => was.clouds[s] === now.clouds[s]));
  for (const name of Object.keys(FRAMES)) {
    if (!(name in now.frames)) console.log(`skipped  ${name} (no data/volumes/sixteenth.u8)`);
    else if (!(name in was.frames)) console.log(`new      ${name} (not recorded yet: --write)`);
    else say(name, was.frames[name] === now.frames[name]);
  }
  if (differs && was.gpu !== now.gpu) console.log(`(recorded on "${was.gpu}", this is "${now.gpu}": frames may differ for that alone)`);
  process.exitCode = differs ? 1 : 0;
}
