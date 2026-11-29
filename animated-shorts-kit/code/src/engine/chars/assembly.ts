// ASSEMBLY SYSTEM (UPGRADE U3) — part-to-part assembly performed BY a character, generic
// over part descriptors: an axle+wheel, a panel+screw, a spool+fuse all run through the
// same pipeline. Built on the grip system (grip.ts): the character reaches, grasps the
// part (fingers wrap), carries it to its target, aligns it, then fixes it by type:
//
//   slide — the part arrives aligned but held out along `slideAxis`, then slides home
//           (the hand pushes it in; contact throughout, no floating).
//   snap  — the part hovers a few cm off its seat, then SNAP-fits in the last frames:
//           a fast drop with a tiny overshoot. The snap frame is EXACT (snapFrames()) —
//           hook the kit's click SFX to it (sound.md: assemble sounds use the TRUE
//           staging landing times; the sfx tool's `click` recipe is the snap sound).
//   screw — the part IS a screw (or carries one): it is held between the fingers
//           (pinch hand), placed on the hole raised by turns x pitch, then ROTATED in —
//           visible rotation, descending one pitch per turn — until seated. Before /
//           during driving it is LOOSE: it wobbles and tilts by `looseTilt`, and the
//           tightening animates that wobble to zero as it seats. The character's
//           pinching hand stays on the screw head for the whole drive.
//
// Pure function of frame, like everything in this engine. Per part the timeline is:
//   reach (10f) -> grasp (6f) -> carry (moveDur) -> align (8f) -> fix (slide 10f /
//   snap 8f / screw driveDur) -> seated. Parts run back-to-back: part n+1 starts
//   `gap` frames after part n seats, unless the part sets its own startF.
import type {V3} from '../core/clock';
import type {PersonP} from './rig';
import {createGrip, gripWorldOf, type GripPoint} from './grip';

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export type FixType = 'slide' | 'snap' | 'screw';
export type PartDesc = {
  id: string;
  from: {p: V3; ry: number};              // where the part lies before assembly
  target: {p: V3; ry: number};            // its assembled transform (seated)
  fix: FixType;
  grip?: GripPoint;                       // grip point on the part (default: its origin)
  hand?: 'L' | 'R';                       // default 'R'
  startF?: number;                        // explicit start (default: sequenced after the previous part)
  moveDur?: number;                       // carry duration, default 16
  slideAxis?: V3;                         // slide: approach direction (default: up [0,1,0] = drops in)
  slideDist?: number;                     // slide: held-out distance along the axis, default 0.16
  screw?: {turns?: number; pitch?: number; looseTilt?: number; driveDur?: number};  // screw: defaults 3 turns, 0.008 m/turn, 0.16 rad loose, 36f drive
};
export type PartState = {
  id: string;
  p: V3; ry: number;
  rot: number;                            // screw rotation (rad) — apply to the part mesh around its local Y (the screw axis)
  tilt: number;                           // loose wobble tilt (rad) — apply around local X; 0 once seated
  loose: number;                          // 1 = fully loose, 0 = firm/seated
  state: 'waiting' | 'fetch' | 'align' | 'fix' | 'seated';
};
export type AsmState = {
  parts: PartState[];
  active: string | null;                  // the part currently being handled
  holdProp?: PersonP['holdProp'];         // spread into the assembler's PersonP
  pinch: boolean;                         // true while screwdriving (pinch hand on the screw head)
  ev: {partId: string; kind: 'snap' | 'seated' | 'click'}[];   // events firing THIS frame
};

const REACH = 10, GRASP = 6, ALIGN = 8;

