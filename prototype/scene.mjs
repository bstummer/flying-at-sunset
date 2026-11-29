// The scene the volume renderers draw in, and the light's numbers: Disney's example scene for its cloud (the camera, the sun,
// the medium: wdas_cloud_mitsuba_scene.xml), the sky of Disney's picture, the lights' colours and the display that bring the
// path tracer's frame of that scene to Disney's own picture, and the cheap light's numbers as they were last left.
// The generated cloud is drawn under the same sun and sky, so it stands beside the Disney cloud like with like.

// Disney's scene, in its own units (the cloud is about 500 across)
export const DISNEY = {
  camera: { cam: [648.064, -82.473, -63.856], look: [6.021, 100.043, -43.679], up: [0.273, 0.962, -0.009], fovx: 54.43 },
  sun: [0.5826, 0.766, 0.2717],                  // toward it: 50 degrees up
  sunCol: [2.6, 2.5, 2.3],
  skyCol: [0.03, 0.07, 0.23],
  // the cube that holds the medium, and the medium
  bmin: [-216.528, -67.392, -297.232], bsize: [413.088, 280.8, 509.184],
  extinction: 4, g: 0.877,
};

// The sky behind the cloud in Disney's picture (wdas_cloud_hyperion_render.png): six stops down its left edge, sRGB levels
// and how far down the frame (0 top .. 1 bottom). The picture spans 0.3 (bottom) to 31.4 degrees (top) above the horizon:
// another camera gets the same sky by each ray's height (SKY_SPAN).
export const SKY_STOPS = [[0, 47, 113, 0.005], [3, 53, 126, 0.28], [18, 67, 145, 0.555], [33, 77, 155, 0.69], [52, 91, 167, 0.83], [79, 101, 163, 0.995]];
export const SKY_SPAN = { top: 31.4, degrees: 31.08 };

// How the path tracer's four numbers a pixel become a picture (lib/develop.mjs): the sun's, the sky's and the ground's
// colour, the exposure, the display's gamma and where its soft knee begins, and a Gaussian pixel filter (pixels).
// Fitted to Disney's picture on the 2048-sample frame of its scene (tools/develop.mjs --fit): the picture's own sky and
// display transform are not in its scene file. The frame then differs from the picture by 3.0 levels on average.
export const LIGHT = { exposure: 1.78, gamma: 1.54, knee: 0.488, sun: [3.137, 2.576, 1.935], sky: [0.042, 0.118, 0.227], ground: [0.067, 0.104, 0.158], filter: 0.5 };

// The path tracer's limits: the most scatterings a path, and after how many it goes on in the similar isotropic cloud
export const PATHS = { bounces: 3000, similarAfter: 4 };

// The cheap light's numbers (page/shaders/chunks/march.wgsl), one set a medium, as last left. NOT FITTED: the Disney set is the
// last fit to Disney's picture (7.7 levels), which read blurred densities that were partly empty (PLAN.md); the generated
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
