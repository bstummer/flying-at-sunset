// How many rows of the clouds' trace go in a band (render/trace.js): the list of lit samples has room for `most`, and each
// band fills it anew. How many a ray leaves depends on what is in view: 3 to 5 on the mean over most, 20 where the bird skims
// soft tops. Each band costs the GPU 0.3 ms, so there are only as many as the last count asks for, with room to spare for what
// changes until the next one is back. Should that not do, every ray still has a place for its first KEEP. Pure: tests/bands.test.js.

export const BANDS = 16;     // at most
export const KEEP = 2;       // samples of every ray that have their place in the list whatever the others leave
const SPARE = 1.25;
export const UNKNOWN = 20;   // samples a ray, before the first count is back
const RACE = 1 / 32;         // of the list: rays that see its last room at the same moment all take of it

// w × h: the trace's rays; perRay: samples a ray left on the mean, in the band that had the most; most: the list's room
export function bandRows(w, h, perRay, most) {
  const rows = Math.max(1, Math.floor(most * (1 - RACE) / (w * (SPARE * perRay + KEEP))));
  const bands = Math.min(BANDS, Math.ceil(h / rows));
  return Math.ceil(h / bands);
}
// up to how many samples in the list a ray may add more than its first KEEP: past it the room is for the others' first
export const sharedRoom = (w, rows, most) => Math.max(0, Math.floor(most * (1 - RACE)) - KEEP * w * rows);
