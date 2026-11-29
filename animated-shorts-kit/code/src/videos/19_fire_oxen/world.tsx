// Fire Oxen world — ancient-China siege at night, built ONLY from kit materials
// (lookToon/lookPaint/lookMetal helpers, kit ink discipline). New topic-built set
// module: the walled city of Jimo (wall + gate + towers + yard + houses), tunnel
// mounds in front of the wall, the open field, and the Yan camp (tents, watch
// towers, campfires, bedrolls). The OX is a hero animal built to the V5 standard
// (character.md): volumetric barrel + hump, jointed legs with a real gait, long
// head with muzzle/ears/horns, a swishing tail — never a flat card.
// World placed at map offset (-300, +300); all its solids registered in solids.ts.
import React from 'react';
import * as THREE from 'three';
import {lookToon, lookPaint, lookMetal} from '../../engine/look/look';
import type {V3} from '../../engine/core/clock';

export const OFF = {x: -300, z: 300};
const hash = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------------- dragon silk texture (procedural canvas, kit draw.ts style) ---------------- */
let dragonTex: THREE.Texture | null = null;
const getDragonTex = () => {
  if (dragonTex) return dragonTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#a8231c'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#e8b64c'; g.lineWidth = 7; g.strokeRect(10, 10, 236, 236);
  g.lineWidth = 3; g.strokeRect(24, 24, 208, 208);
  // stylised gold dragon: a bold spiral body, head, horns, legs — reads at phone size
  g.strokeStyle = '#f2c14e'; g.fillStyle = '#f2c14e'; g.lineCap = 'round';
  g.lineWidth = 15; g.beginPath(); g.arc(128, 138, 62, Math.PI * 0.75, Math.PI * 2.05); g.stroke();
  g.lineWidth = 12; g.beginPath(); g.arc(128, 138, 34, Math.PI * 1.1, Math.PI * 2.6); g.stroke();
  g.beginPath(); g.moveTo(178, 84); g.quadraticCurveTo(206, 62, 196, 40); g.stroke();       // neck up to head
  g.beginPath(); g.arc(192, 42, 15, 0, Math.PI * 2); g.fill();                              // head
  g.lineWidth = 5; g.beginPath(); g.moveTo(186, 30); g.lineTo(176, 12); g.moveTo(198, 30); g.lineTo(202, 10); g.stroke(); // horns
  g.fillStyle = '#a8231c'; g.beginPath(); g.arc(196, 39, 4.5, 0, Math.PI * 2); g.fill();     // eye
  g.strokeStyle = '#f2c14e'; g.lineWidth = 9;                                              // legs
  for (const [x, y, a] of [[92, 178, 0.7], [150, 190, -0.5], [74, 120, 2.6]] as const) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke();
  }
  g.fillStyle = '#f7d774'; g.beginPath(); g.arc(128, 138, 9, 0, Math.PI * 2); g.fill();      // pearl
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  dragonTex = t; return t;
};

const M = {
  stone: lookToon({color: '#8a7a63'}), stoneD: lookToon({color: '#6e5f4c'}),
  wood: lookToon({color: '#7a4a28'}), woodD: lookToon({color: '#5a3a20'}),
  roof: lookToon({color: '#4a3a52'}), earth: lookToon({color: '#6b5a41'}), yard: lookToon({color: '#77644a'}),
  track: lookToon({color: '#82705220'.slice(0, 7)}), grass: lookToon({color: '#54543a'}),
  tent: lookToon({color: '#6e4a3a'}), tentB: lookToon({color: '#44506e'}),
  bannerR: lookToon({color: '#b2391f'}), bannerD: lookToon({color: '#7a2438'}),
  horn: lookToon({color: '#d8cfb8'}), hoof: lookMetal({color: '#3b352f', rough: 0.5}),
  blade: lookMetal({color: '#c8ccd4', rough: 0.3}), dark: lookToon({color: '#241f1c'}),
  reed: lookToon({color: '#b99a55'}), reedD: lookToon({color: '#8a6f3a'}),
  rock: lookToon({color: '#5c5e6c'}), blanket: lookToon({color: '#5a6a72'}), blanket2: lookToon({color: '#6e5a4a'}),
  distant: lookToon({color: '#5d5468'}),
};
const COATS = ['#6e4a2e', '#7a5230', '#5d3d24', '#755231'].map((c) =>
  new THREE.MeshStandardMaterial({color: c, roughness: 0.6, metalness: 0.0, envMapIntensity: 0.3}));
