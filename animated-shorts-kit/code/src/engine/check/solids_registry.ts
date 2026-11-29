// ============================================================================
// SOLIDS REGISTRY — every solid the camera (and staging) must never enter.
// ----------------------------------------------------------------------------
// WHY THIS EXISTS (camera.md, the kit's hard lesson): "the framing checker
// doesn't know every solid (the grocery set's own walls/storefront weren't in
// its solids, and three beats rendered with the camera inside geometry)."
// Until now each story's solids.ts hand-listed only townSolids() — the grocery
// interior, the workshop and every future topic-built world were INVISIBLE to
// the checkers. The user's law: THE CAMERA MUST NEVER CROSS A WALL, EVER.
// A camera path that enters ANY registered solid is a HARD CAMIN fail.
//
// THE REGISTRATION API (how a set/world module registers its solids):
//
//   import {registerSolids, type SolidBox} from '<relative>/check/solids_registry';
//
//   // one AABB per solid: [x0, x1, y0, y1, z0, z1, name]
//   //   - cover walls, storefronts, gates, counters, large furniture —
//   //     anything the camera must not enter. Thin walls still get a box
//   //     (the framing checker also tests the camera PATH segment between
//   //     sampled frames, so a 0.1 m wall cannot be tunnelled through).
//   //   - name MUST be stable and prefixed with the world ('grocery …',
//   //     'downtown …') — gate reports print it verbatim.
//   //   - `logic: true` additionally makes the box a staging solid (people
//   //     may not stand/walk inside it — the PS logic check). Use it for
//   //     ground-touching furniture/walls only, never for awnings, signs
//   //     or anything a person legitimately stands under.
//   registerSolids('kit:my-world', [
//     {box: [-4.05, -3.95, 0, 3.6, -14, 4, 'my-world west wall'], logic: true},
//   ]);
//
// A PURE-DATA module (like kits/downtown/townData.ts) registers directly.
// A RENDER module (like kits/grocery/store.tsx) re-exports its registration
// (see GROCERY_SOLIDS there) — but the boxes themselves live in a pure
// function in THIS file's kit section (or in the kit's own *Data module),
// because the checkers run in plain tsx/Node and cannot import React/canvas
// render modules. Rule of thumb: geometry numbers are derived from the set
// module's real placements, cited in the comment above each group.
//
// The checkers merge three sources, de-duplicated by name+bounds:
//   1. the story's own '@story/solids' SOLIDS / LOGIC_SOLIDS (legacy path),
//   2. everything registered here (the shipped kits below + future worlds),
//   3. per-frame dynamic boxes the checkers already build (cars, carts,
//      meters — those move, so they are NOT registered here).
// Registration is additive and opt-in: a story whose sets register nothing
// extra is checked exactly as before.
// ============================================================================
import {townSolids} from '../kits/downtown/townData';

/** one solid volume: [x0, x1, y0, y1, z0, z1, name] — the checkers' Box. */
export type SolidBox = [number, number, number, number, number, number, string];
export type SolidEntry = {box: SolidBox; logic?: boolean; source: string};

const REG = new Map<string, SolidEntry[]>();

/** register a set/world module's solids. Idempotent per `source`: calling it
 *  again with the same source replaces that source's entries (module reloads
 *  in Remotion Studio must not duplicate boxes). */
export function registerSolids(source: string, entries: {box: SolidBox; logic?: boolean}[]): void {
  REG.set(source, entries.map((e) => ({box: e.box, logic: e.logic, source})));
}

/** every registered solid box (CAMIN / occlusion — the camera view). */
export function registeredSolids(): SolidBox[] {
  const out: SolidBox[] = [];
  for (const l of REG.values()) for (const e of l) out.push(e.box);
  return out;
}

/** registered solids that staging must also respect (the PS logic check):
 *  entries flagged `logic: true`, plus — for the shipped downtown kit, whose
 *  entries predate the flag — the template's own rule (ground-touching,
 *  not a far car). */
export function registeredLogicSolids(): SolidBox[] {
  const out: SolidBox[] = [];
  for (const l of REG.values()) for (const e of l) {
    if (e.logic === true && e.box[2] < 1.0) out.push(e.box);   // ground-touching only: the PS test is a floor-plan (x/z) test — a header/awning must never block the doorway under it
    else if (e.source === 'kit:downtown' && e.box[2] < 1.0 && !e.box[6].startsWith('far car')) out.push(e.box);
  }
  return out;
}

/** test/tool helper: forget every registration (the kit registrations below
 *  are re-applied by re-importing this module in a fresh process). */
export function clearRegisteredSolids(): void { REG.clear(); }

const keyOf = (b: SolidBox) => b.join('|');
/** merge box lists, de-duplicated by exact bounds+name (a story's solids.ts
 *  that already spreads a kit's boxes must not double-count them). */
