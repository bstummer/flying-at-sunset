// The bakes' scratch volume (render/stream.js: tBake; shaders/volumes.js): the distance to the cloud and how lively it is
const NOUT = 4;   // (slices a pass)
fn ldB(c: vec3i) -> vec2f { return textureLoad(tBake, c, 0).rg; }
