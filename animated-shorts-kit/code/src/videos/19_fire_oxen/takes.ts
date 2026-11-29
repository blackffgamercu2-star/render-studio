// Fire Oxen camera — every key anchored to SHOT_REAL / T(shot, word) so moves land
// on the REAL N1 voice words. E-H language mapped per effect.md: hook = F punch,
// dressing = tight work coverage of the grip/assembly checklist, light = G dead air
// (the warp plateau IS the dead-stop; the camera holds with it), burst = the cascade
// seen OVER the wall from the yard side, charge = ground-level side track, silent =
// the second wave walking INTO the lens, dawn/callback = wide + slow push.
// WALL LAW: yard scenes are filmed from inside the yard (az near 0 = camera on the
// +z/city side), field scenes from the field — no take ever crosses the wall.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {
  heroOx: [[-300, 1.2, 302], [2.6, 1.8, 2.6]],
  heroHead: [[-298.8, 1.4, 302], [1.3, 1.1, 1.3]],
  hookOx: [[-299.5, 1.2, 283], [2.6, 1.8, 2.6]],
  wallWide: [[-300, 2.2, 294], [5.5, 2.3, 1.5]],
  gateWide: [[-300, 2.0, 294], [4.5, 2.1, 1.5]],
  yardMid: [[-299.5, 1.0, 304.5], [4.5, 2.0, 3.5]],
  tunnelMound: [[-293, 0.9, 285.2], [2.6, 1.0, 1.6]],
  herdWide: [[-300, 1.2, 284], [5.5, 1.8, 4.5]],
  herdMid: [[-300, 1.2, 276], [12.5, 2.4, 6.5]],
  campMid: [[-300, 1.2, 262], [6.0, 1.8, 4.5]],
};
export const TAKES: Take[] = [
  {name: 'hook', why: 'F-punch teaser: Tian Dan + the dressed ox from behind; hook-zoom onto the tail as it catches on "fire" (field-side camera — the wall stays BEHIND the subjects)', keys: [
    K(R.hook, ['magee', 'prop:hookOx'], 'FS', 205, 7, 44, {push: 1.05}),
    K(T('hook', 'fire'), 'prop:hookOx', 'MCU', 232, 5, 40, {move: 'dolly', lead: 0.15, dur: 0.45, push: 1.18, settle: [0.16, 0.35], smooth: 2})]},
  {name: 'title', why: 'the last city of Qi from the field: wall, towers, three silhouettes on top', keys: [
    K(R.title, 'prop:wallWide', 'WS', 180, 13, 46, {push: 1.03})]},
  {name: 'siege', why: 'hunger inside: a slow track along the slumped citizens', keys: [
    K(R.siege, ['oldman', 'woman'], 'FS', 12, 6, 44, {push: 1.03, track: 5}),
    K(T('siege', 'hope'), 'woman', 'MS', 24, 6, 42, {move: 'arc', lead: 0.3, dur: 0.9, push: 1.05})]},
  {name: 'wallwalk', why: 'E-track along the wall top with the commander, the enemy camp below his gaze', keys: [
    K(R.wallwalk, 'magee', 'MS', 185, 3, 42, {push: 1.02, track: 5})]},
  {name: 'panic', why: 'the idea on the wall top: two-shot, then in on Tian Dan as "panic" lands', keys: [
    K(R.panic, ['magee', 'youngman'], 'FS', 190, 5, 44, {push: 1.04}),
    K(T('panic', 'panic'), 'magee', 'MCU', 178, 5, 40, {move: 'dolly', lead: 0.3, dur: 0.8, push: 1.09})]},
  {name: 'collect', why: 'the herd forms in the yard — a high crane wide to COUNT the oxen, then the commander in the yard with the herd behind him', keys: [
    K(R.collect, 'prop:yardMid', 'WS', 15, 16, 46, {push: 1.04}),
    K(T('collect', 'thousand'), 'magee', 'FS', 170, 5, 44, {move: 'arc', lead: 0.3, dur: 0.9, push: 1.05})]},
  {name: 'silk', why: 'checklist 1: the drape — side coverage of the carry, tight as the silk lands on the back', keys: [
    K(R.silk, 'mechanic', 'MS', 42, 6, 42, {push: 1.04, track: 4}),
    K(T('silk', 'dragons'), 'prop:heroOx', 'MCU', 58, 5, 40, {move: 'arc', lead: 0.3, dur: 0.9, push: 1.08})]},
  {name: 'blades', why: 'checklist 2: ECU work on the horns — both blades slide home in frame', keys: [
    K(R.blades, 'prop:heroHead', 'MCU', 55, 4, 40, {push: 1.05}),
    K(T('blades', 'horns'), 'prop:heroHead', 'CU', 64, 3, 38, {move: 'dolly', lead: 0.3, dur: 0.8, push: 1.1})]},
  {name: 'reeds', why: 'checklist 3: round the back of the ox — the bundle carried to the tail and tied', keys: [
    K(R.reeds, 'mechanic', 'MS', -38, 6, 42, {push: 1.04, track: 4}),
    K(T('reeds', 'tails'), 'prop:heroOx', 'MCU', -52, 5, 40, {move: 'arc', lead: 0.3, dur: 0.9, push: 1.07})]},
  {name: 'tunnels', why: 'the darkest hour: diggers at the tunnel mouths under the wall', keys: [
    K(R.tunnels, 'prop:tunnelMound', 'WS', 175, 8, 46, {push: 1.03}),
    K(T('tunnels', 'darkest'), 'man', 'MS', 130, 24, 44, {move: 'dolly', lead: 0.3, dur: 0.9, push: 1.05})]},
  {name: 'gagged', why: 'the silent army in ECU: one held push on the hero soldier, stick in his teeth', keys: [
    K(R.gagged, 'man', 'CU', 2, 3, 40, {push: 1.09})]},
  {name: 'hand', why: 'low angle up at the raised hand on the wall top, the herd held below', keys: [
    K(R.hand, 'magee', 'MS', 195, 2, 42, {push: 1.05}),
    K(T('hand', 'raised'), 'magee', 'MCU', 187, 3, 40, {move: 'dolly', lead: 0.3, dur: 0.8, push: 1.11})]},
  {name: 'light', why: 'G dead air: near-still on the torch soldier while the warp plateau freezes the world, then the touch (el 14 keeps the lens clear of the tunnel mound)', keys: [
    K(R.light, 'youngman', 'MS', 85, 14, 42, {push: 1.02})]},
  {name: 'burst', why: 'the ignition cascade from over the wall: tails bloom row by row, countable', keys: [
    K(R.burst, 'prop:herdWide', 'WS', 8, 19, 48, {push: 1.04}),
    K(T('burst', 'flame'), 'prop:herdWide', 'WS', 16, 20, 48, {move: 'arc', lead: 0.3, dur: 1.1, push: 1.07})]},
  {name: 'charge', why: 'ground-level side track: the herd thunders past the lens, dust and sparks', keys: [
    K(R.charge, 'prop:herdMid', 'WS', 252, 4, 46, {push: 1.03}),
    K(T('charge', 'thundered'), 'prop:herdMid', 'WS', 283, 5, 46, {move: 'arc', lead: 0.3, dur: 1.2, push: 1.05})]},
  {name: 'nightmare', why: 'the Yan commander wakes — his face in front, the fire-monsters over his shoulder', keys: [
    K(R.nightmare, 'preacher', 'MS', 42, 6, 42, {push: 1.05}),
    K(T('nightmare', 'nightmare'), 'preacher', 'MCU', 30, 5, 40, {move: 'arc', lead: 0.3, dur: 0.9, push: 1.09})]},
  {name: 'ran', why: 'the camp breaks: wide on the flight between the tents, filmed high from the city side (the camp centre sits behind the tent row from the field)', keys: [
    K(R.ran, 'prop:campMid', 'WS', 30, 10, 46, {push: 1.04}),
    K(T('ran', 'sorcery'), 'prop:campMid', 'WS', 44, 11, 46, {move: 'arc', lead: 0.3, dur: 1.0, push: 1.05})]},
  {name: 'silent', why: 'the second wave walks INTO the lens out of the dust — faces, sticks, silence', keys: [
    K(R.silent, ['man', 'shopper2'], 'FS', 178, 4, 44, {push: 1.03, track: 4})]},
  {name: 'dawn', why: 'dawn wide: the broken camp, the wall, and the gates swinging open', keys: [
    K(R.dawn, 'prop:wallWide', 'WS', 180, 14, 48, {push: 1.03}),
    K(T('dawn', 'gates'), 'prop:gateWide', 'WS', 172, 10, 46, {move: 'arc', lead: 0.3, dur: 1.1, push: 1.06})]},
  {name: 'callback', why: 'callback: one slow push on the commander over the quiet field — narration only', keys: [
    K(R.callback, 'magee', 'MS', 200, 5, 42, {push: 1.04}),
    K(T('callback', 'fear'), 'magee', 'MCU', 192, 5, 40, {move: 'dolly', lead: 0.3, dur: 1.2, push: 1.06})]},
];
export const KICKS: Kick[] = [
  {t: T('hook', 'fire'), a: 0.4, z: 0.03},
  {t: T('burst', 'flame'), a: 0.5, z: 0.035},
  {t: T('charge', 'thundered'), a: 0.3, z: 0.02},
  {t: T('dawn', 'gates'), a: 0.25, z: 0.015},
];
export const WHIPS: Whip[] = [
  {t: R.burst, s: 1},
  {t: R.dawn, s: -1},
];
export const FLASHES: Flash[] = [
  {t: T('hook', 'fire'), a: 0.3},
  {t: T('light', "'Light"), a: 0.25},
  {t: T('burst', 'flame'), a: 0.28},
];
