// ENGINE camera/takes_api: the types a story uses to write its camera TAKES (see camera.ts for how they run).
import type {V3} from '../core/clock';
export type Size = 'ECU' | 'CU' | 'MCU' | 'MS' | 'FS' | 'WS' | 'EWS';
export type Setup = {
  at: number;            // real seconds (absolute) of the cut into this setup; 0 / first = shot start
  sub: string[]; size: Size;
  az: number; el: number; fov: number;   // camera direction from the subject (deg; az 0 = camera on +z looking -z), vertical fov
  push?: number;         // subject scale at the end of the setup (1.1 = 10 % bigger)
  arc?: number; crane?: number; fov1?: number; roll?: number; roll1?: number;
  ease?: 'io' | 'lin' | 'out' | 'in';
  settle?: [number, number];   // quick ease-out push at the cut: [start scale deficit, seconds] (reference: shots open on a short push)
  sx?: number; sy?: number;    // screen placement shift of the framing rect (NDC)
  pan?: boolean;         // keep the position of the setup start, only re-aim at the subject
  ecu?: boolean;         // intentional crop (checker exempt for the head box)
  occOK?: boolean;       // intentional overlap (a row of cars shot down its length)
  dof?: number;          // override blur at infinity (px @1080)
  track?: number;        // subject smoothing half-window in frames (default 10 = +-0.33 s)
  smooth?: number;       // operator smoothing half-window in frames (default 5; 0 for snap moves)
  why?: string;
  // ---- continuous takes (v4): how the camera travels INTO this key from the previous key of the take ----
  move?: Move; lead?: number; dur?: number; bump?: number; blur?: number;
  // ---- transitions vocabulary (U4b): what kind of transition this key IS ----
  // Set by the helper constructors below (occluderWipe / doorwayPass / whipTo /
  // cutOnActionTake / hookZoom) — never by hand. 'wipe' keys travel with move:'wipe';
  // the others are metadata the tools/checkers read (the cut itself is the take
  // boundary, as always). `occluder` names the subject that fills the frame at a
  // wipe's midpoint (a 'char'/'cart:N'/'prop:…' subject string, staged between
  // the camera and the scene — the framing checker's <5-frame passing-occlusion
  // rule is exactly this device).
  transition?: 'wipe' | 'doorway' | 'action' | 'hook';
  occluder?: string;
};
export type Move = 'arc' | 'pullpush' | 'pan' | 'dolly' | 'whip' | 'wipe';
const U = (at: number, sub: string | string[], size: Size, az: number, el: number, fov: number, o: Partial<Setup> = {}): Setup =>
  ({at, sub: Array.isArray(sub) ? sub : [sub], size, az, el, fov, ...o});
export const K = U;   // a key of a take (same signature as a setup)
export {U};
export type Take = {name: string; keys: Setup[]; why?: string};

// ============================================================================
// TRANSITIONS VOCABULARY (U4b) — first-class helpers a story's takes.ts calls.
// The user's law: THE CAMERA MUST NEVER CROSS A WALL. Wherever a move would
// cross one, the take uses a TRANSITION instead — one of these. All of them
// respect the kit's laws: cuts land only on line/clause boundaries (every
// helper's `at` is a line start or clause time, e.g. T('shot','word')), the
// camera is solved from subjects + shot sizes (never raw coordinates), and
// nothing freezes except the deliberate dead-stop (effect.md).
// ============================================================================

/** WHIP-TO-SUBJECT — a fast whip pan that lands framed on the new subject.
 *  Formalises the kit's in-take whip (camera.ts already solves move:'whip'
 *  with motion blur): the travel into THIS key is the whip; it lands with the
 *  usual settle-punch. Use on a turn word / a clause boundary, never mid-word.
 *    K(R.shot, 'goldman', 'MS', 20, 6, 40)                       // from here…
 *    whipTo(T('shot','copied'), 'cart:0', 'FS', -30, 10, 44)     // …whip to this
 *  `o.dir` (-1|1) only picks the whip's swing side for the blur streak. */
export const whipTo = (at: number, sub: string | string[], size: Size, az: number, el: number, fov: number,
  o: Partial<Setup> & {dur?: number} = {}): Setup =>
  U(at, sub, size, az, el, fov, {move: 'whip', dur: 0.3, blur: 9, smooth: 2, push: 1.05, ...o});