export function mergeSolids(...lists: SolidBox[][]): SolidBox[] {
  const seen = new Set<string>(), out: SolidBox[] = [];
  for (const l of lists) for (const b of l) { const k = keyOf(b); if (!seen.has(k)) { seen.add(k); out.push(b); } }
  return out;
}

// ============================================================================
// KIT REGISTRATIONS — the two shipped worlds, fully registered.
// ============================================================================

// ---- downtown (1930s block) -------------------------------------------------
// townData.townSolids() already enumerates every downtown solid from the same
// data that builds the set: all 28 storefront bodies + facades, awnings,
// towers, lamp posts, the street clock, hydrants, bins, the mailbox and the
// far-side parked cars. Registering it here means the checkers see downtown
// even if a story's solids.ts forgets to spread it.
registerSolids('kit:downtown', townSolids().map((box) => ({box})));

// ---- grocery (corner grocery interior + shop front + workshop) --------------
// Every box below is derived from the actual placements in
// kits/grocery/store.tsx (the `Set` component + ShelfUnits RUNS + the
// workshop group). If that geometry moves, move these boxes with it.
/** the grocery world's solids, as a pure function (store.tsx re-exports it
 *  as GROCERY_SOLIDS so the registration lives with the kit). */
export function grocerySolids(): {box: SolidBox; logic?: boolean}[] {
  const B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, n: string): SolidBox => [x0, x1, y0, y1, z0, z1, n];
  return [
    // -- store shell: back wall (z=-14, 8 x 3.6 x 0.1) and side walls (x=±4)
    {box: B(-4, 4, 0, 3.6, -14.05, -13.95, 'grocery back wall'), logic: true},
    {box: B(-4.05, -3.95, 0, 3.6, -14, 4, 'grocery west wall'), logic: true},
    {box: B(3.95, 4.05, 0, 3.6, -14, 4, 'grocery east wall'), logic: true},
    // -- front wall (z=4): two interior segments + header over the door
    //    opening. The opening itself (x -1.2..1.2, y 0..2.6) is deliberately
    //    NOT a box — but a camera still may not fly through it: doorway
    //    beats use the doorwayPass() take pair (camera stops, cut inside).
    {box: B(-4, -1.2, 0, 3.6, 3.95, 4.05, 'grocery front wall W'), logic: true},
    {box: B(1.2, 4, 0, 3.6, 3.95, 4.05, 'grocery front wall E'), logic: true},
    {box: B(-1.2, 1.2, 2.6, 3.6, 3.95, 4.05, 'grocery front header')},
    // -- exterior facade slabs (z=4.12) + the sign band above the door
    {box: B(-4.1, -1.2, 0, 4.6, 4.06, 4.18, 'grocery facade W'), logic: true},
    {box: B(1.2, 4.1, 0, 4.6, 4.06, 4.18, 'grocery facade E'), logic: true},
    {box: B(-1.2, 1.2, 2.6, 4.6, 4.06, 4.18, 'grocery facade header'), logic: true},
    {box: B(-1.93, 1.93, 3.19, 4.21, 4.19, 4.26, 'grocery GROCERY sign')},
    // -- roof slab (y 3.62..3.82 over the whole store + workshop span is
    //    separate; this is the store's own roof at z -14.2..4.2)
    {box: B(-4.1, 4.1, 3.62, 3.82, -14.2, 4.2, 'grocery roof')},
    // -- striped awning outside the front (sloped plane, y ~2.31..2.75,
    //    z 4.6..5.2) — a camera may pass UNDER it, never through it
    {box: B(-4.1, 4.1, 2.35, 2.85, 4.55, 5.2, 'grocery awning')},
    // -- aisle shelf runs (RUNS 1-2) are modelled by their STRUCTURAL members,
    //    not as one solid envelope: a shelf island is mostly air (between the
    //    board levels, and the channel behind the product line), and a camera
    //    legitimately rides in that air (the delivered Shopping Cart film's
    //    aisle beats do — an envelope box hard-failed them all as CAMIN).
    //    What a camera may never cross is what is actually rendered solid:
    //    the 5 boards (centred v=-0.03 from base ±1.3, depth 0.36 -> faces at
    //    |x| 1.15..1.51; levels y 0.18/0.66/1.14/1.62/2.10, 0.04 thick), the
    //    centre slab (x ±1.5, 0.12 thick, y 0..2.0, z -12.0..-2.2), the cornice
    //    (v 0.03, depth 0.46, y 2.13..2.23) and the end cap (z -2.245..-2.195).
    //    Products are goods, not solids (they move between films).
    ...[0.16, 0.64, 1.12, 1.60, 2.08].flatMap((y): {box: SolidBox; logic?: boolean}[] => [
      {box: B(-1.51, -1.15, y, y + 0.04, -11.85, -2.25, 'grocery aisle shelf W board'), logic: true},
      {box: B(1.15, 1.51, y, y + 0.04, -11.85, -2.25, 'grocery aisle shelf E board'), logic: true},
    ]),
    {box: B(-1.56, -1.44, 0, 2.0, -12.0, -2.2, 'grocery aisle shelf W slab'), logic: true},
    {box: B(1.44, 1.56, 0, 2.0, -12.0, -2.2, 'grocery aisle shelf E slab'), logic: true},
    {box: B(-1.50, -1.04, 2.13, 2.23, -11.87, -2.23, 'grocery aisle shelf W cornice')},
    {box: B(1.04, 1.50, 2.13, 2.23, -11.87, -2.23, 'grocery aisle shelf E cornice')},
    {box: B(-1.53, -1.13, 0.16, 2.18, -2.245, -2.195, 'grocery aisle shelf W endcap'), logic: true},
    {box: B(1.13, 1.53, 0.16, 2.18, -2.245, -2.195, 'grocery aisle shelf E endcap'), logic: true},
    // -- back-wall shelf runs (RUNS 3-4 against z=-13.7: panel at -13.9,
    //    board face toward the room at -13.52)
    {box: B(-3.9, -2.75, 0, 2.12, -13.9, -13.55, 'grocery back shelf W'), logic: true},
    {box: B(-0.8, 3.9, 0, 2.12, -13.9, -13.55, 'grocery back shelf E'), logic: true},
    // -- side run by the counter (RUN 5: boards x -3.93..-3.57 against the
    //    west wall, z 0.55..2.65, on a 0.95 base, 3 levels of 0.42 -> 2.21)
    {box: B(-3.93, -3.55, 0, 2.21, 0.55, 2.65, 'grocery side shelf'), logic: true},
    // -- checkout counter + register block (counter 1.6 x 0.9 x 0.7 at
    //    (-2.4, 1.6), top slab to y 1.05). CAMIN-only, NOT logic: the PS test
    //    expands solids by ~0.16 m (body radius), so a logic counter fails
    //    every customer/cashier standing AT it — standing at a counter is
    //    legitimate staging (the delivered film does it for whole beats).
    {box: B(-3.2, -1.6, 0, 1.05, 1.25, 1.95, 'grocery counter')},
    // -- can pyramids at the end-caps (±2.2, -1.4)
    {box: B(1.98, 2.42, 0, 0.55, -1.62, -1.18, 'grocery pyramid E')},
    {box: B(-2.42, -1.98, 0, 0.55, -1.62, -1.18, 'grocery pyramid W')},
    // -- pickle barrel + produce crates by the entrance
    {box: B(3.32, 3.88, 0, 0.62, 3.27, 3.83, 'grocery barrel')},
    {box: B(-3.73, -3.08, 0, 0.45, 3.25, 3.75, 'grocery entrance crates')},
    // -- back stock: crates + sack by the delivery door, the door leaf slab
    {box: B(-1.58, -1.03, 0, 0.62, -13.81, -13.39, 'grocery back crates')},
    {box: B(-2.7, -1.7, 0, 2.2, -13.96, -13.9, 'grocery delivery door'), logic: true},
    // -- pavement dressing outside the front: A-frame boards + OK sign post
    {box: B(2.28, 2.92, 0, 0.92, 4.6, 5.1, 'grocery pavement board E')},
    {box: B(-3.02, -2.38, 0, 0.92, 4.6, 5.1, 'grocery pavement board W')},
    {box: B(-3.9, -3.5, 0, 1.15, 4.55, 4.95, 'grocery OK sign')},
    // -- workshop (x ~ 12): shell walls, workbench, shelf unit, sawhorse,
    //    stacked crates
    {box: B(9.9, 14.1, 0, 3.2, -1.55, -1.45, 'workshop back wall'), logic: true},
    {box: B(9.9, 10.0, 0, 3.2, -1.5, 4.0, 'workshop west wall'), logic: true},
    {box: B(14.0, 14.1, 0, 3.2, -1.5, 4.0, 'workshop east wall'), logic: true},
    {box: B(10.25, 12.55, 0, 0.92, -1.46, -0.74, 'workshop bench'), logic: true},
    {box: B(12.75, 13.85, 0, 1.72, -1.4, -0.9, 'workshop shelves'), logic: true},
    {box: B(9.85, 11.15, 0, 0.79, 0.78, 1.02, 'workshop sawhorse')},
    {box: B(13.3, 13.8, 0, 0.63, 0.7, 1.1, 'workshop crates')},
  ];
}
registerSolids('kit:grocery', grocerySolids());
