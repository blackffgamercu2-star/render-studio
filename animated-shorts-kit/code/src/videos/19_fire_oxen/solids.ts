// Fire Oxen solids: the Jimo world registers ALL its camera-blocking solids
// (U4 law — the camera never crosses the wall, a tower, a tent or a house; the
// field and the yard are open). Local coords; the world lives at map offset
// (-300, +300) — registered first, then the exported arrays are shifted to
// world coords (the straw-boats pattern: the registry shares the arrays).
import {registerSolids} from '../../engine/check/solids_registry';
type Box = [number, number, number, number, number, number, string];

// wall along z=-6 (thickness z -6.8..-5.2, height 4.4), gate gap x -1.7..1.7
const wall: Box[] = [
  [-18, -1.7, 0, 4.4, -6.8, -5.2, 'fireoxen wall west'],
  [1.7, 18, 0, 4.4, -6.8, -5.2, 'fireoxen wall east'],
  [-11.7, -8.3, 0, 6.0, -7.5, -4.5, 'fireoxen west tower'],
  [8.3, 11.7, 0, 6.0, -7.5, -4.5, 'fireoxen east tower'],
];
// city houses behind the yard (z 13.5..19 — set back so yard cameras clear them)
const houses: Box[] = [-12, -4, 4, 12].map((x, i) => [x - 2.6, x + 2.6, 0, 3.4, 13.5, 19, `fireoxen house ${i}`] as Box);
// tunnel mounds in front of the wall (low — they are logic solids too)
const mounds: Box[] = [
  [-9.5, -4.5, 0, 1.5, -13.5, -9.5, 'fireoxen west tunnel mound'],
  [4.5, 9.5, 0, 1.5, -13.5, -9.5, 'fireoxen east tunnel mound'],
];
// Yan camp: tents (z -44..-36) + watch towers
const tents: Box[] = [-13, -6.5, 0, 6.5, 13].map((x, i) => [x - 1.9, x + 1.9, 0, 3.2, -43.5 - (i % 2) * 2, -39.5 - (i % 2) * 2, `fireoxen yan tent ${i}`] as Box);
const towers: Box[] = [
  [-10.3, -7.7, 0, 4.6, -37.3, -34.7, 'fireoxen yan west tower'],
  [7.7, 10.3, 0, 4.6, -37.3, -34.7, 'fireoxen yan east tower'],
];
export const SOLIDS: Box[] = [...wall, ...houses, ...mounds, ...tents, ...towers];
// LOGIC (person-footprint) solids: ground furniture only. The wall and the towers
// are ELEVATED staging surfaces — commanders legitimately stand ON them (the PS
// test is a 2D footprint test and cannot see height), so they block cameras
// (SOLIDS / CAMIN / OCCL) but not people. Same for the Yan watch towers.
const isLogic = (b: Box) => b[2] < 1.0 && !/wall|tower/.test(b[6]);
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter(isLogic);
registerSolids('fireoxen:jimo', SOLIDS.map((box) => ({box, logic: isLogic(box)})));
for (const b of SOLIDS) { b[0] -= 300; b[1] -= 300; b[4] += 300; b[5] += 300; }
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
