// The trace without the light grid (shaders/trace.wgsl; the grid's: chunks/lightgrid.wgsl): none anywhere
const LG_ON = false;
const LG_LUMPS = vec2f(0.0);
struct GridLight { L: vec3f, own: f32, cells: f32, w: f32 }
fn lightGridAt(p: vec3f) -> GridLight { return GridLight(vec3f(0.0), 0.0, 0.0, 0.0); }
fn deepT(T: f32) -> f32 { return T; }
fn deepLight(lg: GridLight, sc: vec3f, tau: f32, c: f32) -> vec3f { return vec3f(0.0); }
fn firstLight(sc: vec3f, tau: f32, c: f32) -> vec3f { return vec3f(0.0); }