export function createAssembly(parts: PartDesc[], opts: {startF?: number; gap?: number} = {}) {
  const gap = opts.gap ?? 4;
  // ---- schedule (deterministic; computed once) ----
  type Sched = {d: PartDesc; start: number; alignF: number; fixF: number; seatF: number; fixDur: number; grip: ReturnType<typeof createGrip>};
  const sched: Sched[] = [];
  let cursor = opts.startF ?? 0;
  for (const d of parts) {
    const fixDur = d.fix === 'slide' ? 10 : d.fix === 'snap' ? 8 : (d.screw?.driveDur ?? 36);
    const start = d.startF ?? cursor, moveDur = d.moveDur ?? 16;
    const alignF = start + REACH + GRASP + moveDur, fixF = alignF + ALIGN, seatF = fixF + fixDur;
    cursor = seatF + gap;
    // the fetch/carry half is a plain grip action: rest at `from`, reach at `start`, and it
    // "places" onto the pre-fix position (align target) — the fix phase below takes over there.
    const axis = d.slideAxis ?? [0, 1, 0], sd = d.slideDist ?? 0.16;
    const pre: V3 = d.fix === 'slide' ? [d.target.p[0] - axis[0] * sd, d.target.p[1] - axis[1] * sd, d.target.p[2] - axis[2] * sd]
      : d.fix === 'snap' ? [d.target.p[0], d.target.p[1] + 0.05, d.target.p[2]]
      : [d.target.p[0], d.target.p[1] + (d.screw?.turns ?? 3) * (d.screw?.pitch ?? 0.008), d.target.p[2]];   // screw starts ON the hole, raised by its thread travel
    const grip = createGrip({id: d.id, grip: d.grip ?? {o: [0, 0, 0]}, rest: d.from, hand: d.hand ?? 'R',
      reachF: start, reachDur: REACH, graspDur: GRASP, liftDur: moveDur, placeAt: alignF, placeP: pre, placeRy: d.target.ry, placeDur: ALIGN});
    sched.push({d, start, alignF, fixF, seatF, fixDur, grip});
  }
  const snapList = sched.map((s) => ({partId: s.d.id, f: s.d.fix === 'screw' ? s.seatF : s.seatF, kind: (s.d.fix === 'snap' ? 'snap' : s.d.fix === 'screw' ? 'seated' : 'click') as 'snap' | 'seated' | 'click'}));

  function at(f: number, charP: V3, facing = 0): AsmState {
    const out: AsmState = {parts: [], active: null, pinch: false, ev: []};
    for (const s of sched) {
      const d = s.d, gripP = d.grip ?? {o: [0, 0, 0] as V3};
      if (f === s.seatF) out.ev.push({partId: d.id, kind: d.fix === 'snap' ? 'snap' : d.fix === 'screw' ? 'seated' : 'click'});
      if (f < s.fixF) {   // fetch + align are the grip system's job (it ends placed at the pre-fix pose)
        const g = s.grip.at(f, charP, facing);
        const st: PartState['state'] = f < s.start ? 'waiting' : f < s.alignF ? 'fetch' : 'align';
        out.parts.push({id: d.id, p: g.p, ry: g.ry, rot: 0, tilt: 0, loose: d.fix === 'screw' ? 1 : 0, state: st});
        if (g.holdProp && f >= s.start) { out.holdProp = g.holdProp; out.active = d.id; }
        continue;
      }
      if (f >= s.seatF) { out.parts.push({id: d.id, p: d.target.p, ry: d.target.ry, rot: d.fix === 'screw' ? (d.screw?.turns ?? 3) * Math.PI * 2 : 0, tilt: 0, loose: 0, state: 'seated'}); continue; }
      // ---- fix phase ----
      const u = (f - s.fixF) / s.fixDur, axis = d.slideAxis ?? [0, 1, 0], sd = d.slideDist ?? 0.16;
      out.active = d.id;
      if (d.fix === 'slide') {
        const e = sm(u), p: V3 = [d.target.p[0] - axis[0] * sd * (1 - e), d.target.p[1] - axis[1] * sd * (1 - e), d.target.p[2] - axis[2] * sd * (1 - e)];
        out.parts.push({id: d.id, p, ry: d.target.ry, rot: 0, tilt: 0, loose: 0, state: 'fix'});
        out.holdProp = {p: gripWorldOf(p, d.target.ry, gripP), hand: d.hand ?? 'R', k: 1, curl: 1};   // hand pushes it home
      } else if (d.fix === 'snap') {
        const drop = u < 0.7 ? sm(u / 0.7) * 0.012 : 0.05 - 0.052 * sm((u - 0.7) / 0.3);   // hover, creep down, then SNAP the last stretch with a hair of overshoot
        const p: V3 = [d.target.p[0], d.target.p[1] + Math.max(0, drop) - (u > 0.92 ? 0.0015 : 0), d.target.p[2]];
        out.parts.push({id: d.id, p, ry: d.target.ry, rot: 0, tilt: 0, loose: 0, state: 'fix'});
        if (u < 0.7) out.holdProp = {p: gripWorldOf(p, d.target.ry, gripP), hand: d.hand ?? 'R', k: 1, curl: 1};
      } else {   // screw: rotate in, descending one pitch per turn; loose wobble dies as it seats
        const turns = d.screw?.turns ?? 3, pitch = d.screw?.pitch ?? 0.008, looseT = d.screw?.looseTilt ?? 0.16;
        const e = u * u * (3 - 2 * u), loose = 1 - e;
        const wob = Math.sin(f * 0.85 + s.start) * looseT * loose + Math.sin(f * 0.31 + s.start * 2) * looseT * 0.4 * loose;
        const p: V3 = [d.target.p[0], d.target.p[1] + turns * pitch * (1 - e), d.target.p[2]];
        out.parts.push({id: d.id, p, ry: d.target.ry, rot: turns * Math.PI * 2 * e, tilt: wob, loose, state: 'fix'});
        out.holdProp = {p: gripWorldOf(p, d.target.ry, gripP), hand: d.hand ?? 'R', k: 1, curl: 0.9, pinch: true};   // fingers on the head, driving it
        out.pinch = true;
      }
    }
    return out;
  }
  return {
    at,
    /** every part's fix-completion frame + event kind — schedule the kit's click SFX on these
     *  frames in the story's mix (snap = the snap-fit click, seated = screw fully home, click = slide home) */
    snapFrames: () => snapList,
    /** the full per-part schedule (start / align / fix / seated frames) */
    schedule: () => sched.map((s) => ({partId: s.d.id, startF: s.start, alignF: s.alignF, fixF: s.fixF, seatF: s.seatF})),
  };
}