const MUZZLE = new THREE.MeshStandardMaterial({color: '#4f3a26', roughness: 0.62, metalness: 0.0, envMapIntensity: 0.3});
const EYE = new THREE.MeshStandardMaterial({color: '#17101a', roughness: 0.22, metalness: 0.1});
const FLAME_O = new THREE.MeshBasicMaterial({color: '#e86a17'});
const FLAME_Y = new THREE.MeshBasicMaterial({color: '#f7a823'});
const FLAME_C = new THREE.MeshBasicMaterial({color: '#ffd23a'});
const GLOW = new THREE.MeshBasicMaterial({color: '#ff9a4a', transparent: true, opacity: 0.16, depthWrite: false});
const WIN = new THREE.MeshBasicMaterial({color: '#ffca7a'});

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const cone = new THREE.ConeGeometry(0.5, 1, 10);
const sph = new THREE.SphereGeometry(0.5, 14, 12);

const Bx: React.FC<{p: V3; s: V3; m: THREE.Material; ry?: number; rx?: number; rz?: number}> =
  ({p, s, m, ry = 0, rx = 0, rz = 0}) => <mesh geometry={box} material={m} position={p} rotation={[rx, ry, rz]} scale={s} castShadow receiveShadow />;
const Cy: React.FC<{p: V3; s: V3; m: THREE.Material; ry?: number; rx?: number; rz?: number}> =
  ({p, s, m, ry = 0, rx = 0, rz = 0}) => <mesh geometry={cyl} material={m} position={p} rotation={[rx, ry, rz]} scale={s} castShadow />;

/** a coded flame: three nested cones with a two-sine flicker + a soft glow ball */
export const Flame: React.FC<{p: V3; s?: number; f: number; seed?: number}> = ({p, s = 1, f, seed = 0}) => {
  const fl = 0.85 + 0.22 * Math.sin(f * 0.85 + seed * 7.3) * Math.sin(f * 0.51 + seed * 3.1) + 0.08 * Math.sin(f * 2.3 + seed);
  const h = Math.max(0.2, s * fl);
  return (<group position={p}>
    <mesh geometry={sph} material={GLOW} scale={[1.5 * s, 1.1 * s, 1.5 * s]} position={[0, 0.18 * s, 0]} />
    <mesh geometry={cone} material={FLAME_O} position={[0, 0.26 * h, 0]} scale={[0.34 * s, 0.62 * h, 0.34 * s]} />
    <mesh geometry={cone} material={FLAME_Y} position={[0, 0.22 * h, 0]} scale={[0.22 * s, 0.46 * h, 0.22 * s]} />
    <mesh geometry={cone} material={FLAME_C} position={[0, 0.16 * h, 0]} scale={[0.11 * s, 0.3 * h, 0.11 * s]} />
  </group>);
};

/* ================= THE OX (hero animal, V5 standard) ================= */
export type OxP = {
  p: V3; ry: number;
  pose?: 'stand' | 'walk' | 'run' | 'graze';
  phase?: number;            // gait phase (rad), stage-driven
  silk?: boolean; blades?: boolean; reeds?: boolean;
  lit?: number;              // 0..1 flame size on the reed bundle
  headToss?: number;         // 0..1 head raised (bellowing)
  seed?: number; scale?: number;
};
/** horn-tip positions in ox-local space (head at (1.16,1.22,0)) — stage.ts aims the blade assembly here */
export const HORN_TIP_L: V3 = [1.27, 1.78, 0.40];
export const HORN_TIP_R: V3 = [1.27, 1.78, -0.40];

