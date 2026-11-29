// GRIP SYSTEM (UPGRADE U2) — reach / grasp / hold / carry / place / throw for any prop,
// driven on the STAGING clock (frames), in the same pure-function-of-frame style as the
// rest of the engine: no state, no side effects, same frame in = same result out.
//
// How it fits the rig: this module is the source of truth for the PROP's transform.
// Every frame it also returns a `holdProp` for the character's PersonP — the rig's
// 2-bone IK (applyPropGrip in rig.tsx) solves the hand onto the prop's grip point on
// the character's billboard plane, so hand and grip point coincide on screen: the
// carried prop is locked to the hand with zero drift, and the elbow bends around the
// body instead of the hand ever passing through it. Fingers are pose-level in this
// rig (hand textures): curl >= 0.25 renders the 'grip' hand (fingers wrapped), and
// `pinch` renders the pinching hand — grasping visibly closes the fingers over
// `graspDur` frames.
//
// Facing convention: `facing` is a world yaw (rad) with forward = [sin, 0, cos] and
// side = [cos, 0, -sin] — the same convention as the rig's camera yaw. The carry
// anchor is expressed in that frame: off = [side, up, forward] in metres, relative
// to the character root (feet). While carrying, staging should keep passing the
// character's CURRENT p / facing every frame — the prop follows through walks and
// (step-)turns automatically because the anchor is recomputed per frame.
import type {V3} from '../core/clock';
import type {PersonP} from './rig';

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rotY = (v: V3, ry: number): V3 => [v[0] * Math.cos(ry) + v[2] * Math.sin(ry), v[1], -v[0] * Math.sin(ry) + v[2] * Math.cos(ry)];

/** a grip point on a prop: `o` = offset from the prop origin in prop-local space (metres) */
export type GripPoint = {o: V3};
export type HandSide = 'L' | 'R' | 'both';

/** world position of a prop's grip point, given the prop's transform */
export const gripWorldOf = (p: V3, ry: number, g: GripPoint): V3 => { const r = rotY(g.o, ry); return [p[0] + r[0], p[1] + r[1], p[2] + r[2]]; };

export type GripOpts = {
  id: string;
  /** primary grip point (prop-local). For two-hand holds, grip2 is the second hand's point. */
  grip: GripPoint; grip2?: GripPoint;
  /** where the prop rests before pickup (and its floor reference) */
  rest: {p: V3; ry: number};
  hand?: HandSide;                       // default 'R'
  reachF: number;                        // staging frame the reach starts
  reachDur?: number;                     // default 10
  graspDur?: number;                     // fingers closing, default 6
  liftDur?: number;                      // rest -> carry anchor, default 8
  /** carry anchor in character facing space [side, up, forward]; default [0.16, 0.52, 0.2].
   *  This is where the GRIP POINT rides; the prop origin hangs off it by its grip offset. */
  carryOff?: V3;
  carryRy?: number;                      // prop yaw offset from facing while carried, default 0
  /** place the prop down: starts at placeAt, lasts placeDur (default 10), ends at placeP/placeRy with floor contact */
  placeAt?: number; placeP?: V3; placeRy?: number; placeDur?: number;
  /** throw it: released at throwAt from the carry anchor, flies to throwTo under gravity,
   *  bounces (restitution `bounce`, default 0.35) and comes to rest there */
  throwAt?: number; throwTo?: V3; bounce?: number;
  floorY?: number;                       // prop-origin height when resting on the floor (default rest.p[1])
};

export type GripPhase = 'rest' | 'reach' | 'grasp' | 'lift' | 'carry' | 'place' | 'flight' | 'landed' | 'placed';
export type GripState = {
  phase: GripPhase;
  p: V3; ry: number;                     // the prop's transform this frame — render the prop with it
  gripWorld: V3;                         // world position of the (primary) grip point this frame
  holdProp?: PersonP['holdProp'];        // spread into the holder's PersonP while reaching / holding
  curl: number;                          // finger curl 0..1 of the holding hand(s)
  held: boolean;
  /** one-frame event flags (true ONLY on the frame they fire — hook SFX / FX to these) */
  ev: {grasped: boolean; released: boolean; landed: boolean; placed: boolean};
};

const GRAV = 9.8;   // m/s^2, at 30 fps staging time

