// The air's shade, once a frame (shaders/air.js): the clouds' shadows in the haze before all that is seen through it. Read as tAir with bAmb
// (chunks/air.wgsl). 4.7 MB.

import { AIR_D, AIR_H, AIR_W } from '../constants.js';
import { dispatch, texture } from './gpu.js';
import { P, T } from './setup.js';

T.air = texture(AIR_W, AIR_H, 'rgba16float', { depth: AIR_D, dim: '3d', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_SRC });   // (the light check reads it)

// view: the frame's cloud uniforms and its camera's (render/frame.js)
export function shadeAir(view) { dispatch(P.air, { ...view, oAir: T.air }, [AIR_W / 8, AIR_H / 8]); }