const Leg: React.FC<{x: number; z: number; swing: number; flex: number; coat: THREE.Material}> = ({x, z, swing, flex, coat}) => (
  <group position={[x, 0.9, z]} rotation={[0, 0, swing]}>
    <mesh geometry={cyl} material={coat} position={[0, -0.22, 0]} scale={[0.145, 0.46, 0.145]} castShadow />
    <group position={[0, -0.44, 0]} rotation={[0, 0, -flex]}>
      <mesh geometry={cyl} material={coat} position={[0, -0.19, 0]} scale={[0.105, 0.4, 0.105]} castShadow />
      <mesh geometry={box} material={M.hoof} position={[0.03, -0.42, 0]} scale={[0.17, 0.09, 0.14]} castShadow />
    </group>
  </group>
);

const HornBlade: React.FC<{tip: V3; flip: boolean}> = ({tip, flip}) => (
  <group position={tip} rotation={[0, 0, 0.1]}>
    <mesh geometry={box} material={M.woodD} position={[-0.05, 0, 0]} scale={[0.12, 0.15, 0.09]} castShadow />
    <mesh geometry={box} material={M.blade} position={[0.2, 0.02, 0]} scale={[0.46, 0.1, 0.028]} castShadow />
    <mesh geometry={cone} material={M.blade} position={[0.5, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.05, 0.14, 0.028]} />
  </group>
);

export const ReedBundle: React.FC<{s?: number}> = ({s = 1}) => (
  <group>
    {Array.from({length: 7}, (_, i) => {
      const a = (i / 7) * Math.PI * 2, r = 0.05 * s;
      return <mesh key={i} geometry={cyl} material={i % 2 ? M.reed : M.reedD}
        position={[Math.cos(a) * r, 0.26 * s, Math.sin(a) * r]}
        rotation={[Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16]} scale={[0.035 * s, 0.55 * s, 0.035 * s]} castShadow />;
    })}
    <mesh geometry={cyl} material={M.woodD} position={[0, 0.05 * s, 0]} scale={[0.15 * s, 0.09 * s, 0.15 * s]} />
  </group>
);

