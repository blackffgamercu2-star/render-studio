// Fire Oxen staging — 20 shots, one per script line, timed to the REAL N1 voice stem
// (80.804 s) through the whole-film speed graph in timeline.ts. Staging runs on the OLD
// (warped) clock: word beats use wl() = the word's local OLD frame, so the hook freeze
// and the 'light' DEAD-STOP plateau land exactly on the spoken words.
// Cast (kit library only): magee = Tian Dan (the commander), youngman = his lieutenant
// / the torch soldier, mechanic = the dressing soldier, man = blade soldier / gagged
// hero / rank leader, oldman = second blade soldier, preacher = the Yan commander.
// The dressing checklist is REAL work: the silk is a createGrip prop (both hands:
// fetch -> carry -> drape), the horn blades are two createAssembly slide parts, the
// reed bundle is a second createGrip prop (fetch -> carry -> tie at the tail).
// World (world.tsx): wall along z=-6 (top y=4.55 — wall-top people ride inCar, the
// Trojan Horse pattern), yard z>-5, field z -8..-32, Yan camp z -35..-46.
// The visual engine: the herd's `lit` values IGNITE in a wave (burst), then the whole
// herd RUNS (charge) — counts and flames accumulate, nothing resets between shots.
import {TOTAL, shotAt, T, S, cl, sm01, warp, SHOT_REAL, type V3} from '../../engine/core/clock';
import {autoGaze, pathAt, type Key} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import {createGrip} from '../../engine/chars/grip';
import {createAssembly, type PartState} from '../../engine/chars/assembly';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {OxP} from './world';
import {HORN_TIP_L, HORN_TIP_R} from './world';
import type {FxEv} from './fx';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number;
  fx: FxEv[]; oxen: OxP[]; silkP: {p: V3; ry: number; draped: boolean} | null; reedsP: {p: V3; ry: number; up: boolean} | null;
  bladesP: PartState[]; gags: V3[]; gateOpen: number; chaos: number; banners: number};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wl = (shot: string, word: string, n = 1) => Math.round((warp(T(shot, word, n)) - warp(SHOT_REAL[shot])) * 30);
const hash = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const faceTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
/** position + cumulative travelled distance along a pathAt key track (walkDist source) */
const track = (keys: Key[], lf: number) => {
  const [x, z] = pathAt(keys, lf);
  let d = 0, px = keys[0][1], pz = keys[0][2];
  const end = Math.min(lf, keys[keys.length - 1][0]);
  for (let g = keys[0][0] + 1; g <= end; g++) { const q = pathAt(keys, g); d += Math.hypot(q[0] - px, q[1] - pz); px = q[0]; pz = q[1]; }
  return {p: [x, 0, z] as V3, dist: d, moving: lf > keys[0][0] && lf < keys[keys.length - 1][0]};
};
const WALL_Y = 4.55;

// ---- the dressing checklist: grip + assembly props (absolute staging frames) ----
const HERO_OX: V3 = [0, 0, 2];
const silkGrip = createGrip({id: 'silk', grip: {o: [0, 0.04, 0]}, rest: {p: [1.35, 0.7, 3.6], ry: 0.3}, hand: 'both',
  reachF: S('silk') + 14, reachDur: 10, graspDur: 6, liftDur: 10, carryOff: [0, 0.6, 0.3],
  placeAt: S('silk') + 56, placeP: [0.02, 1.66, 2.0], placeRy: 0, placeDur: 12});
const reedsGrip = createGrip({id: 'reeds', grip: {o: [0, 0.12, 0]}, rest: {p: [-1.7, 0.16, 3.3], ry: 0.2}, hand: 'R',
  reachF: S('reeds') + 16, reachDur: 10, graspDur: 6, liftDur: 10, carryOff: [0.17, 0.55, 0.22],
  placeAt: S('reeds') + 72, placeP: [-1.02, 1.44, 2.0], placeRy: 0, placeDur: 12});
