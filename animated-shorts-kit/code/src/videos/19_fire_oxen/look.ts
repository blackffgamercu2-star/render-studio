// Fire Oxen light story: the whole siege happens at dusk-into-night (SUN 'evening'
// preset — low amber sun, long shadows), then DAWN breaks at line 19 ("By dawn,
// the siege of years was broken"). TOD keys are REAL seconds (todAt reads rt):
// line 19 starts at real 71.010 s on the measured N1 stem.
// MOOD (old/staging frames) = the night-depth window: dusk 0.35 at the hook,
// ramping to 0.85 across 'siege'..'wallwalk' (old 303-440), holding through the
// charge and the silent wave, draining across 'dawn' (old 2118-2260). The world
// reads it for campfire glow, fog and lamp strength — never for captions.
import type {Tod} from '../../engine/look/look';
export const TOD: [number, Tod][] = [[0, 'evening'], [71.01, 'dawn']];
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** night depth 0..1 — campfires/fog/glow read this (set.tsx / world.tsx) */
export const MOOD = (f: number) => {
  if (f < 303) return 0.35;
  if (f < 440) return 0.35 + 0.5 * ((f - 303) / 137);
  if (f < 2118) return 0.85;
  if (f < 2260) return 0.85 - 0.75 * ((f - 2118) / 142);
  return 0.1;
};