export const Ox: React.FC<{o: OxP; f: number}> = ({o, f}) => {
  const seed = o.seed ?? 0, coat = COATS[Math.abs(seed) % 4], sc = o.scale ?? 1;
  const pose = o.pose ?? 'stand', ph = o.phase ?? 0;
  const moving = pose === 'walk' || pose === 'run';
  const amp = pose === 'run' ? 0.55 : pose === 'walk' ? 0.38 : 0.015;
  const sway = moving ? 0 : Math.sin(f * 0.05 + seed * 2.4) * 0.02;
  // leg offsets: walk = 4-beat, run = trot (diagonal pairs)
  const offs = pose === 'run' ? [0, Math.PI, Math.PI, 0] : [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5];
  const legs: [number, number][] = [[0.6, 0.3], [0.6, -0.3], [-0.6, 0.3], [-0.6, -0.3]]; // FL FR BL BR (x,z)
  const bob = moving ? Math.abs(Math.sin(ph)) * (pose === 'run' ? 0.05 : 0.028) : Math.sin(f * 0.045 + seed) * 0.006;
  const graze = pose === 'graze' ? 1 : 0, toss = o.headToss ?? 0;
  const tailSw = Math.sin(f * (pose === 'run' ? 0.3 : 0.07) + seed * 1.7) * (pose === 'run' ? 0.3 : 0.13);
  const lit = o.lit ?? 0;
  return (
    <group position={o.p} rotation={[0, o.ry, 0]} scale={[sc, sc, sc]}>
      <group position={[0, bob, 0]} rotation={[0, 0, moving ? Math.sin(ph) * 0.02 : 0]}>
        {/* barrel + shoulder hump + neck */}
        <mesh geometry={sph} material={coat} position={[0, 1.06, 0]} scale={[1.9, 1.18, 1.08]} castShadow />
        <mesh geometry={sph} material={coat} position={[0.42, 1.5, 0]} scale={[0.6, 0.42, 0.52]} castShadow />
        <mesh geometry={box} material={coat} position={[0.9, 1.14, 0]} rotation={[0, 0, -0.55]} scale={[0.66, 0.46, 0.44]} castShadow />
        {/* head: skull, muzzle, eyes, ears, horns */}
        <group position={[1.16, 1.22 - graze * 0.34, 0]} rotation={[0, 0, -graze * 0.5 + toss * 0.34]}>
          <mesh geometry={sph} material={coat} position={[0, 0, 0]} scale={[0.48, 0.44, 0.46]} castShadow />
          <mesh geometry={box} material={MUZZLE} position={[0.27, -0.11, 0]} scale={[0.36, 0.27, 0.33]} castShadow />
          <mesh geometry={box} material={M.dark} position={[0.44, -0.13, 0]} scale={[0.05, 0.16, 0.3]} />
          <mesh geometry={sph} material={EYE} position={[0.15, 0.06, 0.21]} scale={[0.075, 0.075, 0.075]} />
          <mesh geometry={sph} material={EYE} position={[0.15, 0.06, -0.21]} scale={[0.075, 0.075, 0.075]} />
          <mesh geometry={cone} material={coat} position={[-0.04, 0.1, 0.31]} rotation={[0.8, 0, 0]} scale={[0.15, 0.24, 0.07]} castShadow />
          <mesh geometry={cone} material={coat} position={[-0.04, 0.1, -0.31]} rotation={[-0.8, 0, 0]} scale={[0.15, 0.24, 0.07]} castShadow />
          {[1, -1].map((sd) => (
            <group key={sd} position={[0.0, 0.17, sd * 0.17]}>
              <mesh geometry={cyl} material={M.horn} position={[0, 0.1, sd * 0.09]} rotation={[sd * 0.85, 0, 0]} scale={[0.075, 0.32, 0.075]} castShadow />
              <mesh geometry={cyl} material={M.horn} position={[0.07, 0.28, sd * 0.21]} rotation={[sd * 0.3, 0, -0.55]} scale={[0.055, 0.3, 0.055]} castShadow />
            </group>
          ))}
          {o.blades && <><HornBlade tip={[0.11, 0.56, 0.40]} flip={false} /><HornBlade tip={[0.11, 0.56, -0.40]} flip /></>}
        </group>
        {/* legs */}
        {legs.map(([x, z], i) => {
          const sw = moving ? amp * Math.sin(ph + offs[i]) : sway;
          const flex = moving ? (pose === 'run' ? 0.9 : 0.7) * Math.pow(Math.max(0, Math.sin(ph + offs[i] - 0.6)), 1.2) : 0.02;
          return <Leg key={i} x={x} z={z} swing={sw} flex={flex} coat={coat} />;
        })}
        {/* tail + reed bundle + flame */}
        <group position={[-0.94, 1.36, 0]} rotation={[0, 0, tailSw]}>
          <mesh geometry={cyl} material={coat} position={[0, -0.38, 0]} scale={[0.055, 0.78, 0.055]} castShadow />
          <mesh geometry={cone} material={M.dark} position={[0, -0.82, 0]} scale={[0.11, 0.24, 0.11]} />
        </group>
        {o.reeds && <group position={[-1.02, 1.44, 0]} rotation={[0, 0, 0.45]}><ReedBundle /></group>}
        {lit > 0.02 && <Flame p={[-1.32, 1.84, 0]} s={1.5 * lit} f={f} seed={seed + 3} />}
        {/* the red silk drape with its gold dragon */}
        {o.silk && (
          <group position={[0.02, 0, 0]}>
            <mesh geometry={box} material={lookPaint({color: '#ffffff', map: getDragonTex()})} position={[0, 1.665, 0]} scale={[1.12, 0.06, 1.17]} castShadow />
            <mesh geometry={box} material={lookPaint({color: '#ffffff', map: getDragonTex()})} position={[0, 1.4, 0.565]} scale={[1.12, 0.5, 0.045]} castShadow />
            <mesh geometry={box} material={lookPaint({color: '#ffffff', map: getDragonTex()})} position={[0, 1.4, -0.565]} scale={[1.12, 0.5, 0.045]} castShadow />
          </group>
        )}
      </group>
    </group>
  );
};

