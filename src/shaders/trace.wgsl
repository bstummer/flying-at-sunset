#include "chunks/common.wgsl"
#include "chunks/atmo.wgsl"
#include "chunks/cloud.wgsl"
#include "chunks/ambient.wgsl"
#include "chunks/sealit.wgsl"
#include "chunks/lightgrid-off.wgsl"
#include "chunks/trace-main.wgsl"

// The cloud raymarch (shaders/trace.js; chunks/trace-main.wgsl), lit by its own terms: the sea's lit share from the lit
// map, no light grid