const tipWorld = (t: V3): V3 => [HERO_OX[0] + t[0], t[1], HERO_OX[2] + t[2]];
const bladeAsmL = createAssembly([
  {id: 'bladeL', from: {p: [1.7, 1.0, 2.95], ry: 0}, target: {p: tipWorld(HORN_TIP_L), ry: 0}, fix: 'slide',
   slideAxis: [0.72, 0.5, 0.34], slideDist: 0.22, grip: {o: [0, 0, 0]}, moveDur: 8},
], {startF: S('blades') + 8});
const bladeAsmR = createAssembly([
  {id: 'bladeR', from: {p: [1.7, 1.0, 1.05], ry: 0}, target: {p: tipWorld(HORN_TIP_R), ry: 0}, fix: 'slide',
   slideAxis: [0.72, 0.5, -0.34], slideDist: 0.22, grip: {o: [0, 0, 0]}, moveDur: 8},
], {startF: S('blades') + 8});
export const GRIP_CHECKS = [{grip: silkGrip, who: 'mechanic', hand: 'both' as const}, {grip: reedsGrip, who: 'mechanic', hand: 'R' as const}];

/** the war herd massed in the field (backs to the city, tails to camera): 14 oxen */
const HERD: {x: number; z: number; seed: number}[] = [
  {x: -6, z: -13.5}, {x: -3, z: -13.8}, {x: 0.8, z: -13.5}, {x: 3.6, z: -13.8}, {x: 6.4, z: -13.5},
  {x: -7, z: -16.2}, {x: -4, z: -16.5}, {x: -1, z: -16.2}, {x: 2, z: -16.5}, {x: 5, z: -16.2}, {x: 7.5, z: -16.5},
  {x: -5, z: -18.8}, {x: 0, z: -19.1}, {x: 5, z: -18.8},
].map((h, i) => ({...h, seed: i + 1}));
const herdOx = (h: {x: number; z: number; seed: number}, o: Partial<OxP> = {}): OxP =>
  ({p: [h.x, 0, h.z], ry: Math.PI / 2 + (hash(h.seed, 8) - 0.5) * 0.16, pose: 'stand', silk: true, blades: true, reeds: true, seed: h.seed, ...o});