/** OCCLUDER WIPE — the camera travels BEHIND a foreground occluder (pillar /
 *  cart / doorframe / a passing figure) that fills the frame; the reframing
 *  hides inside the wipe. This key IS the destination framing: it travels in
 *  with move:'wipe' (fast dolly + blur peaking mid-travel, like a whip but
 *  through space). STAGE the occluder so it crosses/fills the frame at the
 *  move's midpoint — name it in `o.occluder` so the intent is on record.
 *  The checker already excuses a passing occlusion < 5 frames as a wipe;
 *  longer reads as OCCL and fails, so keep the occluder MOVING (a walker, a
 *  pushed cart) or the travel short (default dur 0.5 s).
 *    occluderWipe(T('aisle','then'), 'goldman', 'MCU', 10, 4, 40, {occluder: 'cart:1'}) */
export const occluderWipe = (at: number, sub: string | string[], size: Size, az: number, el: number, fov: number,
  o: Partial<Setup> & {occluder: string; dur?: number} = {occluder: ''}): Setup =>
  U(at, sub, size, az, el, fov, {move: 'wipe', dur: 0.5, blur: 7, smooth: 2, transition: 'wipe', ...o});

/** DOORWAY PASS — the camera travels to a doorway/threshold and STOPS; a CUT
 *  takes us inside. Never through the wall/door plane (that is the glitch the
 *  user banned). Returns a TAKE PAIR to spread into TAKES: the outside take
 *  ends on the doorway framing (its last key gets transition:'doorway' and
 *  no push — it arrives and stops), the inside take opens already inside.
 *  Both keys are ordinary subject keys (frame the door prop / the person at
 *  the threshold outside; the room's subject inside).
 *    ...doorwayPass('enter', 'goldman',
 *        K(R.enter, 'prop:door', 'FS', 0, 6, 44),                 // outside, stops at the threshold
 *        K(R.inside, 'goldman', 'MS', 15, 5, 40, {push: 1.06}))   // inside, new take
 *  `inside.at` must be the NEXT line/clause boundary after `outside`'s beat. */
export const doorwayPass = (name: string, outside: Setup, inside: Setup, why?: string): Take[] => [
  {name, keys: [{...outside, push: 1.0, transition: 'doorway'}], why: why ?? 'doorway pass: stop at the threshold'},
  {name: name + '_in', keys: [{...inside, transition: 'doorway'}], why: why ?? 'doorway pass: cut to inside'},
];

/** CUT-ON-ACTION — a hard CUT placed mid-gesture exactly on a clause
 *  boundary, matched on the action: the gesture starts in the outgoing take
 *  and completes in this one (same subject, same gesture phase, new angle /
 *  size). Returns a whole Take to spread into TAKES. The key's `at` MUST be
 *  the clause boundary where the gesture's accent lands (a hand hitting the
 *  handle, a foot planting) — the cut hides in the movement, per camera.md
 *  law 4 the gesture accent and the clause boundary are the same instant.
 *    cutOnActionTake('grab', K(T('build','clicked'), 'arms:mechanic', 'CU', 5, 3, 38))   // one element of TAKES */
export const cutOnActionTake = (name: string, key: Setup, why?: string): Take =>
  ({name, keys: [{...key, settle: [0, 0.01], transition: 'action'}], why: why ?? 'cut on action at the clause boundary'});

/** HOOK ZOOM — a fast punch-in landing ON the hook word: a short hard dolly
 *  (0.45 s) with an overshoot push and the settle-punch, so the frame slams
 *  onto the subject as the word lands. Pair it with a FLASHES entry and a
 *  KICKS entry at the same instant (effect.md device 5, the CapCut punch).
 *  `at` is the hook word's time; the travel LEADS it by `lead` (default
 *  0.15 s) so the landing — not the travel — is on the word.
 *    hookZoom(T('hook','wheels'), 'cart:0', 'CU', 0, 4, 38) */
export const hookZoom = (at: number, sub: string | string[], size: Size = 'CU', az = 0, el = 4, fov = 38,
  o: Partial<Setup> = {}): Setup =>
  U(at, sub, size, az, el, fov, {move: 'dolly', dur: 0.45, lead: 0.15, push: 1.18, settle: [0.16, 0.35], smooth: 2, transition: 'hook', ...o});
export type Kick = {t: number; a: number; z: number};
export type Whip = {t: number; s: number};
export type Flash = {t: number; a: number};
/** named set props the camera can frame: centre, radius or [half-width, half-height, half-depth] */
export type Props = Record<string, [V3, number | V3]>;
