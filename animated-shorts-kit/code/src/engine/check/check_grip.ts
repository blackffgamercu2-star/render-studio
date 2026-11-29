// GRIP GATE (UPGRADE U2/U4) — verifies the grip system on held frames.
// A story opts in by exporting GRIP_CHECKS from its stage.ts:
//   export const GRIP_CHECKS = [{grip: crateGrip, who: 'mechanic', hand: 'R'}];
// (`grip` is a createGrip() handle; `hand` is the hand the story declared for it.)
// Stories without GRIP_CHECKS are checked exactly as before (this returns []).
//
// For every checked grip, on every 2nd frame:
//   ENGAGED window (grasp .. release): the holder's staged PersonP MUST carry a
//     holdProp, on the declared hand — a grip that reports "held" while the rig
//     shows empty hands is a hard fail.
//   FULL window (carry .. place/throw): the hold must be at full strength
//     (k >= 0.85 and, once carrying, curl >= 0.85 — fingers visibly closed), the
//     grip point must sit within arm's reach of the holder's root (<= 1.0 m
//     horizontally, 0..2.1 m up — a stale charP passed to grip.at() glues the
//     prop to a point across the set and fails here), and the grip point must
//     MOVE WITH the carrier (per-frame travel matching the person's travel
//     within 0.12 m — the detach bug: prop anchored to the world while the
//     carrier walks away).
// The screen-exactness of hand-on-grip-point itself is by construction in the
// rig (applyPropGrip solves the hand onto the point's billboard projection);
// this gate verifies the pipeline around it: schedule, hand, strength, reach,
// and follow-through.
import {stage} from '../core/staging';
import {TOTAL, type V3} from '../core/clock';
import * as STAGE_NS from '@story/stage';

type GripLike = {windows: () => {engaged: [number, number]; full: [number, number]}};
export type GripCheck = {grip: GripLike; who: string; hand: 'L' | 'R' | 'both'};
export type GripIssue = {f: number; msg: string};

export function gripIssues(step = 2): GripIssue[] {
  const checks = ((STAGE_NS as unknown as {GRIP_CHECKS?: GripCheck[]}).GRIP_CHECKS ?? []);
  const out: GripIssue[] = [];
  for (const c of checks) {
    const w = c.grip.windows();
    const eng: [number, number] = [w.engaged[0], Math.min(w.engaged[1], TOTAL)];
    const full: [number, number] = [w.full[0], Math.min(w.full[1], TOTAL)];
    let prev: {hp: V3; pp: V3} | null = null;
    for (let f = 0; f < TOTAL; f += step) {
      const inEng = f >= eng[0] && f < eng[1], inFull = f >= full[0] && f < full[1];
      if (!inEng) { prev = null; continue; }
      const p = stage(f).people.find((q) => q.who === c.who);
      if (!p) { out.push({f, msg: `${c.who} not staged while a grip is held`}); prev = null; continue; }
      const h = p.holdProp;
      if (!h) { out.push({f, msg: `${c.who} holds nothing while the grip is engaged (grasp f${eng[0]})`}); prev = null; continue; }
      if (c.hand !== 'both' && h.hand !== c.hand && h.hand !== 'both') out.push({f, msg: `${c.who} holds with hand ${h.hand}, the grip declares ${c.hand}`});
      if (inFull) {
        if ((h.k ?? 1) < 0.85) out.push({f, msg: `${c.who} hold strength k=${(h.k ?? 1).toFixed(2)} < 0.85 during carry`});
        if ((h.curl ?? 0) < 0.85) out.push({f, msg: `${c.who} fingers not closed (curl=${(h.curl ?? 0).toFixed(2)}) during carry`});
        const dx = h.p[0] - p.p[0], dz = h.p[2] - p.p[2];
        if (Math.hypot(dx, dz) > 1.0 || h.p[1] < -0.05 || h.p[1] > 2.1) out.push({f, msg: `${c.who} grip point out of arm's reach (${h.p.map((v) => v.toFixed(2)).join(',')}) vs root (${p.p.map((v) => v.toFixed(2)).join(',')})`});
        if (prev) {
          const dh = Math.hypot(h.p[0] - prev.hp[0], h.p[2] - prev.hp[2]), dp = Math.hypot(p.p[0] - prev.pp[0], p.p[2] - prev.pp[2]);
          if (dp > 0.005 && Math.abs(dh - dp) > 0.12) out.push({f, msg: `${c.who} held prop does not follow the carrier (prop moved ${dh.toFixed(2)} m, person ${dp.toFixed(2)} m)`});
        }
        prev = {hp: [...h.p] as V3, pp: [...p.p] as V3};
      } else prev = null;
    }
  }
  return out;
}
