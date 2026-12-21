#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/ambient.wgsl"
#include "chunks/lightgrid.wgsl"
#include "chunks/trace-main.wgsl"

// The cloud raymarch (shaders/trace.js; chunks/trace-main.wgsl) with the light grid (?grid), which takes the lit map's
// texture: past the grid's window the trace's own terms take an open sea's lit share
