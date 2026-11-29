// SPEED-GRAPH WARP — the shared helper (extracted 2026-11-28 from the per-story
// timelines of 09_hook_variants2 / 10_shopping_cart / 11_safety_pin, where this exact
// function was copied into every generated timeline.ts).
//
// WHAT IT IS
// A story's staging runs on an "old" (staging) clock; the voice runs on the real
// clock. The warp maps real seconds -> staging seconds: warp(t). Its SLOPE at any
// moment is the playback speed of the staged world:
//   slope 1.0  = real time        slope 0.25 = slow motion (staging creeps)
//   slope 0.0  = a PLATEAU: staging is frozen while the voice keeps talking
//                (the TRUE DEAD-STOP — see effect.md; pair it with an SFX track
//                gated to zero over the same real-time window)
//   slope >1   = the world rushes (cascade acceleration, bursts up to ~2.9x)
// The camera always runs on the REAL clock (engine/camera/camera.ts); only staging
// is warped (engine/core/clock.ts: oldF = warp(rt) * 30).
//
// HOW A STORY GETS ONE
// 1. Design control points (real seconds -> staging seconds) pinned at every line
//    start, so cuts land exactly on line boundaries, plus intra-shot shaping
//    (a freeze on a hook word, a decay as a basket gets heavy, a plateau on the
//    refusal line, acceleration through the cascade).
// 2. Bake them into a dense table with the PCHIP generator:
//      python3 src/engine/tools/gen_warp.py warp_spec.json timeline_warp.ts
//    (PCHIP = monotone cubic: it never overshoots, so staging never runs backwards.)
// 3. In timeline.ts:  export const WARP = [ ...baked table... ];
//                     export const warp = makeWarp(WARP);
// Older stories (01-08) use the identity warp (no speed graph). Stories 09-11 baked
// the table and inlined this same function; new stories should import it from here.

/** A baked warp table: [realSeconds, stagingSeconds] pairs, ascending in both. */
export type WarpTable = [number, number][];

/** Build the warp function for a baked table (piecewise-linear over the dense
 *  PCHIP samples — at 30 samples/second the linear error is invisible). */
export const makeWarp = (A: WarpTable) => (t: number) => {
  if (t <= 0) return 0;
  for (let i = 1; i < A.length; i++) {
    if (t <= A[i][0]) { const [a0, b0] = A[i - 1], [a1, b1] = A[i]; return b0 + (b1 - b0) * (t - a0) / Math.max(1e-9, a1 - a0); }
  }
  return A[A.length - 1][1];
};

/** The identity warp (no speed graph) — what pre-warp stories use. */
export const identityWarp = (t: number) => t;
