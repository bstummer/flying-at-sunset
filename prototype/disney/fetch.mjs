// Fetches files of Walt Disney Animation Studios' cloud data set out of its 3 GB archive by HTTP range requests, without
// the rest (https://disneyanimation.com/resources/clouds; CC BY-SA 3.0: used here only to measure against, nothing of it goes
// into the piece or the repo), into prototype/data/disney/ (git-ignored).
//   node prototype/disney/fetch.mjs                 the files the bench uses (550 MB: the half-resolution cloud is 490 of them)
//   node prototype/disney/fetch.mjs list            what the archive holds
//   node prototype/disney/fetch.mjs <entry> ...     those entries (names as `list` prints them)
// The files are data: nothing here runs them, and nothing else should (keep scripts out of that folder).

import { createWriteStream, mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInflateRaw, crc32 } from 'node:zlib';
import { once } from 'node:events';

const ARCHIVE = 'https://assets.disneyanimation.com/wdas_cloud.zip';
const USED = ['README.txt', 'wdas_cloud_mitsuba_scene.xml', 'wdas_cloud_mitsuba_scene.exr', 'wdas_cloud_hyperion_render.png', 'wdas_cloud_sixteenth.vdb', 'wdas_cloud_half.vdb'].map((f) => 'wdas_cloud/' + f);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'disney');
const CLIENT = { 'User-Agent': 'generic-client' };

const head = await fetch(ARCHIVE, { method: 'HEAD', headers: CLIENT });
const size = +head.headers.get('content-length');
if (!head.ok || !size) throw new Error(`the archive did not answer (${head.status})`);
async function range(from, to) {
  const r = await fetch(ARCHIVE, { headers: { ...CLIENT, Range: `bytes=${from}-${to - 1}` } });
  if (r.status !== 206) throw new Error(`the server gave no range (status ${r.status})`);
  return Buffer.from(await r.arrayBuffer());
}

// the archive's directory, from its end (a zip64 record where the plain one's numbers do not fit)
const tail = await range(Math.max(0, size - 66000), size), tail0 = size - tail.length;
const end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
if (end < 0) throw new Error('no zip directory found');
let dirSize = tail.readUInt32LE(end + 12), dirAt = tail.readUInt32LE(end + 16);
const locator = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x06, 0x07]));
if (locator >= 0) {
  const at = Number(tail.readBigUInt64LE(locator + 8)), rec = at >= tail0 ? tail.subarray(at - tail0, at - tail0 + 56) : await range(at, at + 56);
  dirSize = Number(rec.readBigUInt64LE(40)); dirAt = Number(rec.readBigUInt64LE(48));
}
const dir = await range(dirAt, dirAt + dirSize);
const entries = new Map();
for (let p = 0; p + 46 <= dir.length && dir.readUInt32LE(p) === 0x02014b50;) {
  const e = { method: dir.readUInt16LE(p + 10), crc: dir.readUInt32LE(p + 16), packed: dir.readUInt32LE(p + 20), size: dir.readUInt32LE(p + 24), at: dir.readUInt32LE(p + 42) };
  const nameLen = dir.readUInt16LE(p + 28), extraLen = dir.readUInt16LE(p + 30), commentLen = dir.readUInt16LE(p + 32);
  const name = dir.toString('utf8', p + 46, p + 46 + nameLen);
  // the zip64 extra field carries, in this order, whichever of the three did not fit in 32 bits
  for (let x = p + 46 + nameLen; x + 4 <= p + 46 + nameLen + extraLen;) {
    const id = dir.readUInt16LE(x), len = dir.readUInt16LE(x + 2);
    if (id === 1) { let q = x + 4; for (const k of ['size', 'packed', 'at']) if (e[k] === 0xffffffff) { e[k] = Number(dir.readBigUInt64LE(q)); q += 8; } }
    x += 4 + len;
  }
  entries.set(name, e);
  p += 46 + nameLen + extraLen + commentLen;
}

const wanted = process.argv.slice(2);
if (wanted[0] === 'list') {
  for (const [name, e] of entries) console.log(String(e.size).padStart(13), name);
} else {
  mkdirSync(OUT, { recursive: true });
  for (const name of wanted.length ? wanted : USED) {
    const e = entries.get(name);
    if (!e) throw new Error(`the archive has no "${name}" (see: list)`);
    if (e.method !== 0 && e.method !== 8) throw new Error(`${name}: compression method ${e.method} is not handled`);
    const local = await range(e.at, e.at + 30), from = e.at + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
    const file = createWriteStream(join(OUT, basename(name)));
    let crc = 0, written = 0;
    const sink = e.method === 8 ? createInflateRaw() : null;
    const write = async (chunk) => { crc = crc32(chunk, crc); written += chunk.length; if (!file.write(chunk)) await once(file, 'drain'); };
    const unpacked = sink ? (async () => { for await (const chunk of sink) await write(chunk); })() : null;
    for (let a = 0; a < e.packed; a += 16 << 20) {
      const part = await range(from + a, from + Math.min(a + (16 << 20), e.packed));
      if (sink) { if (!sink.write(part)) await once(sink, 'drain'); } else await write(part);
      if (e.packed > 32 << 20) process.stdout.write(`\r  ${name}: ${Math.round(100 * Math.min(a + (16 << 20), e.packed) / e.packed)}%`);
    }
    if (sink) { sink.end(); await unpacked; }
    file.end();
    await once(file, 'finish');
    if (e.packed > 32 << 20) process.stdout.write('\n');
    if (written !== e.size || crc !== e.crc) throw new Error(`${name}: what arrived is not what the archive lists (${written} of ${e.size} bytes, checksum ${crc === e.crc ? 'right' : 'wrong'})`);
    console.log(`${join(OUT, basename(name))}: ${written} bytes, checksum right`);
  }
}
