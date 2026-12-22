// The scene the volume renderers draw in, and the light's numbers: Disney's example scene for its cloud (the camera, the sun,
// the medium: wdas_cloud_mitsuba_scene.xml), the sky of Disney's picture, the lights' colours that bring the path tracer's
// frame of that scene to Disney's own picture, and the cheap light's numbers as they were last left.
// The generated cloud is drawn under the same sun and sky, so it stands beside the Disney cloud like with like.

// Disney's scene, in its own units (the cloud is about 500 across)
export const DISNEY = {
  camera: { cam: [648.064, -82.473, -63.856], look: [6.021, 100.043, -43.679], up: [0.273, 0.962, -0.009], fovx: 54.43 },
  sun: [0.5826, 0.766, 0.2717],                  // toward it: 50 degrees up
  sunCol: [2.6, 2.5, 2.3],
  skyCol: [0.03, 0.07, 0.23],
  // the medium (where it lies is its grid's own transform: render.mjs)
  extinction: 4, g: 0.877,
};

// The sky behind the cloud in Disney's picture (wdas_cloud_hyperion_render.png), in linear light by a ray's elevation:
// [degrees, r, g, b], straight between the stops, the ends held (the picture spans 0.3 to 31.4 degrees). A function of
// the elevation alone: across the frame at one elevation it is the same within 1% (5% in red at the horizon), and these
// stops give the picture's sky within 0.4 levels where it is seen. Fitted to the picture's sky with the cloud masked out.
export const SKY = {
  stops: [[0.25, 0.0754, 0.1266, 0.3606], [1, 0.0713, 0.1302, 0.3742], [2, 0.0606, 0.1281, 0.3876], [3, 0.0498, 0.1209, 0.392], [4.5, 0.0356, 0.1072, 0.3872],
    [6, 0.0262, 0.094, 0.3689], [8, 0.0171, 0.0789, 0.34], [10.5, 0.0094, 0.0646, 0.3068], [13.5, 0.0041, 0.0523, 0.2709], [17, 0.0015, 0.0427, 0.2346],
    [21, 0.0003, 0.0351, 0.2019], [26, 0, 0.0287, 0.1708], [31.5, 0, 0.0241, 0.146]],
};
// The cheap light's backdrop (page/march.js): the same sky as six stops down the picture's left edge, sRGB levels and how far
// down the frame (0 top .. 1 bottom)
export const SKY_STOPS = [[0, 47, 113, 0.005], [3, 53, 126, 0.28], [18, 67, 145, 0.555], [33, 77, 155, 0.69], [52, 91, 167, 0.83], [79, 101, 163, 0.995]];

// How the path tracer's numbers become a picture (lib/develop.mjs): the tone curve's power, where its shoulder begins and
// what it levels off toward;
// in linear light the sun's colour and the light from each band of elevation (paths.wgsl's BANDS: down 90 to 20 degrees, 20
// to 5, 5 to 0, up 0 to 5, 5 to 15, 15 to 30, 30 to 55, 55 to 90); and a Gaussian pixel filter (pixels). Fitted to Disney's
// picture on the 4096-sample frame of its scene (tools/develop.mjs --fit, --groups 0,0,1,2,3,4,4,4: eight free colours fit
// no better than five): a warm sun, blue light near the horizon with red only low down as in the picture's own sky, dark blue
// from high up, a darker blue from below, brightest near the horizon. The picture was not lit as its scene file lights it.
// The frame then differs from the picture by 1.0 level on average, 2.1 over the cloud; its levels, the darkest to the
// brightest thousandth, are the picture's within one.
export const LIGHT = {
  gamma: 1.044, knee: 0.4016, white: 1.1673, sun: [4.1185, 3.7555, 3.1219],
  bands: [[0.0456, 0.0876, 0.165], [0.0456, 0.0876, 0.165], [0.1936, 0.3605, 0.6191], [0, 0.1317, 0.2544], [0.0055, 0.1395, 0.367], [0, 0.0091, 0.108], [0, 0.0091, 0.108], [0, 0.0091, 0.108]],
  filter: 0.47,
};

// The path tracer's limits: the most scatterings a path (one that has not left the cloud by then is dropped), and after how
// many it goes on in the similar isotropic cloud (page/shaders/chunks/paths.wgsl). Exact (similarAfter past bounces), the
// frame of Disney's cloud under the Mitsuba scene's lights is Mitsuba's render within 1%; after 12, 7.5% darker almost evenly
// (within 2% over the frame; the lights' colours, fitted, take it up), three times as fast and 1.75 times less grainy.
export const PATHS = { bounces: 100000, similarAfter: 12 };

// The cheap light's numbers (page/shaders/chunks/march.wgsl), one set a medium, as last left. NOT FITTED: the Disney set is the
// last fit to Disney's picture (7.7 levels), which read blurred densities that were partly empty (archive/plan-2026-12-22.md); the generated
// cloud's set was set by hand before that. Fitting them to the path tracer's frames is the next step.
//   step: the view's; lightScale: the light marches' steps are in the Disney scene's units, times this;
//   skyGain, gndGain, fill: the sky's and the ground's light scaled, and a light from everywhere added;
//   gamma 0: the filmic display curve; light: march.wgsl's direct (orders, lightKept, depthKept, gKept) and diffuse
//   (k, strength, cone, blur) numbers
export const CHEAP = {
  volume: { step: 0.25, lightScale: 1, sunCol: [2.6, 2.5, 2.3], skyCol: [0.03, 0.07, 0.23], gndCol: [0.12, 0.12, 0.13], skyGain: 0.66, gndGain: 0.378, fill: 0.02,
    exposure: 1.89, gamma: 1.63, knee: 0.656,
    light: { orders: 3, lightKept: 0.45, depthKept: 0.176, gKept: 0.6, k: 0.783, strength: 0.8, cone: 0.5, blur: 1.7 } },
  field: { step: 6, lightScale: 15, sunCol: [2.6, 2.5, 2.3], skyCol: [0.03, 0.07, 0.23], gndCol: [0.06, 0.06, 0.07], skyGain: 1, gndGain: 1, fill: 0,
    exposure: 1.6, gamma: 0, knee: 0,
    light: { orders: 3, lightKept: 0.75, depthKept: 0.5, gKept: 0.5, k: 0.092, strength: 1, cone: 0, blur: 2 } },
};
