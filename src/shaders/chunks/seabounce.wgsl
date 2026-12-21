// The light the sea of clouds below sends up (the trace past the light grid's window, the probe): SEA_LIT, how much of an
// open sea is lit (past the lit map: chunks/sealit.wgsl)
const SEA_LIT = 0.75;
// ... lit share of it in the sun: the sky's as the deck reflects it (0.8 of it: tools/light/reference.js), and the sun's
// where it is in the sun (sunlit: render/frame.js, albedo · sin of the sun's height / π)
fn seaBounce(lit: f32, sunlit: vec3f, sky: vec3f) -> vec3f { return sky * 0.8 + sunlit * lit; }
