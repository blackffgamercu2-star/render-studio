// FX — the shared VFX components (merged into the engine 2026-11-28 from
// 10_shopping_cart/fx.tsx, the newest full-film version; DustBurst/ShockRing are
// identical in 09_hook_variants2/fx.tsx, which also has a story-specific Streaks
// component — speed lines — worth copying from there when you need them).
// All FX are keyed to the STAGING clock (f = old frame) so the speed-graph warp
// places them on the right real frames automatically. Kit grammar: flat shapes,
// soft alpha, no textures. Events are staged per shot in the story's stage.ts
// (Stage.fx, t0 = absolute old frame).
//   DustBurst — expanding tan dust discs: assemble landings, brake-locks, drops
//   ShockRing — ground shockwave ring: the full stop, the payoff hit
//   DropIn    — a prop falls from the sky with an easeOutBounce landing + dust
//               (extracted from 09 props.tsx DropProps, variant F's building-drop
//               intro; wrap any kit-style prop mesh in it)
import React from 'react';
import * as THREE from 'three';
import {cl} from '../core/clock';
import type {V3} from '../core/clock';

const circ = new THREE.CircleGeometry(1, 24), ring = new THREE.RingGeometry(0.93, 1.0, 56);
const hash = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const dustMat = (o: number) => new THREE.MeshBasicMaterial({color: '#d9c9a3', transparent: true, opacity: o, depthWrite: false});
const ringMat = (o: number) => new THREE.MeshBasicMaterial({color: '#fff6e0', transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide});

export type FxEv = {kind: 'dust' | 'ring'; p: V3; t0: number; max?: number; dur?: number};

export const DustBurst: React.FC<{p: V3; f: number; t0: number; dur?: number; n?: number; r?: number; seed?: number}> =
  ({p, f, t0, dur = 14, n = 6, r = 0.55, seed = 0}) => {
    const u = (f - t0) / dur; if (u < 0 || u >= 1) return null;
    const e = 1 - Math.pow(1 - u, 2);
    return (<>
      {Array.from({length: n}, (_, i) => {
        const a = (i / n) * Math.PI * 2 + hash(i, seed) * 0.8, d = r * (0.25 + 0.75 * e) * (0.65 + 0.5 * hash(i, seed + 1));
        const sc = 0.13 + 0.5 * e * (0.7 + 0.5 * hash(i, seed + 2));
        return <mesh key={i} geometry={circ} material={dustMat((1 - u) * 0.5)} rotation={[-Math.PI / 2, 0, 0]}
          position={[p[0] + Math.cos(a) * d, 0.035 + 0.08 * u * hash(i, seed + 3), p[2] + Math.sin(a) * d]} scale={[sc, sc * 0.8, 1]} />;
      })}
      <mesh geometry={circ} material={dustMat((1 - u) * 0.4)} rotation={[-Math.PI / 2, 0, 0]} position={[p[0], 0.03, p[2]]} scale={[0.25 + 0.65 * e, (0.25 + 0.65 * e) * 0.8, 1]} />
    </>);
  };

export const ShockRing: React.FC<{p: V3; f: number; t0: number; dur?: number; max?: number; delay?: number}> =
  ({p, f, t0, dur = 18, max = 3, delay = 0}) => {
    const u = (f - t0 - delay) / dur; if (u < 0 || u >= 1) return null;
    const e = 1 - Math.pow(1 - u, 3), sc = 0.2 + (max - 0.2) * e;
    return <mesh geometry={ring} material={ringMat(Math.pow(1 - u, 1.6) * 0.85)} rotation={[-Math.PI / 2, 0, 0]} position={[p[0], 0.045, p[2]]} scale={[sc, sc, 1]} />;
  };

export const Fx: React.FC<{ev: FxEv[]; f: number}> = ({ev, f}) => (
  <>
    {ev.map((e, i) => e.kind === 'dust'
      ? <DustBurst key={i} p={e.p} f={f} t0={e.t0} dur={e.dur ?? 13} seed={i + 1} />
      : <ShockRing key={i} p={e.p} f={f} t0={e.t0} dur={e.dur ?? 18} max={e.max ?? 3} />)}
  </>
);

const easeOutBounce = (u: number) => { u = cl(u); const n1 = 7.5625, d1 = 2.75;
  if (u < 1 / d1) return n1 * u * u;
  if (u < 2 / d1) return n1 * (u -= 1.5 / d1) * u + 0.75;
  if (u < 2.5 / d1) return n1 * (u -= 2.25 / d1) * u + 0.9375;
  return n1 * (u -= 2.625 / d1) * u + 0.984375; };

/** DropIn — the child prop falls from the sky over the 16 staging frames before
 *  `land`, bounces, and rests; a dust burst fires on the landing frame. From
 *  variant F's building-drop intro (09 props.tsx): verify placements by
 *  projecting through the real camera — the portrait frame is narrow and the
 *  first attempt's props fell entirely outside it. */
export const DropIn: React.FC<{p: V3; f: number; land: number; children: React.ReactNode}> = ({p, f, land, children}) => {
  const u = (f - (land - 16)) / 16;
  if (u < 0) return null;
  const y = u >= 1 ? 0 : 6.5 * (1 - easeOutBounce(u));
  return (<>
    <group position={[p[0], y, p[2]]}>{children}</group>
    <DustBurst p={p} f={f} t0={land} dur={11} n={5} r={0.7} seed={land} />
  </>);
};
