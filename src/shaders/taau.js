// Temporal upsampling and the sky composite (FS_TAAU)
//
// The low-resolution clouds, jittered by Halton(2,3) over 128 frames, build up at full resolution: a ray
// counts for the pixel of the canvas it hits, by how near (HIT_K), against the weight of the rays the pixel's
// history holds already (at most HELD_REST, less where the camera's movement shifts it), so the picture is as sharp
// as the canvas, whatever the clouds' scale; a pixel no ray has hit yet shows its neighbourhood.
// The history is reprojected by the nearest of the clouds' depths around (at a silhouette the pixels
// on both sides move as the near cloud does), sampled Catmull-Rom without its overshoot and clamped smoothly to the 3×3
// neighbourhood (bilinear taps per output pixel: no low-resolution grid shows). The clamp tightens
// and the blend quickens with the parallax of the camera's movement, not with the image's motion: a
// turn reprojects exactly. Where a turn brings in the frame's edge, and where a nearer cloud has moved on and uncovered what
// was behind it (the history's depth there is the nearer cloud's), it starts afresh from the neighbourhood's mean. Beside the
// light the history keeps how much of the camera's own fog it holds, the clouds' depth and the weight of its rays (a target
// of its own): where the fog lies well outside the fog around the pixel now, the history is stale (out of a cloud's edge) and
// gives way to the neighbourhood's mean. Behind them the
// sky (the sky view, the cirrus veil, the sun's disk); the two high layers are sheets at their
// heights in the clouds' air (hazed as the clouds are, chunks/atmo.wgsl; sky and layers darker behind air in shadow, chunks/air.wgsl), in front of or behind the
// clouds by depth (passing from one to the other over a tenth of the distance where they meet). Outputs: the history, the scene, whose
// alpha (how much sky shows past the clouds) masks the sun rays, and what the history keeps.

export const U_TAAU = {
  prevVP: 'mat4x4f',
  lowRes: 'vec2f', lowTex: 'vec2f', res: 'vec2f', jitter: 'vec2f', tanHalf: 'vec2f', cirrusOff: 'vec2f', layerOff: 'vec2f',
  camRight: 'vec3f', histFrames: 'f32', camUp: 'vec3f', camFwd: 'vec3f', camDelta: 'vec3f', sunDir: 'vec3f', camPos: 'vec3f',
  sunDisk: 'vec3f', cirrusCol: 'vec3f', hazeK: 'f32',
  layerCol: 'vec3f[2]',      // sunlight at the height of each high layer
};
export { default as FS_TAAU } from './taau.wgsl';