/** the silk cloth as a GRIP prop: folded bundle in hand / at rest, the full drape once placed */
export const SilkProp: React.FC<{p: V3; ry: number; draped: boolean}> = ({p, ry, draped}) => {
  const mat = lookPaint({color: '#ffffff', map: getDragonTex()});
  if (!draped) return <mesh geometry={box} material={mat} position={p} rotation={[0, ry, 0]} scale={[0.56, 0.17, 0.56]} castShadow />;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh geometry={box} material={mat} position={[0, 0, 0]} scale={[1.12, 0.06, 1.17]} castShadow />
      <mesh geometry={box} material={mat} position={[0, -0.26, 0.565]} scale={[1.12, 0.5, 0.045]} castShadow />
      <mesh geometry={box} material={mat} position={[0, -0.26, -0.565]} scale={[1.12, 0.5, 0.045]} castShadow />
    </group>
  );
};
/** the reed bundle as a GRIP prop (origin at the bundle's binding) */
export const ReedProp: React.FC<{p: V3; ry: number; rz?: number}> = ({p, ry, rz = 0}) => (
  <group position={p} rotation={[rz, ry, 0]}><ReedBundle /></group>
);
/** one horn blade as an ASSEMBLY part (origin at the horn tip; blade reaches forward +X) */
export const BladeProp: React.FC<{p: V3; ry: number}> = ({p, ry}) => (
  <group position={p} rotation={[0, ry, 0.1]}>
    <mesh geometry={box} material={M.woodD} position={[-0.05, 0, 0]} scale={[0.12, 0.15, 0.09]} castShadow />
    <mesh geometry={box} material={M.blade} position={[0.2, 0.02, 0]} scale={[0.46, 0.1, 0.028]} castShadow />
    <mesh geometry={cone} material={M.blade} position={[0.5, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.05, 0.14, 0.028]} />
  </group>
);

