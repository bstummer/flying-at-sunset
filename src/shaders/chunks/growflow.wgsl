#include "grow.wgsl"

// The velocity (on the cells' faces: x on a cell's left, y on its floor, z on its near side) at a place, and where the air
// there was d cells of wind ago
fn vel(p: vec3f) -> vec3f { return vec3f(at3(tGrV, p + vec3f(0.5, 0.0, 0.0)).x, at3(tGrV, p + vec3f(0.0, 0.5, 0.0)).y, at3(tGrV, p + vec3f(0.0, 0.0, 0.5)).z); }
fn back(p: vec3f, d: f32) -> vec3f { let a = p - 0.5 * d * vel(p); var q = p - d * vel(a); q.y = clamp(q.y, 0.0, u.n.y); return q; }