export function createGrip(o: GripOpts) {
  const hand = o.hand ?? 'R', reachDur = o.reachDur ?? 10, graspDur = o.graspDur ?? 6, liftDur = o.liftDur ?? 8;
  const graspF = o.reachF + reachDur, liftF = graspF + graspDur, carryF = liftF + liftDur;
  const placeDur = o.placeDur ?? 10, floorY = o.floorY ?? o.rest.p[1];
  // throw ballistics, solved once: flight time from distance, vertical velocity so the arc lands exactly on floorY at throwTo
  let flight: {T: number; vy: number; from: V3} | null = null;
  const throwSetup = (anchorGrip: V3, facing = 0) => {
    if (!o.throwAt || !o.throwTo) return null;
    const from = propAtGrip(anchorGrip, facing + (o.carryRy ?? 0)).p;
    const dist = Math.hypot(o.throwTo[0] - from[0], o.throwTo[2] - from[2]);
    const T = cl(dist / 3.4, 0.4, 1.15);                                   // seconds
    const vy = (floorY - from[1] + 0.5 * GRAV * T * T) / T;
    return {T, vy, from};
  };
  const anchorOf = (charP: V3, facing: number): V3 => {
    const off = o.carryOff ?? [0.16, 0.52, 0.2], fwd: V3 = [Math.sin(facing), 0, Math.cos(facing)], side: V3 = [Math.cos(facing), 0, -Math.sin(facing)];
    return [charP[0] + side[0] * off[0] + fwd[0] * off[2], charP[1] + off[1], charP[2] + side[2] * off[0] + fwd[2] * off[2]];
  };
  /** prop transform when its grip point sits at `gripW` with yaw `ry` */
  const propAtGrip = (gripW: V3, ry: number): {p: V3; ry: number} => { const r = rotY(o.grip.o, ry); return {p: [gripW[0] - r[0], gripW[1] - r[1], gripW[2] - r[2]], ry}; };

  function at(f: number, charP: V3, facing = 0): GripState {
    const ev = {grasped: f === liftF, released: false, landed: false, placed: false};
    const restGW = gripWorldOf(o.rest.p, o.rest.ry, o.grip);
    const anchor = anchorOf(charP, facing), carryRy = facing + (o.carryRy ?? 0);
    const holdTo = (target: V3, curl: number, k = 1): PersonP['holdProp'] => ({p: target, hand, k, curl});
    // ---- flight / landed (after a throw) ----
    if (o.throwAt !== undefined && o.throwTo && f >= o.throwAt) {
      if (!flight) flight = throwSetup(anchor, facing);
      const fl = flight!, t = (f - o.throwAt) / 30, restP: V3 = [o.throwTo[0], floorY, o.throwTo[2]];
      if (t <= fl.T) {
        const u = t / fl.T, p: V3 = [lerp(fl.from[0], restP[0], u), fl.from[1] + fl.vy * t - 0.5 * GRAV * t * t, lerp(fl.from[2], restP[2], u)];
        return {phase: 'flight', p, ry: o.rest.ry + u * 2.2, gripWorld: gripWorldOf(p, o.rest.ry, o.grip), curl: 0, held: false, ev: {...ev, released: f === o.throwAt}};
      }
      // bounces: two decaying hops (|sin| arcs), then rest — total ~0.55 s after first landing
      const tb = t - fl.T, bDur = 0.55, landF = o.throwAt + Math.round(fl.T * 30);
      if (tb < bDur) {
        const u = tb / bDur, h = Math.max(0.02, (fl.from[1] - floorY)) * 0.32 * (o.bounce ?? 0.35) * 2;
        const y = floorY + h * Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u);
        return {phase: 'flight', p: [restP[0], y, restP[2]], ry: o.rest.ry + 2.2, gripWorld: gripWorldOf(restP, o.rest.ry, o.grip), curl: 0, held: false, ev};
      }
      return {phase: 'landed', p: restP, ry: o.rest.ry + 2.2, gripWorld: gripWorldOf(restP, o.rest.ry + 2.2, o.grip), curl: 0, held: false, ev: {...ev, landed: f === landF + Math.round(bDur * 30)}};
    }
    // ---- place (after carry) ----
    if (o.placeAt !== undefined && o.placeP && f >= o.placeAt) {
      const u = cl((f - o.placeAt) / placeDur), target: V3 = [o.placeP[0], o.placeP[1], o.placeP[2]], try_ = o.placeRy ?? o.rest.ry;
      const from = propAtGrip(anchor, carryRy), toGW = gripWorldOf(target, try_, o.grip);
      const gw = lerp3(gripWorldOf(from.p, from.ry, o.grip), toGW, sm(u));
      const pr = propAtGrip(gw, lerp(carryRy, try_, sm(u)));
      const done = u >= 1;
      return {phase: done ? 'placed' : 'place', p: done ? target : pr.p, ry: done ? try_ : pr.ry, gripWorld: gw,
        holdProp: done ? undefined : holdTo(gw, u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1), curl: done ? 0 : 1, held: !done,
        ev: {...ev, released: f === o.placeAt + placeDur, placed: f === o.placeAt + placeDur}};
    }
    // ---- rest / reach / grasp / lift / carry ----
    if (f < o.reachF) return {phase: 'rest', p: o.rest.p, ry: o.rest.ry, gripWorld: restGW, curl: 0, held: false, ev};
    if (f < graspF) { const u = sm((f - o.reachF) / reachDur); return {phase: 'reach', p: o.rest.p, ry: o.rest.ry, gripWorld: restGW, holdProp: holdTo(restGW, 0.3 * u, u), curl: 0.3 * u, held: false, ev}; }
    if (f < liftF) { const u = (f - graspF) / graspDur; return {phase: 'grasp', p: o.rest.p, ry: o.rest.ry, gripWorld: restGW, holdProp: holdTo(restGW, 0.3 + 0.7 * u), curl: 0.3 + 0.7 * u, held: true, ev}; }
    if (f < carryF) { const u = sm((f - liftF) / liftDur), gw = lerp3(restGW, anchor, u); gw[1] += 0.05 * Math.sin(Math.PI * u);
      const pr = propAtGrip(gw, lerp(o.rest.ry, carryRy, u)); return {phase: 'lift', p: pr.p, ry: pr.ry, gripWorld: gw, holdProp: holdTo(gw, 1), curl: 1, held: true, ev}; }
    const pr = propAtGrip(anchor, carryRy);
    return {phase: 'carry', p: pr.p, ry: pr.ry, gripWorld: anchor, holdProp: holdTo(anchor, 1), curl: 1, held: true, ev};
  }
  return {
    at,
    /** the frame the fingers finish closing (the grasp lands) */
    graspFrame: () => liftF,
    /** first frame of full carry (prop locked to the hand from here) */
    carryFrame: () => carryF,
    /** the frame windows the GRIP gate verifies (check/check_grip.ts): `engaged` =
     *  the holder's PersonP must carry a holdProp on the grip's hand; `full` = the
     *  hold must be at full strength (k and curl >= 0.85) with the grip point
     *  inside arm's reach and moving with the carrier. Ends are Infinity when the
     *  prop is never released. */
    windows: () => ({
      engaged: [liftF, o.throwAt ?? (o.placeAt !== undefined ? o.placeAt + placeDur : Infinity)] as [number, number],
      full: [carryF, o.throwAt ?? o.placeAt ?? Infinity] as [number, number],
    }),
    /** frames a story can schedule SFX on: grasp click, release, landing thud, place clunk */
    eventFrames: () => ({grasp: liftF, release: o.throwAt ?? (o.placeAt !== undefined ? o.placeAt + placeDur : null), placed: o.placeAt !== undefined ? o.placeAt + placeDur : null}),
  };
}

/* ================= PUBLIC API — grip.ts =================
   createGrip(opts: GripOpts) -> { at(f, charP, facing?), graspFrame(), carryFrame(), eventFrames() }
     opts: id, grip {o:[x,y,z]} (+ optional grip2), rest {p, ry}, hand 'L'|'R'|'both',
           reachF, reachDur?, graspDur?, liftDur?, carryOff? [side,up,fwd], carryRy?,
           placeAt? + placeP?/placeRy?/placeDur?, throwAt? + throwTo?/bounce?, floorY?
   gripWorldOf(p, ry, gripPoint) -> world position of a grip point.
   GripState: { phase, p, ry, gripWorld, holdProp, curl, held, ev{grasped, released, landed, placed} }

   Usage (in a story's stage.ts):
     const cup = createGrip({id: 'cup', grip: {o: [0, 0.05, 0]}, rest: {p: [1, 0.78, 0], ry: 0},
       reachF: 100, throwAt: 300, throwTo: [3, 0, 1]});
     const g = cup.at(f, hero.p, heroFacing);              // every frame
     hero.holdProp = g.holdProp;                            // hand + fingers follow
     // render the prop at g.p / g.ry; hook a thud SFX to cup.eventFrames() / g.ev.landed
   ======================================================== */