/** ignition order across the herd (a wave by hash rank) */
const igniteRank = (seed: number) => Math.floor(hash(seed, 17) * 10);

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, len = s.len, P: PersonP[] = [];
  let oxen: OxP[] = [], fx: FxEv[] = [], gags: V3[] = [];
  let silkP: Stage['silkP'] = null, reedsP: Stage['reedsP'] = null, bladesP: PartState[] = [];
  let gateOpen = 0, chaos = 0, banners = 0;
  const A = S(s.name);
  const dressed: Partial<OxP> = {silk: true, blades: true, reeds: true};
  switch (s.name) {
    case 'hook': {
      // F-punch teaser: one dressed ox from behind, its tail catching fire on "fire"
      const fireF = wl('hook', 'fire'), looseF = wl('hook', 'loose');
      const lit = cl((lf - fireF) / 9);
      oxen = [{p: [0.5, 0, -17], ry: -Math.PI / 2, pose: 'stand', ...dressed, lit, seed: 21,
        headToss: cl((lf - looseF) / 14) * 0.7, phase: lf * 0.06}];
      P.push({who: 'magee', p: [-1.7, 0, -15.6], ...seq(lf, [[0, 'idle', 'determined'], [looseF, 'present', 'smug']]), emo: 1.0, breath: 0.4, gaze: [0.5, 1.4, -18]});
      fx = [{kind: 'ring', p: [0.5, 0, -18.3], t0: A + fireF, max: 2.4, dur: 15},
            {kind: 'embers', p: [0.5, 1.7, -18.3], t0: A + fireF, dur: 46, n: 10}];
      break;
    }
    case 'title': {
      // the last city of Qi: wall, towers, three silhouettes on the wall top
      P.push({who: 'magee', p: [3, WALL_Y, -6], act: 'idle', expr: 'determined', inCar: true, emo: 0.6, gaze: [0, 1, -30], breath: 0.4});
      P.push({who: 'man', p: [-6, WALL_Y, -6], act: 'idle', expr: 'neutral', inCar: true, bg: true, gaze: [0, 1, -30]});
      P.push({who: 'youngman', p: [-8.5, WALL_Y, -6], act: 'idle', expr: 'neutral', inCar: true, bg: true, gaze: [0, 1, -30]});
      break;
    }
    case 'siege': {
      // inside: hunger. Citizens slumped, two thin oxen grazing the empty pen
      P.push({who: 'oldman', p: [-2.5, 0, 5.5], act: 'idle', expr: 'tired', sitT: 1, emo: 0.7, breath: 0.25, gaze: [-2.5, 0.6, 0]});
      P.push({who: 'woman', p: [0.6, 0, 6.6], act: 'idle', expr: 'sad', emo: 0.8, breath: 0.3, gaze: [0.6, 0.8, 0]});
      P.push({who: 'kid', p: [2.9, 0, 5.3], act: 'idle', expr: 'sad', sitT: 1, emo: 0.8, gaze: [0, 0.8, 6]});
      P.push({who: 'mechanic', p: [-4.2, 0, 4.2], act: 'idle', expr: 'tired', emo: 0.6, chestLean: 0.1, gaze: [0, 0.7, 5]});
      oxen = [{p: [-3, 0, 8.2], ry: 0.4, pose: 'graze', seed: 31, scale: 0.94},
              {p: [3.2, 0, 8.6], ry: -0.7, pose: 'graze', seed: 32, scale: 0.92}];
      break;
    }
    case 'wallwalk': {
      // Tian Dan walks the wall at night (walkDist gait), looking down over the camp
      const k: Key[] = [[0, -6, -6], [100, 3.5, -6]];
      const t = track(k, lf);
      P.push({who: 'magee', p: [t.p[0], WALL_Y, -6], act: lf < 100 ? 'walk' : 'idle', expr: 'determined', inCar: true,
        walkDist: t.dist, neckPitch: -0.3, neckYaw: 0.2, emo: 0.7, breath: 0.5, gaze: [0, 0.5, -38]});
      break;
    }
    case 'panic': {
      // the idea, spoken on the wall top: "Men cannot break that camp. But panic can."
      const menF = wl('panic', "'Men"), panicF = wl('panic', 'panic');
      P.push({who: 'magee', p: [1.5, WALL_Y, -6], ...seq(lf, [[0, 'idle', 'worried'], [menF, 'present', 'determined'], [panicF, 'point', 'smug']]),
        talk: lf >= menF, inCar: true, emo: 1.0, breath: 0.4, gaze: lf >= panicF ? [0, 1, -38] : [0.2, 1.2, -5.7]});
      P.push({who: 'youngman', p: [0.2, WALL_Y, -5.6], act: 'idle', expr: 'worried', inCar: true, emo: 0.8, gaze: [1.5, 1.3, -6]});
      break;
    }
    case 'collect': {
      // every ox in the city, gathered in the yard — the herd COUNTED as it forms
      for (let i = 0; i < 4; i++) {
        const k: Key[] = [[6 + i * 6, 11 - i * 0.5, 8 - i * 1.2], [92, 4 - i * 0.8, 5.5 - i * 0.6]];
        const t = track(k, lf);
        oxen.push({p: t.p, ry: -Math.PI / 2 + 0.3, pose: lf > 6 + i * 6 && lf < 92 ? 'walk' : 'stand', phase: t.dist * 1.65, seed: 40 + i});
      }
      const rest: [number, number, string][] = [[-5, 6.5, 'graze'], [-2, 8.3, 'stand'], [0.5, 6.8, 'graze'], [5.5, 8, 'stand'], [-6.5, 8.8, 'stand'], [7, 6.2, 'graze']];
      rest.forEach(([x, z, pose], i) => oxen.push({p: [x, 0, z], ry: hash(i, 41) * 1.2 - 0.6, pose: pose as OxP['pose'], seed: 50 + i}));
      P.push({who: 'mechanic', p: [4.6, 0, 3.6], act: 'present', expr: 'proud', emo: 0.8, gaze: [4, 1, 6]});
      P.push({who: 'man', p: [-3.4, 0, 5.6], act: 'idle', expr: 'neutral', emo: 0.5, gaze: [0, 1.2, 6.5]});
      P.push({who: 'magee', p: [0, 0, 0.2], act: 'present', expr: 'proud', emo: 0.9, gaze: 'cam'});
      fx = [{kind: 'dust', p: [5, 0, 5.5], t0: A + 30, dur: 14}, {kind: 'dust', p: [8.5, 0, 7], t0: A + 58, dur: 14}];
      break;
    }
    case 'silk': {
      // CHECKLIST 1 — the red silk: the mechanic fetches the folded cloth from the
      // crate (both hands), carries it to the hero ox and DRAPES it over its back
      oxen = [{p: HERO_OX, ry: 0, pose: 'stand', seed: 60}];
      const k: Key[] = [[0, 2.1, 4.3], [14, 1.78, 3.88], [40, 1.78, 3.88], [54, 0.98, 2.2], [68, 0.98, 2.2], [82, 1.55, 3.15]];
      const t = track(k, lf);
      const mech: PersonP = {who: 'mechanic', p: t.p, act: t.moving ? 'walk' : 'idle', expr: 'determined', walkDist: t.dist, emo: 0.8,
        gaze: lf < 40 ? [1.35, 0.75, 3.6] : [0.02, 1.5, 2.0]};
      const fA = faceTo(t.p, [1.35, 0, 3.6]), fB = faceTo(t.p, [0.02, 0, 2.0]);
      const facing = lf < 38 ? fA : lf > 46 ? fB : lerp(fA, fB, (lf - 38) / 8);
      const g = silkGrip.at(f, t.p, facing);
      if (g.holdProp) { mech.holdProp = g.holdProp; mech.fingerL = g.curl; mech.fingerR = g.curl; }
      silkP = {p: g.p, ry: g.ry, draped: f >= S('silk') + 62};
      P.push(mech);
      P.push({who: 'magee', p: [-1.9, 0, 3.5], act: 'idle', expr: 'smug', emo: 0.7, gaze: [0, 1.3, 2]});
      fx = [{kind: 'dust', p: [0.02, 0, 2], t0: S('silk') + 68, dur: 10}];
      break;
    }
    case 'blades': {
      // CHECKLIST 2 — blades on the horns: two soldiers, two createAssembly slides,
      // one per horn, landing together (the clicks land at S+50 for the SFX)
      oxen = [{p: HERO_OX, ry: 0, pose: 'stand', silk: true, seed: 60}];
      const mk = (who: PersonP['who'], p: V3, asm: ReturnType<typeof createAssembly>): PersonP => {
        const per: PersonP = {who, p, act: 'idle', expr: 'determined', emo: 0.85, gaze: [1.16, 1.35, 2]};
        const a = asm.at(f, p, faceTo(p, [1.16, 0, 2]));
        if (a.holdProp) { per.holdProp = a.holdProp; per.fingerR = a.holdProp.curl; }
        bladesP = [...bladesP, ...a.parts];
        return per;
      };
      P.push(mk('man', [2.4, 0, 3.3], bladeAsmL));
      P.push(mk('oldman', [2.4, 0, 0.7], bladeAsmR));
      P.push({who: 'mechanic', p: [-1.3, 0, 1.1], act: 'idle', expr: 'neutral', emo: 0.5, gaze: [0.6, 1.2, 2]});
      fx = [{kind: 'dust', p: [1.3, 0, 2], t0: S('blades') + 50, dur: 9}];
      break;
    }
    case 'reeds': {
      // CHECKLIST 3 — the oil-soaked reeds: fetched from the pile by the oil pot,
      // carried round the ox and tied at the tail (grip place at S+72..S+84)
      oxen = [{p: HERO_OX, ry: 0, pose: 'stand', silk: true, blades: true, seed: 60}];
      const k: Key[] = [[0, -2.5, 4.1], [16, -1.98, 3.4], [42, -1.98, 3.4], [66, -1.78, 2.72], [84, -1.78, 2.72], [98, -2.35, 3.35]];
      const t = track(k, lf);
      const mech: PersonP = {who: 'mechanic', p: t.p, act: t.moving ? 'walk' : 'idle', expr: 'determined', walkDist: t.dist, emo: 0.8,
        gaze: lf < 42 ? [-1.7, 0.3, 3.3] : [-1.02, 1.3, 2.0]};
      const fA = faceTo(t.p, [-1.7, 0, 3.3]), fB = faceTo(t.p, [-1.02, 0, 2.0]);
      const facing = lf < 40 ? fA : lf > 50 ? fB : lerp(fA, fB, (lf - 40) / 10);
      const g = reedsGrip.at(f, t.p, facing);
      if (g.holdProp) { mech.holdProp = g.holdProp; mech.fingerR = g.curl; }
      reedsP = {p: g.p, ry: g.ry, up: !(g.phase === 'rest' || g.phase === 'reach' || g.phase === 'grasp')};
      P.push(mech);
      P.push({who: 'man', p: [-0.4, 0, 3.6], act: 'idle', expr: 'neutral', emo: 0.5, gaze: [-1.5, 0.8, 2.6]});
      break;
    }
    case 'tunnels': {
      // the darkest hour: digging at the tunnel mouths, the commander watching
      const dig = Math.floor(lf / 10) % 2 === 0;
      P.push({who: 'man', p: [5.6, 0, -7.6], act: dig ? 'pull' : 'present', expr: 'determined', emo: 0.8, gaze: [7, 0.5, -11.5]});
      P.push({who: 'shopper2', p: [8.4, 0, -7.8], act: dig ? 'present' : 'pull', expr: 'determined', emo: 0.7, gaze: [7, 0.5, -11.5]});
      P.push({who: 'magee', p: [0, 0, -8.4], act: 'idle', expr: 'determined', neckPitch: -0.35, emo: 0.8, breath: 0.4, gaze: [7, 0.4, -11.5]});
      oxen = [{p: [-7, 0, -15.5], ry: Math.PI / 2, pose: 'stand', seed: 61}, {p: [-5.1, 0, -16.6], ry: Math.PI / 2 + 0.2, pose: 'stand', seed: 62}];
      fx = [{kind: 'dust', p: [6.4, 0, -9.3], t0: A + 20, dur: 12}, {kind: 'dust', p: [6.4, 0, -9.3], t0: A + 52, dur: 12}];
      break;
    }
    case 'gagged': {
      // five thousand silent men — the front rank in ECU: sticks between their teeth
      const rank: [PersonP['who'], number, number][] = [['man', 0, 3.4], ['shopper2', -1.35, 3.95], ['oldman', 1.35, 3.95], ['youngman', -2.7, 4.5]];
      for (const [who, x, z] of rank) {
        P.push({who, p: [x, 0, z], act: 'idle', expr: 'determined', emo: 0.95, breath: 0.3, gaze: 'cam'});
        gags.push([x, 1.33, z]);
      }
      P.push({who: 'magee', p: [-3.8, 0, 2.4], act: 'idle', expr: 'determined', emo: 0.85, gaze: [0, 1.2, 3.6]});
      oxen = [-3.6, -1.2, 1.4, 3.8].map((x, i) => ({p: [x, 0, 0.4] as V3, ry: -Math.PI / 2 + (hash(i, 63) - 0.5) * 0.2, pose: 'stand' as const, ...dressed, seed: 70 + i}));
      break;
    }
    case 'hand': {
      // the whole army holds its breath; on the wall, Tian Dan raises his hand
      const raiseF = wl('hand', 'raised');
      P.push({who: 'magee', p: [2.2, WALL_Y, -6], ...seq(lf, [[0, 'idle', 'determined'], [raiseF, 'point', 'determined']]),
        pointUp: lf >= raiseF, inCar: true, emo: 1.0, breath: 0.3, gaze: [0, 1, -20]});
      oxen = HERD.map((h) => herdOx(h, {phase: lf * 0.05}));
      const rank: [PersonP['who'], number][] = [['man', -2.4], ['shopper2', 0], ['oldman', 2.4]];
      for (const [who, x] of rank) { P.push({who, p: [x, 0, -10.6], act: 'idle', expr: 'determined', emo: 0.9, breath: 0.25, gaze: [0, 1.2, -16]}); gags.push([x, 1.33, -10.6]); }
      break;
    }
    case 'light': {
      // DEAD-STOP: the warp plateau holds this shot's first frames frozen solid.
      // Then the torch touches the first tail — one flame in the dark.
      const lightF = wl('light', "'Light");
      oxen = HERD.map((h, i) => herdOx(h, {lit: i === 2 ? cl((lf - lightF) / 7) : 0}));
      P.push({who: 'youngman', p: [0.6, 0, -11.2], act: lf >= lightF ? 'pull' : 'idle', expr: 'determined', emo: 1.0, breath: 0.3, gaze: [0.8, 1.5, -13.5]});
      P.push({who: 'magee', p: [-3.5, WALL_Y, -6], act: 'point', pointUp: true, expr: 'determined', inCar: true, emo: 1.0, gaze: [0, 1, -20]});
      break;
    }
    case 'burst': {
      // THE IGNITION CASCADE: tails bloom into flame in a wave across the herd
      oxen = HERD.map((h) => {
        const lit = cl((lf - 4 - igniteRank(h.seed) * 3.2) / 7);
        return herdOx(h, {lit, headToss: lit * 0.55, phase: lf * (0.1 + hash(h.seed, 18) * 0.08)});
      });
      const rank: [PersonP['who'], number][] = [['man', -2.4], ['shopper2', 0], ['oldman', 2.4]];
      for (const [who, x] of rank) P.push({who, p: [x, 0, -10.6], act: 'idle', expr: 'shock', emo: 1.0, gaze: [0, 1.4, -15]});
      fx = [{kind: 'ring', p: [0.8, 0, -12.2], t0: A + 4, max: 3, dur: 16},
        ...[0, 1, 2, 3].map((i) => ({kind: 'embers' as const, p: [HERD[i * 3].x, 1.72, HERD[i * 3].z + 1.3] as V3, t0: A + 6 + i * 8, dur: 34, n: 12})),
        {kind: 'dust', p: [0, 0, -12.6], t0: A + 22, dur: 16}];
      break;
    }
    case 'charge': {
      // THE CHARGE: the herd thunders down the lane at the sleeping camp
      const run = (lf: number, sp: number) => 15.5 * sm01(cl(lf / (len * 0.94))) * sp;
      oxen = HERD.map((h) => {
        const sp = 0.88 + hash(h.seed, 19) * 0.3, d = run(lf, sp);
        return herdOx(h, {p: [h.x * (1 - 0.1 * cl(d / 15)), 0, h.z - d], pose: 'run', lit: 1, phase: lf * 0.34 * sp + h.seed, headToss: 0.25});
      });
      P.push({who: 'man', p: [-4, 0, -34.2], act: 'idle', expr: 'worried', bg: true, emo: 0.8, gaze: [0, 1.4, -20]});
      P.push({who: 'oldman', p: [4.5, 0, -34.4], act: 'idle', expr: 'worried', bg: true, emo: 0.8, gaze: [0, 1.4, -20]});
      P.push({who: 'magee', p: [2.2, WALL_Y, -6], act: 'point', expr: 'determined', inCar: true, emo: 0.9, gaze: [0, 1, -24]});
      fx = [...[0, 1, 2, 3, 4].map((i) => ({kind: 'dust' as const, p: [(hash(i, 71) - 0.5) * 9, 0, -18 - i * 3] as V3, t0: A + 10 + i * 22, dur: 15})),
        ...[0, 1, 2].map((i) => ({kind: 'embers' as const, p: [(i - 1) * 2.5, 1.72, -19 - i * 5.5] as V3, t0: A + 6 + i * 34, dur: 30, n: 12}))];
      break;
    }
    case 'nightmare': {
      // inside the camp: men jerk awake as the fire-monsters bear down on them
      const wake = (who: PersonP['who'], p: V3, t0: number, extra: Partial<PersonP> = {}) => {
        const sit = lf < t0 ? 1 : lf < t0 + 24 ? 1 - (lf - t0) / 24 : 0;
        P.push({who, p, act: 'idle', expr: lf < t0 ? 'tired' : 'shock', sitT: sit, emo: 1.0, breath: 0.6, gaze: [p[0], 1.6, -26], ...extra});
      };
      wake('man', [-2.4, 0, -38.4], 26);
      wake('oldman', [3.2, 0, -38.8], 40);
      const nmF = wl('nightmare', 'nightmare');
      P.push({who: 'preacher', p: [0.4, 0, -37.6], ...seq(lf, [[0, 'idle', 'tired'], [30, 'idle', 'shock'], [nmF, 'point', 'rage']]),
        sitT: lf < 18 ? 1 : lf < 42 ? 1 - (lf - 18) / 24 : 0, emo: 1.0, breath: 0.6, gaze: [0, 1.6, -26]});
      const bk = track([[0, -4.6, -37.2], [len, -4.9, -39.4]], lf);
      P.push({who: 'youngman', p: bk.p, act: 'walk', expr: 'shock', walkDist: bk.dist, emo: 1.0, gaze: [-4.6, 1.5, -26]});
      oxen = [-7, -3.5, 0, 3.5, 7].map((x, i) => ({p: [x, 0, -27.5 - cl(lf / len) * 2] as V3, ry: Math.PI / 2, pose: 'run' as const, ...dressed, lit: 1, phase: lf * 0.34 + i * 2, seed: 80 + i, headToss: 0.3}));
      fx = [{kind: 'dust', p: [0, 0, -30], t0: A + 10, dur: 22}];
      break;
    }
    case 'ran': {
      // the camp breaks: men flee between the tents, gear tips, banners tilt
      chaos = cl((lf - 18) / 50);
      const flee = (who: PersonP['who'], k: Key[], expr: PersonP['expr']) => {
        const t = track(k, lf);
        P.push({who, p: t.p, act: t.moving ? 'walk' : 'idle', expr, walkDist: t.dist, emo: 1.0, gaze: [t.p[0], 1.2, t.p[2] - 6]});
      };
      flee('man', [[0, -3, -37], [120, -3.4, -47]], 'shock');
      flee('oldman', [[0, 2.5, -38], [125, 3.4, -47]], 'shock');
      // flee paths thread the GAPS between the tent footprints (PS-checked):
      // youngman dashes west of tent 1, shopper2 east of tent 3
      flee('youngman', [[0, -6, -38.2], [30, -9.4, -38.6], [150, -11.2, -46.5]], 'shock');
      flee('shopper2', [[0, 6, -38.5], [26, 9.0, -39.2], [150, 11.2, -46.8]], 'shock');
      // the commander points at the herd until lf 100, then runs for the west gap
      { const t = track([[0, 0.4, -37.6], [100, 0.4, -37.6], [128, -3.4, -38.4], [len, -4.3, -46.4]], lf);
        P.push({who: 'preacher', p: t.p, act: lf < 100 ? 'point' : (t.moving ? 'walk' : 'idle'), expr: lf < 100 ? 'rage' : 'shock',
          walkDist: t.dist, emo: 1.0, gaze: lf < 100 ? [0, 1.4, -30] : [-3.2, 1.2, -48]}); }
      oxen = [0, 1, 2, 3].map((i) => {
        const x = lerp(9.5, -9.5, cl((lf - i * 9) / (len * 0.8)));
        return {p: [x, 0, -33 - i * 0.9] as V3, ry: Math.PI, pose: 'run' as const, ...dressed, lit: 1, phase: lf * 0.34 + i * 3, seed: 90 + i, headToss: 0.3};
      });
      fx = [{kind: 'dust', p: [-3, 0, -40], t0: A + 15, dur: 14}, {kind: 'dust', p: [3, 0, -41], t0: A + 35, dur: 14}, {kind: 'dust', p: [0, 0, -38], t0: A + 55, dur: 14}];
      break;
    }
    case 'silent': {
      // THE SECOND WAVE: rank on rank of Qi soldiers walk out of the dust — silent,
      // sticks still in their teeth, while two burnt-out oxen straggle past
      const adv = (who: PersonP['who'], x: number, z0: number, gag: boolean) => {
        const t = track([[0, x, z0], [len, x, z0 - 4.6]], lf);
        P.push({who, p: t.p, act: 'walk', expr: 'determined', walkDist: t.dist, emo: 0.9, breath: 0.3, gaze: [x, 1.3, z0 - 12]});
        if (gag) gags.push([t.p[0], 1.33, t.p[2]]);
      };
      adv('man', -2.4, -13, true); adv('shopper2', 0, -13.2, true); adv('oldman', 2.4, -13, true);
      adv('youngman', -3.6, -14.8, true); adv('mechanic', -1.2, -15, true); adv('rancher', 1.2, -15, false); adv('cop', 3.6, -14.8, false);
      oxen = [{p: [-8.5, 0, -19 - cl(lf / len) * 2], ry: Math.PI / 2, pose: 'walk', ...dressed, lit: 0.5, phase: lf * 0.15, seed: 95},
              {p: [8.5, 0, -20 - cl(lf / len) * 2], ry: Math.PI / 2, pose: 'walk', ...dressed, lit: 0.4, phase: lf * 0.15 + 2, seed: 96}];
      fx = [{kind: 'dust', p: [-3, 0, -11.8], t0: A + 2, dur: 44}, {kind: 'dust', p: [3, 0, -11.8], t0: A + 2, dur: 44}];
      break;
    }
    case 'dawn': {
      // DAWN: the gates of Jimo swing open, the banners rise, soldiers walk out
      gateOpen = sm01(cl((lf - 15) / 60));
      banners = sm01(cl((lf - 40) / 50));
      chaos = 1;
      P.push({who: 'magee', p: [2.2, WALL_Y, -6], act: 'present', expr: 'proud', inCar: true, emo: 0.9, breath: 0.5, gaze: [0, 1, -24]});
      const march = (who: PersonP['who'], x: number, delay: number) => {
        const t = track([[delay, x, 2.5], [len, x * 1.6, -13.5]], lf);
        P.push({who, p: t.p, act: t.moving ? 'walk' : 'idle', expr: 'happy', walkDist: t.dist, emo: 0.7, gaze: [x * 1.6, 1.1, -16]});
      };
      march('man', -0.7, 20); march('youngman', 0.35, 34); march('shopper2', 0.95, 48);
      oxen = [{p: [-6, 0, -15], ry: 0.5, pose: 'graze', ...dressed, seed: 97},
              {p: [4.5, 0, -16.5], ry: -0.4, pose: 'graze', ...dressed, seed: 98},
              {p: [8.5, 0, -14], ry: 2.6, pose: 'stand', ...dressed, seed: 99}];
      fx = [{kind: 'ring', p: [0, 0, -6], t0: A + wl('dawn', 'gates'), max: 3.4, dur: 20}];
      break;
    }
    case 'callback': {
      // callback: the commander alone on the wall over the quiet field. Nobody speaks.
      gateOpen = 1; banners = 1; chaos = 1;
      P.push({who: 'magee', p: [2.2, WALL_Y, -6], act: 'idle', expr: 'proud', inCar: true, emo: 0.75, breath: 0.7, neckPitch: -0.12, gaze: 'cam'});
      oxen = [{p: [3.5, 0, -15.5], ry: 0.8, pose: 'graze', ...dressed, seed: 99}];
      break;
    }
  }
  autoGaze(P, []);
  // the Jimo world lives at map offset (-300, +300) — a pocket with no downtown /
  // grocery solids (the U4 registry merges every kit world; see 17_straw_boats)
  const sh = (v: V3): V3 => [v[0] - 300, v[1], v[2] + 300];
  for (const p of P) { p.p = sh(p.p); if (Array.isArray(p.gaze)) p.gaze = sh(p.gaze as V3); if (p.holdProp) p.holdProp = {...p.holdProp, p: sh(p.holdProp.p)}; }
  for (const o of oxen) o.p = sh(o.p);
  for (const e of fx) e.p = sh(e.p);
  for (let i = 0; i < gags.length; i++) gags[i] = sh(gags[i]);
  if (silkP) silkP = {...silkP, p: sh(silkP.p)};
  if (reedsP) reedsP = {...reedsP, p: sh(reedsP.p)};
  bladesP = bladesP.map((b) => ({...b, p: sh(b.p)}));
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, fx, oxen, silkP, reedsP, bladesP, gags, gateOpen, chaos, banners};
}
