// The air's shade (render/air.js): how much of the light of the air the clouds' shadows take
//
// Haze shines because the sun shines on it: in a tower's shadow it is dark, and blue from the sky. A grid laid over the frame
// (AIR_W × AIR_H columns, AIR_D slices out to AIR_FAR) holds, up to each distance along a column, how much of the air's light
// is missing: the air there by how much light it takes (airT, chunks/atmo.wgsl), as far as it lies in shadow (the sun map's levels, past
// them the shadow volume). Everything seen through the air reads it (chunks/air.wgsl): the clouds, the sky, the high layers. So a shadow is one
// all the way through the picture: shafts between towers, and in front of the sky beside them.
// A grid, not samples along each ray of the trace: nothing in it is jittered (no grain), and it costs the same at any resolution.

import { U_CLIP, U_CLOUD } from './cloud.js';

export const U_AIR = { ...U_CLIP, ...U_CLOUD, camPos: 'vec3f', camRight: 'vec3f', camUp: 'vec3f', camFwd: 'vec3f', tanHalf: 'vec2f', hazeK: 'f32' };
export { default as CS_AIR } from './air.wgsl';
