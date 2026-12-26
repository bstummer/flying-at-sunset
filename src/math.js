// The small math kit: scalars, 3-vectors (arrays), random streams (mulberry32), Halton numbers, an
// implicit spring, float16 bits, 3×3 turns (row-major) and 4×4 matrices (column-major, GL's conventions)

export const PI = Math.PI, DEG = PI / 180;
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sat = x => clamp(x, 0, 1);
export const smoothstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const fmod = (a, n) => a - n * Math.floor(a / n);
// where x, z (m) lies in a tile that lies so on the ground ([a, b]: its length and turn, constants.js), in tiles, 0 to 1
export const tileAt = ([a, b], x, z) => [fmod(a * x - b * z, 1), fmod(b * x + a * z, 1)];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
// critically damped spring, implicit (stable for any dt)
export function spring(x, v, target, omega, dt) {
  const f = 1 + 2 * dt * omega, oo = omega * omega, hoo = dt * oo, hhoo = dt * hoo, inv = 1 / (f + hhoo);
  return [(f * x + dt * v + hhoo * target) * inv, (v + hoo * (target - x)) * inv];
}
// float32 -> float16 bits, rounded to nearest even (half-float textures take their data as bits:
// a sea tile's map, render/seatiles.js)
const f32b = new Float32Array(1), u32b = new Uint32Array(f32b.buffer);
function half(x) {
  f32b[0] = x;
  const i = u32b[0], sign = (i >>> 16) & 0x8000;
  let a = i & 0x7FFFFFFF;
  if (a > 0x7F800000) return 0x7FFF;                         // NaN
  if (a > 0x47FFEFFF) return sign | 0x7C00;                  // too large: infinity
  if (a < 0x38800000) {                                       // denormal
    const e = 113 - (a >>> 23);
    a = e < 24 ? ((a & 0x007FFFFF) | 0x00800000) >>> e : 0;
    return sign | ((a + 0x0FFF + ((a >>> 13) & 1)) >>> 13);
  }
  return sign | ((a + 0xC8000000 + 0x0FFF + ((a >>> 13) & 1)) >>> 13);
}
export function toHalf(src, dst = new Uint16Array(src.length)) {
  for (let k = 0; k < src.length; k++) dst[k] = half(src[k]);
  return dst;
}
// a turn by `an` radians about the unit axis `ax` (Rodrigues), as a row-major 3x3, and a 3x3 times a vector
export function rotation(ax, an) {
  const [x, y, z] = ax, c = Math.cos(an), s = Math.sin(an), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
export const mat3Apply = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
// column-major 4x4 matrices
export function mat4Mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
export function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
export function ortho(l, r, b, t, n, f) {
  return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
}
// view matrix from an orthonormal camera basis (right, up, forward) and eye position
export function viewFromBasis(R, U, F, eye) {
  const B = scl(F, -1);
  return new Float32Array([R[0], U[0], B[0], 0, R[1], U[1], B[1], 0, R[2], U[2], B[2], 0,
    -dot(R, eye), -dot(U, eye), -dot(B, eye), 1]);
}
