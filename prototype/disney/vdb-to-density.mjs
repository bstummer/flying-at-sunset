// An OpenVDB file's density grid as a dense volume of bytes for render.mjs --volume (255: density 1):
//   node prototype/disney/vdb-to-density.mjs <in.vdb> <out.u8>
// Our own reader, for what Disney's cloud files are: one grid of floats (Tree_float_5_4_3, file version 222 or later),
// its values under active masks, no zip or blosc. The file is data: nothing in it is run.
// The volume is x fastest, then y, then z (index (z * ny + y) * nx + x), over the file's bounding box; <out.u8>.json beside
// it says its dims, the box's min corner (in voxels) and a voxel's size. Half the cloud's resolution is 820 MB.

import { readFileSync, writeFileSync } from 'node:fs';

const [inPath, outPath] = process.argv.slice(2);
if (!inPath || !outPath) throw new Error('usage: node prototype/disney/vdb-to-density.mjs <in.vdb> <out.u8>');
const all = readFileSync(inPath);
const dv = new DataView(all.buffer, all.byteOffset, all.length);
let p = 0;      // where the read stands
const u8 = () => dv.getUint8(p++);
const i8 = () => dv.getInt8(p++);
const u32 = () => { const v = dv.getUint32(p, true); p += 4; return v; };
const i32 = () => { const v = dv.getInt32(p, true); p += 4; return v; };
const f32 = () => { const v = dv.getFloat32(p, true); p += 4; return v; };
const f64 = () => { const v = dv.getFloat64(p, true); p += 8; return v; };
const i64 = () => { const v = dv.getBigInt64(p, true); p += 8; return Number(v); };
const str = () => { const n = u32(); if (n > 4096) throw new Error(`a string of ${n} bytes at ${p}`); const s = all.toString('latin1', p, p + n); p += n; return s; };
const metadata = () => {
  const n = u32(), m = {};
  if (n > 1000) throw new Error(`${n} metadata entries`);
  for (let i = 0; i < n; i++) {
    const name = str(), type = str(), len = u32(), at = p;
    m[name] = type === 'string' ? all.toString('latin1', at, at + len) : type === 'vec3i' ? [dv.getInt32(at, true), dv.getInt32(at + 4, true), dv.getInt32(at + 8, true)]
      : type === 'float' ? dv.getFloat32(at, true) : type === 'bool' ? dv.getUint8(at) : type === 'int64' ? Number(dv.getBigInt64(at, true)) : type === 'int32' ? dv.getInt32(at, true) : null;
    p = at + len;
  }
  return m;
};

// ---- the file's head and the grid's
if (u32() !== 0x56444220 || u32() !== 0) throw new Error('not a VDB file');
const version = u32();
p += 8;                                         // the library's version
const hasOffsets = u8();
if (version < 222) throw new Error(`file version ${version} is not handled`);
p += 36;                                        // the file's id
metadata();
if (u32() !== 1) throw new Error('more than one grid');
const gridName = str(), gridType = str(), instanceOf = str(), gridAt = i64(), buffersAt = i64(), gridEnd = i64();
if (gridType !== 'Tree_float_5_4_3' || instanceOf || !hasOffsets) throw new Error(`a grid of type ${gridType} is not handled`);
p = gridAt;
const compression = u32();
if (compression & ~2) throw new Error('zip or blosc compression is not handled');
const grid = metadata();
if (grid.is_saved_as_half_float) throw new Error('half floats are not handled');
const transform = str();
let voxel;
if (transform === 'UniformScaleMap' || transform === 'ScaleMap') { voxel = f64(); p += 16 + 96; }
else if (transform === 'UniformScaleTranslateMap' || transform === 'ScaleTranslateMap') { p += 24; voxel = f64(); p += 16 + 96; }
else throw new Error(`a transform of type ${transform} is not handled`);
const lo = grid.file_bbox_min, hi = grid.file_bbox_max;
const nx = hi[0] - lo[0] + 1, ny = hi[1] - lo[1] + 1, nz = hi[2] - lo[2] + 1;
const vol = new Uint8Array(nx * ny * nz);
const byte = (v) => Math.round(Math.min(Math.max(v, 0), 1) * 255);
console.log(`${gridName}: ${nx} x ${ny} x ${nz} voxels of ${voxel}`);