/** a LOOSE screw on its own (not being driven): visible wobble + tilt for a screw that has
 *  been started but not tightened. `seed` keeps screws out of phase with each other. */
export function looseScrew(f: number, seed = 0, tilt = 0.16): {tiltX: number; tiltZ: number; loose: number} {
  return {tiltX: Math.sin(f * 0.85 + seed * 7.1) * tilt, tiltZ: Math.cos(f * 0.63 + seed * 3.7) * tilt * 0.7, loose: 1};
}

/* ================= PUBLIC API — assembly.ts =================
   createAssembly(parts: PartDesc[], opts?: {startF?, gap?}) ->
     { at(f, charP, facing?), snapFrames(), schedule() }
     PartDesc: { id, from {p, ry}, target {p, ry}, fix: 'slide'|'snap'|'screw',
                 grip?, hand?, startF?, moveDur?, slideAxis?, slideDist?,
                 screw?: {turns?, pitch?, looseTilt?, driveDur?} }
     AsmState: { parts: PartState[] {id, p, ry, rot, tilt, loose, state},
                 active, holdProp, pinch, ev[] {partId, kind} }  // ev fires on the exact frame
     looseScrew(f, seed?, tilt?) -> {tiltX, tiltZ, loose} for an untightened screw's wobble.
   The SFX click hook: snapFrames() returns the exact frame each fix lands — put the
   sfx tool's `click` on those frames in the story's mix, or watch at().ev live.

   Usage (in a story's stage.ts):
     const asm = createAssembly([
       {id: 'axle', from: {p: [0.5, 0.8, 0], ry: 0}, target: {p: [0, 0.3, 0], ry: 0}, fix: 'slide', slideAxis: [1, 0, 0]},
       {id: 'wheelScrew', from: {p: [0.7, 0.8, 0], ry: 0}, target: {p: [0.12, 0.3, 0], ry: 0}, fix: 'screw', screw: {turns: 3}},
     ], {startF: 120});
     const a = asm.at(f, hero.p, heroFacing);
     hero.holdProp = a.holdProp;   // + render each part at a.parts[i] (rot/tilt for screws)
   ============================================================ */
