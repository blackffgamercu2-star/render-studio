// BASIC look for the free kit: flat toon materials + one simple light rig + plain sky.
// (The premium light/colour/grade layer is NOT included — this file only makes the engine run and look clean.)
import * as THREE from 'three';

/** experiment switch kept for compatibility (always off in the kit) */
export const X = (_k: string) => false;
export const V5 = false;
/** time of day. The first four are the LEGACY tods: their sun rig is the original
 *  LOOK_LIGHT, unchanged, so every delivered film re-renders identically. The four
 *  U5 tods (dawn / morning / noon / evening) carry the new sun system (SUN below) —
 *  a story opts into the new light by naming them in its look.ts TOD schedule. */
export type Tod = 'day' | 'golden' | 'workshop' | 'indoor' | 'dawn' | 'morning' | 'noon' | 'evening';

/** 5-step toon ramp (V3): shadow / low-mid / mid / high-mid / lit — smoother falloff, less banding */
export const LOOK_RAMP = (() => {
  const d = new Uint8Array([96, 96, 118, 255, 138, 138, 158, 255, 178, 178, 190, 255, 218, 218, 224, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 5, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();

/** one simple rig: warm key sun from the front-side (~40° up), cool sky fill, a little ambient */
export const LOOK_LIGHT = {sun: '#fff3e0', sunI: 3.5, sunOff: [8, 9, 7] as [number, number, number], skyFill: '#a9c4ee', groundFill: '#c9a983', hemiI: 0.9, amb: '#ffffff', ambI: 0.25};

/** SUN SYSTEM (UPGRADE U5) — one sun rig per time of day. `sunOff` is the sun's
 *  offset from the camera anchor (metres): its direction IS the shadow direction,
 *  so shadows always agree with the sun. The offset length is ~13.9 m for every
 *  preset; azimuth/elevation (deg, az 0 = sun due south of the anchor, + = east)
 *  are noted per preset. Low suns (dawn/evening) throw the long readable shadows;
 *  noon is nearly overhead. Hemisphere/ambient are tuned per tod so faces stay
 *  filled and the shadow side never crushes to black. These values grade the
 *  WORLD only — captions/boards are DOM overlays and are never graded (law).
 *  Legacy tods (day/golden/workshop/indoor) map to the original rig EXACTLY. */
export type SunPreset = typeof LOOK_LIGHT;
export const SUN: Record<Tod, SunPreset> = {
  day: LOOK_LIGHT, golden: LOOK_LIGHT, workshop: LOOK_LIGHT, indoor: LOOK_LIGHT,
  dawn: {sun: '#ffb98a', sunI: 2.2, sunOff: [13.6, 1.7, -2.4], skyFill: '#b6a8e0', groundFill: '#8a6a58', hemiI: 0.75, amb: '#ffe9d6', ambI: 0.18},      // az 100, el 7 — pink dawn
  morning: {sun: '#ffd9a3', sunI: 3.1, sunOff: [12.1, 5.7, 3.9], skyFill: '#a9c4ee', groundFill: '#c9a983', hemiI: 0.9, amb: '#ffffff', ambI: 0.24},   // az 72, el 24 — morning gold
  noon: {sun: '#fff8ec', sunI: 3.9, sunOff: [1.7, 12.5, 5.9], skyFill: '#a9c4ee', groundFill: '#c9a983', hemiI: 1.0, amb: '#ffffff', ambI: 0.28},      // az 16, el 64 — noon white-warm
  evening: {sun: '#ff9a5c', sunI: 2.5, sunOff: [-13.5, 2.2, 2.4], skyFill: '#8d9cc9', groundFill: '#7d5f4a', hemiI: 0.7, amb: '#ffd9c0', ambI: 0.16},   // az -80, el 9 — evening amber
};
export const sunFor = (tod: Tod): SunPreset => SUN[tod] ?? LOOK_LIGHT;

type Sky = {stops: [number, string][]; cap: string; skyline: [string, string]; cloud: string; cloudShade: string; glow?: [number, string]};
const SKY: Sky = {stops: [[0, '#4a86d8'], [0.6, '#9cc4ee'], [1, '#e8eff4']], cap: '#4a86d8', skyline: ['rgba(160,184,220,.7)', 'rgba(140,164,206,.75)'], cloud: 'rgba(255,255,255,.95)', cloudShade: 'rgba(170,182,220,.45)'};
export const LOOK_SKY: Record<Tod, Sky> = {
  day: SKY, golden: SKY, workshop: SKY, indoor: SKY,
  dawn: {stops: [[0, '#6a5f9e'], [0.55, '#e8977a'], [1, '#f7d9b0']], cap: '#6a5f9e', skyline: ['rgba(150,130,180,.7)', 'rgba(130,110,170,.75)'], cloud: 'rgba(255,214,190,.95)', cloudShade: 'rgba(190,140,160,.45)'},
  morning: {stops: [[0, '#4a86d8'], [0.6, '#a8cdf2'], [1, '#fdf3d8']], cap: '#4a86d8', skyline: SKY.skyline, cloud: SKY.cloud, cloudShade: SKY.cloudShade},
  noon: {stops: [[0, '#3a7bd5'], [0.6, '#9cc4ee'], [1, '#eef4fa']], cap: '#3a7bd5', skyline: SKY.skyline, cloud: SKY.cloud, cloudShade: SKY.cloudShade},
  evening: {stops: [[0, '#3d4a7a'], [0.55, '#c96f4a'], [1, '#f2b879']], cap: '#3d4a7a', skyline: ['rgba(110,100,150,.7)', 'rgba(95,85,140,.75)'], cloud: 'rgba(255,196,150,.92)', cloudShade: 'rgba(150,100,110,.45)'},
};

/** colours are used as given (no harmonising) */
export const lookPal = (c: string) => c;
export const lookColor = (c: THREE.ColorRepresentation) => new THREE.Color(c);
export const lookHex = (c: string) => '#' + new THREE.Color(c).getHexString();
export const lookToon = (o: THREE.MeshToonMaterialParameters, _gloss = 0) => new THREE.MeshToonMaterial({...o, gradientMap: LOOK_RAMP});

/** V3 gloss layer — real specular response for the objects that are glossy in life.
    Needs the scene environment set by render/Video.tsx; toon materials ignore it. */
/** glossy paint: clearcoat over a satin base — highlight streak + env reflection */
export const lookPaint = (o: {color: THREE.ColorRepresentation; map?: THREE.Texture}) => new THREE.MeshPhysicalMaterial({color: lookColor(o.color), map: o.map, roughness: 0.48, metalness: 0.0, clearcoat: 0.85, clearcoatRoughness: 0.22, envMapIntensity: 0.45});
/** chrome trim: full metal, low roughness — mirrors the environment */
export const lookChrome = (o: {color?: THREE.ColorRepresentation} = {}) => new THREE.MeshStandardMaterial({color: lookColor(o.color ?? '#e9edf4'), metalness: 1.0, roughness: 0.16, envMapIntensity: 1.4});
/** window glass: near-mirror smooth surface, slight blue body, see-through */
export const lookGlass = (o: {color?: THREE.ColorRepresentation; opacity?: number} = {}) => new THREE.MeshPhysicalMaterial({color: lookColor(o.color ?? '#6ea8dc'), transparent: true, opacity: o.opacity ?? 0.34, roughness: 0.08, metalness: 0.0, envMapIntensity: 0.9, side: THREE.DoubleSide});
/** painted metal (poles, signal heads): semi-metal so edges catch a highlight */
export const lookMetal = (o: {color: THREE.ColorRepresentation; rough?: number}) => new THREE.MeshStandardMaterial({color: lookColor(o.color), metalness: 0.55, roughness: o.rough ?? 0.45, envMapIntensity: 0.8});
/** rubber (tyres, running boards): dead matte, bump carries the detail */
export const lookRubber = (o: {color?: THREE.ColorRepresentation; map?: THREE.Texture; bump?: THREE.Texture}) => new THREE.MeshStandardMaterial({color: lookColor(o.color ?? '#2a2730'), roughness: 0.95, metalness: 0.0, map: o.map, bumpMap: o.bump, bumpScale: 0.6});

/** ground colours + shadow-map size used by the kits */
export const LOOK_PREM = {shadow: {extent: 20, mapSize: 2048, dist: 40, far: 90}, asphalt: '#5c5e6c', sidewalk: '#b9b3a8'};

import {TOD} from '@story/look';
/** the time of day at REAL time `rt` (seconds), from the story's own TOD schedule
 *  in its look.ts ([[startSec, tod], ...], ascending). Drives the sun rig, the sky
 *  and the sets' tod in render/Video.tsx (U5). Before the first entry: 'day'. */
export const todAt = (rt: number): Tod => { let t: Tod = 'day'; for (const [s, v] of TOD) { if (rt >= s) t = v; else break; } return t; };