/* ================= THE WORLD ================= */
export const JimoWorld: React.FC<{f: number; mood: number; gateOpen: number; chaos: number; banners: number}> =
  ({f, mood, gateOpen, chaos, banners}) => {
    const merlons: number[] = [];
    for (let x = -17.4; x <= 17.4; x += 1.8) { if (Math.abs(x) > 2.4) merlons.push(x); }
    return (<group position={[OFF.x, 0, OFF.z]}>
      {/* ground: field (north) + yard (south) + the dirt track to the camp */}
      <mesh geometry={box} material={M.earth} position={[0, -0.16, -6]} scale={[130, 0.3, 140]} receiveShadow />
      <Bx p={[0, -0.02, 3]} s={[44, 0.06, 17]} m={M.yard} />
      <Bx p={[0, -0.015, -21]} s={[9, 0.05, 27]} m={M.yard} />
      {/* ---- the wall of Jimo (z=-6), gate at x 0 ---- */}
      {[-9.85, 9.85].map((cx, i) => (<group key={i}>
        <Bx p={[cx, 2.2, -6]} s={[16.3, 4.4, 1.6]} m={M.stone} />
        <Bx p={[cx, 0.4, -6]} s={[16.3, 0.8, 1.66]} m={M.stoneD} />
        <Bx p={[cx, 4.48, -6]} s={[16.3, 0.16, 1.95]} m={M.stoneD} />
      </group>))}
      {merlons.map((x, i) => <Bx key={i} p={[x, 4.9, -6.78]} s={[0.95, 0.72, 0.34]} m={M.stone} />)}
      {/* gate posts, lintel, and the two doors (hinged — they OPEN for the charge and at dawn) */}
      <Bx p={[-1.88, 2.3, -6]} s={[0.4, 4.6, 1.85]} m={M.stoneD} />
      <Bx p={[1.88, 2.3, -6]} s={[0.4, 4.6, 1.85]} m={M.stoneD} />
      <Bx p={[0, 4.72, -6]} s={[4.2, 0.5, 1.85]} m={M.woodD} />
      <group position={[-1.68, 0, -6]} rotation={[0, -gateOpen * 1.85, 0]}>
        <Bx p={[0.83, 1.8, 0]} s={[1.64, 3.6, 0.15]} m={M.wood} />
        <Bx p={[0.83, 2.6, 0.1]} s={[1.5, 0.22, 0.06]} m={M.woodD} /><Bx p={[0.83, 0.9, 0.1]} s={[1.5, 0.22, 0.06]} m={M.woodD} />
      </group>
      <group position={[1.68, 0, -6]} rotation={[0, gateOpen * 1.85, 0]}>
        <Bx p={[-0.83, 1.8, 0]} s={[1.64, 3.6, 0.15]} m={M.wood} />
        <Bx p={[-0.83, 2.6, 0.1]} s={[1.5, 0.22, 0.06]} m={M.woodD} /><Bx p={[-0.83, 0.9, 0.1]} s={[1.5, 0.22, 0.06]} m={M.woodD} />
      </group>
      {/* gate towers + Qi banners (raised at dawn) */}
      {[-10, 10].map((x, i) => (<group key={i} position={[x, 0, -6]}>
        <Bx p={[0, 3, 0]} s={[3.4, 6, 3]} m={M.stone} />
        <mesh geometry={cone} material={M.roof} position={[0, 6.8, 0]} rotation={[0, Math.PI / 4, 0]} scale={[2.7, 1.6, 2.7]} castShadow />
      </group>))}
      {[-5, 5].map((x, i) => (<group key={i} position={[x, 4.55, -6.6]}>
        <Cy p={[0, 1.1, 0]} s={[0.06, 2.2, 0.06]} m={M.woodD} />
        <group scale={[Math.max(0.001, banners), 1, 1]}>
          <Bx p={[0.55, 1.75, 0]} s={[1.1, 0.66, 0.04]} m={M.bannerR} />
        </group>
      </group>))}
      {/* city houses behind the yard, windows lit against the night */}
      {[-12, -4, 4, 12].map((x, i) => (<group key={i} position={[x, 0, 16.25]}>
        <Bx p={[0, 1.7, 0]} s={[4.6, 3.4, 4.6]} m={M.stoneD} />
        <mesh geometry={cone} material={M.roof} position={[0, 4.1, 0]} rotation={[0, Math.PI / 4, 0]} scale={[3.6, 1.6, 3.6]} castShadow />
        <mesh geometry={box} material={WIN} position={[-1 + (i % 2), 1.6, -2.32]} scale={[0.55, 0.7, 0.03]} />
      </group>))}
      {/* the dressing yard furniture: silk crate, blade tray, reed pile + oil pot, pen */}
      <Bx p={[1.35, 0.31, 3.6]} s={[0.95, 0.62, 0.95]} m={M.wood} />
      <Bx p={[0.1, 0.27, 3.3]} s={[1.7, 0.55, 0.75]} m={M.woodD} />
      {/* blade tool stands flanking the dressing spot (assembly parts rest at y=1.0) */}
      <Bx p={[1.7, 0.5, 2.95]} s={[0.52, 1.0, 0.52]} m={M.wood} />
      <Bx p={[1.7, 0.5, 1.05]} s={[0.52, 1.0, 0.52]} m={M.wood} />
      <Cy p={[-2.3, 0.22, 3.4]} s={[0.34, 0.44, 0.34]} m={M.dark} />
      {Array.from({length: 7}, (_, i) => <Cy key={i} p={[-7.5 + i * 2.5, 0.5, 10]} s={[0.09, 1.0, 0.09]} m={M.woodD} />)}
      <Bx p={[0, 0.82, 10]} s={[15.2, 0.09, 0.09]} m={M.wood} /><Bx p={[0, 0.42, 10]} s={[15.2, 0.09, 0.09]} m={M.wood} />
      {/* tunnel mounds in front of the wall — dark mouths facing the field */}
      {[-7, 7].map((x, i) => (<group key={i} position={[x, 0, -11.5]}>
        <mesh geometry={sph} material={M.earth} position={[0, -0.25, 0]} scale={[5.2, 1.9, 4.2]} castShadow />
        <mesh geometry={new THREE.CircleGeometry(1.02, 20)} material={M.dark} position={[0, 0.72, -1.95]} rotation={[0, Math.PI, 0]} />
        <mesh geometry={new THREE.RingGeometry(1.02, 1.3, 20)} material={M.stoneD} position={[0, 0.72, -1.97]} rotation={[0, Math.PI, 0]} />
      </group>))}
      {/* field dressing: rocks + dry bushes */}
      {Array.from({length: 9}, (_, i) => {
        const x = -26 + hash(i, 21) * 52, z = -30 + hash(i, 22) * 20;
        return <mesh key={i} geometry={sph} material={M.rock} position={[x, 0.12, z]} scale={[0.5 + hash(i, 23) * 0.7, 0.35, 0.5]} castShadow />;
      })}
      {/* ---- the Yan camp ---- */}
      {[-13, -6.5, 0, 6.5, 13].map((x, i) => (<group key={i} position={[x, 0, -41.5 - (i % 2) * 2]}>
        <mesh geometry={cone} material={i % 2 ? M.tentB : M.tent} position={[0, 1.6, 0]} scale={[3.9, 3.2, 3.9]} castShadow />
        <Cy p={[0, 3.35, 0]} s={[0.05, 0.7, 0.05]} m={M.woodD} />
        <Bx p={[0.42, 3.4, 0]} s={[0.75, 0.45, 0.04]} m={M.bannerD} />
      </group>))}
      {[-9, 9].map((x, i) => (<group key={i} position={[x, 0, -36]}>
        <Bx p={[-0.95, 1.5, -0.95]} s={[0.22, 3.0, 0.22]} m={M.wood} /><Bx p={[0.95, 1.5, -0.95]} s={[0.22, 3.0, 0.22]} m={M.wood} />
        <Bx p={[-0.95, 1.5, 0.95]} s={[0.22, 3.0, 0.22]} m={M.wood} /><Bx p={[0.95, 1.5, 0.95]} s={[0.22, 3.0, 0.22]} m={M.wood} />
        <Bx p={[0, 3.1, 0]} s={[2.7, 0.18, 2.7]} m={M.yard} />
        <mesh geometry={cone} material={M.tent} position={[0, 3.95, 0]} scale={[3.5, 1.6, 3.5]} />
        <group rotation={[0, 0, i === 1 ? chaos * 0.55 : 0]}>
          <Bx p={[0, 2.6, 0]} s={[2.3, 0.65, 0.07]} m={M.bannerD} />
        </group>
      </group>))}
      {/* campfires: logs + flame + real point light against the night */}
      {[[-4, -38.5], [4.5, -39], [0, -35.2]].map(([x, z], i) => (<group key={i} position={[x, 0, z]}>
        <Cy p={[0, 0.08, 0]} s={[0.7, 0.14, 0.09]} m={M.woodD} rz={1.2} />
        <Cy p={[0, 0.08, 0]} s={[0.7, 0.14, 0.09]} m={M.woodD} rz={1.2} ry={1.1} />
        <Flame p={[0, 0.1, 0]} s={1.35} f={f} seed={i * 3 + 1} />
        <pointLight position={[0, 1.3, 0]} intensity={26 * mood} distance={13} decay={1.8} color="#ff9a4a" />
      </group>))}
      {/* bedrolls: the sleeping army (props — the men themselves wake in 'nightmare') */}
      {Array.from({length: 10}, (_, i) => {
        const x = -11 + (i % 5) * 5.4, z = -38.6 - Math.floor(i / 5) * 2.6;
        return (<group key={i} position={[x, 0, z]} rotation={[0, hash(i, 31) * 0.5 - 0.25, 0]}>
          <mesh geometry={cyl} material={i % 2 ? M.blanket : M.blanket2} position={[0, 0.17, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.34, 1.65, 0.34]} castShadow />
          <mesh geometry={sph} material={M.blanket2} position={[-0.95, 0.15, 0]} scale={[0.3, 0.26, 0.3]} />
        </group>);
      })}
      {/* weapon racks — one tips over in the panic (chaos) */}
      <group position={[3.2, 0, -36.8]} rotation={[chaos * 1.15, 0, 0]}>
        <Bx p={[-0.7, 0.55, 0]} s={[0.09, 1.1, 0.09]} m={M.wood} /><Bx p={[0.7, 0.55, 0]} s={[0.09, 1.1, 0.09]} m={M.wood} />
        <Bx p={[0, 1.02, 0]} s={[1.6, 0.08, 0.08]} m={M.wood} />
        {[-0.45, 0, 0.45].map((dx, i) => (<group key={i} position={[dx, 0, 0.12]} rotation={[0.35, 0, 0.08]}>
          <Cy p={[0, 0.75, 0]} s={[0.035, 1.5, 0.035]} m={M.woodD} />
          <mesh geometry={cone} material={M.blade} position={[0, 1.6, 0]} scale={[0.09, 0.3, 0.09]} />
        </group>))}
      </group>
      {/* drifting night fog over the field (soft slabs, never a cut edge) */}
      {[-17, -24, -31].map((z, i) => (
        <mesh key={i} geometry={box} position={[Math.sin(f * 0.004 + i * 2.3) * 3, 1.0 + (i % 2) * 0.5, z]}
          material={new THREE.MeshBasicMaterial({color: '#9aa4c0', transparent: true, opacity: 0.04 + mood * 0.07, depthWrite: false})}
          scale={[52, 1.8, 2.6]} />
      ))}
      {/* distant cities on the dawn horizon — their gates open too ("city after city") */}
      {[[-56, -26], [54, -19]].map(([x, z], i) => (<group key={i} position={[x, 0, z]}>
        <Bx p={[0, 1.7, 0]} s={[17, 3.4, 1.2]} m={M.distant} />
        <Bx p={[-6.5, 2.6, 0]} s={[2.6, 5.2, 2]} m={M.distant} /><Bx p={[6.5, 2.6, 0]} s={[2.6, 5.2, 2]} m={M.distant} />
        <group position={[-1.3, 0, -0.7]} rotation={[0, -gateOpen * 1.7, 0]}><Bx p={[0.65, 1.25, 0]} s={[1.3, 2.5, 0.12]} m={M.distant} /></group>
        <group position={[1.3, 0, -0.7]} rotation={[0, gateOpen * 1.7, 0]}><Bx p={[-0.65, 1.25, 0]} s={[1.3, 2.5, 0.12]} m={M.distant} /></group>
      </group>))}
    </group>);
};