// ---- a node's values as written: only the active ones, the rest one of two inactive values by a second mask
const popcount = (at, bytes) => { let n = 0; for (let i = 0; i < bytes; i++) { let b = all[at + i]; while (b) { n += b & 1; b >>= 1; } } return n; };
const bit = (at, i) => (all[at + (i >> 3)] >> (i & 7)) & 1;
function values(count, maskAt, maskBytes, background) {
  const how = i8();
  if (how < 0 || how > 6) throw new Error(`a node's values are written in a way not handled (${how}) at ${p}`);
  let in0 = how === 0 ? background : -background, in1 = background;
  if (how === 2 || how === 4 || how === 5) { in0 = f32(); if (how === 5) in1 = f32(); }
  let select = -1;
  if (how === 3 || how === 4 || how === 5) { select = p; p += maskBytes; }
  const at = p;
  p += (how !== 6 ? popcount(maskAt, maskBytes) : count) * 4;
  // the value at index i; the active ones must be asked for in order
  let k = 0;
  return (i) => (how === 6 ? dv.getFloat32(at + 4 * i, true) : bit(maskAt, i) ? dv.getFloat32(at + 4 * k++, true) : select >= 0 && bit(select, i) ? in1 : in0);
}
// a tile: n voxels a side of one value
function fill(x0, y0, z0, n, v) {
  for (let z = Math.max(z0, lo[2]); z < Math.min(z0 + n, hi[2] + 1); z++) for (let y = Math.max(y0, lo[1]); y < Math.min(y0 + n, hi[1] + 1); y++) {
    const row = ((z - lo[2]) * ny + (y - lo[1])) * nx - lo[0];
    for (let x = Math.max(x0, lo[0]); x < Math.min(x0 + n, hi[0] + 1); x++) vol[row + x] = byte(v);
  }
}

// ---- the tree: a root, two levels of nodes (32 and 16 children a side), leaves of 8 voxels a side
if (u32() !== 1) throw new Error('more than one buffer a leaf');
const background = f32(), rootTiles = u32(), rootChildren = u32();
for (let i = 0; i < rootTiles; i++) { const c = [i32(), i32(), i32()], v = f32(); u8(); if (v !== background) fill(c[0], c[1], c[2], 4096, v); }
const leaves = [];
function node(origin, log2, childLog2, child) {
  const n = 1 << (3 * log2), bytes = n >> 3, childMask = p, valueMask = p + bytes;
  p += 2 * bytes;
  const value = values(n, valueMask, bytes, background);
  const span = 1 << childLog2, mask = (1 << log2) - 1;
  const at = (i) => [origin[0] + (i >> (2 * log2)) * span, origin[1] + ((i >> log2) & mask) * span, origin[2] + (i & mask) * span];
  // where no child is, the node's own value there is a tile
  for (let i = 0; i < n; i++) { const v = value(i); if (!bit(childMask, i) && v !== background) fill(...at(i), span, v); }
  for (let i = 0; i < n; i++) if (bit(childMask, i)) child(at(i));
}
for (let i = 0; i < rootChildren; i++) node([i32(), i32(), i32()], 5, 7, (o1) => node(o1, 4, 3, (o2) => { leaves.push(o2); p += 64; }));
// the leaves' values, after the whole topology
p = buffersAt;
let most = 0;
for (const o of leaves) {
  const valueMask = p;
  p += 64;
  const value = values(512, valueMask, 64, background);
  for (let i = 0; i < 512; i++) {
    const v = value(i);
    if (v === background) continue;
    const x = o[0] + (i >> 6) - lo[0], y = o[1] + ((i >> 3) & 7) - lo[1], z = o[2] + (i & 7) - lo[2];
    if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue;
    vol[(z * ny + y) * nx + x] = byte(v);
    if (v > most) most = v;
  }
}
if (p !== gridEnd) throw new Error('the read did not end where the grid ends: the file is not as this reader takes it');
writeFileSync(outPath, vol);
writeFileSync(outPath + '.json', JSON.stringify({ dims: [nx, ny, nz], min: lo, voxel, max: most }));
console.log(`${outPath}: ${leaves.length} leaves, densities to ${most}`);
